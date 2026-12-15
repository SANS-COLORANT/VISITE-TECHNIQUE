import test from 'node:test';
import assert from 'node:assert/strict';
import { commentaireControleVide, commentaireSatisfaisantControle, commentairePourAvisS,
  estCommentaireAutomatiqueControle, peutCompleterAvisS } from '../controlPositiveComment.js';

const field = { cle: 'Accessibilité', type: 'controle' };
const sectionCode = 'conf-local.partie_local';
const positif = 'Accessibilité : état satisfaisant au contrôle.';
const choose = (commentaire, avis = null, override = {}) =>
  commentairePourAvisS({ field, sectionCode, avis, commentaire, ...override });

test('one explicit S generates a contextual observation from the field label', () => {
  for (const empty of [null, undefined, '', ' \n ', '/']) assert.equal(choose(empty), positif);
  assert.equal(commentaireSatisfaisantControle({ ...field, label: 'Accès au local' }, sectionCode),
    'Accès au local : état satisfaisant au contrôle.');
  assert.equal(commentaireSatisfaisantControle(null, sectionCode), '');
});

test('the official positive preset wins over the generic wording', () => {
  const specific = { ...field, presets: { S: [{ commentaire: 'Accès dégagé et praticable.' }] } };
  assert.equal(choose('', null, { field: specific }), 'Accès dégagé et praticable.');
  assert.equal(estCommentaireAutomatiqueControle(specific, sectionCode, 'Accès dégagé et praticable.'), true);
});

test('free observations are kept verbatim, including multiline text and zero', () => {
  for (const text of [' Accès par le gardien\nClé disponible ', 0, '0', '62,5 °C', '3 bar']) {
    for (const avis of [null, 'S', 'S.O', 'N.R', 'N.V']) assert.equal(choose(text, avis), text);
  }
  for (const value of [0, '0', '62,5 °C', '3 bar', '1 234,5 MWh', '1\u202f234,5 MWh',
    'Compteur 1 : 0 MWh\nCompteur 2 : 1 234,5 MWh', '07/03/2026', '2026-03-07']) {
    assert.equal(choose(value, 'N.S'), value);
  }
});

test('an old anomaly or a former automatic non-S label is replaced on explicit S', () => {
  assert.equal(choose('Accès encombré', 'N.S'), positif);
  assert.equal(choose('Sans objet', 'S.O'), positif);
  assert.equal(choose('Non visible', 'N.V'), positif);
  assert.equal(choose('Accessibilité : contrôle non réalisé, motif à préciser.', 'N.R'), positif);
  assert.equal(choose('Accessibilité : sans objet pour cette installation.', null),
    'Accessibilité : sans objet pour cette installation.');
});

test('numeric storage stays a measurement and no value/date is manufactured', () => {
  const numericFields = [{ ...field, temperature: true }, { ...field, numericIndex: true },
    { ...field, meterSource: true }, { ...field, numeric: { min: 0, max: 10 } },
    { ...field, type: 'champ' }];
  for (const measuredField of numericFields) {
    assert.equal(choose('', null, { field: measuredField }), '');
    assert.equal(choose('0\n62,5 °C', 'N.S', { field: measuredField }), '0\n62,5 °C');
  }
  for (const section of ['releves.temperatures_et_ph', 'releves.compteurs', 'remar-releves.compteurs']) {
    assert.equal(choose('', null, { sectionCode: section }), '');
  }
  const annual = { cle: 'Contrôle 4/400 kW', type: 'controle' };
  assert.equal(commentaireSatisfaisantControle(annual, 'mini-chaufferie.controle_chaudiere'),
    'Contrôle 4/400 kW : état satisfaisant au contrôle.');
});

test('bulk S completes blank opinions and existing blank S, respecting all other states', () => {
  for (const avis of [null, undefined, '', ' ', 'S']) {
    assert.equal(peutCompleterAvisS({ field, sectionCode, avis, commentaire: '/' }), true);
  }
  for (const avis of ['N.S', 'S.O', 'N.R', 'N.V']) {
    assert.equal(peutCompleterAvisS({ field, sectionCode, avis, commentaire: '' }), false);
  }
  assert.equal(peutCompleterAvisS({ field, sectionCode, avis: null, commentaire: 'Note libre' }), true);
  assert.equal(peutCompleterAvisS({ field, sectionCode, avis: 'S', commentaire: 'Note libre' }), false);
  assert.equal(peutCompleterAvisS({ field: { ...field, temperature: true }, sectionCode, avis: 'S', commentaire: '' }), false);
  assert.equal(peutCompleterAvisS({ field: { ...field, type: 'champ' }, sectionCode, avis: null }), false);
});

test('known generated text can be identified without classifying a free observation as automatic', () => {
  assert.equal(estCommentaireAutomatiqueControle(field, sectionCode, positif), true);
  assert.equal(estCommentaireAutomatiqueControle(field, sectionCode, 'Correct'), true);
  assert.equal(estCommentaireAutomatiqueControle(field, sectionCode, 'Correct, clé chez le gardien'), false);
  for (const value of [0, '0', '0 °C']) assert.equal(commentaireControleVide(value), false);
});
