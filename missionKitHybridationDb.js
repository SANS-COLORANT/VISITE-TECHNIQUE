/**
 * Saisie du kit d'hybridation : classeur écrit puis partagé.
 * Logique : missionKitHybridation.js (testée sous Node).
 */
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getDb } from './db.js';
import { classeurKitV19, queryKitHybridation } from './missionKitHybridation.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export async function missionAKitHybridation(missionId) {
  const db = await getDb();
  const data = await queryKitHybridation(db, missionId).catch(() => ({ forms: 0 }));
  return data.forms > 0;
}

export async function exporterSaisieKitHybridation(missionId, { share = true } = {}) {
  const db = await getDb();
  const data = await queryKitHybridation(db, missionId);
  if (!data.forms) throw new Error('Aucune trame « Visite hybridation PAC » sur cette Mission. Ajoute-la depuis Trames › Exemples.');
  if (!data.fiches.length) throw new Error('La trame « Visite hybridation PAC » n’a encore aucune fiche remplie.');
  const mission = await db.getFirstAsync('SELECT label,reference FROM missions WHERE id=?', [missionId]).catch(() => null);
  const base64 = XLSX.write(classeurKitV19(XLSX, data.fiches), { type: 'base64', bookType: 'xlsx', compression: true });
  const root = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!root) throw new Error('Stockage local indisponible.');
  const folder = root + 'METRA_Missions_Rapports/';
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true }).catch(() => {});
  const label = String(mission?.label || mission?.reference || 'Mission').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) || 'Mission';
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const name = `Saisie_kit_hybridation_${label}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.xlsx`;
  await FileSystem.writeAsStringAsync(folder + name, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(folder + name, { mimeType: XLSX_MIME, dialogTitle: 'Saisie du kit d’hybridation' });
  return { uri: folder + name, name, fiches: data.fiches.length };
}
