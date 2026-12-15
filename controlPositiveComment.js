import { defaultPointPresets } from './tramePointPresets.js';
import { lignesReleve, lireLigneReleve } from './releveMultiligne.js';

/** A slash is the historical export placeholder, not a user observation. */
export function commentaireControleVide(value) {
  return value == null || ['', '/'].includes(String(value).trim());
}

function libelleControle(field) {
  return String(field?.label || field?.cle || '').trim();
}

function estReleve(field, sectionCode) {
  return field?.type === 'champ' || field?.temperature === true
    || field?.numericIndex === true || field?.meterSource === true
    || Boolean(field?.numeric)
    || /^(?:releves|remar-releves)\./.test(String(sectionCode || ''));
}

function estValeurMesuree(value) {
  // Some older conformity fields store a pressure/temperature in commentaire
  // without a numeric flag. Keep the existing observation exactly, including
  // grouped readings, thousands separators, zero and an explicitly entered
  // inspection date. Parsing here is only for preservation, never conversion.
  const lines = lignesReleve(value);
  return lines.length > 0 && lines.every(line => {
    if (/^(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}|\d{4}-\d{2}-\d{2})$/.test(line)) return true;
    const reading = lireLigneReleve(line);
    return reading && /^[-+]?\d+(?:[.,]\d+)?$/.test(reading.valeur)
      && /^(?:°\s*[CF]|bar|mbar|Pa|kPa|MPa|pH|%|kW|MW|kWh|MWh|m[³3]|L|l|m[³3]\/h|l\/h)?$/i.test(reading.unite);
  });
}

/** Called only after an explicit S action; never from an import or a report. */
export function commentaireSatisfaisantControle(field, sectionCode) {
  // Meter indices, temperatures, pH and dates remain observations to enter.
  // Marking a control S must never manufacture a reading.
  if (estReleve(field, sectionCode)) return '';
  const preset = field?.presets?.S?.find(item => !commentaireControleVide(item?.commentaire));
  if (preset) return String(preset.commentaire);
  const label = libelleControle(field);
  return label ? defaultPointPresets(label).S[0].commentaire : '';
}

export function estCommentaireAutomatiqueControle(field, sectionCode, commentaire, avis = 'S') {
  if (commentaireControleVide(commentaire)) return false;
  const text = String(commentaire).trim();
  const known = (field?.presets?.[avis] || []).map(item => item?.commentaire);
  const label = libelleControle(field);
  if (label) known.push(...(defaultPointPresets(label)[avis] || []).map(item => item.commentaire));
  if (avis === 'S') {
    known.push(commentaireSatisfaisantControle(field, sectionCode),
      'Présent', 'Correct', 'Conforme', 'Bon état', 'RAS', 'Conforme à la réglementation');
    if (label) known.push(`${label} : contrôle satisfaisant au point examiné.`);
  } else {
    known.push({ 'S.O': 'Sans objet', 'N.R': 'Non relevé', 'N.V': 'Non visible' }[avis]);
  }
  return known.some(value => value != null && String(value).trim() === text);
}

/** `avis` is the previous opinion. Keep free observations exactly as entered. */
export function commentairePourAvisS({ field, sectionCode, avis, commentaire } = {}) {
  if (!commentaireControleVide(commentaire)) {
    // Measurements are data even if their previous opinion was N.S.
    if (estReleve(field, sectionCode) || estValeurMesuree(commentaire)) return commentaire;
    // A previous N.S comment describes the anomaly being cleared. Other
    // manually entered observations (including a number or several lines) stay.
    if (avis !== 'N.S' && !(['N.R', 'S.O', 'N.V'].includes(avis)
      && estCommentaireAutomatiqueControle(field, sectionCode, commentaire, avis))) return commentaire;
  }
  return commentaireSatisfaisantControle(field, sectionCode);
}

/** Bulk S may fill a missing opinion or repair an explicitly selected empty S. */
export function peutCompleterAvisS({ field, sectionCode, avis, commentaire } = {}) {
  if (field?.type === 'champ') return false;
  const actuel = String(avis ?? '').trim();
  return !actuel || (actuel === 'S' && commentaireControleVide(commentaire)
    && Boolean(commentaireSatisfaisantControle(field, sectionCode)));
}
