/**
 * Chaufferie vivante : lectures et retouches. Aucune table nouvelle :
 * équipements, relations et mesures existants ; positions et valeurs affichées
 * sont des préférences d'affichage (uiPrefs), jamais exportées.
 */
import { getDb } from './db.js';
import { creerMissionSite, lierSiteMission } from './missionsDb.js';
import { getPrefSync, setPrefSync } from './uiPrefs.js';
import { plantPrefKey } from './missionPlant.js';

export async function chargerChaufferieVivante(missionId) {
  const db = await getDb();
  const [sites, equipment, relations, measures] = await Promise.all([
    db.getAllAsync(`SELECT s.id,s.name FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name`, [missionId]),
    db.getAllAsync(
      `SELECT e.id,e.site_id,e.location_id,e.type,e.brand,e.model,e.state,e.properties_json FROM mission_equipment e
       JOIN mission_site_links ml ON ml.site_id=e.site_id WHERE ml.mission_id=? ORDER BY e.created_at`, [missionId]),
    db.getAllAsync(`SELECT * FROM mission_equipment_relations WHERE mission_id=?`, [missionId]),
    db.getAllAsync(
      `SELECT m.id,m.equipment_id,m.type,m.value_number,m.value_text,m.unit,m.created_at,d.measured_at,d.anomaly_status
       FROM mission_measures m LEFT JOIN mission_measure_details d ON d.measure_id=m.id
       WHERE m.mission_id=? AND m.equipment_id IS NOT NULL ORDER BY m.created_at DESC LIMIT 600`, [missionId]).catch(() => []),
  ]);
  return { sites, equipment, relations, measures };
}

/** Préférences d'affichage : { positions: {id:{x,y}}, shown: {equipmentId:[keys]}, siteId } */
export function lireVueChaufferie(missionId) {
  try {
    const value = JSON.parse(getPrefSync(plantPrefKey(missionId), null) || '{}');
    return { positions: value.positions || {}, shown: value.shown || {}, siteId: value.siteId || null };
  } catch { return { positions: {}, shown: {}, siteId: null }; }
}

export function enregistrerVueChaufferie(missionId, view) {
  setPrefSync(plantPrefKey(missionId), JSON.stringify(view || {}));
}

/** Site où poser un nouvel équipement : celui affiché, sinon le premier, sinon « Chaufferie » créé. */
export async function siteChaufferie(missionId, preferred = null) {
  if (preferred) return preferred;
  const db = await getDb();
  const site = await db.getFirstAsync(`SELECT s.id FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name LIMIT 1`, [missionId]);
  if (site) return site.id;
  const id = await creerMissionSite({ name: 'Chaufferie' });
  await lierSiteMission(missionId, id);
  return id;
}

export async function supprimerLiaisonEquipements(relationId) {
  const db = await getDb();
  await db.runAsync(`DELETE FROM mission_equipment_relations WHERE id=?`, [relationId]);
}
