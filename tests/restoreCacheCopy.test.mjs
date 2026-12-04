import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../secureBackup.js', import.meta.url), 'utf8');
const fn = src.slice(src.indexOf('export async function choisirEtRestaurerSauvegardeChiffree'));

test('each restore attempt removes its private cache copy of the archive, never the original', () => {
  assert.match(fn, /copyToCacheDirectory: true/);
  assert.match(fn, /if \(FileSystem\.cacheDirectory && String\(asset\.uri\)\.startsWith\(FileSystem\.cacheDirectory\)\) pickedCopy = asset\.uri;/);
  const fin = fn.slice(fn.indexOf('} finally {'));
  assert.match(fin, /if \(pickedCopy\) await safeRemove\(pickedCopy\);/);
  // The rollback snapshot rule is unchanged.
  assert.match(fin, /if\(!armed && !\(await journal\.hasPending\(\)\.catch\(\(\)=>true\)\)\)await safeRemove\(safety\);/);
  assert.ok(!src.includes('\u0000'));
});
