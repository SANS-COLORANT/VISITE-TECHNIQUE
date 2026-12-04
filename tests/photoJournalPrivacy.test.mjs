import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migration048 } from '../database/migrations/048_photo_local_visibility.js';

function loadJournal(db, existing) {
  const src = readFileSync(new URL('../photoPersistenceJournal.js', import.meta.url), 'utf8')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?function)/g, '');
  const wrap = {
    getAllAsync: async (sql, a = []) => db.prepare(sql).all(...a),
    getFirstAsync: async (sql, a = []) => db.prepare(sql).get(...a) || null,
    runAsync: async (sql, a = []) => db.prepare(sql).run(...a),
  };
  const FileSystem = { getInfoAsync: async (uri) => ({ exists: existing.has(uri) }) };
  return new Function('FileSystem', 'openAppDatabase', `${src}\nreturn { journaliserPhotoEnAttente, recupererPhotosEnAttente };`)(FileSystem, async () => wrap);
}

test('a free photo recovered after a crash stays local-only; a linked photo stays exportable', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE _meta(key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE api_visit_photo_outbox(photo_id TEXT, status TEXT);
    CREATE TABLE photos(id TEXT PRIMARY KEY, visite_id TEXT, entite_key TEXT, uri TEXT, label TEXT);`);
  db.exec(migration048.sql);
  const libre = 'file:///metra/V/libre.jpg', liee = 'file:///metra/V/controle.jpg';
  const journal = loadJournal(db, new Set([libre, liee]));
  await journal.journaliserPhotoEnAttente({ visiteId: 'V', entiteKey: null, uri: libre, labelDb: 'Libre' });
  await journal.journaliserPhotoEnAttente({ visiteId: 'V', entiteKey: 'controle||Pompe', uri: liee, labelDb: 'Pompe' });
  assert.equal(await journal.recupererPhotosEnAttente('V'), 2);
  const vis = (uri) => db.prepare('SELECT inclure_export FROM photos WHERE uri=?').get(uri).inclure_export;
  assert.equal(vis(libre), 0, 'free photo must not become publishable');
  assert.equal(vis(liee), 1);
});
