/**
 * Tracé de réseau (additif). Chaque regard / sous-station / vanne (node) et
 * chaque tronçon (segment) du tracé EST une zone de la Mission (mission_locations) :
 * points, photos, mesures et visites s'y rattachent comme à toute zone, et la vue
 * d'ensemble les montre. Cette table ne porte que l'ordre et les caractéristiques
 * propres au réseau. Supprimer la zone supprime sa ligne de tracé (CASCADE).
 */
export const migration055 = {
  version: 55,
  name: 'mission_network_trace',
  sql: `
    CREATE TABLE IF NOT EXISTS mission_network_trace (
      id TEXT PRIMARY KEY NOT NULL,
      mission_id TEXT NOT NULL,
      location_id TEXT NOT NULL,
      item_kind TEXT NOT NULL,
      node_type TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      length_m REAL,
      dn TEXT,
      depth_m REAL,
      status TEXT,
      test_pressure_bar REAL,
      test_result TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(mission_id) REFERENCES missions(id) ON DELETE CASCADE,
      FOREIGN KEY(location_id) REFERENCES mission_locations(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_mission_network_trace_location ON mission_network_trace(location_id);
    CREATE INDEX IF NOT EXISTS idx_mission_network_trace_order ON mission_network_trace(mission_id, sort_order);
  `,
};
