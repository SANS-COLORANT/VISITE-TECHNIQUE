/** Executable contract tests for METRA -> Intranet visit uploads.
 * Production serializer/outbox code is executed against real SQLite. Network
 * and Android UUID generation are mocked so CI does not need the real server.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
let checks = 0;
function check(condition, label) { assert.ok(condition, label); checks += 1; console.log(`OK ${checks}: ${label}`); }
function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map((m) => m[1]);
  const script = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '').replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${script}\nreturn {${[...new Set(names)].join(',')}};`)(...Object.values(dependencies));
}
function databaseProcess(filename) {
  const child = spawn('python3', [path.join(__dirname, 'photo_sqlite_harness.py'), filename], { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map(); let seq = 0;
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const response = JSON.parse(line), waiter = pending.get(response.id); if (!waiter) return; pending.delete(response.id);
    if (response.error) waiter.reject(new Error(response.error)); else waiter.resolve(response.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject }); child.stdin.write(JSON.stringify({ id, method, sql, params }) + '\n');
  });
  const db = { getAllAsync: (sql, params) => send('all', sql, params), getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    runAsync: (sql, params) => send('run', sql, params), execAsync: (sql) => send('exec', sql) };
  db.withExclusiveTransactionAsync = async (fn) => { await send('run', 'BEGIN'); try { const result = await fn(db); await send('run', 'COMMIT'); return result; } catch (e) { await send('run', 'ROLLBACK'); throw e; } };
  db.withTransactionAsync = (fn) => db.withExclusiveTransactionAsync(() => fn());
  return { db, send, close: () => new Promise((resolve) => { if (child.exitCode !== null) return resolve(); child.once("exit", resolve); child.stdin.end(); }) };
}
// The transport suite has always simulated native photo I/O. Snapshot tests
// additionally need stable bytes and real copy semantics for the two fixtures.
function snapshotFilesystem() {
  const files = new Map(['file:///public.jpg', 'file:///private.jpg'].map(uri => [uri, Buffer.from(`fixture:${uri}`)]));
  return {
    documentDirectory: 'file:///fixture/',
    makeDirectoryAsync: async () => {},
    getInfoAsync: async uri => files.has(uri) ? { exists: true, isDirectory: false,
      size: files.get(uri).length, md5: crypto.createHash('md5').update(files.get(uri)).digest('hex') } : { exists: false },
    copyAsync: async ({ from, to }) => {
      assert.ok(files.has(from), `Snapshot fixture file exists: ${from}`);
      files.set(to, Buffer.from(files.get(from)));
    },
    deleteAsync: async uri => { files.delete(uri); for (const name of [...files.keys()]) if (name.startsWith(`${uri.replace(/\/$/, '')}/`)) files.delete(name); },
  };
}
const localTrame = { id: 'icpe_v1',
  // Fixture réaliste : les trames ICPE/RCU déclarent leurs réseaux et le
  // relevé spécialisé. Le moteur Intranet n'infère plus ces options de l'id.
  excel: { networks: { exportOffsets: { t_ext_c: 0, t_dep_c: 1, nom_reseau: 2 } } },
  ui: { specialPanels: ['p-regulation', 'p-releves'], labels: { 'p-test': 'Contrôles', 'p-releves': 'Relevés' }, panels: {
  'p-test': { Sous: [{ cle: 'Contrôle A', type: 'controle' }, { cle: 'Champ B', type: 'champ' }] },
  'p-releves': { 'Relevés': [{ cle: 'Index Gaz (m³)', type: 'champ' }] },
} } };
const remoteTrame = { id: '3', nom: 'ICPE', categories: [
  { id: '10', nom: 'Contrôles', sousCategories: [{ id: '20', nom: 'Sous', criteres: [
    { id: '100', nom: 'Contrôle A', avisApplicable: true }, { id: '101', nom: 'Champ B', avisApplicable: false },
  ] }] },
  { id: '11', nom: 'Régulation', sousCategories: [
    { id: '21', nom: 'Réseau n°1', criteres: [
      { id: '102', nom: 'T ext °C', avisApplicable: false }, { id: '103', nom: 'T dep °C', avisApplicable: false },
    ] },
    { id: '23', nom: 'Réseau n°2', criteres: [
      { id: '105', nom: 'T ext °C', avisApplicable: false }, { id: '106', nom: 'T dep °C', avisApplicable: false },
    ] },
    { id: '24', nom: 'Réseau n°3', criteres: [
      { id: '107', nom: 'T ext °C', avisApplicable: false }, { id: '108', nom: 'T dep °C', avisApplicable: false },
    ] },
  ] },
  { id: '12', nom: 'Relevés', sousCategories: [{ id: '22', nom: 'Relevés', criteres: [
    { id: '104', nom: 'Index Gaz (m³)', avisApplicable: false },
  ] }] },
] };
const remoteMaterial = { id: 1, categorie: 'PRODUCTION CHAUD', nombre: '2', designation: 'Chaudière gaz',
  numeroMateriel: 'CHA-001', reseauDesservi: 'Bâtiment A', marque: 'Exemple', modele: 'G500',
  caracteristiques: '500 kW', annee: '2019', etat: 'Bon' };
const context = { schemaVersion: 3, sourceType: 'preparation_visite', remoteLocalId: '501', site: { id: '45', nom: 'Site A' },
  derniereVisite: { id: '812', date: '2026-09-01' }, trame: remoteTrame, materiels: [remoteMaterial] };

async function seed(db, id = 'visit-1') {
  await db.execAsync(`
    INSERT OR IGNORE INTO clients(id,nom) VALUES('client-local','Client test');
    INSERT OR IGNORE INTO sites(id,client_id,nom_site) VALUES('site-local','client-local','Site A');
    INSERT INTO visites(id,site_id,date_visite,statut,trame_id,api_remote_local_id,api_remote_client_id,api_remote_trame_id,api_source_remote_visit_id)
      VALUES('${id}','site-local','2026-09-10','terminee','icpe_v1','501','12','3','812');
    INSERT OR IGNORE INTO api_client_links(remote_client_id,local_client_id,nom,payload_json) VALUES('12','client-local','Client test','{}');
    INSERT OR IGNORE INTO api_site_links(remote_site_id,remote_client_id,local_site_id,nom,payload_json) VALUES('45','12','site-local','Site A','{}');
    INSERT OR IGNORE INTO api_client_site_links(remote_client_id,remote_site_id,local_site_id) VALUES('12','45','site-local');
    INSERT OR IGNORE INTO api_local_links(remote_local_id,remote_site_id,designation,reference_json) VALUES('501','45','Chaufferie','{}');
    INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES('${id}','test.sous','Contrôle A','N.S','');
    INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES('${id}','test.sous','Champ B','Valeur actuelle');
    INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES('${id}','releves.relevs','Index Gaz (m³)','ANCIEN INDEX');
    INSERT INTO reseaux(id,visite_id,ordre,nom_reseau,t_ext_c,t_dep_c) VALUES('network-${id}','${id}',0,'Chauffage bâtiment A','5','55');
    INSERT INTO compteurs(id,visite_id,label,unite,valeur) VALUES('meter-${id}','${id}','Index Gaz','m³','456');
    INSERT INTO materiel(id,visite_id,categorie,nombre,designation,numero_materiel,reseau_desservi,marque,modele,caracteristiques,annee,etat)
      VALUES('material-${id}','${id}','PRODUCTION CHAUD','2','Chaudière gaz','CHA-001','Bâtiment A','Exemple','G500','500 kW','2019','Bon');
    INSERT INTO remarques(id,visite_id,poste,prestation,estimatif,origine,intranet_date_reserve,intranet_delai,intranet_etat_avancement)
      VALUES('remark-${id}','${id}','Chaufferie','Remplacer le vase','1500','Manuelle','2026-09-10','2026-10-15','En cours');
    INSERT OR REPLACE INTO notes(visite_id,contenu) VALUES('${id}','Prévoir accès');
  `);
  await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json) VALUES(?, 'visite', ?, 'api_symfony', '501', ?)`,
    [`prov-${id}`, id, JSON.stringify(context)]);
  await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json) VALUES(?, 'reseau', ?, 'api_symfony', ?, ?)`,
    [`prov-network-${id}`, `network-${id}`, `812:network:11:21`, JSON.stringify({ sourceType: 'latest_known_preparation_network', remoteCategoryId: '11', remoteSubCategoryId: '21' })]);
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-upload-test-'));
  const upgrade = databaseProcess(path.join(dir, 'upgrade.db'));
  try {
    await upgrade.send('migrate', '', [0, 32]);
    await upgrade.db.execAsync(`INSERT INTO clients(id,nom) VALUES('old-client','Ancien'); INSERT INTO sites(id,client_id,nom_site) VALUES('old-site','old-client','Ancien site'); INSERT INTO visites(id,site_id,statut,trame_id) VALUES('old-visit','old-site','terminee','icpe_v1'); INSERT INTO remarques(id,visite_id,poste,prestation,delai,origine) VALUES('old-remark','old-visit','Poste','Réserve existante',3,'Manuelle');`);
    await upgrade.send('migrate', '', [32, 33]);
    const old = await upgrade.db.getFirstAsync(`SELECT v.id,r.prestation,r.delai,r.intranet_delai FROM visites v JOIN remarques r ON r.visite_id=v.id WHERE v.id='old-visit'`);
    check(old?.prestation === 'Réserve existante' && Number(old.delai) === 3 && old.intranet_delai == null, 'migration 32 -> 33 preserves existing visits/reserves and does not reinterpret delay months');
  } finally { upgrade.close(); }

  const server = databaseProcess(path.join(dir, 'upload.db'));
  try {
    await server.send('migrate', '', [0, 58]);
    check((await server.db.getAllAsync("SELECT name FROM sqlite_master WHERE name='api_visit_outbox'")).length === 1, 'fresh database includes upload and snapshot migrations through version 058');
    await seed(server.db);
    const storageAliases = load('intranetStorageAliases.js');
    const payloadModule = load('intranetVisitPayload.js', { ...load('releveMultiligne.js', { pictoTemperature: load('relevePictos.js').pictoTemperature }), getDb: async () => server.db, obtenirTrame: () => localTrame, candidateStorageCodes: storageAliases.candidateSectionCodes, candidateStoredValue: storageAliases.resolveAliasValue });
    let snapshotIds = 0;
    const snapshotDependencies = load('intranetVisitSnapshotDb.js', {
      cheminMediaRelatif: load('backupPolicy.js').cheminMediaRelatif,
      FileSystem: snapshotFilesystem(), getDb: async () => server.db,
      createId: () => `upload-snapshot-${++snapshotIds}`,
      buildIntranetVisitPayload: payloadModule.buildIntranetVisitPayload,
      notifyVisitLocalChange: () => {},
    });
    const photoState = load('intranetVisitPhotoOutboxDb.js', {
      getDb: async () => server.db, ...snapshotDependencies,
      inspectIntranetCriterionCandidate: payloadModule.inspectIntranetCriterionCandidate,
    });
    const prepared = await payloadModule.buildIntranetVisitPayload('visit-1', '11111111-1111-4111-8111-111111111111');
    check(Object.keys(prepared.payload).join(',') === 'envoiId,visites', 'root contains only the exact contract keys');
    const wire = prepared.payload.visites[0];
    check(Object.keys(wire).join(',') === 'localId,trameId,derniereVisiteIdSource,date,statut,criteres,remarques,materiels,notes', 'visit contains only the exact contract keys');
    check(wire.localId === 501 && wire.trameId === 3 && wire.derniereVisiteIdSource === 812, 'frozen Symfony identifiers are sent as API IDs');
    check(wire.statut === 'Terminé' && wire.date === '2026-09-10', 'local final status/date use wire values');
    check(wire.criteres.length === 9 && wire.criteres.map((c) => c.critereId).join(',') === '100,101,102,103,105,106,107,108,104', 'every remote criterion is emitted once in reference order');
    check(wire.criteres[0].avis === 'N.S' && wire.criteres[0].commentaire === '/', 'applicable control uses current opinion and slash for empty comment');
    check(wire.criteres[1].avis === null && wire.criteres[1].commentaire === 'Valeur actuelle', 'non-applicable criterion uses current field value');
    check(wire.criteres[2].commentaire === 'Réseau 1 (Chauffage bâtiment A) : 5' &&
      wire.criteres[3].commentaire === 'Réseau 1 (Chauffage bâtiment A) : 55',
      'network criteria preserve current values and name when the remote group has no name criterion');
    check(wire.criteres[4].commentaire === '/' && wire.criteres[5].commentaire === '/' && wire.criteres[6].commentaire === '/' && wire.criteres[7].commentaire === '/', 'unused remote network branches are emitted as slash without guessing a local network');
    check(wire.criteres[8].commentaire === '456', 'counter criterion uses current compteur value, not stale champs_visite value');
    check(wire.remarques[0].dateReserve === '2026-09-10' && wire.remarques[0].delai === '2026-10-15' && wire.remarques[0].etatAvancement === 'En cours', 'remark wire dates/progress use dedicated Intranet fields');
    check(wire.materiels[0].numeroMateriel === 'CHA-001' && wire.materiels[0].etat === 'Bon', 'complete material wire fields are preserved');
    check(wire.notes[0].contenu === 'Prévoir accès', 'visit note is serialized');
    check(prepared.summary.photosExcluded && prepared.summary.conclusionExcluded, 'unsupported photos/conclusion remain explicitly outside JSON route');
    check(prepared.payloadBytes === Buffer.byteLength(prepared.serialized, 'utf8'), '5 MiB guard counts UTF-8 bytes correctly');

    await server.db.runAsync(`UPDATE materiel SET etat='Dégradé' WHERE visite_id='visit-1'`);
    const freeMaterial = await payloadModule.buildIntranetVisitPayload('visit-1', '11111111-1111-4111-8111-111111111111');
    check(freeMaterial.payload.visites[0].materiels[0].etat === 'Bon' &&
      freeMaterial.payload.visites[0].notes.some(note => note.contenu.includes('Dégradé')),
      'free material state is preserved verbatim in an Intranet visit note and the V1 heritage stays unchanged');
    checks++; console.log(`OK ${checks}: non-standard material state is preserved without unsafe heritage mutation`);
    await server.db.runAsync(`UPDATE materiel SET etat='Bon' WHERE visite_id='visit-1'`);
    await server.db.runAsync(`UPDATE materiel SET nombre=NULL WHERE visite_id='visit-1'`);
    await assert.rejects(() => payloadModule.buildIntranetVisitPayload('visit-1', '11111111-1111-4111-8111-111111111111'),
      (error) => error?.code === 'local_validation_failed' && error.issues.some((issue) => /nombre.*obligatoire/i.test(issue)));
    checks++; console.log(`OK ${checks}: non-nullable material fields are validated before upload`);
    await server.db.runAsync(`UPDATE materiel SET nombre='2' WHERE visite_id='visit-1'`);
    await server.db.runAsync(`UPDATE remarques SET intranet_date_reserve='2026-09-10foo' WHERE visite_id='visit-1'`);
    await assert.rejects(() => payloadModule.buildIntranetVisitPayload('visit-1', '11111111-1111-4111-8111-111111111111'), /date réserve/i);
    checks++; console.log(`OK ${checks}: malformed explicit reserve date is not silently truncated`);
    await server.db.runAsync(`UPDATE remarques SET intranet_date_reserve='2026-09-10' WHERE visite_id='visit-1'`);
    await server.db.runAsync(`DELETE FROM materiel WHERE visite_id='visit-1'`);
    const clearedVisit = await payloadModule.buildIntranetVisitPayload('visit-1', '11111111-1111-4111-8111-111111111111');
    check(clearedVisit.payload.visites[0].materiels.length === 0 &&
      clearedVisit.materialWarnings.some(issue => /anciennes absentes/.test(issue)),
      'the technician can send a fully empty listing; missing old references are diagnostics only');
    checks++; console.log(`OK ${checks}: full material clearing is serialized as an empty replacement`);
    await server.db.runAsync(`INSERT INTO materiel(id,visite_id,categorie,nombre,designation,numero_materiel,reseau_desservi,marque,modele,caracteristiques,annee,etat)
      VALUES('material-restored','visit-1','PRODUCTION CHAUD','2','Chaudière gaz','CHA-001','Bâtiment A','Exemple','G500','500 kW','2019','Bon')`);

    await seed(server.db, 'historical');
    await server.db.runAsync(`UPDATE provenances SET details_json=? WHERE entite_id='historical'`, [JSON.stringify({ ...context, sourceType: 'imported_latest_visit' })]);
    await assert.rejects(() => payloadModule.buildIntranetVisitPayload('historical', '22222222-2222-4222-8222-222222222222'), /historique importée/);
    checks++; console.log(`OK ${checks}: imported historical visit cannot be resent as a new visit`);

    await seed(server.db, 'missing-control');
    await server.db.execAsync(`
      DELETE FROM controles_visite WHERE visite_id='missing-control';
      DELETE FROM champs_visite WHERE visite_id='missing-control';
      DELETE FROM reseaux WHERE visite_id='missing-control';
      DELETE FROM compteurs WHERE visite_id='missing-control';
      DELETE FROM materiel WHERE visite_id='missing-control';
      DELETE FROM remarques WHERE visite_id='missing-control';
      DELETE FROM notes WHERE visite_id='missing-control';
    `);
    await server.db.runAsync(
      `UPDATE provenances SET details_json=? WHERE entite_type='visite' AND entite_id='missing-control'`,
      [JSON.stringify({ ...context, materiels: [] })]
    );
    const partialVisit = await payloadModule.buildIntranetVisitPayload('missing-control', '33333333-3333-4333-8333-333333333333');
    const partialWire = partialVisit.payload.visites[0];
    check(partialWire.criteres[0].avis === 'S.O' && partialWire.criteres[0].commentaire === '/',
      'empty applicable control is sent as S.O with slash instead of blocking the visit');
    check(partialWire.criteres.slice(1).every((criterion) => criterion.commentaire === '/'),
      'empty fields, networks and missing counter values are sent as slash');
    check(partialWire.remarques.length === 0 && partialWire.materiels.length === 0 && partialWire.notes.length === 0,
      'empty optional visit collections remain valid empty arrays');

    await seed(server.db, 'invalid-control');
    await server.db.runAsync(`UPDATE controles_visite SET avis='INCONNU' WHERE visite_id='invalid-control'`);
    await assert.rejects(
      () => payloadModule.buildIntranetVisitPayload('invalid-control', '44444444-4444-4444-8444-444444444444'),
      /avis .* invalide/i
    );
    checks++; console.log(`OK ${checks}: a non-empty invalid opinion still blocks corrupted data`);

    await seed(server.db, 'ambiguous-counter');
    await server.db.runAsync(`INSERT INTO compteurs(id,visite_id,label,unite,valeur) VALUES('meter-ambiguous-2','ambiguous-counter','Index Gaz','m³','999')`);
    const grouped = await payloadModule.buildIntranetVisitPayload('ambiguous-counter', '55555555-5555-4555-8555-555555555555');
    assert.ok(grouped.payload.visites[0].criteres.some((c) => /\n/.test(c.commentaire) && c.commentaire.includes('Index Gaz : ') && c.commentaire.includes('999 m³')),
      'deux compteurs du même type sont regroupés : une ligne « nom : index unité » chacun');
    checks++; console.log(`OK ${checks}: same-type counters are grouped in one cell, one line each`);

    await seed(server.db, 'pre-multi');
    await server.db.runAsync(`UPDATE visites SET trame_id='pre_allumage' WHERE id='pre-multi'`);
    await server.db.execAsync(`INSERT INTO pre_allumage_locaux(id,visite_id,nom,type_code,ordre) VALUES('pre-l1','pre-multi','Chaufferie','chaufferie',0); INSERT INTO pre_allumage_locaux(id,visite_id,nom,type_code,ordre) VALUES('pre-l2','pre-multi','SST 1','sous_station',1);`);
    await assert.rejects(() => payloadModule.buildIntranetVisitPayload('pre-multi', '33333333-3333-4333-8333-333333333333'), (error) => Array.isArray(error?.issues) && error.issues.some((issue) => /plusieurs locaux/.test(issue)));
    checks++; console.log(`OK ${checks}: multi-local PRE visit is blocked because the server contract accepts one local per visit`);

    // 80 references + 1 new item: additive only; equal count with a replaced
    // physical equipment is rejected, even when a simple length check passes.
    const eighty = Array.from({ length: 80 }, (_, n) => ({ ...remoteMaterial, numeroMateriel: 'X-' + n }));
    const extra = { ...remoteMaterial, numeroMateriel: 'X-new' };
    check(payloadModule.inspectIntranetMaterialSnapshot(eighty, [...eighty].reverse().concat(extra), 80).safe,
      '80 intact remote materials + 1 new item is an allowed additive snapshot');
    check(!payloadModule.inspectIntranetMaterialSnapshot(eighty, eighty.slice(1).concat(extra), 80).safe,
      '80-item snapshot with one substituted equipment is rejected despite equal counts');
    check(!payloadModule.inspectIntranetMaterialSnapshot([remoteMaterial, remoteMaterial], [remoteMaterial], 2).safe,
      'duplicate original entries are protected by multiset multiplicity');
    check(!payloadModule.inspectIntranetMaterialSnapshot(null, [], 3).safe,
      'missing reference listing fails closed');
    const repeatedOriginal = payloadModule.inspectIntranetMaterialSnapshot(
      [remoteMaterial], [remoteMaterial, { ...remoteMaterial }], 1);
    check(!repeatedOriginal.safe && repeatedOriginal.duplicateCount === 1 &&
      repeatedOriginal.issues.some((msg) => /répétées en supplément/.test(msg)),
      'A2: identical original equipment repeated in a POST is rejected before destructive V1 sync');
    const repeatedCatalogStyle = payloadModule.inspectIntranetMaterialSnapshot(
      [remoteMaterial], [remoteMaterial, { ...remoteMaterial, marque: 'EXEMPLE' }], 1);
    check(!repeatedCatalogStyle.safe && repeatedCatalogStyle.duplicateCount === 1,
      'A2: duplicated source reference remains detected despite manufacturer display capitalization');
    const legitimateSourceTwins = payloadModule.inspectIntranetMaterialSnapshot(
      [remoteMaterial, { ...remoteMaterial }], [remoteMaterial, { ...remoteMaterial }], 2);
    check(legitimateSourceTwins.safe && legitimateSourceTwins.duplicateCount === 0,
      'old server baseline containing two identical physical rows is not silently rewritten');
    const distinctAdditional = payloadModule.inspectIntranetMaterialSnapshot(
      [remoteMaterial], [remoteMaterial, { ...remoteMaterial, numeroMateriel: 'CHA-002' }], 1);
    check(distinctAdditional.safe,
      'new equipment with a different stable material number remains a permitted additive case');

    // Auto-réconciliation : uniquement la graphie catalogue de la MARQUE.
    // Aucune autre colonne métier ne doit être restaurée silencieusement.
    const brandReference = { ...remoteMaterial, marque: 'EXEMPLE' };
    const catalogCaseOnly = { ...remoteMaterial, marque: 'Exemple' };
    const normalizedBrand = payloadModule.restoreReferenceEquivalentBrands(
      [brandReference], [catalogCaseOnly]);
    check(normalizedBrand[0].marque === 'EXEMPLE' &&
      payloadModule.inspectIntranetMaterialSnapshot([brandReference], normalizedBrand, 1).safe,
      'legacy catalog capitalization is returned to exact Intranet spelling without loss');
    const modifiedModel = { ...catalogCaseOnly, modele: 'G600' };
    const noOverwrite = payloadModule.restoreReferenceEquivalentBrands([brandReference], [modifiedModel]);
    const trueDifference = payloadModule.inspectIntranetMaterialSnapshot([brandReference], noOverwrite, 1);
    check(noOverwrite[0].modele === 'G600' && !trueDifference.safe &&
      trueDifference.missing === 1 && trueDifference.issues.join(' ').includes('modele'),
      'real equipment model change stays blocked and identifies the differing attribute');
    const similarBrand = payloadModule.restoreReferenceEquivalentBrands(
      [brandReference], [{ ...catalogCaseOnly, marque: 'Autre marque' }]);
    check(similarBrand[0].marque === 'Autre marque' &&
      !payloadModule.inspectIntranetMaterialSnapshot([brandReference], similarBrand, 1).safe,
      'different equipment manufacturer cannot be silently rewritten');
    const similarNumbers = payloadModule.restoreReferenceEquivalentBrands(
      [{ ...brandReference, numeroMateriel: 'X-1' }, { ...brandReference, numeroMateriel: 'X-2' }],
      [{ ...catalogCaseOnly, numeroMateriel: 'X-2' }, { ...catalogCaseOnly, numeroMateriel: 'X-1' }]);
    check(payloadModule.inspectIntranetMaterialSnapshot(
      [{ ...brandReference, numeroMateriel: 'X-1' }, { ...brandReference, numeroMateriel: 'X-2' }],
      similarNumbers, 2).safe, 'equipment reference matching does not depend on order');
    await seed(server.db, 'brand-case');
    await server.db.runAsync(
      `UPDATE provenances SET details_json=? WHERE entite_type='visite' AND entite_id='brand-case'`,
      [JSON.stringify({ ...context, materiels: [brandReference] })]);
    const brandWire = await payloadModule.buildIntranetVisitPayload(
      'brand-case', '78787878-7878-4878-8878-787878787878');
    check(brandWire.payload.visites[0].materiels[0].marque === 'Exemple',
      'the technician spelling is authoritative, even when the Intranet reference uses another capitalization');
    await server.db.runAsync(`UPDATE materiel SET modele='G600' WHERE visite_id='brand-case'`);
    const editedMaterial = await payloadModule.buildIntranetVisitPayload(
      'brand-case', '78787878-7878-4878-8878-787878787878');
    check(editedMaterial.payload.visites[0].materiels[0].modele === 'G600' &&
      editedMaterial.materialWarnings.length > 0,
      'real changes to models are transmitted in the complete listing, with nonblocking reference diagnostics');
    checks++; console.log(`OK ${checks}: real material changes remain authoritative on the V1 wire`);

    const calls = []; let mode = 'network';
    const uuids = ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '12345678-1234-4234-8234-123456789abc', '87654321-4321-4321-8321-cba987654321', '99999999-9999-4999-8999-999999999999',
      'abababab-abab-4bab-8bab-abababababab',
      'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',
      'efefefef-efef-4fef-8fef-efefefefefef'];
    let uuidIndex = 0;
    const sender = async (_client, serialized) => {
      calls.push(serialized);
      if (mode === 'network') throw new Error('offline');
      const body = JSON.parse(serialized);
      if (mode === 'success') return { envoiId: body.envoiId, rejoue: false, visites: [{ index: 0, id: 987, localId: 501 }] };
      if (mode === 'replay') return { envoiId: body.envoiId, rejoue: true, visites: [{ index: 0, id: 987, localId: 501 }] };
      if (mode === '429') throw Object.assign(new Error('rate limit'), { status: 429, code: 'rate_limit_exceeded', retryAfter: '120' });
      if (mode === '409') throw Object.assign(new Error('newer visit'), { status: 409, code: 'synchronization_conflict' });
      if (mode === '422') throw Object.assign(new Error('validation'), { status: 422, code: 'validation_failed', violations: [{ path: 'visites[0].criteres[0].avis', message: 'invalid' }] });
      if (mode === 'bad-ack') return { envoiId: body.envoiId, rejoue: false, visites: [{ index: 1, id: 999, localId: 501 }] };
      throw new Error('unexpected mode');
    };
    const outbox = load('intranetVisitOutboxDb.js', {
      ...snapshotDependencies, getVisitPhotoUploadSummary: photoState.getVisitPhotoUploadSummary,
      getDb: async () => server.db, buildIntranetVisitPayload: payloadModule.buildIntranetVisitPayload,
      IntranetVisitValidationError: payloadModule.IntranetVisitValidationError,
      validateQueuedVisitMaterialSnapshot: payloadModule.validateQueuedVisitMaterialSnapshot,
      createIntranetUploadId: async () => uuids[uuidIndex++], sendClientVisits: sender,
    });
    const queued = await outbox.queueVisitUpload('visit-1');
    check(queued.envoi_id === uuids[0] && queued.status === 'pending', 'queue persists one UUID v4 before any HTTP attempt');
    await outbox.processVisitOutbox({ limit: 1 });
    let row = await outbox.getVisitUploadState('visit-1');
    check(row.status === 'retry' && calls.length === 1, 'network failure keeps immutable payload pending for retry');
    const firstPayload = calls[0];
    await server.db.runAsync("UPDATE champs_visite SET valeur='Modification après POST incertain' WHERE visite_id='visit-1' AND cle='Champ B'");
    mode = 'success';
    await outbox.retryVisitUploadNow('visit-1');
    row = await outbox.getVisitUploadState('visit-1');
    check(row.status === 'synced' && row.remote_visit_id === '987', '201-style acknowledgement marks local outbox synchronized');
    check(calls[1] === firstPayload && JSON.parse(calls[1]).envoiId === uuids[0], 'retry sends byte-identical JSON and the same envoiId');

    await seed(server.db, 'clear-list');
    await server.db.runAsync(`DELETE FROM materiel WHERE visite_id='clear-list'`);
    const clearedQueue = await outbox.queueVisitUpload('clear-list');
    check(clearedQueue.status === 'pending' &&
      JSON.parse(clearedQueue.payload_json).visites[0].materiels.length === 0,
      'an explicit empty material listing queues a complete remote replacement');
    await outbox.processVisitOutbox({ limit: 1 });
    const clearedAck = await outbox.getVisitUploadState('clear-list');
    check(clearedAck.status === 'synced' && clearedAck.envoi_id === clearedQueue.envoi_id,
      'the empty material replacement is acknowledged by a single POST, not blocked locally');
    checks++; console.log(`OK ${checks}: deleting the last material is reflected in the exact outgoing snapshot`);

    // Legacy SQLite outbox created by an older APK: a first attempt must
    // still reject a stale snapshot, not a legitimate intentional deletion.
    await seed(server.db, 'legacy-queued');
    const validLegacy = await payloadModule.buildIntranetVisitPayload('legacy-queued', '33333333-3333-4333-8333-333333333333');
    const badLegacy = JSON.parse(validLegacy.serialized);
    badLegacy.visites[0].materiels = [];
    const badSerialized = JSON.stringify(badLegacy);
    await server.db.runAsync(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status)
      VALUES(?,?,?, ?, ?,'pending')`, [badLegacy.envoiId, 'legacy-queued', '12', badSerialized, Buffer.byteLength(badSerialized)]);
    mode = 'success'; const httpBefore = calls.length;
    await outbox.processVisitOutbox({ limit: 1 });
    const blockedLegacy = await outbox.getVisitUploadState('legacy-queued');
    check(blockedLegacy.status === 'validation_error' && blockedLegacy.error_code === 'queued_payload_stale' &&
      calls.length === httpBefore, 'a first-time frozen legacy JSON differing from current technician data cannot overwrite it');
    check(blockedLegacy.payload_json === badSerialized, 'stale legacy payload remains byte-identical for controlled recovery');

    // This outbox has not made any POST: a subsequent edit must invalidate
    // the old bytes instead of silently sending a stale field/remark.
    await seed(server.db, 'edited-offline');
    const staleQueue = await outbox.queueVisitUpload('edited-offline');
    await server.db.runAsync("UPDATE champs_visite SET valeur='Nouvelle valeur offline' WHERE visite_id='edited-offline' AND cle='Champ B'");
    mode = 'success'; const beforeStale = calls.length;
    await outbox.processVisitOutbox({ limit: 1 });
    const staleRow = await outbox.getVisitUploadState('edited-offline');
    check(staleRow.status === 'validation_error' && staleRow.error_code === 'queued_payload_stale' &&
      calls.length === beforeStale, 'edited first-time offline outbox blocks stale POST without calling Symfony');
    check(staleRow.envoi_id === staleQueue.envoi_id && staleRow.payload_json === staleQueue.payload_json,
      'stale queued JSON and UUID are retained for audit; not rewritten silently');

    await seed(server.db, 'rate-limit'); mode = '429';
    await outbox.queueVisitUpload('rate-limit'); await outbox.processVisitOutbox({ limit: 3 });
    row = await outbox.getVisitUploadState('rate-limit');
    check(row.status === 'retry' && row.error_code === 'rate_limit_exceeded' && row.next_attempt_at, '429 honors a deferred retry instead of failing the visit');

    await seed(server.db, 'conflict'); mode = '409';
    await outbox.queueVisitUpload('conflict'); await server.db.runAsync(`UPDATE api_visit_outbox SET next_attempt_at=NULL WHERE visite_id='rate-limit'`);
    await server.db.runAsync(`UPDATE api_visit_outbox SET next_attempt_at=datetime('now','+1 day') WHERE visite_id='rate-limit'`);
    await outbox.processVisitOutbox({ limit: 3 });
    row = await outbox.getVisitUploadState('conflict');
    check(row.status === 'conflict' && row.error_code === 'synchronization_conflict' && row.next_attempt_at == null, '409 synchronization conflict is terminal and never auto-retried');

    await seed(server.db, 'validation'); mode = '422';
    await outbox.queueVisitUpload('validation'); await outbox.processVisitOutbox({ limit: 3 });
    row = await outbox.getVisitUploadState('validation');
    check(row.status === 'validation_error' && JSON.parse(row.violations_json)[0].path.includes('criteres'), '422 violations are persisted for field correction');

    await seed(server.db, 'interrupted'); mode = 'network';
    await outbox.queueVisitUpload('interrupted'); await server.db.runAsync(`UPDATE api_visit_outbox SET status='sending' WHERE visite_id='interrupted'`);
    await outbox.recoverInterruptedVisitUploads(); row = await outbox.getVisitUploadState('interrupted');
    check(row.status === 'retry' && row.error_code === 'interrupted', 'process death during an uncertain send resumes idempotently on next startup');
    await server.db.runAsync(`DELETE FROM api_visit_outbox WHERE visite_id='interrupted'`);

    await seed(server.db, 'bad-ack'); mode = 'bad-ack';
    await outbox.queueVisitUpload('bad-ack');
    await outbox.processVisitOutbox({ limit: 1 }); row = await outbox.getVisitUploadState('bad-ack');
    check(row.status === 'rejected' && row.error_code === 'invalid_ack' && row.next_attempt_at == null, 'incoherent 2xx acknowledgement is terminal because the server may already have created the visit');
    await outbox.processVisitOutbox({ limit: 3 }); row = await outbox.getVisitUploadState('bad-ack');
    check(Number(row.attempt_count) === 1, 'invalid acknowledgement is never automatically replayed or replaced with a new envoiId');

    // Regression ULIS 04/11: 37 selected visits could show 29 queued because
    // processVisitOutbox({limit:1}) posted a GLOBAL earlier queue entry.
    // The selected local must be confirmed before the unrelated older row.
    await seed(server.db, 'queue-older');
    await seed(server.db, 'queue-chosen');
    const olderQueue = await outbox.queueVisitUpload('queue-older');
    const chosenQueue = await outbox.queueVisitUpload('queue-chosen');
    mode = 'success';
    const callsBeforeSelection = calls.length;
    await outbox.processVisitOutbox({ limit: 1, visiteId: 'queue-chosen' });
    const selectedState = await outbox.getVisitUploadState('queue-chosen');
    const unrelatedState = await outbox.getVisitUploadState('queue-older');
    check(selectedState.status === 'synced' && unrelatedState.status === 'pending' &&
      JSON.parse(calls[callsBeforeSelection]).envoiId === chosenQueue.envoi_id,
      'targeted batch sends the explicitly selected local, not the first global pending visit');
    await outbox.processVisitOutbox({ limit: 1, visiteId: 'queue-older' });
    const afterOlder = await outbox.getVisitUploadState('queue-older');
    check(afterOlder.status === 'synced' && afterOlder.envoi_id === olderQueue.envoi_id,
      'the older queue remains intact and is sendable without duplicate POST or ID regeneration');

    await server.db.runAsync(`UPDATE visites SET statut='en_cours' WHERE id='missing-control'`);
    await assert.rejects(() => outbox.queueVisitUpload('missing-control'), /Finalise la visite/);
    checks++; console.log(`OK ${checks}: UI queue policy does not create progressive duplicate server visits`);
    check((await server.db.getAllAsync('PRAGMA foreign_key_check')).length === 0, 'outbox migration and queued rows preserve SQLite foreign keys');

    // Regression performance: previous 15-second scanner revisited the last
    // 40 synced visits whether or not they contained new photos. A photo
    // added later to visit 45 was never discovered at all.
    // inclure_export is introduced by schema migration 048, already applied
    // with the snapshot-aware schema above, not by photo-outbox migration 036.
    for (let i = 0; i < 48; i++) {
      const id = `photo-scan-${i}`;
      const envoiId = `photo-envoi-${i}`;
      await server.db.runAsync(
        `INSERT INTO visites(id,site_id,date_visite,statut,trame_id) VALUES(?,'site-local','2026-10-01','terminee','icpe_v1')`,
        [id]
      );
      await server.db.runAsync(
        `INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status,remote_visit_id,synced_at)
         VALUES(?,?,?,'{}',2,'synced',?,datetime('now',?))`,
        [envoiId, id, '12', String(5000 + i), `-${48 - i} days`]
      );
    }
    await server.db.runAsync(
      `INSERT INTO photos(id,visite_id,uri,inclure_export) VALUES('photo-older-unqueued','photo-scan-0','file:///older.jpg',1)`
    );
    await server.db.runAsync(
      `INSERT INTO photos(id,visite_id,uri,inclure_export) VALUES('photo-newer-queued','photo-scan-47','file:///newer.jpg',1)`
    );
    await server.db.runAsync(
      `INSERT INTO api_visit_photo_outbox(photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,description,ordre,status)
       VALUES('photo-newer-queued','photo-scan-47','photo-ack-existing','12','5047','file:///newer.jpg','Sent',1,'synced')`
    );
    // This focused scanner test executes its production SQL with real schema
    // rows. Snapshot capture/validation itself is covered by the integration
    // suite. Forty-five newer, post-ACK additions must not starve the older
    // photo that actually belonged to an authorized captured revision.
    for (let i = 0; i < 48; i++) {
      if (i === 46) continue; // An older-version ACK has no captured photo list.
      const photos = i === 0 ? [{ id: 'photo-older-unqueued', inclure_export: 1 }]
        : i === 47 ? [{ id: 'photo-newer-queued', inclure_export: 1 }] : [];
      await server.db.runAsync(`INSERT INTO api_visit_snapshots(envoi_id,visite_id,payload_json,state_json,fingerprint_json,media_json,status,remote_visit_id,captured_at,acknowledged_at,updated_at)
        VALUES(?,?,'{}',?,'{}','[]','synced',?,'2026-10-01','2026-10-01','2026-10-01')`,
      [`photo-envoi-${i}`, `photo-scan-${i}`, JSON.stringify({ tables: { photos } }), String(5000 + i)]);
      if (i > 0 && i < 46) await server.db.runAsync('INSERT INTO photos(id,visite_id,uri,inclure_export) VALUES(?,?,?,1)',
        [`photo-after-ack-${i}`, `photo-scan-${i}`, `file:///added-${i}.jpg`]);
    }
    await server.db.runAsync("INSERT INTO photos(id,visite_id,uri,inclure_export) VALUES('photo-legacy-unqueued','photo-scan-46','file:///legacy.jpg',1)");
    const photoSource = fs.readFileSync(path.join(root, 'intranetVisitPhotoOutboxDb.js'), 'utf8');
    const startPhotoScan = photoSource.indexOf('export async function queueMissingSyncedVisitPhotos(');
    const endPhotoScan = photoSource.indexOf('\nasync function markRetry(', startPhotoScan);
    check(startPhotoScan >= 0 && endPhotoScan > startPhotoScan, 'photo discovery uses production SQL, not a duplicate test query');
    const scanned = [];
    const scan = new Function('getDb', 'queueMissingVisitPhotos',
      `${photoSource.slice(startPhotoScan, endPhotoScan).replace('export async function', 'async function')}\nreturn queueMissingSyncedVisitPhotos;`
    )(async () => server.db, async (id) => { scanned.push(id); return 1; });
    const found = await scan({ limitVisits: 40 });
    check(found === 1 && scanned.length === 1 && scanned[0] === 'photo-scan-0',
      'only an authorized captured photo is discovered; newer post-ACK additions and legacy ACKs cannot starve the older visit');
    check((await server.db.getAllAsync('PRAGMA foreign_key_check')).length === 0,
      'selective photo discovery preserves all visit/photo foreign keys');


    // Explicit corrected revision of a successful upload, using the existing
    // fixture/production serializer, a real migrated SQLite DB and mocked HTTP.
    await seed(server.db,'revision-visit');
    const revisionCalls=[];
    let revisionIds=0, revisionMode='first';
    const newUuid=()=> '10000000-0000-4000-8000-'+String(++revisionIds).padStart(12,'0');
    const revisionOutbox=load('intranetVisitOutboxDb.js',{
      ...snapshotDependencies,getVisitPhotoUploadSummary:photoState.getVisitPhotoUploadSummary,
      getDb:async()=>server.db,buildIntranetVisitPayload:payloadModule.buildIntranetVisitPayload,
      IntranetVisitValidationError:payloadModule.IntranetVisitValidationError,
      validateQueuedVisitMaterialSnapshot:payloadModule.validateQueuedVisitMaterialSnapshot,
      inspectIntranetVisitWirePayload:payloadModule.inspectIntranetVisitWirePayload,
      INTRANET_MAX_BODY_BYTES:payloadModule.INTRANET_MAX_BODY_BYTES,
      createIntranetUploadId:async()=>newUuid(),
      sendClientVisits:async(_client,serialized)=>{
        revisionCalls.push(serialized);
        const body=JSON.parse(serialized);
        if(revisionMode==='network')throw Error('offline after attempted correction');
        if(revisionMode==='conflict')throw Object.assign(Error('newer visit from another tablet'),{status:409,code:'synchronization_conflict'});
        return {envoiId:body.envoiId,rejoue:revisionMode==='replay',visites:[{index:0,id:revisionMode==='first'?9101:9102,localId:501}]};
      },
    });
    const firstRevision=await revisionOutbox.queueVisitUpload('revision-visit');
    await revisionOutbox.processVisitOutbox({limit:1,visiteId:'revision-visit'});
    const firstAck=await revisionOutbox.getVisitUploadState('revision-visit');
    assert.equal(firstAck.remote_visit_id,'9101');
    assert.equal((await revisionOutbox.queueModifiedVisitResend('revision-visit',firstRevision.envoi_id)).envoi_id,firstRevision.envoi_id);
    assert.equal(revisionIds,1);
    check(revisionCalls.length===1,'unchanged acknowledged visit cannot acquire a second POST identity');
    await server.db.execAsync("INSERT INTO photos(id,visite_id,uri,inclure_export,label) VALUES('revision-public','revision-visit','file:///public.jpg',1,'Photo terrain'),('revision-private','revision-visit','file:///private.jpg',0,'Photo privée'); INSERT INTO api_visit_photo_outbox(photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,description,ordre,status,remote_photo_id) VALUES('revision-public','revision-visit','old-photo-uuid','12','9101','file:///public.jpg','Photo terrain',1,'sending','555');");
    await server.db.runAsync("UPDATE champs_visite SET valeur='Correction après ACK' WHERE visite_id='revision-visit' AND cle='Champ B'");
    assert.equal(await revisionOutbox.isSyncedVisitChangedLocally('revision-visit'),true);
    await assert.rejects(revisionOutbox.queueModifiedVisitResend('revision-visit',firstRevision.envoi_id),/lot photo/);
    assert.equal((await revisionOutbox.getVisitUploadState('revision-visit')).envoi_id,firstRevision.envoi_id);
    await server.db.runAsync("UPDATE api_visit_photo_outbox SET status='synced' WHERE photo_id='revision-public'");
    const photosBefore=await server.db.getAllAsync("SELECT * FROM photos WHERE visite_id='revision-visit' ORDER BY id");
    const revision=await revisionOutbox.queueModifiedVisitResend('revision-visit',firstRevision.envoi_id);
    const revisionWire=JSON.parse(revision.payload_json).visites[0];
    const originalWire=JSON.parse(firstAck.payload_json).visites[0];
    assert.notEqual(revision.envoi_id,firstAck.envoi_id);
    assert.equal(revision.status,'pending');
    assert.equal(revisionWire.derniereVisiteIdSource,9101);
    assert.equal(revisionWire.localId,originalWire.localId);
    assert.equal(revisionWire.trameId,originalWire.trameId);
    assert.equal(revisionWire.date,originalWire.date);
    assert.ok(revisionWire.criteres.some(c=>String(c.commentaire).includes('Correction après ACK')));
    const archive=await server.db.getFirstAsync("SELECT ancienne_valeur_json FROM journal_modifications WHERE visite_id='revision-visit' AND action='intranet_resend'");
    const archived=JSON.parse(archive.ancienne_valeur_json);
    assert.deepEqual(archived.visitUpload,firstAck);
    assert.equal(archived.photoUploads[0].remote_photo_id,'555');
    assert.deepEqual(await server.db.getAllAsync("SELECT * FROM photos WHERE visite_id='revision-visit' ORDER BY id"),photosBefore);
    assert.equal((await server.db.getFirstAsync("SELECT COUNT(*) AS n FROM api_visit_photo_outbox WHERE visite_id='revision-visit'")).n,0);
    check(revisionCalls.length===1,'explicit resend archives the old ACK and photo ACKs atomically without deleting photos or posting yet');
    await assert.rejects(revisionOutbox.queueModifiedVisitResend('revision-visit',firstRevision.envoi_id),/a changé/);
    revisionMode='network';
    await revisionOutbox.processVisitOutbox({limit:1,visiteId:'revision-visit'});
    assert.equal((await revisionOutbox.getVisitUploadState('revision-visit')).status,'retry');
    revisionMode='replay';
    await revisionOutbox.retryVisitUploadNow('revision-visit');
    const secondAck=await revisionOutbox.getVisitUploadState('revision-visit');
    assert.equal(secondAck.remote_visit_id,'9102');
    assert.equal(secondAck.status,'synced');
    assert.equal(revisionCalls[1],revisionCalls[2]);
    assert.equal(await revisionOutbox.isSyncedVisitChangedLocally('revision-visit'),false);
    check(revisionCalls.length===3,'new revision uses immutable UUID and JSON across a network retry and becomes clean after ACK');
    const photoQueue=load('intranetVisitPhotoOutboxDb.js',{
      ...snapshotDependencies,
      getDb:async()=>server.db,createIntranetUploadId:async()=>newUuid(),
      inspectIntranetCriterionCandidate:()=>null,
    });
    assert.equal(await photoQueue.queueMissingVisitPhotos('revision-visit'),1);
    const requeued=await server.db.getAllAsync("SELECT * FROM api_visit_photo_outbox WHERE visite_id='revision-visit'");
    assert.equal(requeued.length,1);
    assert.equal(requeued[0].photo_id,'revision-public');
    assert.equal(requeued[0].remote_visit_id,'9102');
    assert.notEqual(requeued[0].envoi_photo_id,'old-photo-uuid');
    check(true,'resend attaches exportable photos to the newly acknowledged visit; private photos stay local');
    await server.db.runAsync("UPDATE champs_visite SET valeur='Nouvelle correction' WHERE visite_id='revision-visit' AND cle='Champ B'");
    const nextRevision=await revisionOutbox.queueModifiedVisitResend('revision-visit',secondAck.envoi_id);
    assert.equal(JSON.parse(nextRevision.payload_json).visites[0].derniereVisiteIdSource,9102);
    revisionMode='conflict';
    await revisionOutbox.processVisitOutbox({limit:1,visiteId:'revision-visit'});
    assert.equal((await revisionOutbox.getVisitUploadState('revision-visit')).error_code,'synchronization_conflict');
    assert.equal(await revisionOutbox.discardTerminalVisitUpload('revision-visit'),false);
    assert.equal((await revisionOutbox.getVisitUploadState('revision-visit')).envoi_id,nextRevision.envoi_id);
    check((await server.db.getAllAsync('PRAGMA foreign_key_check')).length===0,'revision uses latest own ACK, preserves server concurrency conflict and SQLite foreign keys');

    console.log(`\n${checks} Intranet upload checks passed (real SQLite, production serializer/outbox, mocked HTTP/UUID).`);
  } finally { await server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
