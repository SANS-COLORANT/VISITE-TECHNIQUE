import { MINI_CHAUFFERIE_EXTRA_FIELDS, isMiniChaufferieTrame } from './miniChaufferieIntranet.js';
import { legacyMeasurementValue } from './visitMeasurements.js';

/** Additional, reversible METRA sheet. The official ICPE workbook and its
 * fixed cells remain unchanged; this is not an invented official MINI model. */
export const MINI_CHAUFFERIE_SHEET = 'MINI_CHAUFFERIE_METRA';
const TITLE = 'METRA MINI-CHAUFFERIE';
const VERSION = 1;
const HEADERS = ['Section', 'Champ', 'Type', 'Valeur', 'Avis', 'Commentaire'];
const OPINIONS = new Set(['', 'S', 'N.S', 'N.R', 'S.O', 'N.V']);
const text = value => value == null ? '' : String(value);
const key = (section, field) => `${section}||${field}`;

export function ajouterAnnexeMiniChaufferie(wb, trame, champs, controles, XLSX) {
  if (trame?.id !== 'icpe_v1' || !isMiniChaufferieTrame({ nom: trame.nom })) return false;
  const fields = new Map((champs || []).map(row => [key(row.section_code, row.cle), row.valeur]));
  const controls = new Map((controles || []).map(row => [key(row.section_code, row.cle), row]));
  const rows = [[TITLE, VERSION], HEADERS,
    ...MINI_CHAUFFERIE_EXTRA_FIELDS.map(field => {
      const id = key(field.sectionCode, field.cle);
      const control = controls.get(id);
      // Old MINI imports could keep a measurement-only answer in the control
      // comment. Expose that value in the annex before the parser creates an
      // explicit field; otherwise the next report would treat it as erased.
      // An existing empty field remains an intentional clearing.
      const value = fields.has(id) ? fields.get(id)
        : field.temperature ? legacyMeasurementValue(control?.commentaire) : '';
      return [field.sectionCode, field.cle, field.type,
        text(value), text(control?.avis), text(control?.commentaire)];
    }),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [{ wch: 38 }, { wch: 48 }, { wch: 12 }, { wch: 40 }, { wch: 10 }, { wch: 64 }];
  if (wb.Sheets[MINI_CHAUFFERIE_SHEET]) wb.Sheets[MINI_CHAUFFERIE_SHEET] = sheet;
  else XLSX.utils.book_append_sheet(wb, sheet, MINI_CHAUFFERIE_SHEET);
  return true;
}

export function analyserAnnexeMiniChaufferie(wb, definition, XLSX) {
  const sheet = wb?.Sheets?.[MINI_CHAUFFERIE_SHEET];
  if (!sheet) return null;
  if (definition?.id !== 'icpe_v1') throw new Error('Annexe MINI-CHAUFFERIE incompatible avec la trame du classeur.');
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
  if (rows[0]?.[0] !== TITLE || Number(rows[0]?.[1]) !== VERSION
      || HEADERS.some((label, index) => rows[1]?.[index] !== label))
    throw new Error('Annexe MINI-CHAUFFERIE : format ou version non reconnu.');
  const allowed = new Map(MINI_CHAUFFERIE_EXTRA_FIELDS.map(field => [key(field.sectionCode, field.cle), field]));
  const seen = new Set(), champs = [], controles = [];
  for (const [index, row] of rows.slice(2).entries()) {
    if (!row.some(value => text(value).trim())) continue;
    const id = key(text(row[0]), text(row[1]));
    const field = allowed.get(id);
    if (!field || text(row[2]) !== field.type || seen.has(id))
      throw new Error(`Annexe MINI-CHAUFFERIE : champ inconnu, type incorrect ou doublon à la ligne ${index + 3}.`);
    seen.add(id);
    const valeur = text(row[3]), avis = text(row[4]).trim(), commentaire = text(row[5]);
    if (!OPINIONS.has(avis) || (field.type !== 'controle' && (avis || commentaire)))
      throw new Error(`Annexe MINI-CHAUFFERIE : avis ou commentaire invalide à la ligne ${index + 3}.`);
    // Keep an explicit empty value: an erased measurement is not a request to
    // resurrect its old value from a control comment on the next export.
    champs.push({ sectionCode: field.sectionCode, cle: field.cle, valeur });
    if (field.type === 'controle') controles.push({ sectionCode: field.sectionCode, cle: field.cle, avis, commentaire });
  }
  return { champs, controles, marker: { version: VERSION, nom: 'MINI-CHAUFFERIE' } };
}
