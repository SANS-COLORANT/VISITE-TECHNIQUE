/** Contrôle à présélections générique : avis + commentaire pour chaque état, réserve uniquement si nécessaire. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, styles, FONTS, CIBLE_MIN } from './styles.js';
import { upsertControlePartiel } from './controlDb.js';
import { listerRemarquesVisite, upsertRemarquePrescription, supprimerRemarqueControle } from './remarkDb.js';
import { ControlPhotoAction } from './ControlPhotoAction.js';
import { useDurableAutosave } from './durableAutosave.js';
import { feedback, hapticTick } from './fieldFeedback.js';
import { ouvrirAideReglementaire } from './AideReglementaire.js';
import { PhrasesReserve } from './ReserveSaisie.js';

const AVIS_OPTIONS = ['S', 'N.S', 'N.R', 'S.O', 'N.V'];

function avisChipColor(opt) {
  if (opt === 'S') return { bg: COLORS.greenBg, border: COLORS.green, text: COLORS.green };
  if (opt === 'N.S') return { bg: COLORS.redBg, border: COLORS.red, text: COLORS.red };
  return { bg: COLORS.line, border: COLORS.inkFaint, text: COLORS.inkSoft };
}

function palettePanel(avis) {
  if (avis === 'S') return { bg: COLORS.greenBg, border: COLORS.green, text: COLORS.green, picked: COLORS.green };
  if (avis === 'N.S') return { bg: COLORS.redBg, border: '#F4C7C7', text: COLORS.red, picked: COLORS.red };
  return { bg: COLORS.bg, border: COLORS.line, text: COLORS.inkSoft, picked: COLORS.inkSoft };
}

function libelleEtat(avis) {
  if (avis === 'S') return 'Fonctionnel / satisfaisant';
  if (avis === 'N.S') return 'Anomalie / non satisfaisant';
  if (avis === 'S.O') return 'Sans objet / non présent';
  if (avis === 'N.R') return 'Non réalisé / non testable';
  if (avis === 'N.V') return 'Non visible / inaccessible';
  return null;
}

export const PresetControleGenerique = React.memo(function PresetControleGenerique({ visiteId, sectionCode, field, etatInitial, onSaved, onEtatChange, displayLabel, trameId = 'icpe_v1' }) {
  const controleKey = `${sectionCode}||${field.cle}`;
  const label = displayLabel || field.cle;
  const trameLabel = field.trameLabel || (field.preAllumage ? 'Pré-allumage' : 'Visite');
  const [avis, setAvis] = useState(etatInitial?.avis || null);
  const avisRef = useRef(etatInitial?.avis || null);
  const [remarque, setRemarque] = useState(null);
  const [presetChoisi, setPresetChoisi] = useState(null);
  const presets = useMemo(() => field?.presets || {}, [field]);
  const options = avis ? (presets[avis] || []) : [];
  const palette = palettePanel(avis);
  // Keep the VMC behaviour for other trames; REMAR alone gets a short S card
  // and capture on satisfactory or non-applicable observations.
  const isRemar = trameId === 'remar_v1' || field?.trameLabel === 'TRAME REMAR';
  const [remarSExpanded, setRemarSExpanded] = useState(false);
  const satisfiedFolded = isRemar && avis === 'S' && !remarSExpanded;

  const notifier = useCallback((patch) => {
    onEtatChange?.(patch);
    onSaved?.();
  }, [onEtatChange, onSaved]);

  const persisterCommentaire = useCallback(async (value) => {
    const texte = String(value || '').trim();
    const avisCourant = avisRef.current;
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: avisCourant, commentaire: texte });
    if (avisCourant === 'N.S') {
      const prescription = {
        poste: remarque?.poste || field.poste || trameLabel,
        prestation: texte || `Anomalie constatée sur ${label} — à préciser.`,
        delai: remarque?.delai ?? null,
        estimatif: remarque?.estimatif ?? null,
      };
      const origine = `${trameLabel} — ${label} — Autre`;
      const id = await upsertRemarquePrescription(visiteId, controleKey, prescription, origine);
      setRemarque({ ...(remarque || {}), id, visite_id: visiteId, controle_key: controleKey, origine, ...prescription });
    } else {
      await supprimerRemarqueControle(visiteId, controleKey);
      setRemarque(null);
    }
    notifier({ avis: avisCourant, commentaire: texte });
  }, [visiteId, sectionCode, field, label, trameLabel, controleKey, remarque, notifier]);

  const [commentaire, setCommentaire, flushCommentaire, , adopterCommentairePersiste] = useDurableAutosave(
    etatInitial?.commentaire || '',
    persisterCommentaire,
    320
  );

  useEffect(() => { avisRef.current = etatInitial?.avis || null; setAvis(avisRef.current); }, [etatInitial?.avis]);

  useEffect(() => {
    let alive = true;
    listerRemarquesVisite(visiteId).then((rows) => {
      if (!alive) return;
      setRemarque((rows || []).find((r) => r.controle_key === controleKey) || null);
    }).catch(console.warn);
    return () => { alive = false; };
  }, [visiteId, controleKey]);

  useEffect(() => {
    if (!avis || !commentaire) { setPresetChoisi(null); return; }
    const idx = (presets[avis] || []).findIndex((p) => p.commentaire === commentaire);
    setPresetChoisi(idx >= 0 ? idx : null);
  }, [avis, commentaire, presets]);

  const appliquerPreset = useCallback(async (val, opt, idx = 0) => {
    const texte = opt?.commentaire || '';
    setPresetChoisi(idx);
    setCommentaire(texte);
    onEtatChange?.({ avis: val, commentaire: texte });
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: val, commentaire: texte });
    if (val === 'N.S') {
      const prescription = {
        poste: opt?.poste || field.poste || trameLabel,
        prestation: opt?.reserve || texte || `Anomalie constatée sur ${label} — à préciser.`,
        delai: opt?.delai ?? null,
        estimatif: opt?.estimatif ?? null,
      };
      const origine = `${trameLabel} — ${label}${opt?.label ? ` — ${opt.label}` : ''}`;
      const id = await upsertRemarquePrescription(visiteId, controleKey, prescription, origine);
      setRemarque({ id, visite_id: visiteId, controle_key: controleKey, origine, ...prescription });
    } else {
      await supprimerRemarqueControle(visiteId, controleKey);
      setRemarque(null);
    }
    adopterCommentairePersiste(texte);
    notifier({ avis: val, commentaire: texte });
  }, [visiteId, sectionCode, field, label, trameLabel, controleKey, notifier, setCommentaire, adopterCommentairePersiste, onEtatChange]);

  const choisirAvis = useCallback(async (val) => { hapticTick();
    if (val === avis) return;
    setRemarSExpanded(false);
    avisRef.current = val;
    setAvis(val);
    setPresetChoisi(null);
    const valOptions = presets[val] || [];
    if (val !== 'N.S' && valOptions.length > 0) {
      await appliquerPreset(val, valOptions[0], 0);
      return;
    }
    setCommentaire('');
    onEtatChange?.({ avis: val, commentaire: '' });
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: val, commentaire: '' });
    if (val === 'N.S') {
      const prescription = { poste: field.poste || trameLabel, prestation: `Anomalie constatée sur ${label} — à préciser.`, delai: null, estimatif: null };
      const origine = `${trameLabel} — ${label} — À préciser`;
      const id = await upsertRemarquePrescription(visiteId, controleKey, prescription, origine);
      setRemarque({ id, visite_id: visiteId, controle_key: controleKey, origine, ...prescription });
    } else {
      await supprimerRemarqueControle(visiteId, controleKey);
      setRemarque(null);
    }
    adopterCommentairePersiste('');
    notifier({ avis: val, commentaire: '' });
  }, [avis, presets, appliquerPreset, visiteId, sectionCode, field, label, trameLabel, controleKey, notifier, setCommentaire, adopterCommentairePersiste, onEtatChange]);

  const choisirPreset = useCallback(async (opt, idx) => appliquerPreset(avis, opt, idx), [avis, appliquerPreset]);

  return <View style={styles.controlRow}>
    <View style={styles.controlTop}>
      <Text style={styles.controlLabel} onLongPress={() => ouvrirAideReglementaire({ trameId, visiteId, sectionCode, cle: field.cle })}>{label}</Text>
      <View style={styles.avisGroup}>
        {AVIS_OPTIONS.map((opt) => {
          const c = avisChipColor(opt); const selected = avis === opt;
          return <TouchableOpacity key={opt} style={[styles.avisChip, selected && { backgroundColor: c.bg, borderColor: c.border }]} onPress={() => choisirAvis(opt)}>
            <Text style={[styles.avisChipText, selected && { color: c.text }]}>{opt}</Text>
          </TouchableOpacity>;
        })}
      </View>
    </View>
    <ControlPhotoAction visiteId={visiteId} entiteKey={controleKey} label={label} avis={avis} />
    {avis && <View style={[styles.criterePanel, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {satisfiedFolded ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 35 }}>
          <Text numberOfLines={2} style={{ flex: 1, minWidth: 0, fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: COLORS.green }}>
            {commentaire || 'Satisfaisant · commentaire à renseigner'}
          </Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Modifier le commentaire : ${label}`}
            onPress={() => setRemarSExpanded(true)} hitSlop={8}
            style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderRadius: 12, borderColor: COLORS.green }}>
            <Text style={{ color: COLORS.green, fontFamily: FONTS.bold, fontSize: 11 }}>Modifier</Text>
          </TouchableOpacity>
        </View>
      ) : <>
      <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: palette.text, backgroundColor: palette.bg, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 8 }}>
        <Text style={{ color: palette.text, fontFamily: FONTS.bold, fontSize: 11 }}>{libelleEtat(avis)}</Text>
      </View>
      {options.length > 0 && <>
        <Text style={[styles.criterePanelLabel, { color: palette.text }]}>{avis === 'N.S' ? 'Anomalie constatée' : avis === 'S' ? 'Commentaire rapide' : 'Motif / commentaire rapide'}</Text>
        <View style={styles.critereChips}>
          {options.map((opt, idx) => <TouchableOpacity key={`${field.cle}-${avis}-${idx}`} style={[styles.critereChip, { borderColor: palette.text }, presetChoisi === idx && { backgroundColor: palette.picked, borderColor: palette.picked }]} onPress={() => choisirPreset(opt, idx)}>
            <Text style={[styles.critereChipText, { color: presetChoisi === idx ? COLORS.white : palette.text }]}>{opt.label}</Text>
          </TouchableOpacity>)}
        </View>
      </>}
      {avis === 'N.S' && !String(commentaire || '').trim() ? <View style={{ marginTop: 8 }}><PhrasesReserve onPhrase={(v) => { setCommentaire(v); setPresetChoisi(null); onEtatChange?.({ avis, commentaire: v }); }} /></View> : null}
      <TextInput
        style={[styles.input, { marginTop: 8, minHeight: 64, textAlignVertical: 'top', backgroundColor: '#fff' }]}
        multiline
        value={commentaire}
        onChangeText={(v) => { setCommentaire(v); setPresetChoisi(null); onEtatChange?.({ avis, commentaire: v }); }}
        onBlur={() => flushCommentaire().catch(console.warn)}
        placeholder="Commentaire technique…"
      />
      {avis === 'N.S' && remarque ? <View style={styles.prestationResult}><Text style={styles.criterePanelLabel}>Réserve de cette visite</Text><Text style={styles.prestationText}>{remarque.prestation}</Text></View> : null}
      {isRemar && avis === 'S' ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Replier le commentaire satisfaisant"
        onPress={() => setRemarSExpanded(false)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingVertical: 8 }}>
        <Text style={{ color: COLORS.green, fontFamily: FONTS.bodySemi, fontSize: 11 }}>Replier le commentaire</Text>
      </TouchableOpacity> : null}
      </>}

    </View>}
  </View>;
});
