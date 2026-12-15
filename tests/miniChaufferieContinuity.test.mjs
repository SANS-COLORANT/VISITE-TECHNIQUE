/** MINI continuity on the real migrated schema; synthetic data, offline only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { obtenirTrame } from '../trameRegistry.js';
import { construireIndexSemantiqueTrame } from '../trameSemanticMesh.js';
import { lireTramePourVisite, obtenirTramePourVisite, MINI_CHAUFFERIE_VARIANT_KEY } from '../visitTrameContext.js';
import { preremplirVisiteDepuisContexte } from '../visitPrefillDb.js';
import { copyLatestSameTrameVisit } from '../visitLatestSnapshotDb.js';
import { cloneLatestVisitsForSite } from '../siteVisitCloneDb.js';
import { MINI_CHAUFFERIE_EXTRA_FIELDS } from '../miniChaufferieIntranet.js';

const mini = { id: '701', nom: 'MINI-CHAUFFERIE' };
const icpe = { id: '101', nom: 'ICPE' };
const outdoor = MINI_CHAUFFERIE_EXTRA_FIELDS.find(field => field.temperature);
const identity = field => `${field.sectionCode}||${field.cle}`;

async function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  t.after(() => sqlite.close());
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async withTransactionAsync(work) {
      sqlite.exec('BEGIN');
      try { const result = await work(); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  await migrateDatabase(db);
  sqlite.exec(`INSERT INTO clients(id,nom) VALUES('c','Client synthétique');
    INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site A'),('copied-site','c','Site B');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES
      ('local','s','installation_technique','Chaufferie A'),
      ('copied-local','copied-site','installation_technique','Chaufferie B');`);
  let sequence = 0;
  const visit = async (id, remote, date = '2026-01-03', statut = 'en_cours') => {
    await db.runAsync(`INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut,api_remote_trame_id)
      VALUES(?,'s','local','icpe_v1',?,?,?)`, [id, date, statut, remote?.id || null]);
    if (remote) await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,details_json)
      VALUES(?,'visite',?,'api_symfony',?)`, [`reference-${++sequence}`, id,
      JSON.stringify({ sourceType: 'preparation_visite', trame: remote })]);
    return db.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]);
  };
  const fillExtras = async id => {
    for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) {
      if (field.type === 'champ') await db.runAsync(
        'INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
        [id, field.sectionCode, field.cle, field.cle === 'Marque' ? 'Fabricant témoin' : '2 bât. / 30 logements / 1 800 m²']);
      else await db.runAsync(
        'INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,?,?,?,?)',
        [id, field.sectionCode, field.cle, 'N.S', `Observation : ${field.section} / ${field.cle}`]);
    }
    await db.runAsync('INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
      [id, outdoor.sectionCode, outdoor.cle, '0']);
  };
  const values = async id => ({
    fields: await db.getAllAsync('SELECT section_code,cle,valeur FROM champs_visite WHERE visite_id=? ORDER BY section_code,cle', [id]),
    controls: await db.getAllAsync('SELECT section_code,cle,avis,commentaire FROM controles_visite WHERE visite_id=? ORDER BY section_code,cle', [id]),
  });
  return { sqlite, db, visit, fillExtras, values };
}

function loadPhotoModule(dependencies) {
  const source = readFileSync(new URL('../photoModeVisitData.js', import.meta.url), 'utf8')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '');
  return new Function(...Object.keys(dependencies), `${source}\nreturn {buildPhotoModeVisitSnapshot,applyPhotoModeTargetUpdate};`)(...Object.values(dependencies));
}

test('all ICPE semantic identities survive the overlay, and other explicit generic fields stay scoped', () => {
  const base = obtenirTrame('icpe_v1');
  const ordinary = construireIndexSemantiqueTrame(base);
  const contextual = construireIndexSemantiqueTrame(obtenirTramePourVisite(base, mini));
  for (const [storage, field] of ordinary.byStorage) {
    assert.equal(contextual.byStorage.get(storage)?.semanticKey, field.semanticKey, storage);
  }
  for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) {
    assert.match(contextual.byStorage.get(identity(field)).semanticKey, /^mini_chaufferie\./);
  }
  const generic = construireIndexSemantiqueTrame({ ui: { panels: {
    'p-one': { Section: [{ type: 'champ', cle: 'Type', semanticKey: 'explicit.generic.type' }] },
    'p-two': { Section: [{ type: 'champ', cle: 'Type' }] },
  } } });
  assert.equal(generic.byStorage.get('one.section||Type').semanticKey, 'explicit.generic.type');
  assert.equal(generic.byStorage.get('two.section||Type').semanticKey, 'champ.two.section.type');
});

test('same-local MINI preparation carries extras and a zero reading without changing source history', async t => {
  const f = await fixture(t);
  await f.visit('continuity-source', mini, '2026-01-01', 'terminee');
  await f.fillExtras('continuity-source');
  await f.db.runAsync(`INSERT INTO remarques(id,visite_id,poste,prestation,intranet_etat_avancement)
    VALUES('closed','continuity-source','Observation','Terminée','Terminé')`);
  await f.db.runAsync(`INSERT INTO photos(id,visite_id,entite_key,uri) VALUES('photo','continuity-source','libre','file:///historical.jpg')`);
  const sourceBefore = await f.values('continuity-source');
  const next = await f.visit('continuity-next', mini);
  await preremplirVisiteDepuisContexte(f.db, next.id);
  const reading = await f.db.getFirstAsync('SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
    [next.id, outdoor.sectionCode, outdoor.cle]);
  assert.equal(reading?.valeur, '0', 'mesh carries the actual measurement separately from its prose observation');
  assert.equal((await f.db.getAllAsync("SELECT * FROM controles_visite WHERE visite_id=? AND section_code LIKE 'mini-chaufferie.%'", [next.id])).length, 19);
  const name = await f.db.getFirstAsync("SELECT valeur FROM champs_visite WHERE visite_id=? AND cle='Trame utilisée'", [next.id]);
  assert.equal(name?.valeur, 'MINI-CHAUFFERIE');
  const snapshot = await copyLatestSameTrameVisit(f.db, next.id);
  assert.equal(snapshot.sourceVisitId, 'continuity-source');
  assert.deepEqual(await f.values('continuity-source'), sourceBefore);
  assert.equal((await f.db.getAllAsync('SELECT * FROM photos WHERE visite_id=?', [next.id])).length, 0);
  assert.equal((await f.db.getAllAsync('SELECT * FROM remarques WHERE visite_id=?', [next.id])).length, 0);
  await f.db.runAsync('UPDATE champs_visite SET valeur=? WHERE visite_id=? AND section_code=? AND cle=?',
    ['', next.id, outdoor.sectionCode, outdoor.cle]);
  assert.equal((await copyLatestSameTrameVisit(f.db, next.id)).alreadyCopied, true);
  assert.equal((await f.db.getFirstAsync('SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
    [next.id, outdoor.sectionCode, outdoor.cle])).valeur, '');
});

test('offline continuation keeps a local MINI marker, with no inherited Symfony target', async t => {
  const f = await fixture(t);
  const source = await f.visit('offline-source', mini, '2026-01-01', 'terminee');
  await f.fillExtras(source.id);
  const next = await f.visit('offline-next', null);
  await preremplirVisiteDepuisContexte(f.db, next.id);
  await copyLatestSameTrameVisit(f.db, next.id);
  const actual = await f.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [next.id]);
  assert.equal(actual.trame_id, 'icpe_v1');
  assert.equal(actual.api_remote_trame_id, null);
  assert.equal(actual.api_source_remote_visit_id, null);
  assert.equal((await lireTramePourVisite(f.db, actual)).variantKey, MINI_CHAUFFERIE_VARIANT_KEY);
  const rows = await f.db.getAllAsync("SELECT origine,details_json FROM provenances WHERE entite_type='visite' AND entite_id=?", [next.id]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].origine, 'copie_locale');
  assert.deepEqual(JSON.parse(rows[0].details_json), {
    schemaVersion: 1, sourceType: 'visit_template_copy', sourceVisitId: source.id,
    miniChaufferie: { version: 1, nom: 'MINI-CHAUFFERIE' },
  });
});

test('complete snapshots distinguish MINI and ICPE despite their shared local trame_id', async t => {
  const f = await fixture(t);
  await f.visit('ordinary-history', icpe, '2026-01-01', 'terminee');
  await f.db.runAsync(`INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire)
    VALUES('ordinary-history','conf-local.partie_local','Situation','S','Historique ICPE')`);
  await f.visit('mini-history', mini, '2026-01-02', 'terminee');
  await f.fillExtras('mini-history');
  const ordinary = await f.visit('ordinary-target', icpe, '2026-01-03');
  assert.equal((await copyLatestSameTrameVisit(f.db, ordinary.id)).sourceVisitId, 'ordinary-history');
  assert.equal((await f.db.getAllAsync("SELECT * FROM controles_visite WHERE visite_id=? AND section_code LIKE 'mini-chaufferie.%'", [ordinary.id])).length, 0);
  assert.equal((await lireTramePourVisite(f.db, ordinary)).variantKey, undefined);
  const next = await f.visit('mini-target', mini, '2026-01-04');
  assert.equal((await copyLatestSameTrameVisit(f.db, next.id)).sourceVisitId, 'mini-history');
  assert.equal((await f.db.getAllAsync("SELECT * FROM controles_visite WHERE visite_id=? AND section_code LIKE 'mini-chaufferie.%'", [next.id])).length, 19);
});

test('site copy keeps both template variants and only local template provenance', async t => {
  const f = await fixture(t);
  await f.visit('clone-icpe', icpe, '2026-01-01', 'terminee');
  const source = await f.visit('clone-mini', mini, '2026-01-02', 'terminee');
  await f.fillExtras(source.id);
  await f.db.runAsync(`UPDATE visites SET api_remote_client_id='801',api_remote_local_id='901',api_source_remote_visit_id='1001' WHERE id=?`, [source.id]);
  const sourceBefore = await f.values(source.id);
  const maps = {
    installationMap: new Map([['local', 'copied-local']]), equipmentMap: new Map(),
    networkMap: new Map(), meterMap: new Map(), itemMap: new Map(),
  };
  let sequence = 0;
  const clone = async (db, table, row, overrides, omitted = []) => {
    const copied = Object.fromEntries(Object.entries({ ...row, ...overrides }).filter(([key]) => !omitted.includes(key)));
    const keys = Object.keys(copied);
    await db.runAsync(`INSERT INTO ${table} (${keys.join(',')}) VALUES(${keys.map(() => '?').join(',')})`, Object.values(copied));
  };
  const result = await cloneLatestVisitsForSite(f.db, 's', 'copied-site', maps, clone, async () => {}, () => `copied-${++sequence}`);
  assert.equal(result.visites, 2);
  const copiedId = result.visitMap.get(source.id);
  const copied = await f.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [copiedId]);
  assert.equal(copied.installation_id, 'copied-local');
  assert.equal(copied.trame_id, 'icpe_v1');
  for (const key of ['api_remote_client_id', 'api_remote_local_id', 'api_remote_trame_id', 'api_source_remote_visit_id']) assert.equal(copied[key], null, key);
  assert.equal((await lireTramePourVisite(f.db, copied)).variantKey, MINI_CHAUFFERIE_VARIANT_KEY);
  assert.deepEqual(await f.values(copiedId), sourceBefore);
  assert.deepEqual(await f.values(source.id), sourceBefore);
  const provenance = await f.db.getAllAsync("SELECT origine,details_json FROM provenances WHERE entite_type='visite' AND entite_id=?", [copiedId]);
  assert.equal(provenance.length, 1);
  assert.equal(provenance[0].origine, 'copie_locale');
  assert.deepEqual(Object.keys(JSON.parse(provenance[0].details_json)).sort(), ['schemaVersion', 'sourceType', 'sourceVisitId', 'miniChaufferie'].sort());
});

test('photo mode exposes all MINI entries, a separate measurement, zero and explicit clearing', async t => {
  const f = await fixture(t);
  const visit = await f.visit('photo-mini', mini);
  await f.fillExtras(visit.id);
  const tableRows = table => id => f.db.getAllAsync(`SELECT * FROM ${table} WHERE visite_id=?`, [id]);
  const photo = loadPhotoModule({
    openAppDatabase: async () => f.db, lireTramePourVisite,
    getVisite: id => f.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]),
    listerMateriel: tableRows('materiel'), listerCompteurs: tableRows('compteurs'),
    listerReseaux: tableRows('reseaux'), listerRemarquesVisite: tableRows('remarques'),
    listerPhotos: tableRows('photos'), getChampsVisite: tableRows('champs_visite'),
    getControlesVisite: tableRows('controles_visite'), toucherVisite: async () => {},
    upsertChamp: (id, section, key, value) => f.db.runAsync(
      `INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)
       ON CONFLICT(visite_id,section_code,cle) DO UPDATE SET valeur=excluded.valeur`, [id, section, key, value]),
  });
  const snapshot = await photo.buildPhotoModeVisitSnapshot(visit.id);
  assert.equal(snapshot.visit.templateName, 'MINI-CHAUFFERIE');
  const controls = snapshot.modules.find(module => module.id === 'controls').targets;
  for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) {
    const row = controls.find(target => target.targetKey === identity(field));
    assert.ok(row, identity(field));
    assert.equal(row.fields[0].edit.kind, field.type === 'champ' ? 'champ' : 'control');
  }
  const measurement = snapshot.modules.find(module => module.id === 'temperatures').targets
    .find(target => target.targetKey === identity(outdoor));
  assert.equal(measurement.value, '0');
  const before = await f.db.getFirstAsync('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?',
    [visit.id, outdoor.sectionCode, outdoor.cle]);
  await photo.applyPhotoModeTargetUpdate({ visiteId: visit.id, edit: measurement.fields[0].edit, value: '' });
  const cleared = await photo.buildPhotoModeVisitSnapshot(visit.id);
  assert.equal(cleared.modules.find(module => module.id === 'temperatures').targets
    .find(target => target.targetKey === identity(outdoor)).value, '');
  assert.deepEqual(await f.db.getFirstAsync('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?',
    [visit.id, outdoor.sectionCode, outdoor.cle]), before);
  const other = await f.visit('photo-icpe', icpe);
  const ordinary = await photo.buildPhotoModeVisitSnapshot(other.id);
  assert.equal(ordinary.visit.templateName, 'ICPE');
  assert.ok(!ordinary.modules.flatMap(module => module.targets).some(target => target.targetKey?.startsWith('mini-chaufferie.')));
});
