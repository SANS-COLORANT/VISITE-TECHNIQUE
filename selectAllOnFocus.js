import { useCallback, useRef } from 'react';

// Remplace `selectTextOnFocus` sur les champs numériques.
// Sur Android, ReactEditText sélectionne tout le texte au premier onLayout
// qui suit le focus. Dans un champ vide, ce layout arrive au premier chiffre
// (le bouton « Effacer » apparaît et la tuile se décale) : le chiffre est
// sélectionné puis remplacé par le suivant (« 65 » devenait « 5 »).
// Ici la sélection n'est faite que si le champ contient déjà une valeur à
// remplacer. Elle est refaite au relâchement du doigt, car Android place le
// curseur à l'endroit touché après le focus (« 120 » + « 80 » donnait
// « 12800 »). Les touches suivantes placent le curseur normalement.
export function useSelectAllOnFocus(value, refExterne = null) {
  const refInterne = useRef(null);
  const ref = refExterne || refInterne;
  const valeurRef = useRef(value);
  valeurRef.current = value;
  const aSelectionnerRef = useRef(false);
  const delaiRef = useRef(null);

  const selectionner = useCallback(() => {
    const longueur = String(valeurRef.current ?? '').length;
    if (longueur > 0) ref.current?.setSelection?.(0, longueur);
  }, [ref]);

  const onFocus = useCallback(() => {
    aSelectionnerRef.current = true;
    setTimeout(selectionner, 0);
    // Un focus sans doigt (clavier, focus programmé) ne doit pas faire
    // sélectionner tout au tap suivant, qui sert à placer le curseur.
    clearTimeout(delaiRef.current);
    delaiRef.current = setTimeout(() => { aSelectionnerRef.current = false; }, 900);
  }, [selectionner]);

  const onPressOut = useCallback(() => {
    if (!aSelectionnerRef.current) return;
    aSelectionnerRef.current = false;
    setTimeout(selectionner, 0);
  }, [selectionner]);

  return { ref, onFocus, onPressOut };
}
