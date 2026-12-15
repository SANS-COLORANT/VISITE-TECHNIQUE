let revision = 0;
let lastSavedAt = 0;
const errors = new Map();
const dirty = new Set();
const saving = new Set();
const listeners = new Map();
const scopes = new Map();
const registered = new Set();
const externalSaves = new Map();
const externalFailures = new Set();
const savedAtByVisit = new Map();

const scopeId = (value) => value == null ? null : String(value);
const belongsTo = (key, visiteId) => visiteId == null || scopes.get(key) === scopeId(visiteId);

function releaseUnusedScope(key) {
  if (!registered.has(key) && !dirty.has(key) && !saving.has(key) && !errors.has(key)) scopes.delete(key);
}

/** Associate a draft with its visit without changing the historical global API. */
export function registerSaveScope(key, visiteId) {
  const id = String(key || '').trim();
  if (!id) return () => {};
  scopes.set(id, scopeId(visiteId));
  registered.add(id);
  return () => { registered.delete(id); releaseUnusedScope(id); };
}

function snapshot(visiteId = null) {
  const ownDirty = [...dirty].filter(key => belongsTo(key, visiteId));
  const ownSaving = [...saving].filter(key => belongsTo(key, visiteId));
  const lastError = [...errors].filter(([key]) => belongsTo(key, visiteId)).at(-1)?.[1] || null;
  return {
    revision,
    dirty: ownDirty.length,
    saving: ownSaving.length,
    pending: new Set([...ownDirty, ...ownSaving]).size,
    lastSavedAt: visiteId == null ? lastSavedAt : savedAtByVisit.get(scopeId(visiteId)) || 0,
    lastError,
  };
}

function emit() {
  revision += 1;
  for (const [listener, visiteId] of [...listeners]) {
    try { listener(snapshot(visiteId)); } catch {}
  }
}

export function subscribeSaveActivity(listener, visiteId = null) {
  if (typeof listener !== 'function') return () => {};
  listeners.set(listener, scopeId(visiteId));
  listener(snapshot(visiteId));
  return () => listeners.delete(listener);
}

export function markDraftDirty(key) {
  const id = String(key || '').trim();
  if (!id || dirty.has(id)) return;
  dirty.add(id);
  // A new edit must not hide a failed save on another field.
  emit();
}

export function markDraftSaving(key) {
  const id = String(key || '').trim();
  if (!id) return;
  const changed = dirty.delete(id) || !saving.has(id);
  saving.add(id);
  if (changed) emit();
}

export function markDraftSaved(key) {
  const id = String(key || '').trim();
  if (!id) return;
  const wasDirty = dirty.delete(id);
  const wasSaving = saving.delete(id);
  const hadError = errors.delete(id);
  lastSavedAt = Date.now();
  if (scopes.get(id) != null) savedAtByVisit.set(scopes.get(id), lastSavedAt);
  if (wasDirty || wasSaving || hadError) emit();
  releaseUnusedScope(id);
}

export function markDraftError(key, error) {
  const id = String(key || '').trim();
  if (id) {
    saving.delete(id);
    dirty.add(id);
    errors.delete(id);
    errors.set(id, String(error?.message || error || 'Erreur de sauvegarde'));
  }
  emit();
}

export function beginExternalSave(key, visiteId = null) {
  const id = String(key || '').trim();
  if (!id) return;
  scopes.set(id, scopeId(visiteId));
  if (!externalSaves.has(id)) {
    let complete;
    const promise = new Promise(resolve => { complete = resolve; });
    externalSaves.set(id, { promise, complete });
  }
  saving.add(id);
  emit();
}

export function endExternalSave(key, error = null, { retainFailure = true } = {}) {
  const id = String(key || '').trim();
  if (id) saving.delete(id);
  if (error) {
    if (id) {
      errors.delete(id);
      if (retainFailure) {
        errors.set(id, String(error?.message || error));
        externalFailures.add(id);
      } else {
        // A rolled-back transaction has no half-saved data to recover.
        // Its current waiters still receive the rejection below.
        externalFailures.delete(id);
      }
    }
  } else {
    if (id) errors.delete(id);
    externalFailures.delete(id);
    lastSavedAt = Date.now();
    if (scopes.get(id) != null) savedAtByVisit.set(scopes.get(id), lastSavedAt);
  }
  const external = externalSaves.get(id);
  externalSaves.delete(id);
  external?.complete(error ? { status: 'rejected', reason: error } : { status: 'fulfilled' });
  emit();
  releaseUnusedScope(id);
}

/** Wait for durable operations already started for this visit. A tracked
 * operation may exclude itself while flushing the drafts which precede it. */
export async function waitForExternalSaves(visiteId = null, { excludeExternalKeys = [] } = {}) {
  const excluded = new Set(excludeExternalKeys);
  for (;;) {
    const pending = [...externalSaves].filter(([key]) => !excluded.has(key) && belongsTo(key, visiteId));
    if (!pending.length) {
      const failedKey = [...externalFailures].find(key => !excluded.has(key) && belongsTo(key, visiteId));
      if (failedKey) {
        const bulk = failedKey.startsWith('control-bulk:');
        const choice = failedKey.startsWith('control-choice:');
        const error = new Error(bulk
          ? `Les avis en masse n’ont pas pu être enregistrés : ${errors.get(failedKey) || 'sauvegarde interrompue'}.\n\nRouvre la visite et réessaie l’action avant de poursuivre.`
          : choice ? `Un avis de contrôle n’a pas pu être enregistré : ${errors.get(failedKey) || 'sauvegarde interrompue'}.\n\nRouvre la visite et choisis à nouveau cet avis avant de poursuivre.`
          : `Une photo n’a pas pu être enregistrée : ${errors.get(failedKey) || 'sauvegarde interrompue'}.\n\nOuvre la visite et vérifie les photos. Réenregistre les éléments manquants et attends leur sauvegarde avant de relancer METRA, puis réessaie l’envoi.`);
        error.code = 'external_save_failed';
        throw error;
      }
      return;
    }
    const results = await Promise.all(pending.map(([, task]) => task.promise));
    const failed = results.find(result => result.status === 'rejected');
    if (failed) throw failed.reason instanceof Error ? failed.reason : new Error(String(failed.reason || 'Sauvegarde photo impossible.'));
  }
}

export function getSaveActivity(visiteId = null) {
  return snapshot(visiteId);
}
