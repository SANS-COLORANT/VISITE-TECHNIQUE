import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { photoLabelAvecNomFichier, legendePhotoEditable } from '../photoExportPolicy.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  const directory = new URL('../database/migrations/', import.meta.url);
  for (const name of readdirSync(directory).filter(name => /^\d+_.*\.js$/.test(name)).sort()) {
    const sql = readFileSync(new URL(name, directory), 'utf8').match(/sql:\s*`([\s\S]*?)`/);
    if (sql) db.exec(sql[1]);
  }
  db.exec(`INSERT INTO clients(id,nom) VALUES('C','Client');
    INSERT INTO sites(id,client_id,nom_site) VALUES('S','C','Site');
    INSERT INTO visites(id,site_id,statut,trame_id) VALUES('V','S','terminee','icpe_v1'),('V-legacy','S','terminee','icpe_v1');`);
  return db;
}

function facade(db) {
  return {
    runAsync: async (sql, args = []) => db.prepare(sql).run(...args),
    getFirstAsync: async (sql, args = []) => db.prepare(sql).get(...args) || null,
  };
}

// Load db.js's remplacerPhoto alone, on a real SQLite database.
function loadRemplacerPhoto(db) {
  const src = readFileSync(new URL('../db.js', import.meta.url), 'utf8');
  const start = src.indexOf('async function remplacerPhoto(');
  const end = src.indexOf('\n}', start) + 2;
  const fn = src.slice(start, end);
  const getDb = async () => facade(db);
  return new Function('getDb', `${fn}\nreturn remplacerPhoto;`)(getDb);
}

function loadRenommerPhoto(db) {
  const source = readFileSync(new URL('../photoDb.js', import.meta.url), 'utf8');
  const start = source.indexOf('export async function renommerPhotoVisite(');
  const end = source.indexOf('\n}', start) + 2;
  const fn = source.slice(start, end).replace(/^export /, '');
  return new Function('openAppDatabase', 'photoLabelAvecNomFichier', 'legendePhotoEditable',
    `${fn}\nreturn renommerPhotoVisite;`)(async () => facade(db), photoLabelAvecNomFichier, legendePhotoEditable);
}

test('legacy retake remains repairable only before any uncertain upload attempt', async (t) => {
  const db = fixture(); t.after(() => db.close());
  const insert = db.prepare(`INSERT INTO api_visit_photo_outbox(photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,status,ordre,attempt_count) VALUES(?,?,?,?,?,?,?,?,?)`);
  for (const [id, status, tries] of [['p-pending', 'pending', 0], ['p-retry', 'retry', 0], ['p-tried', 'retry', 1], ['p-sending', 'sending', 1], ['p-synced', 'synced', 1]]) {
    db.prepare("INSERT INTO photos(id,visite_id,uri) VALUES(?,'V',?)").run(id, 'file:///old/' + id + '.jpg');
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

test('captured photo transports retain frozen URI and caption, while local changes remain editable', async (t) => {
  const db = fixture(); t.after(() => db.close());
  // This narrow transport test only needs the snapshot ownership relationship.
  // Capture/file integrity and restore are exercised by the integration suite.
  db.exec(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,remote_visit_id)
    VALUES('visit-ack','V','1','{}',2,'synced','2');
    INSERT INTO api_visit_snapshots(envoi_id,visite_id,payload_json,state_json,fingerprint_json,media_json,status,remote_visit_id,captured_at,acknowledged_at,updated_at)
    VALUES('visit-ack','V','{}','{}','{}','[]','synced','2','2026-12-09','2026-12-09','2026-12-09');`);
  const insertPhoto = db.prepare('INSERT INTO photos(id,visite_id,uri,label) VALUES(?,?,?,?)');
  const insertUpload = db.prepare(`INSERT INTO api_visit_photo_outbox(photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,description,status,ordre,attempt_count)
    VALUES(?,?,?,?,?,?,?,?,?,?)`);
  const cases = [
    ['frozen-pending','V','pending',0], ['frozen-retry','V','retry',1],
    ['legacy-pending','V-legacy','pending',0], ['legacy-retry','V-legacy','retry',1],
  ];
  for (const [id, visit, status, attempts] of cases) {
    insertPhoto.run(id, visit, `file:///working/${id}.jpg`, 'Légende A');
    insertUpload.run(id, visit, `e-${id}`, '1', '2', `file:///frozen/${id}.jpg`, 'Légende A', status, 1, attempts);
  }
  const replace = loadRemplacerPhoto(db), rename = loadRenommerPhoto(db);
  for (const [id, visit] of cases) {
    await replace(id, `file:///new/${id}.jpg`);
    await rename(visit, id, 'Légende B');
    const local = db.prepare('SELECT uri,label FROM photos WHERE id=?').get(id);
    assert.equal(local.uri, `file:///new/${id}.jpg`);
    assert.equal(local.label, 'Légende B');
  }
  for (const id of ['frozen-pending','frozen-retry']) {
    const upload = db.prepare('SELECT * FROM api_visit_photo_outbox WHERE photo_id=?').get(id);
    assert.equal(upload.uri, `file:///frozen/${id}.jpg`);
    assert.equal(upload.description, 'Légende A');
    assert.equal(upload.status, id.endsWith('pending') ? 'pending' : 'retry');
    assert.equal(upload.error_code, null, 'the captured copy remains available; this is not a deleted legacy transport file');
  }
  const pending = db.prepare("SELECT uri,description FROM api_visit_photo_outbox WHERE photo_id='legacy-pending'").get();
  assert.equal(pending.uri, 'file:///new/legacy-pending.jpg');
  assert.equal(pending.description, 'Légende B');
  const tried = db.prepare("SELECT uri,description,status,error_code FROM api_visit_photo_outbox WHERE photo_id='legacy-retry'").get();
  assert.equal(tried.uri, 'file:///frozen/legacy-retry.jpg');
  assert.equal(tried.description, 'Légende A', 'a caption must not change under an already attempted legacy upload ID');
  assert.equal(tried.status, 'validation_error');
  assert.equal(tried.error_code, 'photo_retaken');
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
});
