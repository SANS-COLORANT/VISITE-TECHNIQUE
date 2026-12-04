import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { choisirSuivant, creerChaineFocus } from '../focusChain.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('next field follows reading order: same row left to right, then rows below', () => {
  const a = { x: 10, y: 100 }, b = { x: 300, y: 103 }, c = { x: 10, y: 200 }, d = { x: 300, y: 200 };
  assert.equal(choisirSuivant(a, [d, c, b]), b);
  assert.equal(choisirSuivant(b, [a, d, c]), c);
  assert.equal(choisirSuivant(c, [a, b, d]), d);
  assert.equal(choisirSuivant(d, [a, b, c]), null, 'last field: keyboard closes');
});

test('the chain focuses the next mounted, visible input and skips hidden ones', async () => {
  const positions = new Map();
  const field = (name, pos) => {
    const ref = { name, focused: false, current: { focus() { ref.focused = true; } } };
    positions.set(ref, pos);
    return ref;
  };
  const chaine = creerChaineFocus({ mesure: async (ref) => (positions.get(ref) ? { ...positions.get(ref), ref } : null) });
  const compteur = field('compteur', { x: 0, y: 0 });
  const masque = field('section repliée', null);
  const temperature = field('température', { x: 0, y: 300 });
  const retirer = chaine.enregistrer(temperature);
  chaine.enregistrer(compteur);
  chaine.enregistrer(masque);
  assert.equal(await chaine.suivant(compteur), true);
  assert.equal(temperature.focused, true);
  assert.equal(masque.focused, false);
  retirer();
  temperature.focused = false;
  assert.equal(await chaine.suivant(compteur), false, 'unmounted input is no longer a target');
});

test('relevés panel chains meters, tiles; elsewhere inputs are unchanged', () => {
  const kit = read('VisitKit.js');
  assert.match(kit, /const suivant = useChampSuivant\(inputRef\);/);
  assert.match(kit, /ref=\{inputRef\}\s*\{\.\.\.suivant\}/);
  const panel = read('OptimizedRelevesPanel.js');
  assert.match(panel, /return <FocusChainProvider>/);
  assert.match(panel, /<\/FocusChainProvider>;/);
  assert.match(panel, /ref=\{champIndex\}\s*\{\.\.\.suivant\}/);
  const chain = read('focusChain.js');
  assert.match(chain, /chaine \? \{\s*returnKeyType: 'next',\s*blurOnSubmit: false,/);
  assert.match(chain, /: \{\}\), \[chaine, ref\]\)/, 'no provider: no prop added');
});
