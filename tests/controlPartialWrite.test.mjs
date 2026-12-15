import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const source = readFileSync(new URL('../controlDb.js', import.meta.url), 'utf8')
  .replace(/^import .*;\s*$/m, '').replace('export async function', 'async function');
function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(`CREATE TABLE controles_visite(visite_id TEXT,section_code TEXT,cle TEXT,
    avis TEXT,commentaire TEXT, PRIMARY KEY(visite_id,section_code,cle));
    INSERT INTO controles_visite VALUES('v','section','control','N.R','Ancienne note');`);
  const db = {
    getFirstAsync: async (sql, params = []) => sqlite.prepare(sql).get(...params),
    runAsync: async (sql, params = []) => sqlite.prepare(sql).run(...params),
  };
  const write = new Function('openAppDatabase', `${source}; return upsertControlePartiel;`)(async () => db);
  const row = () => ({ ...sqlite.prepare('SELECT avis,commentaire FROM controles_visite WHERE visite_id=?').get('v') });
  return { sqlite, db, row, write: patch => write('v', 'section', 'control', patch), upsert: write };
}

test('a delayed comment patch cannot restore an older opinion', async t => {
  const f = fixture(t);
  let release, entered;
  const wait = new Promise(resolve => { release = resolve; });
  const started = new Promise(resolve => { entered = resolve; });
  const run = f.db.runAsync;
  f.db.runAsync = async (sql, args) => {
    if (args[4] === 'Nouvelle note') { entered(); await wait; }
    return run(sql, args);
  };
  const pending = f.write({ commentaire: 'Nouvelle note' });
  await started;
  await f.write({ avis: 'S' });
  release(); await pending;
  assert.deepEqual(f.row(), { avis: 'S', commentaire: 'Nouvelle note' });
});

test('a delayed opinion patch cannot restore an older free comment', async t => {
  const f = fixture(t);
  let release, entered;
  const wait = new Promise(resolve => { release = resolve; });
  const started = new Promise(resolve => { entered = resolve; });
  const run = f.db.runAsync;
  f.db.runAsync = async (sql, args) => {
    if (args[3] === 'S') { entered(); await wait; }
    return run(sql, args);
  };
  const pending = f.write({ avis: 'S' });
  await started;
  await f.write({ commentaire: 'Texte saisi entre-temps\nDeuxième ligne' });
  release(); await pending;
  assert.deepEqual(f.row(), { avis: 'S', commentaire: 'Texte saisi entre-temps\nDeuxième ligne' });
});

test('explicit clearing, one-field inserts and combined writes keep their API meaning', async t => {
  const f = fixture(t);
  await f.write({ avis: 'S', commentaire: 'Point : état satisfaisant au contrôle.' });
  await f.write({ commentaire: null });
  assert.deepEqual(f.row(), { avis: 'S', commentaire: null });
  await f.write({ avis: null, commentaire: 0 });
  assert.equal(f.row().avis, null);
  assert.notEqual(f.row().commentaire, '');
  assert.equal(Number(f.row().commentaire), 0);
  await f.upsert('new', 'section', 'control', { commentaire: 'Libre sans avis' });
  assert.deepEqual({ ...f.sqlite.prepare('SELECT avis,commentaire FROM controles_visite WHERE visite_id=?').get('new') },
    { avis: null, commentaire: 'Libre sans avis' });
  const changes = () => f.sqlite.prepare('SELECT total_changes() n').get().n;
  const before = changes(); await f.write({}); assert.equal(changes(), before);
});

test('SQLite failures propagate instead of reporting a saved opinion', async t => {
  const f = fixture(t);
  f.db.runAsync = async () => { throw new Error('disk full'); };
  await assert.rejects(f.write({ avis: 'S', commentaire: 'Positive' }), /disk full/);
  assert.deepEqual(f.row(), { avis: 'N.R', commentaire: 'Ancienne note' });
});
