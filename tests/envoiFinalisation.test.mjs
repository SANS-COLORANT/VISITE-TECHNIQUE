import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('first send: one decision, never two dialogs for the same finalisation', () => {
  const sync = read('IntranetVisitSync.js');
  const fn = sync.slice(sync.indexOf('const prepareAndSend = async'), sync.indexOf('const remainingPhotos'));
  assert.match(fn, /const relu = beforeSend \? await beforeSend\(\{ finaliser: !final \}\) : true;/);
  assert.match(fn, /if \(!relu\) return;/);
  // Sheet confirmed with "Finaliser et envoyer quand même": finalize directly.
  assert.match(fn, /if \(!final && relu === 'confirme'\) \{[\s\S]*?await finalizeVisitForUpload\(visiteId\);[\s\S]*?await queueWithMaterialSafety\(\);[\s\S]*?return;/);
  // Clean relecture: one accurate confirmation, still explicit.
  assert.match(fn, /beforeSend \? 'Finaliser et envoyer \?' : 'Visite non terminée'/);
  assert.match(fn, /La relecture ne signale aucun point à vérifier\. La visite sera marquée terminée/);
  assert.match(fn, /text: 'Finaliser et envoyer', onPress/);
  // A modified acknowledged visit keeps its own relecture (no finalisation).
  assert.match(fn, /if \(beforeSend && !\(await beforeSend\(\)\)\) return;\s*await queueModifiedVisitResend/);
});

test('relecture sheet says the visit will be finished, and reports an explicit choice', () => {
  const sheet = read('RelectureSheet.js');
  assert.match(sheet, /const demander = useCallback\(async \(\{ finaliser = false \} = \{\}\) =>/);
  assert.match(sheet, /setEtat\(\{ \.\.\.analyse, finaliser \}\)/);
  assert.match(sheet, /r\?\.\(continuer \? 'confirme' : false\);/);
  assert.match(sheet, /if \(analyse\.propre\) return true;/);
  assert.match(sheet, /etat\.finaliser \? ' · la visite sera marquée terminée' : ''/);
  assert.match(sheet, /etat\?\.finaliser \? 'Finaliser et envoyer quand même' : 'Envoyer quand même'/);
  // The relecture never blocks a send.
  assert.match(sheet, /return true; \/\/ la relecture est une aide/);
});
