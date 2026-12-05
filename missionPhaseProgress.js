/**
 * Avancement des phases d'une Mission, proposé et annulable.
 * Les recettes de phases (missionsDb.js) suivent toutes le même ordre :
 * phase 0 = préparation / ouverture, phase 1 = terrain (visite, DET, suivi,
 * sites, contrôle).
 * - démarrer une visite : phase 0 prévue/active → terminée ; phase 1 prévue → active ;
 * - terminer une visite : phase 1 active → terminée.
 * Seules les phases encore « prévue » ou « active » bougent : un choix fait à la
 * main dans Workflow n'est jamais écrasé. Rien ne change sans prévenir : l'écran
 * qui déclenche l'avancement l'annonce avec « Annuler » (annulerAvancementPhases).
 */
import { getDb } from './db.js';

export async function avancerPhasesMission(missionId, event) {
  if (!missionId) return [];
  const db = await getDb();
  const phases = await db.getAllAsync(
    `SELECT id,label,status,start_date,end_date FROM mission_phases WHERE mission_id=? ORDER BY sort_order,id`,
    [missionId]
  );
  const [first, terrain] = phases;
  const plan = [];
  if (event === 'visit_started') {
    if (first && terrain && ['planned', 'active'].includes(first.status)) plan.push([first, 'done']);
    if (terrain && terrain.status === 'planned') plan.push([terrain, 'active']);
  } else if (event === 'visit_completed') {
    if (terrain && terrain.status === 'active') plan.push([terrain, 'done']);
  }
  const changes = [];
  for (const [phase, status] of plan) {
    await db.runAsync(
      `UPDATE mission_phases SET status=?,updated_at=datetime('now'),
         start_date=CASE WHEN start_date IS NULL THEN date('now') ELSE start_date END,
         end_date=CASE WHEN ?='done' THEN date('now') ELSE end_date END
       WHERE id=?`,
      [status, status, phase.id]
    );
    changes.push({ id: phase.id, label: phase.label, from: phase.status, to: status, startDate: phase.start_date, endDate: phase.end_date });
  }
  return changes;
}

export async function annulerAvancementPhases(changes = []) {
  if (!changes.length) return;
  const db = await getDb();
  for (const change of changes) {
    await db.runAsync(
      `UPDATE mission_phases SET status=?,start_date=?,end_date=?,updated_at=datetime('now') WHERE id=?`,
      [change.from, change.startDate ?? null, change.endDate ?? null, change.id]
    );
  }
}

// « Phase « Préparation » terminée · Phase « Visite terrain » en cours »
export function phaseChangeMessage(changes = []) {
  return changes.map((c) => `Phase « ${c.label} » ${c.to === 'done' ? 'terminée' : 'en cours'}`).join(' · ');
}
