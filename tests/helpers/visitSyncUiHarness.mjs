/** Actual UI, autosave and selection modules; controlled transport and clock. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHookRuntime, nodes } from './localNavigationHarness.mjs';

const require = createRequire(import.meta.url);
const babel = require('@babel/core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const compiled = new Map();
export const completePhotos = () => ({ total: 0, queued: 0, unscheduled: 0, pending: 0, sending: 0, synced: 0, failed: 0 });
export const syncedState = (id = 'v', patch = {}) => ({
  row: { visite_id: id, envoi_id: `ack-${id}`, remote_visit_id: `remote-${id}`, status: 'synced', remote_client_id: '12' },
  changedSinceSync: false, synchronized: true, photos: completePhotos(), canRestore: true,
  baselineEnvoiId: `ack-${id}`, baselineSyncedAt: '2026-12-09 10:00:00', ...patch,
});
export function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

export function syncUiFixture() {
  const runtime = createHookRuntime();
  let currentScope = null, clock = 0, sequence = 0;
  const timers = new Map(), states = new Map(), events = [], visitListeners = new Set(), photoListeners = new Set();
  const handlers = {}, modules = new Map();
  const clone = value => structuredClone(value);
  const getState = id => states.get(String(id)) || syncedState(String(id));
  const setState = (id, value) => states.set(String(id), clone(value));
  runtime.react.createContext = value => ({ value, Provider: 'ScopeProvider' });
  runtime.react.useContext = context => currentScope ?? context.value;
  const timer = (fn, delay = 0) => { const id = ++sequence; timers.set(id, { fn, due: clock + Number(delay) }); return id; };
  const cancel = id => timers.delete(id);
  const native = { ...runtime.native, Share: { share: async () => ({}) } };
  const noop = () => {}, asyncNoop = async () => {}, view = () => null;
  const on = (set, fn) => { set.add(fn); return () => set.delete(fn); };
  const notifyVisit = () => { for (const fn of [...visitListeners]) fn(); };
  const notifyPhotos = () => { for (const fn of [...photoListeners]) fn(); };
  const upload = {
    readVisitSyncState: async id => { events.push(['read', id]); return handlers.read ? handlers.read(id) : clone(getState(id)); },
    getVisitUploadState: async id => clone(getState(id).row),
    isSyncedVisitChangedLocally: async id => getState(id).changedSinceSync,
    subscribeVisitOutbox: fn => on(visitListeners, fn),
    queueModifiedVisitResend: async (id, envoiId) => {
      events.push(['resend', id, envoiId]);
      if (handlers.resend) return handlers.resend(id, envoiId);
      const state = getState(id);
      setState(id, { ...state, synchronized: false, row: { ...state.row, status: 'pending', envoi_id: `next-${id}` } });
      notifyVisit();
    },
    queueVisitUpload: async id => { events.push(['queue', id]); if (handlers.queue) return handlers.queue(id); return getState(id).row; },
    processVisitOutbox: async ({ visiteId }) => {
      events.push(['send', visiteId]);
      if (handlers.send) return handlers.send(visiteId);
      setState(visiteId, { ...getState(visiteId), row: { ...getState(visiteId).row, status: 'synced' }, changedSinceSync: false, synchronized: true });
      notifyVisit();
    },
    retryVisitUploadNow: async id => { events.push(['retry', id]); return upload.processVisitOutbox({ visiteId: id }); },
    discardTerminalVisitUpload: async () => true,
    finalizeVisitForUpload: async id => { events.push(['finalize', id]); },
  };
  const photos = {
    getVisitPhotoUploadSummary: async id => clone(getState(id).photos),
    subscribeVisitPhotoOutbox: fn => on(photoListeners, fn),
    syncVisitPhotosNow: async id => { events.push(['photos', id]); if (handlers.photos) return handlers.photos(id); },
    retryVisitPhotoUploadsNow: async id => { events.push(['retryPhotos', id]); if (handlers.retryPhotos) return handlers.retryPhotos(id); },
    queueMissingVisitPhotos: async id => { events.push(['queuePhotos', id]); },
    queueMissingSyncedVisitPhotos: asyncNoop, processVisitPhotoOutbox: asyncNoop,
  };
  const db = {
    getAllAsync: async () => [...states].map(([id, state], i) => ({
      id, site_id: 'site', installation_id: `local-${id}`, trame_id: 'icpe_v1', statut: 'terminee',
      envoi: state.row?.status, nom_site: 'Site', nom_local: id, date_visite: '2026-12-09', local_rowid: i,
    })),
    getFirstAsync: async (sql, params) => ({ id: params?.[0], site_id: 'site', installation_id: 'local', remote_client_id: '12' }),
  };
  const mocks = new Map([
    ['react', runtime.react], ['react-native', native],
    ['styles.js', { COLORS: { inkSoft: '#6B6B66', muted: '#6B6B66', orange: '#D9531A', ink: '#1A1A18' }, FONTS: {}, styles: {} }],
    ['MetraSpinner.js', { MetraSpinner: () => runtime.react.createElement('Spinner') }],
    ['MetraCvcIcons.js', { CvcIcon: props => runtime.react.createElement('Icon', props) }],
    ['intranetVisitOutboxDb.js', upload], ['intranetVisitPhotoOutboxDb.js', photos],
    ['intranetVisitBindingDb.js', { bindVisitToImportedClientTarget: asyncNoop, getVisitIntranetBindingOptions: asyncNoop, getVisitStructureCreationState: asyncNoop, pinVerifiedRemarTrameForUpload: asyncNoop, resolveFirstVisitRemoteTrame: noop }],
    ['apiVisitPreparationDb.js', { mapRemoteTrameToLocal: () => 'icpe_v1' }],
    ['remarRemoteTrameSelection.js', { chooseUniqueRemarRemoteTrame: noop }],
    ['symfonyApi.js', { syncClientPreparation: asyncNoop }],
    ['intranetStructureDb.js', { getCachedStructureReferential: asyncNoop, syncStructureReferential: asyncNoop, processStructureOutbox: asyncNoop, ensureHierarchyStructure: async () => ({ siteReady: true, ready: ['local'], blocked: [] }) }],
    ['db.js', { getDb: async () => db, listerPhotos: async id => handlers.listPhotos?.(id) || [] }],
    ['intranetTransferVolume.js', { formatTransferBytes: value => String(value) }],
    ['photoVariantCache.js', { getPhotoVariant: asyncNoop, preparePhotoVariants: asyncNoop }],
  ]);
  function load(file) {
    if (mocks.has(file)) return mocks.get(file);
    if (modules.has(file)) return modules.get(file).exports;
    if (!compiled.has(file)) compiled.set(file, babel.transformSync(readFileSync(path.join(root, file), 'utf8'), {
      filename: file, babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code);
    const module = { exports: {} }; modules.set(file, module);
    const localRequire = specifier => {
      const target = specifier.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)) : specifier;
      assert.ok(specifier.startsWith('.') || mocks.has(target), `Unexpected UI dependency ${target}`);
      return load(target);
    };
    new Function('require', 'module', 'exports', 'setTimeout', 'clearTimeout', 'console', compiled.get(file))(
      localRequire, module, module.exports, timer, cancel, runtime.console);
    return module.exports;
  }
  async function advance(ms = 100) {
    clock += ms;
    for (let turn = 0; turn < 30; turn++) {
      const due = [...timers].filter(([, task]) => task.due <= clock);
      if (!due.length) { await runtime.settle(); return; }
      for (const [id, task] of due) { if (timers.delete(id)) task.fn(); }
      await runtime.settle();
    }
    assert.fail('Unexpected timer loop');
  }
  function mountEditor(id, save = asyncNoop, initial = '') {
    let editor;
    const instance = runtime.mount(() => {
      currentScope = id;
      try { editor = load('durableAutosave.js').useDurableAutosave(initial, save, 350); }
      finally { currentScope = null; }
      return null;
    }, {});
    return { instance, get value() { return editor; } };
  }
  function mountControl(id = 'v', props = {}) {
    return runtime.mount(load('IntranetVisitSync.js').IntranetVisitSyncControl,
      { visite: { id, statut: 'terminee', trame_id: 'icpe_v1' }, ...props });
  }
  return { runtime, load, mocks, handlers, events, states, setState, getState, notifyVisit, notifyPhotos, advance, mountEditor, mountControl,
    localChange: (id, details) => load('visitLocalChanges.js').notifyVisitLocalChange(id, details),
    close() { runtime.close(); timers.clear(); },
  };
}

export function syncButton(screen) {
  const found = nodes(screen.tree, node => node.type === 'TouchableOpacity' && node.props.onPress);
  assert.equal(found.length, 1, 'one actual sync action is rendered');
  return found[0];
}
export function iconColor(screen) { return nodes(screen.tree, node => node.type === 'Icon')[0]?.props.color; }
