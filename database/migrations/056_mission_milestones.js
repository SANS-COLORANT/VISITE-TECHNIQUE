/**
 * Jalons et objectifs de la frise du dossier (additif).
 * kind = 'milestone' (une date à tenir, cochée quand c'est fait) ou
 * 'objective' (un nombre de réserves ouvertes à atteindre à une date :
 * « 0 réserve ouverte au 15 mars »). Supprimer la Mission les supprime (CASCADE).
 */
export const migration056 = {
  version: 56,
  name: 'mission_milestones',
  sql: `
    CREATE TABLE IF NOT EXISTS mission_milestones (
      id TEXT PRIMARY KEY NOT NULL,
      mission_id TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'milestone',
      label TEXT NOT NULL,
      due_date TEXT NOT NULL,
      target_open INTEGER,
      done_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(mission_id) REFERENCES missions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_mission_milestones_mission ON mission_milestones(mission_id, due_date);
  `,
};
