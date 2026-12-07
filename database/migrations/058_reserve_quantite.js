/**
 * Réserve chiffrée à la quantité (additif) : « 3 m » de calorifuge ou
 * « 2 u » de vannes. Le prix HT reste dans `estimatif` ; le prix unitaire se
 * déduit (estimatif / quantité) et se reprend pour la même prestation aux
 * réserves suivantes. Aucune donnée existante n'est modifiée.
 *
 * Réconciliation des deux lignées du 05/12/2026 : la branche terrain avait
 * livré ceci en version 54, la branche Missions y avait mis le vocabulaire
 * Missions. Une tablette passée en 54 par l'une a sauté la 54 de l'autre.
 * Cette migration rattrape les deux, sans erreur si tout existe déjà :
 * colonnes quantite / unite ajoutées seulement si absentes, et table
 * mission_vocabulary recréée à l'identique (IF NOT EXISTS).
 */
export const VOCABULAIRE_MISSIONS_SQL = `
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
`;

/** Colonnes à ajouter, d'après les colonnes déjà présentes dans `remarques`. */
export function colonnesReserveManquantes(colonnes = []) {
  const presentes = new Set(colonnes.map((c) => String(c?.name ?? c).toLowerCase()));
  return [['quantite', 'REAL'], ['unite', 'TEXT']].filter(([nom]) => !presentes.has(nom));
}

export const migration058 = {
  version: 58,
  name: 'reserve_quantite',
  async run(db) {
    const colonnes = await db.getAllAsync('PRAGMA table_info(remarques)');
    for (const [nom, type] of colonnesReserveManquantes(colonnes)) {
      await db.execAsync(`ALTER TABLE remarques ADD COLUMN ${nom} ${type};`);
    }
    await db.execAsync(VOCABULAIRE_MISSIONS_SQL);
  },
};
