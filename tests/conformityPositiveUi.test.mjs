import test from 'node:test';
import assert from 'node:assert/strict';
import { button, nodes } from './helpers/localNavigationHarness.mjs';
import { deferred, syncUiFixture } from './helpers/visitSyncUiHarness.mjs';

const cases = [
  { component: 'PersistentControleGenerique', sectionCode: 'conf-local.porte',
    field: { cle: 'Etat de la porte', type: 'controle' },
    expected: 'Etat de la porte : état satisfaisant au contrôle.' },
  { component: 'VmcControleGenerique', sectionCode: 'vmc-c1.caisson',
    field: { cle: 'Etat du caisson', type: 'controle', vmc: true,
      presets: { S: [{ label: 'Bon état', commentaire: 'Le caisson est en bon état apparent.' }] } },
    expected: 'Le caisson est en bon état apparent.' },
  { component: 'PresetControleGenerique', sectionCode: 'conf-chauffage.expansion',
    field: { cle: 'Vase', type: 'controle',
      presets: { S: [{ label: 'État correct', commentaire: 'Le vase présente un état apparent satisfaisant.' }] } },
    expected: 'Le vase présente un état apparent satisfaisant.' },
];

/** Execute the authored JSX and real durable hooks. Only persistence transport,
 * native views and unrelated reserve/photo libraries are injected here. The
 * companion report suite exercises the same UI with the real SQLite upsert. */
async function fixture(t, scenario, initial = null) {
  const f = syncUiFixture(), writes = [], attempts = [], feedbacks = [], reserves = [];
  let saved = initial ? { ...initial } : { avis: null, commentaire: '' };
  let rejectWrites = false, rejectReserveCleanup = false, writeBarrier = null;
  if (initial?.avis === 'N.S') reserves.push({ id: 'reserve', visite_id: 'v',
    controle_key: `${scenario.sectionCode}||${scenario.field.cle}`, prestation: initial.commentaire });
  const db = { getFirstAsync: async () => ({ ...saved }) };
  const native = f.mocks.get('react-native');
  native.useWindowDimensions = () => ({ width: 1100, height: 800 });
  f.runtime.react.useContext = () => 'v';
  f.mocks.set('keyboardFocus.js', { KeyboardAwareTextInput: 'TextInput', KeyboardAwareScrollView: 'ScrollView' });
  f.mocks.set('ControlPhotoAction.js', { ControlPhotoAction: () => null });
  f.mocks.set('ReserveSeveritySlider.js', { ReserveSeveritySlider: () => null });
  f.mocks.set('fieldFeedback.js', { hapticTick() {}, feedback: (...args) => feedbacks.push(args) });
  f.mocks.set('AideReglementaireSheet.js', { ouvrirAideReglementaire() {} });
  f.mocks.set('aideReglementaire.js', { APPUI_LONG_MS: 500 });
  f.mocks.set('data.js', { PRESCRIPTIONS: {} });
  f.mocks.set('reserveExtensions.js', { fusionnerPrescriptions: value => value });
  f.mocks.set('trameRegistry.js', { perimetreControleTrame: () => null });
  f.mocks.set('db.js', { getDb: async () => db, listerBibliothequeReserves: async () => [] });
  f.mocks.set('controlDb.js', { upsertControlePartiel: async (_visit, _section, _key, patch) => {
    attempts.push({ ...patch });
    if (rejectWrites) throw new Error('SQLite indisponible');
    await writeBarrier?.(patch);
    writes.push({ ...patch });
    saved = { ...saved, ...patch };
  } });
  f.mocks.set('remarkDb.js', {
    listerRemarquesVisite: async () => structuredClone(reserves),
    upsertRemarquePrescription: async (visiteId, key, prescription, origine) => {
      reserves.splice(0, reserves.length, { id: 'reserve', visite_id: visiteId, controle_key: key, ...prescription, origine });
      return 'reserve';
    },
    supprimerRemarqueControle: async () => {
      if (rejectReserveCleanup) throw new Error('Nettoyage de réserve indisponible');
      reserves.splice(0);
    },
    modifierRemarqueVisite: async () => {}, modifierCriticiteRemarque: async () => {},
  });
  const Component = f.load(scenario.component + '.js')[scenario.component];
  let screen;
  const mount = () => {
    screen = f.runtime.mount(Component, {
      visiteId: 'v', sectionCode: scenario.sectionCode, field: scenario.field,
      etatInitial: { ...saved },
      onEtatChange: patch => f.runtime.update(screen, { etatInitial: { ...screen.props.etatInitial, ...patch } }),
    });
  };
  mount();
  await f.runtime.settle();
  const avisButton = avis => button(screen.tree,
    scenario.component === 'PersistentControleGenerique' ? `${scenario.field.cle} : ${avis}` : avis);
  const openComment = async () => {
    if (scenario.component === 'PersistentControleGenerique') {
      const open = nodes(screen.tree, node => node.type === 'TouchableOpacity'
        && node.props.accessibilityLabel?.includes('ouvrir le détail'))[0];
      await f.runtime.press(open);
    }
    return nodes(screen.tree, node => node.type === 'TextInput' && node.props.multiline)[0];
  };
  t.after(() => { rejectWrites = false; writeBarrier = null; f.close(); });
  return { ...f, writes, attempts, reserves, feedbacks, getControl: () => ({ ...saved }),
    get screen() { return screen; }, avisButton, openComment,
    pressAvis: avis => f.runtime.press(avisButton(avis)),
    async reopen() { f.runtime.unmount(screen); mount(); await f.runtime.settle(); },
    setWriteFailure(value) { rejectWrites = value; },
    setWriteBarrier(value) { writeBarrier = value; },
    setReserveCleanupFailure(value) { rejectReserveCleanup = value; },
  };
}

for (const scenario of cases) {
  const label = scenario.component;
  test(`${label}: one S tap stores its full observation; reopening or a later debounce keeps it`, async t => {
    const f = await fixture(t, scenario);
    assert.deepEqual(f.writes, [], 'mount does not invent an opinion');
    await f.pressAvis('S');
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
    assert.deepEqual(f.writes, [{ avis: 'S', commentaire: scenario.expected }], 'one atomic avis + comment patch');
    await f.advance(1000);
    await f.reopen();
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
    assert.equal(f.writes.length, 1, 'no second automatic save after the explicit choice');
    assert.equal((await f.openComment()).props.value, scenario.expected);
  });

  test(`${label}: historical empty S is untouched on mount and filled only by an explicit S tap`, async t => {
    const f = await fixture(t, scenario, { avis: 'S', commentaire: '' });
    await f.advance(1000);
    assert.deepEqual(f.writes, []);
    await f.pressAvis('S');
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
  });

  test(`${label}: free wording with measured values survives the first S and repeated S`, async t => {
    const personal = '  Observation terrain : 1,5 bar.\nAccès vérifié ce jour.  ';
    const f = await fixture(t, scenario, { avis: null, commentaire: personal });
    await f.pressAvis('S');
    await f.advance(1000);
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: personal });
    const count = f.writes.length;
    await f.pressAvis('S');
    assert.equal(f.writes.length, count, 'a repeated S never rewrites an existing observation');
  });

  test(`${label}: S never reuses a previous N.S corrective action as a positive observation`, async t => {
    const f = await fixture(t, scenario, { avis: 'N.S', commentaire: 'Remplacer la pièce dégradée.' });
    assert.deepEqual(f.writes, [], 'historical text remains untouched until a choice');
    await f.pressAvis('S');
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
    assert.equal(f.reserves.length, 0);
  });

  test(`${label}: a pending N.S draft finishes before S and cannot restore N.S afterwards`, async t => {
    const f = await fixture(t, scenario, { avis: 'N.S', commentaire: 'Observation initiale.' });
    const input = await f.openComment();
    input.props.onChangeText('Précision libre : fixation à reprendre, 1,5 bar.');
    await f.runtime.settle();
    assert.equal(f.writes.length, 0, 'draft is still waiting for its debounce');
    await f.pressAvis('S');
    await f.advance(1000);
    assert.equal(f.writes[0].avis, 'N.S', 'old draft is saved before changing its semantics');
    assert.equal(f.writes[0].commentaire, 'Précision libre : fixation à reprendre, 1,5 bar.');
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
    await f.reopen();
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
    assert.equal(f.reserves.length, 0, 'no stale N.S autosave recreates a reserve');
  });

  test(`${label}: rapid S then N.S keeps the last explicit choice and removes automatic positive text`, async t => {
    const f = await fixture(t, scenario);
    const firstWrite = deferred();
    f.setWriteBarrier(patch => patch.avis === 'S' ? firstWrite.promise : undefined);
    const s = f.avisButton('S').props.onPress();
    await f.runtime.settle();
    assert.equal(f.attempts.length, 1);
    const ns = f.avisButton('N.S').props.onPress();
    await f.runtime.settle();
    assert.equal(f.attempts.length, 1, 'a later choice waits for the previous write');
    firstWrite.resolve();
    await Promise.all([s, ns]);
    await f.advance(1000);
    assert.deepEqual(f.getControl(), { avis: 'N.S', commentaire: '' });
  });

  test(`${label}: a rejected S write is visible and a retry can save it`, async t => {
    const f = await fixture(t, scenario);
    f.setWriteFailure(true);
    await f.pressAvis('S');
    assert.deepEqual(f.getControl(), { avis: null, commentaire: '' });
    assert.ok(f.feedbacks.some(([message, options]) => /Avis non enregistré/.test(message) && options.tone === 'error'));
    f.setWriteFailure(false);
    await f.pressAvis('S');
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
  });

  test(`${label}: text typed while the S write is in flight remains the last observation`, async t => {
    const f = await fixture(t, scenario, { avis: 'S', commentaire: '' });
    const input = await f.openComment();
    const slowWrite = deferred();
    f.setWriteBarrier(patch => patch.commentaire === scenario.expected ? slowWrite.promise : undefined);
    const saving = f.avisButton('S').props.onPress();
    await f.runtime.settle();
    assert.equal(f.attempts.length, 1);
    input.props.onChangeText('Observation ajoutée pendant la sauvegarde : 0,5 bar.');
    await f.runtime.settle();
    slowWrite.resolve();
    await saving;
    await f.advance(1000);
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: 'Observation ajoutée pendant la sauvegarde : 0,5 bar.' });
    assert.equal((await f.openComment()).props.value, f.getControl().commentaire);
  });

  test(`${label}: a deliberately cleared S observation stays empty across save and reopening`, async t => {
    const f = await fixture(t, scenario);
    await f.pressAvis('S');
    const input = await f.openComment();
    input.props.onChangeText('');
    await f.runtime.settle();
    await f.advance(1000);
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: '' });
    await f.reopen();
    await f.advance(1000);
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: '' });
  });

  test(`${label}: the export barrier waits for an S choice from the very first click`, async t => {
    const f = await fixture(t, scenario);
    const slowWrite = deferred();
    f.setWriteBarrier(() => slowWrite.promise);
    const saving = f.avisButton('S').props.onPress();
    assert.ok(f.load('saveActivity.js').getSaveActivity('v').pending > 0);
    let exportReady = false;
    const ready = f.load('durableAutosave.js').flushVisitAutosavesStrict('v').then(() => { exportReady = true; });
    await f.runtime.settle();
    assert.equal(exportReady, false, 'export cannot observe an unsaved positive choice');
    slowWrite.resolve();
    await Promise.all([saving, ready]);
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected });
    assert.equal(f.load('saveActivity.js').getSaveActivity('v').pending, 0);
  });

  test(`${label}: failed reserve cleanup blocks export and the same S retries after reopening`, async t => {
    const f = await fixture(t, scenario, { avis: 'N.S', commentaire: 'Ancienne action corrective.' });
    f.setReserveCleanupFailure(true);
    await f.pressAvis('S');
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected }, 'the control write already committed');
    assert.equal(f.reserves.length, 1, 'reserve cleanup did not silently succeed');
    assert.ok(f.feedbacks.some(([, options]) => options.tone === 'error'));
    await assert.rejects(f.load('durableAutosave.js').flushVisitAutosavesStrict('v'));
    f.setReserveCleanupFailure(false);
    await f.reopen();
    await f.advance(1000);
    assert.deepEqual(f.getControl(), { avis: 'S', commentaire: scenario.expected }, 'old reserve text cannot replace a saved S on remount');
    await f.pressAvis('S');
    assert.equal(f.reserves.length, 0);
    await f.load('durableAutosave.js').flushVisitAutosavesStrict('v');
    assert.equal(f.load('saveActivity.js').getSaveActivity('v').lastError, null);
  });
}

test('Persistent: a historical measured comment survives S and no measured value is fabricated', async t => {
  const measurement = { ...cases[0], sectionCode: 'releves.temperatures',
    field: { cle: 'Chauffage aller (°C)', type: 'controle', temperature: true } };
  const f = await fixture(t, measurement, { avis: null, commentaire: '62,5 °C' });
  await f.pressAvis('S');
  assert.deepEqual(f.getControl(), { avis: 'S', commentaire: '62,5 °C' });
  assert.deepEqual(Object.keys(f.writes[0]).sort(), ['avis', 'commentaire']);
  const empty = await fixture(t, measurement);
  await empty.pressAvis('S');
  assert.deepEqual(empty.getControl(), { avis: 'S', commentaire: '' });
});

test('Persistent: choosing N.S keeps a manual observation and it survives reopen', async t => {
  const personal = 'Précision terrain : fixation desserrée.';
  const f = await fixture(t, cases[0], { avis: null, commentaire: personal });
  await f.pressAvis('N.S');
  await f.advance(1000);
  await f.reopen();
  assert.deepEqual(f.getControl(), { avis: 'N.S', commentaire: personal });
  assert.equal((await f.openComment()).props.value, personal);
});

test('choice queues survive remounts, stay independent between visits, and release completed identities', async t => {
  const f = syncUiFixture();
  t.after(() => f.close());
  const { executerChoixControle } = f.load('controlChoiceAction.js');
  const queue = () => ({ current: Promise.resolve() });
  const firstWrite = deferred(), order = [];
  const first = executerChoixControle({ visiteId: 'v', sectionCode: 'conf-local.local', cle: 'A', queue: queue(),
    action: async ({ force }) => { assert.equal(force, false); await firstWrite.promise; order.push('first'); } });
  const remounted = executerChoixControle({ visiteId: 'v', sectionCode: 'conf-local.local', cle: 'A', queue: queue(),
    action: async ({ force }) => { assert.equal(force, true); order.push('remounted'); } });
  const otherVisit = executerChoixControle({ visiteId: 'other', sectionCode: 'conf-local.local', cle: 'A', queue: queue(),
    action: async ({ force }) => { assert.equal(force, false); order.push('other visit'); } });
  await otherVisit;
  assert.deepEqual(order, ['other visit']);
  assert.equal(f.load('saveActivity.js').getSaveActivity('other').pending, 0);
  assert.ok(f.load('saveActivity.js').getSaveActivity('v').pending > 0);
  firstWrite.resolve();
  await Promise.all([first, remounted]);
  assert.deepEqual(order, ['other visit', 'first', 'remounted']);
  await executerChoixControle({ visiteId: 'v', sectionCode: 'conf-local.local', cle: 'A', queue: queue(),
    action: async ({ force }) => { assert.equal(force, false, 'completed entries are released'); } });
});
