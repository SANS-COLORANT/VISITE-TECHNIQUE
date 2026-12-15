import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import * as aliases from '../intranetStorageAliases.js';
import * as mini from '../miniChaufferieIntranet.js';
import * as readings from '../releveMultiligne.js';

const schema = JSON.parse(readFileSync(new URL('./fixtures/miniChaufferieRemote.json', import.meta.url), 'utf8'));
function load(file, dependencies, internals = []) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map(match => match[1]);
  names.push(...internals);
  const code = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${code}\nreturn {${names.join(',')}};`)(...Object.values(dependencies));
}

function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE clients(id TEXT PRIMARY KEY, nom TEXT);
    CREATE TABLE sites(id TEXT PRIMARY KEY, nom_site TEXT, adresse TEXT, client_id TEXT);
    CREATE TABLE visites(id TEXT PRIMARY KEY, site_id TEXT, trame_id TEXT, date_visite TEXT,
      api_remote_local_id TEXT, api_remote_trame_id TEXT);
    CREATE TABLE champs_visite(visite_id TEXT, section_code TEXT, cle TEXT, valeur TEXT,
      PRIMARY KEY(visite_id,section_code,cle));
    CREATE TABLE controles_visite(visite_id TEXT, section_code TEXT, cle TEXT, avis TEXT, commentaire TEXT,
      PRIMARY KEY(visite_id,section_code,cle));
    CREATE TABLE compteurs(id TEXT PRIMARY KEY, visite_id TEXT, label TEXT, valeur TEXT, unite TEXT, destination TEXT);
    CREATE TABLE reseaux(id TEXT PRIMARY KEY, visite_id TEXT, ordre INTEGER, nom_reseau TEXT,
      t_ext_c TEXT, t_dep_c TEXT, courbe_de_chauffe TEXT, tnc TEXT, consigne_programme_horaire TEXT);
    CREATE TABLE points_mesure_visite(id TEXT PRIMARY KEY, visite_id TEXT, libelle TEXT, unite TEXT, valeur TEXT);
    CREATE TABLE provenances(id TEXT PRIMARY KEY, entite_type TEXT, entite_id TEXT, origine TEXT,
      reference_externe TEXT, details_json TEXT, importe_le TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE notes(visite_id TEXT PRIMARY KEY, contenu TEXT);
    INSERT INTO clients VALUES('client-test', 'Client de test');
    INSERT INTO sites VALUES('site-test', 'Site de test', 'Adresse de test', 'client-test');
  `);
  sqlite.prepare('INSERT INTO visites VALUES(?,?,?,?,?,?)')
    .run('visit-test', 'site-test', 'icpe_v1', '2030-01-02', '501', String(schema.id));
  sqlite.prepare('INSERT INTO visites VALUES(?,?,?,?,?,?)')
    .run('older-test', 'site-test', 'icpe_v1', '2029-01-02', '501', String(schema.id));
  let counter = 0;
  const db = {
    getFirstAsync: async (sql, params = []) => sqlite.prepare(sql).get(...params) || null,
    getAllAsync: async (sql, params = []) => sqlite.prepare(sql).all(...params),
    runAsync: async (sql, params = []) => sqlite.prepare(sql).run(...params),
    withTransactionAsync: async task => {
      sqlite.exec('BEGIN');
      try { await task(); sqlite.exec('COMMIT'); }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  const definition = { ui: { panels: { 'p-infos': { 'Informations générales': [
    { cle: 'Nom du site', type: 'champ' }, { cle: 'Adresse', type: 'champ' },
    { cle: 'Date de visite', type: 'champ' },
  ] } } } };
  const dependencies = {
    ...aliases, ...mini, ...readings,
    createId: () => `synthetic-${++counter}`,
    getDb: async () => db,
    DEFAULT_TRAME_ID: 'icpe_v1', obtenirTrame: () => definition,
  };
  const fields = load('apiLatestVisitFieldEnrichmentDb.js', dependencies);
  const imports = load('apiLatestVisitImportDb.js', { ...dependencies, ...fields });
  const preparation = load('apiVisitPreparationDb.js', dependencies);
  const field = (target, visitId = 'visit-test') => sqlite.prepare(
    'SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?')
    .get(visitId, target.sectionCode, target.cle)?.valeur;
  const control = (target, visitId = 'visit-test') => sqlite.prepare(
    'SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?')
    .get(visitId, target.sectionCode, target.cle);
  return { sqlite, db, imports, fields, preparation, field, control };
}

function reference() {
  return {
    local: { id: 501, designation: 'Local de test' }, site: { id: 701, nom: 'Site de test' },
    derniereVisite: { id: 801, date: '2029-01-01' }, trame: structuredClone(schema),
  };
}
function set(ref, category, section, criterion, values) {
  const cat = ref.trame.categories.find(item => item.nom === category);
  const sub = cat.sousCategories.find(item => item.nom === section);
  const item = sub.criteres.find(row => row.nom === criterion);
  assert.ok(item, `${category} / ${section} / ${criterion}`);
  Object.assign(item, values);
  return mini.miniChaufferieCriterionTarget(ref.trame, cat, sub, item);
}
function prepare(imports, ref) {
  return imports.importSelectedPreparationCriteria({
    visiteId: 'visit-test', siteId: 'site-test', trameId: 'icpe_v1', reference: ref,
  });
}
const GENERAL = 'INFORMATION GÉNÉRALE CHAUFFERIE';
const HEATING = 'CONFORMITÉ CHAUFFAGE & ECS';
const MEASURES = 'COMPTEUR & TEMPÉRATURE';

test('real SQLite import uses explicit paths, canonical sources and dedicated MINI controls', async () => {
  const ctx = setup(), ref = reference();
  try {
    const sludge = set(ref, HEATING, 'Désemboueur', 'Type', { avis: 'N.S', commentaire: 'Type à confirmer', visiteSourceId: 799 });
    const fumes = set(ref, HEATING, 'Conduits de fumées', 'Type', { avis: 'S', commentaire: 'Conduit inox', visiteSourceId: 801 });
    const heatCheck = set(ref, HEATING, 'Compteur de chaleur', 'Contrôle (1/an)', { avis: 'S', commentaire: 'Contrôle chaleur' });
    const waterCheck = set(ref, HEATING, "Analyse d'eau chauffage", 'Contrôle (1/an)', { avis: 'N.V', commentaire: 'Analyse à obtenir' });
    const composite = set(ref, GENERAL, 'Informations du site', 'Nb bâtiment, nb logement & surface',
      { commentaire: '2 bâtiments / 0 logements / 800 m²', visiteSourceId: 798 });
    const energy = set(ref, MEASURES, 'Compteur', "Compteur d'énergie (MWh)",
      { avis: 'N.S', commentaire: '0 MWh\nAudit nécessaire', visiteSourceId: 797 });
    const gas = set(ref, MEASURES, 'Compteur', 'Compteur Gaz (m³)', { commentaire: '123\nLecture à comparer' });
    const ecs = set(ref, MEASURES, 'Compteur', 'Compteur ECS (m³)',
      { avis: 'S', commentaire: 'Principal : 12 m³\nAnnexe : 13 m³' });
    const topup = set(ref, MEASURES, 'Compteur', 'Compteur appoint (m³)', { avis: 'S.O', commentaire: '4' });
    const heating = set(ref, MEASURES, 'Température chaufferie', 'Chauffage aller (°C)',
      { avis: 'N.S', commentaire: '-2 °C\nDépart 2 : 4 °C\nSonde à contrôler' });
    const outdoor = set(ref, MEASURES, 'Température chaufferie', 'Extérieur (°C)',
      { avis: 'S', commentaire: '0 °C\nSonde à l’ombre' });
    const brand = set(ref, HEATING, 'Désemboueur', 'Marque', { avis: '/', commentaire: '/' });
    set(ref, GENERAL, 'Informations du site', 'Date de visite', { commentaire: '2029-01-01' });
    set(ref, GENERAL, 'Réseau n°1', 'Nom réseau', { commentaire: 'Primaire', visiteSourceId: 799 });
    set(ref, GENERAL, 'Réseau n°4', 'Nom réseau', { commentaire: 'Secondaire', visiteSourceId: 796 });
    set(ref, GENERAL, 'Réseau n°4', 'T°ext(°C)', { commentaire: '8' });
    set(ref, GENERAL, 'Réseau n°4', 'T°dép(°C)', { commentaire: '45' });
    ctx.sqlite.prepare('INSERT INTO champs_visite VALUES(?,?,?,?)').run(
      'visit-test', 'infos.informations_generales', 'Nombre de bâtiments', '5');
    ctx.sqlite.prepare('INSERT INTO champs_visite VALUES(?,?,?,?)').run(
      'older-test', energy.sectionCode, energy.cle, '900');
    ctx.sqlite.prepare('INSERT INTO notes VALUES(?,?)').run('visit-test', 'Note actuelle du technicien');

    const result = await prepare(ctx.imports, ref);
    assert.equal(result.unmappedControlsWithValues, 0);
    assert.deepEqual({ ...ctx.control(sludge) }, { avis: 'N.S', commentaire: 'Type à confirmer' });
    assert.deepEqual({ ...ctx.control(fumes) }, { avis: 'S', commentaire: 'Conduit inox' });
    assert.equal(ctx.control(heatCheck).commentaire, 'Contrôle chaleur');
    assert.equal(ctx.control(waterCheck).commentaire, 'Analyse à obtenir');
    assert.equal(ctx.field(composite), '2 bâtiments / 0 logements / 800 m²');
    assert.equal(ctx.sqlite.prepare('SELECT valeur FROM champs_visite WHERE visite_id=? AND cle=?')
      .get('visit-test', 'Nombre de bâtiments').valeur, '5');
    assert.equal(ctx.field(energy), '0');
    assert.deepEqual({ ...ctx.control(energy.opinionSource) }, { avis: 'N.S', commentaire: 'Audit nécessaire' });
    const meters = ctx.sqlite.prepare('SELECT destination,valeur,unite FROM compteurs WHERE visite_id=? ORDER BY destination,valeur')
      .all('visit-test').map(row => ({ ...row }));
    assert.equal(meters.length, 5);
    assert.ok(meters.some(row => row.destination === gas.cle && row.valeur === '123' && row.unite === 'm³'));
    assert.ok(meters.some(row => row.destination === energy.cle && row.valeur === '0' && row.unite === 'MWh'));
    assert.equal(meters.filter(row => row.destination === ecs.cle).length, 2);
    assert.ok(meters.some(row => row.destination === topup.cle && row.unite === 'm³'));
    assert.equal(ctx.field(heating), '-2');
    assert.equal(ctx.control(heating).commentaire, 'Sonde à contrôler');
    assert.equal(ctx.field(outdoor), '0');
    assert.equal(ctx.control(outdoor).commentaire, 'Sonde à l’ombre');
    assert.equal(ctx.sqlite.prepare('SELECT valeur FROM points_mesure_visite').get().valeur, '4');
    assert.equal(ctx.field(brand), undefined);
    const notes = ctx.sqlite.prepare('SELECT contenu FROM notes WHERE visite_id=?').get('visit-test').contenu;
    assert.match(notes, /^Note actuelle du technicien/);
    assert.match(notes, /Compteur Gaz.*observation Intranet.*\nLecture à comparer/);
    const networks = ctx.sqlite.prepare('SELECT ordre,nom_reseau,t_ext_c FROM reseaux ORDER BY ordre').all();
    assert.deepEqual(networks.map(row => [row.ordre, row.nom_reseau, row.t_ext_c]),
      [[0, 'Primaire', null], [3, 'Secondaire', '8']]);
    assert.equal(ctx.field(energy, 'older-test'), '900');
    assert.equal(ctx.sqlite.prepare('SELECT valeur FROM champs_visite WHERE visite_id=? AND cle=?')
      .get('visit-test', 'Date de visite'), undefined);
    const provenance = JSON.parse(ctx.sqlite.prepare("SELECT details_json FROM provenances WHERE entite_type='visite_champs'").get().details_json);
    assert.ok(provenance.imported.some(row => row.sourceVisitId === '797' && row.target.endsWith(energy.cle)));
    assert.ok(provenance.valuesFromEarlierVisits >= 2);
    assert.equal(ctx.preparation.mapRemoteTrameToLocal(ref.trame), 'icpe_v1');
  } finally { ctx.sqlite.close(); }
});

test('replaying preparation preserves editable values, explicit clearing and other visits', async () => {
  const ctx = setup(), ref = reference();
  try {
    const energy = set(ref, MEASURES, 'Compteur', "Compteur d'énergie (MWh)", { avis: 'S', commentaire: '12 MWh\nAncien commentaire' });
    const outdoor = set(ref, MEASURES, 'Température chaufferie', 'Extérieur (°C)', { avis: 'S', commentaire: '5 °C' });
    const composite = set(ref, GENERAL, 'Informations du site', 'Nb bâtiment, nb logement & surface', { commentaire: 'Ancien descriptif' });
    set(ref, GENERAL, 'Réseau n°1', 'Nom réseau', { commentaire: 'Réseau importé' });
    await prepare(ctx.imports, ref);
    ctx.sqlite.prepare('UPDATE champs_visite SET valeur=? WHERE visite_id=? AND section_code=? AND cle=?')
      .run('', 'visit-test', outdoor.sectionCode, outdoor.cle);
    ctx.sqlite.prepare('UPDATE champs_visite SET valeur=? WHERE visite_id=? AND section_code=? AND cle=?')
      .run('', 'visit-test', composite.sectionCode, composite.cle);
    ctx.sqlite.prepare('UPDATE compteurs SET valeur=? WHERE visite_id=? AND destination=?').run('40', 'visit-test', energy.cle);
    ctx.sqlite.prepare('UPDATE controles_visite SET avis=?,commentaire=? WHERE visite_id=? AND section_code=? AND cle=?')
      .run('N.S', 'Saisie du technicien', 'visit-test', energy.opinionSource.sectionCode, energy.opinionSource.cle);
    ctx.sqlite.prepare('UPDATE reseaux SET nom_reseau=? WHERE visite_id=?').run('Réseau corrigé', 'visit-test');
    set(ref, MEASURES, 'Compteur', "Compteur d'énergie (MWh)", { avis: 'S.O', commentaire: '999 MWh\nNouvel import' });
    set(ref, MEASURES, 'Température chaufferie', 'Extérieur (°C)', { avis: 'N.S', commentaire: '9 °C' });
    await prepare(ctx.imports, ref);
    assert.equal(ctx.field(outdoor), '');
    assert.equal(ctx.field(composite), '');
    assert.equal(ctx.control(energy.opinionSource).commentaire, 'Saisie du technicien');
    assert.equal(ctx.control(energy.opinionSource).avis, 'N.S');
    assert.equal(ctx.sqlite.prepare('SELECT valeur FROM compteurs WHERE visite_id=?').get('visit-test').valeur, '40');
    assert.equal(ctx.sqlite.prepare('SELECT count(*) AS n FROM compteurs').get().n, 1);
    assert.equal(ctx.sqlite.prepare('SELECT count(*) AS n FROM reseaux').get().n, 1);
    assert.equal(ctx.sqlite.prepare('SELECT nom_reseau FROM reseaux').get().nom_reseau, 'Réseau corrigé');
  } finally { ctx.sqlite.close(); }
});

test('an unknown MINI branch cannot fall back to a homonymous ICPE control or mutate preparation', async () => {
  const ctx = setup(), ref = reference();
  try {
    ref.trame.categories.find(item => item.nom === HEATING).sousCategories.push({
      id: 99998, nom: 'Équipement non pris en charge',
      criteres: [{ id: 99999, nom: 'Type', avisApplicable: true, avis: 'S', commentaire: 'Ne doit pas être deviné' }],
    });
    await assert.rejects(prepare(ctx.imports, ref), { code: 'mini_chaufferie_unsupported_schema' });
    assert.equal(ctx.sqlite.prepare('SELECT count(*) AS n FROM controles_visite').get().n, 0);
    assert.equal(ctx.sqlite.prepare('SELECT count(*) AS n FROM champs_visite').get().n, 0);
    assert.equal(ctx.sqlite.prepare('SELECT count(*) AS n FROM provenances').get().n, 0);
  } finally { ctx.sqlite.close(); }
});

test('non-numeric meter comments remain visible without creating false measurements', async () => {
  const ctx = setup(), ref = reference();
  try {
    const gas = set(ref, MEASURES, 'Compteur', 'Compteur Gaz (m³)', { commentaire: 'Index illisible' });
    const energy = set(ref, MEASURES, 'Compteur', "Compteur d'énergie (MWh)", { avis: 'N.V', commentaire: 'Compteur non accessible' });
    await prepare(ctx.imports, ref);
    assert.equal(ctx.field(gas), undefined);
    assert.equal(ctx.field(energy), undefined);
    assert.equal(ctx.sqlite.prepare('SELECT count(*) AS n FROM compteurs').get().n, 0);
    assert.equal(ctx.control(energy.opinionSource).commentaire, 'Compteur non accessible');
    assert.match(ctx.sqlite.prepare('SELECT contenu FROM notes').get().contenu, /Index illisible/);
    await prepare(ctx.imports, ref);
    assert.equal(ctx.sqlite.prepare('SELECT contenu FROM notes').get().contenu.match(/Index illisible/g).length, 1);
    ctx.sqlite.prepare('UPDATE notes SET contenu=? WHERE visite_id=?').run('', 'visit-test');
    await prepare(ctx.imports, ref);
    assert.equal(ctx.sqlite.prepare('SELECT contenu FROM notes WHERE visite_id=?').get('visit-test').contenu, '',
      'Replaying a preparation does not resurrect an explicitly removed observation');
  } finally { ctx.sqlite.close(); }
});

test('historical MINI import rejects an unknown schema before installation or visit writes', async () => {
  const ref = reference();
  ref.trame.categories[0].sousCategories[0].criteres.push({
    id: 77777, nom: 'Critère non prévu', avisApplicable: true, avis: 'S', commentaire: 'Observation',
  });
  let accesses = 0;
  const db = new Proxy({}, { get() { accesses++; throw new Error('No database access expected before schema validation'); } });
  const { importLatestVisitForLocal } = load('apiLatestVisitImportDb.js', mini, ['importLatestVisitForLocal']);
  await assert.rejects(importLatestVisitForLocal(db, 'site-test', '501', ref),
    { code: 'mini_chaufferie_unsupported_schema' });
  assert.equal(accesses, 0);
});

test('selected MINI preparation checks both the cached schema and the freshly fetched schema', async () => {
  const ref = reference();
  let cached = ref, fetched = null, calls = 0;
  const { prepareIntranetSelectedTrame } = load('intranetSelectedTrame.js', {
    ...mini,
    mapRemoteTrameToLocal: remote => mini.isMiniChaufferieTrame(remote) ? 'icpe_v1' : null,
    getCachedStructureReferential: async () => ({ trames: [schema] }),
    getCachedLocalReference: async () => cached,
    syncClientPreparation: async () => { calls++; return fetched; },
    normalizePreparationPayload: value => value,
  });
  const selection = { remoteClientId: 301, remoteLocalId: 501, remoteTrameId: schema.id, localTrameId: 'icpe_v1' };
  const accepted = await prepareIntranetSelectedTrame(selection);
  assert.equal(accepted.different, false);
  assert.equal(calls, 0);
  cached = structuredClone(ref);
  cached.trame.categories[0].sousCategories[0].criteres[0].avisApplicable = true;
  await assert.rejects(prepareIntranetSelectedTrame(selection), { code: 'mini_chaufferie_unsupported_schema' });
  cached = { ...ref, trame: { id: 777, nom: 'ICPE' } };
  const invalid = structuredClone(ref);
  invalid.trame.categories[0].sousCategories[0].criteres.push({
    ...invalid.trame.categories[0].sousCategories[0].criteres[0], id: 888,
  });
  fetched = { client: { id: 301 }, visites: [invalid] };
  await assert.rejects(prepareIntranetSelectedTrame(selection), { code: 'mini_chaufferie_unsupported_schema' });
  assert.equal(calls, 1);
});
