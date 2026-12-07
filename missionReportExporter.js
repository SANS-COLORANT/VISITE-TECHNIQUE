import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as ImageManipulator from 'expo-image-manipulator';
import { legendeAnnotations, photoAnnoteeBase64 } from './missionPhotoAnnotee.js';
import { zip } from 'react-native-zip-archive';
import * as XLSX from 'xlsx';
import { initialiserRapportMission, construireRapportMissionPortee } from './missionReportDb.js';
import { getDb } from './db.js';
import { classeurManquants, lignesManquants } from './missionManquants.js';
import { queryOublis } from './missionOublisQueries.js';
import { createId } from './database/ids.js';
import { contentTypesES, controlerRapport, documentRelsES, documentXmlES, htmlES, legendePhoto, nettoyerRapport, ordrePhotosRapport, stylesXmlES, tailleImage, xmlEsc } from './missionReportStyle.js';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PDF_MIME = 'application/pdf';

function fileSafe(value = 'Mission') {
  return String(value || 'Mission')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'Mission';
}

function blocks(section) {
  const out = [];
  if (section.content_text) out.push({ type: 'paragraph', text: section.content_text });
  if (section.content_json) {
    try {
      const parsed = JSON.parse(section.content_json);
      if (Array.isArray(parsed)) out.push(...parsed);
    } catch {}
  }
  return out;
}

const MAX_PHOTOS = 120;

async function photoJpeg(uri) {
  if (!uri) return null;
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1100 } }],
      { compress: 0.72, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return result.base64 ? { base64: result.base64, width: result.width, height: result.height, format: 'jpeg' } : null;
  } catch {
    return null;
  }
}

/** Photo avec ses annotations dessinées dans les pixels (PNG). Sans annotation : JPEG. */
export async function photoRapport(uri, annotations = []) {
  if (!annotations.length) return photoJpeg(uri);
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1100 } }],
      { format: ImageManipulator.SaveFormat.PNG, base64: true }
    );
    const annotee = result.base64 ? photoAnnoteeBase64(result.base64, annotations) : null;
    if (annotee) return { base64: annotee, width: result.width, height: result.height, format: 'png' };
  } catch {}
  return photoJpeg(uri);
}

/** Photos du rapport, réduites, annotations dessinées, avec leur légende. */
async function photosRapport(report) {
  const out = [];
  for (const [index, photo] of ordrePhotosRapport(report.data?.photos || []).slice(0, MAX_PHOTOS).entries()) {
    const annotations = photo.annotations || [];
    const image = await photoRapport(photo.preview_uri || photo.file_uri, annotations);
    if (!image) continue;
    const reperes = legendeAnnotations(annotations);
    out.push({ ...image, ref: photo.id || null, legende: [legendePhoto(photo, index), reperes].filter(Boolean).join('\n') });
  }
  return out;
}

/** Sections nettoyées (sans vide ni tiret) et manquants à reporter à part. */
function rapportPropre(report) {
  return nettoyerRapport(report, blocks);
}

function enTete(report) {
  const mission = report.data?.mission || {};
  const site = report.scope?.type === 'site' ? (report.data?.sites || [])[0]?.name : null;
  return {
    titre: report.profile?.label || mission.label || 'Rapport Mission',
    sousTitre: [mission.client_name, mission.reference, site].filter((v) => String(v || '').trim()).join(' · '),
  };
}

async function buildHtml(report) {
  const { sections } = rapportPropre(report);
  const photos = (await photosRapport(report)).map((p) => ({ dataUri: 'data:image/' + (p.format || 'jpeg') + ';base64,' + p.base64, legende: p.legende, ref: p.ref }));
  return htmlES({ ...enTete(report), sections, photos });
}

async function buildDocx(report, outputUri) {
  const { sections, manquants } = rapportPropre(report);
  const images = await photosRapport(report);
  const uri = await ecrireDocxES({ ...enTete(report), sections, images }, outputUri);
  return { uri, manquants };
}

/**
 * Écrit un .docx au style E&S. `images` : [{ base64, width, height, format,
 * legende, ref }] ; un bloc { type: 'photos', refs } place les images citées
 * dans sa section, les autres vont en fin de rapport.
 */
export async function ecrireDocxES({ titre, sousTitre = '', sections = [], images = [] }, outputUri) {
  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const root = (FileSystem.cacheDirectory || FileSystem.documentDirectory) + 'mission-docx-' + stamp + '/';
  const word = root + 'word/';
  const media = word + 'media/';
  const rels = root + '_rels/';
  const wordRels = word + '_rels/';
  const props = root + 'docProps/';
  await FileSystem.makeDirectoryAsync(wordRels, { intermediates: true });
  await FileSystem.makeDirectoryAsync(media, { intermediates: true });
  await FileSystem.makeDirectoryAsync(rels, { intermediates: true });
  await FileSystem.makeDirectoryAsync(props, { intermediates: true });

  const photos = [];
  for (const [i, jpeg] of images.entries()) {
    const file = 'image' + (i + 1) + '.' + (jpeg.format === 'png' ? 'png' : 'jpeg');
    await FileSystem.writeAsStringAsync(media + file, jpeg.base64, { encoding: FileSystem.EncodingType.Base64 });
    photos.push({ rId: 'rIdImg' + (i + 1), file, legende: jpeg.legende, ref: jpeg.ref || null, ...tailleImage(jpeg.width, jpeg.height) });
  }
  const head = { titre, sousTitre };
  const documentXml = documentXmlES({ ...head, sections, photos });
  const packageRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>';
  const core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xmlEsc(head.titre) + '</dc:title><dc:creator>METRA</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString() + '</dcterms:created></cp:coreProperties>';
  const app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>METRA</Application></Properties>';

  await Promise.all([
    FileSystem.writeAsStringAsync(root + '[Content_Types].xml', contentTypesES()),
    FileSystem.writeAsStringAsync(rels + '.rels', packageRels),
    FileSystem.writeAsStringAsync(word + 'document.xml', documentXml),
    FileSystem.writeAsStringAsync(word + 'styles.xml', stylesXmlES()),
    FileSystem.writeAsStringAsync(wordRels + 'document.xml.rels', documentRelsES(photos)),
    FileSystem.writeAsStringAsync(props + 'core.xml', core),
    FileSystem.writeAsStringAsync(props + 'app.xml', app),
  ]);

  const zipped = await zip(String(root).replace(/^file:\/\//, ''), String(outputUri).replace(/^file:\/\//, ''));
  await FileSystem.deleteAsync(root, { idempotent: true }).catch(() => {});
  return zipped || outputUri;
}

async function recordOutput(missionId, profileId, format, fileUri, scopeType = 'mission', scopeId = null) {
  const db = await getDb();
  const id = createId('mreport');
  await db.runAsync(
    'INSERT INTO mission_report_outputs(id,mission_id,profile_id,scope_type,scope_id,format,file_uri,status,generated_at) VALUES(?,?,?,?,?,?,?,?,?)',
    [id, missionId, profileId, scopeType, scopeId, format, fileUri, 'generated', new Date().toISOString()]
  );
  return id;
}

async function durableMissionFolder() {
  if (!FileSystem.documentDirectory) throw new Error('Stockage durable des rapports Missions indisponible.');
  const folder = FileSystem.documentDirectory + 'METRA_Missions_Rapports/';
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
  return folder;
}
async function verifierFichierMission(uri) {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists || info.isDirectory || Number(info.size || 0) <= 0)
    throw new Error('Sortie Mission absente ou vide : impossible de la déclarer comme générée.');
}

// « Rapport_Chaufferie-Dupont_Site-A_2026-12-02_10h22 » : lisible, sans identifiant interne.
async function readableReportBase(missionId, siteId = null) {
  const db = await getDb();
  const mission = await db.getFirstAsync('SELECT label,reference,type FROM missions WHERE id=?', [missionId]).catch(() => null);
  const site = siteId ? await db.getFirstAsync('SELECT name FROM mission_sites WHERE id=?', [siteId]).catch(() => null) : null;
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}h${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return ['Rapport', fileSafe(mission?.label || mission?.reference || 'Mission'), site ? fileSafe(site.name) : null, stamp].filter(Boolean).join('_');
}

/**
 * Classeur « Informations manquantes » à côté du rapport : jamais dans le
 * Word ni le PDF. Un fichier par Mission ou par site.
 */
async function ecrireManquants(missionId, report, { siteId = null } = {}) {
  const db = await getDb();
  const { manquants } = rapportPropre(report);
  const oublis = await queryOublis(db, { missionId, perimetre: 'mission' }).catch(() => []);
  const sites = Object.fromEntries((report.data?.sites || []).map((s) => [s.id, s.name]));
  const siteNom = siteId ? sites[siteId] || null : null;
  const lignes = lignesManquants({ rapport: manquants, oublis, sites, siteId, siteRapport: siteNom });
  const { titre, sousTitre } = enTete(report);
  const wb = classeurManquants(XLSX, { titre: [titre, sousTitre].filter(Boolean).join(' · '), lignes });
  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx', compression: true });
  const root = await durableMissionFolder();
  const name = (await readableReportBase(missionId, siteId)).replace(/^Rapport_/, 'Informations_manquantes_') + '.xlsx';
  await FileSystem.writeAsStringAsync(root + name, base64, { encoding: FileSystem.EncodingType.Base64 });
  return { uri: root + name, name, count: lignes.length };
}

/**
 * Contrôle données ↔ rapport : chaque valeur des tableaux recalculés depuis
 * la Mission doit se retrouver dans le rapport tel qu'il sera exporté
 * (sections retouchées comprises), sans formulation interdite.
 */
export async function controlerRapportMission(missionId, { siteId = null } = {}) {
  const report = await ensureReport(missionId, siteId);
  const auto = await construireRapportMissionPortee(missionId, { siteId });
  return controlerRapport({ rendu: rapportPropre(report).sections, auto: rapportPropre(auto).sections });
}

/** Classeur « Informations manquantes » seul (bouton du rapport). */
export async function exporterInformationsManquantes(missionId, { share = true, siteId = null } = {}) {
  const report = await ensureReport(missionId, siteId);
  const out = await ecrireManquants(missionId, report, { siteId });
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(out.uri, { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', dialogTitle: 'Informations manquantes' });
  return out;
}

async function ensureReport(missionId, siteId = null) {
  if (siteId) return construireRapportMissionPortee(missionId, { siteId });
  // Toujours à jour : ajoute les sections manquantes et rafraîchit celles qui n'ont pas été retouchées.
  return initialiserRapportMission(missionId);
}

// Aperçu avant envoi : la fenêtre d'aperçu du système, sans fichier ni partage.
export async function apercuRapportMission(missionId, { siteId = null } = {}) {
  const report = await ensureReport(missionId, siteId);
  await Print.printAsync({ html: await buildHtml(report) });
}

export async function exporterRapportMissionPdf(missionId, { share = true, siteId = null, avecManquants = true } = {}) {
  const report = await ensureReport(missionId, siteId);
  const html = await buildHtml(report);
  const generated = await Print.printToFileAsync({ html, base64: false });
  const root = await durableMissionFolder();
  const name = (await readableReportBase(missionId, siteId)) + '.pdf';
  const uri = root + name;
  if (generated.uri !== uri) await FileSystem.copyAsync({ from: generated.uri, to: uri });
  await verifierFichierMission(uri);
  await recordOutput(missionId, report.profile?.id, 'pdf', uri, siteId ? 'site' : 'mission', siteId);
  const manquants = avecManquants ? await ecrireManquants(missionId, report, { siteId }).catch(() => null) : null;
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: PDF_MIME, dialogTitle: 'Rapport PDF' });
  return { uri, name, manquants };
}

export async function exporterRapportMissionDocx(missionId, { share = true, siteId = null, avecManquants = true } = {}) {
  const report = await ensureReport(missionId, siteId);
  const root = await durableMissionFolder();
  const name = (await readableReportBase(missionId, siteId)) + '.docx';
  const uri = root + name;
  await buildDocx(report, uri);
  await verifierFichierMission(uri);
  await recordOutput(missionId, report.profile?.id, 'docx', uri, siteId ? 'site' : 'mission', siteId);
  const manquants = avecManquants ? await ecrireManquants(missionId, report, { siteId }).catch(() => null) : null;
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: DOCX_MIME, dialogTitle: 'Rapport Word' });
  return { uri, name, manquants };
}
