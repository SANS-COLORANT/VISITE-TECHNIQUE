/**
 * Nouvelle Mission en trois touches : Quoi → Où (facultatif) → C'est parti.
 * Aucune donnée de base n'est nécessaire : clients et sites se créent ici, un
 * client par site si besoin. « Comme d'habitude » relance un type ou un modèle
 * en un geste. La création détaillée reste accessible (MissionCreateDetailed).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { COLORS, FONTS, CIBLE_MIN } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { ButtonGlow } from './ButtonGlow.js';
import {
  MISSION_FAMILIES, creerMissionClient, creerMissionDraft, creerMissionSite, creerVisiteMission,
  getMissionDashboard, listerMissionClients, listerMissions, mettreAJourMission,
} from './missionsDb.js';
import { enregistrerBriquesMission, listerModelesMission, marquerModeleMissionUtilise, modelFormIds } from './missionModelsDb.js';
import { rattacherTrame } from './missionFormsDb.js';
import { parseMissionModules } from './missionModules.js';
import { missionSheetStore } from './missionSheetStore.js';
import { SHEET_PREF_KEYS } from './missionSheetPrefs.js';
import { QUICK_INTENTS, buildHabitRow, defaultMissionLabel, familyOfType, guessMissionType, planQuickSites } from './missionQuickStart.js';
import { annulerAvancementPhases, avancerPhasesMission, phaseChangeMessage } from './missionPhaseProgress.js';
import { showToast } from './PremiumDialogs.js';

const TYPE_LABELS = new Map(MISSION_FAMILIES.flatMap((f) => f.types.map(([key, label]) => [key, label])));
const typeLabel = (type) => TYPE_LABELS.get(type) || null;

function StepLabel({ n, children, hint }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 18, marginBottom: 10 }}>
      <Text style={{ color: MISSION_COLORS.accent, fontFamily: FONTS.black, fontSize: 13, letterSpacing: 0.8 }}>{n}</Text>
      <Text style={{ color: MISSION_COLORS.accentStrong, fontFamily: FONTS.black, fontSize: 17 }}>{children}</Text>
      {hint ? <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12.5 }}>{hint}</Text> : null}
    </View>
  );
}

function Tile({ icon, label, sub, selected, onPress, wide }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} activeOpacity={0.82}
      style={{ flexBasis: wide ? '100%' : '48%', flexGrow: 1, minHeight: 60, borderRadius: 16, borderWidth: selected ? 2 : 1,
        borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accentLight : 'rgba(255,255,255,0.92)',
        paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentSoft }}>
        <CvcIcon name={selected ? 'check' : icon} size={20} color={selected ? '#FFFFFF' : MISSION_COLORS.accentDark} strokeWidth={2.1} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 15 }} numberOfLines={2}>{label}</Text>
        {sub ? <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

function Chip({ label, selected, onPress }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={{ minHeight: CIBLE_MIN, paddingHorizontal: 14, borderRadius: 13, justifyContent: 'center', borderWidth: 1,
        borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accent : '#FFFFFF', marginRight: 8, marginBottom: 8 }}>
      <Text style={{ color: selected ? '#FFFFFF' : MISSION_COLORS.accentDark, fontFamily: FONTS.bold, fontSize: 14 }}>{label}</Text>
    </TouchableOpacity>
  );
}

const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };

export function MissionQuickStartScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const [intentKey, setIntentKey] = useState(null);
  const [type, setType] = useState(null);
  const [freeText, setFreeText] = useState('');
  const [rows, setRows] = useState([{ name: '', client: '' }]);
  const [habits, setHabits] = useState([]);
  const [models, setModels] = useState([]);
  const [clients, setClients] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([listerMissions({ limit: 60 }).catch(() => []), listerModelesMission().catch(() => []), listerMissionClients().catch(() => [])])
      .then(([missions, modelRows, clientRows]) => {
        if (!alive) return;
        setModels(modelRows);
        setClients(clientRows);
        setHabits(buildHabitRow({ missions, models: modelRows }));
      });
    return () => { alive = false; };
  }, []);

  const intent = QUICK_INTENTS.find((item) => item.key === intentKey) || null;
  const guessed = useMemo(() => (intentKey === 'other' ? guessMissionType(freeText, MISSION_FAMILIES) : null), [intentKey, freeText]);
  const chosenType = intentKey === 'other' ? (type || guessed) : type;

  const pickIntent = (key) => {
    if (intentKey === key) { setIntentKey(null); setType(null); return; }
    setIntentKey(key);
    const found = QUICK_INTENTS.find((item) => item.key === key);
    setType(found ? found.types[0] : null);
  };

  const setRow = (index, patch) => setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const findOrCreateClient = async (name, cache) => {
    const key = name.toLocaleLowerCase('fr');
    if (cache.has(key)) return cache.get(key);
    const existing = clients.find((c) => String(c.name || '').toLocaleLowerCase('fr') === key);
    const id = existing ? existing.id : await creerMissionClient({ name });
    cache.set(key, id);
    return id;
  };

  const applyModel = async (missionId, model) => {
    if (!model) return;
    await enregistrerBriquesMission(missionId, parseMissionModules(model.modules_json));
    if (model.layout_json) missionSheetStore.restoreRaw(SHEET_PREF_KEYS.layout('mission', missionId), model.layout_json);
    for (const formId of modelFormIds(model)) await rattacherTrame(missionId, formId).catch(() => {});
    await marquerModeleMissionUtilise(model.id);
  };

  const launch = async ({ missionType, model = null, siteIds = null, startVisit = true, label = null } = {}) => {
    if (busy) return;
    setBusy(true);
    try {
      const plan = planQuickSites(rows);
      const cache = new Map();
      let ids = siteIds;
      let missionClientId = null;
      if (!ids) {
        ids = [];
        for (const row of plan.sites) {
          const clientId = row.client ? await findOrCreateClient(row.client, cache) : null;
          ids.push(await creerMissionSite({ clientId, name: row.name }));
        }
        if (plan.missionClient) missionClientId = await findOrCreateClient(plan.missionClient, cache);
      }
      const finalType = missionType || null;
      const tLabel = typeLabel(finalType);
      const missionLabel = label || (intentKey === 'other' && freeText.trim()) || defaultMissionLabel(tLabel || model?.label, plan.sites);
      const missionId = await creerMissionDraft({
        family: familyOfType(finalType, MISSION_FAMILIES) || model?.family || null,
        type: finalType,
        label: missionLabel,
        clientId: missionClientId,
        siteIds: ids,
        startDate: new Date().toISOString().slice(0, 10),
      });
      await applyModel(missionId, model);
      (navigation.replace || navigation.navigate)('Mission', { missionId });
      if (startVisit) {
        const visitId = await creerVisiteMission({ missionId, siteId: ids[0] || null });
        await mettreAJourMission(missionId, { status: 'active' }).catch(() => {});
        const phaseChanges = await avancerPhasesMission(missionId, 'visit_started').catch(() => []);
        navigation.navigate('MissionVisit', { missionId, visitId });
        if (phaseChanges.length) {
          showToast(phaseChangeMessage(phaseChanges), {
            title: 'Mission créée, visite démarrée', duration: 6000,
            action: { label: 'Annuler', onPress: () => annulerAvancementPhases(phaseChanges).catch(() => {}) },
          });
        }
      }
    } catch (e) {
      Alert.alert('Mission non créée', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const launchHabit = async (habit) => {
    const model = habit.kind === 'model' ? models.find((m) => m.id === habit.modelId) : null;
    let siteIds = null;
    if (habit.fromMissionId && !planQuickSites(rows).sites.length) {
      const dashboard = await getMissionDashboard(habit.fromMissionId).catch(() => null);
      siteIds = (dashboard?.sites || []).map((s) => s.id);
    }
    await launch({ missionType: habit.type || model?.type || null, model, siteIds });
  };

  const ready = Boolean(intentKey);
  const recap = chosenType ? typeLabel(chosenType) : (intentKey === 'other' ? 'Fiche libre, sans type imposé' : null);

  return (
    <ScrollView style={[{ flex: 1 }, missionStyles.screen]} contentContainerStyle={{ padding: 16, paddingBottom: 120, maxWidth: 980, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      {habits.length ? <>
        <StepLabel n="" hint="un toucher, la visite s'ouvre">Comme d'habitude</StepLabel>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 8 }}>
          {habits.map((habit) => (
            <Tile key={habit.key} wide={!wide} icon={habit.kind === 'model' ? 'copy' : 'resume'}
              label={habit.label || typeLabel(habit.type) || 'Mission'}
              sub={habit.kind === 'model' ? 'Mon modèle' : 'Mêmes sites que la dernière fois'}
              onPress={() => launchHabit(habit)} />
          ))}
        </View>
      </> : null}

      <StepLabel n="1" hint="ce que tu fais maintenant">Je fais…</StepLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {QUICK_INTENTS.map((item) => (
          <Tile key={item.key} icon={item.icon} label={item.label} selected={intentKey === item.key}
            sub={typeLabel(item.types[0])} onPress={() => pickIntent(item.key)} />
        ))}
        <Tile wide icon="edit" label="Autre : écrire l'objet" sub="N'importe quelle Mission, même imprévue" selected={intentKey === 'other'} onPress={() => pickIntent('other')} />
      </View>

      {intent && intent.types.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
          {intent.types.map((key) => <Chip key={key} label={typeLabel(key)} selected={type === key} onPress={() => setType(key)} />)}
        </View>
      ) : null}

      {intentKey === 'other' ? (
        <View style={{ marginTop: 12 }}>
          <TextInput value={freeText} onChangeText={(v) => { setFreeText(v); setType(null); }} placeholder="Suivi réseau enterré ZAC Est, désembouage collège…"
            placeholderTextColor={COLORS.inkFaint} style={[inputStyle, missionStyles.input]} accessibilityLabel="Objet de la Mission" />
          <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginTop: 6 }}>
            {guessed ? `Proche de « ${typeLabel(guessed)} » : sa trame et ses outils seront proposés.` : 'Aucun type imposé : la fiche part vide et se construit sur le terrain.'}
          </Text>
        </View>
      ) : null}

      <StepLabel n="2" hint="facultatif · un client par site si besoin">Où ?</StepLabel>
      {rows.map((row, index) => (
        <View key={index} style={{ flexDirection: wide ? 'row' : 'column', gap: 8, marginBottom: 8 }}>
          <TextInput value={row.name} onChangeText={(v) => setRow(index, { name: v })} placeholder={index ? 'Autre site' : 'Site (ex. Chaufferie Nord)'} returnKeyType="next"
            placeholderTextColor={COLORS.inkFaint} style={[inputStyle, missionStyles.input, { flex: 1.3 }]} accessibilityLabel={`Nom du site ${index + 1}`} />
          <TextInput value={row.client} onChangeText={(v) => setRow(index, { client: v })} placeholder="Client (facultatif)" returnKeyType="done"
            placeholderTextColor={COLORS.inkFaint} style={[inputStyle, missionStyles.input, { flex: 1 }]} accessibilityLabel={`Client du site ${index + 1}`} />
        </View>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label="+ Ajouter un site" onPress={() => setRows((current) => [...current, { name: '', client: current[current.length - 1]?.client || '' }])} />
        {clients.slice(0, 6).map((c) => <Chip key={c.id} label={c.name} onPress={() => setRow(rows.length - 1, { client: c.name })} />)}
      </View>
      <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12.5 }}>Locaux, équipements et tronçons s'ajoutent pendant la visite. Laisse vide pour démarrer sans site.</Text>

      <StepLabel n="3">C'est parti</StepLabel>
      {recap ? <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 13.5, marginBottom: 10 }}>{recap} · trame, phases et outils prêts · tout reste modifiable.</Text> : null}
      <TouchableOpacity accessibilityRole="button" disabled={!ready || busy} onPress={() => launch({ missionType: chosenType })}
        style={{ minHeight: 58, borderRadius: 18, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: ready ? 1 : 0.5 }}>
        <ButtonGlow tone="mission" radius={18} />
        <CvcIcon name="play" size={20} color="#FFFFFF" strokeWidth={2.4} />
        <Text style={{ color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 16.5 }}>{busy ? 'Création…' : ready ? 'Démarrer la visite' : 'Choisis d’abord ce que tu fais'}</Text>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginTop: 10 }}>
        <TouchableOpacity accessibilityRole="button" disabled={!ready || busy} onPress={() => launch({ missionType: chosenType, startVisit: false })} style={{ minHeight: CIBLE_MIN, paddingHorizontal: 14, justifyContent: 'center' }}>
          <Text style={{ color: ready ? MISSION_COLORS.accent : COLORS.inkFaint, fontFamily: FONTS.bodyBold, fontSize: 14 }}>Créer sans démarrer</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('MissionCreateDetailed')} style={{ minHeight: CIBLE_MIN, paddingHorizontal: 14, justifyContent: 'center' }}>
          <Text style={{ color: MISSION_COLORS.accent, fontFamily: FONTS.bodyBold, fontSize: 14 }}>Création détaillée</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
