/**
 * Libellés français des codes Missions stockés en base (type, statut, phase…).
 * Module pur, partagé par les écrans et les exports (PDF, Word, Excel client) :
 * un code inconnu est rendu lisible plutôt qu'affiché brut.
 */
const MAPS = Object.freeze({
  pointType: { reserve: 'Réserve', action: 'Action', request: 'Demande', control: 'Contrôle', decision: 'Décision', information: 'Information' },
  pointStatus: { open: 'Ouvert', in_progress: 'En cours', waiting: 'En attente', to_check: 'À contrôler', closed: 'Clôturé', no_follow_up: 'Sans suite', cancelled: 'Annulé' },
  actionStatus: { open: 'Ouverte', in_progress: 'En cours', waiting: 'En attente', to_check: 'À contrôler', done: 'Réalisée', closed: 'Clôturée', cancelled: 'Annulée', no_follow_up: 'Sans suite' },
  visitStatus: { draft: 'Brouillon', in_progress: 'En cours', completed: 'Terminée', validated: 'Validée', cancelled: 'Annulée' },
  missionStatus: { draft: 'Brouillon', active: 'En cours', waiting: 'En attente', closed: 'Clôturée', cancelled: 'Annulée' },
  phaseStatus: { planned: 'Prévue', active: 'Active', in_progress: 'En cours', done: 'Terminée', completed: 'Terminée', skipped: 'Non retenue', cancelled: 'Non retenue' },
  phaseType: { preparation: 'Préparation', visite: 'Visite terrain', visit: 'Visite terrain', analyse: 'Analyse', analysis: 'Analyse', restitution: 'Restitution', report: 'Rapport', chantier: 'Chantier', reception: 'Réception', suivi: 'Suivi', cloture: 'Clôture' },
  measureSource: { terrain: 'Terrain', field: 'Terrain', document: 'Document', gtc: 'GTC', meter: 'Compteur', simulated: 'Simulé', estimated: 'Estimé' },
  photoRole: { terrain: 'Terrain', report: 'Rapport', point: 'Point', action: 'Action', annotation: 'Annotation', trame: 'Trame', before: 'Avant', after: 'Après', vue_chaufferie: 'Vue chaufferie', plan: 'Plan' },
  visitType: { diagnostic_terrain: 'Diagnostic terrain' },
  // Statuts partagés par documents, essais, sujets, hypothèses, imports…
  generic: {
    open: 'Ouvert', in_progress: 'En cours', waiting: 'En attente', pending: 'En attente', to_check: 'À contrôler', in_review: 'En revue',
    planned: 'Prévu', active: 'Actif', done: 'Fait', completed: 'Terminé', closed: 'Clôturé', cancelled: 'Annulé', no_follow_up: 'Sans suite',
    draft: 'Brouillon', expected: 'Attendu', received: 'Reçu', missing: 'Manquant', validated: 'Validé', approved: 'Approuvé', rejected: 'Refusé',
    accepted: 'Accepté', ignored: 'Ignoré', passed: 'Conforme', ok: 'Conforme', failed: 'Non conforme', deviation: 'Écart', not_applicable: 'Sans objet',
    confirmed: 'Confirmée', refuted: 'Écartée', hypothesis: 'Hypothèse', proposed: 'Proposé', measured: 'Mesuré', imported: 'Importé', mapped: 'Associé',
    to_lay: 'À poser', laid: 'Posé', tested: 'Testé', to_redo: 'À reprendre', backfilled: 'Remblayé', to_install: 'À poser', installed: 'Posé', connected: 'Raccordé', commissioned: 'Mis en service', ko: 'Non conforme', todo: 'Non réalisé',
  },
});

export function missionLabel(kind, code, fallback = '') {
  const raw = code === null || code === undefined ? '' : String(code).trim();
  if (!raw) return fallback;
  const key = raw.toLowerCase().replace(/\s+/g, '_');
  const label = MAPS[kind]?.[raw] ?? MAPS[kind]?.[key] ?? MAPS.generic[key];
  if (label) return label;
  // Code inconnu : « some_code » → « Some code », jamais le code brut.
  const text = raw.replace(/[_-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// « 2026-12-02T09:22:08.431Z » → « 02/12/2026 10:22 » (heure locale) ; « 2026-12-02 » → « 02/12/2026 ».
export function missionDate(value, { withTime = false } = {}) {
  if (!value) return '';
  const text = String(value);
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(text);
  // « AAAA-MM-JJ HH:MM:SS » vient de datetime('now') de SQLite : c'est de l'UTC.
  const sqliteUtc = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(text);
  const date = dateOnly ? new Date(`${text}T12:00:00`) : new Date(sqliteUtc ? `${text.replace(' ', 'T')}Z` : text);
  if (Number.isNaN(date.getTime())) return text;
  const pad = (n) => String(n).padStart(2, '0');
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return withTime && !dateOnly ? `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}` : day;
}

