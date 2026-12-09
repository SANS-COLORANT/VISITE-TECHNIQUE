/** Native SQLite notifications use the shipped listener; no screen callback is required. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../../visitLocalChanges.js'), 'utf8')
  .replace(/^export /gm, '');
const timers = new Set();
const api = new Function('setTimeout', 'clearTimeout', `${source}\nreturn {subscribeVisitLocalChanges,notifyVisitLocalChange,installVisitDatabaseChangeListener};`)(
  (fn) => { timers.add(fn); return fn; }, (fn) => timers.delete(fn));

async function main() {
  let callback, removed = 0;
  const SQLite = { addDatabaseChangeListener(fn) { callback = fn; return { remove() { removed++; } }; } };
  const db = { getFirstAsync: async (sql, params) => {
    if (params[0] === 99) return null;
    if (sql.includes('FROM _meta')) return { key: params[0] === 3 ? 'signature_visite_visit-a' : 'navigation-offset' };
    return { visite_id: 'visit-a' };
  } };
  const changes = [];
  const unsubscribe = api.subscribeVisitLocalChanges((event) => changes.push(event));
  const stop = api.installVisitDatabaseChangeListener(SQLite, db, 'visite_technique.db');
  const event = (tableName, rowId = 1, databaseFilePath = '/app/SQLite/visite_technique.db') =>
    callback({ databaseName: 'main', databaseFilePath, tableName, rowId });
  const flush = async () => { await new Promise(setImmediate); for (const fn of [...timers]) { timers.delete(fn); fn(); } };

  event('photos'); event('materiel'); event('remarques');
  await flush();
  assert.equal(changes.length, 1, 'several local writes coalesce');
  assert.equal(changes[0].visiteId, 'visit-a', 'the native schema name main is not mistaken for the filename');
  event('photos', 99);
  await flush();
  assert.equal(changes.at(-1).visiteId, null, 'a deleted row refreshes visible visit states without guessing its old owner');
  const before = changes.length;
  event('photos', 1, '/app/SQLite/preferences.db');
  event('mission_photos'); event('api_visit_outbox'); event('_meta', 2);
  event('api_visit_photo_references'); event('api_visit_photo_local_choices');
  await flush();
  assert.equal(changes.length, before, 'preferences, Missions, transport, navigation and reference-photo consultation do not fabricate local edits');
  event('_meta', 3);
  await flush();
  assert.equal(changes.at(-1).visiteId, 'visit-a', 'a local signature mutation refreshes its visit');
  api.notifyVisitLocalChange('visit-b', { restored: true });
  assert.equal(changes.at(-1).restored, true);
  assert.equal(changes.at(-1).visiteId, 'visit-b');
  event('notes');
  await new Promise(setImmediate);
  const beforeClose = changes.length;
  stop(); await flush();
  assert.equal(removed, 1);
  assert.equal(changes.length, beforeClose, 'closing the database cancels stale scheduled notifications');
  unsubscribe();
  console.log('PASS native local changes: all visit writers, deletion, coalescing, signature, database isolation and cleanup.');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
