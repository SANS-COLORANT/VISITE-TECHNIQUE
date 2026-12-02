/**
 * Réglages > Explications : bibliothèque de pièces en 3D (vue éclatée).
 *
 * Chaque modèle est construit une fois à partir des primitives de
 * moteur3d.js. Unités : millimètres environ. `ecl` est le déplacement d'une
 * partie quand la vue est entièrement éclatée ; `env` marque les enveloppes
 * rendues transparentes en vue en coupe ; `tourne` et `orbite` animent les
 * organes mobiles. Les noms servent d'étiquettes (40 caractères maximum).
 */
import { balayage, boite, cyl, helice, pales, placer, sphere, tube } from './moteur3d.js';

const P = (id, nom, mat, faces, ecl = [0, 0, 0], extra = {}) => ({ id, nom, mat, faces, ecl, ...extra });
const tout = (...listes) => listes.flat();

/* ------------------------------------------------------------------ */
/* Circulateur à rotor noyé                                             */
/* ------------------------------------------------------------------ */

const circulateur = {
  id: 'circulateur',
  titre: 'Circulateur à rotor noyé',
  yaw: 30,
  parties: [
    P('corps', 'Corps de pompe (volute)', 'fonte', tout(
      cyl({ r: 40, h: 34, axe: 'x', o: [0, 0, 0], seg: 24 }),
      cyl({ r: 14, h: 50, axe: 'y', o: [0, -42, 0] }),
      cyl({ r: 14, h: 50, axe: 'y', o: [0, 42, 0] }),
      tube({ r: 24, ri: 14, h: 7, axe: 'y', o: [0, -66, 0] }),
      tube({ r: 24, ri: 14, h: 7, axe: 'y', o: [0, 66, 0] }),
    ), [0, 0, 0], { env: true }),
    P('roue', 'Roue (turbine)', 'inox', tout(
      cyl({ r: 30, h: 3, axe: 'x', o: [4, 0, 0], seg: 24 }),
      pales({ n: 7, r0: 6, r1: 29, h: 10, e: 1.8, vrille: 0, rot: [0, 0, -90], o: [-3, 0, 0] }),
      cyl({ r: 7, h: 12, axe: 'x', o: [-2, 0, 0] }),
    ), [-70, 0, 0], { tourne: { axe: 'x', vit: 7, centre: [0, 0, 0] } }),
    P('flasque', 'Flasque et joint', 'acier', tube({ r: 42, ri: 12, h: 5, axe: 'x', o: [21, 0, 0], seg: 24 }), [40, 0, 0]),
    P('rotor', 'Rotor à aimants', 'aimant', tout(
      cyl({ r: 15, h: 52, axe: 'x', o: [52, 0, 0] }),
      cyl({ r: 4, h: 86, axe: 'x', o: [36, 0, 0], seg: 10 }),
    ), [80, 0, 0], { tourne: { axe: 'x', vit: 7, centre: [0, 0, 0] } }),
    P('chemise', 'Chemise d’entrefer', 'inox', tube({ r: 19, ri: 17, h: 60, axe: 'x', o: [52, 0, 0], seg: 22 }), [150, 0, 0]),
    P('stator', 'Stator (bobinage)', 'bobine', tube({ r: 34, ri: 21, h: 54, axe: 'x', o: [52, 0, 0], seg: 22 }), [225, 0, 0]),
    P('carcasse', 'Carcasse moteur', 'rouge', tout(
      tube({ r: 42, ri: 36, h: 64, axe: 'x', o: [55, 0, 0], seg: 24 }),
      pales({ n: 12, r0: 40, r1: 46, h: 54, e: 2, vrille: 0, rot: [0, 0, -90], o: [55, 0, 0] }),
    ), [305, 0, 0], { env: true }),
    P('boitier', 'Électronique de commande', 'noir', tout(
      boite({ x: 26, y: 70, z: 70, o: [100, 0, 0] }),
      cyl({ r: 6, h: 4, axe: 'x', o: [114, 18, 0], seg: 12 }),
    ), [385, 0, 0]),
  ],
  flux: [{ partie: 'corps', c: 'ch', vit: 0.22, pts: [[0, -90, 0], [0, -40, 0], [-3, -12, 0], [-3, -6, 22], [-3, 20, 24], [-3, 34, 6], [0, 46, 0], [0, 90, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Vanne trois voies motorisée                                          */
/* ------------------------------------------------------------------ */

const vanne3v = {
  id: 'vanne3v',
  sens: 'v',
  titre: 'Vanne trois voies et servomoteur',
  yaw: 38,
  parties: [
    P('corps', 'Corps (voies A, B, AB)', 'laiton', tout(
      sphere({ r: 30, seg: 18, anneaux: 10 }),
      cyl({ r: 13, h: 46, axe: 'x', o: [-38, 0, 0] }),
      cyl({ r: 13, h: 46, axe: 'x', o: [38, 0, 0] }),
      cyl({ r: 13, h: 40, axe: 'y', o: [0, -38, 0] }),
      tube({ r: 17, ri: 13, h: 10, axe: 'x', o: [-62, 0, 0], seg: 6 }),
      tube({ r: 17, ri: 13, h: 10, axe: 'x', o: [62, 0, 0], seg: 6 }),
      tube({ r: 17, ri: 13, h: 10, axe: 'y', o: [0, -60, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('secteur', 'Secteur (obturateur rotatif)', 'inox', tout(
      cyl({ r: 22, h: 26, axe: 'y', seg: 20 }),
    ), [0, 70, 60], { tourne: { axe: 'y', vit: 0.6, centre: [0, 0, 0] } }),
    P('joints', 'Joints toriques', 'caoutchouc', tout(
      tube({ r: 9, ri: 6, h: 3, axe: 'y', o: [0, 36, 0], seg: 14 }),
      tube({ r: 9, ri: 6, h: 3, axe: 'y', o: [0, 42, 0], seg: 14 }),
    ), [0, 100, 0]),
    P('axe', 'Axe de manœuvre', 'acier', cyl({ r: 5, h: 56, axe: 'y', o: [0, 36, 0], seg: 10 }), [0, 140, 0]),
    P('chapeau', 'Chapeau presse-étoupe', 'laiton', tout(
      cyl({ r: 15, h: 14, axe: 'y', o: [0, 40, 0], seg: 6 }),
    ), [0, 170, 0]),
    P('accouplement', 'Accouplement', 'noir', boite({ x: 30, y: 10, z: 30, o: [0, 72, 0] }), [0, 205, 0]),
    P('servo', 'Servomoteur', 'plastique', tout(
      boite({ x: 76, y: 56, z: 64, o: [0, 106, 0] }),
      cyl({ r: 10, h: 6, axe: 'y', o: [0, 137, 0], seg: 16 }),
    ), [0, 245, 0], { env: true }),
  ],
  flux: [
    { partie: 'corps', c: 'ch', vit: 0.2, pts: [[-95, 0, 0], [-20, 0, 0], [0, -10, 0], [0, -95, 0]] },
    { partie: 'corps', c: 'fr', vit: 0.2, pts: [[95, 0, 0], [20, 0, 0], [0, -10, 0], [0, -95, 0]] },
  ],
};

/* ------------------------------------------------------------------ */
/* Pot à boues magnétique                                               */
/* ------------------------------------------------------------------ */

const potBoues = {
  id: 'potBoues',
  sens: 'v',
  titre: 'Pot à boues magnétique',
  yaw: 32,
  parties: [
    P('corps', 'Corps', 'laiton', tout(
      cyl({ r: 34, h: 120, axe: 'y', seg: 24 }),
      cyl({ r: 12, h: 40, axe: 'x', o: [-48, 30, 0] }),
      cyl({ r: 12, h: 40, axe: 'x', o: [48, 30, 0] }),
    ), [0, 0, 0], { env: true }),
    P('couvercle', 'Couvercle', 'laiton', tout(
      cyl({ r: 38, h: 12, axe: 'y', o: [0, 66, 0], seg: 24 }),
      cyl({ r: 14, h: 10, axe: 'y', o: [0, 77, 0], seg: 6 }),
    ), [0, 110, 0]),
    P('purgeur', 'Purgeur d’air', 'acier', cyl({ r: 5, h: 18, axe: 'y', o: [0, 90, 0], seg: 10 }), [0, 165, 0]),
    P('grille', 'Grille de séparation', 'inox', tube({ r: 26, ri: 24, h: 90, axe: 'y', o: [0, 0, 0], seg: 20 }), [-120, 20, 0]),
    P('doigt', 'Doigt de gant', 'inox', cyl({ r: 9, h: 100, axe: 'y', o: [0, 10, 0], seg: 14 }), [0, 0, 0]),
    P('aimant', 'Barreau magnétique', 'aimant', cyl({ r: 6, h: 90, axe: 'y', o: [0, 10, 0], seg: 12 }), [0, 230, 0]),
    P('vanne', 'Vanne de vidange des boues', 'rouge', tout(
      cyl({ r: 10, h: 24, axe: 'y', o: [0, -72, 0], seg: 12 }),
      boite({ x: 36, y: 6, z: 8, o: [14, -76, 0] }),
    ), [0, -60, 0]),
  ],
  flux: [{ partie: 'corps', c: 'bo', vit: 0.16, pts: [[-80, 30, 0], [-28, 30, 0], [-20, 10, 20], [18, -10, 18], [20, -30, -18], [-18, -45, -16], [-14, -55, 14], [0, -58, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Échangeur à plaques                                                  */
/* ------------------------------------------------------------------ */

const plaques = [];
for (let i = 0; i < 9; i += 1) plaques.push(P(`plaque${i}`, i === 4 ? 'Plaques embouties' : '', i % 2 ? 'inox' : 'acier', boite({ x: 4, y: 140, z: 70, o: [-30 + i * 7.5, 0, 0] }), [(i - 4) * 17, 0, 0]));

const echangeur = {
  id: 'echangeur',
  titre: 'Échangeur à plaques',
  yaw: 40,
  parties: [
    P('batiFixe', 'Bâti fixe et raccords', 'bleu', tout(
      boite({ x: 14, y: 170, z: 90, o: [-46, 0, 0] }),
      cyl({ r: 9, h: 26, axe: 'x', o: [-64, 55, 22] }),
      cyl({ r: 9, h: 26, axe: 'x', o: [-64, -55, 22] }),
      cyl({ r: 9, h: 26, axe: 'x', o: [-64, 55, -22] }),
      cyl({ r: 9, h: 26, axe: 'x', o: [-64, -55, -22] }),
    ), [-110, 0, 0]),
    ...plaques,
    P('joint', 'Joints de plaque', 'caoutchouc', boite({ x: 2, y: 132, z: 62, o: [10, 0, 0] }), [0, 0, 120]),
    P('batiMobile', 'Plateau de serrage', 'bleu', boite({ x: 14, y: 170, z: 90, o: [46, 0, 0] }), [140, 0, 0]),
    P('tirants', 'Tirants de serrage', 'acier', tout(
      cyl({ r: 3, h: 130, axe: 'x', o: [0, 80, 40], seg: 8 }),
      cyl({ r: 3, h: 130, axe: 'x', o: [0, -80, 40], seg: 8 }),
      cyl({ r: 3, h: 130, axe: 'x', o: [0, 80, -40], seg: 8 }),
      cyl({ r: 3, h: 130, axe: 'x', o: [0, -80, -40], seg: 8 }),
    ), [0, 0, -110]),
  ],
  flux: [
    { c: 'ch', vit: 0.2, pts: [[-90, 55, 22], [-40, 55, 22], [-20, 30, 22], [-5, -30, 22], [10, -55, 22], [10, -55, -22], [-90, -55, -22]] },
    { c: 'fr', vit: 0.2, pts: [[-90, -55, 22], [-35, -55, 18], [-15, -20, 14], [5, 30, 10], [20, 55, -22], [-90, 55, -22]] },
  ],
};

/* ------------------------------------------------------------------ */
/* Vase d'expansion à membrane                                          */
/* ------------------------------------------------------------------ */

const vase = {
  id: 'vase',
  sens: 'v',
  titre: 'Vase d’expansion à membrane',
  yaw: 25,
  parties: [
    P('coqueHaut', 'Coque côté azote', 'rouge', tout(
      sphere({ r: 70, sy: 0.75, de: 0, a: 0.5, seg: 22, anneaux: 12 }),
      cyl({ r: 6, h: 16, axe: 'y', o: [0, 58, 0], seg: 10 }),
    ), [0, 90, 0], { env: true }),
    P('valve', 'Valve de gonflage', 'laiton', cyl({ r: 4, h: 12, axe: 'y', o: [0, 70, 0], seg: 8 }), [0, 140, 0]),
    P('membrane', 'Membrane', 'caoutchouc', sphere({ r: 64, sy: 0.35, de: 0.5, a: 0.85, seg: 22, anneaux: 12 }), [0, 30, 0]),
    P('coqueBas', 'Coque côté eau', 'rouge', tout(
      sphere({ r: 70, sy: 0.75, de: 0.5, a: 1, seg: 22, anneaux: 12 }),
      cyl({ r: 10, h: 22, axe: 'y', o: [0, -60, 0], seg: 12 }),
    ), [0, -40, 0], { env: true }),
    P('raccord', 'Raccord à l’installation', 'laiton', cyl({ r: 8, h: 18, axe: 'y', o: [0, -78, 0], seg: 6 }), [0, -90, 0]),
  ],
  flux: [{ partie: 'coqueBas', c: 'ch', vit: 0.12, pts: [[0, -110, 0], [0, -50, 0], [20, -30, 0], [0, -25, 20], [-20, -30, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Robinet thermostatique                                               */
/* ------------------------------------------------------------------ */

const robinetThermo = {
  id: 'robinetThermo',
  sens: 'v',
  titre: 'Robinet thermostatique',
  yaw: 35,
  parties: [
    P('corps', 'Corps de robinet', 'laiton', tout(
      cyl({ r: 18, h: 60, axe: 'x', o: [0, 0, 0] }),
      cyl({ r: 14, h: 40, axe: 'y', o: [0, -30, 0] }),
      tube({ r: 17, ri: 12, h: 10, axe: 'x', o: [-36, 0, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('clapet', 'Clapet', 'caoutchouc', cyl({ r: 10, h: 6, axe: 'y', o: [0, 6, 0], seg: 14 }), [0, 50, 40]),
    P('ressort', 'Ressort de rappel', 'acier', helice({ r: 7, pas: 5, tours: 5, fil: 1.3, o: [0, 30, 0] }), [0, 75, 0]),
    P('tige', 'Tige de commande', 'inox', cyl({ r: 2.5, h: 50, axe: 'y', o: [0, 35, 0], seg: 8 }), [0, 110, 0]),
    P('bague', 'Bague de fixation', 'plastique', tube({ r: 22, ri: 15, h: 14, axe: 'y', o: [0, 56, 0], seg: 18 }), [0, 140, 0]),
    P('bulbe', 'Bulbe (élément sensible)', 'cire', cyl({ r: 12, h: 36, axe: 'y', o: [0, 82, 0], seg: 16 }), [0, 175, 0]),
    P('tete', 'Tête graduée', 'plastique', tout(
      cyl({ r: 24, r2: 21, h: 56, axe: 'y', o: [0, 86, 0], seg: 22 }),
    ), [0, 215, 0], { env: true }),
  ],
  flux: [{ partie: 'corps', c: 'ch', vit: 0.2, pts: [[-70, 0, 0], [-10, 0, 0], [0, -8, 0], [0, -70, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Soupape de sécurité                                                   */
/* ------------------------------------------------------------------ */

const soupape = {
  id: 'soupape',
  sens: 'v',
  titre: 'Soupape de sécurité',
  yaw: 30,
  parties: [
    P('corps', 'Corps', 'laiton', tout(
      cyl({ r: 16, h: 60, axe: 'y', o: [0, 0, 0] }),
      cyl({ r: 12, h: 36, axe: 'x', o: [28, -10, 0] }),
      cyl({ r: 11, h: 22, axe: 'y', o: [0, -40, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('clapet', 'Clapet et joint', 'caoutchouc', cyl({ r: 10, h: 5, axe: 'y', o: [0, -18, 0], seg: 14 }), [-60, 10, 0]),
    P('ressort', 'Ressort taré', 'acier', helice({ r: 8, pas: 6, tours: 5, fil: 1.6, o: [0, 6, 0] }), [0, 60, 0]),
    P('chapeau', 'Chapeau', 'rouge', cyl({ r: 18, h: 22, axe: 'y', o: [0, 40, 0], seg: 20 }), [0, 110, 0]),
    P('molette', 'Molette d’essai', 'noir', boite({ x: 30, y: 8, z: 10, o: [0, 56, 0] }), [0, 150, 0]),
  ],
  flux: [{ partie: 'corps', c: 'ch', vit: 0.25, pts: [[0, -80, 0], [0, -20, 0], [10, -12, 0], [70, -10, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Moteur asynchrone triphasé                                           */
/* ------------------------------------------------------------------ */

const barres = [];
for (let i = 0; i < 14; i += 1) {
  const a = (i / 14) * Math.PI * 2;
  barres.push(...cyl({ r: 2, h: 76, axe: 'x', o: [0, 20 * Math.cos(a), 20 * Math.sin(a)], seg: 6 }));
}

const moteurAsync = {
  id: 'moteurAsync',
  titre: 'Moteur asynchrone',
  yaw: 32,
  parties: [
    P('carcasse', 'Carcasse ailetée', 'bleu', tout(
      tube({ r: 46, ri: 40, h: 90, axe: 'x', seg: 26 }),
      pales({ n: 16, r0: 44, r1: 53, h: 86, e: 2.2, vrille: 0, rot: [0, 0, -90] }),
      boite({ x: 34, y: 18, z: 34, o: [0, 56, 0] }),
    ), [-275, 0, 0], { env: true }),
    P('stator', 'Stator et bobinages', 'bobine', tout(
      tube({ r: 40, ri: 25, h: 80, axe: 'x', seg: 24 }),
    ), [-120, 0, 0]),
    P('rotor', 'Rotor à cage', 'acier', tout(
      cyl({ r: 22, h: 76, axe: 'x', seg: 20 }),
      tube({ r: 23, ri: 16, h: 4, axe: 'x', o: [-38, 0, 0], seg: 20 }),
      tube({ r: 23, ri: 16, h: 4, axe: 'x', o: [38, 0, 0], seg: 20 }),
      barres,
    ), [0, 0, 0], { tourne: { axe: 'x', vit: 6, centre: [0, 0, 0] } }),
    P('arbre', 'Arbre', 'inox', cyl({ r: 6, h: 170, axe: 'x', o: [10, 0, 0], seg: 12 }), [0, 0, 0], { tourne: { axe: 'x', vit: 6, centre: [0, 0, 0] } }),
    P('roulements', 'Roulements', 'inox', tout(
      tube({ r: 13, ri: 6, h: 8, axe: 'x', o: [-52, 0, 0], seg: 16 }),
      tube({ r: 13, ri: 6, h: 8, axe: 'x', o: [52, 0, 0], seg: 16 }),
    ), [0, -75, 0]),
    P('flasques', 'Flasques', 'bleu', tout(
      tube({ r: 46, ri: 13, h: 8, axe: 'x', o: [-50, 0, 0], seg: 26 }),
      tube({ r: 46, ri: 13, h: 8, axe: 'x', o: [50, 0, 0], seg: 26 }),
    ), [0, 0, 120]),
    P('ventilateur', 'Ventilateur', 'plastique', tout(
      pales({ n: 8, r0: 7, r1: 36, h: 14, e: 2, vrille: 0, rot: [0, 0, -90], o: [72, 0, 0] }),
    ), [150, 0, 0], { tourne: { axe: 'x', vit: 6, centre: [0, 0, 0] } }),
    P('bornes', 'Boîte à bornes', 'noir', boite({ x: 30, y: 14, z: 30, o: [0, 72, 0] }), [-275, 60, 0]),
  ],
  flux: [],
};

/* ------------------------------------------------------------------ */
/* Compresseur scroll                                                   */
/* ------------------------------------------------------------------ */

function spirale(r0, pas, tours, phase = 0, n = 70) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * tours * Math.PI * 2 + phase;
    const r = r0 + (pas * (t - phase)) / (Math.PI * 2);
    return [r * Math.cos(t), 0, r * Math.sin(t)];
  });
}

const scroll = {
  id: 'scroll',
  sens: 'v',
  titre: 'Compresseur scroll',
  yaw: 30,
  pitch: -32,
  parties: [
    P('virole', 'Virole étanche', 'noir', tout(
      cyl({ r: 56, h: 170, axe: 'y', seg: 26, ouvert: true }),
      sphere({ r: 56, sy: 0.4, de: 0, a: 0.5, o: [0, 85, 0], seg: 26, anneaux: 6 }),
      sphere({ r: 56, sy: 0.4, de: 0.5, a: 1, o: [0, -85, 0], seg: 26, anneaux: 6 }),
      cyl({ r: 8, h: 30, axe: 'x', o: [-62, 40, 0] }),
      cyl({ r: 6, h: 28, axe: 'y', o: [0, 115, 0] }),
    ), [0, 0, -170], { env: true }),
    P('fixe', 'Spirale fixe', 'acier', tout(
      cyl({ r: 50, h: 6, axe: 'y', o: [0, 70, 0], seg: 26 }),
      balayage(spirale(6, 9, 2.6).map(([x, y, z]) => [x, 58, z]), { r: 2.2, k: 4 }),
    ), [0, 95, 0]),
    P('mobile', 'Spirale mobile (orbite)', 'inox', tout(
      cyl({ r: 46, h: 6, axe: 'y', o: [0, 40, 0], seg: 26 }),
      balayage(spirale(6, 9, 2.6, Math.PI).map(([x, y, z]) => [x, 52, z]), { r: 2.2, k: 4 }),
    ), [0, 45, 0], { orbite: { r: 4, vit: 5 } }),
    P('palier', 'Palier et excentrique', 'acier', tout(
      cyl({ r: 40, h: 10, axe: 'y', o: [0, 24, 0], seg: 22 }),
      cyl({ r: 7, h: 14, axe: 'y', o: [4, 33, 0], seg: 10 }),
    ), [0, 0, 0]),
    P('moteur', 'Moteur (stator, rotor)', 'bobine', tout(
      tube({ r: 50, ri: 26, h: 60, axe: 'y', o: [0, -30, 0], seg: 24 }),
      cyl({ r: 24, h: 58, axe: 'y', o: [0, -30, 0], seg: 18 }),
    ), [0, -60, 0]),
    P('arbre', 'Arbre', 'inox', cyl({ r: 5, h: 120, axe: 'y', o: [0, -20, 0], seg: 10 }), [100, 0, 0], { tourne: { axe: 'y', vit: 5, centre: [0, 0, 0] } }),
    P('huile', 'Réserve d’huile', 'cire', cyl({ r: 50, h: 12, axe: 'y', o: [0, -78, 0], seg: 24 }), [0, -110, 0]),
  ],
  flux: [{ partie: 'fixe', c: 'bpg', vit: 0.18, pts: [[-110, 40, 0], [-56, 40, 0], [-30, 55, 0], [0, 55, 30], [25, 55, 0], [0, 55, -15], [-8, 55, 0], [0, 58, 0], [0, 95, 0], [0, 140, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Brûleur gaz à air soufflé                                            */
/* ------------------------------------------------------------------ */

const bruleur = {
  id: 'bruleur',
  titre: 'Brûleur gaz à air soufflé',
  yaw: 35,
  parties: [
    P('carter', 'Carter', 'rouge', tout(
      boite({ x: 110, y: 90, z: 80, o: [0, 0, 0] }),
    ), [0, 0, -130], { env: true }),
    P('moteur', 'Moteur du ventilateur', 'noir', cyl({ r: 22, h: 40, axe: 'z', o: [-20, 0, -58] }), [0, 0, -200]),
    P('turbine', 'Turbine', 'acier', tout(
      cyl({ r: 30, h: 3, axe: 'z', o: [-20, 0, -12], seg: 22 }),
      pales({ n: 12, r0: 18, r1: 30, h: 24, e: 1.4, vrille: 0, rot: [90, 0, 0], o: [-20, 0, 2] }),
    ), [0, 115, -150], { tourne: { axe: 'z', vit: 9, centre: [-20, 0, 0] } }),
    P('blocGaz', 'Bloc gaz (électrovannes)', 'bleu', boite({ x: 40, y: 34, z: 50, o: [10, -70, 0] }), [0, -80, 0]),
    P('tete', 'Tête de combustion', 'inox', tout(
      cyl({ r: 26, h: 90, axe: 'x', o: [100, 0, 0], seg: 22, ouvert: true }),
      cyl({ r: 26, r2: 20, h: 14, axe: 'x', o: [152, 0, 0], seg: 22, ouvert: true }),
    ), [80, 0, 0]),
    P('accroche', 'Accroche-flamme', 'acier', tout(
      cyl({ r: 18, h: 3, axe: 'x', o: [146, 0, 0], seg: 18 }),
      pales({ n: 8, r0: 6, r1: 18, h: 6, e: 1, vrille: 30, rot: [0, 0, -90], o: [146, 0, 0] }),
    ), [150, 40, 0]),
    P('electrodes', 'Électrodes d’allumage', 'inox', tout(
      cyl({ r: 1.5, h: 120, axe: 'x', o: [98, 10, 6], seg: 6 }),
      cyl({ r: 1.5, h: 120, axe: 'x', o: [98, 10, -6], seg: 6 }),
    ), [150, 95, 0]),
    P('cellule', 'Cellule de flamme', 'noir', cyl({ r: 6, h: 18, axe: 'x', o: [40, 30, 20], seg: 10 }), [0, 70, 60]),
  ],
  flux: [
    { c: 'air', vit: 0.25, pts: [[-20, 0, -90], [-20, 0, -20], [10, 0, 0], [60, 0, 0], [160, 0, 0]] },
    { c: 'gz', vit: 0.3, pts: [[10, -95, 0], [10, -55, 0], [40, -20, 0], [100, -8, 0], [160, 0, 0]] },
  ],
};

/* ------------------------------------------------------------------ */
/* Disconnecteur                                                        */
/* ------------------------------------------------------------------ */

const disconnecteur = {
  id: 'disconnecteur',
  titre: 'Disconnecteur à zone de pression réduite',
  yaw: 35,
  parties: [
    P('corps', 'Corps', 'laiton', tout(
      cyl({ r: 24, h: 150, axe: 'x', seg: 22 }),
      cyl({ r: 12, h: 30, axe: 'x', o: [-88, 0, 0], seg: 6 }),
      cyl({ r: 12, h: 30, axe: 'x', o: [88, 0, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('clapetAmont', 'Clapet amont', 'caoutchouc', cyl({ r: 18, h: 6, axe: 'x', o: [-40, 0, 0], seg: 18 }), [-40, 70, 0]),
    P('ressortAmont', 'Ressort amont', 'acier', placer(helice({ r: 10, pas: 6, tours: 3, fil: 1.3 }), { rot: [0, 0, 90], o: [-24, 0, 0] }), [-20, 110, 0]),
    P('clapetAval', 'Clapet aval', 'caoutchouc', cyl({ r: 18, h: 6, axe: 'x', o: [40, 0, 0], seg: 18 }), [40, 70, 0]),
    P('ressortAval', 'Ressort aval', 'acier', placer(helice({ r: 10, pas: 6, tours: 3, fil: 1.3 }), { rot: [0, 0, 90], o: [56, 0, 0] }), [60, 110, 0]),
    P('decharge', 'Soupape de décharge', 'rouge', tout(
      cyl({ r: 14, h: 30, axe: 'y', o: [0, -36, 0], seg: 16 }),
      cyl({ r: 18, h: 10, axe: 'y', o: [0, -56, 0], seg: 6 }),
    ), [0, -70, 0]),
    P('entonnoir', 'Entonnoir d’évacuation', 'plastique', cyl({ r: 10, r2: 22, h: 30, axe: 'y', o: [0, -90, 0], seg: 18, ouvert: true }), [0, -110, 0]),
  ],
  flux: [{ partie: 'corps', c: 'ef', vit: 0.2, pts: [[-120, 0, 0], [-46, 0, 0], [-34, 8, 0], [34, 8, 0], [46, 0, 0], [120, 0, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Vanne à boisseau sphérique                                           */
/* ------------------------------------------------------------------ */

const vanneQuartTour = {
  id: 'vanneQuartTour',
  titre: 'Vanne à boisseau sphérique',
  yaw: 35,
  parties: [
    P('corps', 'Corps', 'laiton', tout(
      cyl({ r: 26, h: 70, axe: 'x', seg: 6 }),
      cyl({ r: 14, h: 30, axe: 'y', o: [0, 30, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('embout', 'Embout vissé', 'laiton', cyl({ r: 20, h: 30, axe: 'x', o: [50, 0, 0], seg: 6 }), [70, 0, 0]),
    P('sieges', 'Sièges PTFE', 'plastique', tout(
      tube({ r: 19, ri: 12, h: 4, axe: 'x', o: [-20, 0, 0], seg: 18 }),
      tube({ r: 19, ri: 12, h: 4, axe: 'x', o: [20, 0, 0], seg: 18 }),
    ), [0, 0, 70]),
    P('sphere', 'Sphère percée', 'inox', tout(
      sphere({ r: 18, seg: 18, anneaux: 10 }),
    ), [0, -70, 0], { tourne: { axe: 'y', vit: 0.4, centre: [0, 0, 0] } }),
    P('axe', 'Axe et joints', 'acier', cyl({ r: 4, h: 40, axe: 'y', o: [0, 32, 0], seg: 10 }), [0, 70, 0]),
    P('poignee', 'Poignée', 'rouge', boite({ x: 90, y: 6, z: 14, o: [30, 56, 0] }), [0, 110, 0]),
  ],
  flux: [{ partie: 'corps', c: 'ef', vit: 0.25, pts: [[-90, 0, 0], [90, 0, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Purgeur automatique                                                  */
/* ------------------------------------------------------------------ */

const purgeur = {
  id: 'purgeur',
  sens: 'v',
  titre: 'Purgeur automatique à flotteur',
  yaw: 30,
  parties: [
    P('corps', 'Corps', 'laiton', tout(
      cyl({ r: 26, h: 70, axe: 'y', seg: 22 }),
      cyl({ r: 10, h: 20, axe: 'y', o: [0, -44, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('flotteur', 'Flotteur', 'plastique', cyl({ r: 16, h: 30, axe: 'y', o: [0, -8, 0], seg: 18 }), [-70, 0, 0]),
    P('levier', 'Levier', 'inox', boite({ x: 30, y: 3, z: 6, o: [8, 16, 0] }), [-60, 50, 0]),
    P('pointeau', 'Pointeau', 'caoutchouc', cyl({ r: 3, h: 10, axe: 'y', o: [0, 26, 0], seg: 8 }), [0, 70, 0]),
    P('couvercle', 'Couvercle', 'laiton', cyl({ r: 28, h: 12, axe: 'y', o: [0, 40, 0], seg: 22 }), [0, 105, 0]),
    P('bouchon', 'Bouchon de protection', 'noir', cyl({ r: 6, h: 10, axe: 'y', o: [0, 52, 0], seg: 10 }), [0, 140, 0]),
  ],
  flux: [{ partie: 'corps', c: 'air', vit: 0.15, pts: [[0, -60, 0], [0, -30, 10], [0, 10, 10], [0, 30, 0], [0, 70, 0]] }],
};

/* ------------------------------------------------------------------ */
/* Mitigeur thermostatique                                              */
/* ------------------------------------------------------------------ */

const mitigeur = {
  id: 'mitigeur',
  sens: 'v',
  titre: 'Mitigeur thermostatique',
  yaw: 32,
  parties: [
    P('corps', 'Corps (chaud, froid, mitigé)', 'laiton', tout(
      cyl({ r: 22, h: 90, axe: 'y', seg: 20 }),
      cyl({ r: 11, h: 34, axe: 'x', o: [-36, -20, 0], seg: 6 }),
      cyl({ r: 11, h: 34, axe: 'x', o: [36, -20, 0], seg: 6 }),
      cyl({ r: 11, h: 30, axe: 'y', o: [0, -58, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('tiroir', 'Tiroir de mélange', 'inox', tube({ r: 17, ri: 12, h: 18, axe: 'y', o: [0, -18, 0], seg: 18 }), [-80, 0, 0]),
    P('cire', 'Élément thermostatique (cire)', 'cire', cyl({ r: 8, h: 34, axe: 'y', o: [0, -12, 0], seg: 14 }), [0, -110, 0]),
    P('ressort', 'Ressort antagoniste', 'acier', helice({ r: 11, pas: 5, tours: 4, fil: 1.3, o: [0, 14, 0] }), [80, 20, 0]),
    P('cartouche', 'Cartouche de réglage', 'plastique', cyl({ r: 18, h: 30, axe: 'y', o: [0, 40, 0], seg: 18 }), [0, 80, 0]),
    P('molette', 'Molette graduée', 'bleu', cyl({ r: 24, h: 18, axe: 'y', o: [0, 64, 0], seg: 22 }), [0, 130, 0]),
  ],
  flux: [
    { partie: 'corps', c: 'ch', vit: 0.2, pts: [[-70, -20, 0], [-12, -20, 0], [0, -30, 0], [0, -90, 0]] },
    { partie: 'corps', c: 'ef', vit: 0.2, pts: [[70, -20, 0], [12, -20, 0], [0, -30, 0], [0, -90, 0]] },
  ],
};

/* ------------------------------------------------------------------ */
/* Clapet anti-retour à ressort                                         */
/* ------------------------------------------------------------------ */

const clapet = {
  id: 'clapet',
  titre: 'Clapet anti-retour à ressort',
  yaw: 35,
  parties: [
    P('corps', 'Corps', 'laiton', tout(
      cyl({ r: 22, h: 90, axe: 'x', seg: 22 }),
      cyl({ r: 18, h: 16, axe: 'x', o: [-52, 0, 0], seg: 6 }),
      cyl({ r: 18, h: 16, axe: 'x', o: [52, 0, 0], seg: 6 }),
    ), [0, 0, 0], { env: true }),
    P('siege', 'Siège', 'inox', tube({ r: 18, ri: 11, h: 4, axe: 'x', o: [-18, 0, 0], seg: 18 }), [0, 0, 70]),
    P('obturateur', 'Obturateur', 'plastique', tout(
      cyl({ r: 15, h: 5, axe: 'x', o: [-12, 0, 0], seg: 18 }),
      cyl({ r: 3, h: 40, axe: 'x', o: [8, 0, 0], seg: 8 }),
    ), [0, 70, 0]),
    P('joint', 'Joint', 'caoutchouc', tube({ r: 14, ri: 11, h: 2, axe: 'x', o: [-15, 0, 0], seg: 16 }), [0, 110, 30]),
    P('ressort', 'Ressort', 'acier', placer(helice({ r: 9, pas: 6, tours: 4, fil: 1.3 }), { rot: [0, 0, 90], o: [12, 0, 0] }), [0, -70, 0]),
    P('guide', 'Guide', 'plastique', tube({ r: 16, ri: 4, h: 4, axe: 'x', o: [32, 0, 0], seg: 16 }), [0, -110, 30]),
  ],
  flux: [{ partie: 'corps', c: 'ef', vit: 0.22, pts: [[-90, 0, 0], [-20, 0, 0], [-6, 16, 0], [20, 16, 0], [40, 0, 0], [90, 0, 0]] }],
};

/* ------------------------------------------------------------------ */

export const PIECES_3D = Object.freeze({
  circulateur, vanne3v, potBoues, echangeur, vase, robinetThermo, soupape, moteurAsync, scroll, bruleur,
  disconnecteur, vanneQuartTour, purgeur, mitigeur, clapet,
});

/** Étiquettes : nom de chaque partie nommée. */
export function nomsParties(modele) {
  return Object.fromEntries(modele.parties.filter((p) => p.nom).map((p) => [p.id, p.nom]));
}
