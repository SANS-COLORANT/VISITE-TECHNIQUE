/**
 * Synthetic fixtures only. A real conformity button saves through controlDb
 * into migrated SQLite. The real registry, common PDF/Word model, HTML
 * renderers, XLSX writer/reader and Intranet serializer then read that database.
 * Native views, device I/O and unrelated reservation/photo widgets are inert;
 * neither positive-comment policy nor export functions are mocked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as XLSX from 'xlsx';
import { migrateDatabase } from '../database/migrate.js';
import { canonicalSectionCode } from '../intranetStorageAliases.js';
import { analyserAnnexeMiniChaufferie } from '../miniChaufferieExcel.js';
import { construireHtmlCorps, esc as premiumEscape, planifierVisite } from '../reportPremium/premiumTemplate.js';
import { button } from './helpers/localNavigationHarness.mjs';
import { deferred, syncUiFixture } from './helpers/visitSyncUiHarness.mjs';

const require = createRequire(import.meta.url);
const babel = require('@babel/core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const compiled = new Map();
const miniSchema = JSON.parse(readFileSync(new URL('./fixtures/miniChaufferieRemote.json', import.meta.url), 'utf8'));
const UUID = '22222222-2222-4222-8222-222222222222';
const opinions = ['N.S', 'S.O', 'N.R', 'N.V'];
const keyOf = row => `${row.sectionCode ?? row.section_code}||${row.cle}`;
const cleanLabel = value => String(value).trim().replace(/\s+/g, ' ');
const htmlEscape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const commonConfig = { afficherLignesVides: false, photos: false, remarques: false, materiel: false,
  __fragmentRapport: { premierLocal: true, dernierLocal: false } };

function descriptor(panelId, section, cle) {
  return { panelId, section, cle, sectionCode: canonicalSectionCode(panelId, section) };
}
const local = (section, cle) => descriptor('p-conf-local', section, cle);
const mini = (section, cle) => descriptor('p-mini-chaufferie', section, cle);
const scenarios = [
  {
    name: 'ICPE', mini: false,
    positive: local('Partie local', 'Accessibilité'),
    legacy: local('Partie local', 'Situation'),
    manual: local('Partie local', 'Issue de secours'),
    manualWithoutOpinion: local('Ventilation', 'Ventilation basse'),
    protected: ["Sens d'ouverture", 'Degré coupe-feu', 'Barre anti panique', 'Ferme porte']
      .map(cle => local("Portes d'accès", cle)),
    field: local("Portes d'accès", 'Nb'),
  },
  {
    name: 'MINI-CHAUFFERIE', mini: true,
    positive: mini('Désemboueur', 'Emplacement'),
    legacy: mini('Disconnecteur', 'Emplacement'),
    manual: mini('Disconnecteur', 'Type de disconnection'),
    manualWithoutOpinion: mini('Conformité incendie', 'Extincteurs : Contrôle (1/an)'),
    protected: [mini('Disconnecteur', 'Contrôle (1/an)'),
      mini('Contrôle chaudière', 'Ramonage (gaz : 1/an - fioul : 2/an)'),
      mini('Contrôle chaudière', 'Contrôle 4/400 kW'), mini("Analyse d'eau chauffage", 'Commentaires')],
    field: mini('Désemboueur', 'Marque'),
    temperature: mini('Température chaufferie', 'Extérieur (°C)'),
    annual: mini("Analyse d'eau chauffage", 'Contrôle (1/an)'),
  },
];

function remoteSchema(spec) {
  if (spec.mini) return structuredClone(miniSchema);
  let nextId = 10000;
  const sections = new Map();
  for (const row of [spec.positive, spec.legacy, spec.manual, spec.manualWithoutOpinion, ...spec.protected, spec.field]) {
    if (!sections.has(row.section)) sections.set(row.section, { id: ++nextId, nom: row.section, criteres: [] });
    sections.get(row.section).criteres.push({ id: ++nextId, nom: row.cle, avisApplicable: row !== spec.field });
  }
  return { id: 9900, nom: 'ICPE', categories: [{ id: 9901, nom: 'CONFORMITÉ LOCAL', sousCategories: [...sections.values()] }] };
}

async function fixture(t, spec) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) {
      sqlite.exec('BEGIN');
      try { const result = await fn(); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  db.withExclusiveTransactionAsync = fn => db.withTransactionAsync(() => fn(db));
  await migrateDatabase(db);
  const readTable = table => id => db.getAllAsync(`SELECT * FROM ${table} WHERE visite_id=?`, [id]);
  const dbExports = {
    getDb: async () => db,
    getVisite: id => db.getFirstAsync(`SELECT v.*,s.nom_site,s.adresse,c.nom nom_client
      FROM visites v JOIN sites s ON s.id=v.site_id JOIN clients c ON c.id=s.client_id WHERE v.id=?`, [id]),
    listerReseaux: readTable('reseaux'), listerCompteurs: readTable('compteurs'),
    listerMateriel: readTable('materiel'), listerRemarques: readTable('remarques'),
    getNote: id => db.getFirstAsync('SELECT contenu FROM notes WHERE visite_id=?', [id]),
    listerBibliothequeReserves: async () => [],
  };
  const mocks = new Map([
    ['db.js', dbExports], ['database/index.js', { openAppDatabase: async () => db }],
    ['expo-file-system/legacy', {}], ['expo-file-system', {}], ['expo-sharing', {}],
    ['expo-document-picker', {}], ['expo-print', {}], ['expo-image-manipulator', {}],
    ['expo-asset', { Asset: {} }], ['react-native', { NativeModules: {}, Platform: { OS: 'android' } }],
  ]);
  const modules = new Map();
  function load(file) {
    if (mocks.has(file)) return mocks.get(file);
    if (modules.has(file)) return modules.get(file).exports;
    if (/\.(png|jpe?g)$/.test(file)) return file;
    const source = readFileSync(path.join(root, file), 'utf8');
    const cacheKey = `${file}\0${source}`;
    if (!compiled.has(cacheKey)) compiled.set(cacheKey, babel.transformSync(source, {
      filename: file, babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code);
    const module = { exports: {} }; modules.set(file, module);
    const localRequire = specifier => {
      if (!specifier.startsWith('.')) {
        if (mocks.has(specifier)) return mocks.get(specifier);
        assert.ok(['xlsx', 'pdf-lib'].includes(specifier), `Unexpected device dependency: ${specifier}`);
        return require(specifier);
      }
      return load(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)));
    };
    new Function('require', 'module', 'exports', compiled.get(cacheKey))(localRequire, module, module.exports);
    return module.exports;
  }
  const remote = remoteSchema(spec);
  sqlite.exec(`INSERT INTO clients(id,nom) VALUES('client-positive','Client synthétique');
    INSERT INTO sites(id,client_id,nom_site) VALUES('site-positive','client-positive','Site synthétique');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('local-positive','site-positive','chaufferie','Local synthétique');`);
  await db.runAsync(`INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut,
    api_remote_client_id,api_remote_local_id,api_remote_trame_id,api_source_remote_visit_id)
    VALUES('visit-positive','site-positive','local-positive','icpe_v1','2026-01-02','terminee','901','951',?,'981')`, [String(remote.id)]);
  await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,details_json)
    VALUES('provenance-positive','visite','visit-positive','api_symfony',?)`, [JSON.stringify({
    sourceType: 'upload_binding', trame: remote, site: { id: 941 }, local: { id: 951 }, derniereVisite: { id: 981 }, materiels: [],
  })]);
  const definition = await load('visitTrameContext.js').lireTramePourVisite(db, await dbExports.getVisite('visit-positive'));
  function item(target) {
    const field = definition.ui.panels[target.panelId]?.[target.section]?.find(row => row.cle === target.cle);
    assert.ok(field, `Actual visit registry contains ${keyOf(target)}`);
    return { ...target, field, key: keyOf(target) };
  }
  async function seed(target, avis, commentaire) {
    await db.runAsync('INSERT OR REPLACE INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,?,?,?,?)',
      ['visit-positive', target.sectionCode, target.cle, avis, commentaire]);
  }
  const read = target => db.getFirstAsync('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?',
    ['visit-positive', target.sectionCode, target.cle]);
  const changes = () => sqlite.prepare('SELECT total_changes() n').get().n;
  await db.runAsync('INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
    ['visit-positive', spec.field.sectionCode, spec.field.cle, '0']);
  if (spec.temperature) await db.runAsync('INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
    ['visit-positive', spec.temperature.sectionCode, spec.temperature.cle, '0']);

  const ui = syncUiFixture();
  const noop = () => {};
  ui.mocks.set('db.js', dbExports);
  ui.mocks.set('database/index.js', { openAppDatabase: async () => db });
  ui.mocks.set('controlDb.js', load('controlDb.js'));
  ui.mocks.set('trameRegistry.js', load('trameRegistry.js'));
  ui.mocks.set('react-native', { ...ui.mocks.get('react-native'), useWindowDimensions: () => ({ width: 1000, height: 800 }) });
  ui.mocks.set('keyboardFocus.js', { KeyboardAwareTextInput: 'TextInput', KeyboardAwareScrollView: 'ScrollView' });
  ui.mocks.set('ControlPhotoAction.js', { ControlPhotoAction: () => null });
  ui.mocks.set('ReserveSeveritySlider.js', { ReserveSeveritySlider: () => null });
  ui.mocks.set('fieldFeedback.js', { feedback: noop, hapticTick: noop });
  ui.mocks.set('AideReglementaireSheet.js', { ouvrirAideReglementaire: noop });
  ui.mocks.set('remarkDb.js', {
    listerRemarquesVisite: readTable('remarques'),
    supprimerRemarqueControle: async () => {},
    upsertRemarquePrescription: () => assert.fail('A positive control must not create a reservation'),
  });
  async function openControl(target) {
    const current = await read(target), actual = item(target);
    let screen;
    screen = ui.runtime.mount(ui.load('PersistentControleGenerique.js').PersistentControleGenerique, {
      visiteId: 'visit-positive', sectionCode: target.sectionCode, field: actual.field, trameId: 'icpe_v1',
      etatInitial: current || { avis: null, commentaire: '' },
      onEtatChange: patch => ui.runtime.update(screen, { etatInitial: { ...screen.props.etatInitial, ...patch } }),
    });
    await ui.runtime.settle();
    return screen;
  }
  async function tapS(target) {
    const screen = await openControl(target);
    await ui.runtime.press(button(screen.tree, `${target.cle} : S`));
    await ui.advance(1000);
    ui.runtime.unmount(screen);
    assert.deepEqual(ui.runtime.warnings, [], 'Real control handlers finish without a swallowed persistence error');
    return read(target);
  }
  t.after(() => { ui.close(); sqlite.close(); });
  return { spec, sqlite, db, load, definition, remote, item, seed, read, changes, ui, openControl, tapS };
}

function reportRow(report, target) {
  const group = report.sections.find(section => section.panelId === target.panelId)?.groups
    .find(group => group.sectionCode === target.sectionCode);
  const row = group?.rows.find(row => row.label === target.cle);
  assert.ok(row, `Common report row: ${keyOf(target)}`);
  return row;
}
function remoteRow(result, remote, target) {
  const branches = remote.categories.flatMap(category => category.sousCategories.flatMap(section =>
    section.criteres.map(criterion => ({ category, section, criterion }))));
  const branch = branches.find(row => cleanLabel(row.section.nom) === cleanLabel(target.section)
    && cleanLabel(row.criterion.nom) === cleanLabel(target.cle));
  assert.ok(branch, `Synthetic remote branch: ${target.section} / ${target.cle}`);
  const row = result.payload.visites[0].criteres.find(row => row.categorieId === Number(branch.category.id)
    && row.sousCategorieId === Number(branch.section.id) && row.critereId === Number(branch.criterion.id));
  assert.ok(row, `Serialized branch: ${target.section} / ${target.cle}`);
  return row;
}

async function verifyExports(f, targets, { allowEmptyS = false } = {}) {
  const before = f.changes();
  const expected = new Map();
  for (const target of targets) expected.set(keyOf(target), await f.read(target));
  const builder = f.load('reportBuilder.js');
  const report = await builder.chargerDonneesVisiteRapport('visit-positive');
  assert.equal(report.trame.nom, f.spec.name);
  const originalReport = structuredClone(report);
  const htmls = [];
  for (const output of ['pdf', 'word']) htmls.push([output, await builder.construireHtmlRapport([report], commonConfig, [], output)]);
  const premium = construireHtmlCorps({ datas: [report], config: commonConfig });
  const premiumRows = planifierVisite(report, commonConfig).sections.flatMap(section => section.groupes.flatMap(group => group.rows));
  const exported = await f.load('excelExport.js').construireClasseur('visit-positive');
  const workbook = XLSX.read(XLSX.write(exported.wb, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });
  const annex = f.spec.mini ? analyserAnnexeMiniChaufferie(workbook, f.load('trameRegistry.js').obtenirTrame('icpe_v1'), XLSX) : null;
  const payload = await f.load('intranetVisitPayload.js').buildIntranetVisitPayload('visit-positive', UUID, { db: f.db });
  for (const target of targets) {
    const stored = expected.get(keyOf(target)), row = reportRow(report, target);
    assert.equal(row.avis, stored.avis || '');
    assert.equal(row.comment, stored.commentaire || '', `${keyOf(target)} stays verbatim in the common model`);
    if (stored.avis === 'S') {
      if (!allowEmptyS) assert.ok(stored.commentaire.trim(), 'An explicit S action stored a positive or preserved manual comment');
      assert.ok(premiumRows.some(candidate => candidate.avis === 'S' && candidate.comment === stored.commentaire), 'Premium plan retains S and its stored text');
      if (stored.commentaire.trim()) {
        for (const [format, html] of htmls) assert.ok(html.includes(htmlEscape(stored.commentaire)), `${format}: stored positive text`);
        assert.ok(premium.portrait.includes(premiumEscape(stored.commentaire)), 'Premium HTML retains positive/manual text');
      }
    }
    if (annex) {
      const excel = annex.controles.find(row => keyOf(row) === keyOf(target));
      assert.equal(excel?.avis, stored.avis || ''); assert.equal(excel?.commentaire, stored.commentaire || '');
    } else {
      const mapping = f.definition.excel.fieldMappings.find(row => keyOf(row) === keyOf(target));
      assert.ok(mapping, 'The actual ICPE official cell mapping is exercised');
      const sheet = workbook.Sheets[mapping.sheet || f.definition.excel.mainSheet];
      assert.equal(sheet[mapping.valueCell]?.v || '', stored.avis || '');
      assert.equal(sheet[mapping.commentCell]?.v || '', stored.commentaire || '');
    }
    const wire = remoteRow(payload, f.remote, target);
    assert.equal(wire.avis, stored.avis || 'S.O', 'Serialization never transforms another opinion into S');
    assert.equal(wire.commentaire, String(stored.commentaire || '').trim() || '/');
  }
  assert.deepEqual(report, originalReport, 'Rendering does not change opinions or source text in the report model');
  assert.equal(f.changes(), before, 'All report, workbook and Intranet projections are read-only');
  assert.equal((await f.db.getAllAsync('SELECT * FROM compteurs')).length, 0, 'No index is invented');
  assert.equal((await f.db.getAllAsync('SELECT * FROM remarques')).length, 0, 'No inspection or reservation is invented');
  for (const field of await f.db.getAllAsync('SELECT * FROM champs_visite')) assert.equal(field.valeur, '0', 'Existing zero/measurement remains exact');
}

for (const spec of scenarios) {
  test(`${spec.name}: tap S → real SQLite → standard PDF, Word, premium, XLSX and Intranet`, async t => {
    const f = await fixture(t, spec);
    const saved = await f.tapS(spec.positive);
    assert.equal(saved.avis, 'S');
    assert.ok(saved.commentaire.trim(), 'One S tap must persist its positive comment without a second chip tap');
    await verifyExports(f, [spec.positive]);
  });

  test(`${spec.name}: explicit S repairs an old empty S; manual comments and other opinions survive exports`, async t => {
    const f = await fixture(t, spec);
    await f.seed(spec.legacy, 'S', '');
    await f.seed(spec.manual, 'S', 'Observation personnelle conservée : mesure annoncée 1,5 bar.');
    await f.seed(spec.manualWithoutOpinion, null, 'Justificatif à demander au prochain passage.');
    for (const [index, target] of spec.protected.entries()) await f.seed(target, opinions[index], index === 1 ? '' : `Observation ${opinions[index]} conservée.`);
    const openingBefore = f.changes();
    const historical = await f.openControl(spec.legacy);
    await f.ui.advance(1000);
    assert.equal(f.changes(), openingBefore, 'Opening a historical S never silently fills its empty comment');
    assert.equal((await f.read(spec.legacy)).commentaire, '');
    f.ui.runtime.unmount(historical);
    await verifyExports(f, [spec.legacy, ...spec.protected], { allowEmptyS: true });
    const repaired = await f.tapS(spec.legacy);
    assert.equal(repaired.avis, 'S'); assert.ok(repaired.commentaire.trim(), 'Explicitly retapping S repairs the historical empty comment');
    const manual = await f.read(spec.manual);
    await f.tapS(spec.manual);
    assert.deepEqual(await f.read(spec.manual), manual, 'A manual S observation remains verbatim');
    const unsigned = await f.tapS(spec.manualWithoutOpinion);
    assert.equal(unsigned.commentaire, 'Justificatif à demander au prochain passage.', 'Selecting S preserves an existing unclassified observation');
    await verifyExports(f, [spec.legacy, spec.manual, spec.manualWithoutOpinion, ...spec.protected]);
  });

  test(`${spec.name}: real bulk S fills empty controls and old S without replacing manual observations or S.O`, async t => {
    const f = await fixture(t, spec);
    await f.seed(spec.legacy, 'S', '');
    await f.seed(spec.manual, 'S', 'Avis personnel conservé intégralement.');
    await f.seed(spec.manualWithoutOpinion, null, 'Document annuel non présenté lors de la visite.');
    for (const [index, target] of spec.protected.entries()) await f.seed(target, opinions[index], index === 1 ? '' : `Observation ${opinions[index]} conservée.`);
    const protectedBefore = await Promise.all(spec.protected.map(f.read));
    const targets = [spec.positive, spec.legacy, spec.manual, spec.manualWithoutOpinion, ...spec.protected, ...(spec.annual ? [spec.annual] : [])];
    const items = [...targets, spec.field].map(f.item);
    const bulk = f.load('controlBulkDb.js');
    const result = await bulk.appliquerAvisControlesEnMasse(f.db, 'visit-positive', items, 'S');
    assert.equal(result.changes.length, spec.annual ? 4 : 3, 'Only blank opinions and existing S without text are filled');
    for (const target of [spec.positive, spec.legacy, spec.manualWithoutOpinion, ...(spec.annual ? [spec.annual] : [])]) {
      const saved = await f.read(target);
      assert.equal(saved.avis, 'S'); assert.ok(saved.commentaire.trim(), 'Bulk persists its comment together with S');
    }
    assert.equal((await f.read(spec.manual)).commentaire, 'Avis personnel conservé intégralement.');
    assert.equal((await f.read(spec.manualWithoutOpinion)).commentaire, 'Document annuel non présenté lors de la visite.');
    assert.deepEqual(await Promise.all(spec.protected.map(f.read)), protectedBefore, 'S.O, N.S, N.R and N.V are not converted or rewritten');
    assert.equal(await f.read(spec.field), null, 'Bulk does not invent an opinion for an ordinary value field');
    if (spec.annual) assert.doesNotMatch((await f.read(spec.annual)).commentaire,
      /(?:réalis[ée]|effectu[ée]|v[ée]rifi[ée]|\bà jour\b|\d{4}-\d{2}-\d{2}|\d+[,.]?\d*\s*(?:°C|bar|ppm))/i,
      'Choosing S does not assert an unrecorded service, inspection date or measured value');
    await verifyExports(f, targets);
    const second = await bulk.appliquerAvisControlesEnMasse(f.db, 'visit-positive', items, 'S');
    assert.deepEqual(second.changes, [], 'Repeating bulk S does not replace already completed comments');
  });
}

test('MINI: choosing S retains a grouped historical meter reading separately from its opinion', async t => {
  const f = await fixture(t, scenarios[1]);
  const target = mini('Compteur', "Compteur d'énergie (MWh)");
  const reading = '1 234,5 MWh';
  await f.seed(target, 'N.S', reading);
  const serializer = f.load('intranetVisitPayload.js');
  const before = await serializer.buildIntranetVisitPayload('visit-positive', UUID, { db: f.db });
  const beforeWire = remoteRow(before, f.remote, target);
  const beforeNotes = before.payload.visites[0].notes.map(note => note.contenu);
  assert.ok(beforeWire.commentaire.includes(reading) || beforeNotes.some(note => note.includes(reading)),
    'The existing serializer preserves this genuine legacy observation');
  const saved = await f.tapS(target);
  assert.equal(saved.avis, 'S');
  assert.equal(saved.commentaire, reading, 'Changing an opinion must not delete an existing numeric reading with a thousands separator');
  const writes = f.changes();
  const builder = f.load('reportBuilder.js');
  const report = await builder.chargerDonneesVisiteRapport('visit-positive');
  assert.deepEqual({ avis: reportRow(report, target).avis, commentaire: reportRow(report, target).comment }, { ...saved });
  for (const format of ['pdf', 'word']) {
    const html = await builder.construireHtmlRapport([report], commonConfig, [], format);
    assert.ok(html.includes(reading), `${format}: legacy observation remains reportable`);
  }
  const exported = await f.load('excelExport.js').construireClasseur('visit-positive');
  const workbook = XLSX.read(XLSX.write(exported.wb, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });
  const annex = analyserAnnexeMiniChaufferie(workbook, f.load('trameRegistry.js').obtenirTrame('icpe_v1'), XLSX);
  assert.equal(annex.controles.find(row => keyOf(row) === keyOf(target)).commentaire, reading);
  const after = await serializer.buildIntranetVisitPayload('visit-positive', UUID, { db: f.db });
  assert.equal(remoteRow(after, f.remote, target).avis, 'S');
  assert.equal(remoteRow(after, f.remote, target).commentaire, beforeWire.commentaire, 'Changing an opinion keeps the original observation on the wire');
  assert.deepEqual(after.payload.visites[0].notes.map(note => note.contenu), beforeNotes);
  assert.equal((await f.db.getAllAsync('SELECT * FROM compteurs')).length, 0);
  assert.equal(f.changes(), writes, 'Reading the legacy observation through exports does not write a meter');
});

test('MINI: choosing S retains an already entered inspection date without inventing another date', async t => {
  const f = await fixture(t, scenarios[1]);
  const target = mini('Conformité incendie', 'Extincteurs : Contrôle (1/an)');
  await f.seed(target, 'N.S', '07/03/2026');
  const saved = await f.tapS(target);
  assert.equal(saved.avis, 'S');
  assert.equal(saved.commentaire, '07/03/2026', 'A recorded inspection date remains evidence after its opinion changes');
  await verifyExports(f, [target]);
});

for (const initialAvis of [null, 'N.R']) {
  test(`virtualized conformity: a later N.R wins over an older pending S, even when initial opinion is ${initialAvis ?? 'empty'}`, async t => {
    const f = await fixture(t, scenarios[0]), target = scenarios[0].positive;
    if (initialAvis) await f.seed(target, initialAvis, '');
    const firstWrite = deferred(), run = f.db.runAsync;
    let held = false;
    f.db.runAsync = async (sql, params = []) => {
      if (!held && /INSERT INTO controles_visite/.test(sql) && params[3] === 'S') {
        held = true;
        await firstWrite.promise;
      }
      return run(sql, params);
    };
    const original = await f.openControl(target);
    const first = button(original.tree, `${target.cle} : S`).props.onPress();
    await f.ui.runtime.settle();
    assert.equal(held, true, 'The first real S write is still waiting for the database');
    // SectionList virtualization can unmount a row without leaving the visit.
    // The replacement reads the persisted value before the first choice ends.
    f.ui.runtime.unmount(original);
    const replacement = await f.openControl(target);
    const later = button(replacement.tree, `${target.cle} : N.R`).props.onPress();
    await f.ui.runtime.settle();
    firstWrite.resolve();
    await Promise.all([first, later]);
    await f.ui.advance(1000);
    assert.equal((await f.read(target)).avis, 'N.R', 'An old unmounted editor must not overwrite the latest explicit opinion');
    const model = await f.load('reportBuilder.js').chargerDonneesVisiteRapport('visit-positive');
    assert.equal(reportRow(model, target).avis, 'N.R', 'The report reflects the latest explicit choice');
    assert.deepEqual(f.ui.runtime.warnings, []);
  });
}
