/**
 * Enrichissements par réseau et par visite, schéma SQLite existant.
 * Aucune écriture lors de l'ouverture du formulaire.
 */
import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { NETWORK_POINTS_KEY, NETWORK_SCHEDULE_KEY, parseNetworkPoints, parseWeeklySchedule } from './networkProgramming.js';
const ALLOWED = new Set([NETWORK_POINTS_KEY, NETWORK_SCHEDULE_KEY]);
function readDraft(kind, source) {
  let raw;
  try { raw = JSON.parse(source); }
  catch { throw new Error('Programme de réseau endommagé : JSON illisible. Les données existantes sont conservées.'); }
  if (kind === 'points') {
    if (!Array.isArray(raw)) throw new Error('Courbe de réseau endommagée : liste de points absente.');
    return parseNetworkPoints(raw);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Programme de réseau endommagé : objet absent.');
  return parseWeeklySchedule(raw);
}
export async function getNetworkProgramming(reseauId) {
  const db = await getDb();
  const rows = await db.getAllAsync(
    'SELECT cle,valeur FROM attributs_libres WHERE entite_type=? AND entite_id=? AND cle IN (?,?)',
    ['reseau',reseauId,NETWORK_POINTS_KEY,NETWORK_SCHEDULE_KEY]);
  const map = new Map(rows.map(row=>[row.cle,row.valeur]));
  return {
    points: map.has(NETWORK_POINTS_KEY) ? readDraft('points', map.get(NETWORK_POINTS_KEY)) : [],
    schedule: map.has(NETWORK_SCHEDULE_KEY) ? readDraft('schedule', map.get(NETWORK_SCHEDULE_KEY)) : parseWeeklySchedule(null),
    hasPoints: map.has(NETWORK_POINTS_KEY),
    hasSchedule: map.has(NETWORK_SCHEDULE_KEY),
  };
}
export async function saveNetworkProgrammingDraft(reseauId, kind, raw) {
  const key = kind === 'points' ? NETWORK_POINTS_KEY :
    kind === 'schedule' ? NETWORK_SCHEDULE_KEY : null;
  if (!ALLOWED.has(key)) throw new Error('Type de programme de réseau inconnu.');
  const db = await getDb();
  const exists = await db.getFirstAsync('SELECT id FROM reseaux WHERE id=?', [reseauId]);
  if (!exists?.id) throw new Error('Réseau supprimé ou introuvable.');
  const source = typeof raw === 'string' ? raw : JSON.stringify(raw);
  let parsed;
  try { parsed = JSON.parse(source); } catch { throw new Error('Brouillon de régulation JSON invalide.'); }
  if (kind === 'points' && !Array.isArray(parsed)) throw new Error('Les points doivent être une liste.');
  if (kind === 'schedule' && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)))
    throw new Error('Le programme doit être un objet.');
  // A deliberately cleared curve is different from one never edited: deleting
  // the attribute would resurrect the legacy points at the next opening. An
  // empty schedule also retains the user's "same times every day" selection.
  await db.runAsync(
    "INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur,type_valeur) VALUES(?,'reseau',?,?,?,'json') ON CONFLICT(entite_type,entite_id,cle) DO UPDATE SET valeur=excluded.valeur,modifie_le=datetime('now')",
    [createId(),reseauId,key,source]);
}
export async function readNetworkProgrammingForVisit(db, visiteId) {
  const sql = "SELECT r.id AS reseau_id,a.cle,a.valeur FROM reseaux r " +
    "JOIN attributs_libres a ON a.entite_type='reseau' AND a.entite_id=r.id " +
    "WHERE r.visite_id=? AND a.cle IN (?,?)";
  const rows = await db.getAllAsync(sql,[visiteId,NETWORK_POINTS_KEY,NETWORK_SCHEDULE_KEY]);
  const result = new Map();
  for (const row of rows) {
    const entry = result.get(row.reseau_id) || {};
    if (row.cle === NETWORK_POINTS_KEY) {
      entry.points = readDraft('points', row.valeur);
    } else if (row.cle === NETWORK_SCHEDULE_KEY) {
      entry.schedule = readDraft('schedule', row.valeur);
    }
    result.set(row.reseau_id, entry);
  }
  return result;
}
export async function copyNetworkProgramming(db, oldNetworkId, newNetworkId) {
  if (!oldNetworkId || !newNetworkId || oldNetworkId === newNetworkId) return 0;
  const rows = await db.getAllAsync(
    'SELECT cle,valeur FROM attributs_libres WHERE entite_type=? AND entite_id=? AND cle IN (?,?)',
    ['reseau',oldNetworkId,NETWORK_POINTS_KEY,NETWORK_SCHEDULE_KEY]);
  let count=0;
  for(const row of rows) {
    if (!ALLOWED.has(row.cle)) continue;
    const result = await db.runAsync(
      "INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur,type_valeur) VALUES(?,'reseau',?,?,?,'json') ON CONFLICT(entite_type,entite_id,cle) DO NOTHING",
      [createId(),newNetworkId,row.cle,String(row.valeur || '')]);
    count+=Number(result?.changes || 0);
  }
  return count;
}
