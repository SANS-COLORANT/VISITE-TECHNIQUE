/**
 * Field regulation regressions: production JSX handlers, autosave queues and
 * repository writes on migrated SQLite. Native views/keyboard and time are
 * controlled; no user database or network connection is used.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const babel = require('@babel/core');
const root = path.resolve(__dirname, '../..');
const revision = process.env.METRA_REGULATION_SOURCE_REVISION;
const authoredFiles = new Set(['OptimizedRegulationPanel.js', 'NetworkProgrammingEditor.js', 'networkProgrammingDb.js', 'networkProgramming.js']);
const source = file => revision && authoredFiles.has(file)
  ? execFileSync('git', ['show', `${revision}:${file}`], { cwd: root, encoding: 'utf8' })
  : fs.readFileSync(path.join(root, file), 'utf8');
const compiled = new Map();
const tests = [];
const test = (label, run) => tests.push({ label, run });
const deferred = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
let createHookRuntime, nodes, button;

async function fixture() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-regulation-'));
  const filename = path.join(directory, 'visit.db');
  let sqlite = new DatabaseSync(filename);
  sqlite.exec('PRAGMA foreign_keys=ON');
  for (const file of fs.readdirSync(path.join(root, 'database/migrations')).filter(f => /^\d+_.*\.js$/.test(f)).sort()) {
    const sql = source(`database/migrations/${file}`).match(/sql:\s*`([\s\S]*?)`/);
    if (sql) sqlite.exec(sql[1]);
  }
  sqlite.exec(`
    INSERT INTO clients(id,nom) VALUES('c','Client');
    INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('l','s','chaufferie','Local');
    INSERT INTO visites(id,site_id,installation_id,date_visite,trame_id) VALUES('v','s','l','2026-12-14','icpe_v1');
    INSERT INTO visites(id,site_id,installation_id,date_visite,trame_id) VALUES('other','s','l','2026-12-13','vmc');
    INSERT INTO reseaux(id,visite_id,ordre,nom_reseau,t_ext_c,t_dep_c) VALUES
      ('n1','v',1,'Radiateurs','7','62'),('n2','v',2,'Plancher chauffant','5','40'),
      ('old','other',1,'Historique','4','60');
  `);
  const runtime = createHookRuntime(), timers = new Map(), writes = [];
  const state = { beforeRead: null, beforeWrite: null, scope: 'v', saved: 0 };
  let sequence = 0;
  const db = {
    async getAllAsync(sql, args = []) { if (state.beforeRead) await state.beforeRead(sql, args); return sqlite.prepare(sql).all(...args).map(row => ({ ...row })); },
    async getFirstAsync(sql, args = []) { if (state.beforeRead) await state.beforeRead(sql, args); const row = sqlite.prepare(sql).get(...args); return row ? { ...row } : null; },
    async runAsync(sql, args = []) { if (state.beforeWrite) await state.beforeWrite(sql, args); writes.push([sql, args]); return sqlite.prepare(sql).run(...args); },
    async execAsync(sql) { sqlite.exec(sql); },
    async withExclusiveTransactionAsync(run) {
      sqlite.exec('BEGIN');
      try { const result = await run(db); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  runtime.react.createContext = value => ({ value, Provider: 'ScopeProvider' });
  runtime.react.useContext = context => state.scope ?? context.value;
  const repositorySource = source('db.js');
  const networkSource = repositorySource.slice(repositorySource.indexOf('async function listerReseaux('), repositorySource.indexOf('async function contexteCompteurVisite('));
  const duplicateSource = repositorySource.slice(repositorySource.indexOf('export async function dupliquerReseau(')).replace(/^export /, '');
  const repo = new Function('getDb', 'uuidv4', networkSource + '\n' + duplicateSource + '\nreturn {listerReseaux,ajouterReseau,upsertReseauChamp,supprimerReseau,dupliquerReseau};')(
    async () => db, () => `id-${++sequence}`);
  const inert = name => props => runtime.react.createElement(name, props, props.children);
  const sections = { isOpen: () => true, open() {}, toggle() {} };
  const mocks = new Map([
    ['react', runtime.react], ['react-native', runtime.native],
    ['react-native-svg', { default: 'Svg', Circle: 'Circle', Polyline: 'Polyline' }],
    ['keyboardFocus.js', { KeyboardAwareTextInput: 'TextInput', KeyboardAwareFlatList: 'FlatList' }],
    ['styles.js', { COLORS: { inkSoft: '#666', orange: '#f80', orangeDark: '#c60', ink: '#111' }, FONTS: {}, styles: {} }],
    ['MetraSpinner.js', { MetraSpinner: inert('Spinner') }],
    ['Skeleton.js', { SkeletonList: inert('SkeletonList') }],
    ['MetraCvcIcons.js', { CvcIcon: inert('Icon') }],
    ['db.js', { ...repo, getDb: async () => db, upsertChamp: async () => {} }],
    ['database/ids.js', { createId: () => `id-${++sequence}` }],
    ['data.js', { TRAME_DATA: {} }],
    ['TrameGenericPanel.js', { prechargerDonneesTrameGenerique: async () => ({ champsMap: {} }), mettreAJourCacheChamp() {} }],
    ['DurableChampGenerique.js', { DurableChampGenerique: inert('Champ') }],
    ['GenericFields.js', { getNumericConfig: () => ({ step: 1, min: -60, max: 150 }) }],
    ['PhotoButton.js', { PhotoButton: inert('Photo') }],
    ['useListScrollMemory.js', { useListScrollMemory: () => ({ listRef: { current: null }, onScroll() {} }) }],
    ['VisitKit.js', { ...Object.fromEntries(['ActionMenu','BottomSheet','ChoiceField','SectionCard','SmallButton','TileRow','ValueTile'].map(name => [name, inert(name)])), useSectionsOuvertes: () => sections }],
    ['ExtraMeasurementCard.js', { ChampMesureTile: inert('Measurement'), nombreMesure: v => v == null ? null : Number(v), versAffichage: v => String(v ?? ''), versStockage: v => String(v ?? '') }],
    ['fieldFeedback.js', { feedback() {} }],
    ['visitPreviousSnapshot.js', { getPreviousVisitSnapshot: () => null, prewarmPreviousVisitSnapshot: async () => null }],
    ['useVisitEcsPresence.js', { useVisitEcsPresence: () => true }],
  ]);
  const modules = new Map();
  function load(file) {
    if (mocks.has(file)) return mocks.get(file);
    if (modules.has(file)) return modules.get(file).exports;
    const text = source(file), key = `${file}\0${text}`;
    if (!compiled.has(key)) compiled.set(key, babel.transformSync(text, {
      filename: file, babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code);
    const module = { exports: {} }; modules.set(file, module);
    const localRequire = name => {
      const target = name.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(file), name)) : name;
      assert.ok(name.startsWith('.') || mocks.has(name), `Unexpected network/native dependency: ${name}`);
      return load(target);
    };
    new Function('require','module','exports','setTimeout','clearTimeout','console',compiled.get(key))(
      localRequire,module,module.exports,(fn) => { const id = ++sequence; timers.set(id, fn); return id; }, id => timers.delete(id),runtime.console);
    return module.exports;
  }
  const autosave = load('durableAutosave.js');
  const programming = load('networkProgrammingDb.js');
  const model = load('networkProgramming.js');
  const getNetwork = id => db.getFirstAsync('SELECT * FROM reseaux WHERE id=?', [id]);
  async function editor(id = 'n1') {
    const screen = runtime.mount(load('NetworkProgrammingEditor.js').NetworkProgrammingEditor,
      { reseau: await getNetwork(id), onSaved: () => state.saved++ });
    await runtime.settle();
    return screen;
  }
  async function panel() {
    const screen = runtime.mount(load('OptimizedRegulationPanel.js').OptimizedRegulationPanel,
      { visiteId: 'v', onSaved: () => state.saved++ });
    await runtime.settle();
    return screen;
  }
  async function flush() { await autosave.flushVisitAutosavesStrict('v'); await runtime.settle(); }
  async function stored(id = 'n1') { return programming.getNetworkProgramming(id); }
  function field(screen, label) {
    const found = nodes(screen.tree, node => node.type === 'TextInput' && node.props.accessibilityLabel === label);
    assert.equal(found.length, 1, `Expected one input ${label}`);
    return found[0];
  }
  async function close() {
    state.beforeWrite = null; state.beforeRead = null;
    runtime.close();
    try { await autosave.flushVisitAutosavesStrict(); } catch {}
    timers.clear(); sqlite.close(); fs.rmSync(directory, { recursive: true, force: true });
  }
  return { runtime, state, db, repo, model, load, programming, autosave, writes, editor, panel, field, flush, stored,
    async restart() { sqlite.close(); sqlite = new DatabaseSync(filename); sqlite.exec('PRAGMA foreign_keys=ON'); },
    async integrity() { assert.deepEqual(await db.getAllAsync('PRAGMA foreign_key_check'), []); }, close };
}
async function withFixture(run) { const f = await fixture(); try { await run(f); await f.integrity(); } finally { await f.close(); } }
async function openCurve(f, screen) { await f.runtime.press(button(screen.tree, 'Afficher ou masquer la courbe multipoints')); }
async function openWeek(f, screen) { await f.runtime.press(button(screen.tree, 'Afficher ou masquer le programme hebdomadaire')); }

test('rapid point additions and two temperature edits in one render remain independent', () => withFixture(async f => {
  const screen = await f.editor();
  assert.equal(f.writes.length, 0, 'opening must not write defaults');
  await openCurve(f, screen);
  const add = button(screen.tree, '+ Ajouter un point');
  add.props.onPress(); add.props.onPress();
  await f.runtime.settle();
  assert.equal(nodes(screen.tree, n => n.type === 'TextInput').length, 4, 'both quick additions must survive');
  f.field(screen, 'Température extérieure point 1').props.onChangeText('-7,5');
  f.field(screen, 'Température départ point 1').props.onChangeText('72,5');
  f.field(screen, 'Température extérieure point 2').props.onChangeText('12');
  f.field(screen, 'Température départ point 2').props.onChangeText('40');
  await f.flush();
  assert.deepEqual((await f.stored()).points, [{ ext: '-7,5', dep: '72,5' }, { ext: '12', dep: '40' }]);
  assert.ok(f.state.saved > 0);
}));

test('weekly ranges keep each edit and each day when inputs arrive before rerender', () => withFixture(async f => {
  const screen = await f.editor(); await openWeek(f, screen);
  const additions = nodes(screen.tree, n => n.type === 'TouchableOpacity' && n.props.onPress && n.props.accessibilityLabel === '+ Ajouter une plage');
  assert.equal(additions.length, 7);
  additions[0].props.onPress(); additions[1].props.onPress();
  await f.runtime.settle();
  f.field(screen, 'Début plage Lun').props.onChangeText('05:30');
  f.field(screen, 'Fin plage Lun').props.onChangeText('10:45');
  f.field(screen, 'Consigne confort Lun').props.onChangeText('21,5');
  f.field(screen, 'Consigne réduite Lun').props.onChangeText('17');
  f.field(screen, 'Début plage Mar').props.onChangeText('08:15');
  await f.flush();
  const schedule = (await f.stored()).schedule;
  assert.deepEqual(schedule.days.Lun, [{ start: '05:30', end: '10:45', comfort: '21,5', reduced: '17' }]);
  assert.equal(schedule.days.Mar[0].start, '08:15');
  assert.equal(f.model.validateWeeklySchedule(schedule).days.Lun.length, 1);
}));

test('unmount and immediate reopen await the detached SQLite save', () => withFixture(async f => {
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', [{ ext: '-7', dep: '70' }]);
  const screen = await f.editor();
  const hold = deferred(), started = deferred();
  f.state.beforeWrite = async sql => { if (sql.includes('INSERT INTO attributs_libres')) { started.resolve(); await hold.promise; } };
  f.field(screen, 'Température départ point 1').props.onChangeText('78');
  f.runtime.unmount(screen);
  await started.promise;
  const reopened = await f.editor();
  assert.equal(nodes(reopened.tree, n => n.type === 'TextInput').length, 0, 'stale persisted values must not become editable');
  hold.resolve(); f.state.beforeWrite = null;
  await f.flush();
  assert.equal(f.field(reopened, 'Température départ point 1').props.value, '78');
  assert.equal((await f.stored()).points[0].dep, '78');
}));

test('explicit empty curve and empty all-days selection survive a database restart', () => withFixture(async f => {
  await f.db.runAsync("UPDATE reseaux SET t_ext_c='-7\n12',t_dep_c='70\n40' WHERE id='n1'");
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', []);
  const schedule = f.model.emptyWeeklySchedule(); schedule.allDays = true;
  await f.programming.saveNetworkProgrammingDraft('n1', 'schedule', schedule);
  await f.restart();
  const value = await f.stored();
  assert.equal(value.hasPoints, true, 'explicit clearing must differ from never having edited the curve');
  assert.equal(value.hasSchedule, true);
  assert.equal(value.schedule.allDays, true);
  const screen = await f.editor(); await openCurve(f, screen);
  assert.equal(nodes(screen.tree, n => n.type === 'TextInput').length, 0, 'legacy points must not resurrect after explicit clear');
}));

test('partial drafts persist but validation never silently removes or rewrites them', () => withFixture(async f => {
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', [{ ext: '-', dep: '6,' }]);
  const screen = await f.editor();
  await f.runtime.press(button(screen.tree, 'Vérifier la courbe'));
  assert.ok(f.runtime.alerts.some(a => a[0] === 'Courbe à compléter'));
  assert.deepEqual((await f.stored()).points, [{ ext: '-', dep: '6,' }]);
  f.runtime.unmount(screen); await f.flush(); await f.restart();
  const reopened = await f.editor();
  assert.equal(f.field(reopened, 'Température extérieure point 1').props.value, '-');
  assert.equal(f.field(reopened, 'Température départ point 1').props.value, '6,');
}));

test('two networks and the prior visit retain their own curve and schedule', () => withFixture(async f => {
  await f.programming.saveNetworkProgrammingDraft('old', 'points', [{ ext: '4', dep: '60' }]);
  const first = await f.editor('n1'), second = await f.editor('n2');
  await openCurve(f, first); await openCurve(f, second);
  await f.runtime.press(button(first.tree, '+ Ajouter un point'));
  await f.runtime.press(button(second.tree, '+ Ajouter un point'));
  f.field(first, 'Température extérieure point 1').props.onChangeText('-9');
  f.field(first, 'Température départ point 1').props.onChangeText('75');
  f.field(second, 'Température extérieure point 1').props.onChangeText('3');
  f.field(second, 'Température départ point 1').props.onChangeText('35');
  await f.flush();
  assert.deepEqual((await f.stored('n1')).points, [{ ext: '-9', dep: '75' }]);
  assert.deepEqual((await f.stored('n2')).points, [{ ext: '3', dep: '35' }]);
  assert.deepEqual((await f.stored('old')).points, [{ ext: '4', dep: '60' }]);
}));

test('a saved network column stays current in state and cache after adding/removing a neighbor', () => withFixture(async f => {
  const screen = await f.panel();
  const row = () => screen.tree.props.data.find(item => item.id === 'n1');
  const props = () => screen.tree.props.renderItem({ item: row() }).props;
  await f.repo.upsertReseauChamp('n1', 't_dep_c', '77,5');
  props().onPatch('n1', 't_dep_c', '77,5');
  await f.runtime.settle();
  assert.equal(row().t_dep_c, '77,5', 'the parent must not keep stale props after a committed save');
  const add = nodes(screen.tree.props.ListFooterComponent, n => n.type === 'TouchableOpacity' && n.props.onPress)[0];
  await f.runtime.press(add);
  await props().onRemove('n2'); await f.runtime.settle();
  assert.equal(row().t_dep_c, '77,5');
  const cached = await f.load('OptimizedRegulationPanel.js').prechargerRegulation('v');
  assert.equal(cached.reseaux.find(r => r.id === 'n1').t_dep_c, '77,5');
  assert.equal(cached.reseaux.length, 2);
  f.runtime.unmount(screen); await f.flush();
  const reopened = await f.panel();
  assert.equal(reopened.tree.props.data.find(r => r.id === 'n1').t_dep_c, '77,5');
}));

test('duplication waits for drafts and a rejected write blocks it without changing either network', () => withFixture(async f => {
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', [{ ext: '-8', dep: '72' }]);
  const screen = await f.panel(), draft = await f.editor();
  const props = screen.tree.props.renderItem({ item: screen.tree.props.data[0] }).props;
  const before = await f.repo.listerReseaux('v');
  f.field(draft, 'Température départ point 1').props.onChangeText('79');
  f.state.beforeWrite = async sql => { if (sql.includes('INSERT INTO attributs_libres')) throw new Error('Disque indisponible'); };
  await props.onDuplicate('n1'); await f.runtime.settle();
  assert.deepEqual(await f.repo.listerReseaux('v'), before, 'failed writes must never produce an incomplete copy');
  assert.ok(f.runtime.alerts.some(a => a[0] === 'Duplication impossible' && /Disque indisponible/.test(a[1])));
  assert.equal(f.field(draft, 'Température départ point 1').props.value, '79', 'the failed draft remains editable');
  f.state.beforeWrite = null;
  await props.onDuplicate('n1'); await f.runtime.settle();
  const duplicate = (await f.repo.listerReseaux('v')).find(r => !before.some(old => old.id === r.id));
  assert.ok(duplicate, 'retry creates one network');
  assert.deepEqual((await f.stored(duplicate.id)).points, [{ ext: '-8', dep: '79' }]);
  assert.deepEqual((await f.stored('n1')).points, [{ ext: '-8', dep: '79' }]);
  assert.deepEqual(await f.db.getFirstAsync("SELECT * FROM reseaux WHERE id='n2'"), before.find(r => r.id === 'n2'));
}));

test('unreadable saved programming cannot become an editable blank form', () => withFixture(async f => {
  await f.db.runAsync("INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur,type_valeur) VALUES('corrupt','reseau','n1',?,'{broken','json')", [f.model.NETWORK_POINTS_KEY]);
  const screen = await f.editor();
  assert.equal(nodes(screen.tree, n => n.type === 'TextInput').length, 0);
  assert.equal((await f.db.getFirstAsync("SELECT valeur FROM attributs_libres WHERE id='corrupt'")).valeur, '{broken');
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', [{ ext: '2', dep: '55' }]);
  await f.runtime.press(button(screen.tree, 'Réessayer le chargement'));
  assert.equal(f.field(screen, 'Température départ point 1').props.value, '55');
}));

test('blur saves without waiting for the debounce and reports a storage failure', () => withFixture(async f => {
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', [{ ext: '3', dep: '54' }]);
  const screen = await f.editor();
  f.field(screen, 'Température départ point 1').props.onChangeText('56');
  f.field(screen, 'Température départ point 1').props.onBlur();
  await f.runtime.settle();
  assert.equal((await f.stored()).points[0].dep, '56');
  f.field(screen, 'Température départ point 1').props.onChangeText('58');
  f.state.beforeWrite = async sql => { if (sql.includes('INSERT INTO attributs_libres')) throw new Error('Stockage plein'); };
  f.field(screen, 'Température départ point 1').props.onBlur();
  await f.runtime.settle();
  assert.ok(f.runtime.alerts.some(a => a[0] === 'Courbe non enregistrée' && /Stockage plein/.test(a[1])));
  assert.equal((await f.stored()).points[0].dep, '56');
  assert.equal(f.field(screen, 'Température départ point 1').props.value, '58');
  f.state.beforeWrite = null; await f.flush();
  assert.equal((await f.stored()).points[0].dep, '58');
}));

test('collapsing a network keeps the editor open when a draft cannot be saved', () => withFixture(async f => {
  await f.programming.saveNetworkProgrammingDraft('n1', 'points', [{ ext: '3', dep: '54' }]);
  const panel = await f.panel(), draft = await f.editor();
  const element = panel.tree.props.renderItem({ item: panel.tree.props.data[0] });
  let toggles = 0;
  const card = f.runtime.mount(element.type, { ...element.props, open: true, onToggle: () => toggles++ });
  await f.runtime.settle();
  f.field(draft, 'Température départ point 1').props.onChangeText('59');
  f.state.beforeWrite = async sql => { if (sql.includes('INSERT INTO attributs_libres')) throw new Error('Stockage plein'); };
  await card.tree.props.onToggle(); await f.runtime.settle();
  assert.equal(toggles, 0);
  assert.ok(f.runtime.alerts.some(a => a[0] === 'Saisie non enregistrée'));
  f.state.beforeWrite = null;
  await card.tree.props.onToggle(); await f.runtime.settle();
  assert.equal(toggles, 1);
  assert.equal((await f.stored()).points[0].dep, '59');
}));

(async () => {
  ({ createHookRuntime, nodes, button } = await import('../../tests/helpers/localNavigationHarness.mjs'));
  for (const entry of tests) {
    await entry.run();
    console.log(`PASS ${entry.label}`);
  }
  console.log(`Regulation persistence: ${tests.length} production UI/SQLite scenarios passed (native rendering not simulated).`);
})().catch(error => { console.error(error); process.exitCode = 1; });
