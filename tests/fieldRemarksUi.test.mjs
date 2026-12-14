import test from 'node:test';
import assert from 'node:assert/strict';
import { button, nodes, sourceCallback } from './helpers/localNavigationHarness.mjs';
import { deferred, syncUiFixture } from './helpers/visitSyncUiHarness.mjs';
import { enrichirControleRemar } from '../remarControlPresets.js';

/** Execute real JSX, state and durable saves; native views and unrelated UI are inert. */
function fixture(t, initial = null) {
  const f = syncUiFixture();
  const writes = [], rows = [];
  let control = initial ? { ...initial } : { avis: null, commentaire: '' };
  const noOp = () => {};
  f.mocks.set('keyboardFocus.js', { KeyboardAwareTextInput: 'TextInput' });
  f.mocks.set('ControlPhotoAction.js', { ControlPhotoAction: () => null });
  f.mocks.set('fieldFeedback.js', { feedback: noOp, hapticTick: noOp });
  f.mocks.set('AideReglementaireSheet.js', { ouvrirAideReglementaire: noOp });
  f.mocks.set('controlDb.js', { upsertControlePartiel: async (visiteId, section, key, patch) => {
    writes.push(['control', structuredClone(patch)]); control = { ...control, ...patch };
  } });
  f.mocks.set('remarkDb.js', {
    listerRemarquesVisite: async () => structuredClone(rows),
    upsertRemarquePrescription: async (visiteId, key, prescription, origine) => {
      writes.push(['remark', structuredClone(prescription)]);
      rows.splice(0, rows.length, { id: 'remark', visite_id: visiteId, controle_key: key, ...prescription, origine });
      return 'remark';
    },
    supprimerRemarqueControle: async () => { rows.splice(0); },
  });
  const field = enrichirControleRemar({ cle: "Vase d'expansion", type: 'controle', presets: {} }, 'p-conf-chauffage');
  const Component = f.load('PresetControleGenerique.js').PresetControleGenerique;
  let screen;
  screen = f.runtime.mount(Component, {
    visiteId: 'v', sectionCode: 'conf-chauffage.conformite', trameId: 'remar_v1', field,
    etatInitial: { ...control },
    onEtatChange: patch => f.runtime.update(screen, { etatInitial: { ...screen.props.etatInitial, ...patch } }),
  });
  t.after(() => f.close());
  return { ...f, screen, rows, writes, getControl: () => control };
}

test('choosing an NS preset stores the corrective action and the later durable flush does not restore its old observation', async t => {
  const f = fixture(t);
  await f.runtime.settle();
  await f.runtime.press(button(f.screen.tree, 'N.S'));
  await f.runtime.press(button(f.screen.tree, 'Absent'));
  await f.advance(1000);
  assert.equal(f.getControl().commentaire, "Ajouter un vase d'expansion");
  assert.equal(f.rows[0].prestation, "Ajouter un vase d'expansion");
  assert.equal(nodes(f.screen.tree, n => n.type === 'TextInput')[0].props.value, "Ajouter un vase d'expansion");
  assert.deepEqual(f.runtime.warnings, []);
});

test('manual wording survives a blur and reopening, including its punctuation and measured values', async t => {
  const f = fixture(t);
  await f.runtime.settle();
  await f.runtime.press(button(f.screen.tree, 'N.S'));
  await f.runtime.press(button(f.screen.tree, 'Absent'));
  const personal = "Absence de vase d'expansion à confirmer avec Martin. Mesure : 1,5 bar.";
  let input = nodes(f.screen.tree, n => n.type === 'TextInput')[0];
  input.props.onChangeText(personal);
  await f.runtime.settle();
  input = nodes(f.screen.tree, n => n.type === 'TextInput')[0];
  await input.props.onBlur();
  await f.advance(1000);
  assert.equal(f.getControl().commentaire, personal);
  assert.equal(f.rows[0].prestation, personal, 'free text never goes through the preset action formatter');
  const props = { ...f.screen.props, etatInitial: { ...f.getControl() } };
  f.runtime.unmount(f.screen);
  const reopened = f.runtime.mount(f.load('PresetControleGenerique.js').PresetControleGenerique, props);
  await f.runtime.settle();
  assert.equal(nodes(reopened.tree, n => n.type === 'TextInput')[0].props.value, personal);
});

test('opening a historical NS observation never automatically converts or writes it', async t => {
  const historical = "Absence de vase d'expansion. Observation ancienne.";
  const f = fixture(t, { avis: 'N.S', commentaire: historical });
  await f.runtime.settle();
  await f.advance(1000);
  assert.equal(nodes(f.screen.tree, n => n.type === 'TextInput')[0].props.value, historical);
  assert.deepEqual(f.writes, []);
});

test('reloading and folding a REMAR equipment card waits for pending saves; a failure keeps the card open', async () => {
  const pending = deferred(), errors = [];
  let committed = false, reads = 0, expanded = true, values = {}, children = [];
  const load = sourceCallback('RemarDynamicPanel.js', 'load', {
    useCallback: fn => fn, visiteId: 'v', equipment: { id: 'cta' }, childType: 'mesure_cta',
    flushVisitAutosavesStrict: async () => { await pending.promise; committed = true; },
    listerRemarValeurs: async (_visit, owner) => { assert.equal(committed, true); reads++; return { latest: owner === 'equipement' ? '72,5' : '7,5' }; },
    listerRemarItems: async () => [{ id: 'child', nom: 'Soufflage' }],
    setValues: next => { values = next; }, setChildren: next => { children = next; },
  });
  const toggle = sourceCallback('RemarDynamicPanel.js', 'toggleExpanded', {
    load, setExpanded: next => { expanded = next(expanded); }, Alert: { alert: (...args) => errors.push(args) },
  });
  const saving = toggle();
  await Promise.resolve();
  assert.equal(expanded, true);
  assert.equal(reads, 0);
  pending.resolve();
  await saving;
  assert.equal(expanded, false);
  assert.equal(values.latest, '72,5');
  assert.equal(children[0].data.latest, '7,5');
  await toggle();
  assert.equal(expanded, true);
  const failing = sourceCallback('RemarDynamicPanel.js', 'toggleExpanded', {
    load: async () => { throw new Error('Disque indisponible'); },
    setExpanded: next => { expanded = next(expanded); }, Alert: { alert: (...args) => errors.push(args) },
  });
  await failing();
  assert.equal(expanded, true);
  assert.match(errors[0][1], /Disque indisponible/);
});
