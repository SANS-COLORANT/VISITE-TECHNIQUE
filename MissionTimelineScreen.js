/**
 * Frise du dossier : phases, visites, jalons / objectifs et courbe des réserves
 * sur une seule ligne de temps, avec en tête « le dossier avance / stagne ».
 * Tout se touche : étirer une phase par un bord change ses dates, la glisser la
 * décale, la toucher la renomme ; toucher une visite l'ouvre ; appui long sur la
 * ligne des jalons pose un jalon ou un objectif, qu'on glisse ensuite ; toucher
 * la courbe lit le nombre de réserves ce jour-là. Chaque geste propose Annuler.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, PanResponder, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { showToast } from './PremiumDialogs.js';
import { buildTimeline, clampDay, dayLabel, pulse, scale, sequencePhases, stretchPhase, ticks } from './missionTimeline.js';
import { ajouterJalon, ajouterPhase, chargerFrise, datesPhase, lireJalon, modifierJalon, modifierPhase, restaurerDatesPhase, restaurerJalon, supprimerJalon, supprimerPhase } from './missionTimelineDb.js';
import { missionLabel } from './missionLabels.js';

const PHASE_COLORS = Object.freeze({ planned: '#8FA39A', active: MISSION_COLORS.accent, done: '#3F9B5F', off: '#C3CBC7' });
const VISIT_COLORS = Object.freeze({ completed: '#3F9B5F', validated: '#3F9B5F', in_progress: '#3A8FD6', draft: '#9AA8A0', cancelled: '#C3CBC7' });
const MARK_COLORS = Object.freeze({ late: '#D2483C', missed: '#D2483C', reached: '#3F9B5F', upcoming: '#7F77DD' });
const TONE_COLORS = Object.freeze({ good: '#3F9B5F', warn: '#D9921F', idle: '#9AA8A0' });
const PHASE_STATUSES = ['planned', 'active', 'done', 'skipped'];
const ROW = 46;
const CHART = 130;
const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };

/** Zone tactile glissée à l'horizontale ; un toucher sans glisser = onTap. */
function DragX({ style, px, onTap, onLongPress, onDrag, onEnd, onDragState, children, accessibilityLabel }) {
  const latest = useRef({});
  latest.current = { px, onTap, onLongPress, onDrag, onEnd, onDragState };
  const moved = useRef(false);
  const lastDays = useRef(0);
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 6,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { moved.current = false; lastDays.current = 0; latest.current.onDragState?.(true); },
    onPanResponderMove: (_e, g) => {
      if (Math.abs(g.dx) > 6) moved.current = true;
      if (!moved.current || !latest.current.onDrag) return;
      const days = Math.round(g.dx / latest.current.px);
      if (days !== lastDays.current) { lastDays.current = days; latest.current.onDrag(days); }
    },
    onPanResponderRelease: (_e, g) => {
      const c = latest.current;
      c.onDragState?.(false);
      if (moved.current && c.onEnd) c.onEnd(Math.round(g.dx / c.px));
      else if (!moved.current) c.onTap?.();
    },
    onPanResponderTerminate: () => { latest.current.onDragState?.(false); latest.current.onEnd?.(null); },
  }), []);
  return <View {...responder.panHandlers} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={style}>{children}</View>;
}

function LaneTitle({ children, top }) {
  return <Text style={{ position: 'absolute', left: 8, top, color: COLORS.inkFaint, fontFamily: FONTS.bodySemi, fontSize: 12, letterSpacing: 0.6 }}>{children}</Text>;
}

export function MissionTimelineScreen({ route, navigation }) {
  const missionId = route?.params?.missionId;
  const [raw, setRaw] = useState(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);
  const [readout, setReadout] = useState(null);
  const [phaseSheet, setPhaseSheet] = useState(null);
  const [markSheet, setMarkSheet] = useState(null);

  const reload = useCallback(async () => { if (missionId) setRaw(await chargerFrise(missionId)); }, [missionId]);
  useEffect(() => { reload().catch((e) => Alert.alert('Frise indisponible', String(e?.message || e))); }, [reload]);

  const timeline = useMemo(() => (raw ? buildTimeline(raw) : null), [raw]);
  const verdict = useMemo(() => (timeline ? pulse(timeline) : null), [timeline]);
  const span = timeline ? timeline.end - timeline.start : 1;
  const width = Math.max(boxWidth, zoom ? span * 26 + 32 : boxWidth);
  const sc = useMemo(() => (timeline && width ? scale(timeline, width) : null), [timeline, width]);
  const grads = useMemo(() => (timeline && sc ? ticks(timeline, sc.px) : []), [timeline, sc]);

  if (!timeline || !sc) {
    return <View style={[{ flex: 1 }, missionStyles.screen]} onLayout={(e) => setBoxWidth(Math.round(e.nativeEvent.layout.width - 24))}><Text style={{ padding: 20, color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium }}>Préparation de la frise…</Text></View>;
  }

  const placed = timeline.phases.filter((p) => p.start !== null);
  const unplaced = timeline.phases.filter((p) => p.start === null);
  const phaseTop = 34;
  const visitTop = phaseTop + 22 + Math.max(1, placed.length) * ROW;
  const markTop = visitTop + 22 + 44;
  const chartTop = markTop + 22 + 58;
  const height = chartTop + 22 + CHART + 24;
  const dayW = Math.max(sc.px, 2);

  // --- Phases ---------------------------------------------------------------
  const phaseView = (p) => (preview?.kind === 'phase' && preview.id === p.id ? { ...p, start: preview.start, end: preview.end } : p);
  const commitPhase = async (p, next) => {
    if (!next || (next.start === p.start && next.end === p.end)) { setPreview(null); return; }
    const before = await datesPhase(p.id, next.start, next.end);
    await reload();
    setPreview(null);
    showToast(`« ${p.label} » : ${dayLabel(next.start)} → ${dayLabel(next.end)}`, { duration: 6000, action: { label: 'Annuler', onPress: () => restaurerDatesPhase(p.id, before).then(reload) } });
  };
  const dragPhase = (p, edge) => ({
    onDrag: (days) => setPreview({ kind: 'phase', id: p.id, ...stretchPhase(p, edge, clampDay(timeline, (edge === 'end' ? p.end : p.start) + days)) }),
    onEnd: (days) => (days === null ? setPreview(null) : commitPhase(p, stretchPhase(p, edge, clampDay(timeline, (edge === 'end' ? p.end : p.start) + days)))),
  });
  const placePhase = async (p) => {
    const before = await datesPhase(p.id, timeline.today, timeline.today + 6);
    await reload();
    showToast(`« ${p.label} » placée cette semaine · étire-la par ses bords`, { duration: 6000, action: { label: 'Annuler', onPress: () => restaurerDatesPhase(p.id, before).then(reload) } });
  };

  const placeAll = async () => {
    const slots = sequencePhases(timeline);
    const befores = [];
    for (const s of slots) befores.push([s.id, await datesPhase(s.id, s.start, s.end)]);
    await reload();
    showToast(`${slots.length} phases posées à la suite, une semaine chacune`, { duration: 6000, action: { label: 'Annuler', onPress: async () => { for (const [id, b] of befores) await restaurerDatesPhase(id, b); await reload(); } } });
  };

  // --- Jalons ---------------------------------------------------------------
  const markDay = (m) => (preview?.kind === 'mark' && preview.id === m.id ? preview.day : m.day);
  const commitMark = async (m, days) => {
    setPreview(null);
    if (!days) return;
    const day = clampDay(timeline, m.day + days);
    await modifierJalon(m.id, { day });
    await reload();
    showToast(`« ${m.label} » au ${dayLabel(day)}`, { duration: 6000, action: { label: 'Annuler', onPress: () => modifierJalon(m.id, { day: m.day }).then(reload) } });
  };
  const openMark = async (m) => {
    const row = await lireJalon(m.id);
    if (row) setMarkSheet({ id: m.id, kind: m.kind, label: row.label, day: m.day, targetOpen: m.targetOpen ?? 0, done: !!row.done_at });
  };
  const saveMark = async () => {
    const s = markSheet;
    if (!s?.label?.trim()) return;
    try {
      if (s.id) await modifierJalon(s.id, { label: s.label.trim(), day: s.day, targetOpen: s.kind === 'objective' ? s.targetOpen : null, done: s.kind === 'milestone' ? s.done : undefined });
      else await ajouterJalon(missionId, { kind: s.kind, label: s.label.trim(), day: s.day, targetOpen: s.targetOpen });
      setMarkSheet(null);
      await reload();
      showToast(s.id ? 'Jalon modifié' : s.kind === 'objective' ? 'Objectif posé sur la frise' : 'Jalon posé sur la frise', { tone: 'success' });
    } catch (e) { Alert.alert('Jalon non enregistré', String(e?.message || e)); }
  };
  const deleteMark = async () => {
    const row = await supprimerJalon(markSheet.id);
    setMarkSheet(null);
    await reload();
    showToast(`« ${row?.label || 'Jalon'} » retiré`, { duration: 6000, action: { label: 'Annuler', onPress: () => restaurerJalon(row).then(reload) } });
  };

  // --- Phase : fiche ----------------------------------------------------------
  const savePhase = async () => {
    const s = phaseSheet;
    if (!s?.label?.trim()) return;
    try {
      if (s.id) await modifierPhase(s.id, { label: s.label.trim(), status: s.status });
      else await ajouterPhase(missionId, { label: s.label.trim(), start: timeline.today, end: timeline.today + 13 });
      setPhaseSheet(null);
      await reload();
      showToast(s.id ? 'Phase modifiée' : 'Phase ajoutée · étire-la par ses bords', { tone: 'success' });
    } catch (e) { Alert.alert('Phase non enregistrée', String(e?.message || e)); }
  };
  const unplacePhase = async () => {
    const p = timeline.phases.find((x) => x.id === phaseSheet.id);
    const before = await datesPhase(p.id, null, null);
    setPhaseSheet(null);
    await reload();
    showToast(`« ${p.label} » retirée de la frise`, { duration: 6000, action: { label: 'Annuler', onPress: () => restaurerDatesPhase(p.id, before).then(reload) } });
  };
  const deletePhase = () => {
    const p = phaseSheet;
    Alert.alert(`Supprimer « ${p.label} » ?`, 'Ses visites restent dans la Mission, sans phase.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await supprimerPhase(p.id); setPhaseSheet(null); await reload(); showToast('Phase supprimée'); } },
    ]);
  };

  // --- Courbe -----------------------------------------------------------------
  const maxOpen = Math.max(1, ...timeline.curve.map((c) => Math.max(c.open, c.lifted)));
  const yOf = (n) => CHART - 6 - (n / maxOpen) * (CHART - 20);
  const stepPath = (key) => timeline.curve.map((c, i) => {
    const x = sc.x(c.day);
    const y = yOf(c[key]);
    return i === 0 ? `M${x} ${y}` : `H${x} V${y}`;
  }).join(' ') + (timeline.curve.length ? ` H${sc.x(Math.min(timeline.end, timeline.today + 1))}` : '');
  const lastX = timeline.curve.length ? sc.x(Math.min(timeline.end, timeline.today + 1)) : 0;
  const openArea = timeline.curve.length ? `${stepPath('open')} V${CHART} H${sc.x(timeline.curve[0].day)} Z` : '';
  const readAt = (x) => {
    const day = clampDay(timeline, sc.day(x));
    const row = [...timeline.curve].reverse().find((c) => c.day <= day) || { open: 0, lifted: 0 };
    setReadout({ day, open: day > timeline.today ? null : row.open, lifted: day > timeline.today ? null : row.lifted });
  };

  const nextMark = timeline.milestones.find((m) => m.day >= timeline.today && m.state !== 'reached');

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <ScrollView scrollEnabled={!dragging} contentContainerStyle={{ padding: 12, paddingBottom: 110, gap: 10 }} onLayout={(e) => setBoxWidth(Math.round(e.nativeEvent.layout.width - 24))}>
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', padding: 14, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: TONE_COLORS[verdict.tone] }} />
            <Text style={{ flex: 1, color: COLORS.ink, fontFamily: FONTS.bodySemi, fontSize: 16 }}>{verdict.text}</Text>
          </View>
          <Text style={SHEET_TYPE.meta}>
            {[`${timeline.openNow} ouverte${timeline.openNow > 1 ? 's' : ''}`, `${timeline.lifted} levée${timeline.lifted > 1 ? 's' : ''}`, `${timeline.visits.length} visite${timeline.visits.length > 1 ? 's' : ''}`,
              nextMark ? `prochain : ${nextMark.label} le ${dayLabel(nextMark.day)}` : null].filter(Boolean).join(' · ')}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {span * 26 + 32 > boxWidth ? <>
            <SheetChip label="Tout voir" active={!zoom} onPress={() => setZoom(false)} />
            <SheetChip label="Semaines" active={zoom} onPress={() => setZoom(true)} />
          </> : null}
          <SheetButton label="Phase" icon="add" tone="neutral" onPress={() => setPhaseSheet({ id: null, label: '', status: 'planned' })} />
          <SheetButton label="Jalon" icon="flag" tone="neutral" onPress={() => setMarkSheet({ id: null, kind: 'milestone', label: '', day: timeline.today + 7, targetOpen: 0, done: false })} />
          <SheetButton label="Objectif" icon="done" tone="neutral" onPress={() => setMarkSheet({ id: null, kind: 'objective', label: 'Zéro réserve ouverte', day: timeline.today + 14, targetOpen: 0, done: false })} />
        </View>

        {unplaced.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <Text style={SHEET_TYPE.meta}>À placer :</Text>
          {unplaced.length > 1 ? <SheetChip label={`Poser les ${unplaced.length} à la suite`} icon="route" onPress={placeAll} /> : null}
          {unplaced.map((p) => <SheetChip key={p.id} label={p.label} icon="plus-plain" onPress={() => placePhase(p)} />)}
        </View> : null}

        <ScrollView horizontal scrollEnabled={!dragging} showsHorizontalScrollIndicator={zoom}
          style={{ borderRadius: 16, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF' }}>
          <View style={{ width, height }}>
            {grads.map((g) => (
              <View key={g.day} pointerEvents="none" style={{ position: 'absolute', left: sc.x(g.day), top: 0, bottom: 0 }}>
                <View style={{ position: 'absolute', left: 0, top: 26, bottom: 0, width: 1, backgroundColor: '#EEF1EF' }} />
                <Text style={{ position: 'absolute', left: 4, top: 6, width: 80, color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12 }}>{g.label}</Text>
              </View>
            ))}
            <View pointerEvents="none" style={{ position: 'absolute', left: sc.x(timeline.today) - 1, top: 22, bottom: 0, width: 2, backgroundColor: MISSION_COLORS.accentStrong, opacity: 0.55 }} />

            <LaneTitle top={phaseTop}>PHASES</LaneTitle>
            {placed.map((p0, i) => {
              const p = phaseView(p0);
              const left = sc.x(p.start);
              const w = Math.max(sc.x(p.end + 1) - left, 34);
              const color = PHASE_COLORS[p.tone];
              const top = phaseTop + 20 + i * ROW;
              return (
                <View key={p.id} style={{ position: 'absolute', left, top, width: w, height: ROW - 10 }}>
                  <DragX px={dayW} {...dragPhase(p0, 'move')} onDragState={setDragging} onTap={() => setPhaseSheet({ id: p0.id, label: p0.label, status: p0.status })}
                    accessibilityLabel={`Phase ${p.label}, ${missionLabel('phaseStatus', p.status)}, du ${dayLabel(p.start)} au ${dayLabel(p.end)}`}
                    style={{ flex: 1, borderRadius: 10, backgroundColor: p.tone === 'planned' ? '#F3F6F4' : color, borderWidth: p.tone === 'planned' || p.inferred ? 1.5 : 0, borderColor: color, borderStyle: p.inferred ? 'dashed' : 'solid', justifyContent: 'center', paddingHorizontal: 14 }}>
                    {w >= 110 ? <Text numberOfLines={1} style={{ color: p.tone === 'planned' || p.tone === 'off' ? COLORS.ink : '#FFFFFF', fontFamily: FONTS.bodySemi, fontSize: 13 }}>{p.label}</Text> : null}
                  </DragX>
                  {w < 110 ? <Text numberOfLines={1} pointerEvents="none" style={{ position: 'absolute', left: w + 14, top: 9, width: 220, color: COLORS.ink, fontFamily: FONTS.bodySemi, fontSize: 13 }}>{p.label}</Text> : null}
                  <DragX px={dayW} {...dragPhase(p0, 'start')} onDragState={setDragging} accessibilityLabel={`Début de ${p.label}`}
                    style={{ position: 'absolute', left: -10, top: 0, bottom: 0, width: 22, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 5, height: 20, borderRadius: 3, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: color }} />
                  </DragX>
                  <DragX px={dayW} {...dragPhase(p0, 'end')} onDragState={setDragging} accessibilityLabel={`Fin de ${p.label}`}
                    style={{ position: 'absolute', right: -10, top: 0, bottom: 0, width: 22, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 5, height: 20, borderRadius: 3, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: color }} />
                  </DragX>
                </View>
              );
            })}
            {!placed.length ? <Text style={{ position: 'absolute', left: 8, top: phaseTop + 30, color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 13 }}>Aucune phase datée · « Phase » pour en ajouter une</Text> : null}

            <LaneTitle top={visitTop}>VISITES</LaneTitle>
            {timeline.visits.map((v, i) => {
              const sameDay = timeline.visits.slice(0, i).filter((o) => o.day === v.day).length;
              return (
                <Pressable key={v.id} onPress={() => navigation.navigate('MissionVisit', { missionId, visitId: v.id })} hitSlop={8}
                  accessibilityRole="button" accessibilityLabel={`Ouvrir la visite du ${dayLabel(v.day)}, ${missionLabel('visitStatus', v.status)}`}
                  style={{ position: 'absolute', left: sc.x(v.day) + dayW / 2 - 13 + sameDay * 10, top: visitTop + 22 + sameDay * 4, width: 26, height: 26, borderRadius: 13, backgroundColor: VISIT_COLORS[v.status] || VISIT_COLORS.draft, borderWidth: 3, borderColor: '#FFFFFF', elevation: 2, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } }} />
              );
            })}

            <LaneTitle top={markTop}>JALONS · appui long pour en poser un</LaneTitle>
            <Pressable delayLongPress={450} onLongPress={(e) => setMarkSheet({ id: null, kind: 'milestone', label: '', day: clampDay(timeline, sc.day(e.nativeEvent.locationX)), targetOpen: 0, done: false })}
              style={{ position: 'absolute', left: 0, right: 0, top: markTop + 18, height: 56 }} />
            {timeline.milestones.map((m) => {
              const x = sc.x(markDay(m)) + dayW / 2;
              const color = MARK_COLORS[m.state] || MARK_COLORS.upcoming;
              return (
                <DragX key={m.id} px={dayW} onDragState={setDragging} onTap={() => openMark(m)}
                  onDrag={(days) => setPreview({ kind: 'mark', id: m.id, day: clampDay(timeline, m.day + days) })} onEnd={(days) => commitMark(m, days)}
                  accessibilityLabel={`${m.kind === 'objective' ? 'Objectif' : 'Jalon'} ${m.label}, le ${dayLabel(m.day)}`}
                  style={{ position: 'absolute', left: x - 50, top: markTop + 20, width: 100, alignItems: 'center' }}>
                  {m.kind === 'objective'
                    ? <View style={{ minWidth: 26, height: 26, borderRadius: 8, paddingHorizontal: 5, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' }}>
                      <Text style={{ color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 12 }}>≤{m.targetOpen ?? 0}</Text>
                    </View>
                    : <View style={{ width: 20, height: 20, margin: 3, transform: [{ rotate: '45deg' }], backgroundColor: color, borderWidth: 2, borderColor: '#FFFFFF' }} />}
                  <Text numberOfLines={1} style={{ marginTop: 3, color: COLORS.ink, fontFamily: FONTS.bodyMedium, fontSize: 12 }}>{m.label}</Text>
                </DragX>
              );
            })}

            <LaneTitle top={chartTop}>RÉSERVES · ouvertes et levées</LaneTitle>
            <Pressable onPress={(e) => readAt(e.nativeEvent.locationX)} style={{ position: 'absolute', left: 0, top: chartTop + 20, width, height: CHART }}
              accessibilityLabel="Courbe des réserves : toucher pour lire un jour">
              <Svg width={width} height={CHART} pointerEvents="none">
                <Line x1={0} x2={width} y1={CHART - 6} y2={CHART - 6} stroke="#E3E8E5" strokeWidth={1} />
                {openArea ? <Path d={openArea} fill="#D9921F" opacity={0.16} /> : null}
                {timeline.curve.length ? <Path d={stepPath('open')} stroke="#D9921F" strokeWidth={2.5} fill="none" /> : null}
                {timeline.curve.length ? <Path d={stepPath('lifted')} stroke="#3F9B5F" strokeWidth={2.5} fill="none" strokeDasharray="6 4" /> : null}
                {readout ? <Line x1={sc.x(readout.day) + dayW / 2} x2={sc.x(readout.day) + dayW / 2} y1={0} y2={CHART} stroke={COLORS.ink} strokeWidth={1} opacity={0.4} /> : null}
              </Svg>
              {timeline.curve.length ? <Text pointerEvents="none" style={{ position: 'absolute', left: Math.min(lastX + 6, width - 90), top: yOf(timeline.openNow) - 18, color: '#B4720F', fontFamily: FONTS.bodySemi, fontSize: 12 }}>{timeline.openNow} ouv.</Text> : null}
              {readout ? <View pointerEvents="none" style={{ position: 'absolute', left: Math.min(Math.max(4, sc.x(readout.day) - 70), width - 150), top: 2, width: 146, borderRadius: 8, backgroundColor: COLORS.ink, padding: 6 }}>
                <Text style={{ color: '#FFFFFF', fontFamily: FONTS.bodyMedium, fontSize: 12 }}>{dayLabel(readout.day, { withYear: true })}</Text>
                <Text style={{ color: '#FFFFFF', fontFamily: FONTS.bodyMedium, fontSize: 12 }}>{readout.open === null ? 'à venir' : `${readout.open} ouverte${readout.open > 1 ? 's' : ''} · ${readout.lifted} levée${readout.lifted > 1 ? 's' : ''}`}</Text>
              </View> : null}
            </Pressable>
            <View pointerEvents="none" style={{ position: 'absolute', left: 8, top: chartTop + 20 + CHART + 4, flexDirection: 'row', gap: 14 }}>
              <Text style={{ color: '#B4720F', fontFamily: FONTS.bodyMedium, fontSize: 12 }}>━ ouvertes</Text>
              <Text style={{ color: '#3F9B5F', fontFamily: FONTS.bodyMedium, fontSize: 12 }}>╍ levées (cumul)</Text>
            </View>
          </View>
        </ScrollView>
        <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12.5 }}>Étire une phase par ses bords, glisse-la pour la décaler, touche-la pour la renommer · touche une visite pour l’ouvrir · glisse un jalon pour changer sa date.</Text>
      </ScrollView>

      <BottomSheet visible={!!phaseSheet} onClose={() => setPhaseSheet(null)} title={phaseSheet?.id ? 'Phase' : 'Nouvelle phase'} subtitle={phaseSheet?.id ? 'Les dates se changent sur la frise, en étirant la barre.' : 'Placée sur les deux semaines à venir ; étire-la ensuite.'}>
        {phaseSheet ? <View style={{ gap: 10 }}>
          <TextInput value={phaseSheet.label} onChangeText={(v) => setPhaseSheet((s) => ({ ...s, label: v }))} placeholder="Essais et mise en service" placeholderTextColor={COLORS.inkFaint} style={inputStyle} accessibilityLabel="Nom de la phase" />
          {phaseSheet.id ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {PHASE_STATUSES.map((st) => <SheetChip key={st} label={missionLabel('phaseStatus', st)} active={phaseSheet.status === st} onPress={() => setPhaseSheet((s) => ({ ...s, status: st }))} />)}
          </View> : null}
          <SheetButton label={phaseSheet.id ? 'Enregistrer' : 'Ajouter la phase'} icon="check" onPress={savePhase} disabled={!phaseSheet.label.trim()} />
          {phaseSheet.id ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <SheetButton label="Retirer de la frise" icon="undo" tone="neutral" onPress={unplacePhase} />
            <SheetButton label="Supprimer la phase" icon="trash" tone="danger" onPress={deletePhase} />
          </View> : null}
        </View> : null}
      </BottomSheet>

      <BottomSheet visible={!!markSheet} onClose={() => setMarkSheet(null)} title={markSheet ? `${markSheet.id ? '' : 'Nouveau '}${markSheet.kind === 'objective' ? 'objectif' : 'jalon'}`.replace(/^./, (c) => c.toUpperCase()) : ''}
        subtitle={markSheet ? `Le ${dayLabel(markSheet.day, { withYear: true })}` : ''}>
        {markSheet ? <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SheetChip label="Jalon" active={markSheet.kind === 'milestone'} onPress={() => setMarkSheet((s) => ({ ...s, kind: 'milestone' }))} />
            <SheetChip label="Objectif de réserves" active={markSheet.kind === 'objective'} onPress={() => setMarkSheet((s) => ({ ...s, kind: 'objective' }))} />
          </View>
          <TextInput value={markSheet.label} onChangeText={(v) => setMarkSheet((s) => ({ ...s, label: v }))} placeholder={markSheet.kind === 'objective' ? 'Zéro réserve ouverte' : 'OPR, réception, mise en service…'} placeholderTextColor={COLORS.inkFaint} style={inputStyle} accessibilityLabel="Nom du jalon" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {[-7, -1, 1, 7].map((d) => <SheetChip key={d} label={`${d > 0 ? '+' : '−'}${Math.abs(d)} j`} onPress={() => setMarkSheet((s) => ({ ...s, day: s.day + d }))} />)}
          </View>
          {markSheet.kind === 'objective' ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Text style={SHEET_TYPE.meta}>Réserves ouvertes au plus :</Text>
            <SheetChip label="−" onPress={() => setMarkSheet((s) => ({ ...s, targetOpen: Math.max(0, s.targetOpen - 1) }))} />
            <Text style={{ color: COLORS.ink, fontFamily: FONTS.black, fontSize: 18, minWidth: 28, textAlign: 'center' }}>{markSheet.targetOpen}</Text>
            <SheetChip label="+" onPress={() => setMarkSheet((s) => ({ ...s, targetOpen: s.targetOpen + 1 }))} />
          </View> : markSheet.id ? <SheetChip label={markSheet.done ? 'Fait ✓' : 'Marquer comme fait'} active={markSheet.done} onPress={() => setMarkSheet((s) => ({ ...s, done: !s.done }))} /> : null}
          <SheetButton label={markSheet.id ? 'Enregistrer' : 'Poser sur la frise'} icon="flag" onPress={saveMark} disabled={!markSheet.label.trim()} />
          {markSheet.id ? <SheetButton label="Retirer" icon="trash" tone="danger" onPress={deleteMark} /> : null}
        </View> : null}
      </BottomSheet>
    </View>
  );
}
