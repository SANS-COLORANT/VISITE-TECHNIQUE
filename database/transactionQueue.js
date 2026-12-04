// File d'attente des transactions de la connexion SQLite partagée.
//
// expo-sqlite (withTransactionAsync) exécute BEGIN / tâche / COMMIT sur la
// connexion commune et, si BEGIN échoue parce qu'une autre transaction est
// déjà ouverte, lance ROLLBACK sur cette même connexion : il annule alors le
// travail de l'AUTRE appelant, qui continue ensuite hors transaction et dont
// le COMMIT échoue. Deux écritures concurrentes (par exemple la mémoire de
// navigation enregistrée après un défilement pendant une suppression de
// client ou une création de visite) pouvaient ainsi laisser des données à
// moitié écrites. Les transactions sont désormais exécutées l'une après
// l'autre, dans l'ordre d'appel.
//
// Une transaction ne doit jamais en ouvrir une autre depuis sa tâche (ce cas
// échouait déjà avant cette file) : l'attente est bornée pour qu'une telle
// erreur reste visible au lieu de bloquer l'application.
export const TRANSACTION_WAIT_MS = 120000;

export function creerFileTransactions({ attenteMaxMs = TRANSACTION_WAIT_MS } = {}) {
  let tail = Promise.resolve();
  return function executerEnFile(travail) {
    const precedente = tail;
    let liberer;
    const fin = new Promise((resolve) => { liberer = resolve; });
    // Le suivant attend toujours la fin réelle de celui-ci, même si celui-ci
    // abandonne son attente : l'ordre et l'exclusivité sont conservés.
    tail = precedente.then(() => fin);
    let minuteur = null;
    const delai = new Promise((_, reject) => {
      minuteur = setTimeout(() => reject(new Error(
        'Transaction SQLite en attente depuis trop longtemps (transaction imbriquée ou bloquée).'
      )), attenteMaxMs);
    });
    return Promise.race([precedente, delai])
      .finally(() => clearTimeout(minuteur))
      .then(() => travail())
      .finally(() => liberer());
  };
}

/** Installe la file sur la connexion partagée (idempotent). */
export function installerFileTransactions(db, options) {
  if (!db || db.__metraTransactionQueue) return db;
  const executerEnFile = creerFileTransactions(options);
  const natif = db.withTransactionAsync.bind(db);
  db.withTransactionAsync = (task) => executerEnFile(() => natif(task));
  Object.defineProperty(db, '__metraTransactionQueue', { value: executerEnFile, enumerable: false });
  return db;
}

/** Pour une transaction manuelle (BEGIN IMMEDIATE ... COMMIT) sur la connexion partagée. */
export function executerTransactionManuelle(db, travail) {
  return typeof db?.__metraTransactionQueue === 'function' ? db.__metraTransactionQueue(travail) : travail();
}
