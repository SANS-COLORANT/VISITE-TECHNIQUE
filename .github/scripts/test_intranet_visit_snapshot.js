/** Lossless upload checkpoints/restoration on real SQLite and real temporary files. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname, '../..');
function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map(m => m[1]);
  const script = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), script + '\nreturn {' + names.join(',') + '};')(...Object.values(dependencies));
}
const migrations = fs.readdirSync(path.join(root, 'database/migrations')).filter(f => /^\d{3}_.*\.js$/.test(f)).sort()
  .map(file => Object.values(load('database/migrations/' + file))[0]);
const txQueue = load('database/transactionQueue.js');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-sync-snapshot-'));
let sequence = 0, checks = 0;
const sessions = [];
function connection(filename) {
  const native = new DatabaseSync(filename);
  native.exec('PRAGMA foreign_keys=ON');
  const queue = txQueue.creerFileTransactions();
  const db = {
    getAllAsync: async (sql, params = []) => native.prepare(sql).all(...params).map(row => ({ ...row })),
    getFirstAsync: async (sql, params = []) => { const row = native.prepare(sql).get(...params); return row ? { ...row } : null; },
    runAsync: async (sql, params = []) => native.prepare(sql).run(...params),
    execAsync: async sql => native.exec(sql),
  };
  const transaction = async callback => queue(async () => {
    native.exec('BEGIN IMMEDIATE');
    try { const result = await callback(db); native.exec('COMMIT'); return result; }
    catch (error) { native.exec('ROLLBACK'); throw error; }
  });
  db.withTransactionAsync = work => transaction(() => work());
  db.withExclusiveTransactionAsync = transaction;
  return { db, close: () => native.close() };
}
const pass = label => { checks += 1; console.log('PASS ' + label); };
async function fixture({ photos = true, version = 58 } = {}) {
  const directory = path.join(work, 'case-' + ++sequence);
  fs.mkdirSync(directory, { recursive: true });
  const filename = path.join(directory, 'state.db');
  let opened = connection(filename);
  const state = { directory, filename, db: opened.db, forceProjectionMismatch: false, copied: 0, afterCopy: null, failCopy: false, changes: [] };
  sessions.push(() => opened.close());
  state.reopen = () => { opened.close(); opened = connection(filename); state.db = opened.db; };
  const migrate = load('database/migrate.js', { MIGRATIONS: migrations.filter(m => m.version <= version), DATABASE_SCHEMA_VERSION: version });
  await migrate.migrateDatabase(state.db);
  const documents = path.join(directory, 'documents');
  fs.mkdirSync(documents, { recursive: true });
  state.FileSystem = {
    documentDirectory: pathToFileURL(documents + path.sep).href,
    getInfoAsync: async uri => {
      const p = fileURLToPath(uri);
      if (!fs.existsSync(p)) return { exists: false };
      const stat = fs.statSync(p);
      return { exists: true, isDirectory: stat.isDirectory(), size: stat.size,
        md5: stat.isFile() ? crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex') : undefined };
    },
    makeDirectoryAsync: async uri => fs.mkdirSync(fileURLToPath(uri), { recursive: true }),
    copyAsync: async ({ from, to }) => {
      if (state.failCopy) throw new Error('injected native copy failure');
      fs.copyFileSync(fileURLToPath(from), fileURLToPath(to)); state.copied += 1;
      if (state.afterCopy) { const callback = state.afterCopy; state.afterCopy = null; await callback(); }
    },
    deleteAsync: async uri => {
      if (state.failDelete && uri.includes('/sync-snapshots/')) throw new Error('injected native delete failure');
      fs.rmSync(fileURLToPath(uri), { force: true, recursive: true });
    },
  };
  state.photo = (name, contents) => {
    const p = path.join(fileURLToPath(state.FileSystem.documentDirectory), 'visite-technique/photos', name);
    fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, contents);
    return pathToFileURL(p).href;
  };
  const db = state.db;
  await db.execAsync(`
    INSERT INTO clients(id,nom) VALUES('c','Client');
    INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('local','s','chaufferie','Local A'),('other-local','s','chaufferie','Local B');
    INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut,api_remote_client_id,api_remote_local_id,api_remote_trame_id)
      VALUES('v','s','local','remar_v1','2026-12-09','terminee','12','991','1'),
      ('history','s','local','vmc','2025-12-01','terminee','12','991','2'),
      ('other','s','other-local','icpe_v1','2026-12-08','en_cours','12','992','3');
    INSERT INTO api_client_links(remote_client_id,local_client_id,nom,payload_json) VALUES('12','c','Client','{}');
    INSERT INTO equipements(id,installation_id,type_code,designation,marque) VALUES('e','local','CTA','CTA A','Marque A');
    INSERT INTO equipement_trames(equipement_id,trame_id) VALUES('e','remar_v1');
    INSERT INTO reseaux_site(id,installation_id,type_code,nom) VALUES('net','local','chauffage','Circuit A');
    INSERT INTO compteurs_site(id,installation_id,type_code,libelle,unite) VALUES('meter','local','energie','Compteur A','kWh');
    INSERT INTO materiel(id,visite_id,categorie,nombre,designation,equipement_id,marque,etat) VALUES('m','v','CTA','1','CTA A','e','Marque A','Bon');
    INSERT INTO reseaux(id,visite_id,ordre,nom_reseau,reseau_site_id,t_dep_c) VALUES('n','v',1,'Circuit A','net','62');
    INSERT INTO compteurs(id,visite_id,label,valeur,unite,compteur_site_id) VALUES('counter','v','Compteur A','18','kWh','meter');
    INSERT INTO observations_equipement(id,equipement_id,visite_id,etat,commentaire) VALUES('oe','e','v','Bon','Observation A');
    INSERT INTO observations_reseau(id,reseau_site_id,visite_id,t_dep_c) VALUES('on','net','v','62');
    INSERT INTO releves_compteur(id,compteur_site_id,visite_id,valeur_texte,unite) VALUES('rc','meter','v','18','kWh');
    INSERT INTO referentiel_champs(code,entite_type,libelle,type_valeur) VALUES('measurement','mesure','Température','nombre');
    INSERT INTO mesures(id,visite_id,definition_code,equipement_id,valeur_nombre) VALUES('measure','v','measurement','e',22);
    INSERT INTO controles(id,visite_id,definition_code,equipement_id,avis,commentaire) VALUES('ctrl','v','measurement','e','S','Contrôle A');
    INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES('v','section','value','A'),('other','other','value','Ne pas modifier');
    INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES('v','section','check','N.S','Constat A');
    INSERT INTO notes(visite_id,contenu) VALUES('v','Conclusion A'),('other','Conclusion voisine');
    INSERT INTO remarques(id,visite_id,poste,prestation,controle_key,reference_type,reference_id)
      VALUES('root-remark','history','Entretien','Réserve initiale',NULL,NULL,NULL),
      ('remark','v','Entretien','Réserve A','section||check','reserve_historique','root-remark');
    INSERT INTO points_mesure_visite(id,visite_id,libelle,unite,valeur) VALUES('point','v','Point A','°C','22');
    INSERT INTO pre_allumage_locaux(id,visite_id,nom,type_code) VALUES('pa-local','v','Local PRE','sous_station');
    INSERT INTO pre_allumage_rubriques(id,visite_id,local_id,panel_id,section_code,nom) VALUES('pa-section','v','pa-local','p-pre','pa-section','Section PRE');
    INSERT INTO pre_allumage_champs(id,rubrique_id,cle_stockage,libelle) VALUES('pa-field','pa-section','pa-value','Libellé PRE');
    INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES('v','pa-section','pa-value','Valeur PRE');
    INSERT INTO remar_items(id,installation_id,parent_equipement_id,type_code,nom) VALUES('filter','local','e','filtre_cta','Filtre A');
    INSERT INTO remar_item_visits(visite_id,item_id) VALUES('v','filter');
    INSERT INTO remar_values(visite_id,owner_type,owner_id,panel_id,section_code,cle,valeur,avis,commentaire)
      VALUES('v','item','filter','p-remar-filtres','filtre_cta','etat','A','N.S','Filtre à traiter');
    INSERT INTO remar_report_focus(visite_id,famille,equipement_id) VALUES('v','cta','e');
    INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur) VALUES('a','reseau','n','programmation','A');
    INSERT INTO provenances(id,entite_type,entite_id,origine,details_json) VALUES('p','visite','v','test','{"value":"A"}');
    INSERT INTO _meta(key,value) VALUES('signature_visite_v','{"nom":"Client A","paths":["M1 1L2 2"]}'),('visit_prefill_done::v','1');
    INSERT INTO reserves_suivi(id,site_id,source_visite_id,source_remarque_id,poste,prestation) VALUES('follow','s','history','root-remark','Entretien','Réserve initiale');
    INSERT INTO historique_reserves(id,reserve_id,type_evenement,nouveau_statut,source_visite_id) VALUES('history-created','follow','creation','ouverte','history');
  `);
  if (photos) {
    const exported = state.photo('original.webp', Buffer.from('original webp bytes'));
    const local = state.photo('private.png', Buffer.from('local png bytes'));
    await db.runAsync('INSERT INTO photos(id,visite_id,entite_key,uri,label,inclure_export) VALUES(?,?,?,?,?,?)', ['photo','v','remarque||remark',exported,'Légende A',1]);
    await db.runAsync('INSERT INTO photos(id,visite_id,entite_key,uri,label,inclure_export) VALUES(?,?,?,?,?,?)', ['local-photo','v',null,local,'Locale A',0]);
    await db.runAsync('INSERT INTO api_visit_photo_references(visite_id,remote_client_id,remote_site_id,payload_json) VALUES(?,?,?,?)',
      ['v','12','45',JSON.stringify({ photos: [{ local_uri: local, nested: { file: exported } }] })]);
    state.originalBytes = fs.readFileSync(fileURLToPath(exported));
  }
  state.builder = async (id, envoiId, { db: tx = state.db } = {}) => {
    const visit = await tx.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]);
    const fields = await tx.getAllAsync("SELECT section_code,cle,valeur FROM champs_visite WHERE visite_id=? AND COALESCE(trim(valeur),'')<>'' ORDER BY section_code,cle", [id]);
    const controls = await tx.getAllAsync('SELECT section_code,cle,avis,commentaire FROM controles_visite WHERE visite_id=? ORDER BY section_code,cle', [id]);
    return { serialized: JSON.stringify({ envoiId, visites: [{ localId: visit.api_remote_local_id, trameId: visit.api_remote_trame_id,
      date: visit.date_visite, source: visit.api_source_remote_visit_id, fields, controls,
      mismatch: state.forceProjectionMismatch ? 'injected' : null }] }) };
  };
  state.api = load('intranetVisitSnapshotDb.js', { FileSystem: state.FileSystem, getDb: async () => state.db,
    createId: () => 'snapshot-' + ++sequence, buildIntranetVisitPayload: (...args) => state.builder(...args),
    notifyVisitLocalChange: (...args) => state.changes.push(args), ...load('backupPolicy.js') });
  state.outbox = () => state.db.getFirstAsync('SELECT * FROM api_visit_outbox WHERE visite_id=?', ['v']);
  state.queue = async (envoiId = 'upload-' + ++sequence) => {
    const { serialized } = await state.builder('v', envoiId);
    const stage = await state.api.captureStage(state.db, 'v', envoiId, serialized);
    await state.db.withExclusiveTransactionAsync(async tx => {
      await state.api.saveQueuedSnapshot(tx, stage);
      await tx.runAsync('INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,payload_json,payload_bytes,status) VALUES(?,?,?,?,?,?)',
        [envoiId,'v','12',serialized,Buffer.byteLength(serialized),'pending']);
    });
    return stage;
  };
  state.ack = async (remoteId = '9000') => state.db.withExclusiveTransactionAsync(async tx => {
    const row = await state.outbox();
    await tx.runAsync("UPDATE api_visit_outbox SET status='synced',remote_visit_id=? WHERE visite_id='v'", [remoteId]);
    await state.api.markSnapshotAcknowledged(tx, row, remoteId);
  });
  state.photoAck = async () => {
    const outbox = await state.outbox();
    const photo = (await state.api.getSnapshotUploadPhotos('v', outbox)).find(p => p.inclure_export === 1);
    if (!photo) return;
    assert.equal(photo.canonicalEntityKey, 'section||check');
    assert.ok(photo.uri.endsWith('.webp'));
    await state.db.runAsync('INSERT INTO api_visit_photo_outbox(photo_id,visite_id,envoi_photo_id,remote_client_id,remote_visit_id,uri,description,ordre,grand_format,status,remote_photo_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      [photo.id,'v','photo-' + outbox.envoi_id,'12',outbox.remote_visit_id,photo.uri,photo.label,1,0,'synced','remote-photo-' + outbox.envoi_id]);
    await state.api.recordPhotoAck(state.db, await state.db.getFirstAsync('SELECT * FROM api_visit_photo_outbox WHERE photo_id=?', [photo.id]));
  };
  state.ready = async () => { const stage = await state.queue(); await state.ack(); if (photos) await state.photoAck(); return stage; };
  return state;
}
async function main() {
  const upgrade = await fixture({ version: 57 });
  const oldPhoto = await upgrade.db.getFirstAsync('SELECT * FROM photos WHERE id=?', ['photo']);
  const migrate = load('database/migrate.js', { MIGRATIONS: migrations, DATABASE_SCHEMA_VERSION: 58 });
  await migrate.migrateDatabase(upgrade.db); await migrate.migrateDatabase(upgrade.db);
  assert.deepEqual(await upgrade.db.getFirstAsync('SELECT * FROM photos WHERE id=?', ['photo']), oldPhoto);
  assert.equal((await upgrade.db.getFirstAsync('SELECT MAX(version) AS n FROM schema_migrations')).n, 58);
  assert.equal(await upgrade.db.getFirstAsync('SELECT * FROM api_visit_local_revisions WHERE visite_id=?', ['v']), null);
  await upgrade.db.runAsync("UPDATE photos SET label=label,cree_le=datetime('now') WHERE id='photo'");
  assert.equal(await upgrade.db.getFirstAsync('SELECT * FROM api_visit_local_revisions WHERE visite_id=?', ['v']), null);
  await upgrade.db.runAsync("UPDATE _meta SET value='signature changed' WHERE key='signature_visite_v'");
  assert.equal((await upgrade.db.getFirstAsync('SELECT revision FROM api_visit_local_revisions WHERE visite_id=?', ['v'])).revision, 1);
  await upgrade.db.runAsync("DELETE FROM photos WHERE id='photo'");
  assert.equal((await upgrade.db.getFirstAsync('SELECT revision FROM api_visit_local_revisions WHERE visite_id=?', ['v'])).revision, 2);
  pass('57 → 58 preserves data, repeated runner is idempotent, semantic local revisions survive deletion');

  const full = await fixture();
  const stage = await full.queue(); await full.ack();
  assert.equal((await full.api.getSnapshotRestoreAvailability('v')).code, 'snapshot_photos_not_acknowledged');
  await full.photoAck();
  assert.equal((await full.api.getSnapshotRestoreAvailability('v')).available, true);
  assert.equal(await full.api.isSnapshotChanged('v', await full.outbox()), false);
  assert.equal((await full.api.getAcknowledgedVisitSnapshot('v')).state.tables.pre_allumage_champs.length, 1);
  const neighbor = await full.db.getFirstAsync("SELECT * FROM champs_visite WHERE visite_id='other'");
  const uri = (await full.db.getFirstAsync("SELECT uri FROM photos WHERE id='photo'")).uri;
  fs.unlinkSync(fileURLToPath(uri));
  await full.db.execAsync(`
    DELETE FROM photos WHERE id='photo';
    UPDATE champs_visite SET valeur='B' WHERE visite_id='v';
    UPDATE controles_visite SET avis='S',commentaire='B' WHERE visite_id='v';
    UPDATE notes SET contenu='Conclusion B' WHERE visite_id='v';
    UPDATE materiel SET marque='Marque B' WHERE visite_id='v';
    UPDATE equipements SET marque='Marque B',designation='CTA B' WHERE id='e';
    UPDATE reseaux SET nom_reseau='Circuit B' WHERE visite_id='v';
    UPDATE reseaux_site SET nom='Circuit B' WHERE id='net';
    UPDATE compteurs SET valeur='28' WHERE visite_id='v';
    UPDATE observations_equipement SET commentaire='B' WHERE visite_id='v';
    UPDATE observations_reseau SET t_dep_c='72' WHERE visite_id='v';
    UPDATE releves_compteur SET valeur_texte='28' WHERE visite_id='v';
    UPDATE mesures SET valeur_nombre=28 WHERE visite_id='v';
    UPDATE controles SET avis='N.S' WHERE visite_id='v';
    UPDATE remarques SET prestation='Réserve B',criticite=5 WHERE visite_id='v';
    UPDATE points_mesure_visite SET valeur='28' WHERE visite_id='v';
    UPDATE pre_allumage_locaux SET nom='Local PRE B' WHERE visite_id='v';
    UPDATE pre_allumage_rubriques SET nom='Section PRE B' WHERE visite_id='v';
    DELETE FROM pre_allumage_champs WHERE id='pa-field';
    UPDATE remar_items SET nom='Filtre B' WHERE id='filter';
    UPDATE remar_values SET commentaire='B' WHERE visite_id='v';
    DELETE FROM remar_report_focus WHERE visite_id='v';
    UPDATE attributs_libres SET valeur='B' WHERE id='a';
    UPDATE _meta SET value='{"nom":"B"}' WHERE key='signature_visite_v';
  `);
  assert.equal(await full.api.isSnapshotChanged('v', await full.outbox()), true);
  await full.api.restoreAcknowledgedVisitSnapshot('v', stage.envoiId);
  assert.equal(await full.api.isSnapshotChanged('v', await full.outbox()), false);
  assert.equal((await full.db.getFirstAsync("SELECT nom FROM remar_items WHERE id='filter'")).nom, 'Filtre A');
  assert.equal((await full.db.getFirstAsync("SELECT libelle FROM pre_allumage_champs WHERE id='pa-field'")).libelle, 'Libellé PRE');
  assert.equal((await full.db.getFirstAsync("SELECT value FROM _meta WHERE key='signature_visite_v'")).value, '{"nom":"Client A","paths":["M1 1L2 2"]}');
  const restoredPhoto = await full.db.getFirstAsync("SELECT * FROM photos WHERE id='photo'");
  assert.deepEqual(fs.readFileSync(fileURLToPath(restoredPhoto.uri)), full.originalBytes);
  assert.notEqual(restoredPhoto.uri, uri);
  assert.equal((await full.db.getFirstAsync("SELECT status FROM api_visit_photo_outbox WHERE photo_id='photo'")).status, 'synced');
  assert.deepEqual(await full.db.getFirstAsync("SELECT * FROM champs_visite WHERE visite_id='other'"), neighbor);
  assert.equal((await full.outbox()).envoi_id, stage.envoiId);
  assert.deepEqual(full.changes.at(-1), ['v', { restored: true }]);
  assert.equal((await full.db.getAllAsync('PRAGMA foreign_key_check')).length, 0);
  pass('full visit, PRE, REMAR, signature, private/exportable photos and ACK restore exactly; neighboring visit unchanged');

  const filesBefore = full.copied;
  for (let i=0;i<5;i++) assert.equal(await full.api.isSnapshotChanged('v', await full.outbox()), false);
  assert.equal(full.copied, filesBefore);
  await full.db.runAsync("INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES('v','lazy','empty','')");
  await full.db.runAsync("INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES('v','lazy','empty',NULL,NULL)");
  assert.equal(await full.api.isSnapshotChanged('v', await full.outbox()), false);
  pass('checking UI state performs no media copy; empty lazy rows do not create unsent changes');

  const inFlight = await fixture({ photos: false });
  const flightStage = await inFlight.queue();
  await inFlight.db.runAsync("UPDATE notes SET contenu='B while HTTP suspended' WHERE visite_id='v'");
  assert.equal(await inFlight.api.isSnapshotChanged('v', await inFlight.outbox()), true);
  await inFlight.ack();
  assert.equal((await inFlight.api.getAcknowledgedVisitSnapshot('v')).state.tables.notes[0].contenu, 'Conclusion A');
  assert.equal(await inFlight.api.isSnapshotChanged('v', await inFlight.outbox()), true);
  await inFlight.api.restoreAcknowledgedVisitSnapshot('v', flightStage.envoiId);
  assert.equal((await inFlight.db.getFirstAsync("SELECT contenu FROM notes WHERE visite_id='v'")).contenu, 'Conclusion A');
  pass('queued local-only edit is detected; delayed ACK promotes A while B remains dirty, then restores A');

  const captureRace = await fixture();
  captureRace.afterCopy = () => captureRace.db.runAsync("UPDATE notes SET contenu='Edit during copy' WHERE visite_id='v'");
  await assert.rejects(() => captureRace.queue(), error => error.code === 'snapshot_changed_during_capture');
  assert.equal((await captureRace.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshots')).n, 0);
  assert.equal((await captureRace.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_outbox')).n, 0);
  pass('edit during native media staging aborts queue without losing the edit');

  const shared = await fixture({ photos: false }); const sharedStage = await shared.ready();
  await shared.db.execAsync("INSERT INTO visites(id,site_id,installation_id,trame_id,statut) VALUES('same-local','s','local','icpe_v1','en_cours'); INSERT INTO materiel(id,visite_id,equipement_id,designation) VALUES('shared-m','same-local','e','Same equipment'); UPDATE equipements SET designation='Shared new name' WHERE id='e'; UPDATE notes SET contenu='Keep B' WHERE visite_id='v';");
  await assert.rejects(() => shared.api.restoreAcknowledgedVisitSnapshot('v', sharedStage.envoiId), error => error.code === 'snapshot_shared_data_changed');
  assert.equal((await shared.db.getFirstAsync("SELECT designation FROM equipements WHERE id='e'")).designation, 'Shared new name');
  assert.equal((await shared.db.getFirstAsync("SELECT contenu FROM notes WHERE visite_id='v'")).contenu, 'Keep B');
  pass('shared dependency changed by another visit refuses restoration atomically');

  const added = await fixture({ photos: false }); const addedStage = await added.ready();
  await added.db.execAsync("INSERT INTO compteurs_site(id,installation_id,type_code,libelle) VALUES('new-meter','local','energie','Nouveau'); INSERT INTO compteurs(id,visite_id,compteur_site_id,label) VALUES('new-counter','v','new-meter','Nouveau');");
  await added.api.restoreAcknowledgedVisitSnapshot('v', addedStage.envoiId);
  assert.equal((await added.db.getFirstAsync("SELECT actif FROM compteurs_site WHERE id='new-meter'")).actif, 0);
  assert.equal(await added.db.getFirstAsync("SELECT id FROM compteurs WHERE id='new-counter'"), null);
  pass('new exclusively owned persistent meter is retired so lazy loading cannot resurrect it');

  const rollback = await fixture(); const rollbackStage = await rollback.ready();
  await rollback.db.runAsync("UPDATE notes SET contenu='Do not lose B' WHERE visite_id='v'");
  rollback.failCopy = true;
  await assert.rejects(() => rollback.api.restoreAcknowledgedVisitSnapshot('v', rollbackStage.envoiId), /native copy failure/);
  rollback.failCopy = false;
  rollback.forceProjectionMismatch = true;
  await assert.rejects(() => rollback.api.restoreAcknowledgedVisitSnapshot('v', rollbackStage.envoiId), error => error.code === 'snapshot_projection_mismatch');
  rollback.forceProjectionMismatch = false;
  assert.equal((await rollback.db.getFirstAsync("SELECT contenu FROM notes WHERE visite_id='v'")).contenu, 'Do not lose B');
  assert.equal((await rollback.db.getFirstAsync("SELECT COUNT(*) AS n FROM journal_modifications WHERE action='intranet_restore'")).n, 0);
  assert.equal((await rollback.db.getFirstAsync("SELECT status FROM api_visit_photo_outbox WHERE photo_id='photo'")).status, 'synced');
  const baseline = (await rollback.api.getSnapshotUploadPhotos('v', await rollback.outbox())).find(p=>p.id==='photo');
  fs.writeFileSync(fileURLToPath(baseline.uri), 'corrupt backup');
  await assert.rejects(() => rollback.api.restoreAcknowledgedVisitSnapshot('v', rollbackStage.envoiId), error => error.code === 'snapshot_photo_corrupt');
  assert.equal((await rollback.db.getFirstAsync("SELECT contenu FROM notes WHERE visite_id='v'")).contenu, 'Do not lose B');
  pass('native copy failure, projection mismatch and corrupted baseline preserve all current data and ACKs');

  const followup = await fixture({ photos: false }); const followStage = await followup.ready();
  await followup.db.execAsync("INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe) VALUES('removed-here','reserve_lignee','root-remark','retrait_visite','v'); DELETE FROM remarques WHERE id='remark'; UPDATE reserves_suivi SET statut='levee',levee_le='2026-12-09' WHERE id='follow'; INSERT INTO historique_reserves(id,reserve_id,type_evenement,ancien_statut,nouveau_statut,source_visite_id) VALUES('closed-here','follow','levee','ouverte','levee','v');");
  await followup.api.restoreAcknowledgedVisitSnapshot('v', followStage.envoiId);
  assert.equal(await followup.db.getFirstAsync("SELECT id FROM provenances WHERE id='removed-here'"), null);
  assert.equal((await followup.db.getFirstAsync("SELECT statut FROM reserves_suivi WHERE id='follow'")).statut, 'ouverte');
  assert.equal(await followup.db.getFirstAsync("SELECT id FROM historique_reserves WHERE id='closed-here'"), null);
  assert.ok(await followup.db.getFirstAsync("SELECT id FROM remarques WHERE id='remark'"));
  pass('visit-owned withdrawal tombstone and treatment effect are compensated without erasing original remark history');

  await followup.db.execAsync("UPDATE notes SET contenu='B' WHERE visite_id='v'; UPDATE reserves_suivi SET statut='levee' WHERE id='follow'; INSERT INTO historique_reserves(id,reserve_id,type_evenement,ancien_statut,nouveau_statut,source_visite_id) VALUES('closed-again','follow','levee','ouverte','levee','v'); UPDATE reserves_suivi SET statut='archivee',archivee_le='2026-12-10' WHERE id='follow'; INSERT INTO historique_reserves(id,reserve_id,type_evenement,ancien_statut,nouveau_statut) VALUES('manual-later','follow','archivage','levee','archivee');");
  await followup.api.restoreAcknowledgedVisitSnapshot('v', followStage.envoiId);
  assert.equal((await followup.db.getFirstAsync("SELECT statut FROM reserves_suivi WHERE id='follow'")).statut, 'archivee');
  assert.ok(await followup.db.getFirstAsync("SELECT id FROM historique_reserves WHERE id='manual-later'"));
  assert.equal(await followup.db.getFirstAsync("SELECT id FROM historique_reserves WHERE id='closed-again'"), null);
  pass('a later independent Pilotage action remains authoritative');

  const rebase = await fixture(); const rebaseStage = await rebase.ready();
  const oldRoot = rebase.FileSystem.documentDirectory;
  const nextRootPath = path.join(rebase.directory, 'new-device-documents');
  fs.cpSync(fileURLToPath(oldRoot), nextRootPath, { recursive: true });
  rebase.FileSystem.documentDirectory = pathToFileURL(nextRootPath + path.sep).href;
  for (const photo of await rebase.db.getAllAsync('SELECT id,uri FROM photos'))
    await rebase.db.runAsync('UPDATE photos SET uri=? WHERE id=?', [photo.uri.replace(oldRoot,rebase.FileSystem.documentDirectory),photo.id]);
  for (const photo of await rebase.db.getAllAsync('SELECT photo_id,uri FROM api_visit_photo_outbox'))
    await rebase.db.runAsync('UPDATE api_visit_photo_outbox SET uri=? WHERE photo_id=?', [photo.uri.replace(oldRoot,rebase.FileSystem.documentDirectory),photo.photo_id]);
  rebase.reopen();
  assert.equal(await rebase.api.isSnapshotChanged('v', await rebase.outbox()), false);
  await rebase.db.runAsync("UPDATE notes SET contenu='B on new device' WHERE visite_id='v'");
  await rebase.api.restoreAcknowledgedVisitSnapshot('v', rebaseStage.envoiId);
  const rebased = await rebase.db.getFirstAsync("SELECT uri FROM photos WHERE id='photo'");
  assert.ok(rebased.uri.startsWith(rebase.FileSystem.documentDirectory));
  assert.deepEqual(fs.readFileSync(fileURLToPath(rebased.uri)), rebase.originalBytes);
  const json = JSON.parse((await rebase.db.getFirstAsync("SELECT payload_json FROM api_visit_photo_references WHERE visite_id='v'")).payload_json);
  assert.ok(json.photos[0].local_uri.startsWith(rebase.FileSystem.documentDirectory));
  assert.equal(await rebase.api.isSnapshotChanged('v', await rebase.outbox()), false);
  pass('restart and changed Android document root retain clean fingerprints and restore nested JSON/media paths');

  await assert.rejects(() => rebase.api.restoreAcknowledgedVisitSnapshot('v', 'obsolete-upload'), error => error.code === 'snapshot_ack_changed');
  await rebase.db.runAsync("UPDATE api_visit_photo_outbox SET status='retry',attempt_count=1,http_status=NULL WHERE photo_id='photo'");
  await assert.rejects(() => rebase.api.restoreAcknowledgedVisitSnapshot('v', rebaseStage.envoiId), error => error.code === 'snapshot_photo_transport_active');
  pass('stale expected ACK and uncertain photo POST refuse restoration');

  const withdrawn = await fixture({ photos: false });
  const tombstone = { id:'old-withdrawal',entite_type:'reserve_lignee',entite_id:'root-remark',origine:'retrait_visite',reference_externe:'history' };
  await withdrawn.db.runAsync('INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe) VALUES(?,?,?,?,?)', Object.values(tombstone));
  const withdrawnStage = await withdrawn.ready();
  await withdrawn.db.runAsync("DELETE FROM provenances WHERE id='old-withdrawal'");
  await withdrawn.db.runAsync("INSERT INTO provenances(id,entite_type,entite_id,origine,details_json) VALUES('reprise-here','remarque','remark','reprise_remarque_precedente',?)",
    [JSON.stringify({ action:'reprendre',ligneeId:'root-remark',retraitsAnnules:[tombstone] })]);
  await withdrawn.api.restoreAcknowledgedVisitSnapshot('v', withdrawnStage.envoiId);
  assert.ok(await withdrawn.db.getFirstAsync("SELECT id FROM provenances WHERE id='old-withdrawal'"));
  assert.equal(await withdrawn.db.getFirstAsync("SELECT id FROM provenances WHERE id='reprise-here'"), null);
  pass('undoing an explicit reprise restores only the tombstone that this visit had cancelled');

  const foreignKeys = await fixture({ photos: false }); const fkStage = await foreignKeys.ready();
  await foreignKeys.db.execAsync("INSERT INTO remarques(id,visite_id,prestation) VALUES('new-r','v','New'); INSERT INTO reserves_suivi(id,site_id,source_visite_id,source_remarque_id) VALUES('new-follow','s','v','new-r'); INSERT INTO historique_reserves(id,reserve_id,type_evenement,source_visite_id) VALUES('new-follow-event','new-follow','creation','v'); PRAGMA foreign_keys=OFF;");
  await foreignKeys.api.restoreAcknowledgedVisitSnapshot('v', fkStage.envoiId);
  assert.equal(await foreignKeys.db.getFirstAsync("SELECT id FROM historique_reserves WHERE id='new-follow-event'"), null);
  assert.equal((await foreignKeys.db.getAllAsync('PRAGMA foreign_key_check')).length, 0);
  pass('exclusive connection without inherited foreign_keys restores with explicit child cleanup and integrity postcheck');

  const guarded = await fixture(); await guarded.ready();
  for (const [status, attempts, code] of [
    ['sending',1,null], ['retry',1,null], ['auth_error',0,null], ['pending',1,null],
    ['rejected',1,'invalid_photo_ack'], ['rejected',1,'idempotency_conflict'], ['rejected',1,'http_redirect_blocked'],
  ]) {
    await guarded.db.runAsync("UPDATE api_visit_photo_outbox SET status=?,attempt_count=?,error_code=? WHERE photo_id='photo'", [status,attempts,code]);
    await assert.rejects(() => guarded.db.runAsync("DELETE FROM photos WHERE id='photo'"), /Envoi photo en cours ou résultat à vérifier/);
  }
  await guarded.db.runAsync("UPDATE api_visit_photo_outbox SET status='pending',attempt_count=0,error_code=NULL WHERE photo_id='photo'");
  await guarded.db.runAsync("DELETE FROM photos WHERE id='photo'");
  pass('SQL deletion guard preserves every uncertain transport and still permits never-attempted photo deletion');

  const gc = await fixture(); const oldStage = await gc.ready();
  const oldPhotos = await gc.api.getSnapshotUploadPhotos('v', await gc.outbox());
  const retained = oldPhotos.find(photo => photo.id === 'local-photo');
  await gc.db.runAsync("INSERT INTO photos(id,visite_id,uri,inclure_export) VALUES('keep-old-file','other',?,0)", [retained.uri]);
  await gc.db.execAsync("DELETE FROM api_visit_photo_outbox WHERE visite_id='v'; DELETE FROM api_visit_outbox WHERE visite_id='v'; UPDATE notes SET contenu='Version suivante' WHERE visite_id='v';");
  const nextStage = await gc.queue('next-version');
  assert.equal((await gc.api.pruneObsoleteVisitSnapshots(gc.db,'v')).skipped, true);
  assert.ok(await gc.db.getFirstAsync('SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id=?', [oldStage.envoiId]));
  await gc.ack('9001');
  assert.equal((await gc.api.pruneObsoleteVisitSnapshots(gc.db,'v')).skipped, true);
  gc.failDelete = true;
  await gc.photoAck();
  assert.equal((await gc.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshots')).n, 1);
  assert.ok(fs.existsSync(fileURLToPath(oldPhotos.find(photo=>photo.id==='photo').uri)), 'native deletion failure leaves file retryable');
  assert.equal((await gc.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshot_gc')).n, 2);
  gc.failDelete = false;
  await gc.api.pruneObsoleteVisitSnapshots(gc.db,'v');
  assert.equal(fs.existsSync(fileURLToPath(oldPhotos.find(photo=>photo.id==='photo').uri)), false);
  assert.equal(fs.existsSync(fileURLToPath(retained.uri)), true, 'another visit still references this private copy');
  await gc.db.runAsync("DELETE FROM photos WHERE id='keep-old-file'");
  await gc.api.pruneObsoleteVisitSnapshots(gc.db,'v');
  assert.equal(fs.existsSync(fileURLToPath(retained.uri)), false);
  assert.equal((await gc.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshot_gc')).n, 0);
  for (const photo of await gc.api.getSnapshotUploadPhotos('v', await gc.outbox())) assert.ok(fs.existsSync(fileURLToPath(photo.uri)));
  const pendingPayload = await gc.builder('v','future-version');
  const pendingStage = await gc.api.captureStage(gc.db,'v','future-version',pendingPayload.serialized);
  await gc.db.withExclusiveTransactionAsync(tx => gc.api.saveQueuedSnapshot(tx,pendingStage));
  await gc.api.pruneObsoleteVisitSnapshots(gc.db,'v');
  assert.ok(await gc.db.getFirstAsync("SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id='future-version' AND status='queued'"));
  assert.ok(await gc.db.getFirstAsync('SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id=?', [nextStage.envoiId]));
  pass('GC waits for every new ACK, retains queued/latest/live references, retries filesystem failure and removes obsolete bytes only');

  const late = await fixture(); const lateStage = await late.queue(); await late.ack('9100');
  const latePhoto = (await late.api.getSnapshotUploadPhotos('v',await late.outbox())).find(photo=>photo.id==='photo');
  await late.db.execAsync("DELETE FROM photos WHERE id='photo'; DELETE FROM api_visit_outbox WHERE visite_id='v';");
  await late.queue('later-complete'); await late.ack('9101');
  await late.api.pruneObsoleteVisitSnapshots(late.db,'v');
  assert.ok(await late.db.getFirstAsync('SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id=?',[lateStage.envoiId]));
  await late.api.recordPhotoAck(late.db,{ photo_id:'photo',visite_id:'v',envoi_photo_id:'old-in-flight',remote_client_id:'12',remote_visit_id:'9100',
    uri:latePhoto.uri,description:'Légende A',ordre:1,grand_format:0,status:'synced',remote_photo_id:'old-remote-photo' });
  assert.equal(await late.db.getFirstAsync('SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id=?',[lateStage.envoiId]),null);
  assert.equal((await late.outbox()).remote_visit_id,'9101');
  pass('older incomplete photo version is retained until its late ACK, without changing the newer acknowledged upload');

  const repeated = await fixture(); const repeatedStage = await repeated.ready();
  await repeated.db.runAsync("UPDATE notes SET contenu='B' WHERE visite_id='v'");
  await repeated.api.restoreAcknowledgedVisitSnapshot('v', repeatedStage.envoiId);
  const firstFiles = await repeated.db.getAllAsync("SELECT uri FROM photos WHERE visite_id='v'");
  const immutable = await repeated.api.getSnapshotUploadPhotos('v',await repeated.outbox());
  await repeated.db.runAsync("UPDATE notes SET contenu='C' WHERE visite_id='v'");
  await repeated.api.restoreAcknowledgedVisitSnapshot('v', repeatedStage.envoiId);
  for (const file of firstFiles) assert.equal(fs.existsSync(fileURLToPath(file.uri)),false);
  for (const file of await repeated.db.getAllAsync("SELECT uri FROM photos WHERE visite_id='v'")) assert.ok(fs.existsSync(fileURLToPath(file.uri)));
  for (const file of immutable) assert.ok(fs.existsSync(fileURLToPath(file.uri)));
  assert.equal((await repeated.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshot_gc')).n,0);
  pass('repeated restore removes previous working copies while keeping the immutable baseline and latest photos');

  const orphan = await fixture({ photos: false });
  await orphan.db.runAsync("INSERT INTO provenances(id,entite_type,entite_id,origine,details_json) VALUES('remark-origin','remarque','remark','reprise_historique','{\"source\":\"A\"}')");
  const orphanStage = await orphan.ready();
  await orphan.db.runAsync("DELETE FROM remarques WHERE id='remark'");
  await orphan.api.restoreAcknowledgedVisitSnapshot('v', orphanStage.envoiId);
  assert.equal((await orphan.db.getFirstAsync("SELECT COUNT(*) AS n FROM provenances WHERE id='remark-origin'")).n,1);
  assert.equal((await orphan.db.getFirstAsync("SELECT prestation FROM remarques WHERE id='remark'")).prestation,'Réserve A');
  pass('restoring a deleted remark handles its surviving polymorphic provenance without duplicate IDs');

  const abandoned = await fixture(); const abandonedStage = await abandoned.queue();
  const abandonedFiles = await abandoned.api.getSnapshotUploadPhotos('v',await abandoned.outbox());
  assert.equal((await abandoned.api.retireNeverSentSnapshot(abandoned.db,await abandoned.outbox())).retired,false);
  await abandoned.db.runAsync("UPDATE api_visit_outbox SET status='validation_error',attempt_count=1,error_code='queued_payload_stale' WHERE visite_id='v'");
  await abandoned.db.withExclusiveTransactionAsync(async tx=>{
    assert.equal((await abandoned.api.retireNeverSentSnapshot(tx,await abandoned.outbox())).retired,true);
    await tx.runAsync("DELETE FROM api_visit_outbox WHERE visite_id='v'");
  });
  assert.equal(await abandoned.db.getFirstAsync('SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id=?',[abandonedStage.envoiId]),null);
  assert.equal((await abandoned.db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_snapshot_gc')).n,2);
  for(const file of abandonedFiles)assert.ok(fs.existsSync(fileURLToPath(file.uri)));
  await abandoned.ready();
  for(const file of abandonedFiles)assert.equal(fs.existsSync(fileURLToPath(file.uri)),false);
  const uncertain = await fixture({photos:false}); const uncertainStage=await uncertain.queue();
  await uncertain.db.runAsync("UPDATE api_visit_outbox SET status='validation_error',attempt_count=1,error_code='invalid_ack' WHERE visite_id='v'");
  assert.equal((await uncertain.api.retireNeverSentSnapshot(uncertain.db,await uncertain.outbox())).retired,false);
  assert.ok(await uncertain.db.getFirstAsync('SELECT envoi_id FROM api_visit_snapshots WHERE envoi_id=?',[uncertainStage.envoiId]));
  pass('terminal discard retires only a proven never-sent capture; uncertain ACK evidence remains protected');

  const gif = await fixture();
  const gifUri = gif.photo('evidence.GIF',Buffer.from('GIF89a evidence bytes'));
  await gif.db.runAsync("UPDATE photos SET uri=? WHERE id='photo'",[gifUri]);
  await gif.queue();
  assert.ok((await gif.api.getSnapshotUploadPhotos('v',await gif.outbox())).find(file=>file.id==='photo').uri.endsWith('.gif'));
  pass('captured native file extension preserves GIF transport MIME');

  const referenceOnly = await fixture(); const referenceStage = await referenceOnly.ready();
  const revisionBefore = (await referenceOnly.db.getFirstAsync("SELECT revision FROM api_visit_local_revisions WHERE visite_id='v'")).revision;
  await referenceOnly.db.runAsync("UPDATE api_visit_photo_references SET payload_json='{\"cache\":\"downloaded after ACK\"}' WHERE visite_id='v'");
  await referenceOnly.db.runAsync("INSERT INTO api_visit_photo_local_choices(visite_id,context_key,remote_client_id,remote_site_id,remote_local_id) VALUES('v','panel','12','45','991')");
  assert.equal(await referenceOnly.api.isSnapshotChanged('v',await referenceOnly.outbox()),false);
  assert.equal((await referenceOnly.db.getFirstAsync("SELECT revision FROM api_visit_local_revisions WHERE visite_id='v'")).revision,revisionBefore);
  await referenceOnly.db.runAsync("UPDATE notes SET contenu='B' WHERE visite_id='v'");
  await referenceOnly.api.restoreAcknowledgedVisitSnapshot('v',referenceStage.envoiId);
  assert.equal(await referenceOnly.db.getFirstAsync("SELECT * FROM api_visit_photo_local_choices WHERE visite_id='v'"),null);
  assert.ok(JSON.parse((await referenceOnly.db.getFirstAsync("SELECT payload_json FROM api_visit_photo_references WHERE visite_id='v'")).payload_json).photos);
  pass('consulting/pinning historical photo references stays green and leaves legacy revision unchanged; full restore still restores the cache');

  console.log('Snapshot SQLite/native-file checks passed: ' + checks);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  for (const close of sessions) close();
  fs.rmSync(work, { recursive: true, force: true });
});
