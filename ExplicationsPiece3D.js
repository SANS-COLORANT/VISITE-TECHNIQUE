/**
 * Réglages > Explications : symbole « p3d », une pièce en 3D (vue éclatée).
 *
 * Props de l'élément (DSL des rubriques) :
 *   k   modèle (explications/pieces3d.js > PIECES_3D)
 *   n   éclatement 0 (assemblé) à 1 (éclaté) ; glisse lentement d'une étape à l'autre,
 *       les parties sortent l'une après l'autre et leur nom apparaît à mesure
 *   on  la pièce pivote doucement et ses organes mobiles tournent
 *   v   vitesse d'animation
 *   c   fluide affiché dans la pièce (ch, fr, ef, gz, bo, air…)
 *   cp  vue en coupe : enveloppes transparentes
 *   f   partie mise en avant (les autres s'estompent), avec son étiquette
 *   yaw orientation de départ en degrés (ajoutée à celle du modèle)
 * Le glisser du doigt fait tourner la pièce (ExplicationsSceneLibre).
 * Rendu : polygones react-native-svg ombrés selon la matière (fonte, laiton, cuivre, inox,
 * caoutchouc…), reflets du décor sur les métaux, ombre douce au sol. Aucune dépendance native.
 */
import React from 'react';
import { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { FONTS } from './styles.js';
import { etiquettesPieces, largeurTexte3d, rendreModele } from './explications/moteur3d.js';
import { PIECES_3D, nomsParties } from './explications/pieces3d.js';

const ORANGE = '#F26426';
const ENCRE = '#1A1A18';
const DEG = Math.PI / 180;

function Etiquette({ e, op = 1 }) {
  const l = largeurTexte3d(e.nom);
  const bx = e.ancre === 'middle' ? e.lx - l / 2 : e.ancre === 'start' ? e.lx : e.lx - l;
  const by = e.ly - 11;
  const fx = e.ancre === 'middle' ? e.lx : e.lx;
  const fy = e.ancre === 'middle' ? (e.ly < 0 ? by + 22 : by) : e.ly;
  return <G opacity={op}>
    <Line x1={e.ax} y1={e.ay} x2={fx} y2={fy} stroke={ORANGE} strokeWidth={1.4} />
    <Circle cx={e.ax} cy={e.ay} r={3.6} fill={ORANGE} stroke="#FFFFFF" strokeWidth={1.2} />
    <Rect x={bx} y={by} width={l} height={22} rx={7} fill="#FFFFFF" stroke={ORANGE} strokeWidth={1.1} opacity={0.96} />
    <SvgText x={bx + l / 2} y={by + 15.5} fontSize={12} fontFamily={FONTS.bodySemi} fill={ENCRE} textAnchor="middle">{e.nom}</SvgText>
  </G>;
}

export function Piece3D({ p, a }) {
  const modele = PIECES_3D[p.k] || PIECES_3D.circulateur;
  const ecl = Math.max(0, Math.min(1, Number(p.n) || 0));
  const base = ((modele.yaw ?? 35) + (Number(p.yaw) || 0)) * DEG;
  const ph = a.ph || 0;
  const oscillation = p.on ? 0.55 * Math.sin(ph * 0.42) : 0;
  const r = rendreModele(modele, {
    ecl, ph, yaw: base + oscillation + (a.yu || 0), yawCadre: base,
    coupe: !!p.cp, focus: p.f || null, flux: p.c || null,
  });
  let etiquettes = [];
  const noms = nomsParties(modele);
  if (p.f && noms[p.f]) etiquettes = etiquettesPieces(r.ancres, { [p.f]: noms[p.f] }, { sens: modele.sens || 'h' });
  else if (ecl > 0.05) etiquettes = etiquettesPieces(r.ancres, noms, { sens: modele.sens || 'h' });
  // Chaque nom apparaît quand sa partie a presque fini de sortir.
  const opacite = (id) => (p.f ? 1 : Math.max(0, Math.min(1, ((r.progres[id] ?? ecl) - 0.72) / 0.24)));
  return <G>
    {r.ombre.map((o, i) => <Path key={`o${i}`} d={o.d} fill="#1A1814" opacity={o.op} />)}
    {r.faces.map((f, i) => <Path key={i} d={f.d} fill={f.fill} stroke={f.stroke} strokeWidth={0.6} strokeLinejoin="round" opacity={f.op} />)}
    {r.flux.map((q, i) => <Circle key={`f${i}`} cx={q.xy[0]} cy={q.xy[1]} r={4.6} fill={q.c} stroke="#FFFFFF" strokeWidth={1.3} />)}
    {etiquettes.map((e) => { const op = opacite(e.id); return op > 0.01 ? <Etiquette key={e.id} e={e} op={op} /> : null; })}
  </G>;
}

export const SYMBOLE_P3D = { h: 205, d: (p, a) => <Piece3D p={p} a={a} /> };
