import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../persistentEquipmentDb.js', import.meta.url), 'utf8');
const bloc = src.slice(src.indexOf('const filesParVisite = new Map();'), src.indexOf('export function listerMaterielPersistant'));
const { enFileVisite, filesParVisite } = new Function(`${bloc}\nreturn { enFileVisite, filesParVisite };`)();
const pause = () => new Promise((r) => setTimeout(r, 5));

// The listing checks "not already in this visit" and then inserts. Run two at
// once against one shared table: without the queue both insert.
function listingSimule(table, visiteId) {
  return async () => {
    const deja = table.some((r) => r.visite === visiteId && r.equipement === 'E1');
    await pause();
    if (!deja) table.push({ visite: visiteId, equipement: 'E1' });
    return table.filter((r) => r.visite === visiteId).length;
  };
}

test('two listings of one visit at once insert the shared equipment once', async () => {
  const table = [];
  const [a, b] = await Promise.all([enFileVisite('V1', listingSimule(table, 'V1')), enFileVisite('V1', listingSimule(table, 'V1'))]);
  assert.equal(table.length, 1);
  assert.deepEqual([a, b], [1, 1]);
  // Control: the same race without the queue duplicates the row.
  const sansFile = [];
  await Promise.all([listingSimule(sansFile, 'V1')(), listingSimule(sansFile, 'V1')()]);
  assert.equal(sansFile.length, 2);
});

test('different visits stay concurrent; a failure does not block the next call', async () => {
  const ordre = [];
  const lent = (n) => async () => { ordre.push('debut ' + n); await pause(); ordre.push('fin ' + n); };
  await Promise.all([enFileVisite('A', lent('A')), enFileVisite('B', lent('B'))]);
  assert.deepEqual(ordre.slice(0, 2), ['debut A', 'debut B']);
  await assert.rejects(enFileVisite('A', async () => { throw new Error('boom'); }), /boom/);
  assert.equal(await enFileVisite('A', async () => 'ok'), 'ok');
  await pause();
  assert.equal(filesParVisite.size, 0, 'finished queues are forgotten');
});

test('listing and adding material share the per-visit queue', () => {
  assert.match(src, /export function listerMaterielPersistant\(visiteId\) \{\s*return enFileVisite\(visiteId, \(\) => listerMaterielPersistantSeul\(visiteId\)\);/);
  assert.match(src, /export function ajouterMaterielPersistant\(visiteId\) \{\s*return enFileVisite\(visiteId, \(\) => ajouterMaterielPersistantSeul\(visiteId\)\);/);
  assert.doesNotMatch(src, /withTransactionAsync/, 'no transaction inside: a caller in a transaction cannot wait on itself');
});
