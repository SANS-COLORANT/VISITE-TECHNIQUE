/**
 * Clavier sur Android 15+ (bord à bord, targetSdk 35+) : `adjustResize` ne
 * redimensionne plus la fenêtre, le clavier recouvre alors le champ en cours de
 * saisie. Ces outils mesurent le recouvrement réel (bas de la vue − haut du
 * clavier) et le compensent par une marge basse. Si le système redimensionne
 * déjà la fenêtre (Android plus ancien), le recouvrement mesuré vaut 0 : aucune
 * double compensation.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from './styles.js';

export function keyboardOverlap(viewBottom, keyboardTop) {
  const bottom = Number(viewBottom);
  const top = Number(keyboardTop);
  if (!Number.isFinite(bottom) || !Number.isFinite(top)) return 0;
  return Math.max(0, Math.round(bottom - top));
}

// Marge basse à appliquer à la vue `ref` pour rester au-dessus du clavier.
export function useKeyboardOverlap(ref, enabled = true) {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android' || !enabled) { setOverlap(0); return undefined; }
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      const keyboardTop = event?.endCoordinates?.screenY;
      const node = ref.current;
      if (!node?.measureInWindow) return;
      node.measureInWindow((_x, y, _w, h) => {
        // La marge est intérieure : le bas de la vue reste le bas de sa fenêtre.
        setOverlap(keyboardOverlap(y + h, keyboardTop));
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => { show.remove(); hide.remove(); };
  }, [ref, enabled]);
  return overlap;
}

// Remplace `<View style={styles.modalOverlay}>` : la feuille du bas remonte au-dessus du clavier.
// `insetBas` : la feuille reste au-dessus de la barre de navigation Android
// quand le clavier est fermé (fenêtre de la modale bord à bord).
export function KeyboardOverlay({ children, style, insetBas = false }) {
  const ref = useRef(null);
  const overlap = useKeyboardOverlap(ref);
  const { bottom } = useSafeAreaInsets();
  const base = styles.modalOverlay?.paddingBottom ?? 12;
  const repos = insetBas ? { paddingBottom: Math.max(base, bottom + 12) } : null;
  return <View ref={ref} collapsable={false} style={[styles.modalOverlay, style, repos, overlap ? { paddingBottom: base + overlap } : null]}>{children}</View>;
}
