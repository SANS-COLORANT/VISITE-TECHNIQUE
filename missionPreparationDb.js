/**
 * Préparer la visite — branchement sur la base locale.
 * Calcul : missionPreparation.js (testé sous Node).
 */
import { getDb } from './db.js';
import { queryPreparationVisite } from './missionPreparation.js';

export const lirePreparationVisite = async (missionId, siteId = null) => queryPreparationVisite(await getDb(), { missionId, siteId });

/** Sites de la Mission, celui de la dernière visite d'abord. */
export async function listerSitesPreparation(missionId) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT s.id,s.name,(SELECT MAX(COALESCE(v.completed_at,v.started_at,v.visit_date,v.created_at)) FROM mission_visits v WHERE v.mission_id=? AND v.site_id=s.id) AS vu
       FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=?
      ORDER BY vu IS NULL, vu DESC, s.name COLLATE NOCASE`,
    [missionId, missionId]
  );
}
