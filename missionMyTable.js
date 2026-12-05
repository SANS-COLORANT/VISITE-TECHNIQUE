/**
 * « Mon tableau Excel » (lot 3) : modèle pur, testable sous Node.
 * On importe une fois son classeur de suivi, on associe chaque colonne à une
 * donnée METRA, et chaque visite y ajoute ses lignes. Le classeur est modifié
 * directement dans son XML (feuille, tableau) : mise en forme, formules,
 * largeurs, couleurs et autres feuilles restent intactes. Les nouvelles lignes
 * reprennent le style de la dernière ligne remplie ; une ligne dont
 * l'identifiant existe déjà est mise à jour au lieu d'être dupliquée.
 */
import { CLEAN_TABLES } from './missionCleanData.js';

// --- Références de cellules -------------------------------------------------
export function columnLetter(index) {
  let n = index + 1;
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

export function columnIndex(letters) {
  let n = 0;
  for (const ch of String(letters).toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function splitRef(ref) {
  const m = /^([A-Z]+)(\d+)$/i.exec(String(ref || ''));
  return m ? { col: columnIndex(m[1]), row: Number(m[2]) } : null;
}

// --- XML minimal ------------------------------------------------------------
const unescape = (s) => String(s)
  .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
export const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag); return m ? m[1] : null; };

/** Textes partagés (xl/sharedStrings.xml), y compris les textes enrichis. */
export function readSharedStrings(xml = '') {
  const out = [];
  const re = /<si>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = re.exec(xml))) out.push(unescape([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('')));
  return out;
}

function cellText(cellXml, shared) {
  const t = attr(cellXml, 't');
  if (t === 'inlineStr') return unescape([...cellXml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''));
  const v = /<v>([\s\S]*?)<\/v>/.exec(cellXml)?.[1];
  if (v === undefined) return '';
  if (t === 's') return shared[Number(v)] ?? '';
  return unescape(v);
}

/** Lignes de la feuille : { r, attrs, cells: Map(col → { xml, s, text }) }. */
export function parseSheet(sheetXml, shared = []) {
  const start = sheetXml.indexOf('<sheetData');
  const end = sheetXml.indexOf('</sheetData>');
  const selfClosing = /<sheetData\s*\/>/.exec(sheetXml);
  if (start < 0 || (end < 0 && !selfClosing)) throw new Error('Feuille Excel illisible (sheetData manquant).');
  const open = sheetXml.indexOf('>', start) + 1;
  const body = end < 0 ? '' : sheetXml.slice(open, end);
  const rows = new Map();
  const re = /<row\b([^>]*?)(\/>|>([\s\S]*?)<\/row>)/g;
  let m;
  while ((m = re.exec(body))) {
    const r = Number(attr(m[1], 'r'));
    const cells = new Map();
    const cre = /<c\b([^>]*?)(\/>|>([\s\S]*?)<\/c>)/g;
    let c;
    while ((c = cre.exec(m[3] || ''))) {
      const ref = splitRef(attr(c[1], 'r'));
      if (!ref) continue;
      cells.set(ref.col, { xml: c[0], s: attr(c[1], 's'), t: attr(c[1], 't'), text: cellText(c[0], shared), hasFormula: /<f[\s>]/.test(c[0]) });
    }
    rows.set(r, { r, attrs: m[1].replace(/\s(r|spans)="[^"]*"/g, ''), cells });
  }
  return { rows, before: sheetXml.slice(0, selfClosing ? selfClosing.index : start), after: sheetXml.slice(selfClosing ? selfClosing.index + selfClosing[0].length : end + '</sheetData>'.length) };
}

/** En-têtes : la ligne demandée, ou la première ligne d'au moins deux textes. */
export function readHeaders(sheetXml, shared = [], headerRow = null) {
  const { rows } = parseSheet(sheetXml, shared);
  const rowNums = [...rows.keys()].sort((a, b) => a - b);
  const pick = headerRow ?? rowNums.find((r) => [...rows.get(r).cells.values()].filter((c) => c.text.trim()).length >= 2) ?? rowNums[0] ?? 1;
  const row = rows.get(pick);
  const headers = row ? [...row.cells.entries()].filter(([, c]) => c.text.trim()).sort((a, b) => a[0] - b[0]).map(([col, c]) => ({ col, letter: columnLetter(col), label: c.text.trim() })) : [];
  return { headerRow: pick, headers };
}

// --- Association colonne ↔ donnée METRA ---------------------------------------
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const SYNONYMS = Object.freeze({
  id: ['identifiant', 'id', 'ref metra', 'reference metra', 'cle'],
  intitule: ['intitule', 'designation', 'libelle', 'reserve', 'observation', 'constat', 'description courte', 'objet', 'remarque'],
  description: ['description', 'detail', 'commentaire', 'commentaires'],
  site: ['site', 'batiment', 'ouvrage', 'adresse'],
  local: ['local', 'localisation', 'zone', 'piece', 'emplacement', 'niveau'],
  entreprise: ['entreprise', 'lot', 'societe', 'titulaire', 'responsable', 'intervenant'],
  responsable: ['responsable', 'qui', 'porteur', 'entreprise', 'pilote'],
  statut: ['statut', 'etat', 'avancement', 'situation'],
  priorite: ['priorite', 'urgence', 'criticite', 'gravite'],
  echeance: ['echeance', 'delai', 'date limite', 'date prevue', 'pour le'],
  constat: ['date de constat', 'date constat', 'date', 'date visite', 'constate le'],
  levee: ['date de levee', 'levee', 'date levee', 'leve le', 'date de cloture'],
  cloture: ['date de cloture', 'cloture', 'clos le', 'realise le'],
  photos: ['photos', 'photo', 'image', 'illustration'],
  type: ['type', 'nature', 'categorie'],
  visite: ['visite', 'reunion', 'cr', 'compte rendu'],
  mission: ['mission', 'affaire', 'projet', 'operation', 'dossier'],
  grandeur: ['grandeur', 'mesure', 'parametre', 'point de mesure'],
  valeur: ['valeur', 'resultat', 'mesure relevee'],
  unite: ['unite', 'u'],
  equipement: ['equipement', 'materiel', 'appareil'],
  controle: ['controle', 'conformite', 'conforme', 'avis'],
  cout: ['cout', 'montant', 'prix', 'budget'],
  fichier: ['fichier', 'nom de fichier', 'photo'],
  libelle: ['libelle', 'legende', 'titre'],
  role: ['role', 'avant apres'],
  date: ['date'],
});

/** Champs METRA proposés pour un type de lignes (réserves, actions, mesures…). */
export function fieldsFor(entity) {
  return (CLEAN_TABLES[entity] || CLEAN_TABLES.points).columns.map(([key, label]) => ({ key, label }));
}

/** Propose une association par libellé ; chaque donnée METRA au plus une fois. */
export function suggestMapping(headers, entity) {
  const fields = fieldsFor(entity);
  const used = new Set();
  const mapping = {};
  const score = (header, field) => {
    const h = norm(header);
    if (h === norm(field.label)) return 100;
    const syns = SYNONYMS[field.key] || [];
    if (syns.includes(h)) return 90 - syns.indexOf(h);
    if (syns.some((s) => s.length > 3 && h.includes(s))) return 50;
    return 0;
  };
  const pairs = [];
  for (const h of headers) for (const f of fields) { const s = score(h.label, f); if (s) pairs.push([s, h.col, f.key]); }
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [, col, key] of pairs) {
    if (mapping[col] !== undefined || used.has(key)) continue;
    mapping[col] = key;
    used.add(key);
  }
  return mapping;
}

// --- Écriture des lignes --------------------------------------------------------
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
/** « 06/12/2026 » → numéro de série Excel (date), sinon null. */
export function frDateToSerial(text) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(text || ''));
  if (!m) return null;
  return Math.round((Date.UTC(+m[3], +m[2] - 1, +m[1]) - EXCEL_EPOCH) / 86400000);
}

/**
 * Styles de cellule au format date (xl/styles.xml) : une colonne vide mais
 * formatée en date reçoit un numéro de série, pas un texte.
 */
export function dateStyleIds(stylesXml = '') {
  const custom = new Map([...String(stylesXml).matchAll(/<numFmt\b[^>]*>/g)].map((m) => [Number(attr(m[0], 'numFmtId')), unescape(attr(m[0], 'formatCode') || '')]));
  const isDate = (id) => (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[dmy]/i.test((custom.get(id) || '').replace(/"[^"]*"|\[[^\]]*\]/g, ''));
  const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(String(stylesXml))?.[1] || '';
  const out = new Set();
  [...xfs.matchAll(/<xf\b[^>]*>/g)].forEach((m, i) => { if (isDate(Number(attr(m[0], 'numFmtId') || 0))) out.add(String(i)); });
  return out;
}

function cellXml(col, row, value, model, dateStyles) {
  const ref = `${columnLetter(col)}${row}`;
  const s = model?.s ? ` s="${model.s}"` : '';
  if (value === null || value === undefined || value === '') return `<c r="${ref}"${s}/>`;
  // Une colonne de dates dans le modèle (nombre stylé) reçoit un numéro de série : le format date est gardé.
  const serial = typeof value === 'string' ? frDateToSerial(value) : null;
  const numericModel = model && (!model.t || model.t === 'n') && /^\d+(\.\d+)?$/.test(model.text);
  if (serial !== null && (numericModel || (model?.s && dateStyles?.has(String(model.s))))) return `<c r="${ref}"${s}><v>${serial}</v></c>`;
  if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${ref}"${s}><v>${value}</v></c>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
}

function rowXml(row) {
  const cells = [...row.cells.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c.xml).join('');
  return cells ? `<row r="${row.r}"${row.attrs}>${cells}</row>` : `<row r="${row.r}"${row.attrs}/>`;
}

/**
 * Ajoute ou met à jour des lignes. mapping : { colonne(index) → clé METRA }.
 * keyField (souvent 'id') : si la colonne associée contient déjà l'identifiant,
 * la ligne est mise à jour. Renvoie { xml, added, updated, lastRow }.
 */
export function upsertRows(sheetXml, { shared = [], headerRow, mapping, records, keyField = 'id', dateStyles = new Set() }) {
  const sheet = parseSheet(sheetXml, shared);
  const { rows } = sheet;
  const cols = Object.keys(mapping).map(Number).filter((c) => mapping[c]);
  if (!cols.length) throw new Error('Aucune colonne associée à une donnée METRA.');
  const keyCol = cols.find((c) => mapping[c] === keyField);
  const filled = (r) => cols.some((c) => (rows.get(r)?.cells.get(c)?.text || '').trim());
  const dataRows = [...rows.keys()].filter((r) => r > headerRow && filled(r)).sort((a, b) => a - b);
  let lastData = dataRows.length ? dataRows[dataRows.length - 1] : headerRow;
  const modelRow = rows.get(dataRows.length ? lastData : headerRow + 1) || null;
  const byKey = new Map();
  if (keyCol !== undefined) for (const r of dataRows) { const k = rows.get(r).cells.get(keyCol)?.text; if (k) byKey.set(k, r); }
  let added = 0;
  let updated = 0;
  for (const rec of records) {
    let r = keyCol !== undefined && rec[keyField] ? byKey.get(String(rec[keyField])) : undefined;
    if (r) updated += 1;
    else { r = lastData + 1; lastData = r; added += 1; if (keyCol !== undefined && rec[keyField]) byKey.set(String(rec[keyField]), r); }
    const row = rows.get(r) || { r, attrs: modelRow?.attrs || '', cells: new Map() };
    for (const c of cols) {
      const existing = row.cells.get(c);
      if (existing?.hasFormula) continue; // une formule de l'utilisateur n'est jamais écrasée
      const model = existing?.s ? existing : modelRow?.cells.get(c) || existing || null;
      const value = rec[mapping[c]];
      row.cells.set(c, { xml: cellXml(c, r, value, model, dateStyles), s: model?.s || null, t: null, text: value === null || value === undefined ? '' : String(value), hasFormula: false });
    }
    // Les formules de la ligne modèle (totaux, calculs) sont recopiées sur les nouvelles lignes,
    // et ses autres cellules y laissent leur style (bordures, fond) sans valeur.
    if (!rows.has(r) && modelRow) {
      for (const [c, cell] of modelRow.cells) {
        if (row.cells.has(c)) continue;
        if (!cell.hasFormula) {
          if (cell.s) row.cells.set(c, { xml: `<c r="${columnLetter(c)}${r}" s="${cell.s}"/>`, s: cell.s, t: null, text: '', hasFormula: false });
          continue;
        }
        const f = /<f>([\s\S]*?)<\/f>/.exec(cell.xml)?.[1];
        if (!f) continue;
        const shifted = f.replace(/(?<![A-Za-z_])([A-Z]{1,3})(\$?)(\d+)(?![\d(A-Za-z_])/g, (all, L, dollar, n) => (dollar ? all : `${L}${Number(n) + (r - modelRow.r)}`));
        row.cells.set(c, { xml: `<c r="${columnLetter(c)}${r}"${cell.s ? ` s="${cell.s}"` : ''}><f>${shifted}</f></c>`, s: cell.s, t: null, text: '', hasFormula: true });
      }
    }
    rows.set(r, row);
  }
  const body = [...rows.keys()].sort((a, b) => a - b).map((r) => rowXml(rows.get(r))).join('');
  let xml = `${sheet.before}<sheetData>${body}</sheetData>${sheet.after}`;
  const maxRow = Math.max(...rows.keys());
  const maxCol = Math.max(...[...rows.values()].flatMap((row) => [...row.cells.keys()]), 0);
  xml = xml.replace(/<dimension ref="[^"]*"\s*\/>/, `<dimension ref="A1:${columnLetter(maxCol)}${maxRow}"/>`);
  return { xml, added, updated, lastRow: lastData };
}

/** Étend un tableau Excel (xl/tables/tableN.xml) qui couvre l'en-tête jusqu'à la dernière ligne. */
export function extendTableRef(tableXml, headerRow, lastRow) {
  const ref = attr(/<table\b[^>]*>/.exec(tableXml)?.[0] || '', 'ref');
  const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(ref || '');
  if (!m || Number(m[2]) !== headerRow || Number(m[4]) >= lastRow) return tableXml;
  const next = `${m[1]}${m[2]}:${m[3]}${lastRow}`;
  return tableXml.replace(`ref="${ref}"`, `ref="${next}"`).replace(/(<autoFilter\b[^>]*\sref=")[^"]*"/, `$1${next}"`);
}

/** Feuille → chemin de la partie XML, d'après workbook.xml et ses relations. */
export function sheetPaths(workbookXml, relsXml) {
  const rels = new Map([...relsXml.matchAll(/<Relationship\b[^>]*>/g)].map((x) => [attr(x[0], 'Id'), attr(x[0], 'Target')]));
  return [...workbookXml.matchAll(/<sheet\b[^>]*>/g)].map((x) => {
    const target = rels.get(attr(x[0], 'r:id')) || '';
    return { name: unescape(attr(x[0], 'name') || ''), path: target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}` };
  });
}

/** Tableaux (ListObjects) d'une feuille, d'après ses relations. */
export function sheetTablePaths(sheetRelsXml = '') {
  return [...sheetRelsXml.matchAll(/<Relationship\b[^>]*>/g)]
    .filter((x) => /\/table"/.test(x[0]) || /relationships\/table/.test(attr(x[0], 'Type') || ''))
    .map((x) => `xl/tables/${String(attr(x[0], 'Target')).split('/').pop()}`);
}

/** Recalcul complet à l'ouverture : les formules recopiées n'ont pas encore de valeur. */
export function setFullCalcOnLoad(workbookXml) {
  if (/<calcPr\b[^>]*fullCalcOnLoad=/.test(workbookXml)) return workbookXml.replace(/fullCalcOnLoad="[^"]*"/, 'fullCalcOnLoad="1"');
  if (/<calcPr\b/.test(workbookXml)) return workbookXml.replace(/<calcPr\b/, '<calcPr fullCalcOnLoad="1"');
  // Ordre imposé par le schéma : … sheets, externalReferences, definedNames, calcPr, …
  for (const anchor of ['</definedNames>', '</externalReferences>', '</sheets>']) {
    if (workbookXml.includes(anchor)) return workbookXml.replace(anchor, `${anchor}<calcPr fullCalcOnLoad="1"/>`);
  }
  return workbookXml;
}

// --- L'association voyage avec le classeur ----------------------------------------
// Rangée dans les propriétés personnalisées du fichier (docProps/custom.xml) : on
// partage le classeur, le collègue l'importe, l'association est retrouvée.
const PROP_NAME = 'METRA_association';
const FMTID = '{D5CDD505-2E9C-101B-9397-08002B2CF9AE}';
const CHUNK = 240; // Excel affiche 255 caractères au plus par propriété texte

/** { entity, headerRow, sheetName, keyField, mapping } → texte compact « v1|points|1|Feuil1|id|A=id;B=intitule ». */
export function encodeMapping({ entity = 'points', headerRow = 1, sheetName = '', keyField = 'id', mapping = {} }) {
  const cols = Object.keys(mapping).map(Number).filter((c) => mapping[c]).sort((a, b) => a - b);
  const clean = (s) => String(s || '').replace(/[|;=]/g, ' ');
  return ['v1', entity, headerRow, clean(sheetName), keyField, cols.map((c) => `${columnLetter(c)}=${mapping[c]}`).join(';')].join('|');
}

export function decodeMapping(text) {
  const parts = String(text || '').split('|');
  if (parts[0] !== 'v1' || parts.length < 6) return null;
  const mapping = {};
  for (const pair of parts.slice(5).join('|').split(';')) {
    const [letter, key] = pair.split('=');
    if (/^[A-Z]{1,3}$/.test(letter || '') && key) mapping[columnIndex(letter)] = key;
  }
  const entity = CLEAN_TABLES[parts[1]] ? parts[1] : 'points';
  return { entity, headerRow: Number(parts[2]) || 1, sheetName: parts[3] || '', keyField: parts[4] || 'id', mapping };
}

/** Lit l'association rangée dans docProps/custom.xml (en morceaux _1, _2…). */
export function readCustomMapping(customXml = '') {
  const pieces = [];
  for (const m of String(customXml).matchAll(/<property\b[^>]*name="([^"]*)"[^>]*>[\s\S]*?<vt:lpwstr>([\s\S]*?)<\/vt:lpwstr>[\s\S]*?<\/property>/g)) {
    const p = new RegExp(`^${PROP_NAME}(?:_(\\d+))?$`).exec(m[1]);
    if (p) pieces.push([Number(p[1] || 1), unescape(m[2])]);
  }
  return pieces.length ? decodeMapping(pieces.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('')) : null;
}

/** Écrit (ou remplace) l'association dans docProps/custom.xml, en gardant les autres propriétés. */
export function writeCustomMapping(customXml, encoded) {
  const base = customXml && /<Properties\b/.test(customXml) ? customXml
    : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>';
  const kept = base.replace(new RegExp(`<property\\b[^>]*name="${PROP_NAME}(?:_\\d+)?"[^>]*>[\\s\\S]*?<\\/property>`, 'g'), '');
  let pid = Math.max(1, ...[...kept.matchAll(/\spid="(\d+)"/g)].map((m) => Number(m[1])));
  const chunks = [];
  for (let i = 0; i < encoded.length; i += CHUNK) chunks.push(encoded.slice(i, i + CHUNK));
  const props = chunks.map((c, i) => `<property fmtid="${FMTID}" pid="${++pid}" name="${PROP_NAME}${chunks.length > 1 ? `_${i + 1}` : ''}"><vt:lpwstr>${xmlEscape(c)}</vt:lpwstr></property>`).join('');
  return /<\/Properties>/.test(kept) ? kept.replace('</Properties>', `${props}</Properties>`) : kept.replace(/<Properties\b([^>]*)\/>/, `<Properties$1>${props}</Properties>`);
}

/** Déclare docProps/custom.xml dans [Content_Types].xml et _rels/.rels si besoin. */
export function declareCustomPart(contentTypesXml, rootRelsXml) {
  const ct = /PartName="\/docProps\/custom\.xml"/.test(contentTypesXml) ? contentTypesXml
    : contentTypesXml.replace('</Types>', '<Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>');
  const ids = [...rootRelsXml.matchAll(/\sId="([^"]*)"/g)].map((m) => m[1]);
  let n = ids.length + 1;
  while (ids.includes(`rId${n}`)) n += 1;
  const rels = /Target="\/?docProps\/custom\.xml"/.test(rootRelsXml) ? rootRelsXml
    : rootRelsXml.replace('</Relationships>', `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>`);
  return { contentTypes: ct, rels };
}
