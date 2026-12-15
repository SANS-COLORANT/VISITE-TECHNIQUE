/** VISITE TECHNIQUE — point d'entrée natif Android. */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Easing, View, Text, TouchableOpacity, BackHandler, Keyboard, PanResponder, Platform, ScrollView, StatusBar, StyleSheet, useWindowDimensions } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IntranetVisitSyncRuntime } from './IntranetVisitSync.js';
import { IntranetStructureRuntime } from './IntranetStructureRuntime.js';
import { getDb } from './db.js';
import { COLORS, FONTS, styles } from './styles.js';
import { MISSION_COLORS } from './missionTheme.js';
import { HomeScreen } from './HomeScreen.js';
import { HydraulicSchemaWorkspace } from './HydraulicSchemaWorkspace.js';
import { getHydraulicSchemaVisible, getLab3DVisible, getMissionsVisible, subscribeLabFeatureChanges } from './featureSettings.js';
import { AppErrorBoundary } from './AppErrorBoundary.js';
import { SettingsErrorBoundary } from './SettingsErrorBoundary.js';
import { R1EasterEgg } from './R1EasterEgg.js';
import { VisualPackAsset } from './visual-packs/runtime/VisualPackAsset.js';
import { setRuntimeVisualPalette } from './visual-packs/runtime/visualPaletteRuntime.js';
import { getActiveVisualPack, resolveVisualPackAssetUri } from './visual-packs/runtime/visualPackManager.js';
import { SpiralActiveDock } from './visual-packs/spiral-active/SpiralActiveDock.js';
import { CreditsModal } from './CreditsModal.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { useAppFonts } from './AppFonts.js';
import { LinearGradient } from 'expo-linear-gradient';
import { AmbientBackground } from './premiumChrome.js';
import { useKeyboardOverlap } from './keyboardInset.js';
import { getPrefSync, PREFS } from './uiPrefs.js';
import { BottomTabBar } from './BottomTabBar.js';
import { ROUTE_ROOT_TABS, ROOT_TAB_ROUTES, canStartRootSwipe, missionMixRange, rootSwipeProgress, rootSwipeTarget, rootTabForRoute, rootTabKeys } from './rootTabSwipe.js';
import { QuickVisitSheet } from './QuickVisitSheet.js';
import { DialogHost, ToastHost, installPremiumAlert } from './PremiumDialogs.js';

// Conserver l'écran natif statique jusqu'à ce que l'accueil soit prêt.
// Aucun écran ou délai d'animation JavaScript n'est ajouté au lancement.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Toutes les alertes de l'application passent par la feuille maison (DA).
installPremiumAlert();
// Accessibilité : les tailles de police système sont respectées, dans une
// limite qui garde les écrans lisibles (au-delà, les mises en page cassent).
if (Text.defaultProps == null) Text.defaultProps = {};
// Plein soleil : la taille de police Android peut grossir davantage.
Text.defaultProps.maxFontSizeMultiplier = getPrefSync(PREFS.pleinSoleil, '0') === '1' ? 1.7 : 1.35;

// Barre de navigation Android (boutons du bas) à la couleur du fond.
if (Platform.OS === 'android') {
  NavigationBar.setBackgroundColorAsync('#F3F1EC').catch(() => {});
  NavigationBar.setButtonStyleAsync('dark').catch(() => {});
}
import { ButtonGlow } from './ButtonGlow.js';

const SPLASH_BG = '#FBF0E1';
const MISSION_ROUTES = new Set(['Missions', 'MissionCreate', 'MissionCreateDetailed', 'MissionOverview', 'MissionNetwork', 'MissionPlant', 'MissionPinBoard', 'MissionTimeline', 'MissionWeather', 'Mission', 'MissionVisit', 'MissionReport', 'MissionTechnicalGraph', 'MissionEquipment', 'MissionStructure', 'MissionTechnicalStructure', 'MissionPlan', 'MissionMap', 'MissionCalculation', 'MissionTests', 'MissionScenarios', 'MissionExcelMapping', 'MissionPhotoAnnotations', 'MissionActions', 'MissionDocuments', 'MissionSignature', 'MissionWorkflow', 'MissionPackage', 'MissionDocumentInbox', 'MissionMeasurements', 'MissionMeasurementCampaign', 'MissionReserveClearance', 'MissionSubjects', 'MissionP3Dashboard', 'MissionReceptionBoard', 'MissionExpertise', 'MissionCampaignDashboard', 'MissionAmoDashboard', 'MissionControlBoard', 'MissionForms', 'MissionFormBuilder', 'MissionFormFill', 'MissionRefLists', 'MissionReportTemplates', 'MissionVisitOutputs', 'MissionMyTables']);
const TAB_BAR_HIDDEN_ROUTES = new Set(['Visite', 'Report', 'Lab3D', 'HydraulicSchema']);
const CLIENT_TAB_ROUTES = new Set(['MetraDirectory', 'ClientSites', 'SiteLocals', 'SiteVisites', 'ClientMap', 'ClientPilotage', 'ClientDocuments', 'ClientPatrimoine', 'ClientTechnicalMatrix', 'IntranetStructure']);
const BACK_SWIPE_ROUTES = new Set(['MetraDirectory', 'ClientSites', 'SiteLocals', 'SiteVisites', 'ClientPilotage', 'ClientDocuments', 'ClientPatrimoine', 'ClientTechnicalMatrix', 'IntranetStructure', 'Parametres']);

const DEFERRED_SCREEN_LOADERS = Object.freeze({
  MetraDirectory: () => require('./MetraDirectoryScreen.js').MetraDirectoryScreen,
  ClientSites: () => require('./ClientSitesScreen.js').ClientSitesScreen,
  SiteLocals: () => require('./SiteLocalsScreen.js').SiteLocalsScreen,
  ClientMap: () => require('./ClientMapScreen.js').ClientMapScreen,
  ClientPatrimoine: () => require('./ClientPatrimoineScreen.js').ClientPatrimoineScreen,
  ClientTechnicalMatrix: () => require('./ClientTechnicalMatrixScreen.js').ClientTechnicalMatrixScreen,
  ClientPilotage: () => require('./ClientPilotageScreen.js').ClientPilotageScreen,
  ClientDocuments: () => require('./ClientDocumentsScreen.js').ClientDocumentsScreen,
  IntranetStructure: () => require('./IntranetStructureScreen.js').IntranetStructureScreen,
  Visite: () => require('./VisiteScreen.js').VisiteScreen,
  SiteVisites: () => require('./SiteVisitesScreen.js').SiteVisitesScreen,
  Report: () => require('./ReportScreen.js').ReportScreen,
  Lab3D: () => require('./Lab3DScreen.js').Lab3DScreen,
  Parametres: () => require('./visual-packs/runtime/VisualPacksSettingsScreen.js').VisualPacksSettingsScreen,
  Missions: () => require('./MissionsHomeScreen.js').MissionsHomeScreen,
  MissionCreate: () => require('./MissionQuickStartScreen.js').MissionQuickStartScreen,
  MissionCreateDetailed: () => require('./MissionCreateScreen.js').MissionCreateScreen,
  MissionOverview: () => require('./MissionOverviewScreen.js').MissionOverviewScreen,
  MissionNetwork: () => require('./MissionNetworkScreen.js').MissionNetworkScreen,
  MissionPlant: () => require('./MissionPlantScreen.js').MissionPlantScreen,
  MissionPinBoard: () => require('./MissionPinBoardScreen.js').MissionPinBoardScreen,
  MissionTimeline: () => require('./MissionTimelineScreen.js').MissionTimelineScreen,
  MissionWeather: () => require('./MissionWeatherScreen.js').MissionWeatherScreen,
  MissionVisitOutputs: () => require('./MissionVisitOutputsScreen.js').MissionVisitOutputsScreen,
  MissionMyTables: () => require('./MissionMyTablesScreen.js').MissionMyTablesScreen,
  Mission: () => require('./MissionScreen.js').MissionScreen,
  MissionVisit: () => require('./MissionVisitScreen.js').MissionVisitScreen,
  MissionReport: () => require('./MissionReportScreen.js').MissionReportScreen,
  MissionTechnicalGraph: () => require('./MissionTechnicalGraphScreen.js').MissionTechnicalGraphScreen,
  MissionEquipment: () => require('./MissionEquipmentScreen.js').MissionEquipmentScreen,
  MissionStructure: () => require('./MissionStructureScreen.js').MissionStructureScreen,
  MissionTechnicalStructure: () => require('./MissionTechnicalStructureScreen.js').MissionTechnicalStructureScreen,
  MissionPlan: () => require('./MissionPlanScreen.js').MissionPlanScreen,
  MissionMap: () => require('./MissionMapScreen.js').MissionMapScreen,
  MissionCalculation: () => require('./MissionCalculationScreen.js').MissionCalculationScreen,
  MissionTests: () => require('./MissionTestsScreen.js').MissionTestsScreen,
  MissionScenarios: () => require('./MissionScenarioScreen.js').MissionScenarioScreen,
  MissionForms: () => require('./MissionFormsScreen.js').MissionFormsScreen,
  MissionFormBuilder: () => require('./MissionFormBuilderScreen.js').MissionFormBuilderScreen,
  MissionFormFill: () => require('./MissionFormFillScreen.js').MissionFormFillScreen,
  MissionRefLists: () => require('./MissionRefListsScreen.js').MissionRefListsScreen,
  MissionReportTemplates: () => require('./MissionReportTemplatesScreen.js').MissionReportTemplatesScreen,
  MissionExcelMapping: () => require('./MissionExcelMappingScreen.js').MissionExcelMappingScreen,
  MissionPhotoAnnotations: () => require('./MissionPhotoAnnotationScreen.js').MissionPhotoAnnotationScreen,
  MissionActions: () => require('./MissionActionsScreen.js').MissionActionsScreen,
  MissionDocuments: () => require('./MissionDocumentsScreen.js').MissionDocumentsScreen,
  MissionSignature: () => require('./MissionSignatureScreen.js').MissionSignatureScreen,
  MissionWorkflow: () => require('./MissionWorkflowScreen.js').MissionWorkflowScreen,
  MissionPackage: () => require('./MissionPackageScreen.js').MissionPackageScreen,
  MissionDocumentInbox: () => require('./MissionDocumentInboxScreen.js').MissionDocumentInboxScreen,
  MissionMeasurements: () => require('./MissionMeasurementsScreen.js').MissionMeasurementsScreen,
  MissionMeasurementCampaign: () => require('./MissionMeasurementCampaignScreen.js').MissionMeasurementCampaignScreen,
  MissionReserveClearance: () => require('./MissionReserveClearanceScreen.js').MissionReserveClearanceScreen,
  MissionSubjects: () => require('./MissionSubjectsScreen.js').MissionSubjectsScreen,
  MissionP3Dashboard: () => require('./MissionP3DashboardScreen.js').MissionP3DashboardScreen,
  MissionReceptionBoard: () => require('./MissionReceptionBoardScreen.js').MissionReceptionBoardScreen,
  MissionExpertise: () => require('./MissionExpertiseScreen.js').MissionExpertiseScreen,
  MissionCampaignDashboard: () => require('./MissionCampaignDashboardScreen.js').MissionCampaignDashboardScreen,
  MissionAmoDashboard: () => require('./MissionAmoDashboardScreen.js').MissionAmoDashboardScreen,
  MissionControlBoard: () => require('./MissionControlBoardScreen.js').MissionControlBoardScreen,
});

function DeferredScreen({ name, ...props }) {
  const Component = DEFERRED_SCREEN_LOADERS[name]?.();
  return Component ? <Component {...props} /> : null;
}

/**
 * Le pack visuel "spiral-active" (scène d'accueil animée) a son propre
 * habillage d'en-tête, distinct du header standard — c'est le seul pack à
 * en avoir besoin, donc géré ici plutôt qu'en threadant une prop
 * supplémentaire à travers tous les appels de SimpleHeader.
 */
function SimpleHeader({ title, onBack, visualPack, rightAction = null, onCreditsLongPress = null, dense = false }) {
  const uri = resolveVisualPackAssetUri(visualPack, visualPack?.interface?.headerLogo);
  const spiralActive = visualPack?.id === 'spiral-active' || visualPack?.interface?.experimentalSpiralDock === true;

  if (spiralActive) {
    return <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFDF8', paddingTop: 50, paddingHorizontal: dense ? 12 : 16, paddingBottom: dense ? 6 : 11, borderBottomWidth: 1, borderBottomColor: '#DDE2E3' }}>
      {onBack ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" onPress={onBack} style={{ width: 44, height: 40, alignItems: 'flex-start', justifyContent: 'center' }}><CvcIcon name="chevron-left" size={23} color={'#14202C'} strokeWidth={2.1} /></TouchableOpacity> : onCreditsLongPress ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Afficher les crédits" accessibilityHint="Maintenir appuyé sur la clé à molette" delayLongPress={550} onLongPress={onCreditsLongPress} style={{ width: 44, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F26426', borderRadius: 12 }}><CvcIcon name="tools" size={23} color="#FFFFFF" /></TouchableOpacity> : <View style={{ width: 44 }} />}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ color: '#14202C', fontSize: 9, fontFamily: FONTS.black, letterSpacing: 2 }}>METRA</Text>
        <Text numberOfLines={1} style={{ marginTop: 2, color: '#14202C', fontSize: dense ? 15 : 16, fontWeight: '900', fontFamily: FONTS.black, letterSpacing: -0.25 }}>{title}</Text>
        <View style={{ marginTop: 6, width: 34, height: 3, backgroundColor: '#F26426', transform: [{ skewX: '-18deg' }] }} />
      </View>
      <View style={{ width: 44, alignItems: 'flex-end' }}>{uri ? <VisualPackAsset uri={uri} style={{ width: 34, height: 26 }} /> : <View style={{ width: 10, height: 24, backgroundColor: '#DCEFF1', transform: [{ skewX: '-16deg' }] }} />}</View>
    </View>;
  }

  return <View style={[styles.simpleHeader, dense && { paddingHorizontal: 12, paddingBottom: 6, gap: 9 }]}>
    {onBack ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} style={[styles.simpleHeaderBack, dense && { width: 38, height: 38, borderRadius: 11 }]} onPress={onBack}><CvcIcon name="chevron-left" size={20} color={COLORS.ink} strokeWidth={2.3} /></TouchableOpacity> : null}
    <Text numberOfLines={1} style={[styles.simpleHeaderTitle, dense && { fontSize: 17 }]}>{title}</Text>
    {rightAction ? <TouchableOpacity onPress={rightAction.onPress} style={styles.headerPill}><Text style={styles.headerPillText}>{rightAction.label}</Text></TouchableOpacity> : (uri ? <VisualPackAsset uri={uri} style={{ width: 34, height: 26 }} /> : null)}
    <HeaderFade />
  </View>;
}

// Fondu sous l'en-tête : le contenu qui défile s'efface au lieu d'être coupé net.
function HeaderFade({ color = '243,241,236' }) {
  return <LinearGradient pointerEvents="none" colors={[`rgba(${color},0.92)`, `rgba(${color},0)`]} style={{ position: 'absolute', left: 0, right: 0, bottom: -18, height: 18 }} />;
}

function MissionHeader({ title, onBack, visualPack, root = false }) {
  const uri = resolveVisualPackAssetUri(visualPack, visualPack?.interface?.headerLogo);
  return <View style={styles.simpleHeader}>
    {onBack ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} style={styles.simpleHeaderBack} onPress={onBack}><CvcIcon name="chevron-left" size={20} color={MISSION_COLORS.accentDark} strokeWidth={2.3} /></TouchableOpacity> : null}
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ fontSize: 10, color: MISSION_COLORS.accentDark, fontFamily: FONTS.bodyBold, letterSpacing: 1.1 }}>{root ? 'UNIVERS MISSIONS' : 'MISSIONS'}</Text>
      {/* flex:0 — simpleHeaderTitle is flex:1 for row headers; inside this column it squeezed the title and clipped its bottom. */}
      <Text numberOfLines={1} style={[styles.simpleHeaderTitle, { flex: 0, marginTop: 1, lineHeight: 26, color: MISSION_COLORS.accentStrong }]}>{title}</Text>
    </View>
    {uri ? <VisualPackAsset uri={uri} style={{ width: 34, height: 26 }} /> : null}
    <HeaderFade color="247,250,248" />
  </View>;
}

function GlobalHomeButton({ onPress, missionMode = false, compact = false, bottomInset = 0 }) {
  const accent = missionMode ? MISSION_COLORS.accent : COLORS.orange;
  const accentDark = missionMode ? MISSION_COLORS.accentDark : COLORS.orangeDark;
  const fabShadow = { shadowColor: accent, shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 9 };
  if (compact) {
    return <TouchableOpacity accessibilityRole="button" accessibilityLabel={missionMode ? 'Missions' : 'Accueil'} onPress={onPress} style={[{ position: 'absolute', left: 14, bottom: 14 + bottomInset, zIndex: 260 }, fabShadow]}>
      <LinearGradient colors={[accent, accentDark]} start={{ x: 0.2, y: 0 }} end={{ x: 0.85, y: 1 }} style={{ width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' }}>
        <CvcIcon name={missionMode ? 'tools' : 'home'} size={24} color={COLORS.white} />
      </LinearGradient>
    </TouchableOpacity>;
  }
  return <TouchableOpacity onPress={onPress} style={[{ position: 'absolute', left: 18, bottom: 20 + bottomInset, zIndex: 260 }, fabShadow]}>
    <LinearGradient colors={[accent, accentDark]} start={{ x: 0.15, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ minHeight: 48, paddingHorizontal: 17, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <CvcIcon name={missionMode ? 'tools' : 'home'} size={19} color={COLORS.white} /><Text style={{ color: COLORS.white, fontSize: 12, fontFamily: FONTS.black }}>{missionMode ? 'Missions' : 'Accueil'}</Text>
    </LinearGradient>
  </TouchableOpacity>;
}

function Lab3DFab({ onPress, bottom = 82, label = '⬡ LAB 3D' }) {
  return <TouchableOpacity onPress={onPress} style={{ position: 'absolute', right: 18, bottom, minHeight: 48, paddingHorizontal: 17, borderRadius: 24, backgroundColor: '#10384B', borderWidth: 2, borderColor: '#5DD8FF', alignItems: 'center', justifyContent: 'center', elevation: 9, zIndex: 205 }}><Text style={{ color: '#F5FBFF', fontFamily: FONTS.black, fontSize: 12.5 }}>{label}</Text></TouchableOpacity>;
}

function AppContent({ phoneIntegralMode = false }) {
  const { bottom: safeBottomInset } = useSafeAreaInsets();
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [visualPack, setVisualPack] = useState(null);
  const [visualRevision, setVisualRevision] = useState(0);
  const [stack, setStack] = useState([{ name: 'Home', params: {} }]);
  const [r1Visible, setR1Visible] = useState(false);
  const [creditsVisible, setCreditsVisible] = useState(false);
  const tabSwipeProgress = useRef(new Animated.Value(0)).current;
  const {width:rootPageWidth}=useWindowDimensions();
  const [tabPreview,setTabPreview]=useState(null);
  const tabGestureActive=useRef(false);
  const tabGestureSerial=useRef(0);
  const [quickVisitVisible, setQuickVisitVisible] = useState(false);
  const [hydraulicVisible, setHydraulicVisible] = useState(false);
  const [lab3dVisible, setLab3dVisible] = useState(false);
  const [missionsVisible, setMissionsVisibleState] = useState(false);
  // Écrans Missions plein écran : le clavier ne doit pas recouvrir le champ saisi (Android 15+ bord à bord).
  const rootViewRef = useRef(null);
  const keyboardOverlapPx = useKeyboardOverlap(rootViewRef);
  // Pages du glissé, dans l'ordre du dock. Missions s'y ajoute seulement quand le LAB l'a activé.
  const pagerKeys = rootTabKeys(missionsVisible);

  const initialiser = useCallback(async () => {
    setDbReady(false);
    setDbError(null);
    setVisualPack(null);
    try {
      await getDb();
      const { loadLocalTrames } = require('./trameLibraryDb.js');
      const trameErrors = await loadLocalTrames();
      if (trameErrors.length) console.warn('Trames locales non chargées', trameErrors);
      const [pack, schemaVisible, lab3dEnabled, missionsEnabled] = await Promise.all([
        getActiveVisualPack(), getHydraulicSchemaVisible(), getLab3DVisible(), getMissionsVisible(),
      ]);
      setHydraulicVisible(schemaVisible);
      setLab3dVisible(lab3dEnabled);
      setMissionsVisibleState(missionsEnabled);
      setRuntimeVisualPalette(pack?.colors);
      setVisualPack(pack);
      setDbReady(true);
    } catch (err) { setDbError(err); }
  }, []);

  useEffect(() => { initialiser(); }, [initialiser]);
  useEffect(() => {
    if ((dbReady && visualPack) || dbError) SplashScreen.hideAsync().catch(() => {});
  }, [dbReady, dbError, visualPack]);
  // Sauvegarde automatique quotidienne (si un dossier a été choisi dans
  // Réglages), lancée après le démarrage pour ne pas le ralentir.
  useEffect(() => {
    if (!dbReady) return undefined;
    const timer = setTimeout(() => { require('./databaseBackup.js').sauvegardeAutoSiNecessaire().catch(() => {}); }, 25000);
    return () => clearTimeout(timer);
  }, [dbReady]);

  const navigate = useCallback((name, params = {}) => setStack((currentStack) => {
    const current = currentStack[currentStack.length - 1];
    return current?.name === name && JSON.stringify(current.params || {}) === JSON.stringify(params || {})
      ? currentStack
      : [...currentStack, { name, params }];
  }), []);

  // Remplace l'écran courant (ex. formulaire de création → fiche créée) : « Retour » ne ramène pas au formulaire.
  const replace = useCallback((name, params = {}) => setStack((currentStack) => [...currentStack.slice(0, -1), { name, params }]), []);

  const backPending = useRef(false);
  const goBack = useCallback(async () => {
    if (backPending.current) return;
    const from = stack[stack.length - 1];
    backPending.current = true;
    Keyboard.dismiss();
    try {
      if (from?.name === 'Visite') await require('./durableAutosave.js').flushVisitAutosavesStrict(from.params?.visiteId);
      setStack(current => current.length > 1 && current[current.length - 1] === from ? current.slice(0, -1) : current);
    } catch (error) {
      Alert.alert('Saisie non enregistrée', `La visite reste ouverte pour conserver ta saisie.\n${String(error?.message || error)}`);
    } finally { backPending.current = false; }
  }, [stack]);

  const currentName = stack[stack.length - 1]?.name || 'Home';
  // Les racines Accueil/Clients/Réglages possèdent leur propre geste d'onglet.
  const backSwipeEnabled = stack.length > 1 && currentName!=='ClientPilotage' && BACK_SWIPE_ROUTES.has(currentName) && !ROUTE_ROOT_TABS[currentName];
  const backSwipeResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => (
      backSwipeEnabled
      && gesture.x0 < 24 // Edge-only back: never steal table or catalogue scrolling.
      && gesture.dx > 18
      && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.45
    ),
    onPanResponderTerminationRequest: () => true,
    onPanResponderRelease: (_event, gesture) => {
      if (backSwipeEnabled && (gesture.dx > 82 || gesture.vx > 0.55)) goBack();
    },
  }), [backSwipeEnabled, goBack]);

  const goHome = useCallback(() => {
    Keyboard.dismiss();
    setR1Visible(false);
    setTimeout(() => setStack([{ name: 'Home', params: {} }]), 0);
  }, []);

  const resetToTab = useCallback((name) => {
    Keyboard.dismiss();
    setR1Visible(false);
    setStack(name === 'Home'
      ? [{ name: 'Home', params: {} }]
      : [{ name: 'Home', params: {} }, { name, params: {} }]);
  }, []);

  const tabSwipeKey = rootTabForRoute(currentName, missionsVisible);
  const tabSwipeEnabled = Boolean(
    tabSwipeKey && visualPack
    && visualPack.id !== 'spiral-active'
    && visualPack.interface?.experimentalSpiralDock !== true
    && !r1Visible && !creditsVisible && !quickVisitVisible
  );
  const rootOrderIndex=Math.max(0,pagerKeys.indexOf(tabSwipeKey));
  const tabSwipeResponder=useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponderCapture:(event,gesture)=>tabSwipeEnabled && (event.nativeEvent.touches?.length||1)===1 && canStartRootSwipe(tabSwipeKey,gesture.dx,gesture.dy,pagerKeys),
    onMoveShouldSetPanResponder:(_event,gesture)=>tabSwipeEnabled && canStartRootSwipe(tabSwipeKey,gesture.dx,gesture.dy,pagerKeys),
    onPanResponderTerminationRequest:()=>false,
    onShouldBlockNativeResponder:()=>true,
    onPanResponderGrant:()=>{
      tabGestureSerial.current+=1;
      tabGestureActive.current=true;
      tabSwipeProgress.stopAnimation();
      tabSwipeProgress.setValue(rootOrderIndex);
      Keyboard.dismiss();
    },
    onPanResponderMove:(_event,gesture)=>{
      if(!tabGestureActive.current)return;
      const progress=rootSwipeProgress(gesture.dx,rootPageWidth);
      const position=Math.max(0,Math.min(pagerKeys.length-1,rootOrderIndex+progress));
      const neighbour=pagerKeys[rootOrderIndex+(progress>0?1:progress<0?-1:0)];
      setTabPreview(neighbour===tabSwipeKey?null:neighbour||null);
      tabSwipeProgress.setValue(position);
    },
    onPanResponderRelease:(_event,gesture)=>{
      if(!tabGestureActive.current)return;
      tabGestureActive.current=false;
      const serial=tabGestureSerial.current;
      const nextKey=tabSwipeEnabled?rootSwipeTarget(tabSwipeKey,gesture.dx,gesture.vx,pagerKeys):null;
      if(nextKey)setTabPreview(nextKey);
      const destination=nextKey?pagerKeys.indexOf(nextKey):rootOrderIndex;
      Animated.timing(tabSwipeProgress,{toValue:destination,duration:185,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start(({finished})=>{
        if(!finished||serial!==tabGestureSerial.current)return;
        if(nextKey)resetToTab(ROOT_TAB_ROUTES[nextKey]);
        else setTabPreview(null);
      });
    },
    onPanResponderTerminate:()=>{
      tabGestureActive.current=false;
      const serial=++tabGestureSerial.current;
      Animated.timing(tabSwipeProgress,{toValue:rootOrderIndex,duration:140,useNativeDriver:true}).start(({finished})=>{
        if(finished&&serial===tabGestureSerial.current)setTabPreview(null);
      });
    },
  }),[tabSwipeEnabled,tabSwipeKey,rootOrderIndex,rootPageWidth,resetToTab,tabSwipeProgress,pagerKeys]);

  // Route changes (tap, back, navigation within a screen) are the single
  // authority for the idle position. Layout effect prevents a one-frame jump.
  useLayoutEffect(()=>{
    tabGestureSerial.current+=1;
    tabGestureActive.current=false;
    tabSwipeProgress.stopAnimation();
    const key=rootTabForRoute(currentName,missionsVisible)||(CLIENT_TAB_ROUTES.has(currentName)?'clients':null);
    tabSwipeProgress.setValue(Math.max(0,pagerKeys.indexOf(key)));
    setTabPreview(null);
  },[currentName,rootPageWidth,visualRevision,tabSwipeProgress,pagerKeys,missionsVisible]);
  useEffect(()=>{
    if(tabSwipeEnabled)return;
    tabGestureSerial.current+=1;
    tabGestureActive.current=false;
    tabSwipeProgress.stopAnimation();
    const key=rootTabForRoute(currentName,missionsVisible)||(CLIENT_TAB_ROUTES.has(currentName)?'clients':null);
    tabSwipeProgress.setValue(Math.max(0,pagerKeys.indexOf(key)));
    setTabPreview(null);
  },[tabSwipeEnabled,currentName,tabSwipeProgress,pagerKeys,missionsVisible]);

  const goMissionsHome = useCallback(() => {
    if (!missionsVisible) return goHome();
    resetToTab('Missions');
  }, [goHome, missionsVisible, resetToTab]);

  const handleVisualPackChanged = useCallback((pack) => {
    setRuntimeVisualPalette(pack?.colors);
    setVisualPack(pack);
    setVisualRevision((value) => value + 1);
  }, []);

  useEffect(() => subscribeLabFeatureChanges((key, enabled) => {
    if (key === 'hydraulic_schema') setHydraulicVisible(enabled);
    if (key === 'lab_3d') {
      setLab3dVisible(enabled);
      if (!enabled) setStack((current) => current.filter((entry, index) => entry.name !== 'Lab3D' || index === 0));
    }
    if (key === 'missions') {
      setMissionsVisibleState(enabled);
      if (!enabled) setStack((current) => MISSION_ROUTES.has(current[current.length - 1]?.name) ? [{ name: 'Home', params: {} }] : current);
    }
  }), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (creditsVisible) { setCreditsVisible(false); return true; }
      if (r1Visible) return true;
      if (stack.length <= 1) return false;
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [stack.length, goBack, r1Visible, creditsVisible]);

  if (dbError) return <View style={styles.center}><Text style={styles.errorTitle}>Erreur de démarrage</Text><Text style={styles.errorText}>{String(dbError.message || dbError)}</Text><TouchableOpacity style={[styles.btnPrimary, { marginTop: 18 }]} onPress={initialiser}><ButtonGlow /><Text style={styles.btnPrimaryText}>Réessayer</Text></TouchableOpacity></View>;
  if (!visualPack) return <View style={{ flex: 1, backgroundColor: SPLASH_BG }} />;
  if (!dbReady) return <View style={{ flex: 1, backgroundColor: SPLASH_BG }} />;

  const current = stack[stack.length - 1];
  const navigation = { navigate, replace, goBack, goHome, goMissionsHome };
  const route = { params: current.params };
  const missionMode = MISSION_ROUTES.has(current.name);
  const spiralActive = visualPack?.id === 'spiral-active' || visualPack?.interface?.experimentalSpiralDock === true;
  const currentParams = current.params || {};
  const hasClient = !!currentParams.clientId;
  const hasSite = !!currentParams.siteId;
  const hasVisit = !!currentParams.visiteId;

  // Missions dashboard is a root tab (tap or swipe, LAB-gated). Keep the common dock on it;
  // its dedicated detail/field screens keep their existing compact return control.
  const showTabBar = !spiralActive && (!missionMode || (current.name === 'Missions' && missionsVisible)) && !r1Visible && !TAB_BAR_HIDDEN_ROUTES.has(current.name);
  const activeTab = current.name === 'Missions' && missionsVisible ? 'missions' : current.name === 'Home' ? 'home' : current.name === 'Parametres' ? 'settings' : CLIENT_TAB_ROUTES.has(current.name) ? 'clients' : null;
  const tabs = [
    { key: 'home', label: 'Accueil', icon: 'home', onPress: () => resetToTab('Home') },
    { key: 'clients', label: 'Clients', icon: 'local', onPress: () => resetToTab('MetraDirectory') },
    { key: 'quick-visit', label: 'Nouvelle visite', icon: 'plus-plain', center: true, onPress: () => { Keyboard.dismiss(); setQuickVisitVisible(true); } },
    missionsVisible ? { key: 'missions', label: 'Missions', icon: 'tools', onPress: goMissionsHome } : null,
    { key: 'settings', label: 'Réglages', icon: 'settings', onPress: () => resetToTab('Parametres') },
  ].filter(Boolean);

  const spiralExploreActions = [
    { icon: '⌂', label: 'Accueil', caption: 'Tableau de bord', onPress: goHome },
    { icon: '⌕', label: 'Recherche', caption: 'Clients & sites', onPress: () => navigate('MetraDirectory', {}) },
    hasClient ? { icon: '▦', label: 'Patrimoine', caption: 'Vue du client', onPress: () => navigate('ClientPatrimoine', { clientId: currentParams.clientId, nomClient: currentParams.nomClient }) } : { icon: '◎', label: 'Clients', caption: 'Répertoire', onPress: () => navigate('MetraDirectory', {}) },
    hasClient ? { icon: '⌖', label: 'Carte', caption: 'Sites du client', onPress: () => navigate('ClientMap', { clientId: currentParams.clientId, nomClient: currentParams.nomClient }) } : { icon: '⚙', label: 'Réglages', caption: 'Apparence', onPress: () => navigate('Parametres') },
  ];
  const spiralActionActions = [
    hasSite ? { icon: '＋', label: 'Visites', caption: 'Ouvrir le site', tone: 'action', onPress: () => navigate('SiteVisites', { ...currentParams }) } : null,
    hasVisit ? { icon: '▤', label: 'Rapport', caption: 'Préparer la sortie', tone: 'action', onPress: () => navigate('Report', { visiteId: currentParams.visiteId }) } : null,
    lab3dVisible && (hasSite || hasVisit) ? { icon: '⬡', label: 'LAB 3D', caption: 'Maquette du site', tone: 'action', onPress: () => navigate('Lab3D', hasVisit ? { visiteId: currentParams.visiteId } : { siteId: currentParams.siteId, nomSite: currentParams.nomSite }) } : null,
    hydraulicVisible && hasVisit ? { icon: '⌁', label: 'Schéma', caption: 'Technique animé', tone: 'action', onPress: () => navigate('HydraulicSchema', { visiteId: currentParams.visiteId }) } : null,
    { icon: '⚙', label: 'Réglages', caption: 'Apparence', onPress: () => navigate('Parametres') },
    stack.length > 1 ? { icon: '←', label: 'Retour', caption: 'Écran précédent', onPress: goBack } : null,
  ].filter(Boolean);
  const spiralQuickActions = [
    { icon: '⌂', label: 'Accueil', caption: 'Tableau de bord', onPress: goHome },
    { icon: '⌕', label: 'Recherche', caption: 'Tout retrouver', onPress: () => navigate('MetraDirectory', {}) },
    stack.length > 1 ? { icon: '←', label: 'Retour', caption: 'Écran précédent', onPress: goBack } : { icon: '⚙', label: 'Réglages', caption: 'Apparence', onPress: () => navigate('Parametres') },
    missionsVisible ? { icon: '▣', label: 'Missions', caption: 'Dossiers ponctuels', onPress: goMissionsHome } : { icon: '⚙', label: 'Réglages', caption: 'Packs visuels', onPress: () => navigate('Parametres') },
  ];

  const rootPagerActive=Boolean(tabSwipeKey&&!spiralActive);
  const rootPagerTranslate=tabSwipeProgress.interpolate({inputRange:[0,pagerKeys.length-1],outputRange:[0,-rootPageWidth*(pagerKeys.length-1)],extrapolate:'clamp'});
  // Fondu orange → vert piloté par la position du pager (thread natif) : le fond,
  // la bulle du dock et le + virent au vert en suivant le doigt vers Missions.
  const mixRange=rootPagerActive?missionMixRange(pagerKeys):null;
  const missionMix=mixRange?tabSwipeProgress.interpolate({...mixRange,extrapolate:'clamp'}):null;
  const staticMissionMode=missionMode&&!missionMix;
  const renderRootPage=(key)=>{
    const pageRoute=key===tabSwipeKey?route:{params:{}};
    if(key==='home')return <HomeScreen navigation={navigation} route={pageRoute} spiralPreview={false} onR1LongPress={()=>setR1Visible(true)} onCreditsLongPress={()=>setCreditsVisible(true)}/>;
    if(key==='clients')return <><SimpleHeader title="Recherche clients & sites" onBack={goBack} visualPack={visualPack}/><DeferredScreen name="MetraDirectory" navigation={navigation} route={pageRoute}/></>;
    if(key==='missions')return <><MissionHeader title="Tableau de bord" onBack={goHome} visualPack={visualPack} root/><DeferredScreen name="Missions" navigation={navigation} route={pageRoute}/></>;
    return <><SimpleHeader title="Paramètres" onBack={goBack} visualPack={visualPack}/><SettingsErrorBoundary onBack={goHome}><DeferredScreen name="Parametres" visualPack={visualPack} onVisualPackChanged={handleVisualPackChanged}/></SettingsErrorBoundary></>;
  };
  const rootBottomPadding = Platform.OS === 'android' ? Math.max(0, safeBottomInset, (current.name === 'Visite' || missionMode && !rootPagerActive) ? keyboardOverlapPx : 0) : 0;
  return <View ref={rootViewRef} collapsable={false} key={`visual-${visualRevision}-${visualPack.id}`} style={{ flex: 1, paddingBottom: rootBottomPadding, backgroundColor: spiralActive ? '#F4F1E8' : (staticMissionMode ? MISSION_COLORS.bg : COLORS.bg) }} {...(backSwipeEnabled ? backSwipeResponder.panHandlers : (tabSwipeEnabled ? tabSwipeResponder.panHandlers : {}))}>
    {/* Barre d'état transparente : le fond à halos monte jusqu'en haut de l'écran. */}
    <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
    {missionMix ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: MISSION_COLORS.bg, opacity: missionMix }]} /> : null}
    {!spiralActive ? <AmbientBackground accent={staticMissionMode ? MISSION_COLORS.accent : COLORS.orange} /> : null}
    {!spiralActive && missionMix ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: missionMix }]}><AmbientBackground accent={MISSION_COLORS.accent} idPrefix="mission" /></Animated.View> : null}
    <IntranetStructureRuntime />
    <IntranetVisitSyncRuntime />

    {rootPagerActive?<View style={{flex:1,minHeight:0,overflow:'hidden'}}>
      <Animated.View style={{flex:1,width:rootPageWidth*pagerKeys.length,transform:[{translateX:rootPagerTranslate}]}}>
        {pagerKeys.map((key,index)=>key===tabSwipeKey||key===tabPreview?<View key={key}
          pointerEvents={key===tabSwipeKey?'auto':'none'} accessibilityElementsHidden={key!==tabSwipeKey}
          importantForAccessibility={key===tabSwipeKey?'auto':'no-hide-descendants'}
          style={{position:'absolute',top:0,bottom:0,left:index*rootPageWidth,width:rootPageWidth}}>
          {renderRootPage(key)}
        </View>:null)}
      </Animated.View>
    </View>:null}
    {!rootPagerActive && current.name === 'Home' ? <>{spiralActive ? <SimpleHeader title="Visite Technique" visualPack={visualPack} onCreditsLongPress={() => setCreditsVisible(true)} /> : null}<HomeScreen navigation={navigation} route={route} spiralPreview={spiralActive} onR1LongPress={() => setR1Visible(true)} onCreditsLongPress={() => setCreditsVisible(true)} /></> : null}
    {!rootPagerActive && current.name === 'MetraDirectory' ? <><SimpleHeader title="Recherche clients & sites" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MetraDirectory" navigation={navigation} route={route} /></> : null}
    {current.name === 'ClientSites' ? <><SimpleHeader title={current.params?.nomClient || 'Sites'} onBack={goBack} visualPack={visualPack} /><DeferredScreen name="ClientSites" navigation={navigation} route={route} /></> : null}
    {current.name === 'SiteLocals' ? <><SimpleHeader title={current.params?.nomSite || 'Locaux'} onBack={goBack} visualPack={visualPack} /><DeferredScreen name="SiteLocals" navigation={navigation} route={route} /></> : null}
    {current.name === 'ClientMap' ? <><SimpleHeader title="Carte METRA des sites" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="ClientMap" navigation={navigation} route={route} /></> : null}
    {current.name === 'ClientPilotage' ? <><SimpleHeader title="Pilotage patrimoine" onBack={goBack} visualPack={visualPack} dense /><DeferredScreen name="ClientPilotage" navigation={navigation} route={route} /></> : null}
    {current.name === 'ClientDocuments' ? <><SimpleHeader title="Documents & exports" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="ClientDocuments" navigation={navigation} route={route} /></> : null}
    {current.name === 'ClientPatrimoine' ? <><SimpleHeader title="Synthèse patrimoine" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="ClientPatrimoine" navigation={navigation} route={route} /></> : null}
    {current.name === 'ClientTechnicalMatrix' ? <><SimpleHeader title="Cartographie technique" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="ClientTechnicalMatrix" navigation={navigation} route={route} /></> : null}
    {current.name === 'IntranetStructure' ? <><SimpleHeader title={`Structure Intranet · ${current.params?.nomSite || 'Site'}`} onBack={goBack} visualPack={visualPack} /><DeferredScreen name="IntranetStructure" navigation={navigation} route={route} /></> : null}
    {current.name === 'SiteVisites' ? <><SimpleHeader title={current.params?.nomLocal ? `${current.params?.nomSite || 'Site'} · ${current.params.nomLocal}` : (current.params?.nomSite || 'Visites')} onBack={goBack} visualPack={visualPack} /><DeferredScreen name="SiteVisites" navigation={navigation} route={route} />{lab3dVisible ? <Lab3DFab onPress={() => navigate('Lab3D', { siteId: current.params?.siteId, nomSite: current.params?.nomSite })} label="⬡ LAB 3D du site" /> : null}</> : null}
    {current.name === 'Visite' ? <><DeferredScreen name="Visite" navigation={navigation} route={route} onBack={goBack} />{lab3dVisible ? <Lab3DFab onPress={() => navigate('Lab3D', { visiteId: current.params?.visiteId })} bottom={hydraulicVisible ? 150 : 98} label="⬡ LAB 3D du site" /> : null}{hydraulicVisible ? <TouchableOpacity onPress={() => navigate('HydraulicSchema', { visiteId: current.params?.visiteId })} style={{ position: 'absolute', right: 18, bottom: 98, minHeight: 42, paddingHorizontal: 13, borderRadius: 21, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, alignItems: 'center', justifyContent: 'center', elevation: 4, zIndex: 200 }}><Text>⌁ Schéma technique</Text></TouchableOpacity> : null}</> : null}
    {current.name === 'HydraulicSchema' ? <><SimpleHeader title="Schéma technique animé" onBack={goBack} visualPack={visualPack} /><HydraulicSchemaWorkspace route={route} /></> : null}
    {current.name === 'Lab3D' && lab3dVisible ? <><SimpleHeader title="LAB 3D · Maquette du site" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="Lab3D" navigation={navigation} route={route} /></> : null}
    {current.name === 'Report' ? <DeferredScreen name="Report" route={route} onBack={goBack} /> : null}
    {!rootPagerActive && current.name === 'Parametres' ? <><SimpleHeader title="Paramètres" onBack={goBack} visualPack={visualPack} /><SettingsErrorBoundary onBack={goHome}><DeferredScreen name="Parametres" visualPack={visualPack} onVisualPackChanged={handleVisualPackChanged} /></SettingsErrorBoundary></> : null}

    {!rootPagerActive && current.name === 'Missions' && missionsVisible ? <><MissionHeader title="Tableau de bord" onBack={goHome} visualPack={visualPack} root /><DeferredScreen name="Missions" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionCreate' && missionsVisible ? <><MissionHeader title="Nouvelle Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionCreate" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionWeather' && missionsVisible ? <><MissionHeader title="Météo du dossier" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionWeather" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionVisitOutputs' && missionsVisible ? <><MissionHeader title="Sorties de visite" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionVisitOutputs" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionMyTables' && missionsVisible ? <><MissionHeader title="Mon tableau Excel" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionMyTables" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionTimeline' && missionsVisible ? <><MissionHeader title="Frise du dossier" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionTimeline" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionPinBoard' && missionsVisible ? <><MissionHeader title="Plan à épingles" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionPinBoard" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionPlant' && missionsVisible ? <><MissionHeader title="Chaufferie vivante" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionPlant" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionNetwork' && missionsVisible ? <><MissionHeader title="Tracé de réseau" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionNetwork" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionOverview' && missionsVisible ? <><MissionHeader title="Vue d’ensemble" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionOverview" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionCreateDetailed' && missionsVisible ? <><MissionHeader title="Création détaillée" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionCreateDetailed" navigation={navigation} route={route} /></> : null}
    {current.name === 'Mission' && missionsVisible ? <><MissionHeader title="Dossier Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="Mission" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionVisit' && missionsVisible ? <><MissionHeader title="Visite terrain" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionVisit" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionReport' && missionsVisible ? <><MissionHeader title="Rapport Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionReport" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionTechnicalGraph' && missionsVisible ? <><MissionHeader title="Synoptique technique" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionTechnicalGraph" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionEquipment' && missionsVisible ? <><MissionHeader title="Inventaire Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionEquipment" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionStructure' && missionsVisible ? <><MissionHeader title="Patrimoine Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionStructure" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionTechnicalStructure' && missionsVisible ? <><MissionHeader title="Architecture technique" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionTechnicalStructure" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionPlan' && missionsVisible ? <><MissionHeader title="Plans · PDF · SIG" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionPlan" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionMap' && missionsVisible ? <><MissionHeader title="Cartographie Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionMap" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionCalculation' && missionsVisible ? <><MissionHeader title="Calculs Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionCalculation" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionTests' && missionsVisible ? <><MissionHeader title="Essais · Commissioning" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionTests" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionScenarios' && missionsVisible ? <><MissionHeader title="Scénarios" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionScenarios" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionForms' && missionsVisible ? <><MissionHeader title="Trames & formulaires" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionForms" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionFormBuilder' && missionsVisible ? <><MissionHeader title="Constructeur de trame" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionFormBuilder" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionFormFill' && missionsVisible ? <><MissionHeader title="Fiche" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionFormFill" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionRefLists' && missionsVisible ? <><MissionHeader title="Listes de référence" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionRefLists" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionReportTemplates' && missionsVisible ? <><MissionHeader title="Modèles Word" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionReportTemplates" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionExcelMapping' && missionsVisible ? <><MissionHeader title="Mapping Excel" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionExcelMapping" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionPhotoAnnotations' && missionsVisible ? <><MissionHeader title="Annotations photo" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionPhotoAnnotations" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionActions' && missionsVisible ? <><MissionHeader title="Actions Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionActions" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionDocuments' && missionsVisible ? <><MissionHeader title="Documents · VISA" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionDocuments" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionSignature' && missionsVisible ? <><MissionHeader title="Signature Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionSignature" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionWorkflow' && missionsVisible ? <><MissionHeader title="Workflow Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionWorkflow" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionPackage' && missionsVisible ? <><MissionHeader title="Dossier complet" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionPackage" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionDocumentInbox' && missionsVisible ? <><MissionHeader title="Inbox documents" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionDocumentInbox" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionMeasurements' && missionsVisible ? <><MissionHeader title="Mesures Mission" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionMeasurements" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionMeasurementCampaign' && missionsVisible ? <><MissionHeader title="Campagnes de mesures" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionMeasurementCampaign" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionReserveClearance' && missionsVisible ? <><MissionHeader title="Levée de réserves" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionReserveClearance" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionSubjects' && missionsVisible ? <><MissionHeader title="Sujets & décisions" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionSubjects" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionP3Dashboard' && missionsVisible ? <><MissionHeader title="Projection P2 / P3" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionP3Dashboard" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionReceptionBoard' && missionsVisible ? <><MissionHeader title="Réception / mise en service" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionReceptionBoard" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionExpertise' && missionsVisible ? <><MissionHeader title="Expertise / sinistre" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionExpertise" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionCampaignDashboard' && missionsVisible ? <><MissionHeader title="Campagne multi-sites" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionCampaignDashboard" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionAmoDashboard' && missionsVisible ? <><MissionHeader title="Pilotage AMO" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionAmoDashboard" navigation={navigation} route={route} /></> : null}
    {current.name === 'MissionControlBoard' && missionsVisible ? <><MissionHeader title="Contrôle ciblé" onBack={goBack} visualPack={visualPack} /><DeferredScreen name="MissionControlBoard" navigation={navigation} route={route} /></> : null}

    {missionMode && current.name !== 'Missions' && !spiralActive ? <GlobalHomeButton compact={phoneIntegralMode} missionMode onPress={goMissionsHome} bottomInset={Platform.OS === 'android' ? Math.max(0, safeBottomInset) : 0} /> : null}
    {showTabBar ? <BottomTabBar tabs={tabs} activeKey={activeTab} swipeProgress={tabSwipeProgress} pagerKeys={pagerKeys} missionMix={missionMix} missionAccent={MISSION_COLORS.accent} missionAccentDark={MISSION_COLORS.accentDark} accent={staticMissionMode ? MISSION_COLORS.accent : COLORS.orange} accentDark={staticMissionMode ? MISSION_COLORS.accentDark : COLORS.orangeDark} dense={current.name === 'ClientPilotage'} /> : null}
    <QuickVisitSheet
      visible={quickVisitVisible}
      onClose={() => setQuickVisitVisible(false)}
      onCreated={({ visiteId }) => {
        setQuickVisitVisible(false);
        setStack([{ name: 'Home', params: {} }, { name: 'Visite', params: { visiteId } }]);
      }}
    />
    {spiralActive && !r1Visible ? <SpiralActiveDock exploreActions={spiralExploreActions} actionActions={spiralActionActions} quickActions={spiralQuickActions} /> : null}
    <CreditsModal visible={creditsVisible} onClose={() => setCreditsVisible(false)} />
    <R1EasterEgg visible={r1Visible} onFinish={() => setR1Visible(false)} />
  </View>;
}

export default function App() {
  const { width, height } = useWindowDimensions();
  const phone = Math.min(width, height) < 600;
  const fontsReady = useAppFonts();
  if (!fontsReady) return <View style={{ flex: 1, backgroundColor: SPLASH_BG }} />;
  const hosts = <><ToastHost /><DialogHost /></>;
  return <SafeAreaProvider initialMetrics={initialWindowMetrics} style={{ flex: 1 }}><AppErrorBoundary><View style={{ flex: 1 }}><AppContent phoneIntegralMode={phone} />{hosts}</View></AppErrorBoundary></SafeAreaProvider>;
}
