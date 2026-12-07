/**
 * Retrouver ses Missions : recherche sans accents, mots dans le désordre,
 * par client, site, type, référence ou année ; types présents classés.
 * Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliser, rechercherMissions, typesPresents } from '../missionRecherche.js';

const LABELS = { diagnostic_chaufferie_ss: 'Diagnostic chaufferie / sous-station', det_chantier: 'Suivi de chantier' };
const typeLabel = (m) => LABELS[m.type] || m.type;
const MISSIONS = [
  { id: 'a', label: 'CEE réseau Nord', client_name: 'Bailleur BANC', type: 'diagnostic_chaufferie_ss', site_names: 'SST Élysée SST Mairie', start_date: '2025-03-01', reference: 'AFF-117' },
  { id: 'b', label: 'Chantier gymnase', client_name: 'Ville BANC', type: 'det_chantier', created_at: '2026-11-02T08:00:00Z' },
  { id: 'c', label: 'CEE réseau Sud', client_name: 'Ville BANC', type: 'diagnostic_chaufferie_ss', created_at: '2026-10-01', last_visit_at: '2026-12-01T09:00:00Z' },
];

test('recherche : accents et ordre des mots ignorés, site, année, référence', () => {
  const ids = (q) => rechercherMissions(MISSIONS, q, typeLabel).map((m) => m.id);
  assert.deepEqual(ids('elysee'), ['a'], 'site, sans accent');
  assert.deepEqual(ids('banc cee 2025'), ['a']);
  assert.deepEqual(ids('ville sous-station'), ['c'], 'libellé du type');
  assert.deepEqual(ids('aff-117'), ['a']);
  assert.deepEqual(ids('2026'), ['b', 'c']);
  assert.deepEqual(ids('  '), ['a', 'b', 'c']);
  assert.deepEqual(ids('cee chantier'), [], 'tous les mots doivent y être');
  assert.equal(normaliser('L’Été'), 'l ete');
});

test('types présents : du plus employé au moins employé', () => {
  assert.deepEqual(typesPresents(MISSIONS, typeLabel).map((t) => [t.type, t.count]), [['diagnostic_chaufferie_ss', 2], ['det_chantier', 1]]);
});
