/**
 * Outils texte communs au rapport mis en forme (aucune dépendance).
 */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/**
 * Micro-typographie française (corrections purement typographiques) :
 * apostrophe courbe, guillemets « », espace insécable avant : ; ! ? et ».
 */
export function typo(v = '') {
  return String(v ?? '')
    .replace(/(\p{L})'(?=\p{L})/gu, '$1’')
    .replace(/"([^"\n]{1,120})"/g, '«\u00A0$1\u00A0»')
    .replace(/[ \t]+([:;!?»])/g, '\u00A0$1')
    .replace(/(\p{L}|\))([;!?])(?=\s|$)/gu, '$1\u00A0$2')
    .replace(/(\p{L}|\)) ?:(?=\s)/gu, '$1\u00A0:')
    .replace(/«[ \t\u00A0]*/g, '«\u00A0');
}

export function esc(v = '') {
  return typo(v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function escMultiligne(v = '') {
  return esc(v).replace(/\r?\n/g, '<br/>');
}

/** Valeur saisie : seule une date ISO isolée est remise au format français. */
export function valeurAffichee(v = '') {
  const s = String(v ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? dateCourte(s) : s;
}

export function dateLongue(v) {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(v || '');
  return `${Number(m[3])} ${MOIS[Number(m[2]) - 1]} ${m[1]}`;
}

export function dateCourte(v) {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v || '');
}

export function normaliserAvis(v) {
  const brut = String(v || '').toUpperCase().replace(/[\s.]/g, '');
  return { S: 'S', NS: 'N.S', SO: 'S.O', NR: 'N.R', NV: 'N.V' }[brut] || (String(v || '').trim() || '');
}

