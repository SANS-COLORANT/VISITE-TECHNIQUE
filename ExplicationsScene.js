/**
 * Réglages > Explications : dessin animé d'un réseau de chauffage.
 *
 * Une seule scène paramétrée (explications.js > SCENE_DEFAUT) : générateur,
 * départ, trois radiateurs, retour, accessoires. L'horloge tourne en
 * requestAnimationFrame (30 images/s) ; les niveaux (boues, charge du pot,
 * pression…) glissent vers leur nouvelle valeur à chaque étape, les couleurs
 * (eau, chaleur des radiateurs) passent en fondu. Aucune dépendance native
 * ajoutée : react-native-svg seulement.
 */
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { FONTS } from './styles.js';
import { debitRadiateur, valeurRadiateur } from './explications.js';
import {
  ACCESSOIRES, GENERATEUR, HAUTEUR, LARGEUR, RADIATEUR, RADIATEURS_X, X_FIN_RESEAU, Y_DEPART, Y_RETOUR,
  boucleRadiateur, cheminSvg, longueurs, placerReperes, pointSurChemin,
} from './explicationsGeometrie.js';

const PERIODE = 12; // secondes pour un tour de boucle au débit 1
const NB_PARTICULES = 9;
const ORANGE = '#F26426';
const ENCRE = '#1A1A18';
const ENCRE_DOUCE = '#6B6B66';

export const COULEURS_EAU = Object.freeze({
  claire: '#7CC4F2',
  chargee: '#8C7A5E',
  noire: '#3B332C',
  desembouant: '#5DBB7A',
  neutralisant: '#A68AD8',
  inhibiteur: '#3E9BE0',
});

const DEGRADES = {
  chaud: [[0, '#E0452F'], [1, '#F2894A']],
  tiede: [[0, '#F0A060'], [1, '#F6CDA0']],
  froid_bas: [[0, '#E0452F'], [0.42, '#F2894A'], [0.7, '#A9C9E8'], [1, '#6FA2D6']],
  froid_haut: [[0, '#A9C9E8'], [0.35, '#C4DAEF'], [0.62, '#F2894A'], [1, '#E0452F']],
  froid: [[0, '#A9C9E8'], [1, '#78A9DC']],
};

const NUMERIQUES = ['particules', 'bouesEchangeur', 'corrosion', 'air', 'potCharge', 'vaseEau', 'pression'];
const DISCRETS = ['eau', 'chaleur0', 'chaleur1', 'chaleur2'];

function cibles(scene) {
  const c = {};
  for (const k of NUMERIQUES) c[k] = Number(scene[k]) || 0;
  for (const i of [0, 1, 2]) c[`boues${i}`] = valeurRadiateur(scene.boues, i);
  return c;
}
function discrets(scene) {
  return { eau: scene.eau, chaleur0: scene.radiateurs[0], chaleur1: scene.radiateurs[1], chaleur2: scene.radiateurs[2] };
}

/**
 * Horloge et transitions. Le temps d'animation n'avance qu'en lecture ;
 * les transitions d'étape se terminent même en pause.
 */
function useAnimationScene(scene, { anime, statique }) {
  const etat = useRef(null);
  if (!etat.current) {
    etat.current = {
      temps: 0,
      avances: [0, 0, 0],
      valeurs: cibles(scene),
      fondus: Object.fromEntries(Object.entries(discrets(scene)).map(([k, v]) => [k, { avant: v, apres: v, p: 1 }])),
    };
  }
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const animeRef = useRef(anime);
  animeRef.current = anime;
  const [, rendre] = useState(0);

  // Nouvelle étape : départ des fondus de couleur.
  const signature = JSON.stringify(discrets(scene));
  useEffect(() => {
    const e = etat.current;
    const d = discrets(scene);
    for (const k of DISCRETS) {
      const f = e.fondus[k];
      if (f.apres !== d[k]) e.fondus[k] = { avant: f.p >= 0.5 ? f.apres : f.avant, apres: d[k], p: statique ? 1 : 0 };
    }
    if (statique) { e.valeurs = cibles(scene); rendre((n) => n + 1); }
  }, [signature, statique]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (statique) return undefined;
    let id = null;
    let dernier = null;
    let dernierRendu = 0;
    const boucle = (ts) => {
      const e = etat.current;
      const sc = sceneRef.current;
      const dt = dernier == null ? 0 : Math.min(0.1, (ts - dernier) / 1000);
      dernier = ts;
      let change = false;
      if (animeRef.current && dt > 0) {
        e.temps += dt;
        const signe = sc.sensInverse ? -1 : 1;
        for (const i of [0, 1, 2]) e.avances[i] += (signe * dt * debitRadiateur(sc, i)) / PERIODE;
        change = true;
      }
      const c = cibles(sc);
      const lissage = 1 - Math.exp(-dt * 3.2);
      for (const [k, v] of Object.entries(c)) {
        const actuelle = e.valeurs[k] ?? v;
        if (Math.abs(actuelle - v) > 0.002) { e.valeurs[k] = actuelle + (v - actuelle) * lissage; change = true; }
        else if (actuelle !== v) { e.valeurs[k] = v; change = true; }
      }
      for (const f of Object.values(e.fondus)) {
        if (f.p < 1) { f.p = Math.min(1, f.p + dt / 0.9); change = true; }
      }
      if (change && ts - dernierRendu >= 32) { dernierRendu = ts; rendre((n) => (n + 1) % 1000000); }
      id = requestAnimationFrame(boucle);
    };
    id = requestAnimationFrame(boucle);
    return () => { if (id != null) cancelAnimationFrame(id); };
  }, [statique]);

  return etat.current;
}

/* ------------------------------------------------------------------ */
/* Éléments de dessin                                                   */
/* ------------------------------------------------------------------ */

function Degrades() {
  return <Defs>
    {Object.entries(DEGRADES).map(([nom, stops]) => (
      <LinearGradient key={nom} id={`rad-${nom}`} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([o, c]) => <Stop key={o} offset={o} stopColor={c} />)}
      </LinearGradient>
    ))}
    <LinearGradient id="fond" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
      <Stop offset="1" stopColor="#F4F1EA" stopOpacity="0.95" />
    </LinearGradient>
  </Defs>;
}

const TUYAUX_DEPART = [
  { d: `M${GENERATEUR.sortie} ${GENERATEUR.y} L${GENERATEUR.sortie} ${Y_DEPART} L${RADIATEURS_X[2] + 10} ${Y_DEPART}`, r: null },
  ...RADIATEURS_X.map((x, i) => ({ d: `M${x + 10} ${Y_DEPART} L${x + 10} ${RADIATEUR.y + 14}`, r: i })),
];
const TUYAUX_RETOUR = [
  ...RADIATEURS_X.map((x, i) => ({ d: `M${x + RADIATEUR.l - 10} ${RADIATEUR.y + RADIATEUR.h - 12} L${x + RADIATEUR.l - 10} ${Y_RETOUR}`, r: i })),
  { d: `M${X_FIN_RESEAU} ${Y_RETOUR} L${GENERATEUR.sortie} ${Y_RETOUR} L${GENERATEUR.sortie} ${GENERATEUR.y + GENERATEUR.h}`, r: null },
];

function couleurEau(fondu) {
  return { avant: COULEURS_EAU[fondu.avant] || COULEURS_EAU.claire, apres: COULEURS_EAU[fondu.apres] || COULEURS_EAU.claire, p: fondu.p };
}

function Tuyau({ d, paroi, eau, decalage, depose }) {
  return <G opacity={depose ? 0.35 : 1}>
    <Path d={d} stroke={paroi} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    {eau.p < 1 ? <Path d={d} stroke={eau.avant} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
    <Path d={d} stroke={eau.apres} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={eau.p} />
    <Path d={d} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2.6} strokeDasharray="9 15" strokeDashoffset={decalage} fill="none" />
  </G>;
}

function Reseau({ scene, a }) {
  const eau = couleurEau(a.fondus.eau);
  const avanceMoyenne = (a.avances[0] + a.avances[1] + a.avances[2]) / 3;
  const decalage = (avance) => -((avance * 520) % 24);
  return <G>
    {TUYAUX_RETOUR.map((t) => <Tuyau key={t.d} d={t.d} paroi="#3F78B5" eau={eau} decalage={decalage(t.r == null ? avanceMoyenne : a.avances[t.r])} depose={t.r != null && scene.radiateurDepose === t.r} />)}
    {TUYAUX_DEPART.map((t) => <Tuyau key={t.d} d={t.d} paroi="#C8503A" eau={eau} decalage={decalage(t.r == null ? avanceMoyenne : a.avances[t.r])} depose={t.r != null && scene.radiateurDepose === t.r} />)}
    <Corrosion niveau={a.valeurs.corrosion} />
  </G>;
}

const TACHES = [
  [300, 86], [372, 93], [520, 87], [560, 94], [640, 372], [470, 366], [390, 374], [258, 367],
  [260, 150], [435, 130], [610, 160], [710, 330], [535, 320],
];
function Corrosion({ niveau }) {
  if (niveau < 0.02) return null;
  return <G opacity={Math.min(1, niveau)}>
    {TACHES.map(([x, y], i) => <G key={i}>
      <Circle cx={x} cy={y} r={4.2} fill="#B5541F" opacity={0.85} />
      <Circle cx={x + 3} cy={y + 2} r={2.4} fill="#7A3414" opacity={0.9} />
    </G>)}
  </G>;
}

function Vanne({ x, y, etat }) {
  const couleur = etat === 'ferme' ? '#B91C1C' : etat === 'regle' ? '#B45309' : '#2E7D32';
  return <G>
    <Path d={`M${x - 9} ${y - 7} L${x + 9} ${y + 7} L${x + 9} ${y - 7} L${x - 9} ${y + 7} Z`} fill="#FDFCFA" stroke={couleur} strokeWidth={2.2} strokeLinejoin="round" />
    <Line x1={x} y1={y} x2={x + (etat === 'regle' ? 10 : 0)} y2={y - 14} stroke={couleur} strokeWidth={2.6} strokeLinecap="round" />
    {etat === 'ferme' ? <Circle cx={x} cy={y - 15} r={3.4} fill={couleur} /> : null}
  </G>;
}

function Radiateur({ i, scene, a }) {
  const x = RADIATEURS_X[i];
  const { y, l, h } = RADIATEUR;
  const fondu = a.fondus[`chaleur${i}`];
  const boue = Math.max(0, Math.min(1, a.valeurs[`boues${i}`])) * 46;
  const air = scene.air > 0 || a.valeurs.air > 0.01 ? a.valeurs.air * 40 : 0;
  const depose = scene.radiateurDepose === i;
  const t = a.temps;
  const ailettes = [];
  for (let k = 1; k < 10; k += 1) ailettes.push(<Line key={k} x1={x + k * 12} y1={y + 6} x2={x + k * 12} y2={y + h - 6} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2} />);
  const corps = <G>
    {fondu.p < 1 ? <Rect x={x} y={y} width={l} height={h} rx={7} fill={`url(#rad-${fondu.avant})`} /> : null}
    <Rect x={x} y={y} width={l} height={h} rx={7} fill={`url(#rad-${fondu.apres})`} opacity={fondu.p} />
    {ailettes}
    {air > 0.5 ? <G>
      <Rect x={x + 2} y={y + 2} width={l - 4} height={air} rx={5} fill="#EEF5FC" opacity={0.92} />
      {[0, 1, 2, 3].map((k) => <Circle key={k} cx={x + 18 + k * 26} cy={y + Math.max(5, air - 6 - 3 * Math.sin(t * 3 + k))} r={3} fill="#FFFFFF" stroke="#9CC3E8" strokeWidth={1} />)}
    </G> : null}
    {boue > 0.5 ? <Path
      d={`M${x + 2} ${y + h - boue} Q${x + l * 0.25} ${y + h - boue - 4} ${x + l * 0.5} ${y + h - boue} T${x + l - 2} ${y + h - boue} L${x + l - 2} ${y + h - 3} Q${x + l - 2} ${y + h - 1} ${x + l - 6} ${y + h - 1} L${x + 6} ${y + h - 1} Q${x + 2} ${y + h - 1} ${x + 2} ${y + h - 3} Z`}
      fill="#3A2F27" opacity={0.92}
    /> : null}
    <Rect x={x} y={y} width={l} height={h} rx={7} fill="none" stroke="#8E8A82" strokeWidth={1.6} />
    <Rect x={x + l - 9} y={y - 7} width={7} height={8} rx={1.5} fill="#8E8A82" />
    {scene.purge ? <G>
      {[0, 1, 2].map((k) => {
        const p = (t * 1.4 + k / 3) % 1;
        return <Circle key={k} cx={x + l - 5 + p * 14} cy={y - 10 - p * 18} r={2.6 + p * 2} fill="#DDEBF7" opacity={1 - p} />;
      })}
    </G> : null}
  </G>;
  if (!depose) return corps;
  return <G>
    <Rect x={x} y={y} width={l} height={h} rx={7} fill="none" stroke="#A3A39D" strokeWidth={1.4} strokeDasharray="6 6" />
    <Rect x={x + 5} y={y + 10} width={10} height={6} fill="#55524C" />
    <Rect x={x + l - 15} y={y + h - 14} width={10} height={6} fill="#55524C" />
    <G translateX={18} translateY={-30} rotation={-5} originX={x + l / 2} originY={y + h / 2}>
      {corps}
      {scene.rincage === i ? <Rincage x={x} y={y} t={t} /> : null}
    </G>
  </G>;
}

function Rincage({ x, y, t }) {
  const { l, h } = RADIATEUR;
  return <G>
    <Path d={`M${x - 46} ${y - 40} C${x - 20} ${y - 40} ${x - 8} ${y - 20} ${x + 6} ${y + 12}`} stroke="#2F6FB0" strokeWidth={6} fill="none" strokeLinecap="round" />
    {[0, 1, 2, 3, 4].map((k) => {
      const p = (t * 1.6 + k / 5) % 1;
      return <Circle key={`j${k}`} cx={x + 10 + p * (l - 30)} cy={y + 16 + p * (h - 40)} r={3} fill="#BFE3FA" opacity={1 - p * 0.6} />;
    })}
    {[0, 1, 2].map((k) => {
      const p = (t * 1.3 + k / 3) % 1;
      return <Circle key={`e${k}`} cx={x + l - 8} cy={y + h + 4 + p * 26} r={3.2} fill="#3B332C" opacity={1 - p} />;
    })}
  </G>;
}

function Particules({ scene, a, boucles }) {
  const points = [];
  const densite = a.valeurs.particules;
  const n = Math.round(densite * NB_PARTICULES);
  boucles.forEach(({ points: boucle, cumul }, i) => {
    if (scene.radiateurDepose === i) return;
    for (let j = 0; j < NB_PARTICULES; j += 1) {
      const phase = j / NB_PARTICULES + i * 0.047;
      const s = ((phase + a.avances[i]) % 1 + 1) % 1;
      const p = pointSurChemin(boucle, s, cumul);
      if (j < n) {
        points.push(<Circle key={`p${i}-${j}`} cx={p.x} cy={p.y} r={j % 3 === 0 ? 3.2 : 3.8} fill={j % 3 === 0 ? '#9A3F1C' : '#231E1A'} />);
      }
      if (scene.oxygene && j % 3 === 1) {
        const q = pointSurChemin(boucle, (s + 0.06) % 1, cumul);
        points.push(<Circle key={`o${i}-${j}`} cx={q.x} cy={q.y - 1} r={4.2} fill="#FFFFFF" stroke="#4B9BE0" strokeWidth={1.3} />);
      }
    }
  });
  return <G>{points}</G>;
}

function Generateur({ scene, a }) {
  const { x, y, l, h } = GENERATEUR;
  const t = a.temps;
  const ech = a.valeurs.bouesEchangeur;
  const pac = scene.generateur === 'pac';
  const debitMoyen = [0, 1, 2].reduce((m, i) => m + debitRadiateur(scene, i), 0) / 3;
  const serpentin = `M${x + 20} ${y + 150} L${x + 100} ${y + 150} L${x + 100} ${y + 168} L${x + 20} ${y + 168} L${x + 20} ${y + 186} L${x + 100} ${y + 186} L${x + 100} ${y + 204}`;
  const plaques = [0, 1, 2, 3, 4, 5, 6].map((k) => `M${x + 24 + k * 12} ${y + 146} L${x + 24 + k * 12} ${y + 208}`).join(' ');
  return <G>
    <Rect x={x} y={y} width={l} height={h} rx={14} fill="#FDFCFA" stroke="#CFC8BC" strokeWidth={2} />
    <SvgText x={x + l / 2} y={y + h - 12} fontSize={12} fontFamily={FONTS.bodySemi} fill={ENCRE_DOUCE} textAnchor="middle">{pac ? 'Pompe à chaleur' : 'Chaudière'}</SvgText>
    {pac ? <G>
      <Circle cx={x + 64} cy={y + 76} r={30} fill="#EEF2F4" stroke="#9AA5AB" strokeWidth={2} />
      <G rotation={(t * 220 * Math.max(0.3, debitMoyen / 2)) % 360} originX={x + 64} originY={y + 76}>
        {[0, 1, 2].map((k) => <Path key={k} d={`M${x + 64} ${y + 76} Q${x + 80} ${y + 56} ${x + 66} ${y + 48} Z`} fill="#7C8A92" rotation={k * 120} originX={x + 64} originY={y + 76} />)}
      </G>
      <Circle cx={x + 64} cy={y + 76} r={4} fill="#55606A" />
    </G> : <G>
      <Rect x={x + 34} y={y + 50} width={60} height={64} rx={10} fill="#FFF3E8" stroke="#F4C9A6" strokeWidth={1.4} />
      <G>
        <Path d={`M${x + 64} ${y + 58 - 3 * Math.sin(t * 9)} C${x + 80} ${y + 76} ${x + 82} ${y + 92} ${x + 64} ${y + 106} C${x + 46} ${y + 92} ${x + 48} ${y + 76} ${x + 64} ${y + 58 - 3 * Math.sin(t * 9)} Z`} fill={ORANGE} />
        <Path d={`M${x + 64} ${y + 78 - 2 * Math.sin(t * 11)} C${x + 72} ${y + 88} ${x + 72} ${y + 96} ${x + 64} ${y + 104} C${x + 56} ${y + 96} ${x + 56} ${y + 88} ${x + 64} ${y + 78 - 2 * Math.sin(t * 11)} Z`} fill="#FFD27A" />
      </G>
    </G>}
    {pac
      ? <G>
        <Path d={plaques} stroke="#B8B2A7" strokeWidth={6} />
        {ech > 0.02 ? <Path d={plaques} stroke="#3A2F27" strokeWidth={6} opacity={Math.min(1, ech * 1.1)} strokeDasharray={`${8 + ech * 50} 60`} /> : null}
      </G>
      : <G>
        <Path d={serpentin} stroke="#B8B2A7" strokeWidth={7} fill="none" strokeLinejoin="round" />
        {ech > 0.02 ? <Path d={serpentin} stroke="#3A2F27" strokeWidth={2 + ech * 6} fill="none" strokeLinejoin="round" opacity={0.35 + ech * 0.6} /> : null}
      </G>}
    <Manometre pression={a.valeurs.pression} />
    {scene.alerte ? <G opacity={0.55 + 0.45 * Math.abs(Math.sin(t * 3))}>
      <Rect x={x + 6} y={y - 34} width={l - 12} height={24} rx={12} fill="#B91C1C" />
      <SvgText x={x + l / 2} y={y - 18} fontSize={12} fontFamily={FONTS.bodyBold} fill="#FFFFFF" textAnchor="middle">{scene.alerte}</SvgText>
    </G> : null}
  </G>;
}

function Manometre({ pression }) {
  const { x, y } = ACCESSOIRES.manometre;
  const angle = -120 + (Math.max(0, Math.min(4, pression)) / 4) * 240;
  const rad = (angle - 90) * (Math.PI / 180);
  return <G>
    <Circle cx={x} cy={y} r={17} fill="#FFFFFF" stroke="#8E8A82" strokeWidth={2} />
    <Path d={`M${x + 12.1} ${y - 7} A14 14 0 0 1 ${x + 12.1} ${y + 7}`} stroke="#E0452F" strokeWidth={3} fill="none" />
    <Line x1={x} y1={y} x2={x + 13 * Math.cos(rad)} y2={y + 13 * Math.sin(rad)} stroke={ENCRE} strokeWidth={2.2} strokeLinecap="round" />
    <Circle cx={x} cy={y} r={2.4} fill={ENCRE} />
    <SvgText x={x} y={y + 31} fontSize={11} fontFamily={FONTS.bodyBold} fill={ENCRE_DOUCE} textAnchor="middle">{`${pression.toFixed(1).replace('.', ',')} bar`}</SvgText>
  </G>;
}

function Circulateur({ scene, a }) {
  const { x, y } = ACCESSOIRES.circulateur;
  const debit = Math.max(...[0, 1, 2].map((i) => debitRadiateur(scene, i)));
  return <G>
    <Circle cx={x} cy={y} r={15} fill="#2E3A44" />
    <G rotation={(a.temps * 160 * debit * (scene.sensInverse ? -1 : 1)) % 360} originX={x} originY={y}>
      {[0, 1, 2, 3].map((k) => <Line key={k} x1={x} y1={y} x2={x + 10 * Math.cos(k * Math.PI / 2)} y2={y + 10 * Math.sin(k * Math.PI / 2)} stroke="#D8DEE3" strokeWidth={2.6} strokeLinecap="round" />)}
    </G>
    <Circle cx={x} cy={y} r={3} fill="#D8DEE3" />
  </G>;
}

function Separateur({ a }) {
  const { x, y } = ACCESSOIRES.separateur;
  return <G>
    <Rect x={x - 11} y={y - 44} width={22} height={44} rx={8} fill="#E6EEF5" stroke="#7E98AF" strokeWidth={1.8} />
    <Rect x={x - 3} y={y - 54} width={6} height={10} rx={2} fill="#7E98AF" />
    {[0, 1, 2].map((k) => {
      const p = (a.temps * 0.9 + k / 3) % 1;
      return <Circle key={k} cx={x - 4 + k * 4} cy={y - 6 - p * 32} r={2.2} fill="#FFFFFF" stroke="#7E98AF" strokeWidth={0.8} opacity={1 - p * 0.7} />;
    })}
  </G>;
}

function Soupape({ actif, a }) {
  const { x, y } = ACCESSOIRES.soupape;
  return <G>
    <Path d={`M${x} ${y} L${x} ${y - 10} L${x - 26} ${y - 10} L${x - 26} ${y + 4}`} stroke="#8E8A82" strokeWidth={5} fill="none" strokeLinejoin="round" />
    <Rect x={x - 6} y={y - 18} width={12} height={10} rx={2} fill="#B91C1C" />
    {actif ? [0, 1, 2].map((k) => {
      const p = (a.temps * 1.5 + k / 3) % 1;
      return <Circle key={k} cx={x - 26} cy={y + 8 + p * 40} r={3} fill="#5AA9E6" opacity={1 - p} />;
    }) : null}
  </G>;
}

function Appoint({ scene, a }) {
  const { x } = ACCESSOIRES.appoint;
  return <G>
    <Path d={`M${x} ${Y_RETOUR} L${x} 440`} stroke="#8E8A82" strokeWidth={6} />
    <Rect x={x - 9} y={426} width={18} height={10} rx={2} fill={scene.appoint ? '#2F6FB0' : '#8E8A82'} />
    <SvgText x={x} y={454} fontSize={10.5} fontFamily={FONTS.bodySemi} fill={ENCRE_DOUCE} textAnchor="middle">Eau de ville</SvgText>
    {scene.appoint || scene.oxygene ? [0, 1, 2, 3].map((k) => {
      const p = (a.temps * 0.8 + k / 4) % 1;
      return <G key={k} opacity={1 - p}>
        <Circle cx={x + 3 * Math.sin(k + a.temps * 4)} cy={420 - p * 44} r={4.4} fill="#FFFFFF" stroke="#4B9BE0" strokeWidth={1.3} />
        {k % 2 === 0 ? <SvgText x={x + 10} y={424 - p * 44} fontSize={10} fontFamily={FONTS.bodyBold} fill="#2F6FB0">O₂</SvgText> : null}
      </G>;
    }) : null}
  </G>;
}

function Vase({ scene, a }) {
  const { x } = ACCESSOIRES.vase;
  const haut = 386;
  const bas = 444;
  const eau = couleurEau(a.fondus.eau);
  const niveau = haut + Math.max(0.05, Math.min(1, a.valeurs.vaseEau)) * (bas - haut);
  const degonfle = scene.vase === 'degonfle';
  return <G>
    <Line x1={x} y1={Y_RETOUR} x2={x} y2={haut} stroke="#8E8A82" strokeWidth={6} />
    <Rect x={x - 22} y={haut} width={44} height={bas - haut} rx={20} fill={degonfle ? '#F3E3DE' : '#ECE9E2'} stroke={degonfle ? '#B91C1C' : '#8E8A82'} strokeWidth={1.8} />
    <Rect x={x - 20} y={haut + 2} width={40} height={Math.max(0, niveau - haut - 2)} rx={16} fill={eau.apres} opacity={0.85} />
    <Path d={`M${x - 20} ${niveau} Q${x} ${niveau + 7} ${x + 20} ${niveau}`} stroke="#55524C" strokeWidth={2} fill="none" />
    {bas - niveau > 12 ? <SvgText x={x} y={Math.min(bas - 6, niveau + (bas - niveau) / 2 + 6)} fontSize={11} fontFamily={FONTS.bodyBold} fill={ENCRE_DOUCE} textAnchor="middle">N₂</SvgText> : null}
  </G>;
}

function Pot({ scene, a }) {
  const { x } = ACCESSOIRES.pot;
  const haut = 382;
  const bas = 442;
  const charge = Math.max(0, Math.min(1, a.valeurs.potCharge));
  const eau = couleurEau(a.fondus.eau);
  const magnetique = scene.pot === 'magnetique';
  const grains = [];
  const n = Math.round(charge * 16);
  for (let k = 0; k < n; k += 1) {
    const cote = k % 2 ? 1 : -1;
    grains.push(<Circle key={k} cx={x + cote * (5 + (k % 3))} cy={bas - 12 - Math.floor(k / 2) * 5} r={2.6} fill="#231E1A" />);
  }
  return <G>
    <Line x1={x - 8} y1={Y_RETOUR} x2={x - 8} y2={haut} stroke="#8E8A82" strokeWidth={5} />
    <Line x1={x + 8} y1={Y_RETOUR} x2={x + 8} y2={haut} stroke="#8E8A82" strokeWidth={5} />
    <Rect x={x - 19} y={haut} width={38} height={bas - haut} rx={9} fill={eau.apres} opacity={0.35} stroke="#55524C" strokeWidth={2} />
    {!magnetique && charge > 0.01 ? <Rect x={x - 17} y={bas - 2 - charge * 26} width={34} height={charge * 26} rx={6} fill="#3A2F27" /> : null}
    {magnetique ? <G>
      <Rect x={x - 4} y={haut + 4} width={8} height={bas - haut - 14} rx={3} fill={scene.potPurge ? '#D6D1C6' : '#C23B2E'} />
      {scene.potPurge ? null : grains}
    </G> : null}
    <Rect x={x - 5} y={bas} width={10} height={7} rx={2} fill={scene.potPurge ? ORANGE : '#55524C'} />
    {scene.potPurge ? <G>
      {[0, 1, 2, 3].map((k) => {
        const p = (a.temps * 1.6 + k / 4) % 1;
        return <Circle key={k} cx={x + 2 + p * 18} cy={bas + 8 + p * 4} r={2.8} fill="#231E1A" opacity={1 - p * 0.5} />;
      })}
      <Path d={`M${x + 16} 446 L${x + 44} 446 L${x + 40} 459 L${x + 20} 459 Z`} fill="#D6D1C6" stroke="#8E8A82" strokeWidth={1.4} />
      <Rect x={x + 21} y={452} width={18} height={6} fill="#3A2F27" />
    </G> : null}
    <SvgText x={x - 26} y={bas + 2} fontSize={10.5} fontFamily={FONTS.bodySemi} fill={ENCRE_DOUCE} textAnchor="end">{magnetique ? 'Magnétique' : 'Pot à boues'}</SvgText>
  </G>;
}

function Pompe({ scene, a }) {
  const { x, y, l, h } = ACCESSOIRES.pompe;
  const eau = couleurEau(a.fondus.eau);
  return <G>
    <Path d={`M${x + 30} ${y} C${x + 30} ${y - 14} ${x + 30} ${Y_RETOUR + 14} ${x + 30} ${Y_RETOUR + 6}`} stroke="#2F6FB0" strokeWidth={5} fill="none" />
    <Path d={`M${x + l - 26} ${y} C${x + l - 26} ${y - 14} ${x + l - 26} ${Y_RETOUR + 14} ${x + l - 26} ${Y_RETOUR + 6}`} stroke="#2F6FB0" strokeWidth={5} fill="none" />
    <Rect x={x} y={y} width={l} height={h} rx={12} fill="#FDFCFA" stroke={eau.apres} strokeWidth={2.4} />
    <Circle cx={x + 25} cy={y + h / 2} r={14} fill={eau.apres} opacity={0.3} />
    <G rotation={(a.temps * 520 * (scene.sensInverse ? -1 : 1)) % 360} originX={x + 25} originY={y + h / 2}>
      {[0, 1, 2].map((k) => <Line key={k} x1={x + 25} y1={y + h / 2} x2={x + 25 + 11 * Math.cos(k * 2.094)} y2={y + h / 2 + 11 * Math.sin(k * 2.094)} stroke={ENCRE} strokeWidth={2.4} strokeLinecap="round" />)}
    </G>
    <SvgText x={x + 46} y={y + 21} fontSize={11} fontFamily={FONTS.bodyBold} fill={ENCRE}>Pompe de</SvgText>
    <SvgText x={x + 46} y={y + 36} fontSize={11} fontFamily={FONTS.bodyBold} fill={ENCRE}>désembouage</SvgText>
  </G>;
}

function Bruit({ a }) {
  const t = a.temps;
  const ondes = [];
  for (let k = 0; k < 3; k += 1) {
    const p = (t * 1.2 + k / 3) % 1;
    const r = 10 + p * 26;
    ondes.push(<Path key={k} d={`M${GENERATEUR.x + GENERATEUR.l + 6 + r * 0.3} ${235 - r} A${r} ${r} 0 0 1 ${GENERATEUR.x + GENERATEUR.l + 6 + r * 0.3} ${235 + r}`} stroke={ORANGE} strokeWidth={2.4} fill="none" opacity={1 - p} />);
  }
  return <G>{ondes}</G>;
}

function Reperes({ scene, a }) {
  const places = useMemo(() => placerReperes(scene.reperes), [scene.reperes]);
  const pulse = (a.temps * 1.3) % 1;
  return <G>
    {places.map((p) => {
      const bx = Math.max(p.boite.x + 10, Math.min(p.boite.x + p.boite.l - 10, p.ax));
      const by = p.dessous ? p.boite.y : p.boite.y + p.boite.h;
      return <G key={`${p.ancre}-${p.texte}`}>
        <Line x1={p.ax} y1={p.ay} x2={bx} y2={by} stroke={ORANGE} strokeWidth={1.8} />
        <Circle cx={p.ax} cy={p.ay} r={6 + pulse * 10} fill="none" stroke={ORANGE} strokeWidth={2} opacity={1 - pulse} />
        <Circle cx={p.ax} cy={p.ay} r={5} fill={ORANGE} stroke="#FFFFFF" strokeWidth={2} />
        <Rect x={p.boite.x} y={p.boite.y} width={p.boite.l} height={p.boite.h} rx={9} fill="#FFFFFF" stroke={ORANGE} strokeWidth={1.6} />
        <SvgText x={p.boite.x + p.boite.l / 2} y={p.boite.y + 17.5} fontSize={13} fontFamily={FONTS.bodySemi} fill={ENCRE} textAnchor="middle">{p.texte}</SvgText>
      </G>;
    })}
  </G>;
}

/* ------------------------------------------------------------------ */

function SceneInterne({ scene, anime = true, statique = false, sansReperes = false }) {
  const a = useAnimationScene(scene, { anime: anime && !statique, statique });
  const boucles = useMemo(() => [0, 1, 2].map((i) => {
    const points = boucleRadiateur(i);
    return { points, cumul: longueurs(points) };
  }), []);
  return <Svg width="100%" height="100%" viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}>
    <Degrades />
    <Rect x={0} y={0} width={LARGEUR} height={HAUTEUR} rx={18} fill="url(#fond)" />
    <Reseau scene={scene} a={a} />
    {RADIATEURS_X.map((x, i) => <Vanne key={i} x={x + 10} y={138} etat={scene.vannes[i]} />)}
    {[0, 1, 2].map((i) => <Radiateur key={i} i={i} scene={scene} a={a} />)}
    <Particules scene={scene} a={a} boucles={boucles} />
    <Generateur scene={scene} a={a} />
    <Circulateur scene={scene} a={a} />
    {scene.separateurAir ? <Separateur a={a} /> : null}
    <Soupape actif={scene.soupape} a={a} />
    <Appoint scene={scene} a={a} />
    <Vase scene={scene} a={a} />
    {scene.pot ? <Pot scene={scene} a={a} /> : null}
    {scene.pompeDesembouage ? <Pompe scene={scene} a={a} /> : null}
    {scene.bruit ? <Bruit a={a} /> : null}
    {sansReperes ? null : <Reperes scene={scene} a={a} />}
  </Svg>;
}

/** Scène animée, au format 800 × 460, qui occupe la largeur disponible. */
export function ExplicationsScene({ scene, anime = true, style }) {
  return <View style={[{ width: '100%', aspectRatio: LARGEUR / HAUTEUR }, style]}>
    <SceneInterne scene={scene} anime={anime} />
  </View>;
}

/** Vignette fixe d'une fiche (liste), sans animation ni repères. */
export const ExplicationsVignette = memo(function ExplicationsVignette({ scene, style }) {
  return <View style={[{ width: '100%', aspectRatio: LARGEUR / HAUTEUR }, style]} pointerEvents="none">
    <SceneInterne scene={scene} statique sansReperes />
  </View>;
});
