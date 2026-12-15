/**
 * Executes the authored JSX handlers and React hook/effect bodies without an
 * Android runtime. Native views are inert elements; database/navigation/import
 * code is real. SQLite uses the repository migrations, with independent triggers
 * recording every committed change to visites. No network request is performed.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const require = createRequire(import.meta.url);
const babel = require('@babel/core');
const parser = require('@babel/parser');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const compiled = new Map();
const screenFiles = new Set(['SiteLocalsScreen.js', 'SiteVisitesScreen.js', 'MetraDirectoryScreen.js', 'QuickVisitSheet.js']);
export function sourceOf(file) {
  // Optional red/green comparison, without editing a production checkout.
  const revision = process.env.METRA_NAVIGATION_SOURCE_REVISION;
  return revision && screenFiles.has(file)
    ? execFileSync('git', ['show', `${revision}:${file}`], { cwd: root, encoding: 'utf8' })
    : readFileSync(path.join(root, file), 'utf8');
}
function compilation(file) {
  const source = sourceOf(file), key = `${file}\0${source}`;
  if (!compiled.has(key)) compiled.set(key, babel.transformSync(source, {
    filename: file, babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  }).code);
  return compiled.get(key);
}
function findNode(node, predicate) {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      const found = findNode(child, predicate);
      if (found) return found;
    }
  }
  return null;
}
export function sourceCallback(file, name, dependencies) {
  const source = sourceOf(file);
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'] });
  const declaration = findNode(ast, (n) => n.type === 'VariableDeclarator' && n.id?.name === name);
  assert.ok(declaration, `Actual callback ${file}:${name} must exist`);
  const node = declaration.init;
  const code = babel.transformSync(`(${source.slice(node.start, node.end)})`, {
    babelrc: false, configFile: false, plugins: ['@babel/plugin-transform-react-jsx'],
  }).code;
  return new Function(...Object.keys(dependencies), `return ${code}`)(...Object.values(dependencies));
}
export function directoryLocalPress(dependencies) {
  const source = sourceOf('MetraDirectoryScreen.js');
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'] });
  const list = findNode(ast, (n) => n.type === 'JSXElement' && n.openingElement?.name?.name === 'FlatList' &&
    n.openingElement.attributes.some((a) => a.name?.name === 'data' && a.value?.expression?.name === 'locals'));
  assert.ok(list, 'The actual directory local list must exist');
  const onPress = findNode(list, (n) => n.type === 'JSXAttribute' && n.name?.name === 'onPress');
  assert.ok(onPress?.value?.expression, 'The local row must expose its actual press handler');
  const node = onPress.value.expression;
  return new Function(...Object.keys(dependencies), `return (${source.slice(node.start, node.end)});`)(...Object.values(dependencies));
}

export function createHookRuntime() {
  const instances = new Set(), tasks = [], alerts = [], warnings = [];
  let current = null, cursor = 0;
  const equal = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const element = (type, props, ...children) => ({ type, props: { ...(props || {}), children } });
  const nextSlot = () => {
    assert.ok(current, 'Hooks must execute while rendering a mounted component');
    const owner = current, index = cursor++;
    return { owner, index, value: owner.slots[index] };
  };
  const react = {
    createElement: element, memo: (fn) => fn,
    useState(initial) {
      const { owner, index, value } = nextSlot();
      if (!value) owner.slots[index] = { state: typeof initial === 'function' ? initial() : initial };
      return [owner.slots[index].state, (next) => {
        if (!owner.mounted) return;
        const before = owner.slots[index].state;
        const after = typeof next === 'function' ? next(before) : next;
        if (!Object.is(before, after)) { owner.slots[index].state = after; owner.dirty = true; }
      }];
    },
    useRef(initial) {
      const { owner, index, value } = nextSlot();
      if (!value) owner.slots[index] = { current: initial };
      return owner.slots[index];
    },
    useMemo(fn, deps) {
      const { owner, index, value } = nextSlot();
      if (!value || !equal(value.deps, deps)) owner.slots[index] = { deps, memo: fn() };
      return owner.slots[index].memo;
    },
    useCallback(fn, deps) { return react.useMemo(() => fn, deps); },
    useEffect(fn, deps) {
      const { owner, index, value } = nextSlot();
      if (!value || !equal(value.deps, deps)) {
        owner.effects.push({ fn, previous: value, index });
        owner.slots[index] = { deps, cleanup: value?.cleanup };
      }
    },
  };
  function schedule(fn) {
    const task = { fn, cancelled: false };
    tasks.push(task);
    return task;
  }
  const native = Object.fromEntries(['View', 'Text', 'FlatList', 'TouchableOpacity', 'Modal', 'TextInput',
    'ScrollView', 'KeyboardAvoidingView'].map((name) => [name, name]));
  Object.assign(native, {
    Alert: { alert: (...args) => alerts.push(args) },
    Keyboard: { dismiss() {} }, Platform: { OS: 'android' },
    Linking: { openURL: async () => {} }, StyleSheet: { create: (styles) => styles },
    AppState: { addEventListener: () => ({ remove() {} }) },
    InteractionManager: { runAfterInteractions(fn) { const task = schedule(fn); return { cancel() { task.cancelled = true; } }; } },
  });
  function render(instance) {
    current = instance; cursor = 0; instance.dirty = false;
    try { instance.tree = instance.component(instance.props); }
    finally { current = null; }
  }
  function mount(component, props) {
    const instance = { component, props, slots: [], effects: [], dirty: true, mounted: true, tree: null };
    instances.add(instance);
    return instance;
  }
  function unmount(instance) {
    instance.mounted = false;
    for (const slot of instance.slots) slot?.cleanup?.();
    instances.delete(instance);
  }
  async function settle() {
    let idle = 0;
    for (let turn = 0; turn < 120; turn++) {
      let work = false;
      for (const instance of instances) {
        if (instance.dirty) { render(instance); work = true; }
        for (const effect of instance.effects.splice(0)) {
          effect.previous?.cleanup?.();
          instance.slots[effect.index].cleanup = effect.fn();
          work = true;
        }
      }
      for (const task of tasks.splice(0)) { if (!task.cancelled) { await task.fn(); work = true; } }
      // Real SQLite's asynchronous wrapper resolves through actual microtasks.
      // setImmediate drains continuations before testing whether effects settled.
      await new Promise((resolve) => setImmediate(resolve));
      if ([...instances].some((instance) => instance.dirty || instance.effects.length) || tasks.length) work = true;
      idle = work ? 0 : idle + 1;
      if (idle >= 2) return;
    }
    assert.fail('Navigation did not settle: an effect or render loop is still running');
  }
  async function press(node, parent = null) {
    assert.ok(node?.props?.onPress, 'The rendered target must have an onPress handler');
    assert.ok(!node.props.disabled, 'The rendered action must be enabled');
    let stopped = false;
    const event = { stopPropagation() { stopped = true; } };
    node.props.onPressIn?.(event);
    await node.props.onPress(event);
    if (parent && !stopped) await parent.props.onPress(event);
    await settle();
    return { stopped };
  }
  return { react, native, alerts, warnings, mount, unmount, settle, press,
    update(instance, props) { instance.props = { ...instance.props, ...props }; instance.dirty = true; },
    setTimeout: schedule, clearTimeout: (task) => { if (task) task.cancelled = true; },
    console: { warn: (...args) => warnings.push(args), log() {}, error: (...args) => warnings.push(args) },
    close() { for (const instance of [...instances]) unmount(instance); tasks.length = 0; },
  };
}

export function nodes(tree, predicate = () => true, result = []) {
  if (!tree || typeof tree !== 'object') return result;
  if (Array.isArray(tree)) { tree.forEach((v) => nodes(v, predicate, result)); return result; }
  if (tree.type === 'Modal' && !tree.props.visible) return result;
  if (typeof tree.type === 'function') return nodes(tree.type(tree.props), predicate, result);
  if (predicate(tree)) result.push(tree);
  if (tree.type === 'FlatList') {
    nodes(tree.props.ListHeaderComponent, predicate, result);
    const rows = tree.props.data || [];
    rows.forEach((item, index) => nodes(tree.props.renderItem({ item, index }), predicate, result));
    if (!rows.length) nodes(tree.props.ListEmptyComponent, predicate, result);
  }
  nodes(tree.props.children, predicate, result);
  return result;
}
export function textOf(tree) {
  if (tree == null || tree === false) return '';
  if (Array.isArray(tree)) return tree.map(textOf).filter(Boolean).join(' ');
  if (typeof tree !== 'object') return String(tree);
  return textOf(tree.props?.children);
}
export function button(tree, label) {
  const found = nodes(tree, (n) => n.type === 'TouchableOpacity' && n.props.onPress &&
    (n.props.accessibilityLabel === label || textOf(n).trim() === label));
  assert.equal(found.length, 1, `Expected one rendered button « ${label} », found ${found.length}`);
  return found[0];
}
export function localCard(tree, name) {
  const found = nodes(tree, (n) => n.type === 'TouchableOpacity' && n.props.onPressIn &&
    nodes(n, (child) => child.type === 'Text' && textOf(child).trim() === name).length > 0);
  assert.equal(found.length, 1, `Expected one rendered local card « ${name} »`);
  return found[0];
}

export async function navigationFixture() {
  const runtime = createHookRuntime();
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  const migrationDir = path.join(root, 'database/migrations');
  for (const file of readdirSync(migrationDir).filter((name) => /^\d+_.*\.js$/.test(name)).sort()) {
    const sql = readFileSync(path.join(migrationDir, file), 'utf8').match(/sql:\s*`([\s\S]*?)`/);
    if (sql) sqlite.exec(sql[1]);
  }
  const visitSql = [];
  const record = (sql, params = []) => {
    if (/\b(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|UPDATE|DELETE\s+FROM)\s+["`]?visites\b/i.test(sql)) {
      visitSql.push({ sql: String(sql).trim(), params });
    }
  };
  const db = {
    getAllAsync: async (sql, params = []) => sqlite.prepare(sql).all(...params),
    getFirstAsync: async (sql, params = []) => sqlite.prepare(sql).get(...params) || null,
    runAsync: async (sql, params = []) => { record(sql, params); return sqlite.prepare(sql).run(...params); },
    execAsync: async (sql) => { record(sql); sqlite.exec(sql); },
    withTransactionAsync: async (fn) => {
      sqlite.exec('BEGIN');
      try { const result = await fn(); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  const trames = ['icpe_v1', 'vmc', 'pre_allumage', 'remar_v1'].map((id) => ({ id, nom: id, ui: { panels: {}, labels: {} } }));
  const trameRegistry = {
    DEFAULT_TRAME_ID: 'icpe_v1', obtenirTrame: (id) => trames.find((t) => t.id === id) || trames[0],
    listerTramesDisponibles: () => trames,
    tramePourNouvelleVisite: (id) => trames.find((t) => t.id === id) || trames[0],
  };
  let ids = 0;
  const createId = () => `navigation-${++ids}`;
  const noop = () => {}, asyncNoop = async () => {}, stubView = () => null;
  const styles = new Proxy({}, { get: () => ({}) });
  const listeners = new Map(), navigationEvents = [];
  const navigation = {
    navigate: (name, params) => navigationEvents.push({ name, params }),
    addListener(event, fn) { const entries = listeners.get(event) || new Set(); entries.add(fn); listeners.set(event, entries); return () => entries.delete(fn); },
    emit(event) { for (const fn of [...(listeners.get(event) || [])]) fn(); },
  };
  const mocks = new Map([
    ['react', runtime.react], ['react-native', runtime.native],
    ['expo-linear-gradient', { LinearGradient: 'LinearGradient' }],
    ['react-native-safe-area-context', { useSafeAreaInsets: () => ({ bottom: 0 }) }],
    ['styles.js', { styles, COLORS: { orange: '#F26426', orangeDark: '#D9531A', ink: '#16150F' }, FONTS: {} }],
    ['database/index.js', { openAppDatabase: async () => db }], ['database/ids.js', { createId }],
    ['trameRegistry.js', trameRegistry],
    ['apiVisitPreparationDb.js', { mapRemoteTrameToLocal: (remote) => remote?.id ? 'icpe_v1' : null, importApiReferenceForVisit: asyncNoop }],
    ['apiLatestVisitFieldEnrichmentDb.js', { enrichLatestImportedVisitFields: async () => ({}) }],
    ['remarSymfonyMultilineImport.js', { importerRemarSymfonyMultiligne: async () => 0 }],
    ['siteOrganizationDb.js', { listerAppartenancesClient: async () => [] }],
    ['tourneeDb.js', { ajouterCiblesTournee: asyncNoop, retirerCiblesTournee: asyncNoop, listerTourneeSite: async () => [] }],
    ['IntranetVisitSync.js', { IntranetVisitSyncControl: stubView, apercuSynchronisationHierarchie: asyncNoop, synchroniserHierarchieIntranet: asyncNoop, hierarchySyncMessage: () => '' }],
    ['intranetVisitOutboxDb.js', { readVisitSyncState: async () => ({ row: null, canRestore: false }), restaurerDerniereSynchronisationVisite: async () => { throw new Error('Navigation must not restore a visit'); } }],
    ['durableAutosave.js', { flushVisitAutosavesStrict: asyncNoop }],
    ['visitEditorCache.js', { invalidateVisitEditorCaches: noop }],
    ['intranetSyncPreview.js', { messageApercuSynchronisation: () => '' }],
    ['IntranetStructureUi.js', { IntranetSiteCreationModal: stubView }],
    ['MetraSpinner.js', { MetraSpinner: stubView }], ['Skeleton.js', { SkeletonList: stubView }],
    ['MetraCvcIcons.js', { CvcIcon: stubView }], ['ButtonGlow.js', { ButtonGlow: stubView }],
    ['EmptyState.js', { EmptyIcon: stubView }], ['premiumChrome.js', { IconOrb: ({ children }) => children }],
    ['PhotoReferenceAccess.js', { PhotoReferenceAccess: stubView }], ['SiteOverviewPanel.js', { SiteOverviewPanel: stubView }],
    ['remarVisitSelection.js', { preferredRemarCompleteId: () => null }],
    ['siteBulkDb.js', { modifierSiteRapide: asyncNoop }], ['batchExcel.js', { exporterVisitesExcelEnLot: asyncNoop }],
    ['intranetStructureDb.js', { getCachedStructureReferential: async () => ({ trames: [{ id: '1', nom: 'ICPE' }] }), syncStructureReferential: asyncNoop }],
    ['visitRuntimeCache.js', { forgetVisitRuntime: noop, markVisitHot: noop, markVisitWarm: noop }],
    ['visitPrewarm.js', { prewarmVisit: async (id) => db.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]) }],
    ['metraStorage.js', { dossierVisiteMetra: asyncNoop, obtenirRacineMetra: async () => null }],
    ['intranetSelectedTrame.js', { prepareIntranetSelectedTrame: async () => ({ different: false }) }],
    ['latestVisitPhotosDb.js', { pinPhotoReferencesForVisit: asyncNoop }],
    ['visitPrefillDb.js', { preremplirVisiteDepuisContexte: asyncNoop, initialiserHeureNouvelleVisite: asyncNoop }],
    ['NavigationHelp.js', { NavigationHelp: stubView }],
    ['visitLatestSnapshotDb.js', { copyLatestSameTrameVisit: async () => ({}), restorePreAllumageSnapshot: asyncNoop }],
    ['preAllumageSiteBootstrap.js', { assurerStructureSitePreAllumage: asyncNoop }],
    ['preAllumageModularDb.js', { chargerPreAllumageModulaire: asyncNoop }],
    ['remarDynamicDb.js', { figerItemsRemarPourVisite: asyncNoop }],
    ['entityManagementDb.js', { supprimerVisiteComplete: async (id) => db.runAsync('DELETE FROM visites WHERE id=?', [id]) }],
  ]);
  const modules = new Map();
  function load(file) {
    if (mocks.has(file)) return mocks.get(file);
    if (modules.has(file)) return modules.get(file).exports;
    const module = { exports: {} }; modules.set(file, module);
    const localRequire = (specifier) => {
      const target = specifier.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)) : specifier;
      assert.ok(specifier.startsWith('.') || mocks.has(target), `Unexpected external dependency ${target}`);
      return load(target);
    };
    // UI timers are controlled so after-interaction work is never skipped.
    // Transaction queue timers retain native timing and are cleared normally.
    const timer = screenFiles.has(file) || file === 'navigationMemory.js' ? runtime.setTimeout : setTimeout;
    const clear = screenFiles.has(file) || file === 'navigationMemory.js' ? runtime.clearTimeout : clearTimeout;
    new Function('require', 'module', 'exports', 'setTimeout', 'clearTimeout', 'console', compilation(file))(
      localRequire, module, module.exports, timer, clear, runtime.console);
    return module.exports;
  }
  // Execute the actual read functions from the large database facade, without
  // loading Expo or its unrelated native initialization.
  const dbSource = sourceOf('db.js');
  const dbAst = parser.parse(dbSource, { sourceType: 'module' });
  const readNames = ['listerSitesClient', 'listerVisitesLocal', 'listerVisitesSite', 'getVisite'];
  const readCode = readNames.map((name) => {
    const node = findNode(dbAst, (n) => n.type === 'FunctionDeclaration' && n.id?.name === name);
    assert.ok(node, `Database read ${name} exists`);
    return dbSource.slice(node.start, node.end);
  }).join('\n');
  const getDb = async () => db;
  const facade = new Function('getDb', `${readCode}\nreturn {${readNames.join(',')}};`)(getDb);
  mocks.set('db.js', { getDb, uuidv4: createId, ...facade });
  load('database/transactionQueue.js').installerFileTransactions(db);

  sqlite.exec(`INSERT INTO clients(id,nom) VALUES('client','Client test');
    INSERT INTO sites(id,client_id,nom_site) VALUES('site','client','Site test');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES
      ('metra-local','site','chaufferie','Local METRA'),('linked-local','site','chaufferie','Local Intranet');
    INSERT INTO visites(id,site_id,installation_id,date_visite,statut,trame_id) VALUES
      ('existing-metra','site','metra-local','2025-01-01','terminee','vmc'),
      ('existing-linked','site','linked-local','2025-01-01','terminee','icpe_v1');
    INSERT INTO api_client_links(remote_client_id,local_client_id,nom,autorise,payload_json) VALUES('12','client','Client test',1,'{}');
    INSERT INTO api_site_links(remote_site_id,remote_client_id,local_site_id,nom,payload_json) VALUES('45','12','site','Site test','{}');
    INSERT INTO api_client_site_links(remote_client_id,remote_site_id,local_site_id) VALUES('12','45','site');`);
  for (const [remoteId, installationId, label] of [['991', 'linked-local', 'Local Intranet'], ['992', null, 'Local distant']]) {
    const reference = { site: { id: '45' }, local: { id: remoteId, designation: label },
      trame: { id: '1', nom: 'ICPE', categories: [] },
      derniereVisite: { id: `historic-${remoteId}`, date: '2025-11-10', statut: 'Terminée' }, remarques: [] };
    sqlite.prepare(`INSERT INTO api_local_links(remote_local_id,remote_site_id,local_installation_id,designation,
      remote_trame_id,remote_trame_nom,reference_json) VALUES(?,'45',?,?,'1','ICPE',?)`)
      .run(remoteId, installationId, label, JSON.stringify(reference));
  }
  sqlite.exec(`CREATE TEMP TABLE navigation_visit_audit(operation TEXT,id TEXT);
    CREATE TEMP TRIGGER navigation_visit_insert AFTER INSERT ON visites BEGIN INSERT INTO navigation_visit_audit VALUES('INSERT',NEW.id); END;
    CREATE TEMP TRIGGER navigation_visit_update AFTER UPDATE ON visites BEGIN INSERT INTO navigation_visit_audit VALUES('UPDATE',NEW.id); END;
    CREATE TEMP TRIGGER navigation_visit_delete AFTER DELETE ON visites BEGIN INSERT INTO navigation_visit_audit VALUES('DELETE',OLD.id); END;`);
  const originalVisits = sqlite.prepare('SELECT * FROM visites ORDER BY id').all();
  function assertNoVisitMutation(message) {
    assert.deepEqual(visitSql, [], `${message}: executed SQL statements touching visites`);
    assert.deepEqual(sqlite.prepare('SELECT * FROM navigation_visit_audit').all(), [], `${message}: committed SQLite changes`);
    assert.deepEqual(sqlite.prepare('SELECT * FROM visites ORDER BY id').all(), originalVisits, `${message}: existing visit rows remain identical`);
    assert.deepEqual(runtime.alerts, [], `${message}: no hidden runtime error or unexpected alert`);
    assert.deepEqual(runtime.warnings, [], `${message}: no swallowed asynchronous error`);
  }
  function mountLocals() {
    return runtime.mount(load('SiteLocalsScreen.js').SiteLocalsScreen,
      { route: { params: { siteId: 'site', nomSite: 'Site test', clientId: 'client', nomClient: 'Client test' } }, navigation });
  }
  function mountLastVisits() {
    const destination = navigationEvents.at(-1);
    assert.equal(destination?.name, 'SiteVisites', 'the actual click opens the selected local history');
    return runtime.mount(load('SiteVisitesScreen.js').SiteVisitesScreen, { route: { params: destination.params }, navigation });
  }
  return { runtime, sqlite, db, load, mocks, navigation, navigationEvents, visitSql, assertNoVisitMutation,
    mountLocals, mountLastVisits,
    close() { runtime.close(); sqlite.close(); },
  };
}
