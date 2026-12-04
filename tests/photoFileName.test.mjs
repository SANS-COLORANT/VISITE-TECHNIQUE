import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { segmentNomFichierLisible } from '../photoFileName.js';

// Android Uri.parse treats '#' as the start of a fragment and decodes '%'.
// A segment must never contain them, or every photo of a visit is written to
// the same truncated path and overwrites the previous one.
const URI_UNSAFE = /[#%\\/:*?"<>|\u0000-\u001f]/;

test('client, site and local names with # or % give distinct, URI-safe photo names', () => {
  for (const nom of ['Résidence #2', '#4', 'Bât. A # 12', 'Taux 100% ECS', 'Local 50%#B', 'a/b:c*d?e"f<g>h|i']) {
    const segment = segmentNomFichierLisible(nom, 'Local');
    assert.ok(!URI_UNSAFE.test(segment), `${nom} -> ${segment}`);
    assert.ok(segment.length > 0);
  }
  assert.equal(segmentNomFichierLisible('Résidence #2'), 'Résidence n°2');
  assert.equal(segmentNomFichierLisible('#4'), 'n°4');
  assert.equal(segmentNomFichierLisible('Taux 100% ECS'), 'Taux 100 pct ECS');
});

test('readable names, accents and fallbacks are kept', () => {
  assert.equal(segmentNomFichierLisible('Chaufferie Sud — Bâtiment É', 'Local'), 'Chaufferie Sud — Bâtiment É');
  assert.equal(segmentNomFichierLisible('', 'Client'), 'Client');
  assert.equal(segmentNomFichierLisible('###', 'Site'), 'n° n° n°');
  assert.equal(segmentNomFichierLisible('x'.repeat(200)).length, 80);
  assert.equal(segmentNomFichierLisible('Rapport #3.pdf', 'Rapport', Infinity), 'Rapport n°3.pdf');
});

test('photo capture and report sharing use the URI-safe segment', () => {
  const photo = readFileSync(new URL('../PhotoButton.js', import.meta.url), 'utf8');
  assert.match(photo, /return segmentNomFichierLisible\(valeur, fallback, 80\);/);
  const share = readFileSync(new URL('../ReportReadyModal.js', import.meta.url), 'utf8');
  assert.match(share, /dir \+ segmentNomFichierLisible\(file\.nom, 'Rapport', Infinity\)/);
});

test('restore: legacy # / % photo URIs never abort the whole restore, traversal stays refused', async () => {
  const { cheminMediaRelatif } = await import('../backupPolicy.js');
  const roots = ['visite-technique/', 'metra-missions/'];
  const base = 'file:///data/user/0/com.visitetechnique.tablet/files/';
  assert.equal(cheminMediaRelatif(base + 'visite-technique/photos/C/S/V/a.jpg', roots), 'visite-technique/photos/C/S/V/a.jpg');
  // Raw '#': Android wrote the file under a truncated name; report it missing.
  assert.equal(cheminMediaRelatif(base + 'visite-technique/photos/C/S/V/Client - Résidence #2 - x.jpg', roots), null);
  // Bare '%' cannot be percent-decoded: keep it literally.
  assert.equal(cheminMediaRelatif(base + 'visite-technique/photos/C/S/V/Taux 100% - x.jpg', roots), 'visite-technique/photos/C/S/V/Taux 100% - x.jpg');
  for (const bad of ['photos/../../x.jpg', 'photos/%2e%2e/x.jpg', 'photos/a%2Fb.jpg', 'photos/100% %2e%2e/x.jpg', 'photos/a%5Cb.jpg']) {
    assert.throws(() => cheminMediaRelatif(base + 'visite-technique/' + bad, roots), bad);
  }
  assert.equal(cheminMediaRelatif('content://x/visite-technique/a.jpg', roots), null);
  assert.equal(cheminMediaRelatif(base + 'other/a.jpg', roots), null);
});
