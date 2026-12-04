import { openAppDatabase } from './database/index.js';
import { createId } from './database/ids.js';

let dbInstance = null;
async function getDb() { if (!dbInstance) dbInstance = await openAppDatabase(); return dbInstance; }
const uuidv4 = () => createId();

async function getContexteVisite(db, visiteId) {
  const visite = await db.getFirstAsync(`SELECT id, site_id, installation_id, api_remote_local_id, COALESCE(trame_id,'icpe_v1') AS trame_id FROM visites WHERE id=?`, [visiteId]);
  if (!visite) throw new Error('Visite introuvable');
  return visite;
}
const norm = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function compatibleParDefaut(e, trameId) {
  const texte = norm([e.type_code, e.designation, e.marque, e.modele].filter(Boolean).join(' '));
  const vmc = ['vmc','caisson','extracteur','ventilateur','aeraul','courroie','manchette','trainasse','registre','trappe'].some((k) => texte.includes(k));
  const pre = ['chaudiere','bruleur','pompe','circulateur','vanne','servomoteur','regulat','echangeur','ballon','ecs','chauff','doseuse','adouc','traitement eau'].some((k) => texte.includes(k));
  if (trameId === 'vmc') return vmc;
  if (trameId === 'pre_allumage') return pre && !vmc;
  if (trameId === 'reseau_chaleur_v1') return pre && !vmc;
  if (trameId === 'icpe_v1') return !vmc;
  return false;
}
export function equipementCompatible(e, trameId) {
  const explicites = String(e.trames_explicit || '').split(',').filter(Boolean);
  if (explicites.includes(trameId)) return true;

  // equipement_trames confirme qu'un équipement a déjà été utilisé dans une
  // trame, mais ne doit jamais transformer le patrimoine en silo. Un équipement
  // chauffage connu en ICPE reste donc disponible en Pré-allumage ou Réseau de
  // chaleur lorsque sa nature est compatible. La VMC reste isolée par la
  // compatibilité métier ci-dessous.
  return compatibleParDefaut(e, trameId);
}
async function affecterEquipementTrame(db, equipementId, trameId, perimetre = null) {
  if (!equipementId || !trameId) return;
  const p = perimetre === 'Primaire' || perimetre === 'Secondaire' ? perimetre : null;
  await db.runAsync(`INSERT INTO equipement_trames(equipement_id,trame_id,actif,perimetre) VALUES(?,?,1,?)
    ON CONFLICT(equipement_id,trame_id) DO UPDATE SET actif=1,
      perimetre=COALESCE(excluded.perimetre,equipement_trames.perimetre),modifie_le=datetime('now')`,
    [equipementId, trameId, p]);
}
async function ensureInstallation(db, siteId, preferredInstallationId = null) {
  if (preferredInstallationId) {
    const preferred = await db.getFirstAsync(`SELECT id FROM installations WHERE id=? AND site_id=? AND actif=1 LIMIT 1`, [preferredInstallationId, siteId]);
    if (preferred?.id) return preferred.id;
  }
  let installation = await db.getFirstAsync(`SELECT id FROM installations WHERE site_id=? AND actif=1 ORDER BY cree_le LIMIT 1`, [siteId]);
  if (installation) return installation.id;
  const id = uuidv4();
  await db.runAsync(`INSERT INTO installations(id,site_id,type_code,nom,description,actif) VALUES(?,?,?,?,?,1)`, [id, siteId, 'installation_technique', 'Installation technique', 'Créée automatiquement depuis une visite']);
  return id;
}
async function upsertObservation(db, equipementId, visiteId, { etat = null, commentaire = null, present = 1 } = {}) {
  const id = uuidv4();
  await db.runAsync(`INSERT INTO observations_equipement(id,equipement_id,visite_id,etat,commentaire,present) VALUES(?,?,?,?,?,?)
    ON CONFLICT(equipement_id,visite_id) DO UPDATE SET etat=COALESCE(excluded.etat,observations_equipement.etat), commentaire=COALESCE(excluded.commentaire,observations_equipement.commentaire), present=excluded.present, observe_le=datetime('now')`, [id, equipementId, visiteId, etat, commentaire, present ? 1 : 0]);
}
async function convertirMaterielLegacy(db, visiteId, installationId, trameId) {
  const lignes = await db.getAllAsync(`SELECT * FROM materiel WHERE visite_id=? AND equipement_id IS NULL`, [visiteId]);
  for (const m of lignes) {
    const equipementId = uuidv4();
    await db.runAsync(`INSERT INTO equipements(id,installation_id,type_code,designation,marque,modele,annee,statut) VALUES(?,?,?,?,?,?,?,'actif')`, [equipementId, installationId, m.categorie || 'equipement', m.designation || 'Équipement', m.marque || null, m.modele || null, m.annee ? Number(m.annee) || null : null]);
    await affecterEquipementTrame(db, equipementId, trameId, m.perimetre);
    // Une ligne matériel locale représente au minimum un équipement. Les
    // anciennes versions pouvaient laisser "nombre" vide, ce que le POST
    // Intranet refuse. On corrige uniquement ce matériel legacy local.
    await db.runAsync(`UPDATE materiel SET equipement_id=?,nombre=CASE WHEN TRIM(COALESCE(nombre,''))='' THEN '1' ELSE nombre END WHERE id=?`, [equipementId, m.id]);
    await upsertObservation(db, equipementId, visiteId, { etat: m.etat || 'Bon', present: 1 });
  }
}
async function injecterEquipementsActifsDuSite(db, visiteId, siteId, trameId, installationId = null, referenceOnly = false) {
  const actifsBruts = await db.getAllAsync(`SELECT e.*,
      (SELECT etp.perimetre FROM equipement_trames etp WHERE etp.equipement_id=e.id AND etp.trame_id=? AND etp.actif=1 LIMIT 1) AS perimetre_trame,
      (SELECT GROUP_CONCAT(et.trame_id) FROM equipement_trames et WHERE et.equipement_id=e.id AND et.actif=1) AS trames_explicit,
      (SELECT COUNT(*) FROM equipement_trames et2 WHERE et2.equipement_id=e.id) AS nb_trames,
      (SELECT o.etat FROM observations_equipement o JOIN visites v2 ON v2.id=o.visite_id WHERE o.equipement_id=e.id AND o.present=1 AND v2.id<>? ORDER BY COALESCE(v2.date_visite,'') DESC,o.observe_le DESC LIMIT 1) dernier_etat,
      (SELECT a.valeur FROM attributs_libres a WHERE a.entite_type='equipement' AND a.entite_id=e.id AND a.cle IN ('patrimoine.nombre','api_symfony.nombre') ORDER BY a.modifie_le DESC LIMIT 1) nombre_reference,
      (SELECT a.valeur FROM attributs_libres a WHERE a.entite_type='equipement' AND a.entite_id=e.id AND a.cle IN ('patrimoine.numero_materiel','api_symfony.numero_materiel') ORDER BY a.modifie_le DESC LIMIT 1) numero_materiel_reference,
      (SELECT a.valeur FROM attributs_libres a WHERE a.entite_type='equipement' AND a.entite_id=e.id AND a.cle IN ('patrimoine.reseau_desservi','api_symfony.reseau_desservi') ORDER BY a.modifie_le DESC LIMIT 1) reseau_desservi_reference,
      (SELECT a.valeur FROM attributs_libres a WHERE a.entite_type='equipement' AND a.entite_id=e.id AND a.cle IN ('patrimoine.caracteristiques','api_symfony.caracteristiques') ORDER BY a.modifie_le DESC LIMIT 1) caracteristiques_reference,
      (SELECT b.logo_uri FROM marques_equipement b WHERE b.actif=1 AND b.nom=e.marque COLLATE NOCASE LIMIT 1) marque_logo_uri
     FROM equipements e JOIN installations i ON i.id=e.installation_id
     WHERE i.site_id=? AND i.actif=1 AND e.statut='actif'
       AND (? IS NULL OR e.installation_id=?)
       AND NOT EXISTS(SELECT 1 FROM materiel m WHERE m.visite_id=? AND m.equipement_id=e.id)
     ORDER BY e.designation,e.marque,e.modele`, [trameId, visiteId, siteId, installationId, installationId, visiteId]);
  const actifs = actifsBruts.filter((e) => equipementCompatible(e, trameId));
  for (const e of actifs) {
    const materielId = uuidv4();
    // Une visite préparée depuis Symfony connaît le patrimoine mais n'a encore
    // observé aucun état. On garde donc l'état du dernier passage en historique
    // au lieu de le recopier comme constat du jour.
    const etat = referenceOnly ? null : (e.dernier_etat || 'Bon');
    const nombre = String(e.nombre_reference || '').trim() || '1';
    await db.runAsync(`INSERT INTO materiel(id,visite_id,categorie,nombre,designation,numero_materiel,reseau_desservi,marque,modele,caracteristiques,annee,etat,equipement_id,perimetre) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
      materielId, visiteId, e.type_code || 'Équipement', nombre, e.designation || 'Équipement',
      e.numero_materiel_reference || null, e.reseau_desservi_reference || null,
      e.marque || null, e.modele || null, e.caracteristiques_reference || null,
      e.annee ? String(e.annee) : null, etat, e.id,
      trameId === 'reseau_chaleur_v1' ? (e.perimetre_trame || null) : null
    ]);
    if (!referenceOnly) await upsertObservation(db, e.id, visiteId, { etat, present: 1 });
  }
}
// Listing a visit's material also writes: legacy lines become equipment,
// the site's active equipment is injected, an installation may be created.
// Each step checks "not already there" then inserts, so two listings of the
// same visit at once (panel mount and prewarm, or a double tap on "+") could
// insert the same equipment twice. Calls for one visit run one after the
// other; different visits stay concurrent. Nothing here opens a transaction,
// so a caller already inside one cannot wait on itself.
const filesParVisite = new Map();
function enFileVisite(visiteId, travail) {
  const cle = String(visiteId || '');
  const tache = (filesParVisite.get(cle) || Promise.resolve()).then(travail);
  const fin = tache.catch(() => {});
  filesParVisite.set(cle, fin);
  fin.then(() => { if (filesParVisite.get(cle) === fin) filesParVisite.delete(cle); });
  return tache;
}
export function listerMaterielPersistant(visiteId) {
  return enFileVisite(visiteId, () => listerMaterielPersistantSeul(visiteId));
}
export function ajouterMaterielPersistant(visiteId) {
  return enFileVisite(visiteId, () => ajouterMaterielPersistantSeul(visiteId));
}
async function listerMaterielPersistantSeul(visiteId) {
  const db = await getDb();
  const contexte = await getContexteVisite(db, visiteId);
  const installationId = await ensureInstallation(db, contexte.site_id, contexte.installation_id);
  // Une visite ordinaire ancienne pouvait ne pas être rattachée à une
  // installation. Sans ce gel, le listing chargeait alors les équipements de
  // toutes les chaufferies/sous-stations du site, puis l'envoi vers un seul
  // local Intranet pouvait mélanger plusieurs patrimoines.
  if (!contexte.installation_id) {
    await db.runAsync(`UPDATE visites SET installation_id=?,modifie_le=datetime('now') WHERE id=?`, [installationId, visiteId]);
    contexte.installation_id = installationId;
  }
  await convertirMaterielLegacy(db, visiteId, installationId, contexte.trame_id);
  const apiPrepared = Boolean(contexte.api_remote_local_id) || contexte.trame_id === 'reseau_chaleur_v1';
  // Une visite rattachée à l'Intranet reçoit explicitement son listing
  // préparé par importApiReferenceForVisit. Réinjecter ici tout le patrimoine
  // local ferait apparaître de nouvelles lignes homonymes au prochain POST.
  // Les équipements locaux restent accessibles depuis le patrimoine et
  // peuvent être ajoutés explicitement par le technicien.
  if (!contexte.api_remote_local_id) {
    await injecterEquipementsActifsDuSite(db, visiteId, contexte.site_id, contexte.trame_id, installationId, apiPrepared);
  }
  // Les équipements purement locaux créés par METRA avant ce correctif peuvent
  // déjà avoir une ligne de visite avec quantité vide. Un équipement lié à
  // Symfony n'est jamais corrigé silencieusement ici : sa quantité de référence
  // doit rester celle reçue de l'Intranet.
  await db.runAsync(`UPDATE materiel SET nombre='1' WHERE visite_id=? AND TRIM(COALESCE(nombre,''))=''
    AND equipement_id IS NOT NULL
    AND NOT EXISTS(SELECT 1 FROM provenances p WHERE p.entite_type='equipement' AND p.entite_id=materiel.equipement_id AND p.origine='api_symfony')`, [visiteId]);
  return db.getAllAsync(`SELECT m.*, e.statut AS statut_equipement,
      (SELECT b.logo_uri FROM marques_equipement b WHERE b.actif=1 AND b.nom=m.marque COLLATE NOCASE LIMIT 1) AS marque_logo_uri,
      CASE WHEN ?=1 THEN COALESCE(o.etat,m.etat) ELSE COALESCE(o.etat,m.etat,'Bon') END AS etat,
      COALESCE(o.commentaire,'') AS observation_commentaire,
      (SELECT COUNT(*) FROM observations_equipement h WHERE h.equipement_id=m.equipement_id) AS nb_observations,
      (SELECT MAX(v.date_visite) FROM observations_equipement h JOIN visites v ON v.id=h.visite_id WHERE h.equipement_id=m.equipement_id AND h.visite_id<>m.visite_id) AS derniere_visite
     FROM materiel m LEFT JOIN equipements e ON e.id=m.equipement_id LEFT JOIN observations_equipement o ON o.equipement_id=m.equipement_id AND o.visite_id=m.visite_id
     WHERE m.visite_id=? ORDER BY m.cree_le,m.id`, [apiPrepared ? 1 : 0, visiteId]);
}
async function ajouterMaterielPersistantSeul(visiteId) {
  const db = await getDb();
  const contexte = await getContexteVisite(db, visiteId);
  const installationId = await ensureInstallation(db, contexte.site_id, contexte.installation_id);
  if (!contexte.installation_id) await db.runAsync(`UPDATE visites SET installation_id=?,modifie_le=datetime('now') WHERE id=?`, [installationId, visiteId]);
  const equipementId = uuidv4(); const materielId = uuidv4();
  await db.runAsync(`INSERT INTO equipements(id,installation_id,type_code,designation,statut) VALUES(?,?,?,?, 'actif')`, [equipementId, installationId, 'Équipement', 'Équipement']);
  await affecterEquipementTrame(db, equipementId, contexte.trame_id);
  await db.runAsync(`INSERT INTO materiel(id,visite_id,categorie,nombre,designation,etat,equipement_id) VALUES(?,?,?,?,?,?,?)`, [materielId, visiteId, 'Équipement', '1', 'Équipement', 'Bon', equipementId]);
  await upsertObservation(db, equipementId, visiteId, { etat: 'Bon', present: 1 });
  return materielId;
}
const CHAMP_EQUIPEMENT = { categorie: 'type_code', designation: 'designation', marque: 'marque', modele: 'modele', annee: 'annee' };
export async function upsertMaterielPersistant(materielId, cle, valeur) {
  const db = await getDb(); const m = await db.getFirstAsync(`SELECT * FROM materiel WHERE id=?`, [materielId]); if (!m) return;
  const champsAutorises = new Set(['categorie','nombre','designation','numero_materiel','reseau_desservi','marque','modele','caracteristiques','annee','etat','perimetre']);
  if (!champsAutorises.has(cle)) throw new Error(`Champ matériel non autorisé: ${cle}`);
  let valeurFinale = valeur;
  if (cle === 'perimetre') {
    valeurFinale = valeur === 'Primaire' || valeur === 'Secondaire' ? valeur : null;
  }
  await db.runAsync(`UPDATE materiel SET ${cle}=? WHERE id=?`, [valeurFinale, materielId]);
  if (!m.equipement_id) return;
  if (['nombre','numero_materiel','reseau_desservi','caracteristiques'].includes(cle)) {
    await db.runAsync(`INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur) VALUES(?,'equipement',?,?,?)
      ON CONFLICT(entite_type,entite_id,cle) DO UPDATE SET valeur=excluded.valeur,modifie_le=datetime('now')`,
    [uuidv4(), m.equipement_id, `patrimoine.${cle}`, valeur || null]);
  }
  if (cle === 'etat') { await upsertObservation(db, m.equipement_id, m.visite_id, { etat: valeur || 'Bon', present: 1 }); return; }
  if (cle === 'perimetre') {
    const visite = await db.getFirstAsync(`SELECT COALESCE(trame_id,'icpe_v1') AS trame_id FROM visites WHERE id=?`, [m.visite_id]);
    if (visite?.trame_id === 'reseau_chaleur_v1') {
      await affecterEquipementTrame(db, m.equipement_id, visite.trame_id, valeurFinale);
    }
    return;
  }
  const colonne = CHAMP_EQUIPEMENT[cle];
  if (!colonne) return; // champs détaillés propres à la visite / au contrat Intranet
  const persist = cle === 'annee' ? (valeur ? Number(valeur) || null : null) : (valeur || null);
  await db.runAsync(`UPDATE equipements SET ${colonne}=?,modifie_le=datetime('now') WHERE id=?`, [persist, m.equipement_id]);
}
export async function retirerMaterielPersistant(materielId) {
  const db = await getDb(); const m = await db.getFirstAsync(`SELECT * FROM materiel WHERE id=?`, [materielId]); if (!m) return;
  if (m.equipement_id) {
    await db.runAsync(`UPDATE equipements SET statut='retire',modifie_le=datetime('now') WHERE id=?`, [m.equipement_id]);
    await upsertObservation(db, m.equipement_id, m.visite_id, { etat: m.etat || 'Hors service', commentaire: 'Équipement déclaré retiré pendant cette visite', present: 0 });
  }
  await db.runAsync(`DELETE FROM materiel WHERE id=?`, [materielId]);
}
export async function listerHistoriqueEquipement(equipementId) {
  if (!equipementId) return []; const db = await getDb();
  return db.getAllAsync(`SELECT o.id,o.etat,o.commentaire,o.present,o.observe_le, v.id AS visite_id,v.date_visite,v.statut AS statut_visite,v.trame_id,s.nom_site,
      (SELECT COUNT(*) FROM remarques r WHERE r.visite_id=v.id AND r.reference_type='equipement' AND r.reference_id=o.equipement_id) AS nb_remarques,
      (SELECT COUNT(*) FROM photos p WHERE p.visite_id=v.id AND p.entite_key='equipement||' || o.equipement_id) AS nb_photos
     FROM observations_equipement o JOIN visites v ON v.id=o.visite_id JOIN sites s ON s.id=v.site_id
     WHERE o.equipement_id=? ORDER BY COALESCE(v.date_visite,'') DESC,o.observe_le DESC`, [equipementId]);
}
