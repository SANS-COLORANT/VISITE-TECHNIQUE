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
  assert.match(fn, /if \(beforeSend && !\(await beforeSend\(\)\)\) return;\s*await flushVisitAutosavesStrict\(visiteId\);\s*assertCurrentContext\(\);\s*await replayUnfinishedVisitPhotos\(visiteId\);\s*assertCurrentContext\(\);\s*await queueModifiedVisitResend/);
});

test('relecture sheet says the visit will be finished, and reports an explicit choice', () => {
  const sheet = read('RelectureSheet.js');
  assert.match(sheet, /const demander = useCallback\(async \(\{ finaliser = false \} = \{\}\) =>/);
  assert.match(sheet, /setEtat\(\{ \.\.\.analyse, finaliser \}\)/);
  assert.match(sheet, /r\?\.\(continuer \? 'confirme' : false\);/);
  assert.match(sheet, /if \(analyse\.propre\) return true;/);
  assert.match(sheet, /etat\.finaliser \? ' · la visite sera marquée terminée' : ''/);
  assert.match(sheet, /etat\?\.finaliser \? 'Finaliser et envoyer quand même' : 'Envoyer quand même'/);
  // The relecture never blocks a send, and a failed load is not presented as clean.
  assert.ok(sheet.includes("return 'indisponible';"));
  const sync = read('IntranetVisitSync.js');
  assert.ok(sync.includes("relu === 'indisponible'"));
  assert.ok(sync.includes('La relecture n’a pas pu être chargée.'));
});

test('Terminer menu offers an explicit "Marquer la visite terminée" for unfinished visits', () => {
  const screen = read('VisiteScreen.js');
  const menu = screen.slice(screen.indexOf('const marquerTerminee = async'), screen.indexOf('const enregistrerSignature'));
  assert.match(menu, /UPDATE visites SET statut='terminee',modifie_le=datetime\('now'\) WHERE id=\? AND statut IN \('en_cours','a_completer'\)/);
  assert.match(menu, /if \(\['en_cours', 'a_completer'\]\.includes\(visite\?\.statut\)\) boutons\.push\(\{ text: 'Marquer la visite terminée', onPress: demanderTerminee \}\)/);
  // Under 100 %, the technician confirms; the status never changes silently.
  assert.match(menu, /if \(pct >= 100\) \{ marquerTerminee\(\); return; \}/);
  assert.match(menu, /'Marquer la visite terminée \?'/);
  assert.match(menu, /catch \(e\) \{ Alert\.alert\('Statut non modifié'/);
});
