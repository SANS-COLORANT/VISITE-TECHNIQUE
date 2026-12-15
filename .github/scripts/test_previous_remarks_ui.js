/** Actual UI callbacks: durable writes, visit isolation and explicit historical actions. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const babel = require('@babel/core');
const parser = require('@babel/parser');
const root = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'OptimizedRemarksPanel.js'), 'utf8');
const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'] });
const callbacks = new Map();
function walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'VariableDeclarator' && node.id?.type === 'Identifier' &&
      node.init?.type === 'CallExpression' && node.init.callee?.name === 'useCallback') {
    callbacks.set(node.id.name, node.init.arguments[0]);
  }
  if (node.type === 'FunctionDeclaration' && node.id) callbacks.set(node.id.name, node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') walk(value);
  }
}
walk(ast.program);
function callback(name, dependencies) {
  const node = callbacks.get(name);
  assert.ok(node, `Missing runtime callback ${name}`);
  const compiled = babel.transformSync(`(${source.slice(node.start, node.end)})`, {
    babelrc: false, configFile: false, plugins: ['@babel/plugin-transform-react-jsx'],
  }).code;
  return new Function(...Object.keys(dependencies), `return ${compiled}`)(...Object.values(dependencies));
}
function pure(file, names, dependencies = {}) {
  const code = fs.readFileSync(path.join(root, file), 'utf8')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:function|const)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${code}\nreturn {${names.join(',')}};`)(...Object.values(dependencies));
}
const policy = pure('previousRemarkPolicy.js', ['isPreviousRemarkTreatment', 'PREVIOUS_REMARK_TREATED_ORIGIN']);
const taxonomy = pure('remarkTaxonomy.js', ['REMARK_CATEGORIES', 'categoryForRemark', 'storedCategory']);
const presentation = pure('remarkPresentation.js', ['libelleRemarque', 'texteRemarqueSansPointFinal'],
  pure('intranetStorageAliases.js', ['candidateSectionCodes']));
const initial = { id: 'old', prestation: 'Courroie à remplacer', intranet_etat_avancement: 'Non réalisé' };
const resumed = { id: 'copy', reference_type: 'reserve_historique', reference_id: 'old', poste: 'Entretien P2' };
const treated = { ...resumed, poste: 'Remarque particulière', origine: policy.PREVIOUS_REMARK_TREATED_ORIGIN,
  criticite: 0, intranet_etat_avancement: 'Terminé' };
const estLevee = callback('estLevee', policy);
function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}
function harness(overrides = {}) {
  const events = [];
  const contexteVisiteRef = { current: { visiteId: 'v', actif: true } };
  const cache = new Map([['v', [{ id: 'draft', prestation: 'Saisie locale' }]]]);
  const dependencies = {
    actionsPrecedentes: true, visiteId: 'v', contexteVisiteRef, actionPrecedenteRef: { current: null },
    panneauActifRef: { current: true },
    setActionPrecedenteId: (id) => events.push(['busy', id]),
    flushDurableAutosaves: async () => { events.push(['flush']); return [{ status: 'fulfilled' }]; },
    reprendreRemarquePrecedente: async (...args) => { events.push(['persist', ...args]); return { remarqueId: 'copy' }; },
    remarksCache: {
      delete: (id) => { events.push(['cache.delete', id]); cache.delete(id); },
      set: (id, rows) => { events.push(['cache.set', id]); cache.set(id, rows); },
    },
    listerRemarquesVisite: async (id) => { events.push(['read.current', id]); return [resumed]; },
    listerRemarquesPrecedentesActionnables: async (id) => { events.push(['read.history', id]); return [{ ...initial, reprise_id: 'copy' }]; },
    setRemarques: (rows) => events.push(['rows', rows]),
    setPrecedentes: (rows) => events.push(['history', rows]),
    ouvrirRemarqueCourante: (row) => events.push(['open', row]),
    feedback: (...args) => events.push(['feedback', ...args]),
    Alert: { alert: (...args) => events.push(['alert', ...args]) },
    ...policy,
    ...overrides,
  };
  return { events, cache, dependencies, run: callback('reprendrePrecedente', dependencies) };
}
function eventNames(events) { return events.map((e) => e[0]); }

async function actions() {
  let h = harness({ actionsPrecedentes: false });
  await h.run(initial, 'reprendre');
  assert.deepEqual(h.events, [], 'other trames must not trigger the new feature');
  h = harness();
  await h.run({ ...initial, reprise_indisponible: 'Équipement dans un autre local' }, 'reprendre');
  await h.run({ ...initial, reprise_ambigue: true }, 'traitee');
  assert.deepEqual(h.events, [], 'invalid historical links cannot trigger a mutation callback');

  h = harness({ flushDurableAutosaves: async () => [{ status: 'rejected', reason: new Error('Disque indisponible') }] });
  await h.run(initial, 'reprendre');
  assert.deepEqual(eventNames(h.events), ['busy', 'alert', 'busy']);
  assert.equal(h.events[1][2], 'Disque indisponible');
  assert.ok(h.cache.has('v'), 'a failed draft must stay in the cache and editor');
  assert.equal(h.dependencies.actionPrecedenteRef.current, null);

  const saved = deferred();
  const persisted = deferred();
  const started = deferred();
  let mutations = 0;
  h = harness({
    flushDurableAutosaves: () => saved.promise,
    reprendreRemarquePrecedente: (...args) => { mutations++; started.resolve(args); return persisted.promise; },
  });
  const pending = h.run(initial, 'traitee');
  await h.run(initial, 'traitee');
  assert.equal(mutations, 0, 'even a double tap waits for durable autosave');
  assert.ok(h.cache.has('v'));
  saved.resolve([{ status: 'fulfilled' }]);
  assert.deepEqual(await started.promise, ['v', 'old', { action: 'traitee' }]);
  assert.ok(!eventNames(h.events).includes('open'), 'the editor cannot open before persistence succeeds');
  assert.ok(h.cache.has('v'), 'cache is preserved until the database commits');
  persisted.resolve({ remarqueId: 'copy' });
  await pending;
  assert.equal(mutations, 1, 'rapid taps make one mutation');
  const names = eventNames(h.events);
  assert.ok(names.indexOf('cache.delete') < names.indexOf('read.current'));
  assert.ok(names.indexOf('read.current') < names.indexOf('open'));
  assert.deepEqual(h.cache.get('v'), [resumed]);
  assert.equal(h.dependencies.actionPrecedenteRef.current, null);

  h = harness({ reprendreRemarquePrecedente: async () => { throw new Error('Autre local'); } });
  await h.run(initial, 'reprendre');
  assert.ok(h.cache.has('v'), 'a rejected action does not discard local data');
  assert.ok(!eventNames(h.events).includes('open'));
  assert.equal(h.events.find((e) => e[0] === 'alert')[1], 'Enregistrement impossible');

  const beforeSave = deferred();
  h = harness({ flushDurableAutosaves: () => beforeSave.promise });
  const oldVisit = h.run(initial, 'reprendre');
  h.dependencies.contexteVisiteRef.current = { visiteId: 'other', actif: true };
  beforeSave.resolve([]);
  await oldVisit;
  assert.deepEqual(eventNames(h.events), ['busy'], 'changing visits during autosave cancels the unsent action');
  assert.ok(h.cache.has('v'));

  const dbWrite = deferred();
  const dbStarted = deferred();
  h = harness({ reprendreRemarquePrecedente: () => { dbStarted.resolve(); return dbWrite.promise; } });
  const writeInFlight = h.run(initial, 'reprendre');
  await dbStarted.promise;
  h.dependencies.contexteVisiteRef.current = { visiteId: 'other', actif: true };
  dbWrite.resolve({ remarqueId: 'copy' });
  await writeInFlight;
  assert.deepEqual(eventNames(h.events), ['busy', 'flush', 'cache.delete'],
    'a committed action invalidates only its source visit cache without touching the new screen');
  assert.equal(h.events[2][1], 'v');

  h = harness({ listerRemarquesVisite: async () => { throw new Error('Lecture impossible'); } });
  await h.run(initial, 'reprendre');
  assert.equal(h.events.find((e) => e[0] === 'alert')[1], 'Remarque enregistrée, actualisation impossible',
    'refresh errors must not falsely report a rolled-back write');

  h = harness({ panneauActifRef: { current: false } });
  await h.run(initial, 'reprendre');
  assert.ok(eventNames(h.events).includes('rows'));
  assert.ok(!eventNames(h.events).includes('open') && !eventNames(h.events).includes('feedback'),
    'switching tabs keeps the saved data without showing a modal on the other tab');

  const opened = [];
  const open = callback('ouvrirRemarqueCourante', {
    estLevee, ...taxonomy, setFiltre: (v) => opened.push(['filter', v]),
    sections: { open: (v) => opened.push(['group', v]) }, setFicheId: (v) => opened.push(['sheet', v]),
  });
  open(treated);
  assert.deepEqual(opened, [['filter', 'levees'], ['group', ['poste-0']], ['sheet', 'copy']]);
  opened.length = 0;
  open({ ...treated, intranet_etat_avancement: 'Annulé' });
  assert.deepEqual(opened, [['filter', 'levees'], ['group', ['poste-0']], ['sheet', 'copy']],
    'an informational treatment note imported as cancelled is never an active issue');
  opened.length = 0;
  open(resumed);
  assert.deepEqual(opened, [['filter', 'actuelles'], ['group', ['poste-1']], ['sheet', 'copy']]);
}

function treeText(node) {
  if (node == null || node === false) return '';
  if (Array.isArray(node)) return node.map(treeText).filter(Boolean).join(' ');
  if (typeof node !== 'object') return String(node);
  return (node.children || []).map(treeText).filter(Boolean).join(' ');
}
function buttons(tree, result = []) {
  if (!tree || typeof tree !== 'object') return result;
  if (Array.isArray(tree)) { tree.forEach((v) => buttons(v, result)); return result; }
  if (tree.props?.accessibilityRole === 'button') result.push(tree);
  (tree.children || []).forEach((v) => buttons(v, result));
  return result;
}
function historyRow(item, rows = [], overrides = {}) {
  const taps = [];
  const deps = {
    actionsPrecedentes: true, remarques: rows, actionPrecedenteId: null,
    React: { createElement: (type, props, ...children) => ({ type, props, children }) },
    View: 'View', Text: 'Text', TouchableOpacity: 'TouchableOpacity',
    PictoOrb: 'PictoOrb', SevPill: 'SevPill', CvcIcon: 'CvcIcon',
    st: {}, ACTION_PICTOS: { reprise: 'reprise' }, COLORS: { orangeDark: '#D9531A' },
    criticiteDe: (r) => r.criticite ?? 2, estLevee, ...policy, ...presentation,
    titreReserve: callback('titreReserve', { ...policy, ...presentation }),
    ouvrirRemarqueCourante: (row) => taps.push(['open', row.id]),
    reprendrePrecedente: (row, action) => taps.push(['persist', row.id, action]),
    confirmerTraitementPrecedent: (row, copy) => taps.push(['confirm', row.id, copy?.id]),
    ...overrides,
  };
  const tree = callback('renderPrecedente', deps)({ item });
  return { tree, taps, actions: buttons(tree) };
}
function rendering() {
  let row = historyRow(initial);
  assert.deepEqual(row.actions.map(treeText), ['Reprendre', 'Déjà traitée']);
  row.actions[0].props.onPress(); row.actions[1].props.onPress();
  assert.deepEqual(row.taps, [['persist', 'old', 'reprendre'], ['confirm', 'old', undefined]],
    'treatment always goes through confirmation while reprise is one explicit action');
  assert.ok(treeText(row.tree).includes(initial.prestation));

  row = historyRow({ ...initial, reprise_id: 'copy' }, [resumed]);
  assert.deepEqual(row.actions.map(treeText), ['Ouvrir la reprise', 'Déjà traitée']);
  row.actions[0].props.onPress();
  assert.deepEqual(row.taps, [['open', 'copy']], 'existing copies open without creating a duplicate');

  row = historyRow({ ...initial, reprise_id: 'copy', traitement_id: 'copy' }, [treated]);
  assert.deepEqual(row.actions.map(treeText), ['Ouvrir la remarque']);
  assert.ok(treeText(row.tree).includes('Traitement consigné dans cette visite'));

  for (const status of ['Terminé', 'Annulé', ' Terminé ', ' Annulé ']) {
    row = historyRow({ ...initial, intranet_etat_avancement: status });
    assert.deepEqual(row.actions.map(treeText), ['Déjà traitée'], 'closed history cannot be reopened as an active reserve');
  }
  row = historyRow({ ...initial, reprise_ambigue: true });
  assert.equal(row.actions.length, 0, 'ambiguity offers no arbitrary matching action');
  row = historyRow({ ...initial, reprise_indisponible: 'Équipement dans un autre local' });
  assert.equal(row.actions.length, 0);
  assert.ok(treeText(row.tree).includes('Équipement dans un autre local'));
  const labeled = { ...initial, reference_libelle: 'item', display_reference_libelle: 'CTA toiture · Filtre G4 · Encrassement' };
  row = historyRow(labeled);
  assert.ok(treeText(row.tree).includes(labeled.display_reference_libelle));
  assert.equal(row.actions.length, 2, 'one unavailable row does not disable other historical remarks');
  assert.equal(labeled.reference_libelle, 'item', 'display enrichment never rewrites the historical label');
  row = historyRow(initial, [], { actionPrecedenteId: 'old' });
  assert.ok(row.actions.every((button) => button.props.disabled));
  row = historyRow(initial, [], { actionsPrecedentes: false });
  assert.equal(row.actions.length, 0, 'ICPE/RCU historical cards remain informational');

  let confirmation;
  const calls = [];
  const confirm = callback('confirmerTraitementPrecedent', {
    Alert: { alert: (...args) => { confirmation = args; } },
    reprendrePrecedente: (...args) => calls.push(args),
  });
  confirm(labeled, { ...resumed, prestation: 'Texte terrain modifié' });
  assert.equal(calls.length, 0, 'opening the confirmation does not persist');
  assert.match(confirmation[1], /Texte terrain modifié/);
  assert.ok(confirmation[1].includes(labeled.display_reference_libelle), 'confirmation identifies the exact CTA and child');
  assert.match(confirmation[1], /sera transformée/);
  confirmation[2][1].onPress();
  assert.deepEqual(calls, [[labeled, 'traitee']]);
}

async function protections() {
  const changed = [];
  const noEdit = {
    traitement: true, remarque: treated, ...policy, ...taxonomy,
    setPoste: (v) => changed.push(v), setPrix: (v) => changed.push(v), setDelai: (v) => changed.push(v),
    setEcheance: (v) => changed.push(v), setCriticite: (v) => changed.push(v),
    onPatch: (...v) => changed.push(v), modifierCriticiteRemarque: (...v) => changed.push(v),
    modifierRemarqueVisite: (...v) => changed.push(v), etatAvancement: 'Terminé',
    nombreOuNull: Number,
  };
  for (const name of ['changerPoste', 'changerPrix', 'changerDelai', 'changerEcheance', 'changerCriticite', 'changerEtatAvancement']) {
    await callback(name, noEdit)('new-value');
  }
  assert.deepEqual(changed, [], 'treated note keeps its type, informational severity and closed state');
  const lift = callback('confirmerLevee', {
    ...policy, estLevee, Alert: { alert: (...v) => changed.push(v) }, basculerLevee: (...v) => changed.push(v),
  });
  lift(treated);
  assert.deepEqual(changed, [], 'the common lift callback cannot reopen a treatment note');
  const relinkDeps = {
    actionsPrecedentes: true, ...policy,
    setRemarqueARattacher: (v) => changed.push(v), setOngletChoisi: (v) => changed.push(v), setCibles: (v) => changed.push(v),
  };
  callback('ouvrirRattachement', relinkDeps)(resumed);
  callback('ouvrirRattachement', relinkDeps)(treated);
  assert.deepEqual(changed, [], 'explicit reprise and treatment preserve their historical lineage');
  callback('ouvrirRattachement', { ...relinkDeps, actionsPrecedentes: false })(resumed);
  assert.equal(changed.length, 3, 'ordinary ICPE/RCU linkage behavior is preserved');

  const closeEvents = [];
  const context = { current: { visiteId: 'v', actif: true } };
  const ficheRef = { current: 'copy' };
  const deps = {
    actionsPrecedentes: true, visiteId: 'v', ficheId: 'copy', contexteVisiteRef: context,
    ficheCouranteRef: ficheRef, setFicheId: (id) => closeEvents.push(['close', id]),
    Alert: { alert: (...args) => closeEvents.push(['alert', ...args]) },
    flushDurableAutosaves: async () => [{ status: 'rejected', reason: new Error('Sauvegarde impossible') }],
  };
  assert.equal(await callback('fermerFiche', deps)(), false);
  assert.deepEqual(closeEvents.map((e) => e[0]), ['alert'], 'a failed save keeps the note editor open');
  closeEvents.length = 0;
  const gate = deferred();
  const closing = callback('fermerFiche', { ...deps, flushDurableAutosaves: () => gate.promise })();
  assert.deepEqual(closeEvents, []);
  gate.resolve([]);
  assert.equal(await closing, true);
  assert.deepEqual(closeEvents, [['close', null]], 'closing waits for the committed text');
  closeEvents.length = 0;
  ficheRef.current = 'another';
  assert.equal(await callback('fermerFiche', { ...deps, flushDurableAutosaves: async () => [] })(), false);
  assert.deepEqual(closeEvents, [], 'an old close callback cannot dismiss another note');
}

(async () => {
  await actions(); rendering(); await protections();
  console.log('PASS: historical remark UI actions, explicit treatment, durable saves, duplicate taps, visit isolation and immutable treatment identity');
})().catch((error) => { console.error(error); process.exitCode = 1; });
