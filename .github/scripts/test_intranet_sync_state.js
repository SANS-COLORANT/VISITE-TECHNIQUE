/**
 * Integration of the production serializer, snapshots, visit/photo outboxes and
 * client selection on migrated SQLite. Only Android filesystem/UUID/HTTP and
 * unrendered native views are simulated. No live server or user data is used.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const babel = require('@babel/core');

const root = path.resolve(__dirname, '../..');
const compilation = new Map();
let checks = 0;
const check = (condition, label) => { assert.ok(condition, label); console.log(`OK ${++checks}: ${label}`); };
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

function nativeFilesystem() {
  const files = new Map(), directories = new Set(['file:///fixture/']);
  const calls = [];
  return {
    files, calls, documentDirectory: 'file:///fixture/', cacheDirectory: 'file:///fixture/cache/',
    put(uri, text) { files.set(uri, Buffer.from(text)); return uri; },
    async getInfoAsync(uri) {
      const data = files.get(uri);
      return data ? { exists: true, isDirectory: false, size: data.length, uri,
        md5: crypto.createHash('md5').update(data).digest('hex') }
        : { exists: directories.has(uri), isDirectory: directories.has(uri), uri };
    },
    async makeDirectoryAsync(uri) { directories.add(uri); calls.push(['mkdir', uri]); },
    async copyAsync({ from, to }) {
      assert.ok(files.has(from), `The real snapshot must copy an existing photo: ${from}`);
      files.set(to, Buffer.from(files.get(from))); calls.push(['copy', from, to]);
    },
    async deleteAsync(uri) {
      calls.push(['delete', uri]); files.delete(uri); directories.delete(uri);
      for (const candidate of [...files.keys()]) if (candidate.startsWith(uri.replace(/\/?$/, '/'))) files.delete(candidate);
    },
  };
}

function harness({ separateTransactions = false } = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-sync-state-'));
  const filename = path.join(directory, 'visites.db');
  const sqlite = new DatabaseSync(filename);
  sqlite.exec('PRAGMA foreign_keys=ON');
  if (separateTransactions) sqlite.exec('PRAGMA journal_mode=WAL');
  const migrations = fs.readdirSync(path.join(root, 'database/migrations')).filter((name) => /^\d+_.*\.js$/.test(name)).sort();
  assert.ok(migrations.some((name) => name.startsWith('058_')), 'Snapshot migration 058 must exist');
  for (const name of migrations) {
    const sql = fs.readFileSync(path.join(root, 'database/migrations', name), 'utf8').match(/sql:\s*`([\s\S]*?)`/);
    if (sql) sqlite.exec(sql[1]);
  }
  const filesystem = nativeFilesystem();
  let localSequence = 0, uploadSequence = 0, remoteSequence = 90000;
  const http = { visits: [], photos: [], nextVisit: null, nextPhoto: null };
  const warnings = [], alerts = [];
  const state = { beforeSql: null };
  const before = async (method, sql, args) => { if (state.beforeSql) await state.beforeSql(method, sql, args || []); };
  const facade = (connection) => ({
    async getAllAsync(sql, args = []) { await before('all', sql, args); return connection.prepare(sql).all(...args).map((row) => ({ ...row })); },
    async getFirstAsync(sql, args = []) { await before('first', sql, args); const row = connection.prepare(sql).get(...args); return row ? { ...row } : null; },
    async runAsync(sql, args = []) { await before('run', sql, args); return connection.prepare(sql).run(...args); },
    async execAsync(sql) { await before('exec', sql, []); connection.exec(sql); },
  });
  const db = facade(sqlite);
  let transactionTail = Promise.resolve();
  const transaction = (work, exclusive) => {
    const transaction = transactionTail.catch(() => {}).then(async () => {
      // Expo's exclusive transaction opens its own SQLite connection. The
      // WAL scenario intentionally keeps global getDb reads outside that tx.
      const connection = separateTransactions && exclusive ? new DatabaseSync(filename) : sqlite;
      connection.exec('PRAGMA foreign_keys=ON');
      connection.exec('BEGIN IMMEDIATE');
      try { const result = await work(connection === sqlite ? db : facade(connection)); connection.exec('COMMIT'); return result; }
      catch (error) { connection.exec('ROLLBACK'); throw error; }
      finally { if (connection !== sqlite) connection.close(); }
    });
    transactionTail = transaction.catch(() => {});
    return transaction;
  };
  db.withExclusiveTransactionAsync = (work) => transaction(work, true);
  db.withTransactionAsync = (work) => transaction(() => work(), false);
  const noNetwork = async () => { throw new Error('Unexpected non-upload HTTP in this prepared-cache fixture'); };
  const symfony = {
    createIntranetUploadId: async () => `10000000-0000-4000-8000-${String(++uploadSequence).padStart(12, '0')}`,
    protectedRequest: noNetwork, syncClientPreparation: noNetwork,
    async sendClientVisits(clientId, serialized) {
      const payload = JSON.parse(serialized);
      const call = { clientId: String(clientId), serialized, payload };
      http.visits.push(call);
      const custom = http.nextVisit; http.nextVisit = null;
      if (custom) return custom(call);
      return { envoiId: payload.envoiId, rejoue: false,
        visites: [{ index: 0, id: ++remoteSequence, localId: payload.visites[0].localId }] };
    },
    async uploadProtectedVisitPhoto(url, fields, file) {
      const bytes = filesystem.files.get(file.uri);
      assert.ok(bytes, 'Native HTTP receives an existing immutable photo file');
      const call = { url, fields: { ...fields }, file: { ...file }, bytes: Buffer.from(bytes).toString('hex') };
      http.photos.push(call);
      const custom = http.nextPhoto; http.nextPhoto = null;
      if (custom) return custom(call);
      return { envoiPhotoId: fields.envoiPhotoId, rejoue: false,
        photo: { id: ++remoteSequence, visiteId: Number(url.match(/\/visites\/(\d+)\/photos$/)[1]) } };
    },
  };
  const native = { Alert: { alert: (...args) => alerts.push(args) }, AppState: { addEventListener: () => ({ remove() {} }) }, Share: { share: noNetwork } };
  const stubView = () => null;
  const mocks = new Map([
    ['db.js', { getDb: async () => db, uuidv4: () => `local-${++localSequence}` }],
    ['database/index.js', { openAppDatabase: async () => db }],
    ['database/ids.js', { createId: () => `local-${++localSequence}` }],
    ['expo-file-system/legacy', filesystem], ['expo-file-system', filesystem],
    ['symfonyApi.js', symfony],
    ['react', { createElement: stubView, createContext: value => ({ _currentValue: value, Provider: stubView }) }], ['react-native', native],
    ['styles.js', { COLORS: {}, FONTS: {}, styles: {} }],
    ['MetraSpinner.js', { MetraSpinner: stubView }], ['MetraCvcIcons.js', { CvcIcon: stubView }],
  ]);
  const modules = new Map();
  function load(file) {
    if (mocks.has(file)) return mocks.get(file);
    if (modules.has(file)) return modules.get(file).exports;
    const module = { exports: {} }; modules.set(file, module);
    const source = fs.readFileSync(path.join(root, file), 'utf8'), key = `${file}\0${source}`;
    if (!compilation.has(key)) compilation.set(key, babel.transformSync(source, {
      filename: file, babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code);
    const requireLocal = (specifier) => {
      if (specifier.startsWith('.')) return load(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)));
      if (mocks.has(specifier)) return mocks.get(specifier);
      assert.equal(specifier, 'xlsx', `Unexpected native or external dependency: ${specifier}`);
      return require(specifier);
    };
    new Function('require', 'module', 'exports', 'console', compilation.get(key))(
      requireLocal, module, module.exports,
      { log() {}, warn: (...args) => warnings.push(args), error: (...args) => warnings.push(args) });
    return module.exports;
  }
  const registry = load('trameRegistry.js'), aliases = load('intranetStorageAliases.js');
  const payload = load('intranetVisitPayload.js'), outbox = load('intranetVisitOutboxDb.js');
  const photoOutbox = load('intranetVisitPhotoOutboxDb.js');
  const sync = load('IntranetVisitSync.js');
  let visitSequence = 0;
  async function seed(id, trameId = 'icpe_v1', { photo = false } = {}) {
    const sequence = ++visitSequence;
    const remoteLocal = String(500 + sequence), installation = `installation-${id}`;
    const definition = registry.obtenirTrame(trameId);
    assert.equal(definition.id, trameId, 'The fixture uses the requested production template');
    const allFields = (definition.excel?.fieldMappings || []).filter((entry) => entry.type === 'champ' && entry.cle && entry.sectionCode);
    const mapped = allFields.filter((entry) => !/infos|identification|conclusion|remar-reseaux|remar-releves/i.test(entry.panelId || ''));
    const field = mapped.find((entry) => !/date|nom|adresse|client|site|rédact|technicien/i.test(entry.cle)) ||
      allFields.find((entry) => entry.cle === 'Type de ventilation') || mapped[0];
    assert.ok(field, `${trameId}: one real exported field is available`);
    const categoryName = definition.ui.labels?.[field.panelId] || field.panelId;
    const remoteTrameId = String(100 + sequence);
    const trame = { id: remoteTrameId, nom: definition.nom || trameId,
      categories: [{ id: '10', nom: categoryName, sousCategories: [{ id: '20', nom: field.section,
        criteres: [{ id: '30', nom: field.cle, avisApplicable: false }] }] }] };
    const context = { schemaVersion: 3, sourceType: 'preparation_visite', remoteLocalId: remoteLocal,
      site: { id: '45', nom: 'Site de test' }, local: { id: remoteLocal, designation: installation },
      derniereVisite: { id: '812', date: '2026-01-01' }, trame, materiels: [] };
    await db.execAsync(`INSERT OR IGNORE INTO clients(id,nom) VALUES('client','Client test');
      INSERT OR IGNORE INTO sites(id,client_id,nom_site) VALUES('site','client','Site de test');
      INSERT OR IGNORE INTO api_client_links(remote_client_id,local_client_id,nom,autorise,payload_json) VALUES('12','client','Client test',1,'{}');
      INSERT OR IGNORE INTO api_site_links(remote_site_id,remote_client_id,local_site_id,nom,payload_json) VALUES('45','12','site','Site de test','{}');
      INSERT OR IGNORE INTO api_client_site_links(remote_client_id,remote_site_id,local_site_id) VALUES('12','45','site');`);
    await db.runAsync('INSERT INTO installations(id,site_id,type_code,nom) VALUES(?,?,?,?)', [installation, 'site', 'chaufferie', installation]);
    await db.runAsync(`INSERT INTO visites(id,site_id,installation_id,date_visite,statut,trame_id,api_remote_client_id,api_remote_local_id,api_remote_trame_id,api_source_remote_visit_id)
      VALUES(?,'site',?,'2026-12-09','terminee',?,'12',?,?,'812')`, [id, installation, trameId, remoteLocal, remoteTrameId]);
    await db.runAsync(`INSERT INTO api_local_links(remote_local_id,remote_site_id,local_installation_id,designation,remote_trame_id,remote_trame_nom,reference_json)
      VALUES(?,'45',?,?,?,?,?)`, [remoteLocal, installation, installation, remoteTrameId, trame.nom, JSON.stringify(context)]);
    await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json)
      VALUES(?,'visite',?,'api_symfony',?,?)`, [`provenance-${id}`, id, remoteLocal, JSON.stringify(context)]);
    await db.runAsync('INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)', [id, field.sectionCode, field.cle, 'Valeur A']);
    await db.runAsync('INSERT INTO notes(visite_id,contenu) VALUES(?,?)', [id, 'Observation A']);
    if (photo) await addPhoto(id, `photo-${id}`, 'Photo A', `image-originale-${id}`);
    const fixtureWire = await payload.buildIntranetVisitPayload(id, '00000000-0000-4000-8000-000000000001');
    assert.ok(fixtureWire.payload.visites[0].criteres.some((criterion) => String(criterion.commentaire).includes('Valeur A')),
      `${trameId}: the selected real field reaches the production wire serializer`);
    return { id, trameId, installation, remoteLocal, remoteTrameId, field,
      async edit(value = 'Valeur B') { await db.runAsync('UPDATE champs_visite SET valeur=? WHERE visite_id=? AND section_code=? AND cle=?', [value, id, field.sectionCode, field.cle]); },
    };
  }
  async function addPhoto(visitId, id, label = 'Photo terrain', contents = 'photo') {
    const uri = filesystem.put(`file:///fixture/visite-technique/photos/${id}.jpg`, contents);
    await db.runAsync('INSERT INTO photos(id,visite_id,uri,label,inclure_export) VALUES(?,?,?,?,1)', [id, visitId, uri, label]);
    return { id, uri, label };
  }
  async function send(id, { client = false, photos = true } = {}) {
    // Both entry points use the actual persistent queue and HTTP processor.
    if (client) {
      const result = await sync.envoyerVisitesClient('client', { visiteIds: [id] });
      assert.deepEqual(result.enErreur, [], 'Client sending reports no swallowed error');
      assert.deepEqual(result.aConfirmer, []);
    } else {
      await outbox.queueVisitUpload(id);
      await outbox.processVisitOutbox({ limit: 1, visiteId: id });
    }
    if (photos) await photoOutbox.syncVisitPhotosNow(id);
    return outbox.readVisitSyncState(id);
  }
  return { db, sqlite, filename, filesystem, http, warnings, alerts, state, load, registry, aliases, payload, outbox, photoOutbox, sync, seed, addPhoto, send,
    async close() {
      // Parallel state reads may still be unwinding after the first rejection.
      await new Promise(resolve => setImmediate(resolve));
      sqlite.close(); fs.rmSync(directory, { recursive: true, force: true });
    },
  };
}

async function main() {
  const h = harness();
  try {
    assert.equal(typeof h.outbox.readVisitSyncState, 'function', 'The shared synchronization state API exists');
    assert.equal(typeof h.outbox.restaurerDerniereSynchronisationVisite, 'function', 'The guarded restoration entry point exists');
    for (const [id, client] of [['single-success', false], ['client-success', true]]) {
      await h.seed(id);
      const state = await h.send(id, { client });
      check(state.synchronized && !state.changedSinceSync && state.canRestore && state.baselineEnvoiId === state.row.envoi_id,
        `${client ? 'client selection' : 'single visit'} reaches the same acknowledged, clean, restorable state`);
    }
    const trames = ['icpe_v1', 'vmc', 'pre_allumage', 'reseau_chaleur_v1', 'remar_v1'];
    for (const trameId of trames) {
      const visit = await h.seed(`family-${trameId}`, trameId);
      const initial = await h.send(visit.id);
      assert.equal(initial.synchronized, true);
      const previousCalls = h.http.visits.length;
      await visit.edit();
      const dirty = await h.outbox.readVisitSyncState(visit.id);
      check(dirty.changedSinceSync && !dirty.synchronized, `${trameId}: editing a real template field removes green`);
      const selected = await h.sync.listerVisitesAEnvoyerClient('client');
      assert.equal(selected.aEnvoyer.find((row) => row.id === visit.id)?.needs_resend, 1);
      await h.outbox.restaurerDerniereSynchronisationVisite(visit.id, { expectedEnvoiId: initial.row.envoi_id });
      const restored = await h.outbox.readVisitSyncState(visit.id);
      assert.equal(restored.synchronized, true);
      assert.equal(restored.changedSinceSync, false);
      assert.equal(h.http.visits.length, previousCalls, 'Restoration is local and never posts');
      assert.equal((await h.sync.listerVisitesAEnvoyerClient('client')).aEnvoyer.some((row) => row.id === visit.id), false);
      check(true, `${trameId}: restoring the ACK removes the visit from the actual client shortlist without POST`);
    }

    // ACK must promote the captured state A, never the editable state B read
    // later when an HTTP request finally completes.
    const late = await h.seed('late-ack');
    await h.outbox.queueVisitUpload(late.id);
    const entered = deferred(), release = deferred();
    h.http.nextVisit = async (call) => {
      entered.resolve(call); await release.promise;
      return { envoiId: call.payload.envoiId, rejoue: false,
        visites: [{ index: 0, id: 700001, localId: Number(late.remoteLocal) }] };
    };
    const sending = h.outbox.processVisitOutbox({ limit: 1, visiteId: late.id });
    await entered.promise;
    await late.edit('Modification B pendant le POST');
    const inFlight = await h.outbox.getVisitUploadState(late.id);
    assert.equal(inFlight.status, 'sending');
    await assert.rejects(h.outbox.restaurerDerniereSynchronisationVisite(late.id, { expectedEnvoiId: inFlight.envoi_id }));
    assert.equal((await h.outbox.getVisitUploadState(late.id)).envoi_id, inFlight.envoi_id);
    release.resolve(); await sending;
    const lateState = await h.outbox.readVisitSyncState(late.id);
    check(lateState.changedSinceSync && !lateState.synchronized && lateState.canRestore,
      'an ACK arriving after a local edit remains grey and keeps the original captured baseline');
    const lateCalls = h.http.visits.length;
    await h.outbox.restaurerDerniereSynchronisationVisite(late.id, { expectedEnvoiId: inFlight.envoi_id });
    assert.equal((await h.db.getFirstAsync('SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
      [late.id, late.field.sectionCode, late.field.cle])).valeur, 'Valeur A');
    assert.equal((await h.outbox.readVisitSyncState(late.id)).synchronized, true);
    assert.equal(h.http.visits.length, lateCalls);
    check(true, 'late-ACK restoration retrieves A, not the later local B, without sending anything');

    const offline = await h.seed('uncertain-retry');
    const queued = await h.outbox.queueVisitUpload(offline.id);
    h.http.nextVisit = async () => { throw new Error('Uncertain HTTP timeout after server processing'); };
    await h.outbox.processVisitOutbox({ limit: 1, visiteId: offline.id });
    assert.equal((await h.outbox.getVisitUploadState(offline.id)).status, 'retry');
    const firstAttempt = h.http.visits.at(-1).serialized;
    await offline.edit('Correction après tentative incertaine');
    await assert.rejects(h.outbox.restaurerDerniereSynchronisationVisite(offline.id, { expectedEnvoiId: queued.envoi_id }));
    await h.outbox.retryVisitUploadNow(offline.id);
    assert.equal(h.http.visits.at(-1).serialized, firstAttempt);
    assert.equal((await h.outbox.getVisitUploadState(offline.id)).envoi_id, queued.envoi_id);
    assert.equal((await h.outbox.readVisitSyncState(offline.id)).changedSinceSync, true);
    await h.outbox.restaurerDerniereSynchronisationVisite(offline.id, { expectedEnvoiId: queued.envoi_id });
    check((await h.outbox.readVisitSyncState(offline.id)).synchronized,
      'uncertain HTTP retry keeps exact UUID/JSON and restores only the originally acknowledged state');

    const legacy = await h.seed('legacy-ack');
    const legacyId = '90000000-0000-4000-8000-000000000001';
    const legacyWire = await h.payload.buildIntranetVisitPayload(legacy.id, legacyId);
    await h.db.runAsync(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,remote_visit_id,synced_at)
      VALUES(?,?,'12',?,?,'synced','700002',datetime('now'))`, [legacyId, legacy.id, legacyWire.serialized, legacyWire.payloadBytes]);
    await legacy.edit('Ancienne visite déjà corrigée');
    const oldState = await h.outbox.readVisitSyncState(legacy.id);
    assert.equal(oldState.canRestore, false);
    const oldRow = await h.outbox.getVisitUploadState(legacy.id);
    await assert.rejects(h.outbox.restaurerDerniereSynchronisationVisite(legacy.id, { expectedEnvoiId: legacyId }));
    assert.deepEqual(await h.outbox.getVisitUploadState(legacy.id), oldRow);
    assert.equal((await h.db.getFirstAsync('SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
      [legacy.id, legacy.field.sectionCode, legacy.field.cle])).valeur, 'Ancienne visite déjà corrigée');
    check(true, 'a legacy ACK without a full snapshot cannot invent a restoration or overwrite current edits');

    const references = h.load('latestVisitPhotosDb.js');
    for (const mode of ['snapshot', 'legacy']) {
      const visit = await h.seed(`reference-consultation-${mode}`);
      const revisionBefore = Number((await h.db.getFirstAsync('SELECT revision FROM api_visit_local_revisions WHERE visite_id=?', [visit.id]))?.revision || 0);
      let baseline;
      if (mode === 'snapshot') baseline = await h.send(visit.id);
      else {
        const envoiId = '90000000-0000-4000-8000-000000000002';
        const wire = await h.payload.buildIntranetVisitPayload(visit.id, envoiId);
        await h.db.runAsync(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,remote_visit_id,local_revision)
          VALUES(?,?,'12',?,?,'synced','700010',?)`, [envoiId, visit.id, wire.serialized, wire.payloadBytes, revisionBefore]);
        baseline = await h.outbox.readVisitSyncState(visit.id);
      }
      assert.equal(baseline.synchronized, true);
      const manifest = { client: { id: '12' }, sites: [{ site: { id: '45', nom: 'Site de test' },
        locaux: [{ local: { id: visit.remoteLocal }, derniereVisite: { id: '812' }, photos: [] }] }] };
      // PhotoReferenceAccess performs this pinning while mounting. It reads
      // past evidence; it does not add a photo or an observation to this visit.
      await references.getVisitPhotoReference(visit.id, '12', '45', manifest);
      await references.savePhotoLocalChoice(visit.id, 'reference-review', '12', '45', visit.remoteLocal);
      assert.ok(await h.db.getFirstAsync('SELECT visite_id FROM api_visit_photo_references WHERE visite_id=?', [visit.id]));
      assert.ok(await h.db.getFirstAsync('SELECT visite_id FROM api_visit_photo_local_choices WHERE visite_id=?', [visit.id]));
      assert.equal(Number((await h.db.getFirstAsync('SELECT revision FROM api_visit_local_revisions WHERE visite_id=?', [visit.id]))?.revision || 0), revisionBefore,
        'Migration 058 does not treat consultation cache/choices as a legacy business edit');
      const consulted = await h.outbox.readVisitSyncState(visit.id);
      assert.ok(consulted.synchronized && !consulted.changedSinceSync, 'Consulting reference photos alone keeps the acknowledged visit green');
      assert.equal((await h.payload.buildIntranetVisitPayload(visit.id, baseline.row.envoi_id)).serialized, baseline.row.payload_json);
      await h.addPhoto(visit.id, `imported-photo-${mode}`, 'Photographie réellement ajoutée à la visite', 'Imported image bytes');
      const imported = await h.outbox.readVisitSyncState(visit.id);
      check(imported.changedSinceSync && !imported.synchronized,
        `${mode}: reference consultation stays green, while a real local photo addition remains a pending modification`);
    }

    const partial = await h.seed('partial-photos', 'icpe_v1', { photo: true });
    const partialState = await h.send(partial.id, { photos: false });
    assert.equal(partialState.row.status, 'synced');
    assert.equal(partialState.synchronized, false);
    h.http.nextPhoto = async () => { throw Object.assign(new Error('Photo refused'), { status: 422, code: 'validation_failed' }); };
    await h.photoOutbox.syncVisitPhotosNow(partial.id);
    const refusedPhoto = await h.outbox.readVisitSyncState(partial.id);
    check(!refusedPhoto.synchronized && refusedPhoto.photos.failed === 1,
      'a visit JSON ACK with an unconfirmed or refused photo never reports complete synchronization');
    assert.equal((await h.sync.listerVisitesAEnvoyerClient('client')).aEnvoyer.find(row => row.id === partial.id)?.needs_photos, 1);
    const partialClient = await h.sync.envoyerVisitesClient('client', { visiteIds: [partial.id] });
    assert.equal(partialClient.envoyees.length, 0, 'client sending cannot count a refused photo as fully synchronized');
    check(!(await h.outbox.readVisitSyncState(partial.id)).synchronized,
      'client selection exposes partial photo synchronization and never turns a refusal green');

    const clientPhoto = await h.seed('client-photo-resume', 'icpe_v1', { photo: true });
    await h.send(clientPhoto.id, { photos: false });
    h.http.nextPhoto = async () => { throw new Error('Temporary photo connection failure'); };
    await h.photoOutbox.syncVisitPhotosNow(clientPhoto.id);
    const beforePhotoResume = h.http.visits.length;
    await h.db.runAsync('UPDATE api_visit_photo_outbox SET next_attempt_at=NULL WHERE visite_id=?', [clientPhoto.id]);
    await h.sync.envoyerVisitesClient('client', { visiteIds: [clientPhoto.id] });
    await h.photoOutbox.syncVisitPhotosNow(clientPhoto.id);
    assert.equal(h.http.visits.length, beforePhotoResume, 'resuming photos from the client does not create another visit version');
    check((await h.outbox.readVisitSyncState(clientPhoto.id)).synchronized,
      'client photo continuation reaches the same green state without another visit POST');

    const photoDb = h.load('photoDb.js');
    for (const kind of ['caption', 'replacement', 'deletion', 'addition', 'attachment']) {
      const visit = await h.seed(`photo-${kind}`, 'icpe_v1', { photo: true });
      const baseline = await h.send(visit.id);
      assert.equal(baseline.synchronized, true);
      const photoId = `photo-${visit.id}`;
      const before = await h.db.getFirstAsync('SELECT * FROM photos WHERE id=?', [photoId]);
      const originalBytes = Buffer.from(h.filesystem.files.get(before.uri));
      const immutableWire = baseline.row.payload_json;
      if (kind === 'caption') await photoDb.renommerPhotoVisite(visit.id, photoId, 'Légende corrigée après envoi');
      if (kind === 'replacement') {
        const replacement = h.filesystem.put(`file:///fixture/visite-technique/photos/replacement-${visit.id}.jpg`, 'New image bytes');
        await h.db.runAsync('UPDATE photos SET uri=? WHERE id=?', [replacement, photoId]);
        await h.filesystem.deleteAsync(before.uri);
      }
      if (kind === 'deletion') await photoDb.supprimerPhotoComplete(photoId);
      if (kind === 'addition') await h.addPhoto(visit.id, `${photoId}-new`, 'Nouvelle photo', 'New photo after ACK');
      if (kind === 'attachment') await h.db.runAsync('UPDATE photos SET entite_key=? WHERE id=?', ['note||fixture', photoId]);
      assert.equal((await h.payload.buildIntranetVisitPayload(visit.id, baseline.row.envoi_id)).serialized, immutableWire,
        'this scenario modifies only photo state, not the visit JSON');
      const changed = await h.outbox.readVisitSyncState(visit.id);
      assert.ok(changed.changedSinceSync && !changed.synchronized, `${kind}: photo-only edits cannot remain green`);
      const sentPhotos = h.http.photos.length;
      await h.photoOutbox.queueMissingVisitPhotos(visit.id);
      await h.photoOutbox.processVisitPhotoOutbox({ limit: 10, visiteId: visit.id });
      assert.equal(h.http.photos.length, sentPhotos, 'background processing cannot send a post-ACK photo edit');
      const requests = h.http.visits.length;
      await h.outbox.restaurerDerniereSynchronisationVisite(visit.id, { expectedEnvoiId: baseline.row.envoi_id });
      const restored = await h.outbox.readVisitSyncState(visit.id);
      assert.equal(restored.synchronized, true, `${kind}: the exact acknowledged photo baseline is restored`);
      assert.equal(restored.changedSinceSync, false);
      const saved = await h.db.getFirstAsync('SELECT * FROM photos WHERE id=?', [photoId]);
      assert.ok(saved && h.filesystem.files.has(saved.uri));
      assert.deepEqual(h.filesystem.files.get(saved.uri), originalBytes, 'restoration uses the captured original bytes even when the working file was deleted');
      assert.equal(saved.label, before.label);
      assert.equal(saved.entite_key, before.entite_key);
      assert.equal(h.http.visits.length, requests);
      assert.equal((await h.sync.listerVisitesAEnvoyerClient('client')).aEnvoyer.some((row) => row.id === visit.id), false);
      check(true, `photo ${kind}: difference, no automatic publication, restoration and client deselection are coherent`);
    }

    const publication = await h.seed('photo-publication', 'icpe_v1', { photo: true });
    const privateId = `photo-${publication.id}`;
    await h.db.runAsync('UPDATE photos SET inclure_export=0 WHERE id=?', [privateId]);
    const privateBaseline = await h.send(publication.id);
    assert.equal(privateBaseline.synchronized, true);
    const privateRequests = h.http.photos.length;
    await photoDb.reglerPublicationPhotoLibre(publication.id, privateId, true);
    assert.equal((await h.outbox.readVisitSyncState(publication.id)).changedSinceSync, true);
    await h.photoOutbox.queueMissingVisitPhotos(publication.id);
    await h.photoOutbox.processVisitPhotoOutbox({ limit: 10, visiteId: publication.id });
    assert.equal(h.http.photos.length, privateRequests, 'an opt-in after ACK belongs to a new explicit version');
    await h.outbox.restaurerDerniereSynchronisationVisite(publication.id, { expectedEnvoiId: privateBaseline.row.envoi_id });
    assert.equal((await h.db.getFirstAsync('SELECT inclure_export FROM photos WHERE id=?', [privateId])).inclure_export, 0);
    check((await h.outbox.readVisitSyncState(publication.id)).synchronized,
      'restoring a changed publication choice retains the acknowledged private-photo policy');

    const revision = await h.seed('photo-only-revision', 'icpe_v1', { photo: true });
    const originalRevision = await h.send(revision.id);
    await photoDb.renommerPhotoVisite(revision.id, `photo-${revision.id}`, 'Légende B envoyée volontairement');
    assert.equal((await h.payload.buildIntranetVisitPayload(revision.id, originalRevision.row.envoi_id)).serialized,
      originalRevision.row.payload_json, 'the visit JSON is unchanged before the photo-only revision');
    const revisionQueue = await h.outbox.queueModifiedVisitResend(revision.id, originalRevision.row.envoi_id);
    assert.notEqual(revisionQueue.envoi_id, originalRevision.row.envoi_id);
    assert.equal(JSON.parse(revisionQueue.payload_json).visites[0].derniereVisiteIdSource,
      Number(originalRevision.row.remote_visit_id));
    await h.outbox.processVisitOutbox({ limit: 1, visiteId: revision.id });
    await h.photoOutbox.syncVisitPhotosNow(revision.id);
    const revised = await h.outbox.readVisitSyncState(revision.id);
    assert.equal(revised.synchronized, true);
    assert.notEqual(revised.row.remote_visit_id, originalRevision.row.remote_visit_id);
    assert.equal(h.http.photos.at(-1).fields.description, 'Légende B envoyée volontairement');
    await photoDb.renommerPhotoVisite(revision.id, `photo-${revision.id}`, 'Légende C non envoyée');
    await h.outbox.restaurerDerniereSynchronisationVisite(revision.id, { expectedEnvoiId: revised.row.envoi_id });
    assert.equal((await h.db.getFirstAsync('SELECT label FROM photos WHERE id=?', [`photo-${revision.id}`])).label,
      'Légende B envoyée volontairement');
    check((await h.outbox.readVisitSyncState(revision.id)).synchronized,
      'a photo-only correction can be explicitly resent, and restoration then uses the newest ACK baseline');

    // The local caption may change, but an already attempted photo transport
    // must keep its exact metadata and frozen file across network retries.
    const photoRetry = await h.seed('photo-retry', 'icpe_v1', { photo: true });
    await h.send(photoRetry.id, { photos: false });
    h.http.nextPhoto = async () => { throw new Error('Photo timeout after uncertain server commit'); };
    await h.photoOutbox.syncVisitPhotosNow(photoRetry.id);
    const firstPhoto = h.http.photos.at(-1);
    await photoDb.renommerPhotoVisite(photoRetry.id, `photo-${photoRetry.id}`, 'Nouveau titre local');
    await h.db.runAsync('UPDATE api_visit_photo_outbox SET next_attempt_at=NULL WHERE visite_id=?', [photoRetry.id]);
    await h.photoOutbox.processVisitPhotoOutbox({ limit: 10, visiteId: photoRetry.id });
    const replayPhoto = h.http.photos.at(-1);
    assert.deepEqual(replayPhoto.fields, firstPhoto.fields);
    assert.equal(replayPhoto.bytes, firstPhoto.bytes);
    assert.equal(replayPhoto.file.uri, firstPhoto.file.uri);
    check((await h.outbox.readVisitSyncState(photoRetry.id)).changedSinceSync,
      'photo retry preserves upload ID, metadata and bytes while a changed local caption remains dirty');

    const activePhoto = await h.seed('photo-in-flight', 'icpe_v1', { photo: true });
    const activeBaseline = await h.send(activePhoto.id, { photos: false });
    const activeId = `photo-${activePhoto.id}`;
    const activeOriginal = await h.db.getFirstAsync('SELECT * FROM photos WHERE id=?', [activeId]);
    const activeBytes = Buffer.from(h.filesystem.files.get(activeOriginal.uri));
    const photoEntered = deferred(), photoRelease = deferred();
    h.http.nextPhoto = async call => {
      photoEntered.resolve(call); await photoRelease.promise;
      return { envoiPhotoId: call.fields.envoiPhotoId, rejoue: false,
        photo: { id: 700008, visiteId: Number(call.url.match(/\/visites\/(\d+)\/photos$/)[1]) } };
    };
    const photoSending = h.photoOutbox.syncVisitPhotosNow(activePhoto.id);
    await photoEntered.promise;
    try {
      assert.equal((await h.db.getFirstAsync('SELECT status FROM api_visit_photo_outbox WHERE photo_id=?', [activeId])).status, 'sending');
      await assert.rejects(photoDb.supprimerPhotoComplete(activeId));
      // The SQL guard also covers deletion paths that do not use photoDb,
      // such as removing a VMC caisson while its photo POST is in flight.
      await assert.rejects(h.db.runAsync('DELETE FROM photos WHERE id=?', [activeId]));
      assert.ok(await h.db.getFirstAsync('SELECT id FROM photos WHERE id=?', [activeId]));
      assert.deepEqual(h.filesystem.files.get(activeOriginal.uri), activeBytes);
      await activePhoto.edit('Modification pendant le transfert photo');
      await assert.rejects(h.outbox.queueModifiedVisitResend(activePhoto.id, activeBaseline.row.envoi_id),
        error => error.code === 'resend_photo_busy');
      assert.equal((await h.outbox.getVisitUploadState(activePhoto.id)).envoi_id, activeBaseline.row.envoi_id);
    } finally { photoRelease.resolve(); await photoSending; }
    const activeAck = await h.db.getFirstAsync('SELECT * FROM api_visit_snapshot_photo_acks WHERE envoi_id=? AND photo_id=?',
      [activeBaseline.row.envoi_id, activeId]);
    assert.ok(activeAck, 'The same valid photo ACK is archived durably with its transport');
    await photoDb.supprimerPhotoComplete(activeId);
    assert.equal((await h.outbox.readVisitSyncState(activePhoto.id)).canRestore, true);
    await h.outbox.restaurerDerniereSynchronisationVisite(activePhoto.id, { expectedEnvoiId: activeBaseline.row.envoi_id });
    const activeRestored = await h.db.getFirstAsync('SELECT * FROM photos WHERE id=?', [activeId]);
    assert.deepEqual(h.filesystem.files.get(activeRestored.uri), activeBytes);
    check((await h.outbox.readVisitSyncState(activePhoto.id)).synchronized,
      'photo deletion and resending are blocked during POST; after ACK, deletion and exact local restoration are safe');

    const uncertainDelete = await h.seed('photo-uncertain-delete', 'icpe_v1', { photo: true });
    const uncertainBaseline = await h.send(uncertainDelete.id, { photos: false });
    h.http.nextPhoto = async () => { throw new Error('Uncertain photo result before process restart'); };
    await h.photoOutbox.syncVisitPhotosNow(uncertainDelete.id);
    const uncertainId = `photo-${uncertainDelete.id}`;
    const uncertainRow = await h.db.getFirstAsync('SELECT * FROM api_visit_photo_outbox WHERE photo_id=?', [uncertainId]);
    assert.equal(uncertainRow.status, 'retry'); assert.equal(uncertainRow.attempt_count, 1);
    await assert.rejects(photoDb.supprimerPhotoComplete(uncertainId));
    await uncertainDelete.edit('Correction à envoyer après confirmation de la photo');
    await assert.rejects(h.outbox.queueModifiedVisitResend(uncertainDelete.id, uncertainBaseline.row.envoi_id),
      error => error.code === 'resend_photo_uncertain');
    assert.deepEqual(await h.db.getFirstAsync('SELECT * FROM api_visit_photo_outbox WHERE photo_id=?', [uncertainId]), uncertainRow,
      'A refused new revision retains the complete uncertain UUID, URI, metadata and retry state');
    assert.equal((await h.outbox.getVisitUploadState(uncertainDelete.id)).envoi_id, uncertainBaseline.row.envoi_id);
    // A freshly opened SQLite connection has no JavaScript in-flight set;
    // the persisted guard must still preserve an uncertain transport.
    const reopened = new DatabaseSync(h.filename);
    try {
      reopened.exec('PRAGMA foreign_keys=ON');
      assert.throws(() => reopened.prepare('DELETE FROM photos WHERE id=?').run(uncertainId));
    } finally { reopened.close(); }
    assert.equal((await h.db.getFirstAsync('SELECT envoi_photo_id FROM api_visit_photo_outbox WHERE photo_id=?', [uncertainId])).envoi_photo_id,
      uncertainRow.envoi_photo_id);
    await h.photoOutbox.retryVisitPhotoUploadsNow(uncertainDelete.id);
    assert.equal(h.http.photos.at(-1).fields.envoiPhotoId, uncertainRow.envoi_photo_id);
    const confirmedRevision = await h.outbox.queueModifiedVisitResend(uncertainDelete.id, uncertainBaseline.row.envoi_id);
    assert.notEqual(confirmedRevision.envoi_id, uncertainBaseline.row.envoi_id,
      'Only the actual previous photo ACK permits the explicitly requested new version');
    await h.outbox.processVisitOutbox({ limit: 1, visiteId: uncertainDelete.id });
    await h.photoOutbox.syncVisitPhotosNow(uncertainDelete.id);
    await photoDb.supprimerPhotoComplete(uncertainId);
    await h.outbox.restaurerDerniereSynchronisationVisite(uncertainDelete.id, { expectedEnvoiId: confirmedRevision.envoi_id });
    check((await h.outbox.readVisitSyncState(uncertainDelete.id)).synchronized,
      'uncertain photo deletion/resend remain blocked across reopened SQLite; exact replay ACK permits a new restorable revision');

    const atomicPhoto = await h.seed('photo-ack-rollback', 'icpe_v1', { photo: true });
    const atomicBaseline = await h.send(atomicPhoto.id, { photos: false });
    const atomicResponse = (call, replayed) => ({ envoiPhotoId: call.fields.envoiPhotoId, rejoue: replayed,
      photo: { id: 700009, visiteId: Number(call.url.match(/\/visites\/(\d+)\/photos$/)[1]) } });
    h.http.nextPhoto = async call => atomicResponse(call, false);
    let injectedPhotoAckFailure = false;
    h.state.beforeSql = async (method, sql) => {
      if (method === 'run' && /INSERT(?: OR \w+)? INTO api_visit_snapshot_photo_acks\b/i.test(sql) && !injectedPhotoAckFailure) {
        injectedPhotoAckFailure = true; throw new Error('Injected failure before snapshot photo ACK persistence');
      }
    };
    await h.photoOutbox.syncVisitPhotosNow(atomicPhoto.id);
    h.state.beforeSql = null;
    assert.ok(injectedPhotoAckFailure);
    const atomicTransport = await h.db.getFirstAsync('SELECT * FROM api_visit_photo_outbox WHERE visite_id=?', [atomicPhoto.id]);
    assert.equal(atomicTransport.status, 'retry');
    assert.equal(atomicTransport.remote_photo_id, null, 'The live ACK cannot commit without its restorable snapshot counterpart');
    assert.equal(await h.db.getFirstAsync('SELECT photo_id FROM api_visit_snapshot_photo_acks WHERE envoi_id=?', [atomicBaseline.row.envoi_id]), null);
    const atomicFirstRequest = h.http.photos.at(-1);
    h.http.nextPhoto = async call => atomicResponse(call, true);
    await h.photoOutbox.retryVisitPhotoUploadsNow(atomicPhoto.id);
    assert.deepEqual(h.http.photos.at(-1), atomicFirstRequest, 'The uncertain photo ACK is recovered using exactly the original transport');
    const atomicState = await h.outbox.readVisitSyncState(atomicPhoto.id);
    check(atomicState.synchronized && atomicState.canRestore,
      'a failure while archiving a photo ACK rolls back the live ACK and idempotent retry recovers both together');

    const cleanupVisit = await h.seed('snapshot-retention', 'icpe_v1', { photo: true });
    const cleanupA = await h.send(cleanupVisit.id);
    const snapshotApi = h.load('intranetVisitSnapshotDb.js');
    const savedA = await snapshotApi.getAcknowledgedVisitSnapshot(cleanupVisit.id);
    const copyA = savedA.photos[0].uri;
    await photoDb.renommerPhotoVisite(cleanupVisit.id, `photo-${cleanupVisit.id}`, 'Nouvelle version B');
    const queuedB = await h.outbox.queueModifiedVisitResend(cleanupVisit.id, cleanupA.row.envoi_id);
    assert.equal((await h.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshots WHERE visite_id=?', [cleanupVisit.id])).n, 2);
    assert.ok(h.filesystem.files.has(copyA), 'A queued replacement cannot remove the prior confirmed photo');
    h.http.nextVisit = async () => { throw new Error('Uncertain replacement visit response'); };
    await h.outbox.processVisitOutbox({ limit: 1, visiteId: cleanupVisit.id });
    await snapshotApi.pruneObsoleteVisitSnapshots(h.db, cleanupVisit.id);
    assert.ok(h.filesystem.files.has(copyA), 'An uncertain replacement cannot remove the prior confirmed photo');
    await h.outbox.retryVisitUploadNow(cleanupVisit.id);
    await h.photoOutbox.queueMissingVisitPhotos(cleanupVisit.id);
    assert.equal((await h.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshots WHERE visite_id=?', [cleanupVisit.id])).n, 2);
    assert.ok(h.filesystem.files.has(copyA), 'The visit ACK alone cannot remove a prior snapshot before all photo ACKs');
    await h.photoOutbox.processVisitPhotoOutbox({ limit: 10, visiteId: cleanupVisit.id });
    const retained = await h.db.getAllAsync('SELECT envoi_id FROM api_visit_snapshots WHERE visite_id=?', [cleanupVisit.id]);
    assert.deepEqual(retained, [{ envoi_id: queuedB.envoi_id }]);
    assert.equal(h.filesystem.files.has(copyA), false);
    const savedB = await snapshotApi.getAcknowledgedVisitSnapshot(cleanupVisit.id);
    assert.ok(h.filesystem.files.has(savedB.photos[0].uri));
    check((await h.outbox.readVisitSyncState(cleanupVisit.id)).synchronized,
      'obsolete snapshot copies are retained through uncertain/partial replacement and removed only after the new full ACK');

    for (const badId of ['', 'not-a-server-id', 0]) {
      const id = `bad-ack-${badId === '' ? 'empty' : String(badId)}`;
      const visit = await h.seed(id);
      h.http.nextVisit = async (call) => ({ envoiId: call.payload.envoiId, rejoue: false,
        visites: [{ index: 0, id: badId, localId: Number(visit.remoteLocal) }] });
      const state = await h.send(id);
      assert.equal(state.row.status, 'rejected');
      assert.equal(state.row.error_code, 'invalid_ack');
      assert.equal(state.synchronized, false);
      check(true, `malformed visit ACK ID ${JSON.stringify(badId)} is terminal and never green`);
    }
    const invalidPhoto = await h.seed('bad-photo-ack', 'icpe_v1', { photo: true });
    h.http.nextPhoto = async (call) => ({ envoiPhotoId: call.fields.envoiPhotoId, rejoue: false,
      photo: { id: '', visiteId: Number(call.url.match(/\/visites\/(\d+)\/photos$/)[1]) } });
    const invalidPhotoState = await h.send(invalidPhoto.id);
    assert.equal(invalidPhotoState.synchronized, false);
    const photoAckRow = await h.db.getFirstAsync('SELECT status,error_code FROM api_visit_photo_outbox WHERE visite_id=?', [invalidPhoto.id]);
    assert.deepEqual(photoAckRow, { status: 'rejected', error_code: 'invalid_photo_ack' });
    check(true, 'a malformed photo ACK cannot complete synchronization');

    const rollback = await h.seed('restore-rollback');
    const rollbackBaseline = await h.send(rollback.id);
    await rollback.edit('Modification à conserver si restauration échoue');
    const tables = ['visites', 'champs_visite', 'notes', 'remarques', 'photos', 'api_visit_outbox'];
    const beforeRollback = new Map(await Promise.all(tables.map(async (table) => [table, await h.db.getAllAsync(`SELECT * FROM ${table} ORDER BY rowid`)])));
    let restorationWrites = 0;
    h.state.beforeSql = async (method, sql) => {
      if (method === 'run' && /(?:UPDATE|DELETE FROM|INSERT(?: OR \w+)? INTO)\s+(?:visites|champs_visite|notes|remarques|photos)\b/i.test(sql)) {
        if (++restorationWrites === 2) throw new Error('Injected storage failure during restoration');
      }
    };
    await assert.rejects(h.outbox.restaurerDerniereSynchronisationVisite(rollback.id,
      { expectedEnvoiId: rollbackBaseline.row.envoi_id }), /Injected storage failure/);
    h.state.beforeSql = null;
    assert.ok(restorationWrites >= 2, 'the fault occurs after at least one real restore write');
    for (const [table, rows] of beforeRollback) assert.deepEqual(await h.db.getAllAsync(`SELECT * FROM ${table} ORDER BY rowid`), rows, `${table} rolls back atomically`);
    check((await h.outbox.readVisitSyncState(rollback.id)).changedSinceSync,
      'a failed restoration rolls back business and transport rows and leaves the current edits visible');

    const patrimoine = h.load('patrimoineDb.js');
    for (const kind of ['reopening-before-treatment', 'comment-after-treatment']) {
      const visit = await h.seed(`followup-${kind}`, 'pre_allumage');
      const sourceVisit = `history-${kind}`, sourceRemark = `remark-${kind}`;
      await h.db.runAsync("INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut) VALUES(?,'site',?,'pre_allumage','2026-11-09','terminee')",
        [sourceVisit, visit.installation]);
      await h.db.runAsync("INSERT INTO remarques(id,visite_id,poste,prestation,origine) VALUES(?,?,'Entretien','Réserve historique intacte','Manuelle')",
        [sourceRemark, sourceVisit]);
      await patrimoine.synchroniserReservesSite('site');
      const reserve = await h.db.getFirstAsync('SELECT * FROM reserves_suivi WHERE source_remarque_id=?', [sourceRemark]);
      if (kind === 'reopening-before-treatment') await patrimoine.leverReserve(reserve.id, 'Levée indépendante antérieure à la capture');
      const baseline = await h.send(visit.id);
      if (kind === 'reopening-before-treatment') {
        await patrimoine.reouvrirReserve(reserve.id, 'Réouverture manuelle après la capture');
        // Establish distinct chronological instants without depending on the
        // wall-clock subsecond precision of SQLite's imported provenance.
        await h.db.runAsync("UPDATE historique_reserves SET date_evenement=datetime('now','-2 seconds') WHERE reserve_id=? AND type_evenement='reouverture'",
          [reserve.id]);
      }
      await h.load('previousRemarkDb.js').reprendreRemarquePrecedente(visit.id, sourceRemark, { action: 'traitee' });
      await patrimoine.synchroniserReservesSite('site');
      assert.equal((await h.db.getFirstAsync('SELECT statut FROM reserves_suivi WHERE id=?', [reserve.id])).statut, 'levee');
      assert.ok(await h.db.getFirstAsync("SELECT id FROM historique_reserves WHERE reserve_id=? AND source_visite_id=? AND type_evenement='levee'", [reserve.id, visit.id]));
      if (kind === 'comment-after-treatment') await patrimoine.ajouterEvenementReserve(reserve.id, 'Commentaire indépendant à conserver');
      await h.outbox.restaurerDerniereSynchronisationVisite(visit.id, { expectedEnvoiId: baseline.row.envoi_id });
      assert.equal((await h.db.getFirstAsync('SELECT statut FROM reserves_suivi WHERE id=?', [reserve.id])).statut, 'ouverte',
        'Undo only the visit-owned treatment; preserve the independent reopening and do not treat a later note as a status change');
      assert.equal(await h.db.getFirstAsync('SELECT id FROM historique_reserves WHERE reserve_id=? AND source_visite_id=?', [reserve.id, visit.id]), null);
      assert.ok(await h.db.getFirstAsync('SELECT id FROM historique_reserves WHERE reserve_id=? AND type_evenement=?',
        [reserve.id, kind === 'reopening-before-treatment' ? 'reouverture' : 'note']));
      assert.equal((await h.db.getFirstAsync('SELECT prestation FROM remarques WHERE id=?', [sourceRemark])).prestation, 'Réserve historique intacte');
      check((await h.outbox.readVisitSyncState(visit.id)).synchronized,
        `restoration preserves independent follow-up actions: ${kind}`);
    }

    const isolated = harness({ separateTransactions: true });
    try {
      const visit = await isolated.seed('wal-remar', 'remar_v1');
      const definition = isolated.registry.obtenirTrame('remar_v1');
      const provenance = await isolated.db.getFirstAsync("SELECT * FROM provenances WHERE entite_type='visite' AND entite_id=?", [visit.id]);
      const context = JSON.parse(provenance.details_json);
      let remoteId = 50;
      // Real official CTA and filter mappings, so dynamic names and readings
      // must survive the exact wire serializer, not a stand-in projection.
      for (const panelId of ['p-remar-cta', 'p-remar-filtres']) {
        const groups = new Map();
        for (const mapping of definition.excel.fieldMappings.filter(row => row.panelId === panelId)) {
          if (!groups.has(mapping.section)) groups.set(mapping.section, { id: String(++remoteId), nom: mapping.section, criteres: [] });
          groups.get(mapping.section).criteres.push({ id: String(++remoteId), nom: mapping.cle, avisApplicable: mapping.type === 'controle' });
        }
        context.trame.categories.push({ id: String(++remoteId), nom: definition.ui.labels[panelId], sousCategories: [...groups.values()] });
      }
      await isolated.db.runAsync('UPDATE provenances SET details_json=? WHERE id=?', [JSON.stringify(context), provenance.id]);
      const dynamic = isolated.load('remarDynamicDb.js');
      const equipmentId = await dynamic.creerRemarEquipement(visit.id, 'cta', 'CTA A');
      const itemId = await dynamic.creerRemarItem(visit.id, { typeCode: 'filtre_cta', nom: 'Filtre A', parentEquipementId: equipmentId });
      const reading = { ownerType: 'item', ownerId: itemId, panelId: 'p-remar-filtres', sectionCode: 'filtre_cta', cle: 'Classe de filtration' };
      await dynamic.enregistrerRemarValeur(visit.id, { ...reading, valeur: 'F7' });
      const baseline = await isolated.send(visit.id);
      assert.equal(baseline.synchronized, true);
      assert.ok(baseline.row.payload_json.includes('CTA A') && baseline.row.payload_json.includes('F7'));
      await dynamic.renommerRemarEquipement(visit.id, equipmentId, 'CTA B');
      await dynamic.renommerRemarItem(visit.id, itemId, 'Filtre B');
      await dynamic.enregistrerRemarValeur(visit.id, { ...reading, valeur: 'G4' });
      const rollbackProbe = new Error('Rollback isolated projection probe');
      await assert.rejects(isolated.db.withExclusiveTransactionAsync(async tx => {
        await tx.runAsync('UPDATE equipements SET designation=? WHERE id=?', ['CTA A', equipmentId]);
        await tx.runAsync('UPDATE materiel SET designation=? WHERE visite_id=? AND equipement_id=?', ['CTA A', visit.id, equipmentId]);
        await tx.runAsync('UPDATE remar_items SET nom=? WHERE id=?', ['Filtre A', itemId]);
        await tx.runAsync('UPDATE remar_values SET valeur=? WHERE visite_id=? AND owner_id=?', ['F7', visit.id, itemId]);
        assert.equal((await isolated.db.getFirstAsync('SELECT designation FROM equipements WHERE id=?', [equipmentId])).designation, 'CTA B',
          'The global connection really remains outside the uncommitted exclusive transaction');
        assert.equal((await tx.getFirstAsync('SELECT designation FROM equipements WHERE id=?', [equipmentId])).designation, 'CTA A');
        const projected = await isolated.payload.buildIntranetVisitPayload(visit.id, baseline.row.envoi_id, { db: tx });
        assert.equal(projected.serialized, baseline.row.payload_json,
          'The real REMAR projection reads its supplied transaction down to equipment, child items and values');
        throw rollbackProbe;
      }), error => error === rollbackProbe);
      check(true, 'two WAL connections prove REMAR projection uses uncommitted transaction data while the global connection still sees B');
      await isolated.outbox.restaurerDerniereSynchronisationVisite(visit.id, { expectedEnvoiId: baseline.row.envoi_id });
      assert.equal((await isolated.db.getFirstAsync('SELECT designation FROM equipements WHERE id=?', [equipmentId])).designation, 'CTA A');
      assert.equal((await isolated.db.getFirstAsync('SELECT nom FROM remar_items WHERE id=?', [itemId])).nom, 'Filtre A');
      assert.equal((await isolated.db.getFirstAsync('SELECT valeur FROM remar_values WHERE visite_id=? AND owner_id=?', [visit.id, itemId])).valeur, 'F7');
      assert.equal((await isolated.db.getAllAsync('PRAGMA foreign_key_check')).length, 0);
      check((await isolated.outbox.readVisitSyncState(visit.id)).synchronized,
        'REMAR restoration with separate native-style transaction connection restores shared names and local readings exactly');
    } finally { await isolated.close(); }

    check((await h.db.getAllAsync('PRAGMA foreign_key_check')).length === 0, 'All integration scenarios preserve SQLite foreign keys');
    console.log(`\n${checks} synchronization-state integration checks passed (real SQLite/modules; Android FS, UUID and HTTP simulated).`);
  } finally { await h.close(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
