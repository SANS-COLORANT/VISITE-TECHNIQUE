import { getDb } from './db.js';
import { buildIntranetVisitPayload, IntranetVisitValidationError, validateQueuedVisitMaterialSnapshot, inspectIntranetVisitWirePayload, INTRANET_MAX_BODY_BYTES } from './intranetVisitPayload.js';
import { createIntranetUploadId, sendClientVisits } from './symfonyApi.js';

const listeners = new Set();
let revision = 0;
let processorPromise = null;

function notify() {
  revision += 1;
  for (const listener of listeners) { try { listener(revision); } catch {} }
}
export function subscribeVisitOutbox(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function getVisitOutboxRevision() { return revision; }

const RETRYABLE_HTTP = new Set([500, 502, 503, 504]);
const LOCAL_AUTH_ERRORS = new Set(['reactivation_required', 'dpop_key_missing', 'invalid_grant']);
function isoAfter(milliseconds) { return new Date(Date.now() + Math.max(1000, milliseconds)).toISOString(); }
function retryAfterMs(value) {
  if (value == null || value === '') return 60_000;
  const seconds = Number(value);
  // Le contrat serveur demande de respecter Retry-After. Ne pas raccourcir une
  // attente longue : cela provoquerait des 429 supplémentaires et consommerait
  // inutilement de nouvelles preuves DPoP.
  if (Number.isFinite(seconds)) return Math.max(1000, seconds * 1000);
  const at = Date.parse(String(value));
  return Number.isFinite(at) ? Math.max(1000, at - Date.now()) : 60_000;
}
function exponentialRetry(attempt) { return Math.min(15 * 60_000, Math.max(15_000, 15_000 * 2 ** Math.min(6, Math.max(0, attempt - 1)))); }
function violationsJson(error) { return error?.violations?.length ? JSON.stringify(error.violations) : null; }

export async function getVisitUploadState(visiteId) {
  const db = await getDb();
  return db.getFirstAsync(`SELECT * FROM api_visit_outbox WHERE visite_id=?`, [String(visiteId)]);
}

/**
 * Durable comparison with the exact Symfony payload acknowledged by POST.
 * No new UUID, no POST and no mutation: changing any exported field makes
 * a previously synced visit visibly pending correction on the tablet.
 * A failed projection is also different (e.g. newly unmapped local data).
 */
export async function isSyncedVisitChangedLocally(visiteId, knownRow = null) {
  const row = knownRow || await getVisitUploadState(visiteId);
  if (!row || row.status !== 'synced') return false;
  try {
    const current = await buildIntranetVisitPayload(visiteId, row.envoi_id);
    return current.serialized !== row.payload_json;
  } catch {
    // Never mark the remote visit as current if the local edited state
    // cannot be projected safely into the known remote template.
    return true;
  }
}
export async function listVisitOutbox({ includeSynced = false } = {}) {
  const db = await getDb();
  return db.getAllAsync(`SELECT o.*,v.date_visite,s.nom_site,c.nom AS nom_client
    FROM api_visit_outbox o JOIN visites v ON v.id=o.visite_id JOIN sites s ON s.id=v.site_id JOIN clients c ON c.id=s.client_id
    ${includeSynced ? '' : "WHERE o.status<>'synced'"} ORDER BY o.queued_at`);
}

export async function finalizeVisitForUpload(visiteId) {
  const db = await getDb();
  const visit = await db.getFirstAsync(`SELECT id,statut FROM visites WHERE id=?`, [String(visiteId)]);
  if (!visit) throw new IntranetVisitValidationError(['Visite introuvable.']);
  if (['terminee', 'exportee'].includes(visit.statut)) return visit;
  if (!['en_cours', 'a_completer'].includes(visit.statut)) {
    throw new IntranetVisitValidationError([`Statut local « ${visit.statut} » non finalisable pour l’envoi Intranet.`]);
  }
  await db.runAsync(`UPDATE visites SET statut='terminee',modifie_le=datetime('now') WHERE id=?`, [String(visiteId)]);
  notify();
  return db.getFirstAsync(`SELECT id,statut FROM visites WHERE id=?`, [String(visiteId)]);
}

export async function previewVisitUpload(visiteId) {
  // UUID is required by the wire builder, but a preview must not allocate the
  // durable idempotency key. This fixed v4-shaped value is never persisted/sent.
  return buildIntranetVisitPayload(visiteId, '00000000-0000-4000-8000-000000000000');
}

export async function queueVisitUpload(visiteId, { replaceTerminal = false } = {}) {
  const db = await getDb();
  const visit = await db.getFirstAsync(`SELECT id,statut FROM visites WHERE id=?`, [visiteId]);
  if (!visit) throw new IntranetVisitValidationError(['Visite introuvable.']);
  if (!['terminee', 'exportee'].includes(visit.statut)) {
    throw new IntranetVisitValidationError(['Finalise la visite avant de l’envoyer. Le POST Intranet crée une nouvelle visite serveur et ne permet pas de mettre à jour progressivement une visite déjà créée.']);
  }
  const existing = await getVisitUploadState(visiteId);
  if (existing) {
    if (['pending', 'sending', 'retry'].includes(existing.status) || existing.status === 'synced') return existing;
    if (!replaceTerminal) return existing;
  }
  const envoiId = await createIntranetUploadId();
  const prepared = await buildIntranetVisitPayload(visiteId, envoiId);
  // Sur demande explicite du technicien, le listing matériel indiqué
  // est transmis tel quel même s'il diffère de la référence. Le diagnostic
  // reste disponible, sans être une barrière avant le POST Symfony V1.
  // L'idempotence (envoiId + JSON gelé) et le lien au client restent obligatoires.
  if (existing && replaceTerminal) await db.runAsync(`DELETE FROM api_visit_outbox WHERE visite_id=?`, [visiteId]);
  await db.runAsync(`INSERT INTO api_visit_outbox(
      envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,attempt_count,next_attempt_at
    ) VALUES(?,?,?,?,?,'pending',0,NULL)`,
    [envoiId, String(visiteId), prepared.remoteClientId, prepared.serialized, prepared.payloadBytes]);
  notify();
  return getVisitUploadState(visiteId);
}

/**
 * Explicit revision of an acknowledged METRA visit. Symfony V1 is create-only:
 * this deliberately creates another server visit, but never another local
 * visit. Every transport retry of this new revision keeps the same UUID/JSON.
 * Only the last ACK owned by this visit is used as the new source; the server's
 * synchronization-conflict guard still prevents superseding another technician.
 */
export async function queueModifiedVisitResend(visiteId, expectedEnvoiId) {
  const db = await getDb();
  const id = String(visiteId);
  const old = await getVisitUploadState(id);
  const fail = (message, code = 'resend_not_safe') => Object.assign(new Error(message), { code });
  if (!old || old.status !== 'synced' || !expectedEnvoiId || old.envoi_id !== expectedEnvoiId)
    throw fail('L’envoi de cette visite a changé. Actualise son état avant de renvoyer.');
  const sourceId = Number(old.remote_visit_id);
  if (!/^[1-9]\d*$/.test(String(old.remote_visit_id || '')) || !Number.isSafeInteger(sourceId))
    throw fail('Le dernier accusé Intranet ne contient pas un identifiant de visite valide.');
  const original = JSON.parse(old.payload_json);
  const originalWire = original?.visites?.length === 1 ? original.visites[0] : null;
  if (!originalWire || original.envoiId !== old.envoi_id)
    throw fail('L’ancien instantané Intranet est incomplet. Aucun nouvel envoi créé.');
  // Reuse the production serializer and its validation, before touching any
  // previous acknowledgement or photo queue. It rejects historical imports.
  const current = await buildIntranetVisitPayload(id, old.envoi_id);
  const payload = JSON.parse(current.serialized);
  const wire = payload?.visites?.length === 1 ? payload.visites[0] : null;
  if (!wire || String(current.remoteClientId) !== String(old.remote_client_id) ||
      String(wire.localId) !== String(originalWire.localId) ||
      String(wire.trameId) !== String(originalWire.trameId) ||
      String(wire.derniereVisiteIdSource ?? '') !== String(originalWire.derniereVisiteIdSource ?? ''))
    throw fail('La destination ou la référence de cette visite a changé. Aucun nouvel envoi créé.');
  if (current.serialized === old.payload_json) return old;
  const envoiId = await createIntranetUploadId();
  if (envoiId === old.envoi_id) throw fail('Le nouvel identifiant d’envoi doit être distinct.');
  // These are the only wire differences introduced by the resend itself.
  // The first-attempt preflight will rebuild this exact JSON from SQLite.
  payload.envoiId = envoiId;
  wire.derniereVisiteIdSource = sourceId;
  wire.statut = 'Terminé';
  const serialized = JSON.stringify(payload);
  const { payloadBytes } = inspectIntranetVisitWirePayload(serialized);
  if (payloadBytes > INTRANET_MAX_BODY_BYTES) throw fail('Envoi trop volumineux : maximum 5 Mio.');
  if (typeof db.withExclusiveTransactionAsync !== 'function')
    throw fail('Transaction SQLite exclusive indisponible : ancien envoi conservé.');

  await db.withExclusiveTransactionAsync(async tx => {
    const latest = await tx.getFirstAsync('SELECT * FROM api_visit_outbox WHERE visite_id=?', [id]);
    if (!latest || latest.status !== 'synced' || latest.envoi_id !== old.envoi_id ||
        latest.payload_json !== old.payload_json || String(latest.remote_visit_id) !== String(old.remote_visit_id))
      throw fail('Cette visite a déjà un nouvel envoi. Actualise son état.');
    const visit = await tx.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]);
    if (!visit || !['terminee','exportee','en_cours','a_completer'].includes(visit.statut) ||
        String(visit.api_remote_local_id) !== String(wire.localId) ||
        (visit.api_remote_trame_id && String(visit.api_remote_trame_id) !== String(wire.trameId)) ||
        (visit.api_remote_client_id && String(visit.api_remote_client_id) !== String(old.remote_client_id)) ||
        (visit.api_source_remote_visit_id && String(visit.api_source_remote_visit_id) !== String(originalWire.derniereVisiteIdSource ?? '')))
      throw fail('La visite ou son rattachement a changé. Aucun ancien envoi supprimé.');
    const ownershipError = await assertRowTargetsImportedClient(tx, latest, { recordError: false });
    if (ownershipError) throw ownershipError;
    const photoRows = await tx.getAllAsync('SELECT * FROM api_visit_photo_outbox WHERE visite_id=?', [id]);
    if (photoRows.some(p => p.status === 'sending'))
      throw fail('Un lot photo est encore en cours pour cette visite. Réessaie après ce lot.', 'resend_photo_busy');
    if (photoRows.some(p => String(p.remote_visit_id) !== String(old.remote_visit_id)))
      throw fail('La file photo contient une autre destination. Aucun rattachement modifié.');
    // Preserve the full previous server ACK, immutable JSON and photo ACKs.
    // No schema change: journal_modifications is already part of SQLite backups.
    await tx.runAsync(
      "INSERT INTO journal_modifications(id,entite_type,entite_id,action,visite_id,ancienne_valeur_json,nouvelle_valeur_json) VALUES(?,'visite',?,'intranet_resend',?,?,?)",
      ['intranet-resend:'+old.envoi_id,id,id,JSON.stringify({visitUpload:latest,photoUploads:photoRows}),
        JSON.stringify({envoiId,previousRemoteVisitId:String(sourceId)})]);
    await tx.runAsync("UPDATE visites SET api_source_remote_visit_id=?,statut=CASE WHEN statut='exportee' THEN 'exportee' ELSE 'terminee' END,modifie_le=datetime('now') WHERE id=?",
      [String(sourceId),id]);
    // Only the transport rows are reset. The original photos/files, visit,
    // fields, equipment and remarks remain untouched. After the new ACK, all
    // currently exportable photos will receive fresh photo upload IDs.
    await tx.runAsync('DELETE FROM api_visit_photo_outbox WHERE visite_id=?',[id]);
    const removed = await tx.runAsync("DELETE FROM api_visit_outbox WHERE visite_id=? AND envoi_id=? AND status='synced'",[id,old.envoi_id]);
    if (Number(removed?.changes) !== 1) throw fail('L’ancien envoi n’est plus disponible.');
    await tx.runAsync("INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,attempt_count,next_attempt_at) VALUES(?,?,?,?,?,'pending',0,NULL)",
      [envoiId,id,old.remote_client_id,serialized,payloadBytes]);
  });
  notify();
  return getVisitUploadState(id);
}

export async function discardTerminalVisitUpload(visiteId) {
  const db = await getDb();
  const row = await getVisitUploadState(visiteId);
  if (!row || ['pending', 'sending', 'retry', 'synced'].includes(row.status)) return false;
  if (['idempotency_conflict','invalid_ack','synchronization_conflict'].includes(row.error_code)) return false;
  await db.runAsync(`DELETE FROM api_visit_outbox WHERE visite_id=?`, [visiteId]);
  notify();
  return true;
}

async function markRetry(db, row, error, delay) {
  await db.runAsync(`UPDATE api_visit_outbox SET status='retry',next_attempt_at=?,http_status=?,error_code=?,error_message=?,violations_json=?,updated_at=datetime('now') WHERE envoi_id=?`,
    [isoAfter(delay), error?.status || null, error?.code || null, String(error?.message || 'Connexion indisponible'), violationsJson(error), row.envoi_id]);
}
async function markTerminal(db, row, status, error) {
  await db.runAsync(`UPDATE api_visit_outbox SET status=?,next_attempt_at=NULL,http_status=?,error_code=?,error_message=?,violations_json=?,updated_at=datetime('now') WHERE envoi_id=?`,
    [status, error?.status || null, error?.code || null, String(error?.message || 'Envoi refusé'), violationsJson(error), row.envoi_id]);
}

async function assertRowTargetsImportedClient(db, row, { recordError = true } = {}) {
  let payloadLocalId = null;
  try { payloadLocalId = JSON.parse(row.payload_json)?.visites?.[0]?.localId ?? null; } catch {}
  const linked = payloadLocalId == null ? null : await db.getFirstAsync(`SELECT l.remote_local_id
    FROM visites v
    JOIN sites local_site ON local_site.id=v.site_id
    JOIN api_client_links c ON c.local_client_id=local_site.client_id
    JOIN api_client_site_links cs ON cs.remote_client_id=c.remote_client_id AND cs.remote_present=1
    JOIN api_site_links remote_site ON remote_site.remote_site_id=cs.remote_site_id AND remote_site.remote_present=1
    JOIN api_local_links l ON l.remote_site_id=remote_site.remote_site_id AND l.remote_present=1
    WHERE v.id=? AND c.remote_client_id=?
      AND COALESCE(remote_site.local_site_id,cs.local_site_id)=local_site.id
      AND l.remote_local_id=?
      AND c.autorise=1
      AND (v.api_remote_local_id IS NULL OR trim(v.api_remote_local_id)='' OR v.api_remote_local_id=l.remote_local_id)
      AND (v.installation_id IS NULL OR (l.local_installation_id=v.installation_id AND EXISTS(SELECT 1 FROM installations i WHERE i.id=v.installation_id AND i.site_id=v.site_id)))
      LIMIT 1`, [String(row.visite_id), String(row.remote_client_id), String(payloadLocalId)]);
  if (linked) return null;
  const error = Object.assign(new Error(
    'Cet envoi ne correspond plus au client, au site ou au local Intranet importé lié à la visite. METRA bloque cet ancien envoi avant tout appel réseau.'
  ), { code: 'wrong_imported_client' });
  if (recordError) {
    await markTerminal(db, row, 'rejected', error);
    notify();
  }
  return error;
}

export async function recoverInterruptedVisitUploads() {
  const db = await getDb();
  const result = await db.runAsync(`UPDATE api_visit_outbox SET status='retry',next_attempt_at=datetime('now'),error_code='interrupted',error_message='Envoi interrompu avant confirmation : reprise idempotente.',updated_at=datetime('now') WHERE status='sending'`);
  if (Number(result?.changes || 0) > 0) notify();
}

async function sendRow(db, row) {
  const ownershipError = await assertRowTargetsImportedClient(db, row);
  if (ownershipError) return { status: 'error', row: await getVisitUploadState(row.visite_id), error: ownershipError };

  await db.runAsync(`UPDATE api_visit_outbox SET status='sending',attempt_count=attempt_count+1,last_attempt_at=datetime('now'),error_code=NULL,error_message=NULL,violations_json=NULL,updated_at=datetime('now') WHERE envoi_id=?`, [row.envoi_id]);
  notify();
  try {
    // Vérifie aussi les anciennes files d'attente issues d'un APK antérieur.
    // Un utilisateur ne peut plus autoriser une disparition silencieuse,
    // même si la file SQLite contenait déjà un JSON dangereux.
    await validateQueuedVisitMaterialSnapshot(row.visite_id, row.payload_json);
    if (Number(row.attempt_count || 0) === 0) {
      // Only before the FIRST possible HTTP POST: reject a stale local snapshot.
      // Never regenerate/recompare after an uncertain POST: replay must retain
      // the exact envoiId and bytes to receive Symfony's idempotent ACK.
      let current = null;
      try { current = await buildIntranetVisitPayload(row.visite_id, row.envoi_id); }
      catch (e) {
        const error = new Error('Visite modifiée ou devenue invalide depuis la mise en attente. Corrige puis recrée un envoi contrôlé ; aucun POST effectué.');
        error.code = 'queued_payload_stale';
        error.status = 422;
        error.issues = Array.isArray(e?.issues) ? e.issues : [String(e?.message || e)];
        throw error;
      }
      if (current.serialized !== row.payload_json) {
        const error = new Error('La visite a été modifiée après sa mise en attente offline. Cet ancien JSON ne sera pas envoyé ; aucun nouvel envoiId n est généré automatiquement.');
        error.code = 'queued_payload_stale';
        error.status = 422;
        throw error;
      }
    }
    const response = await sendClientVisits(row.remote_client_id, row.payload_json);
    if (String(response?.envoiId || '') !== String(row.envoi_id)) throw Object.assign(new Error('Accusé de réception Intranet incohérent : envoiId différent.'), { code: 'invalid_ack' });
    const visits = Array.isArray(response?.visites) ? response.visites : [];
    if (typeof response?.rejoue !== 'boolean') throw Object.assign(new Error('Accusé de réception Intranet incomplet : indicateur rejoue absent.'), { code: 'invalid_ack' });
    if (visits.length !== 1 || visits[0]?.index !== 0 || visits[0]?.id == null || visits[0]?.localId == null) throw Object.assign(new Error('Accusé de réception Intranet incomplet : visite, index ou local absent.'), { code: 'invalid_ack' });
    let expectedLocalId = null;
    try { expectedLocalId = JSON.parse(row.payload_json)?.visites?.[0]?.localId; } catch {}
    if (String(visits[0].localId) !== String(expectedLocalId)) throw Object.assign(new Error('Accusé de réception Intranet incohérent : localId différent.'), { code: 'invalid_ack' });
    await db.runAsync(`UPDATE api_visit_outbox SET status='synced',next_attempt_at=NULL,http_status=?,error_code=NULL,error_message=NULL,violations_json=NULL,remote_visit_id=?,replayed=?,synced_at=datetime('now'),updated_at=datetime('now') WHERE envoi_id=?`,
      [response?.rejoue ? 200 : 201, String(visits[0].id), response?.rejoue ? 1 : 0, row.envoi_id]);
    notify();
    return { status: 'synced', row: await getVisitUploadState(row.visite_id), response };
  } catch (error) {
    const status = Number(error?.status || 0);
    const localAuthFailure = LOCAL_AUTH_ERRORS.has(String(error?.code || ''));
    if (error?.code === 'http_redirect_blocked') await markTerminal(db, row, 'rejected', error);
    else if (error?.code === 'invalid_ack') await markTerminal(db, row, 'rejected', error);
    else if (localAuthFailure || status === 401) await markTerminal(db, row, 'auth_error', error);
    else if (!status || RETRYABLE_HTTP.has(status)) await markRetry(db, row, error, exponentialRetry(Number(row.attempt_count || 0) + 1));
    else if (status === 429) await markRetry(db, row, error, retryAfterMs(error.retryAfter));
    else if (status === 409 && error?.code === 'synchronization_conflict') await markTerminal(db, row, 'conflict', error);
    else if (status === 409) await markTerminal(db, row, 'rejected', error);
    else if (status === 422) await markTerminal(db, row, 'validation_error', error);
    else await markTerminal(db, row, 'rejected', error);
    notify();
    return { status: 'error', row: await getVisitUploadState(row.visite_id), error };
  }
}

export async function processVisitOutbox({ limit = 3, visiteId = null } = {}) {
  // L'action utilisateur doit traiter la visite demandée, et non la première
  // ligne globale déjà en attente (origine des 29 visites grises sur 37).
  // Un seul processeur global garde l'ordre, l'idempotence et la limite API.
  // Si le runtime traite déjà une autre visite, attendre sa fin puis cibler
  // la visite demandée. Ne pas conclure sur le résultat de l'autre visite.
  if (processorPromise) {
    const inFlight = processorPromise;
    await inFlight;
    if (visiteId) return processVisitOutbox({ limit, visiteId });
    return inFlight;
  }
  processorPromise = (async () => {
    const db = await getDb();
    await recoverInterruptedVisitUploads();
    const selected = visiteId == null ? null : String(visiteId);
    const args = selected ? [selected] : [];
    args.push(Math.max(1, Math.min(10, Number(limit || 3))));
    const rows = await db.getAllAsync(`SELECT * FROM api_visit_outbox
      WHERE status IN ('pending','retry') AND (next_attempt_at IS NULL OR datetime(next_attempt_at)<=datetime('now'))
      ${selected ? 'AND visite_id=?' : ''}
      ORDER BY queued_at LIMIT ?`, args);
    const results = [];
    // Sequential by design: safely below the server's 10 visit-send requests/minute
    // and simpler idempotent recovery after an uncertain mobile connection.
    for (const row of rows) {
      const result = await sendRow(db, row);
      results.push(result);
      const http = Number(result?.error?.status || 0);
      const auth = LOCAL_AUTH_ERRORS.has(String(result?.error?.code || ''));
      if (result?.status === 'error' && (auth || !http || http === 401 || http === 429 || RETRYABLE_HTTP.has(http))) break;
    }
    return results;
  })().finally(() => { processorPromise = null; });
  return processorPromise;
}

export async function retryVisitUploadNow(visiteId) {
  const db = await getDb();
  const row = await getVisitUploadState(visiteId);
  if (!row || !['retry', 'pending', 'auth_error'].includes(row.status)) return row;
  await db.runAsync(`UPDATE api_visit_outbox SET next_attempt_at=NULL,status='pending',updated_at=datetime('now') WHERE visite_id=?`, [visiteId]);
  notify();
  await processVisitOutbox({ limit: 1, visiteId });
  return getVisitUploadState(visiteId);
}
