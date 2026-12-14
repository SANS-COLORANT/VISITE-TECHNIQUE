import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PDFDocument, PDFName, PDFString, PDFNumber } from 'pdf-lib';
import { createClassicHtmlPrinter } from '../classicHtmlPrinterCore.js';
import { genererRapportPremiumAndroid } from '../reportPremium/premiumAndroidPipeline.js';

const source = readFileSync(new URL('../reportPremium/premiumExporter.js', import.meta.url), 'utf8');
const cut = (first, next) => source.slice(source.indexOf(first), source.indexOf(next));
const production = [
  cut('function verifierAnnulation(', 'const ASSET_NOMS'),
  cut('function selectionPhotos(', 'async function preparerPhoto('),
  cut('function imprimeur(', 'function nomFichier('),
  cut('async function exporterUn(', 'export async function exporterRapportPremium('),
].join('\n');
const polices = Object.fromEntries(['regular', 'bold'].map((name, i) => [name,
  readFileSync(new URL('../assets/report/premium/PTSans-' + (i ? 'Bold' : 'Regular') + '.ttf', import.meta.url)),
]));
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const nativeFailure = code => Object.assign(new Error(code), { code, userInfo: { cleanupComplete: true } });

function fixture({ failedCalls = [], waitAt = 0, readErrorAt = 0, corruptAt = 0, cancelReadAt = 0, diagnosticThrows = false } = {}) {
  const files = new Map(), logicalHtml = new Map(), timers = new Set();
  const calls = [], reads = [], deleted = [], logs = [], saved = [], published = [], cancels = [];
  const pending = deferred(), waiting = deferred();
  let photoStarts = 0, photoEnds = 0;
  const config = {
    photos: true, notes: false, cancelled: false,
    shouldCancel() { assert.equal(this, config, 'config cancellation method retains its context'); return this.cancelled; },
  };
  async function render(options, call) {
    if (!logicalHtml.has(options.html)) logicalHtml.set(options.html, logicalHtml.size + 1);
    const tag = logicalHtml.get(options.html);
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([options.width, options.height]);
    page.node.set(PDFName.of('MetraTestJob'), PDFNumber.of(tag));
    const links = [...options.html.matchAll(/href="(https:\/\/metra\.local\/[^\"]+)"/g)];
    if (links.length) page.node.set(PDFName.of('Annots'), pdf.context.obj(links.map(([, uri]) => pdf.context.register(pdf.context.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [10, 30, 200, 50], A: { S: 'URI', URI: PDFString.of(uri) },
    })))));
    const bytes = call === corruptAt ? new Uint8Array([0, 1, 2]) : await pdf.save();
    const uri = 'file:///cache/native-' + call + '.pdf';
    files.set(uri, bytes);
    return { uri, numberOfPages: 1 };
  }
  const nativeModule = {
    async printHtmlToFile(id, options) {
      calls.push({ id, options });
      const call = calls.length;
      if (failedCalls.includes(call)) throw nativeFailure('METRA_REPORT_PRINT_TIMEOUT');
      if (call === waitAt) { waiting.resolve(); return pending.promise; }
      return render(options, call);
    },
    async cancelHtmlPrint(id) { cancels.push(id); return true; },
  };
  const FileSystem = {
    cacheDirectory: 'file:///cache/',
    EncodingType: { Base64: 'base64' },
    async deleteAsync(uri) { deleted.push(uri); files.delete(uri); },
    async getInfoAsync(uri) { return { exists: files.has(uri), size: files.get(uri)?.length || 0 }; },
    async readAsStringAsync() { throw new Error('binary PDF must never become base64'); },
    async writeAsStringAsync() { throw new Error('binary PDF must never be written as base64'); },
  };
  const printClassicHtmlToFile = createClassicHtmlPrinter({
    platform: 'android', nativeModule,
    expoPrint: () => { throw new Error('premium must use owned native printer'); },
    removeFile: uri => FileSystem.deleteAsync(uri),
    schedule: fn => { timers.add(fn); return fn; }, unschedule: fn => timers.delete(fn),
  });
  const deps = {
    A4: { portrait: { width: 595, height: 842 }, landscape: { width: 842, height: 595 } },
    MIME_PDF: 'application/pdf', FileSystem, printClassicHtmlToFile,
    console: { log: text => logs.push(JSON.parse(text.replace(/^METRA_REPORT_(?:PROGRESS|METRICS) /, ''))) },
    async lireOctetsFichier(uri) {
      reads.push(uri);
      if (reads.length === readErrorAt) throw new Error('PRIVATE_READ_FAILURE');
      if (reads.length === cancelReadAt) config.cancelled = true;
      const bytes = files.get(uri);
      assert.ok(bytes instanceof Uint8Array);
      return bytes;
    },
    async ecrireOctetsFichier(uri, bytes) { saved.push(bytes); files.set(uri, bytes); },
    fichiersBinairesDisponibles: () => true,
    NativeModules: { MetraPdf: {
      async reportMemoryProfile() { return {}; },
      async copyReportToDocument(uri, destination) { published.push(files.get(uri)); return files.get(uri).length; },
    } },
    async creerFichierSafDepuisFichier(folder, name, mime, uri, copy) { await copy(uri, 'content://report'); return 'content://report'; },
    creerFichierSaf: () => { throw new Error('no base64 fallback'); },
    beginReportPhotoExport: () => photoStarts++, endReportPhotoExport: () => photoEnds++,
    chargerRessources: async () => ({ assets: {}, polices }),
    appliquerMiseEnPagePremium: datas => datas,
    chargerSignaturesPremium: async datas => datas,
    chargerPatrimoinePremium: async () => null,
    imageJpeg: async () => null, choisirBudgetPdf: () => 8,
    preparerPhoto: async () => 'data:image/jpeg;base64,AA==',
    genererRapportPremiumAndroid: args => genererRapportPremiumAndroid(diagnosticThrows
      ? { ...args, diagnostic: () => { throw new Error('diagnostic unavailable'); } } : args),
    nomFichier: () => 'rapport-test',
  };
  const run = new Function(...Object.keys(deps), production + '\nreturn exporterUn;')(...Object.values(deps));
  const datas = [{
    visite: { id: 'PRIVATE_VISIT', nom_client: 'PRIVATE_CLIENT', nom_site: 'PRIVATE_SITE', nom_local: 'Local', date_visite: '2026-12-01' },
    trame: { id: 'icpe_v1', nom: 'ICPE' },
    sections: [{ panelId: 'controle', title: 'Conformité', groups: [{ title: 'Local', rows: [{ label: 'Ventilation', type: 'controle', avis: 'S', comment: 'OK' }] }] }],
    remarques: [{ poste: 'P2', prestation: 'Réserve', cree_le: '2026-12-01' }],
    materiel: [{ designation: 'Pompe', nombre: '1' }],
  }];
  const photosConfig = [{ id: 'PRIVATE_PHOTO', label: 'Photo', visiteId: 'PRIVATE_VISIT', size: 'medium', ordre: 0 }];
  return { calls, reads, deleted, logs, saved, published, cancels, config, pending, waiting, timers, logicalHtml,
    photoCycles: () => [photoStarts, photoEnds],
    tick: () => [...timers].forEach(fn => fn()),
    run: () => run({ datas, config, photosConfig, dossier: 'content://folder' }),
  };
}

async function assertComplete(f) {
  assert.equal(f.saved.length, 1);
  assert.equal(f.published.length, 1);
  assert.equal(f.published[0], f.saved[0], 'the exact binary result reaches native file copy');
  const pdf = await PDFDocument.load(f.saved[0]);
  const tags = pdf.getPages().map(page => page.node.get(PDFName.of('MetraTestJob')).asNumber());
  assert.equal(new Set(tags).size, tags.length, 'no print attempt is appended twice');
  assert.equal(tags.length, f.logicalHtml.size, 'every completed logical print contributes its page');
  assert.ok(pdf.getPages().some(page => page.getWidth() === 842 && page.getHeight() === 595), 'landscape appendix stays landscape');
  assert.ok(f.calls.every(({ options }) => options.base64 === false &&
    ((options.width === 595 && options.height === 842) || (options.width === 842 && options.height === 595))));
  assert.ok(f.calls.some(({ options }) => /Sommaire/i.test(options.html)), 'table of contents also passes through the native owner');
  assert.equal(f.reads.length, f.logicalHtml.size);
  for (const uri of f.reads) assert.ok(f.deleted.includes(uri), 'every successful native temporary file is deleted');
  assert.deepEqual(f.photoCycles(), [1, 1]);
  assert.equal(f.timers.size, 0);
  assert.ok(f.logs.some(d => d.phase === 'print-start') && f.logs.some(d => d.phase === 'read-finish'));
  assert.ok(f.logs.some(d => d.phase === 'parse-start') && f.logs.some(d => d.phase === 'append-finish'));
  assert.doesNotMatch(JSON.stringify(f.logs), /PRIVATE_|<html|file:\/\/|data:image/);
  return f.logs.findLast(d => d.style === 'premium' && 'printJobs' in d);
}

test('real premium export routes cover/body/photos/landscape appendix/TOC through owned printing and preserves binary output', async () => {
  const f = fixture();
  assert.equal((await f.run()).uri, 'content://report');
  const metrics = await assertComplete(f);
  assert.equal(metrics.nativePrintCalls, f.calls.length);
  assert.equal(metrics.nativePrintRetries, 0);
  assert.equal(metrics.printJobs, f.logicalHtml.size);
});

test('one recovered native attempt is delegated to the real wrapper and never duplicates a premium page', async () => {
  const f = fixture({ failedCalls: [2] });
  await f.run();
  const metrics = await assertComplete(f);
  assert.equal(metrics.nativePrintRetries, 1);
  assert.equal(metrics.nativePrintCalls, f.calls.length);
  assert.equal(f.calls.length, f.logicalHtml.size + 1);
  assert.equal(f.calls[1].options.html, f.calls[2].options.html, 'only the failed HTML is retried');
});

test('a failed diagnostic callback cannot fail the real premium pipeline or prevent delivery', async () => {
  const f = fixture({ diagnosticThrows: true });
  assert.equal((await f.run()).uri, 'content://report');
  assert.equal(f.published.length, 1);
  assert.ok((await PDFDocument.load(f.published[0])).getPageCount() >= 5);
  assert.deepEqual(f.photoCycles(), [1, 1]);
});

test('exhausted native failure stops premium without another retry, partial write or publication', async () => {
  const f = fixture({ failedCalls: [2, 3] });
  await assert.rejects(f.run(), error => error.code === 'METRA_REPORT_PRINT_TIMEOUT' && error.retryExhausted);
  assert.equal(f.calls.length, 3, 'cover then exactly two attempts for the failed fragment');
  assert.equal(f.reads.length, 1);
  assert.deepEqual(f.saved, []);
  assert.deepEqual(f.published, []);
  assert.deepEqual(f.photoCycles(), [1, 1]);
});

test('cancellation while premium awaits printing is delivered natively and waits for cleanup', async () => {
  const f = fixture({ waitAt: 2 });
  let finished = false;
  const promise = f.run();
  promise.catch(() => { finished = true; });
  await f.waiting.promise;
  f.config.cancelled = true;
  f.tick();
  await Promise.resolve();
  assert.equal(f.cancels.length, 1);
  assert.equal(finished, false, 'native cancellation acknowledgement cannot publish or resolve an unfinished PDF');
  assert.equal(f.saved.length, 0);
  f.pending.reject(nativeFailure('METRA_REPORT_CANCELLED'));
  await assert.rejects(promise, { code: 'METRA_REPORT_CANCELLED' });
  assert.equal(f.calls.length, 2);
  assert.equal(f.reads.length, 1);
  assert.equal(f.published.length, 0);
  assert.deepEqual(f.photoCycles(), [1, 1]);
});

for (const mode of ['readErrorAt', 'corruptAt', 'cancelReadAt']) {
  test('premium ' + mode + ' deletes the printed file and cannot retry/append/publish failed bytes', async () => {
    const f = fixture({ [mode]: 2 });
    await assert.rejects(f.run());
    assert.equal(f.calls.length, 2);
    assert.equal(f.reads.length, 2);
    assert.ok(f.deleted.includes('file:///cache/native-2.pdf'));
    assert.equal(f.saved.length, 0);
    assert.equal(f.published.length, 0);
    assert.equal(f.timers.size, 0);
    assert.deepEqual(f.photoCycles(), [1, 1]);
    assert.ok(f.logs.some(d => d.phase === (mode === 'corruptAt' ? 'parse-error' : 'read-error')));
    assert.doesNotMatch(JSON.stringify(f.logs), /PRIVATE_|<html|file:\/\//);
  });
}
