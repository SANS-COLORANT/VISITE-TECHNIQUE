/**
 * Chaufferie vivante : le synoptique se dessine depuis l'inventaire et s'anime
 * avec les dernières mesures. Chaque symbole EST l'équipement de la Mission
 * (même objet que l'inventaire, le rapport et l'Excel).
 * Toucher = fiche : nom, pictogramme, état, valeurs (afficher sur le schéma,
 * ajouter une mesure), liaisons, dupliquer, supprimer avec garde-fous.
 * Glisser = déplacer (Annuler, flèches sans glisser, remettre en automatique).
 * Palette = ajouter un symbole. Flux animés, coupés si « réduire les animations ».
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Easing, PanResponder, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { COLORS, FONTS, CIBLE_MIN } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { EmptyState } from './EmptyState.js';
import { showToast } from './PremiumDialogs.js';
import { LINK_KINDS, PIPE_OFFSET, PLANT_SYMBOLS, formatValue, latestValues, layoutPlant, pipeKind, pipePath, shownValues, symbolFor, withPlantIcon } from './missionPlant.js';
import { chargerChaufferieVivante, enregistrerVueChaufferie, lireVueChaufferie, siteChaufferie, supprimerLiaisonEquipements } from './missionPlantDb.js';
import { creerEquipementMission, dupliquerEquipementMission, modifierEquipementMission } from './missionEquipmentDb.js';
import { enregistrerMesureMission, relierEquipementsMission } from './missionDomainDb.js';
import { compterLiensObjet, supprimerObjetSansLien } from './missionOverviewDb.js';
import { getMission } from './missionsDb.js';
import { vocabulaireMission } from './missionVocabularyDb.js';
import { BUILTIN_OBJECT_STATES } from './missionVocabulary.js';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const PIPE = Object.freeze({ hot: '#E0553A', cold: '#3A8FD6', signal: '#82948A' });
const BOX = 84;
const NUDGE = 0.04;
const MISSION_PALETTE = Object.freeze({ accent: MISSION_COLORS.accent, light: MISSION_COLORS.accentLight, dark: MISSION_COLORS.accentDark, spark: '#8CC7A6' });
const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };

/** Pictogrammes vectoriels, dessinés dans un carré de 60 centré sur 0. */
function Symbol({ kind, size = 56, alert = false, off = false }) {
  const s = size / 60;
  const ink = off ? '#9AA8A0' : MISSION_COLORS.accentDark;
  const draw = {
    boiler: <G><Rect x={-20} y={-24} width={40} height={48} rx={7} fill="#FDEDE4" stroke="#F26426" strokeWidth={2.5} /><Path d="M0 12c-7-5-5-12 0-18 2 6 8 7 6 13-1 4-3 5-6 5z" fill="#F26426" /></G>,
    pump: <G><Circle r={17} fill="#FFFFFF" stroke={ink} strokeWidth={2.5} /><Path d="M-7 -9 L10 0 L-7 9 Z" fill={ink} /></G>,
    valve: <G><Path d="M-16 -10 L16 10 L16 -10 L-16 10 Z" fill="#FFFFFF" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" /><Path d="M0 0 V-18 M-7 -18 H7" stroke={ink} strokeWidth={2.4} /></G>,
    exchanger: <G><Rect x={-17} y={-24} width={34} height={48} rx={6} fill="#FFFFFF" stroke="#3A8FD6" strokeWidth={2.5} /><Path d="M-17 -24 L17 24 M17 -24 L-17 24" stroke="#3A8FD6" strokeWidth={1.6} /></G>,
    tank: <G><Rect x={-15} y={-25} width={30} height={50} rx={15} fill="#FFFFFF" stroke="#3A8FD6" strokeWidth={2.5} /><Path d="M-8 6 h16 M-8 13 h16" stroke="#3A8FD6" strokeWidth={1.6} /></G>,
    expansion: <G><Path d="M-15 -4 a15 15 0 0 1 30 0 v10 h-30 z" fill="#FFFFFF" stroke={ink} strokeWidth={2.4} /><Path d="M0 6 V20" stroke={ink} strokeWidth={2.4} /></G>,
    sensor: <G><Circle r={12} fill="#FFFFFF" stroke={MISSION_COLORS.accent} strokeWidth={2.5} /><SvgText y={4.5} fontSize={12} fontWeight="700" fill={MISSION_COLORS.accent} textAnchor="middle">T</SvgText></G>,
    meter: <G><Rect x={-17} y={-13} width={34} height={26} rx={5} fill="#FFFFFF" stroke={MISSION_COLORS.accent} strokeWidth={2.5} /><SvgText y={4} fontSize={10} fontWeight="700" fill={MISSION_COLORS.accent} textAnchor="middle">kWh</SvgText></G>,
    heatpump: <G><Rect x={-21} y={-17} width={42} height={34} rx={6} fill="#FFFFFF" stroke={ink} strokeWidth={2.4} /><Circle r={9} fill="none" stroke={ink} strokeWidth={2} /><Path d="M0 -9 V9 M-9 0 H9" stroke={ink} strokeWidth={1.6} /></G>,
    generic: <G><Rect x={-17} y={-17} width={34} height={34} rx={8} fill="#FFFFFF" stroke={ink} strokeWidth={2.4} /><Circle r={4} fill={ink} /></G>,
  }[kind] || null;
  return (
    <Svg width={size} height={size} viewBox="-30 -30 60 60">
      {alert ? <Circle r={28} fill="#FCEBEB" /> : null}
      <G scale={1}>{draw}</G>
    </Svg>
  );
}

function Draggable({ id, x, y, onTap, onDragMove, onDragEnd, onDragCancel, children }) {
  const start = useRef(null);
  const moved = useRef(false);
  const latest = useRef({});
  latest.current = { id, x, y, onTap, onDragMove, onDragEnd, onDragCancel };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = { x: latest.current.x, y: latest.current.y }; moved.current = false; },
    onPanResponderMove: (_e, g) => {
      if (Math.abs(g.dx) + Math.abs(g.dy) > 6) moved.current = true;
      if (moved.current) latest.current.onDragMove(latest.current.id, start.current.x + g.dx, start.current.y + g.dy);
    },
    onPanResponderRelease: (_e, g) => {
      const cur = latest.current;
      if (moved.current) cur.onDragEnd(cur.id, start.current.x + g.dx, start.current.y + g.dy); else cur.onTap(cur.id);
    },
    onPanResponderTerminate: () => { if (moved.current) latest.current.onDragCancel(); },
  }), []);
  return <View {...responder.panHandlers} style={{ position: 'absolute', left: x - 70, top: y - BOX / 2, width: 140, alignItems: 'center' }}>{children}</View>;
}

export function MissionPlantScreen({ navigation, route }) {
  const missionId = route?.params?.missionId;
  const [data, setData] = useState(null);
  const [canvas, setCanvas] = useState({ width: 0, height: 0 });
  const [view, setView] = useState(() => (missionId ? lireVueChaufferie(missionId) : { positions: {}, shown: {}, siteId: null }));
  const [dragging, setDragging] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [measure, setMeasure] = useState({ type: '', value: '', unit: '' });
  const [linkKind, setLinkKind] = useState('feeds');
  const [states, setStates] = useState(BUILTIN_OBJECT_STATES.map(([key, label, color]) => ({ key, label, color })));
  const [reduceMotion, setReduceMotion] = useState(false);
  const flow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then(setReduceMotion, () => {});
  }, []);
  useEffect(() => {
    if (reduceMotion) return undefined;
    const loop = Animated.loop(Animated.timing(flow, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [flow, reduceMotion]);
  const dashOffset = flow.interpolate({ inputRange: [0, 1], outputRange: [0, -28] });

  const reload = useCallback(async () => {
    if (!missionId) return;
    const [next, mission] = await Promise.all([chargerChaufferieVivante(missionId), getMission(missionId).catch(() => null)]);
    setData(next);
    const st = await vocabulaireMission({ missionId, missionType: mission?.type || null, kind: 'object_state', builtins: BUILTIN_OBJECT_STATES });
    if (st.length) setStates(st);
  }, [missionId]);
  useEffect(() => { reload().catch((e) => Alert.alert('Synoptique indisponible', String(e?.message || e))); }, [reload]);

  const saveView = useCallback((next) => { setView(next); enregistrerVueChaufferie(missionId, next); }, [missionId]);
  const siteId = view.siteId && data?.sites.some((s) => s.id === view.siteId) ? view.siteId : null;
  const equipment = useMemo(() => (data?.equipment || []).filter((e) => !siteId || e.site_id === siteId), [data, siteId]);
  const relations = useMemo(() => (data?.relations || []).filter((r) => equipment.some((e) => e.id === r.source_equipment_id) && equipment.some((e) => e.id === r.target_equipment_id)), [data, equipment]);
  const values = useMemo(() => latestValues(data?.measures || []), [data]);
  const positions = useMemo(() => layoutPlant(equipment, relations, { overrides: view.positions }), [equipment, relations, view.positions]);
  const px = useCallback((id) => {
    if (dragging?.id === id) return { x: dragging.x, y: dragging.y };
    const p = positions.get(id);
    return p && canvas.width ? { x: p.x * canvas.width, y: p.y * canvas.height } : null;
  }, [positions, canvas, dragging]);
  const badState = useCallback((e) => ['bad'].includes(states.find((s) => s.key === e.state)?.color) || ['hs', 'mauvais'].includes(e.state), [states]);
  const offState = useCallback((e) => /arr[eê]t|secours|off/i.test(states.find((s) => s.key === e.state)?.label || ''), [states]);

  const commit = useCallback((id, fx, fy) => {
    const previous = view.positions[id] || null;
    const next = { ...view, positions: { ...view.positions, [id]: { x: Math.max(0.04, Math.min(0.96, fx)), y: Math.max(0.04, Math.min(0.96, fy)) } } };
    saveView(next);
    showToast('Position gardée', { duration: 5000, action: { label: 'Annuler', onPress: () => { const back = { ...next, positions: { ...next.positions } }; if (previous) back.positions[id] = previous; else delete back.positions[id]; saveView(back); } } });
  }, [view, saveView]);
  const onDragMove = useCallback((id, x, y) => setDragging({ id, x, y }), []);
  const onDragEnd = useCallback((id, x, y) => { setDragging(null); commit(id, x / canvas.width, y / canvas.height); }, [canvas, commit]);
  const onDragCancel = useCallback(() => setDragging(null), []);

  const sel = selectedId ? equipment.find((e) => e.id === selectedId) || null : null;
  const selValues = sel ? values.get(sel.id) || [] : [];
  const openNode = useCallback((id) => {
    const e = (data?.equipment || []).find((x) => x.id === id);
    setSelectedId(id);
    setDraftName(e?.type || '');
    setMeasure({ type: '', value: '', unit: '' });
  }, [data]);
  const close = () => setSelectedId(null);
  const act = async (fn, message, keepOpen = true) => {
    try { await fn(); await reload(); if (!keepOpen) close(); if (message) showToast(message, { tone: 'success' }); } catch (e) { Alert.alert('Non enregistré', String(e?.message || e)); }
  };

  const addSymbol = (symbol) => act(async () => {
    const site = await siteChaufferie(missionId, siteId);
    const id = await creerEquipementMission({ missionId, siteId: site, type: symbol.label, properties: { plantIcon: symbol.key } });
    if (!siteId) saveView({ ...view, siteId: site });
    openNode(id);
  }, `${symbol.label} ajouté · glisse-le à sa place`);

  const toggleShown = (key) => {
    const current = view.shown[sel.id] || shownValues(selValues).map((v) => v.key);
    const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    saveView({ ...view, shown: { ...view.shown, [sel.id]: next } });
  };

  const addMeasure = () => act(async () => {
    if (!measure.type.trim() || !String(measure.value).trim()) throw new Error('Type et valeur requis.');
    const n = Number(String(measure.value).replace(',', '.'));
    await enregistrerMesureMission({ missionId, siteId: sel.site_id, equipmentId: sel.id, type: measure.type.trim(), value: Number.isFinite(n) ? n : null, valueText: Number.isFinite(n) ? null : String(measure.value), unit: measure.unit.trim() || null, sourceType: 'terrain', quality: 'measured' });
    setMeasure({ type: '', value: '', unit: '' });
  }, 'Mesure ajoutée · elle apparaît sur le schéma et dans le rapport');

  const link = (targetId) => act(() => relierEquipementsMission({ missionId, sourceEquipmentId: sel.id, targetEquipmentId: targetId, relationType: linkKind, label: LINK_KINDS.find(([k]) => k === linkKind)?.[1] }), 'Liaison ajoutée');
  const removeObject = async () => {
    const links = await compterLiensObjet(sel.id);
    if (links.total) { Alert.alert('Suppression impossible', `${sel.type} porte ${links.points} point(s), ${links.measures} mesure(s), ${links.photos} photo(s) et ${links.components} composant(s). Les preuves ne sont jamais effacées : change plutôt son état.`); return; }
    Alert.alert(`Supprimer « ${sel.type} » ?`, 'Ses liaisons sur le schéma partent avec lui. Cette suppression est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => act(() => supprimerObjetSansLien(sel.id), 'Supprimé', false) },
    ]);
  };
  const nudge = (dx, dy) => { const p = positions.get(sel.id); if (p) commit(sel.id, p.x + dx, p.y + dy); };

  if (data && !(data.equipment || []).length) {
    return (
      <ScrollView style={[{ flex: 1 }, missionStyles.screen]} contentContainerStyle={{ padding: 16 }}>
        <EmptyState palette={MISSION_PALETTE} icon="flame" title="Dessine la chaufferie" message="Ajoute les équipements depuis la palette : ils entrent aussi dans l’inventaire. Relie-les, puis chaque mesure relevée s’affiche sur le schéma." />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {PLANT_SYMBOLS.filter((s) => s.key !== 'generic').map((s) => <SheetChip key={s.key} label={`+ ${s.label}`} onPress={() => addSymbol(s)} />)}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 10, gap: 8 }} style={{ flexGrow: 0 }}>
        {PLANT_SYMBOLS.map((s) => <SheetChip key={s.key} label={`+ ${s.label}`} onPress={() => addSymbol(s)} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 8 }}>
        {(data?.sites || []).length > 1 ? <>
          <SheetChip label="Tous les sites" active={!siteId} onPress={() => saveView({ ...view, siteId: null })} />
          {data.sites.map((s) => <SheetChip key={s.id} label={s.name} active={siteId === s.id} onPress={() => saveView({ ...view, siteId: s.id })} />)}
        </> : null}
        <View style={{ flex: 1 }} />
        {Object.keys(view.positions).length ? <SheetChip label={`Tout en automatique (${Object.keys(view.positions).length})`} icon="refresh" onPress={() => { const prev = view; saveView({ ...view, positions: {} }); showToast('Dessin automatique repris', { duration: 6000, action: { label: 'Annuler', onPress: () => saveView(prev) } }); }} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: 16, paddingTop: 6 }}>
        {[['hot', 'Départ'], ['cold', 'Retour'], ['signal', 'Mesure / commande']].map(([k, l]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 22, height: 4, borderRadius: 2, backgroundColor: PIPE[k] }} /><Text style={{ color: COLORS.inkSoft, fontSize: 12.5, fontFamily: FONTS.bodyMedium }}>{l}</Text></View>)}
        <Text style={{ color: COLORS.inkFaint, fontSize: 12.5, fontFamily: FONTS.bodyMedium }}>· touche pour modifier, glisse pour déplacer</Text>
      </View>

      <View style={{ flex: 1, margin: 12, borderRadius: 24, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.6)', overflow: 'hidden' }}
        onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setCanvas((c) => (c.width === Math.round(width) && c.height === Math.round(height) ? c : { width: Math.round(width), height: Math.round(height) })); }}>
        {canvas.width ? <>
          <Svg width={canvas.width} height={canvas.height} style={{ position: 'absolute' }} pointerEvents="none">
            {relations.slice(0, 60).map((r) => {
              const a = px(r.source_equipment_id); const b = px(r.target_equipment_id);
              if (!a || !b) return null;
              const kind = pipeKind(r.relation_type);
              const d = pipePath(a, b, PIPE_OFFSET[kind]);
              return <G key={r.id}>
                <Path d={d} stroke={PIPE[kind]} strokeOpacity={kind === 'signal' ? 1 : 0.25} strokeWidth={kind === 'signal' ? 1.6 : 9} strokeDasharray={kind === 'signal' ? '4 5' : undefined} fill="none" />
                {kind !== 'signal' ? <AnimatedPath d={d} stroke={PIPE[kind]} strokeWidth={3} strokeDasharray="10 18" strokeDashoffset={reduceMotion ? 0 : dashOffset} fill="none" /> : null}
              </G>;
            })}
          </Svg>
          {equipment.map((e) => {
            const p = px(e.id);
            if (!p) return null;
            const vals = values.get(e.id) || [];
            const shown = shownValues(vals, view.shown[e.id]);
            const bad = badState(e) || vals.some((v) => v.alert);
            return (
              <Draggable key={e.id} id={e.id} x={p.x} y={p.y} onTap={openNode} onDragMove={onDragMove} onDragEnd={onDragEnd} onDragCancel={onDragCancel}>
                <View accessibilityRole="button" accessibilityLabel={`${e.type}${bad ? ', alerte' : ''}`} style={{ width: BOX, height: BOX, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: '#FFFFFF', borderWidth: selectedId === e.id ? 3 : bad ? 3 : 1, borderColor: selectedId === e.id ? MISSION_COLORS.accentStrong : bad ? '#D2483C' : MISSION_COLORS.accentLine,
                  shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
                  <Symbol kind={symbolFor(e)} alert={bad} off={offState(e)} />
                </View>
                <Text numberOfLines={1} style={{ marginTop: 4, color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 12.5, textAlign: 'center' }}>{e.type || 'Équipement'}</Text>
                {shown.map((v) => (
                  <View key={v.key} style={{ marginTop: 3, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: v.alert ? '#D2483C' : /temp|°c/i.test(`${v.type}${v.unit}`) ? '#FDEDE4' : MISSION_COLORS.accentLight }}>
                    <Text style={{ color: v.alert ? '#FFFFFF' : /temp|°c/i.test(`${v.type}${v.unit}`) ? '#B5481C' : MISSION_COLORS.accentDark, fontFamily: FONTS.bodyBold, fontSize: 12 }} numberOfLines={1}>{formatValue(v)}</Text>
                  </View>
                ))}
              </Draggable>
            );
          })}
        </> : null}
      </View>

      <BottomSheet visible={!!sel} onClose={close} title={sel?.type || ''} subtitle={sel ? [sel.brand, sel.model].filter(Boolean).join(' ') || 'Même équipement que l’inventaire, le rapport et l’Excel' : ''}>
        {sel ? <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput value={draftName} onChangeText={setDraftName} style={[inputStyle, { flex: 1 }]} accessibilityLabel="Nom" />
            <SheetButton label="Renommer" icon="edit" disabled={!draftName.trim() || draftName.trim() === sel.type} onPress={() => act(() => modifierEquipementMission(sel.id, { type: draftName.trim() }), 'Renommé')} />
          </View>
          <Text style={SHEET_TYPE.label}>Pictogramme</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {PLANT_SYMBOLS.map((s) => (
              <TouchableOpacity key={s.key} accessibilityRole="button" accessibilityLabel={`Pictogramme ${s.label}`} accessibilityState={{ selected: symbolFor(sel) === s.key }}
                onPress={() => act(() => modifierEquipementMission(sel.id, { properties: withPlantIcon(sel.properties_json, s.key) }), null)}
                style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding: 4, borderRadius: 14, borderWidth: symbolFor(sel) === s.key ? 2 : 1, borderColor: symbolFor(sel) === s.key ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: symbolFor(sel) === s.key ? MISSION_COLORS.accentLight : '#FFFFFF' }}>
                <Symbol kind={s.key} size={44} />
              </TouchableOpacity>
            ))}
          </View>
          <Text style={SHEET_TYPE.label}>État</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {states.map((s) => <SheetChip key={s.key} label={s.label} active={sel.state === s.key} onPress={() => act(() => modifierEquipementMission(sel.id, { state: s.key }), null)} />)}
          </View>

          <Text style={SHEET_TYPE.label}>Valeurs · coche ce qui s’affiche sur le schéma</Text>
          {selValues.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {selValues.map((v) => <SheetChip key={v.key} label={`${v.type} · ${formatValue(v)}`} icon={shownValues(selValues, view.shown[sel.id]).some((x) => x.key === v.key) ? 'eye' : 'eye-off'} active={shownValues(selValues, view.shown[sel.id]).some((x) => x.key === v.key)} onPress={() => toggleShown(v.key)} />)}
          </View> : <Text style={SHEET_TYPE.meta}>Aucune mesure encore : ajoute la première ci-dessous.</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <TextInput value={measure.type} onChangeText={(v) => setMeasure((m) => ({ ...m, type: v }))} placeholder="Température départ" placeholderTextColor={COLORS.inkFaint} style={[inputStyle, { flexGrow: 2, minWidth: 180 }]} accessibilityLabel="Type de mesure" />
            <TextInput value={measure.value} onChangeText={(v) => setMeasure((m) => ({ ...m, value: v }))} placeholder="75" keyboardType="decimal-pad" placeholderTextColor={COLORS.inkFaint} style={[inputStyle, { width: 100 }]} accessibilityLabel="Valeur" />
            <TextInput value={measure.unit} onChangeText={(v) => setMeasure((m) => ({ ...m, unit: v }))} placeholder="°C" placeholderTextColor={COLORS.inkFaint} style={[inputStyle, { width: 90 }]} accessibilityLabel="Unité" />
            <SheetButton label="Ajouter la mesure" icon="plus" onPress={addMeasure} />
          </View>

          <Text style={SHEET_TYPE.label}>Relier à</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {LINK_KINDS.map(([k, l]) => <SheetChip key={k} label={l} active={linkKind === k} onPress={() => setLinkKind(k)} />)}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {equipment.filter((e) => e.id !== sel.id).map((e) => <SheetChip key={e.id} label={`→ ${e.type}`} onPress={() => link(e.id)} />)}
          </View>
          {relations.filter((r) => r.source_equipment_id === sel.id || r.target_equipment_id === sel.id).map((r) => {
            const other = equipment.find((e) => e.id === (r.source_equipment_id === sel.id ? r.target_equipment_id : r.source_equipment_id));
            return <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 18, height: 4, borderRadius: 2, backgroundColor: PIPE[pipeKind(r.relation_type)] }} />
              <Text style={[SHEET_TYPE.body, { flex: 1 }]}>{r.source_equipment_id === sel.id ? '→' : '←'} {other?.type || 'Équipement'} · {r.label || r.relation_type}</Text>
              <SheetButton label="Retirer" icon="close" tone="neutral" onPress={() => act(() => supprimerLiaisonEquipements(r.id), 'Liaison retirée')} />
            </View>;
          })}

          <Text style={SHEET_TYPE.label}>Place et actions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <SheetButton label="Gauche" icon="chevron-left" tone="neutral" onPress={() => nudge(-NUDGE, 0)} />
            <SheetButton label="Haut" icon="chevron-up" tone="neutral" onPress={() => nudge(0, -NUDGE)} />
            <SheetButton label="Bas" icon="chevron-down" tone="neutral" onPress={() => nudge(0, NUDGE)} />
            <SheetButton label="Droite" icon="chevron-right" tone="neutral" onPress={() => nudge(NUDGE, 0)} />
            {view.positions[sel.id] ? <SheetButton label="Remettre en automatique" icon="refresh" tone="neutral" onPress={() => { const p = { ...view.positions }; delete p[sel.id]; saveView({ ...view, positions: p }); }} /> : null}
            <SheetButton label="Dupliquer" icon="copy" tone="neutral" onPress={() => act(() => dupliquerEquipementMission(sel.id, 1), 'Dupliqué')} />
            <SheetButton label="Fiche complète" icon="chevron-right" tone="neutral" onPress={() => { close(); navigation.navigate('MissionEquipment', { missionId, siteId: sel.site_id, equipmentId: sel.id }); }} />
            <SheetButton label="Supprimer" icon="trash" tone="neutral" onPress={removeObject} />
          </View>
        </View> : null}
      </BottomSheet>
    </View>
  );
}
