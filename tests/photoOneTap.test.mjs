import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const button = readFileSync(new URL('../PhotoButton.js', import.meta.url), 'utf8');

test('a control without photo opens the camera in one tap', () => {
  const onPress = button.slice(button.indexOf('const onPress = async'), button.indexOf('const ouvrirChoixSource'));
  assert.ok(onPress.includes('await ajouter({ surRetourAppareil: () => { tapCaptureRef.current = false; } });'));
  assert.doesNotMatch(onPress, /setSourceVisible\(true\)/, 'no source sheet on a plain tap');
  // Existing photos still open the viewer first.
  assert.match(onPress, /photos\.length > 0[\s\S]*setViewerVisible\(true\)/);
});

test('the gallery stays reachable: long press opens the camera/gallery choice', () => {
  assert.match(button, /onLongPress=\{ouvrirChoixSource\}/);
  assert.match(button, /const ouvrirChoixSource = \(\) => \{\s*prechaufferCapture\(\)\.catch\(\(\) => \{\}\);\s*setSourceVisible\(true\);/);
  assert.match(button, /accessibilityHint="Appui long : appareil photo ou galerie"/);
  assert.match(button, /onPress=\{\(\)=>actionSource\('gallery'\)\}/);
});

test('a second tap before the camera opens records nothing more', () => {
  const onPress = button.slice(button.indexOf('const onPress = async'), button.indexOf('const ouvrirChoixSource'));
  assert.match(onPress, /^const onPress = async \(\) => \{\s*if \(tapCaptureRef\.current\) return;\s*tapCaptureRef\.current = true;/);
  assert.match(onPress, /finally \{ tapCaptureRef\.current = false; \}/);
  assert.match(button, /const tapCaptureRef = useRef\(false\);/);
  // Released as soon as the camera returns, so a tap on the new photo is not ignored during the save.
  assert.match(button, /try \{ captureUri = uriImportee \|\| await prendrePhoto\(\); \}\s*finally \{ surRetourAppareil\?\.\(\); \}/);
});
