/**
 * « Mon tableau Excel » : fichiers et base. Le classeur de l'utilisateur est
 * gardé tel quel (modèle) ; chaque Mission a sa copie remplie, modifiée dans
 * son XML (missionMyTable.js) pour garder mise en forme, formules et feuilles.
 * L'association est aussi écrite dans le classeur : partager le fichier suffit
 * pour qu'un collègue la retrouve à l'import.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { unzip, zip } from 'react-native-zip-archive';
import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { buildCleanTables } from './missionCleanData.js';
import { chargerDonneesPropres } from './missionExportsDb.js';
import {
  dateStyleIds, declareCustomPart, encodeMapping, extendTableRef, readCustomMapping, readHeaders, readSharedStrings,
  setFullCalcOnLoad, sheetPaths, sheetTablePaths, upsertRows, writeCustomMapping,
} from './missionMyTable.js';

const ROOT = `${FileSystem.documentDirectory}metra-missions/mes-tableaux/`;
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const XLSM_MIME = 'application/vnd.ms-excel.sheet.macroEnabled.12';
const native = (uri) => String(uri).replace(/^file:\/\//, '');
const fileSafe = (v) => String(v || 'tableau').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50) || 'tableau';
const extOf = (uri) => (/\.xlsm$/i.test(String(uri)) ? '.xlsm' : '.xlsx');

async function ensureDir(dir) {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
}

async function extract(uri) {
  const dir = `${FileSystem.cacheDirectory}metra-xlsx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}/`;
  await ensureDir(dir);
  await unzip(native(uri), native(dir));
  return dir;
}

const readPart = (dir, path) => FileSystem.readAsStringAsync(`${dir}${path}`).catch(() => null);
const relsOf = (sheetPath) => sheetPath.replace(/([^/]+)$/, '_rels/$1.rels');

async function inspectDir(dir) {
  const workbook = await readPart(dir, 'xl/workbook.xml');
  const rels = await readPart(dir, 'xl/_rels/workbook.xml.rels');
  if (!workbook || !rels) throw new Error('Ce fichier n’est pas un classeur Excel (.xlsx) lisible.');
  const shared = readSharedStrings((await readPart(dir, 'xl/sharedStrings.xml')) || '');
  const sheets = [];
  for (const s of sheetPaths(workbook, rels)) {
    const xml = await readPart(dir, s.path);
    if (!xml || !/<sheetData/.test(xml)) continue; // feuille graphique : ignorée
    const { headerRow, headers } = readHeaders(xml, shared);
    sheets.push({ ...s, headerRow, headers });
  }
  if (!sheets.length) throw new Error('Aucune feuille de données dans ce classeur.');
  return { sheets, preset: readCustomMapping((await readPart(dir, 'docProps/custom.xml')) || '') };
}

/** Choisit le classeur de suivi, le garde dans l'application et relève ses feuilles et en-têtes. */
export async function choisirClasseur() {
  const picked = await DocumentPicker.getDocumentAsync({ type: [XLSX_MIME, XLSM_MIME, 'application/octet-stream'], copyToCacheDirectory: true, multiple: false });
  if (picked?.canceled) return null;
  const asset = picked?.assets?.[0];
  if (!asset?.uri) throw new Error('Fichier non accessible.');
  if (/\.xls$/i.test(asset.name || '')) throw new Error('Ancien format .xls : enregistre-le en .xlsx dans Excel puis réessaie.');
  await ensureDir(`${ROOT}modeles/`);
  const fileUri = `${ROOT}modeles/${Date.now()}_${fileSafe(String(asset.name || '').replace(/\.xls[xm]$/i, ''))}${extOf(asset.name)}`;
  await FileSystem.copyAsync({ from: asset.uri, to: fileUri });
  const dir = await extract(fileUri);
  try {
    return { fileUri, originalName: asset.name || null, ...(await inspectDir(dir)) };
  } catch (e) {
    await FileSystem.deleteAsync(fileUri, { idempotent: true });
    throw e;
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/** En-têtes d'une feuille lus sur une autre ligne (quand le titre occupe les premières). */
export async function lireEntetes(fileUri, sheetPath, headerRow) {
  const dir = await extract(fileUri);
  try {
    const shared = readSharedStrings((await readPart(dir, 'xl/sharedStrings.xml')) || '');
    return readHeaders((await readPart(dir, sheetPath)) || '<sheetData/>', shared, headerRow);
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

const parse = (row) => (row ? { ...row, mapping: (() => { try { return JSON.parse(row.mapping_json || '{}'); } catch { return {}; } })() } : null);

export async function listerMesTableaux() {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM mission_my_tables ORDER BY COALESCE(last_used_at,updated_at) DESC')).map(parse);
}

export async function lireMonTableau(id) {
  const db = await getDb();
  return parse(await db.getFirstAsync('SELECT * FROM mission_my_tables WHERE id=?', [id]));
}

export async function enregistrerMonTableau({ id = null, label, entity, fileUri, originalName = null, sheetPath, sheetName = null, headerRow = 1, keyField = 'id', mapping = {} }) {
  const db = await getDb();
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const json = JSON.stringify(mapping);
  if (id) {
    await db.runAsync('UPDATE mission_my_tables SET label=?,entity=?,sheet_path=?,sheet_name=?,header_row=?,key_field=?,mapping_json=?,updated_at=? WHERE id=?',
      [label, entity, sheetPath, sheetName, headerRow, keyField, json, now, id]);
    return id;
  }
  const newId = createId('mtab');
  await db.runAsync('INSERT INTO mission_my_tables(id,label,entity,file_uri,original_name,sheet_path,sheet_name,header_row,key_field,mapping_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
    [newId, label || 'Mon tableau', entity, fileUri, originalName, sheetPath, sheetName, headerRow, keyField, json, now, now]);
  return newId;
}

export async function supprimerMonTableau(id) {
  const table = await lireMonTableau(id);
  const db = await getDb();
  await db.runAsync('DELETE FROM mission_my_tables WHERE id=?', [id]);
  if (table?.file_uri) await FileSystem.deleteAsync(table.file_uri, { idempotent: true });
  await FileSystem.deleteAsync(`${ROOT}${id}/`, { idempotent: true });
}

/** Copie remplie propre à une Mission. */
export function copieMission(table, missionId) {
  return `${ROOT}${table.id}/${missionId}${extOf(table.file_uri)}`;
}

export async function copieExiste(table, missionId) {
  return (await FileSystem.getInfoAsync(copieMission(table, missionId))).exists;
}

async function embedMapping(dir, table) {
  const encoded = encodeMapping({ entity: table.entity, headerRow: table.header_row, sheetName: table.sheet_name, keyField: table.key_field, mapping: table.mapping });
  await ensureDir(`${dir}docProps/`);
  await FileSystem.writeAsStringAsync(`${dir}docProps/custom.xml`, writeCustomMapping(await readPart(dir, 'docProps/custom.xml'), encoded));
  const ct = await readPart(dir, '[Content_Types].xml');
  const rels = await readPart(dir, '_rels/.rels');
  if (!ct || !rels) return;
  const declared = declareCustomPart(ct, rels);
  await FileSystem.writeAsStringAsync(`${dir}[Content_Types].xml`, declared.contentTypes);
  await FileSystem.writeAsStringAsync(`${dir}_rels/.rels`, declared.rels);
}

async function rezip(dir, target) {
  const tmp = `${FileSystem.cacheDirectory}metra-xlsx-out-${Date.now()}${extOf(target)}`;
  await zip(native(dir), native(tmp));
  const info = await FileSystem.getInfoAsync(tmp);
  if (!info.exists || !info.size) throw new Error('Classeur non écrit.');
  await FileSystem.deleteAsync(target, { idempotent: true });
  await FileSystem.moveAsync({ from: tmp, to: target });
}

/**
 * Ajoute (ou met à jour) les lignes de la Mission — ou d'une seule visite —
 * dans la copie du classeur propre à cette Mission.
 */
export async function ajouterAuTableau(tableId, missionId, { visitId = null } = {}) {
  const table = await lireMonTableau(tableId);
  if (!table) throw new Error('Tableau introuvable.');
  const records = buildCleanTables(await chargerDonneesPropres(missionId), { visitId })[table.entity]?.rows || [];
  if (!records.length) throw new Error('Rien à ajouter pour l’instant dans ce tableau.');
  const target = copieMission(table, missionId);
  await ensureDir(`${ROOT}${table.id}/`);
  if (!(await FileSystem.getInfoAsync(target)).exists) await FileSystem.copyAsync({ from: table.file_uri, to: target });
  const dir = await extract(target);
  try {
    const shared = readSharedStrings((await readPart(dir, 'xl/sharedStrings.xml')) || '');
    const sheetXml = await readPart(dir, table.sheet_path);
    if (!sheetXml) throw new Error('La feuille associée n’existe plus dans ce classeur.');
    const dateStyles = dateStyleIds((await readPart(dir, 'xl/styles.xml')) || '');
    const out = upsertRows(sheetXml, { shared, headerRow: table.header_row, mapping: table.mapping, records, keyField: table.key_field, dateStyles });
    await FileSystem.writeAsStringAsync(`${dir}${table.sheet_path}`, out.xml);
    for (const path of sheetTablePaths((await readPart(dir, relsOf(table.sheet_path))) || '')) {
      const xml = await readPart(dir, path);
      if (xml) await FileSystem.writeAsStringAsync(`${dir}${path}`, extendTableRef(xml, table.header_row, out.lastRow));
    }
    if (/<f[\s>]/.test(out.xml)) {
      const wb = await readPart(dir, 'xl/workbook.xml');
      if (wb) await FileSystem.writeAsStringAsync(`${dir}xl/workbook.xml`, setFullCalcOnLoad(wb));
    }
    await embedMapping(dir, table);
    await rezip(dir, target);
    const db = await getDb();
    await db.runAsync("UPDATE mission_my_tables SET last_used_at=datetime('now') WHERE id=?", [table.id]);
    return { uri: target, added: out.added, updated: out.updated, label: table.label };
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/** Partage la copie remplie de la Mission. */
export async function partagerCopie(tableId, missionId, missionLabel = '') {
  const table = await lireMonTableau(tableId);
  const source = table ? copieMission(table, missionId) : null;
  if (!source || !(await FileSystem.getInfoAsync(source)).exists) throw new Error('Aucune ligne encore ajoutée pour cette Mission.');
  const named = `${FileSystem.cacheDirectory}${fileSafe(table.label)}_${fileSafe(missionLabel || 'Mission')}${extOf(source)}`;
  await FileSystem.deleteAsync(named, { idempotent: true });
  await FileSystem.copyAsync({ from: source, to: named });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(named, { mimeType: XLSX_MIME, dialogTitle: table.label });
  return named;
}

/** Partage le classeur vide avec son association, pour un collègue. */
export async function partagerModele(tableId) {
  const table = await lireMonTableau(tableId);
  if (!table) throw new Error('Tableau introuvable.');
  const dir = await extract(table.file_uri);
  try {
    await embedMapping(dir, table);
    const out = `${FileSystem.cacheDirectory}${fileSafe(table.label)}_modele${extOf(table.file_uri)}`;
    await rezip(dir, out);
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(out, { mimeType: XLSX_MIME, dialogTitle: `${table.label} (modèle)` });
    return out;
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/** Reprend une version retouchée ailleurs (PC) comme copie de la Mission. */
export async function reprendreCopie(tableId, missionId) {
  const table = await lireMonTableau(tableId);
  if (!table) throw new Error('Tableau introuvable.');
  const picked = await DocumentPicker.getDocumentAsync({ type: [XLSX_MIME, XLSM_MIME, 'application/octet-stream'], copyToCacheDirectory: true, multiple: false });
  if (picked?.canceled) return false;
  const asset = picked?.assets?.[0];
  if (!asset?.uri) throw new Error('Fichier non accessible.');
  const dir = await extract(asset.uri);
  try {
    if (!(await readPart(dir, table.sheet_path))) throw new Error(`Ce classeur n’a pas la feuille « ${table.sheet_name || table.sheet_path} ».`);
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
  await ensureDir(`${ROOT}${table.id}/`);
  const target = copieMission(table, missionId);
  await FileSystem.deleteAsync(target, { idempotent: true });
  await FileSystem.copyAsync({ from: asset.uri, to: target });
  return true;
}
