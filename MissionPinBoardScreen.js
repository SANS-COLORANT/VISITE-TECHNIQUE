/**
 * Plan à épingles : chaque réserve posée sur le plan, à la couleur de son statut.
 * Appui long sur le plan = poser une réserve ici. Toucher une épingle = sa fiche :
 * statut, levée en deux temps (déclarée par l'entreprise, validée avec photo
 * « après »), photos avant / après, historique. Glisser = déplacer (Annuler).
 * Filtres par statut et par entreprise. Mêmes réserves que la fiche, le rapport
 * et l'Excel : rien n'est dupliqué.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, PanResponder, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { EmptyState } from './EmptyState.js';
import { showToast } from './PremiumDialogs.js';
import { PIN_STATUS, buildPins, countByStatus, filterPins, nextSteps, pinColor, pinStatusLabel, responsibles } from './missionPinBoard.js';
import { apercuPlan, chargerEpinglesPlan, deplacerEpingle, historiquePoint, listerPlansMission, poserReserveSurPlan } from './missionPinBoardDb.js';
import { choisirEtImporterPlanMission } from './missionPlanDb.js';
import { mettreAJourStatutPoint } from './missionsDb.js';
import { capturerPhotoMission } from './missionMediaDb.js';
import { missionDate } from './missionLabels.js';

const PIN = 40;
const MISSION_PALETTE = Object.freeze({ accent: MISSION_COLORS.accent, light: MISSION_COLORS.accentLight, dark: MISSION_COLORS.accentDark, spark: '#8CC7A6' });
const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };

function Pin({ pin, size, onTap, onMove, onDragState }) {
  const start = useRef(null);
  const moved = useRef(false);
  const [drag, setDrag] = useState(null);
  const latest = useRef({});
  latest.current = { pin, size, onTap, onMove, onDragState };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { const c = latest.current; start.current = { x: c.pin.x * c.size.w, y: c.pin.y * c.size.h }; moved.current = false; c.onDragState(true); },
    onPanResponderMove: (_e, g) => {
      if (Math.abs(g.dx) + Math.abs(g.dy) > 6) moved.current = true;
      if (moved.current) setDrag({ x: start.current.x + g.dx, y: start.current.y + g.dy });
    },
    onPanResponderRelease: (_e, g) => {
      const c = latest.current;
      c.onDragState(false);
      setDrag(null);
      if (moved.current) c.onMove(c.pin, (start.current.x + g.dx) / c.size.w, (start.current.y + g.dy) / c.size.h);
      else c.onTap(c.pin);
    },
    onPanResponderTerminate: () => { latest.current.onDragState(false); setDrag(null); },
  }), []);
  const x = drag ? drag.x : pin.x * size.w;
  const y = drag ? drag.y : pin.y * size.h;
  const color = pinColor(pin);
  return (
    <View {...responder.panHandlers} accessibilityRole="button" accessibilityLabel={`Réserve ${pin.number} ${pin.label}, ${pinStatusLabel(pin.status)}`}
      style={{ position: 'absolute', left: x - PIN / 2, top: y - PIN, width: PIN, height: PIN + 6, alignItems: 'center' }}>
      <View style={{ width: PIN, height: PIN, borderRadius: PIN / 2, borderBottomRightRadius: 4, transform: [{ rotate: '45deg' }], backgroundColor: color, borderWidth: 3, borderColor: '#FFFFFF',
        shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ transform: [{ rotate: '-45deg' }], color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 13 }}>{pin.number}</Text>
      </View>
    </View>
  );
}

export function MissionPinBoardScreen({ route }) {
  const missionId = route?.params?.missionId;
  const [plans, setPlans] = useState(null);
  const [docId, setDocId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [data, setData] = useState(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const [statusFilter, setStatusFilter] = useState(null);
  const [respFilter, setRespFilter] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState([]);
  const [draft, setDraft] = useState(null);
  const [dragging, setDragging] = useState(false);

  const loadPlans = useCallback(async () => {
    const list = await listerPlansMission(missionId);
    setPlans(list);
    setDocId((current) => (current && list.some((p) => p.id === current) ? current : list[0]?.id || null));
  }, [missionId]);
  useEffect(() => { loadPlans().catch((e) => Alert.alert('Plans indisponibles', String(e?.message || e))); }, [loadPlans]);

  const doc = plans?.find((p) => p.id === docId) || null;
  useEffect(() => {
    let alive = true;
    setPreview(null);
    if (!doc) return undefined;
    apercuPlan(doc).then((p) => {
      if (!alive || !p) return;
      if (p.width && p.height) setPreview(p);
      else Image.getSize(p.uri, (w, h) => alive && setPreview({ ...p, width: w, height: h }), () => alive && setPreview({ ...p, width: 1200, height: 850 }));
    }).catch((e) => Alert.alert('Plan illisible', String(e?.message || e)));
    return () => { alive = false; };
  }, [doc]);

  const reload = useCallback(async () => { if (missionId && docId) setData(await chargerEpinglesPlan(missionId, docId)); }, [missionId, docId]);
  useEffect(() => { reload().catch(() => {}); }, [reload]);

  const pins = useMemo(() => (data ? buildPins(data) : []), [data]);
  const shown = useMemo(() => filterPins(pins, { status: statusFilter, responsible: respFilter }), [pins, statusFilter, respFilter]);
  const counts = useMemo(() => countByStatus(pins), [pins]);
  const companies = useMemo(() => responsibles(pins), [pins]);
  const size = preview && boxWidth ? { w: boxWidth, h: (boxWidth * preview.height) / preview.width } : null;
  const sel = selectedId ? pins.find((p) => p.id === selectedId) || null : null;

  const openPin = useCallback(async (pin) => { setSelectedId(pin.id); setHistory(await historiquePoint(pin.pointId)); }, []);
  const move = useCallback(async (pin, x, y) => {
    const before = { x: pin.x, y: pin.y };
    await deplacerEpingle(pin.annotationId, x, y);
    await reload();
    showToast(`Épingle ${pin.number} déplacée`, { duration: 5000, action: { label: 'Annuler', onPress: () => deplacerEpingle(pin.annotationId, before.x, before.y).then(reload) } });
  }, [reload]);

  const setStatus = async (pin, to, comment = null) => {
    const previous = pin.status;
    try {
      await mettreAJourStatutPoint(pin.pointId, to, { comment: comment || `Depuis le plan : ${pinStatusLabel(to)}` });
      await reload();
      setHistory(await historiquePoint(pin.pointId));
      showToast(`${pin.label} : ${pinStatusLabel(to)}`, { duration: 6000, action: { label: 'Annuler', onPress: () => mettreAJourStatutPoint(pin.pointId, previous, { comment: 'Changement annulé' }).then(reload) } });
    } catch (e) { Alert.alert('Statut non modifié', String(e?.message || e)); }
  };

  const photo = async (pin, role) => {
    try {
      const saved = await capturerPhotoMission({ missionId, pointId: pin.pointId, phaseRole: role, label: role === 'after' ? `Après · ${pin.label}` : `Avant · ${pin.label}`, type: 'terrain' });
      if (saved) { await reload(); showToast(role === 'after' ? 'Photo après ajoutée' : 'Photo avant ajoutée', { tone: 'success' }); }
      return saved;
    } catch (e) { Alert.alert('Photo impossible', String(e?.message || e)); return null; }
  };

  const step = (pin, s) => {
    if (s.to === 'closed' && s.needsPhoto) {
      Alert.alert('Valider sans photo « après » ?', 'La levée est mieux prouvée avec une photo après travaux.', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Valider sans photo', onPress: () => setStatus(pin, 'closed', 'Levée validée sans photo après') },
        { text: 'Prendre la photo', onPress: async () => { if (await photo(pin, 'after')) setStatus(pin, 'closed', 'Levée validée avec photo après'); } },
      ]);
      return;
    }
    setStatus(pin, s.to);
  };

  const place = async () => {
    if (!draft?.label?.trim()) return;
    try {
      await poserReserveSurPlan({ missionId, documentId: docId, x: draft.x, y: draft.y, label: draft.label.trim(), responsible: draft.responsible?.trim() || null, priority: draft.urgent ? 'Urgent' : null });
      setDraft(null);
      await reload();
      showToast('Réserve posée sur le plan', { tone: 'success' });
    } catch (e) { Alert.alert('Réserve non posée', String(e?.message || e)); }
  };

  const importPlan = async () => {
    try { const r = await choisirEtImporterPlanMission({ missionId }); if (r) await loadPlans(); } catch (e) { Alert.alert('Import impossible', String(e?.message || e)); }
  };

  if (plans && !plans.length) {
    return (
      <View style={[{ flex: 1, justifyContent: 'center' }, missionStyles.screen]}>
        <EmptyState palette={MISSION_PALETTE} icon="map" title="Importe un plan pour y poser les réserves"
          message="PDF ou photo du plan. Ensuite, un appui long sur le plan pose une réserve à cet endroit ; sa couleur suit son statut jusqu’à la levée."
          actionLabel="Importer un plan" actionIcon="upload" onAction={importPlan} />
      </View>
    );
  }

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <View style={{ paddingHorizontal: 12, paddingTop: 10, gap: 8 }}>
        {plans && plans.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {plans.map((p) => <SheetChip key={p.id} label={p.name || 'Plan'} icon="map" active={p.id === docId} onPress={() => setDocId(p.id)} />)}
          <SheetChip label="+ Plan" onPress={importPlan} />
        </ScrollView> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <SheetChip label={`Toutes · ${pins.length}`} active={!statusFilter} onPress={() => setStatusFilter(null)} />
          {PIN_STATUS.map((s) => (
            <SheetChip key={s.key} label={`${s.label} · ${counts[s.key] || 0}`} active={statusFilter === s.key} onPress={() => setStatusFilter(statusFilter === s.key ? null : s.key)} />
          ))}
        </ScrollView>
        {companies.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <SheetChip label="Toutes les entreprises" active={!respFilter} onPress={() => setRespFilter(null)} />
          {companies.map((c) => <SheetChip key={c} label={c} active={respFilter === c} onPress={() => setRespFilter(respFilter === c ? null : c)} />)}
        </ScrollView> : null}
        <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12.5 }}>Appui long sur le plan : poser une réserve ici · touche une épingle pour la suivre · glisse-la pour la déplacer</Text>
      </View>

      <ScrollView scrollEnabled={!dragging} contentContainerStyle={{ padding: 12, paddingBottom: 110 }} onLayout={(e) => setBoxWidth(Math.round(e.nativeEvent.layout.width - 24))}>
        {size ? (
          <Pressable onLongPress={(e) => setDraft({ x: e.nativeEvent.locationX / size.w, y: e.nativeEvent.locationY / size.h, label: '', responsible: respFilter || '', urgent: false })} delayLongPress={450}
            style={{ width: size.w, height: size.h, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF' }}>
            <Image source={{ uri: preview.uri }} style={{ width: size.w, height: size.h }} resizeMode="stretch" />
            {shown.map((pin) => <Pin key={pin.id} pin={pin} size={size} onTap={openPin} onMove={move} onDragState={setDragging} />)}
            {draft ? <View pointerEvents="none" style={{ position: 'absolute', left: draft.x * size.w - 10, top: draft.y * size.h - 10, width: 20, height: 20, borderRadius: 10, borderWidth: 3, borderColor: MISSION_COLORS.accentStrong, backgroundColor: 'rgba(255,255,255,0.7)' }} /> : null}
          </Pressable>
        ) : <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, padding: 20 }}>Préparation du plan…</Text>}
      </ScrollView>

      <BottomSheet visible={!!draft} onClose={() => setDraft(null)} title="Nouvelle réserve ici" subtitle="Elle rejoint les réserves de la Mission, le rapport et l’Excel.">
        {draft ? <View style={{ gap: 10 }}>
          <TextInput value={draft.label} onChangeText={(v) => setDraft((d) => ({ ...d, label: v }))} placeholder="Calorifuge absent sur départ" placeholderTextColor={COLORS.inkFaint} style={inputStyle} accessibilityLabel="Intitulé de la réserve" />
          <TextInput value={draft.responsible} onChangeText={(v) => setDraft((d) => ({ ...d, responsible: v }))} placeholder="Entreprise responsable (facultatif)" placeholderTextColor={COLORS.inkFaint} style={inputStyle} accessibilityLabel="Entreprise responsable" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {companies.map((c) => <SheetChip key={c} label={c} active={draft.responsible === c} onPress={() => setDraft((d) => ({ ...d, responsible: c }))} />)}
            <SheetChip label="Urgente" icon="warning" active={draft.urgent} onPress={() => setDraft((d) => ({ ...d, urgent: !d.urgent }))} />
          </View>
          <SheetButton label="Poser la réserve" icon="location" onPress={place} disabled={!draft.label.trim()} />
        </View> : null}
      </BottomSheet>

      <BottomSheet visible={!!sel} onClose={() => setSelectedId(null)} title={sel ? `${sel.number}. ${sel.label}` : ''} subtitle={sel ? [pinStatusLabel(sel.status), sel.responsible, sel.due ? `échéance ${missionDate(sel.due) || sel.due}` : null].filter(Boolean).join(' · ') : ''}>
        {sel ? <View style={{ gap: 12 }}>
          <Text style={SHEET_TYPE.label}>Suite</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {nextSteps(sel).map((s) => <SheetButton key={s.to} label={s.label} icon={s.to === 'closed' ? 'check' : s.to === 'to_check' ? 'flag' : 'refresh'} tone={s.to === 'closed' || s.to === 'to_check' ? 'accent' : 'neutral'} onPress={() => step(sel, s)} />)}
          </View>
          <Text style={SHEET_TYPE.label}>Preuves</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <SheetButton label="Photo avant" icon="camera" tone="neutral" onPress={() => photo(sel, 'before')} />
            <SheetButton label={sel.hasAfter ? 'Autre photo après' : 'Photo après'} icon="camera" onPress={() => photo(sel, 'after')} />
          </View>
          {sel.photos.length ? <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
            {sel.photos.map((ph) => (
              <View key={ph.id}>
                <Image source={{ uri: ph.thumbnail_uri || ph.preview_uri || ph.file_uri }} style={{ width: 120, height: 90, borderRadius: 10, backgroundColor: MISSION_COLORS.accentSoft }} />
                <Text style={[SHEET_TYPE.meta, { marginTop: 2 }]}>{ph.phase_role === 'after' ? 'Après' : 'Avant'}</Text>
              </View>
            ))}
          </ScrollView> : <Text style={SHEET_TYPE.meta}>Aucune photo pour l’instant.</Text>}
          {history.length ? <>
            <Text style={SHEET_TYPE.label}>Historique</Text>
            {history.map((h, i) => <Text key={i} style={SHEET_TYPE.meta}>{missionDate(h.created_at, { withTime: true })} · {pinStatusLabel(h.status_after)}{h.comment ? ` · ${h.comment}` : ''}</Text>)}
          </> : null}
        </View> : null}
      </BottomSheet>
    </View>
  );
}
