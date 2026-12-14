/** Real SQLite + actual autosave/removal code: no late save, lost history or photo. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const readline = require('node:readline');
const root = path.resolve(__dirname, '../..');
function databaseProcess(filename) {
  const child = spawn(process.env.PYTHON || 'python3', [path.join(__dirname, 'photo_sqlite_harness.py'), filename]);
  const pending = new Map(); let seq = 0;
  child.stderr.pipe(process.stderr);
  child.on('error', error => {for (const waiter of pending.values()) waiter.reject(error);});
  readline.createInterface({input: child.stdout}).on('line', line => {
    const response = JSON.parse(line), waiter = pending.get(response.id); pending.delete(response.id);
    if (response.error) waiter.reject(new Error(response.error)); else waiter.resolve(response.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, {resolve, reject}); child.stdin.write(JSON.stringify({id, method, sql, params}) + '\n');
  });
  const db = {
    getAllAsync: (sql, params) => send('all', sql, params),
    getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    runAsync: (sql, params) => send('run', sql, params), execAsync: sql => send('exec', sql),
    withExclusiveTransactionAsync: async fn => {
      await send('run', 'BEGIN');
      try {const result = await fn(db); await send('run', 'COMMIT'); return result;}
      catch (error) {await send('run', 'ROLLBACK'); throw error;}
    },
  };
  return {db, send, close: () => new Promise(resolve => {child.once('exit', resolve); child.stdin.end();})};
}
const repositorySource = fs.readFileSync(path.join(root, 'db.js'), 'utf8');
const networkSource = repositorySource.slice(repositorySource.indexOf('async function listerReseaux('),
  repositorySource.indexOf('async function contexteCompteurVisite('));
assert.ok(networkSource.includes('async function supprimerReseau('));
const panelSource = fs.readFileSync(path.join(root, 'OptimizedRegulationPanel.js'), 'utf8');
const removalSource = panelSource.slice(panelSource.indexOf('  const remove = useCallback('),
  panelSource.indexOf('  const duplicate = useCallback('))
  .replace('const remove = useCallback(', 'return ')
  .replace(/,\s*\[patchCache, onSaved, visiteId\]\);\s*$/, ';');
const autosaveSource = fs.readFileSync(path.join(root, 'durableAutosave.js'), 'utf8')
  .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
  .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-network-removal-'));
  const filename = path.join(dir, 'visits.sqlite');
  let server = databaseProcess(filename);
  const cleanups = [];
  try {
    await server.send('migrate', '', [0, 100]);
    await server.db.execAsync(`
      INSERT INTO clients(id,nom) VALUES('client','Client');
      INSERT INTO sites(id,client_id,nom_site) VALUES('site','client','Site');
      INSERT INTO installations(id,site_id,type_code,nom) VALUES('local','site','chaufferie','Chaufferie');
      INSERT INTO visites(id,site_id,installation_id,date_visite,trame_id) VALUES
        ('old','site','local','2025-12-01','icpe'),('current','site','local','2026-12-01','icpe');
      INSERT INTO reseaux_site(id,installation_id,type_code,nom,ordre,actif)
        VALUES('permanent','local','chauffage','Radiateurs',1,1);
      INSERT INTO reseaux(id,visite_id,reseau_site_id,ordre,nom_reseau,t_dep_c) VALUES
        ('old-network','old','permanent',1,'Radiateurs','61'),
        ('current-network','current','permanent',1,'Radiateurs','65');
      INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur) VALUES
        ('attr-old','reseau','old-network','programme','historique'),
        ('attr-current','reseau','current-network','programme','courant');
      INSERT INTO provenances(id,entite_type,entite_id,origine,details_json) VALUES
        ('prov-old','reseau','old-network','api_symfony','{"remoteSubCategoryId":20}'),
        ('prov-current','reseau','current-network','api_symfony','{"remoteSubCategoryId":20}');
      INSERT INTO photos(id,visite_id,entite_key,uri,label) VALUES
        ('photo-old','old','reseau_site||permanent','file:///historique.jpg','Ancienne photo'),
        ('photo-current','current','reseau_site||permanent','file:///courante.jpg','Photo du jour');
    `);
    const db = server.db;
    const repository = new Function('getDb', 'uuidv4', networkSource + '\nreturn {listerReseaux,upsertReseauChamp,supprimerReseau};')(
      async () => db, () => {throw new Error('removal must never create a new identity');});
    const oldNetwork = await db.getFirstAsync("SELECT * FROM reseaux WHERE id='old-network'");
    const oldAttributes = await db.getAllAsync("SELECT * FROM attributs_libres WHERE entite_id='old-network'");
    const oldProvenances = await db.getAllAsync("SELECT * FROM provenances WHERE entite_id='old-network'");
    const photos = await db.getAllAsync('SELECT * FROM photos ORDER BY id');
    const alerts = [];
    let rows = await repository.listerReseaux('current'), cached = rows, notifications = 0;
    const makeRemove = flush => new Function('flushVisitAutosavesStrict', 'supprimerReseau', 'setReseaux', 'patchCache', 'onSaved', 'Alert', 'visiteId', removalSource)(
      flush, repository.supprimerReseau, update => {rows = update(rows);}, next => {cached = next;},
      () => {notifications++;}, {alert: (...args) => alerts.push(args)}, 'current');
    await makeRemove(async () => {throw new Error('Stockage indisponible');})('current-network');
    assert.equal((await repository.listerReseaux('current')).length, 1, 'save failure must stop removal');
    assert.equal(rows.length, 1);
    assert.equal(notifications, 0);
    assert.match(alerts[0][1], /Stockage indisponible/);

    const noop = () => {};
    const dependencies = {
      useCallback: fn => fn, useRef: current => ({current}), useState: initial => [initial, noop],
      useContext: () => null, VisitDraftScope: {}, registerSaveScope: () => noop, waitForExternalSaves: async () => {},
      useEffect: fn => {const cleanup = fn(); if (cleanup) cleanups.push(cleanup);},
      AppState: {addEventListener: () => ({remove: noop})},
      markDraftDirty: noop, markDraftError: noop, markDraftSaved: noop, markDraftSaving: noop,
    };
    const autosave = new Function(...Object.keys(dependencies), autosaveSource +
      '\nreturn {useDurableAutosave,flushDurableAutosaves,flushVisitAutosavesStrict};')(...Object.values(dependencies));
    let writes = 0;
    const [,setValue] = autosave.useDurableAutosave('65', async value => {
      writes++; await repository.upsertReseauChamp('current-network', 't_dep_c', value);
    }, 60000);
    setValue('74');
    const flush = async () => {
      await autosave.flushVisitAutosavesStrict();
      assert.equal((await db.getFirstAsync("SELECT t_dep_c FROM reseaux WHERE id='current-network'")).t_dep_c, '74');
    };
    await makeRemove(flush)('current-network');
    for (const cleanup of cleanups.splice(0)) cleanup();
    await autosave.flushDurableAutosaves();
    assert.equal(writes, 1, 'pending debounce was drained once; unmount cannot save into removed row');
    assert.equal(rows.length, 0); assert.equal(cached.length, 0); assert.equal(notifications, 1);
    assert.equal((await repository.listerReseaux('current')).length, 0);
    assert.deepEqual(await db.getFirstAsync("SELECT * FROM reseaux WHERE id='old-network'"), oldNetwork);
    assert.deepEqual(await db.getAllAsync("SELECT * FROM attributs_libres WHERE entite_id='old-network'"), oldAttributes);
    assert.deepEqual(await db.getAllAsync("SELECT * FROM provenances WHERE entite_id='old-network'"), oldProvenances);
    assert.deepEqual(await db.getAllAsync('SELECT * FROM photos ORDER BY id'), photos);
    assert.equal((await db.getAllAsync("SELECT * FROM attributs_libres WHERE entite_id='current-network'")).length, 0);
    assert.equal((await db.getAllAsync("SELECT * FROM provenances WHERE entite_id='current-network'")).length, 0);
    const permanent = await db.getFirstAsync("SELECT * FROM reseaux_site WHERE id='permanent'");
    assert.equal(permanent.actif, 0); assert.equal(permanent.installation_id, 'local');
    assert.equal((await db.getAllAsync('PRAGMA foreign_key_check')).length, 0);
    await server.close(); server = databaseProcess(filename);
    assert.equal((await server.db.getAllAsync("SELECT * FROM reseaux WHERE visite_id='current'")).length, 0, 'removal persists after restart');
    assert.deepEqual(await server.db.getAllAsync('SELECT * FROM photos ORDER BY id'), photos);
    console.log('Network removal: flush/failure guard, cache, real migrated SQLite, restart, historical values/provenance/photos and retired permanent identity OK');
  } finally {
    for (const cleanup of cleanups) cleanup();
    await server.close(); fs.rmSync(dir, {recursive: true, force: true});
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
