/**
 * Kit d'hybridation : import du vrai kit V19 (une fois), génération d'une
 * copie remplie par installation, et sortie intermédiaire Saisie /
 * Correspondance. Logique : missionKitHybridation.js et missionKitV19Xlsx.js
 * (testées sous Node).
 */
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { unzip, zip } from 'react-native-zip-archive';
import { getDb } from './db.js';
import { classeurKitV19, projectionKitV19, queryKitHybridation } from './missionKitHybridation.js';
import { KIT_V19_PROFIL, cheminFeuille, lireChainesPartagees, remplirKitV19, verifierKit } from './missionKitV19Xlsx.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const natif = (uri) => String(uri || '').replace(/^file:\/\//, '');
const versUri = (p) => (String(p).startsWith('file://') ? String(p) : `file://${p}`);
const racine = () => {
  const root = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!root) throw new Error('Stockage local indisponible.');
  return root;
};
const dossierKits = () => `${racine()}METRA_Kits/`;
export const kitV19Chemin = () => `${dossierKits()}Kit_Hybridation_${KIT_V19_PROFIL.version}_original.xlsx`;
const sur = (v, n = 50) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, n);
const jour = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export async function missionAKitHybridation(missionId) {
  const db = await getDb();
  const data = await queryKitHybridation(db, missionId).catch(() => ({ forms: 0 }));
  return data.forms > 0;
}

/** Vrai si le kit V19 a déjà été importé sur cette tablette. */
export async function kitV19Importe() {
  const info = await FileSystem.getInfoAsync(kitV19Chemin()).catch(() => null);
  return Boolean(info?.exists);
}

/** Paquet décompressé : XML du classeur, de la feuille Saisie et des chaînes partagées. */
async function lirePaquet(dossier) {
  const lire = (p) => FileSystem.readAsStringAsync(dossier + p).catch(() => null);
  const workbookXml = await lire('xl/workbook.xml');
  const relsXml = await lire('xl/_rels/workbook.xml.rels');
  const chemin = workbookXml && relsXml ? cheminFeuille(workbookXml, relsXml, KIT_V19_PROFIL.feuille) : null;
  const sheetXml = chemin ? await lire(chemin) : null;
  const partagees = lireChainesPartagees(await lire('xl/sharedStrings.xml'));
  return { workbookXml, chemin, sheetXml, partagees };
}

async function decompresser(uri) {
  const dossier = `${FileSystem.cacheDirectory}kit-v19-${Date.now()}-${Math.random().toString(36).slice(2, 7)}/`;
  await FileSystem.makeDirectoryAsync(dossier, { intermediates: true });
  await unzip(natif(uri), natif(dossier));
  return dossier;
}

/**
 * Import du vrai kit, une fois : l'empreinte du profil V19 est vérifiée
 * avant de garder l'original dans le stockage de l'appli.
 */
export async function importerKitV19() {
  const choix = await DocumentPicker.getDocumentAsync({ type: [XLSX_MIME, 'application/octet-stream'], copyToCacheDirectory: true, multiple: false });
  if (choix.canceled) return null;
  const asset = choix.assets?.[0];
  if (!asset?.uri) throw new Error('Fichier du kit inaccessible.');
  const dossier = await decompresser(asset.uri);
  try {
    const p = await lirePaquet(dossier);
    if (!p.workbookXml) throw new Error('Ce fichier n’est pas un classeur Excel (.xlsx).');
    const erreurs = verifierKit(p.workbookXml, p.sheetXml);
    if (erreurs.length) throw new Error(`Ce classeur ne correspond pas au kit ${KIT_V19_PROFIL.version} :\n${erreurs.slice(0, 6).join('\n')}`);
    await FileSystem.makeDirectoryAsync(dossierKits(), { intermediates: true }).catch(() => {});
    await FileSystem.deleteAsync(kitV19Chemin(), { idempotent: true }).catch(() => {});
    await FileSystem.copyAsync({ from: asset.uri, to: kitV19Chemin() });
    return { nom: asset.name || 'kit', uri: kitV19Chemin() };
  } finally {
    await FileSystem.deleteAsync(dossier, { idempotent: true }).catch(() => {});
  }
}

/**
 * « Générer le kit » : une copie du kit original par installation, seules
 * les entrées autorisées écrites ; un classeur de correspondance à côté
 * (cellule, valeur, provenance, cellules vidées, points à vérifier).
 */
export async function genererKitsHybridation(missionId, { share = true } = {}) {
  if (!(await kitV19Importe())) throw new Error('Importe d’abord le kit d’hybridation V19 (une seule fois par tablette).');
  const db = await getDb();
  const data = await queryKitHybridation(db, missionId);
  if (!data.fiches.length) throw new Error('La trame « Visite hybridation PAC » n’a encore aucune fiche remplie.');
  const mission = await db.getFirstAsync('SELECT label,reference FROM missions WHERE id=?', [missionId]).catch(() => null);
  const sortie = `${racine()}METRA_Missions_Rapports/Kits_hybridation_${sur(mission?.label || mission?.reference || 'Mission') || 'Mission'}_${jour()}/`;
  await FileSystem.deleteAsync(sortie, { idempotent: true }).catch(() => {});
  await FileSystem.makeDirectoryAsync(sortie, { intermediates: true });
  const fichiers = [];
  const refus = [];
  const aVerifier = [];
  for (const fiche of data.fiches) {
    const projection = projectionKitV19(fiche.values, { site: fiche.site });
    const dossier = await decompresser(kitV19Chemin());
    try {
      const p = await lirePaquet(dossier);
      const r = remplirKitV19(p, projection.cellules);
      if (r.erreurs.length) { refus.push(`${fiche.installation} : ${r.erreurs.slice(0, 3).join(' ')}`); continue; }
      await FileSystem.writeAsStringAsync(dossier + p.chemin, r.sheetXml);
      await FileSystem.writeAsStringAsync(`${dossier}xl/workbook.xml`, r.workbookXml);
      const base = `Kit_hybridation_${sur(fiche.site, 30)}_${sur(fiche.installation, 30)}`;
      await zip(natif(dossier), natif(`${sortie}${base}.xlsx`));
      const wb = XLSX.utils.book_new();
      const journal = XLSX.utils.aoa_to_sheet([
        ['Cellule du kit', 'Action', 'Valeur du modèle', 'Valeur écrite', 'Provenance'],
        ...r.journal.map((j) => [j.cellule, j.action, j.avant ?? '', j.apres ?? '', j.provenance]),
      ]);
      journal['!cols'] = [{ wch: 14 }, { wch: 10 }, { wch: 24 }, { wch: 24 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, journal, 'Correspondance');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Cellule', 'À vérifier'], ...projection.aVerifier.map((a) => [a.cellule, a.message])]), 'À vérifier');
      await FileSystem.writeAsStringAsync(`${sortie}${base}_correspondance.xlsx`, XLSX.write(wb, { type: 'base64', bookType: 'xlsx', compression: true }), { encoding: FileSystem.EncodingType.Base64 });
      fichiers.push(`${base}.xlsx`);
      for (const a of projection.aVerifier) aVerifier.push(`${fiche.installation} · ${a.cellule} : ${a.message}`);
    } finally {
      await FileSystem.deleteAsync(dossier, { idempotent: true }).catch(() => {});
    }
  }
  if (!fichiers.length) throw new Error(`Aucun kit écrit.\n${refus.join('\n')}`);
  let uri = null;
  if (share && await Sharing.isAvailableAsync()) {
    if (fichiers.length === 1 && !aVerifier.length) {
      uri = sortie + fichiers[0];
      await Sharing.shareAsync(uri, { mimeType: XLSX_MIME, dialogTitle: 'Kit d’hybridation' });
    } else {
      const archive = `${sortie.replace(/\/$/, '')}.zip`;
      await FileSystem.deleteAsync(archive, { idempotent: true }).catch(() => {});
      uri = versUri(await zip(natif(sortie), natif(archive)));
      await Sharing.shareAsync(uri, { mimeType: 'application/zip', dialogTitle: 'Kits d’hybridation' });
    }
  }
  return { dossier: sortie, uri, fichiers, refus, aVerifier };
}

/** Sortie intermédiaire : feuille Saisie aux adresses du kit et Correspondance. */
export async function exporterSaisieKitHybridation(missionId, { share = true } = {}) {
  const db = await getDb();
  const data = await queryKitHybridation(db, missionId);
  if (!data.forms) throw new Error('Aucune trame « Visite hybridation PAC » sur cette Mission. Ajoute-la depuis Trames › Exemples.');
  if (!data.fiches.length) throw new Error('La trame « Visite hybridation PAC » n’a encore aucune fiche remplie.');
  const mission = await db.getFirstAsync('SELECT label,reference FROM missions WHERE id=?', [missionId]).catch(() => null);
  const fiches = data.fiches.map((f) => ({ site: f.site, nom: data.fiches.filter((x) => x.site === f.site).length > 1 ? `${f.site} ${f.installation}` : f.site, values: f.values }));
  const base64 = XLSX.write(classeurKitV19(XLSX, fiches), { type: 'base64', bookType: 'xlsx', compression: true });
  const folder = `${racine()}METRA_Missions_Rapports/`;
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true }).catch(() => {});
  const name = `Saisie_kit_hybridation_intermediaire_${sur(mission?.label || mission?.reference || 'Mission') || 'Mission'}_${jour()}.xlsx`;
  await FileSystem.writeAsStringAsync(folder + name, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(folder + name, { mimeType: XLSX_MIME, dialogTitle: 'Saisie du kit d’hybridation (intermédiaire)' });
  return { uri: folder + name, name, fiches: data.fiches.length };
}
