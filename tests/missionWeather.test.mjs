import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWeather, moveIndicator, normalizeWeatherPrefs, sky, toggleIndicator, weatherText } from '../missionWeather.js';

const today = '2026-12-02';
const data = {
  phases: [
    { id: 'f1', label: 'Préparation', status: 'done' },
    { id: 'f2', label: 'Chantier', status: 'active' },
    { id: 'f3', label: 'Réception', status: 'planned' },
    { id: 'f4', label: 'Hors sujet', status: 'skipped' },
  ],
  visits: [
    { id: 'v1', visit_date: '2026-11-20', status: 'completed' },
    { id: 'v2', visit_date: '2026-12-01', status: 'completed' },
  ],
  points: [
    { id: 'p1', type: 'reserve', label: 'Soudure R3', status: 'open', priority: 'Urgent', responsible_company: 'Entreprise B', due_date: '2026-12-06' },
    { id: 'p2', type: 'reserve', label: 'Calorifuge', status: 'open' },
    { id: 'p3', type: 'reserve', label: 'Purgeur', status: 'closed', closed_at: '2026-11-30 10:00:00' },
    { id: 'p4', type: 'information', label: 'Pour info', status: 'open' },
  ],
  actions: [
    { id: 'a1', label: 'Reprise soudure R3', status: 'open', responsible_company: 'Entreprise B', due_date: '2026-12-06' },
    { id: 'a2', label: 'Plan de recollement', status: 'open', due_date: '2026-11-25' },
    { id: 'a3', label: 'Fait', status: 'done', due_date: '2026-11-01' },
    { id: 'a4', label: 'Purgeur (réserve levée)', status: 'open', source_point_id: 'p3', due_date: '2026-11-02' },
  ],
  measures: [
    { id: 'm1', equipment_id: 'b', type: 'CO brûleur', value_number: 210, unit: 'ppm', created_at: '2026-11-20', anomaly_status: 'to_check' },
    { id: 'm2', equipment_id: 'b', type: 'CO brûleur', value_number: 40, unit: 'ppm', created_at: '2026-12-01' },
    { id: 'm3', equipment_id: 'c', type: 'Température départ', value_number: 92.456, unit: '°C', created_at: '2026-12-01', anomaly_status: 'to_check' },
  ],
  progressValues: [{ visit_id: 'v1', value_number: 53 }, { visit_id: 'v2', value_number: 62 }],
  expectedDocuments: [{ id: 'd1', label: 'DOE', status: 'expected', due_date: '2026-11-28' }, { id: 'd2', label: 'PV essais', status: 'received' }],
  milestones: [{ id: 'j1', label: 'OPR', due_date: '2026-12-15' }],
};

test('quatre indicateurs par défaut, calculés depuis les données', () => {
  const w = computeWeather(data, null, today);
  assert.deepEqual(w.shown.map((i) => i.key), ['progress', 'reserves', 'measures', 'nextStep']);
  const { progress, reserves, measures, nextStep } = w.indicators;
  assert.equal(progress.display, '62 %');
  assert.equal(progress.detail, '+9 points depuis la visite précédente');
  assert.equal(reserves.value, 2, 'information exclue, levée exclue');
  assert.equal(reserves.detail, 'dont 1 bloquante, 1 levée cette semaine');
  assert.equal(reserves.tone, 'bad');
  assert.equal(reserves.items[0].label, 'Soudure R3', 'bloquante en tête');
  assert.equal(measures.value, 1, 'seule la dernière valeur de chaque mesure compte');
  assert.equal(measures.detail, 'Température départ 92,46 °C');
  assert.equal(nextStep.display, 'Plan de recollement', 'la plus ancienne échéance d’abord');
  assert.match(nextStep.detail, /en retard depuis le 25 nov\./);
  assert.equal(nextStep.tone, 'bad');
});

test('autres indicateurs : retards, documents, jalon, visites', () => {
  const { actionsLate, documents, milestone, visits } = computeWeather(data, null, today).indicators;
  assert.equal(actionsLate.value, 1);
  assert.equal(documents.value, 1);
  assert.equal(documents.tone, 'bad', 'DOE en retard');
  assert.equal(milestone.display, 'OPR');
  assert.equal(visits.detail, 'dernière il y a 1 jour');
});

test('avancement selon les phases quand rien n’est saisi', () => {
  const p = computeWeather({ ...data, progressValues: [] }, null, today).indicators.progress;
  assert.equal(p.display, '50 %', 'terminée 1 + en cours 0,5 sur 3 (non retenue exclue)');
  assert.match(p.detail, /1\/3 terminée/);
  assert.equal(computeWeather({}, null, today).indicators.progress.tone, 'idle');
});

test('préférences : choix, ordre, objectifs, jamais vide', () => {
  let prefs = normalizeWeatherPrefs('{"shown":["visits","inconnu","reserves"],"targets":{"reserves":3,"nextStep":5,"x":1}}');
  assert.deepEqual(prefs, { shown: ['visits', 'reserves'], targets: { reserves: 3 } });
  assert.deepEqual(normalizeWeatherPrefs('abîmé').shown, ['progress', 'reserves', 'measures', 'nextStep']);
  prefs = moveIndicator(prefs, 'reserves', -1);
  assert.deepEqual(prefs.shown, ['reserves', 'visits']);
  prefs = toggleIndicator(toggleIndicator(prefs, 'visits'), 'reserves');
  assert.deepEqual(prefs.shown, ['reserves'], 'le dernier indicateur reste');
  const w = computeWeather({ ...data, points: data.points.map((p) => ({ ...p, priority: null })) }, { shown: ['reserves'], targets: { reserves: 3 } }, today);
  assert.equal(w.indicators.reserves.tone, 'good', 'objectif à 3 réserves');
  assert.equal(w.sky.kind, 'sun');
});

test('le ciel et le texte à partager', () => {
  const w = computeWeather(data, null, today);
  assert.equal(w.sky.kind, 'storm', 'réserve bloquante + action en retard');
  assert.ok(w.sky.reasons.length >= 2);
  assert.equal(sky([{ tone: 'idle' }]).kind, 'idle');
  assert.equal(sky([{ tone: 'warn', label: 'x', display: '1' }, { tone: 'good' }]).kind, 'partly');
  const text = weatherText('Chantier A', w, today);
  assert.match(text, /^Météo du dossier — Chantier A — 2 déc\. 2026\nOrage\n• Avancement : 62 %/);
});
