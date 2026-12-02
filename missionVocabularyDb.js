/**
 * Lecture / écriture du vocabulaire Missions (migration 054).
 * Écriture immédiate en SQLite, hors ligne ; aucune donnée Intranet.
 */
import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { RECIPE_VOCABULARY, resolveVocabulary } from './missionVocabulary.js';

export async function lireVocabulaireMission(missionId = null) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT * FROM mission_vocabulary WHERE scope='global' OR (scope='mission' AND mission_id=?) ORDER BY scope,sort_order,label COLLATE NOCASE`,
    [missionId]
  ).catch(() => []);
}

/** Liste résolue d'un genre pour une Mission (types de la recette compris). */
export async function vocabulaireMission({ missionId = null, missionType = null, kind, builtins = [], includeHidden = false } = {}) {
  const rows = await lireVocabulaireMission(missionId);
  const recipe = RECIPE_VOCABULARY[missionType]?.[kind] || [];
  return resolveVocabulary({ kind, builtins, recipe, rows, missionId, includeHidden });
}

/**
 * Crée ou met à jour une entrée (même scope, Mission, genre et key).
 * Sert aussi à renommer, recolorer ou masquer une valeur intégrée.
 */
export async function enregistrerVocabulaire({ scope = 'mission', missionId = null, kind, key, label, icon = null, color = null, archived = false, sortOrder = 0 } = {}) {
  if (!kind || !key || !String(label || '').trim()) throw new Error('Libellé requis.');
  if (scope === 'mission' && !missionId) throw new Error('Mission requise.');
  const db = await getDb();
  const mission = scope === 'mission' ? missionId : null;
  const existing = await db.getFirstAsync(
    `SELECT id FROM mission_vocabulary WHERE scope=? AND COALESCE(mission_id,'')=COALESCE(?,'') AND kind=? AND key=?`,
    [scope, mission, kind, key]
  );
  if (existing) {
    await db.runAsync(
      `UPDATE mission_vocabulary SET label=?,icon=?,color=?,archived=?,sort_order=?,updated_at=datetime('now') WHERE id=?`,
      [String(label).trim(), icon, color, archived ? 1 : 0, Number(sortOrder) || 0, existing.id]
    );
    return existing.id;
  }
  const id = createId('mvoc');
  await db.runAsync(
    `INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label,icon,color,archived,sort_order) VALUES(?,?,?,?,?,?,?,?,?,?)`,
    [id, scope, mission, kind, key, String(label).trim(), icon, color, archived ? 1 : 0, Number(sortOrder) || 0]
  );
  return id;
}

/** Retire un réglage (la valeur reprend son libellé intégré, ou disparaît si elle était créée). */
export async function oublierVocabulaire(rowId) {
  if (!rowId) return;
  const db = await getDb();
  await db.runAsync(`DELETE FROM mission_vocabulary WHERE id=?`, [rowId]);
}

/** Nombre d'éléments qui portent une valeur : affiché avant de masquer. */
export async function compterUsageVocabulaire({ missionId, kind, key } = {}) {
  const db = await getDb();
  if (kind === 'location_kind') {
    const row = await db.getFirstAsync(
      `SELECT COUNT(*) n FROM mission_locations l JOIN mission_site_links ml ON ml.site_id=l.site_id WHERE ml.mission_id=? AND l.kind=?`, [missionId, key]);
    return Number(row?.n || 0);
  }
  const column = kind === 'object_state' ? 'state' : 'type';
  const row = await db.getFirstAsync(
    `SELECT COUNT(*) n FROM mission_equipment e JOIN mission_site_links ml ON ml.site_id=e.site_id WHERE ml.mission_id=? AND e.${column}=?`, [missionId, key]);
  return Number(row?.n || 0);
}
