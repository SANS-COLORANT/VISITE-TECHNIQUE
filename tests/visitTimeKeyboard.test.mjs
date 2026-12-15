import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatVisitTime, maskVisitTime, validVisitTime, visitTimeLocation, withVisitTimePanels } from '../visitTime.js';
import { sourceCallback } from './helpers/localNavigationHarness.mjs';

const keyboardSource = readFileSync(new URL('../keyboardFocus.js', import.meta.url), 'utf8');
const start = keyboardSource.indexOf('export function focusedFieldScrollDelta');
const end = keyboardSource.indexOf('\nfunction assignRef', start);
const delta = new Function('GAP', keyboardSource.slice(start, end).replace('export ', '') + '\nreturn focusedFieldScrollDelta;')(18);

test('the field moves just above the keyboard in a tablet viewport or resized window', () => {
  assert.equal(delta({ fieldTop: 910, fieldHeight: 48, viewportTop: 180, viewportHeight: 900, keyboardTop: 800 }), 176);
  assert.equal(delta({ fieldTop: 730, fieldHeight: 48, viewportTop: 180, viewportHeight: 620, keyboardTop: 800 }), 0);
  assert.equal(delta({ fieldTop: 200, fieldHeight: 48, viewportTop: 180, viewportHeight: 620, keyboardTop: 800 }), 0);
  assert.equal(delta({ fieldTop: 160, fieldHeight: 48, viewportTop: 180, viewportHeight: 620, keyboardTop: 800 }), -38);
});

test('large multiline comments do not oscillate after scrolling to their last line', () => {
  const frame = { fieldTop: 400, fieldHeight: 600, viewportTop: 180, viewportHeight: 620, keyboardTop: 800 };
  const move = delta(frame);
  assert.equal(move, 218);
  assert.equal(delta({ ...frame, fieldTop: frame.fieldTop - move }), 0);
  assert.equal(delta({ ...frame, fieldHeight: 0 }), 0);
});

test('time metadata is added once next to the date without mutating official definitions', () => {
  const panels = { 'p-infos': { Général: [{ cle: 'Date de la visite', type: 'champ' }], 'Informations générales': [{ cle: 'Date de visite', type: 'champ' }, { cle: 'Exploitant', type: 'champ' }] } };
  const before = JSON.stringify(panels);
  const next = withVisitTimePanels(panels);
  assert.equal(JSON.stringify(panels), before);
  assert.equal(next['p-infos']['Informations générales'][1].cle, 'Heure de visite');
  assert.deepEqual(visitTimeLocation(next), { panelId: 'p-infos', section: 'Informations générales', cle: 'Heure de visite' });
  assert.equal(withVisitTimePanels(next), next);
  assert.deepEqual(withVisitTimePanels({}), {});
});

test('time input keeps partial drafts and validates a 24-hour time', () => {
  assert.equal(formatVisitTime(new Date(2026, 11, 14, 9, 5)), '09:05');
  assert.equal(maskVisitTime('09:35'), '09:35');
  assert.equal(maskVisitTime('09'), '09');
  assert.equal(maskVisitTime(''), '');
  for (const value of ['00:00', '09:35', '23:59']) assert.equal(validVisitTime(value), true);
  for (const value of ['09', '24:00', '12:60', '', 'matin']) assert.equal(validVisitTime(value), false);
});

function tabFixture(save) {
  const events = [];
  const refs = { tabCommitSequenceRef: { current: 0 }, tabOrderRef: { current: ['p-infos', 'p-conf-ecs', 'p-releves'] },
    activeTabRef: { current: 'p-infos' }, transitionRef: { current: true }, navigationTouchedRef: { current: false }, pagerWidthRef: { current: 900 } };
  const commit = sourceCallback('VisiteScreen.js', 'completeTabChange', {
    ...refs, useCallback: fn => fn, visiteId: 'v', visitNavKey: 'visit:v', flushVisitAutosavesStrict: save,
    pagerX: { setValue: value => events.push(['pager', value]) }, setActiveTab: value => events.push(['tab', value]),
    patchVisitUiState: (...args) => events.push(['cache', ...args]), setNavigationState: (...args) => events.push(['navigation', ...args]),
    requestAnimationFrame: fn => fn(), warmPagerWindow: value => events.push(['warm', value]),
    Alert: { alert: (...args) => events.push(['alert', ...args]) },
  });
  return { ...refs, events, commit };
}

test('tab navigation cannot commit an ECS tab hidden while its save is pending', async () => {
  let release;
  const f = tabFixture(() => new Promise(resolve => { release = resolve; }));
  const pending = f.commit('p-conf-ecs');
  f.tabOrderRef.current = ['p-infos', 'p-releves'];
  release(); await pending;
  assert.equal(f.activeTabRef.current, 'p-infos');
  assert.equal(f.events.some(([kind]) => ['tab', 'cache', 'navigation'].includes(kind)), false);
  assert.equal(f.transitionRef.current, false);
});

test('an older tab save cannot replace a newer completed navigation', async () => {
  let release;
  let calls = 0;
  const f = tabFixture(() => ++calls === 1 ? new Promise(resolve => { release = resolve; }) : Promise.resolve());
  const old = f.commit('p-conf-ecs');
  await f.commit('p-releves');
  release(); await old;
  assert.equal(f.activeTabRef.current, 'p-releves');
  assert.deepEqual(f.events.filter(([kind]) => kind === 'tab'), [['tab', 'p-releves']]);
});

test('a failed tab save retains the original tab and never changes navigation memory', async () => {
  const f = tabFixture(async () => { throw new Error('SQLite indisponible'); });
  await f.commit('p-releves');
  assert.equal(f.activeTabRef.current, 'p-infos');
  assert.equal(f.events.some(([kind]) => ['tab', 'cache', 'navigation'].includes(kind)), false);
  assert.match(f.events.find(([kind]) => kind === 'alert')[2], /SQLite indisponible/);
  assert.equal(f.transitionRef.current, false);
});
