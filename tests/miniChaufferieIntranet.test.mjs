import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isMiniChaufferieTrame, miniChaufferieCriterionTarget, miniChaufferieSiteComposite,
  miniChaufferieSourceKeys, MINI_CHAUFFERIE_EXTRA_FIELDS, MINI_CHAUFFERIE_PANEL_ID,
  MINI_CHAUFFERIE_NETWORK_CAPACITY,
  assertMiniChaufferiePreparation, miniChaufferieImportedReading,
} from '../miniChaufferieIntranet.js';
import { canonicalSectionCode } from '../intranetStorageAliases.js';

const remote = JSON.parse(fs.readFileSync(new URL('./fixtures/miniChaufferieRemote.json', import.meta.url), 'utf8'));
const branches = remote.categories.flatMap(category => category.sousCategories.flatMap(subCategory =>
  subCategory.criteres.map(criterion => ({ category, subCategory, criterion }))));
const target = (category, subCategory, nom, avisApplicable = true) => miniChaufferieCriterionTarget(
  remote, category, subCategory, { nom, avisApplicable });
const key = (section, cle) => `${canonicalSectionCode('p-infos', section)}||${cle}`;

test('all 113 published branches resolve independently of numeric IDs and order', () => {
  assert.equal(branches.length, 113);
  for (const { category, subCategory, criterion } of [...branches].reverse()) {
    const result = miniChaufferieCriterionTarget(remote, category, subCategory, criterion);
    assert.ok(result, `${category.nom} / ${subCategory.nom} / ${criterion.nom}`);
    assert.deepEqual(miniChaufferieCriterionTarget({ ...remote, id: 70001 },
      { ...category, id: 70002 }, { ...subCategory, id: 70003 }, { ...criterion, id: 70004 }), result);
  }
  const networks = branches.map(row => miniChaufferieCriterionTarget(remote, row.category, row.subCategory, row.criterion))
    .filter(row => row.kind === 'network');
  assert.equal(networks.length, 30);
  assert.equal(MINI_CHAUFFERIE_NETWORK_CAPACITY, 5);
  assert.deepEqual([...new Set(networks.map(row => row.networkSlot))], [1, 2, 3, 4, 5]);
});

test('the contract never activates for ICPE, REMAR, a numeric ID alone or an unknown variant', () => {
  assert.equal(isMiniChaufferieTrame({ nom: 'mini-chaufferie' }), true);
  assert.equal(isMiniChaufferieTrame({ trame: { nom: ' MINI CHAUFFERIE ' } }), true);
  for (const nom of ['ICPE', 'REMAR COMPLÈTE', 'MINI-CHAUFFERIE ÉTENDUE', '']) {
    assert.equal(isMiniChaufferieTrame({ id: 12, nom }), false);
    assert.equal(miniChaufferieCriterionTarget({ id: 12, nom }, 'CONFORMITÉ CHAUFFAGE & ECS',
      'Désemboueur', { nom: 'Type', avisApplicable: true }), null);
  }
});

test('a new criterion, a changed context or a changed opinion contract remains unsupported', () => {
  assert.equal(target('CONFORMITÉ CHAUFFAGE & ECS', 'Désemboueur', 'Critère futur'), null);
  assert.equal(target('CONFORMITÉ LOCAL MINI CHAUFFERIE', 'Désemboueur', 'Type'), null);
  assert.equal(target('CONFORMITÉ CHAUFFAGE & ECS', 'Désemboueur', 'Type', false), null);
  assert.equal(target('CONFORMITÉ CHAUFFAGE & ECS', 'Désemboueur', 'Marque', true), null);
  assert.equal(miniChaufferieCriterionTarget(remote, 'CONFORMITÉ CHAUFFAGE & ECS',
    'Désemboueur', { nom: 'Type' }), null);
});

test('gas and electricity cutoffs keep distinct ICPE controls', () => {
  const gas = target('CONFORMITÉ LOCAL MINI CHAUFFERIE', 'Coupure gaz extérieur', 'Coffret');
  const electricity = target('CONFORMITÉ LOCAL MINI CHAUFFERIE', 'Coupure extérieure électrique', 'Coffret');
  assert.equal(gas.section, 'Coupure extérieure combustible');
  assert.equal(electricity.section, 'Coupure extérieure électrique');
  assert.notEqual(gas.sectionCode, electricity.sectionCode);
});

test('generic Type, Emplacement and annual checks cannot steal a different equipment observation', () => {
  const sludge = target('CONFORMITÉ CHAUFFAGE & ECS', 'Désemboueur', 'Type');
  const fumes = target('CONFORMITÉ CHAUFFAGE & ECS', 'Conduits de fumées', 'Type');
  const disconnector = target('CONFORMITÉ CHAUFFAGE & ECS', 'Disconnecteur', 'Type de disconnection');
  assert.equal(sludge.panelId, MINI_CHAUFFERIE_PANEL_ID);
  assert.equal(sludge.section, 'Désemboueur');
  assert.equal(fumes.panelId, 'p-conf-chauffage');
  assert.equal(disconnector.panelId, MINI_CHAUFFERIE_PANEL_ID);
  assert.equal(disconnector.section, 'Disconnecteur');
  const annual = ['Compteur de chaleur', 'Disconnecteur', "Analyse d'eau chauffage"]
    .map(section => target('CONFORMITÉ CHAUFFAGE & ECS', section, 'Contrôle (1/an)').sectionCode);
  assert.equal(new Set(annual).size, 3);
});

test('meters keep their current measurement source and a separately editable opinion', () => {
  const energy = target('COMPTEUR & TEMPÉRATURE', 'Compteur', "Compteur d'énergie (MWh)");
  assert.equal(energy.type, 'champ');
  assert.equal(energy.cle, 'Index compteur énergie (MWh)');
  assert.equal(energy.sectionCode, 'releves.compteurs');
  assert.equal(energy.meterSource, true);
  assert.equal(energy.opinionSource.type, 'controle');
  assert.equal(energy.opinionSource.panelId, MINI_CHAUFFERIE_PANEL_ID);
  assert.ok(MINI_CHAUFFERIE_EXTRA_FIELDS.includes(energy.opinionSource));
  const gas = target('COMPTEUR & TEMPÉRATURE', 'Compteur', 'Compteur Gaz (m³)', false);
  assert.equal(gas.opinionSource, null);
  assert.equal(gas.requiresVolumeUnit, true);
  assert.equal(gas.unit, 'm³');
  const keys = miniChaufferieSourceKeys(energy);
  assert.ok(keys.champs.includes('releves.compteurs||Index compteur énergie (MWh)'));
  assert.ok(keys.controles.includes(`${energy.opinionSource.sectionCode}||${energy.opinionSource.cle}`));
});

test('heating and ECS temperatures use the exact durable storage key; outdoor is independent', () => {
  const heating = target('COMPTEUR & TEMPÉRATURE', 'Température chaufferie', 'Chauffage aller (°C)');
  const ecs = target('COMPTEUR & TEMPÉRATURE', 'Température chaufferie', 'ECS départ (°C)');
  const outdoor = target('COMPTEUR & TEMPÉRATURE', 'Température chaufferie', 'Extérieur (°C)');
  assert.equal(heating.cle, 'CHAUFFAGE: T° départ (°C)');
  assert.equal(ecs.cle, 'EAU CHAUDE SANITAIRE: T° départ (°C) ');
  assert.equal(outdoor.panelId, MINI_CHAUFFERIE_PANEL_ID);
  assert.equal(outdoor.temperature, true);
  assert.equal(outdoor.type, 'controle');
  const keys = miniChaufferieSourceKeys(ecs);
  assert.ok(keys.champs.includes('releves.temperatures||EAU CHAUDE SANITAIRE: T° départ (°C) '));
  assert.ok(keys.controles.includes('releves.temperatures||EAU CHAUDE SANITAIRE: T° départ (°C) '));
});

test('the composite retains unsplit legacy text and explicitly entered counts without guessing a surface', () => {
  const legacyKey = key('Informations générales', 'Nbr de bât / lgt');
  const buildingsKey = key('Informations générales', 'Nombre de bâtiments');
  const housingKey = key('Informations générales', 'Nombre de logements');
  const store = new Map([[legacyKey, 'Bâtiment atelier / 870 m²'], [buildingsKey, '2'], [housingKey, '0']]);
  const result = miniChaufferieSiteComposite(store);
  assert.equal(result.value, 'Bâtiments / logements (saisie ICPE) : Bâtiment atelier / 870 m²\nNombre de bâtiments : 2\nNombre de logements : 0');
  assert.deepEqual(result.consumedKeys, [legacyKey, buildingsKey, housingKey]);
  assert.equal(store.get(legacyKey), 'Bâtiment atelier / 870 m²');
});

test('an explicit composite edit, including clearing, wins over stale legacy fields', () => {
  const mapping = target('INFORMATION GÉNÉRALE CHAUFFERIE', 'Informations du site', 'Nb bâtiment, nb logement & surface', false);
  const ownKey = `${mapping.sectionCode}||${mapping.cle}`;
  const oldKey = key('Informations générales', 'Nbr de bât / lgt');
  for (const value of ['Saisie mixte exacte : 4 bâtiments, 5 500 m²', '', null, '/']) {
    const result = miniChaufferieSiteComposite(new Map([[oldKey, 'Ancienne information'], [ownKey, value]]));
    assert.equal(result.value, value && value !== '/' ? value : null);
    assert.deepEqual(result.consumedKeys, [ownKey]);
  }
  assert.deepEqual(miniChaufferieSiteComposite([]), { value: null, consumedKeys: [] });
});

test('UI fields and lookup targets share immutable, unique SQLite coordinates', () => {
  const coordinates = MINI_CHAUFFERIE_EXTRA_FIELDS.map(field => `${field.sectionCode}||${field.cle}`);
  assert.equal(coordinates.length, 21);
  assert.equal(new Set(coordinates).size, coordinates.length);
  for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) {
    assert.equal(field.sectionCode, canonicalSectionCode(field.panelId, field.section));
    assert.ok(Object.isFrozen(field));
    assert.match(field.semanticKey, /^mini_chaufferie\./);
  }
});

test('preparation checks unknown paths, duplicate paths and changed opinions before visit creation', () => {
  assert.doesNotThrow(() => assertMiniChaufferiePreparation(remote));
  assert.doesNotThrow(() => assertMiniChaufferiePreparation({ nom: 'ICPE', categories: [] }));
  const subset = structuredClone(remote);
  subset.categories = [subset.categories[0]];
  assert.doesNotThrow(() => assertMiniChaufferiePreparation(subset));
  const duplicate = structuredClone(remote);
  const first = duplicate.categories[0].sousCategories[0].criteres[0];
  duplicate.categories[0].sousCategories[0].criteres.push({ ...first, id: 888888 });
  assert.throws(() => assertMiniChaufferiePreparation(duplicate), error =>
    error.code === 'mini_chaufferie_unsupported_schema' && error.issues.some(issue => /plusieurs fois/.test(issue)));
  const changed = structuredClone(remote);
  changed.categories[0].sousCategories[0].criteres[0].avisApplicable = true;
  assert.throws(() => assertMiniChaufferiePreparation(changed), { code: 'mini_chaufferie_unsupported_schema' });
  assert.throws(() => assertMiniChaufferiePreparation({ nom: 'MINI-CHAUFFERIE', categories: [] }),
    { code: 'mini_chaufferie_unsupported_schema' });
});

test('imported meters separate numeric lines from observations and preserve explicit units', () => {
  const meter = target('COMPTEUR & TEMPÉRATURE', 'Compteur', "Compteur d'énergie (MWh)");
  const reading = miniChaufferieImportedReading(meter, 'Principal : 0 MWh\nAnnexe : 12,5 kWh\nAfficheur à surveiller\n2 lignes observées');
  assert.equal(reading.valeur, '0');
  assert.deepEqual(reading.readings.map(row => [row.label, row.valeur, row.unite]),
    [['Principal', '0', 'MWh'], ['Annexe', '12,5', 'kWh']]);
  assert.equal(reading.commentaire, 'Afficheur à surveiller\n2 lignes observées');
  assert.equal(miniChaufferieImportedReading(meter, 'Mesure non relevée').readings.length, 0);
  assert.equal(miniChaufferieImportedReading(meter, '/').commentaire, null);
  const gas = target('COMPTEUR & TEMPÉRATURE', 'Compteur', 'Compteur Gaz (m³)', false);
  assert.equal(miniChaufferieImportedReading(gas, '123').readings[0].unite, 'm³');
  assert.equal(miniChaufferieImportedReading(gas, '20 L').readings[0].unite, 'L');
});

test('temperatures including outdoor keep zero, extra readings and the exact observation', () => {
  const heating = target('COMPTEUR & TEMPÉRATURE', 'Température chaufferie', 'Chauffage aller (°C)');
  const reading = miniChaufferieImportedReading(heating, 'Départ : 0 °C\nDépart 2 : 61,5 °C\nPompe arrêtée\n2 points de contrôle');
  assert.equal(reading.valeur, '0');
  assert.deepEqual(reading.points, [{ libelle: 'Chauffage · Départ 2', valeur: '61,5', unite: '°C' }]);
  assert.equal(reading.commentaire, 'Pompe arrêtée\n2 points de contrôle');
  const outdoor = target('COMPTEUR & TEMPÉRATURE', 'Température chaufferie', 'Extérieur (°C)');
  assert.equal(miniChaufferieImportedReading(outdoor, '-2 °C\nSonde extérieure').valeur, '-2');
  assert.equal(miniChaufferieImportedReading(outdoor, '-2 °C\nSonde extérieure').commentaire, 'Sonde extérieure');
});
