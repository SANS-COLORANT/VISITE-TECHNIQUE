/**
 * Exports de fin de visite (lot 3) : lecture des données propres, fichiers
 * CSV, photos renommées, compte rendu PDF de la visite, texte à partager.
 * Le modèle (colonnes, noms, HTML) est pur : missionCleanData.js et
 * missionVisitReport.js.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as ImageManipulator from 'expo-image-manipulator';
import { Share } from 'react-native';
import { zip } from 'react-native-zip-archive';
import { getDb } from './db.js';
import { buildCleanTables, fileSlug, toCsv, visitSummaryText } from './missionCleanData.js';
import { buildVisitReportHtml } from './missionVisitReport.js';
import { missionDate } from './missionLabels.js';

const EXPORT_DIR = `${FileSystem.documentDirectory}metra-missions/exports/`;
const native = (uri) => String(uri).replace(/^file:\/\//, '');

async function ensureDir(dir) {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
}

function stamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}h${pad(d.getMinutes())}`;
}

async function tempDir(prefix) {
  const dir = `${FileSystem.cacheDirectory}${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}/`;
  await ensureDir(dir);
  return dir;
}

/** Données jointes (site, local, entreprise, équipement) pour les tables propres. */
export async function chargerDonneesPropres(missionId) {
  const db = await getDb();
  const all = (sql) => db.getAllAsync(sql, [missionId]);
  const [mission, visits, points, actions, measures, photos, values] = await Promise.all([
    db.getFirstAsync('SELECT id,label,reference,type FROM missions WHERE id=?', [missionId]),
    all(`SELECT v.*,s.name AS site_name FROM mission_visits v LEFT JOIN mission_sites s ON s.id=v.site_id
      WHERE v.mission_id=? ORDER BY COALESCE(v.visit_date,v.created_at)`),
    all(`SELECT p.*,s.name AS site_name,l.label AS location_label,a.company AS responsible_company,a.name AS responsible_name
      FROM mission_points p LEFT JOIN mission_sites s ON s.id=p.site_id LEFT JOIN mission_locations l ON l.id=p.location_id
      LEFT JOIN mission_actors a ON a.id=p.responsible_actor_id WHERE p.mission_id=? ORDER BY p.created_at`),
    all(`SELECT x.*,s.name AS site_name,a.company AS responsible_company,a.name AS responsible_name
      FROM mission_actions x LEFT JOIN mission_sites s ON s.id=x.site_id LEFT JOIN mission_actors a ON a.id=x.responsible_actor_id
      WHERE x.mission_id=? ORDER BY x.created_at`),
    all(`SELECT m.*,d.measured_at,d.anomaly_status,e.type AS equipment_type,e.brand AS equipment_brand,s.name AS site_name
      FROM mission_measures m LEFT JOIN mission_measure_details d ON d.measure_id=m.id LEFT JOIN mission_equipment e ON e.id=m.equipment_id
      LEFT JOIN mission_sites s ON s.id=m.site_id WHERE m.mission_id=? ORDER BY COALESCE(d.measured_at,m.created_at)`),
    all(`SELECT ph.*,s.name AS site_name,l.label AS location_label FROM mission_photos ph
      LEFT JOIN mission_points pt ON pt.id=ph.point_id
      LEFT JOIN mission_sites s ON s.id=COALESCE(ph.site_id,pt.site_id)
      LEFT JOIN mission_locations l ON l.id=COALESCE(ph.location_id,pt.location_id)
      WHERE ph.mission_id=? ORDER BY COALESCE(ph.taken_at,ph.created_at)`),
    all(`SELECT tv.*,s.name AS site_name,l.label AS location_label FROM mission_template_values tv
      LEFT JOIN mission_sites s ON s.id=tv.site_id LEFT JOIN mission_locations l ON l.id=tv.location_id
      WHERE tv.mission_id=? ORDER BY tv.created_at`),
  ]);
  if (!mission) throw new Error('Mission introuvable.');
  return { mission, visits, points, actions, measures, photos, values };
}

function baseName(source, visitId) {
  const visit = visitId ? (source.visits || []).find((v) => v.id === visitId) : null;
  const day = visit ? missionDate(visit.visit_date || visit.started_at || visit.created_at).split('/').reverse().join('-') : '';
  return [fileSlug(source.mission?.label || source.mission?.reference || 'Mission', 40), visit ? `visite-${day}` : null].filter(Boolean).join('_');
}

async function shareFile(uri, mimeType, dialogTitle, share) {
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType, dialogTitle });
  return { uri, name: uri.split('/').pop() };
}

/** ZIP de CSV (un fichier par table non vide) pour Excel, Power BI, Access, SharePoint. */
export async function exporterCsv(missionId, { visitId = null, share = true } = {}) {
  const source = await chargerDonneesPropres(missionId);
  const tables = buildCleanTables(source, { visitId });
  const dir = await tempDir('metra-csv');
  try {
    let count = 0;
    for (const key of ['points', 'actions', 'mesures', 'valeurs', 'photos', 'visites']) {
      if (!tables[key].rows.length) continue;
      await FileSystem.writeAsStringAsync(`${dir}${tables[key].file}.csv`, toCsv(tables[key]));
      count += 1;
    }
    if (!count) throw new Error('Rien à exporter pour l’instant.');
    await ensureDir(EXPORT_DIR);
    const output = `${EXPORT_DIR}Donnees_${baseName(source, visitId)}_${stamp()}.zip`;
    await zip(native(dir), native(output));
    return shareFile(output, 'application/zip', 'Données propres (CSV)', share);
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/** ZIP des photos renommées Site_Local_Constat_date. */
export async function exporterPhotosRenommees(missionId, { visitId = null, share = true } = {}) {
  const source = await chargerDonneesPropres(missionId);
  const { photos, photoNames } = buildCleanTables(source, { visitId });
  const dir = await tempDir('metra-photos');
  try {
    let count = 0;
    for (const row of photos.rows) {
      const photo = source.photos.find((p) => p.id === row.id);
      const info = photo?.file_uri ? await FileSystem.getInfoAsync(photo.file_uri).catch(() => null) : null;
      if (!info?.exists) continue;
      await FileSystem.copyAsync({ from: photo.file_uri, to: `${dir}${photoNames.get(row.id)}` });
      count += 1;
    }
    if (!count) throw new Error('Aucune photo à exporter.');
    await ensureDir(EXPORT_DIR);
    const output = `${EXPORT_DIR}Photos_${baseName(source, visitId)}_${stamp()}.zip`;
    await zip(native(dir), native(output));
    return { ...(await shareFile(output, 'application/zip', 'Photos renommées', share)), count };
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

async function photoDataUris(photos, max = 24) {
  const out = new Map();
  for (const p of photos.slice(0, max)) {
    try {
      const r = await ImageManipulator.manipulateAsync(p.preview_uri || p.file_uri, [{ resize: { width: 900 } }], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true });
      if (r.base64) out.set(p.id, `data:image/jpeg;base64,${r.base64}`);
    } catch {}
  }
  return out;
}

// Rare sur tablette : un premier appel d'impression qui ne rend jamais la main.
// On borne l'attente et on relance une fois (le second appel aboutit).
function withTimeout(promise, ms) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); })]).finally(() => clearTimeout(timer));
}

async function printPdf(html) {
  try {
    return await withTimeout(Print.printToFileAsync({ html, base64: false }), 25000);
  } catch (e) {
    if (e?.message !== 'timeout') throw e;
    try {
      return await withTimeout(Print.printToFileAsync({ html, base64: false }), 25000);
    } catch (again) {
      throw new Error(again?.message === 'timeout' ? 'Le PDF n’a pas pu être généré. Réessaie dans un instant.' : String(again?.message || again));
    }
  }
}

/** Compte rendu PDF de cette seule visite. */
export async function exporterPdfVisite(missionId, visitId, { share = true } = {}) {
  const source = await chargerDonneesPropres(missionId);
  const photoData = await photoDataUris(source.photos.filter((p) => p.visit_id === visitId));
  const html = buildVisitReportHtml(source, visitId, { photoData });
  const generated = await printPdf(html);
  await ensureDir(EXPORT_DIR);
  const output = `${EXPORT_DIR}Compte-rendu_${baseName(source, visitId)}_${stamp()}.pdf`;
  await FileSystem.moveAsync({ from: generated.uri, to: output });
  return shareFile(output, 'application/pdf', 'Compte rendu de visite', share);
}

/** Texte propre à coller dans un courriel ou Teams. */
export async function texteVisite(missionId, visitId) {
  return visitSummaryText(await chargerDonneesPropres(missionId), visitId);
}

export async function partagerTexteVisite(missionId, visitId) {
  const message = await texteVisite(missionId, visitId);
  await Share.share({ message, title: 'Compte rendu de visite' });
  return message;
}

export const EXPORTS_DIR = EXPORT_DIR;
