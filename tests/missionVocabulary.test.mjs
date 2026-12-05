/**
 * Vocabulaire Missions (migration 054) : niveaux, objets et états créés,
 * renommés, recolorés ou masqués, pour une Mission ou partout.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { BUILTIN_OBJECT_STATES, RECIPE_VOCABULARY, colorHex, resolveVocabulary, vocabularyLabel, vocabularySlug } from '../missionVocabulary.js';

test('résolution : intégré → partout → Mission, masquer, ajouter', () => {
  const builtins = [['room', 'Local / pièce'], ['building', 'Bâtiment']];
  const rows = [
    { id: 'g1', scope: 'global', mission_id: null, kind: 'location_kind', key: 'room', label: 'Pièce', archived: 0 },
    { id: 'm1', scope: 'mission', mission_id: 'M', kind: 'location_kind', key: 'room', label: 'Tranchée', icon: 'route', archived: 0 },
    { id: 'm2', scope: 'mission', mission_id: 'M', kind: 'location_kind', key: 'building', label: 'Bâtiment', archived: 1 },
    { id: 'm3', scope: 'mission', mission_id: 'M', kind: 'location_kind', key: 'u_lot', label: 'Lot', archived: 0 },
    { id: 'x', scope: 'mission', mission_id: 'AUTRE', kind: 'location_kind', key: 'u_cage', label: 'Cage', archived: 0 },
  ];
  const list = resolveVocabulary({ kind: 'location_kind', builtins, rows, missionId: 'M' });
  assert.deepEqual(list.map((i) => i.label), ['Tranchée', 'Lot']);
  assert.equal(list[0].icon, 'route');
  assert.equal(list[1].custom, true);
  const all = resolveVocabulary({ kind: 'location_kind', builtins, rows, missionId: 'M', includeHidden: true });
  assert.equal(all.find((i) => i.key === 'building').hidden, true);
  const elsewhere = resolveVocabulary({ kind: 'location_kind', builtins, rows, missionId: 'Z' });
  assert.deepEqual(elsewhere.map((i) => i.label), ['Pièce', 'Bâtiment'], 'le réglage « partout » s’applique, pas celui d’une autre Mission');
});

test('recettes réseau enterré et chaufferie neuve, états intégrés colorés', () => {
  const states = resolveVocabulary({ kind: 'object_state', builtins: BUILTIN_OBJECT_STATES, recipe: RECIPE_VOCABULARY.reseau_enterre.object_state });
  assert.ok(states.some((s) => s.label === 'Remblayé' && s.color === 'ok'));
  assert.ok(states.some((s) => s.label === 'Dégradé' && s.color === 'warn'));
  assert.ok(RECIPE_VOCABULARY.chaufferie_neuve.object_type.length >= 4);
  assert.equal(colorHex('bad'), '#D2483C');
  assert.equal(colorHex('inconnu'), '#5E6A63');
});

test('libellés et clés : jamais la clé brute, clés uniques', () => {
  assert.equal(vocabularyLabel([], 'u_point_de_purge'), 'Point de purge');
  assert.equal(vocabularyLabel([{ key: 'hs', label: 'Hors service' }], 'hs'), 'Hors service');
  assert.equal(vocabularySlug('Vanne de sectionnement'), 'u_vanne_de_sectionnement');
  assert.equal(vocabularySlug('Lot', ['u_lot']), 'u_lot_2');
});

test('migration 054 : table additive, une entrée par portée, genre et clé', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
  };
  await migrateDatabase(db);
  sqlite.exec(`INSERT INTO missions(id,label) VALUES('M','Test')`);
  sqlite.prepare(`INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label) VALUES(?,?,?,?,?,?)`).run('a', 'mission', 'M', 'object_type', 'u_regard', 'Regard');
  sqlite.prepare(`INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label) VALUES(?,?,?,?,?,?)`).run('b', 'global', null, 'object_type', 'u_regard', 'Regard');
  assert.throws(() => sqlite.prepare(`INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label) VALUES(?,?,?,?,?,?)`).run('c', 'global', null, 'object_type', 'u_regard', 'Doublon'));
  sqlite.exec(`DELETE FROM missions WHERE id='M'`);
  sqlite.exec('PRAGMA foreign_keys=ON');
  assert.ok(sqlite.prepare(`SELECT COUNT(*) n FROM mission_vocabulary`).get().n >= 1);
});
