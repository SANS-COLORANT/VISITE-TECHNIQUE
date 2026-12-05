/**
 * « Mon tableau Excel » (additif) : le classeur de suivi de l'utilisateur,
 * importé une fois, et l'association colonne → donnée METRA. Global (réutilisé
 * d'une Mission à l'autre) ; la copie remplie de chaque Mission est un fichier
 * à part (mes-tableaux/<id>/<missionId>.xlsx), pas une ligne de la base.
 */
export const migration057 = {
  version: 57,
  name: 'mission_my_tables',
  sql: `
    CREATE TABLE IF NOT EXISTS mission_my_tables (
      id TEXT PRIMARY KEY NOT NULL,
      label TEXT NOT NULL,
      entity TEXT NOT NULL DEFAULT 'points',
      file_uri TEXT NOT NULL,
      original_name TEXT,
      sheet_path TEXT NOT NULL,
      sheet_name TEXT,
      header_row INTEGER NOT NULL DEFAULT 1,
      key_field TEXT NOT NULL DEFAULT 'id',
      mapping_json TEXT NOT NULL DEFAULT '{}',
      last_used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `,
};
