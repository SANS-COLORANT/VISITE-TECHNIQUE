import test from 'node:test';
import assert from 'node:assert/strict';
import { LOD_MAX_NODES, buildOverviewGraph, layoutOverview, parseOverrides, worstStatus } from '../missionOverviewLayout.js';

const data = {
  mission: { id: 'M', label: 'Réseau ZAC' },
  sites: [{ id: 's1', name: 'SST 1' }, { id: 's2', name: 'SST 2' }],
  locations: [
    { id: 'l1', site_id: 's1', kind: 'u_trench', label: 'T1' },
    { id: 'l2', site_id: 's1', parent_location_id: 'l1', kind: 'manhole', label: 'R1' },
    { id: 'l3', site_id: 's2', parent_location_id: 'disparu', kind: 'room', label: 'Local' },
  ],
  equipment: [
    { id: 'e1', site_id: 's1', location_id: 'l2', type: 'Soudure', state: 'hs' },
    { id: 'e2', site_id: 's2', location_id: null, type: 'Vanne', state: 'bon' },
  ],
  points: [
    { id: 'p1', site_id: 's2', location_id: 'l3', status: 'open', type: 'reserve', priority: 'À traiter' },
    { id: 'p2', site_id: 's2', status: 'closed', type: 'reserve' },
  ],
};

test('graphe : liens, parent manquant rattaché au site, statut le plus grave remonté', () => {
  const g = buildOverviewGraph({ ...data, kindLabel: (k) => (k === 'u_trench' ? 'Tranchée' : k) });
  const byId = Object.fromEntries(g.nodes.map((n) => [n.id, n]));
  assert.equal(byId['location:l3'].parentId, 'site:s2', 'zone orpheline rattachée à son site');
  assert.equal(byId['location:l1'].sub, 'Tranchée');
  assert.equal(byId['equipment:e1'].status, 'bad');
  assert.equal(byId['location:l2'].status, 'bad');
  assert.equal(byId['site:s1'].status, 'bad');
  assert.equal(byId['location:l3'].status, 'warn');
  assert.equal(byId['location:l3'].count, 1, 'point clôturé ignoré');
  assert.equal(byId['site:s2'].status, 'warn');
  assert.equal(byId['mission:M'].status, 'bad');
  assert.equal(g.edges.length, g.nodes.length - 1);
  assert.equal(worstStatus('ok', 'todo'), 'ok');
});

test('statut d’objet piloté par le vocabulaire de l’utilisateur', () => {
  const g = buildOverviewGraph({ ...data, equipment: [{ id: 'e9', site_id: 's1', type: 'Regard', state: 'u_a_reprendre' }], points: [], stateColors: { u_a_reprendre: 'warn' } });
  assert.equal(g.nodes.find((n) => n.id === 'equipment:e9').status, 'warn');
});

test('dessin : tout dans le cadre, position posée à la main prioritaire', () => {
  const g = buildOverviewGraph(data);
  const auto = layoutOverview(g, { width: 800, height: 1100 });
  for (const n of g.nodes) {
    const p = auto.positions.get(n.id);
    assert.ok(p && p.x >= 0.04 && p.x <= 0.96 && p.y >= 0.04 && p.y <= 0.96, n.id);
  }
  assert.deepEqual(auto.positions.get('mission:M'), { x: 0.5, y: 0.5 });
  const manual = layoutOverview(g, { width: 800, height: 1100, overrides: { 'site:s1': { x: 0.1, y: 0.2 }, 'inconnu': { x: 0.5, y: 0.5 } } });
  assert.deepEqual(manual.positions.get('site:s1'), { x: 0.1, y: 0.2, manual: true });
  assert.ok(!manual.positions.has('inconnu'));
  assert.deepEqual(parseOverrides('{"a":{"x":0.2,"y":0.3},"b":{"x":"z"}}'), { a: { x: 0.2, y: 0.3 } });
  assert.deepEqual(parseOverrides('pas du json'), {});
});

test('dessin automatique : un enfant ne se pose jamais sur son parent (site en haut du cadre)', () => {
  const g = buildOverviewGraph({
    mission: { id: 'M' }, sites: [{ id: 's1', name: 'SST 1' }, { id: 's2', name: 'SST 2' }],
    locations: [{ id: 'l1', site_id: 's1', kind: 'trench', label: 'T1' }],
    equipment: [{ id: 'e1', site_id: 's1', location_id: 'l1', type: 'Objet' }, { id: 'e2', site_id: 's1', location_id: 'l1', type: 'Objet 2' }],
  });
  const { positions } = layoutOverview(g, { width: 1200, height: 1650 });
  const ids = [...positions.keys()];
  for (let i = 0; i < ids.length; i += 1) for (let j = i + 1; j < ids.length; j += 1) {
    const a = positions.get(ids[i]); const b = positions.get(ids[j]);
    assert.ok(Math.hypot((a.x - b.x) * (1200 / 1650), a.y - b.y) > 0.04, `${ids[i]} sur ${ids[j]}`);
  }
});

test('niveau de détail : au-delà du seuil, objets regroupés dans leur zone', () => {
  const equipment = Array.from({ length: LOD_MAX_NODES + 5 }, (_, i) => ({ id: `x${i}`, site_id: 's1', location_id: 'l1', type: 'Soudure' }));
  const g = buildOverviewGraph({ ...data, equipment, points: [] });
  const out = layoutOverview(g, { width: 800, height: 1100 });
  assert.equal(out.lod, true);
  assert.equal(out.badges['location:l1'], LOD_MAX_NODES + 5);
  assert.ok(!out.positions.has('equipment:x0'));
});
