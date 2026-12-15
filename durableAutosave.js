import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { markDraftDirty, markDraftError, markDraftSaved, markDraftSaving, registerSaveScope, waitForExternalSaves } from './saveActivity.js';
import { VisitDraftScope } from './visitDraftScope.js';

const activeFlushers = new Set();
const flusherScopes = new Map();
const detachedFlushers = new Map();
let appStateSubscription = null;
let autosaveSequence = 0;

function ensureAppStateFlushListener() {
  if (appStateSubscription || !AppState?.addEventListener) return;
  appStateSubscription = AppState.addEventListener('change', (nextState) => {
    if (nextState !== 'inactive' && nextState !== 'background') return;
    for (const flush of [...activeFlushers]) {
      try { Promise.resolve(flush()).catch(() => {}); } catch {}
    }
  });
}

function registerFlusher(flush, visiteId = null) {
  activeFlushers.add(flush);
  flusherScopes.set(flush, visiteId == null ? null : String(visiteId));
  ensureAppStateFlushListener();
  return () => {
    activeFlushers.delete(flush);
    const scope = flusherScopes.get(flush);
    flusherScopes.delete(flush);
    // The visit can unmount immediately before a send from the client list.
    // Keep its last write awaitable even after the editor leaves the tree.
    const detached = { scope, promise: Promise.resolve().then(flush) };
    detachedFlushers.set(flush, detached);
    detached.promise.then(() => {
      if (detachedFlushers.get(flush) === detached) detachedFlushers.delete(flush);
    }).catch(() => {});
    if (!activeFlushers.size && appStateSubscription) {
      appStateSubscription.remove?.();
      appStateSubscription = null;
    }
  };
}

export async function flushDurableAutosaves() {
  // The CTA navigator and quick opinions must receive every fulfilled/rejected
  // result: swallowing Promise.allSettled's array caused .find(undefined) and
  // allowed callers to bypass the save-failure navigation guard.
  return Promise.allSettled([...activeFlushers].map((flush) => Promise.resolve().then(flush)));
}

/** A send/restore may proceed only after every relevant write has succeeded. */
export async function flushVisitAutosavesStrict(visiteId = null, { excludeExternalKeys = [] } = {}) {
  const flushDrafts = async () => {
    const flushers = [...activeFlushers].filter(flush => visiteId == null || flusherScopes.get(flush) === String(visiteId));
    const detached = [...detachedFlushers.values()].filter(task => visiteId == null || task.scope === String(visiteId));
    // Await the actual closing write; never replay an obsolete editor over a
    // newer mounted editor of the same visit. A failed closing save stays an
    // explicit barrier error instead of silently resending an older draft.
    const results = await Promise.allSettled([
      ...flushers.map(flush => Promise.resolve().then(flush)), ...detached.map(task => task.promise),
    ]);
    const failedIndex = results.findIndex(result => result.status === 'rejected');
    if (failedIndex >= 0) {
      const reason = results[failedIndex].reason;
      if (failedIndex >= flushers.length) {
        const error = new Error(`Une saisie n’a pas pu être enregistrée avant la fermeture du champ : ${String(reason?.message || reason || 'sauvegarde interrompue')}.\n\nRouvre la visite, vérifie et réenregistre les valeurs concernées. Après confirmation de leur sauvegarde locale, relance METRA puis réessaie l’envoi.`);
        error.code = 'detached_autosave_failed';
        throw error;
      }
      throw reason instanceof Error ? reason : new Error(String(reason || 'Sauvegarde locale impossible.'));
    }
  };
  await flushDrafts();
  await waitForExternalSaves(visiteId, { excludeExternalKeys });
  // A photo/OCR completion can populate an editor while its file is saved.
  await flushDrafts();
}

/**
 * Autosauvegarde conçue pour le terrain :
 * - saisie instantanée en mémoire pour ne jamais ralentir le clavier ;
 * - écriture SQLite temporisée pour éviter une écriture par caractère ;
 * - file d'écriture sérialisée pour ne pas réordonner deux sauvegardes ;
 * - flush sur blur, démontage et passage de l'application en arrière-plan ;
 * - une valeur externe ne peut pas écraser un brouillon local encore non persisté.
 */
export function useDurableAutosave(valeurInitiale, sauvegarder, delai = 350) {
  const visiteId = useContext(VisitDraftScope);
  const initiale = valeurInitiale == null ? '' : String(valeurInitiale);
  const [valeur, setValeurState] = useState(initiale);
  const valeurRef = useRef(initiale);
  const persisteeRef = useRef(initiale);
  const timerRef = useRef(null);
  const saveRef = useRef(sauvegarder);
  const queueRef = useRef(Promise.resolve());
  const activityKeyRef = useRef(null);
  if (!activityKeyRef.current) activityKeyRef.current = `autosave:${++autosaveSequence}`;

  useEffect(() => { saveRef.current = sauvegarder; }, [sauvegarder]);

  useEffect(() => {
    const prochaine = valeurInitiale == null ? '' : String(valeurInitiale);
    // Si l'UI possède un brouillon plus récent que SQLite, on ne le remplace
    // jamais par une valeur de parent/cache qui arrive avec retard.
    if (valeurRef.current !== persisteeRef.current) {
      if (prochaine === valeurRef.current) setValeurState(prochaine);
      return;
    }
    valeurRef.current = prochaine;
    persisteeRef.current = prochaine;
    setValeurState(prochaine);
  }, [valeurInitiale]);

  const executerSauvegarde = useCallback((force = false) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const run = async () => {
      const courante = valeurRef.current;
      if (!force && courante === persisteeRef.current) {
        markDraftSaved(activityKeyRef.current);
        return;
      }
      markDraftSaving(activityKeyRef.current);
      try {
        await saveRef.current?.(courante);
        persisteeRef.current = courante;
        markDraftSaved(activityKeyRef.current);
        // A newer keystroke can arrive while SQLite saves the captured value.
        // Its draft must remain visible to the sync icon and send barrier.
        if (valeurRef.current !== persisteeRef.current) markDraftDirty(activityKeyRef.current);
      } catch (error) {
        markDraftError(activityKeyRef.current, error);
        throw error;
      }
    };

    // Les écritures d'un même champ restent strictement dans l'ordre.
    queueRef.current = queueRef.current.catch(() => {}).then(run);
    return queueRef.current;
  }, []);

  const setValeur = useCallback((prochaine) => {
    const texte = prochaine == null ? '' : String(prochaine);
    valeurRef.current = texte;
    setValeurState(texte);
    if (texte !== persisteeRef.current) markDraftDirty(activityKeyRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      executerSauvegarde().catch(() => {});
    }, delai);
  }, [delai, executerSauvegarde]);

  const flush = useCallback(() => executerSauvegarde(), [executerSauvegarde]);

  const setImmediate = useCallback((prochaine) => {
    const texte = prochaine == null ? '' : String(prochaine);
    valeurRef.current = texte;
    setValeurState(texte);
    if (texte !== persisteeRef.current) markDraftDirty(activityKeyRef.current);
    return executerSauvegarde(true);
  }, [executerSauvegarde]);

  // À utiliser lorsqu'une action métier vient elle-même de persister la valeur
  // (preset, changement S/N.S, etc.). Cela annule le debounce devenu inutile
  // sans déclencher une seconde sauvegarde susceptible de modifier la sémantique.
  const adopterValeurPersistee = useCallback((prochaine) => {
    const texte = prochaine == null ? '' : String(prochaine);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    valeurRef.current = texte;
    persisteeRef.current = texte;
    setValeurState(texte);
    markDraftSaved(activityKeyRef.current);
  }, []);

  useEffect(() => registerSaveScope(activityKeyRef.current, visiteId), [visiteId]);
  useEffect(() => registerFlusher(flush, visiteId), [flush, visiteId]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    // registerFlusher's cleanup queues and tracks the final write. Keeping one
    // writer avoids a second cleanup hiding the failure of the first one.
  }, [executerSauvegarde]);

  return [valeur, setValeur, flush, setImmediate, adopterValeurPersistee];
}
