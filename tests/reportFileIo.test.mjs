import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (chemin) => readFileSync(new URL(chemin, import.meta.url), 'utf8');
const source = lire('../reportFileIo.js');

// Load reportFileIo.js with fake file-system modules.
function charger({ File, FileSystem }) {
  const corps = source
    .replace(/^import .*$/gm, '')
    .replace(/^export (const|function|async function)/gm, '$1');
  const noms = ['TAILLE_BLOC_PDF', 'fichiersBinairesDisponibles', 'lireOctetsFichier', 'ecrirePdfFichier', 'ecrireOctetsFichier'];
  return new Function('File', 'FileSystem', `${corps}\nreturn { ${noms.join(', ')} };`)(File, FileSystem);
}

function disqueFactice() {
  const disque = new Map();
  const blocs = [];
  class File {
    constructor(uri) { this.uri = uri; }
    get size() { return disque.get(this.uri)?.length || 0; }
    create() { disque.set(this.uri, new Uint8Array(0)); }
    open() {
      const uri = this.uri;
      let offset = 0;
      return {
        readBytes(n) { blocs.push(n); const d = disque.get(uri); const out = d.slice(offset, offset + n); offset += out.length; return out; },
        writeBytes(b) {
          blocs.push(b.length);
          assert.equal(b.byteOffset, 0, 'each block is its own buffer');
          const d = disque.get(uri); const n = new Uint8Array(d.length + b.length); n.set(d); n.set(b, d.length); disque.set(uri, n); offset += b.length;
        },
        close() {},
      };
    }
  }
  const FileSystem = {
    EncodingType: { Base64: 'base64' },
    async getInfoAsync(uri) { return { exists: disque.has(uri), size: disque.get(uri)?.length || 0 }; },
    async readAsStringAsync() { throw new Error('no whole-file base64 read'); },
    async writeAsStringAsync() { throw new Error('no whole-file base64 write'); },
  };
  return { disque, blocs, File, FileSystem };
}

test('a large PDF goes to disk and back in 1 MB blocks, byte for byte', async () => {
  const d = disqueFactice();
  const io = charger(d);
  assert.equal(io.fichiersBinairesDisponibles(), true);
  const octets = new Uint8Array(2.5 * 1024 * 1024 + 7).map((_, i) => (i * 31) & 255);
  const pdf = { save: async () => octets, saveAsBase64: async () => { throw new Error('no base64 save'); } };
  await io.ecrirePdfFichier('file:///cache/r.pdf', pdf);
  assert.ok(d.blocs.every((n) => n <= io.TAILLE_BLOC_PDF), 'no block above 1 MB');
  assert.equal(d.blocs.length, 3);
  d.blocs.length = 0;
  const relu = await io.lireOctetsFichier('file:///cache/r.pdf');
  assert.deepEqual(relu, octets);
  assert.ok(d.blocs.every((n) => n <= io.TAILLE_BLOC_PDF));
});

test('an empty or short read is an error, not a truncated report', async () => {
  const d = disqueFactice();
  const io = charger(d);
  d.disque.set('file:///cache/vide.pdf', new Uint8Array(0));
  await assert.rejects(io.lireOctetsFichier('file:///cache/vide.pdf'), /vide/);
});

test('without the File API the legacy base64 path is kept', async () => {
  const d = disqueFactice();
  const appels = [];
  d.FileSystem.writeAsStringAsync = async (uri, b64) => { appels.push(b64); d.disque.set(uri, new Uint8Array(3)); };
  const io = charger({ File: undefined, FileSystem: d.FileSystem });
  assert.equal(io.fichiersBinairesDisponibles(), false);
  await io.ecrirePdfFichier('file:///cache/x.pdf', { saveAsBase64: async () => 'QUJD' });
  assert.deepEqual(appels, ['QUJD']);
});

test('File comes from the current API, never from the legacy entry point', () => {
  assert.match(source, /^import \{ File \} from 'expo-file-system';$/m);
  for (const f of ['../reportBuilder.js', '../reportEditorExporter.js', '../reportPremium/premiumExporter.js']) {
    assert.doesNotMatch(lire(f), /import \{ File \} from 'expo-file-system\/legacy'/, f);
  }
  const migration = lire('../.github/scripts/migrate_expo_54_legacy_filesystem.py');
  assert.ok(migration.includes('NAMESPACE_IMPORT = re.compile('));
  assert.doesNotMatch(migration, /before\.replace\("'expo-file-system'"/);
});

test('report exporters no longer pass the whole PDF as one base64 string', () => {
  const builder = lire('../reportBuilder.js');
  const habiller = builder.slice(builder.indexOf('async function habillerPdf'), builder.indexOf('async function exporterUnFormat'));
  assert.ok(habiller.includes('await PDFDocument.load(await lireOctetsFichier(uriSource))'));
  assert.ok(habiller.includes('return await ecrirePdfFichier(outUri, pdf);'));
  assert.doesNotMatch(habiller, /saveAsBase64|readAsStringAsync/);
  const copie = builder.slice(builder.indexOf('async function copierPdfVersDossier'), builder.indexOf('async function ecrireWordHtml'));
  assert.ok(copie.indexOf('copyReportToDocument') < copie.indexOf('readAsStringAsync'), 'native streamed copy first');
  const editeur = lire('../reportEditorExporter.js');
  assert.ok(editeur.includes('try{return await ecrirePdfFichier(uri,pdf);}'));
  const premium = lire('../reportPremium/premiumExporter.js');
  assert.ok(premium.includes('await ecrireOctetsFichier(uri, octets);'));
  assert.ok(premium.includes('const octets = await lireOctetsFichier(r.uri);'));
  assert.ok(premium.includes('return octets;'));
  const imprimeur = premium.slice(premium.indexOf('function imprimeur('), premium.indexOf('async function enregistrerPdf('));
  assert.doesNotMatch(imprimeur, /readAsStringAsync|EncodingType\.Base64/);
});
