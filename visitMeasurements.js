import { canonicalKnownCode } from './intranetStorageAliases.js';

/** Décimales saisies librement, sans arrondi ni changement silencieux d'unité. */
export function normalizeMeasurementInput(value) {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) return '';
  const text = raw.replace(/\.$/, '');
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) || !Number.isFinite(Number(text))) {
    throw new Error('Complète la valeur numérique avant de quitter ce champ.');
  }
  return /^[+-]?\./.test(text) ? text.replace('.', '0.') : text;
}

/** Une valeur explicitement effacée prime toujours sur une ancienne variante. */
export function mapMeasurementFields(rows = []) {
  const result = {};
  for (const row of rows) {
    if (row?.section_code && row?.cle) {
      const key = `${canonicalKnownCode(row.section_code)}||${row.cle}`;
      if (!Object.prototype.hasOwnProperty.call(result, key)
          || row.section_code === canonicalKnownCode(row.section_code)) result[key] = row.valeur ?? '';
    }
  }
  return result;
}

/** Les anciens Excel pouvaient ranger une mesure seule dans le commentaire. */
export function legacyMeasurementValue(comment) {
  const match = /^\s*([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))\s*(?:°\s*C|pH)?\s*$/i.exec(String(comment ?? ''));
  return match ? normalizeMeasurementInput(match[1]) : null;
}

export function measurementReportComment(value, comment, explicitMeasurement = false) {
  const text = String(comment ?? '').trim();
  const mesure = String(value ?? '').trim();
  if (!explicitMeasurement) return text;
  // Ne ressuscite pas une ancienne valeur numérique après « Effacer ».
  if (legacyMeasurementValue(text) != null) return mesure;
  return [mesure, text].filter(Boolean).join('\n');
}
