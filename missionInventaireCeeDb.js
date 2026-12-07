/**
 * « Inventaire CEE par SST » : classeur écrit puis partagé.
 * Logique et requêtes : missionInventaireCee.js (testé sous Node).
 */
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getDb } from './db.js';
import { zip } from 'react-native-zip-archive';
import { classeurInventaireCee, lignesInventaireCee, queryInventaireCee, rapportSst } from './missionInventaireCee.js';
import { ecrireDocxES, photoRapport } from './missionReportExporter.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Vrai si la Mission a une trame « Inventaire CEE par SST ». */
export async function missionAInventaireCee(missionId) {
  const db = await getDb();
  const data = await queryInventaireCee(db, missionId).catch(() => ({ forms: 0 }));
  return data.forms > 0;
}

export async function exporterInventaireCee(missionId, { share = true } = {}) {
  const db = await getDb();
  const data = await queryInventaireCee(db, missionId);
  if (!data.forms) throw new Error('Aucune trame « Inventaire CEE · sous-station » sur cette Mission. Ajoute-la depuis Trames › Exemples.');
  const mission = await db.getFirstAsync('SELECT label,reference FROM missions WHERE id=?', [missionId]).catch(() => null);
  const wb = classeurInventaireCee(XLSX, lignesInventaireCee(data));
  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx', compression: true });
  const root = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!root) throw new Error('Stockage local indisponible.');
  const folder = root + 'METRA_Missions_Rapports/';
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true }).catch(() => {});
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const label = String(mission?.label || mission?.reference || 'Mission').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) || 'Mission';
  const name = `Inventaire_CEE_${label}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.xlsx`;
  await FileSystem.writeAsStringAsync(folder + name, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(folder + name, { mimeType: XLSX_MIME, dialogTitle: 'Inventaire CEE par SST' });
  return { uri: folder + name, name, sst: data.entries.length, journal: data.journal.length };
}

/**
 * Un rapport Word par SST, avec les seules photos de sa fiche, regroupés
 * dans un dossier puis une archive partagée.
 */
export async function exporterRapportsCeeParSst(missionId, { share = true } = {}) {
  const db = await getDb();
  const data = await queryInventaireCee(db, missionId);
  if (!data.entries.length) throw new Error('Aucune fiche « Inventaire CEE · sous-station » remplie sur cette Mission.');
  const mission = await db.getFirstAsync('SELECT label,reference FROM missions WHERE id=?', [missionId]).catch(() => null);
  const root = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!root) throw new Error('Stockage local indisponible.');
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const jour = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const sur = (v, n = 50) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, n);
  const dossier = `${root}METRA_Missions_Rapports/Rapports_CEE_${sur(mission?.label || mission?.reference || 'Mission') || 'Mission'}_${jour}/`;
  await FileSystem.deleteAsync(dossier, { idempotent: true }).catch(() => {});
  await FileSystem.makeDirectoryAsync(dossier, { intermediates: true });
  const fichiers = [];
  for (const entry of data.entries) {
    const r = rapportSst(entry, { photos: data.photos });
    const images = [];
    for (const p of r.photos) {
      const image = await photoRapport(p.preview_uri || p.file_uri).catch(() => null);
      if (image) images.push({ ...image, legende: p.legende, ref: p.id });
    }
    const sections = r.sections.map((s, i) => (i === 0 && images.length ? { ...s, blocks: [...s.blocks, { type: 'photos', refs: images.map((x) => x.ref) }] } : s));
    const nom = `Rapport_CEE_${sur(entry.target_label, 40) || entry.id}.docx`;
    await ecrireDocxES({ titre: r.titre, sousTitre: r.sousTitre, sections, images }, dossier + nom);
    fichiers.push(nom);
  }
  const archive = dossier.replace(/\/$/, '') + '.zip';
  await FileSystem.deleteAsync(archive, { idempotent: true }).catch(() => {});
  const uri = await zip(dossier.replace(/^file:\/\//, ''), archive.replace(/^file:\/\//, '')).then((u) => (String(u).startsWith('file://') ? u : `file://${u}`)).catch(() => null);
  if (share && uri && await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/zip', dialogTitle: 'Rapports CEE par SST' });
  return { dossier, uri, fichiers };
}
