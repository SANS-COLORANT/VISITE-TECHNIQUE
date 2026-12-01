/**
 * Pictogrammes du rapport METRA (trait 1,7 sur grille 24 × 24, couleur
 * héritée). Dessinés pour le rapport : pas de banque d'icônes externe.
 */
const P = {
  batiment: '<path d="M4 21V5.5L12 3l8 2.5V21"/><path d="M2.5 21h19"/><path d="M8 8.5h1.5M14.5 8.5H16M8 12h1.5M14.5 12H16M8 15.5h1.5M14.5 15.5H16"/><path d="M10.5 21v-3.5h3V21"/>',
  reseau: '<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M7.2 6h9.6M6.1 7.9l4.8 8.3M17.9 7.9l-4.8 8.3"/>',
  flamme: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.6 3-5.4 3.6-9.4 2.4 1.6 3 3.6 3 5.2 1-.6 1.6-1.8 1.8-3 2 1.8 3.6 4.2 3.6 7.2 0 3.2-2.4 5.6-6 5.6z"/><path d="M12 21c-1.5 0-2.6-1.1-2.6-2.6 0-1.6 1.2-2.4 2.2-3.8 1.4 1.2 3 2.2 3 3.8 0 1.5-1.1 2.6-2.6 2.6z"/>',
  goutte: '<path d="M12 3.2c3.2 4.2 6 7.4 6 10.8a6 6 0 0 1-12 0c0-3.4 2.8-6.6 6-10.8z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
  robinet: '<path d="M4 9h9a4 4 0 0 1 4 4v1.5"/><path d="M4 6.5v5"/><path d="M8.5 9V6.5M6.5 5.5h4"/><path d="M17 17.5c0 1.2-.8 2.2-1.8 2.2s-1.7-1-1.7-2.2c0-1 .9-2 1.7-3 .9 1 1.8 2 1.8 3z"/>',
  thermostat: '<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="11" r="4"/><path d="M12 11l2-2"/><path d="M8.5 17.5h7"/>',
  thermometre: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 17.5V9"/><path d="M16.5 6h2M16.5 9h2M16.5 12h2"/>',
  cle: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2.5"/>',
  niveau: '<path d="M3 20h4v-4h4v-4h4V8h4V4h2"/><path d="M3 20h18"/>',
  flocon: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M4 10.6l3-.6-.8-3M20 13.4l-3 .6.8 3M4 13.4l3 .6-.8 3M20 10.6l-3-.6.8-3"/>',
  ventilateur: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c-.4-2.8.6-4.8 2.8-5.2 1.6 1.6.4 4.2-2.8 5.2zM13.4 12.8c2.6 1 3.8 2.9 3 5-2.2.4-3.6-2.1-3-5zM10.6 12.8c-2.2 1.8-4.4 2-5.6.2 1-2 3.8-1.8 5.6-.2z"/>',
  radiateur: '<rect x="3" y="5" width="18" height="13" rx="1.5"/><path d="M7 5v13M11 5v13M15 5v13M19 5v13"/><path d="M5 18v2.5M19 18v2.5"/>',
  plancher: '<path d="M3 20h18"/><path d="M4 16.5h14.5a1.75 1.75 0 0 0 0-3.5H5.5a1.75 1.75 0 0 1 0-3.5h13a1.75 1.75 0 0 0 0-3.5H6"/>',
  eclair: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z"/>',
  compteur: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><circle cx="12" cy="17" r="1.3"/><path d="M6.5 12.5l1 .6M12 7.5v1.2M17.5 12.5l-1 .6"/>',
  bouclier: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6L12 3z"/><path d="M8.6 12.2l2.4 2.4 4.4-4.6"/>',
  feuille: '<path d="M5 19c0-8.5 5.5-14 15-14 0 9.5-5.5 15-14 15"/><path d="M5 19c3-4 6-6.8 10-9"/>',
  outil: '<path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L3.8 17.2a1.6 1.6 0 0 0 2.3 2.3l5.7-5.7a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.3-.4-.4-2.3 2.5-2.5z"/>',
  remplacer: '<path d="M4.5 10a7.5 7.5 0 0 1 13.4-3.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M19.5 14a7.5 7.5 0 0 1-13.4 3.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
  bulle: '<path d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  pompe: '<circle cx="12" cy="12" r="7"/><path d="M12 5l6.1 10.5H5.9z"/><path d="M2 12h3M19 12h3"/>',
  vanne: '<path d="M4 7v10l8-5zM20 7v10l-8-5z"/><path d="M12 12V5M9 5h6"/>',
  echangeur: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7.5 7.5l3 2-3 2 3 2-3 2M16.5 7.5l-3 2 3 2-3 2 3 2"/>',
  chaudiere: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 16.5c-1.6 0-2.6-1-2.6-2.4 0-1.6 1.4-2.4 1.8-4.1 1 .7 1.4 1.6 1.4 2.4.5-.3.7-.8.8-1.3.9.8 1.6 1.8 1.6 3 0 1.4-1.4 2.4-3 2.4z"/><path d="M8.5 6.5h7"/>',
  pac: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="9" cy="12" r="4"/><path d="M9 8v8M5 12h8M6.2 9.2l5.6 5.6M11.8 9.2l-5.6 5.6"/><path d="M16 9h3M16 12h3M16 15h3"/>',
  traitement: '<path d="M8 3h8M9 3v5l-4.5 9a2.6 2.6 0 0 0 2.3 4h10.4a2.6 2.6 0 0 0 2.3-4L15 8V3"/><path d="M6.5 14.5h11"/>',
  regulation: '<rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M7 20h10M12 16v4"/><path d="M6.5 12.5l3-3 2.5 2 5.5-4.5"/>',
  camera: '<path d="M4 7.5h3.5L9 5h6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>',
  liste: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  alerte: '<path d="M12 3.5L2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17v.3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.3"/>',
  tuyau: '<path d="M3 7h9a6 6 0 0 1 6 6v8"/><path d="M3 13h8a1 1 0 0 1 1 1v7"/><path d="M3 5v10M16 21h6"/>',
  climatisation: '<rect x="2.5" y="4" width="19" height="9" rx="1.6"/><path d="M5.5 10h13"/><path d="M8 16.5c0 1.5-1 2.5-1 4M12 16.5c0 1.5-1 2.5-1 4M16 16.5c0 1.5-1 2.5-1 4"/>',
  piscine: '<path d="M3 17c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/><path d="M8 15V5a2 2 0 0 1 4 0M14 15V5a2 2 0 0 1 4 0M8 9h6M8 12.5h6"/>',
  electricite: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12.8 7l-3.3 5h3.4l-1.7 5"/>',
  calendrier: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
};

export function icone(nom, { taille = null, classe = '', titre = '' } = {}) {
  const corps = P[nom] || P.info;
  const dim = taille ? ` width="${taille}" height="${taille}"` : '';
  return `<svg class="ic ${classe}" viewBox="0 0 24 24"${dim} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${titre ? `<title>${titre}</title>` : ''}${corps}</svg>`;
}

/** Corps SVG brut (pour inclusion dans un schéma). */
export function iconeBrute(nom) { return P[nom] || P.info; }

// Correspondances mots-clés → pictogramme. L'ordre compte : du plus précis
// au plus générique. Aucune donnée n'est déduite : seul le dessin change.
const REGLES = [
  [/plancher/i, 'plancher'],
  [/radiateur|[ée]metteur/i, 'radiateur'],
  [/ventilo|\bcta\b|caisson|ventil|extract|vmc|soufflage|\bair\b/i, 'ventilateur'],
  [/boucle|ecs|eau chaude|sanitaire|pr[ée]parateur|ballon/i, 'robinet'],
  [/froid|glac|dry ?cooler|frigo|refroid/i, 'flocon'],
  [/clim/i, 'climatisation'],
  [/r[ée]seau de chaleur|rcu|chauffage urbain|sous-?station|[ée]changeur/i, 'reseau'],
  [/pompe à chaleur|\bpac\b/i, 'pac'],
  [/chaudi[èe]re|br[ûu]leur|chaufferie|gaz|fioul|bois/i, 'chaudiere'],
  [/pompe|circulateur|accélérateur/i, 'pompe'],
  [/vanne|v[23]v|clapet|robinet/i, 'vanne'],
  [/adoucisseur|traitement|filtre|d[ée]semboueur|clarificateur|pot à boue/i, 'traitement'],
  [/r[ée]gulation|automate|gtb|gtc|t[ée]l[ée]gestion|programm/i, 'regulation'],
  [/thermostat|consigne/i, 'thermostat'],
  [/temp[ée]rature|°c|tnc|t° ?ext/i, 'thermometre'],
  [/compteur|index|mwh|kwh|m³|m3/i, 'compteur'],
  [/acc[èe]s|cl[ée]|serrure|verrou/i, 'cle'],
  [/situation|niveau|[ée]tage|sous-sol|rdc|rez/i, 'niveau'],
  [/[ée]lectri|armoire|tgbt|baes|[ée]clairage/i, 'electricite'],
  [/conformit[ée]|s[ée]curit[ée]|extincteur|pompier/i, 'bouclier'],
  [/am[ée]lioration|[ée]conomie|[ée]nerg[ée]tique/i, 'feuille'],
  [/chauffage|chaud/i, 'flamme'],
  [/distribution|tuyauterie|calorifuge|r[ée]seau/i, 'tuyau'],
  [/date|visite/i, 'calendrier'],
  [/local|site|b[âa]timent|installation/i, 'batiment'],
];

export function iconePour(...textes) {
  const t = textes.filter(Boolean).join(' ');
  for (const [re, nom] of REGLES) if (re.test(t)) return nom;
  return 'info';
}

// Postes de réserves → pictogramme et couleur
export function styleposte(poste = '') {
  const p = String(poste);
  if (/conformit/i.test(p)) return { icone: 'bouclier', couleur: '#C0392B' };
  if (/p3|remplac/i.test(p)) return { icone: 'remplacer', couleur: '#2B8EA6' };
  if (/p2|travaux|r[ée]par/i.test(p)) return { icone: 'outil', couleur: '#F07E31' };
  if (/am[ée]lior|optimi|[ée]conom/i.test(p)) return { icone: 'feuille', couleur: '#7FAE36' };
  return { icone: 'bulle', couleur: '#595959' };
}
