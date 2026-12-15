/** Actual panel callbacks and durable hooks over migrated, synthetic SQLite.
 * Native views are inert; no user database, network or device is used. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { syncUiFixture, deferred } from './helpers/visitSyncUiHarness.mjs';
import { textOf } from './helpers/localNavigationHarness.mjs';

const require = createRequire(import.meta.url), babel = require('@babel/core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const control = cle => ({ cle, type: 'controle' });
const item = cle => ({ field: control(cle), sectionCode: 'conf-local.local', key: `conf-local.local||${cle}` });

// Render list headers/rows but leave real nested hook components to explicit
// runtime.mount calls. Calling them as ordinary functions would hide hook bugs.
function walk(tree, match = () => true, result = []) {
  if (!tree || typeof tree !== 'object') return result;
  if (Array.isArray(tree)) { tree.forEach(row => walk(row, match, result)); return result; }
  if (tree.type === 'BottomSheet' && !tree.props.visible) return result;
  if (typeof tree.type === 'function') {
    if (tree.type.inert) return walk(tree.type(tree.props), match, result);
    return result;
  }
  if (match(tree)) result.push(tree);
  if (tree.type === 'SectionList') {
    walk(tree.props.ListHeaderComponent, match, result);
    for (const section of tree.props.sections || []) {
      walk(tree.props.renderSectionHeader?.({ section }), match, result);
      section.data.forEach((row, index) => walk(tree.props.renderItem({ item: row, index }), match, result));
    }
  }
  walk(tree.props.children, match, result);
  return result;
}
function findButton(screen, label) {
  const found = walk(screen.tree, node => node.type === 'TouchableOpacity'
    && (node.props.accessibilityLabel === label || textOf(node).trim() === label));
  assert.equal(found.length, 1, `One authored button « ${label} »`);
  return found[0];
}

async function fixture(t) {
  const f = syncUiFixture(), directory = mkdtempSync(path.join(tmpdir(), 'metra-positive-bulk-'));
  const filename = path.join(directory, 'visits.db');
  let sqlite = new DatabaseSync(filename), beforeWrite = null;
  sqlite.exec('PRAGMA foreign_keys=ON');
  const feedbacks = [], writes = [], state = { saved: 0 };
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async getAllAsync(sql, args = []) { return sqlite.prepare(sql).all(...args).map(row => ({ ...row })); },
    async getFirstAsync(sql, args = []) { const row = sqlite.prepare(sql).get(...args); return row ? { ...row } : null; },
    async runAsync(sql, args = []) {
      if (beforeWrite) await beforeWrite(sql, args);
      writes.push({ sql, args });
      return sqlite.prepare(sql).run(...args);
    },
    async withTransactionAsync(run) {
      sqlite.exec('BEGIN');
      try { const result = await run(); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
    async withExclusiveTransactionAsync(run) {
      sqlite.exec('BEGIN IMMEDIATE');
      try { const result = await run(db); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  await migrateDatabase(db);
  sqlite.exec(`
    INSERT INTO clients(id,nom) VALUES('c','Client synthétique');
    INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site synthétique');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('l','s','chaufferie','Local');
    INSERT INTO visites(id,site_id,installation_id,date_visite,trame_id) VALUES
      ('v','s','l','2026-12-15','icpe_v1'),('other','s','l','2026-12-13','vmc'),
      ('rem','s','l','2026-12-15','remar_v1'),('rem-old','s','l','2026-12-12','remar_v1');
    INSERT INTO equipements(id,installation_id,type_code,designation) VALUES('cta','l','CTA','CTA soufflage');
    INSERT INTO equipement_trames(equipement_id,trame_id,actif) VALUES('cta','remar_v1',1);
    INSERT INTO materiel(id,visite_id,equipement_id,categorie,designation) VALUES('m','rem','cta','CTA','CTA soufflage');
  `);
  const inert = name => {
    const view = props => f.runtime.react.createElement(name, props, props.children, props.right);
    view.inert = true;
    return view;
  };
  const empty = name => {
    const view = () => f.runtime.react.createElement(name);
    view.inert = true;
    return view;
  };
  f.mocks.set('database/index.js', { openAppDatabase: async () => db });
  f.mocks.set('xlsx', require('xlsx'));
  f.mocks.set('db.js', { getDb: async () => db,
    getChampsVisite: id => db.getAllAsync('SELECT * FROM champs_visite WHERE visite_id=?', [id]),
    getControlesVisite: id => db.getAllAsync('SELECT * FROM controles_visite WHERE visite_id=?', [id]),
    getVisite: id => db.getFirstAsync('SELECT * FROM visites WHERE id=?', [id]) });
  f.mocks.set('database/ids.js', { createId: () => 'synthetic-id' });
  f.mocks.set('trameRegistry.js', { obtenirTrame: id => ({ id, familyId: id, ui: {} }) });
  f.mocks.set('keyboardFocus.js', { KeyboardAwareTextInput: 'TextInput',
    KeyboardAwareSectionList: 'SectionList', KeyboardAwareFlatList: 'FlatList', KeyboardAwareScrollView: 'ScrollView' });
  f.mocks.set('fieldFeedback.js', { feedback: (...args) => feedbacks.push(args), hapticTick() {} });
  f.mocks.set('navigationMemory.js', { getNavigationScrollOffset: () => 0,
    hydrateNavigationState: async () => ({}), setNavigationScrollOffset() {} });
  f.mocks.set('useListScrollMemory.js', { restoreListScrollOffset() {} });
  f.mocks.set('useVisitEcsPresence.js', { useVisitEcsPresence: () => true });
  f.mocks.set('MetraPictos.js', { groupeDistribution: () => null, pictoIncendie: () => 'feu',
    pictoSection: () => ({ name: 'local' }), pictoTrame: () => 'local' });
  f.mocks.set('VisitKit.js', { ...Object.fromEntries(['BottomSheet', 'EmptyLine', 'FilterSeg', 'PictoOrb', 'SectionBanner', 'SubGroupTitle']
    .map(name => [name, inert(name)])), KIT: {}, useSectionsOuvertes: () => ({ isOpen: () => true, open() {}, toggle() {}, closeAll() {} }) });
  for (const name of ['DurableChampGenerique','RemarMeterField','PersistentControleGenerique','VmcControleGenerique',
    'PresetControleGenerique','PreAllumagePlanCard','PreAllumageModularPanel','PreAllumageInfoPanelBusiness',
    'PreAllumageInstallationPanelBusiness','PreAllumageConclusionPanel','ButtonGlow','PhotoButton',
    'OptimizedRegulationPanel','OptimizedRelevesPanel']) f.mocks.set(`${name}.js`, { [name]: empty(name) });
  f.mocks.set('remarkDb.js', {
    supprimerRemarqueControle: (visit, key) => db.runAsync('DELETE FROM remarques WHERE visite_id=? AND controle_key=?', [visit, key]),
    upsertRemarquePrescription: async () => { throw new Error('No invented N.S reserve in this positive fixture'); },
  });
  function internalComponents(file, names) {
    const code = babel.transformSync(readFileSync(path.join(root, file), 'utf8') + `\nexport {${names.join(',')}};`, {
      filename: file, babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code;
    const module = { exports: {} };
    new Function('require','module','exports','console','setTimeout','clearTimeout', code)(
      name => f.load(name.startsWith('./') ? name.slice(2) : name), module, module.exports,
      f.runtime.console, () => 0, () => {});
    return module.exports;
  }
  const panels = internalComponents('TrameGenericPanel.js', ['TrameGenericStaticPanel']);
  const remarPanels = internalComponents('RemarDynamicPanel.js', ['EquipmentCard', 'FieldRow']);
  const actions = f.load('controlBulkAction.js'), bulk = f.load('controlBulkDb.js');
  const autosave = f.load('durableAutosave.js'), activity = f.load('saveActivity.js');
  const partial = f.load('controlDb.js').upsertControlePartiel;
  const seed = (cle, avis, commentaire, visit = 'v') => partial(visit, 'conf-local.local', cle, { avis, commentaire });
  const stored = cle => db.getFirstAsync('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?', ['v','conf-local.local',cle]);
  const reserve = (id, key) => db.runAsync(
    'INSERT INTO remarques(id,visite_id,controle_key,poste,prestation,origine) VALUES(?,?,?,?,?,?)',
    [id,'v',key,'Conformité','Observation à suivre','controle']);
  const remar = f.load('remarDynamicDb.js');
  const seedRemar = (cle, avis, commentaire, visit = 'rem') => remar.enregistrerRemarValeur(visit,
    { ownerType:'equipement',ownerId:'cta',panelId:'p-remar-cta',sectionCode:'Local',cle,avis,commentaire });
  async function panel(fields = ['A','B'].map(control)) {
    const screen = f.runtime.mount(panels.TrameGenericStaticPanel, { visiteId:'v', panelId:'p-conf-local',
      sections:{ Local:fields }, onSaved: () => state.saved++ });
    await f.runtime.settle();
    return screen;
  }
  async function equipment(fields = ['A','B'].map(control)) {
    const screen = f.runtime.mount(remarPanels.EquipmentCard, { visiteId:'rem',panelId:'p-remar-cta',
      equipment:await db.getFirstAsync('SELECT * FROM equipements WHERE id=?',['cta']),
      family:'cta',sections:{Local:fields},autoOpen:true,onSaved:() => state.saved++ });
    await f.runtime.settle();
    return screen;
  }
  const act = (items, avis = 'S') => actions.executerLotControles('v', () => bulk.appliquerAvisControlesEnMasse(db,'v',items,avis));
  t.after(async () => {
    beforeWrite = null;
    f.close();
    try { await autosave.flushVisitAutosavesStrict(); } catch {}
    sqlite.close(); rmSync(directory, { recursive:true,force:true });
  });
  return { ...f, db, panels, remarPanels, actions, bulk, autosave, activity, partial, remar, seed, stored,
    reserve, seedRemar, panel, equipment, act, state, feedbacks, writes,
    setBeforeWrite(fn) { beforeWrite = fn; },
    async reopen() { sqlite.close(); sqlite = new DatabaseSync(filename); sqlite.exec('PRAGMA foreign_keys=ON'); },
  };
}

test('real generic button remains available for one old S without text; commit, cache and restart agree', async t => {
  const f = await fixture(t);
  await f.seed('A','S','');
  const screen = await f.panel([control('A')]);
  const initialWrites = f.writes.length;
  await f.advance(1000);
  assert.equal(f.writes.length, initialWrites, 'opening does not backfill historical S');
  await f.runtime.press(findButton(screen,'Tout en S'));
  const row = await f.stored('A');
  assert.equal(row.avis,'S');
  assert.match(row.commentaire,/satisfaisant/);
  assert.equal(f.state.saved,1);
  assert.equal(walk(screen.tree,n=>n.type==='TouchableOpacity'&&textOf(n)==='Tout en S').length,0);
  const cache=await f.panels.prechargerDonneesTrameGenerique('v');
  assert.equal(cache.controlesMap['conf-local.local||A'].commentaire,row.commentaire);
  f.runtime.unmount(screen); await f.autosave.flushVisitAutosavesStrict('v'); await f.reopen();
  assert.deepEqual(await f.stored('A'),row);
});

test('undo restores exact absent/null/free-text states and keeps a newer N.S plus its reserve and photo', async t => {
  const f = await fixture(t), free='  Relevé terrain : 1,5 bar.\nAccès libre.  ';
  await f.seed('A',null,free); await f.seed('C','S',null); await f.seed('D',null,null);
  const screen=await f.panel(['A','B','C','D'].map(control));
  await f.runtime.press(findButton(screen,'Tout en S'));
  assert.equal((await f.stored('A')).commentaire,free);
  await f.seed('D','N.S','Nouvelle observation après le lot.');
  await f.reserve('r','conf-local.local||D');
  await f.db.runAsync('INSERT INTO photos(id,visite_id,entite_key,uri) VALUES(?,?,?,?)',['p','v','remarque||r','file:///synthetic.jpg']);
  await f.feedbacks[0][1].action.onPress(); await f.runtime.settle();
  assert.deepEqual(await f.stored('A'),{avis:null,commentaire:free});
  assert.equal(await f.stored('B'),null);
  assert.deepEqual(await f.stored('C'),{avis:'S',commentaire:null});
  assert.deepEqual(await f.stored('D'),{avis:'N.S',commentaire:'Nouvelle observation après le lot.'});
  assert.equal((await f.db.getAllAsync('SELECT * FROM remarques')).length,1);
  assert.equal((await f.db.getFirstAsync('SELECT entite_key FROM photos WHERE id=?',['p'])).entite_key,'remarque||r');
  assert.match(f.feedbacks.at(-1)[0],/1 modification.*conserv/);
  assert.equal(f.state.saved,2);
});

test('real pending and in-flight durable drafts finish before fresh eligibility; stale UI never overwrites N.S', async t => {
  const f=await fixture(t), screen=await f.panel(['A','B','C'].map(control));
  const free=f.mountEditor('v', text=>f.partial('v','conf-local.local','A',{commentaire:text}), '');
  const defect=f.mountEditor('v', text=>f.partial('v','conf-local.local','B',{avis:'N.S',commentaire:text}), '');
  await f.runtime.settle();
  free.value[1]('Commentaire libre en attente.');
  defect.value[1]('Défaut saisi avant le lot.');
  const gate=deferred(), started=deferred();
  f.setBeforeWrite(async(sql,args)=>{
    if(sql.includes('INSERT INTO controles_visite')&&args[2]==='B'){started.resolve();await gate.promise;}
  });
  const pending=defect.value[2](); await started.promise;
  const click=findButton(screen,'Tout en S').props.onPress();
  await f.runtime.settle();
  assert.equal(screen.tree.props.pointerEvents,'none');
  assert.equal(await f.stored('C'),null);
  let exported=false;
  const exportBarrier=f.autosave.flushVisitAutosavesStrict('v').then(()=>{exported=true;});
  await f.runtime.settle(); assert.equal(exported,false);
  gate.resolve(); await pending; await click; await exportBarrier; await f.runtime.settle();
  assert.deepEqual(await f.stored('A'),{avis:'S',commentaire:'Commentaire libre en attente.'});
  assert.deepEqual(await f.stored('B'),{avis:'N.S',commentaire:'Défaut saisi avant le lot.'});
  assert.equal((await f.stored('C')).avis,'S');
  assert.equal(f.state.saved,1); assert.equal(exported,true);
  await f.advance(1000);
  assert.equal((await f.stored('B')).avis,'N.S');
});

test('failure on the second control rolls back all rows; UI reports it and pending export rejects', async t => {
  const f=await fixture(t), screen=await f.panel();
  const gate=deferred(), started=deferred();
  f.setBeforeWrite(async(sql,args)=>{
    if(sql.includes('INSERT INTO controles_visite')&&args[2]==='B'){
      started.resolve(); await gate.promise; throw new Error('Échec SQLite synthétique');
    }
  });
  const click=findButton(screen,'Tout en S').props.onPress(); await started.promise;
  const barrier=assert.rejects(f.autosave.flushVisitAutosavesStrict('v'),/Échec SQLite synthétique/);
  gate.resolve(); await click; await barrier; await f.runtime.settle();
  assert.equal(await f.stored('A'),null); assert.equal(await f.stored('B'),null);
  assert.equal(f.state.saved,0); assert.equal(f.feedbacks.length,0);
  assert.equal(f.runtime.alerts.at(-1)[0],'Avis en masse non enregistrés');
  await f.autosave.flushVisitAutosavesStrict('v');
  f.setBeforeWrite(null); await f.runtime.press(findButton(screen,'Tout en S'));
  assert.equal(f.state.saved,1); assert.equal((await f.stored('B')).avis,'S');
});

test('double tap and a second batch cannot race; a tracked photo prerequisite is still awaited', async t => {
  const f=await fixture(t), screen=await f.panel(), action=findButton(screen,'Tout en S').props.onPress;
  f.activity.beginExternalSave('photo:synthetic','v');
  const first=action(), second=action();
  await f.runtime.settle();
  await assert.rejects(f.actions.executerLotControles('v',async()=>{}),/déjà en cours/);
  assert.equal(await f.stored('A'),null);
  let complete=false;
  const barrier=f.autosave.flushVisitAutosavesStrict('v').then(()=>{complete=true;});
  await f.runtime.settle(); assert.equal(complete,false);
  f.activity.endExternalSave('photo:synthetic');
  await first; await second; await barrier; await f.runtime.settle();
  assert.equal(f.state.saved,1); assert.equal(f.feedbacks.length,1);
  assert.equal(f.writes.filter(row=>row.sql.includes('INSERT INTO controles_visite')).length,2);
  assert.equal(f.activity.getSaveActivity('v').pending,0);
});

test('reserve-bearing empty control is skipped visibly; all explicit non-S opinions and other visits stay intact', async t => {
  const f=await fixture(t), names=['A','B','C','D','E','F'];
  await f.reserve('r','conf-local.local||A');
  for(const [index,avis] of ['N.S','N.R','N.V','S.O'].entries()) await f.seed(names[index+1],avis,`Texte ${avis}`);
  await f.seed('F','N.S','Autre visite.','other');
  const screen=await f.panel(names.map(control));
  await f.runtime.press(findButton(screen,'Tout en S'));
  assert.equal(await f.stored('A'),null);
  for(const [index,avis] of ['N.S','N.R','N.V','S.O'].entries()) assert.equal((await f.stored(names[index+1])).avis,avis);
  assert.equal((await f.stored('F')).avis,'S');
  assert.equal((await f.db.getFirstAsync('SELECT avis FROM controles_visite WHERE visite_id=? AND cle=?',['other','F'])).avis,'N.S');
  assert.match(f.feedbacks.at(-1)[0],/1 contrôle.*réserve.*individuellement/);
});

test('a newly materialized reserve after bulk N.S prevents unsafe undo without inventing a diagnosis', async t => {
  const f=await fixture(t);
  const result=await f.act([item('A')],'N.S');
  assert.deepEqual(await f.stored('A'),{avis:'N.S',commentaire:''});
  await f.reserve('r','conf-local.local||A');
  const undone=await f.actions.executerLotControles('v',()=>f.bulk.annulerAvisControlesEnMasse(f.db,result));
  assert.equal(undone.restored.length,0); assert.equal(undone.skipped.length,1);
  assert.equal((await f.stored('A')).avis,'N.S');
  assert.equal((await f.db.getAllAsync('SELECT * FROM remarques')).length,1);
});

test('existing photo save failure remains a strict barrier while rolled-back batches do not leave a permanent error', async t => {
  const f=await fixture(t);
  f.activity.beginExternalSave('photo:broken','v');
  f.activity.endExternalSave('photo:broken',new Error('Photo non enregistrée'));
  await assert.rejects(f.act([item('A')]),/photo/i);
  assert.equal(await f.stored('A'),null);
  await assert.rejects(f.autosave.flushVisitAutosavesStrict('v'),/photo/i);
  f.activity.beginExternalSave('photo:broken','v'); f.activity.endExternalSave('photo:broken');
  await f.act([item('A')]); await f.autosave.flushVisitAutosavesStrict('v');
  assert.equal((await f.stored('A')).avis,'S');
});

test('real REMAR CTA quick S preserves free text, fills old empty S, and leaves historical N.S untouched', async t => {
  const f=await fixture(t), fields=['A','B','C','D','E'].map(cle=>({...control(cle),presets:{S:[{commentaire:`${cle} : état apparent satisfaisant.`}]}}));
  await f.seedRemar('A',null,'  Observation personnalisée : 27 °C.  ');
  await f.seedRemar('B','S','');
  await f.seedRemar('C','N.S','Défaut historique conservé.','rem-old');
  await f.seedRemar('E','S','  Ancien constat satisfaisant personnalisé.  ','rem-old');
  const screen=await f.equipment(fields);
  await f.runtime.press(findButton(screen,'Avis rapides · compléter les contrôles'));
  await f.runtime.press(findButton(screen,'S · Contrôles vérifiés et satisfaisants'));
  const values=await f.remar.listerRemarValeurs('rem','equipement','cta');
  assert.equal(values['p-remar-cta||Local||A'].commentaire,'  Observation personnalisée : 27 °C.  ');
  assert.equal(values['p-remar-cta||Local||A'].avis,'S');
  assert.equal(values['p-remar-cta||Local||B'].commentaire,'B : état apparent satisfaisant.');
  assert.equal(values['p-remar-cta||Local||C'].avis,'N.S');
  assert.equal(values['p-remar-cta||Local||C'].inherited,true);
  assert.equal(values['p-remar-cta||Local||D'].avis,'S');
  assert.equal(values['p-remar-cta||Local||E'].avis,'S');
  assert.equal(values['p-remar-cta||Local||E'].inherited,false);
  assert.equal(values['p-remar-cta||Local||E'].commentaire,'  Ancien constat satisfaisant personnalisé.  ');
  assert.equal(f.state.saved,1);
  assert.match(f.runtime.alerts.at(-1)[1],/^4 contrôle/);
});

test('REMAR individual S and a later N.R preserve freshly edited free observations through real hooks', async t => {
  const f=await fixture(t), field={...control('A'),presets:{S:[{commentaire:'État apparent satisfaisant.'}]}};
  await f.seedRemar('A',null,'Observation libre avant avis.');
  const screen=f.runtime.mount(f.remarPanels.FieldRow,{visiteId:'rem',item:field,ownerType:'equipement',
    ownerId:'cta',panelId:'p-remar-cta',section:'Local',saved:await f.remar.listerRemarValeurs('rem','equipement','cta')});
  await f.runtime.settle(); await f.runtime.press(findButton(screen,'Satisfaisant'));
  let rows=await f.remar.listerRemarValeurs('rem','equipement','cta');
  assert.equal(rows['p-remar-cta||Local||A'].commentaire,'Observation libre avant avis.');
  await f.runtime.press(findButton(screen,'Modifier'));
  const input=walk(screen.tree,node=>node.type==='TextInput'&&node.props.multiline)[0];
  input.props.onChangeText('  Nouvelle observation libre : 1,5 bar.  '); await f.runtime.settle();
  await f.runtime.press(findButton(screen,'Non réalisé / non vérifié')); await f.advance(1000);
  rows=await f.remar.listerRemarValeurs('rem','equipement','cta');
  assert.equal(rows['p-remar-cta||Local||A'].avis,'N.R');
  assert.equal(rows['p-remar-cta||Local||A'].commentaire,'  Nouvelle observation libre : 1,5 bar.  ');
});

test('REMAR individual choice is tracked before SQLite; immediate export waits and a failed choice is retryable', async t => {
  const f=await fixture(t), field={...control('A'),presets:{S:[{commentaire:'État apparent satisfaisant.'}]}};
  const screen=f.runtime.mount(f.remarPanels.FieldRow,{visiteId:'rem',item:field,ownerType:'equipement',
    ownerId:'cta',panelId:'p-remar-cta',section:'Local',saved:{}});
  await f.runtime.settle();
  const gate=deferred(), started=deferred();
  f.setBeforeWrite(async sql=>{if(sql.includes('INSERT INTO remar_values')){started.resolve();await gate.promise;}});
  const click=findButton(screen,'Satisfaisant').props.onPress();
  let exported=false;
  const barrier=f.autosave.flushVisitAutosavesStrict('rem').then(()=>{exported=true;});
  await started.promise; await f.runtime.settle(); assert.equal(exported,false);
  gate.resolve(); await click; await barrier; await f.runtime.settle();
  assert.equal((await f.remar.listerRemarValeurs('rem','equipement','cta'))['p-remar-cta||Local||A'].avis,'S');
  f.setBeforeWrite(sql=>{if(sql.includes('INSERT INTO remar_values'))throw new Error('Choix REMAR refusé');});
  await f.runtime.press(findButton(screen,'Non réalisé / non vérifié'));
  await assert.rejects(f.autosave.flushVisitAutosavesStrict('rem'),/contrôle.*pas pu être enregistré/);
  assert.equal(f.runtime.alerts.at(-1)[0],'Sauvegarde non terminée');
  f.setBeforeWrite(null); await f.runtime.press(findButton(screen,'Satisfaisant'));
  await f.autosave.flushVisitAutosavesStrict('rem');
  assert.equal(f.activity.getSaveActivity('rem').pending,0);
});

test('REMAR bulk rolls back on write failure and cannot cross the equipment/local boundary', async t => {
  const f=await fixture(t), bulk=f.load('remarControlBulkDb.js');
  const options={ownerType:'equipement',ownerId:'cta',panelId:'p-remar-cta',fields:['A','B'].map(cle=>({section:'Local',field:control(cle)}))};
  f.setBeforeWrite((sql,args)=>{if(sql.includes('INSERT INTO remar_values')&&args[5]==='B')throw new Error('Échec REMAR synthétique');});
  await assert.rejects(bulk.appliquerAvisRemarEnMasse(f.db,'rem',options),/Échec REMAR/);
  assert.equal((await f.db.getAllAsync('SELECT * FROM remar_values')).length,0);
  f.setBeforeWrite(null);
  await assert.rejects(bulk.appliquerAvisRemarEnMasse(f.db,'rem',{...options,ownerId:'absent'}),/hors du local/);
  assert.equal((await f.db.getAllAsync('SELECT * FROM remar_values')).length,0);
});
