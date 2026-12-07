/**
 * Trame proposée pour une nouvelle visite d'un local sans historique : la
 * dernière trame utilisée sur la tablette, au lieu d'ICPE à chaque fois. Un
 * technicien qui fait surtout des sous-stations n'a plus à choisir RCU à
 * chaque création (banc terrain 05/12). Toutes les trames, tous les écrans de
 * création. Aucune table nouvelle : la dernière visite créée fait foi.
 */
import { getDb } from './db.js';
import { DEFAULT_TRAME_ID, tramePourNouvelleVisite } from './trameRegistry.js';

let memoire = null;

export function noterTrameUtilisee(trameId) {
  if (trameId) memoire = String(trameId);
}

export async function derniereTrameUtilisee() {
  if (memoire) return tramePourNouvelleVisite(memoire)?.id || DEFAULT_TRAME_ID;
  try {
    const db = await getDb();
    // Visits imported from the Intranet history do not say what the
    // technician does: only visits made on this tablet count.
    const row = await db.getFirstAsync("SELECT trame_id FROM visites WHERE trame_id IS NOT NULL AND trame_id<>'' AND COALESCE(api_is_historical,0)<>1 ORDER BY rowid DESC LIMIT 1")
      .catch(() => db.getFirstAsync("SELECT trame_id FROM visites WHERE trame_id IS NOT NULL AND trame_id<>'' ORDER BY rowid DESC LIMIT 1"));
    if (row?.trame_id) memoire = String(row.trame_id);
  } catch { /* first launch: default trame */ }
  return tramePourNouvelleVisite(memoire || DEFAULT_TRAME_ID)?.id || DEFAULT_TRAME_ID;
}
