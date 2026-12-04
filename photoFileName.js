// Segments de noms de fichiers lisibles (photos, rapports partagés).
//
// Les chemins sont passés au natif sous forme d'URI `file://` : Android
// (Uri.parse) coupe le chemin au premier `#` (fragment) et décode les `%`.
// Un nom de client, de site ou de local contenant `#` faisait donc écrire
// toutes les photos d'une visite dans le même fichier tronqué, chacune
// écrasant la précédente. `#` devient « n° », `%` devient « pct ».
// Accents et espaces restent lisibles dans le dossier Documents.
export function segmentNomFichierLisible(valeur = '', fallback = 'Photo', max = 80) {
  const propre = String(valeur || fallback)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s*#\s*/g, ' n°')
    .replace(/%/g, ' pct ')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
  return propre || fallback;
}
