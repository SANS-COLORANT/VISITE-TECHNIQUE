/** Real SQLite regression: refresh a visit's trame without moving its local. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const root = path.resolve(__dirname, '../..');
let checks = 0;
function check(condition, label) { assert.ok(condition, label); console.log(`OK ${++checks}: ${label}`); }
function load(file, dependencies = {}, selected = null, before = null) {
  let source = fs.readFileSync(path.join(root, file), 'utf8');
  if (before) source = source.slice(0, source.indexOf(before));
  const names = selected || [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map((m) => m[1]);
  const script = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '').replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${script}\nreturn {${[...new Set(names)].join(',')}};`)(...Object.values(dependencies));
}
function databaseProcess(filename) {
  const child = spawn('python3', [path.join(__dirname, 'photo_sqlite_harness.py'), filename], { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map(); let seq = 0;
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const response = JSON.parse(line), waiter = pending.get(response.id);
    if (!waiter) return;
    pending.delete(response.id);
    if (response.error) waiter.reject(new Error(response.error)); else waiter.resolve(response.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    child.stdin.write(JSON.stringify({ id, method, sql, params }) + '\n');
  });
  const db = { getAllAsync: (sql, params) => send('all', sql, params),
    getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    runAsync: (sql, params) => send('run', sql, params), execAsync: (sql) => send('exec', sql) };
  db.withTransactionAsync = async (fn) => {
    await send('run', 'BEGIN');
    try { const result = await fn(); await send('run', 'COMMIT'); return result; }
    catch (error) { await send('run', 'ROLLBACK'); throw error; }
  };
  return { db, send, close: () => new Promise((resolve) => {
    if (child.exitCode !== null) return resolve(); child.once('exit', resolve); child.stdin.end();
  }) };
}
const trame = (id, nom) => ({ id, nom, categories: [{ id: '10', nom: 'Contrôles', sousCategories: [
  { id: '20', nom: 'Sous', criteres: [{ id: '100', nom: 'Contrôle A', avisApplicable: true }] },
] }] });
const icpe = trame('3', 'ICPE'), vmc = trame('9', 'VMC'), remar = trame('16', 'REMAR COMPLÈTE');
const oldMaterial = { id: '700', categorie: 'PRODUCTION CHAUD', nombre: '1', designation: 'Chaudière', etat: 'Bon' };
const ref = (localId, remoteTrame = icpe, latest = '812') => ({
  local: { id: String(localId), designation: `Local ${localId}` }, site: { id: '45', nom: 'Site Alpha' },
  trame: remoteTrame, derniereVisite: latest == null ? null : { id: latest },
  materiels: [oldMaterial], notes: [{ texte: 'Référence historique' }], remarques: [],
});

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-binding-refresh-'));
  const server = databaseProcess(path.join(dir, 'binding.db'));
  const db = server.db;
  try {
    await server.send('migrate', '', [0, 39]);
    await db.execAsync(`
      INSERT INTO clients(id,nom) VALUES('client','Client Alpha');
      INSERT INTO sites(id,client_id,nom_site) VALUES('site','client','Site Alpha');
      INSERT INTO installations(id,site_id,type_code,nom,actif)
        VALUES('installation','site','installation_technique','Chaufferie',1),
              ('orphan-installation','site','installation_technique','Local à rattacher',1);
      INSERT INTO api_client_links(remote_client_id,local_client_id,nom,autorise,payload_json)
        VALUES('12','client','Client Alpha',1,'{}');
      INSERT INTO api_site_links(remote_site_id,remote_client_id,local_site_id,nom,payload_json)
        VALUES('45','12','site','Site Alpha','{}');
      INSERT INTO api_client_site_links(remote_client_id,remote_site_id,local_site_id)
        VALUES('12','45','site');
    `);
    await db.runAsync(`INSERT INTO api_local_links(remote_local_id,remote_site_id,local_installation_id,
      designation,remote_trame_id,remote_trame_nom,derniere_visite_id,criteria_count,reference_json)
      VALUES('501','45','installation','Chaufferie','9','VMC','812',1,?)`, [JSON.stringify(ref('501', vmc))]);
    await db.runAsync(`INSERT INTO api_local_links(remote_local_id,remote_site_id,designation,
      remote_trame_id,remote_trame_nom,derniere_visite_id,criteria_count,reference_json)
      VALUES('502','45','Local à rattacher','3','ICPE','812',1,?)`, [JSON.stringify(ref('502'))]);
    let ids = 0;
    const miniChaufferie = load('miniChaufferieIntranet.js', load('intranetStorageAliases.js'));
    const { mapRemoteTrameToLocal } = load('apiVisitPreparationDb.js', miniChaufferie);
    const binding = load('intranetVisitBindingDb.js', { getDb: async () => db,
      createId: () => `refresh-binding-${++ids}`, mapRemoteTrameToLocal });
    const addStaleVisit = async (id, latest = '812') => {
      await db.runAsync(`INSERT INTO visites(id,site_id,installation_id,trame_id,statut,date_visite,
        api_remote_client_id,api_remote_local_id,api_remote_trame_id,api_source_remote_visit_id)
        VALUES(?,'site','installation','icpe_v1','terminee','2026-12-01','12','501','9',?)`, [id, latest]);
      await db.runAsync(`INSERT INTO champs_visite(visite_id,section_code,cle,valeur)
        VALUES(?,'p-infos.general','Trame utilisée','ICPE')`, [id]);
      await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json)
        VALUES(?,'visite',?,'api_symfony','501',?)`, [`source-${id}`, id,
        JSON.stringify({ ...ref('501', vmc, latest), sourceType: 'preparation_visite', remoteLocalId: '501' })]);
    };
    await addStaleVisit('stale-visit');
    await db.execAsync(`
      INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire)
        VALUES('stale-visit','test.sous','Contrôle A','S','Constat conservé');
      INSERT INTO materiel(id,visite_id,categorie,nombre,designation,etat)
        VALUES('material','stale-visit','PRODUCTION CHAUD','1','Chaudière','Bon');
      INSERT INTO reseaux(id,visite_id,ordre,nom_reseau,t_dep_c)
        VALUES('network','stale-visit',1,'Chauffage étage','72');
      INSERT INTO compteurs(id,visite_id,label,valeur,unite)
        VALUES('meter','stale-visit','Compteur de contrôle','123','m³');
      INSERT INTO photos(id,visite_id,uri,label) VALUES('photo','stale-visit','file:///photo.jpg','Photo conservée');
      INSERT INTO notes(visite_id,contenu) VALUES('stale-visit','Note terrain conservée');
      INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json)
        VALUES('source-network','reseau','network','api_symfony','200','{"categoryId":"10","subCategoryId":"20"}'),
              ('source-material','materiel','material','api_symfony','700','{"designation":"Chaudière"}');
    `);
    const preserved = async () => {
      const state = {};
      for (const table of ['champs_visite', 'controles_visite', 'materiel', 'reseaux', 'compteurs', 'photos', 'notes'])
        state[table] = await db.getAllAsync(`SELECT * FROM ${table} WHERE visite_id='stale-visit' ORDER BY rowid`);
      state.provenances = await db.getAllAsync("SELECT * FROM provenances WHERE id IN ('source-stale-visit','source-network','source-material') ORDER BY id");
      return state;
    };
    const before = await preserved();
    await assert.rejects(() => binding.bindVisitToImportedClientTarget('stale-visit'),
      (error) => error.code === 'intranet_reference_refresh_required' && error.remoteLocalId === '501');
    check(true, 'reproduces incompatible frozen preparation on known local 501');

    const calls = [];
    let filtered = { ...ref('501'), materiels: [{ ...oldMaterial, designation: 'Nom distant actualisé' }] };
    let payloadOverride = null;
    const sync = load('IntranetVisitSync.js', {
      ...binding, getDb: async () => db, mapRemoteTrameToLocal,
      COLORS: { inkSoft: '#6B6B66' },
      getCachedStructureReferential: async () => ({ trames: [icpe, vmc, remar] }),
      syncStructureReferential: async () => ({ trames: [icpe, vmc, remar] }),
      syncClientPreparation: async (clientId, trameId, options) => {
        calls.push({ clientId, trameId, options });
        if (!trameId) return { client: { id: '12' }, visites: [ref('501', vmc), ref('502')] };
        if (payloadOverride) return payloadOverride;
        return { client: { id: '12' }, visites: trameId === '16' ? [ref('502', remar)] : [filtered] };
      },
    }, ['bindSameImportedClient', 'refreshVisitIntranetBindingOptions', 'localBindingFeedback'],
    'export function IntranetVisitSyncControl(');

    const target = await sync.bindSameImportedClient('stale-visit');
    check(target.remoteLocalId === '501' && target.trameName === 'ICPE',
      'actual send flow repairs the trame of the same identified local');
    check(calls.length === 2 && !calls[0].trameId && calls[1].trameId === '3' &&
      calls[1].options.cacheResult === false, 'repair uses filtered GET by resolved official trame ID without replacing client cache');
    assert.deepEqual(await preserved(), before);
    check(true, 'repair preserves fields, controls, networks, meters, materials, photos, notes and their original provenance byte for byte');
    const currentBinding = JSON.parse((await db.getFirstAsync("SELECT details_json FROM provenances WHERE entite_id='stale-visit' AND details_json LIKE '%\"sourceType\":\"upload_binding\"%'")).details_json);
    check(currentBinding.materiels[0].designation === 'Chaudière' && currentBinding.trame.id === '3',
      'different remote material listing neither blocks trame repair nor silently replaces original reference inventory');
    check((await db.getFirstAsync("SELECT remote_trame_id FROM api_local_links WHERE remote_local_id='501'")).remote_trame_id === '9',
      'the shared local cache keeps its original trame for other visits');
    const second = await sync.bindSameImportedClient('stale-visit');
    check(second.remoteLocalId === '501' && calls.length === 2,
      'subsequent sends reuse the corrected per-visit reference without another GET');

    const aliases = load('intranetStorageAliases.js');
    const payload = load('intranetVisitPayload.js', { getDb: async () => db,
      obtenirTrame: () => ({ id: 'icpe_v1', ui: { labels: { 'p-test': 'Contrôles' },
        panels: { 'p-test': { Sous: [{ cle: 'Contrôle A', type: 'controle' }] } } } }),
      candidateStorageCodes: aliases.candidateSectionCodes, candidateStoredValue: aliases.resolveAliasValue,
    });
    const wire = (await payload.buildIntranetVisitPayload('stale-visit', '11111111-1111-4111-8111-111111111111')).payload.visites[0];
    check(wire.localId === 501 && wire.trameId === 3 && wire.derniereVisiteIdSource === 812 &&
      wire.criteres[0].avis === 'S' && wire.criteres[0].commentaire === 'Constat conservé',
      'production payload serializes the repaired trame, original source lock and actual current observations');

    await addStaleVisit('source-conflict');
    const conflictBefore = await db.getAllAsync("SELECT * FROM provenances WHERE entite_id='source-conflict'");
    filtered = ref('501', icpe, '813');
    await assert.rejects(() => sync.bindSameImportedClient('source-conflict'), (error) => error.code === 'selected_trame_latest_conflict');
    assert.deepEqual(await db.getAllAsync("SELECT * FROM provenances WHERE entite_id='source-conflict'"), conflictBefore);
    check(true, 'newer remote visit blocks the refresh without overwriting original source provenance');
    await addStaleVisit('source-null', null);
    filtered = ref('501', icpe, '812');
    await assert.rejects(() => sync.bindSameImportedClient('source-null'), (error) => error.code === 'selected_trame_latest_conflict');
    check((await db.getFirstAsync("SELECT api_source_remote_visit_id FROM visites WHERE id='source-null'")).api_source_remote_visit_id === null,
      'a frozen null last-visit source is not advanced silently to an existing visit');

    await addStaleVisit('invalid-reference');
    const preparedTarget = { remoteClientId: '12', remoteSiteId: '45', remoteLocalId: '501', expectedRemoteTrameId: '3' };
    for (const bad of [ref('502'), { ...ref('501'), site: { id: '46' } }, ref('501', vmc)]) {
      await assert.rejects(() => binding.bindVisitToIntranetTarget('invalid-reference', { ...preparedTarget, preparedReference: bad }),
        (error) => error.code === 'selected_trame_binding_mismatch');
    }
    check(true, 'reference must match exact selected local, site and official trame ID');
    payloadOverride = { client: { id: '99' }, visites: [ref('501')] };
    await assert.rejects(() => sync.bindSameImportedClient('invalid-reference'), (error) => error.code === 'selected_trame_binding_mismatch');
    payloadOverride = { client: { id: '12' }, visites: [ref('501'), ref('501')] };
    await assert.rejects(() => sync.bindSameImportedClient('invalid-reference'), /Plusieurs préparations/);
    payloadOverride = { client: { id: '12' }, visites: [ref('501', vmc)] };
    await assert.rejects(() => sync.bindSameImportedClient('invalid-reference'), /trame demandée n’est pas publiée/);
    payloadOverride = null;
    check(true, 'wrong-client, duplicate and ignored-filter GET responses cannot repair a binding');

    await db.execAsync(`INSERT INTO visites(id,site_id,installation_id,trame_id,statut,date_visite)
      VALUES('crous-orphan','site','orphan-installation','remar_v1','terminee','2026-12-01');
      INSERT INTO champs_visite(visite_id,section_code,cle,valeur)
      VALUES('crous-orphan','p-infos.general','Trame utilisée','TRAME REMAR');`);
    const choices = await sync.refreshVisitIntranetBindingOptions('crous-orphan');
    check(choices.locals.find((local) => local.remote_local_id === '502')?.compatible && !choices.suggestedLocalId,
      'ancienne visite explicit chooser offers the published REMAR reference despite an ICPE cache, without guessing a local');
    check((await db.getFirstAsync("SELECT api_remote_local_id FROM visites WHERE id='crous-orphan'")).api_remote_local_id == null,
      'loading local choices never binds the orphan visit');
    const selected = choices.locals.find((local) => local.remote_local_id === '502');
    await binding.bindVisitToIntranetTarget('crous-orphan', {
      remoteClientId: choices.selectedClientId, remoteSiteId: choices.selectedSiteId,
      remoteLocalId: selected.remote_local_id, preparedReference: selected.preparedReference,
      expectedRemoteTrameId: choices.preparation.remoteTrameId,
    });
    check((await db.getFirstAsync("SELECT api_remote_local_id,api_remote_trame_id FROM visites WHERE id='crous-orphan'")).api_remote_trame_id === '16' &&
      (await db.getFirstAsync("SELECT local_installation_id FROM api_local_links WHERE remote_local_id='502'")).local_installation_id === 'orphan-installation',
      'explicit technician choice binds the orphan to the verified local and persists its physical identity');

    await db.runAsync(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status)
      VALUES('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','stale-visit','12','{"frozen":true}',15,'retry')`);
    const queued = await db.getFirstAsync("SELECT * FROM api_visit_outbox WHERE visite_id='stale-visit'");
    const visitBefore = await db.getFirstAsync("SELECT * FROM visites WHERE id='stale-visit'");
    await assert.rejects(() => binding.bindVisitToIntranetTarget('stale-visit', {
      ...preparedTarget, preparedReference: ref('501'),
    }), /possède déjà un envoi/);
    assert.deepEqual(await db.getFirstAsync("SELECT * FROM api_visit_outbox WHERE visite_id='stale-visit'"), queued);
    assert.deepEqual(await db.getFirstAsync("SELECT * FROM visites WHERE id='stale-visit'"), visitBefore);
    check(true, 'pending retry retains identical outbox payload, idempotency ID, source and destination');

    const repeated = new Error('Deux réseaux sans correspondance');
    repeated.issues = ['Deux réseaux sans correspondance', 'Deux réseaux sans correspondance'];
    check(sync.localBindingFeedback(repeated) === 'Deux réseaux sans correspondance', 'local error message is not repeated as the first numbered reason');
    check((await db.getAllAsync('PRAGMA foreign_key_check')).length === 0, 'all SQLite foreign keys remain valid');
    console.log(`\n${checks} binding refresh checks passed (real SQLite and production runtime/payload).`);
  } finally { await server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
