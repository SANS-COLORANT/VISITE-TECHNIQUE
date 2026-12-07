/**
 * Photos habituelles du type (07/12/2026) : l'app apprend les photos prises
 * d'habitude sur les Missions du même type (plaque, vue d'ensemble,
 * compteur…) et les propose comme une liste à cocher pendant la visite.
 * Une photo prise avec ce nom coche la ligne. Jamais bloquant.
 *
 * Seul le nom de la photo compte. Les noms génériques (« Photo terrain »)
 * et les photos de fiche (type 'trame', déjà rappelées par la fiche) sont
 * ignorés. Les chiffres sont retirés du nom : « Compteur 2 » et « Compteur 1 »
 * sont la même photo habituelle.
 * Requêtes recevant `db` et fonctions pures (testées sous Node).
 */
import { estFrequent } from './missionApprentissage.js';

const MAX_MISSIONS = 40;
export const MAX_PHOTOS_HABITUELLES = 12;

/** Noms posés automatiquement par l'app : rien à apprendre. */
const GENERIQUES = new Set(['photo', 'photo terrain', 'photo galerie', 'photo de galerie', 'image', 'img']);

/** Clé d'une photo : sans accents, sans chiffres ni ponctuation, en minuscules. null si générique. */
export function clePhoto(label) {
  const cle = String(label || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/[0-9]+/g, ' ')
    .replace(/[^a-z]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
  if (!cle || GENERIQUES.has(cle) || /^(img|dsc|pxl|photo) ?$/.test(cle)) return null;
  return cle;
}

/** Nom propre à afficher : sans numéro final, espaces resserrés. */
export const nomPhoto = (label) => String(label || '').replace(/\s*(?:n°|#|no\.?)?\s*\d+\s*$/i, '').replace(/\s+/g, ' ').trim();

/**
 * Photos prises d'habitude sur les visites des Missions de ce type (cette
 * Mission comprise, sauf la visite en cours).
 * @returns { total, photos: [{ cle, label, fois, total }] } les plus fréquentes d'abord
 */
export async function queryPhotosHabituelles(db, { missionType, visitId = null } = {}) {
  const vide = { total: 0, photos: [] };
  if (!missionType) return vide;
  const missions = (await db.getAllAsync(
    'SELECT id FROM missions WHERE type=? ORDER BY COALESCE(updated_at,created_at) DESC LIMIT ?',
    [missionType, MAX_MISSIONS]
  )).map((r) => r.id);
  if (!missions.length) return vide;
  const pm = missions.map(() => '?').join(',');
  const rows = await db.getAllAsync(
    `SELECT visit_id, label FROM mission_photos
      WHERE mission_id IN (${pm}) AND visit_id IS NOT NULL AND visit_id<>? AND COALESCE(type,'')<>'trame'`,
    [...missions, visitId || '']
  );
  const visites = new Set(rows.map((r) => r.visit_id));
  if (!visites.size) return vide;
  const parCle = new Map();
  for (const r of rows) {
    const cle = clePhoto(r.label);
    if (!cle) continue;
    if (!parCle.has(cle)) parCle.set(cle, { visites: new Set(), noms: new Map() });
    const e = parCle.get(cle);
    e.visites.add(r.visit_id);
    const nom = nomPhoto(r.label) || r.label;
    e.noms.set(nom, (e.noms.get(nom) || 0) + 1);
  }
  const photos = [];
  for (const [cle, e] of parCle) {
    const fois = e.visites.size;
    if (!estFrequent(fois, visites.size)) continue;
    const label = [...e.noms].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    photos.push({ cle, label, fois, total: visites.size });
  }
  photos.sort((a, b) => b.fois - a.fois || a.label.localeCompare(b.label));
  return { total: visites.size, photos: photos.slice(0, MAX_PHOTOS_HABITUELLES) };
}

/** Clés des photos déjà prises sur cette visite. */
export async function queryClesPrisesVisite(db, visitId) {
  if (!visitId) return new Set();
  const rows = await db.getAllAsync('SELECT label FROM mission_photos WHERE visit_id=?', [visitId]);
  return new Set(rows.map((r) => clePhoto(r.label)).filter(Boolean));
}

/** Liste à cocher de la visite : [{ cle, label, fois, total, prise }], à prendre d'abord. */
export function listePhotosVisite(habituelles, prises) {
  return (habituelles?.photos || [])
    .map((p) => ({ ...p, prise: prises.has(p.cle) }))
    .sort((a, b) => Number(a.prise) - Number(b.prise));
}

/** Liste à cocher d'une visite, en une requête. */
export async function queryPhotosVisite(db, { missionType, visitId }) {
  const [habituelles, prises] = await Promise.all([
    queryPhotosHabituelles(db, { missionType, visitId }),
    queryClesPrisesVisite(db, visitId),
  ]);
  return listePhotosVisite(habituelles, prises);
}
