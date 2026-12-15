/** Synthetic SQLite regressions; no customer backup or network is used. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_TRAME_ID, obtenirTrame, normaliserSectionCode } from '../trameRegistry.js';
import {
  lireTramePourVisite, obtenirTramePourVisite, MINI_CHAUFFERIE_VARIANT_KEY,
} from '../visitTrameContext.js';
import { MINI_CHAUFFERIE_EXTRA_FIELDS, MINI_CHAUFFERIE_PANEL_ID } from '../miniChaufferieIntranet.js';
import * as aliases from '../intranetStorageAliases.js';
import * as ecs from '../ecsApplicability.js';

const mini = { id: '701', nom: 'MINI-CHAUFFERIE' };
const icpe = { id: '101', nom: 'ICPE' };
const base = obtenirTrame(DEFAULT_TRAME_ID);

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(`
    CREATE TABLE visites(id TEXT PRIMARY KEY,trame_id TEXT,progression_pct INTEGER DEFAULT 0,
      api_remote_trame_id TEXT,modifie_le TEXT);
    CREATE TABLE provenances(id TEXT PRIMARY KEY,entite_type TEXT,entite_id TEXT,
      origine TEXT,details_json TEXT,importe_le TEXT);
    CREATE TABLE champs_visite(visite_id TEXT,section_code TEXT,cle TEXT,valeur TEXT,
      PRIMARY KEY(visite_id,section_code,cle));
    CREATE TABLE controles_visite(visite_id TEXT,section_code TEXT,cle TEXT,avis TEXT,
      PRIMARY KEY(visite_id,section_code,cle));
  `);
  const db = {
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
  };
  let nextId = 0;
  const visit = (id, remote = null, historical = 0) => {
    sqlite.prepare('INSERT INTO visites(id,trame_id,api_remote_trame_id) VALUES(?,?,?)')
      .run(id, DEFAULT_TRAME_ID, remote);
    // getVisite exposes this computed alias; it is not a physical column.
    return { ...sqlite.prepare('SELECT * FROM visites WHERE id=?').get(id), api_is_historical: historical };
  };
  const provenance = (id, details, origine = 'api_symfony', date = '2026-01-02 12:00:00') => {
    const key = `p-${++nextId}`;
    sqlite.prepare('INSERT INTO provenances VALUES(?,?,?,?,?,?)')
      .run(key, 'visite', id, origine, JSON.stringify(details), date);
    return key;
  };
  return { sqlite, db, visit, provenance };
}

function loadModule(file, dependencies, symbols) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${source}\nreturn {${symbols.join(',')}};`)(...Object.values(dependencies));
}

test('MINI overlay preserves all original storage identities and official Excel definitions', () => {
  const before = JSON.stringify(base.ui);
  const definition = obtenirTramePourVisite(base, mini);
  assert.equal(definition.id, DEFAULT_TRAME_ID);
  assert.equal(definition.variantKey, MINI_CHAUFFERIE_VARIANT_KEY);
  assert.equal(definition.nom, 'MINI-CHAUFFERIE');
  assert.equal(definition.excel, base.excel);
  for (const [panel, fields] of Object.entries(base.ui.panels)) assert.equal(definition.ui.panels[panel], fields);
  assert.equal(Object.values(definition.ui.panels[MINI_CHAUFFERIE_PANEL_ID]).flat().length, 21);
  assert.equal(definition.ui.tabOrder.filter(id => id === MINI_CHAUFFERIE_PANEL_ID).length, 1);
  assert.ok(definition.ui.tabOrder.indexOf(MINI_CHAUFFERIE_PANEL_ID) < definition.ui.tabOrder.indexOf('p-equip'));
  assert.equal(obtenirTramePourVisite(base, mini), definition);
  assert.equal(obtenirTramePourVisite(definition, mini), definition);
  assert.equal(JSON.stringify(base.ui), before);
  assert.equal(base.nom, 'ICPE');
  assert.equal(base.ui.panels[MINI_CHAUFFERIE_PANEL_ID], undefined);
  for (const id of ['vmc', 'pre_allumage', 'reseau_chaleur_v1', 'remar_v1']) {
    const other = obtenirTrame(id);
    assert.equal(obtenirTramePourVisite(other, mini), other);
  }
});

test('frozen upload destination wins over newer preparation, without any write', async t => {
  const f = fixture(t);
  const visit = f.visit('bound', mini.id);
  f.provenance(visit.id, { sourceType: 'upload_binding', trame: mini }, 'api_symfony', '2026-01-01 12:00:00');
  f.provenance(visit.id, { sourceType: 'preparation_visite', trame: icpe });
  // Query-only is enforced by SQLite, not just by a mocked runAsync method.
  f.sqlite.exec('PRAGMA query_only=ON');
  const before = f.sqlite.prepare('SELECT total_changes() AS n').get().n;
  const definition = await lireTramePourVisite(f.db, visit);
  assert.equal(definition.variantKey, MINI_CHAUFFERIE_VARIANT_KEY);
  assert.equal(f.sqlite.prepare('SELECT total_changes() AS n').get().n, before);
});

test('same-second provenance priority and imported historical template are deterministic', async t => {
  const f = fixture(t);
  const visit = f.visit('same-second', mini.id);
  f.provenance(visit.id, { sourceType: 'preparation_visite', trame: icpe });
  f.provenance(visit.id, { sourceType: 'upload_binding', trame: mini });
  assert.equal((await lireTramePourVisite(f.db, visit)).variantKey, MINI_CHAUFFERIE_VARIANT_KEY);
  const history = f.visit('history', mini.id, 1);
  f.provenance(history.id, { sourceType: 'imported_latest_visit', trame: mini }, 'api_symfony', '2026-01-01 12:00:00');
  f.provenance(history.id, { sourceType: 'preparation_visite', trame: icpe });
  assert.equal((await lireTramePourVisite(f.db, history)).nom, 'MINI-CHAUFFERIE');
});

test('numeric type 12 alone and mismatched references never activate MINI', async t => {
  const f = fixture(t);
  const noReference = f.visit('no-reference', '12');
  assert.equal(await lireTramePourVisite(f.db, noReference), base);
  f.provenance(noReference.id, { sourceType: 'preparation_visite', trame: { id: '12', nom: 'ICPE' } });
  assert.equal(await lireTramePourVisite(f.db, noReference), base);
  assert.equal(obtenirTramePourVisite(base, { id: '12' }), base);
  const stale = f.visit('stale-reference', '999');
  f.provenance(stale.id, { sourceType: 'preparation_visite', trame: mini });
  assert.equal(await lireTramePourVisite(f.db, stale), base);
});

test('validated Excel marker restores MINI only in the absence of a frozen remote template', async t => {
  const f = fixture(t);
  const visit = f.visit('excel');
  f.provenance(visit.id, { miniChaufferie: { version: 1, nom: 'MINI-CHAUFFERIE' } }, 'import_excel');
  assert.equal((await lireTramePourVisite(f.db, visit)).variantKey, MINI_CHAUFFERIE_VARIANT_KEY);
  f.provenance(visit.id, { sourceType: 'preparation_visite', trame: icpe });
  assert.equal(await lireTramePourVisite(f.db, visit), base);
  const invalid = f.visit('excel-invalid');
  f.provenance(invalid.id, { miniChaufferie: { version: 2, nom: 'MINI-CHAUFFERIE' } }, 'import_excel');
  assert.equal(await lireTramePourVisite(f.db, invalid), base);
  const malformed = f.visit('malformed');
  const brokenId = f.provenance(malformed.id, { sourceType: 'preparation_visite', trame: mini });
  f.sqlite.prepare('UPDATE provenances SET details_json=? WHERE id=?').run('{broken', brokenId);
  assert.equal(await lireTramePourVisite(f.db, malformed), base);
});

test('progress and tab caches separate MINI and ICPE while the visit keeps the same trame_id', async t => {
  const f = fixture(t);
  const visit = f.visit('same-local-identity', icpe.id);
  const provenanceId = f.provenance(visit.id, { sourceType: 'preparation_visite', trame: icpe });
  const badge = loadModule('visitTabStatusDb.js', {
    ...aliases, ...ecs, DEFAULT_TRAME_ID, normaliserSectionCode, lireTramePourVisite,
    getDb: async () => f.db, remarFamilleEquipement: () => null,
  }, ['calculerEtatOnglets']);
  const progress = loadModule('visitProgressDb.js', {
    ...aliases, ...ecs, normaliserSectionCode, lireTramePourVisite,
    calculerEtatOnglets: badge.calculerEtatOnglets,
  }, ['recalculerProgressionVisite']);
  const writeField = (sectionCode, field) => {
    const table = field.type === 'champ' ? 'champs_visite' : 'controles_visite';
    const value = field.type === 'champ' ? 'Renseigné' : 'S';
    f.sqlite.prepare(`INSERT OR REPLACE INTO ${table} VALUES(?,?,?,?)`).run(visit.id, sectionCode, field.cle, value);
  };
  for (const [panel, sections] of Object.entries(base.ui.panels)) {
    for (const [section, fields] of Object.entries(sections)) {
      for (const field of fields) writeField(normaliserSectionCode(panel, section), field);
    }
  }
  const first = await progress.recalculerProgressionVisite(f.db, visit.id, { withStatus: true });
  assert.equal(first.pct, 100);
  assert.equal(first.etat.tabs[MINI_CHAUFFERIE_PANEL_ID], undefined);
  const switchRemote = remote => {
    f.sqlite.prepare('UPDATE provenances SET details_json=? WHERE id=?')
      .run(JSON.stringify({ sourceType: 'preparation_visite', trame: remote }), provenanceId);
    f.sqlite.prepare('UPDATE visites SET api_remote_trame_id=? WHERE id=?').run(remote.id, visit.id);
  };
  switchRemote(mini);
  const pending = await progress.recalculerProgressionVisite(f.db, visit.id, { withStatus: true });
  assert.ok(pending.pct < 100);
  assert.equal(pending.etat.tabs[MINI_CHAUFFERIE_PANEL_ID].total, 21);
  assert.equal(pending.etat.tabs[MINI_CHAUFFERIE_PANEL_ID].done, 0);
  for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) writeField(field.sectionCode, field);
  const completed = await progress.recalculerProgressionVisite(f.db, visit.id, { withStatus: true });
  assert.equal(completed.pct, 100);
  assert.equal(completed.etat.tabs[MINI_CHAUFFERIE_PANEL_ID].done, 21);
  switchRemote(icpe);
  const restored = await progress.recalculerProgressionVisite(f.db, visit.id, { withStatus: true });
  assert.equal(restored.pct, 100);
  assert.deepEqual(restored.etat, first.etat);
  assert.equal(f.sqlite.prepare('SELECT trame_id FROM visites WHERE id=?').get(visit.id).trame_id, DEFAULT_TRAME_ID);
  switchRemote(mini);
  assert.equal((await badge.calculerEtatOnglets(visit.id, DEFAULT_TRAME_ID)).tabs[MINI_CHAUFFERIE_PANEL_ID].done, 21);
});
