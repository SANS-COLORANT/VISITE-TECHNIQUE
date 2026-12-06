/**
 * Missions épurée (06/12/2026) : moins de choix à l'écran, rien de supprimé.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHEET_ADVANCED_TOOLS, SHEET_TOOLS } from '../missionSheetRegistry.js';
import { availableSheetTools } from '../missionSheetLayout.js';
import { getMissionCapabilities } from '../missionRecipes.js';
import { mesTypesMission } from '../missionMesTypes.js';
import { PHOTO_HORS_RAPPORT, photoDansRapport } from '../missionPhotoAnnotee.js';

const source = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('outils avancés : clés connues, au plus 15 outils visibles d’emblée, rien de retiré du registre', () => {
  const keys = new Set(SHEET_TOOLS.map((tool) => tool.key));
  for (const key of SHEET_ADVANCED_TOOLS) assert.ok(keys.has(key), key);
  assert.equal(SHEET_TOOLS.length, 35);
  for (const [family, type] of [['etude_audit', 'diagnostic_chaufferie_ss'], ['travaux_chantier', 'opr_reception'], ['campagne_multisites', 'campagne_mesures']]) {
    const visible = availableSheetTools(getMissionCapabilities(family, type)).filter((key) => !SHEET_ADVANCED_TOOLS.includes(key));
    assert.ok(visible.length <= 15, `${type} : ${visible.length} outils visibles`);
  }
  const sheet = source('MissionSheetSheets.js');
  assert.match(sheet, /Outils avancés · \$\{advancedCount\}/);
  assert.match(sheet, /!pinnedTools\.includes\(tool\.key\)/, 'un outil épinglé reste visible');
});

test('photos : une seule règle « Dans le rapport », les photos existantes restent incluses', () => {
  assert.equal(photoDansRapport({ visibility: 'internal' }), true);
  assert.equal(photoDansRapport({ visibility: 'report' }), true);
  assert.equal(photoDansRapport({}), true);
  assert.equal(photoDansRapport({ visibility: PHOTO_HORS_RAPPORT }), false);
  assert.match(source('missionReportDb.js'), /COALESCE\(p\.visibility,''\)<>'excluded'/);
  assert.match(source('missionPhotoAlbumExport.js'), /rows\.filter\(photoDansRapport\)/);
  assert.match(source('missionMediaDb.js'), /'excluded'\]/);
  const screen = source('MissionPhotoAnnotationScreen.js');
  assert.equal((screen.match(/exportAlbum\('/g) || []).length, 3, 'les trois albums restent accessibles');
  assert.equal((screen.match(/>\{exportingAlbum \? 'Album…' : 'Album photos'\}</g) || []).length, 1, 'un seul bouton Album');
});

test('types de Mission : les miens d’abord, du plus employé au moins employé', () => {
  const families = [
    { key: 'etude_audit', types: [['audit_energetique', 'Audit énergétique'], ['diagnostic_chaufferie_ss', 'Diagnostic chaufferie']] },
    { key: 'travaux_chantier', types: [['opr_reception', 'OPR / réception']] },
  ];
  const rows = [
    { family: 'etude_audit', type: 'audit_energetique', n: 1, last: '2026-12-01' },
    { family: 'travaux_chantier', type: 'opr_reception', n: 3, last: '2026-11-01' },
    { family: 'etude_audit', type: 'diagnostic_chaufferie_ss', n: 1, last: '2026-12-05' },
    { family: 'x', type: 'type_disparu', n: 9, last: '2026-12-06' },
  ];
  const out = mesTypesMission(rows, families);
  assert.deepEqual(out.map((item) => item.type), ['opr_reception', 'diagnostic_chaufferie_ss', 'audit_energetique']);
  assert.equal(out[0].family, 'travaux_chantier');
  assert.deepEqual(mesTypesMission(null, families), []);
  assert.equal(mesTypesMission(rows, families, 1).length, 1);
  assert.match(source('MissionCreateScreen.js'), /Autres types de Mission/);
});

test('visite : un seul bouton Photo, un seul « Terminer la visite », raccourcis repliés', () => {
  const visit = source('MissionVisitScreen.js');
  assert.doesNotMatch(visit, />Fin de visite</);
  assert.equal((visit.match(/onPress=\{complete\}/g) || []).length, 1);
  assert.doesNotMatch(visit, /onPress=\{addPhoto\}/, 'la photo se prend par la barre du bas');
  assert.match(visit, /plusTerrain && \(playbook\.measures/);
  assert.match(visit, /niveauOuvert \? <>/);
});

test('tableau de bord : imports regroupés, filtres sans doublon', () => {
  const home = source('MissionsHomeScreen.js');
  assert.doesNotMatch(home, /HeroStat/);
  assert.match(home, /'Importer…'/);
  for (const label of ['Importer Excel', 'Restaurer ZIP', 'Modèle ChatGPT']) assert.ok(home.includes(label), label);
});
