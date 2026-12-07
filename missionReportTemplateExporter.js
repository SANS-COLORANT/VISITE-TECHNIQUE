/**
 * Modèles Word à balises — import d'un .docx et génération pour une Mission.
 * Le remplissage lui-même est pur (docxTemplateEngine.js) ; ce module ne fait
 * que décompresser, lire / écrire les parties XML et recompresser.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { unzip, zip } from 'react-native-zip-archive';
import { listTemplateTags, renderTemplateXml } from './docxTemplateEngine.js';
import { balisesXlsx, remplirFeuilleXlsx, trameDuModele } from './xlsxTemplateEngine.js';
import { activerRecalcul } from './missionKitV19Xlsx.js';
import { buildMissionTemplateData } from './missionTemplateContext.js';
import { ajouterModeleWord, lireSourceModeleWord, listerModelesWord } from './missionFormsDb.js';
import { MISSION_FAMILIES } from './missionsDb.js';
import { scopeTemplateSource } from './missionVisitReport.js';
import { contexteFroidPourModele } from './missionFroidDb.js';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const estExcel = (uri) => /\.xlsx$/i.test(String(uri || ''));
const TEMPLATE_DIR = `${FileSystem.documentDirectory}metra-missions/modeles-word/`;
const native = (uri) => String(uri).replace(/^file:\/\//, '');
const TYPE_LABELS = new Map(MISSION_FAMILIES.flatMap((f) => f.types.map(([k, l]) => [k, l])));
const fileSafe = (value) => String(value || 'document').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'document';

async function ensureDir(dir) {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
}

async function extract(docxUri) {
  const dir = `${FileSystem.cacheDirectory}metra-docx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}/`;
  await ensureDir(dir);
  await unzip(native(docxUri), native(dir));
  return dir;
}

/** Parties XML contenant du texte : corps, en-têtes, pieds de page. */
async function textParts(dir) {
  const names = await FileSystem.readDirectoryAsync(`${dir}word/`);
  return names.filter((n) => /^(document|header\d*|footer\d*)\.xml$/.test(n)).map((n) => `${dir}word/${n}`);
}

/** Feuilles d'un classeur décompressé : chemins xl/worksheets/*.xml. */
async function feuillesXlsx(dir) {
  const names = await FileSystem.readDirectoryAsync(`${dir}xl/worksheets/`).catch(() => []);
  return names.filter((n) => /^sheet\d+\.xml$/.test(n)).map((n) => `${dir}xl/worksheets/${n}`);
}
const lireSiExiste = (path) => FileSystem.readAsStringAsync(path).catch(() => '');

/** Modèle Excel : balises {{…}} écrites dans les cellules du classeur. */
async function importerModeleExcel(asset) {
  await ensureDir(TEMPLATE_DIR);
  const target = `${TEMPLATE_DIR}${Date.now()}_${fileSafe(asset.name?.replace(/\.xlsx$/i, ''))}.xlsx`;
  await FileSystem.copyAsync({ from: asset.uri, to: target });
  const dir = await extract(target);
  try {
    const shared = await lireSiExiste(`${dir}xl/sharedStrings.xml`);
    const sheets = [];
    for (const path of await feuillesXlsx(dir)) sheets.push(await FileSystem.readAsStringAsync(path));
    const tags = balisesXlsx(sheets, shared);
    if (!tags.length) throw new Error('Aucune balise {{…}} trouvée dans ce classeur. Écris par exemple {{mission.nom}} dans une cellule, ou la clé d’un champ de trame comme {{puissance}}.');
    const label = String(asset.name || 'Modèle Excel').replace(/\.xlsx$/i, '');
    const id = await ajouterModeleWord({ label, fileUri: target, originalName: asset.name || null, tags });
    return { id, label, tags };
  } catch (e) {
    await FileSystem.deleteAsync(target, { idempotent: true });
    throw e;
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/** Choisit un .docx ou un .xlsx, le garde dans l'application et relève ses balises. */
export async function importerModeleWord() {
  const picked = await DocumentPicker.getDocumentAsync({ type: [DOCX_MIME, XLSX_MIME], copyToCacheDirectory: true, multiple: false });
  if (picked?.canceled) return null;
  const asset = picked?.assets?.[0];
  if (!asset?.uri) throw new Error('Fichier non accessible.');
  if (estExcel(asset.name) || asset.mimeType === XLSX_MIME) return importerModeleExcel(asset);
  await ensureDir(TEMPLATE_DIR);
  const target = `${TEMPLATE_DIR}${Date.now()}_${fileSafe(asset.name?.replace(/\.docx$/i, ''))}.docx`;
  await FileSystem.copyAsync({ from: asset.uri, to: target });
  const dir = await extract(target);
  try {
    const tags = new Set();
    for (const part of await textParts(dir)) for (const tag of listTemplateTags(await FileSystem.readAsStringAsync(part))) tags.add(tag);
    if (!tags.size) throw new Error('Aucune balise {{…}} trouvée dans ce document. Ajoute par exemple {{mission.nom}} là où le nom doit apparaître.');
    const label = String(asset.name || 'Modèle Word').replace(/\.docx$/i, '');
    const id = await ajouterModeleWord({ label, fileUri: target, originalName: asset.name || null, tags: [...tags] });
    return { id, label, tags: [...tags] };
  } catch (e) {
    await FileSystem.deleteAsync(target, { idempotent: true });
    throw e;
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/**
 * Remplit le modèle avec les données de la Mission (ou d'une seule visite,
 * `visitId`) et partage le .docx obtenu.
 */
export async function genererDepuisModeleWord(templateId, missionId, { share = true, visitId = null } = {}) {
  const template = (await listerModelesWord()).find((t) => t.id === templateId);
  if (!template) throw new Error('Modèle Word introuvable.');
  if (estExcel(template.file_uri)) return genererDepuisModeleExcel(template, missionId, { share, visitId });
  const source = scopeTemplateSource(await lireSourceModeleWord(missionId), visitId);
  if (!source.mission) throw new Error('Mission introuvable.');
  const data = buildMissionTemplateData({ ...source, typeLabel: TYPE_LABELS.get(source.mission.type) || '' });
  // Réseau de froid : boucles froid_avancement, froid_constats, froid_essais, froid_points, froid_photos.
  Object.assign(data, await contexteFroidPourModele(missionId, visitId).catch(() => ({})));
  const dir = await extract(template.file_uri);
  try {
    for (const part of await textParts(dir)) {
      const xml = await FileSystem.readAsStringAsync(part);
      await FileSystem.writeAsStringAsync(part, renderTemplateXml(xml, data));
    }
    const outDir = `${FileSystem.documentDirectory}metra-missions/rapports/`;
    await ensureDir(outDir);
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}h${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const output = `${outDir}${fileSafe(template.label)}_${fileSafe(source.mission.label || source.mission.reference || 'Mission')}${visitId ? '_visite' : ''}_${stamp}.docx`;
    await zip(native(dir), native(output)); // même appel que le rapport Word METRA (dossier racine)
    if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(output, { mimeType: DOCX_MIME, dialogTitle: template.label });
    return { uri: output, name: output.split('/').pop() };
  } finally {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

/**
 * Modèle Excel : si ses balises sont les champs d'une trame, une copie par
 * fiche de cette trame (une par installation, par SST…) ; sinon une seule
 * copie avec les données de la Mission. Plusieurs copies : un .zip partagé.
 */
async function genererDepuisModeleExcel(template, missionId, { share = true, visitId = null } = {}) {
  const source = scopeTemplateSource(await lireSourceModeleWord(missionId), visitId);
  if (!source.mission) throw new Error('Mission introuvable.');
  const data = buildMissionTemplateData({ ...source, typeLabel: TYPE_LABELS.get(source.mission.type) || '' });
  let tags = [];
  try { tags = JSON.parse(template.tags_json || '[]'); } catch { tags = []; }
  const cle = trameDuModele(tags, data.trames.map((t) => ({ cle: t.cle, champs: t.fiches.length ? Object.keys(t.fiches[0]) : [] })));
  const fiches = cle ? (data[cle] || []) : [];
  const portees = fiches.length
    ? fiches.map((f) => ({ nom: f.cible || template.label, data: { ...data, ...f, ...(f.__brut || {}), fiche: f } }))
    : [{ nom: source.mission.label || source.mission.reference || 'Mission', data }];
  const outDir = `${FileSystem.documentDirectory}metra-missions/rapports/`;
  await ensureDir(outDir);
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}h${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const lot = portees.length > 1 ? `${outDir}${fileSafe(template.label)}_${stamp}/` : outDir;
  await ensureDir(lot);
  const fichiers = [];
  const vides = new Set();
  for (const [i, portee] of portees.entries()) {
    const dir = await extract(template.file_uri);
    try {
      const shared = await lireSiExiste(`${dir}xl/sharedStrings.xml`);
      for (const path of await feuillesXlsx(dir)) {
        const r = remplirFeuilleXlsx(await FileSystem.readAsStringAsync(path), shared, portee.data);
        r.vides.forEach((v) => vides.add(v));
        await FileSystem.writeAsStringAsync(path, r.xml);
      }
      const wb = `${dir}xl/workbook.xml`;
      await FileSystem.writeAsStringAsync(wb, activerRecalcul(await FileSystem.readAsStringAsync(wb)));
      // Formules recalculées à l'ouverture (fullCalcOnLoad) ; calcChain gardé, sinon Excel répare.
      const output = `${lot}${fileSafe(template.label)}_${String(i + 1).padStart(2, '0')}_${fileSafe(portee.nom)}${portees.length > 1 ? '' : `_${stamp}`}.xlsx`;
      await zip(native(dir), native(output));
      fichiers.push(output);
    } finally {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
  }
  let uri = fichiers[0];
  let mime = XLSX_MIME;
  if (fichiers.length > 1) {
    uri = `${outDir}${fileSafe(template.label)}_${stamp}.zip`;
    await zip(native(lot), native(uri));
    mime = 'application/zip';
  }
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: mime, dialogTitle: template.label });
  return { uri, name: uri.split('/').pop(), copies: fichiers.length, sansValeur: [...vides] };
}

export async function supprimerFichierModeleWord(fileUri) {
  if (fileUri) await FileSystem.deleteAsync(fileUri, { idempotent: true });
}

export const MODELES_WORD_DIR = TEMPLATE_DIR;
