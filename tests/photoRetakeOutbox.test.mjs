import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migration036 } from '../database/migrations/036_intranet_visit_photo_outbox.js';

// Load db.js's remplacerPhoto alone, on a real SQLite database.
function loadRemplacerPhoto(db) {
  const src = readFileSync(new URL('../db.js', import.meta.url), 'utf8');
  const start = src.indexOf('async function remplacerPhoto(');
  const end = src.indexOf('\n}', start) + 2;
  const fn = src.slice(start, end);
  const getDb = async () => ({ runAsync: async (sql, args) => db.prepare(sql).run(...args) });
  return new Function('getDb', `${fn}\nreturn remplacerPhoto;`)(getDb);
}

test('a retaken photo is the one sent while no upload attempt was made', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE TABLE visites(id TEXT PRIMARY KEY); INSERT INTO visites(id) VALUES('V');");
  db.exec('CREATE TABLE photos(id TEXT PRIMARY KEY, uri TEXT)');
  db.exec(migration036.sql);
  const insert = db.prepare(`INSERT INTO api_visit_photo_outbox(photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,status,ordre,attempt_count) VALUES(?,?,?,?,?,?,?,?,?)`);
  for (const [id, status, tries] of [['p-pending', 'pending', 0], ['p-retry', 'retry', 0], ['p-tried', 'retry', 1], ['p-sending', 'sending', 1], ['p-synced', 'synced', 1]]) {
    db.prepare('INSERT INTO photos(id,uri) VALUES(?,?)').run(id, 'file:///old/' + id + '.jpg');
    insert.run(id, 'V', 'e-' + id, '1', '2', 'file:///old/' + id + '.jpg', status, 1, tries);
  }
  const remplacerPhoto = loadRemplacerPhoto(db);
  for (const id of ['p-pending', 'p-retry', 'p-tried', 'p-sending', 'p-synced']) await remplacerPhoto(id, 'file:///new/' + id + '.jpg');
  const uri = (id) => db.prepare('SELECT uri FROM api_visit_photo_outbox WHERE photo_id=?').get(id).uri;
  assert.equal(uri('p-pending'), 'file:///new/p-pending.jpg');
  assert.equal(uri('p-retry'), 'file:///new/p-retry.jpg');
  // The server may hold the old image under this upload id: no silent swap.
  assert.equal(uri('p-tried'), 'file:///old/p-tried.jpg');
  const etat = (id) => db.prepare('SELECT status,error_code FROM api_visit_photo_outbox WHERE photo_id=?').get(id);
  assert.deepEqual({ ...etat('p-tried') }, { status: 'validation_error', error_code: 'photo_retaken' }, 'stopped with the real reason');
  assert.deepEqual({ ...etat('p-sending') }, { status: 'sending', error_code: null }, 'an upload in flight is left to finish');
  assert.deepEqual({ ...etat('p-pending') }, { status: 'pending', error_code: null });
  assert.equal(etat('p-synced').status, 'synced');
  const retry = readFileSync(new URL('../intranetVisitPhotoOutboxDb.js', import.meta.url), 'utf8');
  const codes = retry.slice(retry.indexOf('const LOCAL_PHOTO_ERRORS'), retry.indexOf(']);', retry.indexOf('const LOCAL_PHOTO_ERRORS')));
  assert.doesNotMatch(codes, /photo_retaken/, '« Réessayer » does not loop on the deleted file');
  assert.equal(uri('p-sending'), 'file:///old/p-sending.jpg');
  assert.equal(uri('p-synced'), 'file:///old/p-synced.jpg', 'a confirmed upload keeps its history');
  assert.equal(db.prepare("SELECT uri FROM photos WHERE id='p-synced'").get().uri, 'file:///new/p-synced.jpg');
});
