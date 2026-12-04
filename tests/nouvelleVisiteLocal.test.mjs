import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const locals = readFileSync(new URL('../SiteLocalsScreen.js', import.meta.url), 'utf8');
const visites = readFileSync(new URL('../SiteVisitesScreen.js', import.meta.url), 'utf8');

test('each local card offers « + Visite », which opens the creation sheet of that local', () => {
  assert.ok(locals.includes("accessibilityLabel={'Nouvelle visite dans le local '+label}"));
  assert.ok(locals.includes('ouvrirLocalDisponible(item, { openNewVisit: true })'));
  assert.ok(locals.includes('e?.stopPropagation?.(); void ouvrirLocalDisponible(item, { openNewVisit: true })'), 'the card itself does not also open');
  // A remote-only local is still materialized first, by identifier, then opened with the request.
  assert.ok(locals.includes('pendingMaterialization: false }, extra);'));
  assert.ok(locals.includes('...extra,'));
});

test('the request is honoured once: coming back from the visit does not reopen the sheet', () => {
  assert.ok(visites.includes('const ouverturesNouvelleVisite = new WeakSet();'));
  assert.ok(visites.includes('ouverturesNouvelleVisite.has(params)) return undefined;'));
  assert.equal((visites.match(/ouverturesNouvelleVisite\.add\(params\)/g) || []).length, 2, 'METRA-only and Intranet paths');
  assert.doesNotMatch(visites, /autoOpenHandled/);
});

test('a METRA-only local reuses the trame of its last visit, like the « Nouvelle visite » button', () => {
  const start = visites.indexOf('if (!apiRemoteLocalId) {\n      if (!installationId) return undefined;');
  assert.ok(start > 0);
  const branch = visites.slice(start, visites.indexOf('return () => { alive = false; };', start));
  assert.match(branch, /bundle\?\.visits\?\.\[0\]\?\.trame_id/);
  assert.match(branch, /tramePourNouvelleVisite\(derniereTrame \|\| DEFAULT_TRAME_ID\)/);
  assert.match(branch, /setChoixModeVisible\(true\)/);
  assert.doesNotMatch(branch, /creerVisiteProduction/, 'opening the sheet creates nothing');
  // A late automatic opening never overrides a sheet the technician opened.
  assert.ok(branch.includes('if (!alive || ouvertureManuelleRef.current || creationLockRef.current) return;'));
  assert.match(visites, /const ouvrirNouvelleVisite = \(\) => \{\s*if \(legacyOnly\) return;\s*ouvertureManuelleRef\.current = true;/);
});

test('WeakSet keyed by the stack params object survives a remount and ignores a new request', () => {
  const vus = new WeakSet();
  const demande = { openNewVisit: true };
  const ouvre = (p) => { if (vus.has(p)) return false; vus.add(p); return true; };
  assert.equal(ouvre(demande), true);
  assert.equal(ouvre(demande), false, 'back from the visit: same params object');
  assert.equal(ouvre({ openNewVisit: true }), true, 'a new tap pushes new params');
});
