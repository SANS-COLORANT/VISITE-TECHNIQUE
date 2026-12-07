/**
 * Trames Missions — moteur pur (aucun import React Native).
 *
 * Une trame est une liste ordonnée de champs. Chaque champ a une clé stable
 * (`key`, utilisée dans les valeurs, l'Excel et les balises Word), un type,
 * et peut être obligatoire, conditionnel (« afficher si ») ou calculé.
 * Les valeurs d'une fiche sont un objet { clé: valeur } ; une fiche peut
 * toujours être enregistrée incomplète (règle 10 : rien n'est bloquant).
 */

export const FORM_TARGETS = Object.freeze([
  { key: 'mission', label: 'La Mission', hint: 'Une fiche pour toute la Mission' },
  { key: 'site', label: 'Chaque site', hint: 'Une fiche par site' },
  { key: 'location', label: 'Chaque local', hint: 'Une fiche par local' },
  { key: 'equipment', label: 'Chaque équipement', hint: 'Une fiche par équipement' },
  { key: 'free', label: 'Fiches libres', hint: 'Autant de fiches que nécessaire' },
]);

export const VERDICTS = Object.freeze([
  { key: 'ok', label: 'Conforme', tone: 'accent' },
  { key: 'watch', label: 'À surveiller', tone: 'warning' },
  { key: 'nok', label: 'Non conforme', tone: 'danger' },
  { key: 'na', label: 'Sans objet', tone: 'neutral' },
]);

export const FIELD_TYPES = Object.freeze([
  { key: 'section', label: 'Titre de section', icon: 'list', group: 'Mise en page' },
  { key: 'text', label: 'Texte court', icon: 'edit', group: 'Saisie' },
  { key: 'longtext', label: 'Texte long', icon: 'note', group: 'Saisie' },
  { key: 'number', label: 'Nombre', icon: 'gauge', group: 'Saisie' },
  { key: 'date', label: 'Date', icon: 'clock', group: 'Saisie' },
  { key: 'time', label: 'Heure', icon: 'clock', group: 'Saisie' },
  { key: 'percent', label: 'Pourcentage', icon: 'gauge', group: 'Saisie' },
  { key: 'table', label: 'Tableau à lignes', icon: 'list', group: 'Saisie' },
  { key: 'yesno', label: 'Oui / Non', icon: 'check', group: 'Choix' },
  { key: 'select', label: 'Choix unique', icon: 'chevron-down', group: 'Choix' },
  { key: 'multiselect', label: 'Choix multiples', icon: 'list', group: 'Choix' },
  { key: 'verdict', label: 'Avis (conforme / non conforme)', icon: 'control', group: 'Choix' },
  { key: 'company', label: 'Entreprise (annuaire)', icon: 'groups', group: 'Choix' },
  { key: 'photo', label: 'Photos', icon: 'camera', group: 'Terrain' },
  { key: 'barcode', label: 'Code-barres / QR', icon: 'tag', group: 'Terrain' },
  { key: 'file', label: 'Pièce jointe', icon: 'document', group: 'Terrain' },
  { key: 'signature', label: 'Signature', icon: 'edit', group: 'Terrain' },
  { key: 'calc', label: 'Calcul', icon: 'calculator', group: 'Avancé' },
]);

export const FIELD_TYPE_BY_KEY = Object.freeze(Object.fromEntries(FIELD_TYPES.map((t) => [t.key, t])));

export const CONDITION_OPS = Object.freeze([
  { key: 'eq', label: 'est égal à' },
  { key: 'neq', label: 'est différent de' },
  { key: 'filled', label: 'est renseigné' },
  { key: 'empty', label: 'est vide' },
  { key: 'gt', label: 'est supérieur à' },
  { key: 'lt', label: 'est inférieur à' },
]);

const NO_VALUE_TYPES = new Set(['section']);

// Tableau à lignes (suivi de travaux : lot, entreprise, % d'avancement…).
// Une valeur = [{ [clé de colonne]: valeur }] ; les clés « __… » d'une ligne
// (avancement précédent) ne sont jamais affichées ni exportées.
export const TABLE_COLUMN_TYPES = Object.freeze([
  { key: 'text', label: 'Texte' },
  { key: 'number', label: 'Nombre' },
  { key: 'percent', label: 'Pourcentage' },
  { key: 'select', label: 'Choix' },
  { key: 'date', label: 'Date' },
  // Photos de la ligne (ouvrage, essai, tronçon) : rangées avec leur ligne,
  // jamais à reclasser au bureau.
  { key: 'photo', label: 'Photos' },
]);
// A row is drawn as a card (one column under the other), so the business
// trames (tronçon, bâtiment, constat d'ouvrage) can carry up to 14 columns.
export const TABLE_MAX_COLUMNS = 14;
// Rôles fixes des photos : rangement dans le rapport et les livrables.
export const PHOTO_ROLES_FIXES = Object.freeze(['vue_chaufferie', 'plan', 'vue_emplacement']);
// Données de contexte proposées dans une fiche neuve (règle « Contexte » de la
// spécification) : jamais réécrites une fois la clé présente, même vidée.
export const PREFILL_SOURCES = Object.freeze({
  visit_date: 'Date de la visite',
  mission_client: 'Client de la Mission',
  mission_reference: 'Référence de la Mission',
  site_name: 'Site',
  site_city: 'Commune du site',
  target_label: 'Cible de la fiche',
});

/** Identifiant stable d'une ligne de tableau (gardé après tri ou retrait). */
export function nouvelIdLigne() {
  return `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Lignes avec identifiant : une ligne ancienne sans `__id` en reçoit un. */
export function assurerIdsLignes(rows) {
  return asArray(rows).map((row) => (row && typeof row === 'object' && !row.__id ? { ...row, __id: nouvelIdLigne() } : row));
}

/**
 * Valeurs de contexte d'une fiche neuve : seulement pour les clés absentes.
 * Une clé présente, même vide (effacement volontaire), n'est jamais réécrite.
 * La provenance est gardée dans `__source`.
 */
export function prefillValues(fields, values = {}, context = {}) {
  const out = { ...(values || {}) };
  const source = { ...(out.__source || {}) };
  let changed = false;
  for (const field of fields || []) {
    if (!field?.prefill || Object.prototype.hasOwnProperty.call(out, field.key)) continue;
    const raw = context?.[field.prefill];
    if (raw == null || String(raw).trim() === '') continue;
    out[field.key] = field.type === 'date' ? String(raw).slice(0, 10) : String(raw).trim();
    source[field.key] = PREFILL_SOURCES[field.prefill] || field.prefill;
    changed = true;
  }
  if (!changed) return values || {};
  return { ...out, __source: source };
}
// Seuils (hors seuil) : nombres, calculs et pourcentages.
const NUMERIC_TYPES = new Set(['number', 'calc', 'percent']);
// Utilisables dans une formule ; une heure y vaut des heures décimales (14:30 → 14,5)
// pour calculer un temps passé ({depart} - {arrivee}).
export const FORMULA_TYPES = Object.freeze(['number', 'calc', 'percent', 'time']);
const FORMULA_SET = new Set(FORMULA_TYPES);

const asArray = (value) => (Array.isArray(value) ? value : []);
const str = (value) => (value == null ? '' : String(value)).trim();

/** Clé courte, stable et lisible tirée du libellé (« Pression de service » → pression_de_service). */
export function slugFieldKey(label, taken = []) {
  const base = str(label).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'champ';
  const safe = /^[a-z]/.test(base) ? base : `c_${base}`;
  const used = new Set(taken);
  if (!used.has(safe)) return safe;
  let i = 2;
  while (used.has(`${safe}_${i}`)) i += 1;
  return `${safe}_${i}`;
}

function normalizeOptions(options) {
  const seen = new Set();
  const out = [];
  for (const raw of asArray(options)) {
    const label = str(typeof raw === 'object' ? raw?.label : raw);
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    out.push(label);
  }
  return out;
}

function toNumber(value) {
  if (value === '' || value == null) return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Champ propre et complet à partir d'une saisie partielle ou ancienne. */
export function normalizeField(raw, taken = []) {
  const type = FIELD_TYPE_BY_KEY[raw?.type] ? raw.type : 'text';
  const label = str(raw?.label) || FIELD_TYPE_BY_KEY[type].label;
  const key = /^[a-z][a-z0-9_]{0,40}$/.test(raw?.key || '') && !taken.includes(raw.key) ? raw.key : slugFieldKey(label, taken);
  const field = { key, type, label };
  if (str(raw?.help)) field.help = str(raw.help);
  if (raw?.required && !NO_VALUE_TYPES.has(type) && type !== 'calc') field.required = true;
  if (type === 'select' || type === 'multiselect') {
    field.options = normalizeOptions(raw?.options);
    if (str(raw?.listId)) field.listId = str(raw.listId);
  }
  if (type === 'number' || type === 'calc') {
    if (str(raw?.unit)) field.unit = str(raw.unit);
    const min = toNumber(raw?.min);
    const max = toNumber(raw?.max);
    if (min != null) field.min = min;
    if (max != null) field.max = max;
    const decimals = toNumber(raw?.decimals);
    if (decimals != null) field.decimals = Math.max(0, Math.min(6, Math.round(decimals)));
  }
  if (type === 'percent') {
    const min = toNumber(raw?.min);
    const max = toNumber(raw?.max);
    if (min != null) field.min = min;
    if (max != null) field.max = max;
  }
  if (type === 'calc') field.formula = str(raw?.formula);
  // Écart avec la dernière fois signalé au-delà de ce pourcentage (20 % sinon).
  if (['number', 'calc', 'percent'].includes(type)) {
    const ecart = toNumber(raw?.ecart);
    if (ecart != null && ecart > 0) field.ecart = Math.min(1000, ecart);
  }
  if (type === 'table') {
    field.columns = normalizeTableColumns(raw?.columns);
    const rows = normalizeOptions(raw?.rowLabels);
    if (rows.length) field.rowLabels = rows;
    // Lignes tirées des réserves encore ouvertes de la Mission (levée de réserves).
    if (raw?.rowSource === 'reserves') field.rowSource = 'reserves';
    // Chaque ligne remplie devient un point suivi de la Mission (réserve ou
    // action), créé une seule fois et mis à jour ensuite.
    if (raw?.rowsToPoints === true) field.rowsToPoints = true;
    // Ligne au résultat ou à l'avis « Non conforme » : une réserve par ligne.
    if (raw?.rowsToReserves === true) field.rowsToReserves = true;
  }
  if (type === 'verdict' && raw?.reserveOnNok) field.reserveOnNok = true;
  // Photo à rôle fixe : rangée comme « vue de la chaufferie », « plan »… pour le rapport.
  if (type === 'photo' && PHOTO_ROLES_FIXES.includes(raw?.photoRole)) field.photoRole = raw.photoRole;
  // Contexte proposé dans une fiche neuve (date de visite, client…).
  if (PREFILL_SOURCES[raw?.prefill] && !['section', 'table', 'calc', 'photo', 'signature', 'file'].includes(type)) field.prefill = raw.prefill;
  // Constat du jour : jamais repris d'une fiche précédente (essais, constats).
  if (raw?.jour === true) field.jour = true;
  if (raw?.showIf && str(raw.showIf.field) && CONDITION_OPS.some((op) => op.key === raw.showIf.op)) {
    field.showIf = { field: str(raw.showIf.field), op: raw.showIf.op };
    if (!['filled', 'empty'].includes(raw.showIf.op)) field.showIf.value = raw.showIf.value ?? '';
  }
  return field;
}

/** Colonnes d’un tableau : clés uniques, types connus, 14 au plus. */
export function normalizeTableColumns(raw) {
  const out = [];
  for (const col of asArray(raw)) {
    if (out.length >= TABLE_MAX_COLUMNS) break;
    const label = str(typeof col === 'object' ? col?.label : col);
    if (!label) continue;
    const type = TABLE_COLUMN_TYPES.some((t) => t.key === col?.type) ? col.type : 'text';
    const taken = out.map((c) => c.key);
    const key = /^[a-z][a-z0-9_]{0,40}$/.test(col?.key || '') && !taken.includes(col.key) ? col.key : slugFieldKey(label, taken);
    const column = { key, label, type };
    if (type === 'select') column.options = normalizeOptions(col?.options);
    if (type === 'number' && str(col?.unit)) column.unit = str(col.unit);
    if (str(col?.help)) column.help = str(col.help);
    out.push(column);
  }
  return out;
}

/** Lignes réellement remplies d'un tableau (au moins une cellule, hors « __… »). */
export function tableRows(value) {
  return asArray(value).filter((row) => row && typeof row === 'object'
    && Object.entries(row).some(([k, v]) => !k.startsWith('__') && !isEmptyValue(v)));
}

/**
 * Lignes de départ d'un tableau : une par libellé prévu (lots…), sinon une
 * ligne vide. Le libellé prévu est gardé à part (`__ligne`) : une ligne de lot
 * jamais renseignée reste vide (ni progression, ni export).
 */
export function initialTableRows(field, { reserves = [] } = {}) {
  if (field?.rowSource === 'reserves' && reserves.length) {
    return reserves.filter((r) => str(r?.label)).map((r) => ({ __ligne: str(r.label), __point: r.id || null, __id: nouvelIdLigne() }));
  }
  if (field?.rowLabels?.length) return field.rowLabels.map((label) => ({ __ligne: label, __id: nouvelIdLigne() }));
  return [{ __id: nouvelIdLigne() }];
}

// ---------------------------------------------------------------------------
// Heure, signature, pièces jointes
// ---------------------------------------------------------------------------

/** « 14h30 », « 1430 », « 9:5 », « 9 h » → « 14:30 », « 09:05 », « 09:00 » ; sinon null. */
export function normaliserHeure(text) {
  const t = str(text).toLowerCase().replace(/\s+/g, '');
  let h;
  let min;
  let m = t.match(/^(\d{1,2})(?:[:h.,](\d{1,2})?)?h?$/);
  if (m) { h = Number(m[1]); min = m[2] == null ? 0 : Number(m[2]); }
  else if ((m = t.match(/^(\d{1,2})(\d{2})$/))) { h = Number(m[1]); min = Number(m[2]); } // « 930 », « 1430 »
  else return null;
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** Heure en heures décimales pour les formules (« 14:30 » → 14,5). */
export function heureEnHeures(value) {
  const h = normaliserHeure(value);
  if (!h) return null;
  const [a, b] = h.split(':').map(Number);
  return a + b / 60;
}

/** Signature : un tracé et, si saisi, le nom du signataire. */
export function signatureRenseignee(value) {
  return Boolean(value && typeof value === 'object' && str(value.trace));
}

export function signatureLabel(value) {
  if (!signatureRenseignee(value)) return '';
  const qui = str(value.nom) ? `Signé par ${str(value.nom)}` : 'Signé';
  const le = str(value.le);
  if (!/^\d{4}-\d{2}-\d{2}/.test(le)) return qui;
  const jour = le.slice(0, 10).split('-').reverse().join('/');
  const heure = /T\d{2}:\d{2}/.test(le) ? ` à ${le.slice(11, 16).replace(':', ' h ')}` : '';
  return `${qui} le ${jour}${heure}`;
}

/** Libellé de la ligne : première colonne saisie, sinon libellé prévu. */
export function tableRowLabel(field, row) {
  const first = field?.columns?.[0];
  return str(first ? row?.[first.key] : '') || str(row?.__ligne);
}

/**
 * Une année s'écrit « 2024 », jamais « 2 024 » : champ ou colonne dont le
 * libellé ou la clé désigne une année, valeur entière à 4 chiffres.
 */
export function estAnnee(def, n) {
  if (!Number.isInteger(n) || n < 1000 || n > 9999) return false;
  const label = str(def?.label).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const key = str(def?.key).toLowerCase();
  return /(^|[^a-z])(annee|millesime)([^a-z]|$)/.test(label) || /(^|_)(annee|year|millesime)(_|$)/.test(key);
}

/** Cellule lisible : « 40 % », « 3 u ». */
export function formatTableCell(column, value) {
  if (isEmptyValue(value)) return '';
  if (column.type === 'date') return /^\d{4}-\d{2}-\d{2}/.test(String(value)) ? String(value).slice(0, 10).split('-').reverse().join('/') : String(value);
  if (column.type === 'photo') { const n = asArray(value).length; return n ? `${n} photo${n > 1 ? 's' : ''}` : ''; }
  if (column.type === 'percent' || column.type === 'number') {
    const n = toNumber(value);
    if (n == null) return String(value);
    const text = n.toLocaleString('fr-FR', { maximumFractionDigits: 2, useGrouping: !estAnnee(column, n) });
    if (column.type === 'percent') return `${text} %`;
    return column.unit ? `${text} ${column.unit}` : text;
  }
  return String(value);
}

/** Liste de champs propre : clés uniques, types connus. Accepte une chaîne JSON. */
export function normalizeFormFields(raw) {
  let list = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch { list = []; }
  }
  const out = [];
  for (const item of asArray(list)) {
    out.push(normalizeField(item, out.map((f) => f.key)));
  }
  return out;
}

export function createField(type, fields = [], label = null) {
  return normalizeField({ type, label: label || FIELD_TYPE_BY_KEY[type]?.label || 'Champ' }, fields.map((f) => f.key));
}

// ---------------------------------------------------------------------------
// Formules : + - * / ( ), nombres, références {clé}, min max abs round sqrt
// ---------------------------------------------------------------------------

const FUNCTIONS = Object.freeze({
  min: (...a) => Math.min(...a),
  max: (...a) => Math.max(...a),
  abs: (x) => Math.abs(x),
  sqrt: (x) => Math.sqrt(x),
  round: (x, n = 0) => { const f = 10 ** Math.round(n); return Math.round(x * f) / f; },
});

function tokenize(formula) {
  // Virgule décimale acceptée (« 1,5 ») sauf entre les arguments d'une fonction (« max(1, 2) »).
  const tokens = [];
  const src = String(formula || '');
  const parens = []; // true = parenthèse d'appel de fonction
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i += 1; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j += 1;
      const inCall = parens.length && parens[parens.length - 1];
      if (!inCall && src[j] === ',' && /[0-9]/.test(src[j + 1] || '')) {
        j += 1;
        while (j < src.length && /[0-9]/.test(src[j])) j += 1;
      }
      const v = Number(src.slice(i, j).replace(',', '.'));
      if (!Number.isFinite(v)) throw new Error(`Nombre invalide : ${src.slice(i, j)}`);
      tokens.push({ t: 'num', v });
      i = j;
      continue;
    }
    if (c === ',' || c === ';') { tokens.push({ t: 'comma' }); i += 1; continue; }
    if (c === '{') {
      const j = src.indexOf('}', i);
      if (j === -1) throw new Error('Accolade non fermée');
      tokens.push({ t: 'ref', v: src.slice(i + 1, j).trim() });
      i = j + 1;
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j += 1;
      const word = src.slice(i, j);
      let k = j;
      while (/\s/.test(src[k] || '')) k += 1;
      tokens.push(FUNCTIONS[word.toLowerCase()] && src[k] === '(' ? { t: 'fn', v: word.toLowerCase() } : { t: 'ref', v: word });
      i = j;
      continue;
    }
    if (c === '(') { parens.push(tokens.length > 0 && tokens[tokens.length - 1].t === 'fn'); tokens.push({ t: 'op', v: c }); i += 1; continue; }
    if (c === ')') { parens.pop(); tokens.push({ t: 'op', v: c }); i += 1; continue; }
    if ('+-*/'.includes(c)) { tokens.push({ t: 'op', v: c }); i += 1; continue; }
    throw new Error(`Caractère non reconnu : ${c}`);
  }
  return tokens;
}

/** Références {clé} utilisées par une formule. */
export function formulaRefs(formula) {
  try {
    return [...new Set(tokenize(formula).filter((t) => t.t === 'ref').map((t) => t.v))];
  } catch {
    return [];
  }
}

/**
 * Évalue une formule. `resolve(clé)` renvoie un nombre ou null. Renvoie null
 * si une référence manque ou si le calcul n'a pas de sens (division par 0).
 */
export function evaluateFormula(formula, resolve) {
  const tokens = tokenize(formula);
  let pos = 0;
  let missing = false;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const expect = (v) => {
    const tok = take();
    if (!tok || tok.v !== v) throw new Error(`« ${v} » attendu`);
  };
  function primary() {
    const tok = take();
    if (!tok) throw new Error('Formule incomplète');
    if (tok.t === 'num') return tok.v;
    if (tok.t === 'ref') {
      const value = resolve(tok.v);
      if (value == null || !Number.isFinite(value)) { missing = true; return 0; }
      return value;
    }
    if (tok.t === 'fn') {
      expect('(');
      const args = [expr()];
      while (peek()?.t === 'comma') { take(); args.push(expr()); }
      expect(')');
      return FUNCTIONS[tok.v](...args);
    }
    if (tok.v === '(') { const v = expr(); expect(')'); return v; }
    if (tok.v === '-') return -primary();
    if (tok.v === '+') return primary();
    throw new Error('Formule invalide');
  }
  function term() {
    let v = primary();
    while (peek()?.t === 'op' && (peek().v === '*' || peek().v === '/')) {
      const op = take().v;
      const r = primary();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }
  function expr() {
    let v = term();
    while (peek()?.t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = take().v;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  const result = expr();
  if (pos < tokens.length) throw new Error('Formule invalide');
  return missing || !Number.isFinite(result) ? null : result;
}

// ---------------------------------------------------------------------------
// Valeurs, conditions, validation
// ---------------------------------------------------------------------------

export function isEmptyValue(value) {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim() === '';
  // Tableau : vide tant qu'aucune cellule n'est remplie (lignes de lots pré-posées comprises).
  if (Array.isArray(value)) return value.length === 0 || value.every((item) => item && typeof item === 'object' && !Array.isArray(item)
    && Object.entries(item).every(([k, v]) => k.startsWith('__') || isEmptyValue(v)));
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

function conditionHolds(cond, value) {
  if (cond.op === 'filled') return !isEmptyValue(value);
  if (cond.op === 'empty') return isEmptyValue(value);
  const target = cond.value;
  if (cond.op === 'gt' || cond.op === 'lt') {
    const a = toNumber(value);
    const b = toNumber(target);
    if (a == null || b == null) return false;
    return cond.op === 'gt' ? a > b : a < b;
  }
  const same = Array.isArray(value)
    ? value.map(String).includes(String(target))
    : String(value ?? '').trim().toLowerCase() === String(target ?? '').trim().toLowerCase();
  return cond.op === 'eq' ? same : !same;
}

/** Valeurs complétées des champs calculés (dans l'ordre de la trame). */
export function computeFormValues(fields, values = {}) {
  const out = { ...values };
  const types = new Map(fields.map((f) => [f.key, f.type]));
  const resolve = (key) => (types.get(key) === 'time' ? heureEnHeures(out[key]) : toNumber(out[key]));
  for (const field of fields) {
    if (field.type !== 'calc') continue;
    let result = null;
    try {
      result = evaluateFormula(field.formula, resolve);
    } catch {
      result = null;
    }
    if (result != null && field.decimals != null) result = Number(result.toFixed(field.decimals));
    out[field.key] = result;
  }
  return out;
}

/** Champs visibles selon les conditions (un champ caché masque ceux qui dépendent de lui). */
export function visibleFields(fields, values = {}) {
  const visible = new Set();
  const out = [];
  for (const field of fields) {
    const cond = field.showIf;
    if (cond && (!visible.has(cond.field) || !conditionHolds(cond, values[cond.field]))) continue;
    visible.add(field.key);
    out.push(field);
  }
  return out;
}

export function isOutOfRange(field, value) {
  if (!NUMERIC_TYPES.has(field.type)) return false;
  const n = toNumber(value);
  if (n == null) return false;
  return (field.min != null && n < field.min) || (field.max != null && n > field.max);
}

/**
 * Bilan d'une fiche : champs obligatoires manquants, valeurs hors seuil,
 * avis non conformes, progression. Jamais bloquant : l'écran affiche, la
 * fiche s'enregistre quand même.
 */
export function summarizeEntry(fields, values = {}) {
  const computed = computeFormValues(fields, values);
  const shown = visibleFields(fields, computed);
  const answerable = shown.filter((f) => !NO_VALUE_TYPES.has(f.type) && f.type !== 'calc');
  const filled = answerable.filter((f) => !isEmptyValue(computed[f.key]));
  return {
    values: computed,
    visible: shown,
    missing: answerable.filter((f) => f.required && isEmptyValue(computed[f.key])).map((f) => f.key),
    outOfRange: shown.filter((f) => isOutOfRange(f, computed[f.key])).map((f) => f.key),
    nonConform: shown.filter((f) => f.type === 'verdict' && computed[f.key] === 'nok').map((f) => f.key),
    filled: filled.length,
    total: answerable.length,
    progress: answerable.length ? filled.length / answerable.length : 1,
  };
}

/** Problèmes de conception d'une trame (affichés dans le constructeur). */
export function validateFormDefinition(fields, { lists = [] } = {}) {
  const issues = [];
  const seen = new Map();
  const listIds = new Set(lists.map((l) => l.id));
  fields.forEach((field, index) => {
    seen.set(field.key, { field, index });
    if ((field.type === 'select' || field.type === 'multiselect') && !field.options?.length && !(field.listId && listIds.has(field.listId))) {
      issues.push({ key: field.key, message: `« ${field.label} » : ajoute des choix ou une liste de référence.` });
    }
    if (field.type === 'table' && !field.columns?.length) {
      issues.push({ key: field.key, message: `« ${field.label} » : ajoute au moins une colonne.` });
    }
    if (field.showIf) {
      const parent = seen.get(field.showIf.field);
      if (!parent || parent.index >= index) issues.push({ key: field.key, message: `« ${field.label} » : la condition doit porter sur un champ placé au-dessus.` });
    }
    if (field.type === 'calc') {
      if (!field.formula) issues.push({ key: field.key, message: `« ${field.label} » : écris la formule.` });
      else {
        try {
          evaluateFormula(field.formula, () => 1);
          for (const ref of formulaRefs(field.formula)) {
            const target = seen.get(ref);
            if (!target || target.index >= index) issues.push({ key: field.key, message: `« ${field.label} » : {${ref}} doit être un champ placé au-dessus.` });
            else if (!FORMULA_SET.has(target.field.type)) issues.push({ key: field.key, message: `« ${field.label} » : {${ref}} n’est pas un nombre.` });
          }
        } catch (e) {
          issues.push({ key: field.key, message: `« ${field.label} » : ${e.message}.` });
        }
      }
    }
  });
  if (!fields.some((f) => !NO_VALUE_TYPES.has(f.type))) issues.push({ key: null, message: 'Ajoute au moins un champ à remplir.' });
  return issues;
}

/** Choix proposés pour un champ (choix saisis + liste de référence). */
export function fieldOptions(field, lists = []) {
  const list = field.listId ? lists.find((l) => l.id === field.listId) : null;
  const fromList = list ? normalizeOptions(typeof list.items_json === 'string' ? safeJson(list.items_json, []) : list.items) : [];
  return normalizeOptions([...(field.options || []), ...fromList]);
}

function safeJson(raw, fallback) {
  try { return JSON.parse(raw); } catch { return fallback; }
}

/** Valeur lisible pour l'Excel, le rapport et les balises Word. */
export function formatFieldValue(field, value) {
  if (isEmptyValue(value)) return '';
  switch (field.type) {
    case 'yesno': return value === true || value === 'yes' ? 'Oui' : value === false || value === 'no' ? 'Non' : String(value);
    case 'verdict': return VERDICTS.find((v) => v.key === value)?.label || String(value);
    case 'multiselect': return asArray(value).join(', ');
    case 'number':
    case 'calc': {
      const n = toNumber(value);
      if (n == null) return String(value);
      const text = n.toLocaleString('fr-FR', { maximumFractionDigits: field.decimals ?? 3, useGrouping: !estAnnee(field, n) });
      return field.unit ? `${text} ${field.unit}` : text;
    }
    case 'percent': {
      const n = toNumber(value);
      return n == null ? String(value) : `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
    }
    case 'time': return normaliserHeure(value)?.replace(':', ' h ') || String(value);
    case 'signature': return signatureLabel(value);
    case 'file': return asArray(value).map((f) => str(f?.name)).filter(Boolean).join(', ');
    case 'photo': return `${asArray(value).length} photo(s)`;
    case 'table': {
      const cols = asArray(field.columns);
      return tableRows(value).map((row) => cols.map((c, i) => {
        const cell = i === 0 ? tableRowLabel(field, row) : formatTableCell(c, row[c.key]);
        return cell && i > 0 ? `${c.label} ${cell}` : cell;
      }).filter(Boolean).join(' · ')).join(' ; ');
    }
    case 'date': return String(value).slice(0, 10).split('-').reverse().join('/');
    default: return String(value);
  }
}

/** Fiche à plat : [{ key, label, value }] des champs visibles qui ont une valeur. */
export function flattenEntry(fields, values = {}) {
  const { values: computed, visible } = summarizeEntry(fields, values);
  return visible
    .filter((f) => !NO_VALUE_TYPES.has(f.type))
    .map((f) => ({ key: f.key, label: f.label, value: formatFieldValue(f, computed[f.key]) }));
}

// ---------------------------------------------------------------------------
// Reprise de la fiche précédente (suivi de travaux, visites successives)
// ---------------------------------------------------------------------------

// Repris : ce qui se poursuit d'une visite à l'autre. Jamais repris : la date,
// l'heure, les photos, les pièces jointes, les signatures et les avis, qui sont
// des constats (ou des engagements) du jour.
const REPRENABLES = new Set(['text', 'longtext', 'number', 'percent', 'select', 'multiselect', 'yesno', 'table', 'company', 'barcode']);
// Valeur précédente gardée à côté (« avant 40 % ») pour montrer l'évolution.
const AVEC_AVANT = new Set(['number', 'percent']);

/**
 * Valeurs d'une nouvelle fiche à partir de la précédente (même trame), à la
 * demande du technicien. Chaque champ repris est listé dans `__repris` tant
 * qu'il n'a pas été revu ; dans un tableau, l'ancienne valeur des colonnes
 * chiffrées est gardée (`__avant`) pour montrer l'évolution (40 % → 65 %).
 */
export function reprendreValeurs(fields, precedentes = {}, { de = null, le = null } = {}) {
  const out = {};
  const repris = [];
  const avantChamps = {};
  for (const field of fields) {
    if (!REPRENABLES.has(field.type)) continue;
    // Réserves : la liste du jour vient des réserves encore ouvertes, pas de la fiche d'avant.
    if (field.rowSource === 'reserves') continue;
    // Constats et essais du jour : jamais repris.
    if (field.jour) continue;
    const value = precedentes?.[field.key];
    if (isEmptyValue(value)) continue;
    if (field.type === 'table') {
      const chiffrees = asArray(field.columns).filter((c) => c.type === 'percent' || c.type === 'number');
      // Photos d'une ligne : constat du jour, jamais reprises.
      const photos = new Set(asArray(field.columns).filter((c) => c.type === 'photo').map((c) => c.key));
      // Une ligne prévue (lot) se reprend même vide ; une ligne ajoutée puis laissée vide, jamais.
      out[field.key] = asArray(value).filter((row) => row && typeof row === 'object'
        && (row.__ligne || Object.entries(row).some(([k, v]) => !k.startsWith('__') && !isEmptyValue(v)))).map((row) => {
        const copie = {};
        for (const [k, v] of Object.entries(row)) if (!k.startsWith('__') && !photos.has(k)) copie[k] = v;
        if (row.__ligne) copie.__ligne = row.__ligne;
        // Même ouvrage, même tronçon d'une visite à l'autre.
        if (row.__id) copie.__id = row.__id;
        const avant = {};
        for (const c of chiffrees) if (!isEmptyValue(row[c.key])) avant[c.key] = row[c.key];
        if (Object.keys(avant).length) copie.__avant = avant;
        return copie;
      });
    } else {
      out[field.key] = Array.isArray(value) ? value.slice() : value;
      if (AVEC_AVANT.has(field.type)) avantChamps[field.key] = value;
    }
    repris.push(field.key);
  }
  if (!repris.length) return out;
  if (Object.keys(avantChamps).length) out.__avant = avantChamps;
  return { ...out, __repris: repris, __reprise: { de, le } };
}

// ---------------------------------------------------------------------------
// Comparer à la dernière fois (07/12/2026)
// ---------------------------------------------------------------------------

/** Seuil par défaut d'un écart fort avec la dernière fois, en %. */
export const ECART_DEFAUT = 20;
const COMPARABLES = new Set(['number', 'calc', 'percent']);

/**
 * Écart entre la valeur du jour et celle de la dernière fois, pour un nombre,
 * un calcul ou un pourcentage. Null si l'un des deux manque.
 * fort : variation d'au moins `field.ecart` % (20 % sinon) ; pour un
 * pourcentage, d'au moins autant de points.
 */
export function ecartPrecedent(field, valeur, avant) {
  if (!field || !COMPARABLES.has(field.type)) return null;
  const a = toNumber(avant);
  const v = toNumber(valeur);
  if (a == null || v == null) return null;
  const delta = v - a;
  const seuil = field.ecart ?? ECART_DEFAUT;
  const pct = a === 0 ? (delta === 0 ? 0 : null) : (delta / Math.abs(a)) * 100;
  const fort = delta !== 0 && (field.type === 'percent' ? Math.abs(delta) >= seuil : pct == null || Math.abs(pct) >= seuil);
  return { avant: a, valeur: v, delta, pct, fort };
}

/** « 70 → 55 °C (−21 %) », pour l'écran et la liste « À vérifier ». */
export function texteEcart(field, ecart) {
  if (!ecart) return '';
  const f = (n) => formatFieldValue({ type: 'number', decimals: field.decimals }, n);
  const unite = field.type === 'percent' ? ' %' : field.unit ? ` ${field.unit}` : '';
  const signe = (n) => (n > 0 ? '+' : n < 0 ? '−' : '');
  const part = field.type === 'percent'
    ? ` (${signe(ecart.delta)}${f(Math.abs(ecart.delta))} pt)`
    : ecart.pct == null ? '' : ` (${signe(ecart.pct)}${Math.round(Math.abs(ecart.pct))} %)`;
  return `${f(ecart.avant)} → ${f(ecart.valeur)}${unite}${part}`;
}

/**
 * Champs à écart fort sans commentaire : [{ key, label, texte }]. Le
 * commentaire est la même note que pour un hors seuil (`clé__note`).
 */
export function ecartsSansCommentaire(fields, values = {}, precedentes = {}) {
  const computed = computeFormValues(fields, values);
  const avant = computeFormValues(fields, precedentes || {});
  return visibleFields(fields, computed)
    .map((f) => ({ f, e: ecartPrecedent(f, computed[f.key], avant[f.key]) }))
    .filter(({ f, e }) => e?.fort && isEmptyValue(values[`${f.key}__note`]))
    .map(({ f, e }) => ({ key: f.key, label: f.label, texte: texteEcart(f, e) }));
}

/** Valeurs reprises encore à revoir parmi les champs affichés. */
export function reprisNonRevus(fields, values = {}) {
  const repris = new Set(asArray(values?.__repris));
  if (!repris.size) return [];
  return visibleFields(fields, computeFormValues(fields, values)).filter((f) => repris.has(f.key)).map((f) => ({ key: f.key, label: f.label }));
}

/** Le champ a été revu : il n'est plus signalé « repris ». */
export function champRevu(values, key) {
  const repris = asArray(values?.__repris);
  if (!repris.includes(key)) return values;
  const next = { ...values, __repris: repris.filter((k) => k !== key) };
  if (!next.__repris.length) delete next.__repris;
  return next;
}

/** Les champs d'une trame dont les valeurs ont changé de sens (pour décider d'une nouvelle version). */
export function fieldsChanged(before, after) {
  return JSON.stringify(normalizeFormFields(before)) !== JSON.stringify(normalizeFormFields(after));
}

export function moveField(fields, key, delta) {
  const from = fields.findIndex((f) => f.key === key);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= fields.length) return fields;
  const next = fields.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Lignes d'un tableau (Excel client) : une ligne par fiche, une colonne par champ. */
export function entriesToRows(fields, entries = []) {
  const columns = fields.filter((f) => !NO_VALUE_TYPES.has(f.type));
  return entries.map((entry) => {
    const values = typeof entry.values_json === 'string' ? (safeJson(entry.values_json, {}) || {}) : (entry.values || {});
    const computed = computeFormValues(fields, values);
    const shown = new Set(visibleFields(fields, computed).map((f) => f.key));
    const row = { Cible: entry.target_label || '', Statut: entry.status === 'done' ? 'Terminée' : 'Brouillon', Mise_a_jour: String(entry.updated_at || '').slice(0, 16).replace('T', ' ') };
    for (const field of columns) {
      let name = field.label;
      while (name in row) name = `${name} `;
      row[name] = shown.has(field.key) ? formatFieldValue(field, computed[field.key]) : '';
    }
    return row;
  });
}

/** Nom d'onglet Excel valide (31 caractères, sans : \ / ? * [ ]). */
export function excelSheetName(prefix, label) {
  return `${prefix}_${String(label || 'Trame').replace(/[:\\/?*[\]]/g, ' ').replace(/\s+/g, '_')}`.slice(0, 31);
}
