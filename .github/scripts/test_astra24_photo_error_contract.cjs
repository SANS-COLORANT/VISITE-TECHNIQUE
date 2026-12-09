'use strict';
// Exercise METRA's actual JS photo-row classification on synthetic payloads.
// Only native files/HTTPS are simulated; helpers, ACK storage and transactions
// use production JavaScript and a real, migrated SQLite database.
// This test never reads customer photos or calls the production Intranet.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'intranetVisitPhotoOutboxDb.js'), 'utf8');
assert.match(source, /LOCAL_PHOTO_ERRORS\.has\(String\(error\?\.code/);
assert.match(source, /status='validation_error' AND error_code IN/);
assert.match(source, /\[String\(visiteId\), \.\.\.localCodes\]/);
assert.ok(source.includes('envoiPhotoId: String(row.envoi_photo_id)'));

// Loading the whole module keeps safePositiveId, the serialized ACK queue and
// retry/terminal writers in scope. Extracting sendPhotoRow alone lost them.
function load(file, dependencies = {}, privateNames = []) {
  const contents = fs.readFileSync(path.join(root, file), 'utf8');
  const names = [...contents.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map(match => match[1]);
  const script = contents.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '').replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${script}\nreturn {${[...new Set([...names, ...privateNames])].join(',')}};`)(...Object.values(dependencies));
}

function database() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  const migrationDirectory = path.join(root, 'database/migrations');
  for (const file of fs.readdirSync(migrationDirectory).filter(file => /^\d{3}_.*\.js$/.test(file)).sort()) {
    if (Number(file.slice(0, 3)) > 58) continue;
    const sql = fs.readFileSync(path.join(migrationDirectory, file), 'utf8').match(/sql:\s*`([\s\S]*?)`/);
    if (sql) sqlite.exec(sql[1]);
  }
  const trace = [];
  let transaction = null;
  let sequence = 0;
  const handle = (scope, transactionId = null) => {
    const statement = (method, sql, params = []) => {
      if (scope === 'transaction') assert.equal(transaction, transactionId, 'transaction handle must still be active');
      trace.push({ type: 'sql', method, sql, scope, transaction });
      return sqlite.prepare(sql)[method](...params);
    };
    return {
      getAllAsync: async (sql, params) => statement('all', sql, params),
      getFirstAsync: async (sql, params) => statement('get', sql, params) || null,
      runAsync: async (sql, params) => statement('run', sql, params),
    };
  };
  const db = handle('root');
  db.withExclusiveTransactionAsync = async work => {
    assert.equal(transaction, null, 'photo ACK transactions must be serialized');
    sqlite.exec('BEGIN IMMEDIATE');
    const id = ++sequence;
    transaction = id;
    trace.push({ type: 'begin', transaction: id });
    try {
      const result = await work(handle('transaction', id));
      sqlite.exec('COMMIT');
      trace.push({ type: 'commit', transaction: id });
      return result;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      trace.push({ type: 'rollback', transaction: id });
      throw error;
    } finally {
      transaction = null;
    }
  };
  return { db, sqlite, trace };
}

const local = new Set([
  'photo_missing', 'photo_too_large', 'photo_local_missing',
  'photo_local_empty', 'photo_local_too_large', 'photo_local_invalid_uri',
  'photo_local_permission_denied', 'photo_upload_invalid_metadata',
  'secure_photo_upload_missing',
]);
const visitEnvoiId = '22222222-2222-4222-8222-222222222222';
const documentDirectory = 'file:///private/';
const copyPath = 'visite-technique/photos/sync-snapshots/visit-1/photo-local-1.jpg';
const row = {
  photo_id: 'photo-local-1', visite_id: 'visit-1', envoi_photo_id: '11111111-1111-4111-8111-111111111111',
  remote_client_id: '12', remote_visit_id: '123', uri: documentDirectory + copyPath,
  description: 'Photo de test', ordre: 1, grand_format: 0,
  categorie_id: null, sous_categorie_id: null, critere_id: null, attempt_count: 0,
};

async function main() {
  const { db, sqlite, trace } = database();
  try {
    sqlite.exec(`
      INSERT INTO clients(id,nom) VALUES('client-1','Client synthétique');
      INSERT INTO sites(id,client_id,nom_site) VALUES('site-1','client-1','Site synthétique');
      INSERT INTO visites(id,site_id,statut,trame_id) VALUES('visit-1','site-1','terminee','icpe_v1');
    `);
    const photo = { id: row.photo_id, visite_id: row.visite_id, inclure_export: 1,
      uri: documentDirectory + 'visite-technique/photos/photo-local-1.jpg' };
    await db.runAsync('INSERT INTO photos(id,visite_id,uri,inclure_export) VALUES(?,?,?,?)',
      [photo.id, photo.visite_id, photo.uri, photo.inclure_export]);
    await db.runAsync(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,remote_visit_id)
      VALUES(?,?,?,'{}',2,'synced',?)`, [visitEnvoiId, row.visite_id, row.remote_client_id, row.remote_visit_id]);
    await db.runAsync(`INSERT INTO api_visit_snapshots(envoi_id,visite_id,payload_json,state_json,fingerprint_json,media_json,status,remote_visit_id,captured_at,acknowledged_at,updated_at)
      VALUES(?,?,'{}',?,'{}',?,'synced',?,'2026-12-09','2026-12-09','2026-12-09')`, [
      visitEnvoiId, row.visite_id,
      JSON.stringify({ version: 1, visit: { id: row.visite_id }, tables: { photos: [photo] }, shared: {} }),
      JSON.stringify([{ id: row.photo_id, copyUri: '@documents/' + copyPath,
        originalUri: '@documents/visite-technique/photos/photo-local-1.jpg', bytes: 52, md5: 'synthetic-photo-md5' }]),
      row.remote_visit_id,
    ]);
    const FileSystem = {
      documentDirectory,
      getInfoAsync: async uri => {
        assert.equal(uri, row.uri, 'the immutable queued copy is uploaded');
        return { exists: true, size: 52 };
      },
      deleteAsync: async () => assert.fail('the current acknowledged photo copy must not be deleted'),
    };
    const snapshot = load('intranetVisitSnapshotDb.js', {
      FileSystem, getDb: async () => db,
      cheminMediaRelatif: load('backupPolicy.js').cheminMediaRelatif,
      notifyVisitLocalChange: load('visitLocalChanges.js').notifyVisitLocalChange,
    });
    let failure = null;
    let ackId = 1001;
    let replayed = false;
    const { sendPhotoRow, shouldPause } = load('intranetVisitPhotoOutboxDb.js', {
      FileSystem, getDb: async () => db, ...snapshot,
      uploadProtectedVisitPhoto: async (url, fields, file) => {
        assert.equal(url, '/api/clients/12/visites/123/photos');
        assert.equal(fields.envoiPhotoId, row.envoi_photo_id);
        assert.equal(file.uri, row.uri);
        if (failure) throw failure;
        return { envoiPhotoId: row.envoi_photo_id, rejoue: replayed,
          photo: { id: ackId, visiteId: row.remote_visit_id } };
      },
    }, ['sendPhotoRow', 'shouldPause']);
    const readTransport = () => db.getFirstAsync('SELECT * FROM api_visit_photo_outbox WHERE envoi_photo_id=?', [row.envoi_photo_id]);
    const readAcks = () => db.getAllAsync('SELECT * FROM api_visit_snapshot_photo_acks WHERE envoi_id=?', [visitEnvoiId]);
    const reset = async () => {
      await db.runAsync('DELETE FROM api_visit_photo_outbox');
      await db.runAsync('DELETE FROM api_visit_snapshot_photo_acks');
      const columns = Object.keys(row);
      await db.runAsync(`INSERT INTO api_visit_photo_outbox(${columns.join(',')}) VALUES(${columns.map(() => '?').join(',')})`, Object.values(row));
      trace.length = 0;
      failure = null;
      ackId = 1001;
      replayed = false;
    };
    const assertFailure = async (result, code, expected, pause) => {
      assert.equal(result.status, 'error');
      assert.equal(result.error?.code, code, 'the original error must not be hidden by a missing helper');
      const saved = await readTransport();
      assert.deepEqual([[saved.status, saved.error_code]], [[expected, code]]);
      assert.equal(saved.envoi_photo_id, row.envoi_photo_id, 'an error preserves the idempotency key');
      assert.equal(saved.remote_photo_id, null);
      assert.equal(saved.synced_at, null);
      assert.equal((await readAcks()).length, 0, 'an error cannot archive a successful ACK');
      assert.equal(shouldPause([result]), pause, code + ' batch-pause policy');
    };
    const assertAcknowledged = async result => {
      assert.equal(result.status, 'synced', result.error?.stack);
      const saved = await readTransport();
      assert.equal(saved.status, 'synced');
      assert.equal(saved.remote_photo_id, String(ackId));
      assert.equal(saved.http_status, replayed ? 200 : 201);
      assert.equal(saved.replayed, replayed ? 1 : 0);
      assert.equal(saved.error_code, null);
      assert.ok(saved.synced_at);
      const archived = await readAcks();
      assert.equal(archived.length, 1);
      const acknowledged = JSON.parse(archived[0].row_json);
      assert.equal(acknowledged.envoi_photo_id, row.envoi_photo_id);
      assert.equal(acknowledged.remote_photo_id, String(ackId));
      assert.equal(acknowledged.remote_visit_id, row.remote_visit_id);
      assert.equal(acknowledged.status, 'synced');
      assert.equal(acknowledged.uri, '@documents/' + copyPath);
      const update = trace.find(entry => entry.type === 'sql' && /UPDATE api_visit_photo_outbox SET status='synced'/.test(entry.sql));
      const archive = trace.find(entry => entry.type === 'sql' && /INSERT OR IGNORE INTO api_visit_snapshot_photo_acks/.test(entry.sql));
      assert.equal(update?.scope, 'transaction');
      assert.equal(archive?.scope, 'transaction');
      assert.equal(update.transaction, archive.transaction, 'outbox ACK and snapshot ACK commit together');
      const commitIndex = trace.findIndex(entry => entry.type === 'commit' && entry.transaction === archive.transaction);
      const pruningIndex = trace.findIndex(entry => entry.type === 'sql' && /envoi_id<>\? AND status='synced'/.test(entry.sql));
      assert.ok(commitIndex >= 0);
      assert.ok(pruningIndex > commitIndex,
        'production snapshot pruning executes after the ACK commit');
      assert.equal((await snapshot.getSnapshotRestoreAvailability(row.visite_id)).available, true);
    };

    let checks = 0;
    for (const code of local) {
      await reset();
      failure = Object.assign(new Error('synthetic local photo error'), { code });
      await assertFailure(await sendPhotoRow(db, await readTransport()), code, 'validation_error', false);
      checks += 1;
    }
    for (const [code, expected, pause, status] of [
      ['METRA_INTRANET_NETWORK_ERROR', 'retry', true, 0],
      ['server_busy', 'retry', true, 503],
      ['http_redirect_blocked', 'rejected', false, 307],
      ['invalid_photo_ack', 'rejected', false, 0],
      ['session_expired', 'auth_error', true, 401],
    ]) {
      await reset();
      failure = Object.assign(new Error('synthetic transport error'), { code, status });
      await assertFailure(await sendPhotoRow(db, await readTransport()), code, expected, pause);
      checks += 1;
    }

    // The existing successful case now supplies the numeric API identifier and
    // verifies its real transaction and immutable snapshot acknowledgement.
    await reset();
    await assertAcknowledged(await sendPhotoRow(db, await readTransport()));
    checks += 1;

    // This was the old success fixture. It must now be rejected, never green.
    await reset();
    ackId = 'remote-photo-1';
    await assertFailure(await sendPhotoRow(db, await readTransport()), 'invalid_photo_ack', 'rejected', false);
    assert.equal(trace.filter(entry => entry.type === 'begin').length, 0,
      'an invalid ACK must be rejected before any ACK transaction');
    checks += 1;

    // Failure between the outbox UPDATE and snapshot INSERT must roll both
    // back. A later idempotent ACK retries the exact same UUID successfully.
    await reset();
    sqlite.exec(`CREATE TEMP TRIGGER fail_photo_ack BEFORE INSERT ON api_visit_snapshot_photo_acks
      BEGIN SELECT RAISE(ABORT,'synthetic snapshot ACK failure'); END;`);
    const interrupted = await sendPhotoRow(db, await readTransport());
    assert.equal(interrupted.status, 'error');
    assert.match(interrupted.error?.message || '', /synthetic snapshot ACK failure/);
    const pending = await readTransport();
    assert.equal(pending.status, 'retry');
    assert.equal(pending.envoi_photo_id, row.envoi_photo_id);
    assert.equal(pending.remote_photo_id, null);
    assert.equal(pending.synced_at, null);
    assert.equal((await readAcks()).length, 0);
    assert.equal(trace.filter(entry => entry.type === 'rollback').length, 1);
    checks += 1;

    sqlite.exec('DROP TRIGGER fail_photo_ack');
    trace.length = 0;
    replayed = true;
    await assertAcknowledged(await sendPhotoRow(db, pending));
    assert.equal((await readTransport()).attempt_count, 2);
    checks += 1;
    assert.equal((await db.getAllAsync('PRAGMA foreign_key_check')).length, 0);
    console.log('ASTRA24 photo outbox classification PASS:', checks,
      'synthetic cases on production sendPhotoRow/shouldPause with SQLite ACK transactions');
  } finally {
    sqlite.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
