/** Real SQLite regression: treatment notes, follow-up lineage and offline reopen. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readline = require('node:readline');
const { spawn } = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..');
function load(file, deps = {}) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map(m => m[1]);
  const code = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(deps), code + '\nreturn {' + names.join(',') + '};')(...Object.values(deps));
}
function sqlite(file) {
  const child = spawn('python3', [path.join(__dirname, 'photo_sqlite_harness.py'), file], { stdio: ['pipe', 'pipe', 'inherit'] });
  let sequence = 0, queue = Promise.resolve();
  const pending = new Map();
  readline.createInterface({ input: child.stdout }).on('line', line => {
    const data = JSON.parse(line), request = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error)); else request.resolve(data.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    child.stdin.write(JSON.stringify({ id, method, sql, params }) + '\n');
  });
  const db = {
    execAsync: sql => send('exec', sql),
    runAsync: (sql, params) => send('run', sql, params),
    getAllAsync: (sql, params) => send('all', sql, params),
    getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    withExclusiveTransactionAsync: work => {
      const task = queue.then(async () => {
        await send('run', 'BEGIN IMMEDIATE');
        try { const result = await work(db); await send('run', 'COMMIT'); return result; }
        catch (error) { await send('run', 'ROLLBACK'); throw error; }
      });
      queue = task.catch(() => {});
      return task;
    },
  };
  return { db, send, close: () => new Promise(resolve => { child.once('close', resolve); child.stdin.end(); }) };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metra-previous-followup-'));
  const file = path.join(dir, 'followup.db');
  let harness = sqlite(file), serial = 0;
  const api = () => load('patrimoineDb.js', { ...load('previousRemarkPolicy.js'),
    openAppDatabase: async () => harness.db, createId: () => 'followup-' + ++serial });
  try {
    await harness.send('migrate', '', [0, 57]);
    await harness.db.execAsync(`
      INSERT INTO clients(id,nom) VALUES('client','Client'),('other-client','Other');
      INSERT INTO sites(id,client_id,nom_site) VALUES('site','client','Site'),('other-site','other-client','Other');
      INSERT INTO installations(id,site_id,type_code,nom)
        VALUES('local','site','installation_technique','CTA'),('other-local','site','installation_technique','CTA 2'),
          ('external-local','other-site','installation_technique','External');
      INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut) VALUES
        ('old','site','local','remar_v1','2026-01-10','terminee'),
        ('current','site','local','remar_v1','2026-12-09','en_cours'),
        ('future','site','local','remar_v1','2027-01-09','en_cours'),
        ('other-visit','site','other-local','remar_v1','2026-01-10','terminee'),
        ('external-visit','other-site','external-local','remar_v1','2026-01-10','terminee');
      INSERT INTO remarques(id,visite_id,poste,prestation,intranet_etat_avancement)
        VALUES('root','old','Entretien P2','Filtre encrassé','Non réalisé'),
          ('unrelated','old','Observation','Autre défaut','Non réalisé'),
          ('external','external-visit','Observation','Autre client','Non réalisé');
      INSERT INTO remarques(id,visite_id,poste,prestation,reference_type,reference_id,intranet_etat_avancement)
        VALUES('copy','current','Entretien P2','Filtre encrassé','reserve_historique','root','Non réalisé'),
          ('later-copy','future','Entretien P2','Nouveau constat ultérieur','reserve_historique','root','Non réalisé'),
          ('other-local-copy','other-visit','Entretien P2','Autre local','reserve_historique','root','Non réalisé');
    `);
    const original = await harness.db.getFirstAsync("SELECT * FROM remarques WHERE id='root'");
    await api().synchroniserReservesSite('site');
    assert.equal((await harness.db.getAllAsync('SELECT * FROM reserves_suivi')).length, 5);
    await harness.db.runAsync(`UPDATE remarques SET poste='Remarque particulière',
      prestation='Remarque du 10/01/2026 traitée. Filtre remplacé.',origine='Reprise historique traitée',
      intranet_etat_avancement='Terminé',criticite=0 WHERE id='copy'`);
    await api().synchroniserReservesSite('site');
    const statuses = async () => new Map((await harness.db.getAllAsync('SELECT source_remarque_id,statut FROM reserves_suivi')).map(r => [r.source_remarque_id, r.statut]));
    let rows = await statuses();
    assert.equal(rows.get('root'), 'levee');
    assert.equal(rows.get('copy'), 'levee', 'an already materialized copy is closed when converted');
    for (const id of ['unrelated', 'later-copy', 'other-local-copy']) assert.equal(rows.get(id), 'ouverte', id);
    assert.deepEqual(await harness.db.getFirstAsync("SELECT * FROM remarques WHERE id='root'"), original);
    assert.equal((await harness.db.getAllAsync("SELECT * FROM historique_reserves WHERE type_evenement='levee'")).length, 2);
    console.log('PASS treatment closes only prior same-local lineage; original visit and later findings unchanged');

    await harness.db.execAsync(`
      INSERT INTO remarques(id,visite_id,poste,prestation,intranet_etat_avancement)
        VALUES('root-new','old','Observation','Ancien défaut','Non réalisé');
      INSERT INTO remarques(id,visite_id,poste,prestation,origine,reference_type,reference_id,intranet_etat_avancement,criticite)
        VALUES('note-new','current','Remarque particulière','Remarque précédente traitée.',
          'Reprise historique traitée','reserve_historique','root-new','Terminé',0);
      INSERT INTO remarques(id,visite_id,poste,prestation,origine,intranet_etat_avancement,criticite)
        VALUES('import-excel','current','Remarque particulière','Remarque précédente traitée.','Import Excel','Terminé',0),
          ('import-intranet','current','Remarque particulière','Remarque précédente traitée.','Intranet','Terminé',0),
          ('cancelled','current','Observation','Annulée','Import Excel','Annulé',0);
    `);
    await Promise.all([api().getStatsSitesPatrimoine('client'), api().getStatsSitesPatrimoine('client')]);
    rows = await statuses();
    assert.equal(rows.has('note-new'), false, 'a treatment note is not a new follow-up reserve');
    assert.equal(rows.get('root-new'), 'levee');
    assert.equal(rows.get('import-excel'), 'levee');
    assert.equal(rows.get('import-intranet'), 'levee');
    assert.equal(rows.get('cancelled'), 'archivee');
    assert.equal(rows.has('external'), false, 'client sync leaves other client data untouched');
    assert.equal((await harness.db.getAllAsync("SELECT * FROM historique_reserves WHERE type_evenement='levee'")).length, 3);
    const creation = await harness.db.getFirstAsync(`SELECT h.nouveau_statut FROM historique_reserves h
      JOIN reserves_suivi s ON s.id=h.reserve_id WHERE s.source_remarque_id='import-excel' AND h.type_evenement='creation'`);
    assert.equal(creation.nouveau_statut, 'levee');
    console.log('PASS concurrent client sync is idempotent; closed Excel/Intranet imports stay closed');

    const tracked = await harness.db.getFirstAsync("SELECT id FROM reserves_suivi WHERE source_remarque_id='root'");
    await harness.db.execAsync(`
      INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut)
        VALUES('intermediate','site','local','remar_v1','2026-06-01','terminee');
      INSERT INTO remarques(id,visite_id,poste,prestation,origine,reference_type,reference_id,intranet_etat_avancement,criticite,cree_le)
        VALUES('older-treatment','intermediate','Remarque particulière','Traitement consigné dans une visite intermédiaire.',
          'Reprise historique traitée','reserve_historique','root','Terminé',0,'2026-06-01T10:00:00.000Z');
    `);
    await api().reouvrirReserve(tracked.id, 'Nouveau contrôle demandé explicitement');
    await api().synchroniserReservesSite('site');
    assert.equal((await statuses()).get('root'), 'ouverte', 'an explicit later reopening is not repeatedly undone by an old note');
    assert.equal((await harness.db.getAllAsync("SELECT * FROM historique_reserves WHERE type_evenement='levee'")).length, 3);
    const raceReserve = await harness.db.getFirstAsync("SELECT id FROM reserves_suivi WHERE source_remarque_id='unrelated'");
    await harness.db.execAsync(`
      INSERT INTO remarques(id,visite_id,poste,prestation,origine,reference_type,reference_id,intranet_etat_avancement,criticite,cree_le)
        VALUES('race-treatment','current','Remarque particulière','Traitement historique avant réouverture manuelle.',
          'Reprise historique traitée','reserve_historique','unrelated','Terminé',0,'2000-01-01T10:00:00.000Z');
    `);
    const originalExclusive = harness.db.withExclusiveTransactionAsync;
    harness.db.withExclusiveTransactionAsync = async work => {
      harness.db.withExclusiveTransactionAsync = originalExclusive;
      await api().leverReserve(raceReserve.id, 'Levée manuelle après lecture');
      await api().reouvrirReserve(raceReserve.id, 'Réouverture manuelle après lecture');
      return originalExclusive(work);
    };
    await api().synchroniserReservesSite('site');
    assert.equal((await harness.db.getFirstAsync('SELECT statut FROM reserves_suivi WHERE id=?', [raceReserve.id])).statut, 'ouverte',
      'a reopening between the initial read and write lock is revalidated in the transaction');
    console.log('PASS concurrent manual reopening wins over a stale treatment selection');
    const before = await harness.db.getAllAsync('SELECT * FROM reserves_suivi ORDER BY id');
    await harness.close();
    harness = sqlite(file);
    assert.deepEqual(await harness.db.getAllAsync('SELECT * FROM reserves_suivi ORDER BY id'), before);
    assert.deepEqual(await harness.db.getFirstAsync("SELECT * FROM remarques WHERE id='root'"), original);
    assert.deepEqual(await harness.db.getAllAsync('PRAGMA foreign_key_check'), []);
    console.log('PASS follow-up/history survive SQLite reopen; manual reopening remains explicit');
  } finally {
    await harness.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
