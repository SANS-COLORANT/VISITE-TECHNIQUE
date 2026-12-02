/**
 * Géométrie des scènes d'explication (pure, testée sous Node).
 * Repère SVG : 800 × 460. Générateur à gauche, départ en haut, trois radiateurs,
 * retour en bas, accessoires (vase, pot à boues, pompe) sous le retour.
 */

export const LARGEUR = 800;
export const HAUTEUR = 460;

export const GENERATEUR = Object.freeze({ x: 30, y: 110, l: 120, h: 225, sortie: 110 });
export const Y_DEPART = 90;
export const Y_RETOUR = 370;
export const RADIATEUR = Object.freeze({ l: 120, h: 110, y: 180 });
export const RADIATEURS_X = Object.freeze([250, 425, 600]);
export const X_FIN_RESEAU = RADIATEURS_X[2] + RADIATEUR.l - 10;

export const ACCESSOIRES = Object.freeze({
  circulateur: { x: 190, y: Y_DEPART },
  separateur: { x: 235, y: Y_DEPART },
  manometre: { x: 58, y: 142 },
  soupape: { x: 58, y: GENERATEUR.y },
  appoint: { x: 160, y: Y_RETOUR },
  vase: { x: 215, y: Y_RETOUR },
  pot: { x: 300, y: Y_RETOUR },
  pompe: { x: 420, y: 398, l: 130, h: 50 },
});

const RX = RADIATEURS_X;
const R = RADIATEUR;

/** Position de chaque ancre de repère. */
export const POSITIONS_ANCRES = Object.freeze({
  generateur: { x: 90, y: 200 },
  echangeur: { x: 90, y: 282 },
  circulateur: { x: ACCESSOIRES.circulateur.x, y: Y_DEPART },
  manometre: { x: ACCESSOIRES.manometre.x, y: ACCESSOIRES.manometre.y },
  soupape: { x: 40, y: GENERATEUR.y + 2 },
  appoint: { x: ACCESSOIRES.appoint.x, y: 430 },
  depart: { x: 500, y: Y_DEPART },
  retour: { x: 575, y: Y_RETOUR },
  radiateur0: { x: RX[0] + R.l / 2, y: R.y + R.h / 2 },
  radiateur1: { x: RX[1] + R.l / 2, y: R.y + R.h / 2 },
  radiateur2: { x: RX[2] + R.l / 2, y: R.y + R.h / 2 },
  purgeur0: { x: RX[0] + R.l - 6, y: R.y - 4 },
  vase: { x: ACCESSOIRES.vase.x, y: 414 },
  pot: { x: ACCESSOIRES.pot.x, y: 412 },
  pompe: { x: ACCESSOIRES.pompe.x + ACCESSOIRES.pompe.l / 2, y: 423 },
  separateur: { x: ACCESSOIRES.separateur.x, y: Y_DEPART - 20 },
});

/** Boucle fermée de l'eau qui passe par le radiateur i (générateur → départ → radiateur → retour). */
export function boucleRadiateur(i) {
  const x0 = RX[i];
  const xs = GENERATEUR.sortie;
  const bas = GENERATEUR.y + GENERATEUR.h;
  return [
    { x: xs, y: bas },
    { x: xs, y: GENERATEUR.y + 30 },
    { x: xs, y: Y_DEPART },
    { x: x0 + 10, y: Y_DEPART },
    { x: x0 + 10, y: R.y + 14 },
    { x: x0 + R.l / 2, y: R.y + R.h / 2 },
    { x: x0 + R.l - 10, y: R.y + R.h - 12 },
    { x: x0 + R.l - 10, y: Y_RETOUR },
    { x: xs, y: Y_RETOUR },
    { x: xs, y: bas },
  ];
}

export function longueurs(points) {
  const cumul = [0];
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    cumul.push(cumul[i - 1] + Math.hypot(dx, dy));
  }
  return cumul;
}

/** Point situé à la fraction s (0 à 1) de la longueur d'une polyligne. */
export function pointSurChemin(points, s, cumul = longueurs(points)) {
  const total = cumul[cumul.length - 1];
  if (!total) return { ...points[0] };
  const d = Math.max(0, Math.min(1, s)) * total;
  let i = 1;
  while (i < cumul.length - 1 && cumul[i] < d) i += 1;
  const seg = cumul[i] - cumul[i - 1] || 1;
  const k = (d - cumul[i - 1]) / seg;
  return {
    x: points[i - 1].x + (points[i].x - points[i - 1].x) * k,
    y: points[i - 1].y + (points[i].y - points[i - 1].y) * k,
  };
}

/** Polyligne en attribut `d` de Path SVG. */
export function cheminSvg(points) {
  return points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
}

/** Largeur estimée d'une étiquette (police 13, Inter). */
export function largeurEtiquette(texte) {
  return Math.round(String(texte || '').length * 6.7 + 22);
}

const HAUTEUR_ETIQUETTE = 26;

function chevauche(a, b) {
  return a.x < b.x + b.l + 6 && b.x < a.x + a.l + 6 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4;
}

/**
 * Place les étiquettes des repères : au-dessus de l'ancre (en dessous si trop
 * haut), bornées au cadre, décalées verticalement pour ne pas se chevaucher.
 */
export function placerReperes(reperes, positions = POSITIONS_ANCRES) {
  const places = [];
  for (const r of reperes || []) {
    const a = positions[r.ancre];
    if (!a) continue;
    const l = largeurEtiquette(r.texte);
    const h = HAUTEUR_ETIQUETTE;
    let dessous = a.y < 80;
    let y = dessous ? a.y + 26 : a.y - 34 - h;
    const x = Math.max(8, Math.min(LARGEUR - l - 8, a.x - l / 2));
    let boite = { x, y, l, h };
    let essais = 0;
    while (places.some((p) => chevauche(p.boite, boite)) && essais < 6) {
      y += dessous ? h + 6 : -(h + 6);
      if (y < 4) { dessous = true; y = a.y + 26; }
      if (y + h > HAUTEUR - 4) y = HAUTEUR - 4 - h;
      boite = { x, y, l, h };
      essais += 1;
    }
    places.push({ ancre: r.ancre, texte: r.texte, ax: a.x, ay: a.y, boite, dessous });
  }
  return places;
}
