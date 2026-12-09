/** Local business mutations, independent of transport ACKs and React screens. */
const listeners = new Set();
let revision = 0;

export function subscribeVisitLocalChanges(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyVisitLocalChange(visiteId = null, details = {}) {
  const event = { ...details, visiteId: visiteId == null ? null : String(visiteId), revision: ++revision };
  for (const listener of [...listeners]) {
    try { listener(event); } catch {}
  }
  return event;
}

export function getVisitLocalChangeRevision() { return revision; }

const DIRECT_VISIT_TABLES = new Set([
  'champs_visite', 'controles_visite', 'notes', 'materiel', 'reseaux', 'compteurs',
  'remarques', 'photos', 'points_mesure_visite', 'mesures', 'controles',
  'observations_equipement', 'observations_reseau', 'releves_compteur',
  'pre_allumage_locaux', 'pre_allumage_rubriques', 'pre_allumage_champs',
  'remar_values', 'remar_item_visits', 'remar_report_focus',
]);
const SHARED_VISIT_TABLES = new Set([
  'equipements', 'equipement_trames', 'reseaux_site', 'compteurs_site',
  'installations', 'remar_items', 'attributs_libres', 'provenances',
  'reserves_suivi', 'historique_reserves',
]);

/**
 * Expo's update hook observes all writers, including photo/material/reserve
 * panels that do not call VisiteScreen.onSaved. Deletes and shared dependencies
 * invalidate all visible visit states, since the deleted row cannot identify
 * its owner afterwards. Screens coalesce their own expensive state reads.
 */
export function installVisitDatabaseChangeListener(SQLite, db, databaseFileName) {
  if (typeof SQLite?.addDatabaseChangeListener !== 'function') return () => {};
  let alive = true;
  let timer = null;
  const pending = new Map();
  function schedule(visiteId, table) {
    if (!alive) return;
    const key = visiteId == null ? '*' : String(visiteId);
    pending.set(key, { visiteId, table });
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      const entries = [...pending.values()];
      pending.clear();
      if (!alive) return;
      if (entries.some((entry) => entry.visiteId == null)) {
        notifyVisitLocalChange(null, { source: 'sqlite' });
      } else {
        for (const entry of entries) notifyVisitLocalChange(entry.visiteId, { source: 'sqlite', table: entry.table });
      }
    }, 60);
  }
  const subscription = SQLite.addDatabaseChangeListener((event) => {
    // SQLite calls its main schema "main". Filter by the actual database file,
    // not databaseName, so preferences/Missions connections cannot impersonate it.
    const file = String(event?.databaseFilePath || '').replace(/\\/g, '/');
    if (file && databaseFileName && file.split('/').at(-1) !== databaseFileName) return;
    const table = String(event?.tableName || '');
    if (table !== 'visites' && table !== '_meta' && !DIRECT_VISIT_TABLES.has(table) && !SHARED_VISIT_TABLES.has(table)) return;
    void (async () => {
      if (table === '_meta') {
        const row = await db.getFirstAsync('SELECT key FROM _meta WHERE rowid=?', [event.rowId]);
        if (!row) { schedule(null, table); return; }
        if (String(row.key).startsWith('signature_visite_')) schedule(String(row.key).slice('signature_visite_'.length), table);
        return;
      }
      if (table === 'visites' || DIRECT_VISIT_TABLES.has(table)) {
        const column = table === 'visites' ? 'id' : 'visite_id';
        const row = await db.getFirstAsync(`SELECT ${column} AS visite_id FROM ${table} WHERE rowid=?`, [event.rowId]);
        schedule(row?.visite_id || null, table);
      } else schedule(null, table);
    })().catch(() => schedule(null, table));
  });
  return () => {
    alive = false;
    if (timer) clearTimeout(timer);
    timer = null;
    pending.clear();
    subscription?.remove?.();
  };
}
