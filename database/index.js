import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME } from './constants.js';
import { migrateDatabase, verifyDatabaseIntegrity } from './migrate.js';
import { repairIntranetSiteLocalIdentityOnce } from '../intranetIdentityRepairDb.js';
import { restoreSessionActive, recoverInterruptedRestore } from './restoreRecoveryRuntime.js';
import { installerFileTransactions } from './transactionQueue.js';
import { installVisitDatabaseChangeListener } from '../visitLocalChanges.js';
let databasePromise = null;
let catalogueEnrichmentPromise = null;
let stopVisitChangeListener = null;
const CORE_REFERENCE_META_KEY='reference_catalog_icpe_v2';
const CORE_EQUIPMENT_META_KEY='equipment_catalog_core_v3';

async function assurerReferentielsBase(db){
  const rows=await db.getAllAsync(`SELECT key FROM _meta WHERE key IN (?,?)`,[CORE_REFERENCE_META_KEY,CORE_EQUIPMENT_META_KEY]);
  const done=new Set((rows||[]).map((row)=>row.key));
  if(!done.has(CORE_REFERENCE_META_KEY)){await require('./referenceCatalog.js').syncReferenceCatalog(db);await db.runAsync(`INSERT OR REPLACE INTO _meta(key,value) VALUES(?,?)`,[CORE_REFERENCE_META_KEY,'1']);}
  if(!done.has(CORE_EQUIPMENT_META_KEY)){await require('./equipmentCatalogSeed.js').seedEquipmentCatalog(db);await db.runAsync(`INSERT OR REPLACE INTO _meta(key,value) VALUES(?,?)`,[CORE_EQUIPMENT_META_KEY,'1']);}
}

function chargeursEnrichissementCatalogue(){return [
 ()=>require('./equipmentCatalogExtraSeed.js').seedEquipmentCatalogExtra,()=>require('./equipmentCatalogBreadthSeed.js').seedEquipmentCatalogBreadth,
 ()=>require('./equipmentCatalogDeepSeed.js').seedEquipmentCatalogDeep,()=>require('./equipmentCatalogDeepSeed2.js').seedEquipmentCatalogDeep2,
 ()=>require('./equipmentCatalogDeepSeed3.js').seedEquipmentCatalogDeep3,()=>require('./equipmentCatalogDeepSeed4.js').seedEquipmentCatalogDeep4,
 ()=>require('./equipmentCatalogAirSeed.js').seedEquipmentCatalogAir,()=>require('./equipmentCatalogVentilationSeed.js').seedEquipmentCatalogVentilation,
 ()=>require('./equipmentCatalogHydronicsSeed.js').seedEquipmentCatalogHydronics,()=>require('./equipmentCatalogPeripheralSeed.js').seedEquipmentCatalogPeripheral,
 ()=>require('./equipmentCatalogImageSeed.js').seedEquipmentCatalogImages,()=>require('./equipmentCatalogVisualSeed.js').seedEquipmentCatalogVisuals,
];}

function installerCompatibiliteVisite(db) {
  if (db.__visiteMapCompatInstalled) return;
  const getAllAsyncNatif = db.getAllAsync.bind(db);
  db.getAllAsync = async (sql, params = []) => {
    const rows = await getAllAsyncNatif(sql, params);
    const requete = String(sql || '').toLowerCase();
    if (Array.isArray(rows) && requete.includes('from champs_visite')) {
      for (const row of rows) rows[`${row.section_code}||${row.cle}`] = row.valeur;
    } else if (Array.isArray(rows) && requete.includes('from controles_visite')) {
      for (const row of rows) rows[`${row.section_code}||${row.cle}`] = { avis: row.avis, commentaire: row.commentaire };
    }
    return rows;
  };
  Object.defineProperty(db, '__visiteMapCompatInstalled', { value: true, enumerable: false });
}

async function configurerSQLitePourTablette(db) {
  // Un seul passage JS -> natif au démarrage au lieu de six appels successifs.
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA cache_size = -16384;
    PRAGMA temp_store = MEMORY;
    PRAGMA busy_timeout = 3000;
    PRAGMA foreign_keys = ON;
  `);
}

export async function ensureEquipmentCatalogReady() {
  if(restoreSessionActive())throw new Error('Restauration en cours.');
  if (!catalogueEnrichmentPromise) {
    catalogueEnrichmentPromise = (async () => {
      const db = await openAppDatabase();
      for(const charger of chargeursEnrichissementCatalogue()) await charger()(db);
      return db;
    })().catch((error) => {
      catalogueEnrichmentPromise = null;
      throw error;
    });
  }
  return catalogueEnrichmentPromise;
}

export async function waitForDatabaseBackgroundWork(){
  if(catalogueEnrichmentPromise)await catalogueEnrichmentPromise;
}
export function openAppDatabase({restoreValidation=false}={}) {
  const active=restoreSessionActive();
  if(active && !restoreValidation)return Promise.reject(new Error('Restauration en cours.'));
  if(!active && restoreValidation)return Promise.reject(new Error('Session de restauration absente.'));
  if (!databasePromise) {
    let ouverte = null;
    databasePromise = (async () => {
      if(!active)await recoverInterruptedRestore();
      // A new native connection each time. Without it, expo-sqlite gives back
      // the cached native object of an earlier open whose JS object may be
      // gone: "Cannot convert provided JavaScriptObject to the SharedObject,
      // because it doesn't contain valid id" at startup (CI run #102).
      ouverte = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true, enableChangeListener: true });
      const db = ouverte;
      await configurerSQLitePourTablette(db);
      installerFileTransactions(db);
      installerCompatibiliteVisite(db);
      await migrateDatabase(db);
      await repairIntranetSiteLocalIdentityOnce(db);
      await assurerReferentielsBase(db);
      stopVisitChangeListener?.();
      stopVisitChangeListener = installVisitDatabaseChangeListener(SQLite, db, DATABASE_NAME);
      Object.defineProperty(db, '__stopVisitLocalChanges', { value: stopVisitChangeListener, configurable: true });
      return db;
    })().catch(async (error) => {
      databasePromise = null;
      // A failed start must not leave a native connection open behind it:
      // the next attempt opens a clean one and shows its own error.
      if (ouverte) {
        try { await ouverte.closeAsync(); }
        catch (closeError) { console.warn('Fermeture SQLite après échec de démarrage impossible', closeError); }
      }
      throw error;
    });
  }
  return databasePromise;
}

/** Ferme la connexion native afin de pouvoir remplacer la base pendant une restauration. */
export async function closeAppDatabase({strict=false}={}) {
  const promise = databasePromise;
  databasePromise = null;
  catalogueEnrichmentPromise = null;
  stopVisitChangeListener?.();
  stopVisitChangeListener = null;
  if (!promise) return;
  try {
    const db = await promise;
    db.__stopVisitLocalChanges?.();
    if (stopVisitChangeListener === db.__stopVisitLocalChanges) stopVisitChangeListener = null;
    await db.closeAsync();
  } catch (error) {
    // A replacement must never proceed after an unconfirmed native close.
    if(strict)throw error;
  }
}

export { verifyDatabaseIntegrity };
