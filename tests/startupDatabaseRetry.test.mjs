import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installVisitDatabaseChangeListener } from '../visitLocalChanges.js';

const source = readFileSync(new URL('../database/index.js', import.meta.url), 'utf8');

// Load database/index.js with fakes for its imports.
function charger(deps) {
  const corps = source
    .replace(/^import .*$/gm, '')
    .replace(/^export \{[^}]*\};?$/gm, '')
    .replace(/^export (async function|function)/gm, '$1');
  const noms = Object.keys(deps);
  return new Function(...noms, 'require', `${corps}\nreturn { openAppDatabase, closeAppDatabase };`)(
    ...noms.map((n) => deps[n]), () => ({}));
}

function scenario({ echecsMigration }) {
  const ouvertures = [];
  let restantes = echecsMigration;
  const SQLite = {
    async openDatabaseAsync(nom, options) {
      const db = {
        nom, options, ferme: false,
        async execAsync() {}, async getAllAsync() { return [{ key: 'reference_catalog_icpe_v2' }, { key: 'equipment_catalog_core_v3' }]; },
        async runAsync() {}, async closeAsync() { this.ferme = true; },
      };
      ouvertures.push(db);
      return db;
    },
  };
  const deps = {
    SQLite, DATABASE_NAME: 'visite_technique.db',
    migrateDatabase: async () => { if (restantes > 0) { restantes -= 1; throw new Error('database is locked'); } },
    verifyDatabaseIntegrity: async () => ({}),
    repairIntranetSiteLocalIdentityOnce: async () => {},
    restoreSessionActive: () => false,
    recoverInterruptedRestore: async () => {},
    installerFileTransactions: () => {},
    installVisitDatabaseChangeListener,
  };
  return { api: charger(deps), ouvertures };
}

test('a failed start closes its connection; the retry opens a new one and works', async () => {
  const { api, ouvertures } = scenario({ echecsMigration: 1 });
  await assert.rejects(api.openAppDatabase(), /database is locked/, 'the first error is shown, not masked');
  assert.equal(ouvertures.length, 1);
  assert.equal(ouvertures[0].ferme, true, 'no native connection left behind');
  const db = await api.openAppDatabase();
  assert.equal(ouvertures.length, 2);
  assert.equal(db, ouvertures[1]);
  assert.equal(db.ferme, false);
});

test('every open asks for a new native connection, never the cached one', async () => {
  const { api, ouvertures } = scenario({ echecsMigration: 0 });
  await api.openAppDatabase();
  assert.deepEqual(ouvertures[0].options, { useNewConnection: true, enableChangeListener: true });
  // Same promise for concurrent callers: one connection only.
  await Promise.all([api.openAppDatabase(), api.openAppDatabase()]);
  assert.equal(ouvertures.length, 1);
});
