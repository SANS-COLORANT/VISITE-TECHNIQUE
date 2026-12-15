/**
 * Synthetic MINI fixtures only. The authored workbook builders, parser,
 * SQLite importer, visit context and shared PDF/Word model execute unchanged.
 * XLSX performs a real binary write/read; only native file/device boundaries
 * and database accessors are supplied by this Node harness.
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
import {
  ajouterAnnexeMiniChaufferie, analyserAnnexeMiniChaufferie, MINI_CHAUFFERIE_SHEET,
} from '../miniChaufferieExcel.js';
import { MINI_CHAUFFERIE_EXTRA_FIELDS, MINI_CHAUFFERIE_PANEL_ID } from '../miniChaufferieIntranet.js';

const require = createRequire(import.meta.url);
const babel = require('@babel/core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const compiled = new Map();
const baseDefinition = { id: 'icpe_v1', nom: 'ICPE' };
const miniDefinition = { ...baseDefinition, nom: 'MINI-CHAUFFERIE' };
const identity = row => `${row.sectionCode ?? row.section_code}||${row.cle}`;
const opinions = ['S', 'N.S', 'N.R', 'S.O', 'N.V', ''];
const outdoor = MINI_CHAUFFERIE_EXTRA_FIELDS.find(field => field.temperature);
const allRows = sheet => XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
const reopen = wb => XLSX.read(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });

function answers({ everyValue = false } = {}) {
  const champs = MINI_CHAUFFERIE_EXTRA_FIELDS.filter(field => everyValue || field.type === 'champ' || field.temperature)
    .map((field, index) => ({
      section_code: field.sectionCode, cle: field.cle,
      valeur: field.temperature ? '0' : index === 1 ? 'Fabricant synthétique' : `Valeur synthétique ${index}\nSuite éè`,
    }));
  const controles = MINI_CHAUFFERIE_EXTRA_FIELDS.filter(field => field.type === 'controle')
    .map((field, index) => ({ section_code: field.sectionCode, cle: field.cle,
      avis: opinions[index % opinions.length], commentaire: `Observation synthétique ${index}\nSuite ${index}` }));
  return { champs, controles };
}

function annexBook(data = answers({ everyValue: true })) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Donnée existante', 'À conserver']]), 'EXISTANTE');
  ajouterAnnexeMiniChaufferie(wb, miniDefinition, data.champs, data.controles, XLSX);
  return wb;
}

async function fixture() {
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
  await migrateDatabase(db);
  let sequence = 0;
  const readTable = table => id => db.getAllAsync(`SELECT * FROM ${table} WHERE visite_id=?`, [id]);
  const mocks = new Map([
    ['db.js', {
      getDb: async () => db, uuidv4: () => `fixture-${++sequence}`,
      getVisite: id => db.getFirstAsync(`SELECT v.*,s.nom_site,s.adresse,c.nom nom_client
        FROM visites v JOIN sites s ON s.id=v.site_id JOIN clients c ON c.id=s.client_id WHERE v.id=?`, [id]),
      listerReseaux: readTable('reseaux'), listerCompteurs: readTable('compteurs'),
      listerMateriel: readTable('materiel'), listerRemarques: readTable('remarques'),
      getNote: id => db.getFirstAsync('SELECT contenu FROM notes WHERE visite_id=?', [id]),
    }],
    ['database/index.js', { openAppDatabase: async () => db }],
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
        assert.ok(['xlsx', 'pdf-lib'].includes(specifier), `Unexpected native or external dependency ${specifier}`);
        return require(specifier);
      }
      return load(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)));
    };
    new Function('require', 'module', 'exports', compiled.get(cacheKey))(localRequire, module, module.exports);
    return module.exports;
  }
  sqlite.exec(`INSERT INTO clients(id,nom) VALUES('client-fixture','Client synthétique');
    INSERT INTO sites(id,client_id,nom_site,adresse) VALUES('site-fixture','client-fixture','Site synthétique','Adresse synthétique');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('local-fixture','site-fixture','chaufferie','Local synthétique');`);
  async function seedVisit(id, { mini = true, data = answers() } = {}) {
    await db.runAsync(`INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,api_remote_trame_id)
      VALUES(?,'site-fixture','local-fixture','icpe_v1','2026-01-02',?)`, [id, mini ? '77' : '88']);
    await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,details_json)
      VALUES(?,'visite',?,'api_symfony',?)`, [`provenance-${id}`, id,
      JSON.stringify({ sourceType: 'upload_binding', trame: { id: mini ? 77 : 88, nom: mini ? 'MINI-CHAUFFERIE' : 'ICPE' } })]);
    const registry = load('trameRegistry.js');
    const common = registry.obtenirTrame('icpe_v1').excel.fieldMappings.find(mapping => mapping.cle === 'Production primaire');
    assert.ok(common, 'An actual common ICPE field remains mapped');
    for (const row of [...data.champs, { section_code: common.sectionCode, cle: common.cle, valeur: 'Chaudière synthétique' }])
      await db.runAsync('INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
        [id, row.section_code, row.cle, row.valeur]);
    for (const row of data.controles)
      await db.runAsync('INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,?,?,?,?)',
        [id, row.section_code, row.cle, row.avis || null, row.commentaire || null]);
    return common;
  }
  return { db, sqlite, load, seedVisit, close: () => sqlite.close() };
}

test('annexe MINI : 21 identités uniques, valeurs, cinq avis et commentaires passent un vrai fichier XLSX', () => {
  assert.equal(MINI_CHAUFFERIE_EXTRA_FIELDS.length, 21);
  const data = answers({ everyValue: true });
  const before = structuredClone(data);
  data.champs[1].valeur = 0;
  data.champs[2].valeur = -7.25;
  data.champs[3].valeur = '0,75';
  const wb = annexBook(data), existing = wb.Sheets.EXISTANTE;
  assert.equal(ajouterAnnexeMiniChaufferie(wb, miniDefinition, data.champs, data.controles, XLSX), true);
  assert.equal(wb.SheetNames.filter(name => name === MINI_CHAUFFERIE_SHEET).length, 1, 'Re-export replaces one annex');
  assert.equal(wb.Sheets.EXISTANTE, existing, 'Unrelated workbook sheet is not rewritten');
  const parsed = analyserAnnexeMiniChaufferie(reopen(wb), baseDefinition, XLSX);
  assert.deepEqual(parsed.marker, { version: 1, nom: 'MINI-CHAUFFERIE' });
  assert.equal(parsed.champs.length, 21);
  assert.equal(new Set(parsed.champs.map(identity)).size, 21);
  assert.equal(parsed.controles.length, MINI_CHAUFFERIE_EXTRA_FIELDS.filter(field => field.type === 'controle').length);
  for (const row of data.champs) assert.equal(parsed.champs.find(item => identity(item) === identity(row))?.valeur, String(row.valeur));
  for (const row of data.controles) {
    const actual = parsed.controles.find(item => identity(item) === identity(row));
    assert.equal(actual?.avis, row.avis); assert.equal(actual?.commentaire, row.commentaire);
  }
  assert.deepEqual(data.controles, before.controles, 'Export never rewrites stored opinions or observations');
  assert.deepEqual(data.champs.slice(4), before.champs.slice(4), 'Export never changes stored text');
});

test('annexe MINI : cellules numériques Excel et effacements explicites restent distincts de l’absence', () => {
  const wb = annexBook(), sheet = wb.Sheets[MINI_CHAUFFERIE_SHEET];
  const row = MINI_CHAUFFERIE_EXTRA_FIELDS.indexOf(outdoor) + 3;
  sheet[`D${row}`] = { t: 'n', v: 0 };
  assert.equal(analyserAnnexeMiniChaufferie(reopen(wb), baseDefinition, XLSX).champs.find(item => item.cle === outdoor.cle).valeur, '0');
  for (const column of ['D', 'E', 'F']) delete sheet[`${column}${row}`];
  const result = analyserAnnexeMiniChaufferie(reopen(wb), baseDefinition, XLSX);
  assert.deepEqual(result.champs.find(item => item.cle === outdoor.cle), { sectionCode: outdoor.sectionCode, cle: outdoor.cle, valeur: '' });
  assert.deepEqual(result.controles.find(item => item.cle === outdoor.cle), { sectionCode: outdoor.sectionCode, cle: outdoor.cle, avis: '', commentaire: '' });
  assert.equal(analyserAnnexeMiniChaufferie(XLSX.utils.book_new(), baseDefinition, XLSX), null);
});

test('annexe MINI : ancienne température en commentaire récupérée seulement en l’absence de champ explicite', () => {
  const control = { section_code: outdoor.sectionCode, cle: outdoor.cle, avis: 'S', commentaire: '-7,25 °C' };
  const cases = [
    [[], '-7.25'],
    [[{ section_code: outdoor.sectionCode, cle: outdoor.cle, valeur: '' }], ''],
    [[{ section_code: outdoor.sectionCode, cle: outdoor.cle, valeur: '0' }], '0'],
  ];
  for (const [champs, expected] of cases) {
    const wb = annexBook({ champs, controles: [control] });
    const parsed = analyserAnnexeMiniChaufferie(reopen(wb), baseDefinition, XLSX);
    assert.equal(parsed.champs.find(row => identity(row) === identity(outdoor))?.valeur, expected);
    assert.equal(parsed.controles.find(row => identity(row) === identity(outdoor))?.commentaire, '-7,25 °C');
    assert.equal(control.commentaire, '-7,25 °C', 'No database observation is rewritten by export');
  }
});

test('annexe MINI : rejet des champs inconnus, doublons, types, avis et formats incohérents', () => {
  const controlRow = MINI_CHAUFFERIE_EXTRA_FIELDS.findIndex(field => field.type === 'controle') + 3;
  const cases = [
    ['unknown', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET].B3.v = 'Champ inconnu'; }, /champ inconnu/],
    ['duplicate', wb => {
      const sheet = wb.Sheets[MINI_CHAUFFERIE_SHEET], rows = allRows(sheet);
      rows.push([...rows[2]]); wb.Sheets[MINI_CHAUFFERIE_SHEET] = XLSX.utils.aoa_to_sheet(rows);
    }, /doublon/],
    ['type', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET].C3.v = 'controle'; }, /type incorrect/],
    ['opinion', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET][`E${controlRow}`] = { t: 's', v: 'OK' }; }, /avis ou commentaire invalide/],
    ['text opinion', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET].E3 = { t: 's', v: 'S' }; }, /avis ou commentaire invalide/],
    ['text comment', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET].F3 = { t: 's', v: 'Commentaire hors contrat' }; }, /avis ou commentaire invalide/],
    ['header', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET].A2.v = 'Colonne inconnue'; }, /format ou version/],
    ['version', wb => { wb.Sheets[MINI_CHAUFFERIE_SHEET].B1.v = 99; }, /format ou version/],
  ];
  for (const [label, change, error] of cases) {
    const wb = annexBook(); change(wb);
    assert.throws(() => analyserAnnexeMiniChaufferie(reopen(wb), baseDefinition, XLSX), error, label);
  }
  assert.throws(() => analyserAnnexeMiniChaufferie(annexBook(), { id: 'vmc_v2' }, XLSX), /incompatible/);
});

test('annexe MINI : une autre trame reste intacte, même en présence de réponses MINI résiduelles', () => {
  for (const definition of [baseDefinition, { id: 'vmc_v2', nom: 'MINI-CHAUFFERIE' }, { id: 'icpe_v1', nom: 'Autre trame' }]) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Donnée existante', 0]]), 'EXISTANTE');
    const before = structuredClone(wb), data = answers();
    assert.equal(ajouterAnnexeMiniChaufferie(wb, definition, data.champs, data.controles, XLSX), false);
    assert.deepEqual(wb, before);
  }
});

test('MINI : export réel, analyse, import SQLite puis réexport préservent les 21 champs et la provenance', async () => {
  const f = await fixture();
  try {
    const data = answers(), common = await f.seedVisit('mini-source', { data });
    const registry = f.load('trameRegistry.js'), originalDefinition = registry.obtenirTrame('icpe_v1');
    const originalPanels = JSON.stringify(originalDefinition.ui);
    const exporter = f.load('excelExport.js'), importer = f.load('excelImport.js');
    const first = await exporter.construireClasseur('mini-source');
    assert.ok(first.wb.SheetNames.includes(MINI_CHAUFFERIE_SHEET));
    assert.equal(first.trame.nom, 'MINI-CHAUFFERIE');
    const analysis = importer.analyserClasseur(reopen(first.wb), 'mini-synthetique.xlsx');
    assert.equal(analysis.trameId, 'icpe_v1');
    assert.equal(analysis.trameNom, 'MINI-CHAUFFERIE');
    assert.deepEqual(analysis.miniChaufferie, { version: 1, nom: 'MINI-CHAUFFERIE' });
    assert.equal(analysis.champs.filter(item => item.sectionCode.startsWith('mini-chaufferie.')).length, 21);
    assert.equal(analysis.champs.find(item => item.cle === common.cle && item.sectionCode === common.sectionCode)?.valeur, 'Chaudière synthétique');
    const imported = await importer.importerAnalyseExcel(analysis);
    const stored = await f.db.getAllAsync('SELECT section_code,cle,valeur FROM champs_visite WHERE visite_id=?', [imported.visiteId]);
    for (const row of data.champs) assert.equal(stored.find(item => identity(item) === identity(row))?.valeur, row.valeur);
    const provenance = await f.db.getFirstAsync("SELECT details_json FROM provenances WHERE origine='import_excel' AND entite_id=?", [imported.visiteId]);
    assert.deepEqual(JSON.parse(provenance.details_json).miniChaufferie, analysis.miniChaufferie);
    const frozenVisit = await f.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [imported.visiteId]);
    const restored = await f.load('visitTrameContext.js').lireTramePourVisite(f.db, frozenVisit);
    assert.equal(restored.nom, 'MINI-CHAUFFERIE', 'Validated import marker restores visit-local context without an Intranet request');
    const second = await exporter.construireClasseur(imported.visiteId);
    assert.deepEqual(allRows(reopen(second.wb).Sheets[MINI_CHAUFFERIE_SHEET]), allRows(reopen(first.wb).Sheets[MINI_CHAUFFERIE_SHEET]));
    assert.equal(second.wb.Sheets[second.trame.excel.mainSheet][common.valueCell]?.v, 'Chaudière synthétique');
    assert.equal(JSON.stringify(originalDefinition.ui), originalPanels, 'Visit exports cannot change the global ICPE definition');
    const repeat = await importer.importerAnalyseExcel(analysis);
    assert.equal(repeat.dejaImporte, true); assert.equal(repeat.visiteId, imported.visiteId);
  } finally { f.close(); }
});

test('MINI : le modèle commun PDF/Word et les deux HTML contiennent le complément, les avis et la température zéro', async () => {
  const f = await fixture();
  try {
    const data = answers(); await f.seedVisit('mini-report', { data });
    const builder = f.load('reportBuilder.js');
    const report = await builder.chargerDonneesVisiteRapport('mini-report');
    const section = report.sections.find(item => item.panelId === MINI_CHAUFFERIE_PANEL_ID);
    assert.ok(section, 'MINI appears in the shared PDF/Word model');
    assert.equal(section.groups.flatMap(group => group.rows).length, 21);
    for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) {
      const group = section.groups.find(item => item.sectionCode === field.sectionCode);
      const row = group?.rows.find(item => item.label === field.cle);
      assert.ok(row, `${field.section} / ${field.cle}`);
      const control = data.controles.find(item => identity(item) === identity(field));
      const value = data.champs.find(item => identity(item) === identity(field));
      if (control) { assert.equal(row.avis, control.avis); assert.ok(row.comment.includes(control.commentaire)); }
      if (value) assert.ok(row.comment.split('\n').includes(value.valeur) || row.comment === value.valeur,
        `Stored field value is present for ${field.cle}`);
    }
    for (const output of ['pdf', 'word']) {
      const html = await builder.construireHtmlRapport([report], {
        afficherLignesVides: false, photos: false, remarques: false, materiel: false,
        __fragmentRapport: { premierLocal: true, dernierLocal: false },
      }, [], output);
      assert.ok(html.includes('Extérieur (°C)'), output);
      assert.ok(html.includes('Fabricant synthétique'), output);
      assert.match(html, /0\nObservation synthétique 18/, output);
      assert.ok(html.includes('N.S'), output);
    }
  } finally { f.close(); }
});

test('MINI : effacement réimporté garde les cellules vides et ne ressuscite pas une ancienne mesure', async () => {
  const f = await fixture();
  try {
    await f.seedVisit('mini-cleared');
    const exporter = f.load('excelExport.js'), importer = f.load('excelImport.js');
    const result = await exporter.construireClasseur('mini-cleared');
    const row = MINI_CHAUFFERIE_EXTRA_FIELDS.indexOf(outdoor) + 3;
    const sheet = result.wb.Sheets[MINI_CHAUFFERIE_SHEET];
    delete sheet[`D${row}`]; delete sheet[`E${row}`];
    sheet[`F${row}`] = { t: 's', v: '17 °C' };
    const analysis = importer.analyserClasseur(reopen(result.wb), 'mini-effacee.xlsx');
    const imported = await importer.importerAnalyseExcel(analysis);
    const value = await f.db.getFirstAsync('SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
      [imported.visiteId, outdoor.sectionCode, outdoor.cle]);
    assert.equal(value.valeur, '', 'An explicit empty field survives the importer');
    const next = await exporter.construireClasseur(imported.visiteId);
    assert.equal(allRows(reopen(next.wb).Sheets[MINI_CHAUFFERIE_SHEET])[row - 1][3], '');
    const report = await f.load('reportBuilder.js').chargerDonneesVisiteRapport(imported.visiteId);
    const outdoorRow = report.sections.find(item => item.panelId === MINI_CHAUFFERIE_PANEL_ID)
      .groups.flatMap(item => item.rows).find(item => item.label === outdoor.cle);
    assert.equal(outdoorRow.comment, '', 'An old measurement-only control comment cannot restore a deliberately cleared value');
    assert.equal(outdoorRow.avis, '');
  } finally { f.close(); }
});

test('MINI : température historique sans champ dédié conservée après XLSX, import SQLite et rapport', async () => {
  const f = await fixture();
  try {
    const data = answers();
    data.champs = data.champs.filter(row => identity(row) !== identity(outdoor));
    data.controles.find(row => identity(row) === identity(outdoor)).commentaire = '-7,25 °C';
    await f.seedVisit('mini-legacy', { data });
    const first = await f.load('excelExport.js').construireClasseur('mini-legacy');
    const importer = f.load('excelImport.js');
    const analysis = importer.analyserClasseur(reopen(first.wb), 'mini-ancienne-temperature.xlsx');
    assert.equal(analysis.champs.find(row => identity(row) === identity(outdoor))?.valeur, '-7.25');
    const imported = await importer.importerAnalyseExcel(analysis);
    const report = await f.load('reportBuilder.js').chargerDonneesVisiteRapport(imported.visiteId);
    const row = report.sections.find(item => item.panelId === MINI_CHAUFFERIE_PANEL_ID)
      .groups.flatMap(item => item.rows).find(item => item.label === outdoor.cle);
    assert.equal(row.comment, '-7.25', 'Historical measurement is neither lost nor duplicated');
    assert.equal((await f.db.getAllAsync('SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
      ['mini-legacy', outdoor.sectionCode, outdoor.cle])).length, 0, 'Export never rewrites the original visit');
  } finally { f.close(); }
});

test('ICPE non MINI : export, analyse et rapport conservent leurs données sans annexe ni panneau MINI', async () => {
  const f = await fixture();
  try {
    const common = await f.seedVisit('icpe-source', { mini: false });
    const first = await f.load('excelExport.js').construireClasseur('icpe-source');
    assert.equal(first.trame.nom, 'ICPE');
    assert.ok(!first.wb.SheetNames.includes(MINI_CHAUFFERIE_SHEET));
    assert.equal(first.wb.Sheets[first.trame.excel.mainSheet][common.valueCell]?.v, 'Chaudière synthétique');
    const analysis = f.load('excelImport.js').analyserClasseur(reopen(first.wb), 'icpe-synthetique.xlsx');
    assert.equal(analysis.trameNom, 'ICPE'); assert.equal(analysis.miniChaufferie, null);
    assert.ok(!analysis.champs.some(item => item.sectionCode.startsWith('mini-chaufferie.')));
    const report = await f.load('reportBuilder.js').chargerDonneesVisiteRapport('icpe-source');
    assert.ok(!report.sections.some(item => item.panelId === MINI_CHAUFFERIE_PANEL_ID));
    assert.ok(report.sections.flatMap(item => item.groups).flatMap(item => item.rows).some(item => item.comment === 'Chaudière synthétique'));
  } finally { f.close(); }
});

test('analyse du classeur réel : une annexe inconnue bloque tout import avant écriture SQLite', async () => {
  const f = await fixture();
  try {
    await f.seedVisit('mini-invalid');
    const result = await f.load('excelExport.js').construireClasseur('mini-invalid');
    result.wb.Sheets[MINI_CHAUFFERIE_SHEET].B3.v = 'Champ étranger';
    const before = await f.db.getFirstAsync('SELECT COUNT(*) n FROM visites');
    assert.throws(() => f.load('excelImport.js').analyserClasseur(reopen(result.wb), 'mini-invalide.xlsx'), /champ inconnu/);
    assert.equal((await f.db.getFirstAsync('SELECT COUNT(*) n FROM visites')).n, before.n);
  } finally { f.close(); }
});
