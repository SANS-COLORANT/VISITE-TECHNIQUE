import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const screen = readFileSync(new URL('../VisiteScreen.js', import.meta.url), 'utf8');
const capture = readFileSync(new URL('../photoLibreCapture.js', import.meta.url), 'utf8');

test('a quick anomaly keeps the technician on the current tab, with "Voir" on demand', () => {
  const fn = screen.slice(screen.indexOf('const enregistrerAnomalie = async'), screen.indexOf('const tabStatusRef'));
  assert.match(fn, /ajouterRemarqueVisite\(visiteId/);
  assert.match(fn, /label: 'Voir', onPress: \(\) => changerOnglet\('p-remarques'\)/);
  // The only tab change left is inside the "Voir" action.
  assert.equal(fn.match(/changerOnglet\(/g).length, 1);
});

test('a free photo keeps the current tab; the saved toast offers "Voir"', () => {
  const fn = screen.slice(screen.indexOf('const prendrePhotoLibre = async'), screen.indexOf('// Seconde ligne'));
  assert.match(fn, /\{ onVoir: \(\) => changerOnglet\('p-photos'\) \}/);
  assert.equal(fn.match(/changerOnglet\(/g).length, 1);
  assert.match(capture, /typeof options\?\.onVoir === 'function' \? \{ label: 'Voir', onPress: options\.onVoir \} : null/);
  assert.match(capture, /locale uniquement', \{ action: voir \}\)/);
});
