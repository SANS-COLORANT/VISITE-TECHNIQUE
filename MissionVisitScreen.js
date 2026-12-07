import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardOverlay } from './keyboardInset.js';
import { Alert, Image, Keyboard, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MetraSpinner as ActivityIndicator } from './MetraSpinner.js';
import { COLORS, styles, FONTS, CIBLE_MIN } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { annulerAvancementPhases, avancerPhasesMission, phaseChangeMessage } from './missionPhaseProgress.js';
import { showToast } from './PremiumDialogs.js';
import { missionDate, missionLabel } from './missionLabels.js';
import { creerPointMission } from './missionsDb.js';
import { creerActionMission, creerOuTrouverActeurMission, creerReferenceMission, enregistrerDetailsPointMission, enregistrerMesureMission } from './missionDomainDb.js';
import { capturerPhotoMission, choisirEtAjouterDocumentMission } from './missionMediaDb.js';
import { choisirPhotoDansGalerie, compresserPhotoDeGalerie, nettoyerPhotoTemporaireGalerie } from './photoGalleryImport.js';
import { PhotoGalleryImportSheet } from './PhotoGalleryImportSheet.js';
import { PhotosHabituellesSheet } from './PhotosHabituellesSheet.js';
import { listerPhotosHabituellesVisite } from './missionPhotosHabituellesDb.js';
import { demarrerDicteeLocale } from './missionNativeTools.js';
import { enregistrerNoteVocaleMission, genererChecklistFinVisite, ignorerOubliVisite, listerOublisVisite } from './missionVisitQualityDb.js';
import { destinationOubli, OUBLI_FAMILLES } from './missionOublis.js';
import { cleOubli } from './missionOublisQueries.js';
import { SHEET_TONES } from './missionSheetUi.js';
import { getMissionVisitRecipe, MISSION_CAPTURE_MODES } from './missionRecipes.js';
import { getMissionFieldPlaybook } from './missionFieldPlaybooks.js';
import { mesuresProposees } from './missionMesuresProposees.js';
import { ajouterNoteVisiteMission, chargerVisiteMission, compterSaisieVisiteMission, enregistrerValeurTrameMission, mettreAJourVisiteMission } from './missionVisitDb.js';
import { listerStructureMission } from './missionStructureDb.js';
import { modifierEquipementMission } from './missionEquipmentDb.js';
import { chargerContexteAutoVisiteMission, valeurAutoPourChampMission } from './missionVisitAutofillDb.js';
import { chargerMemoireVisiteMission, previousVisitLabel } from './missionVisitMemoryDb.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { ButtonGlow } from './ButtonGlow.js';

const POINT_TYPES = [
  ['reserve', 'Réserve'], ['action', 'Action'], ['request', 'Demande'], ['control', 'Contrôle'], ['decision', 'Décision'], ['information', 'Information'],
];

function ChoiceField({ field, value, onChange }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 7 }}>
    {(field.options || []).map((option) => {
      const selected = value === option;
      return <TouchableOpacity key={option} onPress={() => onChange(selected ? '' : option)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', borderWidth: 1, borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accentLight : COLORS.white, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 8, marginRight: 7, marginBottom: 7 }}><Text style={{ color: selected ? MISSION_COLORS.accentDark : COLORS.ink, fontSize: 12, fontFamily: FONTS.bold }}>{option}</Text></TouchableOpacity>;
    })}
  </View>;
}

function OptionalField({ sectionKey, field, value, autoValue = '', previousValue = '', previousLabel = '', onReusePrevious, onChange, onSave, onDictate, dictationBusy }) {
  return <View style={{ marginBottom: 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
      <Text style={{ flex: 1, color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 12 }}>{field.label}</Text>
      <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 12, fontFamily: FONTS.bodyBold }}>OPTIONNEL</Text>
    </View>
    {autoValue ? <View style={{ marginBottom: 7, borderRadius: 10, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: MISSION_COLORS.accentSoft, padding: 9 }}>
      <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 12, fontFamily: FONTS.black, letterSpacing: 0.45 }}>DÉJÀ CONNU PAR METRA · PAS DE RESSAISIE</Text>
      <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{autoValue}</Text>
    </View> : null}
    {previousValue !== '' && previousValue !== null && previousValue !== undefined ? <View style={{ marginBottom: 7, borderRadius: 10, borderWidth: 1, borderColor: '#D7DDD9', backgroundColor: '#F5F7F6', padding: 9 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, letterSpacing: 0.4 }}>VISITE PRÉCÉDENTE{previousLabel ? ' · ' + previousLabel : ''}</Text>
          <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{String(previousValue)}</Text>
        </View>
        {onReusePrevious ? <TouchableOpacity
          onPress={onReusePrevious}
          style={{ minHeight: CIBLE_MIN, justifyContent: 'center', marginLeft: 8, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.82)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6 }}
        >
          <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 12, fontFamily: FONTS.black }}>REPRENDRE</Text>
        </TouchableOpacity> : null}
      </View>
    </View> : null}
    {field.type === 'choice'
      ? <ChoiceField field={field} value={value || ''} onChange={(next) => { onChange(next); onSave(next); }} />
      : <View>
          <TextInput
            value={value || ''}
            onChangeText={onChange}
            onBlur={() => onSave(value || '')}
            multiline
            placeholder={autoValue ? 'Ajouter uniquement une précision si nécessaire' : 'Laisser vide si non renseigné'}
            placeholderTextColor={COLORS.inkFaint}
            style={[styles.input, missionStyles.input, { minHeight: 62, textAlignVertical: 'top', paddingRight: 46 }]}
          />
          {onDictate ? <TouchableOpacity
            onPress={onDictate}
            disabled={dictationBusy}
            style={{ position: 'absolute', right: 7, top: 7, width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: MISSION_COLORS.accentSoft, alignItems: 'center', justifyContent: 'center' }}
          >
            {dictationBusy ? <Text style={{ fontSize: 16 }}>…</Text> : <CvcIcon name="mic" size={18} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />}
          </TouchableOpacity> : null}
        </View>}
  </View>;
}

export function MissionVisitScreen({ navigation, route }) {
  const routeMissionId = route?.params?.missionId;
  const visitId = route?.params?.visitId;
  const routeLocationId = route?.params?.locationId || '';
  const routeEquipmentId = route?.params?.equipmentId || '';
  const [data, setData] = useState(null);
  const [values, setValues] = useState({});
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  // Écran épuré : raccourcis secondaires et niveau de saisie repliés, toujours accessibles.
  const [plusTerrain, setPlusTerrain] = useState(false);
  // Banc 07/12: the « Mode terrain » card pushed the first field to mid-screen.
  // It folds behind one line, like the shortcuts; one touch opens it.
  const [terrainOuvert, setTerrainOuvert] = useState(false);
  const [niveauOuvert, setNiveauOuvert] = useState(false);
  const [pointModal, setPointModal] = useState(false);
  const [pointType, setPointType] = useState('information');
  const [pointLabel, setPointLabel] = useState('');
  const [pointDescription, setPointDescription] = useState('');
  const [pointResponsible, setPointResponsible] = useState('');
  const [pointDue, setPointDue] = useState('');
  const [pointPriority, setPointPriority] = useState('');
  const [pointCost, setPointCost] = useState('');
  const [pointAllocation, setPointAllocation] = useState('');
  const [pointRequestedAction, setPointRequestedAction] = useState('');
  const [captureMode, setCaptureMode] = useState('standard');
  const [measureModal, setMeasureModal] = useState(false);
  const [measureType, setMeasureType] = useState('');
  const [measureValue, setMeasureValue] = useState('');
  const [measureUnit, setMeasureUnit] = useState('');
  const [measureReference, setMeasureReference] = useState('');
  const [mediaBusy, setMediaBusy] = useState(false);
  const [galerieMissionAsset,setGalerieMissionAsset] = useState(null);
  const [galerieNom,setGalerieNom] = useState('');
  const [photosOuvert,setPhotosOuvert] = useState(false);
  const [photosHabituelles,setPhotosHabituelles] = useState([]);
  const [dictationBusy, setDictationBusy] = useState(false);
  const [checklist, setChecklist] = useState([]);
  const [checklistModal, setChecklistModal] = useState(false);
  const [checklistMode, setChecklistMode] = useState('fin');
  const [oublis, setOublis] = useState([]);
  const [clavierOuvert, setClavierOuvert] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setClavierOuvert(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setClavierOuvert(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const [contextLocations, setContextLocations] = useState([]);
  const [contextEquipment, setContextEquipment] = useState([]);
  const [contextLocationId, setContextLocationId] = useState(routeLocationId);
  const [contextEquipmentId, setContextEquipmentId] = useState(routeEquipmentId);
  const [contextModal, setContextModal] = useState(false);
  const [contextQuery, setContextQuery] = useState('');
  const [autoContext, setAutoContext] = useState({});
  const [previousMemory, setPreviousMemory] = useState({ previousVisit: null, values: {}, summary: null });

  const reload = useCallback(async () => {
    if (!visitId) return;
    setLoading(true);
    try {
      const next = await chargerVisiteMission(visitId);
      setData(next);
      const map = {};
      let nextMode = getMissionFieldPlaybook(next?.visit?.mission_type).defaultMode || 'standard';
      for (const row of next?.values || []) {
        const value = row.value_text ?? row.value_number ?? row.value_boolean ?? row.value_date ?? '';
        if (row.field_code === '__meta.capture_mode') nextMode = value || nextMode;
        else map[row.field_code] = value;
      }
      setValues(map);
      setCaptureMode(nextMode);
      setStats(await compterSaisieVisiteMission(visitId));
      if (next?.visit?.status === 'draft') await mettreAJourVisiteMission(visitId, { status: 'in_progress' });
    } finally { setLoading(false); }
  }, [visitId]);

  useEffect(() => { reload(); }, [reload]);

  // Rafraîchit seulement les listes (points, mesures, photos) sans toucher aux champs en cours de saisie.
  const refreshLists = useCallback(async () => {
    const next = await chargerVisiteMission(visitId).catch(() => null);
    if (next) setData((current) => (current ? { ...current, points: next.points, measures: next.measures, photos: next.photos } : next));
  }, [visitId]);

  const recipe = useMemo(() => getMissionVisitRecipe(data?.visit?.family, data?.visit?.mission_type, captureMode), [data?.visit?.family, data?.visit?.mission_type, captureMode]);
  const playbook = useMemo(() => getMissionFieldPlaybook(data?.visit?.mission_type), [data?.visit?.mission_type]);
  const mesuresEnUneTouche = useMemo(() => mesuresProposees({ saisies: data?.measures || [], metier: playbook?.measures || [] }), [data?.measures, playbook]);
  const actualMissionId = data?.visit?.mission_id || routeMissionId;

  // « Rien oublier » : la liste se recalcule à chaque saisie, sans rien écrire.
  const refreshOublis = useCallback(async () => {
    if (!actualMissionId || !visitId) return;
    try { setOublis(await listerOublisVisite(actualMissionId, visitId)); } catch {}
  }, [actualMissionId, visitId]);
  useEffect(() => { refreshOublis(); }, [refreshOublis, data?.points, data?.measures, data?.photos, stats]);

  // Photos habituelles du type : cochées dès qu'une photo porte leur nom.
  const missionType = data?.visit?.mission_type || null;
  useEffect(() => {
    if (!missionType || !visitId) return;
    let cancelled = false;
    listerPhotosHabituellesVisite(missionType, visitId).then((list) => { if (!cancelled) setPhotosHabituelles(list); }).catch(() => {});
    return () => { cancelled = true; };
  }, [missionType, visitId, data?.photos]);

  useEffect(() => {
    if (!actualMissionId || !visitId) {
      setPreviousMemory({ previousVisit: null, values: {}, summary: null });
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const memory = await chargerMemoireVisiteMission({
          missionId: actualMissionId,
          visitId,
          siteId: data?.visit?.site_id || null,
        });
        if (!cancelled) setPreviousMemory(memory || { previousVisit: null, values: {}, summary: null });
      } catch {
        if (!cancelled) setPreviousMemory({ previousVisit: null, values: {}, summary: null });
      }
    })();
    return () => { cancelled = true; };
  }, [actualMissionId, visitId, data?.visit?.site_id]);

  useEffect(() => {
    if (!actualMissionId || !data?.visit?.site_id) return;
    (async () => {
      try {
        const structure = await listerStructureMission(actualMissionId);
        const siteId = data.visit.site_id;
        const locations = (structure.locations || []).filter((row) => row.site_id === siteId);
        const equipment = (structure.equipment || []).filter((row) => row.site_id === siteId);
        setContextLocations(locations);
        setContextEquipment(equipment);

        if (routeEquipmentId) {
          const selected = equipment.find((row) => row.id === routeEquipmentId);
          if (selected?.location_id) setContextLocationId(selected.location_id);
        }
      } catch {}
    })();
  }, [actualMissionId, data?.visit?.site_id, routeEquipmentId]);

  useEffect(() => {
    if (!actualMissionId) {
      setAutoContext({});
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const next = await chargerContexteAutoVisiteMission(actualMissionId, {
          siteId: data?.visit?.site_id || null,
          locationId: contextLocationId || null,
          equipmentId: contextEquipmentId || null,
        });
        if (!cancelled) setAutoContext(next || {});
      } catch {
        if (!cancelled) setAutoContext({});
      }
    })();
    return () => { cancelled = true; };
  }, [actualMissionId, data?.visit?.site_id, contextLocationId, contextEquipmentId]);

  const selectedContextLocation = useMemo(
    () => contextLocations.find((row) => row.id === contextLocationId) || null,
    [contextLocations, contextLocationId]
  );
  const selectedContextEquipment = useMemo(
    () => contextEquipment.find((row) => row.id === contextEquipmentId) || null,
    [contextEquipment, contextEquipmentId]
  );
  const filteredContextLocations = useMemo(() => {
    const q = contextQuery.trim().toLowerCase();
    if (!q) return contextLocations.slice(0, 120);
    return contextLocations.filter((row) => [row.label,row.kind].some((value) => String(value || '').toLowerCase().includes(q))).slice(0, 120);
  }, [contextLocations, contextQuery]);
  const filteredContextEquipment = useMemo(() => {
    const q = contextQuery.trim().toLowerCase();
    return contextEquipment
      .filter((row) => !contextLocationId || row.location_id === contextLocationId)
      .filter((row) => !q || [row.type,row.brand,row.model].some((value) => String(value || '').toLowerCase().includes(q)))
      .slice(0, 180);
  }, [contextEquipment, contextLocationId, contextQuery]);

  const clearTechnicalContext = () => {
    setContextLocationId('');
    setContextEquipmentId('');
  };

  const selectLocationContext = (locationId) => {
    setContextLocationId(locationId || '');
    if (contextEquipmentId) {
      const currentEquipment = contextEquipment.find((row) => row.id === contextEquipmentId);
      if (!currentEquipment || currentEquipment.location_id !== locationId) setContextEquipmentId('');
    }
  };

  const selectEquipmentContext = (equipmentId) => {
    const equipment = contextEquipment.find((row) => row.id === equipmentId);
    setContextEquipmentId(equipmentId || '');
    if (equipment?.location_id) setContextLocationId(equipment.location_id);
    setContextModal(false);
    setContextQuery('');
  };

  const setContextEquipmentVerification = async (status) => {
    if (!contextEquipmentId || !actualMissionId) return;
    try {
      await modifierEquipementMission(contextEquipmentId, { missionId: actualMissionId, verificationStatus: status, changeComment: 'Statut terrain' });
      setContextEquipment((rows) => rows.map((row) => row.id === contextEquipmentId ? { ...row, verification_status: status } : row));
      const next = await chargerContexteAutoVisiteMission(actualMissionId, {
        siteId: data?.visit?.site_id || null,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId,
      });
      setAutoContext(next || {});
    } catch (e) {
      Alert.alert('Statut non enregistré', String(e?.message || e));
    }
  };

  const setContextEquipmentLifecycle = async (status) => {
    if (!contextEquipmentId || !actualMissionId) return;
    try {
      await modifierEquipementMission(contextEquipmentId, { missionId: actualMissionId, lifecycleStatus: status, changeComment: 'Cycle projet depuis visite terrain' });
      setContextEquipment((rows) => rows.map((row) => row.id === contextEquipmentId ? { ...row, lifecycle_status: status } : row));
      const next = await chargerContexteAutoVisiteMission(actualMissionId, {
        siteId: data?.visit?.site_id || null,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId,
      });
      setAutoContext(next || {});
    } catch (e) {
      Alert.alert('Cycle projet non enregistré', String(e?.message || e));
    }
  };

  const changeCaptureMode = async (nextMode) => {
    setCaptureMode(nextMode);
    if (!data?.visit || !actualMissionId) return;
    try {
      await enregistrerValeurTrameMission({
        missionId: actualMissionId,
        visitId,
        siteId: data.visit.site_id,
        templateId: '__meta',
        fieldCode: '__meta.capture_mode',
        fieldLabel: 'Mode de saisie',
        value: nextMode,
        valueType: 'text',
      });
    } catch (e) {
      Alert.alert('Mode non enregistré', String(e.message || e));
    }
  };

  const saveField = async (sectionKey, field, value) => {
    if (!data?.visit || !actualMissionId) return;
    try {
      await enregistrerValeurTrameMission({
        missionId: actualMissionId,
        visitId,
        siteId: data.visit.site_id,
        templateId: data.visit.family || 'libre',
        fieldCode: `${sectionKey}.${field.key}`,
        fieldLabel: field.label,
        value,
        valueType: field.type === 'number' ? 'number' : field.type === 'boolean' ? 'boolean' : field.type === 'date' ? 'date' : 'text',
      });
      setStats(await compterSaisieVisiteMission(visitId));
    } catch (e) { Alert.alert('Enregistrement impossible', String(e.message || e)); }
  };

  // Enregistrement au fil de la frappe (règle 10) : une écriture différée par champ,
  // vidée à la sortie du champ et au démontage de l'écran (Retour pendant la saisie).
  const saveFieldRef = useRef(saveField);
  saveFieldRef.current = saveField;
  const pendingSaves = useRef(new Map());
  const flushSave = useCallback((code) => {
    const pending = pendingSaves.current.get(code);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingSaves.current.delete(code);
    saveFieldRef.current(pending.sectionKey, pending.field, pending.value);
  }, []);
  const scheduleSave = useCallback((sectionKey, field, value) => {
    const code = `${sectionKey}.${field.key}`;
    const previous = pendingSaves.current.get(code);
    if (previous) clearTimeout(previous.timer);
    const timer = setTimeout(() => flushSave(code), 600);
    pendingSaves.current.set(code, { sectionKey, field, value, timer });
  }, [flushSave]);
  useEffect(() => () => { for (const code of [...pendingSaves.current.keys()]) flushSave(code); }, [flushSave]);

  const addNote = async () => {
    if (!note.trim() || !actualMissionId) return;
    try {
      await ajouterNoteVisiteMission({ missionId: actualMissionId, visitId, siteId: data?.visit?.site_id, content: note, visibility: 'internal' });
      setNote('');
      await reload();
    } catch (e) { Alert.alert('Note non enregistrée', String(e.message || e)); }
  };

  const addPhoto = async ({ general = false, label = null } = {}) => {
    if (!actualMissionId || mediaBusy) return;
    setMediaBusy(true);
    try {
      const photo = await capturerPhotoMission({
        missionId: actualMissionId,
        siteId: data?.visit?.site_id,
        visitId,
        locationId: general === true ? null : contextLocationId || null,
        equipmentId: general === true ? null : contextEquipmentId || null,
        label: label || (general === true ? 'Vue d’ensemble' : 'Photo terrain'),
        type: 'terrain',
      });
      if (photo) { setStats(await compterSaisieVisiteMission(visitId)); refreshLists(); }
    } catch (e) {
      Alert.alert('Photo non enregistrée', String(e?.message || e));
    } finally {
      setMediaBusy(false);
    }
  };

  const choisirPhotoMissionGalerie = async (nom = '') => {
    if(mediaBusy || !actualMissionId) return;
    setGalerieNom(typeof nom === 'string' ? nom : '');
    setMediaBusy(true);
    try {
      const selected=await choisirPhotoDansGalerie();
      if(selected) setGalerieMissionAsset(selected);
    } catch(error) {
      Alert.alert('Galerie Mission indisponible',String(error?.message||error));
    } finally { setMediaBusy(false); }
  };
  const enregistrerGalerieMission = async titre => {
    if(mediaBusy || !galerieMissionAsset?.uri || !actualMissionId)return;
    setMediaBusy(true);
    let compact=null;
    try {
      compact=await compresserPhotoDeGalerie(galerieMissionAsset);
      const saved=await capturerPhotoMission({
        missionId:actualMissionId,siteId:data?.visit?.site_id,visitId,
        locationId:contextLocationId || null,equipmentId:contextEquipmentId || null,
        label:titre,type:'terrain',sourceUri:compact.uri,
      });
      if(saved){
        setGalerieMissionAsset(null);
        setStats(await compterSaisieVisiteMission(visitId));
        refreshLists();
      }
    } catch(error) {
      Alert.alert('Import galerie Mission impossible',String(error?.message||error));
    } finally {
      if(compact?.uri) await nettoyerPhotoTemporaireGalerie(compact.uri);
      setMediaBusy(false);
    }
  };

  const addDocument = async () => {
    if (!actualMissionId || mediaBusy) return;
    setMediaBusy(true);
    try {
      const document = await choisirEtAjouterDocumentMission({
        missionId: actualMissionId,
        siteId: data?.visit?.site_id,
        visitId,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId || null,
        type: 'source_terrain',
      });
      if (document) Alert.alert('Document ajouté', document.name || 'Document enregistré hors ligne.');
    } catch (e) {
      Alert.alert('Document non enregistré', String(e?.message || e));
    } finally {
      setMediaBusy(false);
    }
  };

  const openMeasurePreset = (preset = null) => {
    setMeasureType(preset?.type || '');
    setMeasureUnit(preset?.unit || '');
    setMeasureReference(preset?.referenceValue === null || preset?.referenceValue === undefined ? '' : String(preset.referenceValue));
    setMeasureValue('');
    setMeasureModal(true);
  };

  const openPointPreset = (preset = null) => {
    setPointType(preset?.pointType || 'information');
    setPointLabel(preset?.label || '');
    setPointDescription(preset?.description || '');
    setPointResponsible('');
    setPointDue(preset?.due || '');
    setPointPriority(preset?.priority || '');
    setPointCost(preset?.cost || '');
    setPointAllocation(preset?.allocation || '');
    setPointRequestedAction(preset?.requestedAction || '');
    setPointModal(true);
  };

  const runPlaybookAction = async (item) => {
    if (!item) return;
    if (item.kind === 'photo') {
      await addPhoto();
      return;
    }
    if (item.kind === 'document') {
      await addDocument();
      return;
    }
    if (item.kind === 'measure') {
      openMeasurePreset(item.preset || playbook?.measures?.[0] || null);
      return;
    }
    if (item.kind === 'point') {
      openPointPreset(item.preset || playbook?.pointPresets?.[0] || null);
      return;
    }
    if (item.kind === 'navigate' && item.route) {
      const params = {
        missionId: actualMissionId,
        siteId: data?.visit?.site_id || null,
        visitId,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId || null,
      };
      navigation.navigate(item.route, params);
    }
  };

  const addMeasure = async () => {
    if (!actualMissionId || !measureType.trim()) return;
    try {
      let referenceId = null;
      if (measureReference.trim() !== '') {
        const referenceNumber = Number(measureReference.replace(',', '.'));
        if (!Number.isFinite(referenceNumber)) throw new Error('La référence attendue doit être numérique.');
        referenceId = await creerReferenceMission({
          missionId: actualMissionId,
          siteId: data?.visit?.site_id,
          measureType: measureType,
          value: referenceNumber,
          unit: measureUnit,
          sourceType: 'manual',
          sourceLabel: 'Référence saisie pendant la Mission',
        });
      }
      const submitted = {
        type: measureType.trim(),
        value: measureValue.trim(),
        unit: measureUnit.trim(),
        reference: measureReference.trim(),
      };
      const numericValue = Number(measureValue.replace(',', '.'));
      const result = await enregistrerMesureMission({
        missionId: actualMissionId,
        visitId,
        siteId: data?.visit?.site_id,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId || null,
        type: measureType,
        value: Number.isFinite(numericValue) && measureValue.trim() !== '' ? numericValue : null,
        valueText: Number.isFinite(numericValue) && measureValue.trim() !== '' ? null : measureValue,
        unit: measureUnit,
        referenceId,
        sourceType: 'terrain',
        quality: 'measured',
      });
      setMeasureModal(false);
      setMeasureType('');
      setMeasureValue('');
      setMeasureUnit('');
      setMeasureReference('');
      setStats(await compterSaisieVisiteMission(visitId));
      refreshLists();
      if (result?.anomalyStatus === 'to_check') {
        const description = [
          submitted.value ? 'Mesure : ' + submitted.value + (submitted.unit ? ' ' + submitted.unit : '') : null,
          submitted.reference ? 'Référence : ' + submitted.reference + (submitted.unit ? ' ' + submitted.unit : '') : null,
        ].filter(Boolean).join(' · ');
        Alert.alert(
          'Valeur à contrôler',
          'La mesure dépasse la tolérance de sa référence. METRA la signale sans conclure automatiquement à un défaut.',
          [
            { text: 'Conserver seulement la mesure', style: 'cancel' },
            {
              text: 'Créer un point à contrôler',
              onPress: () => openPointPreset({
                pointType: 'control',
                label: 'Valeur à contrôler · ' + submitted.type,
                description,
                priority: 'À contrôler',
                requestedAction: 'Vérifier cette valeur et son contexte avant conclusion.',
              }),
            },
          ]
        );
      }
    } catch (e) {
      Alert.alert('Mesure non enregistrée', String(e?.message || e));
    }
  };

  const dictateText = async (currentValue, applyValue, { pointId = null } = {}) => {
    if (!actualMissionId || dictationBusy) return;
    setDictationBusy(true);
    try {
      const result = await demarrerDicteeLocale('fr-FR');
      const transcript = String(result?.text || '').trim();
      if (!transcript) return;
      const next = [String(currentValue || '').trim(), transcript].filter(Boolean).join(' ');
      applyValue(next);
      await enregistrerNoteVocaleMission({
        missionId: actualMissionId,
        visitId,
        siteId: data?.visit?.site_id,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId || null,
        pointId,
        transcript,
        locale: 'fr-FR',
      });
    } catch (e) {
      Alert.alert('Dictée indisponible', String(e?.message || e));
    } finally {
      setDictationBusy(false);
    }
  };

  const reallyComplete = async () => {
    await mettreAJourVisiteMission(visitId, { status: 'completed' });
    const phaseChanges = await avancerPhasesMission(actualMissionId, 'visit_completed').catch(() => []);
    setChecklistModal(false);
    // En un geste, à la fin de la visite : les sorties (PDF, Word, texte, photos, tableau).
    if (navigation.replace) navigation.replace('MissionVisitOutputs', { missionId: actualMissionId, visitId, justCompleted: true });
    else navigation.goBack();
    if (phaseChanges.length) {
      showToast(phaseChangeMessage(phaseChanges), {
        title: 'Visite terminée',
        duration: 6000,
        action: { label: 'Annuler', onPress: () => annulerAvancementPhases(phaseChanges).catch(() => {}) },
      });
    }
  };

  const ignoreChecklistItem = async (item) => {
    try {
      await ignorerOubliVisite(actualMissionId, visitId, item);
      const key = cleOubli(item);
      setChecklist((current) => current.filter((row) => cleOubli(row) !== key));
      setOublis((current) => current.filter((row) => cleOubli(row) !== key));
    } catch (e) {
      Alert.alert('Checklist non mise à jour', String(e?.message || e));
    }
  };

  const openChecklistItem = (item) => {
    const dest = destinationOubli(item, { missionId: actualMissionId, visitId, siteId: data?.visit?.site_id || null });
    if (!dest) return;
    setChecklistModal(false);
    if (dest.route) { navigation.navigate(dest.route, dest.params); return; }
    if (dest.context?.locationId) {
      selectLocationContext(dest.context.locationId);
      const location = contextLocations.find((row) => row.id === dest.context.locationId);
      showToast('Photo, mesure, point et dictée iront maintenant dans ce local.', { title: location?.label || 'Local choisi', tone: 'success' });
      return;
    }
    if (dest.action === 'photo') { addPhoto({ general: true }); return; }
    if (dest.action === 'photos') { setPhotosOuvert(true); return; }
    if (dest.action === 'measure') openMeasurePreset(null);
  };

  const openOublisLive = () => {
    setChecklist(oublis);
    setChecklistMode('live');
    setChecklistModal(true);
  };

  // Dictée en un geste : rangée dans le contexte (site, local, équipement) et gardée comme note de visite.
  const dicteeRapide = async () => {
    if (!actualMissionId || dictationBusy) return;
    setDictationBusy(true);
    try {
      const result = await demarrerDicteeLocale('fr-FR');
      const transcript = String(result?.text || '').trim();
      if (!transcript) return;
      const ou = [
        selectedContextLocation?.label,
        selectedContextEquipment ? [selectedContextEquipment.type, selectedContextEquipment.brand, selectedContextEquipment.model].filter(Boolean).join(' · ') : null,
      ].filter(Boolean).join(' › ');
      await enregistrerNoteVocaleMission({
        missionId: actualMissionId,
        visitId,
        siteId: data?.visit?.site_id,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId || null,
        transcript,
        locale: 'fr-FR',
      });
      await ajouterNoteVisiteMission({ missionId: actualMissionId, visitId, siteId: data?.visit?.site_id, content: ou ? `${ou} : ${transcript}` : transcript, visibility: 'internal' });
      setStats(await compterSaisieVisiteMission(visitId));
      showToast(transcript, { title: ou ? `Dictée rangée · ${ou}` : 'Dictée rangée dans la visite', tone: 'success' });
    } catch (e) {
      Alert.alert('Dictée indisponible', String(e?.message || e));
    } finally {
      setDictationBusy(false);
    }
  };

  const addPoint = async () => {
    if (!actualMissionId) return;
    try {
      const responsibleActorId = pointResponsible.trim()
        ? await creerOuTrouverActeurMission({ missionId: actualMissionId, siteId: data?.visit?.site_id, company: pointResponsible.trim(), role: 'Responsable action' })
        : null;
      const pointId = await creerPointMission({
        missionId: actualMissionId,
        siteId: data?.visit?.site_id,
        visitId,
        locationId: contextLocationId || null,
        equipmentId: contextEquipmentId || null,
        type: pointType,
        label: pointLabel,
        description: pointDescription,
        responsibleActorId,
        dueText: pointDue,
        priority: pointPriority,
      });
      if (pointCost.trim() || pointAllocation.trim() || pointRequestedAction.trim()) {
        await enregistrerDetailsPointMission({
          pointId,
          costEstimate: pointCost,
          allocation: pointAllocation,
          requestedAction: pointRequestedAction,
        });
      }

      const shouldCreateAction =
        ['reserve', 'action'].includes(pointType)
        || (
          ['request', 'control'].includes(pointType)
          && Boolean(
            pointRequestedAction.trim()
            || pointResponsible.trim()
            || pointDue.trim()
            || pointPriority.trim()
            || pointCost.trim()
            || pointAllocation.trim()
          )
        );
      if (shouldCreateAction) {
        await creerActionMission({
          missionId: actualMissionId,
          sourcePointId: pointId,
          siteId: data?.visit?.site_id,
          locationId: contextLocationId || null,
          equipmentId: contextEquipmentId || null,
          label: pointRequestedAction.trim() || pointLabel.trim() || (pointType === 'reserve' ? 'Lever la réserve' : 'Traiter le point'),
          description: pointDescription,
          priority: pointPriority,
          responsibleActorId,
          dueText: pointDue,
          costEstimate: pointCost,
          allocation: pointAllocation,
        });
      }
      if (
        pointType === 'reserve'
        && contextEquipmentId
        && ['opr_reception','commissioning','passation_travaux_exploitant'].includes(data?.visit?.mission_type)
      ) {
        await modifierEquipementMission(contextEquipmentId, {
          missionId: actualMissionId,
          lifecycleStatus: 'avec_reserve',
          changeComment: 'Réserve créée depuis la visite Mission',
        });
        setContextEquipment((rows) => rows.map((row) => row.id === contextEquipmentId ? { ...row, lifecycle_status: 'avec_reserve' } : row));
      }
      setPointModal(false);
      setPointLabel('');
      setPointDescription('');
      setPointResponsible('');
      setPointDue('');
      setPointPriority('');
      setPointCost('');
      setPointAllocation('');
      setPointRequestedAction('');
      setPointType('information');
      await reload();
    } catch (e) { Alert.alert('Point non créé', String(e.message || e)); }
  };

  const complete = async () => {
    try {
      const checks = await genererChecklistFinVisite(actualMissionId, visitId);
      setChecklist(checks || []);
      setChecklistMode('fin');
      if (checks?.length) {
        setChecklistModal(true);
        return;
      }
      Alert.alert(
        'Terminer cette visite ?',
        'Rien d’oublié d’après la liste. La visite restera modifiable.',
        [
          { text: 'Continuer la saisie', style: 'cancel' },
          { text: 'Terminer', onPress: reallyComplete },
        ]
      );
    } catch (e) {
      Alert.alert(
        'Terminer cette visite ?',
        'La checklist automatique n’a pas pu être calculée. Tu peux quand même terminer la visite.',
        [
          { text: 'Continuer la saisie', style: 'cancel' },
          { text: 'Terminer quand même', onPress: reallyComplete },
        ]
      );
    }
  };

  if (loading && !data) return <View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, missionStyles.screen]}><ActivityIndicator color={MISSION_COLORS.accent}/></View>;
  if (!data?.visit) return <View style={styles.center}><Text style={styles.errorTitle}>Visite Mission introuvable</Text></View>;

  const visit = data.visit;
  return <View style={[{ flex: 1 }, missionStyles.screen]}>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
      <View style={[{ backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 14 }, missionStyles.card]}>
        <Text style={[{ fontSize: 17, fontFamily: FONTS.black }, missionStyles.title]}>{visit.mission_label || 'Mission'}</Text>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, marginTop: 4 }}>{[visit.client_name, visit.site_name, missionDate(visit.visit_date)].filter(Boolean).join(' · ')}</Text>
        <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 12, fontFamily: FONTS.black, marginTop: 9 }}>Aucun champ de cette visite n’est obligatoire.</Text>
      </View>

      <View style={[missionStyles.card, { padding: 11, marginBottom: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, letterSpacing: 0.4 }}>CONTEXTE DE SAISIE</Text>
            <Text style={{ color: COLORS.ink, fontSize: 12, fontFamily: FONTS.black, marginTop: 3 }} numberOfLines={2}>
              {[
                visit.site_name,
                selectedContextLocation?.label,
                selectedContextEquipment ? [selectedContextEquipment.type, selectedContextEquipment.brand, selectedContextEquipment.model].filter(Boolean).join(' · ') : null,
              ].filter(Boolean).join('  ›  ')}
            </Text>
            <Text style={{ color: COLORS.inkFaint, fontSize: 12, lineHeight: 17, marginTop: 3 }}>
              Photos, mesures, points, documents et dictée héritent automatiquement de ce contexte.
            </Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Changer le contexte de saisie" onPress={() => { setContextQuery(''); setContextModal(true); }} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingHorizontal: 8, marginLeft: 6 }}>
            <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 13, fontFamily: FONTS.black }}>Changer</Text>
          </TouchableOpacity>
        </View>
      </View>

      {selectedContextEquipment && (playbook.equipmentVerificationStatuses || []).length ? <View style={[missionStyles.card, { padding: 10, marginBottom: 12 }]}>
        <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, marginBottom: 6 }}>STATUT TERRAIN · 1 GESTE</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {playbook.equipmentVerificationStatuses.map(([key,label]) => {
            const selected = selectedContextEquipment.verification_status === key;
            return <TouchableOpacity
              key={key}
              onPress={() => setContextEquipmentVerification(key)}
              style={{ minHeight: CIBLE_MIN, justifyContent: 'center', 
                borderWidth: 1,
                borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine,
                backgroundColor: selected ? MISSION_COLORS.accentLight : '#FFFFFF',
                borderRadius: 10,
                paddingHorizontal: 9,
                paddingVertical: 7,
                marginRight: 6,
                marginBottom: 6,
              }}
            >
              <Text style={{ color: selected ? MISSION_COLORS.accentStrong : COLORS.inkSoft, fontSize: 12, fontFamily: FONTS.black }}>{label}</Text>
            </TouchableOpacity>;
          })}
        </View>
        <Text style={{ color: COLORS.inkFaint, fontSize: 12, lineHeight: 17 }}>
          Le statut est enregistré sur la fiche équipement et sera réutilisé dans l’inventaire, les écarts et le rapport.
        </Text>
      </View> : null}

      {selectedContextEquipment && (playbook.equipmentLifecycleStatuses || []).length ? <View style={[missionStyles.card, { padding: 10, marginBottom: 12 }]}>
        <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, marginBottom: 6 }}>CYCLE PROJET · 1 GESTE</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {playbook.equipmentLifecycleStatuses.map(([key,label]) => {
            const selected = selectedContextEquipment.lifecycle_status === key;
            return <TouchableOpacity
              key={key}
              onPress={() => setContextEquipmentLifecycle(key)}
              style={{ minHeight: CIBLE_MIN, justifyContent: 'center', 
                borderWidth: 1,
                borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine,
                backgroundColor: selected ? MISSION_COLORS.accentLight : '#FFFFFF',
                borderRadius: 10,
                paddingHorizontal: 9,
                paddingVertical: 7,
                marginRight: 6,
                marginBottom: 6,
              }}
            >
              <Text style={{ color: selected ? MISSION_COLORS.accentStrong : COLORS.inkSoft, fontSize: 12, fontFamily: FONTS.black }}>{label}</Text>
            </TouchableOpacity>;
          })}
        </View>
        <Text style={{ color: COLORS.inkFaint, fontSize: 12, lineHeight: 17 }}>
          Une même fiche suit l’ouvrage de l’installation au contrôle, aux réserves, à la réception puis à la mise en service.
        </Text>
      </View> : null}

      {previousMemory.previousVisit ? <View style={[missionStyles.card, { padding: 11, marginBottom: 12, borderColor: '#D7DDD9' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, letterSpacing: 0.45 }}>MÉMOIRE · VISITE PRÉCÉDENTE</Text>
            <Text style={{ color: COLORS.ink, fontSize: 12, fontFamily: FONTS.black, marginTop: 3 }}>{previousVisitLabel(previousMemory.previousVisit)}</Text>
            <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 4 }}>
              {previousMemory.summary?.fieldsCount || 0} champ(s) · {previousMemory.summary?.measures?.length || 0} mesure(s) affichée(s) · {previousMemory.summary?.unresolvedCount || 0} point(s) non soldé(s)
            </Text>
          </View>
          {previousMemory.summary?.openActionsCount ? <TouchableOpacity
            style={[styles.btnSecondary, missionStyles.secondaryButton, { marginLeft: 8 }]}
            onPress={() => navigation.navigate('MissionActions', { missionId: actualMissionId, siteId: data?.visit?.site_id || null })}
          >
            <Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>{previousMemory.summary.openActionsCount} action(s) ouverte(s)</Text>
          </TouchableOpacity> : null}
        </View>
        {(previousMemory.summary?.unresolved || []).length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 44, marginTop: 7 }}>
          {previousMemory.summary.unresolved.map((item, index) => <View key={index} style={{ borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.82)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6, marginRight: 6 }}>
            <Text style={{ color: COLORS.ink, fontSize: 12, fontFamily: FONTS.bold }} numberOfLines={1}>{item.label || 'Point à suivre'}</Text>
            <Text style={{ color: COLORS.inkFaint, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{[item.responsible,item.due,item.priority].filter(Boolean).join(' · ') || missionLabel('actionStatus', item.status)}</Text>
          </View>)}
        </ScrollView> : null}
        <Text style={{ color: COLORS.inkFaint, fontSize: 12, lineHeight: 17, marginTop: 6 }}>
          Les valeurs précédentes restent grisées : METRA ne les recopie jamais automatiquement. « Reprendre » confirme explicitement une valeur encore valable.
        </Text>
      </View> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {[
          [stats?.fields_count || 0, 'champs'],
          [stats?.points_count || 0, 'points'],
          [stats?.measures_count || 0, 'mesures'],
          [stats?.photos_count || 0, 'photos'],
          [stats?.notes_count || 0, 'notes'],
        ].map(([value, label]) => <View key={label} style={[{ minWidth: 84, flexGrow: 1, borderRadius: 12, padding: 10 }, missionStyles.statBox]}><Text style={{ color: MISSION_COLORS.accentStrong, fontFamily: FONTS.black, fontSize: 15 }}>{value}</Text><Text style={{ color: COLORS.inkSoft, fontSize: 12 }}>{label}</Text></View>)}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { flex: 1 }]} numberOfLines={1}>Mode terrain · {playbook.label}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: terrainOuvert }} onPress={() => setTerrainOuvert((open) => !open)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingHorizontal: 8 }}>
          <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 13, fontFamily: FONTS.black }}>{terrainOuvert ? 'Fermer' : `${(playbook.quickActions || []).slice(0, 8).length} raccourcis`}</Text>
        </TouchableOpacity>
      </View>
      {terrainOuvert ? <View style={[missionStyles.card, { padding: 12, marginBottom: 12 }]}>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17 }}>{playbook.objective}</Text>
        {plusTerrain ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 38, marginTop: 9 }}>
          {(playbook.steps || []).map((step, index) => <View key={step} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ minHeight: 28, borderRadius: 9, backgroundColor: MISSION_COLORS.accentSoft, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: MISSION_COLORS.accentStrong, fontSize: 12, fontFamily: FONTS.black }}>{index + 1} · {step}</Text>
            </View>
            {index < playbook.steps.length - 1 ? <CvcIcon name="chevron-right" size={16} color={MISSION_COLORS.accentLineStrong} strokeWidth={2.1} /> : null}
          </View>)}
        </ScrollView> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 }}>
          {(playbook.quickActions || []).slice(0, 8).map((item) => <TouchableOpacity
            key={item.key}
            activeOpacity={0.82}
            disabled={mediaBusy && ['photo','document'].includes(item.kind)}
            style={[styles.btnSecondary, missionStyles.secondaryButton, { flex: 0, flexGrow: 0, minHeight: CIBLE_MIN, paddingHorizontal: 14, justifyContent: 'center' }]}
            onPress={() => runPlaybookAction(item)}
          >
            {/* Une ligne, taille fixe : sans cela le libellé se coupait au milieu des mots (« Circ / uits »). */}
            <Text numberOfLines={1} style={[styles.btnSecondaryText, missionStyles.secondaryButtonText, { fontSize: 14 }]}>{item.label}</Text>
          </TouchableOpacity>)}
        </View>

        {plusTerrain && (playbook.measures || []).length ? <>
          <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, marginTop: 10, marginBottom: 5 }}>MESURES COURANTES</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {playbook.measures.slice(0, 8).map((preset) => <TouchableOpacity
              key={preset.type + '|' + preset.unit}
              onPress={() => openMeasurePreset(preset)}
              style={{ borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.82)', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, minHeight: CIBLE_MIN, justifyContent: 'center' }}
            >
              <Text style={{ color: COLORS.ink, fontSize: 12, fontFamily: FONTS.bold }}>{preset.label}</Text>
              <Text style={{ color: COLORS.inkFaint, fontSize: 12, marginTop: 1 }}>{preset.unit || 'Valeur'}</Text>
            </TouchableOpacity>)}
          </View>
        </> : null}

        {plusTerrain && (playbook.pointPresets || []).length ? <>
          <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, marginTop: 10, marginBottom: 5 }}>POINTS EN 1 GESTE</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {playbook.pointPresets.slice(0, 7).map((preset) => <TouchableOpacity
              key={preset.label}
              onPress={() => openPointPreset(preset)}
              style={{ borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.82)', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, minHeight: CIBLE_MIN, justifyContent: 'center' }}
            >
              <Text style={{ color: COLORS.ink, fontSize: 12, fontFamily: FONTS.bold }} numberOfLines={1}>{preset.label}</Text>
            </TouchableOpacity>)}
          </View>
        </> : null}
        {(playbook.steps || []).length || (playbook.measures || []).length || (playbook.pointPresets || []).length ? <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ expanded: plusTerrain }}
          onPress={() => setPlusTerrain((open) => !open)}
          style={{ minHeight: CIBLE_MIN, justifyContent: 'center', marginTop: 6 }}
        >
          <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 13, fontFamily: FONTS.black }}>{plusTerrain ? 'Moins de raccourcis' : 'Plus de raccourcis : étapes, mesures et points en 1 geste'}</Text>
        </TouchableOpacity> : null}
      </View> : <View style={{ height: 4 }} />}

      <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Saisie libre</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, { flexGrow: 1, alignItems: 'center' }]} onPress={() => openPointPreset(null)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>＋ Point</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, { flexGrow: 1, alignItems: 'center' }]} onPress={() => openMeasurePreset(null)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>＋ Mesure</Text></TouchableOpacity>
        {/* Galerie repliée dans « Photos » : photos habituelles du type, photo nommée, galerie. */}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Photos habituelles, photo nommée ou galerie"
          style={[styles.btnSecondary, missionStyles.secondaryButton, { flexGrow: 1, alignItems: 'center' }]}
          disabled={mediaBusy} onPress={() => setPhotosOuvert(true)}>
          <Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>{photosHabituelles.some((p) => !p.prise) ? `Photos · ${photosHabituelles.filter((p) => !p.prise).length}` : 'Photos'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, { flexGrow: 1, alignItems: 'center' }]} disabled={mediaBusy} onPress={addDocument}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>＋ Document</Text></TouchableOpacity>
      </View>
      <View style={{ height: 6 }} />

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { flex: 1 }]}>Niveau de saisie · {recipe.label}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: niveauOuvert }} onPress={() => setNiveauOuvert((open) => !open)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingHorizontal: 8 }}>
          <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 13, fontFamily: FONTS.black }}>{niveauOuvert ? 'Fermer' : 'Changer'}</Text>
        </TouchableOpacity>
      </View>
      {niveauOuvert ? <><View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
        {MISSION_CAPTURE_MODES.map(([key, label]) => {
          const selected = captureMode === key;
          return <TouchableOpacity key={key} onPress={() => changeCaptureMode(key)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', borderRadius: 11, borderWidth: 1, borderColor: selected ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: selected ? MISSION_COLORS.accentLight : COLORS.white, paddingHorizontal: 11, paddingVertical: 8, marginRight: 7, marginBottom: 7 }}><Text style={{ color: selected ? MISSION_COLORS.accentDark : COLORS.inkSoft, fontSize: 12, fontFamily: FONTS.black }}>{label}</Text></TouchableOpacity>;
        })}
      </View>
      <Text style={{ color: COLORS.inkFaint, fontSize: 12, lineHeight: 17, marginBottom: 12 }}>
        Rapide = constat essentiel · Standard = mesures/comparaisons · Expert = investigation, calculs et analyse approfondie. Le choix reste modifiable à tout moment.
      </Text></> : null}
      <Text style={[styles.sectionLabel, missionStyles.sectionLabel]}>Trame proposée</Text>
      {!recipe.sections.length ? <Text style={{ color: COLORS.inkFaint, fontSize: 12, marginBottom: 16 }}>Mission libre : utilise les Points et Notes, ou complète la Mission plus tard.</Text> : null}
      {recipe.sections.map((section) => <View key={section.key} style={[{ backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderRadius: 15, padding: 14, marginBottom: 12 }, missionStyles.card]}>
        <Text style={{ color: MISSION_COLORS.accentStrong, fontSize: 13.5, fontFamily: FONTS.black, marginBottom: 12 }}>{section.label}</Text>
        {section.fields.map((field) => {
          const code = `${section.key}.${field.key}`;
          return <OptionalField
            key={field.key}
            sectionKey={section.key}
            field={field}
            value={values[code] || ''}
            autoValue={valeurAutoPourChampMission(field, autoContext)}
            previousValue={previousMemory.values?.[code] ?? ''}
            previousLabel={previousVisitLabel(previousMemory.previousVisit)}
            onReusePrevious={() => {
              const next = previousMemory.values?.[code] ?? '';
              setValues((current) => ({ ...current, [code]: next }));
              saveValue(section.key, field, next);
            }}
            onChange={(next) => { setValues((current) => ({ ...current, [code]: next })); scheduleSave(section.key, field, next); }}
            onSave={(next) => { scheduleSave(section.key, field, next); flushSave(code); }}
            dictationBusy={dictationBusy}
            onDictate={field.type === 'choice' ? null : async () => {
              const current = values[code] || '';
              await dictateText(current, async (next) => {
                setValues((all) => ({ ...all, [code]: next }));
                await saveField(section.key, field, next);
              });
            }}
          />;
        })}
      </View>)}

      <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 8 }]}>Note libre</Text>
      <View style={[{ backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderRadius: 14, padding: 12 }, missionStyles.card]}>
        <View>
          <TextInput style={[styles.input, missionStyles.input, { minHeight: 76, textAlignVertical: 'top', paddingRight: 46 }]} multiline value={note} onChangeText={setNote} placeholder="Note terrain / réunion interne…" />
          <TouchableOpacity
            style={{ position: 'absolute', right: 7, top: 7, width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: MISSION_COLORS.accentSoft, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => dictateText(note, setNote)}
            disabled={dictationBusy}
          >{dictationBusy ? <Text style={{ fontSize: 16 }}>…</Text> : <CvcIcon name="mic" size={18} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />}</TouchableOpacity>
        </View>
        <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, { marginTop: 9, alignItems: 'center' }]} onPress={addNote}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Ajouter la note</Text></TouchableOpacity>
      </View>

      {(data.points || []).length ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 18 }]}>Points créés pendant cette visite</Text>
        {data.points.map((point) => <View key={point.id} style={[{ backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderRadius: 12, padding: 11, marginBottom: 7 }, missionStyles.card]}><Text style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 14 }}>{point.label || point.description || 'Point sans titre'}</Text><Text style={{ color: MISSION_COLORS.accentDark, marginTop: 3, fontSize: 12.5 }}>{missionLabel('pointType', point.type)} · {missionLabel('pointStatus', point.status)}</Text></View>)}
      </> : null}

      {(data.measures || []).length ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 18 }]}>Mesures de cette visite</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {data.measures.map((m) => <View key={m.id} style={[{ backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }, missionStyles.card]}>
            <Text style={{ color: COLORS.inkSoft, fontSize: 12 }}>{m.type || 'Mesure'}</Text>
            <Text style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 15, marginTop: 2 }}>{m.value_number ?? m.value_text ?? '—'}{m.unit ? ` ${m.unit}` : ''}</Text>
          </View>)}
        </View>
      </> : null}

      {(data.photos || []).length ? <>
        <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 18 }]}>Photos de cette visite · {data.photos.length}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {data.photos.map((photo) => <Image key={photo.id} source={{ uri: photo.thumbnail_uri || photo.preview_uri || photo.file_uri }} accessibilityLabel={photo.label || 'Photo de la visite'} style={{ width: 120, height: 90, borderRadius: 10, backgroundColor: MISSION_COLORS.accentSoft }} />)}
        </ScrollView>
      </> : null}

      <TouchableOpacity accessibilityRole="button" style={{ marginTop: 22, minHeight: 54, borderRadius: 17, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }} onPress={complete}>
        <ButtonGlow tone="mission" radius={17} />
        <CvcIcon name="tick" size={20} color="#FFFFFF" strokeWidth={2.4} />
        <Text style={{ color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 16 }}>Terminer la visite</Text>
      </TouchableOpacity>
      <Text style={{ color: COLORS.inkFaint, fontSize: 12, textAlign: 'center', marginTop: 8, marginBottom: 90 }}>Tout est déjà enregistré. Tu peux aussi quitter et reprendre plus tard.</Text>
    </ScrollView>

    {clavierOuvert ? null : <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', gap: 8 }}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Photo en un geste, rangée dans le contexte" disabled={mediaBusy} onPress={() => addPhoto()} style={{ flex: 1, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: MISSION_COLORS.accentLineStrong, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, elevation: 4 }}>
        <CvcIcon name="camera" size={20} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />
        <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 14, fontFamily: FONTS.black }}>{mediaBusy ? '…' : 'Photo'}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Dictée en un geste, rangée dans le contexte" disabled={dictationBusy} onPress={dicteeRapide} style={{ flex: 1, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: MISSION_COLORS.accentLineStrong, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, elevation: 4 }}>
        <CvcIcon name="mic" size={20} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />
        <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 14, fontFamily: FONTS.black }}>{dictationBusy ? 'J’écoute…' : 'Dictée'}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={oublis.length ? `${oublis.length} point(s) à vérifier avant de partir` : 'Rien d’oublié'} onPress={openOublisLive} style={{ flex: 1.5, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: oublis.length ? SHEET_TONES.warning.line : MISSION_COLORS.accentLine, backgroundColor: oublis.length ? SHEET_TONES.warning.bg : MISSION_COLORS.accentLight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, elevation: 4 }}>
        <Text style={{ color: oublis.length ? SHEET_TONES.warning.fg : MISSION_COLORS.accentDark, fontSize: 14, fontFamily: FONTS.black }} numberOfLines={1}>{oublis.length ? `À vérifier · ${oublis.length}` : 'Rien d’oublié'}</Text>
        <Text style={{ color: COLORS.inkSoft, fontSize: 11 }} numberOfLines={1}>avant de partir</Text>
      </TouchableOpacity>
    </View>}

    <Modal visible={contextModal} transparent animationType="fade" onRequestClose={() => setContextModal(false)}>
      <KeyboardOverlay><View style={[styles.modalSheet, missionStyles.modalSheet]}>
        <Text style={[styles.modalTitle, missionStyles.title]}>Contexte de saisie</Text>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginBottom: 9 }}>
          Choisis seulement ce que tu connais. METRA reprend ensuite ce contexte dans les nouvelles données sans le redemander.
        </Text>
        <TextInput
          style={[styles.input, missionStyles.input]}
          value={contextQuery}
          onChangeText={setContextQuery}
          placeholder="Rechercher local, chaudière, pompe, CTA, UE, UI…"
        />
        <ScrollView style={{ maxHeight: 390, marginTop: 8 }}>
          <TouchableOpacity onPress={() => { clearTechnicalContext(); setContextModal(false); }} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: MISSION_COLORS.accentLine }}>
            <Text style={{ color: MISSION_COLORS.accentStrong, fontSize: 12, fontFamily: FONTS.black }}>Site entier · {visit.site_name || 'Site'}</Text>
            <Text style={{ color: COLORS.inkFaint, fontSize: 12, marginTop: 2 }}>Aucun local / équipement imposé</Text>
          </TouchableOpacity>

          {filteredContextLocations.length ? <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 10 }]}>Locaux / zones</Text> : null}
          {filteredContextLocations.map((location) => <TouchableOpacity
            key={location.id}
            onPress={() => selectLocationContext(location.id)}
            style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: MISSION_COLORS.accentLine, backgroundColor: contextLocationId === location.id ? MISSION_COLORS.accentSoft : 'transparent' }}
          >
            <Text style={{ color: COLORS.ink, fontSize: 12, fontWeight: contextLocationId === location.id ? '900' : '700' }}>{location.label}</Text>
            <Text style={{ color: COLORS.inkFaint, fontSize: 12, marginTop: 2 }}>{location.kind || 'localisation'}</Text>
          </TouchableOpacity>)}

          {filteredContextEquipment.length ? <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 10 }]}>Équipements {contextLocationId ? 'du local sélectionné' : 'du site'}</Text> : null}
          {filteredContextEquipment.map((equipment) => <TouchableOpacity
            key={equipment.id}
            onPress={() => selectEquipmentContext(equipment.id)}
            style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: MISSION_COLORS.accentLine, backgroundColor: contextEquipmentId === equipment.id ? MISSION_COLORS.accentSoft : 'transparent' }}
          >
            <Text style={{ color: COLORS.ink, fontSize: 12, fontWeight: contextEquipmentId === equipment.id ? '900' : '700' }}>
              {[equipment.type,equipment.brand,equipment.model].filter(Boolean).join(' · ') || 'Équipement'}
            </Text>
          </TouchableOpacity>)}
        </ScrollView>
        <View style={styles.modalActions}>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={clearTechnicalContext}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Réinitialiser</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton]} onPress={() => { setContextModal(false); setContextQuery(''); }}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>Utiliser ce contexte</Text></TouchableOpacity>
        </View>
      </View></KeyboardOverlay>
    </Modal>

    <Modal visible={checklistModal} transparent animationType="fade" onRequestClose={() => setChecklistModal(false)}>
      <KeyboardOverlay><View style={[styles.modalSheet, missionStyles.modalSheet]}>
        <Text style={[styles.modalTitle, missionStyles.title]}>{checklistMode === 'live' ? 'À vérifier avant de partir' : 'Avant de quitter le site'}</Text>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginBottom: 10 }}>
          {checklistMode === 'live'
            ? 'Ce qui manquerait au bureau si tu partais maintenant. La liste se met à jour à chaque saisie.'
            : 'Ce qui risque de manquer au bureau. Rien n’est bloquant : tu peux terminer quand même.'}
        </Text>
        <ScrollView style={{ maxHeight: 420 }}>
          {[...OUBLI_FAMILLES, { key: 'suivi', label: 'Suivi' }].filter((f, i, all) => all.findIndex((x) => x.key === f.key) === i).map((famille) => {
            const items = checklist.filter((item) => (item.famille || 'suivi') === famille.key);
            if (!items.length) return null;
            return <View key={famille.key}>
              <Text style={[styles.sectionLabel, missionStyles.sectionLabel, { marginTop: 8 }]}>{famille.label} · {items.length}</Text>
              {items.map((item) => {
                const dest = destinationOubli(item, { missionId: actualMissionId, visitId, siteId: data?.visit?.site_id || null });
                const tone = item.severity === 'warning' ? SHEET_TONES.warning : SHEET_TONES.accent;
                return <View key={cleOubli(item)} style={{ borderBottomWidth: 1, borderBottomColor: MISSION_COLORS.accentLine, paddingVertical: 9 }}>
                  <Text style={{ color: tone.fg, fontSize: 13, fontFamily: FONTS.black }}>{item.label}</Text>
                  {item.message ? <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{item.message}</Text> : null}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                    {dest ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Aller : ${item.label}`} onPress={() => openChecklistItem(item)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', borderRadius: 11, borderWidth: 1, borderColor: MISSION_COLORS.accent, backgroundColor: MISSION_COLORS.accentLight, paddingHorizontal: 14 }}>
                      <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 13, fontFamily: FONTS.black }}>{dest.action === 'photo' ? 'Prendre la photo' : dest.action === 'photos' ? 'Voir les photos' : dest.action === 'measure' ? 'Saisir une mesure' : dest.context ? 'Aller dans ce local' : 'Aller'}</Text>
                    </TouchableOpacity> : null}
                    <TouchableOpacity accessibilityRole="button" onPress={() => ignoreChecklistItem(item)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingHorizontal: 6 }}>
                      <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.bold }}>Ignorer pour cette visite</Text>
                    </TouchableOpacity>
                  </View>
                </View>;
              })}
            </View>;
          })}
          {!checklist.length ? <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, paddingVertical: 12 }}>Rien d’oublié d’après la liste. Tu peux terminer la visite.</Text> : null}
        </ScrollView>
        <View style={styles.modalActions}>
          {checklistMode === 'live'
            ? <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton]} onPress={() => setChecklistModal(false)}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>Revenir à la visite</Text></TouchableOpacity>
            : <>
              <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={() => setChecklistModal(false)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Revenir à la visite</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton]} onPress={reallyComplete}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>Terminer quand même</Text></TouchableOpacity>
            </>}
        </View>
      </View></KeyboardOverlay>
    </Modal>

    <Modal visible={measureModal} transparent animationType="fade" onRequestClose={() => setMeasureModal(false)}>
      <KeyboardOverlay><View style={[styles.modalSheet, missionStyles.modalSheet]}>
        <Text style={[styles.modalTitle, missionStyles.title]}>Ajouter une mesure</Text>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginBottom: 10 }}>
          Le contexte Mission / site / visite est repris automatiquement. La référence est facultative et sert à calculer l'écart.
        </Text>
        {/* Type et unité en une touche : déjà relevés dans la visite, puis mesures du métier. Jamais de valeur. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingBottom: 8 }}>
          {mesuresEnUneTouche.map((m) => {
            const pris = measureType.trim() === m.type;
            return <TouchableOpacity key={m.type} accessibilityRole="button" accessibilityState={{ selected: pris }}
              onPress={() => { setMeasureType(m.type); setMeasureUnit(m.unit); }}
              style={{ minHeight: CIBLE_MIN, justifyContent: 'center', borderWidth: 1, borderColor: pris ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: pris ? MISSION_COLORS.accentLight : COLORS.white, borderRadius: 11, paddingHorizontal: 12 }}>
              <Text style={{ color: pris ? MISSION_COLORS.accentDark : COLORS.ink, fontSize: 13, fontFamily: FONTS.bold }}>{m.type}{m.unit ? ' · ' + m.unit : ''}</Text>
            </TouchableOpacity>;
          })}
        </ScrollView>
        <TextInput style={[styles.input, missionStyles.input]} value={measureType} onChangeText={setMeasureType} placeholder="Type : température départ, débit, pression…" returnKeyType="next" />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}>
          <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={measureValue} onChangeText={setMeasureValue} keyboardType="decimal-pad" placeholder="Valeur" />
          <TextInput style={[styles.input, missionStyles.input, { width: 92 }]} value={measureUnit} onChangeText={setMeasureUnit} placeholder="Unité" />
        </View>
        <TextInput style={[styles.input, missionStyles.input, { marginTop: 9 }]} value={measureReference} onChangeText={setMeasureReference} keyboardType="decimal-pad" placeholder="Référence attendue (facultatif)" returnKeyType="done" onSubmitEditing={addMeasure} />
        <View style={styles.modalActions}>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={() => setMeasureModal(false)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Annuler</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton]} onPress={addMeasure}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>Enregistrer</Text></TouchableOpacity>
        </View>
      </View></KeyboardOverlay>
    </Modal>

    <Modal visible={pointModal} transparent animationType="fade" onRequestClose={() => setPointModal(false)}>
      <KeyboardOverlay><View style={[styles.modalSheet, missionStyles.modalSheet]}>
        <Text style={[styles.modalTitle, missionStyles.title]}>{pointLabel ? 'Point · ' + pointLabel : 'Ajouter un point'}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
          {POINT_TYPES.map(([key, label]) => <TouchableOpacity key={key} onPress={() => setPointType(key)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', borderWidth: 1, borderColor: pointType === key ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: pointType === key ? MISSION_COLORS.accentLight : COLORS.white, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 7, marginRight: 6, marginBottom: 6 }}><Text style={{ color: pointType === key ? MISSION_COLORS.accentDark : COLORS.ink, fontSize: 12, fontFamily: FONTS.bold }}>{label}</Text></TouchableOpacity>)}
        </View>
        <TextInput style={[styles.input, missionStyles.input]} value={pointLabel} onChangeText={setPointLabel} placeholder="Titre / constat (optionnel)" />
        <View style={{ marginTop: 9 }}>
          <TextInput style={[styles.input, missionStyles.input, { minHeight: 70, textAlignVertical: 'top', paddingRight: 46 }]} multiline value={pointDescription} onChangeText={setPointDescription} placeholder="Description (optionnelle)" />
          <TouchableOpacity
            onPress={() => dictateText(pointDescription, setPointDescription)}
            disabled={dictationBusy}
            style={{ position: 'absolute', right: 7, top: 7, width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: MISSION_COLORS.accentSoft, alignItems: 'center', justifyContent: 'center' }}
          >{dictationBusy ? <Text style={{ fontSize: 16 }}>…</Text> : <CvcIcon name="mic" size={18} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />}</TouchableOpacity>
        </View>
        <View style={{ marginTop: 9 }}>
          <TextInput style={[styles.input, missionStyles.input, { paddingRight: 46 }]} value={pointRequestedAction} onChangeText={setPointRequestedAction} placeholder="Action demandée / suite" />
          <TouchableOpacity
            onPress={() => dictateText(pointRequestedAction, setPointRequestedAction)}
            disabled={dictationBusy}
            style={{ position: 'absolute', right: 7, top: 7, width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: MISSION_COLORS.accentSoft, alignItems: 'center', justifyContent: 'center' }}
          >{dictationBusy ? <Text style={{ fontSize: 16 }}>…</Text> : <CvcIcon name="mic" size={18} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />}</TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}>
          <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={pointResponsible} onChangeText={setPointResponsible} placeholder="Responsable / entreprise" />
          <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={pointDue} onChangeText={setPointDue} placeholder="Échéance" />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}>
          <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={pointPriority} onChangeText={setPointPriority} placeholder="Priorité" />
          <TextInput style={[styles.input, missionStyles.input, { flex: 1 }]} value={pointAllocation} onChangeText={setPointAllocation} placeholder="Imputation / lot" />
          <TextInput style={[styles.input, missionStyles.input, { width: 90 }]} value={pointCost} onChangeText={setPointCost} keyboardType="decimal-pad" placeholder="€ estim." />
        </View>
        <View style={styles.modalActions}>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={() => setPointModal(false)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Annuler</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton]} onPress={addPoint}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>Ajouter</Text></TouchableOpacity>
        </View>
      </View></KeyboardOverlay>
    </Modal>
    <PhotosHabituellesSheet visible={photosOuvert} photos={photosHabituelles} busy={mediaBusy}
      onClose={() => setPhotosOuvert(false)}
      onPhoto={(label) => addPhoto({ label })}
      onGalerie={(nom) => { setPhotosOuvert(false); choisirPhotoMissionGalerie(nom); }} />
    <PhotoGalleryImportSheet asset={galerieMissionAsset}
      contextLabel={galerieNom || 'Photo terrain'} busy={mediaBusy}
      onCancel={()=>setGalerieMissionAsset(null)}
      onConfirm={enregistrerGalerieMission}/>
  </View>;
}
