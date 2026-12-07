/** Une année s'affiche « 2024 », pas « 2 024 », dans les fiches et le rapport. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { estAnnee, formatFieldValue, formatTableCell } from '../missionFormEngine.js';

test('année sans séparateur de milliers, autres nombres inchangés', () => {
  assert.equal(formatFieldValue({ type: 'number', label: 'Année de raccordement', key: 'annee_raccordement' }, 1998), '1998');
  assert.equal(formatTableCell({ type: 'number', label: 'Année civile', key: 'annee' }, 2024), '2024');
  assert.equal(formatFieldValue({ type: 'number', label: 'Construit en', key: 'year_built' }, 1975), '1975');
  assert.equal(formatFieldValue({ type: 'number', label: 'Nombre de logements', key: 'nb' }, 1200).replace(/\s/g, ' '), '1 200');
  assert.equal(formatFieldValue({ type: 'number', label: 'Consommations annuelles', key: 'conso' }, 2024).replace(/\s/g, ' '), '2 024');
  assert.equal(estAnnee({ label: 'Année civile' }, 20245), false);
  assert.equal(estAnnee({ label: 'Année civile' }, 2024.5), false);
});
