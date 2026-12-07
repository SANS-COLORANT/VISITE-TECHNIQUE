/**
 * Clavier sur Android 15+ (bord à bord, targetSdk 35+) : `adjustResize` ne
 * redimensionne plus la fenêtre, le clavier recouvre alors le champ en cours de
 * saisie. Ces outils mesurent le recouvrement réel (bas de la vue − haut du
 * clavier) et le compensent par une marge basse. Si le système redimensionne
 * déjà la fenêtre (Android plus ancien), le recouvrement mesuré vaut 0 : aucune
 * double compensation.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from './styles.js';

// `measureInWindow` (Android) compte depuis le bas de la barre d'état, le haut
// du clavier (`screenY`) depuis le haut de l'écran : sans `decalage` (hauteur de
// la barre d'état), le recouvrement était sous-estimé de 30 dp et le champ en
// cours de saisie restait à moitié sous le clavier (banc terrain 05/12).
export function keyboardOverlap(viewBottom, keyboardTop, decalage = 0) {
  const bottom = Number(viewBottom);
  const top = Number(keyboardTop);
  const haut = Number(decalage) || 0;
  if (!Number.isFinite(bottom) || !Number.isFinite(top)) return 0;
  return Math.max(0, Math.round(bottom + haut - top));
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
        setOverlap(keyboardOverlap(y + h, keyboardTop, StatusBar.currentHeight));
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => { show.remove(); hide.remove(); };
  }, [ref, enabled]);
  return overlap;
}

// Remplace `<View style={styles.modalOverlay}>` : la feuille du bas remonte au-dessus du clavier.
// Clavier fermé, la feuille reste au-dessus de la barre de navigation Android
// (fenêtre de la modale bord à bord), pour toutes les feuilles de l'application.
// L'ancien attribut `insetBas` est sans effet : c'est le comportement par défaut.
export function KeyboardOverlay({ children, style }) {
  const ref = useRef(null);
  const overlap = useKeyboardOverlap(ref);
  const { bottom } = useSafeAreaInsets();
  const repos = { paddingBottom: Math.max(12, bottom + 12) };
  // Clavier ouvert : la barre des tâches est masquée, seule la marge de 12 reste.
  return <View ref={ref} collapsable={false} style={[styles.modalOverlay, repos, style, overlap ? { paddingBottom: 12 + overlap } : null]}>{children}</View>;
}
