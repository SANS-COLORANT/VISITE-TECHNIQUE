import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, styles, FONTS, CIBLE_MIN } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { ButtonGlow } from './ButtonGlow.js';
import {
  MISSION_FAMILIES,
  creerMissionClient,
  creerMissionDraft,
  creerMissionSite,
  listerMissionClients,
  listerMissionSites,
  listerTypesMissionUtilises,
} from './missionsDb.js';
import { mesTypesMission } from './missionMesTypes.js';
import { missionsSemblables, resumeReprise } from './missionReprise.js';
import { listerMissionsCandidates, reprendreMission } from './missionRepriseDb.js';
import { enregistrerBriquesMission, listerModelesMission, marquerModeleMissionUtilise, modelFormIds, supprimerModeleMission } from './missionModelsDb.js';
import { rattacherTrame } from './missionFormsDb.js';
import { parseMissionModules } from './missionModules.js';
import { missionSheetStore } from './missionSheetStore.js';
import { SHEET_PREF_KEYS } from './missionSheetPrefs.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { confirmer } from './VisitKit.js';

const TYPE_LABELS = new Map(MISSION_FAMILIES.flatMap((f) => f.types.map(([key, label]) => [key, label])));

function ModelCard({ model, selected, onPress, onDelete }) {
  const modules = parseMissionModules(model.modules_json);
  const meta = [TYPE_LABELS.get(model.type) || 'Type libre', modules.added.length ? `+${modules.added.length} brique(s)` : null, modules.removed.length ? `−${modules.removed.length} brique(s)` : null, modelFormIds(model).length ? `${modelFormIds(model).length} trame(s)` : null, model.use_count ? `utilisé ${model.use_count} fois` : null].filter(Boolean).join(' · ');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`Partir du modèle ${model.label}`} onPress={onPress} activeOpacity={0.8}
        style={{ flex: 1, minHeight: 56, borderRadius: 16, borderWidth: selected ? 2 : 1, borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accentLight : 'rgba(255,255,255,0.9)', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <CvcIcon name={selected ? 'check' : 'copy'} size={22} color={MISSION_COLORS.accentDark} strokeWidth={2} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 14.5 }} numberOfLines={2}>{model.label}</Text>
          <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginTop: 2 }} numberOfLines={2}>{model.description || meta}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Supprimer le modèle ${model.label}`} onPress={onDelete} style={{ width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
        <CvcIcon name="trash" size={20} color={COLORS.inkSoft} strokeWidth={2} />
      </TouchableOpacity>
    </View>
  );
}

function Choice({ selected, label, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{ borderWidth: 1, borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accent : COLORS.white, borderRadius: 13, paddingHorizontal: 14, minHeight: CIBLE_MIN, justifyContent: 'center', marginRight: 8, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      {selected ? <CvcIcon name="check" size={16} color="#FFFFFF" strokeWidth={2.6} /> : null}
      <Text style={{ color: selected ? '#FFFFFF' : COLORS.ink, fontFamily: FONTS.bold, fontSize: 14 }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function MissionCreateScreen({ navigation }) {
  const [family, setFamily] = useState(null);
  const [type, setType] = useState(null);
  const [label, setLabel] = useState('');
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [responsible, setResponsible] = useState('');
  const [clients, setClients] = useState([]);
  const [sites, setSites] = useState([]);
  const [clientId, setClientId] = useState(null);
  const [siteId, setSiteId] = useState(null);
  const [newClient, setNewClient] = useState('');
  const [newSite, setNewSite] = useState('');
  const [saving, setSaving] = useState(false);
  const [models, setModels] = useState([]);
  const [modelId, setModelId] = useState(null);
  const [mesTypes, setMesTypes] = useState([]);
  const [autresTypes, setAutresTypes] = useState(false);
  // Reprise automatique : la Mission déjà faite la plus proche est proposée d'office.
  const [candidats, setCandidats] = useState([]);
  const [repriseId, setRepriseId] = useState(null);
  const [repriseTouchee, setRepriseTouchee] = useState(false);
  useEffect(() => { listerMissionsCandidates().then(setCandidats).catch(() => setCandidats([])); }, []);
  useEffect(() => {
    listerTypesMissionUtilises().then((rows) => setMesTypes(mesTypesMission(rows, MISSION_FAMILIES))).catch(() => setMesTypes([]));
  }, []);
  const reloadModels = useCallback(async () => setModels(await listerModelesMission()), []);
  useEffect(() => { reloadModels().catch(() => setModels([])); }, [reloadModels]);
  const model = useMemo(() => models.find((item) => item.id === modelId) || null, [models, modelId]);
  const semblables = useMemo(() => missionsSemblables(candidats, { type, family, clientId, siteId }), [candidats, type, family, clientId, siteId]);
  const reprise = useMemo(() => (repriseId ? candidats.find((item) => item.id === repriseId) || null : null), [candidats, repriseId]);
  useEffect(() => {
    if (repriseTouchee || modelId) return;
    const top = semblables[0];
    setRepriseId(type && top?.type === type ? top.id : null);
  }, [semblables, type, modelId, repriseTouchee]);
  const pickReprise = (item) => {
    setRepriseTouchee(true);
    if (repriseId === item.id) { setRepriseId(null); return; }
    setRepriseId(item.id);
    setModelId(null);
    if (!type && item.type) { setFamily(item.family || null); setType(item.type); }
  };

  const pickModel = (item) => {
    if (modelId === item.id) { setModelId(null); return; }
    setModelId(item.id);
    setRepriseId(null);
    setRepriseTouchee(true);
    setFamily(item.family || null);
    setType(item.type || null);
    if (!label.trim()) setLabel(item.label);
  };

  const deleteModel = (item) => confirmer({
    title: `Supprimer « ${item.label} » ?`,
    message: 'Les Missions déjà créées avec ce modèle ne changent pas.',
    onConfirm: async () => {
      await supprimerModeleMission(item.id);
      if (modelId === item.id) setModelId(null);
      await reloadModels();
    },
  });

  const reloadClients = useCallback(async () => setClients(await listerMissionClients()), []);
  useEffect(() => { reloadClients().catch(() => {}); }, [reloadClients]);
  useEffect(() => {
    setSiteId(null);
    listerMissionSites(clientId).then(setSites).catch(() => setSites([]));
  }, [clientId]);

  const familyDef = useMemo(() => MISSION_FAMILIES.find((item) => item.key === family), [family]);

  const selectFamily = (key) => {
    setFamily(key);
    setType(null);
  };

  const addClient = async () => {
    if (!newClient.trim()) return;
    try {
      const id = await creerMissionClient({ name: newClient });
      setNewClient('');
      await reloadClients();
      setClientId(id);
    } catch (e) { Alert.alert('Client non créé', String(e.message || e)); }
  };

  const addSite = async () => {
    if (!newSite.trim()) return;
    try {
      const id = await creerMissionSite({ clientId, name: newSite });
      setNewSite('');
      setSites(await listerMissionSites(clientId));
      setSiteId(id);
    } catch (e) { Alert.alert('Site non créé', String(e.message || e)); }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const missionId = await creerMissionDraft({
        family,
        type,
        label,
        reference,
        description,
        responsibleName: responsible,
        clientId,
        siteIds: siteId ? [siteId] : [],
        startDate: new Date().toISOString().slice(0, 10),
      });
      if (model) {
        await enregistrerBriquesMission(missionId, parseMissionModules(model.modules_json));
        if (model.layout_json) missionSheetStore.restoreRaw(SHEET_PREF_KEYS.layout('mission', missionId), model.layout_json);
        for (const formId of modelFormIds(model)) await rattacherTrame(missionId, formId).catch(() => {});
        await marquerModeleMissionUtilise(model.id);
      } else if (reprise) {
        await reprendreMission(reprise.id, missionId);
      }
      (navigation.replace || navigation.navigate)('Mission', { missionId });
    } catch (e) {
      Alert.alert('Mission non créée', String(e.message || e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={[{ flex: 1 }, missionStyles.screen]} contentContainerStyle={{ padding: 16, paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
      <View style={[{ borderRadius: 14, padding: 13, marginBottom: 18 }, missionStyles.infoBox]}>
        <Text style={[{ fontFamily: FONTS.black, fontSize: 12.5 }, missionStyles.accentText]}>Tout est modifiable plus tard</Text>
        <Text style={{ color: COLORS.inkSoft, marginTop: 4, fontSize: 12, lineHeight: 17 }}>
          Tu peux créer un brouillon immédiatement. Aucun champ ci-dessous n’est exigé pour enregistrer la Mission.
        </Text>
      </View>

      {models.length ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Partir d’un de mes modèles</Text>
        {models.map((item) => <ModelCard key={item.id} model={item} selected={modelId === item.id} onPress={() => pickModel(item)} onDelete={() => deleteModel(item)} />)}
        <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginBottom: 14 }}>{model ? 'Briques et disposition du modèle seront appliquées. Tu peux encore changer le type ci-dessous.' : 'Ou choisis une famille et un type :'}</Text>
      </> : null}

      {mesTypes.length ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Mes types de Mission</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 }}>
          {mesTypes.map((item) => <Choice key={item.type} selected={type === item.type} label={item.label} onPress={() => { setFamily(item.family); setType(type === item.type ? null : item.type); }} />)}
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: autresTypes }} onPress={() => setAutresTypes((open) => !open)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', marginBottom: 8 }}>
          <Text style={{ color: MISSION_COLORS.accentDark, fontFamily: FONTS.black, fontSize: 13.5 }}>{autresTypes ? 'Replier les autres types' : 'Autres types de Mission'}</Text>
        </TouchableOpacity>
      </> : null}

      {!mesTypes.length || autresTypes || (type && !mesTypes.some((item) => item.type === type)) ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>1 · Famille proposée</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
          {MISSION_FAMILIES.map((item) => <Choice key={item.key} selected={family === item.key} label={item.label} onPress={() => selectFamily(item.key)} />)}
        </View>

        {familyDef ? <>
          <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 8 }]}>2 · Type de mission</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
            {familyDef.types.map(([key, text]) => <Choice key={key} selected={type === key} label={text} onPress={() => setType(key)} />)}
          </View>
        </> : null}
      </> : null}

      <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 8 }]}>Contexte</Text>
      <TextInput style={[styles.input, missionStyles.input, { marginBottom: 9 }]} value={label} onChangeText={setLabel} placeholder="Objet / nom de la Mission (optionnel)" />
      <TextInput style={[styles.input, missionStyles.input, { marginBottom: 9 }]} value={reference} onChangeText={setReference} placeholder="Référence affaire (optionnelle)" />
      <TextInput style={[styles.input, missionStyles.input, { marginBottom: 9 }]} value={responsible} onChangeText={setResponsible} placeholder="Responsable E&S (optionnel)" />
      <TextInput style={[styles.input, missionStyles.input, { marginBottom: 14, minHeight: 76, textAlignVertical: 'top' }]} multiline value={description} onChangeText={setDescription} placeholder="Contexte / point de départ (optionnel)" />

      <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Client Missions</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
        {clients.map((client) => <Choice key={client.id} selected={clientId === client.id} label={client.name} onPress={() => setClientId(client.id)} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={newClient} onChangeText={setNewClient} placeholder="Nouveau client Missions" />
        <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={addClient}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>＋ Client</Text></TouchableOpacity>
      </View>

      <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Site Missions</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
        {sites.map((site) => <Choice key={site.id} selected={siteId === site.id} label={site.name} onPress={() => setSiteId(site.id)} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
        <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={newSite} onChangeText={setNewSite} placeholder="Nouveau site Missions" />
        <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={addSite}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>＋ Site</Text></TouchableOpacity>
      </View>

      {!model && semblables.length ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Comme une Mission déjà faite</Text>
        {semblables.map((item) => {
          const selected = repriseId === item.id;
          return <TouchableOpacity key={item.id} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`Reprendre comme ${item.label || 'cette Mission'}`} onPress={() => pickReprise(item)} activeOpacity={0.8}
            style={{ minHeight: 56, borderRadius: 16, borderWidth: selected ? 2 : 1, borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accentLight : COLORS.white, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <CvcIcon name={selected ? 'check' : 'copy'} size={22} color={MISSION_COLORS.accentDark} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 14.5 }} numberOfLines={2}>{item.label || TYPE_LABELS.get(item.type) || 'Mission sans nom'}</Text>
              <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginTop: 2 }} numberOfLines={2}>{resumeReprise(item) || TYPE_LABELS.get(item.type) || ''}</Text>
            </View>
          </TouchableOpacity>;
        })}
        <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginBottom: 14 }}>{reprise ? 'Seront repris : trames, briques, réglages « À vérifier », documents attendus et disposition. Aucune donnée de visite.' : 'Touche une Mission pour reprendre sa façon de travailler, ou pars de zéro.'}</Text>
      </> : null}

      <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton, { alignItems: 'center', paddingVertical: 13 }]} disabled={saving} onPress={save}><ButtonGlow tone="mission" />
        <Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>{saving ? 'Création…' : 'Créer / enregistrer le brouillon'}</Text>
      </TouchableOpacity>
      <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 12, textAlign: 'center', marginTop: 8 }}>
        Données locales Missions uniquement · aucune lecture ou remontée Intranet
      </Text>
    </ScrollView>
  );
}
