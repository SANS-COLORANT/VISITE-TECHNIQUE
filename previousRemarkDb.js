import { openAppDatabase } from './database/index.js';
import { createId } from './database/ids.js';
import { obtenirTrame } from './trameRegistry.js';
import {
  PREVIOUS_REMARK_TREATED_ORIGIN,
  isPreviousRemarkTreatment,
  supportsPreviousRemarkActions as supportsPreviousRemarkPolicy,
} from './previousRemarkPolicy.js';

export { PREVIOUS_REMARK_TREATED_ORIGIN, isPreviousRemarkTreatment };

const clean = (value) => String(value ?? '').trim();
const estFermee = (row) => ['Terminé', 'Annulé'].includes(clean(row?.intranet_etat_avancement));
const ligneeRemarque = (row) => row.reference_type === 'reserve_historique' && clean(row.reference_id)
  ? clean(row.reference_id) : row.id;

export function supportsPreviousRemarkActions(trameId) {
  try {
    return supportsPreviousRemarkPolicy(typeof trameId === 'object' ? trameId : obtenirTrame(trameId));
  } catch (_) {
    return false;
  }
}

async function lireVisiteCible(db, visiteId) {
  return db.getFirstAsync(`SELECT v.*,i.site_id AS installation_site_id,
    CASE WHEN EXISTS(SELECT 1 FROM provenances p WHERE p.entite_type='visite' AND p.entite_id=v.id
      AND p.origine='api_symfony' AND p.details_json LIKE '%"sourceType":"imported_latest_visit"%')
    THEN 1 ELSE 0 END AS api_is_historical
    FROM visites v LEFT JOIN installations i ON i.id=v.installation_id WHERE v.id=?`, [visiteId]);
}

async function lirePrecedentes(db, visiteId) {
  // Même périmètre que terrainVisitDb.listerAnomaliesPrecedentes : une seule
  // visite antérieure, du même local ET de la même définition de trame.
  // Une ressemblance de noms ou une autre version de trame ne prouve aucun lien.
  return db.getAllAsync(`SELECT r.*,v.date_visite AS date_source,v.trame_id AS trame_source
    FROM remarques r JOIN visites v ON v.id=r.visite_id JOIN visites current ON current.id=?
    WHERE current.installation_id IS NOT NULL AND v.site_id=current.site_id
      AND v.installation_id=current.installation_id AND v.trame_id=current.trame_id
      AND v.id=(SELECT old.id FROM visites old WHERE old.site_id=current.site_id
        AND old.installation_id=current.installation_id AND old.trame_id=current.trame_id
        AND (old.date_visite<current.date_visite OR (old.date_visite=current.date_visite AND old.rowid<current.rowid))
        ORDER BY old.date_visite DESC,old.rowid DESC LIMIT 1)
    ORDER BY r.criticite DESC,r.cree_le,r.id`, [visiteId]);
}

/** Historique en lecture seule, enrichi avec les actions déjà consignées. */
export async function listerRemarquesPrecedentesActionnables(visiteId) {
  const db = await openAppDatabase();
  const cible = await lireVisiteCible(db, visiteId);
  const precedentes = await lirePrecedentes(db, visiteId);
  const courantes = await db.getAllAsync(`SELECT id,reference_id,reference_type,origine,intranet_etat_avancement
    FROM remarques WHERE visite_id=? AND reference_type='reserve_historique' ORDER BY cree_le,id`, [visiteId]);
  const parLignee = new Map();
  for (const row of courantes) {
    const key = clean(row.reference_id);
    const copies = parLignee.get(key) || [];
    copies.push(row);
    parLignee.set(key, copies);
  }
  const referencesCache = new Map();
  return Promise.all(precedentes.map(async (row) => {
    const copies = parLignee.get(ligneeRemarque(row)) || [];
    const traitement = copies.find(isPreviousRemarkTreatment);
    const reprise = traitement || copies[0];
    let displayReference = row.reference_libelle || row.poste || 'Réserve';
    let indisponible = null;
    try {
      const references = await verifierLigneeEtEquipement(db, cible, row, ligneeRemarque(row), referencesCache);
      displayReference = references.referenceLibelle;
      if (copies.length > 1) indisponible = 'Plusieurs reprises de cette remarque existent dans la visite. Vérifie-les avant de poursuivre.';
    } catch (error) {
      indisponible = error?.message || 'Le lien de cette remarque doit être vérifié avant sa reprise.';
    }
    return { ...row, reprise_id: reprise?.id || null, traitement_id: traitement?.id || null,
      reprise_statut: reprise?.intranet_etat_avancement || null, reprise_ambigue: copies.length > 1,
      display_reference_libelle: displayReference, reprise_indisponible: indisponible };
  }));
}

function referenceMaterielleSource(row) {
  if (row?.reference_type === 'equipement' && clean(row.reference_id)) return { equipmentId: clean(row.reference_id) };
  const key = clean(row?.controle_key || (row?.reference_type === 'controle' ? row.reference_id : ''));
  const parts = key.split('||');
  if (parts[0] !== 'remar' || parts.length < 6) return {};
  const field = clean(parts.slice(5).join('||'));
  if (parts[1] === 'equipement') return { equipmentId: clean(parts[2]), field };
  if (parts[1] === 'item') return { itemId: clean(parts[2]), field };
  return {};
}

function lireReferenceEnCache(db, cache, key, sql, params) {
  if (!cache.has(key)) cache.set(key, db.getFirstAsync(sql, params));
  return cache.get(key);
}

async function verifierLigneeEtEquipement(db, cible, source, lignee, cache = new Map()) {
  if (!cible?.installation_id || cible.installation_site_id !== cible.site_id) {
    throw new Error('Rattache cette visite à son local avant de reprendre une remarque.');
  }
  const origine = await lireReferenceEnCache(db, cache, `remarque:${lignee}`, `SELECT r.*,v.installation_id,v.site_id FROM remarques r
    JOIN visites v ON v.id=r.visite_id WHERE r.id=?`, [lignee]);
  if (origine && (origine.installation_id !== cible.installation_id || origine.site_id !== cible.site_id)) {
    throw new Error('La remarque d’origine appartient à un autre local. Aucune reprise effectuée.');
  }
  const references = [referenceMaterielleSource(source), referenceMaterielleSource(origine)];
  const equipmentIds = new Set(references.map((ref) => ref.equipmentId).filter(Boolean));
  const itemIds = [...new Set(references.map((ref) => ref.itemId).filter(Boolean))];
  const items = [];
  for (const id of itemIds) {
    const item = await lireReferenceEnCache(db, cache, `item:${id}`, 'SELECT * FROM remar_items WHERE id=?', [id]);
    if (!item) throw new Error('L’élément d’origine de cette remarque est introuvable. Vérifie son rattachement avant la reprise.');
    if (item.installation_id !== cible.installation_id) {
      throw new Error('L’élément de cette remarque appartient à un autre local. Aucune reprise effectuée.');
    }
    if (item?.parent_equipement_id) equipmentIds.add(item.parent_equipement_id);
    if (item?.parent_reseau_id) {
      const network = await lireReferenceEnCache(db, cache, `reseau:${item.parent_reseau_id}`, 'SELECT installation_id FROM reseaux_site WHERE id=?', [item.parent_reseau_id]);
      if (!network || network.installation_id !== cible.installation_id) {
        throw new Error('Le réseau parent de cette remarque appartient à un autre local. Aucune reprise effectuée.');
      }
    }
    if (item) items.push(item);
  }
  const equipments = new Map();
  for (const id of equipmentIds) {
    const equipment = await lireReferenceEnCache(db, cache, `equipement:${id}`, 'SELECT installation_id,designation FROM equipements WHERE id=?', [id]);
    if (!equipment) throw new Error('L’équipement d’origine de cette remarque est introuvable. Vérifie son rattachement avant la reprise.');
    if (equipment.installation_id !== cible.installation_id) {
      throw new Error('L’équipement de cette remarque appartient à un autre local. Aucune reprise effectuée.');
    }
    if (equipment) equipments.set(id, equipment);
  }
  let referenceLibelle = source.reference_libelle ?? '';
  // Les anciennes réserves d'un filtre/enfant peuvent n'avoir que « item »
  // comme libellé. Enrichir uniquement la nouvelle copie depuis les UUID
  // exacts, sans réécrire un libellé historique déjà renseigné.
  if (!clean(referenceLibelle) || ['item', 'equipement', 'Élément technique'].includes(clean(referenceLibelle))) {
    const item = items[0];
    const equipment = equipments.get(item?.parent_equipement_id || references.find((ref) => ref.equipmentId)?.equipmentId);
    referenceLibelle = [clean(equipment?.designation), clean(item?.nom), references.find((ref) => ref.field)?.field]
      .filter(Boolean).join(' · ') || referenceLibelle;
  }
  // Pas de correspondance par numéro ou nom de caisson. Le nouveau constat
  // conserve le libellé historique, sans prendre la clé d’un contrôle du jour.
  return { equipmentIds: [...equipmentIds], itemIds, referenceLibelle: referenceLibelle || source.poste || 'Réserve reprise' };
}

function dateLisible(value) {
  const text = clean(value);
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:\b|T)/.exec(text);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : text;
}

function texteTraitement(source, courante, referenceLibelle) {
  const date = dateLisible(source.intranet_date_reserve || source.date_source);
  const contexte = clean(referenceLibelle || source.reference_libelle || source.poste);
  const titre = `Remarque${date ? ` du ${date}` : ' précédente'}${contexte ? ` — ${contexte}` : ''} traitée.`;
  const constatSource = String(source.prestation ?? '');
  const constatCourant = courante ? String(courante.prestation ?? '') : constatSource;
  if (courante && constatCourant !== constatSource) {
    return `${titre}\n\nRemarque précédente :\n${constatSource}\n\nConstat de la visite en cours :\n${constatCourant}`;
  }
  return `${titre}\n\n${constatCourant}`;
}

/**
 * Action volontaire sur une remarque affichée dans l'historique immédiat.
 * La transaction rend les doubles appuis idempotents. Ni le constat source,
 * ni les photos, ni un avis ou une conclusion de visite ne sont modifiés.
 */
export async function reprendreRemarquePrecedente(visiteId, sourceRemarqueId, { action = 'reprendre' } = {}) {
  if (!['reprendre', 'traitee'].includes(action)) throw new Error('Action sur la remarque inconnue.');
  const db = await openAppDatabase();
  let resultat;
  await db.withTransactionAsync(async () => {
    const cible = await lireVisiteCible(db, visiteId);
    if (!cible || !supportsPreviousRemarkActions(cible.trame_id)) {
      throw new Error('La reprise directe est disponible pour Pré-allumage, VMC et CTA/REMAR.');
    }
    if (!cible.installation_id || cible.installation_site_id !== cible.site_id) {
      throw new Error('Rattache cette visite à son local avant de reprendre une remarque.');
    }
    if (cible.api_is_historical) throw new Error('Une visite historique Intranet reste en lecture seule.');
    const source = (await lirePrecedentes(db, visiteId)).find((row) => row.id === sourceRemarqueId);
    if (!source) {
      throw new Error('Cette remarque ne provient pas de la dernière visite du même local et de la même trame. Recharge l’historique.');
    }
    if (action === 'reprendre' && estFermee(source)) {
      throw new Error('Cette remarque est déjà terminée ou annulée. Utilise « Consigner le traitement ».');
    }
    const lignee = ligneeRemarque(source);
    const references = await verifierLigneeEtEquipement(db, cible, source, lignee);
    const existantes = await db.getAllAsync(`SELECT * FROM remarques
      WHERE visite_id=? AND reference_type='reserve_historique' AND reference_id=? ORDER BY cree_le,id`, [visiteId, lignee]);
    if (existantes.length > 1) {
      throw new Error('Plusieurs reprises de cette remarque existent dans la visite. Vérifie-les avant de consigner son traitement.');
    }
    const courante = existantes[0] || null;
    if (courante && (action === 'reprendre' || isPreviousRemarkTreatment(courante))) {
      resultat = { remarqueId: courante.id, action: isPreviousRemarkTreatment(courante) ? 'traitee' : action,
        alreadyExists: true, convertedExisting: false, statut: courante.intranet_etat_avancement || null };
      return;
    }

    const id = courante?.id || createId();
    const traitement = action === 'traitee';
    if (courante) {
      // Une seule occurrence par lignée dans cette visite : conserver son ID,
      // ses photos et tout texte déjà saisi. Le coût/délai avant clôture est
      // archivé en provenance, sans rester compté comme travaux à prévoir.
      await db.runAsync(`UPDATE remarques SET poste='Remarque particulière',prestation=?,origine=?,
        criticite=0,criticite_defaut=0,criticite_modifiee=0,intranet_etat_avancement='Terminé',
        delai=NULL,estimatif=NULL,intranet_delai=NULL WHERE id=? AND visite_id=?`,
      [texteTraitement(source, courante, references.referenceLibelle), PREVIOUS_REMARK_TREATED_ORIGIN, id, visiteId]);
    } else {
      await db.runAsync(`INSERT INTO remarques(
        id,visite_id,controle_key,poste,prestation,delai,estimatif,origine,
        reference_onglet,reference_type,reference_id,reference_libelle,
        criticite,criticite_defaut,criticite_modifiee,intranet_date_reserve,intranet_delai,intranet_etat_avancement,perimetre
      ) VALUES(?,?,NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
        id, visiteId, traitement ? 'Remarque particulière' : source.poste ?? null,
        traitement ? texteTraitement(source, null, references.referenceLibelle) : source.prestation ?? null,
        traitement ? null : source.delai ?? null, traitement ? null : source.estimatif ?? null,
        traitement ? PREVIOUS_REMARK_TREATED_ORIGIN : `Reprise historique${clean(source.origine) ? ` · ${source.origine}` : ''}`,
        source.reference_onglet ?? null, 'reserve_historique', lignee,
        references.referenceLibelle,
        traitement ? 0 : source.criticite ?? 2, traitement ? 0 : source.criticite_defaut ?? source.criticite ?? 2,
        traitement ? 0 : source.criticite_modifiee ?? 0, source.intranet_date_reserve || source.date_source || null,
        traitement ? null : source.intranet_delai ?? null, traitement ? 'Terminé' : source.intranet_etat_avancement ?? null,
        source.perimetre ?? null,
      ]);
    }
    // Un retrait antérieur interdit la reprise automatique. Ce geste explicite
    // peut annuler ce retrait pour cette lignée validée ; garder sa trace brute
    // avant de lever le verrou, sans toucher les autres locaux ou réserves.
    const retraitsAnnules = traitement ? [] : await db.getAllAsync(`SELECT * FROM provenances
      WHERE entite_type='reserve_lignee' AND entite_id=? AND origine='retrait_visite' ORDER BY importe_le,id`, [lignee]);
    if (retraitsAnnules.length) await db.runAsync(`DELETE FROM provenances
      WHERE entite_type='reserve_lignee' AND entite_id=? AND origine='retrait_visite'`, [lignee]);
    await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json,importe_le)
      VALUES(?,'remarque',?,'reprise_remarque_precedente',?,?,?)`, [createId(), id, source.id, JSON.stringify({
      action, sourceVisiteId: source.visite_id, sourceTrameId: source.trame_source, sourceRemarqueId: source.id,
      sourceDate: source.date_source, installationId: cible.installation_id, ligneeId: lignee,
      equipmentIds: references.equipmentIds, itemIds: references.itemIds,
      source, couranteAvantTraitement: courante, retraitsAnnules,
    }), new Date().toISOString()]);
    await db.runAsync("UPDATE visites SET modifie_le=datetime('now') WHERE id=?", [visiteId]);
    resultat = { remarqueId: id, action, alreadyExists: false, convertedExisting: Boolean(courante),
      statut: traitement ? 'Terminé' : source.intranet_etat_avancement || null };
  });
  return resultat;
}
