import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../PersistentControleGenerique.js', import.meta.url), 'utf8');

test('on a tablet the five avis are on the control row (one tap, DESIGN_SYSTEM.md)', () => {
  assert.match(src, /const LARGEUR_CINQ_AVIS = 700;/);
  assert.match(src, /const cinqAvis = largeurFenetre >= LARGEUR_CINQ_AVIS;/);
  assert.match(src, /\{cinqAvis \? AVIS_SECONDAIRES\.map\(\(opt\) => boutonAvis\(opt, \{ width: 46 \}\)\) : <TouchableOpacity/);
  assert.match(src, /\{autresAvis && !cinqAvis \? <View/);
});

test('the five values stay distinct and nothing is chosen automatically', () => {
  assert.match(src, /const AVIS_OPTIONS = \['S', 'N\.S', 'N\.R', 'S\.O', 'N\.V'\];/);
  assert.match(src, /const AVIS_SECONDAIRES = \['N\.R', 'S\.O', 'N\.V'\];/);
  // Every row button still goes through the explicit tap handler.
  assert.match(src, /onPress=\{onPress \|\| \(\(\) => choisirAvisRapide\(opt\)\)\}/);
});
