import { beginExternalSave, endExternalSave } from './saveActivity.js';

let sequence = 0;
const failedControls = new Set();
const pendingControls = new Map();

/** Track the explicit choice before its first await, including queued choices.
 * A stable failure can be repaired after the field has been unmounted. */
export function executerChoixControle({ visiteId, sectionCode, cle, queue, action }) {
  const scope = `control-choice:${JSON.stringify([visiteId, sectionCode, cle])}`;
  const ticket = `${scope}:${++sequence}`;
  const failureKey = `${scope}:failure`;
  // A virtualized row may remount while its predecessor is still saving.
  // The business identity, not the React instance, owns the effective queue.
  const previous = pendingControls.get(scope);
  const force = Boolean(previous);
  beginExternalSave(ticket, visiteId);
  const run = (previous || Promise.resolve()).catch(() => {}).then(() => action({ retry: failedControls.has(scope), force }));
  const tracked = run.then((result) => {
    failedControls.delete(scope);
    endExternalSave(failureKey);
    endExternalSave(ticket);
    return result;
  }, (error) => {
    failedControls.add(scope);
    beginExternalSave(failureKey, visiteId);
    endExternalSave(failureKey, error);
    endExternalSave(ticket, error, { retainFailure: false });
    throw error;
  });
  pendingControls.set(scope, tracked);
  const release = () => { if (pendingControls.get(scope) === tracked) pendingControls.delete(scope); };
  tracked.then(release, release);
  queue.current = tracked;
  return tracked;
}
