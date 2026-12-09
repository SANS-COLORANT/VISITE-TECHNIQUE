import test from 'node:test';
import assert from 'node:assert/strict';
import { button, directoryLocalPress, localCard, navigationFixture, nodes, sourceCallback, textOf } from './helpers/localNavigationHarness.mjs';

async function fixture(t) {
  const f = await navigationFixture();
  t.after(() => f.close());
  return f;
}
async function openLocal(f, label, { newVisit = false } = {}) {
  const locals = f.mountLocals();
  await f.runtime.settle();
  const card = localCard(locals.tree, label);
  const target = newVisit ? button(card, `Nouvelle visite dans le local ${label}`) : card;
  const event = await f.runtime.press(target, newVisit ? card : null);
  if (newVisit) assert.equal(event.stopped, true, 'the nested + Visite action cannot also press the local card');
  assert.equal(f.navigationEvents.length, 1, 'one actual tap makes one navigation');
  const visites = f.mountLastVisits();
  await f.runtime.settle();
  return { locals, visites };
}
function visibleSheets(screen) { return nodes(screen.tree, (n) => n.type === 'Modal' && n.props.visible); }
function completeAction(screen) {
  const found = nodes(screen.tree, (n) => n.type === 'TouchableOpacity' && n.props.onPress && /^Visite complète\b/.test(textOf(n).trim()));
  assert.equal(found.length, 1, 'the real visit creation sheet exposes one complete-visit choice');
  return found[0];
}

test('ordinary METRA local tap, prewarm, focus and remount never INSERT or UPDATE a visit', async (t) => {
  const f = await fixture(t);
  const { visites } = await openLocal(f, 'Local METRA');
  assert.equal(f.navigationEvents[0].params.installationId, 'metra-local');
  assert.equal(visibleSheets(visites).length, 0, 'consulting a local does not open creation');
  f.assertNoVisitMutation('METRA local opening');
  f.navigation.emit('focus');
  await f.runtime.settle();
  f.runtime.unmount(visites);
  f.mountLastVisits();
  await f.runtime.settle();
  f.assertNoVisitMutation('METRA local return/focus/remount');
});

test('linked Intranet local tap with an unmaterialized cached latest visit leaves visites unchanged', async (t) => {
  const f = await fixture(t);
  const { visites } = await openLocal(f, 'Local Intranet');
  assert.equal(f.navigationEvents[0].params.apiRemoteLocalId, '991');
  assert.equal(f.navigationEvents[0].params.installationId, 'linked-local');
  f.assertNoVisitMutation('Intranet local opening, including mount effects and InteractionManager tasks');
  f.navigation.emit('focus');
  await f.runtime.settle();
  f.runtime.unmount(visites);
  f.mountLastVisits();
  await f.runtime.settle();
  f.assertNoVisitMutation('Intranet local focus/remount');
});

test('opening a local never refreshes an already imported historical visit after cache changes', async (t) => {
  const f = await fixture(t);
  const importer = f.load('apiLatestVisitImportDb.js');
  const reference = await f.load('symfonyApiCacheDb.js').getCachedLocalReference('991');
  reference.remarques = [{ id: 'remark-991', poste: 'Observation', prestation: 'Constat historique conservé' }];
  await f.db.runAsync("UPDATE api_local_links SET reference_json=? WHERE remote_local_id='991'", [JSON.stringify(reference)]);
  const imported = await importer.importLatestApiVisitForLocal('site', '991');
  assert.equal(imported.created, true);
  const snapshots = new Map(['visites', 'remarques', 'notes', 'provenances'].map((table) =>
    [table, f.sqlite.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));

  // A later Intranet cache is available, but consulting the local must not
  // silently replace the date or text of its already imported history.
  reference.derniereVisite.date = '2025-12-12';
  reference.remarques[0].prestation = 'Texte Intranet modifié après le premier import';
  await f.db.runAsync("UPDATE api_local_links SET reference_json=?,synced_at='2099-01-01 00:00:00' WHERE remote_local_id='991'",
    [JSON.stringify(reference)]);
  f.visitSql.length = 0;
  f.sqlite.exec('DELETE FROM navigation_visit_audit');

  const { visites } = await openLocal(f, 'Local Intranet');
  f.navigation.emit('focus');
  await f.runtime.settle();
  f.runtime.unmount(visites);
  f.mountLastVisits();
  await f.runtime.settle();
  assert.deepEqual(f.visitSql, [], 'consultation must execute no UPDATE, INSERT or DELETE of an imported visit');
  assert.deepEqual(f.sqlite.prepare('SELECT * FROM navigation_visit_audit').all(), [], 'SQLite confirms no historical visit mutation');
  for (const [table, before] of snapshots) {
    assert.deepEqual(f.sqlite.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all(), before,
      `${table}: historical date, text, notes and provenance stay identical despite newer cached data`);
  }
  assert.deepEqual(f.runtime.alerts, []);
  assert.deepEqual(f.runtime.warnings, []);
});

test('remote-only local tap materializes its exact installation identity but no visit', async (t) => {
  const f = await fixture(t);
  assert.equal(f.sqlite.prepare("SELECT local_installation_id FROM api_local_links WHERE remote_local_id='992'").get().local_installation_id, null);
  await openLocal(f, 'Local distant');
  const params = f.navigationEvents[0].params;
  const identity = f.sqlite.prepare("SELECT local_installation_id FROM api_local_links WHERE remote_local_id='992'").get().local_installation_id;
  assert.ok(identity);
  assert.equal(params.installationId, identity);
  assert.equal(params.apiRemoteLocalId, '992');
  assert.equal(f.sqlite.prepare('SELECT site_id FROM installations WHERE id=?').get(identity).site_id, 'site');
  f.assertNoVisitMutation('Remote-only local navigation');
});

for (const label of ['Local METRA', 'Local Intranet', 'Local distant']) {
  test(`+ Visite in ${label}, choosing a trame, cancelling and returning creates no visit`, async (t) => {
    const f = await fixture(t);
    const { visites } = await openLocal(f, label, { newVisit: true });
    assert.equal(f.navigationEvents[0].params.openNewVisit, true);
    assert.equal(visibleSheets(visites).length, 1, 'the explicit + Visite opens its choice sheet');
    f.assertNoVisitMutation('Opening the choice sheet');
    const trameChoice = nodes(visibleSheets(visites)[0], (n) => n.type === 'TouchableOpacity' && n.props.onPress &&
      nodes(n, (child) => child.type === 'Text' && textOf(child).trim() === 'icpe_v1').length > 0);
    assert.equal(trameChoice.length, 1);
    await f.runtime.press(trameChoice[0]);
    f.assertNoVisitMutation('Choosing a template before confirmation');
    await f.runtime.press(button(visites.tree, 'Annuler'));
    assert.equal(visibleSheets(visites).length, 0);
    f.navigation.emit('focus');
    await f.runtime.settle();
    f.runtime.unmount(visites);
    const returned = f.mountLastVisits();
    await f.runtime.settle();
    assert.equal(visibleSheets(returned).length, 0, 'the same stack params cannot reopen a cancelled request');
    f.assertNoVisitMutation('Cancelled choice and return to the same local');
  });
}

test('directory local row executes identity-only navigation even with a cached previous visit', async (t) => {
  const f = await fixture(t);
  const item = await f.db.getFirstAsync("SELECT * FROM api_local_links WHERE remote_local_id='992'");
  const deps = {
    selectedSite: { remote_site_id: '45', remote_client_id: '12', nom: 'Site test' },
    siteClient: { remote_client_id: '12', nom: 'Client test' }, siteActionBusy: false,
    siteActionLockRef: { current: false },
    setSiteActionBusy() {}, setSelectedSite() {}, setSelectedClient() {},
    navigation: f.navigation, Alert: f.runtime.native.Alert,
    ...f.load('symfonyApiCacheDb.js'), ...f.load('apiLatestVisitImportDb.js'), ...f.load('navigationPrewarm.js'),
  };
  const openPreparedVisit = sourceCallback('MetraDirectoryScreen.js', 'openPreparedVisit', deps);
  await directoryLocalPress({ openPreparedVisit, item })();
  await f.runtime.settle();
  const params = f.navigationEvents[0]?.params;
  assert.equal(params?.apiRemoteLocalId, '992');
  assert.equal(params?.apiRemoteClientId, '12');
  assert.equal(params?.openNewVisit, true, 'the explicit directory preparation still requests the creation sheet');
  assert.ok(params.installationId, 'directory navigation keeps the resolved installation UUID');
  assert.equal(f.sqlite.prepare('SELECT site_id FROM installations WHERE id=?').get(params.installationId).site_id, 'site');
  f.assertNoVisitMutation('Directory local row click');
  const visites = f.mountLastVisits();
  await f.runtime.settle();
  f.assertNoVisitMutation('Directory destination mount');
  assert.equal(visibleSheets(visites).length, 1, 'Préparer opens the choice sheet without creating a visit');
  await f.runtime.press(button(visites.tree, 'Annuler'));
  f.assertNoVisitMutation('Directory preparation cancellation');
});

for (const label of ['Local METRA', 'Local Intranet']) {
  test(`the actual complete-visit confirmation in ${label} creates exactly one current visit`, async (t) => {
    const f = await fixture(t);
    const { visites } = await openLocal(f, label, { newVisit: true });
    f.assertNoVisitMutation('Before explicit mode confirmation');
    await f.runtime.press(completeAction(visites));
    const current = f.sqlite.prepare("SELECT * FROM visites WHERE statut='en_cours'").all();
    assert.equal(current.length, 1, 'one explicit confirmation creates one field visit');
    assert.equal(current[0].installation_id, label === 'Local METRA' ? 'metra-local' : 'linked-local');
    assert.equal(current[0].mode_visite, 'complete');
    assert.equal(f.navigationEvents.at(-1).name, 'Visite');
    assert.equal(f.navigationEvents.at(-1).params.visiteId, current[0].id);
    if (label === 'Local Intranet') {
      assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM provenances WHERE entite_type='visite' AND reference_externe='historic-991'").get().n, 1,
        'confirmed creation can still import the historical source for prefill');
    }
    assert.deepEqual(f.runtime.alerts, []);
    assert.deepEqual(f.runtime.warnings, []);
  });
}

test('QuickVisit opening, template choice and cancellation are read-only; starting is explicit', async (t) => {
  const f = await fixture(t);
  let closed = 0, created = null;
  const quick = f.runtime.mount(f.load('QuickVisitSheet.js').QuickVisitSheet,
    { visible: true, onClose: () => { closed++; f.runtime.update(quick, { visible: false }); }, onCreated: (result) => { created = result; } });
  await f.runtime.settle();
  f.assertNoVisitMutation('Opening QuickVisit');
  const trame = nodes(quick.tree, (n) => n.type === 'TouchableOpacity' && n.props.accessibilityRole === 'radio')[1];
  await f.runtime.press(trame);
  f.assertNoVisitMutation('Choosing QuickVisit trame');
  const modal = visibleSheets(quick)[0];
  modal.props.onRequestClose();
  await f.runtime.settle();
  assert.equal(closed, 1);
  assert.equal(visibleSheets(quick).length, 0);
  f.assertNoVisitMutation('Cancelling QuickVisit');
  f.runtime.update(quick, { visible: true });
  await f.runtime.settle();
  f.assertNoVisitMutation('Reopening QuickVisit before starting');
  await f.runtime.press(button(quick.tree, 'Démarrer la visite'));
  assert.ok(created?.visiteId);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM visites WHERE statut='en_cours'").get().n, 1);
});

test('positive control: the real historical importer writes SQLite and the mutation detector sees it', async (t) => {
  const f = await fixture(t);
  const result = await f.load('apiLatestVisitImportDb.js').importLatestApiVisitForLocal('site', '991');
  assert.equal(result.imported, true);
  assert.equal(result.created, true);
  assert.ok(f.visitSql.some((entry) => /INSERT INTO visites/.test(entry.sql)), 'the importer is not mocked away');
  const mutation = f.sqlite.prepare("SELECT * FROM navigation_visit_audit WHERE operation='INSERT'").all();
  assert.equal(mutation.length, 1);
  assert.equal(mutation[0].id, result.visiteId);
  assert.equal(f.sqlite.prepare('SELECT installation_id FROM visites WHERE id=?').get(result.visiteId).installation_id, 'linked-local');
});
