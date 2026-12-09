/**
 * Lossless, visit-scoped counterpart of an immutable Intranet POST.
 *
 * Media are copied before taking a SQLite write lock. Only that staged state
 * may be acknowledged; an HTTP response must never snapshot newer local edits.
 * The wire payload remains the authority for the remote destination and ACK.
 */
import * as FileSystem from 'expo-file-system/legacy';
import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { buildIntranetVisitPayload } from './intranetVisitPayload.js';
import { notifyVisitLocalChange } from './visitLocalChanges.js';
import { cheminMediaRelatif } from './backupPolicy.js';

const FORMAT_VERSION = 1;
const DOCUMENT_PATH = '@documents/';
const SNAPSHOT_ROOT = 'visite-technique/photos/sync-snapshots/';
const RESTORE_ROOT = 'visite-technique/photos/sync-restored/';
const OWN_TABLES = Object.freeze([
  'champs_visite', 'controles_visite', 'reseaux', 'compteurs', 'materiel',
  'remarques', 'notes', 'photos', 'mesures', 'controles',
  'observations_equipement', 'observations_reseau', 'releves_compteur',
  'points_mesure_visite', 'pre_allumage_locaux', 'pre_allumage_rubriques',
  'remar_item_visits', 'remar_values', 'remar_report_focus',
  'api_visit_photo_references', 'api_visit_photo_local_choices',
]);
const OWN_ENTITIES = Object.freeze([
  ['reseau', 'reseaux'], ['compteur', 'compteurs'], ['materiel', 'materiel'],
  ['remarque', 'remarques'], ['photo', 'photos'], ['mesure', 'mesures'],
  ['controle', 'controles'], ['pre_allumage_local', 'pre_allumage_locaux'],
  ['pre_allumage_rubrique', 'pre_allumage_rubriques'], ['pre_allumage_champ', 'pre_allumage_champs'],
]);
const SHARED_TABLES = Object.freeze(['equipements', 'reseaux_site', 'compteurs_site', 'remar_items']);
const SHARED_TYPES = Object.freeze({
  equipements: 'equipement', reseaux_site: 'reseau_site',
  compteurs_site: 'compteur_site', remar_items: 'remar_item',
});
const VOLATILE = new Set([
  'modifie_le', 'observe_le', 'releve_le', 'importe_le', 'updated_at',
  'pinned_at', '__rowid',
]);
const REFERENCE_CACHE_TABLES = new Set(['api_visit_photo_references', 'api_visit_photo_local_choices']);
const clean = value => String(value ?? '').trim();
const now = () => new Date().toISOString();
const array = rows => Array.from(rows || []);
const unique = values => [...new Set(values.filter(Boolean).map(String))].sort();
const placeholders = count => Array(count).fill('?').join(',');

function failure(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}
function parse(value, fallback = null) {
  try { return JSON.parse(value); } catch { return fallback; }
}
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
}
function stable(value) { return JSON.stringify(ordered(value)); }
function rowContent(row) {
  return Object.fromEntries(Object.entries(rowJsonUris(row || {}, portableUri)).filter(([key]) => !VOLATILE.has(key)));
}
function documentRoot() {
  if (!FileSystem.documentDirectory) throw failure('snapshot_storage_unavailable', 'Le stockage privé de METRA est indisponible.');
  return FileSystem.documentDirectory;
}
function portableUri(uri) {
  const value = clean(uri);
  if (value.startsWith(DOCUMENT_PATH)) return value;
  if (FileSystem.documentDirectory && value.startsWith(FileSystem.documentDirectory))
    return DOCUMENT_PATH + value.slice(FileSystem.documentDirectory.length);
  // A restored backup may still contain the former device root inside JSON
  // references. Owned relative paths have the same identity on either device.
  const relative = cheminMediaRelatif(value, ['visite-technique/', 'metra-missions/']);
  if (relative) return DOCUMENT_PATH + relative;
  return value;
}
function resolveUri(uri) {
  const value = clean(uri);
  if (!value.startsWith(DOCUMENT_PATH)) return value;
  const relative = value.slice(DOCUMENT_PATH.length);
  let decoded = relative;
  try { decoded = decodeURIComponent(relative); }
  catch { if (/%(2f|5c|2e)/i.test(relative)) throw failure('snapshot_media_path_invalid', 'Le chemin d’une photo sauvegardée est invalide.'); }
  if (!relative || relative.startsWith('/') || /[\\\0?#]/.test(relative) ||
      relative.split('/').length !== decoded.split('/').length || decoded.includes('\\') ||
      decoded.split('/').some(part => part === '..' || part === '.'))
    throw failure('snapshot_media_path_invalid', 'Le chemin d’une photo sauvegardée est invalide.');
  return documentRoot() + relative;
}
function metaKeys(visiteId) {
  return ['signature_visite_' + visiteId, 'visit_prefill_done::' + visiteId,
    'visit_full_copy_done::' + visiteId, 'visit_pa_snapshot_done::' + visiteId];
}
function mapJsonUris(value, mapper) {
  if (Array.isArray(value)) return value.map(item => mapJsonUris(item, mapper));
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapJsonUris(item, mapper)]));
  if (typeof value !== 'string') return value;
  return value.startsWith(DOCUMENT_PATH) || /^file:\/\//i.test(value) ? mapper(value) : value;
}
function rowJsonUris(row, mapper) {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => {
    if (typeof value !== 'string' || !(key.endsWith('_json') || (key === 'valeur' && row.type_valeur === 'json'))) return [key, value];
    const parsed = parse(value);
    if (!parsed || typeof parsed !== 'object') return [key, value];
    return [key, JSON.stringify(mapJsonUris(parsed, mapper))];
  }));
}
function emptyFieldRow(table, row) {
  if (table === 'champs_visite') return !clean(row.valeur);
  if (table === 'controles_visite') return !clean(row.avis) && !clean(row.commentaire);
  if (table === 'notes') return !clean(row.contenu);
  return false;
}
function normalizeState(state, media = [], { includePaths = false } = {}) {
  const files = new Map(media.map(photo => [String(photo.id), photo]));
  // Looking at the historical photo reference may pin/download a cache or
  // change the local reference being consulted. Neither is a visit edit.
  const tables = Object.fromEntries(Object.entries(state.tables || {})
    .filter(([table]) => includePaths || !REFERENCE_CACHE_TABLES.has(table)).map(([table, rows]) => [
    table, array(rows).filter(row => includePaths || !emptyFieldRow(table, row)).map(row => {
      const result = rowContent(row);
      if (table === 'photos') {
        const file = files.get(String(row.id));
        const uri = portableUri(row.uri);
        const known = file && [file.originalUri, file.restoredUri].filter(Boolean).map(portableUri).includes(uri);
        result.uri = !includePaths && known ? 'photo:' + row.id + ':' + file.bytes + ':' + file.md5 : uri;
      }
      return result;
    }),
  ]));
  const visit = rowContent(state.visit);
  delete visit.progression_pct;
  // Prefill markers prevent later reinjection. They are restored, but are not
  // a user edit and therefore do not turn an acknowledged visit grey.
  const meta = array(state.meta).filter(row => row.key === 'signature_visite_' + state.visit.id);
  return { version: FORMAT_VERSION, visit, tables,
    shared: Object.fromEntries(Object.entries(state.shared || {}).map(([table, rows]) => [table, array(rows).map(rowContent)])),
    meta };
}
function fingerprint(state, media) { return stable(normalizeState(state, media)); }
function guard(state) { return stable(normalizeState(state, [], { includePaths: true })); }
function overrideVisit(state, overrides = {}) {
  for (const key of Object.keys(overrides)) {
    if (!['api_source_remote_visit_id', 'statut'].includes(key))
      throw failure('snapshot_override_invalid', 'Une identité de visite ne peut pas être remplacée pendant la capture.');
  }
  if ('statut' in overrides && !['terminee', 'exportee'].includes(overrides.statut))
    throw failure('snapshot_override_invalid', 'Le statut préparé pour l’envoi est invalide.');
  state.visit = { ...state.visit, ...overrides };
  return state;
}
async function rowsForIds(db, table, column, values, extra = '', extraParams = []) {
  const ids = unique(values), result = [];
  for (let offset = 0; offset < ids.length; offset += 200) {
    const chunk = ids.slice(offset, offset + 200);
    result.push(...await db.getAllAsync('SELECT * FROM ' + table + ' WHERE ' + column +
      ' IN (' + placeholders(chunk.length) + ')' + extra, [...chunk, ...extraParams]));
  }
  return result;
}
async function polymorphicRows(db, table, owners) {
  const result = [];
  for (const [type, ids] of owners)
    result.push(...await rowsForIds(db, table, 'entite_id', ids, ' AND entite_type=?', [type]));
  return result;
}
function ownOwners(state) {
  return [['visite', [state.visit.id]], ...OWN_ENTITIES.map(([type, table]) =>
    [type, array(state.tables[table]).map(row => row.id)])];
}
function sharedOwners(shared) {
  return SHARED_TABLES.map(table => [SHARED_TYPES[table], array(shared[table]).map(row => row.id)]);
}
async function readContext(db, state) {
  const visit = state.visit;
  const reserves = array(await db.getAllAsync(
    'SELECT r.* FROM reserves_suivi r LEFT JOIN visites v ON v.id=r.source_visite_id ' +
    'WHERE r.site_id=? AND (r.source_visite_id=? OR v.installation_id=?)',
    [visit.site_id, visit.id, visit.installation_id]));
  const events = [];
  for (const row of reserves) events.push(...await db.getAllAsync(
    'SELECT rowid AS __rowid,* FROM historique_reserves WHERE reserve_id=?', [row.id]));
  const lineage = array(await db.getAllAsync(
    "SELECT p.* FROM provenances p WHERE p.entite_type='reserve_lignee' AND p.origine='retrait_visite' " +
    "AND (p.reference_externe=? OR EXISTS(SELECT 1 FROM remarques r JOIN visites v ON v.id=r.visite_id " +
    'WHERE r.id=p.entite_id AND v.site_id=? AND v.installation_id=?))',
    [visit.id, visit.site_id, visit.installation_id]));
  const lineageActions = array(await db.getAllAsync(
    "SELECT p.*,r.visite_id AS __visite_id FROM provenances p JOIN remarques r ON p.entite_type='remarque' AND r.id=p.entite_id " +
    "JOIN visites v ON v.id=r.visite_id WHERE p.origine='reprise_remarque_precedente' AND v.site_id=? AND v.installation_id=?",
    [visit.site_id, visit.installation_id]));
  const equipmentEvents = array(await db.getAllAsync(
    'SELECT rowid AS __rowid,* FROM historique_equipements WHERE source_visite_id=?', [visit.id]));
  const sharedMembership = Object.fromEntries(await Promise.all(SHARED_TABLES.map(async table =>
    [table, (await db.getAllAsync('SELECT id FROM ' + table + ' WHERE installation_id=?', [visit.installation_id])).map(row => row.id)])));
  return { lineage, lineageActions, sharedMembership, followup: { reserves, events, equipmentEvents } };
}
async function readState(db, visiteId, { context = false } = {}) {
  const visit = await db.getFirstAsync('SELECT * FROM visites WHERE id=?', [visiteId]);
  if (!visit) throw failure('snapshot_visit_missing', 'Cette visite n’existe plus sur la tablette.');
  const tables = Object.fromEntries(await Promise.all(OWN_TABLES.map(async table =>
    [table, array(await db.getAllAsync('SELECT * FROM ' + table + ' WHERE visite_id=?', [visiteId]))])));
  tables.pre_allumage_champs = array(await db.getAllAsync(
    'SELECT c.* FROM pre_allumage_champs c JOIN pre_allumage_rubriques r ON r.id=c.rubrique_id WHERE r.visite_id=?', [visiteId]));
  tables.photos = tables.photos.map(row => ({ ...row, uri: portableUri(row.uri) }));
  const state = { version: FORMAT_VERSION, visit, tables, shared: {}, meta: [] };
  const owners = ownOwners(state);
  tables.attributs_libres = await polymorphicRows(db, 'attributs_libres', owners);
  tables.provenances = await polymorphicRows(db, 'provenances', owners);

  const itemIds = unique([...tables.remar_item_visits.map(row => row.item_id),
    ...tables.remar_values.filter(row => row.owner_type === 'item').map(row => row.owner_id)]);
  const items = await rowsForIds(db, 'remar_items', 'id', itemIds);
  const equipmentIds = unique([...tables.materiel.map(row => row.equipement_id),
    ...tables.observations_equipement.map(row => row.equipement_id),
    ...tables.mesures.map(row => row.equipement_id), ...tables.controles.map(row => row.equipement_id),
    ...tables.remar_report_focus.map(row => row.equipement_id),
    ...tables.remar_values.filter(row => row.owner_type === 'equipement').map(row => row.owner_id),
    ...items.map(row => row.parent_equipement_id)]);
  const networkIds = unique([...tables.reseaux.map(row => row.reseau_site_id),
    ...tables.observations_reseau.map(row => row.reseau_site_id),
    ...tables.mesures.map(row => row.reseau_id), ...tables.controles.map(row => row.reseau_id),
    ...items.map(row => row.parent_reseau_id)]);
  const meterIds = unique([...tables.compteurs.map(row => row.compteur_site_id),
    ...tables.releves_compteur.map(row => row.compteur_site_id), ...tables.mesures.map(row => row.compteur_id)]);
  const [equipment, networks, meters, uses] = await Promise.all([
    rowsForIds(db, 'equipements', 'id', equipmentIds), rowsForIds(db, 'reseaux_site', 'id', networkIds),
    rowsForIds(db, 'compteurs_site', 'id', meterIds), rowsForIds(db, 'equipement_trames', 'equipement_id', equipmentIds),
  ]);
  state.shared = { equipements: equipment, reseaux_site: networks, compteurs_site: meters,
    remar_items: items, equipement_trames: uses };
  state.shared.attributs_libres = await polymorphicRows(db, 'attributs_libres', sharedOwners(state.shared));
  state.shared.provenances = await polymorphicRows(db, 'provenances', sharedOwners(state.shared));
  for (const table of Object.keys(state.tables)) state.tables[table] = state.tables[table].map(row => rowJsonUris(row, portableUri));
  for (const table of Object.keys(state.shared)) state.shared[table] = state.shared[table].map(row => rowJsonUris(row, portableUri));
  state.meta = array(await db.getAllAsync('SELECT * FROM _meta WHERE key IN (' + placeholders(metaKeys(visiteId).length) + ')', metaKeys(visiteId)));
  if (context) Object.assign(state, await readContext(db, state));
  return state;
}
async function ensureNoPendingPhoto(db, visiteId) {
  const rows = await db.getAllAsync("SELECT value FROM _meta WHERE key LIKE 'photo_pending::%'");
  if (rows.some(row => String(parse(row.value, {})?.visiteId || '') === String(visiteId)))
    throw failure('snapshot_photo_save_pending', 'Une photo est encore en cours d’enregistrement. Attends sa sauvegarde avant de continuer.');
}
async function fileDigest(uri) {
  const info = await FileSystem.getInfoAsync(resolveUri(uri), { md5: true, size: true });
  if (!info?.exists || info.isDirectory || !Number.isFinite(Number(info.size)) || Number(info.size) <= 0 || !clean(info.md5))
    throw failure('snapshot_photo_missing', 'Une photo de cette visite est absente ou illisible. La visite est conservée sans modification.');
  return { bytes: Number(info.size), md5: String(info.md5).toLowerCase() };
}
async function checkedCopy(from, to, expected = null) {
  const original = expected || await fileDigest(from);
  await FileSystem.copyAsync({ from: resolveUri(from), to: resolveUri(to) });
  const copied = await fileDigest(to);
  if (copied.bytes !== original.bytes || copied.md5 !== original.md5)
    throw failure('snapshot_photo_corrupt', 'La copie de sécurité d’une photo ne correspond pas à son original. Aucune donnée n’a été annulée.');
  return copied;
}
async function removeDirectory(uri) {
  if (uri) await FileSystem.deleteAsync(resolveUri(uri), { idempotent: true }).catch(() => {});
}

/** Stage native files without holding a SQLite write transaction. */
export async function captureStage(db, visiteId, envoiId, payloadJson, { visitOverrides = {} } = {}) {
  const id = clean(visiteId), upload = clean(envoiId);
  const payload = parse(payloadJson);
  if (!id || !upload || payload?.envoiId !== upload)
    throw failure('snapshot_payload_invalid', 'L’instantané ne correspond pas à cet envoi Intranet.');
  await ensureNoPendingPhoto(db, id);
  const state = overrideVisit(await readState(db, id, { context: true }), visitOverrides);
  const before = guard(state), capturedAt = now();
  const media = [];
  const directory = DOCUMENT_PATH + SNAPSHOT_ROOT + encodeURIComponent(upload) + '/' + encodeURIComponent(createId()) + '/';
  try {
    if (state.tables.photos.length) await FileSystem.makeDirectoryAsync(resolveUri(directory), { intermediates: true });
    for (const photo of state.tables.photos) {
      const extension = clean(photo.uri).split(/[?#]/)[0].match(/\.(jpe?g|png|webp|gif|heic|heif)$/i)?.[0] || '.jpg';
      const copyUri = directory + encodeURIComponent(photo.id) + extension.toLowerCase();
      const digest = await checkedCopy(photo.uri, copyUri);
      // Protect against a replacement occurring while native copyAsync runs.
      const after = await fileDigest(photo.uri);
      if (after.bytes !== digest.bytes || after.md5 !== digest.md5)
        throw failure('snapshot_changed_during_capture', 'La photo a changé pendant la préparation de l’envoi. Relance la synchronisation.');
      media.push({ id: photo.id, originalUri: portableUri(photo.uri), copyUri, ...digest });
    }
    const current = overrideVisit(await readState(db, id), visitOverrides);
    if (guard(current) !== before)
      throw failure('snapshot_changed_during_capture', 'La visite a changé pendant la préparation de l’envoi. Relance la synchronisation.');
    return { visiteId: id, envoiId: upload, payloadJson, state, media, directory, capturedAt,
      visitOverrides: { ...visitOverrides }, guardJson: before, fingerprintJson: fingerprint(state, media) };
  } catch (error) {
    await removeDirectory(directory);
    throw error;
  }
}

/** Called inside the same transaction that freezes the outgoing wire JSON. */
export async function saveQueuedSnapshot(tx, stage) {
  if (!stage?.state || stage.state.visit.id !== stage.visiteId)
    throw failure('snapshot_stage_invalid', 'La capture locale de cet envoi est invalide.');
  await ensureNoPendingPhoto(tx, stage.visiteId);
  const current = overrideVisit(await readState(tx, stage.visiteId), stage.visitOverrides);
  if (guard(current) !== stage.guardJson)
    throw failure('snapshot_changed_during_capture', 'La visite a changé avant sa mise en file. Relance la synchronisation.');
  const projected = await buildIntranetVisitPayload(stage.visiteId, stage.envoiId, { db: tx });
  if (projected.serialized !== stage.payloadJson)
    throw failure('snapshot_payload_changed', 'Les données locales ne correspondent plus à l’envoi préparé. Relance la synchronisation.');
  const existing = await tx.getFirstAsync('SELECT * FROM api_visit_snapshots WHERE envoi_id=?', [stage.envoiId]);
  if (existing) {
    if (existing.visite_id !== stage.visiteId || existing.payload_json !== stage.payloadJson ||
        existing.fingerprint_json !== stage.fingerprintJson)
      throw failure('snapshot_idempotency_conflict', 'Cette clé d’envoi possède déjà un autre instantané local.');
    return existing;
  }
  await tx.runAsync('INSERT INTO api_visit_snapshots(envoi_id,visite_id,format_version,payload_json,state_json,fingerprint_json,' +
    'media_json,status,captured_at,updated_at) VALUES(?,?,?,?,?,?,?,\'queued\',?,?)',
    [stage.envoiId, stage.visiteId, FORMAT_VERSION, stage.payloadJson, JSON.stringify(stage.state), stage.fingerprintJson,
      JSON.stringify(stage.media), stage.capturedAt, stage.capturedAt]);
  return tx.getFirstAsync('SELECT * FROM api_visit_snapshots WHERE envoi_id=?', [stage.envoiId]);
}

/** Safe both after a failed transaction and after a successful queue commit. */
export async function discardSnapshotStage(stage) {
  if (!stage?.directory) return;
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT media_json FROM api_visit_snapshots WHERE envoi_id=?', [stage.envoiId]);
  if (row && array(parse(row.media_json, [])).some(photo => String(photo.copyUri || '').startsWith(stage.directory))) return;
  await removeDirectory(stage.directory);
}

export async function markSnapshotAcknowledged(tx, outboxRow, remoteVisitId) {
  const row = await tx.getFirstAsync('SELECT * FROM api_visit_snapshots WHERE envoi_id=? AND visite_id=?',
    [outboxRow.envoi_id, outboxRow.visite_id]);
  if (!row) return false; // A pending upload created by an older installed build.
  if (row.payload_json !== outboxRow.payload_json || (row.remote_visit_id && String(row.remote_visit_id) !== String(remoteVisitId)))
    throw failure('snapshot_ack_mismatch', 'L’accusé de réception ne correspond pas à la capture locale de cet envoi.');
  const timestamp = now();
  await tx.runAsync("UPDATE api_visit_snapshots SET status='synced',remote_visit_id=?,acknowledged_at=COALESCE(acknowledged_at,?),updated_at=? WHERE envoi_id=?",
    [String(remoteVisitId), timestamp, timestamp, outboxRow.envoi_id]);
  return true;
}

async function snapshotForRow(db, visiteId, outboxRow) {
  if (!outboxRow?.envoi_id || String(outboxRow.visite_id) !== String(visiteId)) return null;
  const row = await db.getFirstAsync('SELECT * FROM api_visit_snapshots WHERE envoi_id=? AND visite_id=?',
    [outboxRow.envoi_id, visiteId]);
  if (!row) return null;
  if (row.payload_json !== outboxRow.payload_json || Number(row.format_version) !== FORMAT_VERSION)
    throw failure('snapshot_format_invalid', 'L’instantané conservé ne correspond pas à la version de cet envoi.');
  const state = parse(row.state_json), media = parse(row.media_json);
  if (state?.version !== FORMAT_VERSION || state?.visit?.id !== String(visiteId) || !Array.isArray(media))
    throw failure('snapshot_format_invalid', 'L’instantané conservé est incomplet. Aucune donnée n’a été modifiée.');
  const ackRows = await db.getAllAsync('SELECT row_json FROM api_visit_snapshot_photo_acks WHERE envoi_id=? ORDER BY photo_id', [row.envoi_id]);
  const photoAcks = ackRows.map(ack => parse(ack.row_json)).filter(Boolean).map(ack => ({ ...ack, uri: resolveUri(ack.uri) }));
  const byId = new Map(media.map(file => [String(file.id), file]));
  const photos = array(state.tables.photos).map(photo => {
    const file = byId.get(String(photo.id));
    if (!file) throw failure('snapshot_media_missing', 'La copie de sécurité d’une photo est absente de cet instantané.');
    return { ...photo, uri: resolveUri(file.copyUri), originalUri: resolveUri(file.originalUri),
      bytes: file.bytes, md5: file.md5,
      canonicalEntityKey: clean(photo.entite_key).startsWith('remarque||')
        ? clean(array(state.tables.remarques).find(remark => String(remark.id) === clean(photo.entite_key).slice('remarque||'.length))?.controle_key) || photo.entite_key
        : photo.entite_key };
  });
  return { envoiId: row.envoi_id, visiteId: row.visite_id, remoteVisitId: row.remote_visit_id,
    payloadJson: row.payload_json, capturedAt: row.captured_at, acknowledgedAt: row.acknowledged_at,
    state, photos, photoAcks, media, status: row.status, fingerprintJson: row.fingerprint_json };
}

export async function getAcknowledgedVisitSnapshot(visiteId, { db = null } = {}) {
  const connection = db || await getDb();
  const outbox = await connection.getFirstAsync('SELECT * FROM api_visit_outbox WHERE visite_id=?', [visiteId]);
  if (outbox?.status !== 'synced') return null;
  const snapshot = await snapshotForRow(connection, visiteId, outbox);
  if (!snapshot) return null;
  if (snapshot.status !== 'synced' || String(snapshot.remoteVisitId) !== String(outbox.remote_visit_id))
    throw failure('snapshot_ack_mismatch', 'La capture locale n’a pas reçu le même accusé que cette visite.');
  return snapshot;
}

/** null explicitly means a pre-feature upload without a trustworthy capture. */
export async function isSnapshotChanged(visiteId, outboxRow = null, { db = null } = {}) {
  const connection = db || await getDb();
  const row = outboxRow || await connection.getFirstAsync('SELECT * FROM api_visit_outbox WHERE visite_id=?', [visiteId]);
  const snapshot = await snapshotForRow(connection, visiteId, row);
  if (!snapshot) return null;
  return fingerprint(await readState(connection, visiteId), snapshot.media) !== snapshot.fingerprintJson;
}

export async function getSnapshotUploadPhotos(visiteId, outboxRow = null) {
  const db = await getDb();
  const row = outboxRow || await db.getFirstAsync('SELECT * FROM api_visit_outbox WHERE visite_id=?', [visiteId]);
  const snapshot = await snapshotForRow(db, visiteId, row);
  return snapshot ? snapshot.photos : null;
}

/** Separate rows avoid lost ACKs when several photo POSTs finish together. */
export async function recordPhotoAck(db, photoRow, { prune = true } = {}) {
  const candidates = await db.getAllAsync(
    "SELECT * FROM api_visit_snapshots WHERE visite_id=? AND status='synced' AND remote_visit_id=?",
    [photoRow.visite_id, String(photoRow.remote_visit_id)]);
  if (!candidates.length) return false;
  if (candidates.length !== 1)
    throw failure('snapshot_photo_ack_mismatch', 'Plusieurs captures locales correspondent à cet accusé photo.');
  const snapshotRow = candidates[0];
  const state = parse(snapshotRow.state_json, {});
  const expected = array(state.tables?.photos).find(photo => String(photo.id) === String(photoRow.photo_id) && Number(photo.inclure_export) === 1);
  const media = array(parse(snapshotRow.media_json, [])).find(photo => String(photo.id) === String(photoRow.photo_id));
  if (!expected || !media || portableUri(photoRow.uri) !== media.copyUri ||
      photoRow.status !== 'synced' || !clean(photoRow.remote_photo_id))
    throw failure('snapshot_photo_ack_mismatch', 'L’accusé photo ne correspond pas aux photos de cet envoi.');
  const payload = JSON.stringify({ ...photoRow, uri: portableUri(photoRow.uri) });
  const prior = await db.getFirstAsync('SELECT row_json FROM api_visit_snapshot_photo_acks WHERE envoi_id=? AND photo_id=?',
    [snapshotRow.envoi_id, photoRow.photo_id]);
  if (prior) {
    const old = parse(prior.row_json, {});
    if (String(old.envoi_photo_id) !== String(photoRow.envoi_photo_id) || String(old.remote_photo_id) !== String(photoRow.remote_photo_id))
      throw failure('snapshot_photo_ack_mismatch', 'Une autre photo distante a déjà été confirmée pour cet instantané.');
  } else {
    await db.runAsync('INSERT OR IGNORE INTO api_visit_snapshot_photo_acks(envoi_id,photo_id,row_json,acknowledged_at) VALUES(?,?,?,?)',
      [snapshotRow.envoi_id, photoRow.photo_id, payload, now()]);
    // Another completion may have inserted the same photo while awaiting SQL.
    const saved = parse((await db.getFirstAsync('SELECT row_json FROM api_visit_snapshot_photo_acks WHERE envoi_id=? AND photo_id=?',
      [snapshotRow.envoi_id, photoRow.photo_id]))?.row_json, {});
    if (String(saved.envoi_photo_id) !== String(photoRow.envoi_photo_id) || String(saved.remote_photo_id) !== String(photoRow.remote_photo_id))
      throw failure('snapshot_photo_ack_mismatch', 'Un autre accusé photo a été enregistré pendant la confirmation.');
  }
  if (prune) {
    const confirmed = await db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshot_photo_acks WHERE envoi_id=?', [snapshotRow.envoi_id]);
    if (Number(confirmed?.n || 0) >= array(state.tables?.photos).filter(photo => Number(photo.inclure_export) === 1).length)
      await pruneObsoleteVisitSnapshots(db, photoRow.visite_id).catch(() => {});
  }
  return true;
}

function uncertainPhoto(row) {
  return ['pending', 'sending', 'retry', 'auth_error'].includes(row.status) ||
    ['idempotency_conflict', 'invalid_ack', 'invalid_photo_ack', 'http_redirect_blocked', 'synchronization_conflict'].includes(row.error_code) ||
    (row.status !== 'synced' && Number(row.attempt_count || 0) > 0 && !row.http_status);
}
async function restoreAvailability(db, visiteId, expectedEnvoiId = null) {
  const row = await db.getFirstAsync('SELECT * FROM api_visit_outbox WHERE visite_id=?', [visiteId]);
  if (!row || row.status !== 'synced')
    return { available: false, code: 'snapshot_no_ack', reason: 'Termine la synchronisation en cours avant d’annuler les modifications.' };
  if (expectedEnvoiId && row.envoi_id !== expectedEnvoiId)
    return { available: false, code: 'snapshot_ack_changed', reason: 'Une autre version a été synchronisée. Rouvre le menu pour vérifier la version à restaurer.' };
  const snapshot = await snapshotForRow(db, visiteId, row);
  if (!snapshot)
    return { available: false, code: 'snapshot_legacy_unavailable', reason: 'Cette synchronisation ancienne ne possède pas de copie locale complète. La prochaine synchronisation créera un point de restauration.' };
  if (snapshot.status !== 'synced' || String(snapshot.remoteVisitId) !== String(row.remote_visit_id))
    return { available: false, code: 'snapshot_ack_mismatch', reason: 'L’accusé de réception de cette version doit être vérifié avant de la restaurer.' };
  const expected = new Set(snapshot.photos.filter(photo => Number(photo.inclure_export) === 1).map(photo => String(photo.id)));
  const confirmed = new Set(snapshot.photoAcks.filter(photo =>
    photo.status === 'synced' && String(photo.remote_visit_id) === String(row.remote_visit_id) && clean(photo.remote_photo_id))
    .map(photo => String(photo.photo_id)));
  if ([...expected].some(id => !confirmed.has(id)))
    return { available: false, code: 'snapshot_photos_not_acknowledged', reason: 'Les photos de cette version doivent toutes être confirmées sur l’Intranet avant son rétablissement.' };
  const transports = await db.getAllAsync('SELECT * FROM api_visit_photo_outbox WHERE visite_id=?', [visiteId]);
  if (transports.some(uncertainPhoto))
    return { available: false, code: 'snapshot_photo_transport_active', reason: 'Un envoi de photo est en cours ou son résultat reste à vérifier. Termine cette synchronisation avant d’annuler les modifications.' };
  if (transports.some(photo => photo.status === 'synced' &&
    (!expected.has(String(photo.photo_id)) || String(photo.remote_visit_id) !== String(row.remote_visit_id))))
    return { available: false, code: 'snapshot_photo_version_mismatch', reason: 'Une photo confirmée appartient à une autre version de cette visite. La restauration locale seule ne peut pas annuler cet envoi.' };
  return { available: true, reason: null, envoiId: row.envoi_id, acknowledgedAt: snapshot.acknowledgedAt, row, snapshot };
}

export async function getSnapshotRestoreAvailability(visiteId, outboxRow = null) {
  const result = await restoreAvailability(await getDb(), visiteId, outboxRow?.envoi_id || null);
  const { row, snapshot, ...publicResult } = result;
  return publicResult;
}

const REFERENCE_QUERIES = Object.freeze({
  equipements: [
    ['materiel', 'equipement_id'], ['observations_equipement', 'equipement_id'],
    ['mesures', 'equipement_id'], ['controles', 'equipement_id'], ['remar_report_focus', 'equipement_id'],
  ],
  reseaux_site: [['reseaux', 'reseau_site_id'], ['observations_reseau', 'reseau_site_id'], ['mesures', 'reseau_id'], ['controles', 'reseau_id']],
  compteurs_site: [['compteurs', 'compteur_site_id'], ['releves_compteur', 'compteur_site_id'], ['mesures', 'compteur_id']],
  remar_items: [['remar_item_visits', 'item_id']],
});
async function otherVisitUses(db, table, id, visiteId) {
  for (const [source, column] of REFERENCE_QUERIES[table]) {
    if (await db.getFirstAsync('SELECT 1 AS found FROM ' + source + ' WHERE ' + column + '=? AND visite_id<>? LIMIT 1', [id, visiteId]))
      return true;
  }
  if (table === 'equipements' || table === 'remar_items') {
    if (await db.getFirstAsync('SELECT 1 AS found FROM remar_values WHERE owner_type=? AND owner_id=? AND visite_id<>? LIMIT 1',
      [table === 'equipements' ? 'equipement' : 'item', id, visiteId])) return true;
  }
  if (table === 'equipements' || table === 'reseaux_site') {
    const column = table === 'equipements' ? 'parent_equipement_id' : 'parent_reseau_id';
    if (await db.getFirstAsync('SELECT 1 AS found FROM remar_items i JOIN remar_item_visits p ON p.item_id=i.id ' +
      'WHERE i.' + column + '=? AND p.visite_id<>? LIMIT 1', [id, visiteId])) return true;
  }
  return false;
}
function sharedConflict() {
  return failure('snapshot_shared_data_changed', 'Un équipement, réseau ou compteur modifié est aussi utilisé par une autre visite, ou son origine ne permet pas de l’annuler isolément. Aucune donnée n’a été modifiée.');
}
function sameRows(a, b) { return stable(array(a).map(rowContent)) === stable(array(b).map(rowContent)); }

/** Build the complete plan before changing any shared row. Never guess ownership. */
async function sharedRestorePlan(db, snapshot, current) {
  const original = snapshot.state, id = original.visit.id;
  const restore = [], retire = [];
  for (const table of SHARED_TABLES) {
    const oldIds = new Set(array(original.shared[table]).map(row => String(row.id)));
    for (const previous of array(original.shared[table])) {
      if (previous.installation_id !== original.visit.installation_id) throw sharedConflict();
      const present = await db.getFirstAsync('SELECT * FROM ' + table + ' WHERE id=?', [previous.id]);
      if (present && present.installation_id !== original.visit.installation_id) throw sharedConflict();
      const type = SHARED_TYPES[table];
      const owners = [[type, [previous.id]]];
      const oldAttributes = array(original.shared.attributs_libres).filter(row => row.entite_type === type && row.entite_id === previous.id);
      const oldProvenances = array(original.shared.provenances).filter(row => row.entite_type === type && row.entite_id === previous.id);
      const attributes = await polymorphicRows(db, 'attributs_libres', owners);
      const provenances = await polymorphicRows(db, 'provenances', owners);
      const uses = table === 'equipements' ? await rowsForIds(db, 'equipement_trames', 'equipement_id', [previous.id]) : [];
      const oldUses = array(original.shared.equipement_trames).filter(row => row.equipement_id === previous.id);
      if (stable(rowContent(present)) === stable(rowContent(previous)) &&
          sameRows(attributes, oldAttributes) && sameRows(provenances, oldProvenances) && sameRows(uses, oldUses)) continue;
      if (await otherVisitUses(db, table, previous.id, id)) throw sharedConflict();
      // A newer manual equipment-history action is evidence outside this
      // visit, even if no other visit currently references the equipment.
      if (table === 'equipements' && await db.getFirstAsync(
        'SELECT 1 AS found FROM historique_equipements WHERE equipement_id=? AND COALESCE(source_visite_id,\'\')<>? ' +
        'AND julianday(date_evenement)>=julianday(?) LIMIT 1', [previous.id, id, snapshot.capturedAt])) throw sharedConflict();
      restore.push({ table, previous, type, attributes: oldAttributes, provenances: oldProvenances, uses: oldUses });
    }
    for (const added of array(current.shared[table]).filter(row => !oldIds.has(String(row.id)))) {
      if (added.installation_id !== original.visit.installation_id) throw sharedConflict();
      const existed = array(original.sharedMembership?.[table]).map(String).includes(String(added.id));
      if (existed) {
        // listerCompteurs injects every active persistent meter on each read.
        // Merely deleting its visit row would silently recreate it next time.
        if (table === 'compteurs_site' && Number(added.actif) === 1) throw sharedConflict();
        continue;
      }
      if (!original.sharedMembership || await otherVisitUses(db, table, added.id, id)) throw sharedConflict();
      retire.push({ table, id: added.id });
    }
  }
  return { restore, retire };
}
function checkedColumns(row) {
  const keys = Object.keys(row || {}).filter(key => !key.startsWith('__'));
  if (!keys.length || keys.some(key => !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)))
    throw failure('snapshot_row_invalid', 'Une ligne de la sauvegarde est invalide.');
  return keys;
}
async function insertRow(db, table, row) {
  row = rowJsonUris(row, resolveUri);
  const keys = checkedColumns(row);
  await db.runAsync('INSERT INTO ' + table + '(' + keys.join(',') + ') VALUES(' + placeholders(keys.length) + ')',
    keys.map(key => row[key] ?? null));
}
async function updateRow(db, table, row) {
  row = rowJsonUris(row, resolveUri);
  const keys = checkedColumns(row).filter(key => key !== 'id');
  await db.runAsync('UPDATE ' + table + ' SET ' + keys.map(key => key + '=?').join(',') + ' WHERE id=?',
    [...keys.map(key => row[key] ?? null), row.id]);
}
async function applySharedPlan(db, plan) {
  for (const entry of plan.restore) {
    const exists = await db.getFirstAsync('SELECT id FROM ' + entry.table + ' WHERE id=?', [entry.previous.id]);
    if (exists) await updateRow(db, entry.table, entry.previous);
    else await insertRow(db, entry.table, entry.previous);
    for (const table of ['attributs_libres', 'provenances']) {
      await db.runAsync('DELETE FROM ' + table + ' WHERE entite_type=? AND entite_id=?', [entry.type, entry.previous.id]);
      for (const row of table === 'attributs_libres' ? entry.attributes : entry.provenances) await insertRow(db, table, row);
    }
    if (entry.table === 'equipements') {
      await db.runAsync('DELETE FROM equipement_trames WHERE equipement_id=?', [entry.previous.id]);
      for (const row of entry.uses) await insertRow(db, 'equipement_trames', row);
    }
  }
  for (const entry of plan.retire)
    await db.runAsync('UPDATE ' + entry.table + ' SET ' + (entry.table === 'equipements' ? "statut='retire'" : 'actif=0') + ' WHERE id=?', [entry.id]);
}

async function restoreLineage(db, snapshot, current) {
  const original = snapshot.state, id = original.visit.id;
  const old = new Map(array(original.lineage).map(row => [row.id, row]));
  const present = new Set(array(current.lineage).map(row => row.id));
  for (const row of array(current.lineage))
    if (row.reference_externe === id && !old.has(row.id)) await db.runAsync('DELETE FROM provenances WHERE id=?', [row.id]);
  const previousActions = new Set(array(original.lineageActions).map(row => row.id));
  // Deleting a remark can leave its provenance without a polymorphic FK.
  // Baseline/current IDs still prove which visit owned those action records.
  const ownRemarkIds = unique([...original.tables.remarques, ...current.tables.remarques].map(row => row.id));
  const orphanAware = await rowsForIds(db, 'provenances', 'entite_id', ownRemarkIds,
    " AND entite_type='remarque' AND origine='reprise_remarque_precedente'");
  const allActions = new Map(array(current.lineageActions).map(row => [row.id, row]));
  for (const action of orphanAware) allActions.set(action.id, { ...action, __visite_id: id });
  const actions = [...allActions.values()].filter(row => !previousActions.has(row.id));
  for (const row of old.values()) {
    if (present.has(row.id)) continue;
    const cancelledHere = actions.some(action => action.__visite_id === id &&
      array(parse(action.details_json, {})?.retraitsAnnules).some(retrait => retrait.id === row.id));
    const laterElsewhere = actions.some(action => action.__visite_id !== id &&
      parse(action.details_json, {})?.ligneeId === row.entite_id);
    if (!cancelledHere) {
      if (laterElsewhere) continue;
      throw failure('snapshot_lineage_changed', 'Le suivi d’une ancienne remarque a changé sans origine identifiable. La restauration ne peut pas annuler cette action de façon sûre.');
    }
    // A later explicit reprise elsewhere must keep its authority over this
    // lineage. Restoring one visit never recreates that other visit's tombstone.
    if (!laterElsewhere) await insertRow(db, 'provenances', row);
  }
}

async function compensateFollowup(db, snapshot, current) {
  const original = snapshot.state, id = original.visit.id;
  const oldRows = new Map(array(original.followup?.reserves).map(row => [row.id, row]));
  const oldEvents = new Set(array(original.followup?.events).map(row => row.id));
  const oldRemarks = new Map(array(original.tables.remarques).map(row => [row.id, row]));
  for (const row of array(current.followup?.reserves)) {
    const events = array(current.followup?.events).filter(event => event.reserve_id === row.id);
    const ownNew = events.filter(event => event.source_visite_id === id && !oldEvents.has(event.id));
    if (!ownNew.length) continue;
    const before = oldRows.get(row.id);
    if (!before && row.source_visite_id === id && !oldRemarks.has(row.source_remarque_id)) {
      if (events.some(event => event.source_visite_id !== id)) throw failure('snapshot_followup_changed',
        'Le suivi d’une remarque ajoutée a été modifié ailleurs. Il ne peut pas être supprimé par l’annulation de cette visite.');
      await db.runAsync('DELETE FROM historique_reserves WHERE reserve_id=?', [row.id]);
      await db.runAsync('DELETE FROM reserves_suivi WHERE id=?', [row.id]);
      continue;
    }
    const first = ownNew.slice().sort((a, b) => Number(a.__rowid) - Number(b.__rowid))[0];
    const originalRemark = oldRemarks.get(row.source_remarque_id);
    const validStatus = status => ['ouverte', 'levee', 'archivee'].includes(status);
    let status = before?.statut || first.ancien_statut ||
      (originalRemark?.intranet_etat_avancement === 'Terminé' ? 'levee'
        : originalRemark?.intranet_etat_avancement === 'Annulé' ? 'archivee' : 'ouverte');
    let closedAt = before?.levee_le ?? null, archivedAt = before?.archivee_le ?? null;
    const independent = events.filter(event => !oldEvents.has(event.id) &&
      event.source_visite_id !== id && validStatus(event.nouveau_statut))
      .sort((a, b) => Number(a.__rowid) - Number(b.__rowid));
    if (!independent.length && validStatus(first.ancien_statut) && first.ancien_statut !== status) {
      // The cancelled action itself proves a prior reopening. A different
      // unrecorded closure/archive has no trustworthy date to restore.
      if (first.ancien_statut !== 'ouverte')
        throw failure('snapshot_followup_changed', 'Le suivi a changé indépendamment de cette visite et sa date de traitement ne peut pas être rétablie avec certitude.');
      status = 'ouverte'; closedAt = null; archivedAt = null;
    }
    // Replay independent status actions even when they precede the treatment
    // being cancelled. A later note/text edit does not itself close a reserve.
    for (const event of independent) {
      status = event.nouveau_statut;
      if (status === 'ouverte') { closedAt = null; archivedAt = null; }
      else if (!clean(event.date_evenement))
        throw failure('snapshot_followup_changed', 'Une action indépendante du suivi ne possède pas de date vérifiable.');
      else if (status === 'levee') closedAt = event.date_evenement;
      else archivedAt = event.date_evenement;
    }
    if (status === 'ouverte') { closedAt = null; archivedAt = null; }
    await db.runAsync('UPDATE reserves_suivi SET statut=?,levee_le=?,archivee_le=?,modifie_le=? WHERE id=?',
      [status, closedAt, archivedAt, now(), row.id]);
    if (!before && originalRemark) await db.runAsync('UPDATE reserves_suivi SET poste=?,prestation=? WHERE id=?',
      [originalRemark.poste || 'Observation', originalRemark.prestation || '', row.id]);
    // The full discarded state is archived in journal_modifications below.
    // Preserve independent later events, including manual Pilotage reopening.
    for (const event of ownNew) {
      if (event.type_evenement === 'creation' && oldRemarks.has(row.source_remarque_id)) continue;
      await db.runAsync('DELETE FROM historique_reserves WHERE id=? AND source_visite_id=?', [event.id, id]);
    }
  }
  const oldEquipmentEvents = new Set(array(original.followup?.equipmentEvents).map(row => row.id));
  for (const event of array(current.followup?.equipmentEvents))
    if (!oldEquipmentEvents.has(event.id)) await db.runAsync('DELETE FROM historique_equipements WHERE id=? AND source_visite_id=?', [event.id, id]);
}

async function restoreOwnedRows(db, snapshot, current, restoredFiles) {
  const state = snapshot.state, id = state.visit.id;
  const ownerIds = new Map();
  for (const [type, ids] of [...ownOwners(current), ...ownOwners(state)])
    ownerIds.set(type, unique([...(ownerIds.get(type) || []), ...ids]));
  for (const [type, ids] of ownerIds) {
    for (let offset = 0; offset < ids.length; offset += 200) {
      const chunk = ids.slice(offset, offset + 200);
      for (const table of ['attributs_libres', 'provenances'])
        await db.runAsync('DELETE FROM ' + table + ' WHERE entite_type=? AND entite_id IN (' + placeholders(chunk.length) + ')', [type, ...chunk]);
    }
  }
  await db.runAsync('DELETE FROM pre_allumage_champs WHERE rubrique_id IN (SELECT id FROM pre_allumage_rubriques WHERE visite_id=?)', [id]);
  // Delete child structures first. Legacy tables have no foreign keys and
  // therefore need the same explicit ownership restriction.
  const deleteOrder = ['remar_report_focus', 'remar_item_visits', 'remar_values',
    'pre_allumage_rubriques', 'pre_allumage_locaux', ...OWN_TABLES.filter(table =>
      !['remar_report_focus', 'remar_item_visits', 'remar_values', 'pre_allumage_rubriques', 'pre_allumage_locaux'].includes(table))];
  for (const table of deleteOrder) await db.runAsync('DELETE FROM ' + table + ' WHERE visite_id=?', [id]);
  await updateRow(db, 'visites', state.visit);
  const insertOrder = ['pre_allumage_locaux', 'pre_allumage_rubriques', 'pre_allumage_champs',
    ...OWN_TABLES.filter(table => !['pre_allumage_locaux', 'pre_allumage_rubriques'].includes(table)),
    'attributs_libres', 'provenances'];
  for (const table of insertOrder) {
    for (const original of array(state.tables[table])) {
      if ('visite_id' in original && original.visite_id !== id)
        throw failure('snapshot_owner_invalid', 'Une ligne sauvegardée appartient à une autre visite.');
      const row = table === 'photos' ? { ...original, uri: resolveUri(restoredFiles.get(String(original.id))) } : original;
      await insertRow(db, table, row);
    }
  }
  await db.runAsync('DELETE FROM _meta WHERE key IN (' + placeholders(metaKeys(id).length) + ')', metaKeys(id));
  for (const row of array(state.meta)) {
    if (!metaKeys(id).includes(row.key)) throw failure('snapshot_owner_invalid', 'Un réglage sauvegardé ne concerne pas cette visite.');
    await insertRow(db, '_meta', row);
  }
  // These ACKs belong to the immutable sent version, even if deleting a local
  // photo previously cascaded its live outbox row.
  await db.runAsync('DELETE FROM api_visit_photo_outbox WHERE visite_id=?', [id]);
  for (const row of snapshot.photoAcks) await insertRow(db, 'api_visit_photo_outbox', row);
}

/** Restore exactly one acknowledged local version; no HTTP request is made. */
export async function restoreAcknowledgedVisitSnapshot(visiteId, expectedEnvoiId) {
  const db = await getDb();
  if (!clean(expectedEnvoiId)) throw failure('snapshot_expected_ack_required', 'La version à restaurer doit être identifiée explicitement.');
  const availability = await restoreAvailability(db, visiteId, expectedEnvoiId);
  if (!availability.available) throw failure(availability.code, availability.reason);
  const snapshot = availability.snapshot;
  if (fingerprint(snapshot.state, snapshot.media) !== snapshot.fingerprintJson)
    throw failure('snapshot_integrity_failed', 'La copie locale de cette synchronisation est incohérente. Aucune donnée n’a été annulée.');
  await ensureNoPendingPhoto(db, visiteId);
  const before = await readState(db, visiteId, { context: true });
  const identity = ['id', 'site_id', 'installation_id', 'trame_id', 'api_remote_client_id', 'api_remote_local_id', 'api_remote_trame_id'];
  if (identity.some(key => (before.visit[key] ?? null) !== (snapshot.state.visit[key] ?? null)))
    throw failure('snapshot_owner_invalid', 'Le client, le local ou la trame de cette visite a changé. La restauration ne peut pas déplacer des données.');
  await sharedRestorePlan(db, snapshot, before); // Refuse ambiguous ownership before copying large files.
  const beforeGuard = guard(before);
  const directory = DOCUMENT_PATH + RESTORE_ROOT + encodeURIComponent(visiteId) + '/' + encodeURIComponent(createId()) + '/';
  const restoredFiles = new Map();
  const media = snapshot.media.map(row => ({ ...row }));
  let committed = false;
  try {
    if (media.length) await FileSystem.makeDirectoryAsync(resolveUri(directory), { intermediates: true });
    for (const file of media) {
      const extension = clean(file.copyUri).match(/\.(jpe?g|png|webp|gif|heic|heif)$/i)?.[0] || '.jpg';
      const destination = directory + encodeURIComponent(file.id) + extension;
      const expected = { bytes: Number(file.bytes), md5: clean(file.md5).toLowerCase() };
      const baseline = await fileDigest(file.copyUri);
      if (baseline.bytes !== expected.bytes || baseline.md5 !== expected.md5)
        throw failure('snapshot_photo_corrupt', 'Une copie de sécurité photo est endommagée. Aucune donnée n’a été annulée.');
      await checkedCopy(file.copyUri, destination, expected);
      file.restoredUri = destination;
      restoredFiles.set(String(file.id), destination);
    }
    if (typeof db.withExclusiveTransactionAsync !== 'function')
      throw failure('snapshot_transaction_unavailable', 'La restauration nécessite une transaction SQLite isolée.');
    await db.withExclusiveTransactionAsync(async tx => {
      const latest = await restoreAvailability(tx, visiteId, expectedEnvoiId);
      if (!latest.available) throw failure(latest.code, latest.reason);
      if (latest.snapshot.fingerprintJson !== snapshot.fingerprintJson || latest.snapshot.payloadJson !== snapshot.payloadJson)
        throw failure('snapshot_ack_changed', 'La version synchronisée a changé pendant la préparation.');
      await ensureNoPendingPhoto(tx, visiteId);
      const current = await readState(tx, visiteId, { context: true });
      if (guard(current) !== beforeGuard)
        throw failure('snapshot_changed_during_restore', 'Une nouvelle saisie a été enregistrée pendant la préparation. Aucune modification n’a été annulée.');
      const plan = await sharedRestorePlan(tx, snapshot, current);
      await tx.runAsync('INSERT INTO journal_modifications(id,entite_type,entite_id,action,visite_id,ancienne_valeur_json,nouvelle_valeur_json,cree_le) ' +
        "VALUES(?,'visite',?,'intranet_restore',?,?,?,?)", [createId(), visiteId, visiteId, JSON.stringify(current),
          JSON.stringify({ envoiId: snapshot.envoiId, remoteVisitId: snapshot.remoteVisitId, capturedAt: snapshot.capturedAt }), now()]);
      await restoreLineage(tx, snapshot, current);
      await compensateFollowup(tx, snapshot, current);
      await applySharedPlan(tx, plan);
      await restoreOwnedRows(tx, snapshot, current, restoredFiles);
      await tx.runAsync('UPDATE api_visit_snapshots SET media_json=?,updated_at=? WHERE envoi_id=?',
        [JSON.stringify(media), now(), snapshot.envoiId]);
      const projected = await buildIntranetVisitPayload(visiteId, expectedEnvoiId, { db: tx });
      if (projected.serialized !== snapshot.payloadJson)
        throw failure('snapshot_projection_mismatch', 'La visite rétablie ne reproduit pas exactement la version envoyée. L’annulation a été abandonnée sans modifier les données.');
      const restored = await readState(tx, visiteId);
      if (fingerprint(restored, media) !== snapshot.fingerprintJson)
        throw failure('snapshot_restore_mismatch', 'La vérification de la visite restaurée a échoué. Les modifications locales sont conservées.');
      // Expo opens a separate native connection for exclusive transactions;
      // foreign_keys may be disabled there even when the shared handle has it.
      // Explicit deletion ordering plus this check make both modes equivalent.
      if ((await tx.getAllAsync('PRAGMA foreign_key_check')).length)
        throw failure('snapshot_foreign_key_failed', 'La vérification des liens entre les données a échoué. Les modifications locales sont conservées.');
      // Repeated restoration must not accumulate working copies. Schedule
      // only files created by an earlier restoration; ordinary photos and
      // the immutable acknowledged baseline are never included here.
      for (const photo of current.tables.photos) {
        const path = portableUri(photo.uri);
        if (path.startsWith(DOCUMENT_PATH + RESTORE_ROOT))
          await tx.runAsync('INSERT OR IGNORE INTO api_visit_snapshot_gc(path,visite_id,scheduled_at) VALUES(?,?,?)',
            [path, visiteId, now()]);
      }
    });
    committed = true;
    notifyVisitLocalChange(visiteId, { restored: true });
    await pruneObsoleteVisitSnapshots(db, visiteId).catch(() => {});
    return { restored: true, visiteId, envoiId: expectedEnvoiId };
  } finally {
    if (!committed) await removeDirectory(directory);
  }
}

function photosAcknowledged(snapshot) {
  const expected = snapshot.photos.filter(photo => Number(photo.inclure_export) === 1);
  const confirmed = new Set(snapshot.photoAcks.filter(row => row.status === 'synced' &&
    clean(row.remote_photo_id) && String(row.remote_visit_id) === String(snapshot.remoteVisitId)).map(row => String(row.photo_id)));
  return expected.every(photo => confirmed.has(String(photo.id)));
}
async function scheduleSnapshotFiles(db, visiteId, media) {
  for (const file of media) {
    const copy = portableUri(file.copyUri);
    if (!copy.startsWith(DOCUMENT_PATH + SNAPSHOT_ROOT))
      throw failure('snapshot_gc_path_invalid', 'Un chemin de copie privée inattendu empêche le nettoyage.');
    const paths = [copy];
    if (file.restoredUri && portableUri(file.restoredUri).startsWith(DOCUMENT_PATH + RESTORE_ROOT))
      paths.push(portableUri(file.restoredUri));
    for (const path of paths) await db.runAsync(
      'INSERT OR IGNORE INTO api_visit_snapshot_gc(path,visite_id,scheduled_at) VALUES(?,?,?)', [path, visiteId, now()]);
  }
}

/**
 * Called only in the terminal-discard transaction while transport evidence is
 * still present. An uncertain/retried POST can never authorize file retirement.
 * The native GC is drained after a later fully acknowledged synchronization.
 */
export async function retireNeverSentSnapshot(tx, outboxRow) {
  const live = await tx.getFirstAsync('SELECT * FROM api_visit_outbox WHERE envoi_id=? AND visite_id=?',
    [outboxRow.envoi_id, outboxRow.visite_id]);
  if (!live || live.payload_json !== outboxRow.payload_json ||
      live.status !== outboxRow.status || live.error_code !== outboxRow.error_code ||
      Number(live.attempt_count) !== Number(outboxRow.attempt_count) ||
      ['pending', 'sending', 'retry', 'synced'].includes(live.status) || clean(live.remote_visit_id))
    return { retired: false };
  const provedUnsent = Number(live.attempt_count || 0) === 0 ||
    (live.error_code === 'queued_payload_stale' && Number(live.attempt_count) === 1);
  if (!provedUnsent || ['idempotency_conflict', 'invalid_ack', 'invalid_photo_ack', 'http_redirect_blocked', 'synchronization_conflict'].includes(live.error_code))
    return { retired: false };
  const row = await tx.getFirstAsync("SELECT * FROM api_visit_snapshots WHERE envoi_id=? AND visite_id=? AND status='queued' AND remote_visit_id IS NULL",
    [live.envoi_id, live.visite_id]);
  if (!row || row.payload_json !== live.payload_json) return { retired: false };
  const confirmed = await tx.getFirstAsync('SELECT 1 AS found FROM api_visit_snapshot_photo_acks WHERE envoi_id=? LIMIT 1', [live.envoi_id]);
  if (confirmed) return { retired: false };
  await scheduleSnapshotFiles(tx, live.visite_id, array(parse(row.media_json, [])));
  await tx.runAsync("DELETE FROM api_visit_snapshots WHERE envoi_id=? AND visite_id=? AND status='queued' AND remote_visit_id IS NULL",
    [live.envoi_id, live.visite_id]);
  return { retired: true, envoiId: live.envoi_id };
}

/**
 * Keep the current acknowledged version and every pending/uncertain capture.
 * Removing obsolete SQL snapshots and scheduling their files is atomic.
 * Native deletion is a retryable best-effort operation after that commit.
 */
export async function pruneObsoleteVisitSnapshots(db, visiteId) {
  const ready = await restoreAvailability(db, visiteId);
  if (!ready.available) return { pruned: 0, removedMedia: 0, skipped: true };
  if (typeof db.withExclusiveTransactionAsync !== 'function')
    return { pruned: 0, removedMedia: 0, skipped: true };
  let pruned = 0, allowed = false;
  await db.withExclusiveTransactionAsync(async tx => {
    const current = await restoreAvailability(tx, visiteId, ready.envoiId);
    if (!current.available) return;
    allowed = true;
    const obsolete = await tx.getAllAsync(
      "SELECT * FROM api_visit_snapshots WHERE visite_id=? AND envoi_id<>? AND status='synced'",
      [visiteId, current.envoiId]);
    for (const row of obsolete) {
      const snapshot = await snapshotForRow(tx, visiteId, row);
      // Older versions without all their photo ACKs may have an uncertain POST
      // whose photo row was deleted by an older installed build. Keep its file
      // until that version's last response has actually been archived.
      if (!snapshot || !photosAcknowledged(snapshot)) continue;
      await scheduleSnapshotFiles(tx, visiteId, snapshot.media);
      // Explicitly remove children: exclusive connections may not inherit FK.
      await tx.runAsync('DELETE FROM api_visit_snapshot_photo_acks WHERE envoi_id=?', [row.envoi_id]);
      await tx.runAsync('DELETE FROM api_visit_snapshots WHERE envoi_id=? AND visite_id=? AND envoi_id<>?',
        [row.envoi_id, visiteId, current.envoiId]);
      pruned += 1;
    }
    if ((await tx.getAllAsync('PRAGMA foreign_key_check')).length)
      throw failure('snapshot_gc_integrity_failed', 'Le nettoyage des anciennes copies a été reporté.');
  });
  if (!allowed) return { pruned: 0, removedMedia: 0, skipped: true };
  const protectedPaths = new Set();
  for (const row of await db.getAllAsync('SELECT media_json FROM api_visit_snapshots WHERE visite_id=?', [visiteId]))
    for (const file of array(parse(row.media_json, []))) {
      protectedPaths.add(portableUri(file.copyUri));
      if (file.restoredUri) protectedPaths.add(portableUri(file.restoredUri));
    }
  // A file can still be displayed by a visit or needed by a queued transport.
  // Do not limit this lookup to the visit whose old snapshot is being pruned.
  const referenced = await db.getAllAsync(
    "SELECT uri FROM photos WHERE uri LIKE '%/sync-snapshots/%' OR uri LIKE '%/sync-restored/%' " +
    "UNION SELECT uri FROM api_visit_photo_outbox WHERE uri LIKE '%/sync-snapshots/%' OR uri LIKE '%/sync-restored/%'");
  for (const row of referenced) protectedPaths.add(portableUri(row.uri));
  const pending = await db.getAllAsync('SELECT path FROM api_visit_snapshot_gc WHERE visite_id=? ORDER BY scheduled_at,path', [visiteId]);
  let removedMedia = 0;
  for (const { path } of pending) {
    if ((!path.startsWith(DOCUMENT_PATH + SNAPSHOT_ROOT) && !path.startsWith(DOCUMENT_PATH + RESTORE_ROOT)) || protectedPaths.has(path)) continue;
    const uri = resolveUri(path);
    // Recheck live references immediately before touching native storage.
    const reference = await db.getFirstAsync(
      'SELECT 1 AS found FROM photos WHERE uri IN (?,?) UNION ALL SELECT 1 AS found FROM api_visit_photo_outbox WHERE uri IN (?,?) LIMIT 1',
      [uri, path, uri, path]);
    if (reference) continue;
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
      await db.runAsync('DELETE FROM api_visit_snapshot_gc WHERE path=? AND visite_id=?', [path, visiteId]);
      removedMedia += 1;
    } catch {
      // Keep the relative path in SQLite. A later successful synchronization
      // retries cleanup; it must never turn an acknowledged POST into a retry.
    }
  }
  return { pruned, removedMedia, skipped: false };
}
