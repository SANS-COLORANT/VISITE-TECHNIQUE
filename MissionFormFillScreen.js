/**
 * Saisie d'une fiche de trame.
 *
 * Chaque modification est enregistrée automatiquement (règle 10 : on peut
 * quitter et reprendre sans perte). Les conditions masquent ou affichent les
 * champs en direct, les calculs se mettent à jour, les seuils et les champs
 * obligatoires sont signalés sans jamais bloquer. « Terminer » crée les
 * réserves des avis non conformes qui le demandent.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CIBLE_MIN, COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { ButtonGlow } from './ButtonGlow.js';
import { showToast } from './PremiumDialogs.js';
import { hapticSuccess, hapticTick } from './fieldFeedback.js';
import { missionSheetStore } from './missionSheetStore.js';
import { capturerPhotoMission } from './missionMediaDb.js';
import { demarrerDicteeLocale } from './missionNativeTools.js';
import { enregistrerDicteeContexte } from './missionVisitQualityDb.js';
import { champRevu, computeFormValues, ecartPrecedent, fieldOptions, formatFieldValue, formatTableCell, initialTableRows, isEmptyValue, normaliserHeure, normalizeFormFields, nouvelIdLigne, prefillValues, reprendreValeurs, summarizeEntry, texteEcart, VERDICTS } from './missionFormEngine.js';
import { BarcodeInput, CompanyInput, FileInput, SignatureInput } from './MissionFormTerrainInputs.js';
import { missionDate } from './missionLabels.js';
import { ajouterEntrepriseMission, enregistrerFiche, lireContexteFiche, lireFiche, lireFichePrecedente, lireTrame, listerEntreprisesMission, listerListesRef, listerReservesOuvertes, rouvrirFiche, terminerFiche } from './missionFormsDb.js';
import { ProgressBar, SHEET_TONES, SHEET_TYPE, SheetButton, SheetChip, SheetErgoProvider, StatusPill, useSheetErgo } from './missionSheetUi.js';

const errorText = (e) => String(e?.message || e || 'Erreur inconnue');
const SAVE_DELAY = 500;
const deux = (n) => String(n).padStart(2, '0');
// Date et heure locales de la tablette (toISOString donnerait l'heure UTC).
const todayIso = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const nowHeure = (d = new Date()) => `${deux(d.getHours())}:${deux(d.getMinutes())}`;

// Dernière fois : valeur de la fiche précédente de la même cible (même Mission,
// sinon Mission passée sur le même site / local / équipement).
const SANS_DERNIERE = new Set(['section', 'photo', 'signature', 'file', 'table']);

function FieldShell({ field, missing, outOfRange, repris = false, onRevu, avant, valeur, derniere = '', quand = '', onMeme, ecart = null, children }) {
  // Nombre ou pourcentage repris : l'ancienne valeur reste lisible (« avant 40 % »).
  const evolution = avant != null && avant !== '' && String(avant) !== String(valeur ?? '') ? formatFieldValue(field, avant) : '';
  const actuelle = formatFieldValue(field, valeur);
  const rappel = !evolution && !repris && derniere && derniere !== actuelle ? derniere : '';
  return (
    <View style={[s.field, missing && s.fieldMissing, repris && s.fieldRepris]}>
      <View style={s.inline}>
        <Text style={[SHEET_TYPE.bodyStrong, { flex: 1 }]}>{field.label}{field.required ? <Text style={{ color: SHEET_TONES.danger.fg }}> *</Text> : null}</Text>
        {/* Repris de la fiche précédente : à revoir, ou « Inchangé » en un toucher. */}
        {repris ? <SheetChip icon="check" label="Inchangé" tone="neutral" onPress={onRevu} accessibilityLabel={`${field.label} inchangé depuis la fiche précédente`} /> : null}
        {!repris && rappel && onMeme && isEmptyValue(valeur) ? <SheetChip icon="check" label="Même valeur" tone="neutral" onPress={onMeme} accessibilityLabel={`${field.label} : même valeur que la dernière fois, ${derniere}`} /> : null}
      </View>
      {repris ? <Text style={[SHEET_TYPE.meta, { color: SHEET_TONES.warning.fg }]}>Repris de la fiche précédente · à revoir</Text> : null}
      {evolution ? <Text style={SHEET_TYPE.meta}>Fiche précédente : {evolution}</Text> : null}
      {rappel ? <Text style={SHEET_TYPE.meta} numberOfLines={3}>Dernière fois{quand ? ` (${quand})` : ''} : {rappel}</Text> : null}
      {ecart?.fort ? <Text style={[SHEET_TYPE.meta, { color: SHEET_TONES.warning.fg }]}>Écart avec la dernière fois : {texteEcart(field, ecart)}</Text> : null}
      {field.help ? <Text style={SHEET_TYPE.meta}>{field.help}</Text> : null}
      {children}
      {outOfRange ? <Text style={[SHEET_TYPE.meta, { color: SHEET_TONES.warning.fg }]}>Hors seuil ({field.min ?? '…'} – {field.max ?? '…'}{field.unit ? ` ${field.unit}` : ''})</Text> : null}
      {missing ? <Text style={[SHEET_TYPE.meta, { color: SHEET_TONES.danger.fg }]}>À renseigner</Text> : null}
    </View>
  );
}

const POURCENTS = [0, 25, 50, 75, 100];

/**
 * Tableau à lignes : une carte par ligne (lot, entreprise, % d'avancement…).
 * Pourcentage en un toucher (0 / 25 / 50 / 75 / 100) ou au clavier ; après
 * une reprise, l'ancienne valeur s'affiche à côté (« avant 40 % »).
 */
/** Photos d'une ligne : rangées sur la cible de la fiche, légendées par la ligne. */
function RowPhotos({ label, value, onChange, missionId, entry, onAnnoter }) {
  const [busy, setBusy] = useState(false);
  const photos = Array.isArray(value) ? value : [];
  const take = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const photo = await capturerPhotoMission({ missionId, visitId: entry?.visit_id || null, label, type: 'trame', siteId: entry?.target_type === 'site' ? entry.target_id : null, locationId: entry?.target_type === 'location' ? entry.target_id : null, equipmentId: entry?.target_type === 'equipment' ? entry.target_id : null });
      if (photo) onChange([...photos, { id: photo.id, uri: photo.thumbnailUri || photo.fileUri }]);
    } catch (e) {
      Alert.alert('Photo impossible', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={s.wrap}>
      {photos.map((p, i) => (
        <TouchableOpacity key={p.id} accessibilityRole="button" accessibilityLabel={`Annoter la photo ${i + 1} · ${label}`} onPress={() => onAnnoter?.(p.id)} disabled={!onAnnoter}>
          <Image source={{ uri: p.uri }} style={s.thumbSmall} />
        </TouchableOpacity>
      ))}
      <SheetButton icon="camera" label={busy ? 'Appareil photo…' : photos.length ? 'Ajouter' : 'Photo'} onPress={take} />
    </View>
  );
}

function TableInput({ field, value, onChange, reserves = [], missionId, entry, onAnnoter }) {
  const cols = field.columns || [];
  const rows = Array.isArray(value) && value.length ? value : initialTableRows(field, { reserves });
  const setCell = (index, key, cell) => onChange(rows.map((row, i) => (i === index ? { ...row, [key]: cell } : row)));
  // Une ligne remplie ne part pas sur une touche de trop : confirmation. Vide : retirée tout de suite.
  const removeRow = (index) => {
    const retirer = () => onChange(rows.filter((_, i) => i !== index));
    const row = rows[index] || {};
    const remplie = Object.entries(row).some(([k, v]) => !k.startsWith('__') && !isEmptyValue(v));
    if (!remplie) { retirer(); return; }
    const nom = row.__ligne || row[cols[0]?.key] || `ligne ${index + 1}`;
    Alert.alert(`Retirer « ${nom} » ?`, 'Ce qui est saisi sur cette ligne sera effacé de la fiche.', [
      { text: 'Garder', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: retirer },
    ]);
  };
  if (!cols.length) return <Text style={SHEET_TYPE.meta}>Ce tableau n’a pas encore de colonne.</Text>;
  return (
    <View style={{ gap: 10 }}>
      {field.rowSource === 'reserves' && !(Array.isArray(value) && value.length) ? (
        <Text style={SHEET_TYPE.meta}>{reserves.length ? `${reserves.length} réserve(s) encore ouverte(s) sur la Mission.` : 'Aucune réserve ouverte sur la Mission : ajoute les lignes à la main.'}</Text>
      ) : null}
      {rows.map((row, index) => (
        <View key={index} style={s.tableRow}>
          <View style={s.inline}>
            {row.__ligne && !row[cols[0].key]
              ? <Text style={[SHEET_TYPE.bodyStrong, { flex: 1 }]} numberOfLines={2}>{row.__ligne}</Text>
              : <TextInput value={row[cols[0].key] == null ? '' : String(row[cols[0].key])} onChangeText={(v) => setCell(index, cols[0].key, v)} placeholder={cols[0].label} placeholderTextColor={COLORS.inkFaint} style={[s.input, { flex: 1, minHeight: CIBLE_MIN }]} accessibilityLabel={`${cols[0].label}, ligne ${index + 1}`} />}
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Retirer la ligne ${index + 1}`} onPress={() => removeRow(index)} style={s.rowDelete}>
              <CvcIcon name="trash" size={18} color={COLORS.inkSoft} />
            </TouchableOpacity>
          </View>
          {cols.slice(1).map((col) => {
            const cell = row[col.key];
            const avant = row.__avant?.[col.key];
            const label = `${col.label}${tableRowLabelText(cols, row) ? `, ${tableRowLabelText(cols, row)}` : ''}`;
            return (
              <View key={col.key} style={{ gap: 6 }}>
                <Text style={SHEET_TYPE.meta}>{col.label}{avant != null && String(avant) !== String(cell ?? '') ? `  ·  avant ${formatTableCell(col, avant)}` : ''}</Text>
                {col.help ? <Text style={SHEET_TYPE.meta}>{col.help}</Text> : null}
                {col.type === 'photo' ? (
                  <RowPhotos label={[field.label, tableRowLabelText(cols, row)].filter(Boolean).join(' · ')} value={cell} onChange={(v) => setCell(index, col.key, v)} missionId={missionId} entry={entry} onAnnoter={onAnnoter} />
                ) : col.type === 'date' ? (
                  <View style={s.inline}>
                    <TextInput value={cell == null ? '' : String(cell)} onChangeText={(v) => setCell(index, col.key, v)} placeholder="AAAA-MM-JJ" placeholderTextColor={COLORS.inkFaint} style={[s.input, { flex: 1, minHeight: CIBLE_MIN }]} accessibilityLabel={label} />
                    <SheetButton label="Aujourd’hui" onPress={() => setCell(index, col.key, todayIso())} />
                  </View>
                ) : col.type === 'select' ? (
                  <View style={s.wrap}>{(col.options || []).map((opt) => <SheetChip key={opt} label={opt} active={cell === opt} onPress={() => setCell(index, col.key, cell === opt ? null : opt)} />)}</View>
                ) : col.type === 'percent' ? (
                  <View style={s.wrap}>
                    {POURCENTS.map((p) => <SheetChip key={p} label={`${p} %`} active={Number(cell) === p && cell !== '' && cell != null} onPress={() => setCell(index, col.key, p)} accessibilityLabel={`${label} ${p} %`} />)}
                    <TextInput value={cell == null ? '' : String(cell)} onChangeText={(v) => setCell(index, col.key, v)} keyboardType="decimal-pad" placeholder="%" placeholderTextColor={COLORS.inkFaint} style={[s.input, { width: 84, minHeight: CIBLE_MIN }]} accessibilityLabel={`${label} en %`} />
                  </View>
                ) : (
                  <View style={s.inline}>
                    <TextInput value={cell == null ? '' : String(cell)} onChangeText={(v) => setCell(index, col.key, v)} keyboardType={col.type === 'number' ? 'decimal-pad' : 'default'} placeholder={col.label} placeholderTextColor={COLORS.inkFaint} style={[s.input, { flex: 1, minHeight: CIBLE_MIN }]} accessibilityLabel={label} />
                    {col.unit ? <Text style={s.unit}>{col.unit}</Text> : null}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}
      <SheetButton icon="plus" label="Ajouter une ligne" onPress={() => onChange([...rows, { __id: nouvelIdLigne() }])} />
    </View>
  );
}

const tableRowLabelText = (cols, row) => String((cols[0] && row[cols[0].key]) || row.__ligne || '').trim();

function PercentInput({ field, value, onChange, inputStyle }) {
  const actif = (p) => value !== '' && value != null && Number(value) === p;
  return (
    <View style={s.wrap}>
      {POURCENTS.map((p) => <SheetChip key={p} label={`${p} %`} active={actif(p)} onPress={() => onChange(actif(p) ? null : p)} accessibilityLabel={`${field.label} ${p} %`} />)}
      <TextInput value={value == null ? '' : String(value)} onChangeText={onChange} keyboardType="decimal-pad" placeholder="%" placeholderTextColor={COLORS.inkFaint} style={[inputStyle, { width: 96 }]} accessibilityLabel={`${field.label} en %`} />
    </View>
  );
}

function FieldInput({ field, value, onChange, lists, missionId, entry, companies, onAddCompany, reserves, onAnnoter }) {
  const ergo = useSheetErgo();
  const [busy, setBusy] = useState(false);
  const inputStyle = [s.input, { minHeight: ergo.target + 4 }];
  switch (field.type) {
    case 'text':
      return <TextInput value={value ?? ''} onChangeText={onChange} style={inputStyle} placeholderTextColor={COLORS.inkFaint} placeholder="Saisir" accessibilityLabel={field.label} />;
    case 'longtext':
      return <TextInput value={value ?? ''} onChangeText={onChange} multiline style={[s.input, { minHeight: 96, textAlignVertical: 'top' }]} placeholderTextColor={COLORS.inkFaint} placeholder="Saisir" accessibilityLabel={field.label} />;
    case 'number':
      return (
        <View style={s.inline}>
          <TextInput value={value == null ? '' : String(value)} onChangeText={onChange} keyboardType="decimal-pad" style={[inputStyle, { flex: 1 }]} placeholderTextColor={COLORS.inkFaint} placeholder="0" accessibilityLabel={`${field.label}${field.unit ? ` en ${field.unit}` : ''}`} />
          {field.unit ? <Text style={s.unit}>{field.unit}</Text> : null}
        </View>
      );
    case 'date':
      return (
        <View style={s.inline}>
          <TextInput value={value ?? ''} onChangeText={onChange} style={[inputStyle, { flex: 1 }]} placeholder="AAAA-MM-JJ" placeholderTextColor={COLORS.inkFaint} accessibilityLabel={field.label} />
          <SheetButton label="Aujourd’hui" onPress={() => onChange(todayIso())} />
        </View>
      );
    case 'time':
      return (
        <View style={s.inline}>
          {/* « 14h30 », « 1430 » deviennent « 14:30 » en quittant le champ. */}
          <TextInput value={value ?? ''} onChangeText={onChange} onEndEditing={(e) => { const h = normaliserHeure(e.nativeEvent.text); if (h && h !== value) onChange(h); }} keyboardType="decimal-pad" style={[inputStyle, { flex: 1 }]} placeholder="HH:MM" placeholderTextColor={COLORS.inkFaint} accessibilityLabel={field.label} />
          <SheetButton label="Maintenant" onPress={() => onChange(nowHeure())} />
        </View>
      );
    case 'percent':
      return <PercentInput field={field} value={value} onChange={onChange} inputStyle={inputStyle} />;
    case 'company':
      return <CompanyInput field={field} value={value} onChange={onChange} companies={companies} onAddCompany={onAddCompany} inputStyle={inputStyle} />;
    case 'barcode':
      return <BarcodeInput field={field} value={value} onChange={onChange} inputStyle={inputStyle} />;
    case 'file':
      return <FileInput field={field} value={value} onChange={onChange} missionId={missionId} entry={entry} />;
    case 'signature':
      return <SignatureInput field={field} value={value} onChange={onChange} />;
    case 'yesno':
      return (
        <View style={s.wrap}>
          <SheetChip label="Oui" active={value === true} onPress={() => onChange(value === true ? null : true)} />
          <SheetChip label="Non" active={value === false} onPress={() => onChange(value === false ? null : false)} />
        </View>
      );
    case 'select':
      return <View style={s.wrap}>{fieldOptions(field, lists).map((opt) => <SheetChip key={opt} label={opt} active={value === opt} onPress={() => onChange(value === opt ? null : opt)} />)}</View>;
    case 'multiselect': {
      const list = Array.isArray(value) ? value : [];
      return <View style={s.wrap}>{fieldOptions(field, lists).map((opt) => <SheetChip key={opt} icon={list.includes(opt) ? 'check' : null} label={opt} active={list.includes(opt)} onPress={() => onChange(list.includes(opt) ? list.filter((x) => x !== opt) : [...list, opt])} />)}</View>;
    }
    case 'verdict':
      return (
        <View style={s.wrap}>
          {VERDICTS.map((v) => <SheetChip key={v.key} label={v.label} tone={v.tone} active={value === v.key} onPress={() => onChange(value === v.key ? null : v.key)} />)}
          {value === 'nok' && field.reserveOnNok ? <Text style={[SHEET_TYPE.meta, { width: '100%' }]}>Une réserve sera créée en terminant la fiche.</Text> : null}
        </View>
      );
    case 'table':
      return <TableInput field={field} value={value} onChange={onChange} reserves={reserves} missionId={missionId} entry={entry} onAnnoter={onAnnoter} />;
    case 'calc':
      return <Text style={s.calc}>{value == null ? '—' : formatFieldValue(field, value)}</Text>;
    case 'photo': {
      const photos = Array.isArray(value) ? value : [];
      const take = async () => {
        if (busy) return;
        setBusy(true);
        try {
          const photo = await capturerPhotoMission({ missionId, visitId: entry?.visit_id || null, label: field.label, type: 'trame', phaseRole: field.photoRole || null, equipmentId: entry?.target_type === 'equipment' ? entry.target_id : null, siteId: entry?.target_type === 'site' ? entry.target_id : null, locationId: entry?.target_type === 'location' ? entry.target_id : null });
          if (photo) onChange([...photos, { id: photo.id, uri: photo.thumbnailUri || photo.fileUri }]);
        } catch (e) {
          Alert.alert('Photo impossible', errorText(e));
        } finally {
          setBusy(false);
        }
      };
      return (
        <View style={{ gap: 8 }}>
          {photos.length ? <View style={s.wrap}>{photos.map((p, i) => (
            <TouchableOpacity key={p.id} accessibilityRole="button" accessibilityLabel={`Annoter la photo ${i + 1} · ${field.label}`} onPress={() => onAnnoter?.(p.id)} disabled={!onAnnoter}>
              <Image source={{ uri: p.uri }} style={s.thumb} />
            </TouchableOpacity>
          ))}</View> : null}
          {photos.length && onAnnoter ? <Text style={SHEET_TYPE.meta}>Touche une photo pour l’annoter : cercle, flèche, zone, repère.</Text> : null}
          <SheetButton icon="camera" label={busy ? 'Appareil photo…' : photos.length ? 'Ajouter une photo' : 'Prendre une photo'} onPress={take} />
        </View>
      );
    }
    default:
      return null;
  }
}

export function MissionFormFillScreen({ navigation, route }) {
  const entryId = route?.params?.entryId;
  const missionId = route?.params?.missionId;
  const [entry, setEntry] = useState(null);
  const [form, setForm] = useState(null);
  const [lists, setLists] = useState([]);
  const [values, setValues] = useState({});
  const [saveState, setSaveState] = useState('saved');
  const [showMissing, setShowMissing] = useState(Boolean(route?.params?.showMissing));
  const [gesteBusy, setGesteBusy] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [precedente, setPrecedente] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [reserves, setReserves] = useState([]);
  const timer = useRef(null);
  const pending = useRef(null);
  const gloves = useMemo(() => missionSheetStore.getGloves(), []);

  useEffect(() => {
    (async () => {
      const e = await lireFiche(entryId);
      if (!e) return;
      const [f, l] = await Promise.all([lireTrame(e.form_id), listerListesRef()]);
      setEntry(e);
      setForm(f);
      setLists(l);
      let initiales = {};
      try { initiales = JSON.parse(e.values_json || '{}') || {}; } catch { initiales = {}; }
      // Contexte d'une fiche neuve (date de visite, client, référence, site) :
      // proposé une fois, jamais réécrit après un effacement volontaire.
      const contexte = await lireContexteFiche(e).catch(() => ({}));
      const avecContexte = e.status === 'done' ? initiales : prefillValues(normalizeFormFields(f?.fields_json), initiales, { ...contexte, visit_date: contexte.visit_date || todayIso() });
      setValues(avecContexte);
      if (avecContexte !== initiales) await enregistrerFiche(e.id, avecContexte).catch(() => {});
      setPrecedente(await lireFichePrecedente(entryId).catch(() => null));
      // Annuaire et réserves ouvertes : seulement si la trame en a l'usage.
      const champs = normalizeFormFields(f?.fields_json);
      if (champs.some((c) => c.type === 'company')) setCompanies(await listerEntreprisesMission(e.mission_id).catch(() => []));
      if (champs.some((c) => c.rowSource === 'reserves')) setReserves(await listerReservesOuvertes(e.mission_id).catch(() => []));
    })().catch((e) => Alert.alert('Fiche indisponible', errorText(e)));
  }, [entryId]);

  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (!pending.current) return;
    const next = pending.current;
    pending.current = null;
    try {
      await enregistrerFiche(entryId, next);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }, [entryId]);

  // Enregistrer avant de quitter l'écran : rien n'est perdu.
  useEffect(() => () => { flush(); }, [flush]);

  // Annoter une photo de la fiche : enregistrer d'abord, puis ouvrir l'écran d'annotation sur cette photo.
  const annoterPhoto = useCallback(async (photoId) => {
    await flush();
    navigation.navigate('MissionPhotoAnnotations', { missionId: missionId || entry?.mission_id, photoId });
  }, [flush, navigation, missionId, entry]);

  const fields = useMemo(() => normalizeFormFields(form?.fields_json), [form?.fields_json]);
  const summary = useMemo(() => summarizeEntry(fields, values), [fields, values]);

  const planifier = () => {
    setSaveState('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  };

  const setValue = (key, value) => {
    setValues((current) => {
      const next = champRevu({ ...current, [key]: value }, key);
      pending.current = next;
      return next;
    });
    planifier();
  };

  const ajouterEntreprise = async (nom) => {
    await ajouterEntrepriseMission({ missionId: entry.mission_id, company: nom });
    setCompanies(await listerEntreprisesMission(entry.mission_id).catch(() => companies));
  };

  const marquerRevu = (key) => {
    setValues((current) => {
      const next = champRevu(current, key);
      pending.current = next;
      return next;
    });
    hapticTick();
    planifier();
  };

  // « À revoir » ne compte que les champs affichés : un texte repris derrière une
  // condition non remplie (« Retards et causes ») n'est pas à revoir tant qu'il est caché.
  const reprisVisibles = (values.__repris || []).filter((k) => summary.visible.some((f) => f.key === k));
  // Rien de saisi ici : on peut repartir de la fiche précédente (suivi de travaux).
  const ficheVide = Object.entries(values).every(([k, v]) => k.startsWith('__') || isEmptyValue(v));
  const dateFiche = (e) => missionDate(e?.completed_at || e?.updated_at);
  const reprendre = () => {
    if (!precedente) return;
    let anciennes = {};
    try { anciennes = JSON.parse(precedente.values_json || '{}') || {}; } catch { anciennes = {}; }
    const reprises = reprendreValeurs(fields, anciennes, { de: precedente.id, le: precedente.completed_at || precedente.updated_at });
    const n = (reprises.__repris || []).length;
    if (!n) { showToast('La fiche précédente ne contient rien à reprendre (avis, photos et date restent à faire).', { title: 'Rien à reprendre' }); return; }
    setValues((current) => {
      const next = { ...reprises, ...Object.fromEntries(Object.entries(current).filter(([, v]) => !isEmptyValue(v))) };
      pending.current = next;
      return next;
    });
    hapticSuccess();
    showToast(`${n} champ(s) repris, marqués « à revoir ». Avis, photos et date restent à faire.`, { title: `Fiche du ${dateFiche(precedente)} reprise`, tone: 'success' });
    planifier();
  };

  const finish = async () => {
    if (finishing) return;
    const run = async () => {
      setFinishing(true);
      try {
        await flush();
        const result = await terminerFiche(entryId);
        hapticSuccess();
        const levees = (result.levees || []).filter((l) => l.statut === 'closed').length;
        const enCours = (result.levees || []).length - levees;
        const bilan = [
          result.reserves.length ? `${result.reserves.length} réserve(s) créée(s) depuis les avis non conformes.` : null,
          levees ? `${levees} réserve(s) clôturée(s).` : null,
          enCours ? `${enCours} réserve(s) passée(s) en cours.` : null,
        ].filter(Boolean).join(' ');
        showToast(bilan || 'Elle apparaît dans le rapport, l’Excel et les modèles Word.', { title: 'Fiche terminée', tone: 'success' });
        navigation.goBack();
      } catch (e) {
        Alert.alert('Fiche non terminée', errorText(e));
      } finally {
        setFinishing(false);
      }
    };
    if (summary.missing.length) {
      setShowMissing(true);
      Alert.alert(`${summary.missing.length} champ(s) obligatoire(s) vide(s)`, 'Tu peux terminer quand même et compléter plus tard.', [
        { text: 'Compléter', style: 'cancel' },
        { text: 'Terminer quand même', onPress: run },
      ]);
      return;
    }
    run();
  };

  // Photo et dictée en un geste, rangées sur la cible de la fiche (site, local, équipement).
  const cibleIds = () => ({
    siteId: entry?.target_type === 'site' ? entry.target_id : null,
    locationId: entry?.target_type === 'location' ? entry.target_id : null,
    equipmentId: entry?.target_type === 'equipment' ? entry.target_id : null,
  });
  const photoRapide = async () => {
    if (gesteBusy || !entry) return;
    setGesteBusy('photo');
    try {
      const photo = await capturerPhotoMission({ missionId: entry.mission_id, visitId: entry.visit_id || null, ...cibleIds(), label: `${form.label}${entry.target_label ? ` · ${entry.target_label}` : ''}`, type: 'trame' });
      if (photo) showToast(entry.target_label || form.label, { title: 'Photo rangée', tone: 'success' });
    } catch (e) {
      Alert.alert('Photo impossible', errorText(e));
    } finally {
      setGesteBusy('');
    }
  };
  const dicteeRapide = async () => {
    if (gesteBusy || !entry) return;
    setGesteBusy('dictee');
    try {
      const result = await demarrerDicteeLocale('fr-FR');
      const transcript = String(result?.text || '').trim();
      if (!transcript) return;
      await enregistrerDicteeContexte({ missionId: entry.mission_id, visitId: entry.visit_id || null, ...cibleIds(), transcript, where: [form.label, entry.target_label].filter(Boolean).join(' · ') });
      showToast(transcript, { title: 'Dictée rangée sur cette fiche', tone: 'success' });
    } catch (e) {
      Alert.alert('Dictée indisponible', errorText(e));
    } finally {
      setGesteBusy('');
    }
  };

  const reopen = async () => {
    await rouvrirFiche(entryId);
    setEntry((e) => ({ ...e, status: 'draft' }));
    hapticTick();
  };

  if (!entry || !form) return <View style={[{ flex: 1 }, missionStyles.screen]} />;
  const missing = new Set(showMissing ? summary.missing : []);
  const out = new Set(summary.outOfRange);
  // Comparer à la dernière fois : valeurs calculées de la fiche précédente.
  // (calcul simple, après le retour anticipé : pas de hook ici)
  const derniere = (() => {
    if (!precedente) return null;
    let v = {};
    try { v = JSON.parse(precedente.values_json || '{}') || {}; } catch { v = {}; }
    return computeFormValues(fields, v);
  })();
  const quandDerniere = precedente ? [dateFiche(precedente), precedente.mission_label].filter(Boolean).join(' · ') : '';
  const ecartDe = (field) => (derniere ? ecartPrecedent(field, summary.values[field.key], derniere[field.key]) : null);
  const derniereDe = (field) => (derniere && !SANS_DERNIERE.has(field.type) && !isEmptyValue(derniere[field.key]) ? formatFieldValue(field, derniere[field.key]) : '');

  return (
    <SheetErgoProvider gloves={gloves}>
      <View style={[{ flex: 1 }, missionStyles.screen]}>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <View style={s.head}>
            <Text style={SHEET_TYPE.title} numberOfLines={3}>{form.label}</Text>
            <Text style={SHEET_TYPE.meta}>{entry.target_label || 'Fiche'}</Text>
            <View style={s.inline}>
              <View style={{ flex: 1 }}><ProgressBar pct={summary.progress} /></View>
              <Text style={SHEET_TYPE.meta}>{summary.filled}/{summary.total}</Text>
            </View>
            <View style={s.wrap}>
              <StatusPill label={entry.status === 'done' ? 'Terminée' : 'Brouillon'} tone={entry.status === 'done' ? 'info' : 'warning'} />
              <StatusPill label={saveState === 'saving' ? 'Enregistrement…' : saveState === 'error' ? 'Non enregistré' : 'Enregistré'} tone={saveState === 'error' ? 'danger' : 'accent'} />
              {summary.nonConform.length ? <StatusPill label={`${summary.nonConform.length} non conforme(s)`} tone="danger" /> : null}
              {summary.outOfRange.length ? <StatusPill label={`${summary.outOfRange.length} hors seuil`} tone="warning" /> : null}
              {reprisVisibles.length ? <StatusPill label={`${reprisVisibles.length} repris à revoir`} tone="warning" /> : null}
            </View>
            <View style={s.inline}>
              <View style={{ flex: 1 }}><SheetButton icon="camera" label={gesteBusy === 'photo' ? 'Appareil photo…' : 'Photo'} onPress={photoRapide} /></View>
              <View style={{ flex: 1 }}><SheetButton icon="mic" label={gesteBusy === 'dictee' ? 'J’écoute…' : 'Dictée'} onPress={dicteeRapide} /></View>
            </View>
            {precedente && ficheVide && entry.status !== 'done' ? (
              <SheetButton icon="undo" label={`Reprendre la fiche du ${dateFiche(precedente)}`} onPress={reprendre} />
            ) : null}
          </View>

          {summary.visible.map((field) => (field.type === 'section'
            ? <Text key={field.key} style={[SHEET_TYPE.label, s.sectionTitle]}>{field.label}</Text>
            : (
              <FieldShell key={field.key} field={field} missing={missing.has(field.key)} outOfRange={out.has(field.key)} repris={(values.__repris || []).includes(field.key)} onRevu={() => marquerRevu(field.key)} avant={values.__avant?.[field.key]} valeur={field.type === 'calc' ? summary.values[field.key] : values[field.key]}
                derniere={derniereDe(field)} quand={quandDerniere} ecart={ecartDe(field)} onMeme={field.type === 'calc' || !derniere ? null : () => setValue(field.key, derniere[field.key])}>
                <FieldInput field={field} value={field.type === 'calc' ? summary.values[field.key] : values[field.key]} onChange={(v) => setValue(field.key, v)} lists={lists} missionId={missionId || entry.mission_id} entry={entry} companies={companies} onAddCompany={ajouterEntreprise} reserves={reserves} onAnnoter={annoterPhoto} />
                {field.type === 'verdict' && values[field.key] === 'nok' ? (
                  <TextInput value={values[`${field.key}__note`] ?? ''} onChangeText={(v) => setValue(`${field.key}__note`, v)} multiline placeholder={field.reserveOnNok ? 'Constat (repris dans la réserve)' : 'Constat'} placeholderTextColor={COLORS.inkFaint} style={[s.input, { minHeight: 72, textAlignVertical: 'top' }]} accessibilityLabel={`Constat pour ${field.label}`} />
                ) : null}
                {out.has(field.key) || ecartDe(field)?.fort ? (
                  <TextInput value={values[`${field.key}__note`] ?? ''} onChangeText={(v) => setValue(`${field.key}__note`, v)} multiline placeholder={out.has(field.key) ? 'Pourquoi hors seuil ? (commentaire)' : 'Pourquoi cet écart avec la dernière fois ? (commentaire)'} placeholderTextColor={COLORS.inkFaint} style={[s.input, { minHeight: 60, textAlignVertical: 'top' }]} accessibilityLabel={`Commentaire pour ${field.label}`} />
                ) : null}
              </FieldShell>
            )))}

          {entry.status === 'done' ? (
            <SheetButton icon="undo" label="Rouvrir la fiche" tone="neutral" onPress={reopen} />
          ) : (
            <TouchableOpacity accessibilityRole="button" disabled={finishing} onPress={finish} style={s.primary}>
              <ButtonGlow tone="mission" radius={17} />
              <CvcIcon name="tick" size={20} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={s.primaryText}>{finishing ? 'Patiente…' : 'Terminer la fiche'}</Text>
            </TouchableOpacity>
          )}
          <Text style={[SHEET_TYPE.meta, { textAlign: 'center' }]}>Tout est enregistré au fil de la saisie : tu peux quitter et reprendre plus tard.</Text>
        </ScrollView>
      </View>
    </SheetErgoProvider>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 132, gap: 12 },
  head: { gap: 8, paddingHorizontal: 4 },
  field: { backgroundColor: MISSION_COLORS.card, borderWidth: StyleSheet.hairlineWidth, borderColor: MISSION_COLORS.accentLine, borderRadius: 18, padding: 14, gap: 8 },
  fieldMissing: { borderColor: SHEET_TONES.danger.line, borderWidth: 1 },
  fieldRepris: { borderColor: SHEET_TONES.warning.line, borderWidth: 1 },
  tableRow: { borderWidth: 1, borderColor: MISSION_COLORS.accentLine, borderRadius: 14, padding: 10, gap: 8, backgroundColor: 'rgba(255,255,255,0.7)' },
  rowDelete: { width: CIBLE_MIN, height: CIBLE_MIN, borderRadius: CIBLE_MIN / 2, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { marginTop: 8, paddingHorizontal: 4 },
  input: { borderRadius: 14, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 10, fontFamily: FONTS.bodyMedium, fontSize: 16, color: COLORS.ink },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unit: { fontFamily: FONTS.bodyBold, fontSize: 15, color: MISSION_COLORS.accentDark, minWidth: 32 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calc: { fontFamily: FONTS.black, fontSize: 22, color: MISSION_COLORS.accentStrong },
  thumb: { width: 84, height: 84, borderRadius: 12, backgroundColor: MISSION_COLORS.accentSoft },
  thumbSmall: { width: 56, height: 56, borderRadius: 10, backgroundColor: MISSION_COLORS.accentSoft },
  primary: { minHeight: 54, borderRadius: 17, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 16 },
});
