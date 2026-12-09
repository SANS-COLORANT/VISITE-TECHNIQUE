/** Écran d'un site : visites, équipements, remarques + localisation par adresse. */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, Modal, TextInput, Alert, Linking, ScrollView, InteractionManager, Keyboard } from 'react-native';
import { COLORS, styles, FONTS } from './styles.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { IconOrb } from './premiumChrome.js';
import { PhotoReferenceAccess } from './PhotoReferenceAccess.js';
import { creerVisiteProduction } from './visitCreationDb.js';
import { getVisite } from './db.js';
import { preferredRemarCompleteId } from './remarVisitSelection.js';
import { supprimerVisiteComplete } from './entityManagementDb.js';
import { modifierSiteRapide } from './siteBulkDb.js';
import { listerTramesDisponibles, obtenirTrame, tramePourNouvelleVisite, DEFAULT_TRAME_ID } from './trameRegistry.js';
import { mapRemoteTrameToLocal } from './apiVisitPreparationDb.js';
import { getCachedStructureReferential, syncStructureReferential } from './intranetStructureDb.js';
import { SiteOverviewPanel } from './SiteOverviewPanel.js';
import { exporterVisitesExcelEnLot } from './batchExcel.js';
import { IntranetVisitSyncControl } from './IntranetVisitSync.js';
import { readVisitSyncState, restaurerDerniereSynchronisationVisite } from './intranetVisitOutboxDb.js';
import { flushVisitAutosavesStrict } from './durableAutosave.js';
import { invalidateVisitEditorCaches } from './visitEditorCache.js';
import { getNavigationScrollOffset, getNavigationState, hydrateNavigationState, setNavigationScrollOffset, setNavigationState } from './navigationMemory.js';
import { peekLocalVisits, prewarmLocalVisits, invalidateLocalVisits, needsPrewarmRefresh } from './navigationPrewarm.js';
import { forgetVisitRuntime, markVisitHot, markVisitWarm } from './visitRuntimeCache.js';
import { prewarmVisit } from './visitPrewarm.js';
import { ButtonGlow } from './ButtonGlow.js';

const STATUT_LABELS = { en_cours: 'En cours', terminee: 'Terminée', a_completer: 'À compléter', exportee: 'Exportée' };
const SITE_TABS = [
  { id: 'visites', label: 'Visites' },
  { id: 'equipements', label: 'Équipements' },
  { id: 'remarques', label: 'Remarques' },
];

function decomposerAdresse(adresseComplete) {
  const lignes = String(adresseComplete || '').split(/\r?\n/).map((v) => v.trim()).filter(Boolean);
  if (lignes.length >= 3) return { rue: lignes[0], ville: lignes[1], codePostal: lignes[2] };
  if (lignes.length === 2) {
    const cpVille = lignes[1].match(/^(\d{5})\s+(.+)$/);
    if (cpVille) return { rue: lignes[0], ville: cpVille[2], codePostal: cpVille[1] };
    return { rue: lignes[0], ville: lignes[1], codePostal: '' };
  }
  return { rue: lignes[0] || '', ville: '', codePostal: '' };
}

function composerAdresse(rue, ville, codePostal) {
  return [String(rue || '').trim(), String(ville || '').trim(), String(codePostal || '').trim()].filter(Boolean).join('\n');
}

const siteHeaderPill = { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: 'rgba(242,100,38,0.1)', borderWidth: 1, borderColor: 'rgba(242,100,38,0.3)' };
const siteHeaderPillText = { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark };
const siteHeaderIconBtn = { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,100,38,0.1)' };

// One request to open « Nouvelle visite » is honoured once. The custom stack
// remounts this screen with the same params object when the technician comes
// back from the visit; without this the creation sheet would reopen.
const ouverturesNouvelleVisite = new WeakSet();

function SiteVisitesScreen({ route, navigation }) {
  const params = route?.params || {};
  const { siteId, nomSite } = params;
  const installationId = params.installationId ? String(params.installationId) : null;
  const legacyOnly = params.legacyOnly === true;
  const apiRemoteLocalId = params.apiRemoteLocalId ? String(params.apiRemoteLocalId) : null;
  const apiRemoteClientId = params.apiRemoteClientId ? String(params.apiRemoteClientId) : null;
  const apiRemoteLocalDesignation = params.apiRemoteLocalDesignation || null;
  const nomLocal = params.nomLocal || apiRemoteLocalDesignation || null;
  const apiRemoteTrame = apiRemoteLocalId ? { id: params.apiRemoteTrameId || null, nom: params.apiRemoteTrameNom || null } : null;
  const apiSuggestedTrameId = mapRemoteTrameToLocal(apiRemoteTrame);
  const initialBundle = peekLocalVisits(siteId, installationId, legacyOnly);
  const [visites, setVisites] = useState(() => initialBundle?.visits || []);
  const [site, setSite] = useState(() => initialBundle?.site || null);
  const scrollKey = `site-visits:${String(siteId || '')}:${String(installationId || (legacyOnly ? 'legacy' : 'site'))}`;
  const [siteTab, setSiteTab] = useState(() => getNavigationState(scrollKey)?.siteTab || 'visites');
  const [choixModeVisible, setChoixModeVisible] = useState(false);
  const [trameChoisie, setTrameChoisie] = useState(() => apiRemoteLocalId ? apiSuggestedTrameId : DEFAULT_TRAME_ID);
  const [creationEnCours, setCreationEnCours] = useState(false);
  const creationLockRef = useRef(false);
  const [remoteTrames, setRemoteTrames] = useState([]);
  const [remoteTrameChoisie, setRemoteTrameChoisie] = useState(() => apiRemoteTrame?.id ? String(apiRemoteTrame.id) : null);
  const [referentielEnCours, setReferentielEnCours] = useState(false);
  const [gpsVisible, setGpsVisible] = useState(false);
  const [adresseRue, setAdresseRue] = useState('');
  const [ville, setVille] = useState('');
  const [codePostal, setCodePostal] = useState('');
  const [note, setNote] = useState('');
  const [localisationEnCours, setLocalisationEnCours] = useState(false);
  const [selectionExport, setSelectionExport] = useState(false);
  const [visitesSelectionnees, setVisitesSelectionnees] = useState(() => new Set());
  const [exportLotEnCours, setExportLotEnCours] = useState(false);
  const [restaurationEnCours, setRestaurationEnCours] = useState(null);
  const restorationContextRef = useRef(null);
  if (!restorationContextRef.current || restorationContextRef.current.key !== scrollKey) {
    if (restorationContextRef.current) restorationContextRef.current.active = false;
    restorationContextRef.current = { key: scrollKey, active: true, busy: false };
  }
  useEffect(() => {
    const context = restorationContextRef.current;
    context.active = true;
    return () => { context.active = false; };
  }, [scrollKey]);
  const [intranetClientImported, setIntranetClientImported] = useState(() => Boolean(initialBundle?.intranetClientImported));
  const manualRemoteChoice = useRef(false);
  // Set once the technician opens « Nouvelle visite » by hand: a late automatic
  // opening then never reopens the sheet nor replaces the trame they chose.
  const ouvertureManuelleRef = useRef(false);
  const listRef = useRef(null);
  const tramesDisponibles = listerTramesDisponibles();
  const remoteTramesCompatibles = remoteTrames.filter((t) => mapRemoteTrameToLocal(t) === trameChoisie);

  const construirePreview = useCallback((visite = {}) => ({
    ...visite,
    id: visite.id,
    site_id: visite.site_id || siteId,
    nom_site: visite.nom_site || nomSite || site?.nom_site || '',
    nom_client: visite.nom_client || params.nomClient || '',
    nom_installation: visite.nom_installation || nomLocal || '',
  }), [siteId, nomSite, nomLocal, params.nomClient, site?.nom_site]);

  const prechaufferVisite = useCallback(async (visiteOuId, force = false) => {
    const id = typeof visiteOuId === 'string' ? visiteOuId : visiteOuId?.id;
    if (!id) return null;
    const base = construirePreview(typeof visiteOuId === 'object' ? visiteOuId : { id });
    const visite = await prewarmVisit(id, { force, preview: base });
    return construirePreview(visite || base);
  }, [construirePreview]);

  const charger = useCallback(async ({ reusePrewarm = false } = {}) => {
    const force = !reusePrewarm || needsPrewarmRefresh(peekLocalVisits(siteId, installationId, legacyOnly));
    const bundle = await prewarmLocalVisits({ siteId, installationId, legacyOnly, force });
    const v = bundle?.visits || [];
    const s = bundle?.site || null;
    setVisites(v);
    setSite(s);
    setIntranetClientImported(Boolean(bundle?.intranetClientImported));
    for (const visite of v.slice(0, 12)) {
      markVisitWarm(visite.id, { preview: construirePreview(visite) });
    }
    if (s) {
      const morceaux = decomposerAdresse(s.adresse || '');
      setAdresseRue(morceaux.rue);
      setVille(morceaux.ville);
      setCodePostal(morceaux.codePostal);
      setNote(s.localisation_note || '');
    }
    return bundle;
  }, [siteId, installationId, legacyOnly, construirePreview]);

  useEffect(() => { charger({ reusePrewarm: true }).catch((e) => console.warn('Actualisation visites impossible', e)); }, [charger]);

  const restaurerVisite = async (item, expectedEnvoiId) => {
    const context = restorationContextRef.current;
    const current = () => context.active && restorationContextRef.current === context;
    if (!current() || context.busy) return;
    context.busy = true;
    setRestaurationEnCours(item.id);
    Keyboard.dismiss();
    try {
      await flushVisitAutosavesStrict(item.id);
      if (!current()) return;
      const state = await readVisitSyncState(item.id);
      if (!current()) return;
      if (!state.canRestore) throw new Error(state.restoreReason || 'Aucune version envoyée restaurable n’est disponible pour cette visite.');
      if (state.baselineEnvoiId !== expectedEnvoiId) throw new Error('Une nouvelle synchronisation a eu lieu. Rouvre les options de la visite avant de confirmer.');
      await restaurerDerniereSynchronisationVisite(item.id, { expectedEnvoiId });
      invalidateVisitEditorCaches(item.id, { siteId: item.site_id || siteId, installationId: item.installation_id || installationId });
      if (current()) {
        await charger();
        if (current()) Alert.alert('Modifications annulées', 'La visite a retrouvé sa dernière version envoyée sur l’Intranet.');
      }
    } catch (error) {
      if (current()) Alert.alert('Modifications conservées', String(error?.message || error));
    } finally {
      context.busy = false;
      if (current()) setRestaurationEnCours(null);
    }
  };

  const ouvrirOptionsVisite = async (item) => {
    const context = restorationContextRef.current;
    const current = () => context.active && restorationContextRef.current === context;
    if (context.busy) return;
    context.busy = true;
    try {
      const state = await readVisitSyncState(item.id);
      if (!current()) return;
      const actions = [];
      if (state.baselineEnvoiId || state.row?.status === 'synced') actions.push({
        text: 'Annuler les modifications depuis la dernière synchronisation',
        onPress: () => {
          if (!current()) return;
          if (!state.canRestore) {
            Alert.alert('Annulation indisponible', state.restoreReason || 'La dernière version envoyée ne dispose pas d’une sauvegarde locale restaurable.');
            return;
          }
          const date = String(state.baselineSyncedAt || '').replace(' ', 'T');
          const instant = new Date(date && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(date) ? `${date}Z` : date);
          const quand = Number.isFinite(instant.getTime()) ? ` du ${instant.toLocaleString('fr-FR')}` : '';
          Alert.alert('Annuler les modifications locales ?',
            `La visite retrouvera sa dernière version envoyée sur l’Intranet${quand}. Les modifications effectuées depuis cette synchronisation seront retirées.`, [
              { text: 'Conserver les modifications', style: 'cancel' },
              { text: 'Restaurer la version envoyée', style: 'destructive', onPress: () => {
                if (current()) restaurerVisite(item, state.baselineEnvoiId);
              } },
            ]);
        },
      });
      actions.push({ text: 'Supprimer la visite…', style: 'destructive', onPress: () => { if (current()) confirmerSuppressionVisite(item); } });
      actions.push({ text: 'Annuler', style: 'cancel' });
      Alert.alert(`Visite du ${item.date_visite || 'jour'}`, undefined, actions);
    } catch (error) {
      if (current()) Alert.alert('Options indisponibles', String(error?.message || error));
    } finally { context.busy = false; }
  };
  // Au retour d'une visite, relire SQLite : la date officielle et l'ordre
  // ont pu changer pendant l'édition, et le premier aperçu ne suffit plus.
  useEffect(() => {
    if (typeof navigation?.addListener !== 'function') return undefined;
    const unsubscribe = navigation.addListener('focus', () => {
      charger({ reusePrewarm: false }).catch((e) => console.warn('Actualisation visites impossible', e));
    });
    return () => unsubscribe?.();
  }, [navigation, charger]);

  useEffect(() => {
    let alive = true;
    hydrateNavigationState(scrollKey).then((state) => {
      if (!alive || !state) return;
      if (SITE_TABS.some((tab) => tab.id === state.siteTab)) setSiteTab(state.siteTab);
      const offset = Number(state.scrollY || 0);
      if (offset) setTimeout(() => listRef.current?.scrollToOffset({ offset, animated: false }), 40);
    }).catch(() => {});
    return () => { alive = false; };
  }, [scrollKey]);

  useEffect(() => {
    if (!visites.length) return undefined;
    const task = InteractionManager.runAfterInteractions(() => {
      for (const visite of visites.slice(0, 3)) {
        prechaufferVisite(visite).catch(() => {});
      }
    });
    return () => task?.cancel?.();
  }, [visites, prechaufferVisite]);

  // Browsing a local must not create or refresh a persisted visit. Intranet
  // history is imported by an explicit site import or confirmed visit creation.
  useEffect(() => {
    if (siteTab !== 'visites') return undefined;
    const offset = getNavigationScrollOffset(scrollKey);
    if (!offset || !visites.length) return undefined;
    const timer = setTimeout(() => listRef.current?.scrollToOffset({ offset, animated: false }), 40);
    return () => clearTimeout(timer);
  }, [scrollKey, visites.length, siteTab]);
  useEffect(() => {
    if (!choixModeVisible || !apiRemoteLocalId || !apiRemoteClientId) return;
    let alive = true;
    setReferentielEnCours(true);
    (async () => {
      const reference = await getCachedStructureReferential(apiRemoteClientId)
        || await syncStructureReferential(apiRemoteClientId);
      if (!alive) return;
      const choices = Array.isArray(reference?.trames) ? reference.trames.filter((t) => /^\d+$/.test(String(t?.id ?? '')) && Number(t.id) > 0) : [];
      setRemoteTrames(choices);
      setRemoteTrameChoisie((previous) => {
        // Opening REMAR selects the published COMPLETE Symfony template first.
        // An explicit human choice always wins afterwards.
        if (trameChoisie === 'remar_v1' && !manualRemoteChoice.current)
          return preferredRemarCompleteId(choices);
        if (choices.some((t) => String(t.id) === previous && mapRemoteTrameToLocal(t) === trameChoisie)) return previous;
        if (choices.some((t) => String(t.id) === String(apiRemoteTrame?.id) && mapRemoteTrameToLocal(t) === trameChoisie)) return String(apiRemoteTrame.id);
        const matching = choices.filter((t) => mapRemoteTrameToLocal(t) === trameChoisie);
        return matching.length === 1 ? String(matching[0].id) : null;
      });
    })().catch((error) => { if (alive) Alert.alert('Référentiel Intranet indisponible', String(error?.message || error)); })
      .finally(() => { if (alive) setReferentielEnCours(false); });
    return () => { alive = false; };
  }, [choixModeVisible, apiRemoteLocalId, apiRemoteClientId]);

  useEffect(() => {
    if (!params.openNewVisit || legacyOnly || ouverturesNouvelleVisite.has(params)) return undefined;
    if (!apiRemoteLocalId) {
      if (!installationId) return undefined;
      ouverturesNouvelleVisite.add(params);
      let alive = true;
      prewarmLocalVisits({ siteId, installationId, force: needsPrewarmRefresh(peekLocalVisits(siteId, installationId, false)) })
        .catch(() => null)
        .then((bundle) => {
          if (!alive || ouvertureManuelleRef.current || creationLockRef.current) return;
          const derniereTrame = bundle?.visits?.[0]?.trame_id;
          setTrameChoisie(tramePourNouvelleVisite(derniereTrame || DEFAULT_TRAME_ID)?.id || DEFAULT_TRAME_ID);
          setChoixModeVisible(true);
        });
      return () => { alive = false; };
    }
    ouverturesNouvelleVisite.add(params);
    manualRemoteChoice.current = false;
    setTrameChoisie(apiSuggestedTrameId);
    setRemoteTrameChoisie(apiSuggestedTrameId === 'remar_v1'
      ? preferredRemarCompleteId(remoteTrames)
      : (apiRemoteTrame?.id ? String(apiRemoteTrame.id) : null));
    setChoixModeVisible(true);
    return undefined;
  }, [params, legacyOnly, siteId, installationId, apiRemoteLocalId, apiSuggestedTrameId]);

  const ouvrirNouvelleVisite = () => {
    if (legacyOnly) return;
    ouvertureManuelleRef.current = true;
    if (!installationId && !apiRemoteLocalId) {
      Alert.alert('Local requis', 'Choisis d’abord un local depuis la fiche du site avant de créer une visite.');
      return;
    }
    if (apiRemoteLocalId) {
      manualRemoteChoice.current = false;
      setTrameChoisie(apiSuggestedTrameId);
      setRemoteTrameChoisie(apiSuggestedTrameId === 'remar_v1'
        ? preferredRemarCompleteId(remoteTrames)
        : (apiRemoteTrame?.id ? String(apiRemoteTrame.id) : null));
    } else {
      const derniereTrame = visites[0]?.trame_id;
      setTrameChoisie(tramePourNouvelleVisite(derniereTrame || DEFAULT_TRAME_ID)?.id || DEFAULT_TRAME_ID);
    }
    setChoixModeVisible(true);
  };

  const nouvelleVisite = async (mode) => {
    if (creationEnCours || creationLockRef.current || legacyOnly) return;
    if (apiRemoteLocalId && mode === 'express') return;
    if (mode === 'express' && visites.length === 0) return;
    if (apiRemoteLocalId && !trameChoisie) {
      Alert.alert('Trame à choisir', `La trame « ${apiRemoteTrame?.nom || 'Intranet'} » n’a pas de correspondance automatique sûre dans METRA. Choisis la trame à utiliser pour cette visite.`);
      return;
    }
    const trameId = mode === 'express'
      ? (visites[0]?.trame_id || trameChoisie || DEFAULT_TRAME_ID)
      : (trameChoisie || DEFAULT_TRAME_ID);
    if (apiRemoteLocalId && (referentielEnCours || !remoteTrameChoisie ||
      !remoteTrames.some((t) => String(t.id) === remoteTrameChoisie && mapRemoteTrameToLocal(t) === trameId))) {
      Alert.alert('Trame Intranet à sélectionner', 'Choisis une trame Symfony compatible dans le référentiel du client avant de créer cette visite.');
      return;
    }
    creationLockRef.current = true;
    setCreationEnCours(true);
    try {
      const visiteId = await creerVisiteProduction({ siteId, mode, trameId, apiRemoteLocalId, apiRemoteClientId,
        apiRemoteTrameId: apiRemoteLocalId ? remoteTrameChoisie : null, installationId });
      // The creation service has finished its durable prefill/snapshot before
      // returning. Do one minimal real visit read, not an unconditional forced
      // reread of every field, control and network before the first screen.
      // A transient read failure after the INSERT must not report a creation
      // failure: retrying that click could otherwise produce a second visit.
      const visite = await getVisite(visiteId).catch((error) => {
        console.warn('Lecture de la visite créée différée', error);
        return null;
      });
      const visitePreview = construirePreview(visite || {
        id: visiteId, site_id: siteId, installation_id: installationId,
        api_remote_local_id: apiRemoteLocalId, trame_id: trameId,
        mode_visite: mode, statut: 'en_cours', progression_pct: 0,
      });
      markVisitHot(visiteId, { preview: visitePreview });
      invalidateLocalVisits(siteId, installationId, legacyOnly);
      invalidateLocalVisits(siteId, null, false);
      setChoixModeVisible(false);
      navigation.navigate('Visite', { visiteId, visitePreview });
      // Existing prewarm still prepares secondary data, off the critical path.
      // A failed warmup is recoverable through normal screen SQLite loaders.
      void prechaufferVisite(visiteId, false).catch((error) =>
        console.warn('Préchauffage secondaire non bloquant', error)
      );
    } catch (e) {
      Alert.alert('Création impossible', String(e?.message || e));
    } finally {
      creationLockRef.current = false;
      setCreationEnCours(false);
    }
  };

  const confirmerSuppressionVisite = (visite) => {
    Alert.alert(
      'Supprimer cette visite ?',
      `La visite du ${visite.date_visite || 'date non renseignée'} et toutes ses photos, réserves, relevés et observations propres seront définitivement supprimées.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: async () => {
          try { await supprimerVisiteComplete(visite.id); forgetVisitRuntime(visite.id); await charger(); }
          catch (e) { Alert.alert('Suppression impossible', String(e.message || e)); }
        } },
      ]
    );
  };

  const basculerSelection = useCallback((id) => {
    setVisitesSelectionnees((actuelles) => {
      const next = new Set(actuelles);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const ouvrirSelectionExport = () => {
    setVisitesSelectionnees(new Set());
    setSelectionExport(true);
  };

  const annulerSelectionExport = () => {
    if (exportLotEnCours) return;
    setSelectionExport(false);
    setVisitesSelectionnees(new Set());
  };

  const toutSelectionner = () => {
    setVisitesSelectionnees((actuelles) => actuelles.size === visites.length ? new Set() : new Set(visites.map((v) => v.id)));
  };

  const exporterSelection = async () => {
    if (!visitesSelectionnees.size || exportLotEnCours) return;
    setExportLotEnCours(true);
    try {
      const resultat = await exporterVisitesExcelEnLot([...visitesSelectionnees]);
      if (resultat.annule) return;
      const lignes = [`${resultat.enregistres.length} fichier(s) Excel enregistré(s).`];
      if (resultat.erreurs.length) lignes.push(`${resultat.erreurs.length} export(s) en échec.`);
      Alert.alert('Export multiple terminé', lignes.join('\n'));
      if (resultat.enregistres.length) {
        setSelectionExport(false);
        setVisitesSelectionnees(new Set());
      }
    } catch (e) {
      Alert.alert('Export multiple impossible', String(e?.message || e));
    } finally {
      setExportLotEnCours(false);
    }
  };

  const adresseSaisie = composerAdresse(adresseRue, ville, codePostal);

  const enregistrerAdresse = async () => {
    if (!adresseRue.trim() || !ville.trim() || !/^\d{5}$/.test(codePostal.trim())) {
      Alert.alert('Adresse incomplète', 'Renseigne le numéro et la rue, la ville et un code postal à 5 chiffres.');
      return;
    }
    try {
      setLocalisationEnCours(true);
      await modifierSiteRapide(siteId, { adresse: adresseSaisie, note });
      setGpsVisible(false);
      await charger();
    } catch (e) {
      Alert.alert('Enregistrement impossible', String(e.message || e));
    } finally {
      setLocalisationEnCours(false);
    }
  };

  const ouvrirGoogleMaps = async (adresseForcee = null) => {
    const query = String(adresseForcee || site?.adresse || '').trim();
    if (!query) {
      Alert.alert('Google Maps', "Renseigne d'abord l'adresse du site.");
      return;
    }
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`);
    } catch {
      Alert.alert('Google Maps', "Impossible d'ouvrir Google Maps. Vérifie la connexion Internet.");
    }
  };

  const enregistrerEtOuvrirMaps = async () => {
    if (!adresseRue.trim() || !ville.trim() || !/^\d{5}$/.test(codePostal.trim())) {
      Alert.alert('Adresse incomplète', 'Renseigne le numéro et la rue, la ville et un code postal à 5 chiffres.');
      return;
    }
    try {
      setLocalisationEnCours(true);
      await modifierSiteRapide(siteId, { adresse: adresseSaisie, note });
      await charger();
      setGpsVisible(false);
      await ouvrirGoogleMaps(adresseSaisie);
    } catch (e) {
      Alert.alert('Localisation impossible', String(e.message || e));
    } finally {
      setLocalisationEnCours(false);
    }
  };

  const LocalisationHeader = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: '#FDFCFA', borderWidth: 1, borderColor: 'rgba(22,21,15,0.08)', marginBottom: 14 }}>
      <IconOrb accent={COLORS.orange} light={COLORS.orangeLight} size={40}><CvcIcon name="map" size={19} color={COLORS.orangeDark} /></IconOrb>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={2} style={{ fontFamily: FONTS.bodySemi, fontSize: 13.5, color: site?.adresse ? COLORS.ink : COLORS.amber }}>{site?.adresse || 'Adresse à renseigner'}</Text>
        {site?.localisation_note ? <Text numberOfLines={2} style={{ marginTop: 2, color: COLORS.inkSoft, fontSize: 12 }}>{site.localisation_note}</Text> : null}
      </View>
      {site?.adresse ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Itinéraire Google Maps" onPress={() => ouvrirGoogleMaps()} style={siteHeaderPill}><Text style={siteHeaderPillText}>Itinéraire</Text></TouchableOpacity> : null}
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={site?.adresse ? 'Modifier l’adresse' : 'Ajouter une adresse'} onPress={() => setGpsVisible(true)} style={site?.adresse ? siteHeaderIconBtn : siteHeaderPill}>
        {site?.adresse ? <CvcIcon name="edit" size={16} color={COLORS.orangeDark} /> : <Text style={siteHeaderPillText}>+ Adresse</Text>}
      </TouchableOpacity>
    </View>
  );

  const SiteTabs = () => (
    <View style={{ flexDirection: 'row', gap: 7, marginBottom: 14 }}>
      {SITE_TABS.map((tab) => {
        const actif = siteTab === tab.id;
        return (
          <TouchableOpacity key={tab.id} onPress={() => { setSiteTab(tab.id); setNavigationState(scrollKey, { siteTab: tab.id }); if (tab.id !== 'visites') annulerSelectionExport(); }} style={{ flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 18, borderWidth: 1, borderColor: actif ? COLORS.orange : 'rgba(22,21,15,0.1)', backgroundColor: actif ? COLORS.orange : 'rgba(255,255,255,0.72)' }}>
            <Text style={{ color: actif ? COLORS.white : COLORS.inkSoft, fontFamily: actif ? FONTS.bodyBold : FONTS.bodySemi, fontSize: 12.5 }}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const VisitesHeader = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>Visites · {visites.length}</Text>
        {legacyOnly
          ? <Text style={{ color: '#7A5700', fontSize: 11.5, marginTop: 4 }}>Anciennes visites sans local : consultation uniquement, aucune nouvelle visite ne sera créée ici.</Text>
          : <Text style={{ color: COLORS.muted, fontSize: 11.5, marginTop: 4 }}>{apiRemoteLocalId ? `Contexte : ${apiRemoteLocalDesignation || nomLocal || 'Local technique'} · préparation Intranet` : `Local : ${nomLocal || 'Local technique'}`}</Text>}
      </View>
      {visites.length > 0 && !selectionExport ? <TouchableOpacity accessibilityRole="button" onPress={ouvrirSelectionExport} style={siteHeaderPill}><Text style={siteHeaderPillText}>Exporter</Text></TouchableOpacity> : null}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        key={`${siteTab}-${selectionExport ? 'selection' : 'normal'}`}
        onScroll={(event) => { if (siteTab === 'visites') setNavigationScrollOffset(scrollKey, event.nativeEvent.contentOffset.y); }}
        scrollEventThrottle={80}
        contentContainerStyle={styles.content}
        data={siteTab === 'visites' ? visites : []}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<View><PhotoReferenceAccess siteId={siteId} remoteLocalId={apiRemoteLocalId} contextTitle={nomLocal || nomSite} /><LocalisationHeader /><SiteTabs />{siteTab === 'visites' ? <VisitesHeader /> : null}</View>}
        renderItem={({ item }) => {
          const trame = obtenirTrame(item.trame_id || DEFAULT_TRAME_ID);
          const selectionnee = visitesSelectionnees.has(item.id);
          return (
            <TouchableOpacity
              style={[styles.card, { flexDirection: 'column', alignItems: 'stretch', gap: 0, minHeight: 94 }, selectionExport && selectionnee ? { borderWidth: 2, borderColor: COLORS.primary } : null]}
              activeOpacity={0.7}
              disabled={Boolean(restaurationEnCours)}
              onPressIn={() => { if (!selectionExport) prechaufferVisite(item).catch(() => {}); }}
              onPress={() => {
                if (selectionExport) return basculerSelection(item.id);
                const preview = construirePreview(item);
                markVisitHot(item.id, { preview });
                navigation.navigate('Visite', { visiteId: item.id, visitePreview: preview });
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }}>
                {selectionExport ? <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: selectionnee ? COLORS.primary : COLORS.line, backgroundColor: selectionnee ? COLORS.primary : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#fff', fontFamily: FONTS.black }}>{selectionnee ? '✓' : ''}</Text>
                </View> : null}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={[styles.cardTitle, { lineHeight: 20 }]}>{item.date_visite || 'Sans date'}</Text>
                  <Text numberOfLines={2} ellipsizeMode="tail" style={styles.cardSub}>{trame.nom}{item.technicien ? ` · ${item.technicien}` : ''}</Text>
                </View>
                {!selectionExport ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Options de la visite"
                  disabled={Boolean(restaurationEnCours)}
                  onPress={(e) => { e?.stopPropagation?.(); ouvrirOptionsVisite(item); }}
                  style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <CvcIcon name="more" size={20} color={COLORS.inkSoft} />
                </TouchableOpacity> : null}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 9 }}>
                <View style={styles.badge}>
                  <Text numberOfLines={1} style={styles.badgeText}>{STATUT_LABELS[item.statut] || item.statut} · {item.progression_pct}%</Text>
                </View>
                {!selectionExport && (intranetClientImported || item.api_remote_local_id)
                  ? <IntranetVisitSyncControl visite={item} onVisitChanged={charger} compact disabled={Boolean(restaurationEnCours)} /> : null}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={siteTab === 'visites'
          ? <View style={styles.empty}><Text style={styles.emptyText}>{legacyOnly ? 'Aucune visite non rattachée.' : 'Aucune visite pour ce local.'}</Text><Text style={styles.emptySub}>{legacyOnly ? 'Les visites correctement rattachées sont disponibles depuis leur local.' : 'Lance la première visite de ce local avec le bouton ci-dessous.'}</Text></View>
          : <SiteOverviewPanel siteId={siteId} mode={siteTab} />}
      />

      {siteTab === 'visites' && selectionExport ? <View style={[styles.fabBar, { flexDirection: 'row', gap: 8 }]}>
        <TouchableOpacity style={[styles.btnSecondary, { flex: 1 }]} onPress={annulerSelectionExport} disabled={exportLotEnCours}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.btnSecondary, { flex: 1 }]} onPress={toutSelectionner} disabled={exportLotEnCours}><Text style={styles.btnSecondaryText}>{visitesSelectionnees.size === visites.length ? 'Tout désélectionner' : 'Tout sélectionner'}</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.btnPrimary, { flex: 1.2 }]} onPress={exporterSelection} disabled={!visitesSelectionnees.size || exportLotEnCours}><ButtonGlow /><Text style={styles.btnPrimaryText}>{exportLotEnCours ? 'Export…' : `Exporter ${visitesSelectionnees.size}`}</Text></TouchableOpacity>
      </View> : siteTab === 'visites' && !legacyOnly ? <View style={styles.fabBar}>
        <TouchableOpacity style={[styles.btnPrimary, styles.fabButton]} onPress={ouvrirNouvelleVisite}><ButtonGlow /><Text style={styles.btnPrimaryText}>+ Nouvelle visite</Text></TouchableOpacity>
      </View> : null}

      <Modal visible={gpsVisible} transparent animationType="fade" onRequestClose={() => setGpsVisible(false)}>
        <View style={styles.modalOverlay}><View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Adresse du site</Text>
          <Text style={{ color: COLORS.muted, fontSize: 12, marginBottom: 10 }}>L'adresse est enregistrée dans l'application et reste disponible hors connexion. Avec Internet, Google Maps peut la rechercher directement.</Text>
          <TextInput style={styles.input} placeholder="Numéro + rue" value={adresseRue} onChangeText={setAdresseRue} autoCapitalize="words" />
          <TextInput style={[styles.input, { marginTop: 10 }]} placeholder="Ville" value={ville} onChangeText={setVille} autoCapitalize="words" />
          <TextInput style={[styles.input, { marginTop: 10 }]} placeholder="Code postal" value={codePostal} onChangeText={(v) => setCodePostal(v.replace(/\D/g, '').slice(0, 5))} keyboardType="number-pad" maxLength={5} />
          <TextInput style={[styles.input, { marginTop: 10, minHeight: 70, textAlignVertical: 'top' }]} placeholder="Note d'accès : parking P2, porte chaufferie, sous-sol…" multiline value={note} onChangeText={setNote} />
          <TouchableOpacity style={[styles.btnSecondary, { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }]} disabled={localisationEnCours || !adresseRue.trim() || !ville.trim() || codePostal.length !== 5} onPress={enregistrerEtOuvrirMaps}>{!localisationEnCours ? <CvcIcon name="map" size={16} color={COLORS.ink} /> : null}<Text style={styles.btnSecondaryText}>{localisationEnCours ? 'Ouverture…' : 'Enregistrer et ouvrir dans Google Maps'}</Text></TouchableOpacity>
          <View style={styles.modalActions}><TouchableOpacity style={styles.btnSecondary} onPress={() => setGpsVisible(false)}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity><TouchableOpacity style={styles.btnPrimary} disabled={localisationEnCours} onPress={enregistrerAdresse}><ButtonGlow /><Text style={styles.btnPrimaryText}>{localisationEnCours ? 'Enregistrement…' : 'Enregistrer'}</Text></TouchableOpacity></View>
        </View></View>
      </Modal>

      <Modal visible={choixModeVisible} transparent animationType="fade" onRequestClose={() => { if (!creationEnCours) setChoixModeVisible(false); }}>
        <View style={styles.modalOverlay}><View style={styles.modalSheet}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.modalTitle}>{apiRemoteLocalId ? 'Préparer la visite' : 'Nouvelle visite'}</Text>
          <Text style={[styles.fieldLabel, { marginBottom: 8 }]}>Trame de visite</Text>
          {apiRemoteLocalId && !apiSuggestedTrameId ? <Text style={{ color: '#9A4C0A', fontSize: 11.5, marginBottom: 8 }}>Aucune correspondance sûre détectée : sélectionne la bonne trame METRA.</Text> : null}
          {tramesDisponibles.map((trame) => {
            const selected = trameChoisie === trame.id;
            return <TouchableOpacity key={trame.id} disabled={creationEnCours} style={[styles.visitModeCard, selected && { borderColor: COLORS.primary, backgroundColor: '#FFF7EF' }]} onPress={() => { manualRemoteChoice.current = false; setTrameChoisie(trame.id);
              const matching = remoteTrames.filter((t) => mapRemoteTrameToLocal(t) === trame.id);
              setRemoteTrameChoisie(!apiRemoteLocalId ? null
                : trame.id === 'remar_v1' ? preferredRemarCompleteId(matching)
                : matching.length === 1 ? String(matching[0].id) : null); }}><IconOrb accent={selected ? COLORS.primary : COLORS.inkSoft} light={selected ? '#FFF3E8' : COLORS.bg} size={42}><CvcIcon name={selected ? 'control' : 'document'} size={20} color={selected ? COLORS.primary : COLORS.inkSoft} /></IconOrb><View style={{ flex: 1 }}><Text style={styles.visitModeTitle}>{trame.nom}</Text><Text style={styles.visitModeText}>{trame.description || `Trame ${trame.nom}`}</Text></View></TouchableOpacity>;
          })}
          {apiRemoteLocalId ? <View style={{ marginTop: 12 }}>
            <Text style={[styles.fieldLabel, { marginBottom: 6 }]}>Trame Intranet (identifiant Symfony)</Text>
            {referentielEnCours ? <Text style={{ color: COLORS.muted }}>Chargement du référentiel…</Text> : null}
            {!referentielEnCours && !remoteTramesCompatibles.length ? <Text style={{ color: '#9A4C0A' }}>Aucune trame Symfony compatible disponible. Actualise le référentiel du client.</Text> : null}
            {remoteTramesCompatibles.map((remote) => {
              const selected = remoteTrameChoisie === String(remote.id);
              return <TouchableOpacity key={String(remote.id)} disabled={creationEnCours} onPress={() => { manualRemoteChoice.current = true; setRemoteTrameChoisie(String(remote.id)); }}
                style={[styles.visitModeCard, selected && { borderColor: COLORS.primary, backgroundColor: '#FFF7EF' }]}>
                <Text style={{ color: COLORS.ink, fontFamily: FONTS.bodyBold }}>{selected ? '● ' : '○ '}{remote.nom} · ID {remote.id}</Text>
              </TouchableOpacity>;
            })}
          </View> : null}
          <Text style={[styles.fieldLabel, { marginTop: 14, marginBottom: 8 }]}>Mode</Text>
          {!apiRemoteLocalId ? <TouchableOpacity style={[styles.visitModeCard, visites.length === 0 && { opacity: 0.45 }]} disabled={visites.length === 0 || creationEnCours} onPress={() => nouvelleVisite('express')}><IconOrb accent={COLORS.orangeDark} light={COLORS.orangeLight} size={42}><CvcIcon name="flash" size={20} color={COLORS.orangeDark} /></IconOrb><View style={{ flex: 1 }}><Text style={styles.visitModeTitle}>Visite Express</Text><Text style={styles.visitModeText}>{visites.length === 0 ? 'Disponible après une première visite complète.' : 'Reprend automatiquement la trame de la dernière visite et les informations stables.'}</Text></View></TouchableOpacity> : null}
          <TouchableOpacity style={[styles.visitModeCard, (!trameChoisie || creationEnCours || (apiRemoteLocalId && (!remoteTrameChoisie || referentielEnCours))) && { opacity: 0.55 }]} disabled={!trameChoisie || creationEnCours || (apiRemoteLocalId && (!remoteTrameChoisie || referentielEnCours))} onPress={() => nouvelleVisite('complete')}><IconOrb accent={COLORS.orangeDark} light={COLORS.orangeLight} size={42}><CvcIcon name="document" size={20} color={COLORS.orangeDark} /></IconOrb><View style={{ flex: 1 }}><Text style={styles.visitModeTitle}>{creationEnCours ? 'Préparation…' : 'Visite complète'}</Text><Text style={styles.visitModeText}>{apiRemoteLocalId ? 'Reprend les champs, avis et relevés de la dernière visite de même trame et local ; seule la date est actualisée.' : 'Parcourt toute la trame sélectionnée pour une première visite ou un audit détaillé.'}</Text></View></TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecondary, { marginTop: 10 }]} disabled={creationEnCours} onPress={() => setChoixModeVisible(false)}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity>
        </ScrollView></View></View>
      </Modal>
    </View>
  );
}

export { SiteVisitesScreen };
