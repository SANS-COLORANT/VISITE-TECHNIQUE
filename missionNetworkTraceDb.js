/**
 * Tracé de réseau (migration 055) : chaque nœud et chaque tronçon est une zone
 * de la Mission (mission_locations) + une ligne de caractéristiques.
 * Tout est local, écrit immédiatement, et suit l'Excel complet / le ZIP.
 */
import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { creerMissionSite, lierSiteMission } from './missionsDb.js';
import { creerLocalisationMission, modifierLocalisationMission } from './missionStructureDb.js';
import { buildTrace, planNodeRemoval, renumber, splitLength } from './missionNetworkTrace.js';

const KIND_FOR = Object.freeze({ node: 'manhole', segment: 'trench', sst: 'substation' });

export async function chargerTraceReseau(missionId) {
  const db = await getDb();
  const rows = await db.getAllAsync(
    `SELECT t.*,l.label,l.kind,l.site_id,
       (SELECT COUNT(*) FROM mission_points p WHERE p.location_id=t.location_id AND p.status NOT IN ('closed','no_follow_up','cancelled')) AS open_points,
       (SELECT COUNT(*) FROM mission_photos ph WHERE ph.location_id=t.location_id) AS photo_count
     FROM mission_network_trace t JOIN mission_locations l ON l.id=t.location_id
     WHERE t.mission_id=? ORDER BY t.sort_order`,
    [missionId]
  );
  return buildTrace(rows);
}

async function siteDuReseau(db, missionId) {
  const site = await db.getFirstAsync(
    `SELECT s.id FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name LIMIT 1`,
    [missionId]
  );
  if (site) return site.id;
  const id = await creerMissionSite({ name: 'Réseau' });
  await lierSiteMission(missionId, id);
  return id;
}

async function insererElement(db, { missionId, siteId, itemKind, nodeType = null, label, sortOrder, lengthM = null, status = null }) {
  const locationId = await creerLocalisationMission({ missionId, siteId, kind: KIND_FOR[nodeType === 'sst' ? 'sst' : itemKind], label });
  const id = createId('mnt');
  await db.runAsync(
    `INSERT INTO mission_network_trace(id,mission_id,location_id,item_kind,node_type,sort_order,length_m,status) VALUES(?,?,?,?,?,?,?,?)`,
    [id, missionId, locationId, itemKind, nodeType, sortOrder, lengthM, status]
  );
  return id;
}

async function renumeroter(db, missionId) {
  const rows = await db.getAllAsync(`SELECT id FROM mission_network_trace WHERE mission_id=? ORDER BY sort_order,created_at`, [missionId]);
  for (const row of renumber(rows)) await db.runAsync(`UPDATE mission_network_trace SET sort_order=? WHERE id=?`, [row.sort_order, row.id]);
}

/** Ajoute à la fin : le premier élément est une sous-station de départ, ensuite tronçon + regard. */
export async function prolongerTraceReseau(missionId, { nodeLabel = null, nodeType = 'manhole' } = {}) {
  const db = await getDb();
  const siteId = await siteDuReseau(db, missionId);
  const trace = await chargerTraceReseau(missionId);
  const last = trace[trace.length - 1];
  const order = (Number(last?.sort_order) || 0) + 10;
  if (!trace.length) return insererElement(db, { missionId, siteId, itemKind: 'node', nodeType: 'sst', label: nodeLabel || 'Départ', sortOrder: 10 });
  const segments = trace.filter((i) => i.item_kind === 'segment').length;
  const nodes = trace.length - segments;
  await insererElement(db, { missionId, siteId, itemKind: 'segment', label: `T${segments + 1}`, sortOrder: order, status: 'to_lay' });
  return insererElement(db, { missionId, siteId, itemKind: 'node', nodeType, label: nodeLabel || `R${nodes + 1}`, sortOrder: order + 10 });
}

/** Coupe un tronçon : un regard au milieu, deux tronçons, longueur partagée. */
export async function couperTronconReseau(missionId, segmentId) {
  const db = await getDb();
  const trace = await chargerTraceReseau(missionId);
  const seg = trace.find((i) => i.id === segmentId && i.item_kind === 'segment');
  if (!seg) throw new Error('Tronçon introuvable.');
  const [first, second] = splitLength(seg.length_m);
  const nodes = trace.filter((i) => i.item_kind !== 'segment').length;
  await db.runAsync(`UPDATE mission_network_trace SET length_m=?,updated_at=datetime('now') WHERE id=?`, [first, seg.id]);
  await insererElement(db, { missionId, siteId: seg.site_id, itemKind: 'node', nodeType: 'manhole', label: `R${nodes + 1}`, sortOrder: Number(seg.sort_order) + 3 });
  await insererElement(db, { missionId, siteId: seg.site_id, itemKind: 'segment', label: `${seg.label} bis`, sortOrder: Number(seg.sort_order) + 6, lengthM: second, status: seg.status });
  await renumeroter(db, missionId);
}

/** Supprime un nœud et son tronçon adjacent ; la longueur rejoint le tronçon gardé. Les zones et ce qui y est rattaché suivent. */
export async function supprimerNoeudReseau(missionId, nodeId) {
  const db = await getDb();
  const trace = await chargerTraceReseau(missionId);
  const plan = planNodeRemoval(trace, nodeId);
  if (!plan) throw new Error('Élément introuvable.');
  if (plan.keep) await db.runAsync(`UPDATE mission_network_trace SET length_m=?,updated_at=datetime('now') WHERE id=?`, [plan.length, plan.keep]);
  for (const id of plan.remove) {
    const item = trace.find((i) => i.id === id);
    if (item) await db.runAsync(`DELETE FROM mission_locations WHERE id=?`, [item.location_id]);
    await db.runAsync(`DELETE FROM mission_network_trace WHERE id=?`, [id]);
  }
  await renumeroter(db, missionId);
}

/** Ce qui disparaîtrait avec une suppression : affiché avant de confirmer. */
export async function compterPreuvesZones(locationIds = []) {
  if (!locationIds.length) return { points: 0, photos: 0, measures: 0 };
  const db = await getDb();
  const marks = locationIds.map(() => '?').join(',');
  const count = (table) => db.getFirstAsync(`SELECT COUNT(*) n FROM ${table} WHERE location_id IN (${marks})`, locationIds).then((r) => Number(r?.n || 0)).catch(() => 0);
  const [points, photos, measures] = await Promise.all([count('mission_points'), count('mission_photos'), count('mission_measures')]);
  return { points, photos, measures };
}

const EDITABLE = Object.freeze({ lengthM: 'length_m', dn: 'dn', depthM: 'depth_m', status: 'status', testPressureBar: 'test_pressure_bar', testResult: 'test_result', notes: 'notes', nodeType: 'node_type' });

export async function modifierElementReseau(item, changes = {}) {
  const db = await getDb();
  if (changes.label !== undefined && String(changes.label).trim() && changes.label !== item.label) {
    await modifierLocalisationMission(item.location_id, { label: String(changes.label).trim() });
  }
  const entries = Object.entries(changes).filter(([key]) => EDITABLE[key]);
  if (!entries.length) return;
  const numeric = new Set(['lengthM', 'depthM', 'testPressureBar']);
  const values = entries.map(([key, value]) => {
    if (!numeric.has(key)) return value === '' ? null : value;
    const n = Number(String(value ?? '').replace(',', '.'));
    return String(value ?? '').trim() === '' || !Number.isFinite(n) ? null : n;
  });
  await db.runAsync(
    `UPDATE mission_network_trace SET ${entries.map(([key]) => `${EDITABLE[key]}=?`).join(',')},updated_at=datetime('now') WHERE id=?`,
    [...values, item.id]
  );
}
