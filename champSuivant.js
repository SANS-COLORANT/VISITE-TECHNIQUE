/**
 * Clavier, dans toute l'application (toutes les trames, tous les écrans) :
 *
 * 1. « Suivant » : la touche du clavier d'un champ d'une ligne passe au champ
 *    suivant à l'écran (même ligne à droite, sinon le plus proche en dessous).
 *    Sur le dernier champ, elle ferme le clavier. Avant, la touche affichait
 *    « OK » et ne faisait rien : il fallait fermer le clavier puis viser le
 *    champ suivant, deux gestes de plus par champ (banc terrain 05/12).
 * 2. Champ caché : quand le clavier recouvre le champ en cours de saisie, la
 *    liste qui le contient défile pour le remonter (voir useListScrollMemory).
 *
 * Un champ qui déclare déjà `returnKeyType` ou `onSubmitEditing` (recherche,
 * envoi), un champ multiligne ou non modifiable garde son comportement.
 * Installé une fois au démarrage (App.js), comme `installPremiumAlert`.
 */
import React, { forwardRef, useCallback, useEffect, useRef } from 'react';
import { Keyboard, Platform } from 'react-native';

const champs = new Set();
const abonnes = new Set();

function mesurer(ref) {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node?.measureInWindow) { resolve(null); return; }
    try {
      node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h, ref } : null));
    } catch { resolve(null); }
  });
}

/** Ordre de lecture : même ligne vers la droite, puis les lignes suivantes. */
export function choisirSuivant(moi, autres) {
  const TOL = 10;
  const apres = autres.filter((a) => (Math.abs(a.y - moi.y) <= TOL ? a.x > moi.x + 4 : a.y > moi.y));
  apres.sort((a, b) => {
    const memeA = Math.abs(a.y - moi.y) <= TOL, memeB = Math.abs(b.y - moi.y) <= TOL;
    if (memeA !== memeB) return memeA ? -1 : 1;
    if (Math.abs(a.y - b.y) > TOL) return a.y - b.y;
    return a.x - b.x;
  });
  return apres[0] || null;
}

export async function focaliserSuivant(ref) {
  const moi = await mesurer(ref);
  if (!moi) { Keyboard.dismiss(); return; }
  const autres = (await Promise.all([...champs].filter((r) => r !== ref).map(mesurer))).filter(Boolean);
  const suivant = choisirSuivant(moi, autres);
  if (suivant) suivant.ref.current?.focus?.();
  else Keyboard.dismiss();
}

/** Les listes (useListScrollMemory) s'abonnent pour remonter un champ caché. */
export function surChampCache(fn) {
  abonnes.add(fn);
  return () => abonnes.delete(fn);
}

function signalerSiCache(ref) {
  const verifier = (hautClavier) => {
    mesurer(ref).then((r) => {
      if (!r || !Number.isFinite(hautClavier)) return;
      const depasse = r.y + r.h - (hautClavier - 12);
      if (depasse > 0) for (const fn of abonnes) fn({ x: r.x, y: r.y, w: r.w, h: r.h, depasse });
    });
  };
  const metrics = Keyboard.metrics?.();
  if (metrics?.screenY) { setTimeout(() => verifier(metrics.screenY), 60); return; }
  const sub = Keyboard.addListener('keyboardDidShow', (e) => { sub.remove(); verifier(e?.endCoordinates?.screenY); });
  setTimeout(() => sub.remove(), 1500);
}

export function installerChampSuivant() {
  const RN = require('react-native');
  if (RN.TextInput?.__metraSuivant) return;
  const Original = RN.TextInput;
  const Champ = forwardRef(function ChampSuivant(props, refExterne) {
    const interne = useRef(null);
    const cible = !props.multiline && props.editable !== false;
    const gere = cible && props.returnKeyType == null && props.onSubmitEditing == null;
    useEffect(() => {
      if (!cible) return undefined;
      champs.add(interne);
      return () => { champs.delete(interne); };
    }, [cible]);
    const setRef = useCallback((node) => {
      interne.current = node;
      if (typeof refExterne === 'function') refExterne(node);
      else if (refExterne) refExterne.current = node;
    }, [refExterne]);
    const onFocus = useCallback((e) => {
      props.onFocus?.(e);
      if (Platform.OS === 'android') signalerSiCache(interne);
    }, [props.onFocus]);
    if (!gere) return <Original {...props} ref={setRef} onFocus={cible ? onFocus : props.onFocus} />;
    return <Original {...props} ref={setRef} onFocus={onFocus} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => { focaliserSuivant(interne); }} />;
  });
  // Statics (TextInput.State…) only: never $$typeof / render of forwardRef.
  for (const k of Object.keys(Original)) if (!['$$typeof', 'render', 'displayName', 'propTypes', 'defaultProps'].includes(k)) Champ[k] = Original[k];
  if (Original.State) Champ.State = Original.State;
  Champ.__metraSuivant = true;
  Object.defineProperty(RN, 'TextInput', { configurable: true, enumerable: true, get: () => Champ });
}
