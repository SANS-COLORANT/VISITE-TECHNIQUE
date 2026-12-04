/**
 * Secure, user-portable METRA backup (Android Google Play).
 *  - Password-protected AES-256 ZIP, all private visit/mission media directories.
 *  - Legacy v1 ZIP import requires explicit informed consent.
 *  - Validate paths, manifest, size and database integrity before changing data.
 *  - Local rollback snapshot retained if replacement or rollback fails.
 *
 * No password is written to SQLite, preferences, ZIPs, telemetry or logs.
 * Optional remembered passphrases are encrypted by Android SecureStore.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as SQLite from 'expo-sqlite';
import { NativeModules } from 'react-native';
import { enregistrerArchiveDansDossier } from './backupLocalExport.js';
import { lireMotDePasseSauvegardeMemorise, memoriserMotDePasseSauvegarde } from './backupPassphrase.js';
import {
  zipWithPassword, unzipWithPassword, unzip, isPasswordProtected,
  listContents,
} from 'react-native-zip-archive';
import { getDb } from './db.js';
import { DATABASE_NAME, DATABASE_SCHEMA_VERSION } from './database/constants.js';
import { closeAppDatabase, openAppDatabase, verifyDatabaseIntegrity, waitForDatabaseBackgroundWork } from './database/index.js';
import { beginRestoreSession, endRestoreSession, getRestoreJournal } from './database/restoreRecoveryRuntime.js';
import { getSaveActivity } from './saveActivity.js';
import {
  BACKUP_FORMAT, BACKUP_FORMAT_VERSION, BACKUP_ENCRYPTION,
  BACKUP_MAX_UNCOMPRESSED_BYTES, validerMotDePasseSauvegarde,
  validerManifesteSauvegarde, validerEntreesZip, normaliserCheminArchive, rebaserUriLocale, cheminMediaRelatif,
} from './backupPolicy.js';

const ROOTS = Object.freeze(['visite-technique/', 'metra-missions/']);
const DATA_ROOT = 'data/';
const BACKUP_PREFIX = 'METRA_Chiffre_';
const PRIVATE_BACKUP_FOLDER = 'metra-encrypted-backups/';
let backupBusy = false;

const native = (uri) => String(uri || '').replace(/^file:\/\//, '');
const root = () => {
  if (!FileSystem.documentDirectory || !FileSystem.cacheDirectory) {
    throw new Error('Stockage privé Android indisponible.');
  }
  return FileSystem.documentDirectory;
};
const dbUri = () => root() + 'SQLite/' + DATABASE_NAME;
const exists = async (uri) => Boolean((await FileSystem.getInfoAsync(uri))?.exists);
const safeRemove = async (uri) => FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
const ensureDir = async (uri) => FileSystem.makeDirectoryAsync(uri, { intermediates: true });
const cleanDir = async (uri) => { await safeRemove(uri); await ensureDir(uri); };
function stamp() { return new Date().toISOString().replace(/[:.]/g, '-'); }
function requireIdle() {
  if (backupBusy) throw new Error('Une opération de sauvegarde ou de restauration est déjà en cours.');
  const s = getSaveActivity();
  if (s.pending > 0 || s.lastError) {
    throw new Error('Des champs ou photographies sont encore en cours d’enregistrement, ou un enregistrement a échoué. Finalise les saisies avant de sauvegarder.');
  }
}
async function requireSpace(requiredBytes) {
  let available = null;
  try { available = await FileSystem.getFreeDiskStorageAsync(); } catch {}
  if (Number.isFinite(available) && available < requiredBytes) {
    throw new Error('Espace libre insuffisant pour préparer et vérifier la sauvegarde/restauration. Libère du stockage sans supprimer les données METRA.');
  }
}
async function checkPhotos(db) {
  // All new visit photos are private app files and must physically exist.
  const rows = await db.getAllAsync('SELECT id, uri FROM photos');
  let missing = 0, outsideBackup = 0;
  const allowed = ROOTS.map(folder => root() + folder);
  for (const row of rows) {
    const uri = String(row.uri || '');
    if (!uri) { missing++; continue; }
    const managed = allowed.some(folder => uri.startsWith(folder));
    // Do not silently claim that gallery/cache/external photos are inside
    // a complete backup when the referenced bytes are outside owned roots.
    if (!managed && (/^file:\/\//.test(uri) || /^content:\/\//.test(uri))) {
      outsideBackup++;
      continue;
    }
    if (managed && !(await exists(uri))) missing++;
  }
  if (missing || outsideBackup) {
    throw new Error('Sauvegarde complète suspendue : ' + missing + ' photo(s) manquante(s), ' +
      outsideBackup + ' photo(s) référencée(s) hors des dossiers durables METRA. Ne supprime pas l’application. Fais d’abord diagnostiquer ou rapatrier ces fichiers.');
  }
  return rows.length;
}
async function countRows(db) {
  const [visites, photos] = await Promise.all([
    db.getFirstAsync('SELECT COUNT(*) AS n FROM visites'),
    db.getFirstAsync('SELECT COUNT(*) AS n FROM photos'),
  ]);
  return { visites: Number(visites?.n || 0), photos: Number(photos?.n || 0) };
}
async function checkpoint(db) { await db.execAsync('PRAGMA wal_checkpoint(TRUNCATE);'); }
/** SQLite's VACUUM INTO produces a consistent file snapshot even with WAL.
 * Do not copy the live .db: concurrent Intranet writes can still be in -wal.
 * The path is a private filename generated by METRA, bound as an SQL parameter.
 */
async function snapshotDatabase(db, destination) {
  await safeRemove(destination);
  await db.runAsync('VACUUM INTO ?', [native(destination)]);
  const info = await FileSystem.getInfoAsync(destination, { size: true });
  if (!info?.exists || Number(info.size || 0) < 1024) {
    throw new Error('Snapshot SQLite incomplet : aucune sauvegarde ne sera diffusée.');
  }
}
async function cleanJournals(base) {
  for (const suffix of ['-wal', '-shm', '-journal']) await FileSystem.deleteAsync(base + suffix,{idempotent:true});
}
async function copyRoots(from, to) {
  for (const name of ROOTS) {
    if (await exists(from + name)) await FileSystem.copyAsync({ from: from + name, to: to + name });
    else await ensureDir(to + name);
  }
}
async function checkNativeEncryptedArchive(uri) {
  if (!(await isPasswordProtected(native(uri)))) throw new Error('Le ZIP exporté n’est pas protégé par un mot de passe : export annulé.');
  const entries = await listContents(native(uri));
  const total = validerEntreesZip(entries);
  const files = entries.filter(item => !item.isDirectory);
  if (!files.length || files.some(item => !item.isEncrypted)) {
    throw new Error('Au moins un fichier de la sauvegarde ZIP n’est pas chiffré.');
  }
  return total;
}

async function enregistrerArchiveChiffree(archive) {
  const writer=NativeModules.MetraPdf;
  return enregistrerArchiveDansDossier({archive,fileSystem:FileSystem,
    copy:typeof writer?.copyBackupToDocument==='function'?(source,destination)=>writer.copyBackupToDocument(source,destination):null});
}

/** Export AES-256. A remembered passphrase is optional and device-local. */
export async function exporterSauvegardeChiffree({ motDePasse, utiliserMotDePasseMemorise=false, memoriserMotDePasse=false, destination='local' } = {}) {
  if(!['local','share','private'].includes(destination))throw Error('Destination de sauvegarde inconnue.');
  const saved=utiliserMotDePasseMemorise?await lireMotDePasseSauvegardeMemorise():null;
  if(utiliserMotDePasseMemorise&&!saved)throw Error('Mot de passe mémorisé indisponible. Saisis-le à nouveau.');
  const password = validerMotDePasseSauvegarde(utiliserMotDePasseMemorise?saved:motDePasse);
  requireIdle();
  backupBusy = true;
  const id = stamp();
  const travail = FileSystem.cacheDirectory + 'metra-backup-work-' + id + '/';
  const archive = root() + PRIVATE_BACKUP_FOLDER + BACKUP_PREFIX + id + '.zip';
  let archiveValide = false;
  try {
    const db = await getDb();
    const integrity = await verifyDatabaseIntegrity(db);
    if (!integrity.integrityOk || !integrity.foreignKeysOk) throw new Error('SQLite n’est pas intègre. Sauvegarde refusée pour éviter une copie corrompue.');
    await checkPhotos(db);
    const source = dbUri();
    const info = await FileSystem.getInfoAsync(source, { size: true });
    if (!info?.exists || Number(info?.size || 0) <= 0) throw new Error('Base SQLite source introuvable.');
    await requireSpace(Number(info.size) * 3 + 64 * 1024 * 1024);
    await cleanDir(travail);
    await ensureDir(travail + 'database/');
    await ensureDir(travail + DATA_ROOT);
    await snapshotDatabase(db, travail + 'database/' + DATABASE_NAME);
    await copyRoots(root(), travail + DATA_ROOT);

    const counts = await countRows(db);
    const manifeste = {
      format: BACKUP_FORMAT,
      formatVersion: BACKUP_FORMAT_VERSION,
      schemaVersion: DATABASE_SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      database: 'database/' + DATABASE_NAME,
      photosRoot: DATA_ROOT + 'visite-technique/photos/',
      dataRoots: ROOTS.map(folder => DATA_ROOT + folder),
      counts,
      encryption: BACKUP_ENCRYPTION,
    };
    validerManifesteSauvegarde(manifeste, DATABASE_NAME, DATABASE_SCHEMA_VERSION);
    await FileSystem.writeAsStringAsync(travail + 'manifest.json', JSON.stringify(manifeste));
    await ensureDir(root() + PRIVATE_BACKUP_FOLDER);
    await safeRemove(archive);
    await zipWithPassword(native(travail), native(archive), password, BACKUP_ENCRYPTION);
    await checkNativeEncryptedArchive(archive);
    archiveValide = true; // Garder une copie chiffrée privée, même si le choix externe est annulé.
    // Clean the unencrypted staging tree BEFORE opening any Android picker.
    await safeRemove(travail);
    let passwordRemembered=Boolean(utiliserMotDePasseMemorise);
    let rememberFailed=false;
    if(memoriserMotDePasse){
      try{await memoriserMotDePasseSauvegarde(password);passwordRemembered=true;}
      catch{rememberFailed=true;}
    }
    const result={manifeste,nom:archive.split('/').pop(),uri:archive,encryption:BACKUP_ENCRYPTION,
      savedLocally:true,savedExternal:false,partage:false,passwordRemembered,rememberFailed};
    if(destination==='local')return {...result,...await enregistrerArchiveChiffree(archive)};
    if(destination==='share'){
      if (!(await Sharing.isAvailableAsync())) throw new Error('Le partage Android est indisponible. La copie chiffrée reste dans METRA.');
      await Sharing.shareAsync(archive, { mimeType: 'application/zip', dialogTitle: 'Partager la sauvegarde chiffrée METRA' });
      return {...result,partage:true};
    }
    return result;
  } finally {
    await safeRemove(travail);
    if (!archiveValide) await safeRemove(archive);
    backupBusy = false;
  }
}

/** Only return an existing, structurally verified encrypted ZIP. */
async function derniereArchiveChiffree() {
  const folder = root() + PRIVATE_BACKUP_FOLDER;
  const info = await FileSystem.getInfoAsync(folder);
  if (!info?.exists) throw new Error('Aucune sauvegarde chiffrée locale à partager.');
  const files = (await FileSystem.readDirectoryAsync(folder))
    .filter(name => name.startsWith(BACKUP_PREFIX) && name.endsWith('.zip'))
    .sort().reverse();
  for (const name of files) {
    const uri = folder + name;
    if (!(await exists(uri))) continue;
    await checkNativeEncryptedArchive(uri);
    return {nom:name,uri};
  }
  throw new Error('Aucune archive chiffrée valide disponible.');
}

export async function enregistrerDerniereSauvegardeChiffree() {
  if(backupBusy)throw Error('Une opération de sauvegarde est en cours.');
  backupBusy=true;
  try{
    const archive=await derniereArchiveChiffree();
    return {...archive,...await enregistrerArchiveChiffree(archive.uri)};
  }finally{backupBusy=false;}
}

/** Android Sharesheet may outlive the call. Preserve the private ZIP. */
export async function partagerDerniereSauvegardeChiffree() {
  if(backupBusy)throw Error('Une opération de sauvegarde est en cours.');
  const archive=await derniereArchiveChiffree();
  if (!(await Sharing.isAvailableAsync())) throw new Error('Le partage Android est indisponible.');
  await Sharing.shareAsync(archive.uri, { mimeType: 'application/zip', dialogTitle: 'Partager la sauvegarde chiffrée METRA' });
  return {...archive,partage:true};
}
async function inspectArchive(uri, { motDePasse, autoriserArchiveAncienne }) {
  const entries = await listContents(native(uri));
  const total = validerEntreesZip(entries);
  const encrypted = await isPasswordProtected(native(uri));
  const files = entries.filter(e => !e.isDirectory);
  if (encrypted) {
    if (files.some(e => !e.isEncrypted)) throw new Error('Archive partiellement chiffrée : restauration refusée.');
    validerMotDePasseSauvegarde(motDePasse);
  } else if (!autoriserArchiveAncienne) {
    throw new Error('Cette archive ZIP n’est pas chiffrée. Active explicitement l’option « Ancienne sauvegarde non chiffrée » pour l’importer.');
  }
  if (total > BACKUP_MAX_UNCOMPRESSED_BYTES) throw new Error('Sauvegarde trop volumineuse.');
  await requireSpace(Math.ceil(total * 2.2) + 64 * 1024 * 1024);
  return { encrypted, total };
}
async function validateRestoredContent(unpacked, encrypted) {
  const manifestUri = unpacked + 'manifest.json';
  if (!(await exists(manifestUri))) throw new Error('Manifeste METRA absent du ZIP.');
  const manifeste = JSON.parse(await FileSystem.readAsStringAsync(manifestUri));
  const policy = validerManifesteSauvegarde(manifeste, DATABASE_NAME, DATABASE_SCHEMA_VERSION);
  if (policy.formatVersion === 2 && !encrypted) throw new Error('Une sauvegarde METRA version 2 doit être entièrement chiffrée.');
  const restoredDatabase = unpacked + policy.dbPath;
  const sourceInfo = await FileSystem.getInfoAsync(restoredDatabase, { size: true });
  if (!sourceInfo?.exists || Number(sourceInfo.size || 0) < 1024) throw new Error('Base SQLite manquante ou trop petite dans le ZIP.');
  if (policy.formatVersion === 2) {
    for (const folder of ROOTS) {
      if (!(await exists(unpacked + DATA_ROOT + folder))) {
        throw new Error('La sauvegarde complète ne contient pas le dossier ' + folder);
      }
    }
  }
  return { manifeste, policy, restoredDatabase };
}
const safeSqlId = (id) => '"' + String(id).replace(/"/g, '""') + '"';
const MEDIA_COLUMNS = Object.freeze({
  photos: ['uri'],
  api_latest_visit_photos: ['local_uri'],
  api_photo_files: ['local_uri'],
  mission_photos: ['file_uri','preview_uri','thumbnail_uri'],
  mission_documents: ['file_uri'],
  mission_map_layers: ['source_uri'],
  mission_measure_series: ['source_file_uri'],
});
// Other files METRA owns under visite-technique/ are archived too, but their
// absolute paths were not moved to the new device's folder after a restore:
// site plans, client/site pictures and photo uploads still queued. They are
// only rebased; they are not added to the missing-media count, so a restore
// that worked before is never refused for them.
const REFERENCES_A_RECALER = Object.freeze({
  sites: ['plan_uri', 'image_uri'],
  clients: ['image_uri'],
  api_visit_photo_outbox: ['uri'],
});
// Rejects plain and percent-encoded traversal; legacy `#` / bare `%` photo
// names become missing media instead of aborting the restore (backupPolicy.js).
function relativeOwnedUri(value) {
  return cheminMediaRelatif(value, ROOTS);
}
async function eachMedia(db,callback,colonnes=MEDIA_COLUMNS) {
  for (const [table, columns] of Object.entries(colonnes)) {
    const found=await db.getFirstAsync("SELECT name FROM sqlite_master WHERE type='table' AND name=?",[table]);
    if(!found)continue;
    const cols=new Set((await db.getAllAsync('PRAGMA table_info('+safeSqlId(table)+')')).map(r=>r.name));
    for(const col of columns) {
      if(!cols.has(col))continue;
      const name=safeSqlId(table),identifier=safeSqlId(col);
      const rows=await db.getAllAsync('SELECT DISTINCT '+identifier+' AS uri FROM '+name+' WHERE '+identifier+' IS NOT NULL AND '+identifier+" != ''");
      for(const {uri} of rows)await callback({table,name,identifier,uri});
    }
  }
}
async function rebaseKnownFileUris(db) {
  const recaler=async ({name,identifier,uri})=>{
    const relative=relativeOwnedUri(uri);
    if(relative && root()+relative!==uri) await db.runAsync('UPDATE '+name+' SET '+identifier+'=? WHERE '+identifier+'=?',[root()+relative,uri]);
  };
  await eachMedia(db,recaler);
  // An unsafe or odd value in these columns is left as it was: never a
  // reason to abort a restore that did not look at them before.
  await eachMedia(db,async (media)=>{ try { await recaler(media); } catch {} },REFERENCES_A_RECALER);
}
async function mediaReport(db, policy, unpacked = null) {
  const missing=new Set(), unarchived=new Set(), missingPhotos=new Set();
  // Inspect the staged archive, not the old device's files. For v1 only visit
  // photos were archived; other local references are explicitly not guaranteed.
  await eachMedia(db,async ({table,uri})=>{
    const relative=relativeOwnedUri(uri);
    const key=table+':'+uri;
    if(!relative) {
      if(table==='photos' || /^file:\/\//i.test(uri) || /^content:\/\//i.test(uri) || uri.startsWith('/')) {
        missing.add(key);if(table==='photos')missingPhotos.add(key);
      }
      return;
    }
    if(policy.formatVersion===1 && !relative.startsWith('visite-technique/photos/')) {
      unarchived.add(key);
      if(table==='photos'){missing.add(key);missingPhotos.add(key);}
      return;
    }
    const path=unpacked
      ? (policy.formatVersion===1 ? unpacked+'photos/'+relative.slice('visite-technique/photos/'.length) : unpacked+DATA_ROOT+relative)
      : root()+relative;
    const item=await FileSystem.getInfoAsync(path,{size:true});
    if(!item.exists || item.isDirectory || !(Number(item.size)>0)){
      missing.add(key);if(table==='photos')missingPhotos.add(key);
    }
  });
  // Empty primary photo URIs are not represented by eachMedia.
  const empty=await db.getFirstAsync("SELECT COUNT(*) AS n FROM photos WHERE uri IS NULL OR uri=''");
  return { missingMedia:missing.size+Number(empty?.n||0), missingVisitPhotos:missingPhotos.size+Number(empty?.n||0), unarchivedMedia:unarchived.size };
}
function assertMediaConsent(report, allowPartial) {
  if(report.missingMedia && !allowPartial) throw new Error(report.missingMedia+' référence(s) média non récupérable(s). Aucune donnée ne sera remplacée. Pour récupérer uniquement les données disponibles, choisis explicitement la restauration partielle.');
}
async function assertCounts(db,expected) {
  const counts=await countRows(db);
  if(counts.visites!==expected.visites || counts.photos!==expected.photos) throw new Error('Les nombres de visites/photos ne correspondent pas au manifeste.');
}
async function validateStagedDatabase(unpacked,policy,allowPartial) {
  // A separate native connection validates the extracted database before touching the live DB.
  const staged=await SQLite.openDatabaseAsync(DATABASE_NAME,{useNewConnection:true},unpacked+'database/');
  try {
    await staged.execAsync('PRAGMA query_only = ON;');
    const integrity=await verifyDatabaseIntegrity(staged);
    if(!integrity.integrityOk || !integrity.foreignKeysOk) throw new Error('La base de la sauvegarde est corrompue.');
    const schema=await staged.getFirstAsync('SELECT MAX(version) AS version FROM schema_migrations');
    if(Number(schema?.version)!==policy.schemaVersion)throw new Error('Version SQLite différente du manifeste.');
    await assertCounts(staged,policy);
    const report=await mediaReport(staged,policy,unpacked);
    assertMediaConsent(report,allowPartial);
    return report;
  } finally { await staged.closeAsync(); }
}
/** Import AES-256 or a trusted historical plaintext v1. Missing media may
 * be recovered explicitly, without deleting rows or pretending recovery is complete.
 * A durable verified rollback marker is armed BEFORE replacement.
 */
export async function choisirEtRestaurerSauvegardeChiffree({ motDePasse = '', utiliserMotDePasseMemorise=false, autoriserArchiveAncienne = false, autoriserRestaurationPartielle = false } = {}) {
  if(utiliserMotDePasseMemorise){
    const saved=await lireMotDePasseSauvegardeMemorise();
    if(!saved)throw Error('Mot de passe mémorisé indisponible. Saisis celui de l’archive.');
    motDePasse=saved;
  }
  requireIdle();
  backupBusy = true;
  const id = stamp();
  const extracted = FileSystem.cacheDirectory + 'metra-restore-work-' + id + '/';
  const journal = getRestoreJournal();
  const safety = journal.snapshotPath(id);
  let session = false, armed = false, committed = false, rollbackSucceeded = false;
  let pickedCopy = null;
  try {
    const selection = await DocumentPicker.getDocumentAsync({
      type: ['application/zip', 'application/octet-stream', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (selection.canceled) return null;
    const asset = selection.assets?.[0];
    if (!asset?.uri) throw new Error('Fichier ZIP non sélectionné.');
    // copyToCacheDirectory makes a private copy of the whole archive (often
    // several GB). Only that cache copy is removed afterwards, never the
    // user's original file.
    if (FileSystem.cacheDirectory && String(asset.uri).startsWith(FileSystem.cacheDirectory)) pickedCopy = asset.uri;
    const scan = await inspectArchive(asset.uri, { motDePasse, autoriserArchiveAncienne });
    await cleanDir(extracted);
    try {
      if (scan.encrypted) await unzipWithPassword(native(asset.uri), native(extracted), motDePasse);
      else await unzip(native(asset.uri), native(extracted));
    } catch (error) {
      if (scan.encrypted) throw new Error('Déchiffrement impossible. Vérifie le mot de passe ou l’intégrité du ZIP.');
      throw new Error('Archive ZIP illisible ou endommagée. Aucune donnée remplacée.');
    }
    const { manifeste, policy, restoredDatabase } = await validateRestoredContent(extracted, scan.encrypted);
    const stagedReport = await validateStagedDatabase(extracted,policy,autoriserRestaurationPartielle);
    const currentDb = dbUri();
    if (!(await exists(currentDb))) throw new Error('Base actuelle introuvable : restauration annulée.');
    await getDb();
    const activity=getSaveActivity();
    if(activity.pending>0 || activity.lastError) throw new Error('Des modifications sont encore en cours : réessaie après leur enregistrement.');
    beginRestoreSession();session=true;
    await waitForDatabaseBackgroundWork();
    if(await journal.hasPending())throw new Error('Redémarre METRA pour terminer la récupération précédente.');
    // Close all normal database users first. Take the SQLite snapshot through
    // a dedicated connection while new application DB access is blocked.
    await closeAppDatabase({strict:true});
    await cleanDir(safety);
    await ensureDir(safety + 'database/');
    const db=await SQLite.openDatabaseAsync(DATABASE_NAME,{useNewConnection:true});
    try {
      const verification=await verifyDatabaseIntegrity(db);
      if(!verification.integrityOk || !verification.foreignKeysOk)throw new Error('Base actuelle invalide : remplacement refusé.');
      await snapshotDatabase(db, safety + 'database/' + DATABASE_NAME);
    } finally { await db.closeAsync(); }
    await copyRoots(root(), safety);
    await journal.arm(id);
    armed = true;

    await cleanJournals(currentDb);
    await FileSystem.deleteAsync(currentDb,{idempotent:true});
    await FileSystem.copyAsync({ from: restoredDatabase, to: currentDb });
    if (policy.formatVersion === 1) {
      const previousPhotos = root() + 'visite-technique/photos/';
      await FileSystem.deleteAsync(previousPhotos,{idempotent:true});
      if (await exists(extracted + 'photos/')) await FileSystem.copyAsync({ from: extracted + 'photos/', to: previousPhotos });
      else await ensureDir(previousPhotos);
    } else {
      for (const name of ROOTS) {
        await FileSystem.deleteAsync(root() + name,{idempotent:true});
        await FileSystem.copyAsync({ from: extracted + DATA_ROOT + name, to: root() + name });
      }
    }
    const restoredDb = await openAppDatabase({restoreValidation:true});
    await rebaseKnownFileUris(restoredDb);
    const verification = await verifyDatabaseIntegrity(restoredDb);
    if (!verification.integrityOk || !verification.foreignKeysOk) throw new Error('La base restaurée n’a pas passé la vérification SQLite.');
    await assertCounts(restoredDb,policy);
    const finalReport=await mediaReport(restoredDb,policy);
    if(finalReport.missingMedia!==stagedReport.missingMedia || finalReport.missingVisitPhotos!==stagedReport.missingVisitPhotos || finalReport.unarchivedMedia!==stagedReport.unarchivedMedia)throw new Error('Les fichiers restaurés ne correspondent pas à la vérification initiale.');
    assertMediaConsent(finalReport,autoriserRestaurationPartielle);
    await checkpoint(restoredDb);
    await closeAppDatabase({strict:true});
    await cleanJournals(currentDb);
    await journal.complete(id);
    committed=true;
    return { manifeste, controle: verification, restartRequired:true, encryption:scan.encrypted?BACKUP_ENCRYPTION:'legacy',
      mediaReport:finalReport, partial:finalReport.missingMedia>0, legacyLimited:policy.formatVersion===1 };
  } catch (error) {
    if(armed && !committed) {
      try {
        await closeAppDatabase({strict:true});
        await journal.recover();
        rollbackSucceeded = true;
      } catch {
        const failure=new Error('Restauration interrompue. La copie de sécurité est conservée. Relance METRA pour tenter la récupération automatique. Ne désinstalle pas l’application.');
        failure.restoreTouchedDatabase=true;
        throw failure;
      }
      error.restoreTouchedDatabase=true;
    }
    throw error;
  } finally {
    await safeRemove(extracted);
    if (pickedCopy) await safeRemove(pickedCopy);
    // Never remove an armed or uncertain snapshot; recovery owns its cleanup.
    if(!armed && !(await journal.hasPending().catch(()=>true)))await safeRemove(safety);
    if(session)endRestoreSession();
    backupBusy=false;
  }
}
