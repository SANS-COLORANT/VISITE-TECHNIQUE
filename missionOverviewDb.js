/**
 * Données de la vue d'ensemble Missions et retouches faites depuis la vue.
 * Tout est local (SQLite) ; les positions posées à la main sont des préférences
 * d'affichage (uiPrefs), jamais des données métier exportées.
 */
import { getDb } from './db.js';
import { listerStructureMission } from './missionStructureDb.js';
import { getMission } from './missionsDb.js';
import { getPrefSync, setPrefSync } from './uiPrefs.js';
import { overviewPrefKey, parseOverrides } from './missionOverviewLayout.js';

export async function chargerVueEnsembleMission(missionId) {
  const db = await getDb();
  const [mission, structure, points] = await Promise.all([
    getMission(missionId),
    listerStructureMission(missionId),
    db.getAllAsync(
      `SELECT id,site_id,location_id,equipment_id,type,status,priority FROM mission_points WHERE mission_id=? AND status NOT IN ('closed','no_follow_up','cancelled')`,
      [missionId]
    ).catch(() => []),
  ]);
  return { mission, ...structure, points };
}

export function lirePositionsVue(missionId) {
  return parseOverrides(getPrefSync(overviewPrefKey(missionId), null));
}

export function enregistrerPositionsVue(missionId, overrides) {
  setPrefSync(overviewPrefKey(missionId), JSON.stringify(overrides || {}));
}

export async function renommerSiteMission(siteId, name) {
  const value = String(name || '').trim();
  if (!value) throw new Error('Nom du site requis.');
  const db = await getDb();
  await db.runAsync(`UPDATE mission_sites SET name=?,updated_at=datetime('now') WHERE id=?`, [value, siteId]);
}

/** Ce qui est rattaché à un objet : affiché avant toute suppression. */
export async function compterLiensObjet(equipmentId) {
  const db = await getDb();
  const one = (sql) => db.getFirstAsync(sql, [equipmentId]).then((r) => Number(r?.n || 0)).catch(() => 0);
  const [points, measures, photos, components] = await Promise.all([
    one(`SELECT COUNT(*) n FROM mission_points WHERE equipment_id=?`),
    one(`SELECT COUNT(*) n FROM mission_measures WHERE equipment_id=?`),
    one(`SELECT COUNT(*) n FROM mission_photos WHERE equipment_id=?`),
    one(`SELECT COUNT(*) n FROM mission_components WHERE equipment_id=?`),
  ]);
  return { points, measures, photos, components, total: points + measures + photos + components };
}

/** Supprime un objet seulement s'il n'est relié à rien : les preuves de terrain ne disparaissent jamais par erreur. */
export async function supprimerObjetSansLien(equipmentId) {
  const links = await compterLiensObjet(equipmentId);
  if (links.total) throw new Error(`Cet objet porte ${links.points} point(s), ${links.measures} mesure(s), ${links.photos} photo(s) et ${links.components} composant(s). Change plutôt son état.`);
  const db = await getDb();
  await db.runAsync(`DELETE FROM mission_equipment WHERE id=?`, [equipmentId]);
}
