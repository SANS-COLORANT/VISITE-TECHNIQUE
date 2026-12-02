/**
 * Vue d'ensemble de la Mission : le dossier se dessine pendant qu'on le remplit.
 * Constellation Mission → sites → zones → objets, statut le plus grave en couleur.
 * Tout se touche : toucher = fiche modifiable sur place (nom, niveau, état,
 * ajouter, dupliquer, supprimer avec garde-fous, ouvrir la fiche complète) ;
 * glisser = déplacer, mémorisé et jamais écrasé par le dessin automatique ;
 * flèches de la fiche = déplacer sans glisser ; « Annuler » après chaque geste.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, PanResponder, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { showToast } from './PremiumDialogs.js';
import { buildOverviewGraph, layoutOverview } from './missionOverviewLayout.js';
import { chargerVueEnsembleMission, compterLiensObjet, enregistrerPositionsVue, lirePositionsVue, renommerSiteMission, supprimerObjetSansLien } from './missionOverviewDb.js';
import { MISSION_LOCATION_KINDS, creerLocalisationMission, modifierLocalisationMission, supprimerLocalisationMission } from './missionStructureDb.js';
import { creerEquipementMission, dupliquerEquipementMission, modifierEquipementMission } from './missionEquipmentDb.js';
import { vocabulaireMission } from './missionVocabularyDb.js';
import { BUILTIN_OBJECT_STATES, vocabularyLabel } from './missionVocabulary.js';
import { MissionVocabularySheet } from './MissionVocabularySheet.js';

const STATUS_COLOR = Object.freeze({ ok: '#3F9B5F', warn: '#D9921F', bad: '#D2483C', todo: '#9AA8A0' });
const STATUS_LABEL = Object.freeze({ ok: 'Fait / conforme', warn: 'Réserve / à reprendre', bad: 'Non conforme / bloquant', todo: 'À faire' });
const SIZE = Object.freeze({ mission: 76, site: 60, location: 46, equipment: 34 });
const ICON = Object.freeze({ mission: 'route', site: 'building', location: 'local', equipment: 'tools' });
const NUDGE = 0.04;

function Node({ node, x, y, badge, selected, onTap, onDragEnd, onDragMove, onDragCancel }) {
  const size = SIZE[node.kind];
  const start = useRef(null);
  const moved = useRef(false);
  // Dernières valeurs lues par le geste : le gestionnaire n'est créé qu'une fois,
  // sinon il serait remplacé à chaque image du glisser et perdrait le mouvement.
  const latest = useRef({ node, x, y, onTap, onDragEnd, onDragMove, onDragCancel });
  latest.current = { node, x, y, onTap, onDragEnd, onDragMove, onDragCancel };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = { x: latest.current.x, y: latest.current.y }; moved.current = false; },
    onPanResponderMove: (_e, g) => {
      if (Math.abs(g.dx) + Math.abs(g.dy) > 6) moved.current = true;
      if (moved.current) latest.current.onDragMove(latest.current.node.id, start.current.x + g.dx, start.current.y + g.dy);
    },
    onPanResponderRelease: (_e, g) => {
      const cur = latest.current;
      if (moved.current) cur.onDragEnd(cur.node.id, start.current.x + g.dx, start.current.y + g.dy);
      else cur.onTap(cur.node);
    },
    onPanResponderTerminate: () => { if (moved.current) latest.current.onDragCancel(); },
  }), []);
  const color = STATUS_COLOR[node.status] || STATUS_COLOR.todo;
  const filled = node.kind === 'mission';
  return (
    <View {...responder.panHandlers} accessibilityRole="button" accessibilityLabel={`${node.label}, ${STATUS_LABEL[node.status] || ''}`}
      style={{ position: 'absolute', left: x - 60, top: y - size / 2, width: 120, alignItems: 'center' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: filled ? MISSION_COLORS.accent : '#FFFFFF', borderWidth: selected ? 4 : 3, borderColor: selected ? MISSION_COLORS.accentStrong : color,
        shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
        <CvcIcon name={ICON[node.kind]} size={size * 0.42} color={filled ? '#FFFFFF' : MISSION_COLORS.accentDark} strokeWidth={2} />
        {node.count || badge ? (
          <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: badge ? MISSION_COLORS.accentStrong : color }}>
            <Text style={{ color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 12 }}>{badge ? `+${badge}` : node.count}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={{ marginTop: 4, textAlign: 'center', color: COLORS.ink, fontFamily: node.kind === 'equipment' ? FONTS.bodySemi : FONTS.bold, fontSize: node.kind === 'mission' ? 14 : 12.5 }}>{node.label}</Text>
      {node.sub ? <Text numberOfLines={1} style={{ textAlign: 'center', color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12 }}>{node.sub}</Text> : null}
    </View>
  );
}

const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };

export function MissionOverviewScreen({ navigation, route }) {
  const missionId = route?.params?.missionId;
  const [data, setData] = useState(null);
  const [canvas, setCanvas] = useState({ width: 0, height: 0 });
  const [overrides, setOverrides] = useState(() => (missionId ? lirePositionsVue(missionId) : {}));
  const [dragging, setDragging] = useState(null);
  const [selected, setSelected] = useState(null);
  const [draftLabel, setDraftLabel] = useState('');
  const [kinds, setKinds] = useState(MISSION_LOCATION_KINDS.map(([key, label]) => ({ key, label })));
  const [states, setStates] = useState(BUILTIN_OBJECT_STATES.map(([key, label, color]) => ({ key, label, color })));
  const [vocabKind, setVocabKind] = useState(null);

  const reload = useCallback(async () => {
    if (!missionId) return;
    const next = await chargerVueEnsembleMission(missionId);
    setData(next);
    const base = { missionId, missionType: next?.mission?.type || null };
    const [k, s] = await Promise.all([
      vocabulaireMission({ ...base, kind: 'location_kind', builtins: MISSION_LOCATION_KINDS, includeHidden: true }),
      vocabulaireMission({ ...base, kind: 'object_state', builtins: BUILTIN_OBJECT_STATES, includeHidden: true }),
    ]);
    if (k.length) setKinds(k);
    if (s.length) setStates(s);
  }, [missionId]);
  useEffect(() => { reload().catch((e) => Alert.alert('Vue indisponible', String(e?.message || e))); }, [reload]);

  const graph = useMemo(() => {
    if (!data) return null;
    const stateColors = Object.fromEntries(states.map((s) => [s.key, s.color]));
    return buildOverviewGraph({ ...data, stateColors, kindLabel: (k) => vocabularyLabel(kinds, k, '') });
  }, [data, kinds, states]);

  const layout = useMemo(() => (graph && canvas.width ? layoutOverview(graph, { ...canvas, overrides }) : null), [graph, canvas, overrides]);
  const px = useCallback((id) => {
    if (dragging?.id === id) return { x: dragging.x, y: dragging.y };
    const p = layout?.positions.get(id);
    return p ? { x: p.x * canvas.width, y: p.y * canvas.height } : null;
  }, [layout, canvas, dragging]);

  const commitPosition = useCallback((id, fx, fy, previous) => {
    setOverrides((current) => {
      const next = { ...current, [id]: { x: Math.max(0.04, Math.min(0.96, fx)), y: Math.max(0.04, Math.min(0.96, fy)) } };
      enregistrerPositionsVue(missionId, next);
      showToast('Position gardée', {
        duration: 5000,
        action: { label: 'Annuler', onPress: () => setOverrides((cur) => { const back = { ...cur }; if (previous) back[id] = previous; else delete back[id]; enregistrerPositionsVue(missionId, back); return back; }) },
      });
      return next;
    });
  }, [missionId]);

  const onDragMove = useCallback((id, x, y) => setDragging({ id, x, y }), []);
  const onDragCancel = useCallback(() => setDragging(null), []);
  const onDragEnd = useCallback((id, x, y) => {
    setDragging(null);
    commitPosition(id, x / canvas.width, y / canvas.height, overrides[id] || null);
  }, [canvas, overrides, commitPosition]);

  const onTap = useCallback((node) => { setSelected(node); setDraftLabel(node.label); }, []);
  const close = () => setSelected(null);
  const done = async (message) => { await reload(); close(); if (message) showToast(message, { tone: 'success' }); };

  const rename = async () => {
    const node = selected;
    const label = draftLabel.trim();
    if (!node || !label || label === node.label) return;
    try {
      if (node.kind === 'site') await renommerSiteMission(node.refId, label);
      else if (node.kind === 'location') await modifierLocalisationMission(node.refId, { label });
      else if (node.kind === 'equipment') await modifierEquipementMission(node.refId, { type: label });
      else return;
      await done('Renommé');
    } catch (e) { Alert.alert('Non renommé', String(e?.message || e)); }
  };

  const setKind = async (key) => { try { await modifierLocalisationMission(selected.refId, { kind: key }); await done(null); } catch (e) { Alert.alert('Non modifié', String(e?.message || e)); } };
  const setState = async (key) => { try { await modifierEquipementMission(selected.refId, { state: key }); await done(null); } catch (e) { Alert.alert('Non modifié', String(e?.message || e)); } };

  const addZone = async () => {
    const node = selected;
    try {
      const siteId = node.kind === 'site' ? node.refId : node.siteId;
      await creerLocalisationMission({ missionId, siteId, parentLocationId: node.kind === 'location' ? node.refId : null, kind: kinds.find((k) => !k.hidden)?.key || 'room', label: 'Nouvelle zone' });
      await done('Zone ajoutée · touche-la pour la renommer');
    } catch (e) { Alert.alert('Zone non ajoutée', String(e?.message || e)); }
  };
  const addObject = async () => {
    const node = selected;
    try {
      const siteId = node.kind === 'site' ? node.refId : node.siteId;
      await creerEquipementMission({ missionId, siteId, locationId: node.kind === 'location' ? node.refId : null, type: 'Nouvel objet' });
      await done('Objet ajouté · touche-le pour le renommer');
    } catch (e) { Alert.alert('Objet non ajouté', String(e?.message || e)); }
  };
  const duplicate = async () => {
    const node = selected;
    try {
      if (node.kind === 'equipment') await dupliquerEquipementMission(node.refId, 1);
      else if (node.kind === 'location') await creerLocalisationMission({ missionId, siteId: node.siteId, parentLocationId: data.locations.find((l) => l.id === node.refId)?.parent_location_id || null, kind: node.kindKey || 'room', label: `${node.label} (copie)` });
      await done('Dupliqué');
    } catch (e) { Alert.alert('Non dupliqué', String(e?.message || e)); }
  };
  const remove = async () => {
    const node = selected;
    if (node.kind === 'equipment') {
      const links = await compterLiensObjet(node.refId);
      if (links.total) { Alert.alert('Suppression impossible', `${node.label} porte ${links.points} point(s), ${links.measures} mesure(s), ${links.photos} photo(s) et ${links.components} composant(s). Les preuves de terrain ne sont jamais effacées : change plutôt son état.`); return; }
      Alert.alert(`Supprimer « ${node.label} » ?`, 'Il n’est relié à aucune preuve. Cette suppression est définitive.', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => supprimerObjetSansLien(node.refId).then(() => done('Objet supprimé')).catch((e) => Alert.alert('Non supprimé', String(e?.message || e))) },
      ]);
    } else if (node.kind === 'location') {
      const children = graph.nodes.filter((n) => n.parentId === node.id).length;
      Alert.alert(`Supprimer « ${node.label} » ?`, `${children ? `${children} élément(s) rangé(s) dedans : les sous-zones sont supprimées, les objets restent sur le site. ` : ''}Cette suppression est définitive.`, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => supprimerLocalisationMission(node.refId).then(() => done('Zone supprimée')).catch((e) => Alert.alert('Non supprimée', String(e?.message || e))) },
      ]);
    }
  };
  const nudge = (dx, dy) => {
    const p = layout?.positions.get(selected.id);
    if (!p) return;
    commitPosition(selected.id, p.x + dx, p.y + dy, overrides[selected.id] || null);
  };
  const resetOne = () => {
    setOverrides((current) => { const next = { ...current }; delete next[selected.id]; enregistrerPositionsVue(missionId, next); return next; });
    showToast('Position automatique reprise', { tone: 'success' });
  };
  const resetAll = () => {
    const previous = overrides;
    setOverrides({});
    enregistrerPositionsVue(missionId, {});
    showToast('Tout le dessin est revenu en automatique', { duration: 6000, action: { label: 'Annuler', onPress: () => { setOverrides(previous); enregistrerPositionsVue(missionId, previous); } } });
  };

  const nodes = graph?.nodes || [];
  const manualCount = Object.keys(overrides).length;
  const sel = selected ? nodes.find((n) => n.id === selected.id) || selected : null;

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 }}>
        {Object.entries(STATUS_LABEL).map(([key, label]) => (
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: STATUS_COLOR[key] }} />
            <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5 }}>{label}</Text>
          </View>
        ))}
        <View style={{ flex: 1 }} />
        {manualCount ? <SheetChip label={`Tout en automatique (${manualCount})`} icon="refresh" onPress={resetAll} /> : null}
      </View>
      <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12.5, paddingHorizontal: 16, marginBottom: 4 }}>
        Touche un élément pour le modifier · glisse-le pour le déplacer{layout?.lod ? ' · objets regroupés dans leur zone (+n)' : ''}
      </Text>
      <View style={{ flex: 1, margin: 12, marginTop: 4, borderRadius: 24, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.6)', overflow: 'hidden' }}
        onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setCanvas((c) => (c.width === Math.round(width) && c.height === Math.round(height) ? c : { width: Math.round(width), height: Math.round(height) })); }}>
        {canvas.width && layout ? <>
          <Svg width={canvas.width} height={canvas.height} style={{ position: 'absolute' }} pointerEvents="none">
            <Circle cx={canvas.width / 2} cy={canvas.height / 2} r={Math.min(canvas.width, canvas.height) * 0.28} stroke={MISSION_COLORS.accentLine} strokeDasharray="4 8" fill="none" />
            {graph.edges.map(([a, b]) => {
              if (layout.hidden.has(a) || layout.hidden.has(b)) return null;
              const pa = px(a); const pb = px(b);
              if (!pa || !pb) return null;
              const target = nodes.find((n) => n.id === b);
              return <Line key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={STATUS_COLOR[target?.status] || MISSION_COLORS.accentLine} strokeOpacity={0.45} strokeWidth={target?.kind === 'site' ? 3 : 2} />;
            })}
          </Svg>
          {nodes.filter((n) => !layout.hidden.has(n.id)).map((node) => {
            const p = px(node.id);
            return p ? <Node key={node.id} node={node} x={p.x} y={p.y} badge={layout.badges[node.id]} selected={sel?.id === node.id}
              onTap={onTap} onDragMove={onDragMove} onDragEnd={onDragEnd} onDragCancel={onDragCancel} /> : null;
          })}
        </> : null}
      </View>

      <BottomSheet visible={!!sel} onClose={close} title={sel?.label || ''} subtitle={sel ? `${{ mission: 'Mission', site: 'Site', location: 'Zone', equipment: 'Objet' }[sel.kind]} · ${STATUS_LABEL[sel.status] || ''}${sel.count ? ` · ${sel.count} point(s) ouvert(s)` : ''}` : ''}>
        {sel ? <View style={{ gap: 12 }}>
          {sel.kind !== 'mission' ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput value={draftLabel} onChangeText={setDraftLabel} onSubmitEditing={rename} style={[inputStyle, { flex: 1 }]} accessibilityLabel="Nom" />
            <SheetButton label="Renommer" icon="edit" onPress={rename} disabled={!draftLabel.trim() || draftLabel.trim() === sel.label} />
          </View> : null}

          {sel.kind === 'location' ? <>
            <Text style={SHEET_TYPE.label}>Niveau ou zone</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {kinds.filter((k) => !k.hidden || k.key === sel.kindKey).map((k) => <SheetChip key={k.key} label={k.label} active={sel.kindKey === k.key} onPress={() => setKind(k.key)} />)}
              <SheetChip label="+ Mes niveaux" icon="tag" onPress={() => setVocabKind('location_kind')} />
            </View>
          </> : null}

          {sel.kind === 'equipment' ? <>
            <Text style={SHEET_TYPE.label}>État</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {states.filter((s) => !s.hidden || s.key === sel.stateKey).map((s) => <SheetChip key={s.key} label={s.label} active={sel.stateKey === s.key} onPress={() => setState(s.key)} />)}
              <SheetChip label="+ Mes états" icon="tag" onPress={() => setVocabKind('object_state')} />
            </View>
          </> : null}

          <Text style={SHEET_TYPE.label}>Actions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {sel.kind === 'site' || sel.kind === 'location' ? <SheetButton label="Ajouter une zone" icon="plus" onPress={addZone} /> : null}
            {sel.kind === 'site' || sel.kind === 'location' ? <SheetButton label="Ajouter un objet" icon="plus" onPress={addObject} /> : null}
            {sel.kind === 'equipment' || sel.kind === 'location' ? <SheetButton label="Dupliquer" icon="copy" tone="neutral" onPress={duplicate} /> : null}
            {sel.kind === 'equipment' ? <SheetButton label="Fiche complète" icon="chevron-right" tone="neutral" onPress={() => { close(); navigation.navigate('MissionEquipment', { missionId, siteId: sel.siteId, equipmentId: sel.refId }); }} /> : null}
            {sel.kind === 'location' || sel.kind === 'site' ? <SheetButton label="Patrimoine" icon="chevron-right" tone="neutral" onPress={() => { close(); navigation.navigate('MissionStructure', { missionId, siteId: sel.kind === 'site' ? sel.refId : sel.siteId }); }} /> : null}
            {sel.kind === 'equipment' || sel.kind === 'location' ? <SheetButton label="Supprimer" icon="trash" tone="neutral" onPress={remove} /> : null}
          </View>

          <Text style={SHEET_TYPE.label}>Place sur le dessin</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <SheetButton label="Gauche" icon="chevron-left" tone="neutral" onPress={() => nudge(-NUDGE, 0)} />
            <SheetButton label="Haut" icon="chevron-up" tone="neutral" onPress={() => nudge(0, -NUDGE)} />
            <SheetButton label="Bas" icon="chevron-down" tone="neutral" onPress={() => nudge(0, NUDGE)} />
            <SheetButton label="Droite" icon="chevron-right" tone="neutral" onPress={() => nudge(NUDGE, 0)} />
            {overrides[sel.id] ? <SheetButton label="Remettre en automatique" icon="refresh" tone="neutral" onPress={resetOne} /> : null}
          </View>
        </View> : null}
      </BottomSheet>
      <MissionVocabularySheet visible={!!vocabKind} onClose={() => setVocabKind(null)} missionId={missionId} missionType={data?.mission?.type || null} initialKind={vocabKind || 'location_kind'} onChanged={reload} />
    </View>
  );
}
