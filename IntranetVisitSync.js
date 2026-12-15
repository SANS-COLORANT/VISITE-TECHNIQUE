import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Share, Text, TouchableOpacity, View } from 'react-native';
import { MetraSpinner as ActivityIndicator } from './MetraSpinner.js';
import { COLORS, FONTS } from './styles.js';
import { CvcIcon } from './MetraCvcIcons.js';
import {
  discardTerminalVisitUpload, finalizeVisitForUpload, getVisitUploadState,
  processVisitOutbox, queueVisitUpload, retryVisitUploadNow, subscribeVisitOutbox,
  isSyncedVisitChangedLocally, queueModifiedVisitResend, readVisitSyncState,
} from './intranetVisitOutboxDb.js';
import {
  getVisitPhotoUploadSummary, processVisitPhotoOutbox, queueMissingSyncedVisitPhotos, queueMissingVisitPhotos,
  retryVisitPhotoUploadsNow, subscribeVisitPhotoOutbox, syncVisitPhotosNow,
} from './intranetVisitPhotoOutboxDb.js';
import { bindVisitToImportedClientTarget, getVisitIntranetBindingOptions, getVisitStructureCreationState, pinVerifiedRemarTrameForUpload, resolveFirstVisitRemoteTrame } from './intranetVisitBindingDb.js';
import { mapRemoteTrameToLocal } from './apiVisitPreparationDb.js';
import { chooseUniqueRemarRemoteTrame } from './remarRemoteTrameSelection.js';
import { syncClientPreparation } from './symfonyApi.js';
import { latestClientVisitsByLocalAndTemplate } from './clientVisitSendSelection.js';
import { classerApercuSynchronisation } from './intranetSyncPreview.js';
import { getDb } from './db.js';
import { getCachedStructureReferential, syncStructureReferential, processStructureOutbox, ensureHierarchyStructure } from './intranetStructureDb.js';
import { subscribeVisitLocalChanges } from './visitLocalChanges.js';
import { getSaveActivity, subscribeSaveActivity } from './saveActivity.js';
import { flushVisitAutosavesStrict } from './durableAutosave.js';
import { appendClientSyncError, serverViolationMessages } from './intranetSyncDiagnostics.js';

const OFFLINE = COLORS.inkSoft;
const ONLINE = '#16794B';
const ERROR = '#B42318';
const PHOTO_PART_INTERVAL_MS = 15_000;
const EMPTY_PHOTO_SUMMARY = Object.freeze({ total: 0, queued: 0, unscheduled: 0, pending: 0, sending: 0, synced: 0, failed: 0 });

function firstServerViolation(row) {
  try {
    const values = JSON.parse(row?.violations_json || '[]');
    if (Array.isArray(values) && values[0]) return [values[0].path, values[0].message].filter(Boolean).join(' · ');
  } catch {}
  return null;
}

function serverFeedback(row) {
  if (!row) return null;
  const http = Number(row.http_status || 0);
  const violation = firstServerViolation(row);
  const fallback = violation || row.error_message || row.error_code || null;
  if (http === 404) return `Intranet HTTP 404 · client ou ressource introuvable/non autorisée${fallback ? ` · ${fallback}` : ''}`;
  if (http === 403) return `Intranet HTTP 403 · tablette non autorisée${fallback ? ` · ${fallback}` : ''}`;
  if (http === 422) return `Intranet HTTP 422 · visite, trame ou local refusé${fallback ? ` · ${fallback}` : ''}`;
  if (http === 409) return `Intranet HTTP 409 · conflit de synchronisation${fallback ? ` · ${fallback}` : ''}`;
  if (http) return `Intranet HTTP ${http}${fallback ? ` · ${fallback}` : ''}`;
  return fallback;
}

function localBindingIssues(error) {
  return [...new Set((Array.isArray(error?.issues) ? error.issues : [])
    .map((issue) => String(issue).trim()).filter(Boolean))];
}

function localBindingFeedback(error) {
  const message = String(error?.message || error || 'Visite non envoyable').trim();
  const issues = localBindingIssues(error).filter((issue) => issue !== message);
  return issues.length
    ? `${message}\n\n${issues.slice(0, 7).map((x) => `• ${x}`).join('\n')}${issues.length > 7 ? `\n• … ${issues.length - 7} autre(s)` : ''}`
    : message;
}

/**
 * A local preflight may report dozens of independent field-level reasons.
 * Android Alert truncates long text; sharing the complete diagnostic is a
 * user-initiated action. No visit data, credentials or HTTP payload are sent.
 */
function showLocalBindingAlert(title, error) {
  const issues = localBindingIssues(error);
  const preview = localBindingFeedback(error);
  if (!issues.length) {
    Alert.alert(title, preview);
    return;
  }
  const fullReport = [
    title,
    ...(!issues.includes(String(error?.message || '').trim())
      ? [String(error?.message || 'Validation locale avant envoi')] : []),
    ...issues.map((issue, index) => `${index + 1}. ${String(issue)}`),
    ...(error?.remoteCriteriaDiagnostic
      ? ['','--- RÉFÉRENTIEL SYMFONY FIGÉ (CRITÈRES SEULEMENT) ---',
          String(error.remoteCriteriaDiagnostic)]
      : []),
  ].join('\n');
  Alert.alert(title, preview, [
    { text: 'Fermer', style: 'cancel' },
    { text: `Partager les ${issues.length} motifs`, onPress: () => {
      Share.share({ title: 'Diagnostic METRA - Intranet', message: fullReport })
        .catch((shareError) => Alert.alert('Partage impossible', String(shareError?.message || shareError)));
    } },
  ]);
}

export function IntranetVisitSyncRuntime() {
  useEffect(() => {
    let alive = true;
    let running = false;
    let photosRunning = false;

    // Découverte des photos manquantes lors du démarrage, du retour au premier
    // plan et au maximum toutes les 60 s. Ne PAS relire les fichiers/SQLite
    // de 40 visites toutes les 15 s ; seul le transfert des photos déjà
    // en file doit être réveillé à cette fréquence.
    const runPhotos = async ({ discover = false } = {}) => {
      if (!alive || photosRunning) return;
      photosRunning = true;
      try {
        if (discover) await queueMissingSyncedVisitPhotos({ limitVisits: 40 });
        await processVisitPhotoOutbox({ limit: 10 });
      } catch (error) {
        console.warn('Synchronisation photo automatique différée', error);
      } finally { photosRunning = false; }
    };

    const run = async () => {
      if (!alive || running) return;
      running = true;
      try {
        await processVisitOutbox({ limit: 3 });
        await runPhotos({ discover: true });
      } catch {} finally { running = false; }
    };

    const startup = setTimeout(() => { run(); }, 1200);
    const interval = setInterval(() => { run(); }, 60_000);
    const photoInterval = setInterval(() => { runPhotos(); }, PHOTO_PART_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') run(); });
    return () => {
      alive = false;
      clearTimeout(startup);
      clearInterval(interval);
      clearInterval(photoInterval);
      subscription.remove();
    };
  }, []);
  return null;
}

export function useVisitUploadState(visiteId) {
  const [state, setState] = useState({ row: null, changedSinceSync: false, synchronized: false, photos: EMPTY_PHOTO_SUMMARY });
  const [draftPending, setDraftPending] = useState(() => getSaveActivity(visiteId).pending > 0);
  const [saveError, setSaveError] = useState(() => getSaveActivity(visiteId).lastError);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [readError, setReadError] = useState(null);
  const contextRef = useRef(null);
  if (!contextRef.current || contextRef.current.visiteId !== visiteId) {
    if (contextRef.current) contextRef.current.active = false;
    contextRef.current = { visiteId, active: true, generation: 0 };
  }
  const refresh = useCallback(async () => {
    if (!visiteId) return;
    const context = contextRef.current;
    if (context.visiteId !== visiteId || !context.active) return;
    const generation = ++context.generation;
    const current = () => context.active && contextRef.current === context && context.generation === generation;
    try {
      const next = await readVisitSyncState(visiteId);
      if (current()) { setState({ ...next, loadedVisiteId: visiteId }); setReadError(null); }
      return next;
    } catch (error) {
      if (current()) { setState(previous => ({ ...previous, loadedVisiteId: visiteId, synchronized: false })); setReadError(error); }
      throw error;
    } finally { if (current()) { setLoading(false); setChecking(false); } }
  }, [visiteId]);
  useEffect(() => {
    const context = contextRef.current;
    context.active = true;
    let timer = null;
    let activity = getSaveActivity(visiteId);
    setState({ row: null, changedSinceSync: false, synchronized: false, photos: EMPTY_PHOTO_SUMMARY });
    setLoading(true);
    setReadError(null);
    setDraftPending(activity.pending > 0);
    setSaveError(activity.lastError);
    const schedule = () => {
      if (!context.active) return;
      context.generation += 1; // invalidate an in-flight read before the debounce
      setChecking(true);
      if (timer != null) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; refresh().catch(() => {}); }, 80);
    };
    const unsubscribeLocal = subscribeVisitLocalChanges(event => {
      if (event?.visiteId == null || String(event.visiteId) === String(visiteId)) schedule();
    });
    const unsubscribeVisit = subscribeVisitOutbox(schedule);
    const unsubscribePhotos = subscribeVisitPhotoOutbox(schedule);
    const unsubscribeDraft = subscribeSaveActivity(next => {
      if (next.pending === activity.pending && next.lastSavedAt === activity.lastSavedAt && next.lastError === activity.lastError) return;
      activity = next;
      setDraftPending(next.pending > 0);
      setSaveError(next.lastError);
      schedule();
    }, visiteId);
    refresh().catch(() => {});
    return () => {
      context.active = false;
      context.generation += 1;
      if (timer != null) clearTimeout(timer);
      unsubscribeLocal(); unsubscribeVisit(); unsubscribePhotos(); unsubscribeDraft();
    };
  }, [visiteId, refresh]);
  const sameVisit = state.loadedVisiteId === visiteId;
  return { ...state, row: sameVisit ? state.row : null, photos: sameVisit ? state.photos : EMPTY_PHOTO_SUMMARY, changedSinceSync: sameVisit && state.changedSinceSync, synchronized: Boolean(sameVisit && state.synchronized && !draftPending && !saveError && !checking), draftPending, saveError, checking, readError, loading: loading || !sameVisit, refresh };
}

export function useVisitPhotoUploadSummary(visiteId) {
  const { photos, loading, refresh } = useVisitUploadState(visiteId);
  return { summary: photos || EMPTY_PHOTO_SUMMARY, loading, refresh };
}

async function hydrateFirstVisitReference(visiteId, remoteClientId) {
  let referential = await getCachedStructureReferential(remoteClientId).catch(() => null);
  try {
    // Le référentiel est léger et contient les identifiants de trame officiels.
    // On l'actualise avant de choisir une trame pour une toute première visite.
    referential = await syncStructureReferential(remoteClientId);
  } catch (error) {
    if (!referential) {
      const wrapped = new Error(`Impossible de charger le référentiel Intranet nécessaire à cette première visite : ${String(error?.message || error)}`);
      wrapped.code = error?.code || 'intranet_structure_referential_required';
      wrapped.remoteClientId = remoteClientId;
      throw wrapped;
    }
  }

  const options = await getVisitIntranetBindingOptions(visiteId);
  const localTrameId = options?.visite?.trame_id;
  const visitTrameName = options?.visitTrameName || null;
  const resolved = resolveFirstVisitRemoteTrame(referential, localTrameId, visitTrameName);

  // Le GET filtré fournit la trame choisie pour chaque local publié. Il ne
  // réimporte aucune observation et ne remplace pas le cache utilisé par les
  // autres visites. L'ancienne préparation figée reste historique ; seule
  // une liaison vérifiée de CETTE visite utilisera la nouvelle référence.
  const payload = await syncClientPreparation(remoteClientId, resolved.remoteTrameId, { cacheResult: false });
  if ((payload?.client?.id != null && String(payload.client.id) !== String(remoteClientId)) ||
      !Array.isArray(payload?.visites)) {
    const error = new Error('La préparation reçue ne correspond pas au client Intranet demandé. Aucun rattachement modifié.');
    error.code = 'selected_trame_binding_mismatch';
    throw error;
  }
  return {
    remoteClientId: String(remoteClientId), remoteTrameId: resolved.remoteTrameId,
    references: payload.visites.filter((reference) =>
      String(reference?.site?.id || '') === String(options.selectedSiteId || '')),
  };
}

/** Prepare choices for the existing client/site, without binding a local. */
export async function refreshVisitIntranetBindingOptions(visiteId) {
  let options = await getVisitIntranetBindingOptions(visiteId);
  if (!options.selectedClientId) return options;
  await syncClientPreparation(options.selectedClientId);
  options = await getVisitIntranetBindingOptions(visiteId);
  if (!options.selectedClientId || !options.selectedSiteId) return options;
  const preparation = await hydrateFirstVisitReference(visiteId, options.selectedClientId);
  return getVisitIntranetBindingOptions(visiteId, { preparation });
}

/**
 * La préparation habituelle du local peut pointer sur « REMAR CLASSIQUE »,
 * alors que la visite contient les 141 points REMAR enrichis.
 * Rechercher les éventuelles autres trames de la MÊME famille sur le
 * serveur, par ID et au même local, sans poster ni altérer le cache.
 * Sélectionner uniquement la trame dont TOUTES les destinations METRA
 * sont couvertes (unique), avant la création de l'envoi immuable.
 *
 * En l'absence d'une telle trame, conserver la préparation du même local :
 * les mesures REMAR non officielles peuvent passer en notes de visite,
 * mais jamais sous un critère ni un autre local inventé.
 */
async function pinFullyPublishedRemarForFirstUpload(visiteId) {
  const opts=await getVisitIntranetBindingOptions(visiteId);
  if(opts?.visite?.trame_id!=='remar_v1')return null;
  const clientId=String(opts?.selectedClientId||'');
  const siteId=String(opts?.selectedSiteId||'');
  const localId=String(opts?.visite?.api_remote_local_id||opts?.suggestedLocalId||'');
  if(!clientId||!siteId||!localId)return null;
  const knownLocal=(opts.locals||[]).find(l=>String(l.remote_local_id)===localId&&
    String(l.remote_site_id)===siteId);
  if(!knownLocal)return null;

  const referential=await syncStructureReferential(clientId);
  const trames=(referential?.trames||[]).filter(t=>
    mapRemoteTrameToLocal(t)==='remar_v1'&&/^[1-9]\d*$/.test(String(t?.id||'')));
  // En cas de catalogue sans trame compatible ou de catalogue excessif,
  // ne pas en sélectionner une sur un sous-ensemble arbitraire.
  if(!trames.length||trames.length>16)return null;
  const candidates=[];
  for(const trame of trames){
    // Un GET ne constitue PAS un envoi : aucun ID d'idempotence n'est créé.
    // cacheResult:false empêche que la recherche écrase les liens des autres
    // visites ou le cache de préparation classique du client.
    const payload=await syncClientPreparation(clientId,trame.id,{cacheResult:false});
    const exact=(Array.isArray(payload?.visites)?payload.visites:[]).filter(ref=>
      String(ref?.local?.id||'')===localId &&
      String(ref?.site?.id||'')===siteId &&
      String(ref?.trame?.id||'')===String(trame.id));
    if(exact.length===1)candidates.push({reference:exact[0]});
    else if(exact.length>1) {
      const err=new Error('Plusieurs préparations Symfony pour le même local et la même trame REMAR. Aucune destination automatique sûre.');
      err.code='remar_remote_trame_duplicate_local';
      throw err;
    }
  }
  const choice=chooseUniqueRemarRemoteTrame(candidates,'remar_v1');
  if(choice.ambiguous){
    const ids=choice.evaluated.filter(x=>x.complete).map(x=>x.name+' (#'+x.id+')');
    const err=new Error('Plusieurs trames REMAR couvrent tous les champs. Le choix est ambigu : '+ids.join(' ; ')+'. Aucune modification de visite.');
    err.code='remar_remote_trame_ambiguous';
    throw err;
  }
  if(!choice.selected)return null;
  return pinVerifiedRemarTrameForUpload(visiteId,{
    remoteClientId:clientId,remoteSiteId:siteId,remoteLocalId:localId,
    reference:choice.selected.reference,
  });
}

async function ensureVisitHierarchy(visiteId){
  const db=await getDb();
  const v=await db.getFirstAsync('SELECT id,site_id,installation_id FROM visites WHERE id=?',[String(visiteId)]);
  if(!v)throw Error('Visite introuvable.');
  if(!v.installation_id)return null;
  const result=await ensureHierarchyStructure({siteId:v.site_id,installationId:v.installation_id});
  if(!result.siteReady||!result.ready.includes(v.installation_id)){
    const error=new Error(result.blocked[0]?.reason||'Site/local en attente de confirmation Intranet. Réessaie après leur création ; aucun envoi vers le site d’origine.');
    error.code=result.blocked.length?'structure_local_required':'structure_local_creation_unconfirmed';
    throw error;
  }
  return result;
}
async function bindSameImportedClient(visiteId) {
  // Callers confirm the parent chain before selecting a trame.
  try {
    return await bindVisitToImportedClientTarget(visiteId);
  } catch (error) {
    // Creating a site/local in METRA already queues a *real* Symfony POST
    // with a stable creationId. It returns a NEW Symfony ID (201) or the
    // same ID on an idempotent replay (200). A visit from that newly created
    // physical installation is allowed to use the exact acknowledged ID;
    // never substitute a neighbouring local by name or create another local.
    if(['imported_site_missing','imported_local_ambiguous','intranet_reference_refresh_required'].includes(error?.code)){
      let creation=await getVisitStructureCreationState(visiteId);
      if(creation.site||creation.local){
        // The site's acknowledgement must be materialized before its local
        // can be posted. The first pass may defer the dependent local when
        // another outbox operation was already in progress. Bounded retries
        // use the ORIGINAL rows and creation IDs, never new POST identities.
        for(let attempt=0;attempt<3;attempt++){
          const pending=[creation.site,creation.local].some(op=>
            ['pending','retry','sending'].includes(op?.status));
          if(!pending)break;
          await processStructureOutbox({limit:8}).catch(()=>{});
          creation=await getVisitStructureCreationState(visiteId);
        }
        const terminal=new Set(['rejected','validation_error','auth_error','conflict']);
        for(const [label,operation] of [['site',creation.site],['local',creation.local]]){
          if(operation&&terminal.has(operation.status)){
            const problem=new Error('La création '+label+' sur l’Intranet a été refusée ('+
              operation.status+'). '+(operation.error_message||'Corrige cette opération dans Structure Intranet.')+
              ' Aucun autre identifiant ne sera utilisé.');
            problem.code='structure_creation_failed';
            throw problem;
          }
        }
        if(creation.local){
          if(creation.local.status!=='synced'){
            const problem=new Error(
              'La création Intranet du local de cette installation est en attente ('+
              (creation.local.status||'inconnue')+'). '+
              (creation.local.error_message||'METRA reprendra l’envoi après connexion.')+
              ' La visite et les relevés restent enregistrés sur la tablette.');
            problem.code='structure_local_creation_unconfirmed';
            throw problem;
          }
          // The newly acknowledged local starts with zero published criteria.
          // Prepare the very same local/trame before freezing the first visit.
          try{return await bindVisitToImportedClientTarget(visiteId);}
          catch(recheck){error=recheck;}
        }else if(creation.site){
          // Site creation and site export still work independently. The
          // visit needs the technician's actual technical local to be created
          // in that site; this must not fabricate a remote installation.
          const problem=new Error(
            'Le site créé sur METRA est '+(creation.site.status==='synced'?
              'bien enregistré sur l’Intranet (ID '+creation.site.remote_id+'). ':
              'en cours de création sur l’Intranet. ')+
            'Pour envoyer cette visite, crée également son local dans Structure Intranet > Locaux techniques. '+
            'Il recevra automatiquement son propre identifiant Symfony, sans réimporter un autre local.');
          problem.code='structure_local_required';
          throw problem;
        }
      }
    }
    const refreshable = error?.remoteClientId && ['imported_site_missing', 'intranet_reference_refresh_required', 'wrong_imported_site'].includes(error?.code);
    if (!refreshable) throw error;

    try {
      // Premier essai : actualisation normale du client, suffisante lorsqu'une
      // dernière visite existe déjà côté Intranet.
      await syncClientPreparation(error.remoteClientId);
    } catch (refreshError) {
      const wrapped = new Error(`Impossible d’actualiser le client Intranet avant l’envoi : ${String(refreshError?.message || refreshError)}`);
      wrapped.code = refreshError?.code || error?.code;
      wrapped.remoteClientId = error.remoteClientId;
      throw wrapped;
    }

    try {
      return await bindVisitToImportedClientTarget(visiteId);
    } catch (retryError) {
      // Cas première visite : le local existe mais aucune visite antérieure ne
      // permet à preparation-visites de déduire une trame. METRA récupère alors
      // l'identifiant de trame depuis referentiel-structure et redemande une
      // préparation explicitement filtrée sur cette trame.
      if (retryError?.code !== 'intranet_reference_refresh_required') throw retryError;
      const remoteClientId = retryError?.remoteClientId || error.remoteClientId;
      const preparation = await hydrateFirstVisitReference(visiteId, remoteClientId);
      return bindVisitToImportedClientTarget(visiteId, { preparation });
    }
  }
}

async function assertQueuedClientStillMatchesImportedClient(visiteId, row) {
  if (!row?.remote_client_id) return;
  const options = await getVisitIntranetBindingOptions(visiteId);
  const expected = options?.selectedClientId;
  if (!expected) {
    const error = new Error('Le client Intranet d’origine de cette visite n’est plus identifiable. Cet ancien envoi reste bloqué pour éviter de l’expédier vers un autre client.');
    error.code = 'queued_client_unresolved';
    throw error;
  }
  if (String(expected) !== String(row.remote_client_id)) {
    const error = new Error('Cet envoi en attente a été préparé avec un autre client Intranet par une ancienne version de METRA. Il ne sera pas rejoué automatiquement. La visite doit rester liée à son client importé d’origine.');
    error.code = 'queued_client_mismatch';
    throw error;
  }
}

async function replayUnfinishedVisitPhotos(visiteId) {
  const photos = await getVisitPhotoUploadSummary(visiteId);
  if ([photos.pending, photos.failed, photos.sending].some(value => Number(value || 0) > 0)) {
    // This resumes the immutable photo lot of the acknowledged revision. The
    // outbox guard still decides whether a new visit version is safe afterwards.
    await retryVisitPhotoUploadsNow(visiteId);
  }
}

export function IntranetVisitSyncControl({ visite, onVisitChanged = null, compact = false, beforeSend = null, refreshKey = 0, disabled = false }) {
  const visiteId = visite?.id;
  const { row, changedSinceSync, synchronized, draftPending, saveError, readError, photos: photoSummary = EMPTY_PHOTO_SUMMARY, loading, refresh } = useVisitUploadState(visiteId);
  useEffect(() => {
    if (!refreshKey) return undefined;
    const t = setTimeout(() => refresh().catch(() => {}), 150);
    return () => clearTimeout(t);
  }, [refreshKey, refresh]);
  const photoLoading = loading;
  const refreshPhotos = refresh;
  const [busy, setBusy] = useState(false);
  const operationRef = useRef(null);
  if (!operationRef.current || operationRef.current.visiteId !== visiteId) {
    if (operationRef.current) operationRef.current.active = false;
    operationRef.current = { visiteId, active: true, locked: false, confirmationPending: false };
  }
  useEffect(() => {
    const context = operationRef.current;
    context.active = true;
    setBusy(false);
    return () => { context.active = false; };
  }, [visiteId]);
  const renderedContext = operationRef.current;
  const contextIsCurrent = () => operationRef.current === renderedContext && renderedContext.active && renderedContext.visiteId === visiteId;
  const assertCurrentContext = () => {
    if (!contextIsCurrent()) throw new Error('La visite a changé. Relance l’action depuis sa fiche.');
  };
  const historical = Number(visite?.api_is_historical) === 1;
  const visitSynced = row?.status === 'synced';
  const online = !historical && synchronized;

  const syncPhotosAfterVisit = async () => {
    if (!visitSynced && (await getVisitUploadState(visiteId))?.status !== 'synced') return;
    await syncVisitPhotosNow(visiteId);
    await refreshPhotos();
    const result = await getVisitPhotoUploadSummary(visiteId);
    if (result.failed > 0) {
      Alert.alert('Visite envoyée · photos à corriger', `${result.synced}/${result.total} photo(s) sont confirmées sur l’Intranet. ${result.failed} photo(s) ont été refusées et restent signalées Offline.`);
    }
  };

  const finishQueueAndSend = async () => {
    await flushVisitAutosavesStrict(visiteId);
    assertCurrentContext();
    await queueVisitUpload(visiteId);
    if (contextIsCurrent()) await onVisitChanged?.();
    await refresh();
    await processVisitOutbox({ limit: 1, visiteId }).catch(() => {});
    await refresh();
    if (contextIsCurrent()) await onVisitChanged?.();
    const finalRow = await getVisitUploadState(visiteId);
    if (finalRow?.status === 'synced') {
      await syncVisitPhotosNow(visiteId).catch(() => {});
      await refreshPhotos();
    }
    if (contextIsCurrent() && finalRow && ['validation_error', 'rejected', 'conflict', 'auth_error'].includes(finalRow.status)) {
      Alert.alert('Envoi Intranet non validé', serverFeedback(finalRow) || 'L’Intranet a refusé ou interrompu l’envoi. La visite reste Offline.');
      return;
    }
    const finalPhotos = await getVisitPhotoUploadSummary(visiteId);
    if (contextIsCurrent() && finalRow?.status === 'synced' && finalPhotos.failed > 0) {
      Alert.alert('Visite envoyée · photos à corriger', `${finalPhotos.synced}/${finalPhotos.total} photo(s) sont confirmées sur l’Intranet. ${finalPhotos.failed} photo(s) ont été refusées.`);
    }
  };

  const queueWithMaterialSafety = async () => {
    // Pas de confirmation destructive : un changement de patrimoine
    // nécessite une API V2 create/update/delete par identifiant stable.
    await finishQueueAndSend();
  };

  const prepareAndSend = async () => {
    const context = operationRef.current;
    if (disabled || context.locked || context.confirmationPending || busy || loading || photoLoading || online || historical || row?.status === 'sending') return;
    context.locked = true;
    setBusy(true);
    try {
      await flushVisitAutosavesStrict(visiteId);
      assertCurrentContext();
      const current = await readVisitSyncState(visiteId);
      assertCurrentContext();
      const { row, changedSinceSync, photos: photoSummary = EMPTY_PHOTO_SUMMARY } = current;
      const visitSynced = row?.status === 'synced';
      if (current.synchronized) { await refresh(); return; }
      const hardIdempotencyConflict = row?.error_code === 'idempotency_conflict';
      const invalidAck = row?.error_code === 'invalid_ack';
      const hardSourceConflict = row?.status === 'conflict' && row?.error_code === 'synchronization_conflict';
      if (changedSinceSync && visitSynced) {
        // Explicit click on the grey control authorizes a new server version.
        // No automatic resend from the background runtime.
        if (beforeSend && !(await beforeSend())) return;
        await flushVisitAutosavesStrict(visiteId);
        assertCurrentContext();
        await replayUnfinishedVisitPhotos(visiteId);
        assertCurrentContext();
        await queueModifiedVisitResend(visiteId, row.envoi_id);
        await finishQueueAndSend();
        return;
      }

      // An unchanged acknowledged visit only resumes its missing photos.
      // No new visit or photo UUID is created by a transport retry.
      if (visitSynced) {
        if (photoSummary.failed > 0) {
          await retryVisitPhotoUploadsNow(visiteId);
        } else {
          await syncPhotosAfterVisit();
        }
        await refreshPhotos();
        return;
      }

      if (hardIdempotencyConflict || invalidAck || hardSourceConflict) {
        Alert.alert('Envoi Intranet verrouillé',
          hardSourceConflict
            ? 'Une visite plus récente existe déjà sur ce local Intranet (conflit 409). METRA conserve la visite et son envoi gelé, sans créer de nouvel envoiId. Compare les deux visites et résous le conflit avant toute nouvelle transmission.'
            : hardIdempotencyConflict
              ? 'Le même envoiId existe déjà avec un contenu différent. METRA ne crée pas un nouvel envoi afin d’éviter un doublon.'
              : 'L’accusé serveur est incohérent et la visite a peut-être déjà été créée. METRA ne génère pas un nouvel envoi automatiquement.');
        return;
      }

      if (row && ['pending', 'retry', 'auth_error'].includes(row.status)) {
        await assertQueuedClientStillMatchesImportedClient(visiteId, row);
        assertCurrentContext();
        await retryVisitUploadNow(visiteId);
        await refresh();
        if (contextIsCurrent()) await onVisitChanged?.();
        const retried = await getVisitUploadState(visiteId);
        if (retried?.status === 'synced') {
          await syncVisitPhotosNow(visiteId).catch(() => {});
          await refreshPhotos();
        }
        return;
      }

      if (row && ['validation_error', 'rejected', 'conflict'].includes(row.status)) {
        if (row.status === 'conflict' && row.remote_client_id) {
          try { await syncClientPreparation(row.remote_client_id); }
          catch (e) { throw new Error(`Impossible d’actualiser le même client Intranet après le conflit : ${String(e?.message || e)}`); }
        }
        const discarded = await discardTerminalVisitUpload(visiteId);
        if (!discarded) throw new Error('Cet envoi ne peut pas encore être reconstruit sans risque de doublon.');
      }

      // Ne rechercher une trame REMAR complète qu'avant le PREMIER envoi.
      // Les files déjà créées (et les replays idempotents) restent intouchables.
      await ensureVisitHierarchy(visiteId);
      assertCurrentContext();
      if(visite?.trame_id==='remar_v1')
        await pinFullyPublishedRemarForFirstUpload(visiteId);
      await bindSameImportedClient(visiteId);
      assertCurrentContext();
      await onVisitChanged?.();

      // Relecture avant envoi : une aide, jamais un blocage (« Envoyer quand même »).
      const final = ['terminee', 'exportee'].includes(visite?.statut);
      const relu = beforeSend ? await beforeSend({ finaliser: !final }) : true;
      if (!relu) return;
      assertCurrentContext();

      if (!final && relu === 'confirme') {
        // The relecture sheet already said "la visite sera marquée terminée"
        // and the technician chose "Finaliser et envoyer quand même":
        // no second dialog for the same decision.
        try { await flushVisitAutosavesStrict(visiteId); assertCurrentContext(); await finalizeVisitForUpload(visiteId); }
        catch (e) { showLocalBindingAlert('Envoi impossible', e); return; }
        await queueWithMaterialSafety();
        return;
      }
      if (!final) {
        context.confirmationPending = true;
        Alert.alert(
          beforeSend ? 'Finaliser et envoyer ?' : 'Visite non terminée',
          beforeSend
            ? (relu === 'indisponible'
              ? 'La relecture n’a pas pu être chargée. La visite sera marquée terminée et l’Intranet créera une visite serveur.'
              : 'La relecture ne signale aucun point à vérifier. La visite sera marquée terminée et l’Intranet créera une visite serveur.')
            : 'La visite comporte encore des éléments à compléter. Tu peux l’envoyer en l’état : elle sera marquée terminée et l’Intranet créera une visite serveur.',
          [
            { text: 'Annuler', style: 'cancel', onPress: () => { context.confirmationPending = false; } },
            { text: 'Finaliser et envoyer', onPress: async () => {
              context.confirmationPending = false;
              if (!context.active || operationRef.current !== context || context.locked) return;
              context.locked = true;
              setBusy(true);
              try {
                await flushVisitAutosavesStrict(visiteId);
                assertCurrentContext();
                await finalizeVisitForUpload(visiteId);
                await queueWithMaterialSafety();
              } catch (error) { if (contextIsCurrent()) showLocalBindingAlert('Envoi impossible', error); }
              finally { context.locked = false; if (contextIsCurrent()) setBusy(false); }
            } },
          ],
          { cancelable: true, onDismiss: () => { context.confirmationPending = false; } }
        );
        return;
      }

      await queueWithMaterialSafety();
    } catch (error) {
      if (contextIsCurrent()) showLocalBindingAlert('Visite non envoyable', error);
    } finally {
      context.locked = false;
      if (contextIsCurrent()) setBusy(false);
    }
  };

  const remainingPhotos = Math.max(0, Number(photoSummary.total || 0) - Number(photoSummary.synced || 0) - Number(photoSummary.failed || 0));
  const photoDetail = visitSynced && photoSummary.total > 0
    ? ` · photos ${photoSummary.synced}/${photoSummary.total}${remainingPhotos ? ' · envoi par lots de 10' : ''}${photoSummary.failed ? ` · ${photoSummary.failed} refusée(s)` : ''}`
    : '';
  const detail = saveError ? `Sauvegarde locale en échec · ${saveError}. Appuie pour vérifier avant l’envoi.`
    : readError ? `État de synchronisation indisponible · ${String(readError?.message || readError)}`
    : draftPending ? 'Modifications locales en cours de sauvegarde. Appuie pour les enregistrer et envoyer.'
    : changedSinceSync && visitSynced
    ? 'Visite modifiée · appuie pour renvoyer une nouvelle version sur l’Intranet. L’ancienne visite sera conservée.'
    : online
    ? `Synchronisation Intranet confirmée${row?.remote_visit_id ? ` · visite n°${row.remote_visit_id}` : ''}${photoSummary.total ? ` · ${photoSummary.synced} photo(s)` : ''}.`
    : visitSynced ? `Visite n°${row?.remote_visit_id || ''} créée sur l’Intranet${photoDetail}. Les lots suivants reprennent automatiquement.`
      : row?.status === 'sending' ? 'Envoi vers le même client Intranet en cours…'
        : row?.status === 'pending' ? 'Envoi en attente.'
          : row?.status === 'retry' ? 'Non exportée · nouvelle tentative dès que la connexion le permet.'
            : row?.status === 'auth_error' ? 'Non exportée · connexion Intranet à réactiver.'
              : serverFeedback(row) || 'Version locale non synchronisée. Appuie pour l’envoyer sur l’Intranet.';
  const detailIsError = !online && (saveError || readError || (row && ['validation_error', 'rejected', 'conflict', 'auth_error'].includes(row.status)) || photoSummary.failed > 0);

  const sending = busy || row?.status === 'sending' || photoSummary.sending > 0;
  const iconName = online ? 'cloud-check' : detailIsError ? 'cloud-off' : 'cloud-sync';
  const tint = online ? ONLINE : OFFLINE;
  const tintSoft = online ? '#E4F5EC' : '#F1F1EF';
  // The icon has exactly two sync states. Errors remain explicit in the text.
  const showDetail = !compact && (changedSinceSync || detailIsError || sending || (!online && !loading && !photoLoading));

  if (historical) return <View accessibilityLabel="Historique Intranet" style={{ alignItems: compact ? 'flex-end' : 'flex-start', gap: 4 }}>
    <CvcIcon name="document" size={22} color={OFFLINE} />
    <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 10 }}>Historique Intranet</Text>
  </View>;

  return <View style={compact ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }}>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={saveError ? 'Sauvegarde locale en échec, appuyer pour réessayer' : draftPending || changedSinceSync ? 'Visite modifiée après synchronisation, appuyer pour envoyer la version locale' : online ? 'Synchronisé avec l’Intranet' : detailIsError ? 'Erreur de synchronisation, appuyer pour réessayer' : 'Version locale non synchronisée, appuyer pour envoyer'}
      disabled={disabled || loading || photoLoading || busy || online || row?.status === 'sending'}
      onPress={(event) => { event?.stopPropagation?.(); prepareAndSend().catch(() => {}); }}
      style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: tintSoft, opacity: loading || photoLoading ? 0.55 : 1 }}
    >
      {sending ? <ActivityIndicator size="small" color={tint} /> : <CvcIcon name={iconName} size={22} color={tint} />}
    </TouchableOpacity>
    {showDetail ? <Text accessibilityLiveRegion="polite" style={{ color: detailIsError ? ERROR : COLORS.muted, fontSize: 10, lineHeight: 14, marginTop: 4, maxWidth: 150, textAlign: compact ? 'right' : 'left' }}>{loading || photoLoading ? 'Lecture…' : detail}</Text> : null}
  </View>;
}

const HISTORICAL_SQL = `EXISTS(SELECT 1 FROM provenances p WHERE p.entite_type='visite' AND p.entite_id=v.id AND p.origine='api_symfony' AND p.details_json LIKE '%"sourceType":"imported_latest_visit"%')`;

/**
 * Visites d'un client qui restent à envoyer à l'Intranet : terminées, reliées à
 * l'Intranet (local lié ou client importé), jamais confirmées. Les visites en
 * cours sont comptées à part : l'envoi crée une visite serveur, elles doivent
 * d'abord être terminées.
 */
export async function listerVisitesAEnvoyerClient(clientId) {
  const db = await getDb();
  const rows = await db.getAllAsync(`
    SELECT v.id,v.site_id,v.installation_id,v.api_remote_local_id,
      v.trame_id,v.statut,v.modifie_le,v.rowid AS local_rowid,
      s.nom_site,i.nom AS nom_local,v.date_visite,o.status AS envoi,
      CASE WHEN (v.api_remote_local_id IS NOT NULL AND trim(v.api_remote_local_id)<>'')
        OR EXISTS(SELECT 1 FROM api_local_links l
          WHERE l.local_installation_id=v.installation_id AND l.remote_present=1)
        OR EXISTS(SELECT 1 FROM provenances p
          WHERE p.entite_type='installation' AND p.entite_id=v.installation_id
            AND p.origine='api_symfony' AND p.reference_externe IS NOT NULL
            AND trim(p.reference_externe)<>'')
        OR EXISTS(SELECT 1 FROM provenances p
          JOIN api_local_links l ON l.remote_local_id=p.reference_externe AND l.remote_present=1
          WHERE p.entite_type='visite' AND p.entite_id=v.id
            AND p.origine='api_symfony'
            AND (p.details_json LIKE '%"sourceType":"preparation_visite"%'
              OR p.details_json LIKE '%"sourceType":"remar_upload_preselection"%'))
        THEN 0 ELSE 1 END AS needs_binding
    FROM visites v
    JOIN sites s ON s.id=v.site_id
    LEFT JOIN installations i ON i.id=v.installation_id
    LEFT JOIN api_visit_outbox o ON o.visite_id=v.id
    WHERE s.client_id=? AND NOT ${HISTORICAL_SQL}
      -- Le client ET le site doivent réellement appartenir au référentiel
      -- Intranet importé. Ne pas exclure silencieusement les visites anciennes
      -- dont le lien local s'est perdu : elles restent visibles pour réparation
      -- et sont marquées needs_binding=1 si aucune preuve distante ne subsiste.
      AND EXISTS (
        SELECT 1 FROM api_client_links cl
        JOIN api_client_site_links cs ON cs.remote_client_id=cl.remote_client_id
        JOIN api_site_links sl ON sl.remote_site_id=cs.remote_site_id
        WHERE cl.local_client_id=s.client_id AND cl.autorise=1
          AND cs.remote_present=1 AND sl.remote_present=1
          AND COALESCE(sl.local_site_id,cs.local_site_id)=v.site_id
      )
    ORDER BY v.date_visite DESC,v.modifie_le DESC,v.rowid DESC`, [String(clientId)]);
  // Never post older drafts of the same local/template as extra Symfony visits.
  const latest = latestClientVisitsByLocalAndTemplate(rows);
  // "À compléter" is eligible for explicit sending; keep active drafts
  // separate. Finalization happens only after destination preflight.
  const sendable = r => ['terminee', 'exportee', 'a_completer'].includes(r.statut);
  // Only latest visits of each local/template are eligible. A confirmed
  // visit with actual exported changes becomes selectable for an explicit resend.
  const aEnvoyer=[],enCours=[],dejaEnvoyees=[];
  for(const r of latest){
    if(r.envoi==='synced'){
      const state = await readVisitSyncState(r.id);
      const activity = getSaveActivity(r.id);
      if (activity.lastError) aEnvoyer.push({ ...r, needs_save: 1, needs_resend: state.changedSinceSync ? 1 : 0 });
      else if (state.changedSinceSync || activity.pending > 0) aEnvoyer.push({ ...r, needs_resend: 1 });
      else if (!state.synchronized) aEnvoyer.push({ ...r, needs_photos: 1 });
      else dejaEnvoyees.push(r);
    }else if(sendable(r))aEnvoyer.push(r);
    else enCours.push(r);
  }
  return { aEnvoyer, enCours, dejaEnvoyees };
}

const nomVisite = (v) => [v.nom_site, v.nom_local].filter(Boolean).join(' · ') || 'Visite';

/**
 * Envoie les visites terminées ou à compléter sélectionnées, une par une, avec
 * les mêmes garde-fous que l'envoi visite par visite (même client Intranet
 * imposé, aucun doublon automatique, renvoi volontaire des corrections). Ce qui demande une
 * décision humaine est remis à la visite concernée et listé dans le bilan.
 */
export async function envoyerVisitesClient(clientId, { onProgress = null, visiteIds = null } = {}) {
  if (Array.isArray(visiteIds)) {
    for (const id of new Set(visiteIds.map(String))) await flushVisitAutosavesStrict(id);
  } else await flushVisitAutosavesStrict();
  const { aEnvoyer: candidats, enCours } = await listerVisitesAEnvoyerClient(clientId);
  const autorises = Array.isArray(visiteIds) ? new Set(visiteIds.map(String)) : null;
  const aEnvoyer = autorises ? candidats.filter(v=>autorises.has(String(v.id))) : candidats;
  const bilan = { envoyees: [], enAttente: [], aConfirmer: [], enErreur: [], enCours: autorises?enCours.filter(v=>autorises.has(String(v.id))).length:enCours.length, total: aEnvoyer.length };
  let terminees = 0;
  const progress = (visite, phase) => onProgress?.({
    rang: terminees, total: aEnvoyer.length, nom: nomVisite(visite),
    phase, pourcentage: aEnvoyer.length ? Math.round(100 * terminees / aEnvoyer.length) : 100,
    confirmees: bilan.envoyees.length, enAttente: bilan.enAttente.length,
    erreurs: bilan.enErreur.length + bilan.aConfirmer.length,
  });
  let rang = 0;
  for (const visite of aEnvoyer) {
    rang += 1;
    progress(visite, 'Envoi en cours');
    try {
      await flushVisitAutosavesStrict(visite.id);
      const current = await readVisitSyncState(visite.id);
      const row = current.row;
      // An explicit selection may resend an edited acknowledged visit.
      // A clean visit is never posted again; the stale selection is harmless.
      if(row?.status==='synced'){
        if (current.synchronized) continue;
        if (current.changedSinceSync) {
          await replayUnfinishedVisitPhotos(visite.id);
          await queueModifiedVisitResend(visite.id,row.envoi_id);
          await processVisitOutbox({limit:1,visiteId:visite.id}).catch(()=>{});
        } else if (current.photos?.failed > 0) {
          await retryVisitPhotoUploadsNow(visite.id);
        }
      }else if (row?.error_code === 'idempotency_conflict' || row?.error_code === 'invalid_ack' || row?.error_code === 'synchronization_conflict') {
        bilan.aConfirmer.push(`${nomVisite(visite)} : envoi verrouillé, à traiter depuis la visite.`); continue;
      } else if (row?.status === 'sending') {
        // Le runtime a peut-être déjà lancé CET envoi. Attendre le même
        // processeur et son ACK, sans fabriquer un second envoiId ni POST.
        await processVisitOutbox({ limit: 1, visiteId: visite.id });
      } else if (row && ['pending', 'retry', 'auth_error'].includes(row.status)) {
        await assertQueuedClientStillMatchesImportedClient(visite.id, row);
        await retryVisitUploadNow(visite.id);
      } else {
        if (row && ['validation_error', 'rejected', 'conflict'].includes(row.status)) {
          if (!await discardTerminalVisitUpload(visite.id)) { bilan.aConfirmer.push(`${nomVisite(visite)} : à renvoyer depuis la visite (risque de doublon).`); continue; }
        }
        // Même sélection contrôlée que l'envoi visite par visite.
        // Sans cette étape, l'envoi groupé réutilisait systématiquement
        // REMAR CLASSIQUE (ID 16) même lorsqu'une trame complète existait.
        await ensureVisitHierarchy(visite.id);
        if(visite.trame_id==='remar_v1')
          await pinFullyPublishedRemarForFirstUpload(visite.id);
        await bindSameImportedClient(visite.id);
        // Explicit send of "À compléter" uses the same finalization as the
        // single visit confirmation; no controls/photos/material are cleared.
        if(visite.statut==='a_completer')await finalizeVisitForUpload(visite.id);
        await flushVisitAutosavesStrict(visite.id);
        await queueVisitUpload(visite.id, { confirmMaterialReplacement: false });
        await processVisitOutbox({ limit: 1, visiteId: visite.id }).catch(() => {});
      }
      const final = await getVisitUploadState(visite.id);
      if (final?.status === 'synced') {
        // Ne pas immobiliser tout le client sur 10 transferts photo à chaque
        // visite. Ces photos restent en file SQLite jusqu'à l'accusé serveur.
        try {
          await queueMissingVisitPhotos(visite.id);
          void processVisitPhotoOutbox({ limit: 10 }).catch(error =>
            console.warn('Envoi photo différé', error));
        } catch (photoError) {
          appendClientSyncError(bilan, nomVisite(visite), {
            message: `photos à préparer — ${String(photoError?.message || photoError)}`,
          });
        }
        const latestState = await readVisitSyncState(visite.id);
        const activity = getSaveActivity(visite.id);
        if (latestState.synchronized && activity.pending === 0 && !activity.lastError) bilan.envoyees.push(nomVisite(visite));
        else bilan.enAttente.push(nomVisite(visite));
      } else if (final && ['validation_error', 'rejected', 'conflict', 'auth_error'].includes(final.status)) {
        appendClientSyncError(bilan, nomVisite(visite), {
          message: serverFeedback(final) || 'refusée par l’Intranet',
          issues: serverViolationMessages(final),
        });
      } else {
        bilan.enAttente.push(nomVisite(visite));
      }
    } catch (error) {
      if (['material_replacement_confirmation_required', 'material_clear_confirmation_required'].includes(error?.code)) {
        bilan.aConfirmer.push(`${nomVisite(visite)} : confirmation du listing matériel requise, à faire depuis la visite.`);
      } else {
        appendClientSyncError(bilan, nomVisite(visite), error);
      }
    } finally {
      terminees += 1;
      progress(visite, 'Traitée');
    }
  }
  return bilan;
}


/**
 * Lecture seule, avant confirmation de « Synchroniser » : les visites d'un
 * site (ou d'un local) que la synchronisation enverra, classées comme dans
 * listerVisitesAEnvoyerClient. Ne crée rien ; le site peut ne pas être encore
 * présent sur l'Intranet (sa structure sera créée par la synchronisation).
 */
export async function apercuSynchronisationHierarchie({ siteId, installationId = null } = {}) {
  const db = await getDb();
  const rows = await db.getAllAsync(`
    SELECT v.id,v.site_id,v.installation_id,v.trame_id,v.statut,v.modifie_le,
      v.rowid AS local_rowid,s.nom_site,i.nom AS nom_local,v.date_visite,o.status AS envoi
    FROM visites v
    JOIN sites s ON s.id=v.site_id
    LEFT JOIN installations i ON i.id=v.installation_id
    LEFT JOIN api_visit_outbox o ON o.visite_id=v.id
    WHERE v.site_id=? AND (? IS NULL OR v.installation_id=?) AND NOT ${HISTORICAL_SQL}
    ORDER BY v.date_visite DESC,v.modifie_le DESC,v.rowid DESC`,
  [String(siteId), installationId == null ? null : String(installationId), installationId == null ? null : String(installationId)]);
  const aEnvoyer = [], enCours = [];
  for (const r of latestClientVisitsByLocalAndTemplate(rows)) {
    if (r.envoi === 'synced') {
      const state = await readVisitSyncState(r.id);
      const activity = getSaveActivity(r.id);
      if (activity.lastError) aEnvoyer.push({ ...r, needs_save: 1, needs_resend: state.changedSinceSync ? 1 : 0 });
      else if (state.changedSinceSync || activity.pending > 0) aEnvoyer.push({ ...r, needs_resend: 1 });
      else if (!state.synchronized) aEnvoyer.push({ ...r, needs_photos: 1 });
    } else if (['terminee', 'exportee', 'a_completer'].includes(r.statut)) aEnvoyer.push(r);
    else enCours.push(r);
  }
  return classerApercuSynchronisation(aEnvoyer, enCours);
}

// Common explicit entry point: site => all its locals, local => its parent
// and own visits, visit => its parent and exact visit (single-visit control
// keeps the existing relecture and finalization confirmation).
let hierarchySyncChain=Promise.resolve();
export function synchroniserHierarchieIntranet(scope){
  const task=hierarchySyncChain.catch(()=>{}).then(()=>syncHierarchy(scope));
  hierarchySyncChain=task.catch(()=>{});
  return task;
}
async function syncHierarchy({siteId,installationId=null,visiteId=null,onProgress=null}={}){
  const db=await getDb();
  if(visiteId){
    const v=await db.getFirstAsync('SELECT site_id,installation_id FROM visites WHERE id=?',[String(visiteId)]);
    if(!v)throw Error('Visite introuvable.');
    if((siteId&&String(siteId)!==String(v.site_id))||(installationId&&String(installationId)!==String(v.installation_id)))throw Error('Périmètre de synchronisation incohérent.');
    siteId=v.site_id;installationId=v.installation_id;
  }
  if(!siteId)throw Error('Site requis.');
  onProgress?.({phase:'Création et vérification du site et des locaux'});
  const structure=await ensureHierarchyStructure({siteId,installationId});
  const ready=new Set(structure.ready.map(String));
  const all=await listerVisitesAEnvoyerClient(structure.clientId);
  const matches=v=>String(v.site_id)===String(siteId)&&(!installationId||String(v.installation_id)===String(installationId))&&(!visiteId||String(v.id)===String(visiteId));
  const allowed=v=>matches(v)&&ready.has(String(v.installation_id));
  const pending=all.aEnvoyer.filter(allowed);
  const drafts=all.enCours.filter(matches);
  const already=all.dejaEnvoyees.filter(allowed);
  const bilan=pending.length?await envoyerVisitesClient(structure.clientId,{visiteIds:pending.map(v=>v.id),onProgress}):{envoyees:[],enAttente:[],aConfirmer:[],enErreur:[],total:0};
  for(const v of already){
    // Only clean acknowledged visits belong here. A change occurring after
    // the selection must wait for another explicit action; otherwise resume photos.
    if(await isSyncedVisitChangedLocally(v.id).catch(()=>true)){
      bilan.aConfirmer.push(nomVisite(v)+' : visite modifiée depuis la sélection ; relance son envoi pour créer une nouvelle version.');
      continue;
    }
    try{await queueMissingVisitPhotos(v.id);}catch(e){bilan.enErreur.push(nomVisite(v)+' : photos — '+String(e?.message||e));}
  }
  if(already.length)void processVisitPhotoOutbox({limit:10}).catch(()=>{});
  const parentConfirmed=structure.siteReady&&!structure.pending.length&&!structure.blocked.length;
  const ignored=all.aEnvoyer.filter(v=>matches(v)&&!allowed(v)).length;
  return {...bilan,structure,brouillons:drafts.length,visitesNonRattachees:ignored,
    dejaEnvoyees:already.length,parentConfirmed};
}
export function hierarchySyncMessage(result){
  const s=result.structure;
  return [
    'Site : '+(s.siteReady?'confirmé':'en attente'),
    'Locaux : '+s.ready.length+'/'+s.localCount+' confirmés',
    'Visites : '+result.envoyees.length+'/'+result.total+' envoyées, '+result.dejaEnvoyees+' déjà présentes',
    result.brouillons?result.brouillons+' visite(s) à finaliser (données conservées).':null,
    result.visitesNonRattachees?result.visitesNonRattachees+' visite(s) sans local confirmé.':null,
    s.pending.length?'Locaux en attente : '+s.pending.join(', '):null,
    ...s.blocked.map(x=>x.nom+' : '+x.reason),
    ...result.enAttente.map(x=>'Visite en attente : '+x),
    ...result.aConfirmer,...result.enErreur,
    'Les photos non confirmées poursuivent leur file d’envoi. Une nouvelle version de visite est créée uniquement sur envoi volontaire après modification.',
  ].filter(Boolean).join('\n');
}
