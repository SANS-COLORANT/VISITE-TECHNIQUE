/**
 * Tracé de réseau : la tranchée se dessine pendant qu'on la suit.
 * En haut le tracé (nœuds et tronçons, longueur à l'échelle, couleur = état),
 * en dessous le profil en long (profondeur aux nœuds, points bas repérés).
 * Toucher un tronçon ou un nœud ouvre sa fiche modifiable : longueur, DN, état,
 * essai de pression, profondeur, type ; couper un tronçon, prolonger, supprimer.
 * Chaque élément est une zone de la Mission : ses points et photos s'y rattachent.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { EmptyState } from './EmptyState.js';
import { showToast } from './PremiumDialogs.js';
import { NODE_TYPES, SEGMENT_TEST_RESULTS, buildProfile, nodeTypeLabel, traceTotals } from './missionNetworkTrace.js';
import { chargerTraceReseau, compterPreuvesZones, couperTronconReseau, modifierElementReseau, prolongerTraceReseau, supprimerNoeudReseau } from './missionNetworkTraceDb.js';
import { getMission } from './missionsDb.js';
import { vocabulaireMission } from './missionVocabularyDb.js';
import { BUILTIN_OBJECT_STATES, colorHex, vocabularyLabel } from './missionVocabulary.js';

const MISSION_PALETTE = Object.freeze({ accent: MISSION_COLORS.accent, light: MISSION_COLORS.accentLight, dark: MISSION_COLORS.accentDark, spark: '#8CC7A6' });
const TRACE_Y = 92;
const PROFILE_TOP = 190;
const MIN_SEG = 130;
const NODE_W = 64;

const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };
const fmt = (n, unit = '') => (n === null || n === undefined ? '—' : `${String(Math.round(n * 100) / 100).replace('.', ',')}${unit}`);

function Field({ label, value, onChangeText, unit, numeric }) {
  return (
    <View style={{ flexBasis: '30%', flexGrow: 1, minWidth: 150 }}>
      <Text style={[SHEET_TYPE.meta, { marginBottom: 4 }]}>{label}{unit ? ` (${unit})` : ''}</Text>
      <TextInput value={value ?? ''} onChangeText={onChangeText} keyboardType={numeric ? 'decimal-pad' : 'default'} style={inputStyle} accessibilityLabel={label} />
    </View>
  );
}

export function MissionNetworkScreen({ navigation, route }) {
  const missionId = route?.params?.missionId;
  const { width, height } = useWindowDimensions();
  // Profil en long : il prend la hauteur disponible sur tablette (lisibilité des pentes).
  const PROFILE_H = Math.max(150, Math.min(420, height - 760));
  const [trace, setTrace] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [states, setStates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!missionId) return;
    const [rows, mission] = await Promise.all([chargerTraceReseau(missionId), getMission(missionId).catch(() => null)]);
    setTrace(rows);
    setStates(await vocabulaireMission({ missionId, missionType: mission?.type || 'reseau_enterre', kind: 'object_state', builtins: BUILTIN_OBJECT_STATES }));
    setLoaded(true);
  }, [missionId]);
  useEffect(() => { reload().catch((e) => Alert.alert('Tracé indisponible', String(e?.message || e))); }, [reload]);

  const totals = useMemo(() => traceTotals(trace), [trace]);
  const profile = useMemo(() => buildProfile(trace), [trace]);
  const stateColor = useCallback((key) => {
    const st = states.find((s) => s.key === key);
    return st?.color ? colorHex(st.color) : '#9AA8A0';
  }, [states]);

  // Échelle : toute la longueur tient dans l'écran, chaque tronçon garde une largeur lisible.
  const geometry = useMemo(() => {
    const available = Math.max(320, width - 64);
    const segs = trace.filter((i) => i.item_kind === 'segment');
    const k = totals.length > 0 ? (available - trace.length * 8 - (trace.length - segs.length) * NODE_W) / totals.length : 0;
    let x = 24;
    const xs = new Map();
    for (const item of trace) {
      if (item.item_kind === 'segment') {
        const w = Math.max(MIN_SEG, (item.length_m || 0) * Math.max(0, k));
        xs.set(item.id, { x1: x, x2: x + w });
        x += w;
      } else {
        xs.set(item.id, { cx: x + NODE_W / 2 - 8, x1: x, x2: x + NODE_W - 16 });
        x += NODE_W - 16;
      }
    }
    return { xs, width: Math.max(available, x + 24) };
  }, [trace, totals.length, width]);

  const open = (item) => {
    setSelected(item);
    setDraft({
      label: item.label || '', lengthM: item.length_m === null ? '' : String(item.length_m).replace('.', ','), dn: item.dn || '',
      depthM: item.depth_m === null ? '' : String(item.depth_m).replace('.', ','), status: item.status || null,
      testPressureBar: item.test_pressure_bar === null ? '' : String(item.test_pressure_bar).replace('.', ','), testResult: item.test_result || null,
      nodeType: item.node_type || 'manhole', notes: item.notes || '',
    });
  };
  const close = () => setSelected(null);

  const run = async (fn, message) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); await reload(); if (message) showToast(message, { tone: 'success' }); } catch (e) { Alert.alert('Non enregistré', String(e?.message || e)); } finally { setBusy(false); }
  };

  const save = () => run(async () => {
    const changes = { label: draft.label, notes: draft.notes };
    if (selected.item_kind === 'segment') Object.assign(changes, { lengthM: draft.lengthM, dn: draft.dn, status: draft.status, testPressureBar: draft.testPressureBar, testResult: draft.testResult });
    else Object.assign(changes, { depthM: draft.depthM, nodeType: draft.nodeType });
    await modifierElementReseau(selected, changes);
    close();
  }, 'Enregistré');

  const extend = () => run(() => prolongerTraceReseau(missionId), trace.length ? 'Tronçon et regard ajoutés · touche-les pour les renseigner' : 'Départ posé · prolonge le tracé');
  const cut = () => run(async () => { await couperTronconReseau(missionId, selected.id); close(); }, 'Tronçon coupé : un regard au milieu');
  const remove = async () => {
    const item = selected;
    const idx = trace.findIndex((i) => i.id === item.id);
    const neighbour = trace[idx + 1]?.item_kind === 'segment' ? trace[idx + 1] : trace[idx - 1]?.item_kind === 'segment' ? trace[idx - 1] : null;
    const proofs = await compterPreuvesZones([item.location_id, neighbour?.location_id].filter(Boolean));
    const kept = proofs.points + proofs.photos + proofs.measures;
    Alert.alert(`Supprimer « ${item.label} » ?`, `${neighbour ? `Le tronçon « ${neighbour.label} » est retiré avec lui ; sa longueur rejoint le tronçon voisin. ` : ''}${kept ? `${proofs.points} point(s), ${proofs.photos} photo(s) et ${proofs.measures} mesure(s) restent dans la Mission, sans zone. ` : ''}Cette suppression est définitive.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => run(async () => { await supprimerNoeudReseau(missionId, item.id); close(); }, 'Supprimé') },
    ]);
  };

  if (loaded && !trace.length) {
    return (
      <View style={[{ flex: 1, justifyContent: 'center' }, missionStyles.screen]}>
        <EmptyState palette={MISSION_PALETTE} icon="route" title="Commence le tracé du réseau"
          message="Pose la sous-station de départ, puis prolonge tronçon par tronçon. Chaque tronçon et chaque regard deviennent des zones : points, photos et essais s'y rattachent."
          actionLabel="Poser le départ" onAction={extend} />
      </View>
    );
  }

  const xs = geometry.xs;
  const depthY = (d) => PROFILE_TOP + 24 + (Math.max(0, d) / Math.max(1.5, profile.maxDepth * 1.15)) * (PROFILE_H - 40);

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, paddingTop: 10 }}>
        <View style={{ borderRadius: 16, backgroundColor: MISSION_COLORS.accentLight, paddingHorizontal: 14, paddingVertical: 10 }}>
          <Text style={{ color: MISSION_COLORS.accentDark, fontFamily: FONTS.bodyBold, fontSize: 12 }}>LONGUEUR</Text>
          <Text style={{ color: MISSION_COLORS.accentStrong, fontFamily: FONTS.black, fontSize: 22 }}>{fmt(totals.length, ' m')}</Text>
        </View>
        {states.filter((s) => totals.byStatus[s.key]).map((s) => (
          <View key={s.key} style={{ borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: MISSION_COLORS.accentLine, paddingHorizontal: 14, paddingVertical: 10 }}>
            <Text style={{ color: stateColor(s.key), fontFamily: FONTS.bodyBold, fontSize: 12 }}>{s.label.toUpperCase()}</Text>
            <Text style={{ color: COLORS.ink, fontFamily: FONTS.black, fontSize: 22 }}>{fmt(totals.byStatus[s.key], ' m')}</Text>
          </View>
        ))}
        {totals.testsKo ? <View style={{ borderRadius: 16, backgroundColor: '#FCEBEB', paddingHorizontal: 14, paddingVertical: 10 }}>
          <Text style={{ color: '#A32D2D', fontFamily: FONTS.bodyBold, fontSize: 12 }}>ESSAIS NON CONFORMES</Text>
          <Text style={{ color: '#A32D2D', fontFamily: FONTS.black, fontSize: 22 }}>{totals.testsKo}</Text>
        </View> : null}
        <View style={{ flex: 1 }} />
        <SheetButton label="Prolonger le tracé" icon="plus" onPress={extend} busy={busy} />
      </View>
      <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12.5, paddingHorizontal: 16, marginTop: 8 }}>Touche un tronçon ou un regard pour le renseigner · le profil en long suit les profondeurs</Text>

      <ScrollView horizontal contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        <View style={{ width: geometry.width, height: PROFILE_TOP + PROFILE_H + 20 }}>
          <Svg width={geometry.width} height={PROFILE_TOP + PROFILE_H + 20} style={{ position: 'absolute' }} pointerEvents="none">
            <Rect x={8} y={PROFILE_TOP} width={geometry.width - 16} height={PROFILE_H} rx={14} fill={MISSION_COLORS.accentSoft} />
            <Line x1={16} y1={PROFILE_TOP + 24} x2={geometry.width - 16} y2={PROFILE_TOP + 24} stroke={COLORS.inkFaint} strokeDasharray="3 6" />
            <SvgText x={20} y={PROFILE_TOP + 17} fontSize={12} fill={COLORS.inkFaint}>Terrain naturel · profil en long</SvgText>
            {trace.filter((i) => i.item_kind === 'segment').map((seg) => {
              const g = xs.get(seg.id);
              const color = seg.test_result === 'ko' ? '#D2483C' : stateColor(seg.status);
              return <React.Fragment key={seg.id}>
                <Line x1={g.x1} y1={TRACE_Y} x2={g.x2} y2={TRACE_Y} stroke={MISSION_COLORS.accentLine} strokeWidth={18} strokeLinecap="round" />
                <Line x1={g.x1} y1={TRACE_Y} x2={g.x2} y2={TRACE_Y} stroke={color} strokeWidth={10} strokeLinecap="round" />
                <SvgText x={(g.x1 + g.x2) / 2} y={TRACE_Y + 34} fontSize={13} fontWeight="700" fill={color} textAnchor="middle">{seg.label}</SvgText>
                <SvgText x={(g.x1 + g.x2) / 2} y={TRACE_Y + 52} fontSize={12} fill={COLORS.inkSoft} textAnchor="middle">{[fmt(seg.length_m, ' m'), seg.dn ? `DN ${seg.dn}` : null, vocabularyLabel(states, seg.status, '')].filter(Boolean).join(' · ')}</SvgText>
              </React.Fragment>;
            })}
            {profile.points.length > 1 ? <Path
              d={profile.points.map((p, k) => `${k ? 'L' : 'M'}${xs.get(p.id).cx} ${depthY(p.depth)}`).join(' ')}
              stroke="#3A8FD6" strokeWidth={3} fill="none" /> : null}
            {profile.points.map((p) => {
              const low = profile.lows.includes(p.id);
              const cx = xs.get(p.id).cx;
              return <React.Fragment key={`p${p.id}`}>
                <Line x1={cx} y1={PROFILE_TOP + 24} x2={cx} y2={depthY(p.depth)} stroke={COLORS.inkFaint} strokeDasharray="2 4" />
                <Circle cx={cx} cy={depthY(p.depth)} r={low ? 7 : 5} fill={low ? '#D2483C' : '#3A8FD6'} />
                <SvgText x={cx} y={depthY(p.depth) + 20} fontSize={12} fontWeight={low ? '700' : '400'} fill={low ? '#D2483C' : COLORS.inkSoft} textAnchor="middle">{`−${fmt(p.depth, ' m')}${low ? ' · point bas' : ''}`}</SvgText>
              </React.Fragment>;
            })}
          </Svg>
          {trace.map((item) => {
            const g = xs.get(item.id);
            if (item.item_kind === 'segment') {
              return <TouchableOpacity key={item.id} accessibilityRole="button" accessibilityLabel={`Tronçon ${item.label}`} onPress={() => open(item)}
                style={{ position: 'absolute', left: g.x1, width: g.x2 - g.x1, top: TRACE_Y - 26, height: 84 }} />;
            }
            const type = NODE_TYPES.find(([key]) => key === item.node_type);
            return (
              <TouchableOpacity key={item.id} accessibilityRole="button" accessibilityLabel={`${nodeTypeLabel(item.node_type)} ${item.label}`} onPress={() => open(item)}
                style={{ position: 'absolute', left: g.cx - 40, width: 80, top: TRACE_Y - 66, alignItems: 'center' }}>
                <Text numberOfLines={1} style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 13, marginBottom: 6 }}>{item.label}</Text>
                <View style={{ width: 44, height: 44, borderRadius: item.node_type === 'sst' ? 12 : 22, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: item.node_type === 'sst' ? MISSION_COLORS.accent : '#FFFFFF', borderWidth: 3, borderColor: item.open_points ? '#D9921F' : MISSION_COLORS.accent }}>
                  <CvcIcon name={type?.[2] || 'location'} size={20} color={item.node_type === 'sst' ? '#FFFFFF' : MISSION_COLORS.accentDark} strokeWidth={2.1} />
                </View>
                {item.open_points ? <Text style={{ color: '#8A5B12', fontFamily: FONTS.bodyBold, fontSize: 12, marginTop: 2 }}>{item.open_points} point(s)</Text> : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <BottomSheet visible={!!selected} onClose={close} title={selected ? (selected.item_kind === 'segment' ? `Tronçon ${selected.label}` : `${nodeTypeLabel(selected.node_type)} ${selected.label}`) : ''}
        subtitle={selected ? (selected.item_kind === 'segment' ? `Du chaînage ${fmt(selected.from, ' m')} au chaînage ${fmt(selected.to, ' m')}${selected.approximate ? ' (approximatif)' : ''}` : `Chaînage ${fmt(selected.chainage, ' m')}${selected.approximate ? ' (approximatif)' : ''} · ${selected.open_points || 0} point(s) ouvert(s) · ${selected.photo_count || 0} photo(s)`) : ''}>
        {selected ? <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Field label="Nom" value={draft.label} onChangeText={(v) => setDraft((d) => ({ ...d, label: v }))} />
            {selected.item_kind === 'segment' ? <>
              <Field label="Longueur" unit="m" numeric value={draft.lengthM} onChangeText={(v) => setDraft((d) => ({ ...d, lengthM: v }))} />
              <Field label="DN" value={draft.dn} onChangeText={(v) => setDraft((d) => ({ ...d, dn: v }))} />
              <Field label="Pression d’essai" unit="bar" numeric value={draft.testPressureBar} onChangeText={(v) => setDraft((d) => ({ ...d, testPressureBar: v }))} />
            </> : <Field label="Profondeur" unit="m" numeric value={draft.depthM} onChangeText={(v) => setDraft((d) => ({ ...d, depthM: v }))} />}
          </View>
          {selected.item_kind === 'segment' ? <>
            <Text style={SHEET_TYPE.label}>État du tronçon</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {states.map((s) => <SheetChip key={s.key} label={s.label} active={draft.status === s.key} onPress={() => setDraft((d) => ({ ...d, status: s.key }))} />)}
            </View>
            <Text style={SHEET_TYPE.label}>Essai de pression</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {SEGMENT_TEST_RESULTS.map(([key, label]) => <SheetChip key={key} label={label} active={draft.testResult === key} onPress={() => setDraft((d) => ({ ...d, testResult: key }))} />)}
            </View>
          </> : <>
            <Text style={SHEET_TYPE.label}>Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {NODE_TYPES.map(([key, label, icon]) => <SheetChip key={key} label={label} icon={icon} active={draft.nodeType === key} onPress={() => setDraft((d) => ({ ...d, nodeType: key }))} />)}
            </View>
          </>}
          <TextInput value={draft.notes} onChangeText={(v) => setDraft((d) => ({ ...d, notes: v }))} placeholder="Notes (soudures, lit de pose, remblai…)" placeholderTextColor={COLORS.inkFaint} multiline style={[inputStyle, { minHeight: 70, textAlignVertical: 'top', paddingTop: 10 }]} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <SheetButton label="Enregistrer" icon="check" onPress={save} busy={busy} />
            {selected.item_kind === 'segment' ? <SheetButton label="Couper en deux" icon="network" tone="neutral" onPress={cut} /> : null}
            <SheetButton label="Points et photos" icon="chevron-right" tone="neutral" onPress={() => { close(); navigation.navigate('MissionStructure', { missionId, siteId: selected.site_id }); }} />
            {selected.item_kind !== 'segment' ? <SheetButton label="Supprimer" icon="trash" tone="neutral" onPress={remove} /> : null}
          </View>
        </View> : null}
      </BottomSheet>
    </View>
  );
}
