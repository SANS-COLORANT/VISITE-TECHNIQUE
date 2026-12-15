import { canonicalKnownCode, canonicalSectionCode } from './intranetStorageAliases.js';
import { notifyEcsFieldSaved } from './ecsPresenceEvents.js';
/** Base de données SQLite locale + repository (clients/sites/visites/champs...). */

import { openAppDatabase } from './database/index.js';
import { createId } from './database/ids.js';

function chargerDonneesLegacy(){return require('./data.js');}
function chargerMaterielPersistant(){return require('./persistentEquipmentDb.js');}

export function uuidv4() { return createId(); }

let dbInstance = null;
let dbInitPromise = null;
let dbInitTarget = null;
async function getDb() {
  // Never return a cached native handle closed by a restoration.
  // openAppDatabase also rejects normal access during a replacement.
  const db=await openAppDatabase();
  if(dbInstance===db)return db;
  if(dbInitTarget!==db || !dbInitPromise){
    dbInitTarget=db;
    dbInitPromise=(async()=>{
      await seedDemoSiNecessaire(db);
      await seedBibliothequeSiNecessaire(db);
      await seedEquipementsBibliothequeSiNecessaire(db);
      if(dbInitTarget===db)dbInstance=db;
      return db;
    })().catch(error=>{
      if(dbInitTarget===db){dbInitPromise=null;dbInitTarget=null;}
      throw error;
    });
  }
  return dbInitPromise;
}

async function seedDemoSiNecessaire(db) { const deja=await db.getFirstAsync(`SELECT value FROM _meta WHERE key = 'demo_seeded'`); if(deja)return; const clientId=uuidv4(),siteId=uuidv4(); await db.runAsync(`INSERT INTO clients (id, nom, code_exploitant, adresse) VALUES (?, ?, ?, ?)`,[clientId,'Résidence Les Pins','RLP01','12 rue des Tilleuls']); await db.runAsync(`INSERT INTO sites (id, client_id, nom_site, adresse, statut) VALUES (?, ?, ?, ?, ?)`,[siteId,clientId,'Chaufferie centrale','12 rue des Tilleuls','Actif']); await db.runAsync(`INSERT INTO clients (id, nom, code_exploitant, adresse) VALUES (?, ?, ?, ?)`,[uuidv4(),'Office HLM Colombes','OHC08','5 avenue de la République']); await db.runAsync(`INSERT INTO _meta (key, value) VALUES ('demo_seeded', '1')`); }
async function seedBibliothequeSiNecessaire(db){const deja=await db.getFirstAsync(`SELECT value FROM _meta WHERE key = 'biblio_seeded'`);if(deja)return;const {PRESCRIPTIONS}=chargerDonneesLegacy();for(const[cle,options]of Object.entries(PRESCRIPTIONS))for(const opt of options){const nom=cle+(opt.critere?' — '+opt.critere:'');await db.runAsync(`INSERT INTO reserves_bibliotheque (id, nom, description, prix, poste, delai) VALUES (?, ?, ?, ?, ?, ?)`,[uuidv4(),nom,opt.prestation,opt.estimatif??null,opt.poste??null,opt.delai??null]);}await db.runAsync(`INSERT INTO _meta (key, value) VALUES ('biblio_seeded', '1')`);}
const EQUIPEMENTS_SEED=[{categorie:'Chaudière',marque:'De Dietrich',modele:'C310 ECO'},{categorie:'Chaudière',marque:'Viessmann',modele:'Vitodens 200-W'},{categorie:'Chaudière',marque:'Atlantic',modele:'Alfea Excellia'},{categorie:'Pompe',marque:'Grundfos',modele:'Alpha2'},{categorie:'Pompe',marque:'Grundfos',modele:'Magna3'},{categorie:'Pompe',marque:'Wilo',modele:'Stratos PICO'},{categorie:'Circulateur',marque:'Grundfos',modele:'UPS2'},{categorie:'Échangeur',marque:'Alfa Laval',modele:'M6'}];
async function seedEquipementsBibliothequeSiNecessaire(db){const deja=await db.getFirstAsync(`SELECT value FROM _meta WHERE key = 'equip_biblio_seeded'`);if(deja)return;for(const e of EQUIPEMENTS_SEED)await db.runAsync(`INSERT INTO equipements_bibliotheque (id, categorie, marque, modele) VALUES (?, ?, ?, ?)`,[uuidv4(),e.categorie,e.marque,e.modele]);await db.runAsync(`INSERT INTO _meta (key, value) VALUES ('equip_biblio_seeded', '1')`);}

async function listerClients(){return(await getDb()).getAllAsync(`SELECT * FROM clients ORDER BY nom`);} async function creerClient({nom,codeExploitant,adresse}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO clients (id, nom, code_exploitant, adresse) VALUES (?, ?, ?, ?)`,[id,nom,codeExploitant||null,adresse||null]);return id;} async function listerSitesClient(clientId){return(await getDb()).getAllAsync(`SELECT * FROM sites WHERE client_id = ? ORDER BY nom_site`,[clientId]);} async function creerSite({clientId,nomSite,adresse}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO sites (id, client_id, nom_site, adresse) VALUES (?, ?, ?, ?)`,[id,clientId,nomSite,adresse||null]);return id;}
async function listerVisitesEnCours(){return(await getDb()).getAllAsync(`SELECT v.id, v.date_visite, v.progression_pct, s.nom_site, c.nom AS nom_client FROM visites v JOIN sites s ON s.id=v.site_id JOIN clients c ON c.id=s.client_id WHERE v.statut='en_cours' ORDER BY v.modifie_le DESC`);} async function listerVisitesSite(siteId){return(await getDb()).getAllAsync(`SELECT v.*,o.status AS intranet_sync_status,o.remote_visit_id AS intranet_remote_visit_id,o.error_code AS intranet_sync_error, CASE WHEN EXISTS(SELECT 1 FROM provenances p WHERE p.entite_type='visite' AND p.entite_id=v.id AND p.origine='api_symfony' AND p.details_json LIKE '%\"sourceType\":\"imported_latest_visit\"%') THEN 1 ELSE 0 END AS api_is_historical FROM visites v LEFT JOIN api_visit_outbox o ON o.visite_id=v.id WHERE v.site_id=? ORDER BY v.date_visite DESC, v.modifie_le DESC`,[siteId]);} async function listerVisitesLocal(siteId,installationId,{legacyOnly=false}={}){const db=await getDb();const base=`SELECT v.*,o.status AS intranet_sync_status,o.remote_visit_id AS intranet_remote_visit_id,o.error_code AS intranet_sync_error, CASE WHEN EXISTS(SELECT 1 FROM provenances p WHERE p.entite_type='visite' AND p.entite_id=v.id AND p.origine='api_symfony' AND p.details_json LIKE '%\"sourceType\":\"imported_latest_visit\"%') THEN 1 ELSE 0 END AS api_is_historical FROM visites v LEFT JOIN api_visit_outbox o ON o.visite_id=v.id WHERE v.site_id=? AND `;return legacyOnly?db.getAllAsync(base+`v.installation_id IS NULL ORDER BY v.date_visite DESC,v.modifie_le DESC`,[siteId]):db.getAllAsync(base+`v.installation_id=? ORDER BY v.date_visite DESC,v.modifie_le DESC`,[siteId,installationId]);} async function compterVisites(){const row=await(await getDb()).getFirstAsync(`SELECT SUM(CASE WHEN statut='en_cours' THEN 1 ELSE 0 END) en_cours,SUM(CASE WHEN statut='terminee' THEN 1 ELSE 0 END) terminees FROM visites`);return{enCours:Number(row?.en_cours||0),terminees:Number(row?.terminees||0)};}
const DEFAULT_VALEURS_CLASSIQUES={'Matériaux tuyauterie':'Acier noir','Type de distribution':'Bitube','Equipement sur aller':'Vanne papillon','Equipement sur retour':'Vanne 1/4 de tour',"Type d'émetteur":'Radiateurs','Type de robinetterie':'Robinet thermostatique','Calorifuge (type / état)':'Laine de roche + revêtement PVC','Variation de vitesse':'Variable','Présence mitigeur':'Oui','Type de régulation':'Sonde extérieure','Cycle anti-légionellose':'Hebdomadaire','Production primaire':'Chaudière gaz','Production ECS':'Ballon','Type de LT':'Chaufferie gaz'};
async function preremplirValeursClassiques(visiteId){const db=await getDb(),inserts=[];const {TRAME_DATA}=chargerDonneesLegacy();Object.entries(TRAME_DATA).forEach(([panelId,sections])=>Object.entries(sections).forEach(([sub,fields])=>{const sectionCode=canonicalSectionCode(panelId,sub);fields.forEach(f=>{if(f.type==='champ'&&DEFAULT_VALEURS_CLASSIQUES[f.cle])inserts.push([visiteId,sectionCode,f.cle,DEFAULT_VALEURS_CLASSIQUES[f.cle]]);});}));for(const p of inserts)await db.runAsync(`INSERT INTO champs_visite (visite_id, section_code, cle, valeur) VALUES (?, ?, ?, ?) ON CONFLICT(visite_id, section_code, cle) DO NOTHING`,p);}
async function creerVisite({siteId,technicien,mode='complete'}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO visites (id, site_id, date_visite, technicien, statut, progression_pct, mode_visite) VALUES (?, ?, date('now'), ?, 'en_cours', 0, ?)`,[id,siteId,technicien||null,mode]);await db.runAsync(`INSERT OR IGNORE INTO notes (visite_id, contenu) VALUES (?, '')`,[id]);await preremplirValeursClassiques(id);return id;}
async function supprimerVisite(id){await(await getDb()).runAsync(`DELETE FROM visites WHERE id=?`,[id]);} async function getVisite(id){return(await getDb()).getFirstAsync(`SELECT v.*,s.nom_site,s.adresse,c.nom nom_client,i.nom nom_installation,i.type_code type_installation, CASE WHEN EXISTS(SELECT 1 FROM provenances p WHERE p.entite_type='visite' AND p.entite_id=v.id AND p.origine='api_symfony' AND p.details_json LIKE '%\"sourceType\":\"imported_latest_visit\"%') THEN 1 ELSE 0 END AS api_is_historical FROM visites v JOIN sites s ON s.id=v.site_id JOIN clients c ON c.id=s.client_id LEFT JOIN installations i ON i.id=v.installation_id WHERE v.id=?`,[id]);} async function toucherVisite(id){await(await getDb()).runAsync(`UPDATE visites SET modifie_le=datetime('now') WHERE id=?`,[id]);}
async function getChampsVisite(id){return(await getDb()).getAllAsync(`SELECT * FROM champs_visite WHERE visite_id=?`,[id]);} async function upsertChamp(visiteId,sectionCode,cle,valeur){await(await getDb()).runAsync(`INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?) ON CONFLICT(visite_id,section_code,cle) DO UPDATE SET valeur=excluded.valeur`,[visiteId,canonicalKnownCode(sectionCode),cle,valeur]);notifyEcsFieldSaved(visiteId,canonicalKnownCode(sectionCode),cle,valeur);} async function getControlesVisite(id){return(await getDb()).getAllAsync(`SELECT * FROM controles_visite WHERE visite_id=?`,[id]);} async function upsertControle(visiteId,sectionCode,cle,avis,commentaire){await(await getDb()).runAsync(`INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,?,?,?,?) ON CONFLICT(visite_id,section_code,cle) DO UPDATE SET avis=excluded.avis,commentaire=excluded.commentaire`,[visiteId,canonicalKnownCode(sectionCode),cle,avis,commentaire||null]);} async function recalculerProgression(){return 0;}
async function listerReseaux(visiteId) {
  return (await getDb()).getAllAsync('SELECT * FROM reseaux WHERE visite_id=? ORDER BY ordre,id', [visiteId]);
}
async function ajouterReseau(visiteId, nomSouhaite = '') {
  const db = await getDb();
  const visite = await db.getFirstAsync('SELECT installation_id FROM visites WHERE id=?', [visiteId]);
  if (!visite) throw new Error('Visite introuvable.');
  const rang = await db.getFirstAsync('SELECT COALESCE(MAX(ordre),0)+1 AS suivant FROM reseaux WHERE visite_id=?', [visiteId]);
  const ordre = Number(rang?.suivant || 1);
  const nom = String(nomSouhaite || '').trim() || `Réseau ${ordre}`;
  const id = uuidv4();
  const idPermanent = visite.installation_id ? uuidv4() : null;
  // Création atomique : pas de réseau permanent orphelin si l'écriture
  // de la visite échoue. Utilise la connexion exclusive Expo SQLite.
  await db.withExclusiveTransactionAsync(async (tx) => {
    if (idPermanent) await tx.runAsync(
      "INSERT INTO reseaux_site(id,installation_id,type_code,nom,ordre) VALUES(?,?, 'chauffage',?,?)",
      [idPermanent, visite.installation_id, nom, ordre]);
    await tx.runAsync(
      'INSERT INTO reseaux(id,visite_id,reseau_site_id,ordre,nom_reseau) VALUES(?,?,?,?,?)',
      [id, visiteId, idPermanent, ordre, nom]);
  });
  return id;
}
async function upsertReseauChamp(id, cle, valeur) {
  const autorisees = new Set(['nom_reseau','ordre','t_ext_c','t_dep_c','t_retour_ecs_c','t_stockage_ecs_c','courbe_de_chauffe','tnc','consigne_programme_horaire']);
  if (!autorisees.has(cle)) throw new Error(`Champ réseau non autorisé : ${cle}`);
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT reseau_site_id FROM reseaux WHERE id=?', [id]);
  if (!row) throw new Error('Réseau introuvable.');
  await db.runAsync(`UPDATE reseaux SET ${cle}=? WHERE id=?`, [valeur,id]);
  if (row.reseau_site_id && (cle === 'nom_reseau' || cle === 'ordre')) {
    const colonne = cle === 'nom_reseau' ? 'nom' : 'ordre';
    await db.runAsync(`UPDATE reseaux_site SET ${colonne}=?,modifie_le=datetime('now') WHERE id=?`,
      [valeur,row.reseau_site_id]);
  }
}
async function supprimerReseau(id) {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT reseau_site_id FROM reseaux WHERE id=?', [id]);
  if (!row) return;
  await db.withExclusiveTransactionAsync(async (tx) => {
    if (row.reseau_site_id) await tx.runAsync(
      "UPDATE reseaux_site SET actif=0,modifie_le=datetime('now') WHERE id=?", [row.reseau_site_id]);
    // Les réglages de courbe et d'horaires sont propres à CETTE ligne
    // reseaux. Les réseaux historiques des autres visites restent intacts.
    await tx.runAsync("DELETE FROM attributs_libres WHERE entite_type='reseau' AND entite_id=?", [id]);
    await tx.runAsync("DELETE FROM provenances WHERE entite_type='reseau' AND entite_id=?", [id]);
    // Ne touche ni aux anciennes visites ni à leurs photos.
    await tx.runAsync('DELETE FROM reseaux WHERE id=?', [id]);
  });
}
async function contexteCompteurVisite(db,visiteId){
  return db.getFirstAsync(`SELECT id,site_id,installation_id FROM visites WHERE id=?`,[visiteId]);
}
async function listerCompteurs(id){
  const db=await getDb();
  const contexte=await contexteCompteurVisite(db,id);
  if(contexte?.installation_id){
    const permanents=await db.getAllAsync(`SELECT cs.* FROM compteurs_site cs
      WHERE cs.installation_id=? AND cs.actif=1
        AND NOT EXISTS(SELECT 1 FROM compteurs c WHERE c.visite_id=? AND c.compteur_site_id=cs.id)
      ORDER BY cs.cree_le,cs.id`,[contexte.installation_id,id]);
    for(const c of permanents){
      // INSERT ... WHERE NOT EXISTS est atomique, même si deux panneaux
      // rechargent simultanément les compteurs après une navigation.
      await db.runAsync(`INSERT INTO compteurs(id,visite_id,label,valeur,unite,compteur_site_id,destination)
        SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS (
          SELECT 1 FROM compteurs WHERE visite_id=? AND compteur_site_id=?
        )`,
        [uuidv4(),id,c.libelle||'Compteur',null,c.unite||null,c.id,c.destination||null,id,c.id]);
    }
  }
  return db.getAllAsync(`SELECT c.id,c.visite_id,
      COALESCE(NULLIF(c.label,''),cs.libelle,'Compteur') AS label,
      COALESCE(NULLIF(c.valeur,''),r.valeur_texte,CASE WHEN r.valeur_nombre IS NOT NULL THEN CAST(r.valeur_nombre AS TEXT) END) AS valeur,
      COALESCE(NULLIF(c.unite,''),r.unite,cs.unite) AS unite,
      c.compteur_site_id,
      COALESCE(NULLIF(c.destination,''),NULLIF(cs.destination,'')) AS destination,
      CASE WHEN c.compteur_site_id IS NULL THEN NULL ELSE
        (SELECT COALESCE(NULLIF(rp.valeur_texte,''),CASE WHEN rp.valeur_nombre IS NOT NULL THEN CAST(rp.valeur_nombre AS TEXT) END)
          FROM releves_compteur rp JOIN visites vp ON vp.id=rp.visite_id
          JOIN visites vc ON vc.id=c.visite_id
          WHERE rp.compteur_site_id=c.compteur_site_id AND vp.id<>vc.id
            AND (vp.date_visite<vc.date_visite OR (vp.date_visite=vc.date_visite AND vp.rowid<vc.rowid))
            AND (NULLIF(trim(rp.valeur_texte),'') IS NOT NULL OR rp.valeur_nombre IS NOT NULL)
          ORDER BY vp.date_visite DESC,vp.rowid DESC,rp.releve_le DESC LIMIT 1)
      END AS valeur_precedente,
      CASE WHEN c.compteur_site_id IS NULL THEN 0 ELSE
        (SELECT COUNT(*) FROM releves_compteur rr WHERE rr.compteur_site_id=c.compteur_site_id)
      END AS nb_releves
    FROM compteurs c
    LEFT JOIN compteurs_site cs ON cs.id=c.compteur_site_id
    LEFT JOIN releves_compteur r ON r.compteur_site_id=c.compteur_site_id AND r.visite_id=c.visite_id
    WHERE c.visite_id=? ORDER BY c.rowid`,[id]);
}
async function ajouterCompteur(visiteId,label='Compteur',destination=null){
  const db=await getDb(),id=uuidv4();
  const libelle=String(label||'').trim()||'Compteur';
  const dest=String(destination||'').trim()||null;
  // Explicit unit in the selected template is safe to initialize. Otherwise
  // energy meters require the technician to choose MWh or kWh; do NOT
  // default an energy index to m³ or silently assume a measured unit.
  const declared=(libelle.match(/\b(kwh|mwh)\b/i)||String(dest||'').match(/\b(kwh|mwh)\b/i))?.[1]?.toLowerCase();
  const uniteInitiale=declared==='kwh'?'kWh':declared==='mwh'?'MWh':null;
  const contexte=await contexteCompteurVisite(db,visiteId);
  let compteurSiteId=null;
  if(contexte?.installation_id) compteurSiteId=uuidv4();
  await db.withExclusiveTransactionAsync(async (tx) => {
    if (compteurSiteId) await tx.runAsync(
      `INSERT INTO compteurs_site(id,installation_id,type_code,libelle,unite,actif,destination) VALUES(?,?,?,?,?,1,?)`,
      [compteurSiteId,contexte.installation_id,'compteur',libelle,uniteInitiale,dest]);
    await tx.runAsync(`INSERT INTO compteurs(id,visite_id,label,compteur_site_id,unite,destination) VALUES(?,?,?,?,?,?)`,
      [id,visiteId,libelle,compteurSiteId,uniteInitiale,dest]);
  });
  return id;
}
async function upsertCompteurChamp(id,cle,valeur){
  const champsAutorises=new Set(['label','valeur','unite','destination']);
  if(!champsAutorises.has(cle))throw new Error(`Champ compteur non autorisé: ${cle}`);
  const db=await getDb();
  const compteur=await db.getFirstAsync(`SELECT * FROM compteurs WHERE id=?`,[id]);
  if(!compteur)return;
  await db.runAsync(`UPDATE compteurs SET ${cle}=? WHERE id=?`,[valeur,id]);
  if(!compteur.compteur_site_id)return;
  if(cle==='label'){
    const libelle=String(valeur||'').trim()||'Compteur';
    await db.runAsync(`UPDATE compteurs_site SET libelle=?,modifie_le=datetime('now') WHERE id=?`,[libelle,compteur.compteur_site_id]);
  }
  if(cle==='unite'){
    await db.runAsync(`UPDATE compteurs_site SET unite=?,modifie_le=datetime('now') WHERE id=?`,[valeur||null,compteur.compteur_site_id]);
  }
  if(cle==='destination'){
    await db.runAsync(`UPDATE compteurs_site SET destination=?,modifie_le=datetime('now') WHERE id=?`,[valeur||null,compteur.compteur_site_id]);
  }
  if(cle==='valeur'||cle==='unite'){
    const actuel=await db.getFirstAsync(`SELECT valeur,unite FROM compteurs WHERE id=?`,[id]);
    const texteBrut=actuel?.valeur==null?'':String(actuel.valeur).trim();
    const valeurTexte=texteBrut||null;
    const normalisee=texteBrut.replace(/\s/g,'').replace(',','.');
    const nombre=normalisee&&Number.isFinite(Number(normalisee))?Number(normalisee):null;
    await db.runAsync(`INSERT INTO releves_compteur(id,compteur_site_id,visite_id,valeur_texte,valeur_nombre,unite)
      VALUES(?,?,?,?,?,?)
      ON CONFLICT(compteur_site_id,visite_id) DO UPDATE SET
        valeur_texte=excluded.valeur_texte,valeur_nombre=excluded.valeur_nombre,
        unite=excluded.unite,releve_le=datetime('now')`,
      [uuidv4(),compteur.compteur_site_id,compteur.visite_id,valeurTexte,nombre,actuel?.unite||null]);
  }
}
async function supprimerCompteur(id){
  const db=await getDb();
  const compteur=await db.getFirstAsync(`SELECT compteur_site_id FROM compteurs WHERE id=?`,[id]);
  if (!compteur) return;
  await db.withExclusiveTransactionAsync(async (tx) => {
    if (compteur.compteur_site_id) await tx.runAsync(
      `UPDATE compteurs_site SET actif=0,modifie_le=datetime('now') WHERE id=?`,[compteur.compteur_site_id]);
    await tx.runAsync(`DELETE FROM compteurs WHERE id=?`,[id]);
  });
}
async function listerMateriel(id){return chargerMaterielPersistant().listerMaterielPersistant(id);} async function ajouterMateriel(visiteId){return chargerMaterielPersistant().ajouterMaterielPersistant(visiteId);} async function upsertMaterielChamp(id,cle,valeur){return chargerMaterielPersistant().upsertMaterielPersistant(id,cle,valeur);} async function supprimerMateriel(id){return chargerMaterielPersistant().retirerMaterielPersistant(id);}
async function listerHistoriqueEquipement(...args){return chargerMaterielPersistant().listerHistoriqueEquipement(...args);}
async function listerRemarques(id){return(await getDb()).getAllAsync(`SELECT * FROM remarques WHERE visite_id=?`,[id]);} async function upsertRemarqueDepuisPrescription(){} async function supprimerRemarqueParControle(){} async function ajouterRemarqueManuelle(visiteId,data={}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO remarques(id,visite_id,poste,prestation,origine) VALUES(?,?,?,?,?)`,[id,visiteId,data.poste||'Observation',data.prestation||data.description||'',data.origine||'Manuelle']);return id;} async function ajouterAnomalieRapide(visiteId,data){return ajouterRemarqueManuelle(visiteId,data);} async function rattacherRemarque(){}
async function getNote(id){return(await getDb()).getFirstAsync(`SELECT * FROM notes WHERE visite_id=?`,[id]);} async function upsertNote(id,contenu){await(await getDb()).runAsync(`INSERT INTO notes(visite_id,contenu) VALUES(?,?) ON CONFLICT(visite_id) DO UPDATE SET contenu=excluded.contenu`,[id,contenu]);}
async function listerPhotos(visiteId,entiteKey=null){
  const db=await getDb();
  if(entiteKey===null||entiteKey===undefined||entiteKey==='') return db.getAllAsync(`SELECT * FROM photos WHERE visite_id=? ORDER BY cree_le,id`,[visiteId]);
  return db.getAllAsync(`SELECT * FROM photos WHERE visite_id=? AND entite_key=? ORDER BY cree_le,id`,[visiteId,entiteKey]);
}
async function ajouterPhoto(visiteId,entiteKey,uri,label){
  const db=await getDb(),id=uuidv4();
  await db.runAsync(`INSERT INTO photos(id,visite_id,entite_key,uri,label,inclure_export) VALUES(?,?,?,?,?,?)`,[id,visiteId,entiteKey||null,uri,label||null,entiteKey?1:0]);
  return id;
}
async function remplacerPhoto(id,uri){
  const db=await getDb();
  await db.runAsync(`UPDATE photos SET uri=? WHERE id=?`,[uri,id]);
  // A retake deletes the old file right after this call. An Intranet upload
  // never attempted sends the new file instead. Once an attempt was made the
  // server may already hold the old image under the same upload id: that row
  // is left alone and fails visibly on the missing file rather than being
  // marked synced on a replay of the old image.
  await db.runAsync(`UPDATE api_visit_photo_outbox SET uri=?,updated_at=datetime('now') WHERE photo_id=? AND status IN ('pending','retry') AND attempt_count=0
    AND NOT EXISTS(SELECT 1 FROM api_visit_snapshots snapshot JOIN api_visit_outbox visitUpload ON visitUpload.envoi_id=snapshot.envoi_id WHERE visitUpload.visite_id=api_visit_photo_outbox.visite_id)`,[uri,id]);
  // An already attempted, unconfirmed upload cannot silently switch files.
  // Say why it stopped instead of a later « fichier introuvable », and keep it
  // out of « Réessayer », which would only fail again on the deleted file.
  await db.runAsync(`UPDATE api_visit_photo_outbox SET status='validation_error',next_attempt_at=NULL,error_code='photo_retaken',error_message=?,updated_at=datetime('now') WHERE photo_id=? AND attempt_count>0 AND status IN ('pending','retry','validation_error','auth_error')
    AND NOT EXISTS(SELECT 1 FROM api_visit_snapshots snapshot JOIN api_visit_outbox visitUpload ON visitUpload.envoi_id=snapshot.envoi_id WHERE visitUpload.visite_id=api_visit_photo_outbox.visite_id)`,
    ['Photo reprise après une tentative d’envoi : l’Intranet peut déjà avoir l’ancienne image. Renvoie la visite pour transmettre la nouvelle photo.',id]);
}
async function listerBibliothequeReserves(){return(await getDb()).getAllAsync(`SELECT * FROM reserves_bibliotheque ORDER BY nom`);} async function ajouterReserveBiblio({nom,description,prix,poste,delai}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO reserves_bibliotheque(id,nom,description,prix,poste,delai) VALUES(?,?,?,?,?,?)`,[id,nom,description||null,prix??null,poste||null,delai??null]);return id;} async function modifierReserveBiblio(id,d){await(await getDb()).runAsync(`UPDATE reserves_bibliotheque SET nom=?,description=?,prix=?,poste=?,delai=? WHERE id=?`,[d.nom,d.description||null,d.prix??null,d.poste||null,d.delai??null,id]);} async function supprimerReserveBiblio(id){await(await getDb()).runAsync(`DELETE FROM reserves_bibliotheque WHERE id=?`,[id]);} async function ajouterRemarqueDepuisBiblio(visiteId,b){return ajouterRemarqueManuelle(visiteId,{poste:b.poste,prestation:b.description||b.nom,origine:'Bibliothèque personnalisée'});}
async function listerBibliothequeEquipements(){return rechercherModelesEquipement();} async function ajouterEquipementBiblio({categorie,marque,modele}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO equipements_bibliotheque(id,categorie,marque,modele) VALUES(?,?,?,?)`,[id,categorie,marque||null,modele||null]);return id;} async function modifierEquipementBiblio(id,d){await(await getDb()).runAsync(`UPDATE equipements_bibliotheque SET categorie=?,marque=?,modele=? WHERE id=?`,[d.categorie,d.marque||null,d.modele||null,id]);} async function supprimerEquipementBiblio(id){const db=await getDb();const c=await db.getFirstAsync(`SELECT id FROM modeles_equipement WHERE id=?`,[id]);if(c)await db.runAsync(`UPDATE modeles_equipement SET actif=0 WHERE id=?`,[id]);else await db.runAsync(`DELETE FROM equipements_bibliotheque WHERE id=?`,[id]);}
async function listerCategoriesEquipement(){return(await getDb()).getAllAsync(`SELECT c.*,COUNT(m.id) nb_modeles FROM categories_equipement c LEFT JOIN modeles_equipement m ON m.categorie_id=c.id AND m.actif=1 WHERE c.actif=1 GROUP BY c.id ORDER BY c.ordre,c.nom`);} async function listerMarquesEquipement(){return(await getDb()).getAllAsync(`SELECT b.*,COUNT(m.id) nb_modeles FROM marques_equipement b LEFT JOIN modeles_equipement m ON m.marque_id=b.id AND m.actif=1 WHERE b.actif=1 GROUP BY b.id ORDER BY b.nom`);}
async function rechercherModelesEquipement({recherche='',categorieId=null,marqueId=null}={}){const db=await getDb(),motif=`%${recherche.trim()}%`;return db.getAllAsync(`SELECT m.*,c.nom categorie,c.icone,b.nom marque,b.logo_uri,b.couleur,(SELECT COUNT(*) FROM variantes_equipement v WHERE v.modele_id=m.id AND v.actif=1) nb_variantes FROM modeles_equipement m JOIN categories_equipement c ON c.id=m.categorie_id JOIN marques_equipement b ON b.id=m.marque_id WHERE m.actif=1 AND c.actif=1 AND b.actif=1 AND (? IS NULL OR m.categorie_id=?) AND (? IS NULL OR m.marque_id=?) AND (?='' OR c.nom LIKE ? COLLATE NOCASE OR b.nom LIKE ? COLLATE NOCASE OR m.nom LIKE ? COLLATE NOCASE OR COALESCE(m.reference,'') LIKE ? COLLATE NOCASE) ORDER BY c.ordre,b.nom,m.nom`,[categorieId,categorieId,marqueId,marqueId,recherche.trim(),motif,motif,motif,motif]);}
async function ajouterCategorieEquipement({nom,icone}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO categories_equipement(id,nom,icone) VALUES(?,?,?)`,[id,nom,icone||'⚙️']);return id;} async function ajouterMarqueEquipement({nom,logoUri,couleur}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO marques_equipement(id,nom,logo_uri,couleur) VALUES(?,?,?,?)`,[id,nom,logoUri||null,couleur||null]);return id;} async function ajouterModeleEquipement({categorieId,marqueId,nom,reference,caracteristiques,motsCles}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO modeles_equipement(id,categorie_id,marque_id,nom,reference,caracteristiques,mots_cles) VALUES(?,?,?,?,?,?,?)`,[id,categorieId,marqueId,nom,reference||null,caracteristiques||null,motsCles||null]);return id;} async function desactiverCategorieEquipement(id){await(await getDb()).runAsync(`UPDATE categories_equipement SET actif=0 WHERE id=?`,[id]);} async function desactiverMarqueEquipement(id){await(await getDb()).runAsync(`UPDATE marques_equipement SET actif=0 WHERE id=?`,[id]);}
async function listerVariantesEquipement(modeleId){return(await getDb()).getAllAsync(`SELECT * FROM variantes_equipement WHERE modele_id=? AND actif=1 ORDER BY nom`,[modeleId]);} async function ajouterVarianteEquipement({modeleId,nom,reference,description}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO variantes_equipement(id,modele_id,nom,reference,description) VALUES(?,?,?,?,?)`,[id,modeleId,nom,reference||null,description||null]);return id;} async function getFicheVarianteEquipement(id){const db=await getDb();const variante=await db.getFirstAsync(`SELECT v.*,m.nom modele,c.nom categorie,b.nom marque,b.logo_uri,b.couleur FROM variantes_equipement v JOIN modeles_equipement m ON m.id=v.modele_id JOIN categories_equipement c ON c.id=m.categorie_id JOIN marques_equipement b ON b.id=m.marque_id WHERE v.id=?`,[id]);if(!variante)return null;variante.caracteristiques=await db.getAllAsync(`SELECT * FROM caracteristiques_equipement WHERE variante_id=? ORDER BY ordre,cle`,[id]);variante.courbes=await db.getAllAsync(`SELECT * FROM courbes_equipement WHERE variante_id=? ORDER BY nom`,[id]);variante.documents=await db.getAllAsync(`SELECT * FROM documents_equipement WHERE variante_id=? ORDER BY type,nom`,[id]);return variante;} async function ajouterCaracteristiqueEquipement({varianteId,cle,valeur,unite}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO caracteristiques_equipement(id,variante_id,cle,valeur,unite) VALUES(?,?,?,?,?)`,[id,varianteId,cle,valeur||null,unite||null]);return id;} async function ajouterCourbeEquipement({varianteId,nom,axeX='Débit',uniteX='m³/h',axeY='HMT',uniteY='mCE',serie='[]'}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO courbes_equipement(id,variante_id,nom,axe_x,unite_x,axe_y,unite_y,serie) VALUES(?,?,?,?,?,?,?,?)`,[id,varianteId,nom,axeX,uniteX,axeY,uniteY,serie]);return id;} async function ajouterDocumentEquipement({varianteId,type,nom,uri}){const db=await getDb(),id=uuidv4();await db.runAsync(`INSERT INTO documents_equipement(id,variante_id,type,nom,uri) VALUES(?,?,?,?,?)`,[id,varianteId,type||'Document',nom,uri]);return id;}

export {getDb,listerClients,creerClient,listerSitesClient,creerSite,listerVisitesEnCours,listerVisitesLocal,compterVisites,creerVisite,supprimerVisite,getVisite,toucherVisite,getChampsVisite,upsertChamp,getControlesVisite,upsertControle,recalculerProgression,listerReseaux,ajouterReseau,upsertReseauChamp,supprimerReseau,listerCompteurs,ajouterCompteur,upsertCompteurChamp,supprimerCompteur,listerMateriel,ajouterMateriel,upsertMaterielChamp,supprimerMateriel,listerHistoriqueEquipement,listerRemarques,upsertRemarqueDepuisPrescription,supprimerRemarqueParControle,ajouterRemarqueManuelle,ajouterAnomalieRapide,rattacherRemarque,getNote,upsertNote,listerPhotos,ajouterPhoto,remplacerPhoto,listerBibliothequeReserves,ajouterReserveBiblio,modifierReserveBiblio,supprimerReserveBiblio,ajouterRemarqueDepuisBiblio,listerBibliothequeEquipements,ajouterEquipementBiblio,modifierEquipementBiblio,supprimerEquipementBiblio,listerCategoriesEquipement,listerMarquesEquipement,rechercherModelesEquipement,ajouterCategorieEquipement,ajouterMarqueEquipement,ajouterModeleEquipement,desactiverCategorieEquipement,desactiverMarqueEquipement,listerVisitesSite,listerVariantesEquipement,ajouterVarianteEquipement,getFicheVarianteEquipement,ajouterCaracteristiqueEquipement,ajouterCourbeEquipement,ajouterDocumentEquipement};

/**
 * Duplique un réseau de régulation dans la même visite (refonte build 661,
 * README §5.3). La copie est un NOUVEAU réseau : elle reprend les valeurs
 * saisies mais pas reseau_site_id, pour que le réseau persistant du local
 * reste unique (historique et reprise de visite inchangés). Placée en fin de
 * liste (ordre max + 1).
 */
export async function dupliquerReseau(reseauId) {
  const db = await getDb();
  const source = await db.getFirstAsync(`SELECT * FROM reseaux WHERE id=?`, [reseauId]);
  if (!source) throw new Error('Réseau introuvable.');
  const nom = `${String(source.nom_reseau || '').trim() || 'Réseau'} (copie)`;
  // La duplication crée sa PROPRE identité permanente : elle ne réutilise
  // pas le réseau d'origine et ne déplace ni historique ni photos.
  const id = await ajouterReseau(source.visite_id, nom);
  await db.runAsync(
    `UPDATE reseaux SET t_ext_c=?,t_dep_c=?,t_retour_ecs_c=?,t_stockage_ecs_c=?,courbe_de_chauffe=?,tnc=?,consigne_programme_horaire=? WHERE id=?`,
    [source.t_ext_c ?? null, source.t_dep_c ?? null, source.t_retour_ecs_c ?? null, source.t_stockage_ecs_c ?? null, source.courbe_de_chauffe ?? null, source.tnc ?? null,
      source.consigne_programme_horaire ?? null, id]
  );
  // Dupliquer aussi la programmation structurée du réseau courant,
  // sous la nouvelle identité permanente ; l'original reste inchangé.
  const attributes = await db.getAllAsync(
    "SELECT cle,valeur FROM attributs_libres WHERE entite_type='reseau' AND entite_id=? AND cle IN (?,?)",
    [reseauId,'regulation.courbe_points_v1','regulation.programme_hebdomadaire_v1']);
  for (const attr of attributes) await db.runAsync(
    "INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur,type_valeur) VALUES(?,'reseau',?,?,?,'json') ON CONFLICT(entite_type,entite_id,cle) DO NOTHING",
    [uuidv4(),id,attr.cle,attr.valeur]);
  return id;
}
