import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classerApercuSynchronisation, messageApercuSynchronisation } from '../intranetSyncPreview.js';

test('preview counts exactly what Synchroniser sends: finished, "à compléter", new versions', () => {
  const apercu = classerApercuSynchronisation([
    { statut: 'terminee', nom_site: 'Site A', nom_local: 'Chaufferie' },
    { statut: 'exportee', nom_site: 'Site A', nom_local: 'SST 1' },
    { statut: 'a_completer', nom_site: 'Site A - copie', nom_local: 'Chaufferie' },
    { statut: 'terminee', needs_resend: 1, nom_site: 'Site A', nom_local: 'SST 2' },
  ], [{ statut: 'en_cours' }]);
  assert.deepEqual({ t: apercu.terminees, c: apercu.aCompleter, n: apercu.nouvellesVersions, b: apercu.brouillons, total: apercu.total },
    { t: 2, c: 1, n: 1, b: 1, total: 4 });
  const message = messageApercuSynchronisation(apercu, { portee: 'site' });
  assert.match(message, /2 visites terminées/);
  assert.match(message, /1 visite « à compléter », finalisée à l’envoi/);
  assert.match(message, /1 nouvelle version de visite déjà envoyée puis modifiée/);
  assert.match(message, /1 visite en cours reste sur l’appareil/);
  assert.match(message, /Site A · Chaufferie/);
  assert.doesNotMatch(message, /terminées non envoyées/);
  // A visit whose local cannot be confirmed stays local: the prompt says so.
  assert.match(message, /Visites envoyées dès que leur local est confirmé :/);
});

test('nothing to send is said plainly; local scope mentions the parent site', () => {
  const vide = classerApercuSynchronisation([], []);
  const message = messageApercuSynchronisation(vide, { portee: 'local' });
  assert.match(message, /site parent et ce local/);
  assert.match(message, /Aucune visite à envoyer\./);
  assert.match(messageApercuSynchronisation(null), /Aucune visite à envoyer\./);
});

test('long lists are shortened, never silently: an ellipsis marks hidden names', () => {
  const rows = Array.from({ length: 9 }, (_, i) => ({ statut: 'terminee', nom_site: 'S', nom_local: 'L' + i }));
  const message = messageApercuSynchronisation(classerApercuSynchronisation(rows));
  assert.match(message, /9 visites terminées/);
  assert.match(message, /S · L5…/);
});

test('site and local Synchroniser prompts use the exact preview', () => {
  const site = readFileSync(new URL('../ClientSitesScreen.js', import.meta.url), 'utf8');
  const local = readFileSync(new URL('../SiteLocalsScreen.js', import.meta.url), 'utf8');
  assert.match(site, /apercuSynchronisationHierarchie\(\{siteId:site\.id\}\)/);
  assert.match(local, /apercuSynchronisationHierarchie\(\{siteId,installationId:local\.installation_id\}\)/);
  const sync = readFileSync(new URL('../IntranetVisitSync.js', import.meta.url), 'utf8');
  const fn = sync.slice(sync.indexOf('export async function apercuSynchronisationHierarchie'), sync.indexOf('// Common explicit entry point'));
  assert.doesNotMatch(fn, /\b(INSERT|UPDATE|DELETE)\b/, 'preview is read-only');
});

test('a quick double tap opens one preview and starts one synchronisation', () => {
  for (const [file, sync, preview] of [
    ['ClientSitesScreen.js', 'syncSiteRef', 'apercuSiteRef'],
    ['SiteLocalsScreen.js', 'syncLocalRef', 'apercuLocalRef'],
  ]) {
    const src = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(src.includes(`if(${sync}.current||`), file + ': sync guarded by a ref');
    assert.ok(src.includes(`finally{${sync}.current=false;`), file + ': sync ref released');
    assert.ok(src.includes(`if(${preview}.current||${sync}.current)return;`), file + ': preview guarded');
    assert.ok(src.includes(`finally{${preview}.current=false;}`), file + ': preview ref released');
  }
});

test('Synchroniser queues the missing photos of the visit itself, not 40 unrelated visits', () => {
  const sync = readFileSync(new URL('../IntranetVisitSync.js', import.meta.url), 'utf8');
  const fn = sync.slice(sync.indexOf('async function syncHierarchy'), sync.indexOf('export function hierarchySyncMessage'));
  assert.match(fn, /await queueMissingVisitPhotos\(v\.id\)/);
  assert.doesNotMatch(fn, /queueMissingSyncedVisitPhotos\(/);
});
