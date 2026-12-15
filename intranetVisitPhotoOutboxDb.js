import * as FileSystem from 'expo-file-system/legacy';
import { getDb } from './db.js';
import { inspectIntranetCriterionCandidate } from './intranetVisitPayload.js';
import { createIntranetUploadId, uploadProtectedVisitPhoto } from './symfonyApi.js';
import { getSnapshotUploadPhotos, recordPhotoAck, pruneObsoleteVisitSnapshots } from './intranetVisitSnapshotDb.js';

const listeners = new Set();
let revision = 0;
let processorPromise = null;
let acknowledgementTail = Promise.resolve();

// The three parallel HTTP uploads may finish together. Serialize only their
// SQLite ACK transactions; keep network concurrency and exact UUIDs unchanged.
function acknowledgePhotoInOrder(work) {
  const pending = acknowledgementTail.then(work);
  acknowledgementTail = pending.catch(() => {});
  return pending;
}

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
// Un passage du processeur n'envoie jamais plus de 10 photos. Les gros lots
// sont donc découpés en parties persistantes et reprennent là où ils se sont
// arrêtés. Dans chaque partie, trois transferts maximum sont simultanés.
export const PHOTO_UPLOAD_PART_SIZE = 10;
export const PHOTO_UPLOAD_CONCURRENCY = 3;
const RETRYABLE_HTTP = new Set([500, 502, 503, 504]);
const LOCAL_AUTH_ERRORS = new Set(['reactivation_required', 'dpop_key_missing', 'invalid_grant']);
const LOCAL_PHOTO_ERRORS = new Set([
  'photo_missing', 'photo_too_large', 'photo_local_missing',
  'photo_local_empty', 'photo_local_too_large', 'photo_local_invalid_uri',
  'photo_local_permission_denied', 'photo_upload_invalid_metadata',
  'secure_photo_upload_missing',
]);

function notify() {
  revision += 1;
  for (const listener of listeners) { try { listener(revision); } catch {} }
}
export function subscribeVisitPhotoOutbox(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function getVisitPhotoOutboxRevision() { return revision; }

function isoAfter(milliseconds) { return new Date(Date.now() + Math.max(1000, milliseconds)).toISOString(); }
function retryAfterMs(value) {
  if (value == null || value === '') return 60_000;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(1000, seconds * 1000);
  const at = Date.parse(String(value));
  return Number.isFinite(at) ? Math.max(1000, at - Date.now()) : 60_000;
}
function exponentialRetry(attempt) { return Math.min(15 * 60_000, Math.max(15_000, 15_000 * 2 ** Math.min(6, Math.max(0, attempt - 1)))); }
function violationsJson(error) { return error?.violations?.length ? JSON.stringify(error.violations) : null; }
function clean(value) { return value == null ? '' : String(value).trim(); }
function photoDescription(label) {
  const value = clean(String(label || '').split('||')[0]);
  return (value || 'Photo de visite').slice(0, 255);
}
function safePositiveId(value) {
  const raw = clean(value);
  return /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw)) ? raw : null;
}
function photoFile(uri) {
  const cleanUri = String(uri || '').split('?')[0].toLowerCase();
  if (cleanUri.endsWith('.png')) return { name: 'photo.png', type: 'image/png' };
  if (cleanUri.endsWith('.gif')) return { name: 'photo.gif', type: 'image/gif' };
  if (cleanUri.endsWith('.webp')) return { name: 'photo.webp', type: 'image/webp' };
  return { name: 'photo.jpg', type: 'image/jpeg' };
}

async function frozenPreparationDetails(db, visiteId) {
  const rows = await db.getAllAsync(`SELECT details_json FROM provenances
    WHERE entite_type='visite' AND entite_id=? AND origine='api_symfony' ORDER BY importe_le DESC`, [visiteId]);
  let preparation = null;
  for (const row of rows || []) {
    let details = null;
    try { details = JSON.parse(row.details_json || 'null'); } catch {}
    if (!details) continue;
    if (details.sourceType === 'imported_latest_visit') return null;
    if (details.sourceType === 'upload_binding') return details;
    if (details.sourceType === 'preparation_visite' && !preparation) preparation = details;
  }
  return preparation;
}

async function canonicalPhotoEntityKey(db, visiteId, entiteKey) {
  const key = clean(entiteKey);
  if (!key.startsWith('remarque||')) return key;
  const remarqueId = key.slice('remarque||'.length);
  if (!remarqueId) return key;
  const row = await db.getFirstAsync(`SELECT controle_key FROM remarques WHERE visite_id=? AND id=? LIMIT 1`, [visiteId, remarqueId]);
  return clean(row?.controle_key) || key;
}

async function resolvePhotoCriterion(db, visite, entiteKey) {
  const key = await canonicalPhotoEntityKey(db, visite.id, entiteKey);
  if (!key || !key.includes('||')) return null;
  const details = await frozenPreparationDetails(db, visite.id);
  const categories = Array.isArray(details?.trame?.categories) ? details.trame.categories : [];
  if (!categories.length) return null;
  const matches = [];
  for (const category of categories) {
    for (const subCategory of Array.isArray(category?.sousCategories) ? category.sousCategories : []) {
      for (const criterion of Array.isArray(subCategory?.criteres) ? subCategory.criteres : []) {
        const inspected = inspectIntranetCriterionCandidate(visite.trame_id, criterion,
          category?.nom, subCategory?.nom, details.trame);
        const resolved = inspected?.resolved;
        // MINI meter measurements and their separately editable opinions
        // belong to the same remote criterion. Keep either photo context,
        // including legacy storage aliases, without guessing by its label.
        const sources = [resolved, resolved?.opinionSource].filter(Boolean);
        if (!sources.some(source => (source.storageCodes || [source.sectionCode])
          .some(code => `${code}||${source.cle}` === key))) continue;
        const categorieId = safePositiveId(category?.id);
        const sousCategorieId = safePositiveId(subCategory?.id);
        const critereId = safePositiveId(criterion?.id);
        if (categorieId && sousCategorieId && critereId) matches.push({ categorieId, sousCategorieId, critereId });
      }
    }
  }
  const unique = new Map(matches.map((m) => [`${m.categorieId}:${m.sousCategorieId}:${m.critereId}`, m]));
  return unique.size === 1 ? [...unique.values()][0] : null;
}

export async function getVisitPhotoUploadSummary(visiteId) {
  if (!visiteId) return { total: 0, queued: 0, unscheduled: 0, pending: 0, sending: 0, synced: 0, failed: 0 };
  const db = await getDb();
  const row = await db.getFirstAsync(`SELECT
      COUNT(p.id) AS total,
      SUM(CASE WHEN o.photo_id IS NOT NULL THEN 1 ELSE 0 END) AS queued,
      SUM(CASE WHEN o.photo_id IS NULL THEN 1 ELSE 0 END) AS unscheduled,
      SUM(CASE WHEN o.status IN ('pending','retry') THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN o.status='sending' THEN 1 ELSE 0 END) AS sending,
      SUM(CASE WHEN o.status='synced' THEN 1 ELSE 0 END) AS synced,
      SUM(CASE WHEN o.status IN ('validation_error','rejected','auth_error') THEN 1 ELSE 0 END) AS failed
    FROM photos p LEFT JOIN api_visit_photo_outbox o ON o.photo_id=p.id WHERE p.visite_id=? AND p.inclure_export=1`, [String(visiteId)]);
  return Object.fromEntries(['total','queued','unscheduled','pending','sending','synced','failed'].map((key) => [key, Number(row?.[key] || 0)]));
}

export async function listVisitPhotoOutbox({ includeSynced = false } = {}) {
  const db = await getDb();
  return db.getAllAsync(`SELECT * FROM api_visit_photo_outbox ${includeSynced ? '' : "WHERE status<>'synced'"} ORDER BY queued_at,ordre`);
}

export async function queueMissingVisitPhotos(visiteId) {
  const db = await getDb();
  const visitUpload = await db.getFirstAsync(`SELECT envoi_id,visite_id,remote_client_id,remote_visit_id,status,payload_json FROM api_visit_outbox WHERE visite_id=?`, [String(visiteId)]);
  if (!visitUpload || visitUpload.status !== 'synced' || !visitUpload.remote_visit_id) return 0;
  const visite = await db.getFirstAsync(`SELECT * FROM visites WHERE id=?`, [String(visiteId)]);
  if (!visite) return 0;
  const currentPhotos = await db.getAllAsync(`SELECT * FROM photos WHERE visite_id=? AND inclure_export=1 ORDER BY cree_le,id`, [String(visiteId)]);
  const capturedPhotos = await getSnapshotUploadPhotos(visiteId, visitUpload);
  const currentIds = new Set(currentPhotos.map((photo) => String(photo.id)));
  // The automatic continuation belongs to the revision the technician sent.
  // New/retaken photos after its ACK require a new explicit synchronization.
  const photos = capturedPhotos == null ? currentPhotos : capturedPhotos.filter((photo) =>
    Number(photo.inclure_export) === 1 && currentIds.has(String(photo.id)));
  const existing = await db.getAllAsync(`SELECT photo_id,ordre FROM api_visit_photo_outbox WHERE visite_id=?`, [String(visiteId)]);
  const existingIds = new Set((existing || []).map((row) => String(row.photo_id)));
  let ordre = Math.max(0, ...(existing || []).map((row) => Number(row.ordre || 0)));
  let queued = 0;
  for (const photo of photos || []) {
    if (existingIds.has(String(photo.id))) continue;
    ordre += 1;
    if (ordre > 10000) break;
    const envoiPhotoId = await createIntranetUploadId();
    const criterion = await resolvePhotoCriterion(db, visite, photo.canonicalEntityKey || photo.entite_key);
    const inserted = await db.runAsync(`INSERT OR IGNORE INTO api_visit_photo_outbox(
        photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,description,ordre,grand_format,
        categorie_id,sous_categorie_id,critere_id,status,attempt_count,next_attempt_at
      ) SELECT ?,?,?,?,?,?,?,?,?,?,?,?, 'pending',0,NULL
        WHERE EXISTS(SELECT 1 FROM api_visit_outbox WHERE visite_id=? AND envoi_id=? AND remote_visit_id=? AND status='synced')`, [
      String(photo.id), String(visiteId), envoiPhotoId, String(visitUpload.remote_client_id), String(visitUpload.remote_visit_id),
      String(photo.uri), photoDescription(photo.label), ordre, 0,
      criterion?.categorieId || null, criterion?.sousCategorieId || null, criterion?.critereId || null,
      String(visiteId), String(visitUpload.envoi_id), String(visitUpload.remote_visit_id),
    ]);
    // A concurrent resend can retire the old ACK while this photo is being prepared.
    if(Number(inserted?.changes || 0)>0) queued += 1;
  }
  if (queued) notify();
  return queued;
}

export async function queueMissingSyncedVisitPhotos({ limitVisits = 40 } = {}) {
  const db = await getDb();
  // Chercher UNIQUEMENT les visites contenant une photo exportable non
  // enregistrée en outbox. L'ancien balayage des 40 visites récentes faisait
  // 80+ lectures SQLite et réindexait les mêmes photos toutes les 15 s.
  // Une visite ancienne n'est plus exclue juste parce que 40 visites plus
  // récentes ont été synchronisées depuis sa dernière photo.
  const visits = await db.getAllAsync(`
    SELECT o.visite_id FROM api_visit_outbox o
    WHERE o.status='synced' AND o.remote_visit_id IS NOT NULL
      AND EXISTS(SELECT 1 FROM api_visit_snapshots snapshot
        WHERE snapshot.envoi_id=o.envoi_id AND snapshot.visite_id=o.visite_id AND snapshot.status='synced')
      AND EXISTS (
        SELECT 1 FROM photos p
        JOIN api_visit_snapshots snapshot ON snapshot.envoi_id=o.envoi_id AND snapshot.visite_id=o.visite_id
        JOIN json_each(snapshot.state_json,'$.tables.photos') captured ON json_extract(captured.value,'$.id')=p.id
        WHERE p.visite_id=o.visite_id AND p.inclure_export=1
          AND json_extract(captured.value,'$.inclure_export')=1
          AND NOT EXISTS (
            SELECT 1 FROM api_visit_photo_outbox q WHERE q.photo_id=p.id
          )
      )
    ORDER BY o.synced_at DESC LIMIT ?`, [Math.max(1, Math.min(200, Number(limitVisits || 40)))]);
  let queued = 0;
  for (const row of visits || []) queued += await queueMissingVisitPhotos(row.visite_id);
  return queued;
}

async function markRetry(db, row, error, delay) {
  await db.runAsync(`UPDATE api_visit_photo_outbox SET status='retry',next_attempt_at=?,http_status=?,error_code=?,error_message=?,violations_json=?,updated_at=datetime('now') WHERE envoi_photo_id=?`,
    [isoAfter(delay), error?.status || null, error?.code || null, String(error?.message || 'Connexion indisponible'), violationsJson(error), row.envoi_photo_id]);
}
async function markTerminal(db, row, status, error) {
  await db.runAsync(`UPDATE api_visit_photo_outbox SET status=?,next_attempt_at=NULL,http_status=?,error_code=?,error_message=?,violations_json=?,updated_at=datetime('now') WHERE envoi_photo_id=?`,
    [status, error?.status || null, error?.code || null, String(error?.message || 'Photo refusée'), violationsJson(error), row.envoi_photo_id]);
}

export async function recoverInterruptedVisitPhotoUploads() {
  const db = await getDb();
  const result = await db.runAsync(`UPDATE api_visit_photo_outbox SET status='retry',next_attempt_at=datetime('now'),error_code='interrupted',error_message='Envoi photo interrompu avant confirmation : reprise idempotente.',updated_at=datetime('now') WHERE status='sending'`);
  if (Number(result?.changes || 0) > 0) notify();
}

async function sendPhotoRow(db, row) {
  // Check again immediately before upload: an opt-out may have occurred
  // after a previous queueing attempt or a network outage.
  const authorized = await db.getFirstAsync('SELECT inclure_export FROM photos WHERE id=?', [row.photo_id]);
  if (!authorized || Number(authorized.inclure_export) !== 1) {
    await db.runAsync("DELETE FROM api_visit_photo_outbox WHERE envoi_photo_id=? AND status<>'synced' AND attempt_count=0", [row.envoi_photo_id]);
    return { status: 'skipped_local_only' };
  }
  // A stale row selected before a resend must not claim a new revision's photo.
  const claimed = await db.runAsync(`UPDATE api_visit_photo_outbox SET status='sending',attempt_count=attempt_count+1,last_attempt_at=datetime('now'),error_code=NULL,error_message=NULL,violations_json=NULL,updated_at=datetime('now') WHERE envoi_photo_id=? AND status IN ('pending','retry')`, [row.envoi_photo_id]);
  if(Number(claimed?.changes || 0)!==1) return { status: 'skipped_retired_upload' };
  notify();
  try {
    const info = await FileSystem.getInfoAsync(row.uri);
    if (!info?.exists) throw Object.assign(new Error('Le fichier photo local est introuvable.'), { code: 'photo_missing' });
    if (Number(info.size || 0) > MAX_PHOTO_BYTES) throw Object.assign(new Error('La photo dépasse la limite Intranet de 10 Mio.'), { code: 'photo_too_large', status: 413 });

    // Keep the idempotency key and attachment metadata stable across retries.
    // The native HTTPS transport streams the file and refuses redirects.
    const fields = {
      envoiPhotoId: String(row.envoi_photo_id),
      description: String(row.description || ''),
      ordre: String(row.ordre),
      grandFormat: Number(row.grand_format) === 1 ? 'true' : 'false',
    };
    const criterionIds = [row.categorie_id, row.sous_categorie_id, row.critere_id];
    if (criterionIds.every((value) => value != null && value !== '')) {
      fields.categorieId = String(row.categorie_id);
      fields.sousCategorieId = String(row.sous_categorie_id);
      fields.critereId = String(row.critere_id);
    }
    const file = { uri: row.uri, ...photoFile(row.uri) };
    const clientId = encodeURIComponent(String(row.remote_client_id));
    const visitId = encodeURIComponent(String(row.remote_visit_id));
    const response = await uploadProtectedVisitPhoto(
      `/api/clients/${clientId}/visites/${visitId}/photos`, fields, file
    );
    if (String(response?.envoiPhotoId || '') !== String(row.envoi_photo_id)) throw Object.assign(new Error('Accusé photo Intranet incohérent : envoiPhotoId différent.'), { code: 'invalid_photo_ack' });
    if (typeof response?.rejoue !== 'boolean' || !safePositiveId(response?.photo?.id) || String(response?.photo?.visiteId || '') !== String(row.remote_visit_id)) {
      throw Object.assign(new Error('Accusé photo Intranet incomplet ou rattaché à une autre visite.'), { code: 'invalid_photo_ack' });
    }
    if (typeof db.withExclusiveTransactionAsync !== 'function')
      throw new Error('Transaction SQLite exclusive indisponible : confirmation photo à reprendre.');
    await acknowledgePhotoInOrder(() => db.withExclusiveTransactionAsync(async tx => {
      await tx.runAsync(`UPDATE api_visit_photo_outbox SET status='synced',next_attempt_at=NULL,http_status=?,error_code=NULL,error_message=NULL,violations_json=NULL,remote_photo_id=?,replayed=?,synced_at=datetime('now'),updated_at=datetime('now') WHERE envoi_photo_id=?`,
        [response.rejoue ? 200 : 201, String(response.photo.id), response.rejoue ? 1 : 0, row.envoi_photo_id]);
      const live = await tx.getFirstAsync('SELECT * FROM api_visit_photo_outbox WHERE envoi_photo_id=?', [row.envoi_photo_id]);
      // The captured transport also identifies a late ACK if a legacy build
      // deleted its local photo during POST. Never recapture current edits.
      const timestamp = new Date().toISOString();
      const acknowledged = live || { ...row, status: 'synced', next_attempt_at: null,
        attempt_count: Number(row.attempt_count || 0) + 1, last_attempt_at: timestamp,
        http_status: response.rejoue ? 200 : 201, error_code: null, error_message: null, violations_json: null,
        remote_photo_id: String(response.photo.id), replayed: response.rejoue ? 1 : 0,
        synced_at: timestamp, updated_at: timestamp };
      await recordPhotoAck(tx, acknowledged, { prune: false });
    }));
    notify();
    try { await pruneObsoleteVisitSnapshots(db, row.visite_id); } catch (error) {
      console.warn('Nettoyage des anciennes copies photo différé', error);
    }
    return { status: 'synced', response };
  } catch (error) {
    const status = Number(error?.status || 0);
    const localAuthFailure = LOCAL_AUTH_ERRORS.has(String(error?.code || ''));
    if (LOCAL_PHOTO_ERRORS.has(String(error?.code || ''))) await markTerminal(db, row, 'validation_error', error);
    else if (error?.code === 'http_redirect_blocked') await markTerminal(db, row, 'rejected', error);
    else if (error?.code === 'invalid_photo_ack') await markTerminal(db, row, 'rejected', error);
    else if (localAuthFailure || status === 401) await markTerminal(db, row, 'auth_error', error);
    else if (!status && error?.code !== 'photo_missing') await markRetry(db, row, error, exponentialRetry(Number(row.attempt_count || 0) + 1));
    else if (RETRYABLE_HTTP.has(status)) await markRetry(db, row, error, exponentialRetry(Number(row.attempt_count || 0) + 1));
    else if (status === 429) await markRetry(db, row, error, retryAfterMs(error.retryAfter));
    else if (status === 422) await markTerminal(db, row, 'validation_error', error);
    else await markTerminal(db, row, 'rejected', error);
    notify();
    return { status: 'error', error };
  }
}

function shouldPause(results) {
  return (results || []).some((result) => {
    if (result?.status !== 'error') return false;
    const status = Number(result?.error?.status || 0);
    const code = String(result?.error?.code || '');
    // A photo that is missing, oversized or has a revoked gallery permission
    // is a local repair item, not a reason to stop later photos in the batch.
    // A rejected acknowledgement may already represent a server-side upload:
    // preserve the UUID, stop retries of that row, but allow later photos.
    if (LOCAL_PHOTO_ERRORS.has(code) || code === 'http_redirect_blocked' || code === 'invalid_photo_ack') return false;
    return LOCAL_AUTH_ERRORS.has(code) || !status || status === 401 || status === 429 || RETRYABLE_HTTP.has(status);
  });
}

export async function processVisitPhotoOutbox({ limit = PHOTO_UPLOAD_PART_SIZE, visiteId = null } = {}) {
  if (processorPromise) return processorPromise;
  processorPromise = (async () => {
    const db = await getDb();
    await recoverInterruptedVisitPhotoUploads();
    const params = [];
    let filter = "status IN ('pending','retry') AND (next_attempt_at IS NULL OR datetime(next_attempt_at)<=datetime('now'))";
    if (visiteId) { filter += ' AND visite_id=?'; params.push(String(visiteId)); }

    // Même si un ancien appelant demande 30 ou 60 éléments, un passage reste
    // volontairement limité à une seule partie de 10 photos maximum.
    const requested = Math.max(1, Math.min(PHOTO_UPLOAD_PART_SIZE, Number(limit || PHOTO_UPLOAD_PART_SIZE)));
    params.push(requested);
    // Use a subquery so the legacy filter remains unchanged and unambiguous.
    const rows = await db.getAllAsync(`SELECT * FROM api_visit_photo_outbox
      WHERE ${filter} AND EXISTS(
        SELECT 1 FROM photos WHERE photos.id=api_visit_photo_outbox.photo_id
          AND photos.inclure_export=1
      ) ORDER BY queued_at,ordre LIMIT ?`, params);
    const results = [];
    for (let i = 0; i < rows.length; i += PHOTO_UPLOAD_CONCURRENCY) {
      const batch = await Promise.all(rows.slice(i, i + PHOTO_UPLOAD_CONCURRENCY).map((row) => sendPhotoRow(db, row)));
      results.push(...batch);
      if (shouldPause(batch)) break;
    }
    return results;
  })().finally(() => { processorPromise = null; });
  return processorPromise;
}

export async function syncVisitPhotosNow(visiteId) {
  await queueMissingVisitPhotos(visiteId);
  // Premier lot immédiat. Les lots suivants sont repris automatiquement par
  // IntranetVisitSyncRuntime sans recréer la visite Symfony.
  return processVisitPhotoOutbox({ visiteId, limit: PHOTO_UPLOAD_PART_SIZE });
}

export async function retryVisitPhotoUploadsNow(visiteId) {
  const db = await getDb();
  // Only explicit user action can retry a LOCAL validation error; generic HTTP
  // 422 and incoherent acknowledgements remain terminal.
  const localCodes = [...LOCAL_PHOTO_ERRORS];
  const placeholders = localCodes.map(() => '?').join(',');
  await db.runAsync(`UPDATE api_visit_photo_outbox
    SET status='pending',next_attempt_at=NULL,updated_at=datetime('now')
    WHERE visite_id=? AND (status IN ('retry','auth_error')
      OR (status='validation_error' AND error_code IN (${placeholders})))`,
    [String(visiteId), ...localCodes]);
  notify();
  return syncVisitPhotosNow(visiteId);
}
