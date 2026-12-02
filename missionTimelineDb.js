/**
 * Frise du dossier : lectures et retouches. Phases, visites et réserves sont
 * celles de la Mission (rien n'est copié) ; seuls les jalons / objectifs ont
 * leur table (migration 056).
 */
import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { fromDay } from './missionTimeline.js';

export async function chargerFrise(missionId) {
  const db = await getDb();
  const [mission, phases, visits, points, milestones] = await Promise.all([
    db.getFirstAsync(`SELECT id,label,start_date,end_date,created_at FROM missions WHERE id=?`, [missionId]),
    db.getAllAsync(`SELECT id,label,type,status,sort_order,start_date,end_date FROM mission_phases WHERE mission_id=? ORDER BY sort_order,id`, [missionId]),
    db.getAllAsync(`SELECT id,phase_id,visit_type,visit_date,status,started_at,created_at FROM mission_visits WHERE mission_id=?`, [missionId]),
    db.getAllAsync(`SELECT id,status,source_date,created_at,closed_at,verified_at,updated_at FROM mission_points WHERE mission_id=?`, [missionId]),
    db.getAllAsync(`SELECT * FROM mission_milestones WHERE mission_id=? ORDER BY due_date`, [missionId]),
  ]);
  return { mission: mission || {}, phases, visits, points, milestones };
}

/** Dates d'une phase (numéros de jour ou null pour « à placer »). Renvoie l'état d'avant, pour Annuler. */
export async function datesPhase(phaseId, start, end) {
  const db = await getDb();
  const before = await db.getFirstAsync(`SELECT start_date,end_date FROM mission_phases WHERE id=?`, [phaseId]);
  await db.runAsync(`UPDATE mission_phases SET start_date=?,end_date=?,updated_at=datetime('now') WHERE id=?`,
    [start === null ? null : fromDay(start), end === null ? null : fromDay(end), phaseId]);
  return before;
}

export async function restaurerDatesPhase(phaseId, before) {
  const db = await getDb();
  await db.runAsync(`UPDATE mission_phases SET start_date=?,end_date=?,updated_at=datetime('now') WHERE id=?`, [before?.start_date ?? null, before?.end_date ?? null, phaseId]);
}

export async function modifierPhase(phaseId, { label, status }) {
  const db = await getDb();
  await db.runAsync(`UPDATE mission_phases SET label=COALESCE(?,label),status=COALESCE(?,status),updated_at=datetime('now') WHERE id=?`, [label ?? null, status ?? null, phaseId]);
}

export async function ajouterPhase(missionId, { label, start, end }) {
  const db = await getDb();
  const row = await db.getFirstAsync(`SELECT COALESCE(MAX(sort_order),-1)+1 AS n FROM mission_phases WHERE mission_id=?`, [missionId]);
  const id = createId('mphase');
  await db.runAsync(`INSERT INTO mission_phases(id,mission_id,type,label,status,sort_order,start_date,end_date) VALUES(?,?,?,?,?,?,?,?)`,
    [id, missionId, 'custom', label, 'planned', row?.n ?? 0, start === null ? null : fromDay(start), end === null ? null : fromDay(end)]);
  return id;
}

/** Supprime une phase : ses visites restent, sans phase. */
export async function supprimerPhase(phaseId) {
  const db = await getDb();
  await db.runAsync(`UPDATE mission_visits SET phase_id=NULL WHERE phase_id=?`, [phaseId]);
  await db.runAsync(`DELETE FROM mission_phases WHERE id=?`, [phaseId]);
}

export async function ajouterJalon(missionId, { kind = 'milestone', label, day, targetOpen = null }) {
  const db = await getDb();
  const id = createId('mmile');
  await db.runAsync(`INSERT INTO mission_milestones(id,mission_id,kind,label,due_date,target_open) VALUES(?,?,?,?,?,?)`,
    [id, missionId, kind, label, fromDay(day), kind === 'objective' ? (targetOpen ?? 0) : null]);
  return id;
}

export async function lireJalon(id) {
  const db = await getDb();
  return db.getFirstAsync(`SELECT * FROM mission_milestones WHERE id=?`, [id]);
}

export async function modifierJalon(id, { label, day, targetOpen, done }) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE mission_milestones SET label=COALESCE(?,label),due_date=COALESCE(?,due_date),target_open=CASE WHEN ? THEN ? ELSE target_open END,
       done_at=CASE WHEN ? IS NULL THEN done_at WHEN ?=1 THEN COALESCE(done_at,datetime('now')) ELSE NULL END,updated_at=datetime('now') WHERE id=?`,
    [label ?? null, day === undefined || day === null ? null : fromDay(day), targetOpen === undefined ? 0 : 1, targetOpen ?? null,
      done === undefined ? null : done ? 1 : 0, done ? 1 : 0, id]);
}

export async function supprimerJalon(id) {
  const db = await getDb();
  const row = await lireJalon(id);
  await db.runAsync(`DELETE FROM mission_milestones WHERE id=?`, [id]);
  return row;
}

export async function restaurerJalon(row) {
  if (!row) return;
  const db = await getDb();
  await db.runAsync(`INSERT OR REPLACE INTO mission_milestones(id,mission_id,kind,label,due_date,target_open,done_at,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`,
    [row.id, row.mission_id, row.kind, row.label, row.due_date, row.target_open, row.done_at, row.notes, row.created_at, row.updated_at]);
}
