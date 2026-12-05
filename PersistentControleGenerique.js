/** Contrôle de conformité persistant : restaure la réserve liée après virtualisation/swipe. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardOverlay } from './keyboardInset.js';
import { CIBLE_MIN, COLORS, styles, FONTS } from './styles.js';
import { PRESCRIPTIONS } from './data.js';
import { fusionnerPrescriptions } from './reserveExtensions.js';
import { listerBibliothequeReserves, getDb } from './db.js';
import { upsertControlePartiel } from './controlDb.js';
import {
  listerRemarquesVisite,
  upsertRemarquePrescription,
  supprimerRemarqueControle,
  modifierRemarqueVisite,
  modifierCriticiteRemarque,
} from './remarkDb.js';
import { ReserveSeveritySlider } from './ReserveSeveritySlider.js';
import { useDurableAutosave } from './durableAutosave.js';
import { useSelectAllOnFocus } from './selectAllOnFocus.js';
import { ControlPhotoAction, ControlPhotoInline } from './ControlPhotoAction.js';
import { BoundedLruMap } from './boundedCache.js';
import { feedback, hapticTick } from './fieldFeedback.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { perimetreControleTrame } from './trameRegistry.js';
import { ouvrirAideReglementaire } from './AideReglementaire.js';
import { APPUI_LONG_MS } from './aideReglementaire.js';
import { PhrasesReserve, QuantitePrix } from './ReserveSaisie.js';

const PRESCRIPTIONS_COMPLETES = fusionnerPrescriptions(PRESCRIPTIONS);
const AVIS_OPTIONS = ['S', 'N.S', 'N.R', 'S.O', 'N.V'];
// Vue compacte : S et N.S en accès direct, les avis rares derrière « … ».
const AVIS_SECONDAIRES = ['N.R', 'S.O', 'N.V'];
const remarquesCache = new BoundedLruMap(3);
let biblioReservePromise = null;
let biblioReserveCache = null;

const CATEGORIE_SECTION_MAP = {
  'conf-local.evacuations_des_eu_du_local||Type': 'Evacuations des EU - Type',
  'conf-local.evacuations_des_eu_du_local||Etat': 'Evacuations des EU - Etat',
  'conf-local.evacuations_des_eu_du_local||Traitement des condensats': 'Evacuations des EU - Condensats',
  'conf-local.evacuations_des_eu_du_local||Caillebotis': 'Evacuations des EU - Caillebotis',
  'conf-energie.coupure_ext_rieure_combustible||Présence à chaque accès': 'Coupure combustible - Présence',
  'conf-energie.coupure_ext_rieure_combustible||Type (2 électrovannes minimum)': 'Coupure combustible - Type',
  'conf-energie.coupure_ext_rieure_combustible||Coffret': 'Coupure combustible - Coffret',
  'conf-energie.coupure_ext_rieure_combustible||Verre dormant': 'Coupure combustible - Verre dormant',
  'conf-energie.coupure_ext_rieure_combustible||Signalétique "Coupure combustible extérieure"': 'Coupure combustible - Signalétique',
  'conf-energie.coupure_ext_rieure_lectrique||Présence à chaque accès': 'Coupure électrique - Présence',
  'conf-energie.coupure_ext_rieure_lectrique||Coffret': 'Coupure électrique - Coffret',
  'conf-energie.coupure_ext_rieure_lectrique||Verre dormant': 'Coupure électrique - Verre dormant',
  'conf-energie.coupure_ext_rieure_lectrique||Signalétique "Coupure électrique extérieure"': 'Coupure électrique - Signalétique',
  'conf-energie.coupure_ext_rieure_lectrique||Séparation Force/Lumière/Relevage': 'Coupure électrique - Séparation F/L/R',
  'conf-energie.coupure_ext_rieure_lectrique||Signalétique Force/Lumière/Relevage': 'Coupure électrique - Signalétique F/L/R',
  'conf-energie.armoire_lectrique||Schéma électrique': 'Armoire - Schéma électrique',
  'conf-energie.armoire_lectrique||Câblage': 'Armoire - Câblage',
  'conf-energie.armoire_lectrique||Protection': 'Armoire - Protection',
  'conf-energie.armoire_lectrique||Espace libre suffisant (≥ 30 %)': 'Armoire - Espace libre',
  'conf-energie.armoire_lectrique||Eclairage': 'Armoire - Eclairage',
  'conf-energie.armoire_lectrique||Prise 220V protégée 30 mA': 'Armoire - Prise',
  'conf-energie.baes||Présence': 'BAES - Presence',
  'conf-energie.baes||Visible partout': 'BAES - Visibilité',
  'conf-energie.baes||Signalétique': 'BAES - Signalétique',
  'conf-energie.baes||Veilleuse': 'BAES - Veilleuse',
  'conf-chauffage.conduits_de_fum_es||Type': 'Conduit de fumées - Type',
  'conf-chauffage.conduits_de_fum_es||Section': 'Conduit de fumées - Section',
  'conf-chauffage.conduits_de_fum_es||Thermomètre': 'Conduit de fumées - Thermomètre',
  'conf-chauffage.soupapes||Canalisation d\'évacuation': 'Soupapes - Canalisation d\'évacuation',
  'conf-chauffage.soupapes||Pression de tarage': 'Soupapes - Pression de tarage',
};

function categoriePour(cle, sectionCode) {
  const mappee = CATEGORIE_SECTION_MAP[`${sectionCode}||${cle}`];
  if (mappee) return mappee;
  if (sectionCode?.startsWith('conf-chauffage.')) return 'Chauffage - ' + cle;
  if (sectionCode?.startsWith('conf-ecs.')) return 'ECS - ' + cle;
  if (sectionCode?.startsWith('conf-adouc.')) return 'Adoucisseur - ' + cle;
  return cle;
}

function avisChipColor(opt) {
  if (opt === 'S') return { bg: COLORS.greenBg, border: COLORS.green, text: COLORS.green };
  if (opt === 'N.S') return { bg: COLORS.redBg, border: COLORS.red, text: COLORS.red };
  return { bg: COLORS.line, border: COLORS.inkFaint, text: COLORS.inkSoft };
}

function libelleApplicationAvis(cle, avis) {
  if (avis === 'S') {
    const presence = /présence|present|présent|existe|disponible|signalétique|signalisation|coupure|extincteur|détection|detection|alarme|baes|prise|éclairage|eclairage|robinet|soupape|thermomètre|thermometre/i.test(String(cle || ''));
    return presence ? 'Présent' : 'Correct';
  }
  if (avis === 'S.O') return 'Sans objet';
  if (avis === 'N.R') return 'Non relevé';
  if (avis === 'N.V') return 'Non visible';
  return null;
}

// Certains critères de la trame Excel sont tronqués (« Absen ») : on corrige
// l'affichage seulement, la valeur stockée (origine des réserves) ne change pas.
const CRITERES_TRONQUES = {
  Absen: 'Absent', Insuffisan: 'Insuffisant', 'Dégrad': 'Dégradé', 'Non adapt': 'Non adapté', Obsol: 'Obsolète',
  Nettoy: 'Nettoyage', 'Déplac': 'Déplacement', Modifi: 'Modification', Identifi: 'Identification', Encombr: 'Encombrement',
  Elev: 'Élevé', 'Dénud': 'Dénudé', Condamn: 'Condamné', 'Brûl': 'Brûlé', 'Légio': 'Légionelle', 'Repére': 'Repérage',
};
function libelleCritere(critere) {
  if (!critere) return 'Non conforme';
  return CRITERES_TRONQUES[critere] || critere;
}

// Règle AGENTS n°5 : un avis satisfaisant propose un commentaire positif en un
// geste. Suggestions courtes et génériques, la première suit le contrôle.
const SUGGESTIONS_POSITIVES = ['Conforme', 'Bon état', 'RAS', 'Conforme à la réglementation'];
function suggestionsCommentaire(cle, avis) {
  if (avis !== 'S') return [];
  const propre = libelleApplicationAvis(cle, 'S');
  return [...new Set([propre, ...SUGGESTIONS_POSITIVES].filter(Boolean))];
}

function palettePanel(avis) {
  if (avis === 'S') return { bg: COLORS.greenBg, border: COLORS.green, text: COLORS.green };
  return { bg: COLORS.bg, border: COLORS.line, text: COLORS.inkSoft };
}

async function chargerBiblioReserve() {
  if (biblioReserveCache) return biblioReserveCache;
  if (!biblioReservePromise) {
    biblioReservePromise = listerBibliothequeReserves()
      .then((rows) => { biblioReserveCache = rows || []; return biblioReserveCache; })
      .finally(() => { biblioReservePromise = null; });
  }
  return biblioReservePromise;
}

async function chargerRemarquesMap(visiteId) {
  const cached = remarquesCache.get(visiteId);
  if (cached?.data) return cached.data;
  if (cached?.promise) return cached.promise;
  const promise = listerRemarquesVisite(visiteId).then((rows) => {
    const map = new Map();
    (rows || []).forEach((r) => { if (r.controle_key) map.set(r.controle_key, r); });
    remarquesCache.set(visiteId, { data: map, promise: null });
    return map;
  }).catch((e) => { remarquesCache.delete(visiteId); throw e; });
  remarquesCache.set(visiteId, { data: null, promise });
  return promise;
}

function patchRemarqueCache(visiteId, controleKey, remarque) {
  const entry = remarquesCache.get(visiteId);
  if (!entry?.data) return;
  if (remarque) entry.data.set(controleKey, remarque);
  else entry.data.delete(controleKey);
}

// Réserve déjà rédigée pour ce même contrôle lors d'autres visites (même site
// en priorité, sinon la plus fréquente) : proposée en un appui.
async function reserveHabituelle(remarque) {
  if (!remarque?.controle_key || !remarque?.visite_id) return null;
  const db = await getDb();
  return db.getFirstAsync(
    `SELECT r.prestation, r.poste, r.estimatif, r.delai, COUNT(*) n,
            MAX(CASE WHEN v.site_id=(SELECT site_id FROM visites WHERE id=?) THEN 1 ELSE 0 END) meme_site
       FROM remarques r JOIN visites v ON v.id=r.visite_id
      WHERE r.controle_key=? AND r.visite_id<>? AND TRIM(COALESCE(r.prestation,''))<>''
      GROUP BY r.prestation ORDER BY meme_site DESC, n DESC LIMIT 1`,
    [remarque.visite_id, remarque.controle_key, remarque.visite_id]
  );
}

function EditionReserve({ remarque, onPatch, perimetreAutomatique = null }) {
  const [suggestion, setSuggestion] = useState(null);
  useEffect(() => {
    let alive = true;
    reserveHabituelle(remarque).then((r) => { if (alive) setSuggestion(r || null); }).catch(() => {});
    return () => { alive = false; };
  }, [remarque?.id]);
  const [prestation, setPrestation, flushPrestation] = useDurableAutosave(remarque?.prestation || '', async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { prestation: v });
    onPatch({ prestation: v });
  });
  const [poste, setPoste, flushPoste] = useDurableAutosave(remarque?.poste || '', async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { poste: v });
    onPatch({ poste: v });
  });
  const [prix, setPrix, flushPrix] = useDurableAutosave(remarque?.estimatif == null ? '' : String(remarque.estimatif), async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { estimatif: v });
    onPatch({ estimatif: v === '' ? null : Number(String(v).replace(',', '.')) });
  });
  const [delai, setDelai, flushDelai] = useDurableAutosave(remarque?.delai == null ? '' : String(remarque.delai), async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { delai: v });
    onPatch({ delai: v === '' ? null : Number(String(v).replace(',', '.')) });
  });

  if (!remarque?.id) return null;
  return <View style={[styles.prestationResult, { gap: 8 }]}>
    <Text style={styles.criterePanelLabel}>Réserve de cette visite — modifiable</Text>
    {/* The perimeter follows the section by default, but a defect can sit on
        the other side (calorifuge of the primary return filed in Conf.
        Énergie, banc terrain 05/12): one touch changes it. */}
    {remarque.perimetre ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <Text style={styles.reserveFieldLabel}>Périmètre</Text>
      {['Primaire', 'Secondaire'].map((p) => {
        const pris = remarque.perimetre === p;
        return <TouchableOpacity key={p} accessibilityRole="button" accessibilityState={{ selected: pris }}
          accessibilityLabel={`Périmètre ${p}${p === perimetreAutomatique ? ', proposé' : ''}`}
          onPress={() => { if (!pris) modifierRemarqueVisite(remarque.id, { perimetre: p }).then(() => onPatch({ perimetre: p })).catch((e) => console.warn('Périmètre non enregistré', e)); }}
          style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: COLORS.orange, backgroundColor: pris ? COLORS.orange : COLORS.orangeLight }}>
          <Text style={{ color: pris ? COLORS.white : COLORS.orangeDark, fontFamily: FONTS.bodyBold, fontSize: 12 }}>{p}{p === perimetreAutomatique ? ' · proposé' : ''}</Text>
        </TouchableOpacity>;
      })}
    </View> : null}
    {suggestion && String(suggestion.prestation).trim() !== String(prestation || '').trim() ? <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.85}
      onPress={() => {
        const patch = { prestation: suggestion.prestation || '', poste: suggestion.poste || '', estimatif: suggestion.estimatif, delai: suggestion.delai };
        setPrestation(patch.prestation); setPoste(patch.poste);
        setPrix(patch.estimatif == null ? '' : String(patch.estimatif)); setDelai(patch.delai == null ? '' : String(patch.delai));
        modifierRemarqueVisite(remarque.id, patch).then(() => { onPatch(patch); feedback('Réserve habituelle reprise'); }).catch(() => {});
      }}
      style={{ minHeight: CIBLE_MIN, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 14, backgroundColor: '#FFF8F3', borderWidth: 1, borderColor: 'rgba(242,100,38,0.35)' }}
    >
      <CvcIcon name="refresh" size={18} color={COLORS.orangeDark} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 11, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark }}>{Number(suggestion.meme_site) ? 'Déjà relevée sur ce site' : `Utilisée ${suggestion.n} fois`} · toucher pour reprendre</Text>
        <Text numberOfLines={2} style={{ marginTop: 2, fontSize: 12.5, fontFamily: FONTS.bodySemi, color: COLORS.ink }}>{suggestion.prestation}</Text>
      </View>
    </TouchableOpacity> : null}
    {/* With a cause the free « Précision » field gives way to the reserve:
        the place or the length is written here (banc terrain 05/12). */}
    <Text style={styles.reserveFieldLabel}>Prestation · lieu, longueur, quantité à la suite</Text>
    {!String(prestation || '').trim() ? <PhrasesReserve onPhrase={(t) => setPrestation(t)} /> : null}
    <TextInput style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]} multiline value={prestation} onChangeText={setPrestation} onBlur={() => flushPrestation().catch(() => {})} placeholder="Prestation / réserve" />
    <Text style={styles.reserveFieldLabel}>Poste</Text>
    <TextInput style={styles.input} value={poste} onChangeText={setPoste} onBlur={() => flushPoste().catch(() => {})} placeholder="Poste" />
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Text style={styles.reserveFieldLabel}>Prix HT (€)</Text><TextInput style={styles.input} value={prix} onChangeText={setPrix} onBlur={() => flushPrix().catch(() => {})} placeholder="—" keyboardType="numeric" /></View>
      <View style={{ flex: 1 }}><Text style={styles.reserveFieldLabel}>Délai (mois)</Text><TextInput style={styles.input} value={delai} onChangeText={setDelai} onBlur={() => flushDelai().catch(() => {})} placeholder="—" keyboardType="numeric" /></View>
    </View>
    <QuantitePrix key={`${remarque.id}|${remarque.origine || ''}`} remarque={remarque} prestation={prestation} prix={prix} onPrix={setPrix} onPatch={onPatch} />
    {/* Criticité de la réserve, réglable comme en VMC / Pré-allumage ; la
        valeur modifiée est conservée même si la prescription change. */}
    <ReserveSeveritySlider
      value={remarque.criticite ?? remarque.criticite_defaut ?? 2}
      defaultValue={remarque.criticite_defaut ?? 2}
      onChange={(v) => {
        modifierCriticiteRemarque(remarque.id, v)
          .then(() => onPatch({ criticite: v, criticite_modifiee: Number(v) === Number(remarque.criticite_defaut ?? 2) ? 0 : 1 }))
          .catch((e) => console.warn('Criticité non enregistrée', e));
      }}
    />
  </View>;
}

// Mesure saisie sur la ligne d'un contrôle (Réseau de chaleur : les
// températures et le pH sont des contrôles S / N.S dans la trame Excel). La
// valeur est écrite en tête du commentaire (« 62 °C · … », « pH 7,2 · … ») :
// aucune nouvelle colonne, le rapport la reprend avec le commentaire.
const RE_MESURE = {
  '°C': /^\s*(-?\d+(?:[.,]\d+)?)\s*°\s*C?(?![A-Za-z])\s*(?:·\s*)?/,
  pH: /^\s*pH\s*(\d+(?:[.,]\d+)?)\s*(?:·\s*)?/i,
};
export function mesureDuCommentaire(commentaire, unite) {
  const re = RE_MESURE[unite];
  const m = re ? String(commentaire || '').match(re) : null;
  return m ? m[1] : '';
}
export function commentaireAvecMesure(commentaire, unite, valeur) {
  const re = RE_MESURE[unite];
  const reste = (re ? String(commentaire || '').replace(re, '') : String(commentaire || '')).trim();
  const v = String(valeur || '').trim().replace('.', ',');
  if (!v) return reste;
  const tete = unite === 'pH' ? `pH ${v}` : `${v} ${unite}`;
  return reste ? `${tete} · ${reste}` : tete;
}

export const PersistentControleGenerique = React.memo(function PersistentControleGenerique({ visiteId, sectionCode, field, etatInitial, onSaved, onEtatChange, trameId = 'icpe_v1', displayLabel, mesure = null }) {
  // Trimmed: some trame keys end with a space (Excel row keys, unchanged).
  const libelle = String(displayLabel || field.cle).trim();
  const controleKey = `${sectionCode}||${field.cle}`;
  const categorieKey = categoriePour(field.cle, sectionCode);
  const perimetreAutomatique = perimetreControleTrame(trameId, sectionCode, field.cle);
  const baseOptions = useMemo(() => PRESCRIPTIONS_COMPLETES[categorieKey] || PRESCRIPTIONS_COMPLETES[field.cle] || [], [categorieKey, field.cle]);
  const [options, setOptions] = useState(baseOptions);
  const [avis, setAvis] = useState(etatInitial?.avis || null);
  const avisRef = useRef(etatInitial?.avis || null);
  const [commentaire, setCommentaire] = useState(etatInitial?.commentaire || '');
  const [remarque, setRemarque] = useState(null);
  const [critereChoisi, setCritereChoisi] = useState(null);
  const [modeLibre, setModeLibre] = useState(false);
  const [fiche, setFiche] = useState(false);
  const [autresAvis, setAutresAvis] = useState(false);

  useEffect(() => {
    avisRef.current = etatInitial?.avis || null;
    setAvis(avisRef.current);
    setCommentaire(etatInitial?.commentaire || '');
  }, [etatInitial?.avis, etatInitial?.commentaire]);

  useEffect(() => {
    let alive = true;
    Promise.all([chargerRemarquesMap(visiteId), chargerBiblioReserve()]).then(([map, biblio]) => {
      if (!alive) return;
      const perso = (biblio || []).filter((item) => item.nom === categorieKey || item.nom?.startsWith(categorieKey + ' — ')).map((item) => ({
        critere: item.nom?.startsWith(categorieKey + ' — ') ? item.nom.slice(categorieKey.length + 3) : null,
        poste: item.poste,
        prestation: item.description,
        delai: item.delai,
        estimatif: item.prix,
      }));
      const signatures = new Set(baseOptions.map((o) => `${o.critere || ''}||${o.prestation || ''}`));
      const merged = [...baseOptions, ...perso.filter((o) => !signatures.has(`${o.critere || ''}||${o.prestation || ''}`))];
      setOptions(merged);
      const r = map.get(controleKey) || null;
      setRemarque(r);
      if (r) {
        setCommentaire(r.prestation || etatInitial?.commentaire || '');
        const idx = merged.findIndex((o) => {
          const origine = categorieKey + (o.critere ? ' — ' + o.critere : '');
          return r.origine === origine || (!!o.prestation && o.prestation === r.prestation);
        });
        setCritereChoisi(idx >= 0 ? idx : null);
        setModeLibre(idx < 0);
      } else {
        setCritereChoisi(null);
        setModeLibre(false);
        if (etatInitial?.avis === 'N.S') {
          setCommentaire(etatInitial?.commentaire || '');
        }
      }
    }).catch(console.warn);
    return () => { alive = false; };
  }, [visiteId, controleKey, categorieKey, baseOptions]);

  const notifierEtat = useCallback((patch) => {
    onEtatChange?.(patch);
    onSaved?.();
  }, [onEtatChange, onSaved]);

  const choisirAvis = useCallback(async (val) => { hapticTick();
    if (val === avis) return;
    const commentaireConserve = val === 'N.S' ? String(commentaire || '') : '';
    // Le commentaire d'un avis S / N.R / S.O / N.V suit le changement d'avis ;
    // celui d'un N.S (texte de la réserve) n'est pas recopié.
    const commentaireActuel = avis && avis !== 'N.S' ? String(commentaire || '') : '';
    const commentaireSimpleConserve = val !== 'S' && suggestionsCommentaire(field.cle, 'S').includes(commentaireActuel.trim()) ? '' : commentaireActuel;
    avisRef.current = val;
    setAvis(val);
    setCritereChoisi(null);
    setModeLibre(false);

    if (val === 'N.S') {
      setCommentaire(commentaireConserve);
      await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: val, commentaire: commentaireConserve });
      notifierEtat({ avis: val, commentaire: commentaireConserve });
      return;
    }

    setCommentaire(commentaireSimpleConserve);
    await supprimerRemarqueControle(visiteId, controleKey);
    patchRemarqueCache(visiteId, controleKey, null);
    setRemarque(null);
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: val, commentaire: commentaireSimpleConserve });
    notifierEtat({ avis: val, commentaire: commentaireSimpleConserve });
  }, [avis, commentaire, visiteId, sectionCode, field.cle, controleKey, notifierEtat]);

  // Mesure en ligne : une valeur saisie sans avis passe le contrôle en S
  // (mesuré, rien à signaler) ; N.S garde son texte de réserve et sa fiche.
  const [mesureTexte, setMesureTexte] = useState(() => (mesure ? mesureDuCommentaire(etatInitial?.commentaire, mesure) : ''));
  const mesureEditionRef = useRef(false);
  useEffect(() => {
    if (mesure && !mesureEditionRef.current) setMesureTexte(mesureDuCommentaire(commentaire, mesure));
  }, [mesure, commentaire]);
  const sauverMesure = useCallback(async () => {
    mesureEditionRef.current = false;
    if (!mesure || avisRef.current === 'N.S') return;
    const actuel = String(commentaire || '').trim();
    const texte = commentaireAvecMesure(actuel, mesure, mesureTexte);
    if (texte === actuel) return;
    const cible = avisRef.current || 'S';
    hapticTick();
    avisRef.current = cible;
    setAvis(cible);
    setCommentaire(texte);
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: cible, commentaire: texte });
    notifierEtat({ avis: cible, commentaire: texte });
  }, [mesure, mesureTexte, commentaire, visiteId, sectionCode, field.cle, notifierEtat]);
  const selectionMesure = useSelectAllOnFocus(mesureTexte);

  const choisirCritere = useCallback(async (opt, idx) => {
    setCritereChoisi(idx); setModeLibre(false); setCommentaire(opt.prestation || '');
    onEtatChange?.({ avis: 'N.S', commentaire: opt.prestation || '' });
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: 'N.S', commentaire: opt.prestation || '' });
    const origine = categorieKey + (opt.critere ? ' — ' + opt.critere : '');
    const prescription = perimetreAutomatique ? { ...opt, perimetre: perimetreAutomatique } : opt;
    const id = await upsertRemarquePrescription(visiteId, controleKey, prescription, origine);
    const next = { ...(remarque || {}), id, visite_id: visiteId, controle_key: controleKey, poste: opt.poste || 'Observation', prestation: opt.prestation || '', delai: opt.delai ?? null, estimatif: opt.estimatif ?? null, origine, perimetre: perimetreAutomatique || remarque?.perimetre || null,
      ...(Number(opt.estimatif ?? NaN) === Number(remarque?.estimatif ?? NaN) ? {} : { quantite: null, unite: null }) };
    setRemarque(next); patchRemarqueCache(visiteId, controleKey, next); onSaved?.();
    feedback('Réserve créée');
  }, [visiteId, sectionCode, field.cle, categorieKey, controleKey, remarque, onEtatChange, onSaved, perimetreAutomatique]);

  // Dernier commentaire enregistré par la saisie elle-même. Sans ce repère,
  // la fin d'une sauvegarde (« 5 ») revenait par `commentaire` et écrasait le
  // brouillon déjà plus long (« 58 ») : « 58 C » finissait en « 5 C ».
  const sauveParSaisieRef = useRef(null);
  const vientDeLaSaisie = (texte) => sauveParSaisieRef.current !== null
    && sauveParSaisieRef.current.texte === String(texte || '')
    && sauveParSaisieRef.current.avis === avisRef.current;

  const sauverLibre = useCallback(async (texte) => {
    const v = String(texte || '');
    sauveParSaisieRef.current = { texte: v, avis: 'N.S' };
    setCommentaire(v);
    onEtatChange?.({ avis: 'N.S', commentaire: v });
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: 'N.S', commentaire: v });
    if (v.trim()) {
      const opt = { poste: remarque?.poste || 'Observation', prestation: v, delai: remarque?.delai ?? null, estimatif: remarque?.estimatif ?? null, ...(perimetreAutomatique ? { perimetre: perimetreAutomatique } : {}) };
      const id = await upsertRemarquePrescription(visiteId, controleKey, opt, field.cle);
      const next = { ...(remarque || {}), ...opt, id, visite_id: visiteId, controle_key: controleKey, origine: field.cle };
      setRemarque(next); patchRemarqueCache(visiteId, controleKey, next);
    } else {
      await supprimerRemarqueControle(visiteId, controleKey);
      patchRemarqueCache(visiteId, controleKey, null); setRemarque(null);
    }
    onSaved?.();
  }, [visiteId, sectionCode, field.cle, controleKey, remarque, onEtatChange, onSaved, perimetreAutomatique]);

  const sauverCommentaireSimple = useCallback(async (texte) => {
    const v = String(texte || '');
    const avisCourant = avisRef.current;
    sauveParSaisieRef.current = { texte: v, avis: avisCourant };
    setCommentaire(v);
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: avisCourant, commentaire: v });
    notifierEtat({ avis: avisCourant, commentaire: v });
  }, [visiteId, sectionCode, field.cle, notifierEtat]);

  const [libre, setLibre, flushLibre] = useDurableAutosave(commentaire, sauverLibre, 450);
  const [commentaireSimple, setCommentaireSimple, flushCommentaireSimple] = useDurableAutosave(commentaire, sauverCommentaireSimple, 450);
  useEffect(() => {
    if (avis === 'N.S' && critereChoisi === null) {
      if (vientDeLaSaisie(commentaire || remarque?.prestation || '')) return;
      setLibre(commentaire || remarque?.prestation || '');
    }
  }, [avis, critereChoisi, commentaire, remarque?.prestation, setLibre]);
  useEffect(() => {
    if (!avis || avis === 'N.S' || vientDeLaSaisie(commentaire)) return;
    setCommentaireSimple(commentaire || '');
  }, [avis, commentaire, setCommentaireSimple]); // eslint-disable-line react-hooks/exhaustive-deps

  const patchReserve = useCallback((patch) => {
    setRemarque((r) => {
      if (!r) return r;
      const next = { ...r, ...patch };
      patchRemarqueCache(visiteId, controleKey, next);
      return next;
    });
  }, [visiteId, controleKey]);

  const libelleEtat = libelleApplicationAvis(field.cle, avis);
  const palette = palettePanel(avis);

  const ouvrirFiche = useCallback(() => { setAutresAvis(false); setFiche(true); }, []);
  const fermerFiche = useCallback(() => {
    flushLibre().catch(() => {});
    flushCommentaireSimple().catch(() => {});
    setFiche(false);
  }, [flushLibre, flushCommentaireSimple]);
  // N.S ouvre directement la fiche : une non-conformité demande une cause.
  const choisirAvisRapide = useCallback((val) => {
    setAutresAvis(false);
    if (val === 'N.S') { if (avis !== 'N.S') choisirAvis(val); setFiche(true); return; }
    choisirAvis(val);
  }, [avis, choisirAvis]);

  const causeAffichee = avis === 'N.S'
    ? (critereChoisi !== null && options[critereChoisi] ? libelleCritere(options[critereChoisi].critere) : (String(commentaire || '').trim() ? 'Autre' : 'Cause à préciser'))
    : null;
  const aCommentaire = !!String(commentaire || '').trim();
  const avisSecondaire = AVIS_SECONDAIRES.includes(avis) ? avis : null;

  const boutonAvis = (opt, extraStyle, onPress) => {
    const c = avisChipColor(opt); const selected = avis === opt;
    return <TouchableOpacity key={opt} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${field.cle} : ${opt}`}
      style={[styles.avisChip, { flex: 0, minHeight: CIBLE_MIN, paddingVertical: 0, paddingHorizontal: 0, borderRadius: 10 }, extraStyle, selected && { backgroundColor: c.bg, borderColor: c.border }]}
      onPress={onPress || (() => choisirAvisRapide(opt))}>
      <Text style={[styles.avisChipText, { fontSize: 12.5 }, selected && { color: c.text }]}>{opt}</Text>
    </TouchableOpacity>;
  };

  const suggestions = suggestionsCommentaire(field.cle, avis);
  const appliquerSuggestion = (texte) => {
    hapticTick();
    const v = String(commentaireSimple || '').trim() === texte ? '' : texte;
    setCommentaire(v); setCommentaireSimple(v); onEtatChange?.({ avis, commentaire: v });
    flushCommentaireSimple().catch(() => {});
  };
  // Commentaire affiché sous la ligne : tous les avis ; pour un N.S, seulement
  // la précision libre (une cause choisie porte déjà le texte de la réserve).
  // The measured value is already in its box on the row: the comment line
  // shows only what follows it (« pH 8,4 » was displayed twice, banc 05/12).
  const commentaireSansMesure = mesure && avis !== 'N.S' ? commentaireAvecMesure(commentaire, mesure, '') : String(commentaire || '').trim();
  const commentaireLigne = aCommentaire && avis && (avis !== 'N.S' || critereChoisi === null) ? commentaireSansMesure : '';
  const noteActive = !!commentaireLigne;

  return <View style={styles.controlRow}>
    {/* Ligne compacte (48 dp, cible tactile minimale) : intitulé + note + S / N.S / … ; le détail s'édite dans la fiche. */}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: CIBLE_MIN }}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${libelle}, ouvrir le détail${noteActive ? ', commentaire présent' : ''}`} onPress={ouvrirFiche} onLongPress={() => ouvrirAideReglementaire({ trameId, visiteId, sectionCode, cle: field.cle })} delayLongPress={APPUI_LONG_MS} activeOpacity={0.6} style={{ flex: 1, minWidth: 0, minHeight: CIBLE_MIN, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {/* flex: 1, not flexShrink: Android measured « T° départ » 1 px too narrow and drew « T° » only (banc terrain 05/12). */}
        <Text style={[styles.controlLabel, { flex: 1, fontSize: 14, lineHeight: 18 }, avis === 'S' && { color: COLORS.inkSoft }]}>{libelle}</Text>
        <CvcIcon name="note" size={14} color={noteActive ? COLORS.orange : COLORS.inkFaint} strokeWidth={2.1} />
      </TouchableOpacity>
      {mesure && avis !== 'N.S' ? <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0, minHeight: CIBLE_MIN, width: 78, borderRadius: 10, borderWidth: 1, borderColor: mesureTexte ? COLORS.orange : COLORS.line, backgroundColor: COLORS.white, paddingHorizontal: 6 }}>
        <TextInput
          ref={selectionMesure.ref}
          accessibilityLabel={`${libelle} : valeur mesurée${mesure === 'pH' ? '' : ' en °C'}`}
          value={mesureTexte}
          onChangeText={(v) => { mesureEditionRef.current = true; setMesureTexte(v.replace(/[^0-9.,-]/g, '')); }}
          onFocus={selectionMesure.onFocus}
          onPressOut={selectionMesure.onPressOut}
          onBlur={() => { sauverMesure().catch((e) => console.warn('Mesure non enregistrée', e)); }}
          onSubmitEditing={() => { sauverMesure().catch((e) => console.warn('Mesure non enregistrée', e)); }}
          keyboardType="decimal-pad"
          maxLength={5}
          placeholder="—"
          placeholderTextColor={COLORS.inkFaint}
          style={{ flex: 1, minWidth: 0, paddingVertical: 4, fontSize: 15, fontFamily: FONTS.bold, color: COLORS.ink, textAlign: 'right' }}
        />
        <Text style={{ marginLeft: 3, fontSize: 12, fontFamily: FONTS.bodySemi, color: COLORS.inkSoft }}>{mesure === 'pH' ? 'pH' : '°C'}</Text>
      </View> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <ControlPhotoInline visiteId={visiteId} entiteKey={controleKey} label={field.cle} avis={avis} />
        {boutonAvis('S', { width: CIBLE_MIN })}
        {boutonAvis('N.S', { width: 52 })}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={avisSecondaire ? `${field.cle} : ${avisSecondaire}, autres avis` : 'Autres avis : N.R, S.O, N.V'}
          onPress={() => setAutresAvis((v) => !v)}
          style={[styles.avisChip, { flex: 0, minHeight: CIBLE_MIN, width: avisSecondaire ? 52 : CIBLE_MIN, paddingVertical: 0, paddingHorizontal: 0, borderRadius: 10 }, avisSecondaire && { backgroundColor: COLORS.line, borderColor: COLORS.inkFaint }]}>
          {avisSecondaire ? <Text style={[styles.avisChipText, { fontSize: 12.5, color: COLORS.inkSoft }]}>{avisSecondaire}</Text>
            : <CvcIcon name="more" size={16} color={COLORS.inkSoft} strokeWidth={2.2} />}
        </TouchableOpacity>
      </View>
    </View>
    {autresAvis ? <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 4, marginBottom: 4 }}>
      {AVIS_SECONDAIRES.map((opt) => boutonAvis(opt, { width: 50 }))}
    </View> : null}
    <ControlPhotoAction visiteId={visiteId} entiteKey={controleKey} label={field.cle} avis={avis} enLigne />
    {avis === 'N.S' ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Non-conformité : ${causeAffichee}, modifier`} onPress={ouvrirFiche} activeOpacity={0.75}
      style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, minHeight: CIBLE_MIN, paddingHorizontal: 12, borderRadius: CIBLE_MIN / 2, borderWidth: 1, borderColor: COLORS.red, backgroundColor: COLORS.redBg }}>
      <Text numberOfLines={1} style={{ maxWidth: 220, fontSize: 12, fontFamily: FONTS.bodyBold, color: COLORS.red }}>{causeAffichee}</Text>
      <CvcIcon name="chevron-right" size={13} color={COLORS.red} strokeWidth={2.4} />
    </TouchableOpacity> : null}
    {commentaireLigne ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Commentaire : ${commentaireLigne}, modifier`} onPress={ouvrirFiche} activeOpacity={0.7} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginBottom: 6, paddingRight: 8 }}>
      <View style={{ marginTop: 2 }}><CvcIcon name="note" size={12} color={COLORS.orangeDark} strokeWidth={2.2} /></View>
      <Text numberOfLines={2} style={{ flex: 1, fontSize: 12, lineHeight: 16, color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium }}>{commentaireLigne}</Text>
    </TouchableOpacity> : null}

    <Modal visible={fiche} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={fermerFiche}>
      {/* Mesure du recouvrement réel par le clavier (Android bord à bord). */}
      <KeyboardOverlay insetBas>
        <View style={[styles.modalSheet, { maxHeight: '92%', width: '100%' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
            <Text style={{ flex: 1, fontSize: 16, lineHeight: 21, fontFamily: FONTS.bold, color: COLORS.ink }}>{field.cle}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={fermerFiche} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ width: CIBLE_MIN, height: CIBLE_MIN, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg }}>
              <CvcIcon name="close" size={18} color={COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
          <View style={styles.avisGroup}>
            {AVIS_OPTIONS.map((opt) => {
              const c = avisChipColor(opt); const selected = avis === opt;
              return <TouchableOpacity key={opt} style={[styles.avisChip, selected && { backgroundColor: c.bg, borderColor: c.border }]} onPress={() => choisirAvis(opt)}>
                <Text style={[styles.avisChipText, selected && { color: c.text }]}>{opt}</Text>
              </TouchableOpacity>;
            })}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ marginTop: 4 }}>
            <ControlPhotoAction visiteId={visiteId} entiteKey={controleKey} label={field.cle} avis={avis} detail />

    {avis && avis !== 'N.S' && <View style={[styles.criterePanel, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {libelleEtat ? <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: palette.text, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 8 }}>
        <Text style={{ color: palette.text, fontSize: 11, fontFamily: FONTS.bold }}>{libelleEtat}</Text>
      </View> : null}
      {suggestions.length ? <View style={[styles.critereChips, { marginBottom: 8 }]}>
        {suggestions.map((texte) => {
          const pris = String(commentaireSimple || '').trim() === texte;
          return <TouchableOpacity key={texte} accessibilityRole="button" accessibilityState={{ selected: pris }} onPress={() => appliquerSuggestion(texte)}
            style={[styles.critereChip, { borderColor: COLORS.green, backgroundColor: pris ? COLORS.green : '#FFFFFF' }]}>
            <Text style={[styles.critereChipText, { color: pris ? COLORS.white : COLORS.green }]}>{texte}</Text>
          </TouchableOpacity>;
        })}
      </View> : null}
      <Text style={[styles.criterePanelLabel, { color: palette.text }]}>Commentaire facultatif</Text>
      <TextInput
        style={[styles.input, { minHeight: 60, textAlignVertical: 'top', backgroundColor: '#fff' }]}
        multiline
        value={commentaireSimple}
        onChangeText={(v) => { setCommentaire(v); setCommentaireSimple(v); onEtatChange?.({ avis, commentaire: v }); }}
        onBlur={() => flushCommentaireSimple().catch(() => {})}
        placeholder="Ajouter un commentaire, même si le contrôle est satisfaisant…"
      />
    </View>}

    {avis === 'N.S' && <View style={styles.criterePanel}>
      {options.length > 0 && <>
        <Text style={styles.criterePanelLabel}>Cause</Text>
        <View style={styles.critereChips}>
          {options.map((opt, idx) => <TouchableOpacity key={`${categorieKey}-${idx}`} style={[styles.critereChip, critereChoisi === idx && styles.critereChipPicked]} onPress={() => choisirCritere(opt, idx)}>
            <Text style={[styles.critereChipText, critereChoisi === idx && styles.critereChipTextPicked]}>{libelleCritere(opt.critere)}</Text>
          </TouchableOpacity>)}
          <TouchableOpacity style={[styles.critereChip, styles.critereChipCustom, modeLibre && styles.critereChipPicked]} onPress={() => { setModeLibre(true); setCritereChoisi(null); }}>
            <Text style={[styles.critereChipText, modeLibre && styles.critereChipTextPicked]}>Autre</Text>
          </TouchableOpacity>
        </View>
      </>}
      {critereChoisi !== null && remarque ? <EditionReserve remarque={remarque} onPatch={patchReserve} perimetreAutomatique={perimetreAutomatique} /> : null}
      {(critereChoisi === null || modeLibre || options.length === 0) && <Text style={[styles.criterePanelLabel, { marginTop: 8 }]}>Précision libre</Text>}
      {(critereChoisi === null || modeLibre || options.length === 0) && !String(libre || '').trim() ? <PhrasesReserve titre="Début de phrase · organe puis constat" onPhrase={(v) => { setCommentaire(v); setLibre(v); onEtatChange?.({ avis: 'N.S', commentaire: v }); }} /> : null}
      {(critereChoisi === null || modeLibre || options.length === 0) && <TextInput style={[styles.input, { height: 60 }]} placeholder="Précision libre sur la non-conformité…" multiline value={libre} onChangeText={(v) => { setCommentaire(v); setLibre(v); onEtatChange?.({ avis: 'N.S', commentaire: v }); }} onBlur={() => flushLibre().catch(() => {})} />}

    </View>}
          </ScrollView>
          <TouchableOpacity accessibilityRole="button" onPress={fermerFiche} activeOpacity={0.85} style={[styles.btnPrimary, { flex: 0, marginTop: 10 }]}>
            <Text style={styles.btnPrimaryText}>Terminé</Text>
          </TouchableOpacity>
        </View>
      </KeyboardOverlay>
    </Modal>
  </View>;
});
