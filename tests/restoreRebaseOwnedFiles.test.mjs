import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { cheminMediaRelatif } from '../backupPolicy.js';

// Load secureBackup.js's media walk and rebase alone, on a real SQLite file.
const src = readFileSync(new URL('../secureBackup.js', import.meta.url), 'utf8');
const bloc = src.slice(src.indexOf('const safeSqlId ='), src.indexOf('async function mediaReport('));
const NOUVELLE_RACINE = 'file:///data/user/10/com.visitetechnique.tablet/files/';
const ROOTS = ['visite-technique/', 'metra-missions/'];
const { rebaseKnownFileUris } = new Function('cheminMediaRelatif', 'ROOTS', 'root',
  `${bloc}\nreturn { rebaseKnownFileUris };`)(cheminMediaRelatif, ROOTS, () => NOUVELLE_RACINE);

function adapter(db) {
  return {
    getFirstAsync: async (sql, args = []) => db.prepare(sql).get(...args) ?? null,
    getAllAsync: async (sql, args = []) => db.prepare(sql).all(...args),
    runAsync: async (sql, args = []) => db.prepare(sql).run(...args),
  };
}

const ANCIENNE = 'file:///data/user/0/com.visitetechnique.tablet/files/';

test('a restore on another device moves site plans, pictures and queued uploads to the new folder', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE photos(id TEXT, uri TEXT);
    CREATE TABLE sites(id TEXT, plan_uri TEXT, image_uri TEXT);
    CREATE TABLE clients(id TEXT, image_uri TEXT);
    CREATE TABLE api_visit_photo_outbox(photo_id TEXT, uri TEXT);`);
  db.prepare('INSERT INTO photos VALUES(?,?)').run('p', ANCIENNE + 'visite-technique/photos/V/a.jpg');
  db.prepare('INSERT INTO sites VALUES(?,?,?)').run('s', ANCIENNE + 'visite-technique/site-plans/s/plan_site.png', ANCIENNE + 'visite-technique/patrimoine-images/site/s/x.jpg');
  db.prepare('INSERT INTO sites VALUES(?,?,?)').run('web', null, 'https://intranet.example/site.jpg');
  db.prepare('INSERT INTO sites VALUES(?,?,?)').run('bad', ANCIENNE + 'visite-technique/site-plans/%2e%2e/x.png', 'content://picker/1');
  db.prepare('INSERT INTO clients VALUES(?,?)').run('c', ANCIENNE + 'visite-technique/patrimoine-images/client/c/y.jpg');
  db.prepare('INSERT INTO api_visit_photo_outbox VALUES(?,?)').run('p', ANCIENNE + 'visite-technique/photos/V/a.jpg');

  await rebaseKnownFileUris(adapter(db));

  const get = (sql) => db.prepare(sql).get();
  assert.equal(get("SELECT uri FROM photos").uri, NOUVELLE_RACINE + 'visite-technique/photos/V/a.jpg');
  assert.equal(get("SELECT plan_uri FROM sites WHERE id='s'").plan_uri, NOUVELLE_RACINE + 'visite-technique/site-plans/s/plan_site.png');
  assert.equal(get("SELECT image_uri FROM sites WHERE id='s'").image_uri, NOUVELLE_RACINE + 'visite-technique/patrimoine-images/site/s/x.jpg');
  assert.equal(get("SELECT image_uri FROM clients").image_uri, NOUVELLE_RACINE + 'visite-technique/patrimoine-images/client/c/y.jpg');
  assert.equal(get("SELECT uri FROM api_visit_photo_outbox").uri, NOUVELLE_RACINE + 'visite-technique/photos/V/a.jpg');
  // Not METRA files, or unsafe: left exactly as they were, and no abort.
  assert.equal(get("SELECT image_uri FROM sites WHERE id='web'").image_uri, 'https://intranet.example/site.jpg');
  assert.equal(get("SELECT plan_uri FROM sites WHERE id='bad'").plan_uri, ANCIENNE + 'visite-technique/site-plans/%2e%2e/x.png');
  assert.equal(get("SELECT image_uri FROM sites WHERE id='bad'").image_uri, 'content://picker/1');
});

test('the extra references are not added to the missing-media count', () => {
  const report = src.slice(src.indexOf('async function mediaReport('), src.indexOf('function assertMediaConsent'));
  assert.match(report, /await eachMedia\(db,async \(\{table,uri\}\)=>\{/);
  assert.doesNotMatch(report, /REFERENCES_A_RECALER/);
});
