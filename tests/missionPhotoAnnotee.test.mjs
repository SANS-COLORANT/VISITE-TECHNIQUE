/** Photo annotée : annotations dessinées dans les pixels, repères en légende. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  base64VersOctets, decoderPng, dessinerAnnotations, encoderPng, legendeAnnotations, octetsVersBase64, photoAnnoteeBase64, reperesAnnotations,
} from '../missionPhotoAnnotee.js';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

function pngGris(width, height, alpha = true) {
  const png = new PNG({ width, height, colorType: alpha ? 6 : 2, inputColorType: 6 });
  png.data.fill(200);
  for (let i = 3; i < png.data.length; i += 4) png.data[i] = 255;
  return PNG.sync.write(png, { colorType: alpha ? 6 : 2 });
}

test('base64 aller-retour', () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253]);
  for (let n = 0; n <= bytes.length; n++) {
    const part = bytes.subarray(0, n);
    const b64 = octetsVersBase64(part);
    assert.equal(b64, Buffer.from(part).toString('base64'));
    assert.deepEqual([...base64VersOctets(b64)], [...part]);
  }
});

test('PNG RVBA et RVB : décodé, réencodé, relu par pngjs', () => {
  for (const alpha of [true, false]) {
    const img = decoderPng(new Uint8Array(pngGris(40, 30, alpha)));
    assert.equal(img.width, 40);
    assert.equal(img.data[0], 200);
    const relu = PNG.sync.read(Buffer.from(encoderPng(img)));
    assert.equal(relu.width, 40);
    assert.equal(relu.data[4 * 35], 200);
  }
  assert.equal(decoderPng(new Uint8Array([1, 2, 3])), null);
});

test('annotations dessinées aux bons endroits, couleur gardée', () => {
  const img = decoderPng(new Uint8Array(pngGris(400, 300)));
  dessinerAnnotations(img, [
    { annotation_type: 'arrow', geometry: { x1: 0.1, y1: 0.5, x2: 0.9, y2: 0.5 }, style: { color: '#C0392B' } },
    { annotation_type: 'text', geometry_json: '{"x":0.5,"y":0.2}', text: 'Fuite' },
  ]);
  const px = (x, y) => [...img.data.subarray((y * 400 + x) * 4, (y * 400 + x) * 4 + 3)];
  assert.deepEqual(px(200, 150), [0xC0, 0x39, 0x2B]);
  assert.deepEqual(px(200, 250), [200, 200, 200]);
  assert.notDeepEqual(px(200 - 8, 60), [200, 200, 200]);
});

test('légende : textes numérotés dans l’ordre, rien sans texte', () => {
  const a = [{ annotation_type: 'circle' }, { annotation_type: 'text', text: 'Fuite vanne' }, { annotation_type: 'text', text: '  ' }];
  assert.deepEqual(reperesAnnotations(a), [{ numero: 1, texte: 'Fuite vanne' }, { numero: 2, texte: 'Repère' }]);
  assert.equal(legendeAnnotations(a), 'Repères : 1 · Fuite vanne ; 2 · Repère');
  assert.equal(legendeAnnotations([{ annotation_type: 'zone' }]), '');
});

test('photoAnnoteeBase64 : PNG illisible → null', () => {
  assert.equal(photoAnnoteeBase64('AAAA', []), null);
  const out = photoAnnoteeBase64(pngGris(50, 50).toString('base64'), [{ annotation_type: 'circle', geometry: { x: 0.5, y: 0.5 } }]);
  assert.equal(PNG.sync.read(Buffer.from(out, 'base64')).height, 50);
});
