import test from 'node:test';
import assert from 'node:assert/strict';
import { annotationXY, buildPins, clampXY, countByStatus, filterPins, nextSteps, pinColor, responsibles } from '../missionPinBoard.js';

const annotations = [
  { id: 'a2', linked_entity_type: 'point', linked_entity_id: 'p2', geometry_json: '{"type":"point","points":[{"x":0.6,"y":0.3}]}', created_at: '2026-12-02T10:00' },
  { id: 'a1', linked_entity_type: 'point', linked_entity_id: 'p1', geometry: { x: 0.2, y: 0.4 }, created_at: '2026-12-01T10:00' },
  { id: 'a3', linked_entity_type: 'point', linked_entity_id: 'disparu', geometry: { x: 0.1, y: 0.1 } },
  { id: 'a4', annotation_type: 'arrow', geometry: { points: [{ x: 0, y: 0 }] } },
];
const points = [
  { id: 'p1', label: 'Calorifuge', status: 'to_check', responsible_company: 'Entreprise B', priority: 'Urgent' },
  { id: 'p2', label: 'Fuite V3', status: 'open', priority: 'Urgent', responsible_company: 'Entreprise A' },
];
const photos = [{ id: 'f1', point_id: 'p1', phase_role: 'after' }];

test('épingles : seulement les annotations reliées à un point existant, numérotées', () => {
  const pins = buildPins({ annotations, points, photos });
  assert.deepEqual(pins.map((p) => [p.number, p.pointId]), [[1, 'p1'], [2, 'p2']]);
  assert.deepEqual(annotationXY(annotations[0]), { x: 0.6, y: 0.3 });
  assert.equal(pins[0].hasAfter, true);
  assert.equal(pins[1].hasAfter, false);
  assert.equal(pinColor(pins[1]), '#D2483C', 'ouverte et urgente : rouge');
  assert.equal(pinColor(pins[0]), '#7F77DD', 'levée déclarée : violet, même urgente');
  assert.deepEqual(countByStatus(pins), { open: 1, in_progress: 0, to_check: 1, closed: 0, no_follow_up: 0 });
  assert.deepEqual(responsibles(pins), ['Entreprise A', 'Entreprise B']);
  assert.equal(filterPins(pins, { responsible: 'Entreprise A' }).length, 1);
  assert.equal(filterPins(pins, { status: 'to_check' })[0].pointId, 'p1');
});

test('levée en deux temps : déclarer, puis valider avec photo après', () => {
  assert.ok(nextSteps({ status: 'open' }).some((s) => s.to === 'to_check'));
  assert.ok(!nextSteps({ status: 'open' }).some((s) => s.to === 'closed'), 'pas de validation directe depuis ouverte');
  assert.equal(nextSteps({ status: 'to_check', hasAfter: false }).find((s) => s.to === 'closed').needsPhoto, true);
  assert.equal(nextSteps({ status: 'to_check', hasAfter: true }).find((s) => s.to === 'closed').needsPhoto, false);
  assert.deepEqual(nextSteps({ status: 'closed' }).map((s) => s.to), ['open']);
  assert.deepEqual(clampXY(-1, 2), { x: 0.01, y: 0.99 });
});

test('horodatage SQLite (UTC) affiché à l’heure locale', async () => {
  const { missionDate } = await import('../missionLabels.js');
  const local = new Date(Date.UTC(2026, 11, 2, 17, 30));
  const hh = String(local.getHours()).padStart(2, '0');
  assert.match(missionDate('2026-12-02 17:30:00', { withTime: true }), new RegExp(`${hh}:30$`));
  assert.equal(missionDate('2026-12-02'), '02/12/2026');
});
