/**
 * Feuille « Ajouter une mesure » (Missions) : types de mesure proposés en une
 * touche, qui remplissent le type et l'unité. Règle pure, sans import React
 * Native : testée telle quelle.
 *
 * Banc terrain 05/12 : type et unité tapés à la main (≈ 8 s par mesure), y
 * compris pour une mesure déjà relevée dans la visite. Seuls le type et
 * l'unité sont proposés, jamais une valeur : la valeur reste un relevé.
 */

// Mesures courantes en chaufferie et sous-station, pour les trames sans liste.
export const MESURES_COURANTES = Object.freeze([
  { type: 'Température départ', unit: '°C' },
  { type: 'Température retour', unit: '°C' },
  { type: 'Pression', unit: 'bar' },
  { type: 'Débit', unit: 'm³/h' },
  { type: 'Température ECS', unit: '°C' },
]);

const cle = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Déjà relevées dans cette visite d'abord (`saisies`, les plus récentes en tête), puis la
 * liste du métier (`playbook.measures`), puis les mesures courantes. Sans
 * doublon de type ; `max` propositions au plus.
 */
export function mesuresProposees({ saisies = [], metier = [], max = 8 } = {}) {
  const vues = new Set();
  const out = [];
  const ajouter = (m) => {
    const type = String(m?.type ?? '').trim();
    if (!type || out.length >= max) return;
    const k = cle(type);
    if (vues.has(k)) return;
    vues.add(k);
    out.push({ type, unit: String(m?.unit ?? '').trim() });
  };
  saisies.forEach(ajouter);
  metier.forEach(ajouter);
  MESURES_COURANTES.forEach(ajouter);
  return out;
}
