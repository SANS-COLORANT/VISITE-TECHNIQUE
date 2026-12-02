import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { buildTimeline, clampDay, fromDay, pulse, reserveCurve, scale, sequencePhases, stretchPhase, ticks, toDay } from '../missionTimeline.js';
import { migration056 } from '../database/migrations/056_mission_milestones.js';

const D = (s) => toDay(s);

test('jours : date, horodatage SQLite, aller-retour', () => {
  assert.equal(fromDay(D('2026-12-02')), '2026-12-02');
  assert.equal(D('2026-12-03') - D('2026-12-02'), 1);
  assert.equal(D(''), null);
  assert.equal(D('abîmé'), null);
  assert.equal(typeof D('2026-12-02 10:00:00'), 'number');
});

const data = {
  mission: { start_date: '2026-11-01' },
  phases: [
    { id: 'ph2', label: 'Chantier', status: 'active', sort_order: 1 },
    { id: 'ph1', label: 'Préparation', status: 'done', sort_order: 0, start_date: '2026-11-01', end_date: '2026-11-05' },
    { id: 'ph3', label: 'Réception', status: 'planned', sort_order: 2 },
  ],
  visits: [
    { id: 'v1', phase_id: 'ph2', visit_date: '2026-11-10', status: 'completed' },
    { id: 'v2', phase_id: 'ph2', visit_date: '2026-11-24', status: 'completed' },
    { id: 'v0', created_at: 'pas une date' },
  ],
  points: [
    { id: 'a', status: 'closed', created_at: '2026-11-10 09:00:00', closed_at: '2026-11-24 10:00:00' },
    { id: 'b', status: 'open', source_date: '2026-11-10' },
    { id: 'c', status: 'to_check', created_at: '2026-11-24 09:00:00' },
  ],
  milestones: [
    { id: 'm1', kind: 'milestone', label: 'OPR', due_date: '2026-11-30' },
    { id: 'm2', kind: 'objective', label: 'Zéro réserve', due_date: '2026-12-20', target_open: 0 },
  ],
  today: '2026-12-02',
};

test('frise : phases (datées, déduites des visites, à placer), visites, jalons', () => {
  const t = buildTimeline(data);
  assert.deepEqual(t.phases.map((p) => p.id), ['ph1', 'ph2', 'ph3']);
  const chantier = t.phases[1];
  assert.equal(chantier.inferred, true);
  assert.equal(fromDay(chantier.start), '2026-11-10');
  assert.equal(fromDay(chantier.end), '2026-11-24');
  assert.equal(t.phases[2].start, null, 'sans date ni visite : à placer');
  assert.equal(t.visits.length, 2, 'une visite sans date lisible est ignorée');
  assert.ok(t.start < D('2026-11-01') && t.end > D('2026-12-20'));
  assert.equal(t.openNow, 2);
  assert.equal(t.lifted, 1);
  assert.equal(t.milestones[0].state, 'late', 'jalon passé non coché');
  assert.equal(t.milestones[1].state, 'upcoming');
});

test('courbe des réserves en marches', () => {
  const t = buildTimeline(data);
  const at = (day) => t.curve.filter((c) => c.day <= D(day)).at(-1);
  assert.deepEqual([at('2026-11-12').open, at('2026-11-12').lifted], [2, 0]);
  assert.deepEqual([at('2026-11-25').open, at('2026-11-25').lifted], [2, 1]);
  assert.deepEqual(reserveCurve([], 0, 3).map((c) => c.open), [0, 0]);
});

test('le dossier avance, stagne ou dépasse un jalon', () => {
  assert.equal(pulse(buildTimeline(data)).tone, 'warn', 'OPR dépassé');
  const ok = buildTimeline({ ...data, milestones: [{ id: 'm1', label: 'OPR', due_date: '2026-11-30', done_at: '2026-11-30' }] });
  assert.equal(ok.milestones[0].state, 'reached');
  assert.equal(pulse(ok).tone, 'good');
  const quiet = buildTimeline({ ...data, milestones: [], today: '2027-01-30' });
  assert.match(pulse(quiet).text, /stagne/);
  assert.equal(pulse(buildTimeline({ today: '2026-12-02' })).tone, 'idle');
  const one = pulse(buildTimeline({ points: [{ id: 'x', status: 'open', created_at: '2026-12-02 08:00:00' }], today: '2026-12-02' }));
  assert.match(one.text, /1 ouverte,/, 'singulier');
});

test('étirer une phase, échelle, graduations', () => {
  const p = { start: 10, end: 20 };
  assert.deepEqual(stretchPhase(p, 'start', 25), { start: 20, end: 20 }, 'le début ne dépasse pas la fin');
  assert.deepEqual(stretchPhase(p, 'end', 5), { start: 10, end: 10 });
  assert.deepEqual(stretchPhase(p, 'move', 13), { start: 13, end: 23 });
  const seq = sequencePhases(buildTimeline({ ...data, phases: [...data.phases, { id: 'ph4', label: 'Clôture', sort_order: 3 }] }));
  assert.deepEqual(seq.map((s) => s.id), ['ph3', 'ph4']);
  assert.equal(fromDay(seq[0].start), '2026-12-02', 'à partir d’aujourd’hui, après la dernière phase datée');
  assert.equal(seq[1].start, seq[0].end + 1);
  const t = buildTimeline(data);
  const s = scale(t, 1000);
  assert.equal(s.day(s.x(D('2026-11-15'))), D('2026-11-15'));
  assert.equal(clampDay(t, t.end + 50), t.end);
  assert.ok(ticks(t, 20).length >= 4);
  assert.ok(ticks(t, 3).every((k) => new Date(k.day * 86400000).getUTCDate() === 1));
});

test('migration 056 : jalons supprimés avec la Mission', () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`PRAGMA foreign_keys=ON; CREATE TABLE missions(id TEXT PRIMARY KEY);`);
  sqlite.exec(migration056.sql);
  sqlite.exec(`INSERT INTO missions VALUES('M'); INSERT INTO mission_milestones(id,mission_id,label,due_date) VALUES('j','M','OPR','2026-12-01');`);
  assert.equal(sqlite.prepare('SELECT kind FROM mission_milestones').get().kind, 'milestone');
  sqlite.exec(`DELETE FROM missions`);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM mission_milestones').get().n, 0);
});
