/**
 * Météo du dossier : lectures seules sur les tables de la Mission, plus les
 * préférences d'affichage (indicateurs, ordre, objectifs) dans uiPrefs.
 */
import { getDb } from './db.js';
import { getPrefSync, setPrefSync } from './uiPrefs.js';
import { normalizeWeatherPrefs, weatherPrefKey } from './missionWeather.js';

/** Requêtes partagées avec le compte rendu (missionReportDb). */
export const WEATHER_EXTRA_SQL = Object.freeze({
  phases: `SELECT id,label,status,sort_order,start_date,end_date FROM mission_phases WHERE mission_id=? ORDER BY sort_order,id`,
  // « Avancement estimé (%) » des trames : une valeur par visite (moyenne des sites).
  progressValues: `SELECT visit_id,AVG(value_number) AS value_number,MAX(created_at) AS created_at FROM mission_template_values
    WHERE mission_id=? AND value_number IS NOT NULL AND (field_code='progression' OR field_code LIKE '%.progression') GROUP BY visit_id`,
  milestones: `SELECT id,kind,label,due_date,target_open,done_at FROM mission_milestones WHERE mission_id=? ORDER BY due_date`,
});

export async function chargerMeteo(missionId) {
  const db = await getDb();
  const all = (sql) => db.getAllAsync(sql, [missionId]).catch(() => []);
  const [mission, phases, visits, points, actions, measures, progressValues, expectedDocuments, milestones] = await Promise.all([
    db.getFirstAsync(`SELECT id,label,reference,type,status FROM missions WHERE id=?`, [missionId]),
    all(WEATHER_EXTRA_SQL.phases),
    all(`SELECT v.id,v.visit_type,v.visit_date,v.status,v.started_at,v.created_at,s.name AS site_name FROM mission_visits v LEFT JOIN mission_sites s ON s.id=v.site_id WHERE v.mission_id=?`),
    all(`SELECT p.id,p.type,p.label,p.status,p.priority,p.due_date,p.closed_at,p.verified_at,p.updated_at,a.company AS responsible_company,a.name AS responsible_name
      FROM mission_points p LEFT JOIN mission_actors a ON a.id=p.responsible_actor_id WHERE p.mission_id=?`),
    all(`SELECT x.id,x.source_point_id,x.label,x.status,x.priority,x.due_date,a.company AS responsible_company,a.name AS responsible_name
      FROM mission_actions x LEFT JOIN mission_actors a ON a.id=x.responsible_actor_id WHERE x.mission_id=?`),
    all(`SELECT m.id,m.type,m.value_number,m.value_text,m.unit,m.equipment_id,m.point_id,m.site_id,m.created_at,d.measured_at,d.anomaly_status,e.type AS equipment_type
      FROM mission_measures m LEFT JOIN mission_measure_details d ON d.measure_id=m.id LEFT JOIN mission_equipment e ON e.id=m.equipment_id WHERE m.mission_id=?`),
    all(WEATHER_EXTRA_SQL.progressValues),
    all(`SELECT id,label,status,due_date FROM mission_expected_documents WHERE mission_id=?`),
    all(WEATHER_EXTRA_SQL.milestones),
  ]);
  return { mission: mission || {}, phases, visits, points, actions, measures, progressValues, expectedDocuments, milestones };
}

export function lirePrefsMeteo(missionId) {
  return normalizeWeatherPrefs(getPrefSync(weatherPrefKey(missionId), null));
}

export function enregistrerPrefsMeteo(missionId, prefs) {
  setPrefSync(weatherPrefKey(missionId), JSON.stringify(normalizeWeatherPrefs(prefs)));
}
