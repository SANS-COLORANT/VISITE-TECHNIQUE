/** Niveau Site -> Locaux : un local ouvre uniquement son historique de visites. */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MetraSpinner as ActivityIndicator } from './MetraSpinner.js';
import { SkeletonList } from './Skeleton.js';
import { COLORS, styles, FONTS } from './styles.js';
import { getDb, uuidv4 } from './db.js';
import { getNavigationScrollOffset, hydrateNavigationState, setNavigationScrollOffset } from './navigationMemory.js';
import { peekSiteLocals, prewarmLocalVisits, prewarmSiteLocals, invalidateSiteLocals, needsPrewarmRefresh } from './navigationPrewarm.js';
import { materializeCachedLocalForSite } from './apiLatestVisitImportDb.js';
import { apercuSynchronisationHierarchie, synchroniserHierarchieIntranet, hierarchySyncMessage } from './IntranetVisitSync.js';
import { messageApercuSynchronisation } from './intranetSyncPreview.js';
import { IntranetSiteCreationModal } from './IntranetStructureUi.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { ButtonGlow } from './ButtonGlow.js';
import { EmptyIcon } from './EmptyState.js';
import { ajouterCiblesTournee, listerTourneeSite, retirerCiblesTournee } from './tourneeDb.js';

function SiteLocalsScreen({ route, navigation }) {
  const { siteId, nomSite, clientId, nomClient } = route?.params || {};
  const listRef = useRef(null);
  const handledFocusRequest = useRef(null);
  const materializingRef = useRef(false);
  const [materializingRemoteId, setMaterializingRemoteId] = useState(null);
  const scrollKey = `site-locals:${String(siteId || '')}`;
  const initialBundle = peekSiteLocals(siteId);
  const [locaux, setLocaux] = useState(() => initialBundle?.rows || []);
  const [legacyCount, setLegacyCount] = useState(() => Number(initialBundle?.legacyCount || 0));
  const [loading, setLoading] = useState(() => !initialBundle);
  const [search, setSearch] = useState('');
  const [creationVisible, setCreationVisible] = useState(false);
  const [nouveauNom, setNouveauNom] = useState('');
  const [creationEnCours, setCreationEnCours] = useState(false);
  const [cibles, setCibles] = useState([]);
  const [syncLocalId,setSyncLocalId]=useState(null),[publishParent,setPublishParent]=useState(null);

  const charger = useCallback(async ({ reusePrewarm = false } = {}) => {
    if (!siteId) return;
    if (!peekSiteLocals(siteId)) setLoading(true);
    try {
      const force = !reusePrewarm || needsPrewarmRefresh(peekSiteLocals(siteId));
      const bundle = await prewarmSiteLocals(siteId, { force });
      setLocaux(bundle?.rows || []);
      setLegacyCount(Number(bundle?.legacyCount || 0));
    } catch (error) {
      Alert.alert('Locaux', String(error?.message || error));
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => { charger({ reusePrewarm: true }); }, [charger]);

  const chargerCibles = useCallback(async () => {
    if (!siteId) return;
    try { setCibles(await listerTourneeSite(siteId)); } catch (e) { console.warn('Itinéraire du site non chargé', e); }
  }, [siteId]);
  useEffect(() => {
    chargerCibles();
    return navigation?.addListener?.('focus', () => { chargerCibles(); });
  }, [chargerCibles, navigation]);
  const cibleParLocal = useMemo(() => new Map(cibles.map((c) => [c.installation_id, c])), [cibles]);
  const basculerCible = async (installationId) => {
    if (!clientId) return;
    try {
      if (cibleParLocal.has(installationId)) await retirerCiblesTournee(clientId, [{ siteId, installationId }]);
      else await ajouterCiblesTournee(clientId, [{ siteId, installationId }]);
      await chargerCibles();
    } catch (e) { Alert.alert('Itinéraire', String(e?.message || e)); }
  };

  useEffect(() => {
    let alive = true;
    hydrateNavigationState(scrollKey).then((state) => {
      if (!alive) return;
      const offset = Number(state?.scrollY || 0);
      if (offset) setTimeout(() => listRef.current?.scrollToOffset({ offset, animated: false }), 40);
    }).catch(() => {});
    return () => { alive = false; };
  }, [scrollKey]);

  const locauxFiltres = useMemo(() => {
    const q = String(search || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if (!q) return locaux;
    return locaux.filter((local) => [local.nom, local.remote_designation, local.remote_trame_nom, local.type_code]
      .filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(q));
  }, [locaux, search]);

  useEffect(() => {
    const offset = getNavigationScrollOffset(scrollKey);
    if (!offset || !locauxFiltres.length) return undefined;
    const timer = setTimeout(() => listRef.current?.scrollToOffset({ offset, animated: false }), 40);
    return () => clearTimeout(timer);
  }, [scrollKey, locauxFiltres.length]);

  // State updates are asynchronous: a ref blocks a second tap that arrives
  // before the re-render (one preview dialog, one synchronisation).
  const syncLocalRef=useRef(false);
  const apercuLocalRef=useRef(false);
  const synchroniserLocal=async local=>{
    if(syncLocalRef.current||syncLocalId||!local?.installation_id||local.pendingMaterialization)return;
    syncLocalRef.current=true;
    setSyncLocalId(local.installation_id);
    try{
      const result=await synchroniserHierarchieIntranet({siteId,installationId:local.installation_id});
      invalidateSiteLocals(siteId);await charger();
      Alert.alert(result.parentConfirmed?'Synchronisation du local':'Synchronisation à compléter',hierarchySyncMessage(result),
        result.structure.blocked.length?[{text:'Fermer',style:'cancel'},{text:'Renseigner ce local',onPress:()=>navigation.navigate('IntranetStructure',{siteId,nomSite,clientId,nomClient,publishInstallationId:local.installation_id})}]:[{text:'OK'}]);
    }catch(e){
      if(e?.code==='structure_site_form_required'){
        const db=await getDb(),site=await db.getFirstAsync('SELECT * FROM sites WHERE id=?',[siteId]);
        if(site)setPublishParent({site,local});else Alert.alert('Site introuvable');
      }else Alert.alert('Synchronisation impossible',String(e?.message||e));
    }finally{syncLocalRef.current=false;setSyncLocalId(null);}
  };
  const demanderSyncLocal=async local=>{
    if(apercuLocalRef.current||syncLocalRef.current)return;
    apercuLocalRef.current=true;
    let apercu=null;
    try{apercu=await apercuSynchronisationHierarchie({siteId,installationId:local.installation_id}).catch(()=>null);}
    finally{apercuLocalRef.current=false;}
    Alert.alert('Synchroniser ce local ?', apercu?messageApercuSynchronisation(apercu,{portee:'local'}):'METRA synchronise son site parent, ce local et ses dernières visites.',[{text:'Annuler',style:'cancel'},{text:'Synchroniser',onPress:()=>synchroniserLocal(local)}]);
  };
  const ouvrirLocal = (local, extra = {}) => {
    navigation.navigate('SiteVisites', {
      siteId,
      nomSite,
      clientId,
      nomClient,
      installationId: local.installation_id,
      nomLocal: local.nom || local.remote_designation || 'Local technique',
      apiRemoteLocalId: local.remote_local_id ? String(local.remote_local_id) : null,
      apiRemoteClientId: local.remote_client_id ? String(local.remote_client_id) : null,
      apiRemoteLocalDesignation: local.remote_designation || local.nom || 'Local technique',
      apiRemoteTrameId: local.remote_trame_id || null,
      apiRemoteTrameNom: local.remote_trame_nom || null,
      ...extra,
    });
  };

  // A remote-only row is deliberately visible before it has a local installation.
  // Materialize only after an explicit click; never associate an installation by name.
  const ouvrirLocalDisponible = async (local, extra = {}) => {
    if (!local.pendingMaterialization) { ouvrirLocal(local, extra); return; }
    if (materializingRef.current || !local.remote_local_id) return;
    materializingRef.current = true;
    setMaterializingRemoteId(String(local.remote_local_id));
    try {
      const installationId = await materializeCachedLocalForSite(siteId, local.remote_local_id);
      if (!installationId) throw new Error('Référence Intranet indisponible dans le cache local.');
      invalidateSiteLocals(siteId);
      ouvrirLocal({ ...local, installation_id: installationId, pendingMaterialization: false }, extra);
    } catch (error) {
      Alert.alert('Préparation du local impossible', String(error?.message || error));
    } finally {
      materializingRef.current = false;
      setMaterializingRemoteId(null);
    }
  };

  // Accès direct depuis Ma journée : chaque cible pointe vers l'identifiant
  // du LOCAL, jamais vers un libellé qui peut être identique sur deux sites.
  useEffect(() => {
    const wanted = route?.params?.focusInstallationId;
    const request = route?.params?.focusRequest;
    if (!wanted || !request || loading || handledFocusRequest.current === request) return;
    const target = locaux.find((row) => String(row.installation_id) === String(wanted));
    handledFocusRequest.current = request;
    if (!target) {
      Alert.alert('Local de la tournée indisponible',
        'Le local n’est plus lié à ce site. Choisis-le manuellement, sans créer de visite dans un autre local.');
      return;
    }
    ouvrirLocal(target);
  }, [siteId, route?.params?.focusInstallationId, route?.params?.focusRequest, loading, locaux]);

  const creerLocal = async () => {
    const nom = String(nouveauNom || '').trim();
    if (!nom || creationEnCours) return;
    setCreationEnCours(true);
    try {
      const db = await getDb();
      const id = uuidv4();
      await db.runAsync(
        `INSERT INTO installations(id,site_id,type_code,nom,actif)
         VALUES(?,?,'installation_technique',?,1)`,
        [id, String(siteId), nom]
      );
      setNouveauNom('');
      setCreationVisible(false);
      await charger();
    } catch (error) {
      Alert.alert('Création impossible', String(error?.message || error));
    } finally {
      setCreationEnCours(false);
    }
  };

  const ouvrirVisitesNonRattachees = () => navigation.navigate('SiteVisites', {
    siteId,
    nomSite,
    clientId,
    nomClient,
    nomLocal: 'Visites non rattachées',
    legacyOnly: true,
  });

  return <View style={{ flex: 1 }}>
    <FlatList
      ref={listRef}
      style={{ flex: 1 }}
      onScroll={(event) => setNavigationScrollOffset(scrollKey, event.nativeEvent.contentOffset.y)}
      scrollEventThrottle={80}
      contentContainerStyle={[styles.content, { paddingBottom: 96 }]}
      data={locauxFiltres}
      keyExtractor={(item) => item.installation_id}
      initialNumToRender={14}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={24}
      windowSize={7}
      removeClippedSubviews={false}
      ListHeaderComponent={<View>
        {/* Le nom du site est déjà dans l'en-tête : ici seulement le client. */}
        {nomClient ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4, marginBottom: 14 }}>
          <CvcIcon name="building" size={15} color={COLORS.orangeDark} />
          <Text numberOfLines={1} style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodySemi, fontSize: 13 }}>{nomClient}</Text>
        </View> : null}

        {legacyCount > 0 ? <TouchableOpacity onPress={ouvrirVisitesNonRattachees} style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E7C77A', backgroundColor: '#FFF8E7', marginBottom: 14 }}>
          <Text style={{ color: '#7A5700', fontFamily: FONTS.black, fontSize: 12 }}>{legacyCount} ancienne{legacyCount > 1 ? 's' : ''} visite{legacyCount > 1 ? 's' : ''} sans local</Text>
          <Text style={{ color: '#7A5700', fontSize: 11, marginTop: 3 }}>Elles restent accessibles sans être attribuées automatiquement à un mauvais local. ›</Text>
        </TouchableOpacity> : null}

        <View style={[styles.sectionHeaderRow, { marginTop: 0 }]}>
          <Text style={styles.sectionLabel}>Locaux · {locauxFiltres.length}/{locaux.length}</Text>
        </View>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, fontFamily: FONTS.bodyMedium, lineHeight: 17, marginTop: -4, marginBottom: 10 }}>Chaque local a son propre historique de visites.</Text>
        {locaux.length > 5 || search ? <TextInput
          style={[styles.input, { marginBottom: 10 }]}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un local, une trame…"
          autoCorrect={false}
        /> : null}
      </View>}
      renderItem={({ item }) => {
        const label = item.nom || item.remote_designation || 'Local technique';
        const visitCount = Number(item.visit_count || 0);
        return <TouchableOpacity
          style={[styles.card, { flexDirection: 'column', alignItems: 'stretch', gap: 9, minHeight: 108 }]}
          activeOpacity={0.72}
          disabled={Boolean(materializingRemoteId)}
          onPressIn={() => { if (!item.pendingMaterialization) prewarmLocalVisits({ siteId, installationId: item.installation_id }).catch(() => {}); }}
          onPress={() => { void ouvrirLocalDisponible(item); }}
        >
          {/* Une ligne pour le nom, une autre pour les actions : sur téléphone,
              les badges ne rétrécissent plus « Chaufferie » en syllabes. */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(22,21,15,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <CvcIcon name="local" size={21} color={COLORS.orangeDark} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={2} ellipsizeMode="tail" style={[styles.cardTitle, { lineHeight: 20 }]}>{label}</Text>
              <Text numberOfLines={2} style={styles.cardSub}>
                {item.pendingMaterialization ? 'Local Intranet à préparer · toucher pour ouvrir' : visitCount ? `${visitCount} visite${visitCount > 1 ? 's' : ''}${item.latest_visit_date ? ` · dernière ${String(item.latest_visit_date).slice(0, 10)}` : ''}` : 'Aucune visite'}
              </Text>
              {item.remote_trame_nom ? <Text numberOfLines={2} ellipsizeMode="tail" style={{ color: COLORS.muted, fontSize: 11.5, lineHeight: 16, marginTop: 3 }}>Trame Intranet · {item.remote_trame_nom}</Text> : null}
            </View>
            {materializingRemoteId === String(item.remote_local_id) ? <ActivityIndicator color={COLORS.orange} /> : <CvcIcon name="chevron-right" size={22} color="#98A2B3" strokeWidth={2.1} />}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
            {clientId && !item.pendingMaterialization ? (() => {
              const cible = cibleParLocal.get(item.installation_id);
              const fait = cible && Number(cible.fait) === 1;
              return <TouchableOpacity accessibilityRole="button" accessibilityLabel={cible ? (fait ? 'Local fait, retirer de l’itinéraire' : 'Local à faire, retirer de l’itinéraire') : 'Ajouter ce local à l’itinéraire'}
                onPress={(e) => { e?.stopPropagation?.(); basculerCible(item.installation_id); }} hitSlop={6}
                style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderStyle: cible ? 'solid' : 'dashed', borderColor: fait ? COLORS.green : COLORS.orange + (cible ? '' : '66'), backgroundColor: fait ? COLORS.greenBg : cible ? COLORS.orangeLight : 'transparent' }}>
                <Text style={{ fontSize: 11.5, fontFamily: FONTS.bodyBold, color: fait ? COLORS.green : COLORS.orangeDark }}>{fait ? 'Fait' : cible ? 'À faire' : '+ À faire'}</Text>
              </TouchableOpacity>;
            })() : null}
            {!item.pendingMaterialization?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Synchroniser le local '+label} disabled={Boolean(syncLocalId)} onPress={e=>{e?.stopPropagation?.();demanderSyncLocal(item);}} style={{minHeight:36,paddingHorizontal:10,justifyContent:'center',borderRadius:14,backgroundColor:COLORS.orangeLight}}><Text style={{color:COLORS.orangeDark,fontFamily:FONTS.bodyBold,fontSize:11}}>{syncLocalId===item.installation_id?'Synchronisation…':'Synchroniser'}</Text></TouchableOpacity>:null}
            {item.remote_local_id ? <View style={[styles.badge, styles.badgeActif, { minHeight: 36, justifyContent: 'center' }]}><Text style={[styles.badgeText, styles.badgeTextActif]}>Intranet</Text></View> : null}
            {/* Direct path to the creation sheet: one tap instead of opening the local first. */}
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Nouvelle visite dans le local '+label} disabled={Boolean(materializingRemoteId)}
              onPress={(e) => { e?.stopPropagation?.(); void ouvrirLocalDisponible(item, { openNewVisit: true }); }} hitSlop={6}
              style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, backgroundColor: COLORS.orangeDark }}>
              <Text style={{ fontSize: 11.5, fontFamily: FONTS.bodyBold, color: COLORS.white }}>+ Visite</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>;
      }}
      ListEmptyComponent={loading
        ? <SkeletonList count={4} withTitle={false} />
        : <View style={styles.empty}><EmptyIcon name="local" /><Text style={styles.emptyText}>Aucun local sur ce site.</Text><Text style={styles.emptySub}>Crée un local METRA ou utilise « Locaux Intranet » depuis la fiche du site.</Text></View>}
    />

    <View style={styles.fabBar}>
      <TouchableOpacity style={[styles.btnPrimary, styles.fabButton, { flexDirection: 'row', gap: 8 }]} onPress={() => setCreationVisible(true)}><ButtonGlow />
        <CvcIcon name="plus-plain" size={18} color={COLORS.white} strokeWidth={2.6} /><Text style={styles.btnPrimaryText}>Nouveau local</Text>
      </TouchableOpacity>
    </View>

    <IntranetSiteCreationModal visible={Boolean(publishParent)} clientId={publishParent?.site?.client_id||clientId} existingSite={publishParent?.site} onClose={()=>setPublishParent(null)} onCreated={()=>publishParent?.local?synchroniserLocal(publishParent.local):undefined}/>
    <Modal visible={creationVisible} transparent animationType="fade" onRequestClose={() => !creationEnCours && setCreationVisible(false)}>
      <View style={styles.modalOverlay}><View style={styles.modalSheet}>
        <Text style={styles.modalTitle}>Nouveau local METRA</Text>
        <Text style={{ color: COLORS.muted, fontSize: 11.5, marginBottom: 11 }}>Le local est créé uniquement dans METRA. Pour un local relié à l’Intranet, passe par le bouton « Locaux » de la liste des sites.</Text>
        <TextInput autoFocus style={styles.input} placeholder="Ex. Chaufferie, SST 1, Local VMC…" value={nouveauNom} onChangeText={setNouveauNom} />
        <View style={styles.modalActions}>
          <TouchableOpacity style={styles.btnSecondary} disabled={creationEnCours} onPress={() => setCreationVisible(false)}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity>
          <TouchableOpacity style={styles.btnPrimary} disabled={!nouveauNom.trim() || creationEnCours} onPress={creerLocal}><ButtonGlow /><Text style={styles.btnPrimaryText}>{creationEnCours ? 'Création…' : 'Créer'}</Text></TouchableOpacity>
        </View>
      </View></View>
    </Modal>
  </View>;
}

export { SiteLocalsScreen };
