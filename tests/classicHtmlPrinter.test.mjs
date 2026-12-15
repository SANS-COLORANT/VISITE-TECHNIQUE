import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createClassicHtmlPrinter } from '../classicHtmlPrinterCore.js';

const options = Object.freeze({ html: '<html><body>Texte fidèle éè / photo</body></html>', width: 595, height: 842, base64: false });
const ok = { uri: 'file:///cache/fragment.pdf', numberOfPages: 2 };
const failure = (code, cleanupComplete = true) => Object.assign(new Error(code), { code, userInfo: { cleanupComplete } });
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

function fixture(overrides = {}) {
  const calls = [], cancels = [], removed = [], events = [], timers = new Map();
  let serial = 0;
  const nativeModule = {
    printHtmlToFile: async (id, received) => { calls.push({ id, options: received }); return ok; },
    cancelHtmlPrint: async id => { cancels.push(id); return true; },
    ...overrides.nativeModule,
  };
  const print = createClassicHtmlPrinter({
    platform: 'android', nativeModule,
    expoPrint: () => { throw new Error('Android cannot silently fall back to Expo'); },
    removeFile: async uri => { removed.push(uri); }, now: () => 1000,
    schedule: fn => { timers.set(++serial, fn); return serial; }, unschedule: id => timers.delete(id),
    ...overrides, nativeModule,
  });
  return { print, calls, cancels, removed, events, timers,
    onAttempt: event => events.push(event), tick: () => [...timers.values()].forEach(fn => fn()) };
}

test('native success passes the exact HTML/media profile once and clears polling', async () => {
  const f = fixture();
  assert.equal(await f.print(options, { onAttempt: f.onAttempt }), ok);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].options, options);
  assert.deepEqual(f.events.map(x => x.event), ['start', 'finish']);
  assert.equal(f.timers.size, 0);
});

test('a retry starts only after the native promise certifies completed cleanup', async () => {
  const pending = deferred(); let attempts = 0;
  const f = fixture({ nativeModule: { printHtmlToFile: async () => ++attempts === 1 ? pending.promise : ok } });
  const result = f.print(options, { onAttempt: f.onAttempt });
  await settle();
  assert.equal(attempts, 1);
  assert.equal(f.events.some(x => x.event === 'retry'), false);
  pending.reject(failure('METRA_REPORT_PRINT_TIMEOUT'));
  assert.equal(await result, ok);
  assert.equal(attempts, 2);
  assert.deepEqual(f.events.map(x => [x.event, x.attempt]), [['start', 1], ['error', 1], ['retry', 1], ['start', 2], ['finish', 2]]);
  assert.equal(f.timers.size, 0);
});

test('the second failed native attempt is terminal and explicitly blocks outer split/retry', async () => {
  let attempts = 0;
  const f = fixture({ nativeModule: { printHtmlToFile: async () => { attempts++; throw failure('METRA_REPORT_PRINT_WRITE'); } } });
  await assert.rejects(f.print(options), error => error.metraNativePrint && error.nativePrintSettled && error.retryExhausted);
  assert.equal(attempts, 2);
  assert.equal(f.timers.size, 0);
});

for (const [code, cleaned] of [['METRA_REPORT_PRINT_TIMEOUT', false], ['METRA_REPORT_PRINT_CLEANUP', false], ['METRA_REPORT_PRINT_LAYOUT', true]]) {
  test('no retry without cleanup confirmation or for a terminal failure: ' + code + '/' + cleaned, async () => {
    let attempts = 0;
    const f = fixture({ nativeModule: { printHtmlToFile: async () => { attempts++; throw failure(code, cleaned); } } });
    await assert.rejects(f.print(options), error => error.code === code && error.metraNativePrint && !error.retryExhausted && error.nativePrintSettled === cleaned);
    assert.equal(attempts, 1);
  });
}

test('a cancellation acknowledgement cannot settle the wrapper before native cleanup', async () => {
  const pending = deferred(); let cancel = false, calls = 0, finished = false;
  const f = fixture({ nativeModule: { printHtmlToFile: () => { calls++; return pending.promise; } } });
  const result = f.print(options, { shouldCancel: () => cancel });
  result.then(() => { finished = true; }, () => { finished = true; });
  cancel = true; f.tick(); f.tick();
  await settle();
  assert.equal(f.cancels.length, 1, 'one native cancellation, even after repeated UI polls');
  assert.equal(finished, false, 'native acknowledgement is not print settlement');
  pending.reject(failure('METRA_REPORT_CANCELLED'));
  await assert.rejects(result, error => error.code === 'METRA_REPORT_CANCELLED' && error.nativePrintSettled);
  assert.equal(calls, 1);
  assert.equal(f.timers.size, 0);
});

test('successful write racing cancellation is deleted before it can reach the assembler', async () => {
  const pending = deferred(), deletion = deferred(); let cancel = false, finished = false;
  const removed = [];
  const f = fixture({ nativeModule: { printHtmlToFile: () => pending.promise }, removeFile: uri => { removed.push(uri); return deletion.promise; } });
  const result = f.print(options, { shouldCancel: () => cancel });
  result.catch(() => { finished = true; });
  cancel = true; f.tick(); pending.resolve(ok);
  await settle();
  assert.deepEqual(removed, [ok.uri]);
  assert.equal(finished, false);
  deletion.resolve();
  await assert.rejects(result, error => error.code === 'METRA_REPORT_CANCELLED' && error.nativePrintSettled);
  assert.equal(f.timers.size, 0);
});

test('cleanup failure during cancellation is not masked as a normal cancellation', async () => {
  const pending = deferred(); let cancel = false;
  const f = fixture({ nativeModule: { printHtmlToFile: () => pending.promise } });
  const result = f.print(options, { shouldCancel: () => cancel });
  cancel = true; f.tick(); pending.reject(failure('METRA_REPORT_PRINT_CLEANUP', false));
  await assert.rejects(result, error => error.code === 'METRA_REPORT_PRINT_CLEANUP' && !error.nativePrintSettled);
});

test('temporary-file deletion failure after the cancellation race is terminal', async () => {
  const pending = deferred(); let cancel = false;
  const f = fixture({ nativeModule: { printHtmlToFile: () => pending.promise }, removeFile: async () => { throw new Error('disk error'); } });
  const result = f.print(options, { shouldCancel: () => cancel });
  cancel = true; f.tick(); pending.resolve(ok);
  await assert.rejects(result, error => error.code === 'METRA_REPORT_PRINT_CLEANUP' && !error.nativePrintSettled);
});

test('a synchronous cancellation bridge failure is contained while native cleanup is still awaited', async () => {
  const pending = deferred(); let cancel = false, calls = 0, finished = false;
  const bridgeError = new Error('bridge unavailable');
  const f = fixture({ nativeModule: {
    printHtmlToFile: () => { calls++; return pending.promise; },
    cancelHtmlPrint: () => { throw bridgeError; },
  } });
  const result = f.print(options, { shouldCancel: () => cancel });
  result.catch(() => { finished = true; });
  cancel = true;
  assert.doesNotThrow(() => f.tick());
  await settle();
  assert.equal(finished, false);
  pending.reject(failure('METRA_REPORT_PRINT_TIMEOUT'));
  await assert.rejects(result, error => error === bridgeError && error.metraNativePrint && error.nativePrintSettled);
  assert.equal(calls, 1, 'no retry after cancellation request');
  assert.equal(f.timers.size, 0);
});

test('cancel before printing starts creates no native task', async () => {
  const f = fixture();
  await assert.rejects(f.print(options, { shouldCancel: () => true }), { code: 'METRA_REPORT_CANCELLED' });
  assert.equal(f.calls.length, 0);
  assert.equal(f.timers.size, 0);
});

test('an Android runtime without the new native module fails explicitly', async () => {
  const f = fixture({ nativeModule: { printHtmlToFile: undefined } });
  await assert.rejects(f.print(options), error => error.code === 'METRA_REPORT_PRINT_UNAVAILABLE' && error.metraNativePrint);
  assert.equal(f.calls.length, 0);
});

test('iOS preserves the existing Expo path and options', async () => {
  let received;
  const f = fixture({ platform: 'ios', expoPrint: async value => { received = value; return ok; } });
  assert.equal(await f.print(options), ok);
  assert.equal(received, options);
  assert.equal(f.calls.length, 0);
});

test('diagnostic callback errors cannot alter a successful PDF result', async () => {
  const f = fixture();
  assert.equal(await f.print(options, { onAttempt: () => { throw new Error('diagnostic failed'); } }), ok);
});

test('the production Java lifecycle compiles and exercises completion, cancellation and reentrant callbacks', () => {
  const destination = mkdtempSync(join(tmpdir(), 'metra-print-lifecycle-'));
  const actual = fileURLToPath(new URL('../native/metra-mission-tools/MetraPrintLifecycle.java', import.meta.url));
  const tests = fileURLToPath(new URL('./native/MetraPrintLifecycleTest.java', import.meta.url));
  try {
    // The JDK compiler is also addressable as a module when javac is not on PATH.
    const compile = spawnSync('java', ['-m', 'jdk.compiler/com.sun.tools.javac.Main', '-d', destination, actual, tests], { encoding: 'utf8' });
    assert.equal(compile.status, 0, compile.error?.message || compile.stderr || compile.stdout);
    const run = spawnSync('java', ['-cp', destination, 'com.metra.missiontools.MetraPrintLifecycleTest'], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.error?.message || run.stderr || run.stdout);
    assert.match(run.stdout, /7 lifecycle scenarios passed/);
  } finally { rmSync(destination, { recursive: true, force: true }); }
});
