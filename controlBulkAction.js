import { flushVisitAutosavesStrict } from './durableAutosave.js';
import { beginExternalSave, endExternalSave } from './saveActivity.js';

const active = new Set();

/** One explicit batch per visit, visible to export/navigation save barriers
 * from the first click. Flush all prior drafts before opening its transaction.
 * UI refreshes happen after this promise resolves, never inside its barrier. */
export async function executerLotControles(visiteId, work) {
  const key = `control-bulk:${String(visiteId)}`;
  if (active.has(key)) {
    throw new Error('Un enregistrement des avis est déjà en cours pour cette visite.');
  }
  active.add(key);
  beginExternalSave(key, visiteId);
  let failure = null;
  try {
    await flushVisitAutosavesStrict(visiteId, { excludeExternalKeys: [key] });
    return await work();
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    active.delete(key);
    endExternalSave(key, failure, { retainFailure: false });
  }
}
