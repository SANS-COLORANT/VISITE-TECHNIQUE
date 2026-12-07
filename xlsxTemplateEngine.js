/**
 * Modèles Excel à balises (07/12/2026) : l'utilisateur écrit {{balise}} dans
 * les cellules de son propre classeur, comme dans ses modèles Word ; METRA
 * remplace chaque balise et garde tout le reste (mise en forme, formules,
 * feuilles, graphiques). Généralise le remplissage du kit V19 à tout classeur.
 *
 * Règles :
 *   - une cellule qui ne contient qu'une balise reçoit un nombre si la valeur
 *     est un nombre (les formules du classeur peuvent s'en servir), du texte
 *     sinon ; son style est gardé ;
 *   - une balise au milieu d'un texte (« Puissance {{p}} kW ») est remplacée
 *     dans le texte ;
 *   - une balise sans valeur laisse la cellule vide ; les boucles {{#…}} des
 *     modèles Word ne s'appliquent pas à Excel (balises retirées) ;
 *   - une cellule qui porte une formule n'est jamais touchée.
 * Fonctions pures, testées sous Node.
 */

const TAG = /\{\{\s*([#^/]?)\s*([\w.]+)\s*\}\}/g;
const SEULE = /^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (v) => String(v).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** Textes des chaînes partagées (xl/sharedStrings.xml), runs enrichis joints. */
export function chainesPartagees(xml) {
  return [...String(xml || '').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)]
    .map((m) => [...m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => unesc(t[1])).join(''));
}

/** Texte d'une cellule en ligne (t="inlineStr"). */
const texteEnLigne = (inner) => [...String(inner).matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => unesc(t[1])).join('');

/** Balises présentes dans les feuilles (chaînes partagées et textes en ligne). */
export function balisesXlsx(sheetXmls = [], sharedXml = '') {
  const chaines = chainesPartagees(sharedXml);
  const out = new Set();
  const relever = (texte) => { for (const m of String(texte).matchAll(TAG)) if (!m[1]) out.add(m[2]); };
  for (const xml of sheetXmls) {
    for (const cell of String(xml).matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cell[1] || '';
      const inner = cell[2] || '';
      if (/<f[\s>]/.test(inner)) continue;
      if (/\bt="s"/.test(attrs)) {
        const idx = Number((/<v>(\d+)<\/v>/.exec(inner) || [])[1]);
        if (Number.isInteger(idx) && chaines[idx] != null) relever(chaines[idx]);
      } else if (/\bt="inlineStr"/.test(attrs)) relever(texteEnLigne(inner));
    }
  }
  return [...out];
}

/** Valeur d'un chemin pointé (« mission.nom », « fiche.0.puissance »). */
export function valeurChemin(data, path) {
  let v = data;
  for (const part of String(path).split('.')) {
    if (v == null || typeof v !== 'object') return undefined;
    v = v[part];
  }
  return v;
}

const estNombre = (v) => typeof v === 'number' && Number.isFinite(v);

function texteRemplace(texte, data) {
  return String(texte).replace(TAG, (_, kind, path) => {
    if (kind) return '';
    const v = valeurChemin(data, path);
    return v == null || typeof v === 'object' ? '' : String(v);
  });
}

/**
 * Remplit une feuille. Rend { xml, remplies, vides } : nombre de balises
 * remplacées par une valeur et liste des balises restées sans valeur.
 */
export function remplirFeuilleXlsx(sheetXml, sharedXml, data) {
  const chaines = chainesPartagees(sharedXml);
  let remplies = 0;
  const vides = new Set();
  const xml = String(sheetXml).replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, (whole, attrs, inner = '') => {
    if (/<f[\s>]/.test(inner)) return whole;
    let texte = null;
    if (/\bt="s"/.test(attrs)) {
      const idx = Number((/<v>(\d+)<\/v>/.exec(inner) || [])[1]);
      texte = Number.isInteger(idx) ? chaines[idx] : null;
    } else if (/\bt="inlineStr"/.test(attrs)) texte = texteEnLigne(inner);
    if (texte == null || !/\{\{/.test(texte)) return whole;
    for (const m of texte.matchAll(TAG)) {
      if (m[1]) continue;
      const v = valeurChemin(data, m[2]);
      if (v == null || v === '' || typeof v === 'object') vides.add(m[2]); else remplies += 1;
    }
    const base = attrs.replace(/\s+t="[^"]*"/, '');
    const seule = SEULE.exec(texte);
    if (seule) {
      const v = valeurChemin(data, seule[1]);
      if (estNombre(v)) return `<c${base}><v>${v}</v></c>`;
      if (v == null || v === '' || typeof v === 'object') return `<c${base}/>`;
    }
    const nouveau = texteRemplace(texte, data);
    if (!nouveau) return `<c${base}/>`;
    return `<c${base} t="inlineStr"><is><t xml:space="preserve">${esc(nouveau)}</t></is></c>`;
  });
  return { xml, remplies, vides: [...vides] };
}

/**
 * Trame dont les champs couvrent le plus de balises du modèle : le classeur est
 * alors rempli une fois par fiche de cette trame (comme le kit V19, une copie
 * par installation). Null si aucune balise ne correspond à un champ.
 * @param trames [{ cle, champs: [clés] }]
 */
export function trameDuModele(balises, trames = []) {
  const set = new Set((balises || []).filter((b) => !b.includes('.')));
  let best = null;
  for (const t of trames) {
    const n = (t.champs || []).filter((k) => set.has(k)).length;
    if (n > 0 && (!best || n > best.n)) best = { cle: t.cle, n };
  }
  return best ? best.cle : null;
}
