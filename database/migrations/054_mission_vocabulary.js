/**
 * Vocabulaire Missions (additif) : niveaux, objets et états définis par
 * l'utilisateur, pour une Mission ou partout.
 * - kind : 'location_kind' (Local → Tranchée, Lot, Logement…),
 *          'object_type'   (Regard, Soudure, Vanne…),
 *          'object_state'  (À poser, Posé, Testé, Remblayé…) ;
 * - scope : 'global' (partout) ou 'mission' (mission_id renseigné).
 * Une entrée peut renommer, recolorer ou masquer une valeur intégrée (même key)
 * ou en ajouter une nouvelle. Les colonnes libres existantes (mission_locations.kind,
 * mission_equipment.type / state) gardent leurs valeurs : rien n'est réécrit.
 */
export const migration054 = {
  version: 54,
  name: 'mission_vocabulary',
  sql: `
    CREATE TABLE IF NOT EXISTS mission_vocabulary (
      id TEXT PRIMARY KEY NOT NULL,
      scope TEXT NOT NULL DEFAULT 'global',
      mission_id TEXT,
      kind TEXT NOT NULL,
      key TEXT NOT NULL,
      label TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(mission_id) REFERENCES missions(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_mission_vocabulary_entry
      ON mission_vocabulary(scope, COALESCE(mission_id, ''), kind, key);
    CREATE INDEX IF NOT EXISTS idx_mission_vocabulary_mission ON mission_vocabulary(mission_id, kind);
  `,
};
