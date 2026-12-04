import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// React Native 0.81 Android: "decimal-pad" = TYPE_CLASS_NUMBER | DECIMAL,
// without TYPE_NUMBER_FLAG_SIGNED, so the keyboard has no minus key and a
// sub-zero outdoor temperature could only be reached by tapping "−" again
// and again. "numeric" adds the SIGNED flag.
test('fields that accept sub-zero temperatures open a signed numeric keyboard', () => {
  const rn = read('node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/views/textinput/ReactTextInputManager.kt');
  assert.match(rn, /INPUT_TYPE_KEYBOARD_NUMBERED =\s*INPUT_TYPE_KEYBOARD_DECIMAL_PAD or InputType\.TYPE_NUMBER_FLAG_SIGNED/);
  assert.match(read('VisitKit.js'), /keyboardType=\{min < 0 \? 'numeric' : 'decimal-pad'\}/);
  assert.match(read('NetworkProgrammingEditor.js'), /'Température extérieure point '\+\(i\+1\)\} keyboardType="numeric"/);
  assert.match(read('PreAllumageHeatCurve.js'), /value=\{outdoor\}[^>]*keyboardType="numeric"/);
  // Outdoor temperature configuration really allows negatives.
  assert.match(read('GenericFields.js'), /min: isExt \? -15 : 0/);
});

test('free entry of a prefilled stepper selects the value, so typing replaces it', () => {
  const fields = read('GenericFields.js');
  const libre = fields.slice(fields.indexOf('if (modeLibre)'), fields.indexOf('if (modeLibre)') + 700);
  assert.match(libre, /autoFocus\s+selectTextOnFocus/);
});
