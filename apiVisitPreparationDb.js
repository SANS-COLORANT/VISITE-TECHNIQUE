import { getDb } from './db.js';
import { assertRemoteLocalParent, assertVisitParent } from './siteHierarchyDb.js';
import { createId } from './database/ids.js';
import { getCachedLocalReference } from './symfonyApiCacheDb.js';
import { reconcileImportedEquipmentInventory, uniqueImportedMaterialRows } from './intranetMaterialImportReconcile.js';
import { isMiniChaufferieTrame, assertMiniChaufferiePreparation } from './miniChaufferieIntranet.js';

function normalize(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function text(v) { return v == null || v === '' ? null : String(v).trim() || null; }
function sourceId(v) { return v == null || v === '' ? null : String(v).trim() || null; }
function yearAsInteger(v) {
  const raw = text(v);
  if (!raw || !/^\d{4}$/.test(raw)) return null;
  const year = Number(raw);
  return year >= 1900 && year <= 2200 ? year : null;
}

export function mapRemoteTrameToLocal(remote) {
  // MINI keeps ICPE's durable equipment/storage while its explicit contextual
  // contract supplies the supplementary fields. Recognize it before fallback.
  if (isMiniChaufferieTrame(remote)) return 'icpe_v1';
  const t = normalize(remote?.nom || '').replace(/[^a-z0-9]+/g, ' ').trim();
  if (!t) return null;
  // REMAR has its own workbook and control keys: never import it as ICPE.
  if (/(^| )(trame )?remar( |$)/.test(t)) return 'remar_v1';
  // RCU is distinct from ICPE: check explicit heat-network names first.
  if (/(^| )(reseau (de )?chaleur|reseau (de )?chauffage urbain|rcu)( |$)/.test(t)) return 'reseau_chaleur_v1';
  if (t.includes('vmc') || t.includes('ventilation')) return 'vmc';
  if (t.includes('pre') && t.includes('allum')) return 'pre_allumage';
  if (t.includes('chauffer') || t.includes('sous-station') || t.includes('sous station') || t.includes('icpe')) return 'icpe_v1';
  return null;
}

async function upsertProvenance(db, entiteType, entiteId, referenceExterne, details) {
  const ref = sourceId(referenceExterne);
  const existing = await db.getFirstAsync(
    `SELECT id FROM provenances WHERE entite_type=? AND entite_id=? AND origine='api_symfony' AND COALESCE(reference_externe,'')=COALESCE(?,'') ORDER BY importe_le DESC LIMIT 1`,
    [entiteType, entiteId, ref]
  );
  if (existing?.id) {
    await db.runAsync(`UPDATE provenances SET details_json=?,importe_le=datetime('now') WHERE id=?`, [JSON.stringify(details ?? null), existing.id]);
    return existing.id;
  }
  const id = createId();
  await db.runAsync(
    `INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json) VALUES(?,?,?,?,?,?)`,
    [id, entiteType, entiteId, 'api_symfony', ref, JSON.stringify(details ?? null)]
  );
  return id;
}

async function upsertAttribute(db, entiteType, entiteId, key, value) {
  const v = text(value);
  if (v == null) return;
  await db.runAsync(
    `INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur,type_valeur) VALUES(?,?,?,?,?,'texte')
     ON CONFLICT(entite_type,entite_id,cle) DO UPDATE SET valeur=excluded.valeur,modifie_le=datetime('now')`,
    [createId(), entiteType, entiteId, key, v]
  );
}

async function findMappedInstallation(db, siteId, remoteLocalId) {
  const mapped = await db.getFirstAsync(
    `SELECT i.id FROM api_local_links l JOIN installations i ON i.id=l.local_installation_id
     WHERE l.remote_local_id=? AND i.site_id=? AND i.actif=1 LIMIT 1`,
    [remoteLocalId, siteId]
  );
  if (mapped?.id) return mapped.id;

  const provenance = await db.getFirstAsync(
    `SELECT i.id FROM provenances p
     JOIN installations i ON i.id=p.entite_id
     WHERE p.entite_type='installation' AND p.origine='api_symfony' AND p.reference_externe=?
       AND i.site_id=? AND i.actif=1
     ORDER BY p.importe_le DESC LIMIT 1`,
    [remoteLocalId, siteId]
  );
  return provenance?.id || null;
}

async function ensureInstallationForRemoteLocal(db, siteId, remoteLocalId, ref) {
  await assertRemoteLocalParent(db,siteId,remoteLocalId,ref);
  let installationId = await findMappedInstallation(db, siteId, remoteLocalId);
  const designation = text(ref?.local?.designation) || 'Local technique';
  // Le libellé du local n'est jamais utilisé comme identité. Deux locaux
  // Intranet homonymes conservent deux installations METRA distinctes.

  if (!installationId) {
    installationId = createId();
    await db.runAsync(
      `INSERT INTO installations(id,site_id,type_code,nom,description,actif) VALUES(?,?,?,?,?,1)`,
      [installationId, siteId, 'installation_technique', designation, 'Local technique associé au patrimoine Intranet']
    );
  }

  await db.runAsync(`UPDATE api_local_links SET local_installation_id=? WHERE remote_local_id=?`, [installationId, remoteLocalId]);
  await upsertProvenance(db, 'installation', installationId, remoteLocalId, {
    sourceType: 'local',
    remoteLocalId,
    remoteSiteId: sourceId(ref?.site?.id),
    designation: text(ref?.local?.designation),
    remoteTrameId: sourceId(ref?.trame?.id),
    remoteTrameNom: text(ref?.trame?.nom),
  });
  return installationId;
}

async function findEquipmentByRemoteId(db, siteId, installationId, remoteMaterialId, usedEquipmentIds = new Set()) {
  if (!remoteMaterialId) return null;
  const rows = await db.getAllAsync(
    `SELECT e.id,e.installation_id FROM provenances p
     JOIN equipements e ON e.id=p.entite_id
     JOIN installations i ON i.id=e.installation_id
     WHERE p.entite_type='equipement' AND p.origine='api_symfony' AND p.reference_externe=?
       AND i.site_id=?
     ORDER BY CASE WHEN e.installation_id=? THEN 0 ELSE 1 END,p.importe_le DESC,e.id`,
    [remoteMaterialId, siteId, installationId]
  );
  return rows.find(row => !usedEquipmentIds.has(String(row.id))) || null;
}

async function findByApiMaterialNumber(db, installationId, numeroMateriel, usedEquipmentIds = new Set()) {
  const number = text(numeroMateriel);
  if (!number) return null;
  const rows = await db.getAllAsync(
    `SELECT e.id FROM attributs_libres a
     JOIN equipements e ON e.id=a.entite_id
     WHERE a.entite_type='equipement' AND a.cle='api_symfony.numero_materiel'
       AND e.installation_id=?
       AND lower(trim(COALESCE(a.valeur,'')))=lower(trim(?))`,
    [installationId, number]
  );
  const available = rows.filter(row => !usedEquipmentIds.has(String(row.id)));
  return available.length === 1 ? available[0].id : null;
}

async function findConservativeEquipmentMatch(db, installationId, material, usedEquipmentIds = new Set()) {
  // numero_materiel n'est pas documenté comme un numéro de série : on ne le
  // fusionne donc jamais implicitement avec equipements.numero_serie.
  const byApiNumber = await findByApiMaterialNumber(db, installationId, material?.numeroMateriel, usedEquipmentIds);
  if (byApiNumber) return byApiNumber;

  const designation = text(material?.designation);
  if (!designation) return null;
  const marque = text(material?.marque) || '';
  const modele = text(material?.modele) || '';
  const fingerprint = await db.getAllAsync(
    `SELECT id FROM equipements WHERE installation_id=?
       AND lower(trim(COALESCE(designation,'')))=lower(trim(?))
       AND lower(trim(COALESCE(marque,'')))=lower(trim(?))
       AND lower(trim(COALESCE(modele,'')))=lower(trim(?))`,
    [installationId, designation, marque, modele]
  );
  const available = fingerprint.filter(row => !usedEquipmentIds.has(String(row.id)));
  return available[0]?.id || null;
}

async function ensureEquipmentFromCurrentListing(db, siteId, installationId, material, usedEquipmentIds = new Set()) {
  const remoteMaterialId = sourceId(material?.id);
  const linked = await findEquipmentByRemoteId(db, siteId, installationId, remoteMaterialId, usedEquipmentIds);
  let equipmentId = linked?.id || null;
  const wasRemoteLinked = Boolean(equipmentId);

  if (equipmentId && linked.installation_id !== installationId) {
    await db.runAsync(`UPDATE equipements SET installation_id=?,modifie_le=datetime('now') WHERE id=?`, [installationId, equipmentId]);
  }

  // Si Symfony fournit un ID, ne jamais relier cet équipement à un autre
  // homonyme. Sans ID, les lignes identiques sont rapprochées une à une.
  if (!equipmentId && !remoteMaterialId) equipmentId = await findConservativeEquipmentMatch(db, installationId, material, usedEquipmentIds);

  if (!equipmentId) {
    equipmentId = createId();
    await db.runAsync(
      `INSERT INTO equipements(id,installation_id,type_code,designation,marque,modele,annee,statut)
       VALUES(?,?,?,?,?,?,?, 'actif')`,
      [equipmentId, installationId, text(material?.categorie) || 'equipement', text(material?.designation) || 'Équipement',
        text(material?.marque), text(material?.modele), yearAsInteger(material?.annee)]
    );
  } else if (wasRemoteLinked) {
    await db.runAsync(
      `UPDATE equipements SET
         type_code=COALESCE(?,type_code),designation=COALESCE(?,designation),marque=COALESCE(?,marque),
         modele=COALESCE(?,modele),annee=COALESCE(?,annee),modifie_le=datetime('now')
       WHERE id=?`,
      [text(material?.categorie), text(material?.designation), text(material?.marque), text(material?.modele),
        yearAsInteger(material?.annee), equipmentId]
    );
  }

  usedEquipmentIds.add(String(equipmentId));
  await db.runAsync("UPDATE equipements SET statut='actif',modifie_le=datetime('now') WHERE id=?", [equipmentId]);
  await upsertProvenance(db, 'equipement', equipmentId, remoteMaterialId, {
    sourceType: 'listing_materiel',
    remoteMaterialId,
    remoteLocalId: sourceId(material?.remoteLocalId),
    currentLocalListing: true,
    payload: material,
  });
  await upsertAttribute(db, 'equipement', equipmentId, 'api_symfony.numero_materiel', material?.numeroMateriel);
  await upsertAttribute(db, 'equipement', equipmentId, 'api_symfony.annee_source', material?.annee);
  await upsertAttribute(db, 'equipement', equipmentId, 'api_symfony.nombre', material?.nombre);
  await upsertAttribute(db, 'equipement', equipmentId, 'api_symfony.reseau_desservi', material?.reseauDesservi);
  await upsertAttribute(db, 'equipement', equipmentId, 'api_symfony.caracteristiques', material?.caracteristiques);
  await upsertAttribute(db, 'equipement', equipmentId, 'api_symfony.etat_reference', material?.etat);
  return equipmentId;
}

async function linkEquipmentToVisit(db, visiteId, equipmentId, material) {
  const existing = await db.getFirstAsync(`SELECT id FROM materiel WHERE visite_id=? AND equipement_id=?`, [visiteId, equipmentId]);
  if (existing?.id) {
    await db.runAsync(`UPDATE materiel SET categorie=?,nombre=?,designation=?,numero_materiel=?,reseau_desservi=?,marque=?,modele=?,caracteristiques=?,annee=? WHERE id=?`,
      [text(material?.categorie), text(material?.nombre), text(material?.designation), text(material?.numeroMateriel),
        text(material?.reseauDesservi), text(material?.marque), text(material?.modele),
        text(material?.caracteristiques), text(material?.annee), existing.id]);
    return existing.id;
  }
  const id = createId();
  await db.runAsync(
    `INSERT INTO materiel(id,visite_id,categorie,nombre,designation,numero_materiel,reseau_desservi,marque,modele,caracteristiques,annee,etat,equipement_id)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, visiteId, text(material?.categorie), text(material?.nombre), text(material?.designation), text(material?.numeroMateriel),
      text(material?.reseauDesservi), text(material?.marque), text(material?.modele), text(material?.caracteristiques),
      text(material?.annee), null, equipmentId]
  );
  return id;
}

function buildReferenceDetails(ref, remoteLocalId) {
  const mappedTrameId = mapRemoteTrameToLocal(ref?.trame);
  const preAllumage = mappedTrameId === 'pre_allumage';
  return {
    schemaVersion: 3,
    sourceType: 'preparation_visite',
    remoteLocalId,
    local: ref?.local || null,
    site: ref?.site || null,
    derniereVisite: ref?.derniereVisite || null,
    trame: ref?.trame || null,
    materiels: Array.isArray(ref?.materiels) ? ref.materiels : [],
    remarquesDerniereVisite: Array.isArray(ref?.remarques) ? ref.remarques : [],
    notes: Array.isArray(ref?.notes) ? ref.notes : [],
    preparationMeta: ref?.preparationMeta || null,
    semantics: {
      criteriaAreLatestKnownPreparationValues: true,
      criteriaSourceVisitIdIsProvenanceOnly: true,
      criteriaCanPrefillCurrentVisit: !preAllumage,
      preAllumageControlsMustStayBlank: preAllumage,
      remarksBelongToLatestRemoteVisitOnly: true,
      materialsAreCurrentLocalPatrimoine: true,
      materialStateIsReferenceOnly: true,
      previousRemarksMustNotSeedCurrentVisit: true,
      previousMaterialStateMustNotSeedCurrentVisit: true,
    },
    unavailableHistory: {
      photographies: true,
      notes: true,
      conclusion: true,
    },
  };
}

export async function importApiReferenceForVisit(visiteId, remoteLocalId, remoteClientId = null, selectedReference = null) {
  const remoteId = sourceId(remoteLocalId);
  if (!remoteId) return null;
  // Une selection ponctuelle ne remplace jamais la fiche de reference du local.
  const ref = selectedReference || await getCachedLocalReference(remoteId);
  if (!ref) return null;
  if (selectedReference) assertMiniChaufferiePreparation(ref?.trame);
  if (sourceId(ref?.local?.id) !== remoteId) {
    throw new Error('La trame preparee ne correspond pas au local Intranet selectionne.');
  }

  const db = await getDb();
  const visit = await db.getFirstAsync(`SELECT id,site_id,installation_id,trame_id FROM visites WHERE id=?`, [visiteId]);
  if (!visit) return null;

  let result = null;
  await db.withTransactionAsync(async () => {
    await assertVisitParent(db,visit.site_id,visit.installation_id);
    const mapped=await assertRemoteLocalParent(db,visit.site_id,remoteId,ref);
    if(visit.installation_id&&mapped.local_installation_id&&String(visit.installation_id)!==String(mapped.local_installation_id))throw Error('Le local Intranet sélectionné ne correspond pas au local de cette visite.');
    const installationId = await ensureInstallationForRemoteLocal(db, visit.site_id, remoteId, ref);
    if(visit.installation_id&&String(visit.installation_id)!==String(installationId))throw Error('Le local de la visite ne peut pas être remplacé pendant un import.');
    let resolvedClientId = sourceId(remoteClientId);
    if (!resolvedClientId) {
      const candidates = await db.getAllAsync(
        `SELECT cs.remote_client_id,CASE WHEN c.local_client_id=s.client_id THEN 1 ELSE 0 END AS same_local_client
         FROM api_client_site_links cs JOIN api_client_links c ON c.remote_client_id=cs.remote_client_id
         JOIN sites s ON s.id=? WHERE cs.remote_site_id=? AND cs.remote_present=1 ORDER BY cs.synced_at DESC`,
        [visit.site_id, sourceId(ref?.site?.id)]
      );
      const own = candidates.filter((row) => Number(row.same_local_client) === 1);
      resolvedClientId = sourceId(own.length === 1 ? own[0].remote_client_id : (candidates.length === 1 ? candidates[0].remote_client_id : null));
    }
    await db.runAsync(
      `UPDATE visites SET installation_id=?,api_remote_local_id=?,api_remote_client_id=?,api_remote_trame_id=?,api_source_remote_visit_id=?,modifie_le=datetime('now') WHERE id=?`,
      [installationId, remoteId, resolvedClientId, sourceId(ref?.trame?.id), sourceId(ref?.derniereVisite?.id), visiteId]
    );
    let importedMaterials = 0;
    const retainedEquipmentIds = new Set();

    for (const sourceMaterial of uniqueImportedMaterialRows(Array.isArray(ref?.materiels) ? ref.materiels : [])) {
      const material = { ...sourceMaterial, remoteLocalId: remoteId };
      const equipmentId = await ensureEquipmentFromCurrentListing(db, visit.site_id, installationId, material, retainedEquipmentIds);
      await db.runAsync(
        `INSERT INTO equipement_trames(equipement_id,trame_id,actif) VALUES(?,?,1)
         ON CONFLICT(equipement_id,trame_id) DO UPDATE SET actif=1,modifie_le=datetime('now')`,
        [equipmentId, visit.trame_id]
      );
      await linkEquipmentToVisit(db, visiteId, equipmentId, material);
      importedMaterials += 1;
    }
    // Le référentiel reçu est une photographie complète du patrimoine de ce
    // local. Retirer les anciens équipements importés désormais absents, sans
    // effacer les autres visites ni les saisies locales non encore expédiées.
    if (Array.isArray(ref?.materiels)) {
      await reconcileImportedEquipmentInventory(db, {
        installationId, remoteLocalId: remoteId,
        retainedEquipmentIds: [...retainedEquipmentIds], visitId: visiteId,
      });
    }

    // Les critères de préparation sont les dernières valeurs connues par critère.
    // Leur visiteSourceId reste une provenance : ICPE/VMC peuvent les utiliser
    // comme préremplissage, tandis que Pré-allumage garde ses contrôles à refaire.
    // Les remarques et l'état du matériel restent des références et ne deviennent
    // jamais automatiquement de nouvelles observations de la visite courante.
    await upsertProvenance(db, 'visite', visiteId, remoteId, buildReferenceDetails(ref, remoteId));

    result = {
      installationId,
      importedMaterials,
      remoteLocalId: remoteId,
      suggestedTrameId: mapRemoteTrameToLocal(ref?.trame),
      latestRemoteVisitId: sourceId(ref?.derniereVisite?.id),
      remoteClientId: resolvedClientId,
      remoteTrameId: sourceId(ref?.trame?.id),
    };
  });

  return result;
}
