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
 * Seuls comptent les champs visibles à l'écran et du même calque : une feuille
 * (Modal) est un calque à part, les champs de l'écran qu'elle recouvre ne sont
 * jamais visés, ni les onglets voisins du pager placés hors écran.
 *
 * Un champ qui déclare sa touche (`returnKeyType` : recherche, envoi, démarrer,
 * terminé), un champ multiligne ou non modifiable garde son comportement. Un
 * champ qui enregistre sur la touche (`onSubmitEditing` sans `returnKeyType` :
 * mesure, index, valeur libre) enregistre puis passe au suivant : la touche
 * « OK » des températures fermait le clavier à chaque mesure (banc 05/12).
 * Installé une fois au démarrage (App.js), comme `installPremiumAlert`.
 */
import React, { createContext, forwardRef, useCallback, useContext, useEffect, useRef } from 'react';
import { Dimensions, Keyboard, Platform, StatusBar } from 'react-native';

// Haut du clavier dans le repère de `measureInWindow` : sur Android, `screenY`
// part du haut de l'écran, les mesures du bas de la barre d'état (30 dp d'écart).
const hautClavierFenetre = (screenY) => (Number.isFinite(screenY) && Platform.OS === 'android' ? screenY - (StatusBar.currentHeight || 0) : screenY);

const champs = new Map(); // ref -> calque
const abonnes = new Set(); // { fn, calque }
const CalqueContext = createContext('ecran');
let prochainCalque = 1;

/** Calque courant (écran ou feuille) : les listes s'en servent pour ne réagir qu'à leurs champs. */
export function useCalqueChamp() { return useContext(CalqueContext); }

function mesurer(ref) {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node?.measureInWindow) { resolve(null); return; }
    try {
      node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h, ref } : null));
    } catch { resolve(null); }
  });
}

/** Visible : au moins en partie dans la fenêtre (les onglets voisins du pager sont hors écran). */
export function estVisible(r, largeur, hauteur) {
  return !!r && r.x + r.w > 4 && r.x < largeur - 4 && r.y + r.h > 0 && r.y < hauteur;
}

/** Sous le bas de la fenêtre, sur la même page du pager (rendu mais hors écran). */
export function estSousEcran(r, largeur, hauteur) {
  return !!r && r.x + r.w > 4 && r.x < largeur - 4 && r.y >= hauteur;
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
  const calque = champs.get(ref);
  const { width, height } = Dimensions.get('window');
  const candidats = [...champs].filter(([r, c]) => r !== ref && c === calque).map(([r]) => r);
  const mesures = (await Promise.all(candidats.map(mesurer))).filter(Boolean);
  const suivant = choisirSuivant(moi, mesures.filter((r) => estVisible(r, width, height)));
  if (suivant) { suivant.ref.current?.focus?.(); return; }
  // Next field below the bottom of the screen (pH, then the temperatures of
  // the same card): the list scrolls it above the keyboard, then it gets
  // the focus. The keyboard used to close there: 4 gestures to reach the
  // field again (banc terrain 05/12). Every list of the app, every trame.
  const dessous = choisirSuivant(moi, mesures.filter((r) => estSousEcran(r, width, height)));
  if (!dessous) { Keyboard.dismiss(); return; }
  const hautClavier = hautClavierFenetre(Keyboard.metrics?.()?.screenY) || height * 0.55;
  const depasse = dessous.y + dessous.h - (hautClavier - 12);
  for (const { fn, calque: c } of abonnes) if (c == null || c === calque) fn({ x: dessous.x, y: dessous.y, w: dessous.w, h: dessous.h, depasse, dessous: true });
  setTimeout(() => dessous.ref.current?.focus?.(), 180);
}

/** Les listes (useListScrollMemory) s'abonnent pour remonter un champ caché de leur calque. */
export function surChampCache(fn, calque = null) {
  const abonne = { fn, calque };
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

function signalerSiCache(ref) {
  const calque = champs.get(ref);
  const verifier = (hautClavier) => {
    mesurer(ref).then((r) => {
      if (!r || !Number.isFinite(hautClavier)) return;
      const depasse = r.y + r.h - (hautClavier - 12);
      if (depasse <= 0) return;
      for (const { fn, calque: c } of abonnes) if (c == null || c === calque) fn({ x: r.x, y: r.y, w: r.w, h: r.h, depasse });
    });
  };
  const metrics = Keyboard.metrics?.();
  if (metrics?.screenY) { setTimeout(() => verifier(hautClavierFenetre(metrics.screenY)), 60); return; }
  const sub = Keyboard.addListener('keyboardDidShow', (e) => { sub.remove(); verifier(hautClavierFenetre(e?.endCoordinates?.screenY)); });
  setTimeout(() => sub.remove(), 1500);
}

function copierStatiques(cible, source) {
  for (const k of Object.keys(source)) if (!['$$typeof', 'render', 'displayName', 'propTypes', 'defaultProps'].includes(k)) cible[k] = source[k];
}

export function installerChampSuivant() {
  const RN = require('react-native');
  if (RN.TextInput?.__metraSuivant) return;
  const Original = RN.TextInput;
  const Champ = forwardRef(function ChampSuivant(props, refExterne) {
    const interne = useRef(null);
    const calque = useContext(CalqueContext);
    const cible = !props.multiline && props.editable !== false;
    const gere = cible && props.returnKeyType == null;
    useEffect(() => {
      if (!cible) return undefined;
      champs.set(interne, calque);
      return () => { champs.delete(interne); };
    }, [cible, calque]);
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
    return <Original {...props} ref={setRef} onFocus={onFocus} returnKeyType="next" submitBehavior="submit" onSubmitEditing={(e) => { props.onSubmitEditing?.(e); focaliserSuivant(interne); }} />;
  });
  // Statics (TextInput.State…) only: never $$typeof / render of forwardRef.
  copierStatiques(Champ, Original);
  if (Original.State) Champ.State = Original.State;
  Champ.__metraSuivant = true;
  Object.defineProperty(RN, 'TextInput', { configurable: true, enumerable: true, get: () => Champ });

  // Android Back closes the keyboard inside the keyboard itself: the field
  // kept the focus, its onBlur never ran and a value saved on blur was lost
  // (T° de stockage typed, keyboard closed: control left empty, banc 05/12).
  // Closing the keyboard now ends the input everywhere in the app.
  Keyboard.addListener('keyboardDidHide', () => {
    try { Original.State?.currentlyFocusedInput?.()?.blur?.(); } catch { /* nothing focused */ }
  });

  // Every Modal is its own layer: « Suivant » and the keyboard lift stay in
  // the sheet, never on the screen below it. Android Back with the keyboard
  // open hides the keyboard only, in every sheet of the app: it used to close
  // the whole form (equipment sheet, banc terrain 05/12).
  const ModalOriginal = RN.Modal;
  const Feuille = forwardRef(function FeuilleCalque({ children, onRequestClose, ...props }, ref) {
    const id = useRef(null);
    if (id.current == null) { id.current = `feuille-${prochainCalque}`; prochainCalque += 1; }
    const fermer = onRequestClose ? (...args) => {
      if (Keyboard.isVisible?.()) { Keyboard.dismiss(); return; }
      onRequestClose(...args);
    } : onRequestClose;
    return <ModalOriginal {...props} onRequestClose={fermer} ref={ref}><CalqueContext.Provider value={id.current}>{children}</CalqueContext.Provider></ModalOriginal>;
  });
  copierStatiques(Feuille, ModalOriginal);
  Object.defineProperty(RN, 'Modal', { configurable: true, enumerable: true, get: () => Feuille });
}
