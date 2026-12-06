/**
 * Import rapide : branchement sur la base locale, le partage et le sélecteur
 * de fichiers. Logique : missionImportRapide.js (testée sous Node).
 */
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getDb } from './db.js';
import { MISSION_FAMILIES } from './missionsDb.js';
import { MISSION_LOCATION_KINDS } from './missionStructureDb.js';
import {
  construireModeleImportRapide, donneesImportRapide, estClasseurImportRapide, importerImportRapide, lireClasseurImportRapide,
} from './missionImportRapide.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function cataloguesImportRapide() {
  return {
    missionTypes: MISSION_FAMILIES.flatMap((family) => family.types.map(([key, label]) => [key, label, family.key])),
    locationKinds: MISSION_LOCATION_KINDS.map(([key, label]) => [key, label]),
  };
}

const nomFichier = (label) => `METRA_Import_rapide_${String(label || 'modele').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) || 'modele'}.xlsx`;

/**
 * Modèle à faire remplir (par soi ou par ChatGPT). Avec une Mission : pré-rempli
 * avec ce qu'elle contient déjà, pour compléter sans doublon. Partagé aussitôt.
 */
export async function partagerModeleImportRapide(missionId = null) {
  const catalogues = cataloguesImportRapide();
  let data = null;
  let label = 'modele';
  if (missionId) {
    const db = await getDb();
    data = await donneesImportRapide(db, missionId, { catalogues });
    label = data.mission.nom || missionId;
  }
  const wb = construireModeleImportRapide(XLSX, { catalogues, data });
  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx', compression: true });
  const root = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (!root) throw new Error('Stockage local indisponible.');
  const name = nomFichier(label);
  const uri = `${root}${name}`;
  await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: XLSX_MIME, dialogTitle: 'Envoyer le modèle d’import (ChatGPT, e-mail…)' });
    return { uri, name, shared: true };
  }
  return { uri, name, shared: false };
}

export { estClasseurImportRapide };

/** Aperçu puis import, si `confirmer(resultatApercu)` répond oui. Null : annulé. */
export async function importerClasseurRapide(workbook, { missionId = null, sourceName = 'Import rapide', confirmer = null } = {}) {
  const db = await getDb();
  const catalogues = cataloguesImportRapide();
  const lu = lireClasseurImportRapide(XLSX, workbook);
  const apercu = await importerImportRapide(db, lu, { missionId, catalogues, apercu: true, sourceName });
  if (confirmer && !(await confirmer(apercu))) return null;
  return importerImportRapide(db, lu, { missionId, catalogues, sourceName });
}

/** Aperçu affiché avant d'écrire : « Créés : 2 sites… » puis Importer / Annuler. */
export function confirmerImportRapideAlert(Alert, resumer) {
  return (apercu) => new Promise((resolve) => {
    Alert.alert('Aperçu de l’import', `${resumer(apercu)}\n\nRien n’est effacé : METRA complète la Mission.`, [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Importer', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}
