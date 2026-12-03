/**
 * Réglages > Explications : moteur de rendu des scènes composées.
 *
 * Reçoit l'état d'une étape (explications/moteur.js > etatLibre), dessine les
 * liens puis les symboles, puis les repères. Horloge requestAnimationFrame à
 * 30 images/s ; la phase de chaque élément s'intègre selon `on`/`v` (pas de
 * saut quand la vitesse change) et les valeurs `n` glissent d'une étape à
 * l'autre. Aucune dépendance native ajoutée.
 */
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { FONTS } from './styles.js';
import { HAUTEUR, LARGEUR, placerEtiquettes } from './explications/moteur.js';
import { ENCRE, Lien, ORANGE, SYMBOLES, T } from './ExplicationsPrimitives.js';
import { SYMBOLE_P3D } from './ExplicationsPiece3D.js';

function vitesse(e) {
  if (e.lien) return Number(e.v) || 0;
  if (e.on === 0 || e.on === false || e.on === undefined) {
    // Certains symboles s'animent sans « on » (soleil, ondes de chaleur).
    return e.type === 'soleil' || e.type === 'onda' || e.type === 'nappe' ? 1 : 0;
  }
  return e.v === undefined ? 1 : Number(e.v) || 0;
}

/** Durée d'un éclatement complet d'une pièce 3D (secondes). */
const DUREE_ECLATEMENT = 3.6;

function useMoteurLibre(elements, { anime, statique }) {
  const etat = useRef({ t: 0, ph: {}, n: {} });
  const elementsRef = useRef(elements);
  elementsRef.current = elements;
  const animeRef = useRef(anime);
  animeRef.current = anime;
  const [, rendre] = useState(0);

  if (statique) {
    for (const e of elements) if (typeof e.n === 'number') etat.current.n[e.id] = e.n;
  }

  useEffect(() => {
    if (statique) return undefined;
    let id = null;
    let dernier = null;
    let dernierRendu = 0;
    const boucle = (ts) => {
      const s = etat.current;
      const dt = dernier == null ? 0 : Math.min(0.1, (ts - dernier) / 1000);
      dernier = ts;
      let change = false;
      if (animeRef.current && dt > 0) {
        s.t += dt;
        for (const e of elementsRef.current) {
          const v = vitesse(e);
          if (v) { s.ph[e.id] = (s.ph[e.id] || 0) + dt * v; change = true; }
        }
      }
      const lissage = 1 - Math.exp(-dt * 3.4);
      for (const e of elementsRef.current) {
        if (typeof e.n !== 'number') continue;
        const actuel = s.n[e.id];
        if (actuel === undefined) { s.n[e.id] = e.n; change = true; continue; }
        const ecart = e.n - actuel;
        if (e.type === 'p3d') {
          // Vue éclatée : progression régulière et lente, pour suivre chaque pièce qui sort.
          if (ecart !== 0) { const pas = dt / DUREE_ECLATEMENT; s.n[e.id] = Math.abs(ecart) <= pas ? e.n : actuel + Math.sign(ecart) * pas; change = true; }
          continue;
        }
        if (Math.abs(ecart) > Math.max(0.002, Math.abs(e.n) * 0.002)) { s.n[e.id] = actuel + ecart * lissage; change = true; }
        else if (actuel !== e.n) { s.n[e.id] = e.n; change = true; }
      }
      if (change && ts - dernierRendu >= 32) { dernierRendu = ts; rendre((k) => (k + 1) % 1000000); }
      id = requestAnimationFrame(boucle);
    };
    id = requestAnimationFrame(boucle);
    return () => { if (id != null) cancelAnimationFrame(id); };
  }, [statique]);

  return etat.current;
}

function Symbole({ e, s }) {
  const def = e.type === 'p3d' ? SYMBOLE_P3D : SYMBOLES[e.type];
  if (!def || e.hid) return null;
  const p = typeof e.n === 'number' && s.n[e.id] !== undefined ? { ...e, n: s.n[e.id] } : e;
  const a = { t: s.t, ph: s.ph[e.id] || 0, yu: s.yu || 0 };
  const echelle = e.type === 'txt' ? 1 : Number(e.s) || 1;
  const haut = def.h * echelle;
  return <G translateX={e.x} translateY={e.y}>
    {e.a ? <Circle r={haut + 12 + 4 * Math.sin(s.t * 5)} fill="#E0452F" opacity={0.14} /> : null}
    <G rotation={Number(e.r) || 0} scale={echelle}>{def.d(p, a)}</G>
    {e.lbl ? <T y={haut + 16} t={e.lbl} s={11.5} c={ENCRE} b /> : null}
  </G>;
}

function Reperes({ reperes, t }) {
  const places = useMemo(() => placerEtiquettes(reperes), [reperes]);
  const pulse = (t * 1.3) % 1;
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

function SceneLibre({ etat, anime = true, statique = false, sansReperes = false, rotation = 0 }) {
  const s = useMoteurLibre(etat.elements, { anime: anime && !statique, statique });
  s.yu = rotation;
  const liens = etat.elements.filter((e) => e.lien && !e.hid);
  const symboles = etat.elements.filter((e) => !e.lien);
  return <Svg width="100%" height="100%" viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}>
    <Defs>
      <LinearGradient id="fondLibre" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.96" />
        <Stop offset="1" stopColor="#F4F1EA" stopOpacity="0.96" />
      </LinearGradient>
    </Defs>
    <Rect x={0} y={0} width={LARGEUR} height={HAUTEUR} rx={18} fill="url(#fondLibre)" />
    {symboles.filter((e) => e.type === 'sol' || e.type === 'maison' || e.type === 'piece' || e.type === 'tabl' || e.type === 'nappe').map((e) => <Symbole key={e.id} e={e} s={s} />)}
    {liens.map((e) => <Lien key={e.id} e={e} ph={s.ph[e.id] || 0} />)}
    {symboles.filter((e) => !(e.type === 'sol' || e.type === 'maison' || e.type === 'piece' || e.type === 'tabl' || e.type === 'nappe')).map((e) => <Symbole key={e.id} e={e} s={s} />)}
    {sansReperes ? null : <Reperes reperes={etat.reperes} t={s.t} />}
  </Svg>;
}

/** Glisser horizontal : fait tourner les pièces 3D de la scène. */
function useRotationAuDoigt(actif) {
  const [rotation, setRotation] = useState(0);
  const depart = useRef(0);
  const courante = useRef(0);
  courante.current = rotation;
  const repondeur = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => actif && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { depart.current = courante.current; },
    onPanResponderMove: (_, g) => setRotation(depart.current + g.dx * 0.012),
    onPanResponderTerminationRequest: () => true,
  }), [actif]);
  return { rotation, handlers: actif ? repondeur.panHandlers : {} };
}

export function ExplicationsSceneLibre({ etat, anime = true, style }) {
  const a3d = etat.elements.some((e) => e.type === 'p3d');
  const { rotation, handlers } = useRotationAuDoigt(a3d);
  return <View style={[{ width: '100%', aspectRatio: LARGEUR / HAUTEUR }, style]} {...handlers}>
    <SceneLibre etat={etat} anime={anime} rotation={rotation} />
  </View>;
}

export const ExplicationsVignetteLibre = memo(function ExplicationsVignetteLibre({ etat, style }) {
  return <View style={[{ width: '100%', aspectRatio: LARGEUR / HAUTEUR }, style]} pointerEvents="none">
    <SceneLibre etat={etat} statique sansReperes />
  </View>;
});
