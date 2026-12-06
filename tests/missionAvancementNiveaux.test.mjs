/**
 * Réseau de froid, du primaire aux terminaux : dernier avancement par niveau.
 * Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancementGlobal, avancementParNiveau, NIVEAUX_FROID, sectionAvancementNiveaux, TRAME_FROID } from '../missionAvancementNiveaux.js';
import { normalizeFormFields } from '../missionFormEngine.js';
import { FORM_STARTERS } from '../missionFormStarters.js';

const fiche = (date, rows, essais = []) => ({ values_json: JSON.stringify({ date_visite: date, avancement_niveaux: rows, essais_niveaux: essais }) });
const L = NIVEAUX_FROID;

test('modèle froid : dans les exemples, après le suivi de travaux, tableaux valides', () => {
  assert.equal(FORM_STARTERS[0].key, 'suivi_travaux');
  assert.ok(FORM_STARTERS.some((s) => s.key === 'froid_primaire_terminaux'));
  const fields = normalizeFormFields(TRAME_FROID.fields);
  assert.equal(fields.find((f) => f.key === 'avancement_niveaux').rowLabels.length, 4);
  assert.equal(fields.find((f) => f.key === 'essais_niveaux').columns.length, 5);
});

test('dernier relevé de chaque niveau, même s’il date d’une visite plus ancienne', () => {
  const entries = [
    fiche('2026-11-20', [{ __ligne: L[0], avancement: 100, etat: 'Terminé', entreprise: 'BANC Réseaux' }, { __ligne: L[1], avancement: 40, etat: 'En cours' }, { __ligne: L[2] }, { __ligne: L[3] }],
      [{ __ligne: L[0], pression: 'Fait', rincage: 'Fait' }]),
    fiche('2026-12-04', [{ __ligne: L[0] }, { __ligne: L[1], avancement: 70, etat: 'En cours' }, { __ligne: L[2], avancement: 10, etat: 'En cours' }, { __ligne: L[3] }]),
  ];
  const n = avancementParNiveau(entries);
  assert.deepEqual(n.map((x) => [x.avancement, x.date]), [[100, '2026-11-20'], [70, '2026-12-04'], [10, '2026-12-04'], [null, '']]);
  assert.equal(n[0].essais, 'pression : fait · rinçage : fait');
  assert.equal(avancementGlobal(n), 60);
  const section = sectionAvancementNiveaux(entries);
  assert.equal(section.content[1].rows[3][1], '', 'niveau non renseigné : case vide, pas de tiret');
  assert.match(section.content[0].text, /60 %/);
});

test('rien de renseigné : pas de section', () => {
  assert.equal(sectionAvancementNiveaux([fiche('2026-12-01', [{ __ligne: L[0] }])]), null);
  assert.equal(sectionAvancementNiveaux([]), null);
});

test('rapport : date du relevé en JJ/MM/AAAA', () => {
  const s = sectionAvancementNiveaux([fiche('2026-12-04', [{ __ligne: L[0], avancement: 50, etat: 'En cours' }])]);
  assert.equal(s.content.find((b) => b.type === 'table').rows[0][5], '04/12/2026');
});
