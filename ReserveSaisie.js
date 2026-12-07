/**
 * Saisie d'une réserve, composants communs à toute l'application : fiche
 * d'une réserve de l'onglet Réserves, réserve d'un contrôle N.S, précision
 * libre d'un contrôle et feuille « Ajouter une réserve », pour toutes les
 * trames. Règles pures dans reserveSaisieRegles.js.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CIBLE_MIN, COLORS, FONTS, styles } from './styles.js';
import { getDb } from './db.js';
import { modifierRemarqueVisite } from './remarkDb.js';
import { useDurableAutosave } from './durableAutosave.js';
import {
  CONSTATS_RESERVE, ORGANES_RESERVE, UNITES_RESERVE, composerPhrase,
  nombreSaisi, prixDepuisQuantite, prixUnitaireDeduit, texteNombre,
} from './reserveSaisieRegles.js';

const puce = (pris) => [styles.chipOpt, { minHeight: CIBLE_MIN, paddingVertical: 6 }, pris && styles.chipOptPicked];
const texteDePuce = (pris) => [styles.chipOptText, pris && styles.chipOptTextPicked];

/**
 * Un organe puis un constat : le début de la prestation est écrit. Le lieu,
 * la longueur ou le repère se complètent à la suite (clavier ou micro du
 * clavier). `onOrgane` permet à la feuille d'ajout de filtrer la bibliothèque.
 */
export function PhrasesReserve({ onPhrase, onOrgane, titre = 'Début de phrase · organe puis constat' }) {
  const [organe, setOrgane] = useState(null);
  return <View style={{ gap: 6, marginBottom: 6 }}>
    <Text style={styles.reserveFieldLabel}>{titre}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingRight: 8 }}>
      {ORGANES_RESERVE.map((o) => {
        const pris = organe?.nom === o.nom;
        return <TouchableOpacity key={o.nom} accessibilityRole="button" accessibilityState={{ selected: pris }}
          accessibilityLabel={`Organe ${o.nom}`}
          onPress={() => { const suivant = pris ? null : o; setOrgane(suivant); onOrgane?.(suivant); }}
          style={puce(pris)}><Text style={texteDePuce(pris)}>{o.nom.charAt(0).toUpperCase() + o.nom.slice(1)}</Text></TouchableOpacity>;
      })}
    </ScrollView>
    {organe ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {CONSTATS_RESERVE.map((c) => <TouchableOpacity key={c.id} accessibilityRole="button"
        accessibilityLabel={composerPhrase(c.id, organe)}
        onPress={() => onPhrase(composerPhrase(c.id, organe), organe)}
        style={[styles.chipOpt, styles.chipOptAddNew, { minHeight: CIBLE_MIN, paddingVertical: 6 }]}>
        <Text style={styles.chipOptAddNewText}>{c.libelle}</Text>
      </TouchableOpacity>)}
    </View> : null}
  </View>;
}

/**
 * Dernier prix unitaire saisi pour la même réserve (même contrôle, sinon même
 * début de prestation), toutes visites de la tablette confondues. Aucun prix
 * n'est inventé : sans réserve déjà chiffrée à la quantité, rien n'est proposé.
 */
export async function prixUnitaireAppris(remarque, prestation) {
  const texte = String(prestation ?? remarque?.prestation ?? '').trim();
  const cle = remarque?.controle_key || null;
  if (!remarque?.id || (!cle && texte.length < 8)) return null;
  const db = await getDb();
  const row = await db.getFirstAsync(
    `SELECT quantite, unite, estimatif FROM remarques
      WHERE id<>? AND quantite>0 AND estimatif>0
        AND ((? IS NOT NULL AND controle_key=?)
          OR (LENGTH(?)>=8 AND LOWER(SUBSTR(TRIM(prestation),1,40))=LOWER(SUBSTR(?,1,40))))
      ORDER BY cree_le DESC LIMIT 1`,
    [remarque.id, cle, cle, texte, texte]
  );
  const pu = row ? prixUnitaireDeduit(row.estimatif, row.quantite) : null;
  return pu ? { prixUnitaire: pu, unite: UNITES_RESERVE.includes(row.unite) ? row.unite : 'u' } : null;
}

/**
 * Quantité, unité et prix unitaire : le prix HT de la réserve est calculé.
 * `prix` / `onPrix` sont le champ « Prix HT » de la fiche, qui reste
 * modifiable à la main (le prix unitaire suit alors).
 */
export function QuantitePrix({ remarque, prestation, prix, onPrix, onPatch }) {
  const [quantite, setQuantite, flushQuantite] = useDurableAutosave(texteNombre(remarque?.quantite ?? null), async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { quantite: v });
    onPatch?.({ quantite: nombreSaisi(v) });
  });
  const [unite, setUnite] = useState(UNITES_RESERVE.includes(remarque?.unite) ? remarque.unite : 'u');
  const [pu, setPu] = useState(() => texteNombre(prixUnitaireDeduit(remarque?.estimatif, remarque?.quantite)));
  const [repris, setRepris] = useState(false);
  const puSaisi = useRef(pu !== '');

  // A unit price already typed for the same reserve is proposed, never invented.
  useEffect(() => {
    if (puSaisi.current || !remarque?.id) return undefined;
    let vivant = true;
    prixUnitaireAppris(remarque, prestation).then((r) => {
      if (!vivant || !r || puSaisi.current) return;
      setPu(texteNombre(r.prixUnitaire)); setRepris(true);
      if (!nombreSaisi(quantite)) setUnite(r.unite);
    }).catch(() => {});
    return () => { vivant = false; };
  }, [remarque?.id, prestation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Price typed by hand while a quantity is set: the unit price follows.
  useEffect(() => {
    const total = nombreSaisi(prix); const q = nombreSaisi(quantite);
    if (!total || !q || prixDepuisQuantite(q, pu) === total) return;
    setPu(texteNombre(prixUnitaireDeduit(total, q)));
  }, [prix]); // eslint-disable-line react-hooks/exhaustive-deps

  const recalculer = (q, p) => {
    const total = prixDepuisQuantite(q, p);
    if (total != null && total !== nombreSaisi(prix)) onPrix(texteNombre(total).replace(',', '.'));
  };
  const changerQuantite = (v) => { setQuantite(v); recalculer(v, pu); };
  const changerPu = (v) => { puSaisi.current = true; setRepris(false); setPu(v); recalculer(quantite, v); };
  const changerUnite = (u) => {
    setUnite(u);
    if (remarque?.id) modifierRemarqueVisite(remarque.id, { unite: u }).then(() => onPatch?.({ unite: u })).catch((e) => console.warn('Unité non enregistrée', e));
  };

  if (!remarque?.id) return null;
  const q = nombreSaisi(quantite); const total = prixDepuisQuantite(quantite, pu);
  let aide = null;
  if (q && !nombreSaisi(pu) && nombreSaisi(prix)) aide = `Le prix actuel (${texteNombre(nombreSaisi(prix))} €) est un forfait : saisir le prix par ${unite} pour le calculer.`;
  else if (repris && nombreSaisi(pu)) aide = `Prix par ${unite} repris de la dernière réserve identique.`;
  return <View style={{ gap: 4, marginTop: 4 }}>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
      <View style={{ width: 92 }}><Text style={styles.reserveFieldLabel}>Quantité</Text>
        <TextInput style={styles.input} value={quantite} onChangeText={changerQuantite} onBlur={() => {
          flushQuantite().catch(() => {});
          // The unit is saved with the first quantity, even if left on « u ».
          if (nombreSaisi(quantite) && remarque.unite !== unite) changerUnite(unite);
        }} placeholder="—" keyboardType="decimal-pad" accessibilityLabel="Quantité" /></View>
      <View style={{ flexDirection: 'row', gap: 4, paddingBottom: 2 }}>
        {UNITES_RESERVE.map((u) => <TouchableOpacity key={u} accessibilityRole="button" accessibilityState={{ selected: unite === u }}
          accessibilityLabel={`Unité ${u}`} onPress={() => changerUnite(u)}
          style={[puce(unite === u), { minWidth: 44, alignItems: 'center', paddingHorizontal: 8 }]}>
          <Text style={texteDePuce(unite === u)}>{u}</Text></TouchableOpacity>)}
      </View>
      <View style={{ flex: 1 }}><Text style={styles.reserveFieldLabel}>Prix par {unite} (€ HT)</Text>
        <TextInput style={styles.input} value={pu} onChangeText={changerPu} placeholder="—" keyboardType="decimal-pad" accessibilityLabel={`Prix par ${unite}`} /></View>
    </View>
    {total != null ? <Text style={{ fontSize: 12, fontFamily: FONTS.bodySemi, color: COLORS.ink }}>{texteNombre(q)} {unite} × {texteNombre(nombreSaisi(pu))} € = {texteNombre(total)} € HT</Text> : null}
    {aide ? <Text style={{ fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft }}>{aide}</Text> : null}
  </View>;
}
