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
  assert.ok(fn.includes("onVoir: activeTab !== 'p-photos' && tabsReels.includes('p-photos') ? () => changerOnglet('p-photos') : null,"));
  assert.equal(fn.match(/changerOnglet\(/g).length, 1);
  assert.match(capture, /typeof options\?\.onVoir === 'function' \? \{ label: 'Voir', onPress: options\.onVoir \} : null/);
  assert.match(capture, /locale uniquement', \{ action: voir \}\)/);
});

test('a free photo is labelled with the tab it was taken on, except Photos and Remarques', async () => {
  const src = readFileSync(new URL('../VisiteScreen.js', import.meta.url), 'utf8');
  assert.ok(src.includes("const ONGLETS_SANS_LIBELLE_PHOTO = new Set(['p-photos', 'p-remarques']);"));
  assert.ok(src.includes('labelLibre: activeTab && !ONGLETS_SANS_LIBELLE_PHOTO.has(activeTab) && panelLabels[activeTab] ? `Libre · ${panelLabels[activeTab]}` : null,'));
  const expr = capture.match(/const labelLibre = (.+);/)[1];
  const nettoyer = new Function('options', 'return ' + expr);
  assert.equal(nettoyer({ labelLibre: 'Libre · Pompes||x\nb' }), 'Libre · Pompes x b', 'no "||" can reach the stored label');
  assert.equal(nettoyer(null), '');
  assert.equal(nettoyer({ labelLibre: 'x'.repeat(300) }).length, 120);
  assert.match(capture, /: \(labelLibre \|\| 'Libre'\);/);
});
