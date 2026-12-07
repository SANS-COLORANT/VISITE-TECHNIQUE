/**
 * « Souvent oublié » (07/12/2026) : l'app apprend des Missions passées du
 * même type ce qui manque d'habitude en fin de visite, et le rappelle dans la
 * liste « À vérifier » de la visite suivante. Jamais bloquant.
 *
 * Deux sources, rangées dans mission_visit_checks (aucune migration) :
 *   1. les oublis restés ouverts à la fin d'une visite (status 'open') ;
 *   2. une trace des champs de fiche vides à la fin de la visite
 *      (status 'trace', check_key 'champ_vide:<clé>', entity_type
 *      'form_entry'). Un champ vide en fin de visite puis rempli plus tard
 *      au bureau est un oubli du terrain.
 * Une ligne 'fin_visite' (status 'trace') marque chaque visite terminée,
 * pour compter les visites sans aucun oubli.
 *
 * Les traces ne sont lues que par ce module : « Reste à faire », la liste de
 * fin de visite et l'export Excel les ignorent.
 */
import { isEmptyValue, normalizeFormFields, visibleFields } from './missionFormEngine.js';

export const TRACE = 'trace';
export const CHAMP_VIDE = 'champ_vide:';
export const FIN_VISITE = 'fin_visite';
export const APPRIS_CHAMP = 'appris_champ:';

/** Seuils : au moins 2 visites, et au moins 30 % des visites comparables. */
export const SEUIL_FOIS = 2;
export const SEUIL_PART = 0.3;
const MAX_MISSIONS = 40;

const SANS_VALEUR = new Set(['section', 'calc', 'signature']);

const json = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};
const norm = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Champs visibles encore vides d'une fiche : [{ key, label, type, required }]. */
export function champsVides(fields, values = {}) {
  return visibleFields(fields || [], values || {})
    .filter((f) => !SANS_VALEUR.has(f.type) && isEmptyValue(values?.[f.key]))
    .map((f) => ({ key: f.key, label: f.label || f.key, type: f.type, required: !!f.required }));
}

/** Famille « À vérifier » d'un champ : photos pour une photo, valeurs sinon. */
export const familleChamp = (type) => (type === 'photo' ? 'photos' : 'valeurs');

export const estFrequent = (fois, total) => fois >= SEUIL_FOIS && total > 0 && fois / total >= SEUIL_PART;

/**
 * Fin de visite : trace des champs vides des fiches ouvertes sur cette visite.
 * Rejouable : les traces précédentes de la visite sont remplacées.
 */
export async function traceVisite(db, missionId, visitId) {
  await db.runAsync(`DELETE FROM mission_visit_checks WHERE visit_id=? AND status='${TRACE}'`, [visitId]);
  const insert = (checkKey, label, entityType, entityId, message) => db.runAsync(
    `INSERT OR IGNORE INTO mission_visit_checks(id,mission_id,visit_id,check_key,label,status,severity,entity_type,entity_id,message)
     VALUES(?,?,?,?,?,'${TRACE}','info',?,?,?)`,
    [newId('mvtrace'), missionId, visitId, checkKey, label, entityType, entityId, message]
  );
  await insert(FIN_VISITE, 'Fin de visite', null, null, null);
  const entries = await db.getAllAsync(
    `SELECT e.id,e.values_json,f.label AS form_label,f.fields_json FROM mission_form_entries e JOIN mission_forms f ON f.id=e.form_id
      WHERE e.mission_id=? AND e.visit_id=?`,
    [missionId, visitId]
  );
  let n = 0;
  for (const e of entries) {
    const fields = normalizeFormFields(json(e.fields_json, []));
    for (const champ of champsVides(fields, json(e.values_json, {}))) {
      await insert(`${CHAMP_VIDE}${champ.key}`, champ.label, 'form_entry', e.id, e.form_label);
      n += 1;
    }
  }
  return n;
}

/**
 * Ce qui a été souvent oublié sur les Missions du même type (sauf celle-ci).
 * @returns { total, oublis: Map(check_key → { fois, total }), champs: Map('trame|clé' → { fois, total, label, formLabel }) }
 */
export async function queryAppris(db, { missionId, missionType }) {
  const vide = { total: 0, oublis: new Map(), champs: new Map() };
  if (!missionType) return vide;
  const pairs = (await db.getAllAsync(
    'SELECT id FROM missions WHERE type=? AND id<>? ORDER BY COALESCE(updated_at,created_at) DESC LIMIT ?',
    [missionType, missionId || '', MAX_MISSIONS]
  )).map((r) => r.id);
  if (!pairs.length) return vide;
  const pm = pairs.map(() => '?').join(',');
  const visites = new Set((await db.getAllAsync(
    `SELECT DISTINCT visit_id FROM mission_visit_checks WHERE mission_id IN (${pm})`, pairs
  )).map((r) => r.visit_id));
  if (!visites.size) return vide;

  const oublis = new Map();
  for (const r of await db.getAllAsync(
    `SELECT check_key, MAX(label) AS label, COUNT(DISTINCT visit_id) AS fois FROM mission_visit_checks
      WHERE mission_id IN (${pm}) AND status='open' AND check_key NOT LIKE 'appris%' GROUP BY check_key`, pairs
  )) {
    const fois = Number(r.fois) || 0;
    if (estFrequent(fois, visites.size)) oublis.set(r.check_key, { fois, total: visites.size, label: r.label });
  }

  // Visites comparables par trame : celles qui ont une fiche de cette trame.
  const parTrame = new Map();
  for (const r of await db.getAllAsync(
    `SELECT DISTINCT e.visit_id, f.label AS form_label FROM mission_form_entries e JOIN mission_forms f ON f.id=e.form_id
      WHERE e.mission_id IN (${pm}) AND e.visit_id IS NOT NULL`, pairs
  )) {
    if (!visites.has(r.visit_id)) continue;
    const k = norm(r.form_label);
    if (!parTrame.has(k)) parTrame.set(k, new Set());
    parTrame.get(k).add(r.visit_id);
  }
  const champs = new Map();
  for (const r of await db.getAllAsync(
    `SELECT c.visit_id, c.check_key, c.label, e.values_json, f.label AS form_label
       FROM mission_visit_checks c JOIN mission_form_entries e ON e.id=c.entity_id JOIN mission_forms f ON f.id=e.form_id
      WHERE c.mission_id IN (${pm}) AND c.status='${TRACE}' AND c.check_key LIKE '${CHAMP_VIDE}%'`, pairs
  )) {
    const key = r.check_key.slice(CHAMP_VIDE.length);
    // Toujours vide aujourd'hui : sans doute sans objet, pas un oubli.
    if (isEmptyValue(json(r.values_json, {})?.[key])) continue;
    const k = `${norm(r.form_label)}|${key}`;
    if (!champs.has(k)) champs.set(k, { visites: new Set(), label: r.label, formLabel: r.form_label });
    champs.get(k).visites.add(r.visit_id);
  }
  for (const [k, v] of [...champs]) {
    const total = parTrame.get(k.split('|')[0])?.size || 0;
    const fois = v.visites.size;
    if (!estFrequent(fois, total)) champs.delete(k);
    else champs.set(k, { fois, total, label: v.label, formLabel: v.formLabel });
  }
  return { total: visites.size, oublis, champs };
}

/**
 * Applique l'appris à la liste d'une visite : marque les oublis habituels
 * (« souvent oublié ») et ajoute les champs souvent remplis après la visite,
 * encore vides sur les fiches de cette visite.
 * @param list liste de queryOublis (modifiée et renvoyée)
 * @param entries fiches de la visite [{ id, form_label, fields, values, target_label }]
 */
export function appliquerAppris(list, appris, entries = [], { obligatoiresDejaSignales = true } = {}) {
  if (!appris || (!appris.oublis.size && !appris.champs.size)) return list;
  for (const item of list) {
    const a = appris.oublis.get(item.check_key);
    if (!a) continue;
    item.souvent = a;
    item.message = [item.message, `souvent oublié : ${a.fois} visites sur ${a.total}`].filter(Boolean).join(' · ');
  }
  for (const e of entries) {
    for (const champ of champsVides(e.fields, e.values)) {
      if (champ.required && obligatoiresDejaSignales) continue;
      const a = appris.champs.get(`${norm(e.form_label)}|${champ.key}`);
      if (!a) continue;
      list.push({
        check_key: `${APPRIS_CHAMP}${champ.key}`,
        label: `Souvent rempli après la visite : « ${champ.label} »`,
        severity: 'info',
        entity_type: 'form_entry',
        entity_id: e.id,
        message: `${e.target_label || e.form_label} · ${a.fois} visites sur ${a.total} du même type`,
        famille: familleChamp(champ.type),
        regle: 'appris',
        souvent: a,
        site_id: e.site_id || null,
      });
    }
  }
  return list;
}
