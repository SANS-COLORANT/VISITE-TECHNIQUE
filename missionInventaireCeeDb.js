/**
 * « Inventaire CEE par SST » : classeur écrit puis partagé.
 * Logique et requêtes : missionInventaireCee.js (testé sous Node).
 */
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getDb } from './db.js';
import { classeurInventaireCee, lignesInventaireCee, queryInventaireCee } from './missionInventaireCee.js';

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
