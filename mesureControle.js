// Mesure saisie sur la ligne d'un contrôle (températures et pH, qui sont des
// contrôles S / N.S dans les trames ICPE et Réseau de chaleur). La valeur est
// écrite en tête du commentaire (« 62 °C · … », « pH 7,2 · … ») : aucune
// nouvelle colonne, l'export Excel et le rapport la reprennent avec le
// commentaire. Module pur : utilisable par l'écran, l'export et les tests.
const RE_MESURE = {
  '°C': /^\s*(-?\d+(?:[.,]\d+)?)\s*°\s*C?(?![A-Za-z])\s*(?:·\s*)?/,
  pH: /^\s*pH\s*(\d+(?:[.,]\d+)?)\s*(?:·\s*)?/i,
};

export function mesureDuCommentaire(commentaire, unite) {
  const re = RE_MESURE[unite];
  const m = re ? String(commentaire || '').match(re) : null;
  return m ? m[1] : '';
}

export function commentaireAvecMesure(commentaire, unite, valeur) {
  const re = RE_MESURE[unite];
  const reste = (re ? String(commentaire || '').replace(re, '') : String(commentaire || '')).trim();
  const v = String(valeur || '').trim().replace('.', ',');
  if (!v) return reste;
  const tete = unite === 'pH' ? `pH ${v}` : `${v} ${unite}`;
  return reste ? `${tete} · ${reste}` : tete;
}

// Unité de la mesure portée par un contrôle de températures : « pH » pour le
// pH, « °C » sinon.
export function uniteMesureTemperature(cle) {
  return /^\s*pH\b/i.test(String(cle || '')) ? 'pH' : '°C';
}

// Vrai quand le contrôle porte déjà sa propre mesure dans le commentaire.
export function controleAMesure(controle, cle) {
  return Boolean(mesureDuCommentaire(controle?.commentaire, uniteMesureTemperature(cle)));
}
