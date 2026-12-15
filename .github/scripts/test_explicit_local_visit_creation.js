/** Browsing a cached local then explicitly creating a visit, using runtime services and real SQLite. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const root = path.resolve(__dirname, '../..');

function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map((m) => m[1]);
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) names.push(...match[1].split(',').map((s) => s.trim()).filter(Boolean));
  const script = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '').replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${script}\nreturn {${[...new Set(names)].join(',')}};`)(...Object.values(dependencies));
}
const transactionQueue = load('database/transactionQueue.js');
function databaseProcess(filename) {
  const child = spawn(process.env.PYTHON || 'python3', [path.join(__dirname, 'photo_sqlite_harness.py'), filename]);
  const pending = new Map(); let sequence = 0;
  child.stderr.pipe(process.stderr);
  child.on('error', (error) => { for (const waiter of pending.values()) waiter.reject(error); });
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const response = JSON.parse(line); const waiter = pending.get(response.id); pending.delete(response.id);
    if (!waiter) return;
    if (response.error) waiter.reject(new Error(response.error)); else waiter.resolve(response.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++sequence; pending.set(id, { resolve, reject }); child.stdin.write(JSON.stringify({ id, method, sql, params }) + '\n');
  });
  const db = transactionQueue.installerFileTransactions({
    getAllAsync: (sql, params) => send('all', sql, params),
    getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    runAsync: (sql, params) => send('run', sql, params), execAsync: (sql) => send('exec', sql),
    withTransactionAsync: async (work) => {
      await send('run', 'BEGIN');
      try { await work(); await send('run', 'COMMIT'); }
      catch (error) { await send('run', 'ROLLBACK'); throw error; }
    },
  });
  return { db, send, close: () => new Promise((resolve) => { child.once('exit', resolve); child.stdin.end(); }) };
}

function registry() {
  const data = load('data.js'); const XLSX = require('xlsx');
  return load('trameRegistry.js', {
    ...load('intranetStorageAliases.js'), ...data,
    ...load('remarTrame.js', load('templateExcelRemar.js')),
    ...load('reseauChaleurTrame.js', { TRAME_DATA: data.TRAME_DATA, TEMPLATE_RESEAU_CHALEUR_BASE64: 'fixture' }),
    TEMPLATE_EXCEL_BASE64: 'fixture', ...load('vmcTrame.js', { XLSX }),
    ...load('preAllumageTrame.js', { XLSX }), ...load('trameValidation.js'),
  });
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-explicit-visit-'));
  const filename = path.join(dir, 'visits.db');
  let server = databaseProcess(filename); let sequence = 0;
  const createId = () => `explicit-${++sequence}`;
  const getDb = async () => server.db;
  const trames = registry(); const aliases = load('intranetStorageAliases.js');
  const readings = load('releveMultiligne.js', load('relevePictos.js'));
  const miniChaufferie = load('miniChaufferieIntranet.js', { ...aliases, ...readings });
  const visitContext = load('visitTrameContext.js', { ...trames, ...miniChaufferie });
  const visitContextCopy = load('visitTrameCopyDb.js', { ...trames, ...visitContext, createId });
  const cache = load('symfonyApiCacheDb.js', { openAppDatabase: getDb, createId });
  const hierarchy = load('siteHierarchyDb.js');
  const inventory = load('intranetMaterialImportReconcile.js');
  const preparation = load('apiVisitPreparationDb.js', { getDb, createId, ...cache, ...hierarchy, ...inventory, ...miniChaufferie });
  const enrichment = load('apiLatestVisitFieldEnrichmentDb.js', { ...aliases, ...trames, createId, ...readings, ...miniChaufferie });
  const latest = load('apiLatestVisitImportDb.js', { getDb, createId, ...aliases, ...cache, ...hierarchy,
    ...preparation, ...trames, ...inventory, ...enrichment, ...miniChaufferie,
    // This fixture is ICPE. REMAR dynamic parsing has its own SQLite suite.
    importerRemarSymfonyMultiligne: async () => ({ imported: 0 }),
  });
  const noNetwork = async () => { throw new Error('Unexpected network request for cached creation'); };
  const structure = load('intranetStructureDb.js', { getDb, createId, ...hierarchy, ...preparation,
    createIntranetUploadId: createId, protectedRequest: noNetwork, syncClientPreparation: noNetwork });
  const selected = load('intranetSelectedTrame.js', { ...cache, ...structure, ...preparation, ...miniChaufferie, syncClientPreparation: noNetwork });
  const carry = load('visitCarryForwardDb.js', { ...trames, ...visitContext, ...visitContextCopy, createId, ...load('trameSemanticMesh.js', aliases) });
  const prefill = load('visitPrefillDb.js', { ...load('visitTime.js'), ...aliases, ...trames, ...visitContext, ...carry, ...load('boundedCache.js') });
  const snapshot = load('visitLatestSnapshotDb.js', { ...trames, ...visitContext, ...visitContextCopy, createId });
  const photoReferences = load('latestVisitPhotosDb.js', { openAppDatabase: getDb, ...load('latestVisitPhotoModel.js') });
  const removedFiles = [];
  const cleanup = load('entityManagementDb.js', { getDb,
    FileSystem: { documentDirectory: 'file:///fixture/', deleteAsync: async (uri) => { removedFiles.push(uri); } },
    supprimerCopiePhotoDocuments: async (uri) => { removedFiles.push(uri); }, supprimerImagePatrimoine: async () => {},
  });
  const background = [];
  const creationDependencies = { getDb, createId, ...trames, ...preparation, ...latest, ...selected,
    ...prefill, ...snapshot, ...cleanup,
    obtenirRacineMetra: async () => null, dossierVisiteMetra: async () => {},
    pinPhotoReferencesForVisit: (id) => { const task = photoReferences.pinPhotoReferencesForVisit(id); background.push(task); return task; },
  };
  const creation = load('visitCreationDb.js', creationDependencies);
  const visits = () => server.db.getAllAsync('SELECT * FROM visites ORDER BY id');
  const snapshotVisit = async (id) => ({
    visit: await server.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]),
    controls: await server.db.getAllAsync('SELECT * FROM controles_visite WHERE visite_id=? ORDER BY section_code,cle', [id]),
    remarks: await server.db.getAllAsync('SELECT * FROM remarques WHERE visite_id=? ORDER BY id', [id]),
    photos: await server.db.getAllAsync('SELECT * FROM photos WHERE visite_id=? ORDER BY id', [id]),
    notes: await server.db.getAllAsync('SELECT * FROM notes WHERE visite_id=?', [id]),
  });
  try {
    await server.send('migrate', '', [0, 57]);
    await server.db.execAsync(`INSERT INTO clients(id,nom) VALUES('c','Client');
      INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site');
      INSERT INTO installations(id,site_id,type_code,nom) VALUES('existing-local','s','chaufferie','Local déjà visité');
      INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut) VALUES('existing-visit','s','existing-local','vmc','2026-01-02','en_cours');
      INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES('existing-visit','vmc.fixture','État','N.S','Constat utilisateur existant');
      INSERT INTO remarques(id,visite_id,poste,prestation) VALUES('existing-remark','existing-visit','VMC','Réserve utilisateur existante');
      INSERT INTO photos(id,visite_id,entite_key,uri) VALUES('existing-photo','existing-visit','remarque||existing-remark','file:///fixture/visite-technique/photos/existing.jpg');
      INSERT INTO notes(visite_id,contenu) VALUES('existing-visit','Conclusion à conserver');
      INSERT INTO api_client_links(remote_client_id,local_client_id,nom,payload_json) VALUES('12','c','Client','{}');
      INSERT INTO api_site_links(remote_site_id,remote_client_id,local_site_id,nom,payload_json) VALUES('45','12','s','Site','{}');
      INSERT INTO api_client_site_links(remote_client_id,remote_site_id,local_site_id) VALUES('12','45','s');
      INSERT INTO api_structure_referential(remote_client_id,payload_json,synced_at) VALUES('12','{"trames":[{"id":1,"nom":"ICPE"}]}',datetime('now'));`);

    const definition = trames.obtenirTrame('icpe_v1');
    const [section, fields] = Object.entries(definition.ui.panels['p-conf-local']).find(([, rows]) => rows.some((f) => f.type === 'controle'));
    const control = fields.find((f) => f.type === 'controle');
    const storageSection = aliases.canonicalSectionCode('p-conf-local', section);
    const reference = {
      site: { id: '45', nom: 'Site' }, local: { id: '991', designation: 'Local consulté' },
      trame: { id: '1', nom: 'ICPE', categories: [{ id: '10', nom: definition.ui.labels['p-conf-local'],
        sousCategories: [{ id: '20', nom: section, criteres: [{ id: '30', nom: control.cle,
          avis: 'N.S', commentaire: 'Constat Intranet à reprendre', avisApplicable: true, visiteSourceId: '9001' }] }] }] },
      derniereVisite: { id: '9001', date: '2025-11-10', statut: 'Terminée' },
      materiels: [{ id: '501', categorie: 'Pompe', designation: 'Pompe ECS', nombre: '1', numeroMateriel: 'P-1', modele: 'P100', etat: 'Bon' }],
      remarques: [{ id: '601', poste: 'Entretien P2', prestation: 'Réserve historique à reprendre', delai: '3' }],
    };
    const emptyReference = { ...reference, local: { id: '992', designation: 'Local sans visite précédente' }, derniereVisite: null, materiels: [], remarques: [],
      trame: { id: '1', nom: 'ICPE', categories: [] } };
    for (const ref of [reference, emptyReference]) await server.db.runAsync(`INSERT INTO api_local_links(
      remote_local_id,remote_site_id,designation,remote_trame_id,remote_trame_nom,reference_json)
      VALUES(?,'45',?,'1','ICPE',?)`, [ref.local.id, ref.local.designation, JSON.stringify(ref)]);
    await photoReferences.cacheLatestVisitPhotosManifest('12', { client: { id: '12', nom: 'Client' }, sites: [{ site: { id: '45', nom: 'Site' }, locaux: [{
      local: reference.local, derniereVisite: reference.derniereVisite,
      photos: [{ id: 'photo-9001', description: 'Photo historique', disponible: true, tailleOctets: 123, typeMime: 'image/jpeg', cheminTelechargement: '/photos/photo-9001' }],
    }] }] });
    const oldManifest = await photoReferences.getCachedLatestVisitPhotosManifest('12');
    const photo = oldManifest.sites[0].locaux[0].photos[0];
    await photoReferences.markLatestVisitPhotoDownloaded('12', photo, 'file:///historical-photo.jpg', 123);
    const oldUserVisit = await snapshotVisit('existing-visit');

    // These are the services now used by plain site/local navigation. They
    // materialize identity only, even when a complete historical visit is cached.
    assert.equal(await cache.materializeCachedSite('45', '12'), 's');
    const installationId = await latest.materializeCachedLocalForSite('s', '991');
    assert.ok(installationId);
    assert.equal(await latest.materializeCachedLocalForSite('s', '991'), installationId, 'navigation remains idempotent');
    assert.deepEqual(await visits(), [oldUserVisit.visit], 'browsing adds neither a current visit nor an imported historical visit');
    assert.equal((await server.db.getFirstAsync('SELECT COUNT(*) AS n FROM equipements')).n, 0, 'identity navigation does not import observation/material rows');

    const options = { siteId: 's', installationId, trameId: 'icpe_v1', mode: 'complete',
      apiRemoteClientId: '12', apiRemoteLocalId: '991', apiRemoteTrameId: '1' };
    await assert.rejects(creation.creerVisiteProduction({ ...options, apiRemoteTrameId: '999' }), /absente du referentiel/);
    assert.deepEqual(await visits(), [oldUserVisit.visit], 'a rejected template choice creates no row');

    const currentId = await creation.creerVisiteProduction(options);
    await Promise.all(background.splice(0));
    const history = await server.db.getFirstAsync(`SELECT v.* FROM visites v JOIN provenances p ON p.entite_id=v.id
      WHERE p.entite_type='visite' AND p.origine='api_symfony' AND p.reference_externe='9001'
        AND p.details_json LIKE '%"sourceType":"imported_latest_visit"%'`);
    assert.ok(history); assert.notEqual(history.id, currentId);
    assert.equal(history.date_visite, '2025-11-10'); assert.equal(history.statut, 'terminee');
    const current = await server.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [currentId]);
    assert.equal(current.statut, 'en_cours'); assert.notEqual(current.date_visite, history.date_visite);
    assert.equal(current.installation_id, installationId); assert.equal(current.api_source_remote_visit_id, '9001');
    assert.equal((await visits()).length, 3, 'confirmation creates one current visit and imports one real historical reference');
    for (const id of [history.id, currentId]) {
      const saved = await server.db.getFirstAsync('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?', [id, storageSection, control.cle]);
      assert.deepEqual(saved, { avis: 'N.S', commentaire: 'Constat Intranet à reprendre' }, 'the previous control is ready before creation returns');
      assert.equal((await server.db.getFirstAsync('SELECT designation FROM materiel WHERE visite_id=?', [id])).designation, 'Pompe ECS');
    }
    const carried = await server.db.getFirstAsync('SELECT * FROM remarques WHERE visite_id=?', [currentId]);
    assert.equal(carried.prestation, 'Réserve historique à reprendre'); assert.equal(carried.reference_type, 'reserve_historique');
    assert.equal((await server.db.getFirstAsync('SELECT COUNT(*) AS n FROM photos WHERE visite_id=?', [currentId])).n, 0, 'historical photos remain separate evidence');
    const pinned = await server.db.getFirstAsync('SELECT * FROM api_visit_photo_references WHERE visite_id=?', [currentId]);
    assert.ok(pinned); assert.ok(pinned.payload_json.includes('photo-9001'), 'cached reference photos remain available after explicit creation');
    const photoRow = await server.db.getFirstAsync("SELECT local_uri FROM api_latest_visit_photos WHERE remote_photo_id='photo-9001'");
    assert.equal(photoRow.local_uri, 'file:///historical-photo.jpg');

    // The explicit imports remain available and idempotent. They must not
    // overwrite the new visit that the technician has now modified.
    await server.db.runAsync('UPDATE controles_visite SET commentaire=? WHERE visite_id=? AND section_code=? AND cle=?', ['Texte courant modifié', currentId, storageSection, control.cle]);
    const currentBeforeImport = await snapshotVisit(currentId);
    const imported = await latest.importLatestApiVisitForLocal('s', '991');
    assert.equal(imported.visiteId, history.id); assert.equal(imported.created, false);
    const batch = await latest.importLatestApiVisitsForSite('s', '45');
    assert.equal(batch.createdCount, 0); assert.equal(batch.importedCount, 1);
    assert.equal((await visits()).length, 3);
    assert.deepEqual(await snapshotVisit(currentId), currentBeforeImport, 'explicit history import preserves the edited current visit');
    assert.deepEqual(await snapshotVisit('existing-visit'), oldUserVisit, 'existing user visits and photos are untouched');

    const beforeFailure = await visits();
    const failingCreation = load('visitCreationDb.js', { ...creationDependencies,
      copyLatestSameTrameVisit: async () => { throw new Error('Fixture: preparation failed'); } });
    await assert.rejects(failingCreation.creerVisiteProduction(options), /preparation failed/);
    assert.deepEqual(await visits(), beforeFailure, 'failed creation removes only its own incomplete current visit');
    assert.deepEqual(await snapshotVisit(currentId), currentBeforeImport);
    assert.deepEqual(await snapshotVisit('existing-visit'), oldUserVisit);
    assert.equal((await server.db.getFirstAsync('SELECT id FROM visites WHERE id=?', [history.id])).id, history.id, 'historical reference survives failure cleanup');
    assert.deepEqual(removedFiles, [], 'no existing photo file is removed');

    const emptyInstallation = await latest.materializeCachedLocalForSite('s', '992');
    assert.equal((await visits()).length, 3, 'browsing a local without history also creates no visit');
    const firstId = await creation.creerVisiteProduction({ ...options, installationId: emptyInstallation, apiRemoteLocalId: '992' });
    await Promise.all(background.splice(0));
    assert.equal((await visits()).length, 4, 'first explicit visit creates exactly one row when no historical visit exists');
    assert.equal((await server.db.getFirstAsync('SELECT api_source_remote_visit_id FROM visites WHERE id=?', [firstId])).api_source_remote_visit_id, null);
    assert.equal((await server.db.getFirstAsync('SELECT COUNT(*) AS n FROM remarques WHERE visite_id=?', [firstId])).n, 0, 'another local receives no old reserve');

    const persisted = await visits();
    await server.close(); server = databaseProcess(filename);
    assert.deepEqual(await visits(), persisted, 'explicit creation and history persist after reopening SQLite');
    assert.deepEqual(await snapshotVisit('existing-visit'), oldUserVisit);
    assert.deepEqual(await server.db.getAllAsync('PRAGMA foreign_key_check'), []);
    console.log('PASS explicit local creation: identity-only browsing, rejected choice, real historical/current distinction, full prefill, photos retained, explicit import idempotence, failure cleanup and persistent existing visits.');
  } finally {
    await server.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
