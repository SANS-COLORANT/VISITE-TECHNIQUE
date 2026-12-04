import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerFileTransactions, installerFileTransactions, executerTransactionManuelle } from '../database/transactionQueue.js';

const pause = (ms = 1) => new Promise((resolve) => setTimeout(resolve, ms));

// One shared SQLite connection with expo-sqlite 16 withTransactionAsync
// semantics (BEGIN / task / COMMIT, and ROLLBACK on the SAME connection
// when anything fails, including its own BEGIN).
function connexionPartagee() {
  const committed = [];
  let pending = null;
  const db = {
    committed,
    async execAsync(sql) {
      await pause();
      if (sql === 'BEGIN') {
        if (pending) throw new Error('cannot start a transaction within a transaction');
        pending = [];
      } else if (sql === 'COMMIT') {
        if (!pending) throw new Error('cannot commit - no transaction is active');
        committed.push(...pending); pending = null;
      } else if (sql === 'ROLLBACK') {
        if (!pending) throw new Error('cannot rollback - no transaction is active');
        pending = null;
      }
    },
    async runAsync(sql) {
      if (sql === 'BEGIN IMMEDIATE') return db.execAsync('BEGIN');
      if (sql === 'COMMIT' || sql === 'ROLLBACK') return db.execAsync(sql);
      await pause();
      if (pending) pending.push(sql); else committed.push(sql);
    },
  };
  db.withTransactionAsync = async function (task) {
    try { await this.execAsync('BEGIN'); await task(); await this.execAsync('COMMIT'); }
    catch (e) { await this.execAsync('ROLLBACK'); throw e; }
  };
  return db;
}

async function suppressionLongueEtFlushNavigation(db) {
  const suppression = db.withTransactionAsync(async () => {
    for (let i = 0; i < 5; i += 1) { await db.runAsync('DELETE visite ' + i); await pause(2); }
  });
  await pause(3);
  const flush = db.withTransactionAsync(async () => { await db.runAsync('UPDATE navigation'); });
  return Promise.allSettled([suppression, flush]);
}

test('without the queue, a concurrent transaction rolls back the other one (reproduces the defect)', async () => {
  const db = connexionPartagee();
  const [suppression] = await suppressionLongueEtFlushNavigation(db);
  // The deletion lost its first statements and then failed: half-written data.
  assert.equal(suppression.status, 'rejected');
  assert.ok(db.committed.length > 0 && db.committed.length < 5, JSON.stringify(db.committed));
});

test('with the queue, both transactions commit completely and in call order', async () => {
  const db = installerFileTransactions(connexionPartagee());
  const results = await suppressionLongueEtFlushNavigation(db);
  assert.deepEqual(results.map((r) => r.status), ['fulfilled', 'fulfilled']);
  assert.deepEqual(db.committed, ['DELETE visite 0', 'DELETE visite 1', 'DELETE visite 2', 'DELETE visite 3', 'DELETE visite 4', 'UPDATE navigation']);
});

test('a failing transaction rolls back only itself and does not block the next one', async () => {
  const db = installerFileTransactions(connexionPartagee());
  const a = db.withTransactionAsync(async () => { await db.runAsync('A1'); throw new Error('boom'); });
  const b = db.withTransactionAsync(async () => { await db.runAsync('B1'); });
  await assert.rejects(a, /boom/);
  await b;
  assert.deepEqual(db.committed, ['B1']);
});

test('manual BEGIN IMMEDIATE (site duplication) shares the same queue', async () => {
  const db = installerFileTransactions(connexionPartagee());
  const manuelle = executerTransactionManuelle(db, async () => {
    await db.runAsync('BEGIN IMMEDIATE');
    await db.runAsync('INSERT site copie'); await pause(5); await db.runAsync('INSERT local copie');
    await db.runAsync('COMMIT');
  });
  await pause(2);
  const flush = db.withTransactionAsync(async () => { await db.runAsync('UPDATE navigation'); });
  await Promise.all([manuelle, flush]);
  assert.deepEqual(db.committed, ['INSERT site copie', 'INSERT local copie', 'UPDATE navigation']);
  assert.equal(installerFileTransactions(db), db, 'idempotent install');
});

test('a waiter that times out reports an error but never runs concurrently', async () => {
  const enFile = creerFileTransactions({ attenteMaxMs: 20 });
  let actifs = 0, maxActifs = 0;
  const travail = (ms) => async () => { actifs += 1; maxActifs = Math.max(maxActifs, actifs); await pause(ms); actifs -= 1; return ms; };
  const longue = enFile(travail(60));
  const abandonnee = enFile(travail(1));
  const suivante = enFile(travail(1)).catch((e) => e);
  await assert.rejects(abandonnee, /trop longtemps/);
  assert.equal(await longue, 60);
  await suivante;
  assert.equal(maxActifs, 1);
});

test('the shared connection installs the queue before migrations run', () => {
  const index = readFileSync(new URL('../database/index.js', import.meta.url), 'utf8');
  const i = index.indexOf('installerFileTransactions(db);');
  assert.ok(i > 0 && i < index.indexOf('await migrateDatabase(db);'));
  const site = readFileSync(new URL('../siteOrganizationDb.js', import.meta.url), 'utf8');
  assert.match(site, /return executerTransactionManuelle\(db, async \(\) => \{\n  await db\.runAsync\('BEGIN IMMEDIATE'\);/);
});
