import { isEcsPresenceField } from './ecsApplicability.js';

// Notifications après écriture SQLite réussie. Pas de cache métier supplémentaire
// ni dépendance React dans db.js ; chaque visite relit ses données à l'ouverture.
const listeners = new Map();

export function subscribeEcsPresence(visiteId, listener) {
  if (!visiteId) return () => {};
  const key = String(visiteId);
  const set = listeners.get(key) || new Set();
  set.add(listener); listeners.set(key, set);
  return () => { set.delete(listener); if (!set.size) listeners.delete(key); };
}

export function notifyEcsFieldSaved(visiteId, sectionCode, cle, valeur) {
  if (!visiteId || !isEcsPresenceField(cle)) return;
  const row = { section_code: sectionCode, cle, valeur };
  for (const listener of listeners.get(String(visiteId)) || []) listener(row);
}
