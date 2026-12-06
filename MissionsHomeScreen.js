import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { COLORS, FONTS, CIBLE_MIN } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { listerMissions, MISSION_FAMILIES } from './missionsDb.js';
import { listerReprisesMissions } from './missionSheetDb.js';
import { GlassCard, IconOrb } from './premiumChrome.js';
import { ButtonGlow } from './ButtonGlow.js';
import { getPrefSync, PREFS } from './uiPrefs.js';
import { formatSheetAgo, plural } from './missionSheetUi.js';
import { choisirEtImporterMissionExcel } from './missionExcelImport.js';
import { confirmerImportRapideAlert, partagerModeleImportRapide } from './missionImportRapideDb.js';
import { resumeImportRapide } from './missionImportRapide.js';
import { choisirEtImporterPackageMission } from './missionPackageImport.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { EmptyState } from './EmptyState.js';
import { SkeletonList } from './Skeleton.js';
import { compterResteAFaireMissions } from './missionVisitQualityDb.js';

const STATUS_LABELS = Object.freeze({
  draft: 'Brouillon',
  active: 'En cours',
  waiting: 'En attente',
  closed: 'Clôturée',
  cancelled: 'Annulée',
});

// Couleurs de pastille par statut : vert actif, ambre en attente, neutre sinon.
const STATUS_TONES = Object.freeze({
  active: { bg: MISSION_COLORS.accentLight, fg: MISSION_COLORS.accentDark, bar: MISSION_COLORS.accent },
  waiting: { bg: '#FFF4DE', fg: '#8A5B12', bar: '#E0A84B' },
  draft: { bg: MISSION_COLORS.accentSoft, fg: COLORS.inkSoft, bar: MISSION_COLORS.accentLineStrong },
  closed: { bg: '#EEF0EE', fg: '#5E6A63', bar: '#C9D2CC' },
  cancelled: { bg: '#F3EFEF', fg: '#7A6464', bar: '#D8CACA' },
});

const TYPE_LABELS = new Map(MISSION_FAMILIES.flatMap((family) => family.types.map(([key, label]) => [key, label])));
const FAMILY_LABELS = new Map(MISSION_FAMILIES.map((family) => [family.key, family.label]));
const typeLabel = (mission) => TYPE_LABELS.get(mission.type) || FAMILY_LABELS.get(mission.family) || mission.type || mission.family || null;

// 'points' n'est pas un statut : Missions qui ont au moins un point non clôturé.
const FILTERS = Object.freeze([
  ['all', 'Toutes'],
  ['active', 'En cours'],
  ['waiting', 'En attente'],
  ['draft', 'Brouillons'],
  ['points', 'Points ouverts'],
  ['closed', 'Clôturées'],
]);
const FILTER_LABELS = new Map(FILTERS);

const openPoints = (mission) => Number(mission.open_point_count || 0);
const matchesFilter = (mission, filter) => {
  if (filter === 'all') return true;
  if (filter === 'points') return openPoints(mission) > 0;
  if (filter === 'closed') return mission.status === 'closed' || mission.status === 'cancelled';
  return mission.status === filter;
};

// Chiffre clé dans le bandeau vert : touche = filtre la liste, re-touche = tout afficher.
function HeroStat({ value, label, selected, onPress }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${value} ${label}, filtrer la liste`}
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        flex: 1,
        minWidth: 130, // 4 par ligne sur tablette, 2 × 2 sur téléphone
        minHeight: 64,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: selected ? '#FFFFFF' : 'rgba(255,255,255,0.10)',
        borderWidth: 1,
        borderColor: selected ? '#FFFFFF' : 'rgba(255,255,255,0.22)',
      }}
    >
      <Text style={{ fontSize: 24, lineHeight: 28, fontFamily: FONTS.black, color: selected ? MISSION_COLORS.accentStrong : '#FFFFFF' }}>{value}</Text>
      <Text numberOfLines={1} style={{ marginTop: 2, fontSize: 12, fontFamily: FONTS.bodyBold, color: selected ? MISSION_COLORS.accentDark : '#D7EEE0' }}>{label}</Text>
    </TouchableOpacity>
  );
}

function HeroButton({ icon, label, onPress, disabled, primary = false }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.82}
      style={{
        minHeight: 48,
        borderRadius: 14,
        paddingHorizontal: 15,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
        marginBottom: 8,
        opacity: disabled ? 0.6 : 1,
        backgroundColor: primary ? '#FFFFFF' : 'rgba(255,255,255,0.12)',
        borderWidth: primary ? 0 : 1,
        borderColor: 'rgba(255,255,255,0.35)',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <CvcIcon name={icon} size={18} color={primary ? MISSION_COLORS.accentStrong : '#FFFFFF'} strokeWidth={2.2} />
        <Text style={{ color: primary ? MISSION_COLORS.accentStrong : '#FFFFFF', fontFamily: FONTS.bodyBold, fontSize: 14 }}>{label}</Text>
      </View>
    </TouchableOpacity>
  );
}

function Tag({ children, strong = false }) {
  return (
    <View style={{ borderRadius: 9, backgroundColor: strong ? MISSION_COLORS.accentLight : MISSION_COLORS.accentSoft, paddingHorizontal: 8, paddingVertical: 5 }}>
      <Text style={{ color: strong ? MISSION_COLORS.accentDark : COLORS.inkSoft, fontSize: 12, fontFamily: strong ? FONTS.bodyBold : FONTS.bodySemi }}>{children}</Text>
    </View>
  );
}

function MissionCard({ mission, onPress, style, reste = null }) {
  const tone = STATUS_TONES[mission.status] || STATUS_TONES.draft;
  const points = openPoints(mission);
  const touched = formatSheetAgo(mission.updated_at || mission.created_at);
  const context = [mission.client_name, typeLabel(mission)].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir la Mission ${mission.label || 'sans titre'}, ${STATUS_LABELS[mission.status] || 'Brouillon'}`}
      activeOpacity={0.82}
      onPress={onPress}
      style={[{
        backgroundColor: 'rgba(255,255,255,0.88)',
        borderWidth: 1,
        borderColor: MISSION_COLORS.accentLine,
        borderRadius: 18,
        padding: 15,
        paddingLeft: 18,
        marginBottom: 10,
        overflow: 'hidden',
      }, style]}
    >
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: tone.bar }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: COLORS.ink, fontFamily: FONTS.black, fontSize: 15.5, lineHeight: 20 }} numberOfLines={2}>
            {mission.label || 'Mission sans titre'}
          </Text>
          <Text style={{ color: context ? COLORS.inkSoft : COLORS.inkFaint, fontSize: 12.5, lineHeight: 17, marginTop: 4, fontFamily: FONTS.bodyMedium }} numberOfLines={1}>
            {context || 'Client et type à compléter'}
          </Text>
        </View>
        <View style={{ backgroundColor: tone.bg, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 }}>
          <Text style={{ color: tone.fg, fontSize: 12, fontFamily: FONTS.bodyBold }}>{STATUS_LABELS[mission.status] || mission.status || 'Brouillon'}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        {reste?.total ? (
          <View style={{ borderRadius: 9, backgroundColor: reste.warning ? '#FFF4DF' : MISSION_COLORS.accentLight, paddingHorizontal: 8, paddingVertical: 5 }}>
            <Text style={{ color: reste.warning ? '#8A5B14' : MISSION_COLORS.accentDark, fontSize: 12, fontFamily: FONTS.bodyBold }}>Reste à faire · {reste.total}</Text>
          </View>
        ) : null}
        {points > 0 ? <Tag strong>{plural(points, 'point ouvert', 'points ouverts')}</Tag> : null}
        <Tag>{plural(Number(mission.visit_count || 0), 'visite')}</Tag>
        <Tag>{plural(Number(mission.site_count || 0), 'site')}</Tag>
        {mission.reference ? <Tag>Réf. {mission.reference}</Tag> : null}
      </View>
      {touched ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 }}>
          <CvcIcon name="clock" size={13} color={COLORS.inkFaint} strokeWidth={2} />
          <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.bodyMedium }}>Modifiée {touched}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

function FilterChip({ active, label, count, onPress }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        borderRadius: 13,
        paddingHorizontal: 14,
        minHeight: CIBLE_MIN,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        marginRight: 7,
        marginBottom: 7,
        borderWidth: 1,
        borderColor: active ? MISSION_COLORS.accent : MISSION_COLORS.accentLine,
        backgroundColor: active ? MISSION_COLORS.accent : '#FFFFFF',
      }}
    >
      <Text style={{ color: active ? '#FFFFFF' : MISSION_COLORS.accentDark, fontSize: 13.5, fontFamily: FONTS.bodyBold }}>{label}</Text>
      <View style={{ minWidth: 22, paddingHorizontal: 6, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? 'rgba(255,255,255,0.22)' : MISSION_COLORS.accentSoft }}>
        <Text style={{ color: active ? '#FFFFFF' : COLORS.inkSoft, fontSize: 12, fontFamily: FONTS.bodyBold }}>{count}</Text>
      </View>
    </TouchableOpacity>
  );
}

function SectionLabel({ children, right }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
      <Text style={[{ flex: 1, fontSize: 12, fontFamily: FONTS.bodyBold, textTransform: 'uppercase', letterSpacing: 0.6 }, missionStyles.sectionLabel]}>{children}</Text>
      {right ? <Text style={{ color: COLORS.inkSoft, fontSize: 12, fontFamily: FONTS.bodyMedium }}>{right}</Text> : null}
    </View>
  );
}

const MISSION_PALETTE = Object.freeze({ accent: MISSION_COLORS.accent, light: MISSION_COLORS.accentLight, dark: MISSION_COLORS.accentDark, spark: '#8CC7A6' });

export function MissionsHomeScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const columns = width >= 720 ? 2 : 1;
  const [missions, setMissions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [importing, setImporting] = useState(false);
  const [restoringPackage, setRestoringPackage] = useState(false);
  const [resumeVisit, setResumeVisit] = useState(null);
  const [reste, setReste] = useState({});

  const reload = useCallback(async () => {
    try {
      const [list, resumes] = await Promise.all([
        listerMissions({ limit: 100 }),
        listerReprisesMissions({ limit: 1 }).catch(() => []),
      ]);
      setMissions(list);
      setResumeVisit(resumes?.[0] || null);
      // « Reste à faire » des Missions en cours, calculé après l'affichage de la liste.
      const actives = list.filter((m) => !['closed', 'cancelled'].includes(m.status)).slice(0, 40).map((m) => m.id);
      compterResteAFaireMissions(actives).then(setReste).catch(() => {});
    }
    finally { setLoaded(true); }
  }, []);

  const pullToRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await reload(); } finally { setRefreshing(false); }
  }, [reload]);

  // Âge de la dernière sauvegarde automatique, seulement si un dossier est configuré.
  const backupLine = useMemo(() => {
    if (!getPrefSync(PREFS.dossierSauvegardeAuto, null)) return null;
    const last = getPrefSync(PREFS.derniereSauvegardeAuto, null);
    return last ? `Sauvegarde ${formatSheetAgo(last)}` : 'Aucune sauvegarde encore faite';
  }, [missions]);

  useEffect(() => { reload(); }, [reload]);

  const importExcel = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const result = await choisirEtImporterMissionExcel({ confirmerImportRapide: confirmerImportRapideAlert(Alert, resumeImportRapide) });
      if (!result) return;
      await reload();
      if (result.rapide) {
        Alert.alert('Import rapide fait', resumeImportRapide(result.resultat));
        navigation.navigate('Mission', { missionId: result.missionId });
      } else if (result.canonical) {
        Alert.alert('Mission importée', 'Le classeur METRA a été réintégré avec ses données structurées et ses liaisons.');
        navigation.navigate('Mission', { missionId: result.missionId });
      } else {
        Alert.alert(
          'Classeur importé',
          `${result.rows || 0} ligne(s) provenant de ${result.sheets || 0} feuille(s) ont été conservées intégralement. Le mapping métier pourra être complété sans perdre la source Excel.`
        );
        navigation.navigate('Mission', { missionId: result.missionId });
      }
    } catch (e) {
      Alert.alert('Import Excel impossible', String(e?.message || e));
    } finally {
      setImporting(false);
    }
  };

  const restorePackage = async () => {
    if (restoringPackage) return;
    setRestoringPackage(true);
    try {
      const result = await choisirEtImporterPackageMission();
      if (!result) return;
      await reload();
      const restoredFiles = [
        result.photos?.restored || 0,
        result.documents?.restored || 0,
        result.plans?.restored || 0,
        result.mapLayers?.restored || 0,
      ].reduce((sum, value) => sum + Number(value || 0), 0);
      Alert.alert(
        'Dossier Mission restauré',
        (result.mission?.label || 'Mission') + '\n\n'
          + restoredFiles + ' fichier(s)/couche(s) restauré(s) hors ligne. '
          + 'Les données structurées ont été réintégrées depuis l’Excel relationnel.'
      );
      navigation.navigate('Mission', { missionId: result.missionId });
    } catch (e) {
      Alert.alert('Restauration ZIP impossible', String(e?.message || e));
    } finally {
      setRestoringPackage(false);
    }
  };

  const counts = useMemo(() => {
    const out = Object.fromEntries(FILTERS.map(([key]) => [key, 0]));
    let pointsTotal = 0;
    for (const m of missions) {
      for (const [key] of FILTERS) if (matchesFilter(m, key)) out[key] += 1;
      pointsTotal += openPoints(m);
    }
    return { ...out, pointsTotal };
  }, [missions]);

  const toggleFilter = (key) => setFilter((current) => (current === key ? 'all' : key));
  const resetView = () => { setFilter('all'); setQuery(''); };

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('fr');
    const list = missions.filter((m) => {
      if (!matchesFilter(m, filter)) return false;
      if (!q) return true;
      return `${m.label || ''} ${m.client_name || ''} ${typeLabel(m) || ''} ${m.family || ''} ${m.type || ''} ${m.reference || ''}`.toLocaleLowerCase('fr').includes(q);
    });
    // Le travail vivant d'abord (en cours, en attente, brouillon), puis le reste ; récence conservée dans chaque groupe.
    const rank = { active: 0, waiting: 1, draft: 2 };
    return filter === 'all' && !q
      ? list.map((m, i) => [m, i]).sort((a, b) => ((rank[a[0].status] ?? 3) - (rank[b[0].status] ?? 3)) || (a[1] - b[1])).map(([m]) => m)
      : list;
  }, [missions, query, filter]);

  const hasMissions = missions.length > 0;
  const filtered = filter !== 'all' || query.trim().length > 0;

  const header = (
    <>
      <View style={{ backgroundColor: MISSION_COLORS.accentStrong, borderRadius: 22, padding: 18, marginBottom: 14, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -28, top: -34, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.06)' }} />
        <View style={{ position: 'absolute', right: 38, bottom: -38, width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(255,255,255,0.05)' }} />
        <Text style={{ color: '#BFE2CC', fontSize: 12, fontFamily: FONTS.bodyBold, letterSpacing: 1.2 }}>ESPACE MISSIONS</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 23, lineHeight: 29, fontFamily: FONTS.black, marginTop: 5 }}>Piloter les dossiers ponctuels</Text>
        <Text style={{ color: '#D7EEE0', fontSize: 13, lineHeight: 18, marginTop: 6, maxWidth: 560, fontFamily: FONTS.bodyMedium }}>
          Préparer, relever sur le terrain, suivre les points et exporter vers le PC.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <CvcIcon name="cloud-off" size={15} color="#D7EEE0" strokeWidth={2.1} />
            <Text style={{ color: '#D7EEE0', fontSize: 12, fontFamily: FONTS.bodySemi }}>Données locales · hors Intranet</Text>
          </View>
          {backupLine ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: 'rgba(255,255,255,0.12)' }}><CvcIcon name="cloud-check" size={15} color="#D7EEE0" strokeWidth={2.1} /><Text style={{ color: '#D7EEE0', fontSize: 12, fontFamily: FONTS.bodySemi }}>{backupLine}</Text></View> : null}
        </View>

        {hasMissions ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            <HeroStat value={counts.active} label="En cours" selected={filter === 'active'} onPress={() => toggleFilter('active')} />
            <HeroStat value={counts.waiting} label="En attente" selected={filter === 'waiting'} onPress={() => toggleFilter('waiting')} />
            <HeroStat value={counts.draft} label={counts.draft > 1 ? 'Brouillons' : 'Brouillon'} selected={filter === 'draft'} onPress={() => toggleFilter('draft')} />
            <HeroStat value={counts.pointsTotal} label={counts.pointsTotal > 1 ? 'Points ouverts' : 'Point ouvert'} selected={filter === 'points'} onPress={() => toggleFilter('points')} />
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, marginBottom: -8 }}>
          <HeroButton primary icon="plus" label="Nouvelle Mission" onPress={() => navigation.navigate('MissionCreate')} />
          <HeroButton icon="upload" label={importing ? 'Import…' : 'Importer Excel'} onPress={importExcel} disabled={importing} />
          <HeroButton icon="undo" label={restoringPackage ? 'Restauration…' : 'Restaurer ZIP'} onPress={restorePackage} disabled={restoringPackage} />
          <HeroButton icon="export" label="Modèle ChatGPT" onPress={() => partagerModeleImportRapide().catch((e) => Alert.alert('Modèle impossible', String(e?.message || e)))} />
        </View>
      </View>

      {resumeVisit ? (
        <GlassCard radius={22} style={{ marginBottom: 14 }}>
          <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconOrb accent={MISSION_COLORS.accent} light={MISSION_COLORS.accentLight} size={46}>
              <CvcIcon name="play" size={23} color={MISSION_COLORS.accentDark} strokeWidth={2} />
            </IconOrb>
            <View style={{ flex: 1 }}>
              <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 12, fontFamily: FONTS.bodyBold, letterSpacing: 0.6, textTransform: 'uppercase' }}>Reprendre où tu en étais</Text>
              <Text style={{ color: COLORS.ink, fontSize: 15.5, lineHeight: 20, fontFamily: FONTS.bold, marginTop: 2 }} numberOfLines={2}>{resumeVisit.mission_label || 'Mission'}</Text>
              <Text style={{ color: COLORS.inkSoft, fontSize: 12.5, lineHeight: 17, fontFamily: FONTS.bodyMedium, marginTop: 2 }} numberOfLines={2}>
                {[resumeVisit.site_name, `modifiée ${formatSheetAgo(resumeVisit.touched_at)}`, resumeVisit.photos_count ? plural(resumeVisit.photos_count, 'photo') : null, resumeVisit.fields_count ? plural(resumeVisit.fields_count, 'champ') : null].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: columns > 1 ? 'row' : 'column', gap: columns > 1 ? 10 : 0, alignItems: 'stretch' }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Reprendre la visite de ${resumeVisit.mission_label || 'la Mission'}`}
              onPress={() => navigation.navigate('MissionVisit', { missionId: resumeVisit.mission_id, visitId: resumeVisit.visit_id })}
              style={{ flex: columns > 1 ? 1 : 0, minHeight: 54, borderRadius: 17, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}
            >
              <ButtonGlow tone="mission" radius={17} />
              <CvcIcon name="play" size={20} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={{ color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 16 }}>Reprendre la visite</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('Mission', { missionId: resumeVisit.mission_id })}
              style={{ minHeight: columns > 1 ? 54 : 44, paddingHorizontal: 18, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: columns > 1 ? 1 : 0, borderColor: MISSION_COLORS.accentLine, backgroundColor: columns > 1 ? '#FFFFFF' : 'transparent' }}>
              <Text style={{ color: MISSION_COLORS.accent, fontFamily: FONTS.bodyBold, fontSize: 13.5 }}>Ouvrir la fiche Mission</Text>
            </TouchableOpacity>
          </View>
          </View>
        </GlassCard>
      ) : null}

      <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('MissionForms', {})} activeOpacity={0.85}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: 18, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: 'rgba(255,255,255,0.86)', padding: 14, marginBottom: 16 }}>
        <IconOrb accent={MISSION_COLORS.accent} light={MISSION_COLORS.accentLight} size={42}><CvcIcon name="control" size={21} color={MISSION_COLORS.accentDark} strokeWidth={2} /></IconOrb>
        <View style={{ flex: 1 }}>
          <Text style={{ color: COLORS.ink, fontFamily: FONTS.bold, fontSize: 15 }}>Trames & modèles</Text>
          <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 12.5, marginTop: 2 }}>Tes formulaires, listes, modèles Word et partage</Text>
        </View>
        <CvcIcon name="chevron-right" size={18} color={MISSION_COLORS.accent} strokeWidth={2.2} />
      </TouchableOpacity>

      {hasMissions ? (
        <View style={{ marginBottom: 6 }}>
          <View style={[{ minHeight: 48, borderWidth: 1, borderRadius: 15, paddingLeft: 13, flexDirection: 'row', alignItems: 'center', marginBottom: 10 }, missionStyles.input]}>
            <CvcIcon name="search" size={19} color={MISSION_COLORS.accentDark} strokeWidth={2.1} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Mission, client, type, référence…"
              placeholderTextColor={COLORS.inkFaint}
              returnKeyType="search"
              style={{ flex: 1, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium, marginLeft: 8 }}
              accessibilityLabel="Rechercher une Mission"
            />
            {query ? (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Effacer la recherche" onPress={() => setQuery('')} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                <CvcIcon name="close" size={17} color={COLORS.inkSoft} strokeWidth={2.2} />
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {FILTERS.map(([key, label]) => <FilterChip key={key} active={filter === key} label={label} count={counts[key]} onPress={() => setFilter(key)} />)}
          </View>
        </View>
      ) : null}

      {hasMissions ? (
        <SectionLabel right={filtered ? `${visible.length} sur ${missions.length}` : plural(missions.length, 'Mission')}>
          {filter === 'all' ? 'Toutes les Missions' : FILTER_LABELS.get(filter)}
        </SectionLabel>
      ) : null}
    </>
  );

  let empty = null;
  if (!loaded) {
    empty = <SkeletonList count={3} />;
  } else if (!hasMissions) {
    empty = (
      <EmptyState
        palette={MISSION_PALETTE}
        icon="tools"
        title="Aucune Mission pour l’instant"
        message="Une Mission suit un dossier ponctuel : audit, réception, expertise, campagne de mesures… Un titre suffit pour commencer, le reste se complète sur le terrain."
        actionLabel="Créer ma première Mission"
        onAction={() => navigation.navigate('MissionCreate')}
      />
    );
  } else {
    const q = query.trim();
    empty = (
      <EmptyState
        compact
        palette={MISSION_PALETTE}
        icon="search"
        title={q ? `Aucun résultat pour « ${q} »` : `Aucune Mission « ${FILTER_LABELS.get(filter)} »`}
        message={q ? 'Vérifie l’orthographe ou cherche par client, type ou référence.' : 'Les autres Missions restent disponibles dans « Toutes ».'}
        actionLabel="Tout afficher"
        actionIcon="list"
        onAction={resetView}
      />
    );
  }

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <FlatList extraData={reste}
        key={`cols-${columns}`}
        data={visible}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        columnWrapperStyle={columns > 1 ? { gap: 10 } : undefined}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} colors={[MISSION_COLORS.accent]} tintColor={MISSION_COLORS.accent} />}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <MissionCard
            mission={item}
            reste={reste[item.id]}
            style={columns > 1 ? { flex: 1 / columns } : null}
            onPress={() => navigation.navigate('Mission', { missionId: item.id })}
          />
        )}
        ListEmptyComponent={empty}
      />
    </View>
  );
}
