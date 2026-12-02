import test from 'node:test';
import assert from 'node:assert/strict';
import { formatValue, latestValues, layoutPlant, pipeKind, pipePath, shownValues, symbolFor, withPlantIcon } from '../missionPlant.js';

test('pictogramme : choix enregistré, sinon déduit du type', () => {
  assert.equal(symbolFor({ type: 'Chaudière gaz 450 kW' }), 'boiler');
  assert.equal(symbolFor({ type: 'Pompe à chaleur air/eau' }), 'heatpump', 'libellé le plus long d’abord');
  assert.equal(symbolFor({ type: 'Circulateur primaire' }), 'pump');
  assert.equal(symbolFor({ type: 'Truc' }), 'generic');
  assert.equal(symbolFor({ type: 'Pompe', properties_json: '{"plantIcon":"valve"}' }), 'valve');
  assert.equal(symbolFor({ type: 'Pompe', properties_json: 'abîmé' }), 'pump');
  assert.deepEqual(withPlantIcon('{"nominalPowerKw":450}', 'boiler'), { nominalPowerKw: 450, plantIcon: 'boiler' });
});

test('tuyaux et valeurs', () => {
  assert.equal(pipeKind('feeds'), 'hot');
  assert.equal(pipeKind('return'), 'cold');
  assert.equal(pipeKind('measures'), 'signal');
  const values = latestValues([
    { equipment_id: 'e1', type: 'Température départ', value_number: 70, unit: '°C', created_at: '2026-12-01' },
    { equipment_id: 'e1', type: 'Température départ', value_number: 75, unit: '°C', created_at: '2026-12-02' },
    { equipment_id: 'e1', type: 'CO fumées', value_number: 210, unit: 'ppm', created_at: '2026-12-02', anomaly_status: 'to_check' },
    { equipment_id: null, type: 'Libre', value_number: 1 },
  ]).get('e1');
  assert.equal(values.length, 2);
  assert.equal(formatValue(values.find((v) => v.type === 'Température départ')), '75 °C');
  assert.equal(values.find((v) => v.type === 'CO fumées').alert, true);
  assert.equal(shownValues(values).length, 2);
  assert.deepEqual(shownValues(values, ['co fumees']).map((v) => v.type), ['CO fumées']);
  assert.equal(formatValue({ value: 1.234, unit: 'bar' }), '1,23 bar');
});

test('dessin dans le sens de l’eau, sonde à côté, position à la main prioritaire', () => {
  const eq = [{ id: 'b', type: 'Chaudière' }, { id: 'p', type: 'Pompe' }, { id: 'x', type: 'Échangeur' }, { id: 's', type: 'Sonde départ' }, { id: 'v', type: 'Vanne' }];
  const rel = [
    { source_equipment_id: 'b', target_equipment_id: 'p', relation_type: 'feeds' },
    { source_equipment_id: 'p', target_equipment_id: 'x', relation_type: 'feeds' },
    { source_equipment_id: 'x', target_equipment_id: 'b', relation_type: 'return' },
    { source_equipment_id: 's', target_equipment_id: 'p', relation_type: 'measures' },
  ];
  const pos = layoutPlant(eq, rel);
  assert.ok(pos.get('b').x < pos.get('p').x && pos.get('p').x < pos.get('x').x, 'production à gauche');
  assert.equal(pos.get('s').x, pos.get('p').x, 'la sonde dans la colonne de ce qu’elle mesure');
  for (const p of pos.values()) assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1);
  const loop = layoutPlant(eq, [...rel, { source_equipment_id: 'x', target_equipment_id: 'p', relation_type: 'feeds' }]);
  assert.equal(loop.size, eq.length, 'une boucle ne bloque pas le dessin');
  assert.deepEqual(layoutPlant(eq, rel, { overrides: { v: { x: 0.2, y: 0.9 } } }).get('v'), { x: 0.2, y: 0.9, manual: true });
  assert.equal(pipePath({ x: 0, y: 10 }, { x: 100, y: 50 }), 'M0 10 H50 V50 H100');
  assert.equal(pipePath({ x: 0, y: 10 }, { x: 100, y: 10 }, 9), 'M0 19 H59 V19 H100', 'retour en parallèle du départ');
});
