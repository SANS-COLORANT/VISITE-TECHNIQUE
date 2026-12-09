/** Historical material recovery and editable-draft retention (production code, real SQLite). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readline = require('node:readline');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');

function databaseProcess(filename) {
  const child = spawn('python3', [path.join(__dirname, 'photo_sqlite_harness.py'), filename], { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map(); let seq = 0;
  readline.createInterface({ input: child.stdout }).on('line', line => {
    const response = JSON.parse(line), waiter = pending.get(response.id);
    pending.delete(response.id);
    if (response.error) waiter.reject(new Error(response.error)); else waiter.resolve(response.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    child.stdin.write(JSON.stringify({ id, method, sql, params }) + '\n');
  });
  const db = { getAllAsync: (sql, params) => send('all', sql, params),
    getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    runAsync: (sql, params) => send('run', sql, params), execAsync: sql => send('exec', sql) };
  return { db, send, close: () => new Promise(resolve => { child.once('exit', resolve); child.stdin.end(); }) };
}

function materialBuilder() {
  const source = fs.readFileSync(path.join(root, 'intranetVisitPayload.js'), 'utf8')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(source + '\nreturn buildMaterials;')();
}

// Execute the actual sheet-close callback without mounting React Native.
// A failed allSettled write must keep the same editable sheet mounted.
function sheetCallbacks(dependencies) {
  const source = fs.readFileSync(path.join(root, 'GuidedEquipmentPanel.js'), 'utf8');
  const start = source.indexOf('const fermerFiche=useCallback(');
  const end = source.indexOf('},[materiel,ficheId,charger,sections]);', start);
  assert.ok(start >= 0 && end > start, 'equipment sheet close callback exists');
  const callback = source.slice(start, end + '},[materiel,ficheId,charger,sections]);'.length);
  return new Function('useCallback', ...Object.keys(dependencies), callback + '\nreturn fermerFiche;')(
    fn => fn, ...Object.values(dependencies));
}

async function checkDraftClose() {
  const events = [];
  let release;
  const pendingWrite = new Promise(resolve => { release = resolve; });
  const dependencies = {
    materiel: [{ id: 'm15', categorie: 'Pompe' }], ficheId: 'm15',
    flushDurableAutosaves: () => pendingWrite,
    charger: async () => { events.push('reload'); },
    setFicheId: id => events.push(['sheet', id]),
    sections: { open: ids => events.push(['sections', ids]) },
    Alert: { alert: (title, message) => events.push(['alert', title, message]) },
  };
  const closing = sheetCallbacks(dependencies)();
  await Promise.resolve();
  assert.deepEqual(events, [], 'pending designation write keeps the sheet and draft mounted');
  release([{ status: 'fulfilled' }]);
  await closing;
  assert.deepEqual(events.slice(0, 2), ['reload', ['sheet', null]], 'saved designation reloads before sheet closes');

  events.length = 0;
  await sheetCallbacks({ ...dependencies, flushDurableAutosaves: async () => [
    { status: 'fulfilled' }, { status: 'rejected', reason: new Error('disque plein') },
  ] })();
  assert.deepEqual(events, [['alert', 'Sauvegarde impossible', 'disque plein']],
    'allSettled rejection is surfaced and does not unmount the editable draft');

  events.length = 0;
  await sheetCallbacks({ ...dependencies, flushDurableAutosaves: async () => [],
    charger: async () => { throw new Error('lecture impossible'); },
  })();
  assert.deepEqual(events, [['alert', 'Sauvegarde impossible', 'lecture impossible']],
    'reload failure retains the sheet for recovery');
}

async function main() {
  await checkDraftClose();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-material-recovery-'));
  const filename = path.join(dir, 'material.db');
  let server = databaseProcess(filename);
  try {
    await server.send('migrate', '', [0, 39]);
    await server.db.execAsync(`
      INSERT INTO clients(id,nom) VALUES('c','Client');
      INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site');
      INSERT INTO installations(id,site_id,type_code,nom) VALUES('i','s','chaufferie','Local'),('other','s','chaufferie','Autre local');
      INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut)
        VALUES('v','s','i','icpe_v1','2026-02-01','terminee');
      INSERT INTO equipements(id,installation_id,type_code,designation,statut)
        VALUES('retired','i','Pompe','Pompe historique','retire'),
              ('active','i','Pompe','Pompe active','actif'),
              ('foreign','other','Pompe','Pompe autre local','retire');
    `);
    for (let index = 1; index <= 14; index += 1) {
      await server.db.runAsync(`INSERT INTO materiel(id,visite_id,categorie,nombre,designation,marque,etat)
        VALUES(?,'v','Pompe','1',?,'Marque','Bon')`, [`m${String(index).padStart(2, '0')}`, `Pompe ${index}`]);
    }
    await server.db.execAsync(`
      INSERT INTO materiel(id,visite_id,categorie,nombre,designation,numero_materiel,caracteristiques,etat)
        VALUES('m15','v','Pompe','1','  ','P-15','Caractéristiques à conserver','Bon');
      INSERT INTO materiel(id,visite_id,equipement_id,categorie,nombre,designation,etat)
        VALUES('m16','v','retired','Pompe','1','','Bon'),
              ('m17','v','active','Pompe','1',NULL,'Bon'),
              ('m18','v','foreign','Pompe','1','','Bon'),
              ('m19','v','retired','Pompe','1','Nom saisi pendant la visite','Bon');
    `);
    const original = await server.db.getAllAsync('SELECT * FROM materiel ORDER BY id');
    const buildMaterials = materialBuilder(), issues = [];
    const payload = await buildMaterials(server.db, 'v', 19, issues);
    assert.equal(payload.materiels.length, 19, 'a blank label never silently removes real material');
    assert.equal(payload.materiels[14].designation, null, 'no invented label from category or serial number');
    assert.equal(payload.materiels[14].numeroMateriel, 'P-15');
    assert.equal(payload.materiels[14].caracteristiques, 'Caractéristiques à conserver');
    assert.ok(issues.some(issue => issue.startsWith('Matériel 15 / désignation') && issue.includes('Désignations à compléter') && issue.includes('m15')),
      'missing designation points to exact listing position, UI repair and material identity');
    assert.equal(payload.materiels[15].designation, 'Pompe historique', 'retirement does not erase identity from an old visit');
    assert.equal(payload.materiels[16].designation, 'Pompe active', 'active same-installation recovery remains valid');
    assert.equal(payload.materiels[17].designation, null, 'foreign-installation identity is never reused');
    assert.equal(payload.materiels[18].designation, 'Nom saisi pendant la visite', 'visit snapshot takes priority over current inventory');
    assert.equal(issues.length, 2, 'only unresolved names block export');
    assert.deepEqual(await server.db.getAllAsync('SELECT * FROM materiel ORDER BY id'), original, 'payload recovery never changes stored snapshots');
    assert.equal((await server.db.getFirstAsync("SELECT statut FROM equipements WHERE id='retired'")).statut, 'retire', 'export never reactivates old equipment');

    // The local edit uses the actual persistence method, then survives reopen.
    const equipmentSource = fs.readFileSync(path.join(root, 'persistentEquipmentDb.js'), 'utf8')
      .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
      .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
    const save = new Function('openAppDatabase', 'createId', equipmentSource + '\nreturn upsertMaterielPersistant;')(
      async () => server.db, () => 'unused');
    await save('m15', 'designation', 'Pompe secondaire');
    await server.close(); server = databaseProcess(filename);
    const after = await buildMaterials(server.db, 'v', 19, []);
    assert.equal(after.materiels[14].designation, 'Pompe secondaire', 'a repaired designation persists across restart and reaches payload');
    assert.equal(after.materiels[14].numeroMateriel, 'P-15');
    assert.equal((await server.db.getAllAsync('PRAGMA foreign_key_check')).length, 0);
    console.log('Material recovery: historical/active identity, local isolation, position 15 repair, no lost rows, durable edit and failed-save retention: PASS');
  } finally {
    await server.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
