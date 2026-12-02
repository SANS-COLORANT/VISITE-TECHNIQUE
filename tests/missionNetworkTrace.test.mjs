import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { buildProfile, buildTrace, planNodeRemoval, renumber, splitLength, traceTotals } from '../missionNetworkTrace.js';

const rows = [
  { id: 'n1', item_kind: 'node', node_type: 'sst', label: 'SST 1', sort_order: 10, depth_m: '1,10' },
  { id: 's1', item_kind: 'segment', label: 'T1', sort_order: 20, length_m: 186, status: 'tested', test_result: 'ok' },
  { id: 'n2', item_kind: 'node', node_type: 'manhole', label: 'R2', sort_order: 30, depth_m: 0.95 },
  { id: 's2', item_kind: 'segment', label: 'T2', sort_order: 40, length_m: 142, status: 'to_redo', test_result: 'ko' },
  { id: 'n3', item_kind: 'node', node_type: 'manhole', label: 'R3', sort_order: 50, depth_m: 1.6 },
  { id: 's3', item_kind: 'segment', label: 'T3', sort_order: 60, length_m: null, status: 'to_lay' },
  { id: 'n4', item_kind: 'node', node_type: 'sst', label: 'SST 2', sort_order: 70, depth_m: 1.25 },
];

test('chaînage cumulé, longueur inconnue signalée, totaux', () => {
  const trace = buildTrace([...rows].reverse());
  assert.deepEqual(trace.map((i) => i.id), ['n1', 's1', 'n2', 's2', 'n3', 's3', 'n4']);
  assert.equal(trace[2].chainage, 186);
  assert.equal(trace[4].chainage, 328);
  assert.equal(trace[0].depth_m, 1.1, 'virgule décimale acceptée');
  assert.equal(trace[6].approximate, true, 'après un tronçon sans longueur, le chaînage est approximatif');
  const totals = traceTotals(trace);
  assert.equal(totals.length, 328);
  assert.equal(totals.segments, 3);
  assert.equal(totals.testsKo, 1);
  assert.equal(totals.byStatus.tested, 186);
});

test('profil en long : point bas repéré', () => {
  const profile = buildProfile(buildTrace(rows));
  assert.deepEqual(profile.lows, ['n3']);
  assert.equal(profile.maxDepth, 1.6);
  assert.equal(profile.points.length, 4);
});

test('couper, supprimer, renuméroter', () => {
  assert.deepEqual(splitLength(142), [71, 71]);
  assert.deepEqual(splitLength('25,5'), [12.8, 12.7]);
  assert.deepEqual(splitLength(null), [null, null]);
  const trace = buildTrace(rows);
  assert.deepEqual(planNodeRemoval(trace, 'n2'), { remove: ['n2', 's2'], keep: 's1', length: 328 });
  assert.deepEqual(planNodeRemoval(trace, 'n4'), { remove: ['n4', 's3'], keep: null, length: null });
  assert.equal(planNodeRemoval(trace, 's1'), null, 'un tronçon ne se supprime pas comme un nœud');
  assert.deepEqual(renumber([{ id: 'a' }, { id: 'b' }]), [{ id: 'a', sort_order: 10 }, { id: 'b', sort_order: 20 }]);
});

test('migration 055 : une ligne de tracé par zone, supprimée avec la zone', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
  };
  await migrateDatabase(db);
  sqlite.exec('PRAGMA foreign_keys=ON');
  sqlite.exec(`INSERT INTO missions(id,label) VALUES('M','Réseau');
    INSERT INTO mission_sites(id,name) VALUES('S','Réseau');
    INSERT INTO mission_locations(id,site_id,kind,label) VALUES('L','S','trench','T1');
    INSERT INTO mission_network_trace(id,mission_id,location_id,item_kind,length_m) VALUES('t','M','L','segment',12.5);`);
  assert.throws(() => sqlite.exec(`INSERT INTO mission_network_trace(id,mission_id,location_id,item_kind) VALUES('t2','M','L','segment')`));
  sqlite.exec(`DELETE FROM mission_locations WHERE id='L'`);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM mission_network_trace').get().n, 0);
});
