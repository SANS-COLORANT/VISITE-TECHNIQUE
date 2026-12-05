import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const racine = new URL('..', import.meta.url);
const plugin = require('../plugins/withMetraSharedObjectRegistryFix.js');

function sourceInstallee() {
  return readFileSync(plugin.registryPath(racine.pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'utf8');
}

test('both registry reads are locked after the patch (expo/expo#50939)', () => {
  const avant = sourceInstallee().replace(/\r\n/g, '\n');
  const apres = plugin.patchRegistrySource(avant);
  const toNative = apres.slice(apres.indexOf('internal fun toNativeObject(id: SharedObjectId)'), apres.indexOf('internal fun toNativeObjectOrNull(id: SharedObjectId)'));
  assert.match(toNative, /synchronized\(this\) \{\s*pairs\[id\.ensureWasNotRelease\(\)\]\?\.first\s*\}/);
  const fromJs = apres.slice(apres.indexOf('internal fun toNativeObjectOrNull(js: JavaScriptObject)'), apres.indexOf('internal fun toJavaScriptObjectOrNull'));
  assert.match(fromJs, /return synchronized\(this\) \{\s*pairs\[id\]\?\.first\s*\}/);
  // Nothing else changes: undoing the two edits gives the installed file back.
  let retour = apres;
  for (const { before, after } of plugin.PATCHES) retour = retour.replace(after, before);
  assert.equal(retour, avant);
  assert.equal((apres.match(/synchronized\(this\)/g) || []).length, (avant.match(/synchronized\(this\)/g) || []).length + 2);
});

test('the patch is idempotent and refuses an unknown file shape', () => {
  const une = plugin.patchRegistrySource(sourceInstallee());
  assert.equal(plugin.patchRegistrySource(une), une);
  assert.throws(() => plugin.patchRegistrySource('class SharedObjectRegistry {}'), /unknown shape/);
});

test('the plugin runs at every Android prebuild', () => {
  const config = readFileSync(new URL('../app.config.js', import.meta.url), 'utf8');
  assert.ok(config.includes("plugins.push('./plugins/withMetraSharedObjectRegistryFix')"));
});
