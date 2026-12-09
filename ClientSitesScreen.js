/** Écran Sites d'un client + accès pilotage, carte et documents. */
import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { View, Text, FlatList, ScrollView, TouchableOpacity, Modal, TextInput, Alert, Share } from 'react-native';
import { COLORS, styles, FONTS } from './styles.js';
import { creerSite } from './db.js';
import { getResumeSuppressionSite, supprimerSiteComplet } from './entityManagementDb.js';
import { synchroniserCoordonneesSite } from './siteGeoDb.js';
import { modifierSiteRapide } from './siteBulkDb.js';
import { dupliquerSite } from './siteOrganizationDb.js';
import { composerAdresse } from './SiteAddressManager.js';
import { SiteGroupsManager } from './SiteGroupsManager.js';
import { SiteRadialActionMenu } from './SiteRadialActionMenu.js';
import { PatrimoineImageCard, PatrimoineThumbnail } from './PatrimoineImageCard.js';
import { onPatrimoineImageChanged } from './patrimoineImageDb.js';
import { IntranetSiteCreationModal } from './IntranetStructureUi.js';
import { getSiteIntranetLink, listSiteIntranetStatuses, supprimerSiteIntranetLie } from './siteIntranetLifecycle.js';
import { SITE_SORT_OPTIONS, buildSiteGroupMap, siteGroupLabel, sortSites } from './siteSort.js';
import { getNavigationScrollOffset, getNavigationState, hydrateNavigationState, setNavigationScrollOffset, setNavigationState } from './navigationMemory.js';
import { peekClientSites, prewarmClientSites, prewarmSiteLocals, needsPrewarmRefresh } from './navigationPrewarm.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { getRuntimeAccent, getRuntimePalette } from './visual-packs/runtime/visualPaletteRuntime.js';
import { ButtonGlow } from './ButtonGlow.js';
import { ClientTourneeModal } from './ClientTourneeModal.js';
import { bilanTournee, indexerTournee, listerTourneeClient } from './tourneeDb.js';
import { apercuSynchronisationHierarchie, envoyerVisitesClient, listerVisitesAEnvoyerClient, synchroniserHierarchieIntranet, hierarchySyncMessage, refreshVisitIntranetBindingOptions } from './IntranetVisitSync.js';
import { messageApercuSynchronisation } from './intranetSyncPreview.js';
import { subscribeVisitOutbox } from './intranetVisitOutboxDb.js';
import { subscribeVisitPhotoOutbox } from './intranetVisitPhotoOutboxDb.js';
import { getClientTransferVolume, formatTransferBytes } from './intranetTransferVolume.js';
import { ClientVisitSendPicker } from './ClientVisitSendPicker.js';
import { subscribeVisitLocalChanges } from './visitLocalChanges.js';
import { subscribeSaveActivity } from './saveActivity.js';
import { bindVisitToIntranetTarget } from './intranetVisitBindingDb.js';
import { EmptyIcon } from './EmptyState.js';

const adresseVide = () => ({ numero: '', voie: '', complement: '', codePostal: '', ville: '' });


const clientActionTile = { width: 84, height: 76, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDFCFA', borderWidth: 1, borderColor: 'rgba(22,21,15,0.08)', overflow: 'hidden' };
const clientActionTilePrimary = { backgroundColor: COLORS.orange, borderColor: 'rgba(255,255,255,0.3)' };

function ClientSitesScreen({ route, navigation }) {
  const { clientId, nomClient } = route?.params || {};
  const cacheKey = String(clientId || '');
  const scrollKey = `client-sites:${cacheKey}`;
  const listRef = useRef(null);
  const initialBundle = peekClientSites(cacheKey);
  const [sites, setSites] = useState(() => initialBundle?.sites || []);
  const [memberships, setMemberships] = useState(() => initialBundle?.memberships || []);
  const [sortMode, setSortMode] = useState(() => getNavigationState(scrollKey)?.sortMode || 'alpha');
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [intranetSiteVisible, setIntranetSiteVisible] = useState(false);
  const [publishSite, setPublishSite] = useState(null);
  const [siteIntranet, setSiteIntranet] = useState({});
  const [groupesVisible, setGroupesVisible] = useState(false);
  const [radialMenu, setRadialMenu] = useState(null);
  const [renameSite, setRenameSite] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [tourneeRows, setTourneeRows] = useState([]);
  const [tourneeVisible, setTourneeVisible] = useState(false);
  const [filtreAFaire, setFiltreAFaire] = useState(false);
  const [aEnvoyer, setAEnvoyer] = useState(0);
  const [envoiEnCours, setEnvoiEnCours] = useState(null);
  const [suiviEnvoiIds, setSuiviEnvoiIds] = useState([]);
  const [envoiVolume, setEnvoiVolume] = useState(null);
  const [suiviEnvoiVisible, setSuiviEnvoiVisible] = useState(false);
  const [selectionEnvoiVisible, setSelectionEnvoiVisible] = useState(false);
  const [candidatsEnvoi, setCandidatsEnvoi] = useState([]);
  const [rattachementVisite, setRattachementVisite] = useState(null);
  const [bilanDetailEnvoi, setBilanDetailEnvoi] = useState(null);
  const [nouveauNom, setNouveauNom] = useState('');
  const [nouvelleAdresse, setNouvelleAdresse] = useState(adresseVide);
  const syncContextRef = useRef(null);
  if (!syncContextRef.current || syncContextRef.current.clientId !== clientId) {
    if (syncContextRef.current) syncContextRef.current.active = false;
    syncContextRef.current = { clientId, active: true, revision: 0, sending: false };
  }
  useEffect(() => {
    const context = syncContextRef.current;
    context.active = true;
    return () => { context.active = false; };
  }, [clientId]);

  const charger = useCallback(async ({ reusePrewarm = false } = {}) => {
    if (!clientId) { setSites([]); setMemberships([]); return []; }
    const force = !reusePrewarm || needsPrewarmRefresh(peekClientSites(clientId));
    const [bundle, intranetLinks] = await Promise.all([
      prewarmClientSites(clientId, { force }),
      listSiteIntranetStatuses(clientId),
    ]);
    setSites(bundle?.sites || []);
    setMemberships(bundle?.memberships || []);
    setSiteIntranet(Object.fromEntries((intranetLinks || []).map(row=>[String(row.site_id),row])));
    return bundle?.sites || [];
  }, [clientId]);

  useEffect(() => {
    let actif = true;
    (async () => {
      try { if (actif) await charger({ reusePrewarm: true }); }
      catch (e) { if (actif) Alert.alert('Sites', String(e?.message || e)); }
    })();
    return () => { actif = false; };
  }, [charger]);

  const chargerTournee = useCallback(async () => {
    if (!clientId) return;
    const context = syncContextRef.current;
    if (!context.active || context.clientId !== clientId) return;
    const revision = ++context.revision;
    try {
      const [tournee, { aEnvoyer: liste }] = await Promise.all([
        listerTourneeClient(clientId), listerVisitesAEnvoyerClient(clientId),
      ]);
      if (!context.active || syncContextRef.current !== context || context.revision !== revision) return;
      setTourneeRows(tournee);
      setAEnvoyer(liste.length);
      setCandidatsEnvoi(liste);
    } catch (e) { console.warn('Itinéraire client non chargé', e); }
  }, [clientId]);
  useEffect(() => {
    chargerTournee();
    const unsubscribe = navigation?.addListener?.('focus', chargerTournee);
    return unsubscribe;
  }, [chargerTournee, navigation]);
  useEffect(() => {
    let active = true;
    let timer = null;
    const schedule = () => {
      if (!active || timer != null) return;
      timer = setTimeout(() => { timer = null; if (active) chargerTournee(); }, 500);
    };
    const unsubscribeLocal = subscribeVisitLocalChanges(schedule);
    const unsubscribeVisit = subscribeVisitOutbox(schedule);
    const unsubscribePhotos = subscribeVisitPhotoOutbox(schedule);
    const unsubscribeSave = subscribeSaveActivity(schedule);
    return () => {
      active = false;
      if (timer != null) clearTimeout(timer);
      unsubscribeLocal(); unsubscribeVisit(); unsubscribePhotos(); unsubscribeSave();
    };
  }, [chargerTournee]);
  // Relecture sur chaque accusé de réception visite / photo. Le client peut
  // continuer sa navigation : les uploads photo poursuivent leur cours.
  useEffect(() => {
    if (!suiviEnvoiIds.length) return undefined;
    let live = true, reading = false, queued = false, timer = null;
    const refresh = async () => {
      timer = null;
      if (!live) return;
      if (reading) { queued = true; return; }
      reading = true;
      try {
        const volume = await getClientTransferVolume(suiviEnvoiIds);
        if (live) setEnvoiVolume(volume);
      } catch (error) {
        console.warn('Volume Intranet indisponible', error);
      } finally {
        reading = false;
        if (queued && live) { queued = false; schedule(); }
      }
    };
    // Les notifications viennent AVANT et APRÈS chaque POST photo. Faire
    // une seule lecture toutes les 800 ms au maximum au lieu de relire les
    // tailles et statuts de 37 visites en boucle pendant tout un envoi.
    const schedule = () => {
      if (!live) return;
      if (reading) { queued = true; return; }
      if (timer != null) return;
      timer = setTimeout(refresh, 800);
    };
    void refresh();
    const unsubscribeVisit = subscribeVisitOutbox(schedule);
    const unsubscribePhoto = subscribeVisitPhotoOutbox(schedule);
    return () => {
      live = false;
      if (timer != null) clearTimeout(timer);
      unsubscribeVisit();
      unsubscribePhoto();
    };
  }, [suiviEnvoiIds]);

  const tourneeIndex = useMemo(() => indexerTournee(tourneeRows), [tourneeRows]);
  const bilanSites = useMemo(() => bilanTournee(tourneeRows.filter((r) => !r.installation_id)), [tourneeRows]);
  const bilanLocaux = useMemo(() => bilanTournee(tourneeRows.filter((r) => r.installation_id)), [tourneeRows]);

  useEffect(() => onPatrimoineImageChanged((change) => {
    if (change?.type === 'site') charger().catch(() => {});
  }), [charger]);

  const groupMap = useMemo(() => buildSiteGroupMap(memberships), [memberships]);
  const sitesTries = useMemo(() => sortSites(sites, sortMode, groupMap), [sites, sortMode, groupMap]);
  const sitesFiltres = useMemo(() => {
    const q = String(search || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const base = filtreAFaire
      ? sitesTries.filter((site) => {
        const cible = tourneeIndex.sites.get(site.id);
        const locauxCibles = tourneeRows.filter((r) => r.site_id === site.id && r.installation_id);
        return (cible && !Number(cible.fait)) || locauxCibles.some((r) => !Number(r.fait));
      })
      : sitesTries;
    if (!q) return base;
    return base.filter((site) => {
      const haystack = [site.nom_site, site.adresse, site.localisation_note, siteGroupLabel(site.id, groupMap)]
        .filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return haystack.includes(q);
    });
  }, [sitesTries, search, groupMap, filtreAFaire, tourneeIndex, tourneeRows]);

  useEffect(() => {
    let alive = true;
    hydrateNavigationState(scrollKey).then((state) => {
      if (!alive || !state) return;
      if (state.sortMode) setSortMode(state.sortMode);
      const offset = Number(state.scrollY || 0);
      if (offset) setTimeout(() => listRef.current?.scrollToOffset({ offset, animated: false }), 40);
    }).catch(() => {});
    return () => { alive = false; };
  }, [scrollKey]);

  useEffect(() => {
    const offset = getNavigationScrollOffset(scrollKey);
    if (!offset || !sitesFiltres.length) return undefined;
    const timer = setTimeout(() => listRef.current?.scrollToOffset({ offset, animated: false }), 40);
    return () => clearTimeout(timer);
  }, [scrollKey, sitesFiltres.length]);

  const changerTri = useCallback((mode) => {
    setSortMode(mode);
    setNavigationState(scrollKey, { sortMode: mode, scrollY: 0 });
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: 0, animated: false }));
  }, [scrollKey]);

  const sansAdresse = sites.filter((s) => !String(s.adresse || '').trim()).length;
  const avecAdresse = sites.length - sansAdresse;
  const accent = getRuntimeAccent();
  const palette = getRuntimePalette();
  const patchNouvelleAdresse = (patch) => setNouvelleAdresse((prev) => ({ ...prev, ...patch }));

  const ajouterSiteFn = async () => {
    if (!nouveauNom.trim()) return Alert.alert('Nom requis', 'Merci de saisir le nom du site.');
    const adresse = composerAdresse(nouvelleAdresse);
    try {
      const siteId = await creerSite({ clientId, nomSite: nouveauNom.trim(), adresse: adresse || null });
      setNouveauNom(''); setNouvelleAdresse(adresseVide()); setModalVisible(false);
      await charger();
      if (adresse) synchroniserCoordonneesSite(siteId, adresse).then(charger).catch(() => {});
    } catch (e) { Alert.alert('Création impossible', String(e?.message || e)); }
  };

  const ouvrirRattachementVisite = async (visite) => {
    if (envoiEnCours || !visite?.id) return;
    setRattachementVisite({ visite, loading: true, options: null });
    try {
      const options = await refreshVisitIntranetBindingOptions(visite.id);
      setRattachementVisite({ visite, loading: false, options });
    } catch (error) {
      setRattachementVisite(null);
      Alert.alert('Rattachement Intranet impossible', String(error?.message || error));
    }
  };

  const confirmerRattachementVisite = async (local) => {
    const pending = rattachementVisite;
    if (!pending?.visite?.id || pending.loading || !pending.options) return;
    const { selectedClientId, selectedSiteId } = pending.options;
    if (!selectedClientId || !selectedSiteId || !local?.compatible) {
      Alert.alert('Local Intranet', 'Le client, le site ou la trame ne sont pas confirmés. Réimporte ce client.');
      return;
    }
    setRattachementVisite({ ...pending, loading: true });
    try {
      await bindVisitToIntranetTarget(pending.visite.id, {
        remoteClientId: selectedClientId,
        remoteSiteId: selectedSiteId,
        remoteLocalId: local.remote_local_id,
        preparedReference: local.preparedReference || null,
        expectedRemoteTrameId: pending.options.preparation?.remoteTrameId || null,
      });
      const { aEnvoyer } = await listerVisitesAEnvoyerClient(clientId);
      setCandidatsEnvoi(aEnvoyer);
      setRattachementVisite(null);
      await chargerTournee();
    } catch (error) {
      setRattachementVisite({ ...pending, loading: false });
      Alert.alert('Rattachement non enregistré', String(error?.message || error));
    }
  };

  const envoyerTout = async (visiteIds) => {
    const context = syncContextRef.current;
    const current = () => context.active && syncContextRef.current === context;
    if (context.sending || envoiEnCours || !Array.isArray(visiteIds) || !visiteIds.length) return;
    context.sending = true;
    setBilanDetailEnvoi(null);
    setEnvoiVolume(null);
    setSuiviEnvoiIds(visiteIds.map(String));
    setSuiviEnvoiVisible(true);
    setEnvoiEnCours({ rang: 0, total: visiteIds.length, nom: '', phase: 'Préparation', pourcentage: 0 });
    try {
      const bilan = await envoyerVisitesClient(clientId, {
        visiteIds, onProgress: progress => { if (current()) setEnvoiEnCours(progress); },
      });
      if (!current()) return;
      setSelectionEnvoiVisible(false);
      await chargerTournee();
      const { aEnvoyer: remaining } = await listerVisitesAEnvoyerClient(clientId);
      if (!current()) return;
      const sentSelection = new Set(visiteIds.map(String));
      const unresolved = remaining.filter(v=>sentSelection.has(String(v.id))&&Number(v.needs_binding)===1).length;
      const lignes = [
        `${bilan.envoyees.length}/${bilan.total} visite(s) confirmée(s) par l’Intranet.`,
        unresolved ? `${unresolved} visite(s) ont un local Intranet à choisir explicitement, avant leur premier envoi.` : null,
        bilan.enAttente.length ? `${bilan.enAttente.length} visite(s) en attente de confirmation, toujours en gris.` : null,
        bilan.enCours ? `${bilan.enCours} visite(s) encore en cours : termine-les pour les envoyer.` : null,
        bilan.aConfirmer.length ? `À confirmer visite par visite :\n${bilan.aConfirmer.slice(0, 6).map((x) => `• ${x}`).join('\n')}` : null,
        bilan.enErreur.length ? `À corriger :\n${bilan.enErreur.slice(0, 6).map((x) => `• ${x}`).join('\n')}` : null,
      ].filter(Boolean);
      const title = bilan.enErreur.length || bilan.aConfirmer.length || unresolved
        ? 'Bilan : des visites restent à vérifier'
        : bilan.enAttente.length ? 'Envois en attente de confirmation' : 'Visites confirmées';
      const detail = [
        ...lignes.slice(0,3),
        bilan.envoyees.length ? `Confirmées :\n${bilan.envoyees.map(v=>`• ${v}`).join('\n')}` : null,
        bilan.enAttente.length ? `En attente d'accusé Symfony :\n${bilan.enAttente.map(v=>`• ${v}`).join('\n')}` : null,
        bilan.aConfirmer.length ? `À confirmer :\n${bilan.aConfirmer.map(v=>`• ${v}`).join('\n')}` : null,
        bilan.enErreur.length ? `Erreurs (liste complète) :\n${bilan.enErreur.map(v=>`• ${v}`).join('\n')}` : null,
      ].filter(Boolean).join('\n\n');
      setBilanDetailEnvoi({ title, detail });
    } catch (e) { if (current()) Alert.alert('Envoi impossible', String(e?.message || e)); }
    finally { context.sending = false; if (current()) setEnvoiEnCours(null); }
  };
  const demanderEnvoiTout = async () => {
    if (envoiEnCours) return;
    const context = syncContextRef.current;
    const current = () => context.active && syncContextRef.current === context;
    try {
      const { aEnvoyer: latest } = await listerVisitesAEnvoyerClient(clientId);
      if (!current()) return;
      if (!latest.length) {
        Alert.alert('Rien à envoyer', 'Aucune dernière visite terminée ou à compléter ne reste à envoyer. Les brouillons en cours peuvent être envoyés depuis leur fiche.');
        return;
      }
      setCandidatsEnvoi(latest);
      setSelectionEnvoiVisible(true);
    } catch (e) {
      if (current()) Alert.alert('Sélection Intranet impossible', String(e?.message || e));
    }
  };

  const ouvrirSite = (site) => navigation.navigate('SiteLocals', { siteId: site.id, nomSite: site.nom_site, clientId, nomClient });
  const ouvrirStructure = (event, site) => {
    event?.stopPropagation?.();
    navigation.navigate('IntranetStructure', { siteId: site.id, nomSite: site.nom_site, clientId, nomClient });
  };

  const publierFormulaire=site=>{setPublishSite(site);setIntranetSiteVisible(true);};
  const [syncSiteId,setSyncSiteId]=useState(null);
  // State updates are asynchronous: a ref blocks a second tap that arrives
  // before the re-render (one preview dialog, one synchronisation).
  const syncSiteRef=useRef(false);
  const apercuSiteRef=useRef(false);
  const syncSite=async(site)=>{
    if(syncSiteRef.current||syncSiteId||!site?.id)return;
    syncSiteRef.current=true;
    setSyncSiteId(site.id);
    try{
      const r=await synchroniserHierarchieIntranet({siteId:site.id});
      await charger();
      const incomplete=!r.parentConfirmed||r.enAttente.length||r.enErreur.length||r.aConfirmer.length||r.brouillons||r.visitesNonRattachees;
      Alert.alert(incomplete?'Synchronisation à compléter':'Structure et visites traitées',hierarchySyncMessage(r),
        r.structure.blocked.length?[{text:'Fermer',style:'cancel'},{text:'Renseigner les locaux',onPress:()=>ouvrirStructure(null,site)}]:[{text:'OK'}]);
    }catch(e){
      if(e?.code==='structure_site_form_required')publierFormulaire(site);
      else Alert.alert('Synchronisation impossible',String(e?.message||e));
    }finally{syncSiteRef.current=false;setSyncSiteId(null);}
  };
  const lancerPublicationSite=async site=>{
    if(apercuSiteRef.current||syncSiteRef.current)return;
    apercuSiteRef.current=true;
    // Announce exactly what will be sent (finished, "à compléter", new versions).
    let apercu=null;
    try{apercu=await apercuSynchronisationHierarchie({siteId:site.id}).catch(()=>null);}
    finally{apercuSiteRef.current=false;}
    Alert.alert('Synchroniser le site ?',apercu?messageApercuSynchronisation(apercu,{portee:'site'}):'METRA vérifiera ou créera ce site et ses propres locaux, puis enverra leurs dernières visites.',[{text:'Annuler',style:'cancel'},{text:'Synchroniser',onPress:()=>syncSite(site)}]);
  };

  const supprimerLocal = async site => {
    try {
      await supprimerSiteComplet(site.id);
      await charger();
      Alert.alert('Site supprimé dans METRA', 'La suppression locale est terminée. Aucun site Intranet n’a été supprimé.');
    } catch (error) {
      Alert.alert('Suppression locale impossible', String(error?.message || error));
    }
  };

  const confirmerSuppressionSite = async site => {
    try {
      const [resume,remote]=await Promise.all([
        getResumeSuppressionSite(site.id), getSiteIntranetLink(site.id),
      ]);
      if (!resume) return;
      const detail=`« ${resume.nom_site} » contient ${resume.visites} visite(s) et ${resume.equipements} équipement(s) permanent(s).`;
      const remoteInfo=remote
        ? `Site lié à l’Intranet : client n°${remote.remote_client_id}, site n°${remote.remote_site_id}. Choisis précisément le périmètre de suppression.`
        : 'Aucun site Intranet actif lié et confirmé. Seule la suppression METRA est disponible.';
      const options=[
        {text:'Annuler',style:'cancel'},
        {text:'METRA uniquement',style:'destructive',onPress:()=>supprimerLocal(site)},
      ];
      if(remote) options.push({
        text:'METRA + Intranet',style:'destructive',
        onPress:()=>Alert.alert('Confirmer la suppression Intranet',
          `Client n°${remote.remote_client_id} · Site Intranet n°${remote.remote_site_id}. Cette suppression peut affecter ses locaux et visites sur le serveur. METRA ne sera supprimé qu’après confirmation de l’API.`,
          [
            {text:'Annuler',style:'cancel'},
            {text:'Supprimer les deux',style:'destructive',onPress:async()=>{
              let remoteDeleted=false;
              try {
                await supprimerSiteIntranetLie(site.id);
                remoteDeleted=true;
                await supprimerSiteComplet(site.id);
                await charger();
                Alert.alert('Site supprimé', 'Suppression Intranet confirmée, puis suppression locale terminée.');
              } catch(error) {
                Alert.alert('Suppression interrompue',
                  (remoteDeleted
                    ? 'L’Intranet a confirmé la suppression mais METRA conserve encore la copie locale. Réessaie sa suppression locale.\n\n'
                    : 'Aucune suppression locale effectuée.\n\n')
                  +String(error?.message||error));
              }
            }},
          ]),
      });
      Alert.alert('Supprimer ce site ?',detail+'\n\n'+remoteInfo+'\n\nLes données supprimées ne pourront pas être récupérées automatiquement.',options);
    } catch(error) {
      Alert.alert('Suppression impossible',String(error?.message||error));
    }
  };

  const demanderDuplication = site => Alert.alert(
    'Dupliquer ce site ?',
    `METRA créera « ${site.nom_site} - copie » avec le patrimoine et les dernières visites (avis, relevés et réserves). Les identifiants seront nouveaux, chaque local et visite appartiendra à la copie. Les signatures et photos ne sont pas copiées. La publication du site synchronisera aussi ses locaux et visites terminées.`,
    [
      {text:'Annuler',style:'cancel'},
      {text:'Dupliquer',onPress:async()=>{
        try {
          const copie=await dupliquerSite(site.id,{copierPatrimoine:true,copierLab3d:true,copierVisites:true});
          await charger();
          Alert.alert('Copie locale créée',
            `« ${copie.nomSite} » : ${copie.locauxCopies} local(aux), ${copie.visitesCopiees} visite(s) copiée(s), à compléter. La synchronisation utilisera exclusivement de nouveaux identifiants.`,
            [
              {text:'Rester local',style:'cancel'},
              {text:'Publier sur Intranet',onPress:()=>lancerPublicationSite({
                id:copie.siteId,nom_site:copie.nomSite,adresse:site.adresse,
              })},
            ]);
        } catch(error) {Alert.alert('Duplication impossible',String(error?.message||error));}
      }},
    ]
  );

  const ouvrirMenuSite = (event, site) => {
    event?.stopPropagation?.();
    const native = event?.nativeEvent || {};
    setRadialMenu({ site, x: native.pageX, y: native.pageY });
  };

  const actionMenuSite = (action, site) => {
    setRadialMenu(null);
    if (!site) return;
    if (action === 'delete') confirmerSuppressionSite(site);
    else if (action === 'duplicate') demanderDuplication(site);
    else if (action === 'rename') { setRenameSite(site); setRenameValue(site.nom_site || ''); }
  };

  const enregistrerRenommage = async () => {
    const nom = String(renameValue || '').trim();
    if (!renameSite) return;
    if (!nom) return Alert.alert('Nom requis', 'Merci de saisir le nom du site.');
    try {
      await modifierSiteRapide(renameSite.id, { nomSite: nom });
      setRenameSite(null); setRenameValue('');
      await charger();
    } catch (e) { Alert.alert('Renommage impossible', String(e?.message || e)); }
  };

  return <View style={{ flex: 1 }}>
    <FlatList
      ref={listRef}
      style={{ flex: 1 }}
      onScroll={(event) => setNavigationScrollOffset(scrollKey, event.nativeEvent.contentOffset.y)}
      scrollEventThrottle={80}
      contentContainerStyle={[styles.content, { paddingBottom: 34 }]}
      data={sitesFiltres}
      initialNumToRender={16}
      maxToRenderPerBatch={12}
      updateCellsBatchingPeriod={24}
      windowSize={7}
      removeClippedSubviews={false}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(item) => item.id}
      ListHeaderComponent={<View>
        <PatrimoineImageCard compact entityType="client" entityId={clientId} title={nomClient || 'Client'}>
          <Text style={{ marginTop: 3, color: COLORS.inkSoft, fontSize: 12.5, fontFamily: FONTS.bodyMedium }}>{sites.length} site{sites.length > 1 ? 's' : ''} · {avecAdresse} adresse{avecAdresse > 1 ? 's' : ''}</Text>
          {sansAdresse > 0 ? <View style={{ alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 11, backgroundColor: COLORS.amberBg, borderWidth: 1, borderColor: 'rgba(180,83,9,0.25)' }}><Text style={{ color: COLORS.amber, fontSize: 11, fontFamily: FONTS.bodyBold }}>{sansAdresse} adresse{sansAdresse > 1 ? 's' : ''} à compléter</Text></View> : null}
        </PatrimoineImageCard>

        {/* Actions du client sur une seule ligne défilante (téléphone) : les
            sites restent visibles sans faire défiler une pile de boutons. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingRight: 8 }} style={{ marginBottom: 16, marginHorizontal: -2 }}>
          {[
            { key: 'pilotage', label: 'Pilotage', icon: 'grid', primary: true, disabled: !sites.length, onPress: () => navigation.navigate('ClientPilotage', { clientId, nomClient }) },
            { key: 'carte', label: 'Carte', icon: 'map', disabled: !sites.length, onPress: () => navigation.navigate('ClientMap', { clientId, nomClient }) },
            { key: 'groupes', label: 'Groupes', icon: 'groups', disabled: !sites.length, onPress: () => setGroupesVisible(true) },
            { key: 'documents', label: 'Documents', icon: 'document', disabled: !sites.length, onPress: () => navigation.navigate('ClientDocuments', { clientId, nomClient }) },
            { key: 'envoyer', label: envoiEnCours ? `${envoiEnCours.rang}/${envoiEnCours.total}` : aEnvoyer ? `Envoyer · ${aEnvoyer}` : 'Envoyer', icon: 'cloud-sync', disabled: !!envoiEnCours, onPress: demanderEnvoiTout },
            { key: 'tournee', label: 'Itinéraire', icon: 'check', disabled: !sites.length, onPress: () => setTourneeVisible(true) },
          ].map((a) => <TouchableOpacity key={a.key} accessibilityRole="button" accessibilityLabel={a.label} disabled={a.disabled} onPress={a.onPress} activeOpacity={0.85} style={[clientActionTile, a.primary && clientActionTilePrimary, a.disabled && { opacity: 0.45 }]}>
            {a.primary ? <ButtonGlow radius={18} /> : null}
            <CvcIcon name={a.icon} size={21} color={a.primary ? COLORS.white : COLORS.orangeDark} />
            <Text numberOfLines={1} style={{ marginTop: 6, fontSize: 11.5, fontFamily: FONTS.bodyBold, color: a.primary ? COLORS.white : COLORS.ink }}>{a.label}</Text>
          </TouchableOpacity>)}
        </ScrollView>

        {suiviEnvoiVisible && (envoiVolume || envoiEnCours) ? <View
          accessibilityLiveRegion="polite"
          style={{marginHorizontal:2,marginBottom:13,padding:13,borderRadius:16,
            borderWidth:1,borderColor:'rgba(22,21,15,0.09)',backgroundColor:COLORS.orangeLight}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
            <Text style={{color:COLORS.ink,fontFamily:FONTS.bold,fontSize:13}}>Synchronisation Intranet · données</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Masquer le suivi de l'envoi"
              onPress={()=>{ setSuiviEnvoiVisible(false); setSuiviEnvoiIds([]); }}
              style={{paddingVertical:4,paddingHorizontal:8}}>
              <CvcIcon name="close" size={17} color={COLORS.inkSoft} />
            </TouchableOpacity>
          </View>
          <Text style={{color:COLORS.orangeDark,fontFamily:FONTS.black,fontSize:13,marginTop:7}}>
            {formatTransferBytes(envoiVolume?.confirmedBytes || 0)} / {formatTransferBytes(envoiVolume?.totalBytes || 0)} confirmés
          </Text>
          <View style={{height:7,backgroundColor:'rgba(22,21,15,0.12)',borderRadius:10,overflow:'hidden',marginTop:9}}>
            <View style={{height:'100%',borderRadius:10,backgroundColor:COLORS.orange,
              width:`${envoiVolume?.pourcentage || 0}%`}} />
          </View>
          <Text style={{fontSize:11.5,color:COLORS.inkSoft,marginTop:8,lineHeight:17}}>
            {envoiVolume ? `${envoiVolume.pourcentage}% · ${envoiVolume.visitsSynced}/${envoiVolume.visitsTotal} visites · ${envoiVolume.photosSynced}/${envoiVolume.photosTotal} photos confirmées`
              : 'Calcul du volume des visites et photos…'}
            {envoiVolume?.incompleteEstimate ? ' · Taille de certains fichiers inconnue' : ''}
            {envoiVolume?.visitsFailed || envoiVolume?.photosFailed ? ` · ${(envoiVolume.visitsFailed||0)+(envoiVolume.photosFailed||0)} erreur(s)` : ''}
          </Text>
        </View> : null}

        {tourneeRows.length ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Filtrer les sites à faire" onPress={() => setFiltreAFaire((v) => !v)} activeOpacity={0.8}
          style={{ marginBottom: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: filtreAFaire ? COLORS.orange : 'rgba(22,21,15,0.1)', backgroundColor: filtreAFaire ? COLORS.orangeLight : 'rgba(255,255,255,0.72)' }}>
          <Text style={{ fontSize: 13.5, fontFamily: FONTS.bold, color: COLORS.ink }}>Itinéraire · {bilanSites.total ? `${bilanSites.faits}/${bilanSites.total} site${bilanSites.total > 1 ? 's' : ''} faits` : null}{bilanSites.total && bilanLocaux.total ? ' · ' : ''}{bilanLocaux.total ? `${bilanLocaux.faits}/${bilanLocaux.total} local${bilanLocaux.total > 1 ? 'aux' : ''} faits` : null}</Text>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(22,21,15,0.08)', marginTop: 8, overflow: 'hidden' }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: COLORS.green, width: `${Math.round(100 * (bilanSites.faits + bilanLocaux.faits) / Math.max(1, bilanSites.total + bilanLocaux.total))}%` }} />
          </View>
          <Text style={{ marginTop: 6, fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft }}>{filtreAFaire ? 'Seuls les sites restant à faire sont affichés · toucher pour tout voir' : `${bilanSites.restants + bilanLocaux.restants} restant${bilanSites.restants + bilanLocaux.restants > 1 ? 's' : ''} · toucher pour n’afficher que ceux à faire`}</Text>
        </TouchableOpacity> : null}

        <View style={[styles.sectionHeaderRow, { marginTop: 0 }]}>
          <Text style={styles.sectionLabel}>Sites · {sitesFiltres.length}/{sites.length}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter un site" onPress={() => Alert.alert('Ajouter un site', 'Site local : créé sur cet appareil. Site Intranet : créé et relié à l’Intranet METRA.', [
            { text: 'Site local', onPress: () => setModalVisible(true) },
            { text: 'Site Intranet', onPress: () => setIntranetSiteVisible(true) },
            { text: 'Annuler', style: 'cancel' },
          ])} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: 'rgba(242,100,38,0.1)', borderWidth: 1, borderColor: 'rgba(242,100,38,0.3)' }}>
            <CvcIcon name="plus-plain" size={14} color={COLORS.orangeDark} strokeWidth={2.6} /><Text style={{ fontSize: 12.5, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark }}>Site</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={[styles.input, { marginTop: 8, marginBottom: 8 }]}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un site, une adresse, un lot…"
          autoCorrect={false}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 7, paddingRight: 8 }} style={{ marginTop: 1, marginBottom: 12 }}>
          {SITE_SORT_OPTIONS.map((option) => {
            const active = sortMode === option.id;
            return <TouchableOpacity key={option.id} onPress={() => changerTri(option.id)} style={{ minHeight: 36, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: active ? COLORS.orange : 'rgba(22,21,15,0.1)', backgroundColor: active ? COLORS.orange : 'rgba(255,255,255,0.72)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 12, fontFamily: FONTS.bodyBold, color: active ? COLORS.white : COLORS.inkSoft }}>{option.label}</Text></TouchableOpacity>;
          })}
        </ScrollView>
      </View>}
      renderItem={({ item }) => <TouchableOpacity style={[styles.card, { flexDirection: 'column', alignItems: 'stretch', gap: 9, minHeight: 110 }]} activeOpacity={0.7}
        onPressIn={() => prewarmSiteLocals(item.id).catch(() => {})} onPress={() => ouvrirSite(item)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minWidth: 0 }}>
          {item.image_uri ? <PatrimoineThumbnail uri={item.image_uri} size={52} radius={12} style={{ marginRight: 0 }} /> :
            <View style={{ width: 52, height: 52, borderRadius: 13, flexShrink: 0, borderWidth: 1,
              borderColor: 'rgba(242,100,38,0.18)', backgroundColor: COLORS.orangeLight,
              alignItems: 'center', justifyContent: 'center' }}>
              <CvcIcon name="building" size={23} color={COLORS.orangeDark}/>
            </View>}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} ellipsizeMode="tail" style={[styles.cardTitle, { lineHeight: 20 }]}>{item.nom_site}</Text>
            {siteGroupLabel(item.id, groupMap) ? <Text numberOfLines={1} style={{ color: COLORS.primary, fontSize: 10.5, fontFamily: FONTS.bold, marginTop: 3 }}>{siteGroupLabel(item.id, groupMap)}</Text> : null}
            {item.adresse ? <Text numberOfLines={2} ellipsizeMode="tail" style={styles.cardSub}>{item.adresse}</Text>
              : <Text numberOfLines={1} style={{ color: '#A26A00', fontSize: 12, marginTop: 3 }}>Adresse à renseigner</Text>}
            {item.localisation_note ? <Text numberOfLines={1} style={{ color: COLORS.muted, fontSize: 11, marginTop: 4 }}>{item.localisation_note}</Text> : null}
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Plus d’options" onPress={(e) => { e?.stopPropagation?.(); ouvrirMenuSite(e, item); }}
            style={{ width: 42, minHeight: 44, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <CvcIcon name="more" size={22} color={COLORS.inkSoft} strokeWidth={2.1} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Synchroniser le site '+item.nom_site} disabled={Boolean(syncSiteId)||Boolean(envoiEnCours)}
          onPress={e=>{e?.stopPropagation?.();lancerPublicationSite(item);}}
          style={{minHeight:36,flexDirection:'row',alignItems:'center',justifyContent:'center',borderRadius:14,borderWidth:1,borderColor:'rgba(242,100,38,0.25)',paddingHorizontal:12,backgroundColor:COLORS.orangeLight}}>
          <CvcIcon name="cloud-sync" size={15} color={COLORS.orangeDark}/>
          <Text style={{fontFamily:FONTS.bodyBold,color:COLORS.orangeDark,fontSize:11,marginLeft:6}}>{syncSiteId===item.id?'Synchronisation…':'Synchroniser site + locaux + visites'}</Text>
        </TouchableOpacity>
        {siteIntranet[String(item.id)]?.remote_site_id?<Text style={{color:COLORS.green,fontFamily:FONTS.bodyBold,fontSize:10.5}}>Intranet · site n°{siteIntranet[String(item.id)].remote_site_id}</Text>:null}
        {/* Actions sous le nom : ne compressent jamais la zone centrale. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
          {(() => {
            const cible = tourneeIndex.sites.get(item.id);
            const locaux = tourneeRows.filter((r) => r.site_id === item.id && r.installation_id);
            if (!cible && !locaux.length) return null;
            const fait = cible ? Number(cible.fait) === 1 : locaux.every((r) => Number(r.fait) === 1);
            const detail = locaux.length ? ` · ${locaux.filter((r) => Number(r.fait) === 1).length}/${locaux.length} locaux` : '';
            return <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: fait ? COLORS.greenBg : COLORS.orangeLight }}>
              <Text numberOfLines={1} style={{ fontSize: 11, fontFamily: FONTS.bodyBold, color: fait ? COLORS.green : COLORS.orangeDark }}>{fait ? 'Fait' : 'À faire'}{detail}</Text>
            </View>;
          })()}
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Voir les locaux de ${item.nom_site}`}
            onPress={(e) => { e?.stopPropagation?.(); ouvrirStructure(e, item); }}
            style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, borderRadius: 18,
              borderWidth: 1, borderColor: 'rgba(242,100,38,0.3)', backgroundColor: 'rgba(242,100,38,0.1)' }}>
            <CvcIcon name="local" size={14} color={COLORS.orangeDark} />
            <Text style={{ color: COLORS.orangeDark, fontSize: 11.5, fontFamily: FONTS.bodyBold }}>Locaux</Text>
          </TouchableOpacity>
          <View style={[styles.badge, item.statut === 'Actif' ? styles.badgeActif : styles.badgeInactif,
            { minHeight: 36, justifyContent: 'center' }]}>
            <Text style={[styles.badgeText, item.statut === 'Actif' ? styles.badgeTextActif : styles.badgeTextInactif]}>{item.statut || 'Actif'}</Text>
          </View>
        </View>
      </TouchableOpacity>}
      ListEmptyComponent={<View style={styles.empty}><EmptyIcon name="building" /><Text style={styles.emptyText}>Aucun site pour ce client.</Text></View>}
    />

    <Modal visible={modalVisible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={styles.modalSheet}><Text style={styles.modalTitle}>Nouveau site local</Text><Text style={{ color: COLORS.muted, fontSize: 11.5, marginBottom: 10 }}>Ce bouton crée uniquement un site dans la base locale METRA. Utilise « Site Intranet » pour créer aussi la structure serveur.</Text><TextInput style={styles.input} placeholder="Nom du site" value={nouveauNom} onChangeText={setNouveauNom}/><View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><TextInput style={[styles.input, { width: 84 }]} placeholder="N°" value={nouvelleAdresse.numero} keyboardType="numbers-and-punctuation" onChangeText={(v) => patchNouvelleAdresse({ numero: v })}/><TextInput style={[styles.input, { flex: 1 }]} placeholder="Rue / avenue / voie" value={nouvelleAdresse.voie} onChangeText={(v) => patchNouvelleAdresse({ voie: v })}/></View><TextInput style={[styles.input, { marginTop: 8 }]} placeholder="Complément : bâtiment, entrée…" value={nouvelleAdresse.complement} onChangeText={(v) => patchNouvelleAdresse({ complement: v })}/><View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><TextInput style={[styles.input, { width: 120 }]} placeholder="Code postal" value={nouvelleAdresse.codePostal} keyboardType="number-pad" maxLength={5} onChangeText={(v) => patchNouvelleAdresse({ codePostal: v.replace(/\D/g, '').slice(0, 5) })}/><TextInput style={[styles.input, { flex: 1 }]} placeholder="Ville" value={nouvelleAdresse.ville} onChangeText={(v) => patchNouvelleAdresse({ ville: v })}/></View><View style={styles.modalActions}><TouchableOpacity style={styles.btnSecondary} onPress={() => setModalVisible(false)}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity><TouchableOpacity style={styles.btnPrimary} onPress={ajouterSiteFn}><ButtonGlow /><Text style={styles.btnPrimaryText}>Créer</Text></TouchableOpacity></View></View></View></Modal>

    <ClientTourneeModal visible={tourneeVisible} clientId={clientId} sites={sites} onClose={() => setTourneeVisible(false)} onChanged={chargerTournee} />

    <Modal visible={!!bilanDetailEnvoi} transparent animationType="slide"
      onRequestClose={()=>setBilanDetailEnvoi(null)}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet,{width:'100%',maxHeight:'92%'}]}>
          <Text style={styles.modalTitle}>{bilanDetailEnvoi?.title||'Bilan Intranet'}</Text>
          <ScrollView style={{flexGrow:0,flexShrink:1,marginVertical:12}}
            contentContainerStyle={{paddingBottom:12}}>
            <Text selectable style={{fontSize:12,color:COLORS.ink,lineHeight:19}}>
              {bilanDetailEnvoi?.detail||''}
            </Text>
          </ScrollView>
          <View style={{flexDirection:'row',gap:10}}>
            <TouchableOpacity accessibilityRole="button" style={[styles.btnSecondary,{flex:1}]}
              onPress={()=>setBilanDetailEnvoi(null)}>
              <Text style={styles.btnSecondaryText}>Fermer</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={[styles.btnPrimary,{flex:1.3}]}
              onPress={()=>Share.share({message:`METRA — ${bilanDetailEnvoi?.title||'Bilan'}\n\n${bilanDetailEnvoi?.detail||''}`}).catch(()=>{})}>
              <Text style={styles.btnPrimaryText}>Partager le bilan complet</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>

    <ClientVisitSendPicker visible={selectionEnvoiVisible} visits={candidatsEnvoi}
      clientName={nomClient} busy={Boolean(envoiEnCours)} progress={envoiEnCours} volume={envoiVolume}
      binding={rattachementVisite ? {
        visit: rattachementVisite.visite, loading: rattachementVisite.loading, options: rattachementVisite.options
      } : null}
      onBind={ouvrirRattachementVisite} onResolveLocal={confirmerRattachementVisite}
      onBackFromBinding={()=>setRattachementVisite(null)}
      onCancel={() => { if (!envoiEnCours) setSelectionEnvoiVisible(false); }}
      onSend={envoyerTout} />
    <IntranetSiteCreationModal visible={intranetSiteVisible} clientId={clientId}
      existingSite={publishSite}
      onClose={() => {setIntranetSiteVisible(false);setPublishSite(null);}}
      onCreated={async result=>{await charger();if(publishSite&&result?.localSiteId)await syncSite({...publishSite,id:result.localSiteId});}} />

    <Modal visible={!!renameSite} transparent animationType="fade" onRequestClose={() => setRenameSite(null)}><View style={styles.modalOverlay}><View style={styles.modalSheet}><Text style={styles.modalTitle}>Renommer le site</Text><TextInput autoFocus style={styles.input} value={renameValue} onChangeText={setRenameValue} selectTextOnFocus/><View style={styles.modalActions}><TouchableOpacity style={styles.btnSecondary} onPress={() => setRenameSite(null)}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity><TouchableOpacity style={styles.btnPrimary} onPress={enregistrerRenommage}><ButtonGlow /><Text style={styles.btnPrimaryText}>Enregistrer</Text></TouchableOpacity></View></View></View></Modal>

    <SiteGroupsManager visible={groupesVisible} clientId={clientId} sites={sites} onClose={() => { setGroupesVisible(false); charger().catch(() => {}); }} onChanged={charger}/>
    <SiteRadialActionMenu menu={radialMenu} onClose={() => setRadialMenu(null)} onAction={actionMenuSite}/>
  </View>;
}

export { ClientSitesScreen };
