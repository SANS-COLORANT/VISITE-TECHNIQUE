/**
 * Liens entre les fiches animées en 2D et les pièces éclatées en 3D.
 *
 * Clé : identifiant de la fiche 3D (rubrique « piecesEclatees »).
 * Valeur : fiches 2D qui parlent de cette pièce et proposent « Voir la pièce en 3D ».
 * Le test tests/explications3d.test.mjs vérifie que chaque identifiant existe.
 */
export const LIENS_3D = Object.freeze({
  '3d-circulateur': ['circulateur-roue', 'circulateur-modes', 'bruit-circulateur', 'circulateur-air-bruit'],
  '3d-circulateur-bloque': ['circulateur-grippe', 'diag-pompe-tourne-pas'],
  '3d-vanne3v': ['v3v-melange', 'v3v-repartition', 'v2v-ou-v3v'],
  '3d-vanne3v-grippee': ['vanne-boue-coince'],
  '3d-pot-boues': ['pot-a-boues', 'boues-formation', 'hydro-separateur-hydraulique-magnetique'],
  '3d-pot-boues-entretien': ['desembouage', 'chaufferie-desembouage-collectif'],
  '3d-echangeur-plaques': ['separation-echangeur', 'prepa-ecs-echangeur', 'ecsa-semi-instantanee'],
  '3d-echangeur-encrasse': ['echangeur-encrasse', 'echangeur-encrasse-ss', 'ecsa-entartrage-echangeur'],
  '3d-vase-expansion': ['vase-expansion', 'hydro-pression-statique', 'hydro-point-neutre'],
  '3d-vase-membrane-percee': ['controle-vase-prechargement'],
  '3d-robinet-thermostatique': ['robinet-thermostatique', 'conseil-robinet-thermostatique-usage'],
  '3d-soupape-securite': ['soupape-securite'],
  '3d-soupape-goutte': ['groupe-securite'],
  '3d-moteur-asynchrone': ['moteur-asynchrone', 'plaque-moteur', 'moteur-surchauffe'],
  '3d-moteur-roulements': ['roulement-moteur', 'graissage-roulements'],
  '3d-compresseur-scroll': ['compresseur-types', 'panne-compresseur-ne-demarre-pas'],
  '3d-scroll-coup-liquide': ['panne-bruit-compresseur'],
  '3d-bruleur-gaz': ['bruleur-fioul', 'controle-flamme-ionisation'],
  '3d-disconnecteur': ['disconnecteur', 'eau-disconnexion-arrosage'],
  '3d-vanne-quart-tour': ['robinet-quart-tour', 'eau-vanne-arret-logement', 'gaz-robinet-roai'],
  '3d-purgeur-automatique': ['air-purge', 'points-hauts-bas', 'mes-remplissage-purge', 'purge-air-solaire'],
  '3d-mitigeur-thermostatique': ['mitigeur-thermostatique', 'ecsa-mitigeur-central'],
  '3d-clapet-anti-retour': ['clapet-anti-retour', 'thermosiphon-clapet'],
});

const PAR_FICHE = new Map();
for (const [piece, fiches] of Object.entries(LIENS_3D)) {
  for (const id of fiches) if (!PAR_FICHE.has(id)) PAR_FICHE.set(id, piece);
}

/** Identifiant de la pièce 3D associée à une fiche 2D, ou null. */
export function piece3dPour(ficheId) {
  return PAR_FICHE.get(ficheId) || null;
}

/** Fiches 2D associées à une pièce 3D (pour les tests et l’affichage inverse). */
export function fichesPourPiece(pieceId) {
  return LIENS_3D[pieceId] || [];
}
