import test from 'node:test';
import assert from 'node:assert/strict';
import { button, navigationFixture, nodes, sourceCallback, textOf } from './helpers/localNavigationHarness.mjs';
import { completePhotos, deferred, iconColor, syncedState, syncButton, syncUiFixture } from './helpers/visitSyncUiHarness.mjs';

const GRAY = '#6B6B66', GREEN = '#16794B';
const writes = f => f.events.filter(([kind]) => ['resend', 'queue', 'send', 'retry'].includes(kind));
function fixture(t) { const f = syncUiFixture(); t.after(() => f.close()); return f; }
function alertAction(runtime, title, action) {
  const alert = runtime.alerts.findLast(([label]) => label === title);
  assert.ok(alert, `Expected actual alert « ${title} »`);
  const choice = alert[2]?.find(item => item.text === action);
  assert.ok(choice, `Expected actual action « ${action} »`);
  choice.onPress?.();
}

test('a visit draft immediately turns its real icon gray; another visit draft does not', async t => {
  const f = fixture(t);
  f.setState('v', syncedState());
  const screen = f.mountControl();
  const other = f.mountEditor('other');
  const editor = f.mountEditor('v', async value => {
    f.events.push(['persist', value]);
    f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false }));
    f.localChange('v');
  });
  await f.runtime.settle();
  assert.equal(iconColor(screen), GREEN);
  other.value[1]('Une autre visite');
  await f.runtime.settle();
  assert.equal(iconColor(screen), GREEN, 'scope isolation before any SQLite write');
  editor.value[1]('Saisie non encore temporisée');
  await f.runtime.settle();
  assert.equal(iconColor(screen), GRAY);
  assert.equal(syncButton(screen).props.disabled, false, 'gray is actionable before debounce finishes');
  await f.runtime.press(syncButton(screen));
  await f.advance();
  assert.deepEqual(f.events.filter(([kind]) => ['persist', 'resend', 'queue', 'send'].includes(kind)), [
    ['persist', 'Saisie non encore temporisée'], ['resend', 'v', 'ack-v'], ['queue', 'v'], ['send', 'v'],
  ]);
  assert.equal(iconColor(screen), GREEN, 'only a successful ACK and the final current comparison restore green');
});

test('a rejected durable field save blocks sending and leaves the draft gray and editable', async t => {
  const f = fixture(t);
  f.setState('v', syncedState());
  const editor = f.mountEditor('v', async () => { throw new Error('Disque indisponible'); });
  const screen = f.mountControl();
  await f.runtime.settle();
  editor.value[1]('Texte à conserver');
  await f.runtime.settle();
  await f.runtime.press(syncButton(screen));
  assert.deepEqual(writes(f), []);
  assert.equal(editor.value[0], 'Texte à conserver');
  assert.equal(iconColor(screen), GRAY);
  assert.equal(syncButton(screen).props.disabled, false);
  assert.match(f.runtime.alerts.at(-1)?.[1], /Disque indisponible/);
});

test('a newer keystroke stays dirty when an earlier write finishes before the latest debounce', async t => {
  const f = fixture(t), firstSave = deferred();
  f.setState('v', syncedState());
  let saved = 0;
  const editor = f.mountEditor('v', async () => { if (++saved === 1) await firstSave.promise; });
  const screen = f.mountControl();
  await f.runtime.settle();
  editor.value[1]('Version envoyée');
  await f.advance(350);
  editor.value[1]('Saisie encore plus récente');
  firstSave.resolve();
  await f.runtime.settle();
  await f.advance(100);
  assert.equal(f.load('saveActivity.js').getSaveActivity('v').pending, 1);
  assert.equal(iconColor(screen), GRAY, 'a successful older write cannot make the newer draft look synchronized');
});

test('sending waits for a started photo save and propagates its failure', async t => {
  const f = fixture(t);
  f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false }));
  const activity = f.load('saveActivity.js');
  const screen = f.mountControl();
  await f.runtime.settle();
  activity.beginExternalSave('photo:v:1', 'v');
  await f.runtime.settle();
  await f.runtime.press(syncButton(screen));
  assert.deepEqual(writes(f), [], 'there is no send before the durable photo completes');
  activity.endExternalSave('photo:v:1', new Error('Copie photo impossible'));
  await f.runtime.settle();
  assert.deepEqual(writes(f), []);
  assert.match(f.runtime.alerts.at(-1)?.[1], /Copie photo impossible/);
  // Only successful completion of the very same operation resolves its error.
  activity.beginExternalSave('photo:v:1', 'v');
  await f.runtime.settle();
  await f.runtime.press(syncButton(screen));
  activity.endExternalSave('photo:v:1');
  await f.runtime.settle();
  await f.advance();
  assert.equal(f.events.filter(([kind]) => kind === 'send').length, 1);
  assert.equal(iconColor(screen), GREEN);
});

test('a photo failure completed before the click stays gray and blocks single and client sending', async t => {
  const f = fixture(t), sync = f.load('IntranetVisitSync.js'), activity = f.load('saveActivity.js');
  f.setState('v', syncedState());
  activity.beginExternalSave('photo:v:failed', 'v');
  activity.endExternalSave('photo:v:failed', new Error('Copie durable interrompue'));
  assert.equal(activity.getSaveActivity('v').pending, 0, 'reproduces the completed-save edge case');
  const screen = f.mountControl();
  await f.runtime.settle();
  assert.equal(iconColor(screen), GRAY);
  assert.match(textOf(screen.tree), /Sauvegarde locale en échec/);
  const listed = await sync.listerVisitesAEnvoyerClient('client');
  assert.deepEqual(listed.dejaEnvoyees, []);
  assert.equal(listed.aEnvoyer[0].needs_save, 1);
  await f.runtime.press(syncButton(screen));
  assert.deepEqual(writes(f), []);
  assert.match(f.runtime.alerts.at(-1)?.[1], /vérifie les photos/);
  await assert.rejects(sync.envoyerVisitesClient('client', { visiteIds: ['v'] }), error => error.code === 'external_save_failed');
  activity.beginExternalSave('photo:v:unrelated-success', 'v');
  activity.endExternalSave('photo:v:unrelated-success');
  await f.advance();
  assert.equal(iconColor(screen), GRAY, 'a different successful photo cannot prove the failed photo was recovered');
  assert.deepEqual(writes(f), []);
});

test('a failed closing autosave is never replayed over a newly saved editor value', async t => {
  const f = fixture(t);
  let oldWrites = 0, persisted = 'Avant';
  const old = f.mountEditor('v', async () => { oldWrites += 1; throw new Error('Écriture fermée en échec'); }, persisted);
  await f.runtime.settle();
  old.value[1]('Ancienne saisie non enregistrée');
  f.runtime.unmount(old.instance);
  await f.runtime.settle();
  const fresh = f.mountEditor('v', async value => { persisted = value; }, persisted);
  await f.runtime.settle();
  fresh.value[1]('Nouvelle saisie vérifiée');
  await fresh.value[2]();
  await assert.rejects(f.load('durableAutosave.js').flushVisitAutosavesStrict('v'), error => {
    assert.equal(error.code, 'detached_autosave_failed');
    assert.match(error.message, /réenregistre les valeurs/);
    assert.match(error.message, /relance METRA/);
    return true;
  });
  assert.equal(oldWrites, 1, 'closed editor is awaited once, never replayed');
  assert.equal(persisted, 'Nouvelle saisie vérifiée');
});

test('an older asynchronous sync read cannot hide a new local edit', async t => {
  const f = fixture(t), old = deferred();
  let count = 0;
  f.handlers.read = async () => ++count === 1 ? old.promise : syncedState('v', { changedSinceSync: true, synchronized: false });
  const screen = f.mountControl();
  await f.runtime.settle();
  f.localChange('v');
  await f.advance();
  assert.equal(iconColor(screen), GRAY);
  old.resolve(syncedState());
  await f.runtime.settle();
  assert.equal(iconColor(screen), GRAY);
  assert.equal(syncButton(screen).props.disabled, false);
});

test('a late ACK stays gray when the current local version changed during transport', async t => {
  const f = fixture(t), sent = deferred();
  f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false }));
  f.handlers.send = async () => { await sent.promise; f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false })); f.notifyVisit(); };
  const screen = f.mountControl();
  await f.runtime.settle();
  await f.runtime.press(syncButton(screen));
  assert.equal(f.events.filter(([kind]) => kind === 'send').length, 1);
  f.localChange('v');
  sent.resolve();
  await f.runtime.settle();
  await f.advance();
  assert.equal(iconColor(screen), GRAY);
  assert.equal(syncButton(screen).props.disabled, false);
  assert.equal(f.events.filter(([kind]) => kind === 'send').length, 1, 'no unsolicited resend after the late ACK');
});

test('changing visits during the save barrier never sends the old action', async t => {
  const f = fixture(t), saving = deferred();
  const editor = f.mountEditor('v', () => saving.promise);
  const screen = f.mountControl();
  await f.runtime.settle();
  editor.value[1]('Brouillon');
  await f.runtime.settle();
  await f.runtime.press(syncButton(screen));
  f.runtime.update(screen, { visite: { id: 'other', statut: 'terminee' } });
  await f.runtime.settle();
  saving.resolve();
  await f.runtime.settle();
  assert.deepEqual(writes(f), []);
  assert.equal(iconColor(screen), GREEN);
  assert.deepEqual(f.runtime.alerts, [], 'an abandoned action does not open a dialog on another visit');
});

test('imported history has a neutral label and never offers a fake send action', async t => {
  const f = fixture(t);
  const screen = f.mountControl('historic', { visite: { id: 'historic', api_is_historical: 1 } });
  await f.runtime.settle();
  assert.equal(iconColor(screen), GRAY);
  assert.match(textOf(screen.tree), /Historique Intranet/);
  assert.equal(nodes(screen.tree, node => node.type === 'TouchableOpacity').length, 0);
  assert.deepEqual(writes(f), []);
});

test('a first send from the gray control becomes green only after its successful transport', async t => {
  const f = fixture(t), transport = deferred();
  f.setState('v', syncedState('v', { row: null, synchronized: false, canRestore: false, baselineEnvoiId: null }));
  f.handlers.queue = async id => { f.setState(id, syncedState(id, { row: { ...syncedState(id).row, status: 'pending' }, synchronized: false })); };
  f.handlers.send = async id => { await transport.promise; f.setState(id, syncedState(id)); f.notifyVisit(); };
  const screen = f.mountControl();
  await f.runtime.settle();
  assert.equal(iconColor(screen), GRAY);
  await f.runtime.press(syncButton(screen));
  assert.deepEqual(writes(f), [['queue', 'v'], ['send', 'v']]);
  assert.equal(syncButton(screen).props.disabled, true, 'the same tap cannot start a second concurrent send');
  transport.resolve();
  await f.runtime.settle();
  await f.advance();
  assert.equal(iconColor(screen), GREEN);
});

test('a server refusal keeps the icon gray with an explicit error and an enabled retry', async t => {
  const f = fixture(t);
  f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false }));
  f.handlers.send = async id => {
    f.setState(id, syncedState(id, { row: { ...syncedState(id).row, status: 'validation_error', error_message: 'Valeur refusée par le serveur' }, synchronized: false }));
    f.notifyVisit();
  };
  const screen = f.mountControl();
  await f.runtime.settle();
  await f.runtime.press(syncButton(screen));
  await f.advance();
  assert.equal(iconColor(screen), GRAY);
  assert.equal(syncButton(screen).props.disabled, false);
  assert.match(textOf(screen.tree), /Valeur refusée par le serveur/);
  assert.equal(f.events.filter(([kind]) => kind === 'send').length, 1);
});

test('client sending uses the same state, resumes photos, and revalidates restored selections', async t => {
  const f = fixture(t), sync = f.load('IntranetVisitSync.js');
  f.setState('clean', syncedState('clean'));
  f.setState('edited', syncedState('edited', { changedSinceSync: true, synchronized: false }));
  f.setState('photos', syncedState('photos', { synchronized: false, photos: { ...completePhotos(), total: 1, pending: 1 } }));
  let listed = await sync.listerVisitesAEnvoyerClient('client');
  assert.deepEqual(listed.aEnvoyer.map(v => [v.id, v.needs_resend || 0, v.needs_photos || 0]).sort(), [['edited', 1, 0], ['photos', 0, 1]]);
  f.setState('edited', syncedState('edited')); // a successful restore after opening the selection
  const result = await sync.envoyerVisitesClient('client', { visiteIds: ['edited', 'photos'] });
  assert.deepEqual(writes(f), [], 'neither a restored selection nor pending photos creates a new visit version');
  assert.ok(f.events.some(([kind, id]) => kind === 'queuePhotos' && id === 'photos'));
  assert.equal(result.total, 1);
  assert.equal(result.enAttente.length, 1, 'photos still pending retain a pending sync state');
  listed = await sync.listerVisitesAEnvoyerClient('client');
  assert.deepEqual(listed.aEnvoyer.map(v => v.id), ['photos']);
});

test('a client send waits for the final autosave of an editor already unmounted', async t => {
  const f = fixture(t), saved = deferred(), sync = f.load('IntranetVisitSync.js');
  f.setState('v', syncedState());
  const editor = f.mountEditor('v', async value => {
    await saved.promise;
    f.events.push(['persist', value]);
    f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false }));
  });
  await f.runtime.settle();
  editor.value[1]('Dernière frappe');
  f.runtime.unmount(editor.instance);
  const result = sync.envoyerVisitesClient('client', { visiteIds: ['v'] });
  await f.runtime.settle();
  assert.deepEqual(writes(f), []);
  saved.resolve();
  const bilan = await result;
  assert.equal(bilan.envoyees.length, 1);
  assert.deepEqual(f.events.filter(([kind]) => ['persist', 'resend', 'send'].includes(kind)), [
    ['persist', 'Dernière frappe'], ['resend', 'v', 'ack-v'], ['send', 'v'],
  ]);
});

test('client ACK refreshes the already mounted visit icon through the shared subscription', async t => {
  const f = fixture(t), sync = f.load('IntranetVisitSync.js');
  f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false }));
  const screen = f.mountControl();
  await f.runtime.settle();
  assert.equal(iconColor(screen), GRAY);
  await sync.envoyerVisitesClient('client', { visiteIds: ['v'] });
  await f.advance();
  assert.equal(iconColor(screen), GREEN);
});

for (const mode of ['single', 'client']) {
  for (const phase of ['pending', 'failed', 'sending']) {
    test(`${mode} resend replays the old ${phase} photo lot before creating a new version`, async t => {
      const f = fixture(t), sync = f.load('IntranetVisitSync.js');
      f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false,
        photos: { ...completePhotos(), total: 1, [phase]: 1 } }));
      f.handlers.retryPhotos = async id => {
        assert.equal(f.getState(id).row.envoi_id, 'ack-v', 'photo replay still targets the acknowledged revision');
        assert.equal(f.events.some(([kind]) => kind === 'resend'), false);
        f.setState(id, { ...f.getState(id), photos: { ...completePhotos(), total: 1, synced: 1 } });
      };
      if (mode === 'single') {
        const screen = f.mountControl();
        await f.runtime.settle();
        await f.runtime.press(syncButton(screen));
      } else {
        const bilan = await sync.envoyerVisitesClient('client', { visiteIds: ['v'] });
        assert.equal(bilan.envoyees.length, 1);
      }
      assert.deepEqual(f.events.filter(([kind]) => ['retryPhotos', 'resend', 'send'].includes(kind)), [
        ['retryPhotos', 'v'], ['resend', 'v', 'ack-v'], ['send', 'v'],
      ]);
    });
  }
  for (const failure of ['throws', 'uncertain']) {
    test(`${mode} resend cannot bypass a photo replay that ${failure === 'throws' ? 'throws' : 'remains uncertain at the core guard'}`, async t => {
      const f = fixture(t), sync = f.load('IntranetVisitSync.js');
      f.setState('v', syncedState('v', { changedSinceSync: true, synchronized: false,
        photos: { ...completePhotos(), total: 1, pending: 1 } }));
      f.handlers.retryPhotos = async () => {
        if (failure === 'throws') throw new Error('Ancien transfert photo toujours interrompu');
      };
      f.handlers.resend = async () => {
        assert.equal(f.getState('v').photos.pending, 1);
        throw Object.assign(new Error('Ancien transfert photo toujours incertain'), { code: 'photo_upload_pending' });
      };
      if (mode === 'single') {
        const screen = f.mountControl();
        await f.runtime.settle();
        await f.runtime.press(syncButton(screen));
        assert.match(f.runtime.alerts.at(-1)?.[1], /Ancien transfert photo/);
        assert.equal(iconColor(screen), GRAY);
      } else {
        const bilan = await sync.envoyerVisitesClient('client', { visiteIds: ['v'] });
        assert.equal(bilan.envoyees.length, 0);
        assert.match(bilan.enErreur[0], /Ancien transfert photo/);
      }
      assert.equal(f.events.filter(([kind]) => kind === 'retryPhotos').length, 1);
      assert.equal(f.events.filter(([kind]) => kind === 'resend').length, failure === 'throws' ? 0 : 1);
      assert.equal(f.events.some(([kind]) => kind === 'queue' || kind === 'send'), false, 'no new UUID/visit transport after an unresolved old photo');
      assert.equal(f.getState('v').row.envoi_id, 'ack-v');
    });
  }
}

async function restoreFixture(t) {
  const f = await navigationFixture(); t.after(() => f.close());
  const events = [], controls = { state: syncedState('existing-linked', { changedSinceSync: true, synchronized: false }), flush: async () => {}, restore: async () => {} };
  f.mocks.set('intranetVisitOutboxDb.js', {
    readVisitSyncState: async id => { events.push(['read', id]); return structuredClone(controls.state); },
    restaurerDerniereSynchronisationVisite: async (...args) => { events.push(['restore', ...args]); return controls.restore(...args); },
  });
  f.mocks.set('durableAutosave.js', { flushVisitAutosavesStrict: async id => { events.push(['flush', id]); return controls.flush(id); } });
  f.mocks.set('visitEditorCache.js', { invalidateVisitEditorCaches: (...args) => events.push(['invalidate', ...args]) });
  const screen = f.runtime.mount(f.load('SiteVisitesScreen.js').SiteVisitesScreen, {
    route: { params: { siteId: 'site', installationId: 'linked-local', nomSite: 'Site test', nomLocal: 'Local Intranet' } }, navigation: f.navigation,
  });
  await f.runtime.settle();
  const open = async () => {
    await f.runtime.press(button(screen.tree, 'Options de la visite'));
    alertAction(f.runtime, 'Visite du 2025-01-01', 'Annuler les modifications depuis la dernière synchronisation');
    await f.runtime.settle();
  };
  const confirm = async () => { alertAction(f.runtime, 'Annuler les modifications locales ?', 'Restaurer la version envoyée'); await f.runtime.settle(); };
  return { ...f, events, controls, screen, open, confirm };
}

test('actual three-dot menu cancels without writing, then restores exactly the confirmed baseline', async t => {
  const f = await restoreFixture(t);
  await f.open();
  alertAction(f.runtime, 'Annuler les modifications locales ?', 'Conserver les modifications');
  await f.runtime.settle();
  assert.deepEqual(f.events.filter(([kind]) => kind !== 'read'), []);
  await f.open();
  await f.confirm();
  assert.deepEqual(f.events.filter(([kind]) => kind !== 'read'), [
    ['flush', 'existing-linked'],
    ['restore', 'existing-linked', { expectedEnvoiId: 'ack-existing-linked' }],
    ['invalidate', 'existing-linked', { siteId: 'site', installationId: 'linked-local' }],
  ]);
  assert.equal(f.runtime.alerts.at(-1)?.[0], 'Modifications annulées');
});

test('restore stops on failed autosave, changed ACK, and unavailable old snapshots', async t => {
  const f = await restoreFixture(t);
  f.controls.flush = async () => { throw new Error('Sauvegarde en échec'); };
  await f.open(); await f.confirm();
  assert.match(f.runtime.alerts.at(-1)?.[1], /Sauvegarde en échec/);
  assert.equal(f.events.some(([kind]) => kind === 'restore' || kind === 'invalidate'), false);
  f.controls.flush = async () => {};
  await f.open();
  f.controls.state.baselineEnvoiId = 'nouvel-ack';
  await f.confirm();
  assert.match(f.runtime.alerts.at(-1)?.[1], /nouvelle synchronisation/);
  assert.equal(f.events.some(([kind]) => kind === 'restore' || kind === 'invalidate'), false);
  f.controls.state.canRestore = false;
  f.controls.state.restoreReason = 'Cette ancienne version ne possède pas de snapshot fiable.';
  await f.open();
  assert.equal(f.runtime.alerts.at(-1)?.[0], 'Annulation indisponible');
  assert.match(f.runtime.alerts.at(-1)?.[1], /snapshot fiable/);
});

test('restore cannot act after the list changes during its save barrier', async t => {
  const f = await restoreFixture(t), saving = deferred();
  f.controls.flush = () => saving.promise;
  await f.open(); await f.confirm();
  f.runtime.unmount(f.screen);
  saving.resolve();
  await f.runtime.settle();
  assert.equal(f.events.some(([kind]) => kind === 'restore' || kind === 'invalidate'), false);
});

test('picker drops restored IDs and never auto-selects a new candidate while open', async t => {
  const f = fixture(t), sent = [];
  const visit = id => ({ id, site_id: 'site', nom_site: 'Site', nom_local: id, date_visite: '2026-12-09' });
  const screen = f.runtime.mount(f.load('ClientVisitSendPicker.js').ClientVisitSendPicker, {
    visible: true, visits: [visit('a'), visit('b')], onSend: ids => sent.push(ids),
  });
  await f.runtime.settle();
  f.runtime.update(screen, { visits: [visit('b'), { ...visit('c'), needs_photos: 1 }] });
  await f.runtime.settle();
  assert.match(textOf(screen.tree), /Photos à terminer/);
  await f.runtime.press(button(screen.tree, 'Envoyer 1'));
  assert.deepEqual(sent, [['b']]);
});

test('an old photo SELECT cannot repopulate the restored photo cache', async t => {
  const f = fixture(t), old = deferred(), fresh = deferred();
  let reads = 0;
  f.handlers.listPhotos = () => ++reads === 1 ? old.promise : fresh.promise;
  const cache = f.load('photoRuntimeCache.js');
  const first = cache.loadVisitPhotos('v', { prewarm: false });
  cache.forgetVisitPhotos('v');
  const second = cache.loadVisitPhotos('v', { force: true, prewarm: false });
  fresh.resolve([{ id: 'restored-photo' }]);
  await second;
  old.resolve([{ id: 'discarded-photo' }]);
  await first;
  assert.deepEqual(cache.peekVisitPhotos('v'), [{ id: 'restored-photo' }]);
});

test('the actual note-close handler waits for durable saving and retains the sheet on failure', async () => {
  const events = [];
  const close = sourceCallback('VisiteScreen.js', 'fermerNote', {
    flushNote: async () => { throw new Error('Note non sauvegardée'); },
    setNoteVisible: value => events.push(['visible', value]),
    Alert: { alert: (...args) => events.push(['alert', ...args]) },
  });
  await close();
  assert.deepEqual(events, [['alert', 'Note non enregistrée', 'Note non sauvegardée']]);
});
