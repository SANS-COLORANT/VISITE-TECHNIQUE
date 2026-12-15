/**
 * Text-only diagnostics for an explicit Intranet send. Keep the legacy
 * one-line error list for progress/site summaries and retain every reason
 * separately for the client report. Never retain an Error/HTTP object: it
 * may contain a request body, authentication headers or a stack trace.
 */
const PREVIEW_ITEMS = 6;
const PREVIEW_LINE_LENGTH = 240;

function diagnosticText(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/\r\n?/g, '\n').trim()
    .replace(/\b(authorization|proxy-authorization|cookie|set-cookie)\s*[:=]\s*[^\n]*/gi, '$1: [masqué]')
    .replace(/\b(Bearer|DPoP)\s+[A-Za-z0-9._~+\/=\-]+/gi, '$1 [masqué]')
    .replace(/\b(access[_-]?token|refresh[_-]?token|client[_-]?secret|password|private[_-]?key)\b["']?\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;}]+)/gi, '$1=[masqué]');
}

function uniqueReasons(values) {
  return [...new Set((Array.isArray(values) ? values : []).map(diagnosticText).filter(Boolean))];
}

function firstLine(value) {
  return diagnosticText(value).split('\n')[0];
}

function previewLine(value) {
  const text = firstLine(value);
  const points = [...text];
  return points.length > PREVIEW_LINE_LENGTH
    ? points.slice(0, PREVIEW_LINE_LENGTH - 1).join('') + '…' : text;
}

/** Only explicit validation messages are copied from a persisted server row. */
export function serverViolationMessages(row) {
  try {
    const values = JSON.parse(row?.violations_json || '[]');
    if (!Array.isArray(values)) return [];
    return uniqueReasons(values.map(value => [diagnosticText(value?.path), diagnosticText(value?.message)]
      .filter(Boolean).join(' · ')));
  } catch { return []; }
}

/** Additive report data; enErreur remains an array of summary strings. */
export function appendClientSyncError(bilan, visitLabel, error) {
  const label = diagnosticText(visitLabel) || 'Visite';
  const message = diagnosticText(error?.message) || diagnosticText(error) || 'Visite non envoyable';
  const detail = {
    index: bilan.enErreur.length,
    label,
    message,
    issues: uniqueReasons(error?.issues),
    remoteCriteriaDiagnostic: diagnosticText(error?.remoteCriteriaDiagnostic),
  };
  bilan.enErreur.push(`${firstLine(label)} : ${firstLine(message)}`);
  if (!Array.isArray(bilan.erreursDetaillees)) bilan.erreursDetaillees = [];
  bilan.erreursDetaillees.push(detail);
  return detail;
}

function errorReport(detail, fallback) {
  if (!detail) return `• ${diagnosticText(fallback)}`;
  const allReasons = uniqueReasons(detail.issues);
  let message = diagnosticText(detail.message);
  // serverFeedback appends its first violation to the HTTP summary. In the
  // complete report it belongs in the numbered list, exactly once.
  const repeatedSuffix = allReasons.find(issue => message.endsWith(` · ${issue}`));
  if (repeatedSuffix) message = message.slice(0, -(` · ${repeatedSuffix}`).length);
  const reasons = allReasons.filter(issue => issue !== message);
  return [
    `• ${diagnosticText(detail.label)} : ${message}`,
    ...reasons.map((issue, index) => `  ${index + 1}. ${issue}`),
    detail.remoteCriteriaDiagnostic
      ? `\nRéférentiel Intranet (critères seulement) :\n${diagnosticText(detail.remoteCriteriaDiagnostic)}` : null,
  ].filter(Boolean).join('\n');
}

function listSection(title, values, preview = false) {
  if (!values.length) return null;
  const selected = preview ? values.slice(0, PREVIEW_ITEMS) : values;
  return [
    `${title} :`,
    ...selected.map(value => `• ${preview ? previewLine(value) : diagnosticText(value)}`),
    preview && values.length > selected.length ? `• … ${values.length - selected.length} autre(s)` : null,
  ].filter(Boolean).join('\n');
}

/** A bounded initial view and a complete selectable/shareable report. */
export function buildClientSyncReport(bilan, { unresolved = 0 } = {}) {
  const sent = Array.isArray(bilan?.envoyees) ? bilan.envoyees : [];
  const pending = Array.isArray(bilan?.enAttente) ? bilan.enAttente : [];
  const confirmations = Array.isArray(bilan?.aConfirmer) ? bilan.aConfirmer : [];
  const errors = Array.isArray(bilan?.enErreur) ? bilan.enErreur : [];
  const header = [
    `${sent.length}/${Number(bilan?.total || 0)} visite(s) confirmée(s) par l’Intranet.`,
    unresolved ? `${unresolved} visite(s) ont un local Intranet à choisir explicitement, avant leur premier envoi.` : null,
    pending.length ? `${pending.length} visite(s) en attente de confirmation, toujours en gris.` : null,
    bilan?.enCours ? `${bilan.enCours} visite(s) encore en cours : termine-les pour les envoyer.` : null,
  ].filter(Boolean);
  const title = errors.length || confirmations.length || unresolved
    ? 'Bilan : des visites restent à vérifier'
    : pending.length ? 'Envois en attente de confirmation' : 'Visites confirmées';
  const preview = [
    ...header,
    listSection('À confirmer visite par visite', confirmations, true),
    listSection('À corriger', errors, true),
  ].filter(Boolean).join('\n\n');
  const details = new Map((Array.isArray(bilan?.erreursDetaillees) ? bilan.erreursDetaillees : [])
    .filter(detail => Number.isInteger(detail?.index) && detail.index >= 0)
    .map(detail => [detail.index, detail]));
  const detail = [
    ...header,
    listSection('Confirmées', sent),
    listSection('En attente d’accusé Intranet', pending),
    listSection('À confirmer', confirmations),
    errors.length ? `Erreurs (motifs complets) :\n${errors.map((error, index) =>
      errorReport(details.get(index), error)).join('\n\n')}` : null,
  ].filter(Boolean).join('\n\n');
  return { title, preview, detail, hasDetails: detail !== preview };
}
