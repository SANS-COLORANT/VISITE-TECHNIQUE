/**
 * "Suivant" between numeric entries of one panel.
 *
 * A panel wraps its content in <FocusChainProvider>. Each numeric input that
 * calls useChampSuivant(ref) registers while mounted. The keyboard action key
 * then moves to the next input in reading order (same row left to right,
 * then the rows below), measured on screen, so the order always matches what
 * the technician sees, including virtualized lists and collapsed sections.
 * After the last mounted input, the key closes the keyboard.
 *
 * Outside a provider the hook returns nothing: inputs keep their behavior.
 * Nothing is validated or written here; only focus moves.
 */
import React, { createContext, useContext, useEffect, useMemo } from 'react';

const ROW_TOLERANCE = 10;

export function ordreLecture(a, b) {
  return Math.abs(a.y - b.y) < ROW_TOLERANCE ? a.x - b.x : a.y - b.y;
}

export function choisirSuivant(courant, autres) {
  if (!courant) return null;
  const apres = autres.filter((o) => (Math.abs(o.y - courant.y) < ROW_TOLERANCE ? o.x > courant.x : o.y > courant.y));
  return apres.sort(ordreLecture)[0] || null;
}

function mesurer(ref) {
  return new Promise((resolve) => {
    const node = ref?.current;
    if (!node?.measureInWindow) return resolve(null);
    try {
      node.measureInWindow((x, y, width, height) => resolve(width > 0 && height > 0 ? { x, y, ref } : null));
    } catch {
      resolve(null);
    }
  });
}

export function creerChaineFocus({ mesure = mesurer } = {}) {
  const champs = new Set();
  return {
    enregistrer(ref) {
      champs.add(ref);
      return () => champs.delete(ref);
    },
    async suivant(ref) {
      const [courant, ...autres] = await Promise.all([ref, ...[...champs].filter((r) => r !== ref)].map(mesure));
      const cible = choisirSuivant(courant, autres.filter(Boolean));
      if (!cible) return false;
      cible.ref.current?.focus?.();
      return true;
    },
  };
}

const FocusChainContext = createContext(null);

export function FocusChainProvider({ children }) {
  const chaine = useMemo(() => creerChaineFocus(), []);
  return React.createElement(FocusChainContext.Provider, { value: chaine }, children);
}

export function useChampSuivant(ref) {
  const chaine = useContext(FocusChainContext);
  useEffect(() => (chaine ? chaine.enregistrer(ref) : undefined), [chaine, ref]);
  return useMemo(() => (chaine ? {
    returnKeyType: 'next',
    blurOnSubmit: false,
    onSubmitEditing: () => {
      chaine.suivant(ref).then((ok) => { if (!ok) ref.current?.blur?.(); }).catch(() => ref.current?.blur?.());
    },
  } : {}), [chaine, ref]);
}
