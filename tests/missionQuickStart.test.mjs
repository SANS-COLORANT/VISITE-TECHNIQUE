import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUICK_INTENTS, buildHabitRow, defaultMissionLabel, familyOfType, guessMissionType, planQuickSites } from '../missionQuickStart.js';

// MISSION_FAMILIES is read from source (missionsDb.js imports the native SQLite module).
const src = readFileSync(new URL('../missionsDb.js', import.meta.url), 'utf8');
const block = src.replace(/\r\n/g, '\n').match(/export const MISSION_FAMILIES = Object\.freeze\((\[[\s\S]*?\])\);\n/)[1];
const FAMILIES = Function(`return (${block});`)();
const ALL_TYPES = new Set(FAMILIES.flatMap((f) => f.types.map(([key]) => key)));

test('chaque intention mène à des types existants', () => {
  assert.ok(QUICK_INTENTS.length >= 6 && QUICK_INTENTS.length <= 8);
  for (const intent of QUICK_INTENTS) {
    assert.ok(intent.types.length >= 1, intent.key);
    for (const type of intent.types) assert.ok(ALL_TYPES.has(type), `${intent.key} → ${type} inconnu`);
  }
  assert.ok(ALL_TYPES.has('chaufferie_neuve') && ALL_TYPES.has('reseau_enterre'));
  assert.equal(familyOfType('reseau_enterre', FAMILIES), 'travaux_chantier');
});

test('objet libre → type le plus proche, sinon rien d’imposé', () => {
  assert.equal(guessMissionType('Suivi réseau enterré ZAC Est', FAMILIES), 'reseau_enterre');
  assert.equal(guessMissionType('Création nouvelle chaufferie collège', FAMILIES), 'chaufferie_neuve');
  assert.equal(guessMissionType('OPR bâtiment B', FAMILIES), 'opr_reception');
  assert.equal(guessMissionType('Sinistre dégât des eaux', FAMILIES), 'expertise_sinistre');
  assert.equal(guessMissionType('Pose de la première pierre', FAMILIES), null);
  assert.equal(guessMissionType('', FAMILIES), null);
});

test('« Comme d’habitude » : modèles utilisés puis derniers types, sans doublon', () => {
  const row = buildHabitRow({
    models: [{ id: 'm1', label: 'OPR maison', type: 'opr_reception', use_count: 4 }, { id: 'm2', label: 'Jamais', use_count: 0 }],
    missions: [
      { id: 'a', type: 'det_chantier', updated_at: '2026-12-01' },
      { id: 'b', type: 'det_chantier', updated_at: '2026-11-30' },
      { id: 'c', type: 'reseau_enterre', updated_at: '2026-11-29' },
      { id: 'd', type: null, updated_at: '2026-12-02' },
    ],
  });
  assert.deepEqual(row.map((r) => r.key), ['model:m1', 'type:det_chantier', 'type:reseau_enterre']);
});

test('sites de la touche 2 : vides ignorés, client de Mission seulement s’il est commun', () => {
  assert.deepEqual(planQuickSites([{ name: ' ', client: 'A' }]).sites, []);
  assert.equal(planQuickSites([{ name: 'SST 1', client: 'A' }, { name: 'SST 2', client: 'a' }]).missionClient, 'A');
  assert.equal(planQuickSites([{ name: 'SST 1', client: 'A' }, { name: 'SST 2', client: 'B' }]).missionClient, null);
  assert.equal(planQuickSites([{ name: 'SST 1', client: 'A' }, { name: 'SST 2', client: '' }]).missionClient, null);
  assert.equal(defaultMissionLabel('Réseau de chaleur enterré', [{ name: 'SST 1' }, { name: 'SST 2' }], new Date(2026, 11, 2)), 'Réseau de chaleur enterré · SST 1 +1 · 02/12');
});
