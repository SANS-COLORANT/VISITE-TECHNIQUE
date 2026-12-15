import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { syncUiFixture, deferred } from './helpers/visitSyncUiHarness.mjs';
import { hasEcsForVisit, isEcsFieldApplicable, isEcsOnlyContent, filterEcsSections, filterEcsTabOrder } from '../ecsApplicability.js';
import { normalizeMeasurementInput, mapMeasurementFields, measurementReportComment } from '../visitMeasurements.js';
import { canonicalKnownCode } from '../intranetStorageAliases.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = name => readFileSync(path.join(root, name), 'utf8');

function extractedModule(file, names, dependencies = {}) {
  const script = source(file).replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), script + '\nreturn {' + names.join(',') + '};')(...Object.values(dependencies));
}
function elements(tree, match, result = []) {
  if (!tree || typeof tree !== 'object') return result;
  if (Array.isArray(tree)) { tree.forEach(child => elements(child, match, result)); return result; }
  if (match(tree)) result.push(tree);
  elements(tree.props?.children, match, result);
  return result;
}
function onlyElement(tree, type) {
  const found = elements(tree, node => node.type === type);
  assert.equal(found.length, 1, 'Expected one ' + type);
  return found[0];
}
function panelSection(panel, id) {
  const list = onlyElement(panel.tree, 'FlatList');
  const row = list.props.data.find(item => item.id === id);
  assert.ok(row, 'Panel contains section ' + id);
  return list.props.renderItem({ item: row });
}

/** Actual UI callbacks, durable hook, point helpers and SQLite writes. Native
 * layouts are inert: keyboard visibility itself requires the Android suite. */
function measurementFixture() {
  const f = syncUiFixture();
  const dir = mkdtempSync(path.join(tmpdir(), 'metra-measures-'));
  const filename = path.join(dir, 'visit.db');
  let sqlite = new DatabaseSync(filename), sequence = 0, rejectWrites = false;
  const migrations = path.join(root, 'database/migrations');
  for (const file of readdirSync(migrations).filter(name => /^\d+_.*\.js$/.test(name)).sort()) {
    const sql = readFileSync(path.join(migrations, file), 'utf8').match(/sql:\s*`([\s\S]*?)`/);
    if (sql) sqlite.exec(sql[1]);
  }
  sqlite.exec(`INSERT INTO clients(id,nom) VALUES('c','Client');
    INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('i','s','chaufferie','Local');
    INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite) VALUES
      ('v','s','i','icpe_v1','2026-12-14'),('other','s','i','icpe_v1','2026-12-13');`);
  const db = {
    getAllAsync: async (sql, params = []) => sqlite.prepare(sql).all(...params),
    getFirstAsync: async (sql, params = []) => sqlite.prepare(sql).get(...params) || null,
    runAsync: async (sql, params = []) => {
      if (rejectWrites) throw new Error('SQLite indisponible');
      return sqlite.prepare(sql).run(...params);
    },
  };
  const events = f.load('ecsPresenceEvents.js');
  // Execute the authored upsertChamp rather than a second SQL implementation.
  const start = source('db.js').indexOf('async function upsertChamp(');
  const end = source('db.js').indexOf('async function getControlesVisite(', start);
  const upsertChamp = new Function('getDb', 'canonicalKnownCode', 'notifyEcsFieldSaved',
    source('db.js').slice(start, end) + ';return upsertChamp;')(
    async () => db, canonicalKnownCode, events.notifyEcsFieldSaved);
  const database = {
    getDb: async () => db, upsertChamp, uuidv4: () => 'measure-' + (++sequence),
    getChampsVisite: id => db.getAllAsync('SELECT * FROM champs_visite WHERE visite_id=?', [id]),
    getControlesVisite: id => db.getAllAsync('SELECT * FROM controles_visite WHERE visite_id=?', [id]),
    listerCompteurs: id => db.getAllAsync('SELECT * FROM compteurs WHERE visite_id=?', [id]),
  };
  const terrain = extractedModule('terrainVisitDb.js', ['listerPointsMesureVisite', 'ajouterPointMesureVisite', 'modifierPointMesureVisite'], database);
  const genericCode = source('GenericFields.js');
  const numeric = new Function(genericCode.slice(genericCode.indexOf('function getNumericConfig('), genericCode.indexOf('function arrondirSelonPas(')) + ';return getNumericConfig;')();
  f.runtime.react.useContext = () => 'v';
  f.mocks.set('db.js', database);
  f.mocks.set('terrainVisitDb.js', terrain);
  f.mocks.set('GenericFields.js', { getNumericConfig: numeric, cleanLabel: value => value, useSaisieAvecAutoSave: () => assert.fail('Unexpected meter editor') });
  f.mocks.set('PhotoOcrReview.js', { LecturePhotoButton: 'PhotoOcr' });
  f.mocks.set('PhotoButton.js', { PhotoButton: 'PhotoButton' });
  f.mocks.set('VisitKit.js', {
    ...Object.fromEntries(['ValueTile', 'SectionCard', 'BottomSheet', 'ChoiceField', 'InlineRename', 'SmallButton', 'SubGroupTitle', 'TileRow', 'UnitPill', 'PictoOrb', 'ActionMenu'].map(name => [name, name])),
    KIT: { red: '#d00', border: '#ccc' }, confirmer: ({ onConfirm }) => onConfirm(),
    useSectionsOuvertes: () => ({ isOpen: () => true, open() {}, toggle() {} }),
  });
  f.mocks.set('DurableChampGenerique.js', { DurableChampGenerique: 'GenericField' });
  f.mocks.set('PersistentControleGenerique.js', { PersistentControleGenerique: 'Control' });
  f.mocks.set('useListScrollMemory.js', { useListScrollMemory: () => ({ listRef: { current: null }, onScroll() {} }) });
  f.mocks.set('focusChain.js', { FocusChainProvider: 'FocusChain', useChampSuivant: () => ({}) });
  f.mocks.set('CourbeReleves.js', { CourbeReleves: 'HistoryGraph' });
  f.mocks.set('MetraPictos.js', { Picto: 'Picto', pictoCircuit: name => ({ name }), pictoCompteur: name => ({ name }) });
  f.mocks.set('visitPreviousSnapshot.js', { getPreviousVisitSnapshot: () => null, prewarmPreviousVisitSnapshot: async () => null });
  const cachedFields = new Map();
  f.mocks.set('TrameGenericPanel.js', { mettreAJourCacheChamp: (_id, key, value) => cachedFields.set(key, value) });
  f.mocks.set('keyboardFocus.js', { KeyboardAwareFlatList: 'FlatList', KeyboardAwareTextInput: 'TextInput' });
  const components = f.load('ExtraMeasurementCard.js');
  const Panel = f.load('OptimizedRelevesPanel.js').OptimizedRelevesPanel;
  const flush = () => f.load('durableAutosave.js').flushVisitAutosavesStrict('v');
  return { ...f, db, database, terrain, components, Panel, cachedFields, flush,
    setWriteFailure(value) { rejectWrites = value; },
    reopen() { sqlite.close(); sqlite = new DatabaseSync(filename); },
    async close() {
      rejectWrites = false;
      await flush().catch(() => {});
      f.close();
      await flush().catch(() => {});
      sqlite.close(); rmSync(dir, { recursive: true, force: true });
    },
  };
}

test('absence ECS explicite masque seulement son périmètre et garde les réponses inconnues visibles', () => {
  const fields = value => [{ section_code: 'infos.informations_g_n_rales', cle: 'Production ECS', valeur: value }];
  for (const value of ['Pas d’ECS', "Pas d'ECS", 'Non', 'Aucune', 'Sans eau chaude sanitaire', 'S.O']) assert.equal(hasEcsForVisit(fields(value)), false, value);
  for (const value of ['', '/', 'Non renseigné', 'À vérifier', 'Ballon', 'Échangeur à plaques']) assert.equal(hasEcsForVisit(fields(value)), true, value);
  assert.equal(isEcsOnlyContent('Pompe chauffage et ECS'), false);
  assert.equal(isEcsOnlyContent('Pompe primaire ECS'), true);
  assert.equal(isEcsOnlyContent('Distribution eau chaude sanitaire'), true);
  assert.equal(isEcsFieldApplicable('p-infos', 'Général', { cle: 'Production ECS' }, false), true);
  assert.equal(isEcsFieldApplicable('p-conf-chauffage', 'Distribution ECS', { cle: 'Matériaux' }, false), false,
    'a dedicated ECS subsection remains hidden even inside a heating panel');
  const panels = {
    'p-infos': { Général: [{ cle: 'Production ECS', type: 'champ' }] },
    'p-distrib': { 'Distribution chauffage': [{ cle: 'Matériaux' }], 'Distribution ECS': [{ cle: 'Matériaux' }] },
    'p-conf-ecs': { Soupape: [{ cle: 'Présence', type: 'controle' }] },
  };
  const before = JSON.stringify(panels);
  assert.deepEqual(Object.keys(filterEcsSections('p-distrib', panels['p-distrib'], false)), ['Distribution chauffage']);
  assert.deepEqual(filterEcsTabOrder(['p-infos', 'SEP', 'p-conf-ecs', 'SEP', 'p-distrib'], panels, false), ['p-infos', 'SEP', 'p-distrib']);
  assert.equal(JSON.stringify(panels), before, 'display never mutates the official trame');
});

test('late ECS hydration cannot undo the just-saved choice; two visits remain independent', async () => {
  const f = measurementFixture();
  try {
    const waiting = deferred();
    f.database.getChampsVisite = id => id === 'v' ? waiting.promise : Promise.resolve([]);
    const hook = f.load('useVisitEcsPresence.js').useVisitEcsPresence;
    let active = true, other = false;
    f.runtime.mount(() => { active = hook('v'); return null; }, {});
    f.runtime.mount(() => { other = hook('other'); return null; }, {});
    await f.runtime.settle();
    await f.database.upsertChamp('v', 'infos.informations_g_n_rales', 'Production ECS', 'Pas d’ECS');
    await f.runtime.settle();
    assert.equal(active, false); assert.equal(other, true);
    waiting.resolve([{ section_code: 'infos.informations_g_n_rales', cle: 'Production ECS', valeur: 'Ballon' }]);
    await f.runtime.settle(); assert.equal(active, false, 'old SELECT cannot restore ECS');
    await f.database.upsertChamp('v', 'infos.informations_g_n_rales', 'Production ECS', 'Ballon');
    await f.runtime.settle(); assert.equal(active, true);
  } finally { await f.close(); }
});

test('canonical presence overrides only its historical alias and preserves distinct contradictory choices', () => {
  const legacy = { section_code: 'regulation.r_seau_ecs', cle: 'Production ECS', valeur: 'Ballon' };
  const current = { section_code: 'regulation.reseau_ecs', cle: 'Production ECS', valeur: 'Pas d’ECS' };
  const rows = [legacy, current];
  const before = JSON.stringify(rows);
  for (const ordered of [rows, [...rows].reverse()]) {
    const entries = ordered.map(row => [`${row.section_code}||${row.cle}`, row.valeur]);
    assert.equal(hasEcsForVisit(ordered), false);
    assert.equal(hasEcsForVisit(new Map(entries)), false);
    assert.equal(hasEcsForVisit(Object.fromEntries(entries)), false);
  }
  assert.equal(hasEcsForVisit([legacy, { ...current, valeur: '' }]), true, 'canonical unknown remains visible');
  assert.equal(hasEcsForVisit([legacy, current, { ...legacy, section_code: 'infos.informations_g_n_rales' }]), true,
    'a positive choice from another actual field remains applicable');
  assert.equal(JSON.stringify(rows), before, 'alias arbitration never modifies stored rows');
});

test('no ECS stays hidden after a canonical save and SQLite reopen with an old positive alias', async () => {
  const f = measurementFixture();
  try {
    await f.db.runAsync('INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
      ['v', 'regulation.r_seau_ecs', 'Production ECS', 'Ballon']);
    const hook = f.load('useVisitEcsPresence.js').useVisitEcsPresence;
    let active = true;
    const Reader = () => { active = hook('v'); return null; };
    let reader = f.runtime.mount(Reader, {}); await f.runtime.settle();
    assert.equal(active, true);
    await f.database.upsertChamp('v', 'regulation.reseau_ecs', 'Production ECS', 'Pas d’ECS');
    await f.runtime.settle(); assert.equal(active, false, 'saved choice hides ECS immediately');
    f.runtime.unmount(reader); f.reopen();
    reader = f.runtime.mount(Reader, {}); await f.runtime.settle();
    assert.equal(active, false, 'old positive alias cannot restore ECS on reopening');
    const stored = await f.database.getChampsVisite('v');
    assert.equal(stored.length, 2);
    assert.equal(stored.find(row => row.section_code === 'regulation.r_seau_ecs').valeur, 'Ballon');
    await f.database.upsertChamp('v', 'infos.informations_g_n_rales', 'Production ECS', 'Ballon');
    await f.runtime.settle(); assert.equal(active, true);
    await f.database.upsertChamp('v', 'regulation.reseau_ecs', 'Production ECS', 'Pas d’ECS');
    await f.runtime.settle(); assert.equal(active, true, 'a distinct positive choice stays conservatively visible live');
    f.runtime.unmount(reader);
  } finally { await f.close(); }
});

test('primary point survives typing then collapse before debounce, adding a point and SQLite reopen', async () => {
  const f = measurementFixture();
  try {
    const id = await f.terrain.ajouterPointMesureVisite('v', 'Primaire · Départ 2', '°C');
    const panels = { 'p-releves': { 'Températures et pH': [{ cle: 'PRIMAIRE: T° départ (°C)', type: 'controle' }] } };
    let panel = f.runtime.mount(f.Panel, { visiteId: 'v', panels });
    await f.runtime.settle();
    let row = elements(panelSection(panel, 'temperatures'), e => e.type === f.components.ExtraMeasurementCard)[0];
    let card = f.runtime.mount(row.type, row.props);
    await f.runtime.settle();
    onlyElement(card.tree, 'ValueTile').props.onChange('62,35');
    await f.runtime.settle();
    f.runtime.unmount(card);
    row = elements(panelSection(panel, 'temperatures'), e => e.type === f.components.ExtraMeasurementCard)[0];
    assert.equal(row.props.point.valeur, '62.35', 'parent keeps the live draft during collapse');
    card = f.runtime.mount(row.type, row.props);
    await f.runtime.settle();
    assert.equal(onlyElement(card.tree, 'ValueTile').props.value, '62,35');
    await f.flush();
    assert.equal((await f.terrain.listerPointsMesureVisite('v'))[0].valeur, '62.35');
    const add = elements(panelSection(panel, 'temperatures'), e => e.type === 'TouchableOpacity'
      && e.props.accessibilityRole === 'button')[0];
    assert.ok(add, 'primary circuit has an explicit add action');
    await Promise.all([add.props.onPress(), add.props.onPress()]);
    await f.runtime.settle();
    const points = await f.terrain.listerPointsMesureVisite('v');
    assert.equal(points.length, 2, 'rapid double tap creates one additional point');
    assert.equal(points.find(p => p.id === id).valeur, '62.35');
    f.runtime.unmount(card); f.runtime.unmount(panel); await f.flush(); f.reopen();
    panel = f.runtime.mount(f.Panel, { visiteId: 'v', panels }); await f.runtime.settle();
    row = elements(panelSection(panel, 'temperatures'), e => e.type === f.components.ExtraMeasurementCard)
      .find(e => e.props.point.id === id);
    assert.equal(row.props.point.valeur, '62.35', 'reopened SQLite is the durable source');
    assert.deepEqual(await f.terrain.listerPointsMesureVisite('other'), []);
  } finally { await f.close(); }
});

test('temperature/pH preserve decimal precision, flush on blur, and keep the last draft on SQLite failure', async () => {
  const f = measurementFixture();
  try {
    const card = f.runtime.mount(f.components.ChampMesureTile, {
      visiteId: 'v', sectionCode: 'releves.temperatures', field: { cle: 'pH', type: 'controle' }, valeurInitiale: '', label: 'pH', photo: false,
    });
    await f.runtime.settle();
    onlyElement(card.tree, 'ValueTile').props.onChange('7,35');
    await f.runtime.settle();
    onlyElement(card.tree, 'ValueTile').props.onBlur();
    await f.flush();
    assert.equal((await f.database.getChampsVisite('v'))[0].valeur, '7.35');
    f.setWriteFailure(true);
    onlyElement(card.tree, 'ValueTile').props.onChange('8,15');
    await f.runtime.settle();
    await assert.rejects(f.flush, /SQLite indisponible/);
    assert.equal(onlyElement(card.tree, 'ValueTile').props.value, '8,15');
    assert.equal((await f.database.getChampsVisite('v'))[0].valeur, '7.35', 'failed write never erases saved value');
    f.setWriteFailure(false); await f.flush();
    assert.equal((await f.database.getChampsVisite('v'))[0].valeur, '8.15');
    onlyElement(card.tree, 'ValueTile').props.onChange('-'); await f.runtime.settle();
    await assert.rejects(f.flush, /Complète la valeur/);
    assert.equal((await f.database.getChampsVisite('v'))[0].valeur, '8.15');
    onlyElement(card.tree, 'ValueTile').props.onChange(''); await f.runtime.settle(); await f.flush();
    assert.equal((await f.database.getChampsVisite('v'))[0].valeur, '', 'explicit clear stays clear');
  } finally { await f.close(); }
});

test('numeric parsing and historical alias priority preserve precise measurements and explicit clearing', () => {
  assert.equal(normalizeMeasurementInput('-12,75'), '-12.75');
  assert.equal(normalizeMeasurementInput(',5'), '0.5');
  assert.equal(normalizeMeasurementInput('7,'), '7');
  assert.throws(() => normalizeMeasurementInput('-'), /numérique/);
  assert.throws(() => normalizeMeasurementInput(','), /numérique/);
  assert.throws(() => normalizeMeasurementInput('7,3,5'), /numérique/);
  const rows = [
    { section_code: 'releves.temperatures', cle: 'pH', valeur: '' },
    { section_code: 'releves.temp_ratures_et_ph', cle: 'pH', valeur: '7.2' },
  ];
  assert.equal(mapMeasurementFields(rows)['releves.temperatures||pH'], '');
  assert.equal(mapMeasurementFields([...rows].reverse())['releves.temperatures||pH'], '');
  assert.equal(measurementReportComment('7.35', 'Ancien contrôle à vérifier', true), '7.35\nAncien contrôle à vérifier');
  assert.equal(measurementReportComment('', '7.2', true), '', 'old numeric comment cannot undo a clear');
});
