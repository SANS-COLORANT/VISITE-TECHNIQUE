import { useEffect, useState } from 'react';
import { getChampsVisite } from './db.js';
import { hasEcsForVisit } from './ecsApplicability.js';
import { subscribeEcsPresence } from './ecsPresenceEvents.js';

export function useVisitEcsPresence(visiteId) {
  const [present, setPresent] = useState(true);
  useEffect(() => {
    let active = true;
    let loadedRows = [];
    const savedRows = new Map();
    const identity = row => JSON.stringify([row.section_code, row.cle]);
    const publish = () => {
      if (!active) return;
      const merged = new Map(loadedRows.map(row => [identity(row), row]));
      for (const [key, row] of savedRows) merged.set(key, row);
      setPresent(hasEcsForVisit([...merged.values()]));
    };
    setPresent(true);
    const unsubscribe = subscribeEcsPresence(visiteId, row => {
      savedRows.set(identity(row), row);
      publish();
    });
    getChampsVisite(visiteId).then(rows => {
      // Une lecture démarrée avant le choix « Pas d'ECS » ne peut pas le rétablir.
      // Les autres champs restent visibles pour arbitrer leurs contradictions.
      loadedRows = rows;
      publish();
    }).catch(error => console.warn('Présence ECS non chargée', error));
    return () => { active = false; unsubscribe(); };
  }, [visiteId]);
  return present;
}
