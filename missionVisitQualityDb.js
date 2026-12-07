import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { traceVisite } from './missionApprentissage.js';
import { cleOubli, countResteAFaire, ignoreOubli, queryOublis, queryReglesOubli, queryResteAFaire, resetRegleOubli, saveRegleOubli } from './missionOublisQueries.js';

function clean(value) {
  const out = String(value ?? '').trim();
  return out || null;
}

export async function enregistrerNoteVocaleMission({
  missionId,
  visitId = null,
  siteId = null,
  locationId = null,
  equipmentId = null,
  pointId = null,
  transcript,
  locale = 'fr-FR',
} = {}) {
  if (!missionId || !clean(transcript)) return null;
  const db = await getDb();
  const id = createId('mvoice');
  await db.runAsync(
    'INSERT INTO mission_voice_notes(id,mission_id,visit_id,site_id,location_id,equipment_id,point_id,transcript,locale,status) VALUES(?,?,?,?,?,?,?,?,?,?)',
    [id, missionId, clean(visitId), clean(siteId), clean(locationId), clean(equipmentId), clean(pointId), clean(transcript), clean(locale) || 'fr-FR', 'final']
  );
  return id;
}

/**
 * Dictée en un geste hors de l'écran de visite (fiche, équipement…) :
 * gardée comme note vocale ET comme note de la Mission, rangée sur la cible.
 */
export async function enregistrerDicteeContexte({ missionId, visitId = null, siteId = null, locationId = null, equipmentId = null, pointId = null, transcript, where = '' } = {}) {
  if (!missionId || !clean(transcript)) return null;
  const db = await getDb();
  let site = clean(siteId);
  if (!site && equipmentId) site = (await db.getFirstAsync('SELECT site_id FROM mission_equipment WHERE id=?', [equipmentId]))?.site_id || null;
  if (!site && locationId) site = (await db.getFirstAsync('SELECT site_id FROM mission_locations WHERE id=?', [locationId]))?.site_id || null;
  await enregistrerNoteVocaleMission({ missionId, visitId, siteId: site, locationId, equipmentId, pointId, transcript });
  const id = createId('mnote');
  await db.runAsync(
    'INSERT INTO mission_notes(id,mission_id,site_id,visit_id,point_id,type,content,visibility) VALUES(?,?,?,?,?,?,?,?)',
    [id, missionId, site, clean(visitId), clean(pointId), 'terrain', clean(where) ? `${clean(where)} : ${clean(transcript)}` : clean(transcript), 'internal']
  );
  return id;
}

async function pushCheck(db, missionId, visitId, checkKey, label, severity, entityType = null, entityId = null, message = null) {
  const id = createId('mvcheck');
  // Un oubli ignoré sur cette visite reste ignoré : il ne revient pas à la fin de visite.
  await db.runAsync(
    `INSERT INTO mission_visit_checks(id,mission_id,visit_id,check_key,label,status,severity,entity_type,entity_id,message)
     VALUES(?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(visit_id,check_key,COALESCE(entity_type,''),COALESCE(entity_id,''))
     DO UPDATE SET label=excluded.label,
       status=CASE WHEN mission_visit_checks.status='ignored' THEN 'ignored' ELSE 'open' END,
       severity=excluded.severity,message=excluded.message,updated_at=datetime('now')`,
    [id, missionId, visitId, checkKey, label, 'open', severity, entityType, entityId, message]
  );
}

/**
 * Fin de visite : la liste « Rien oublier » (missionOublisQueries.js), gardée
 * dans mission_visit_checks pour le bloc « Reste à faire » du dossier.
 */
export async function genererChecklistFinVisite(missionId, visitId) {
  const db = await getDb();
  const visit = await db.getFirstAsync('SELECT id FROM mission_visits WHERE id=? AND mission_id=?', [visitId, missionId]);
  if (!visit) throw new Error('Visite Mission introuvable.');
  const items = await queryOublis(db, { missionId, visitId, perimetre: 'visite', withIgnored: true });
  await db.runAsync("DELETE FROM mission_visit_checks WHERE visit_id=? AND status='open'", [visitId]);
  for (const item of items) {
    await pushCheck(db, missionId, visitId, item.check_key, item.label, item.severity, item.entity_type, item.entity_id, item.message);
  }
  const rows = await db.getAllAsync(
    `SELECT * FROM mission_visit_checks WHERE visit_id=? AND status='open'
     ORDER BY CASE severity WHEN 'warning' THEN 0 ELSE 1 END,created_at`,
    [visitId]
  );
  // Trace des champs vides : apprend ce qui est souvent oublié (missionApprentissage.js).
  await traceVisite(db, missionId, visitId).catch(() => {});
  const famille = new Map(items.map((item) => [cleOubli(item), item.famille]));
  return rows.map((row) => ({ ...row, famille: famille.get(cleOubli(row)) || 'suivi' }));
}

/** Pendant la visite : la même liste, calculée sans rien écrire (bandeau « À vérifier »). */
export async function listerOublisVisite(missionId, visitId) {
  const db = await getDb();
  return queryOublis(db, { missionId, visitId, perimetre: 'visite' });
}

/** Dossier Mission : ce qui reste à faire sur toute la Mission. */
export async function listerResteAFaireMission(missionId) {
  const db = await getDb();
  return queryResteAFaire(db, missionId);
}

export async function compterResteAFaireMissions(missionIds) {
  const db = await getDb();
  return countResteAFaire(db, missionIds);
}

export async function ignorerOubliVisite(missionId, visitId, item) {
  const db = await getDb();
  await ignoreOubli(db, { missionId, visitId, item });
}

export async function lireReglesOubliMission(missionId, missionType) {
  const db = await getDb();
  return queryReglesOubli(db, missionId, missionType);
}

export async function changerRegleOubli({ scope = 'mission', missionId = null, key, active }) {
  const db = await getDb();
  return saveRegleOubli(db, { scope, missionId, key, active });
}

export async function retablirRegleOubli({ scope = 'mission', missionId = null, key }) {
  const db = await getDb();
  return resetRegleOubli(db, { scope, missionId, key });
}

export async function listerChecklistVisite(visitId) {
  const db = await getDb();
  return db.getAllAsync(
    "SELECT * FROM mission_visit_checks WHERE visit_id=? AND status<>'trace' ORDER BY status,severity,created_at",
    [visitId]
  );
}

export async function ignorerCheckVisite(checkId) {
  const db = await getDb();
  await db.runAsync("UPDATE mission_visit_checks SET status='ignored',updated_at=datetime('now') WHERE id=?", [checkId]);
}
