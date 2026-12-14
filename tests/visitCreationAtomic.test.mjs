import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Load visitCreationDb.js with injected dependencies (same technique as the
// .github/scripts SQLite contract tests): imports are stripped and every
// imported name is provided explicitly.
function loadCreation(deps) {
  const source = readFileSync(new URL('../visitCreationDb.js', import.meta.url), 'utf8')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=async\s+function)/g, '');
  return new Function(...Object.keys(deps), `${source}\nreturn { creerVisiteProduction };`)(...Object.values(deps));
}

function fakeDb() {
  const visites = new Map();
  return {
    visites,
    async getFirstAsync() { return { site_id: 'site' }; },
    async runAsync(sql, params) { if (/INSERT INTO visites/.test(sql)) visites.set(params[0], { statut: 'en_cours' }); },
    async withTransactionAsync(task) { await task(); },
  };
}

function deps(db, overrides = {}) {
  let n = 0;
  const deleted = [];
  const base = {
    getDb: async () => db, createId: () => 'V' + (++n),
    obtenirTrame: (id) => ({ id: id || 'icpe_v1' }), DEFAULT_TRAME_ID: 'icpe_v1',
    dossierVisiteMetra: async () => {}, obtenirRacineMetra: async () => null,
    importApiReferenceForVisit: async () => {}, importLatestApiVisitForLocal: async () => {},
    importSelectedPreparationCriteria: async () => {}, prepareIntranetSelectedTrame: async () => null,
    pinPhotoReferencesForVisit: async () => {}, preremplirVisiteDepuisContexte: async () => {},
    copyLatestSameTrameVisit: async () => ({}), restorePreAllumageSnapshot: async () => {},
    assurerStructureSitePreAllumage: async () => {}, chargerPreAllumageModulaire: async () => {},
    figerItemsRemarPourVisite: async () => {}, initialiserHeureNouvelleVisite: async () => {},
    supprimerVisiteComplete: async (id) => { deleted.push(id); db.visites.delete(id); },
    ...overrides,
  };
  return { base, deleted };
}

test('a failing preparation step leaves no half-prefilled "en cours" visit behind', async () => {
  const db = fakeDb();
  const { base, deleted } = deps(db, { copyLatestSameTrameVisit: async () => { throw new Error('copie impossible'); } });
  const { creerVisiteProduction } = loadCreation(base);
  await assert.rejects(creerVisiteProduction({ siteId: 'site' }), /copie impossible/);
  assert.deepEqual(deleted, ['V1']);
  assert.equal(db.visites.size, 0);
});

test('a retry after a failure creates exactly one visit', async () => {
  const db = fakeDb();
  let fail = true;
  const { base } = deps(db, { preremplirVisiteDepuisContexte: async () => { if (fail) { fail = false; throw new Error('réseau'); } } });
  const { creerVisiteProduction } = loadCreation(base);
  await assert.rejects(creerVisiteProduction({ siteId: 'site' }));
  const id = await creerVisiteProduction({ siteId: 'site' });
  assert.equal(id, 'V2');
  assert.deepEqual([...db.visites.keys()], ['V2']);
});

test('the original error is kept even when cleanup itself fails', async () => {
  const db = fakeDb();
  const { base } = deps(db, {
    figerItemsRemarPourVisite: async () => { throw new Error('REMAR figé impossible'); },
    supprimerVisiteComplete: async () => { throw new Error('nettoyage'); },
  });
  const { creerVisiteProduction } = loadCreation(base);
  const warn = console.warn; console.warn = () => {};
  try { await assert.rejects(creerVisiteProduction({ siteId: 'site', trameId: 'remar_v1' }), /REMAR figé impossible/); }
  finally { console.warn = warn; }
});

test('a successful creation is untouched', async () => {
  const db = fakeDb();
  const { base, deleted } = deps(db);
  const { creerVisiteProduction } = loadCreation(base);
  assert.equal(await creerVisiteProduction({ siteId: 'site' }), 'V1');
  assert.deepEqual(deleted, []);
  assert.equal(db.visites.get('V1').statut, 'en_cours');
});
