/**
 * Moteur pur des explications animées (testé sous Node).
 *
 * Une fiche « libre » décrit une scène composée de symboles (chaudière, pompe,
 * vanne trois voies, moteur, capteur solaire…) et de liens (tuyau, gaine, fil,
 * fluide frigorigène, conduit de fumée). Chaque étape ne donne que ce qui change.
 *
 * Format compact d'une fiche (fichier de rubrique) :
 *   { id, t: titre, m: 'mots clés', el: { id: [type, x, y, props] | [lien, [x1,y1,x2,y2,…], props] },
 *     e: [[titre, texteTechnicien, texteClient, { id: {props}, $r: [[id|[x,y], 'repère'], …] }], …] }
 *
 * Repère SVG : 800 × 460, (x, y) = centre du symbole.
 */
import { PIECES_3D } from './pieces3d.js';

export const LARGEUR = 800;
export const HAUTEUR = 460;

/** Liens : le deuxième champ est une polyligne [x1, y1, x2, y2, …]. */
export const TYPES_LIENS = Object.freeze(['tu', 'fl', 'fi', 'ga', 'fu', 'tr']);

/** Symboles (dessinés dans ExplicationsPrimitives.js). */
export const TYPES_SYMBOLES = Object.freeze([
  // Production et combustion
  'chaud', 'brul', 'flam', 'chem', 'ventouse', 'silo', 'cuve',
  // Hydraulique
  'pomp', 'v2', 'v3', 'van', 'clap', 'ech', 'bal', 'rad', 'pl', 'vase', 'soup', 'purg', 'cpt', 'sond',
  'mano', 'thermo', 'bout', 'coll', 'filt', 'pot', 'adouc', 'reduc', 'disco', 'robi', 'debm',
  // Air
  'caiss', 'bouche', 'df', 'batt', 'reg', 'vent', 'humi', 'roue',
  // Froid et PAC
  'comp', 'cond', 'evap', 'det', 'ue', 'ui', 'v4',
  // Électricité
  'disj', 'diff', 'kont', 'rel', 'mot', 'var', 'transfo', 'lamp', 'inter', 'thst', 'auto', 'onde',
  'fus', 'terre', 'cptE', 'prise', 'condo', 'batte', 'tabl', 'pince', 'multi',
  // Renouvelables et sol
  'soleil', 'capt', 'pv', 'ond', 'sol', 'sgeo', 'chor', 'nappe', 'puits', 'eol', 'nuage',
  // Génériques
  'graph', 'jauge', 'cadran', 'txt', 'boite', 'fleche', 'goutte', 'bulles', 'part', 'onda', 'eclair',
  'gaz', 'detect', 'maison', 'piece', 'mur', 'fenetre', 'perso', 'horl', 'ecran', 'aimant', 'robgaz', 'arbre',
  // Pièce en 3D (vue éclatée) : ExplicationsPiece3D.js
  'p3d',
]);

const TOUS_TYPES = new Set([...TYPES_LIENS, ...TYPES_SYMBOLES]);

/** Propriétés admises (même sens pour tous les symboles). */
export const PROPRIETES = Object.freeze({
  on: 'actif (rotation, flamme, courant…)',
  v: 'vitesse de circulation ou de rotation, signe = sens',
  n: 'valeur 0 à 1 (ouverture, niveau, chaleur) ou mesure (°C, bar, Hz selon le symbole)',
  c: 'couleur ou fluide',
  k: 'variante de dessin',
  lbl: 'légende sous le symbole',
  t: 'texte affiché',
  w: 'largeur', h: 'hauteur', r: 'rotation en degrés', s: 'échelle',
  a: 'alerte (halo rouge)',
  hid: 'masqué',
  pts: 'courbe : valeurs 0 à 1', pts2: 'seconde courbe', xl: 'axe X', yl: 'axe Y', m: 'curseur 0 à 1',
  dx: 'flèche : décalage X', dy: 'flèche : décalage Y', b: 'gras', mx: 'maximum du cadran', mot: 'servomoteur',
  f: 'pièce 3D : partie mise en avant', cp: 'pièce 3D : vue en coupe', yaw: 'pièce 3D : orientation de départ (degrés)',
});

const CLES_PROPS = new Set(Object.keys(PROPRIETES));

/** Valeurs de `c` selon le lien. */
export const COULEURS_LIENS = Object.freeze({
  tu: ['ch', 'fr', 'ti', 'ef', 'ecs', 'gl', 'gz', 'fi', 'bo', 'va'],
  fl: ['hpg', 'hpl', 'bpl', 'bpg'],
  fi: ['L', 'L2', 'L3', 'N', 'PE', 'cmd', 'dcp', 'dcm', 'bus'],
  ga: ['neuf', 'vi', 'so', 'ex', 'ch', 'fr'],
  fu: ['fu', 'vp', 'ai'],
  tr: null,
});

export const DUREE_MIN = 5000;
export const DUREE_MAX = 16000;

/** Durée d'une étape selon le texte à lire. */
export function dureeEtape(etape, niveau = 'technicien') {
  const texte = niveau === 'client' ? etape?.client : etape?.technicien;
  const ms = 3500 + String(texte || '').length * (niveau === 'client' ? 48 : 40);
  return Math.max(DUREE_MIN, Math.min(DUREE_MAX, Math.round(ms / 100) * 100));
}

export function dureeFicheNiveau(fiche, niveau = 'technicien') {
  return (fiche?.etapes || []).reduce((t, e) => t + (e.duree || dureeEtape(e, niveau)), 0);
}

/* ------------------------------------------------------------------ */
/* Normalisation                                                        */
/* ------------------------------------------------------------------ */

export function estLien(type) { return TYPES_LIENS.includes(type); }

function normaliserElement(id, brut) {
  const [type, a, b, c] = brut;
  if (estLien(type)) return { id, type, lien: true, pts: a, ...(b || {}) };
  return { id, type, lien: false, x: a, y: b, ...(c || {}) };
}

/** Fiche compacte d'une rubrique → fiche complète. */
export function normaliserFiche(source, rubrique) {
  const elements = Object.entries(source.el || {}).map(([id, brut]) => normaliserElement(id, brut));
  return {
    id: source.id,
    moteur: 'libre',
    rubrique: rubrique?.id || null,
    titre: source.t,
    mots: source.m || '',
    resume: source.e?.[0]?.[2] || '',
    elements,
    etapes: (source.e || []).map(([titre, technicien, client, changes = {}]) => {
      const { $r, ...props } = changes;
      return { titre, technicien, client, changes: props, reperes: ($r || []).map(([cible, texte]) => ({ cible, texte })) };
    }),
  };
}

/** Rubrique compacte → rubrique complète (fiches normalisées). */
export function normaliserRubrique(source) {
  const rubrique = { id: source.id, titre: source.titre, icone: source.icone || 'document', resume: source.resume || '' };
  return { ...rubrique, fiches: (source.fiches || []).map((f) => normaliserFiche(f, rubrique)) };
}

/* ------------------------------------------------------------------ */
/* Scène                                                                */
/* ------------------------------------------------------------------ */

/** Centre d'un élément (milieu de la polyligne pour un lien). */
export function centreElement(e) {
  if (!e) return null;
  if (!e.lien) return { x: e.x, y: e.y };
  const p = e.pts || [];
  const n = Math.floor(p.length / 2);
  if (!n) return null;
  const i = Math.floor((n - 1) / 2);
  const j = Math.min(n - 1, i + 1);
  return { x: (p[i * 2] + p[j * 2]) / 2, y: (p[i * 2 + 1] + p[j * 2 + 1]) / 2 };
}

/** État des éléments à l'étape `index` (cumulatif) et repères de cette étape seulement. */
export function etatLibre(fiche, index) {
  const etapes = fiche?.etapes || [];
  const fin = Math.max(0, Math.min(etapes.length - 1, Number(index) || 0));
  const parId = new Map((fiche?.elements || []).map((e) => [e.id, { ...e }]));
  for (let i = 0; i <= fin && i < etapes.length; i += 1) {
    for (const [id, props] of Object.entries(etapes[i].changes || {})) {
      const e = parId.get(id);
      if (e) parId.set(id, { ...e, ...props });
    }
  }
  const reperes = (etapes[fin]?.reperes || []).map((r) => {
    const pos = Array.isArray(r.cible) ? { x: r.cible[0], y: r.cible[1] } : centreElement(parId.get(r.cible));
    return pos ? { ancre: Array.isArray(r.cible) ? r.cible.join(',') : r.cible, texte: r.texte, ax: pos.x, ay: pos.y } : null;
  }).filter(Boolean);
  return { elements: [...parId.values()], reperes };
}

/* ------------------------------------------------------------------ */
/* Étiquettes de repères                                                */
/* ------------------------------------------------------------------ */

export function largeurEtiquette(texte) {
  return Math.round(String(texte || '').length * 6.7 + 22);
}

function chevauche(a, b) {
  return a.x < b.x + b.l + 6 && b.x < a.x + a.l + 6 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4;
}

/** Place les étiquettes au-dessus de leur point (en dessous près du haut), sans chevauchement. */
export function placerEtiquettes(points) {
  const places = [];
  for (const r of points || []) {
    const l = largeurEtiquette(r.texte);
    const h = 26;
    let dessous = r.ay < 80;
    let y = dessous ? r.ay + 26 : r.ay - 34 - h;
    const x = Math.max(8, Math.min(LARGEUR - l - 8, r.ax - l / 2));
    let boite = { x, y, l, h };
    let essais = 0;
    while (places.some((p) => chevauche(p.boite, boite)) && essais < 8) {
      y += dessous ? h + 6 : -(h + 6);
      if (y < 4) { dessous = true; y = r.ay + 26; }
      if (y + h > HAUTEUR - 4) y = HAUTEUR - 4 - h;
      boite = { x, y, l, h };
      essais += 1;
    }
    places.push({ ...r, boite, dessous });
  }
  return places;
}

/* ------------------------------------------------------------------ */
/* Courbes                                                              */
/* ------------------------------------------------------------------ */

/** Points d'une courbe (valeurs 0 à 1, régulièrement espacées) dans une boîte w × h centrée. */
export function pointsCourbe(valeurs, w, h) {
  const n = (valeurs || []).length;
  if (n < 2) return [];
  return valeurs.map((v, i) => ({ x: -w / 2 + (i / (n - 1)) * w, y: h / 2 - Math.max(0, Math.min(1, v)) * h }));
}

/** Début d'une polyligne jusqu'à la fraction `f` de sa longueur. */
export function polylignePartielle(points, f) {
  if (!points.length) return [];
  const k = Math.max(0, Math.min(1, f));
  const seg = [];
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const l = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    seg.push(l); total += l;
  }
  const cible = total * k;
  const sortie = [points[0]];
  let cumul = 0;
  for (let i = 1; i < points.length; i += 1) {
    if (cumul + seg[i - 1] >= cible) {
      const r = seg[i - 1] ? (cible - cumul) / seg[i - 1] : 0;
      sortie.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * r, y: points[i - 1].y + (points[i].y - points[i - 1].y) * r });
      return sortie;
    }
    cumul += seg[i - 1];
    sortie.push(points[i]);
  }
  return sortie;
}

/** Valeur d'une courbe à la fraction `m` (interpolation linéaire). */
export function valeurCourbe(valeurs, m) {
  const n = (valeurs || []).length;
  if (!n) return 0;
  const pos = Math.max(0, Math.min(1, m)) * (n - 1);
  const i = Math.floor(pos);
  const j = Math.min(n - 1, i + 1);
  return valeurs[i] + (valeurs[j] - valeurs[i]) * (pos - i);
}

/* ------------------------------------------------------------------ */
/* Recherche                                                            */
/* ------------------------------------------------------------------ */

export function normaliserTexte(texte) {
  return String(texte || '')
    .toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9₀-₉%°]+/g, ' ')
    .trim();
}

/** Abréviations du métier : la requête est complétée par leur forme longue. */
export const SYNONYMES = Object.freeze({
  v3v: 'vanne 3 voies trois', v2v: 'vanne 2 voies deux', '3v': 'trois voies', pac: 'pompe a chaleur',
  ecs: 'eau chaude sanitaire', vmc: 'ventilation mecanique', cta: 'centrale traitement air', tri: 'triphase',
  mono: 'monophase', vfd: 'variateur', variateur: 'variateur frequence', cop: 'performance', clim: 'climatisation',
  pv: 'photovoltaique', geo: 'geothermie', rcu: 'reseau chaleur', co: 'monoxyde carbone', ddr: 'differentiel',
  dj: 'disjoncteur', ef: 'eau froide', bt: 'basse temperature', hp: 'haute pression', bp: 'basse pression',
  desembouage: 'boues', boue: 'boues', condensation: 'condensation', ramonage: 'ramonage cheminee conduit',
  thermostat: 'thermostat', cesi: 'solaire chauffe eau', ssc: 'solaire combine', puits: 'puits canadien forage',
});

function motsDe(texte) { return normaliserTexte(texte).split(' ').filter(Boolean); }

/** Index de recherche (calculé une fois). */
export function construireIndex(rubriques) {
  const entrees = [];
  for (const r of rubriques) {
    for (const f of r.fiches) {
      entrees.push({
        fiche: f,
        rubrique: r,
        titre: normaliserTexte(f.titre),
        motsTitre: motsDe(f.titre),
        mots: ` ${normaliserTexte(`${f.mots} ${f.id.replace(/-/g, ' ')}`)}`,
        rub: ` ${normaliserTexte(r.titre)}`,
        etapes: ` ${normaliserTexte((f.etapes || []).map((e) => e.titre).join(' '))}`,
        textes: ` ${normaliserTexte((f.etapes || []).map((e) => `${e.technicien} ${e.client}`).join(' '))}`,
      });
    }
  }
  return entrees;
}

/**
 * Un mot court (moins de 4 lettres : « tri », « pac », « eau ») ne compte qu’en
 * début de mot, sinon « tri » trouverait « électrique ». Les champs indexés
 * commencent par une espace pour permettre ce test sans expression régulière.
 */
function contient(champ, mot, court) {
  return champ.includes(court ? ` ${mot}` : mot);
}

function scoreMot(entree, mot) {
  const court = mot.length < 4;
  if (entree.motsTitre.some((m) => m.startsWith(mot))) return 12;
  if (contient(entree.mots, mot, true)) return 10;
  if (!court && entree.titre.includes(mot)) return 8;
  if (!court && entree.mots.includes(mot)) return 6;
  if (contient(entree.rub, mot, court)) return 4;
  if (contient(entree.etapes, mot, court)) return 3;
  if (contient(entree.textes, mot, court)) return 1;
  return 0;
}

/**
 * Recherche : les fiches qui contiennent tous les mots (directement ou par
 * synonyme) passent en premier ; s’il y en a peu, celles qui en contiennent
 * une partie suivent. Tri par pertinence puis par titre.
 */
export function rechercher(index, requete, limite = 80) {
  const mots = motsDe(requete).filter((m) => m.length >= 2 || /\d/.test(m));
  if (!mots.length) return [];
  // Les synonymes sont découpés une seule fois par requête, pas par fiche.
  const variantes = mots.map((mot) => (SYNONYMES[mot] ? motsDe(SYNONYMES[mot]) : []));
  const phrase = mots.length > 1 ? mots.join(' ') : '';
  const complets = [];
  const partiels = [];
  for (const entree of index) {
    let total = 0;
    let trouves = 0;
    mots.forEach((mot, i) => {
      let s = scoreMot(entree, mot);
      if (!s && variantes[i].length) s = Math.max(...variantes[i].map((m) => scoreMot(entree, m))) * 0.9;
      if (s) { total += s; trouves += 1; }
    });
    // Les mots tapés dans l’ordre, tels quels dans le titre ou les mots clés : bonus.
    if (phrase && (entree.titre.includes(phrase) || entree.mots.includes(phrase))) total += 15;
    if (trouves === mots.length) complets.push({ fiche: entree.fiche, rubrique: entree.rubrique, score: total });
    else if (trouves && mots.length > 1) partiels.push({ fiche: entree.fiche, rubrique: entree.rubrique, score: total * trouves / mots.length });
  }
  // À score égal, le titre le plus court (le plus direct) passe devant.
  const ordre = (a, b) => b.score - a.score || a.fiche.titre.length - b.fiche.titre.length || a.fiche.titre.localeCompare(b.fiche.titre, 'fr');
  complets.sort(ordre);
  // Peu de résultats exacts : on complète avec les fiches qui contiennent une partie des mots.
  if (complets.length < 12) partiels.sort(ordre);
  else partiels.length = 0;
  return complets.concat(partiels).slice(0, limite);
}

/* ------------------------------------------------------------------ */
/* Contrôle de cohérence                                                */
/* ------------------------------------------------------------------ */

/** Empreinte de la scène : deux fiches ne peuvent pas partager le même décor. */
export function empreinteScene(fiche) {
  return (fiche.elements || [])
    .map((e) => (e.lien ? `${e.type}:${(e.pts || []).map((v) => Math.round(v / 10)).join('.')}` : `${e.type}${e.type === 'p3d' ? `:${e.k}:${Number(e.yaw) || 0}` : ''}@${Math.round(e.x / 10)},${Math.round(e.y / 10)}`))
    .sort()
    .join('|');
}

/** Une pièce 3D désigne un modèle connu et des parties qui existent. */
function verifierPiece3d(e, etapes, ou, erreurs) {
  const modele = PIECES_3D[e.k];
  if (!modele) { erreurs.push(`${ou} : pièce 3D inconnue « ${e.k} »`); return; }
  const parties = new Set(modele.parties.map((p) => p.id));
  const focus = [e.f, ...(etapes || []).map((et) => et.changes?.[e.id]?.f)].filter(Boolean);
  for (const f of focus) if (!parties.has(f)) erreurs.push(`${ou} : partie « ${f} » absente de ${e.k}`);
}

function verifierProps(props, ou, erreurs) {
  for (const cle of Object.keys(props || {})) {
    if (!CLES_PROPS.has(cle)) erreurs.push(`${ou} : propriété inconnue « ${cle} »`);
  }
}

export function validerRubriques(rubriques) {
  const erreurs = [];
  const ids = new Set();
  const empreintes = new Map();
  const idsRubriques = new Set();
  for (const r of rubriques) {
    if (!r.id || idsRubriques.has(r.id)) erreurs.push(`rubrique en double ou sans identifiant : ${r.id}`);
    idsRubriques.add(r.id);
    if (!r.titre) erreurs.push(`${r.id} : rubrique sans titre`);
    if (!r.fiches?.length) erreurs.push(`${r.id} : rubrique vide`);
    for (const f of r.fiches || []) {
      const ou = f.id || '(sans id)';
      if (!f.id || ids.has(f.id)) erreurs.push(`fiche en double ou sans identifiant : ${f.id}`);
      ids.add(f.id);
      if (!f.titre) erreurs.push(`${ou} : titre manquant`);
      if ((f.etapes || []).length < 3) erreurs.push(`${ou} : moins de trois étapes`);
      (f.etapes || []).forEach((e, i) => {
        const oe = `${ou} étape ${i + 1}`;
        if (!e.titre) erreurs.push(`${oe} : titre manquant`);
        if (!e.technicien || !e.client) erreurs.push(`${oe} : un niveau de texte manque`);
        if (e.technicien && e.technicien === e.client) erreurs.push(`${oe} : textes identiques`);
        if (e.client && e.client.length > 230) erreurs.push(`${oe} : texte client trop long (${e.client.length})`);
      });
      if (f.moteur !== 'libre') continue;
      const parId = new Map(f.elements.map((e) => [e.id, e]));
      // Une pièce 3D (des centaines de faces) suffit à remplir la scène.
      if (f.elements.length < 3 && !f.elements.some((e) => e.type === 'p3d')) erreurs.push(`${ou} : scène trop pauvre`);
      for (const e of f.elements) {
        const oe = `${ou}/${e.id}`;
        if (!TOUS_TYPES.has(e.type)) { erreurs.push(`${oe} : type inconnu « ${e.type} »`); continue; }
        const { id, type, lien, pts, x, y, ...props } = e;
        verifierProps(props, oe, erreurs);
        if (lien) {
          if (!Array.isArray(pts) || pts.length < 4 || pts.length % 2) erreurs.push(`${oe} : polyligne invalide`);
          else if (pts.some((v, i) => !Number.isFinite(v) || v < 0 || v > (i % 2 ? HAUTEUR : LARGEUR))) erreurs.push(`${oe} : point hors cadre`);
          const couleurs = COULEURS_LIENS[type];
          if (couleurs && props.c && !couleurs.includes(props.c)) erreurs.push(`${oe} : couleur « ${props.c} » inconnue pour ${type}`);
        } else if (!(x >= 0 && x <= LARGEUR && y >= 0 && y <= HAUTEUR)) {
          erreurs.push(`${oe} : position hors cadre`);
        }
        if (type === 'p3d') verifierPiece3d(e, f.etapes, oe, erreurs);
      }
      f.etapes.forEach((e, i) => {
        const oe = `${ou} étape ${i + 1}`;
        for (const [id, props] of Object.entries(e.changes || {})) {
          if (!parId.has(id)) erreurs.push(`${oe} : élément inconnu « ${id} »`);
          verifierProps(props, `${oe}/${id}`, erreurs);
        }
        for (const r of e.reperes) {
          if (!r.texte || r.texte.length > 40) erreurs.push(`${oe} : repère vide ou trop long « ${r.texte} »`);
          if (Array.isArray(r.cible)) {
            if (!(r.cible[0] >= 0 && r.cible[0] <= LARGEUR && r.cible[1] >= 0 && r.cible[1] <= HAUTEUR)) erreurs.push(`${oe} : repère hors cadre`);
          } else if (!parId.has(r.cible)) erreurs.push(`${oe} : repère sur élément inconnu « ${r.cible} »`);
        }
      });
      const emp = empreinteScene(f);
      if (empreintes.has(emp)) erreurs.push(`${ou} : même décor que ${empreintes.get(emp)}`);
      empreintes.set(emp, ou);
    }
  }
  return erreurs;
}
