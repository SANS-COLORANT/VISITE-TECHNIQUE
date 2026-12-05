/**
 * Plan à épingles : lectures et retouches sur les tables existantes
 * (mission_plan_annotations, mission_geometries, mission_points, mission_photos).
 * Aucune migration ; les réserves posées ici sont les mêmes que partout ailleurs.
 */
import { getDb } from './db.js';
import { ajouterAnnotationPlan, creerReserveDepuisAnnotationPlan, listerAnnotationsPlan, listerPlansMission } from './missionPlanDb.js';
import { rendrePagePdfLocale } from './missionNativeTools.js';
import { clampXY } from './missionPinBoard.js';

export { listerPlansMission };

export async function chargerEpinglesPlan(missionId, documentId) {
  const db = await getDb();
  const [annotations, points, photos] = await Promise.all([
    listerAnnotationsPlan(documentId, 1),
    db.getAllAsync(
      `SELECT p.*,a.company AS responsible_company,a.name AS responsible_name FROM mission_points p
       LEFT JOIN mission_actors a ON a.id=p.responsible_actor_id WHERE p.mission_id=?`, [missionId]),
    db.getAllAsync(`SELECT id,point_id,phase_role,file_uri,thumbnail_uri,preview_uri,created_at FROM mission_photos WHERE mission_id=? AND point_id IS NOT NULL ORDER BY created_at`, [missionId]).catch(() => []),
  ]);
  return { annotations, points, photos };
}

/** Image affichable du plan : PDF rendu en image (page 1), image telle quelle. */
export async function apercuPlan(doc) {
  if (!doc) return null;
  if (String(doc.type).includes('pdf') || String(doc.name || '').toLowerCase().endsWith('.pdf')) {
    const render = await rendrePagePdfLocale(doc.file_uri, 0, 1600);
    return { uri: render.uri, width: render.width, height: render.height };
  }
  return { uri: doc.file_uri, width: null, height: null };
}

/** Pose une réserve à l'endroit touché : annotation ponctuelle + point + action, reliés. */
export async function poserReserveSurPlan({ missionId, documentId, x, y, label, responsible = null, priority = null }) {
  const pos = clampXY(x, y);
  const annotationId = await ajouterAnnotationPlan({ missionId, documentId, pageNumber: 1, annotationType: 'point', geometry: { type: 'point', points: [pos] }, text: label });
  return creerReserveDepuisAnnotationPlan({ annotationId, label, responsibleLabel: responsible, priority });
}

/** Déplace une épingle : annotation et géométrie restent alignées. */
export async function deplacerEpingle(annotationId, x, y) {
  const pos = clampXY(x, y);
  const db = await getDb();
  const row = await db.getFirstAsync(`SELECT geometry_id FROM mission_plan_annotations WHERE id=?`, [annotationId]);
  await db.runAsync(`UPDATE mission_plan_annotations SET geometry_json=?,updated_at=datetime('now') WHERE id=?`, [JSON.stringify({ type: 'point', points: [pos] }), annotationId]);
  if (row?.geometry_id) {
    await db.runAsync(`UPDATE mission_geometries SET geojson=?,updated_at=datetime('now') WHERE id=?`, [JSON.stringify({ type: 'Point', coordinates: [pos.x, pos.y] }), row.geometry_id]);
  }
}

export async function historiquePoint(pointId) {
  const db = await getDb();
  return db.getAllAsync(`SELECT status_before,status_after,comment,created_at FROM mission_point_history WHERE point_id=? ORDER BY created_at DESC LIMIT 12`, [pointId]).catch(() => []);
}
