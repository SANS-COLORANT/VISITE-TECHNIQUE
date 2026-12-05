/**
 * Plan à épingles : modèle pur (testable sous Node).
 * Une épingle = une annotation de plan reliée à un point de la Mission
 * (linked_entity_type='point'). Couleur = statut du point.
 * Levée en deux temps : l'entreprise déclare la levée (« à contrôler »),
 * le suivi valide ensuite, de préférence avec une photo « après ».
 */

export const PIN_STATUS = Object.freeze([
  { key: 'open', label: 'Ouverte', color: '#D9921F' },
  { key: 'in_progress', label: 'En cours', color: '#3A8FD6' },
  { key: 'to_check', label: 'Levée déclarée', color: '#7F77DD' },
  { key: 'closed', label: 'Levée validée', color: '#3F9B5F' },
  { key: 'no_follow_up', label: 'Sans suite', color: '#9AA8A0' },
]);
const BY_KEY = Object.fromEntries(PIN_STATUS.map((s) => [s.key, s]));
const URGENT = '#D2483C';

export function pinColor(pin) {
  if (pin.status === 'open' && /urgent|bloquant/i.test(String(pin.priority || ''))) return URGENT;
  return BY_KEY[pin.status]?.color || BY_KEY.open.color;
}

export function pinStatusLabel(status) {
  return BY_KEY[status]?.label || 'Ouverte';
}

function parse(raw) {
  try { return typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
}

/** Position normalisée (0..1) d'une annotation ponctuelle. */
export function annotationXY(annotation) {
  const g = annotation?.geometry || parse(annotation?.geometry_json) || {};
  const p = Array.isArray(g.points) ? g.points[0] : (g.x !== undefined ? g : null);
  const x = Number(p?.x); const y = Number(p?.y);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/** Épingles du plan : annotations reliées à un point existant, numérotées par ancienneté. */
export function buildPins({ annotations = [], points = [], photos = [] } = {}) {
  const byPoint = new Map(points.map((p) => [p.id, p]));
  const photosByPoint = new Map();
  for (const ph of photos) {
    if (!ph.point_id) continue;
    photosByPoint.set(ph.point_id, [...(photosByPoint.get(ph.point_id) || []), ph]);
  }
  return annotations
    .filter((a) => a.linked_entity_type === 'point' && byPoint.has(a.linked_entity_id) && annotationXY(a))
    .sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')))
    .map((a, index) => {
      const point = byPoint.get(a.linked_entity_id);
      const pics = photosByPoint.get(point.id) || [];
      return {
        id: a.id,
        annotationId: a.id,
        pointId: point.id,
        number: index + 1,
        ...annotationXY(a),
        label: point.label || a.text || 'Réserve',
        description: point.description || '',
        status: point.status || 'open',
        priority: point.priority || '',
        responsible: point.responsible_company || point.responsible_name || '',
        due: point.due_date || point.due_text || '',
        photos: pics,
        hasAfter: pics.some((ph) => ph.phase_role === 'after'),
        hasBefore: pics.some((ph) => ph.phase_role === 'before' || !ph.phase_role),
      };
    });
}

export function filterPins(pins = [], { status = null, responsible = null } = {}) {
  return pins.filter((p) => (!status || p.status === status) && (!responsible || p.responsible === responsible));
}

export function countByStatus(pins = []) {
  const out = Object.fromEntries(PIN_STATUS.map((s) => [s.key, 0]));
  for (const p of pins) out[p.status] = (out[p.status] || 0) + 1;
  return out;
}

export function responsibles(pins = []) {
  return [...new Set(pins.map((p) => p.responsible).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
}

/**
 * Étapes proposées selon le statut. needsPhoto : la validation demande une photo
 * « après » (elle reste possible sans, avec confirmation explicite).
 */
export function nextSteps(pin) {
  switch (pin?.status) {
    case 'open':
      return [{ to: 'in_progress', label: 'Travaux en cours' }, { to: 'to_check', label: 'Levée déclarée par l’entreprise' }, { to: 'no_follow_up', label: 'Sans suite' }];
    case 'in_progress':
      return [{ to: 'to_check', label: 'Levée déclarée par l’entreprise' }, { to: 'open', label: 'Remettre ouverte' }];
    case 'to_check':
      return [{ to: 'closed', label: 'Valider la levée', needsPhoto: !pin.hasAfter }, { to: 'open', label: 'Refuser : reste ouverte' }];
    case 'closed':
    case 'no_follow_up':
      return [{ to: 'open', label: 'Rouvrir' }];
    default:
      return [{ to: 'open', label: 'Ouvrir' }];
  }
}

export function clampXY(x, y) {
  return { x: Math.max(0.01, Math.min(0.99, x)), y: Math.max(0.01, Math.min(0.99, y)) };
}
