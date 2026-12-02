/**
 * Vocabulaire Missions : niveaux, objets et états, intégrés ou créés par l'utilisateur.
 * Module pur (testable sous Node). Résolution : valeurs intégrées → réglages
 * « partout » → réglages de la Mission. Une entrée de même key renomme, recolore
 * ou masque ; une key nouvelle ajoute. Rien n'est jamais supprimé des données :
 * une valeur masquée reste lisible sur les éléments qui la portent déjà.
 */

export const VOCABULARY_KINDS = Object.freeze([
  { key: 'location_kind', label: 'Niveaux et zones', single: 'niveau ou zone', example: 'Tranchée, Lot, Logement, Toiture' },
  { key: 'object_type', label: 'Objets', single: 'objet', example: 'Regard, Soudure, Vanne, Sonde' },
  { key: 'object_state', label: 'États', single: 'état', example: 'À poser, Posé, Testé, Remblayé' },
]);

// Couleurs proposées : statut lisible en plein soleil, sans dépendre d'un thème.
export const VOCABULARY_COLORS = Object.freeze([
  { key: 'todo', label: 'À faire', hex: '#9AA8A0' },
  { key: 'progress', label: 'En cours', hex: '#3A8FD6' },
  { key: 'warn', label: 'À reprendre', hex: '#D9921F' },
  { key: 'bad', label: 'Bloquant', hex: '#D2483C' },
  { key: 'ok', label: 'Fait', hex: '#3F9B5F' },
  { key: 'neutral', label: 'Neutre', hex: '#5E6A63' },
]);

// Pictogrammes visuellement distincts (doublons de dessin retirés après essai sur tablette).
export const VOCABULARY_ICONS = Object.freeze(['local', 'tools', 'location', 'route', 'network', 'gauge', 'thermometer', 'flame', 'water', 'fan', 'tag', 'flag', 'warning', 'check', 'electric']);

// Intégrés (états d'équipement historiques) : gardés tels quels, renommables.
export const BUILTIN_OBJECT_STATES = Object.freeze([
  ['non_evalue', 'Non évalué', 'todo'],
  ['bon', 'Bon', 'ok'],
  ['correct', 'Correct', 'ok'],
  ['degrade', 'Dégradé', 'warn'],
  ['mauvais', 'Mauvais', 'bad'],
  ['hs', 'HS', 'bad'],
]);

// Propositions par type de Mission : prêtes à l'emploi, modifiables, jamais imposées.
export const RECIPE_VOCABULARY = Object.freeze({
  reseau_enterre: {
    location_kind: [['trench', 'Tranchée / tronçon', 'route'], ['manhole', 'Regard / chambre', 'location'], ['crossing', 'Traversée / fourreau', 'network']],
    object_type: [['weld', 'Soudure', 'tag'], ['valve', 'Vanne de sectionnement', 'tools'], ['drain', 'Point de purge / vidange', 'water'], ['compensator', 'Compensateur', 'network'], ['leak_wire', 'Boîtier détection de fuite', 'electric']],
    object_state: [['to_lay', 'À poser', 'todo'], ['laid', 'Posé', 'progress'], ['tested', 'Testé', 'ok'], ['to_redo', 'À reprendre', 'warn'], ['backfilled', 'Remblayé', 'ok']],
  },
  chaufferie_neuve: {
    location_kind: [['boiler_room', 'Chaufferie', 'flame'], ['substation', 'Sous-station', 'network'], ['roof', 'Toiture / conduit', 'building']],
    object_type: [['boiler', 'Chaudière', 'flame'], ['pump', 'Pompe', 'gauge'], ['exchanger', 'Échangeur', 'water'], ['expansion', 'Vase d’expansion', 'pressure'], ['controller', 'Régulation / armoire', 'electric']],
    object_state: [['to_install', 'À poser', 'todo'], ['installed', 'Posé', 'progress'], ['connected', 'Raccordé', 'progress'], ['commissioned', 'Mis en service', 'ok'], ['to_redo', 'À reprendre', 'warn']],
  },
});

export function vocabularySlug(label, taken = []) {
  const base = String(label || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'valeur';
  const used = new Set(taken);
  let key = `u_${base}`;
  let n = 2;
  while (used.has(key)) key = `u_${base}_${n++}`;
  return key;
}

export function colorHex(colorKey) {
  return VOCABULARY_COLORS.find((c) => c.key === colorKey)?.hex || VOCABULARY_COLORS.find((c) => c.key === 'neutral').hex;
}

/**
 * Liste résolue pour un genre : [{ key, label, icon, color, builtin, custom, hidden, source }].
 * builtins : [[key, label, colorOrIcon?]] ; rows : lignes mission_vocabulary (global + mission).
 * includeHidden : garder les valeurs masquées (écran de réglage) ; sinon elles disparaissent des choix.
 */
export function resolveVocabulary({ kind, builtins = [], recipe = [], rows = [], missionId = null, includeHidden = false } = {}) {
  const map = new Map();
  let order = 0;
  for (const [key, label, extra] of builtins) {
    const isColor = VOCABULARY_COLORS.some((c) => c.key === extra);
    map.set(key, { key, label, icon: isColor ? null : (extra || null), color: isColor ? extra : null, builtin: true, custom: false, hidden: false, source: 'builtin', order: order++ });
  }
  for (const [key, label, extra] of recipe) {
    if (map.has(key)) continue;
    const isColor = VOCABULARY_COLORS.some((c) => c.key === extra);
    map.set(key, { key, label, icon: isColor ? null : (extra || null), color: isColor ? extra : null, builtin: true, custom: false, hidden: false, source: 'recipe', order: order++ });
  }
  const applicable = rows.filter((row) => row.kind === kind && (row.scope === 'global' || (row.scope === 'mission' && row.mission_id === missionId)));
  // Partout d'abord, puis la Mission : le réglage le plus proche gagne.
  applicable.sort((a, b) => (a.scope === b.scope ? Number(a.sort_order || 0) - Number(b.sort_order || 0) : a.scope === 'global' ? -1 : 1));
  for (const row of applicable) {
    const current = map.get(row.key);
    const next = {
      key: row.key,
      label: String(row.label || current?.label || row.key),
      icon: row.icon || current?.icon || null,
      color: row.color || current?.color || null,
      builtin: Boolean(current?.builtin),
      custom: !current?.builtin,
      hidden: Boolean(Number(row.archived)),
      source: row.scope,
      order: current ? current.order : 1000 + Number(row.sort_order || 0),
      rowId: row.id,
    };
    map.set(row.key, next);
  }
  return [...map.values()]
    .filter((item) => includeHidden || !item.hidden)
    .sort((a, b) => a.order - b.order);
}

/** Libellé lisible d'une valeur stockée, même masquée ou inconnue (jamais la key brute). */
export function vocabularyLabel(list, key, fallback = '') {
  if (!key) return fallback;
  const found = list.find((item) => item.key === key);
  if (found) return found.label;
  return String(key).replace(/^u_/, '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}
