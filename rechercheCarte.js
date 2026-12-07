/**
 * Recherche dans la visite : carte à ouvrir dans les onglets à cartes
 * (Relevés, Régulation), qui n'affichent pas les rubriques de la trame telles
 * quelles. Règle pure, sans import React Native : testée telle quelle.
 *
 * Banc terrain 05/12 : « T° stockage » trouvée par la recherche ouvrait bien
 * l'onglet Relevés, mais la carte « Températures et pH » restait fermée.
 * Les onglets génériques ouvrent déjà leur rubrique (TrameGenericPanel).
 */

/** Clé de carte (useSectionsOuvertes) pour un résultat de recherche, ou null. */
export function carteRecherche(panelId, section, fieldKey) {
  const champ = String(fieldKey ?? '');
  if (panelId === 'p-releves') {
    if (section === 'Températures et pH') return 'temperatures';
    if (section === 'Relevés des compteurs et manomètres' || section === 'Compteur') {
      return /^Index/i.test(champ) ? 'compteurs' : 'pressions';
    }
    return null;
  }
  if (panelId === 'p-regulation') {
    if (section === 'Cascade chaudières') return 'cascade';
    if (section === 'Réseau ECS') return 'ecs';
    return null;
  }
  return null;
}
