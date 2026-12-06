/**
 * Visite hybridation PAC → feuille Saisie du kit V19 (mêmes cellules).
 * Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from '../node_modules/xlsx/xlsx.mjs';
import { cellulesKitV19, classeurKitV19, TRAME_HYBRIDATION_PAC } from '../missionKitHybridation.js';
import { normalizeFormFields } from '../missionFormEngine.js';
import { FORM_STARTERS } from '../missionFormStarters.js';

const VALEURS = {
  moa: 'BANC Bailleur', installation: 'Chaufferie BANC', date_visite: '2026-12-06',
  conso_annuelles: [{ __ligne: 'Année 1', annee: 2024, gaz: '3131,2', dju: 2124 }, { __ligne: 'Année 2' }, { __ligne: 'Année 3' }],
  ecs_gaz: 0, nb_chaudieres: 4, p_chaudiere: 1040, p_pointe: 2480,
  loi_eau: [{ __ligne: 'Point 1', air: -8, retour: 66 }, { __ligne: 'Point 2', air: 0, retour: 50 }, { __ligne: 'Point 3', air: 20, retour: 30 }],
  prix_elec: [{ __ligne: 'HCH – heures creuses hiver', prix: 131, part: 1 }],
  conso_mensuelles: [{ __ligne: 'Janvier', gaz: 693, dju: 410 }],
};

test('trame hybridation : dans les exemples, tableaux valides', () => {
  assert.ok(FORM_STARTERS.some((s) => s.key === 'hybridation_pac'));
  const fields = normalizeFormFields(TRAME_HYBRIDATION_PAC.fields);
  for (const f of fields.filter((x) => x.type === 'table')) assert.ok(f.columns.length <= 6, f.key);
  assert.equal(fields.find((f) => f.key === 'photo_chaufferie').photoRole, 'vue_chaufferie');
});

test('cellules du kit : adresses de la feuille Saisie, rien d’inventé', () => {
  const c = Object.fromEntries(cellulesKitV19(VALEURS, { site: 'BANC Site' }).map((x) => [x.cellule, x.valeur]));
  assert.equal(c.B5, 'BANC Bailleur');
  assert.equal(c.B6, 'BANC Site');
  assert.deepEqual([c.B13, c.C13, c.D13], [2024, 3131.2, 2124]);
  assert.equal(c.B14, undefined, 'année 2 non saisie : cellule vide');
  assert.equal(c.B17, 0, 'zéro est une valeur');
  assert.deepEqual([c.B29, c.B30, c.B31], [4, 1040, 2480]);
  assert.deepEqual([c.B35, c.C35, c.B37, c.C37], [-8, 66, 20, 30]);
  assert.deepEqual([c.B50, c.C50, c.B49], [131, 1, undefined]);
  assert.deepEqual([c.B80, c.C80], [693, 410]);
  assert.equal(c.B41, undefined);
  assert.equal(c.B8, undefined);
});

test('classeur : Saisie aux mêmes adresses, date Excel, une paire de feuilles par site', () => {
  const wb = classeurKitV19(XLSX, [{ site: 'SST 2', values: VALEURS }, { site: 'SST 10', values: { moa: 'BANC' } }]);
  assert.deepEqual(wb.SheetNames, ['Saisie SST 2', 'Correspondance SST 2', 'Saisie SST 10', 'Correspondance SST 10']);
  const ws = wb.Sheets['Saisie SST 2'];
  assert.equal(ws.C13.v, 3131.2);
  assert.equal(ws.A29.v, 'Nombre de chaudières gaz existantes');
  assert.equal(ws.B9.t, 'n');
  assert.equal(XLSX.SSF.format('yyyy-mm-dd', ws.B9.v), '2026-12-06');
  const un = classeurKitV19(XLSX, [{ site: 'X', values: VALEURS }]);
  assert.deepEqual(un.SheetNames, ['Saisie', 'Correspondance']);
});
