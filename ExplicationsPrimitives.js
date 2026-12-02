/**
 * Réglages > Explications : bibliothèque de symboles SVG animés.
 *
 * Chaque symbole se dessine autour de (0, 0) ; le moteur le place, le tourne
 * (`r`) et le met à l'échelle (`s`). `a.t` est le temps d'animation (s) et
 * `a.ph` la phase propre de l'élément (intégrée selon `on` et `v`).
 * Les types et propriétés sont décrits dans explications/moteur.js.
 */
import React from 'react';
import { Circle, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { FONTS } from './styles.js';
import { pointsCourbe, polylignePartielle, valeurCourbe } from './explications/moteur.js';

export const BLANC = '#FDFCFA';
export const TRAIT = '#55524C';
export const GRIS = '#8E8A82';
export const ENCRE = '#1A1A18';
export const DOUX = '#6B6B66';
export const ORANGE = '#F26426';
const ROUGE = '#E0452F';
const BLEU = '#3F7FC1';
const VERT = '#2E9E5B';
const JAUNE = '#F2C230';

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function melange(a, b, k) {
  const A = hex(a); const B = hex(b);
  const q = Math.max(0, Math.min(1, k));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * q).toString(16).padStart(2, '0')).join('')}`;
}
/** Couleur de température : 0 froid (bleu) → 1 chaud (rouge). */
export function chaleur(n) {
  const k = Math.max(0, Math.min(1, Number(n) || 0));
  return k < 0.5 ? melange('#6FA2D6', '#F2A15A', k * 2) : melange('#F2A15A', ROUGE, (k - 0.5) * 2);
}
const cyc = (v) => ((v % 1) + 1) % 1;
const rad = (d) => (d * Math.PI) / 180;

export function T({ x = 0, y = 0, t, s = 12, c = DOUX, b = false, ancre = 'middle' }) {
  if (t === undefined || t === null || t === '') return null;
  return <SvgText x={x} y={y} fontSize={s} fontFamily={b ? FONTS.bodyBold : FONTS.bodySemi} fill={c} textAnchor={ancre}>{String(t)}</SvgText>;
}

export function Flamme({ x = 0, y = 0, taille = 1, t = 0, c = 'bleu' }) {
  const f = 1 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 17);
  const h = 30 * taille * f;
  const l = 12 * taille;
  const ext = c === 'jaune' ? '#F7A928' : c === 'rouge' ? '#E2552E' : '#3D8BEA';
  const int = c === 'jaune' ? '#FFE07A' : c === 'rouge' ? '#F9B04A' : '#A9D3FF';
  return <G>
    <Path d={`M${x} ${y - h} C${x + l} ${y - h * 0.5} ${x + l} ${y - 2} ${x} ${y} C${x - l} ${y - 2} ${x - l} ${y - h * 0.5} ${x} ${y - h} Z`} fill={ext} />
    <Path d={`M${x} ${y - h * 0.55} C${x + l * 0.5} ${y - h * 0.3} ${x + l * 0.5} ${y - 2} ${x} ${y} C${x - l * 0.5} ${y - 2} ${x - l * 0.5} ${y - h * 0.3} ${x} ${y - h * 0.55} Z`} fill={int} />
  </G>;
}

function Helice({ r = 14, pales = 3, angle = 0, c = '#6E7A82' }) {
  return <G rotation={angle}>
    {Array.from({ length: pales }, (_, k) => <Path key={k} rotation={(k * 360) / pales} d={`M0 0 Q${r * 0.55} ${-r * 0.75} ${r * 0.12} ${-r} Q${-r * 0.2} ${-r * 0.55} 0 0 Z`} fill={c} />)}
    <Circle r={r * 0.18} fill="#3A444C" />
  </G>;
}

function Gouttes({ n = 3, x = 0, y = 0, hauteur = 30, ph = 0, c = '#5AA9E6', r = 2.8, dx = 0 }) {
  return <G>{Array.from({ length: n }, (_, k) => {
    const p = cyc(ph + k / n);
    return <Circle key={k} cx={x + dx * p + (k - (n - 1) / 2) * 4} cy={y + p * hauteur} r={r} fill={c} opacity={1 - p * 0.8} />;
  })}</G>;
}

function Bulles({ n = 4, l = 30, hauteur = 40, ph = 0, c = '#FFFFFF', bord = '#7EB3DF', r = 3 }) {
  return <G>{Array.from({ length: n }, (_, k) => {
    const p = cyc(ph * 0.7 + k / n);
    return <Circle key={k} cx={-l / 2 + ((k * 37) % 100) / 100 * l + 2 * Math.sin(ph * 6 + k)} cy={hauteur / 2 - p * hauteur} r={r} fill={c} stroke={bord} strokeWidth={1} opacity={1 - p * 0.6} />;
  })}</G>;
}

function Ondes({ l = 40, ph = 0, c = '#F2894A', n = 3, h = 30 }) {
  return <G>{Array.from({ length: n }, (_, k) => {
    const x = -l / 2 + (k + 0.5) * (l / n);
    const p = cyc(ph * 0.8 + k / n);
    return <Path key={k} d={`M${x} ${-p * h} q5 -6 0 -12 q-5 -6 0 -12`} stroke={c} strokeWidth={2.2} fill="none" opacity={1 - p} strokeLinecap="round" />;
  })}</G>;
}

function Boite({ l, h, rx = 10, fill = BLANC, stroke = TRAIT, sw = 2 }) {
  return <Rect x={-l / 2} y={-h / 2} width={l} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth={sw} />;
}

function Bowtie({ l = 30, h = 20, c1 = BLANC, c2 = BLANC, stroke = TRAIT }) {
  return <G>
    <Polygon points={`${-l / 2},${-h / 2} 0,0 ${-l / 2},${h / 2}`} fill={c1} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
    <Polygon points={`${l / 2},${-h / 2} 0,0 ${l / 2},${h / 2}`} fill={c2} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
  </G>;
}

const COULEUR_LIQUIDE = { fi: '#8A5A2B', ef: '#69B7E8', gl: '#4FAE6A', ecs: '#E2557A', gz: '#E3B51C', bo: '#3B332C', ch: '#D9452F' };

/* ------------------------------------------------------------------ */
/* Symboles                                                             */
/* ------------------------------------------------------------------ */

export const SYMBOLES = {
  /* --- Production et combustion --- */
  chaud: {
    h: 75,
    d: (p, a) => {
      const k = p.k || 'gaz';
      const n = Number(p.n) || 0;
      const nom = { gaz: 'Gaz', fioul: 'Fioul', bois: 'Bois', cond: 'Condensation', elec: 'Électrique', granul: 'Granulés' }[k] || k;
      return <G>
        <Boite l={104} h={150} rx={12} />
        <Rect x={-38} y={-62} width={76} height={50} rx={6} fill="#EFEAE2" />
        <Path d="M-30 -54 h60 v11 h-60 v11 h60 v11 h-60" stroke="#B8B2A7" strokeWidth={5} fill="none" strokeLinejoin="round" />
        {n > 0.02 ? <Path d="M-30 -54 h60 v11 h-60 v11 h60 v11 h-60" stroke="#2E2620" strokeWidth={2 + n * 5} fill="none" opacity={0.3 + n * 0.65} strokeLinejoin="round" /> : null}
        <Rect x={-38} y={-4} width={76} height={50} rx={8} fill={k === 'elec' ? '#F4F1EA' : '#FFF3E8'} stroke="#F0CFAE" strokeWidth={1.4} />
        {k === 'elec'
          ? <Path d="M-24 22 h8 l4 -10 l8 20 l8 -20 l8 20 l4 -10 h8" stroke={p.on ? ROUGE : GRIS} strokeWidth={3} fill="none" strokeLinejoin="round" />
          : p.on ? <Flamme y={40} taille={k === 'bois' || k === 'granul' ? 1.1 : 0.95} t={a.t} c={k === 'bois' || k === 'granul' || k === 'fioul' ? 'jaune' : 'bleu'} /> : null}
        {k === 'bois' || k === 'granul' ? <Rect x={-26} y={38} width={52} height={7} rx={2} fill="#8A5A2B" /> : null}
        <T y={66} t={nom} s={11} />
        {k === 'cond' && p.on ? <Gouttes n={2} x={44} y={76} hauteur={22} ph={a.ph} c="#69B7E8" /> : null}
      </G>;
    },
  },
  brul: {
    h: 24,
    d: (p, a) => <G>
      <Rect x={-46} y={-20} width={40} height={40} rx={8} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      <G translateX={-26}><Helice r={13} angle={p.on ? a.ph * 400 : 0} /></G>
      <Rect x={-6} y={-8} width={26} height={16} rx={3} fill="#C9C2B6" stroke={TRAIT} strokeWidth={1.5} />
      {p.on ? <G rotation={90} translateX={0}><Flamme x={0} y={-22} taille={0.8 + (Number(p.n ?? 1)) * 0.5} t={a.t} c={p.c || 'bleu'} /></G> : null}
    </G>,
  },
  flam: { h: 20, d: (p, a) => (p.on === 0 || p.on === false ? <Circle r={3} fill={GRIS} /> : <Flamme y={16} taille={0.6 + (Number(p.n ?? 1)) * 0.8} t={a.t} c={p.c || 'bleu'} />) },
  chem: {
    h: 10,
    d: (p, a) => {
      const h = p.h || 200;
      const suie = Number(p.n) || 0;
      return <G>
        <Rect x={-16} y={-h} width={32} height={h} fill="#E4DFD6" stroke={TRAIT} strokeWidth={2} />
        {suie > 0.02 ? <G opacity={0.4 + suie * 0.6}>
          <Rect x={-14} y={-h + 4} width={3 + suie * 7} height={h - 8} fill="#2E2620" />
          <Rect x={11 - suie * 7} y={-h + 4} width={3 + suie * 7} height={h - 8} fill="#2E2620" />
        </G> : null}
        <Rect x={-22} y={-h - 10} width={44} height={8} rx={2} fill={GRIS} />
        {p.on ? Array.from({ length: 4 }, (_, k) => {
          const q = cyc(a.ph * 0.6 + k / 4);
          return <Circle key={k} cx={Math.sin(k * 2 + a.t) * 6 + q * 14} cy={-h - 14 - q * 50} r={6 + q * 10} fill={suie > 0.5 ? '#6E6A64' : '#C8C4BD'} opacity={0.75 - q * 0.7} />;
        }) : null}
      </G>;
    },
  },
  ventouse: {
    h: 24,
    d: (p, a) => <G>
      <Rect x={-50} y={-20} width={70} height={40} fill="#BFD7EC" opacity={0.5} />
      <Rect x={-50} y={-9} width={84} height={18} fill="#D8D4CC" stroke={TRAIT} strokeWidth={1.6} />
      <Rect x={-50} y={-20} width={70} height={40} fill="none" stroke={TRAIT} strokeWidth={2} />
      <Rect x={-8} y={-30} width={10} height={60} fill="#B9B3A8" />
      {p.on ? [0, 1, 2].map((k) => {
        const q = cyc(a.ph * 0.8 + k / 3);
        return <G key={k}>
          <Circle cx={34 + q * 40} cy={0} r={5 + q * 5} fill="#C8C4BD" opacity={0.8 - q * 0.7} />
          <Path d={`M${36 - q * 50} -15 l-8 -4 l0 8 z`} fill="#5AA9E6" opacity={1 - q} />
        </G>;
      }) : null}
    </G>,
  },
  silo: {
    h: 60,
    d: (p, a) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 0.6)));
      return <G>
        <Path d="M-40 -60 L40 -60 L40 10 L10 45 L-10 45 L-40 10 Z" fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Path d={`M-38 ${10 - n * 66} L38 ${10 - n * 66} L38 10 L9 43 L-9 43 L-38 10 Z`} fill="#C99A5B" />
        {Array.from({ length: 10 }, (_, k) => <Circle key={k} cx={-30 + (k * 7) % 60} cy={8 - ((k * 13) % 30) * n} r={2.2} fill="#9C7240" />)}
        <Rect x={-10} y={45} width={70} height={14} rx={7} fill="#D8D4CC" stroke={TRAIT} strokeWidth={1.5} />
        <Path d={Array.from({ length: 7 }, (_, k) => `M${-6 + k * 10 + (p.on ? cyc(a.ph) * 10 : 0)} 46 l-5 12`).join(' ')} stroke={GRIS} strokeWidth={2} />
      </G>;
    },
  },
  cuve: {
    h: 32,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 0.6)));
      return <G>
        <Rect x={-48} y={-30} width={96} height={60} rx={14} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Rect x={-45} y={27 - n * 54} width={90} height={n * 54} rx={10} fill={COULEUR_LIQUIDE[p.c] || COULEUR_LIQUIDE.fi} opacity={0.85} />
        <Line x1={-48} y1={-30 + 60 * 0.15} x2={48} y2={-30 + 60 * 0.15} stroke={ROUGE} strokeWidth={1} strokeDasharray="4 4" />
      </G>;
    },
  },

  /* --- Hydraulique --- */
  pomp: {
    h: 18,
    d: (p, a) => <G>
      <Circle r={17} fill={p.a ? '#FDECEC' : BLANC} stroke={p.a ? '#B91C1C' : TRAIT} strokeWidth={2.2} />
      <Polygon points="-9,-12 13,0 -9,12" fill="none" stroke={TRAIT} strokeWidth={1.8} strokeLinejoin="round" />
      <G rotation={p.on ? a.ph * 300 : 0}>{[0, 1, 2, 3].map((k) => <Line key={k} x1={0} y1={0} x2={9 * Math.cos(k * Math.PI / 2)} y2={9 * Math.sin(k * Math.PI / 2)} stroke={p.on ? ORANGE : GRIS} strokeWidth={2.4} strokeLinecap="round" />)}</G>
    </G>,
  },
  v2: {
    h: 16,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 1)));
      const c = melange('#F5C9C2', '#BFE6C8', n);
      return <G>
        <Bowtie l={32} h={22} c1={c} c2={c} />
        <Line x1={0} y1={0} x2={0} y2={-16 - (p.mot ? 0 : 0)} stroke={TRAIT} strokeWidth={2} />
        {p.mot ? <G><Rect x={-11} y={-36} width={22} height={18} rx={3} fill="#E9E5DD" stroke={TRAIT} strokeWidth={1.6} /><T y={-23} t="M" s={10} c={TRAIT} b /></G>
          : <Line x1={-9} y1={-16} x2={9} y2={-16} stroke={TRAIT} strokeWidth={2.4} strokeLinecap="round" />}
        <T y={-42 + (p.mot ? 0 : 18)} t={`${Math.round(n * 100)} %`} s={10} c={DOUX} b />
      </G>;
    },
  },
  v3: {
    h: 22,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 1)));
      return <G>
        <Polygon points="-16,-11 0,0 -16,11" fill={BLANC} stroke={TRAIT} strokeWidth={2} strokeLinejoin="round" />
        <Polygon points="16,-11 0,0 16,11" fill={melange('#FFFFFF', '#F2A15A', n)} stroke={TRAIT} strokeWidth={2} strokeLinejoin="round" />
        <Polygon points="-11,16 0,0 11,16" fill={melange('#FFFFFF', '#7FB0DF', 1 - n)} stroke={TRAIT} strokeWidth={2} strokeLinejoin="round" />
        <Line x1={0} y1={0} x2={0} y2={-18} stroke={TRAIT} strokeWidth={2} />
        <Rect x={-11} y={-36} width={22} height={18} rx={3} fill="#E9E5DD" stroke={TRAIT} strokeWidth={1.6} />
        <T y={-23} t="M" s={10} c={TRAIT} b />
        <T x={24} y={-4} t="A" s={10} c={DOUX} b ancre="start" />
        <T x={-24} y={-4} t="AB" s={10} c={DOUX} b ancre="end" />
        <T x={0} y={30} t="B" s={10} c={DOUX} b />
        <T x={22} y={-24} t={`A ${Math.round(n * 100)} %`} s={10} c={ORANGE} b ancre="start" />
      </G>;
    },
  },
  van: {
    h: 14,
    d: (p) => {
      const n = Number(p.n ?? 1) > 0.5;
      return <G>
        <Bowtie l={28} h={18} c1={n ? BLANC : '#F5C9C2'} c2={n ? BLANC : '#F5C9C2'} />
        <Line x1={0} y1={0} x2={0} y2={-12} stroke={TRAIT} strokeWidth={2} />
        <Line x1={0} y1={-12} x2={n ? 16 : 0} y2={n ? -12 : -26} stroke={n ? VERT : '#B91C1C'} strokeWidth={3.2} strokeLinecap="round" />
      </G>;
    },
  },
  clap: {
    h: 14,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 1)));
      return <G>
        <Rect x={-16} y={-12} width={32} height={24} rx={5} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Line x1={4} y1={-10} x2={4 + n * 9} y2={10 - n * 3} stroke={n > 0.1 ? VERT : '#B91C1C'} strokeWidth={3} strokeLinecap="round" />
        <Polygon points="-10,-6 -2,0 -10,6" fill={TRAIT} />
      </G>;
    },
  },
  ech: {
    h: 48,
    d: (p, a) => <G>
      <Boite l={56} h={92} rx={6} />
      {Array.from({ length: 8 }, (_, k) => <Line key={k} x1={-22 + k * 6.3} y1={-40} x2={-22 + k * 6.3} y2={40} stroke={k % 2 ? '#7FB0DF' : '#F08A6A'} strokeWidth={3.4} strokeDasharray={p.on ? '10 6' : undefined} strokeDashoffset={p.on ? (k % 2 ? 1 : -1) * cyc(a.ph) * 32 : 0} />)}
      <Rect x={-28} y={-46} width={56} height={6} fill={GRIS} />
      <Rect x={-28} y={40} width={56} height={6} fill={GRIS} />
    </G>,
  },
  bal: {
    h: 78,
    d: (p, a) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 0.6)));
      const k = p.k || 'ecs';
      return <G>
        <Rect x={-40} y={-76} width={80} height={152} rx={30} fill="#7FB0DF" stroke={TRAIT} strokeWidth={2} />
        <Rect x={-38} y={-74} width={76} height={Math.max(0, 148 * n)} rx={28} fill={ROUGE} opacity={0.85} />
        {n > 0.05 && n < 0.95 ? <Rect x={-38} y={-74 + 148 * n - 8} width={76} height={16} fill="#F2A15A" opacity={0.8} /> : null}
        {k === 'solaire' || k === 'mixte' ? <Path d="M-26 40 h52 v8 h-52 v8 h52 v8 h-52" stroke="#4FAE6A" strokeWidth={3.4} fill="none" /> : null}
        {k === 'mixte' ? <Path d="M-26 -10 h52 v8 h-52 v8 h52" stroke="#C8503A" strokeWidth={3.4} fill="none" /> : null}
        {k === 'ecs' ? <Rect x={-6} y={48} width={36} height={6} rx={3} fill={p.on ? '#FFB347' : GRIS} /> : null}
        {k === 'thermo' ? <G translateY={-94}><Rect x={-34} y={-14} width={68} height={28} rx={8} fill="#E9EEF1" stroke={TRAIT} strokeWidth={1.5} /><Helice r={10} angle={p.on ? a.ph * 300 : 0} /></G> : null}
        <T y={6} t={k === 'tampon' ? 'Tampon' : k === 'thermo' ? 'Thermo.' : 'ECS'} s={11} c="#FFFFFF" b />
      </G>;
    },
  },
  rad: {
    h: 36,
    d: (p) => <G>
      <Rect x={-50} y={-34} width={100} height={68} rx={6} fill={chaleur(p.n ?? 1)} stroke={GRIS} strokeWidth={1.6} />
      {Array.from({ length: 7 }, (_, k) => <Line key={k} x1={-36 + k * 12} y1={-28} x2={-36 + k * 12} y2={28} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2} />)}
    </G>,
  },
  pl: {
    h: 20,
    d: (p, a) => {
      const w = p.w || 220;
      const n = Number(p.n ?? 0.7);
      const tubes = [];
      for (let x = -w / 2 + 12; x < w / 2 - 10; x += 22) tubes.push(<Circle key={x} cx={x} cy={4} r={4.2} fill={chaleur(n)} stroke={TRAIT} strokeWidth={1} />);
      return <G>
        <Rect x={-w / 2} y={-14} width={w} height={30} fill="#D9D4CA" stroke={TRAIT} strokeWidth={1.6} />
        <Rect x={-w / 2} y={16} width={w} height={8} fill="#F2DE8A" />
        {tubes}
        {n > 0.4 ? <G translateY={-16}><Ondes l={w * 0.8} ph={a.ph} c={chaleur(n)} n={5} h={26} /></G> : null}
      </G>;
    },
  },
  vase: {
    h: 34,
    d: (p) => {
      const n = Math.max(0.05, Math.min(1, Number(p.n ?? 0.3)));
      const y = -30 + n * 60;
      return <G>
        <Rect x={-24} y={-32} width={48} height={64} rx={22} fill="#ECE9E2" stroke={p.a ? '#B91C1C' : TRAIT} strokeWidth={2} />
        <Rect x={-22} y={-30} width={44} height={Math.max(0, y + 30)} rx={18} fill="#7CC4F2" opacity={0.85} />
        <Path d={`M-22 ${y} Q0 ${y + 8} 22 ${y}`} stroke={TRAIT} strokeWidth={2} fill="none" />
        {28 - y > 12 ? <T y={Math.min(26, y + (30 - y) / 2 + 5)} t="N₂" s={11} c={DOUX} b /> : null}
      </G>;
    },
  },
  soup: {
    h: 18,
    d: (p, a) => <G>
      <Rect x={-10} y={-18} width={20} height={28} rx={3} fill="#C23B2E" />
      <Path d="M-5 -14 l10 4 l-10 4 l10 4 l-10 4" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
      <Path d="M10 4 h14 v10" stroke={TRAIT} strokeWidth={4} fill="none" />
      {p.on ? <Gouttes n={3} x={24} y={18} hauteur={28} ph={a.ph * 1.5} /> : null}
    </G>,
  },
  purg: {
    h: 14,
    d: (p, a) => <G>
      <Rect x={-9} y={-12} width={18} height={22} rx={4} fill="#D8D4CC" stroke={TRAIT} strokeWidth={1.6} />
      <Rect x={-3} y={-18} width={6} height={7} fill={GRIS} />
      {p.on ? [0, 1, 2].map((k) => {
        const q = cyc(a.ph + k / 3);
        return <Circle key={k} cx={q * 10} cy={-20 - q * 22} r={2.5 + q * 3} fill="#DDEBF7" stroke="#9CC3E8" strokeWidth={0.8} opacity={1 - q} />;
      }) : null}
    </G>,
  },
  cpt: {
    h: 20,
    d: (p, a) => <G>
      <Boite l={64} h={38} rx={8} />
      <Rect x={-24} y={-10} width={48} height={16} rx={3} fill="#1E2A30" />
      <T y={3} t={p.t ?? String(Math.floor(a.ph * 7) % 100000).padStart(5, '0')} s={11} c="#9FE3A8" b />
    </G>,
  },
  sond: {
    h: 14,
    d: (p) => <G>
      <Line x1={0} y1={0} x2={0} y2={14} stroke={TRAIT} strokeWidth={4} strokeLinecap="round" />
      <Circle cy={-4} r={9} fill={BLANC} stroke={p.a ? '#B91C1C' : TRAIT} strokeWidth={2} />
      <Circle cy={-4} r={4} fill={chaleur((Number(p.n ?? 40) - 5) / 75)} />
      <T x={14} y={-2} t={p.n !== undefined ? `${Math.round(p.n)} °C` : ''} s={11} c={ENCRE} b ancre="start" />
    </G>,
  },
  mano: {
    h: 20,
    d: (p) => {
      const mx = Number(p.mx || 4);
      const v = Math.max(0, Math.min(mx, Number(p.n ?? 1.5)));
      const ang = rad(-120 + (v / mx) * 240 - 90);
      return <G>
        <Circle r={18} fill="#FFFFFF" stroke={p.a ? '#B91C1C' : TRAIT} strokeWidth={2} />
        {Array.from({ length: 9 }, (_, k) => { const g = rad(-120 + k * 30 - 90); return <Line key={k} x1={14 * Math.cos(g)} y1={14 * Math.sin(g)} x2={17 * Math.cos(g)} y2={17 * Math.sin(g)} stroke={GRIS} strokeWidth={1.2} />; })}
        <Line x1={0} y1={0} x2={13 * Math.cos(ang)} y2={13 * Math.sin(ang)} stroke={ENCRE} strokeWidth={2.2} strokeLinecap="round" />
        <Circle r={2.4} fill={ENCRE} />
        <T y={32} t={`${v.toFixed(1).replace('.', ',')} ${p.k || 'bar'}`} s={11} c={ENCRE} b />
      </G>;
    },
  },
  thermo: {
    h: 40,
    d: (p) => {
      const v = Math.max(0, Math.min(100, Number(p.n ?? 50)));
      return <G>
        <Rect x={-6} y={-40} width={12} height={66} rx={6} fill="#FFFFFF" stroke={TRAIT} strokeWidth={1.8} />
        <Rect x={-3} y={22 - v * 0.6} width={6} height={v * 0.6 + 4} fill={chaleur(v / 90)} />
        <Circle cy={30} r={10} fill={chaleur(v / 90)} stroke={TRAIT} strokeWidth={1.8} />
        <T x={14} y={-30} t={`${Math.round(v)} °C`} s={11} c={ENCRE} b ancre="start" />
      </G>;
    },
  },
  bout: {
    h: 56,
    d: (p, a) => <G>
      <Rect x={-22} y={-54} width={44} height={108} rx={14} fill="#F1EEE7" stroke={TRAIT} strokeWidth={2} />
      {p.on ? [0, 1, 2, 3].map((k) => <Path key={k} d={`M${k % 2 ? 8 : -8} ${-40 + cyc(a.ph * 0.5 + k / 4) * 80} l-4 -7 l8 0 z`} fill={k % 2 ? BLEU : ROUGE} rotation={k % 2 ? 180 : 0} originX={k % 2 ? 8 : -8} originY={-44 + cyc(a.ph * 0.5 + k / 4) * 80} />) : null}
    </G>,
  },
  coll: {
    h: 14,
    d: (p) => {
      const n = Math.max(2, Math.min(8, Number(p.n || 4)));
      const l = n * 30;
      return <G>
        <Rect x={-l / 2} y={-9} width={l} height={18} rx={9} fill={p.c === 'fr' ? '#7FB0DF' : '#E58A6E'} stroke={TRAIT} strokeWidth={2} />
        {Array.from({ length: n }, (_, k) => <Rect key={k} x={-l / 2 + 11 + k * 30} y={9} width={8} height={12} fill={GRIS} />)}
      </G>;
    },
  },
  filt: {
    h: 22,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-18} y={-22} width={36} height={44} rx={5} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        {Array.from({ length: 5 }, (_, k) => <Line key={k} x1={-14} y1={-16 + k * 8} x2={14} y2={-16 + k * 8} stroke={GRIS} strokeWidth={1} />)}
        {Array.from({ length: 4 }, (_, k) => <Line key={`v${k}`} x1={-10 + k * 7} y1={-18} x2={-10 + k * 7} y2={18} stroke={GRIS} strokeWidth={1} />)}
        <Rect x={-16} y={-20} width={32} height={40} rx={4} fill="#5A4A3A" opacity={n * 0.85} />
      </G>;
    },
  },
  pot: {
    h: 32,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-18} y={-30} width={36} height={60} rx={9} fill="#E7EEF3" stroke={TRAIT} strokeWidth={2} />
        {p.k === 'mag' ? <Rect x={-4} y={-26} width={8} height={44} rx={3} fill="#C23B2E" /> : null}
        <Rect x={-16} y={28 - n * 30} width={32} height={n * 30} rx={5} fill="#2E2620" opacity={p.k === 'mag' ? 0.6 : 0.9} />
      </G>;
    },
  },
  adouc: {
    h: 44,
    d: (p, a) => {
      const n = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-44} y={-42} width={36} height={84} rx={14} fill={melange('#F4E9C8', '#B89A5A', n)} stroke={TRAIT} strokeWidth={2} />
        {Array.from({ length: 14 }, (_, k) => <Circle key={k} cx={-38 + (k * 7) % 24} cy={-30 + Math.floor(k / 4) * 18} r={2.4} fill={melange('#FFFFFF', '#8A6A30', n)} />)}
        <Rect x={4} y={-12} width={40} height={54} rx={6} fill="#FFFFFF" stroke={TRAIT} strokeWidth={2} />
        <Rect x={7} y={14} width={34} height={25} fill="#E6E2DA" />
        <T x={24} y={30} t="Sel" s={10} c={DOUX} b />
        {p.on ? <Gouttes n={3} x={-26} y={44} hauteur={14} ph={a.ph} c="#B6A27A" /> : null}
      </G>;
    },
  },
  reduc: {
    h: 22,
    d: (p) => <G>
      <Bowtie l={30} h={20} />
      <Rect x={-8} y={-30} width={16} height={20} rx={3} fill="#E9E5DD" stroke={TRAIT} strokeWidth={1.6} />
      <Path d="M-5 -27 l10 3 l-10 3 l10 3 l-10 3" stroke={TRAIT} strokeWidth={1.2} fill="none" />
      <T y={-36} t={p.n !== undefined ? `${String(p.n).replace('.', ',')} bar` : ''} s={10} c={ENCRE} b />
    </G>,
  },
  disco: {
    h: 22,
    d: (p, a) => <G>
      <Rect x={-30} y={-14} width={60} height={28} rx={8} fill="#E8EEF2" stroke={TRAIT} strokeWidth={2} />
      <Line x1={-10} y1={-14} x2={-10} y2={14} stroke={TRAIT} strokeWidth={1.6} />
      <Line x1={10} y1={-14} x2={10} y2={14} stroke={TRAIT} strokeWidth={1.6} />
      <Path d="M0 14 v10 l-6 6 h12 z" fill={GRIS} />
      {p.on ? <Gouttes n={3} y={32} hauteur={24} ph={a.ph} c="#8C7A5E" /> : null}
    </G>,
  },
  robi: {
    h: 22,
    d: (p, a) => <G>
      <Path d="M-30 -10 h34 q12 0 12 12 v8" stroke={GRIS} strokeWidth={8} fill="none" strokeLinecap="round" />
      <Rect x={-12} y={-24} width={14} height={10} rx={3} fill={TRAIT} />
      {p.on ? <Rect x={13} y={12} width={6} height={36} rx={3} fill="#7CC4F2" opacity={0.6 + 0.2 * Math.sin(a.t * 12)} /> : null}
    </G>,
  },
  debm: {
    h: 22,
    d: (p, a) => <G>
      <Boite l={62} h={34} rx={8} />
      <G translateX={-16}><Helice r={10} pales={4} angle={p.on ? a.ph * 360 : 0} c={BLEU} /></G>
      <Rect x={0} y={-9} width={26} height={18} rx={3} fill="#1E2A30" />
      <T x={13} y={4} t={p.t ?? ''} s={9.5} c="#9FE3A8" b />
    </G>,
  },

  /* --- Air --- */
  caiss: {
    h: 38,
    d: (p, a) => <G>
      <Boite l={124} h={72} rx={10} fill="#F1EEE7" />
      <Circle cx={-24} r={24} fill="#E2E7EA" stroke={TRAIT} strokeWidth={1.8} />
      <G translateX={-24}><Helice r={20} pales={5} angle={p.on ? a.ph * 420 : 0} /></G>
      <T x={30} y={-4} t={p.k === 'df' ? 'Double' : 'VMC'} s={11} c={TRAIT} b />
      <T x={30} y={11} t={p.k === 'df' ? 'flux' : p.k === 'hygro' ? 'hygro' : 'simple flux'} s={10} c={DOUX} />
    </G>,
  },
  bouche: {
    h: 18,
    d: (p, a) => <G>
      <Rect x={-26} y={-6} width={52} height={12} rx={4} fill="#E8E4DC" stroke={TRAIT} strokeWidth={1.8} />
      <Path d="M-18 6 L-10 18 L10 18 L18 6" fill="#F4F1EA" stroke={TRAIT} strokeWidth={1.6} />
      {p.on ? [0, 1, 2].map((k) => {
        const q = cyc(a.ph * 0.7 + k / 3);
        const ins = p.k === 'ins';
        const y = ins ? 22 + q * 30 : 52 - q * 30;
        return <Path key={k} d={`M${-12 + k * 12} ${y} l-5 ${ins ? -7 : 7} m5 ${ins ? 7 : -7} l5 ${ins ? -7 : 7}`} stroke={ins ? '#5DBB9A' : '#A08A6A'} strokeWidth={2.4} fill="none" opacity={1 - q} strokeLinecap="round" />;
      }) : null}
    </G>,
  },
  df: {
    h: 44,
    d: (p, a) => <G>
      <Polygon points="0,-44 44,0 0,44 -44,0" fill="#F1EEE7" stroke={TRAIT} strokeWidth={2} />
      {Array.from({ length: 6 }, (_, k) => <Line key={k} x1={-30 + k * 10} y1={-14 + k * 10 - 30 + 30} x2={-30 + k * 10 + 28} y2={-14 + k * 10 - 30 + 2} stroke={GRIS} strokeWidth={1} opacity={0.6} />)}
      {p.on ? [0, 1].map((k) => {
        const q = cyc(a.ph * 0.6 + k / 2);
        return <G key={k}>
          <Circle cx={-36 + q * 72} cy={-36 + q * 72} r={5} fill={melange(ROUGE, '#7FB0DF', q)} />
          <Circle cx={36 - q * 72} cy={-36 + q * 72} r={5} fill={melange('#7FB0DF', '#F2A15A', q)} />
        </G>;
      }) : null}
    </G>,
  },
  batt: {
    h: 30,
    d: (p) => <G>
      <Rect x={-22} y={-30} width={44} height={60} rx={4} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      {Array.from({ length: 6 }, (_, k) => <Path key={k} d={`M-16 ${-24 + k * 9} h32`} stroke={chaleur(p.n ?? 1)} strokeWidth={4.4} strokeLinecap="round" />)}
    </G>,
  },
  reg: {
    h: 24,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 1)));
      const ang = 90 - n * 90;
      return <G>
        <Rect x={-16} y={-24} width={32} height={48} fill="none" stroke={TRAIT} strokeWidth={2} />
        {[-14, 0, 14].map((y) => <Line key={y} x1={-12 * Math.cos(rad(ang))} y1={y - 6 * Math.sin(rad(ang))} x2={12 * Math.cos(rad(ang))} y2={y + 6 * Math.sin(rad(ang))} stroke={TRAIT} strokeWidth={3} strokeLinecap="round" />)}
      </G>;
    },
  },
  vent: {
    h: 26,
    d: (p, a) => <G>
      <Circle r={26} fill="#EEF2F4" stroke={TRAIT} strokeWidth={2} />
      <Helice r={22} pales={p.k === 'axial' ? 6 : 4} angle={p.on ? a.ph * 400 : 0} />
    </G>,
  },
  humi: {
    h: 28,
    d: (p, a) => <G>
      <Boite l={56} h={56} rx={10} fill="#EAF3F8" />
      {p.on ? Array.from({ length: 6 }, (_, k) => {
        const q = cyc(a.ph * 0.6 + k / 6);
        return <Circle key={k} cx={-18 + (k % 3) * 18} cy={18 - q * 40} r={2.4 + q * 2} fill="#9CCBEA" opacity={1 - q} />;
      }) : null}
      <Rect x={-20} y={18} width={40} height={8} rx={3} fill="#7CC4F2" />
    </G>,
  },
  roue: {
    h: 38,
    d: (p, a) => <G>
      <Circle r={38} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      <G rotation={p.on ? a.ph * 90 : 0}>
        <Path d="M0 0 L0 -36 A36 36 0 0 1 0 36 Z" fill="#F7D3C2" />
        <Path d="M0 0 L0 36 A36 36 0 0 1 0 -36 Z" fill="#CFE2F3" />
        {Array.from({ length: 12 }, (_, k) => <Line key={k} x1={0} y1={0} x2={36 * Math.cos(k * Math.PI / 6)} y2={36 * Math.sin(k * Math.PI / 6)} stroke="#FFFFFF" strokeWidth={1.4} />)}
      </G>
    </G>,
  },

  /* --- Froid et PAC --- */
  comp: {
    h: 30,
    d: (p, a) => <G translateX={p.on ? Math.sin(a.t * 60) * 0.8 : 0}>
      <Rect x={-26} y={-30} width={52} height={60} rx={22} fill="#3E4A54" stroke={TRAIT} strokeWidth={2} />
      <Rect x={-30} y={22} width={60} height={8} rx={3} fill={TRAIT} />
      <T y={4} t="C" s={14} c="#FFFFFF" b />
      {p.on ? <Circle cx={16} cy={-18} r={3} fill="#7CE08A" /> : null}
    </G>,
  },
  cond: {
    h: 32,
    d: (p, a) => <G>
      <Rect x={-46} y={-30} width={92} height={60} rx={6} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      <Path d="M-38 -20 h76 v10 h-76 v10 h76 v10 h-76 v10 h76" stroke={p.on ? '#E07A4A' : GRIS} strokeWidth={3} fill="none" />
      {p.on ? <G translateY={-34}><Ondes l={70} ph={a.ph} c="#F2894A" n={4} h={24} /></G> : null}
    </G>,
  },
  evap: {
    h: 32,
    d: (p, a) => {
      const g = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-46} y={-30} width={92} height={60} rx={6} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Path d="M-38 -20 h76 v10 h-76 v10 h76 v10 h-76 v10 h76" stroke={p.on ? '#5A9BE0' : GRIS} strokeWidth={3} fill="none" />
        {g > 0.02 ? <Rect x={-44} y={-28} width={88} height={56} rx={5} fill="#F4FAFF" opacity={g * 0.85} /> : null}
        {p.on ? [0, 1, 2].map((k) => {
          const q = cyc(a.ph * 0.7 + k / 3);
          return <Path key={k} d={`M${-30 + k * 30} ${34 + q * 20} l-5 -6 m5 6 l5 -6`} stroke="#5A9BE0" strokeWidth={2.2} fill="none" opacity={1 - q} />;
        }) : null}
      </G>;
    },
  },
  det: {
    h: 16,
    d: (p) => <G>
      <Bowtie l={28} h={18} />
      <Line x1={0} y1={0} x2={0} y2={-18} stroke={TRAIT} strokeWidth={2} />
      <Circle cy={-22} r={6} fill="#E9E5DD" stroke={TRAIT} strokeWidth={1.6} />
      <Line x1={-8} y1={8} x2={8} y2={-8} stroke={ORANGE} strokeWidth={2} />
      <T y={26} t={p.n !== undefined ? `${Math.round(Number(p.n) * 100)} %` : ''} s={10} c={DOUX} b />
    </G>,
  },
  ue: {
    h: 52,
    d: (p, a) => {
      const g = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-75} y={-50} width={150} height={100} rx={8} fill="#F4F2EE" stroke={TRAIT} strokeWidth={2} />
        <Circle cx={-22} r={38} fill="#E2E7EA" stroke={GRIS} strokeWidth={1.6} />
        <G translateX={-22}><Helice r={34} pales={3} angle={p.on ? a.ph * 300 : 0} /></G>
        {Array.from({ length: 6 }, (_, k) => <Line key={k} x1={36 + k * 6} y1={-40} x2={36 + k * 6} y2={40} stroke={GRIS} strokeWidth={1.4} />)}
        {g > 0.02 ? <Rect x={30} y={-44} width={40} height={88} fill="#F4FAFF" opacity={g * 0.9} /> : null}
      </G>;
    },
  },
  ui: {
    h: 24,
    d: (p, a) => {
      const c = p.c === 'fr' ? '#5A9BE0' : '#F08A4A';
      return <G>
        <Rect x={-72} y={-20} width={144} height={40} rx={12} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Rect x={-60} y={14} width={120} height={4} rx={2} fill={GRIS} />
        {p.on ? [0, 1, 2, 3].map((k) => {
          const q = cyc(a.ph * 0.7 + k / 4);
          return <Path key={k} d={`M${-50 + k * 32} ${26 + q * 34} q8 6 0 12`} stroke={c} strokeWidth={2.4} fill="none" opacity={1 - q} />;
        }) : null}
        {p.on ? <Circle cx={56} cy={-8} r={3} fill="#7CE08A" /> : null}
      </G>;
    },
  },
  v4: {
    h: 26,
    d: (p) => {
      const n = Number(p.n) > 0.5;
      return <G>
        <Rect x={-28} y={-24} width={56} height={48} rx={8} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Path d={n ? 'M0 -24 Q0 -6 -28 0 M28 0 Q6 6 0 24' : 'M0 -24 Q0 -6 28 0 M-28 0 Q-6 6 0 24'} stroke={n ? '#5A9BE0' : ROUGE} strokeWidth={4} fill="none" />
        <T y={38} t={n ? 'Froid' : 'Chaud'} s={10} c={DOUX} b />
      </G>;
    },
  },

  /* --- Électricité --- */
  disj: {
    h: 28,
    d: (p) => {
      const ferme = Number(p.n ?? 1) > 0.5;
      return <G>
        <Rect x={-14} y={-28} width={28} height={56} rx={4} fill={BLANC} stroke={p.a ? '#B91C1C' : TRAIT} strokeWidth={2} />
        <Rect x={-6} y={ferme ? -18 : 2} width={12} height={16} rx={2} fill={ferme ? VERT : '#B91C1C'} />
        <T y={22} t={p.t || ''} s={9} c={DOUX} b />
      </G>;
    },
  },
  diff: {
    h: 28,
    d: (p) => {
      const ferme = Number(p.n ?? 1) > 0.5;
      return <G>
        <Rect x={-24} y={-28} width={48} height={56} rx={4} fill={BLANC} stroke={p.a ? '#B91C1C' : TRAIT} strokeWidth={2} />
        <Rect x={-14} y={ferme ? -18 : 2} width={12} height={16} rx={2} fill={ferme ? VERT : '#B91C1C'} />
        <Rect x={6} y={-16} width={10} height={10} rx={2} fill="#F2C230" />
        <T x={11} y={-1} t="T" s={8} c={ENCRE} b />
        <T y={22} t={p.t || '30 mA'} s={9} c={DOUX} b />
      </G>;
    },
  },
  kont: {
    h: 28,
    d: (p) => {
      const ferme = Number(p.n) > 0.5;
      return <G>
        <Rect x={-22} y={-28} width={44} height={56} rx={4} fill="#F1EEE7" stroke={TRAIT} strokeWidth={2} />
        {[-10, 0, 10].map((x) => <Line key={x} x1={x} y1={-20} x2={x + (ferme ? 0 : 6)} y2={-6} stroke={ferme ? VERT : TRAIT} strokeWidth={2.4} />)}
        <Rect x={-12} y={4} width={24} height={14} rx={2} fill={ferme ? '#FFD54A' : '#D6D1C6'} stroke={TRAIT} strokeWidth={1.2} />
        <T y={15} t="KM" s={8} c={ENCRE} b />
      </G>;
    },
  },
  rel: {
    h: 18,
    d: (p) => {
      const ferme = Number(p.n) > 0.5;
      return <G>
        <Rect x={-20} y={-18} width={40} height={36} rx={4} fill="#EAF1F7" stroke={TRAIT} strokeWidth={2} />
        <Rect x={-14} y={-4} width={12} height={16} fill={ferme ? '#FFD54A' : '#D6D1C6'} stroke={TRAIT} strokeWidth={1} />
        <Line x1={4} y1={10} x2={ferme ? 14 : 16} y2={ferme ? -8 : -2} stroke={ferme ? VERT : TRAIT} strokeWidth={2.4} />
      </G>;
    },
  },
  mot: {
    h: 30,
    d: (p, a) => <G>
      <Rect x={-36} y={-28} width={64} height={56} rx={10} fill="#5E6B75" stroke={TRAIT} strokeWidth={2} />
      {Array.from({ length: 5 }, (_, k) => <Line key={k} x1={-30 + k * 12} y1={-28} x2={-30 + k * 12} y2={28} stroke="#7D8A94" strokeWidth={3} />)}
      <Rect x={28} y={-6} width={22} height={12} fill={GRIS} />
      <G translateX={52}><G rotation={p.on ? a.ph * 360 : 0}><Line x1={0} y1={-12} x2={0} y2={12} stroke={ORANGE} strokeWidth={4} strokeLinecap="round" /></G></G>
      <Rect x={-24} y={-12} width={40} height={24} rx={4} fill="#FFFFFF" opacity={0.9} />
      <T x={-4} y={5} t={p.k === 'tri' ? 'M 3~' : p.k === 'dc' ? 'M =' : 'M 1~'} s={12} c={ENCRE} b />
    </G>,
  },
  var: {
    h: 38,
    d: (p, a) => {
      const hz = Math.round(Math.max(0, Math.min(1.2, Number(p.n ?? 1))) * 50);
      const pts = Array.from({ length: 21 }, (_, k) => `${-18 + k * 1.8},${8 + 7 * Math.sin(k / 20 * Math.PI * 2 * Math.max(0.5, hz / 25) + (p.on ? a.ph * 6 : 0))}`).join(' ');
      return <G>
        <Rect x={-30} y={-38} width={60} height={76} rx={6} fill="#ECEAE4" stroke={TRAIT} strokeWidth={2} />
        <Rect x={-22} y={-30} width={44} height={20} rx={3} fill="#1E2A30" />
        <T y={-16} t={`${hz} Hz`} s={11} c="#9FE3A8" b />
        <Polyline pts={pts} />
        <T y={34} t="Variateur" s={9} c={DOUX} b />
      </G>;
    },
  },
  transfo: {
    h: 26,
    d: (p) => <G>
      <Circle cx={-10} r={20} fill="none" stroke={p.on ? ORANGE : TRAIT} strokeWidth={2.4} />
      <Circle cx={10} r={20} fill="none" stroke={p.on ? ORANGE : TRAIT} strokeWidth={2.4} />
      <T y={36} t={p.t || ''} s={10} c={DOUX} b />
    </G>,
  },
  lamp: {
    h: 22,
    d: (p, a) => <G>
      {p.on ? <Circle r={26 + Math.sin(a.t * 3) * 2} fill="#FFE27A" opacity={0.35} /> : null}
      <Circle r={16} fill={p.on ? '#FFE27A' : '#F1EEE7'} stroke={TRAIT} strokeWidth={2} />
      <Line x1={-11} y1={-11} x2={11} y2={11} stroke={TRAIT} strokeWidth={1.8} />
      <Line x1={-11} y1={11} x2={11} y2={-11} stroke={TRAIT} strokeWidth={1.8} />
    </G>,
  },
  inter: {
    h: 14,
    d: (p) => {
      const ferme = Number(p.n) > 0.5;
      return <G>
        <Circle cx={-16} r={3.4} fill={TRAIT} />
        <Circle cx={16} r={3.4} fill={TRAIT} />
        <Line x1={-16} y1={0} x2={ferme ? 16 : 10} y2={ferme ? 0 : -16} stroke={ferme ? VERT : TRAIT} strokeWidth={3} strokeLinecap="round" />
      </G>;
    },
  },
  thst: {
    h: 26,
    d: (p, a) => <G>
      <Rect x={-26} y={-26} width={52} height={52} rx={12} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      <Rect x={-18} y={-18} width={36} height={18} rx={3} fill="#1E2A30" />
      <T y={-5} t={p.t || '20 °C'} s={10} c="#9FE3A8" b />
      {p.on ? <Flamme y={20} taille={0.35} t={a.t} c="jaune" /> : <Circle cy={12} r={3} fill={GRIS} />}
    </G>,
  },
  auto: {
    h: 34,
    d: (p, a) => <G>
      <Rect x={-50} y={-34} width={100} height={68} rx={8} fill="#ECEAE4" stroke={TRAIT} strokeWidth={2} />
      <Rect x={-40} y={-26} width={80} height={30} rx={4} fill="#1E2A30" />
      <T y={-7} t={p.t || 'Régulation'} s={10} c="#9FE3A8" b />
      {[0, 1, 2, 3].map((k) => <Circle key={k} cx={-30 + k * 20} cy={20} r={4} fill={p.on && Math.floor(a.t * 2 + k) % 2 ? '#7CE08A' : '#BDB7AC'} />)}
    </G>,
  },
  onde: {
    h: 40,
    d: (p, a) => {
      const w = p.w || 180;
      const h = p.h || 70;
      const k = p.k || 'mono';
      const dec = p.on ? a.ph * 2 : 0;
      const courbe = (f, coul, cle) => {
        const pts = Array.from({ length: 61 }, (_, i) => {
          const x = -w / 2 + (i / 60) * w;
          const u = i / 60 * 2 + dec;
          return `${x.toFixed(1)},${(-f(u) * h * 0.4).toFixed(1)}`;
        }).join(' ');
        return <Polyline key={cle} pts={pts} c={coul} sw={2.4} />;
      };
      const sin = (o) => (u) => Math.sin(2 * Math.PI * u + o);
      let traces;
      if (k === 'tri') traces = [courbe(sin(0), '#8B5A2B', 'a'), courbe(sin(-2.094), ENCRE, 'b'), courbe(sin(2.094), '#8E8E8E', 'c')];
      else if (k === 'pwm') traces = [courbe((u) => (Math.sin(2 * Math.PI * u * 9) > Math.sin(2 * Math.PI * u) * 0.9 ? 0.9 : -0.9) * 0.9, '#7E57C2', 'p'), courbe(sin(0), ORANGE, 's')];
      else if (k === 'redr') traces = [courbe((u) => Math.abs(Math.sin(2 * Math.PI * u)), ORANGE, 'r')];
      else if (k === 'dc') traces = [courbe(() => 0.7, '#D9302F', 'd')];
      else if (k === 'dephase') traces = [courbe(sin(0), ORANGE, 'u'), courbe(sin(-0.8), BLEU, 'i')];
      else traces = [courbe(sin(0), ORANGE, 'm')];
      return <G>
        <Rect x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={8} fill="#FFFFFF" stroke={GRIS} strokeWidth={1.4} />
        <Line x1={-w / 2} y1={0} x2={w / 2} y2={0} stroke={GRIS} strokeWidth={1} strokeDasharray="3 4" />
        {traces}
      </G>;
    },
  },
  fus: {
    h: 12,
    d: (p) => <G>
      <Rect x={-18} y={-9} width={36} height={18} rx={5} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      {Number(p.n ?? 1) > 0.5 ? <Line x1={-14} y1={0} x2={14} y2={0} stroke={TRAIT} strokeWidth={1.8} /> : <G><Line x1={-14} y1={0} x2={-4} y2={-3} stroke={TRAIT} strokeWidth={1.8} /><Line x1={4} y1={3} x2={14} y2={0} stroke={TRAIT} strokeWidth={1.8} /></G>}
    </G>,
  },
  terre: {
    h: 12,
    d: () => <G>
      <Line x1={0} y1={-12} x2={0} y2={0} stroke="#5DA548" strokeWidth={2.4} />
      <Line x1={-14} y1={0} x2={14} y2={0} stroke="#5DA548" strokeWidth={2.4} />
      <Line x1={-9} y1={5} x2={9} y2={5} stroke="#5DA548" strokeWidth={2.4} />
      <Line x1={-4} y1={10} x2={4} y2={10} stroke="#5DA548" strokeWidth={2.4} />
    </G>,
  },
  cptE: {
    h: 30,
    d: (p) => <G>
      <Rect x={-30} y={-30} width={60} height={60} rx={8} fill="#DDEDC4" stroke={TRAIT} strokeWidth={2} />
      <Rect x={-22} y={-20} width={44} height={18} rx={3} fill="#1E2A30" />
      <T y={-7} t={p.t || 'kWh'} s={10} c="#9FE3A8" b />
      <Circle cx={-12} cy={14} r={3} fill={p.on ? '#7CE08A' : GRIS} />
    </G>,
  },
  prise: {
    h: 20,
    d: () => <G>
      <Rect x={-20} y={-20} width={40} height={40} rx={8} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      <Circle r={12} fill="#F1EEE7" stroke={GRIS} strokeWidth={1.4} />
      <Circle cx={-5} r={2.2} fill={TRAIT} /><Circle cx={5} r={2.2} fill={TRAIT} />
      <Rect x={-1.5} y={-12} width={3} height={5} fill="#5DA548" />
    </G>,
  },
  condo: {
    h: 16,
    d: (p) => <G>
      <Line x1={-18} y1={0} x2={-4} y2={0} stroke={TRAIT} strokeWidth={2} />
      <Line x1={4} y1={0} x2={18} y2={0} stroke={TRAIT} strokeWidth={2} />
      <Line x1={-4} y1={-12} x2={-4} y2={12} stroke={Number(p.n ?? 1) > 0.5 ? TRAIT : '#B91C1C'} strokeWidth={3} />
      <Line x1={4} y1={-12} x2={4} y2={12} stroke={Number(p.n ?? 1) > 0.5 ? TRAIT : '#B91C1C'} strokeWidth={3} />
      <T y={-17} t={p.t || ''} s={9} c={DOUX} b />
    </G>,
  },
  batte: {
    h: 22,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n ?? 0.7)));
      return <G>
        <Rect x={-34} y={-20} width={64} height={40} rx={6} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
        <Rect x={30} y={-8} width={6} height={16} rx={2} fill={TRAIT} />
        <Rect x={-30} y={-16} width={56 * n} height={32} rx={4} fill={n < 0.2 ? '#E0452F' : '#5DBB7A'} />
        <T y={5} t={`${Math.round(n * 100)} %`} s={11} c={ENCRE} b />
      </G>;
    },
  },
  tabl: {
    h: 10,
    d: (p) => {
      const w = p.w || 200; const h = p.h || 140;
      return <G>
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#F7F5F0" stroke={GRIS} strokeWidth={1.6} strokeDasharray="6 5" />
        <Rect x={-w / 2 + 10} y={-h / 2 + 26} width={w - 20} height={6} fill="#C9C2B6" />
        <T x={-w / 2 + 10} y={-h / 2 + 16} t={p.t || ''} s={10} c={DOUX} b ancre="start" />
      </G>;
    },
  },
  pince: {
    h: 34,
    d: (p) => <G>
      <Path d="M-14 -34 a18 18 0 1 1 28 0" stroke="#F2C230" strokeWidth={8} fill="none" />
      <Rect x={-16} y={-14} width={32} height={50} rx={6} fill="#F2C230" stroke={TRAIT} strokeWidth={1.8} />
      <Rect x={-11} y={-8} width={22} height={14} rx={2} fill="#1E2A30" />
      <T y={3} t={p.t || '0,0 A'} s={8.5} c="#9FE3A8" b />
    </G>,
  },
  multi: {
    h: 32,
    d: (p) => <G>
      <Rect x={-24} y={-32} width={48} height={64} rx={8} fill="#F2C230" stroke={TRAIT} strokeWidth={1.8} />
      <Rect x={-18} y={-25} width={36} height={16} rx={2} fill="#1E2A30" />
      <T y={-13} t={p.t || '230 V'} s={9} c="#9FE3A8" b />
      <Circle cy={10} r={10} fill="#3E4A54" />
      <Line x1={0} y1={10} x2={6} y2={2} stroke="#FFFFFF" strokeWidth={2} />
    </G>,
  },

  /* --- Renouvelables et sol --- */
  soleil: {
    h: 30,
    d: (p, a) => {
      const n = Math.max(0.2, Math.min(1, Number(p.n ?? 1)));
      return <G opacity={0.4 + n * 0.6}>
        <G rotation={p.on !== 0 ? a.ph * 20 : 0}>{Array.from({ length: 10 }, (_, k) => <Line key={k} x1={0} y1={-30} x2={0} y2={-42} stroke="#F7B32B" strokeWidth={3} strokeLinecap="round" rotation={k * 36} />)}</G>
        <Circle r={24} fill="#FFD04A" stroke="#F7A928" strokeWidth={2} />
      </G>;
    },
  },
  capt: {
    h: 30,
    d: (p) => <G>
      <Polygon points="-60,24 -36,-28 60,-28 36,24" fill="#2D3F55" stroke={TRAIT} strokeWidth={2} />
      {Array.from({ length: 7 }, (_, k) => <Line key={k} x1={-46 + k * 14} y1={20} x2={-24 + k * 14} y2={-24} stroke={chaleur(p.n ?? 0.8)} strokeWidth={4} />)}
    </G>,
  },
  pv: {
    h: 30,
    d: (p, a) => <G>
      <Polygon points="-60,24 -36,-28 60,-28 36,24" fill="#1F3C6E" stroke={TRAIT} strokeWidth={2} />
      {[0, 1, 2].map((k) => <Line key={`h${k}`} x1={-52 + k * 8} y1={6 - k * 17} x2={44 + k * 8} y2={6 - k * 17} stroke="#7FA6D8" strokeWidth={1} />)}
      {Array.from({ length: 5 }, (_, k) => <Line key={k} x1={-40 + k * 20} y1={24} x2={-16 + k * 20} y2={-28} stroke="#7FA6D8" strokeWidth={1} />)}
      {p.on ? <Circle cx={-30 + cyc(a.ph * 0.4) * 60} cy={-2} r={8} fill="#FFFFFF" opacity={0.35} /> : null}
    </G>,
  },
  ond: {
    h: 32,
    d: (p, a) => <G>
      <Rect x={-28} y={-32} width={56} height={64} rx={6} fill="#ECEAE4" stroke={TRAIT} strokeWidth={2} />
      <Line x1={-28} y1={32} x2={28} y2={-32} stroke={GRIS} strokeWidth={1.4} />
      <T x={-12} y={-12} t="=" s={16} c={TRAIT} b />
      <T x={12} y={22} t="~" s={18} c={TRAIT} b />
      {p.on ? <Circle cx={18} cy={-22} r={3} fill={Math.floor(a.t * 2) % 2 ? '#7CE08A' : '#3E9E4E'} /> : null}
    </G>,
  },
  sol: {
    h: 10,
    d: (p) => {
      const w = p.w || 400; const h = p.h || 160;
      const couches = ['#C9B48C', '#B39A70', '#9C8460', '#86704F'];
      return <G>
        {couches.map((c, k) => <Rect key={k} x={-w / 2} y={-h / 2 + (k * h) / 4} width={w} height={h / 4 + 1} fill={c} />)}
        <Rect x={-w / 2} y={-h / 2} width={w} height={6} fill="#6FA35A" />
        <T x={w / 2 - 6} y={h / 2 - 8} t={p.t || ''} s={10} c="#FFFFFF" b ancre="end" />
      </G>;
    },
  },
  sgeo: {
    h: 6,
    d: (p, a) => {
      const h = p.h || 200;
      return <G>
        <Rect x={-12} y={0} width={24} height={h} fill="#8C7A5E" opacity={0.6} />
        <Path d={`M-5 0 V${h - 6} Q0 ${h} 5 ${h - 6} V0`} stroke="#4FAE6A" strokeWidth={4} fill="none" />
        {p.on ? Array.from({ length: 6 }, (_, k) => {
          const q = cyc(a.ph * 0.3 + k / 6);
          const y = q < 0.5 ? q * 2 * h : (1 - q) * 2 * h;
          return <Circle key={k} cx={q < 0.5 ? -5 : 5} cy={y} r={3} fill={q < 0.5 ? '#7FB0DF' : '#F2A15A'} />;
        }) : null}
      </G>;
    },
  },
  chor: {
    h: 10,
    d: (p, a) => {
      const w = p.w || 300;
      const d = [`M${-w / 2} 0`];
      for (let x = -w / 2; x < w / 2; x += 40) d.push(`h20 v16 h20 v-16`);
      return <G>
        <Path d={d.join(' ')} stroke="#4FAE6A" strokeWidth={4} fill="none" strokeDasharray={p.on ? '8 8' : undefined} strokeDashoffset={-cyc(a.ph) * 32} />
      </G>;
    },
  },
  nappe: {
    h: 10,
    d: (p, a) => {
      const w = p.w || 300; const h = p.h || 40;
      const vague = Array.from({ length: 13 }, (_, k) => `${-w / 2 + (k / 12) * w},${-h / 2 + 3 * Math.sin(k + a.t * 2)}`).join(' ');
      return <G>
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#7CC4F2" opacity={0.7} />
        <Polyline pts={vague} c="#3F7FC1" sw={2} />
        {p.on ? [0, 1, 2].map((k) => <Path key={k} d={`M${-w / 2 + cyc(a.ph * 0.2 + k / 3) * w} 0 l-8 -5 v10 z`} fill="#2F6FB0" />) : null}
      </G>;
    },
  },
  puits: {
    h: 8,
    d: (p, a) => {
      const h = p.h || 180;
      return <G>
        <Rect x={-10} y={0} width={20} height={h} fill="#D8D4CC" stroke={TRAIT} strokeWidth={1.6} />
        {p.on ? Array.from({ length: 5 }, (_, k) => <Circle key={k} cx={0} cy={h - cyc(a.ph * 0.4 + k / 5) * h} r={3} fill="#3F7FC1" />) : null}
      </G>;
    },
  },
  eol: {
    h: 10,
    d: (p, a) => <G>
      <Path d="M-4 0 L-2 120 L2 120 L4 0 Z" fill="#E4E1DA" stroke={GRIS} strokeWidth={1} />
      <G rotation={p.on ? a.ph * 120 : 0}>{[0, 1, 2].map((k) => <Path key={k} rotation={k * 120} d="M0 0 L-4 -6 L0 -62 L4 -6 Z" fill="#F4F2EE" stroke={GRIS} strokeWidth={1} />)}</G>
      <Circle r={5} fill={GRIS} />
    </G>,
  },
  nuage: {
    h: 20,
    d: (p) => <G opacity={Number(p.n ?? 1)}>
      <Ellipse cx={0} cy={0} rx={36} ry={16} fill="#E6EAEE" />
      <Circle cx={-14} cy={-10} r={14} fill="#E6EAEE" /><Circle cx={10} cy={-14} r={16} fill="#E6EAEE" />
    </G>,
  },

  /* --- Génériques --- */
  graph: {
    h: 10,
    d: (p) => {
      const w = p.w || 220; const h = p.h || 120;
      const series = [[p.pts, p.c || ORANGE], [p.pts2, BLEU]].filter(([v]) => Array.isArray(v) && v.length > 1);
      const f = p.n === undefined ? 1 : Math.max(0, Math.min(1, Number(p.n)));
      return <G>
        <Rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 30} rx={8} fill="#FFFFFF" stroke={GRIS} strokeWidth={1.2} />
        <Line x1={-w / 2} y1={h / 2} x2={w / 2} y2={h / 2} stroke={TRAIT} strokeWidth={1.6} />
        <Line x1={-w / 2} y1={h / 2} x2={-w / 2} y2={-h / 2} stroke={TRAIT} strokeWidth={1.6} />
        {series.map(([v, c], i) => {
          const pts = polylignePartielle(pointsCourbe(v, w, h), f).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
          return <Polyline key={i} pts={pts} c={c} sw={3} />;
        })}
        {p.m !== undefined && series[0] ? (() => {
          const x = -w / 2 + Math.max(0, Math.min(1, p.m)) * w;
          const y = h / 2 - valeurCourbe(series[0][0], p.m) * h;
          return <G><Line x1={x} y1={h / 2} x2={x} y2={y} stroke={ORANGE} strokeWidth={1.4} strokeDasharray="4 4" /><Circle cx={x} cy={y} r={5} fill={ORANGE} stroke="#FFFFFF" strokeWidth={2} /></G>;
        })() : null}
        <T x={w / 2} y={h / 2 + 16} t={p.xl} s={10} c={DOUX} ancre="end" />
        <T x={-w / 2 + 4} y={-h / 2 + 2} t={p.yl} s={10} c={DOUX} ancre="start" />
      </G>;
    },
  },
  jauge: {
    h: 14,
    d: (p) => {
      const w = p.w || 140; const n = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-w / 2} y={-9} width={w} height={18} rx={9} fill="#EDEAE3" stroke={GRIS} strokeWidth={1} />
        <Rect x={-w / 2 + 2} y={-7} width={(w - 4) * n} height={14} rx={7} fill={p.c || ORANGE} />
        <T x={w / 2 + 6} y={4} t={p.t ?? `${Math.round(n * 100)} %`} s={11} c={ENCRE} b ancre="start" />
      </G>;
    },
  },
  cadran: {
    h: 30,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n) || 0));
      const ang = rad(180 + n * 180);
      return <G>
        <Path d="M-34 0 A34 34 0 0 1 34 0" stroke="#EDEAE3" strokeWidth={10} fill="none" />
        <Path d="M-34 0 A34 34 0 0 1 34 0" stroke={p.c || ORANGE} strokeWidth={10} fill="none" strokeDasharray={`${n * 107} 200`} />
        <Line x1={0} y1={0} x2={28 * Math.cos(ang)} y2={28 * Math.sin(ang)} stroke={ENCRE} strokeWidth={2.4} strokeLinecap="round" />
        <Circle r={3.4} fill={ENCRE} />
        <T y={18} t={p.t} s={12} c={ENCRE} b />
      </G>;
    },
  },
  txt: { h: 6, d: (p) => <T t={p.t} s={p.s || 14} c={p.c || ENCRE} b={p.b !== 0 && p.b !== false} /> },
  boite: {
    h: 20,
    d: (p, a) => {
      const w = p.w || 140; const h = p.h || 44;
      const lignes = String(p.t || '').split('\n');
      return <G>
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={p.on ? melange('#FFFFFF', '#FCE4D3', 0.5 + 0.5 * Math.sin(a.t * 4)) : '#FFFFFF'} stroke={p.c || GRIS} strokeWidth={1.8} />
        {lignes.map((l, k) => <T key={k} y={4 + (k - (lignes.length - 1) / 2) * 15} t={l} s={12} c={ENCRE} b={k === 0} />)}
      </G>;
    },
  },
  fleche: {
    h: 6,
    d: (p, a) => {
      const dx = Number(p.dx ?? 60); const dy = Number(p.dy ?? 0);
      const l = Math.hypot(dx, dy) || 1;
      const ux = dx / l; const uy = dy / l;
      const c = p.c || ORANGE;
      return <G>
        <Line x1={0} y1={0} x2={dx - ux * 10} y2={dy - uy * 10} stroke={c} strokeWidth={4} strokeLinecap="round" strokeDasharray={p.on ? '10 8' : undefined} strokeDashoffset={p.on ? -cyc(a.ph) * 36 : 0} />
        <Polygon points={`${dx},${dy} ${dx - ux * 14 - uy * 8},${dy - uy * 14 + ux * 8} ${dx - ux * 14 + uy * 8},${dy - uy * 14 - ux * 8}`} fill={c} />
        <T x={dx / 2 - uy * 14} y={dy / 2 + ux * 14 + (Math.abs(dx) > Math.abs(dy) ? -18 : 4)} t={p.t} s={11} c={c} b />
      </G>;
    },
  },
  goutte: { h: 10, d: (p, a) => (p.on ? <Gouttes n={Number(p.n || 4)} hauteur={p.h || 40} ph={a.ph} c={COULEUR_LIQUIDE[p.c] || p.c || '#5AA9E6'} dx={0} /> : null) },
  bulles: { h: 10, d: (p, a) => (p.on ? <Bulles n={6} l={p.w || 40} hauteur={p.h || 60} ph={a.ph} c={p.c || '#FFFFFF'} /> : null) },
  part: {
    h: 10,
    d: (p, a) => {
      if (!p.on) return null;
      const w = p.w || 80; const h = p.h || 60; const n = Math.round(Math.max(0, Math.min(1, Number(p.n ?? 0.6))) * 18);
      return <G>{Array.from({ length: n }, (_, k) => {
        const q = cyc(a.ph * 0.25 + (k * 0.61) % 1);
        return <Circle key={k} cx={-w / 2 + ((k * 0.37) % 1) * w + Math.sin(a.t + k) * 4} cy={-h / 2 + q * h} r={2 + (k % 3)} fill={p.c || '#3B332C'} opacity={0.85} />;
      })}</G>;
    },
  },
  onda: { h: 10, d: (p, a) => (p.on === 0 || p.on === false ? null : <Ondes l={p.w || 60} ph={a.ph} c={p.c || '#F2894A'} n={Math.max(2, Math.round((p.w || 60) / 20))} h={p.h || 30} />) },
  eclair: {
    h: 22,
    d: (p, a) => <G opacity={p.on ? 0.5 + 0.5 * Math.abs(Math.sin(a.t * 6)) : 0.25}>
      <Polygon points="4,-24 -12,4 0,4 -6,24 12,-6 0,-6" fill="#F7C531" stroke="#B9881A" strokeWidth={1.6} strokeLinejoin="round" />
    </G>,
  },
  gaz: {
    h: 22,
    d: (p, a) => <G opacity={Math.max(0.15, Number(p.n ?? 0.8))} translateX={p.on ? Math.sin(a.t) * 6 : 0}>
      <Ellipse rx={40} ry={20} fill={p.c || '#B9B3A8'} opacity={0.55} />
      <Circle cx={-18} cy={-8} r={14} fill={p.c || '#B9B3A8'} opacity={0.45} />
      <T y={5} t={p.t || 'CO'} s={14} c={ENCRE} b />
    </G>,
  },
  detect: {
    h: 18,
    d: (p, a) => <G>
      <Circle r={18} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      <Circle r={10} fill="none" stroke={GRIS} strokeWidth={1.2} />
      <Circle cx={8} cy={-8} r={3.6} fill={p.on && Math.floor(a.t * 4) % 2 ? '#E0452F' : '#7CE08A'} />
      <T y={32} t={p.k === 'gaz' ? 'Gaz' : p.k === 'fumee' ? 'Fumée' : 'CO'} s={10} c={DOUX} b />
      {p.on ? <Circle r={24 + cyc(a.t) * 14} fill="none" stroke="#E0452F" strokeWidth={2} opacity={1 - cyc(a.t)} /> : null}
    </G>,
  },
  maison: {
    h: 10,
    d: (p) => {
      const w = p.w || 260; const h = p.h || 170;
      return <G>
        <Rect x={-w / 2} y={-h / 2 + h * 0.3} width={w} height={h * 0.7} fill={melange('#EAF2FA', '#FCE4D3', Number(p.n ?? 0.5))} stroke={TRAIT} strokeWidth={2} />
        <Polygon points={`${-w / 2 - 14},${-h / 2 + h * 0.3} 0,${-h / 2 - 10} ${w / 2 + 14},${-h / 2 + h * 0.3}`} fill="#C8503A" stroke={TRAIT} strokeWidth={2} strokeLinejoin="round" />
      </G>;
    },
  },
  piece: {
    h: 10,
    d: (p) => {
      const w = p.w || 160; const h = p.h || 110;
      return <G>
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill={melange('#EAF2FA', '#FCE4D3', Number(p.n ?? 0.5))} stroke={TRAIT} strokeWidth={2.4} />
        <T y={-h / 2 + 16} t={p.t || ''} s={11} c={DOUX} b />
      </G>;
    },
  },
  mur: {
    h: 10,
    d: (p, a) => {
      const w = p.w || 90; const h = p.h || 160;
      const couches = String(p.k || 'beton').split(',');
      const C = { beton: '#B9B3A8', brique: '#C47A55', iso: '#F4D36B', platre: '#ECE9E2', bois: '#C99A5B', air: '#EAF3F8', pierre: '#9F968A' };
      const l = w / couches.length;
      const n = Number(p.n) || 0;
      return <G>
        {couches.map((c, k) => <Rect key={k} x={-w / 2 + k * l} y={-h / 2} width={l} height={h} fill={C[c] || '#CCCCCC'} stroke={TRAIT} strokeWidth={1} />)}
        {n > 0.05 ? [0, 1, 2].map((k) => {
          const q = cyc(a.ph * 0.5 + k / 3);
          return <Circle key={k} cx={-w / 2 - 20 + q * (w + 40)} cy={-30 + k * 30} r={3 + n * 5} fill={ROUGE} opacity={(1 - q * 0.6) * Math.min(1, n * 1.4)} />;
        }) : null}
      </G>;
    },
  },
  fenetre: {
    h: 30,
    d: (p) => {
      const n = Math.max(0, Math.min(1, Number(p.n) || 0));
      return <G>
        <Rect x={-26} y={-34} width={52} height={68} fill="#DDEFFC" stroke={TRAIT} strokeWidth={3} />
        <Line x1={0} y1={-34} x2={0} y2={34} stroke={TRAIT} strokeWidth={2} />
        {n > 0.05 ? <Polygon points={`26,-34 ${26 + n * 24},${-28} ${26 + n * 24},28 26,34`} fill="#CFE6FA" stroke={TRAIT} strokeWidth={2} /> : null}
      </G>;
    },
  },
  perso: {
    h: 40,
    d: (p) => {
      const n = Number(p.n ?? 0.5);
      const c = n < 0.35 ? '#5A9BE0' : n > 0.65 ? '#E0452F' : '#2E9E5B';
      return <G>
        <Circle cy={-30} r={11} fill={c} />
        <Path d="M-16 20 L-12 -14 Q0 -20 12 -14 L16 20 Z" fill={c} />
        <Rect x={-12} y={18} width={8} height={22} rx={3} fill={c} />
        <Rect x={4} y={18} width={8} height={22} rx={3} fill={c} />
      </G>;
    },
  },
  horl: {
    h: 22,
    d: (p, a) => <G>
      <Circle r={22} fill={BLANC} stroke={TRAIT} strokeWidth={2} />
      {Array.from({ length: 12 }, (_, k) => <Line key={k} x1={17 * Math.cos(k * Math.PI / 6)} y1={17 * Math.sin(k * Math.PI / 6)} x2={20 * Math.cos(k * Math.PI / 6)} y2={20 * Math.sin(k * Math.PI / 6)} stroke={GRIS} strokeWidth={1.4} />)}
      <Line x1={0} y1={0} x2={0} y2={-15} stroke={ENCRE} strokeWidth={2} rotation={p.on ? a.ph * 120 : 0} />
      <Line x1={0} y1={0} x2={9} y2={0} stroke={ENCRE} strokeWidth={2.6} rotation={p.on ? a.ph * 10 : 0} />
    </G>,
  },
  ecran: {
    h: 18,
    d: (p) => {
      const w = p.w || 120;
      return <G>
        <Rect x={-w / 2} y={-18} width={w} height={36} rx={6} fill="#1E2A30" stroke={TRAIT} strokeWidth={2} />
        <T y={5} t={p.t || ''} s={13} c="#9FE3A8" b />
      </G>;
    },
  },
  aimant: {
    h: 22,
    d: (p, a) => <G>
      {p.on ? [0, 1].map((k) => <Path key={k} d={`M-14 -${22 + k * 10} Q0 -${40 + k * 14} 14 -${22 + k * 10}`} stroke="#7E57C2" strokeWidth={1.6} fill="none" opacity={0.4 + 0.4 * Math.sin(a.t * 3 + k)} />) : null}
      <Path d="M-18 -20 V6 A18 18 0 0 0 18 6 V-20 H8 V6 A8 8 0 0 1 -8 6 V-20 Z" fill="#C23B2E" stroke={TRAIT} strokeWidth={1.6} />
      <Rect x={-18} y={-22} width={10} height={8} fill="#D6D1C6" /><Rect x={8} y={-22} width={10} height={8} fill="#D6D1C6" />
    </G>,
  },
  robgaz: {
    h: 22,
    d: (p) => {
      const n = Number(p.n ?? 1) > 0.5;
      return <G>
        <Bowtie l={30} h={20} c1={n ? '#FBE7A1' : '#F5C9C2'} c2={n ? '#FBE7A1' : '#F5C9C2'} />
        <Line x1={0} y1={0} x2={0} y2={-12} stroke={TRAIT} strokeWidth={2} />
        <Rect x={-12} y={-32} width={24} height={20} rx={3} fill={n ? JAUNE : '#D6D1C6'} stroke={TRAIT} strokeWidth={1.6} />
        <Path d="M-6 -27 h12 M-6 -22 h12 M-6 -17 h12" stroke={TRAIT} strokeWidth={1.2} />
      </G>;
    },
  },
  arbre: {
    h: 40,
    d: () => <G>
      <Rect x={-5} y={0} width={10} height={40} fill="#8A5A2B" />
      <Circle cy={-12} r={28} fill="#7FB36A" /><Circle cx={-16} cy={0} r={18} fill="#6FA35A" /><Circle cx={16} cy={-2} r={18} fill="#6FA35A" />
    </G>,
  },
};

/** Polyligne simple à partir d'une chaîne « x,y x,y ». */
function Polyline({ pts, c = ORANGE, sw = 2 }) {
  if (!pts) return null;
  const d = `M${String(pts).trim().split(/\s+/).join(' L')}`;
  return <Path d={d} stroke={c} strokeWidth={sw} fill="none" strokeLinejoin="round" strokeLinecap="round" />;
}

/* ------------------------------------------------------------------ */
/* Liens                                                                */
/* ------------------------------------------------------------------ */

const FLUIDES = {
  tu: { ch: '#D9452F', fr: '#3F7FC1', ti: '#E8963A', ef: '#69B7E8', ecs: '#E2557A', gl: '#4FAE6A', gz: '#E3B51C', fi: '#8A5A2B', bo: '#3B332C', va: '#C9CED3' },
  fl: { hpg: '#E0452F', hpl: '#F29A3A', bpl: '#8EC9F0', bpg: '#3D7FD1' },
  fi: { L: '#8B5A2B', L2: '#1A1A18', L3: '#8E8E8E', N: '#2F6FD6', PE: '#5DA548', cmd: '#F26426', dcp: '#D9302F', dcm: '#1A1A18', bus: '#7E57C2' },
  ga: { neuf: '#5DBB9A', vi: '#A08A6A', so: '#7CB8E8', ex: '#B0A79A', ch: '#E8956B', fr: '#8CC7F0' },
  fu: { fu: '#8F8A84', vp: '#E6EDF3', ai: '#9CC9E8' },
};

export function cheminLien(pts) {
  let d = '';
  for (let i = 0; i + 1 < pts.length; i += 2) d += `${i ? ' L' : 'M'}${pts[i]} ${pts[i + 1]}`;
  return d;
}

export function Lien({ e, ph }) {
  const d = cheminLien(e.pts || []);
  const v = Number(e.v) || 0;
  const off = -ph * 40;
  const fond = FLUIDES[e.type]?.[e.c];
  switch (e.type) {
    case 'tu':
    case 'fl': {
      const w = e.w || (e.type === 'fl' ? 7 : 10);
      const c = fond || (e.type === 'fl' ? FLUIDES.fl.bpg : FLUIDES.tu.ch);
      return <G>
        <Path d={d} stroke={melange(c, '#000000', 0.35)} strokeWidth={w + 4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d={d} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {v ? <Path d={d} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={Math.max(2, w * 0.3)} strokeDasharray="8 14" strokeDashoffset={off} fill="none" /> : null}
      </G>;
    }
    case 'fi': {
      const c = fond || FLUIDES.fi.L;
      return <G>
        <Path d={d} stroke={c} strokeWidth={e.c === 'cmd' || e.c === 'bus' ? 2.4 : 3.4} fill="none" strokeLinejoin="round" strokeDasharray={e.c === 'cmd' ? '6 4' : undefined} />
        {e.c === 'PE' ? <Path d={d} stroke="#F2D22E" strokeWidth={3.4} strokeDasharray="6 6" fill="none" /> : null}
        {v ? <Path d={d} stroke="#FFD54A" strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 16" strokeDashoffset={off} fill="none" /> : null}
      </G>;
    }
    case 'ga': {
      const w = e.w || 24;
      const c = fond || FLUIDES.ga.neuf;
      return <G>
        <Path d={d} stroke="#B9B3A8" strokeWidth={w + 4} fill="none" strokeLinejoin="round" />
        <Path d={d} stroke="#EEEBE5" strokeWidth={w} fill="none" strokeLinejoin="round" />
        <Path d={d} stroke={c} strokeOpacity={0.45} strokeWidth={w * 0.55} fill="none" strokeLinejoin="round" />
        {v ? <Path d={d} stroke={c} strokeWidth={w * 0.3} strokeDasharray="5 20" strokeDashoffset={off} fill="none" strokeLinecap="round" /> : null}
      </G>;
    }
    case 'fu': {
      const w = e.w || 18;
      const c = fond || FLUIDES.fu.fu;
      return <G>
        <Path d={d} stroke="#CFCAC2" strokeWidth={w + 4} fill="none" strokeLinejoin="round" />
        <Path d={d} stroke="#F1EEE8" strokeWidth={w} fill="none" strokeLinejoin="round" />
        {v ? <Path d={d} stroke={c} strokeWidth={w * 0.6} strokeDasharray="0.1 22" strokeLinecap="round" strokeDashoffset={off} fill="none" /> : null}
      </G>;
    }
    default:
      return <Path d={d} stroke={/^#/.test(e.c || '') ? e.c : GRIS} strokeWidth={e.w || 2} strokeDasharray={e.k === 'plein' ? undefined : '6 5'} fill="none" />;
  }
}
