/**
 * Réglages > Explications : petit moteur 3D sans dépendance.
 *
 * Les pièces sont des maillages procéduraux (cylindres, tubes, boîtes,
 * sphères, balayages) rangés en parties nommées. Le rendu projette les faces
 * en perspective, élimine les faces cachées, trie par profondeur (algorithme
 * du peintre) et ombre chaque face (ambiante + diffuse + reflet). Le résultat
 * est une liste de polygones 2D prête pour react-native-svg.
 *
 * Fonctions pures : testées par tests/explications3d.test.mjs.
 */

/* ------------------------------------------------------------------ */
/* Vecteurs et rotations                                                */
/* ------------------------------------------------------------------ */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

/** Rotation d'un point autour de x, y puis z (radians). */
export function tourner(p, rx = 0, ry = 0, rz = 0) {
  let [x, y, z] = p;
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (ry) { const c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; }
  if (rz) { const c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; }
  return [x, y, z];
}

function tournerAxe(p, axe, angle) {
  if (!angle) return p;
  if (axe === 'x') return tourner(p, angle, 0, 0);
  if (axe === 'z') return tourner(p, 0, 0, angle);
  return tourner(p, 0, angle, 0);
}

/** Normale d'une face (règle de la main droite sur les trois premiers points non alignés). */
export function normale(face) {
  const p0 = face[0];
  for (let i = 1; i < face.length - 1; i += 1) {
    const n = cross(sub(face[i], p0), sub(face[i + 1], p0));
    if (Math.hypot(n[0], n[1], n[2]) > 1e-9) return norm(n);
  }
  return [0, 0, 1];
}

export function centroide(face) {
  const c = [0, 0, 0];
  for (const p of face) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
  return mul(c, 1 / face.length);
}

/** Oriente la face pour que sa normale suive `vers` (sortante). */
function orienter(face, vers) {
  return dot(normale(face), vers) < 0 ? face.slice().reverse() : face;
}

/* ------------------------------------------------------------------ */
/* Primitives (repère local, axe principal y)                           */
/* ------------------------------------------------------------------ */

const DEG = Math.PI / 180;

/** Axe y → axe demandé (rotations propres : l'orientation des faces est conservée). */
function versAxe(p, axe) {
  if (axe === 'x') return [p[1], -p[0], p[2]];
  if (axe === 'z') return [p[0], -p[2], p[1]];
  return p;
}

/** Place un maillage : rotation en degrés puis décalage. */
export function placer(faces, { rot = [0, 0, 0], o = [0, 0, 0] } = {}) {
  const [rx, ry, rz] = rot.map((v) => v * DEG);
  return faces.map((f) => f.map((p) => add(tourner(p, rx, ry, rz), o)));
}

function finir(faces, axe, opts) {
  return placer(faces.map((f) => f.map((p) => versAxe(p, axe))), opts);
}

/** Cylindre ou tronc de cône. r2 : rayon du haut. */
export function cyl({ r = 10, r2 = r, h = 10, seg = 20, axe = 'y', ouvert = false, ...opts } = {}) {
  const faces = [];
  const bas = [];
  const haut = [];
  for (let i = 0; i < seg; i += 1) {
    const t = (i / seg) * Math.PI * 2;
    bas.push([r * Math.cos(t), -h / 2, r * Math.sin(t)]);
    haut.push([r2 * Math.cos(t), h / 2, r2 * Math.sin(t)]);
  }
  for (let i = 0; i < seg; i += 1) {
    const j = (i + 1) % seg;
    const t = ((i + 0.5) / seg) * Math.PI * 2;
    faces.push(orienter([bas[i], haut[i], haut[j], bas[j]], [Math.cos(t), (r - r2) / Math.max(h, 1e-6), Math.sin(t)]));
  }
  if (!ouvert) {
    if (r2 > 0) faces.push(orienter(haut.slice(), [0, 1, 0]));
    if (r > 0) faces.push(orienter(bas.slice(), [0, -1, 0]));
  }
  return finir(faces, axe, opts);
}

/** Tube (anneau épais) : rayon extérieur r, intérieur ri. */
export function tube({ r = 10, ri = 6, h = 10, seg = 20, axe = 'y', ...opts } = {}) {
  const faces = [];
  const pt = (rr, y, t) => [rr * Math.cos(t), y, rr * Math.sin(t)];
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const b = ((i + 1) / seg) * Math.PI * 2;
    const m = (a + b) / 2;
    const rad = [Math.cos(m), 0, Math.sin(m)];
    faces.push(orienter([pt(r, -h / 2, a), pt(r, h / 2, a), pt(r, h / 2, b), pt(r, -h / 2, b)], rad));
    faces.push(orienter([pt(ri, -h / 2, a), pt(ri, h / 2, a), pt(ri, h / 2, b), pt(ri, -h / 2, b)], mul(rad, -1)));
    faces.push(orienter([pt(ri, h / 2, a), pt(r, h / 2, a), pt(r, h / 2, b), pt(ri, h / 2, b)], [0, 1, 0]));
    faces.push(orienter([pt(ri, -h / 2, a), pt(r, -h / 2, a), pt(r, -h / 2, b), pt(ri, -h / 2, b)], [0, -1, 0]));
  }
  return finir(faces, axe, opts);
}

/** Boîte de dimensions x, y, z centrée. */
export function boite({ x = 10, y = 10, z = 10, ...opts } = {}) {
  const [a, b, c] = [x / 2, y / 2, z / 2];
  const P = (i, j, k) => [i * a, j * b, k * c];
  const faces = [
    [[1, 0, 0], [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)]],
    [[-1, 0, 0], [P(-1, -1, -1), P(-1, 1, -1), P(-1, 1, 1), P(-1, -1, 1)]],
    [[0, 1, 0], [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)]],
    [[0, -1, 0], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)]],
    [[0, 0, 1], [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)]],
    [[0, 0, -1], [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)]],
  ].map(([n, f]) => orienter(f, n));
  return placer(faces, opts);
}

/** Sphère (ou ellipsoïde avec sy) ; `de`/`a` limitent la latitude (0 = pôle haut, 1 = pôle bas). */
export function sphere({ r = 10, sy = 1, seg = 16, anneaux = 10, de = 0, a = 1, ...opts } = {}) {
  const faces = [];
  const pt = (u, v) => {
    const phi = v * Math.PI;
    const t = u * Math.PI * 2;
    return [r * Math.sin(phi) * Math.cos(t), r * sy * Math.cos(phi), r * Math.sin(phi) * Math.sin(t)];
  };
  const n0 = Math.round(de * anneaux);
  const n1 = Math.round(a * anneaux);
  for (let j = n0; j < n1; j += 1) {
    for (let i = 0; i < seg; i += 1) {
      const u0 = i / seg, u1 = (i + 1) / seg, v0 = j / anneaux, v1 = (j + 1) / anneaux;
      const f = [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
      const nettoye = f.filter((p, k) => k === 0 || Math.hypot(...sub(p, f[k - 1])) > 1e-6);
      if (nettoye.length >= 3) faces.push(orienter(nettoye, centroide(nettoye)));
    }
  }
  return placer(faces, opts);
}

/** Balayage d'une section ronde (k côtés) le long d'une polyligne 3D. */
export function balayage(points, { r = 2, k = 6, haut = [0, 1, 0], ...opts } = {}) {
  const faces = [];
  const anneaux = points.map((p, i) => {
    const av = points[Math.max(0, i - 1)];
    const ap = points[Math.min(points.length - 1, i + 1)];
    const t = norm(sub(ap, av));
    let u = cross(t, haut);
    if (Math.hypot(...u) < 1e-6) u = cross(t, [1, 0, 0]);
    u = norm(u);
    const w = norm(cross(u, t));
    return Array.from({ length: k }, (_, j) => {
      const a = (j / k) * Math.PI * 2;
      return add(p, add(mul(u, r * Math.cos(a)), mul(w, r * Math.sin(a))));
    });
  });
  for (let i = 0; i < points.length - 1; i += 1) {
    const milieu = mul(add(points[i], points[i + 1]), 0.5);
    for (let j = 0; j < k; j += 1) {
      const jj = (j + 1) % k;
      const f = [anneaux[i][j], anneaux[i + 1][j], anneaux[i + 1][jj], anneaux[i][jj]];
      faces.push(orienter(f, sub(centroide(f), milieu)));
    }
  }
  return placer(faces, opts);
}

/** Hélice (ressort, serpentin) autour de l'axe y. */
export function helice({ r = 10, pas = 6, tours = 5, fil = 1.5, k = 5, pointsParTour = 14, ...opts } = {}) {
  const n = Math.round(tours * pointsParTour);
  const h = pas * tours;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / pointsParTour) * Math.PI * 2;
    return [r * Math.cos(t), -h / 2 + (i / n) * h, r * Math.sin(t)];
  });
  return balayage(pts, { r: fil, k, haut: [0, 1, 0], ...opts });
}

/** Ailettes ou pales : n boîtes réparties autour de l'axe y. */
export function pales({ n = 6, r0 = 4, r1 = 20, h = 8, e = 1.6, vrille = 25, ...opts } = {}) {
  const base = placer(boite({ x: r1 - r0, y: h, z: e }), { rot: [vrille, 0, 0], o: [(r0 + r1) / 2, 0, 0] });
  const faces = [];
  for (let i = 0; i < n; i += 1) faces.push(...placer(base, { rot: [0, (i / n) * 360, 0] }));
  return placer(faces, opts);
}

/* ------------------------------------------------------------------ */
/* Couleurs                                                             */
/* ------------------------------------------------------------------ */

/**
 * Matières : c couleur de base, spec intensité du reflet, br brillance (taille du reflet,
 * plus grand = plus net), met part métallique (reflet teinté par la couleur, reflet du
 * décor ciel/sol), rug rugosité (adoucit le reflet du décor).
 */
export const MATIERES = Object.freeze({
  fonte: { c: '#4F565E', spec: 0.16, br: 10, met: 0.35, rug: 0.85 },
  acier: { c: '#9AA3AD', spec: 0.55, br: 34, met: 0.8, rug: 0.4 },
  inox: { c: '#C9CFD6', spec: 0.85, br: 60, met: 0.95, rug: 0.15 },
  laiton: { c: '#C9A24A', spec: 0.75, br: 42, met: 0.9, rug: 0.25 },
  cuivre: { c: '#C46A3C', spec: 0.7, br: 38, met: 0.9, rug: 0.3 },
  bobine: { c: '#B5562B', spec: 0.45, br: 26, met: 0.7, rug: 0.45 },
  plastique: { c: '#E8E6E1', spec: 0.22, br: 18, met: 0, rug: 0.6 },
  noir: { c: '#34373B', spec: 0.25, br: 22, met: 0, rug: 0.5 },
  rouge: { c: '#C8372D', spec: 0.3, br: 24, met: 0, rug: 0.45 },
  bleu: { c: '#2F6FB2', spec: 0.3, br: 24, met: 0, rug: 0.45 },
  vert: { c: '#3E9A5C', spec: 0.25, br: 22, met: 0, rug: 0.5 },
  orange: { c: '#F26426', spec: 0.3, br: 24, met: 0, rug: 0.45 },
  caoutchouc: { c: '#262626', spec: 0.06, br: 6, met: 0, rug: 1 },
  aimant: { c: '#6E5A8C', spec: 0.35, br: 28, met: 0.5, rug: 0.4 },
  cire: { c: '#E7C96A', spec: 0.3, br: 14, met: 0, rug: 0.7 },
  verre: { c: '#BFE3F2', spec: 0.9, br: 70, met: 0.2, rug: 0.05 },
});

export const COULEURS_FLUX = Object.freeze({
  ch: '#E0452F', fr: '#2F7FD0', ef: '#3E9BE0', ecs: '#E67E22', gz: '#E3B11F', bo: '#7E5A3A',
  air: '#8FB8D8', fu: '#7F7F7F', hpg: '#D35400', hpl: '#C0392B', bpl: '#2980B9', bpg: '#5DADE2',
  fi: '#B07A2A', gl: '#5DBB7A',
});

function hexRgb(h) {
  const s = String(h || '#888888').replace('#', '');
  const v = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function teinte(base, diffuse, spec) {
  const [r, g, b] = hexRgb(base);
  const k = 0.34 + 0.66 * diffuse;
  const f = (c) => Math.max(0, Math.min(255, Math.round(c * k + 255 * spec)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// Décor reflété par les métaux : ciel clair en haut, atelier sombre en bas, horizon chaud.
const CIEL = [236, 242, 248];
const HORIZON = [214, 204, 188];
const SOL = [70, 64, 58];

/**
 * Ombrage d'une face : diffus (lumière principale + ciel), reflet net (Blinn-Phong),
 * reflet du décor pour les métaux (teinté par la couleur) et liseré de Fresnel.
 * n : normale en repère de vue (y vers le haut, la caméra regarde vers +z).
 */
export function ombrer(mat, n, { accent = 0 } = {}) {
  const base = hexRgb(mat.couleur);
  const met = mat.met ?? 0;
  const rug = mat.rug ?? 0.5;
  const diffuse = Math.max(0, dot(n, LUMIERE));
  const ciel = 0.5 + 0.5 * n[1];
  const reflet = Math.pow(Math.max(0, dot(n, DEMI)), mat.br ?? 22) * (mat.spec ?? 0.2);
  // Direction réfléchie de la vue : sa hauteur choisit le morceau de décor reflété.
  const vz = -n[2];
  const ry = 2 * vz * n[1];
  const t = Math.max(-1, Math.min(1, ry * (1 - 0.5 * rug)));
  const decor = t >= 0 ? CIEL.map((c, i) => HORIZON[i] + (c - HORIZON[i]) * t) : SOL.map((c, i) => HORIZON[i] + (c - HORIZON[i]) * -t);
  const fresnel = Math.pow(1 - Math.max(0, Math.min(1, vz)), 3) * 0.22 * (1 - rug * 0.6);
  const out = base.map((c, i) => {
    const diffus = c * (0.3 + 0.12 * ciel + 0.6 * diffuse) * (1 - met * 0.55);
    const env = met * (0.55 - rug * 0.25) * (decor[i] * (0.35 + 0.65 * c / 255));
    const brillant = 255 * reflet * (met ? 0.6 + 0.4 * c / 255 : 1);
    return Math.max(0, Math.min(255, Math.round(diffus + env + brillant + 255 * (fresnel + accent))));
  });
  return `rgb(${out[0]},${out[1]},${out[2]})`;
}

/* ------------------------------------------------------------------ */
/* Modèles                                                              */
/* ------------------------------------------------------------------ */

/**
 * Partie : { id, nom, mat | c, faces, ecl: [dx,dy,dz], env (enveloppe),
 *   tourne: { axe, vit, centre } , orbite: { r, vit } }.
 * Modèle : { id, titre, parties, flux: [{ partie, pts }], yaw, pitch }.
 */
const CACHE = new WeakMap();

function preparer(modele) {
  let c = CACHE.get(modele);
  if (c) return c;
  const parties = modele.parties.map((p) => {
    const sommets = p.faces.flat();
    const centre = sommets.length ? centroide(sommets) : [0, 0, 0];
    const m = MATIERES[p.mat] || {};
    return { ...p, centre, couleur: p.c || m.c || '#999999', spec: m.spec ?? 0.2, br: m.br ?? 22, met: p.c ? 0 : m.met ?? 0, rug: m.rug ?? 0.5 };
  });
  // Boîte englobante assemblée (k = 0) et éclatée (k = 1) : centre et rayon.
  const cadre = (k) => {
    const mn = [Infinity, Infinity, Infinity];
    const mx = [-Infinity, -Infinity, -Infinity];
    for (const p of parties) {
      const e = p.ecl || [0, 0, 0];
      for (const f of p.faces) for (const s of f) for (let i = 0; i < 3; i += 1) {
        const v = s[i] + e[i] * k;
        if (v < mn[i]) mn[i] = v;
        if (v > mx[i]) mx[i] = v;
      }
    }
    const centre = mul(add(mn, mx), 0.5);
    return { centre, rayon: Math.max(1, Math.hypot(...sub(mx, mn)) / 2) };
  };
  const a = cadre(0);
  const b = cadre(1);
  // Ordre d'éclatement : les parties mobiles partent l'une après l'autre, dans l'ordre du modèle.
  const mobiles = parties.filter((p) => p.ecl && (p.ecl[0] || p.ecl[1] || p.ecl[2])).map((p) => p.id);
  c = { parties, rayon: Math.max(a.rayon, b.rayon), cadres: [a, b], mobiles };
  CACHE.set(modele, c);
  return c;
}

const CADRAGES = new WeakMap();

/** Étendue projetée (échelle 1) d'un modèle pour un éclatement et une orientation. */
function cadrage(modele, parties, { ecl, yaw, pitch, D, vue }) {
  let parModele = CADRAGES.get(modele);
  if (!parModele) { parModele = new Map(); CADRAGES.set(modele, parModele); }
  const cle = `${Math.round(ecl * 50)}|${Math.round(yaw * 100)}|${Math.round(pitch * 100)}`;
  const connu = parModele.get(cle);
  if (connu) return connu;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of parties) {
    for (const f of p.faces) for (const sommet of f) {
      const v = vue(positionPartie({ ...p, tourne: null, orbite: null }, sommet, { ecl, ph: 0 }));
      const k = D / (v[2] + D);
      const x = v[0] * k;
      const y = -v[1] * k;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  const r = { l: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0), cx: (x0 + x1) / 2, cy: -(y0 + y1) / 2 };
  if (parModele.size > 400) parModele.clear();
  parModele.set(cle, r);
  return r;
}

export function rayonModele(modele) { return preparer(modele).rayon; }

const LUMIERE = norm([-0.45, 0.75, -0.55]);
const DEMI = norm(add(LUMIERE, [0, 0, -1]));

/** Durée relative de la sortie de chaque partie dans l'éclatement séquentiel. */
export const FENETRE_ECLATEMENT = 0.42;
const lisse = (x) => x * x * (3 - 2 * x);

/**
 * Avancement de chaque partie pour un éclatement global ecl (0 à 1) : les parties mobiles
 * sortent l'une après l'autre ; les parties fixes suivent l'avancement global.
 */
export function avancementParties(modele, ecl) {
  const { parties, mobiles } = preparer(modele);
  const m = mobiles.length;
  const res = {};
  for (const p of parties) res[p.id] = ecl;
  mobiles.forEach((id, i) => {
    const debut = m > 1 ? (i / (m - 1)) * (1 - FENETRE_ECLATEMENT) : 0;
    res[id] = lisse(Math.max(0, Math.min(1, (ecl - debut) / FENETRE_ECLATEMENT)));
  });
  return res;
}

function positionPartie(p, sommet, { ecl, ph }) {
  let s = sommet;
  if (p.tourne) {
    const c = p.tourne.centre || p.centre;
    s = add(tournerAxe(sub(s, c), p.tourne.axe || 'y', ph * (p.tourne.vit ?? 4)), c);
  }
  if (p.orbite) {
    const a = ph * (p.orbite.vit ?? 3);
    const axe = p.orbite.axe || 'y';
    const d = axe === 'z' ? [Math.cos(a), Math.sin(a), 0] : axe === 'x' ? [0, Math.cos(a), Math.sin(a)] : [Math.cos(a), 0, Math.sin(a)];
    s = add(s, mul(d, p.orbite.r));
  }
  const e = p.ecl;
  return e ? [s[0] + e[0] * ecl, s[1] + e[1] * ecl, s[2] + e[2] * ecl] : s;
}

/**
 * Rend un modèle.
 * opts : yaw, pitch (radians), ecl (0 à 1), ph (phase d'animation), coupe,
 *   focus (id de partie), taille (rayon visé en px), flux (couleur), nbFlux.
 *   sequence (false : toutes les parties s'écartent ensemble), ombre (false : sans ombre au sol).
 * Retour : { faces: [{ d, fill, stroke, op, partie, z }], ancres: { id: [x, y] }, flux: [[x, y]],
 *   ombre: [{ d, op }], progres: { id: avancement 0 à 1 de chaque partie } }.
 */
export function rendreModele(modele, opts = {}) {
  const { parties, rayon, cadres } = preparer(modele);
  const yaw = opts.yaw ?? (modele.yaw ?? 35) * DEG;
  const pitch = opts.pitch ?? (modele.pitch ?? -24) * DEG;
  const ecl = Math.max(0, Math.min(1, Number(opts.ecl) || 0));
  const ph = Number(opts.ph) || 0;
  // Cadrage : le centre suit l'éclatement ; l'échelle remplit le cadre demandé,
  // calculée sur l'orientation de base pour que la pièce ne « respire » pas en tournant.
  const centre = add(cadres[0].centre, mul(sub(cadres[1].centre, cadres[0].centre), ecl));
  const D = rayon * 5;
  const vueAvec = (y) => (s) => tourner(tourner(sub(s, centre), 0, y, 0), pitch, 0, 0);
  const vue = vueAvec(yaw);
  const [cw, ch] = opts.cadre || cadreDefaut(modele, ecl);
  const ajust = cadrage(modele, parties, { ecl, yaw: opts.yawCadre ?? yaw, pitch, D, vue: vueAvec(opts.yawCadre ?? yaw) });
  const echelle = Math.min(cw / ajust.l, ch / ajust.h);
  const proj = (v) => {
    const k = (D / (v[2] + D)) * echelle;
    return [(v[0] * D) / (v[2] + D) * echelle - ajust.cx * echelle, -v[1] * k + ajust.cy * echelle];
  };
  const faces = [];
  const ancres = {};
  const progres = opts.sequence === false ? null : avancementParties(modele, ecl);
  // Emprise au sol (repère du modèle) pour l'ombre portée.
  let y0 = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of parties) {
    const op = opts.coupe && p.env ? 0.16 : opts.focus && opts.focus !== p.id ? 0.28 : 1;
    const eclP = progres ? progres[p.id] : ecl;
    const centreVue = vue(positionPartie({ ...p, tourne: null, orbite: null }, p.centre, { ecl: eclP, ph }));
    ancres[p.id] = proj(centreVue);
    for (const f of p.faces) {
      const brut = f.map((s) => positionPartie(p, s, { ecl: eclP, ph }));
      for (const s of brut) {
        if (s[1] < y0) y0 = s[1];
        if (s[0] < x0) x0 = s[0]; if (s[0] > x1) x1 = s[0];
        if (s[2] < z0) z0 = s[2]; if (s[2] > z1) z1 = s[2];
      }
      const pts = brut.map(vue);
      const n = normale(pts);
      const c = centroide(pts);
      const versCam = [c[0], c[1], c[2] + D];
      const visible = dot(n, versCam) < 0;
      if (!visible && !(opts.coupe && p.env)) continue;
      const nv = visible ? n : mul(n, -1);
      const fill = ombrer(p, nv, { accent: opts.focus === p.id ? 0.04 : 0 });
      const d = pts.map((s, i) => { const [x, y] = proj(s); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('') + 'Z';
      faces.push({ d, fill, stroke: teinte(p.couleur, Math.max(0, dot(nv, LUMIERE)) * 0.55, 0), op, partie: p.id, z: c[2] });
    }
  }
  faces.sort((a, b) => b.z - a.z);
  // Ombre douce au sol : ellipses superposées sous la pièce, décalées à l'opposé de la lumière.
  const ombre = [];
  if (opts.ombre !== false && Number.isFinite(y0)) {
    const rx = Math.max(4, (x1 - x0) / 2);
    const rz = Math.max(4, (z1 - z0) / 2);
    const cx = (x0 + x1) / 2 + rx * 0.12;
    const cz = (z0 + z1) / 2 + rz * 0.12;
    const sol = y0 - rayon * 0.04;
    for (const [k, op] of [[1.3, 0.05], [1.12, 0.07], [0.95, 0.09], [0.72, 0.1]]) {
      const pts = [];
      for (let i = 0; i < 28; i += 1) {
        const a = (i / 28) * Math.PI * 2;
        pts.push(proj(vue([cx + Math.cos(a) * rx * k, sol, cz + Math.sin(a) * rz * k])));
      }
      ombre.push({ d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') + 'Z', op });
    }
  }
  const flux = [];
  if (opts.flux && modele.flux) {
    const nb = opts.nbFlux ?? 14;
    for (const chemin of modele.flux) {
      const partie = parties.find((p) => p.id === chemin.partie);
      const eclF = partie && progres ? progres[partie.id] : ecl;
      const pts = chemin.pts.map((s) => vue(partie ? positionPartie({ ...partie, tourne: null, orbite: null }, s, { ecl: eclF, ph }) : s));
      const longueurs = [0];
      for (let i = 1; i < pts.length; i += 1) longueurs.push(longueurs[i - 1] + Math.hypot(...sub(pts[i], pts[i - 1])));
      const total = longueurs[longueurs.length - 1] || 1;
      for (let i = 0; i < nb; i += 1) {
        const cible = (((ph * (chemin.vit ?? 0.18)) + i / nb) % 1) * total;
        let j = 1;
        while (j < longueurs.length - 1 && longueurs[j] < cible) j += 1;
        const t = (cible - longueurs[j - 1]) / ((longueurs[j] - longueurs[j - 1]) || 1);
        const s = add(pts[j - 1], mul(sub(pts[j], pts[j - 1]), t));
        flux.push({ xy: proj(s), c: COULEURS_FLUX[chemin.c] || COULEURS_FLUX[opts.flux] || opts.flux });
      }
    }
  }
  return { faces, ancres, flux, ombre, progres: progres || {} };
}

/** Cadre occupé par la pièce : plus large (sens h) ou plus haut (sens v) une fois éclatée. */
export function cadreDefaut(modele, ecl = 0) {
  const base = [500, 330];
  const fin = (modele.sens || 'h') === 'v' ? [330, 400] : [660, 230];
  return [base[0] + (fin[0] - base[0]) * ecl, base[1] + (fin[1] - base[1]) * ecl];
}

/** Largeur approximative d'un texte de 12 px. */
export function largeurTexte3d(t) { return 12 + String(t || '').length * 6.3; }

/**
 * Étiquettes d'une vue éclatée sans chevauchement.
 * Sens h : deux rangées (haut, bas) ; sens v : deux colonnes (gauche, droite).
 * Retour : [{ id, nom, ax, ay, lx, ly, ancre }] dans le repère de la pièce (centre 0,0).
 */
export function etiquettesPieces(ancres, noms, { sens = 'h', largeur = 760, hauteur = 430 } = {}) {
  const items = Object.entries(noms).filter(([id]) => ancres[id]).map(([id, nom]) => ({ id, nom, ax: ancres[id][0], ay: ancres[id][1], l: largeurTexte3d(nom) }));
  const sortie = [];
  if (sens === 'v') {
    const ecart = 26;
    const lim = hauteur / 2 - 14;
    for (const cote of [-1, 1]) {
      const col = items.filter((it) => (cote < 0 ? it.ax < 0 : it.ax >= 0)).sort((a, b) => a.ay - b.ay);
      const ys = col.map((it) => it.ay);
      for (let i = 0; i < ys.length; i += 1) ys[i] = Math.max(-lim + i * ecart, i ? Math.max(ys[i], ys[i - 1] + ecart) : ys[i]);
      for (let i = ys.length - 1; i >= 0; i -= 1) ys[i] = Math.min(ys[i], lim - (ys.length - 1 - i) * ecart, i < ys.length - 1 ? ys[i + 1] - ecart : Infinity);
      col.forEach((it, i) => sortie.push({ ...it, lx: cote * Math.min(largeur / 2 - 170, largeur / 2 - 2 - it.l), ly: ys[i], ancre: cote < 0 ? 'end' : 'start' }));
    }
    return sortie;
  }
  const lim = largeur / 2 - 8;
  const tries = items.slice().sort((a, b) => a.ax - b.ax);
  const rangs = [[], []];
  tries.forEach((it, i) => rangs[i % 2].push(it));
  rangs.forEach((rang, r) => {
    const y = r === 0 ? -hauteur / 2 + 16 : hauteur / 2 - 10;
    const xs = rang.map((it) => it.ax);
    for (let i = 0; i < xs.length; i += 1) {
      const minG = -lim + rang[i].l / 2;
      xs[i] = Math.max(xs[i], minG, i ? xs[i - 1] + (rang[i - 1].l + rang[i].l) / 2 + 8 : -Infinity);
    }
    for (let i = xs.length - 1; i >= 0; i -= 1) {
      const maxD = lim - rang[i].l / 2;
      xs[i] = Math.min(xs[i], maxD, i < xs.length - 1 ? xs[i + 1] - (rang[i + 1].l + rang[i].l) / 2 - 8 : Infinity);
    }
    rang.forEach((it, i) => sortie.push({ ...it, lx: xs[i], ly: y, ancre: 'middle' }));
  });
  return sortie;
}
