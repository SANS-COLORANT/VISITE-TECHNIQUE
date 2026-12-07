/**
 * Reprise automatique et « Souvent oublié » (07/12/2026) : la nouvelle Mission
 * retrouve seule les Missions déjà faites qui lui ressemblent et reprend leur
 * façon de travailler (jamais leurs données de visite) ; la visite rappelle ce
 * qui a été souvent oublié sur les Missions du même type. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { applyMissionReprise, missionsSemblables, queryMissionsCandidates, resumeReprise } from '../missionReprise.js';
import { appliquerAppris, champsVides, queryAppris, traceVisite } from '../missionApprentissage.js';
import { queryOublis, queryResteAFaire } from '../missionOublisQueries.js';
import { normalizeFormFields } from '../missionFormEngine.js';

async function openDb() {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    sqlite,
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
  };
  await migrateDatabase(db);
  return db;
}

const T = 'diagnostic_chaufferie_ss';

async function seedReprise(db) {
  db.sqlite.exec(`
    INSERT INTO mission_clients(id,name) VALUES('c1','Bailleur BANC'),('c2','Ville BANC');
    INSERT INTO mission_sites(id,client_id,name) VALUES('s1','c1','BANC SST 01'),('s2','c2','BANC SST 02');
    INSERT INTO missions(id,family,type,label,client_id,modules_json,updated_at) VALUES
      ('m1','diagnostic','${T}','CEE Bailleur 2026','c1','{"added":["photos"],"removed":[]}','2026-11-20'),
      ('m2','diagnostic','${T}','CEE Ville 2025','c2',NULL,'2025-06-01'),
      ('m3','works','det_chantier','Chantier BANC','c1',NULL,'2026-12-01'),
      ('vide','diagnostic','${T}','Brouillon sans rien',NULL,NULL,'2026-12-05');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('m1','s1'),('m2','s2');
    INSERT INTO mission_forms(id,label,target_type,fields_json) VALUES('f1','Fiche SST','site','[]');
    INSERT INTO mission_forms(id,label,target_type,fields_json,archived) VALUES('f2','Ancienne fiche','site','[]',1);
    INSERT INTO mission_form_links(mission_id,form_id,sort_order) VALUES('m1','f1',0),('m1','f2',1),('m2','f1',0),('m3','f1',0);
    INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label,archived) VALUES('v1','mission','m1','oubli_regle','mesures_metier','Mesures',1);
    INSERT INTO mission_expected_documents(id,mission_id,type,label,status,comment) VALUES('d1','m1','plan','Plan du réseau','received','reçu le 12/11');
    INSERT INTO mission_visits(id,mission_id,site_id,status,completed_at) VALUES('vm1','m1','s1','done','2026-11-20T10:00:00Z');
    INSERT INTO mission_form_entries(id,mission_id,form_id,visit_id,target_type,target_id,values_json) VALUES('e1','m1','f1','vm1','site','s1','{"puissance":"900"}');
  `);
}

test('semblables : même type d’abord, même client et même site devant, Mission vide jamais proposée', async () => {
  const db = await openDb();
  await seedReprise(db);
  const rows = await queryMissionsCandidates(db);
  const parType = missionsSemblables(rows, { type: T, clientId: 'c1' });
  assert.deepEqual(parType.map((r) => r.id), ['m1', 'm2']);
  assert.deepEqual(parType[0].raisons, ['même type', 'même client']);
  assert.match(resumeReprise(parType[0]), /même type · même client · Bailleur BANC · visite du 20\/11\/2026 · 2 trames · 1 document attendu/);
  const parSite = missionsSemblables(rows, { type: T, siteId: 's2' });
  assert.equal(parSite[0].id, 'm2', 'même site : devant la plus récente');
  const sansChoix = missionsSemblables(rows, {});
  assert.deepEqual(sansChoix.map((r) => r.type), [T, 'det_chantier'], 'rien choisi : une Mission par type');
  assert.deepEqual(missionsSemblables(rows, { clientId: 'c2' }).map((r) => r.id), ['m2'], 'client seul : seulement ce client');
  assert.ok(!missionsSemblables(rows, { type: T }).some((r) => r.id === 'vide'));
});

test('reprise : trames, briques, réglages, documents remis à attendu ; aucune donnée de visite ; rejouable', async () => {
  const db = await openDb();
  await seedReprise(db);
  db.sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('neuve','diagnostic','${T}','CEE Bailleur 2027')`);
  const out = await applyMissionReprise(db, { sourceId: 'm1', missionId: 'neuve' });
  assert.deepEqual(out, { briques: true, trames: 1, vocabulaire: 1, documents: 1 });
  const all = (sql) => db.sqlite.prepare(sql).all().map((r) => ({ ...r }));
  assert.deepEqual(all(`SELECT form_id FROM mission_form_links WHERE mission_id='neuve'`).map((r) => r.form_id), ['f1'], 'trame archivée non reprise');
  assert.deepEqual(all(`SELECT key,archived FROM mission_vocabulary WHERE mission_id='neuve'`), [{ key: 'mesures_metier', archived: 1 }]);
  assert.deepEqual(all(`SELECT label,status,comment FROM mission_expected_documents WHERE mission_id='neuve'`), [{ label: 'Plan du réseau', status: 'expected', comment: null }]);
  assert.equal(all(`SELECT modules_json FROM missions WHERE id='neuve'`)[0].modules_json, '{"added":["photos"],"removed":[]}');
  for (const table of ['mission_form_entries', 'mission_visits', 'mission_photos', 'mission_points', 'mission_site_links']) {
    assert.equal(all(`SELECT COUNT(*) AS n FROM ${table} WHERE mission_id='neuve'`)[0].n, 0, `${table} : rien de copié`);
  }
  assert.deepEqual(await applyMissionReprise(db, { sourceId: 'm1', missionId: 'neuve' }), { briques: false, trames: 0, vocabulaire: 0, documents: 0 }, 'rejouée : rien en double');
});

const CHAUFFERIE = JSON.stringify([
  { key: 'puissance', type: 'number', label: 'Puissance chaudière' },
  { key: 'plaque', type: 'photo', label: 'Photo de plaque' },
  { key: 'remarque', type: 'text', label: 'Remarque' },
  { key: 'exploitant', type: 'text', label: 'Exploitant', required: true },
  { key: 'titre', type: 'section', label: 'Titre' },
]);

async function seedAppris(db) {
  db.sqlite.exec(`
    INSERT INTO mission_sites(id,name) VALUES('s1','BANC Chaufferie');
    INSERT INTO mission_forms(id,label,target_type,fields_json) VALUES('fc','Fiche chaufferie','mission','${CHAUFFERIE}');
  `);
  // Trois Missions passées du même type, une visite chacune.
  for (const [i, puissanceSurPlace] of [[1, false], [2, false], [3, true]]) {
    db.sqlite.exec(`
      INSERT INTO missions(id,family,type,label,updated_at) VALUES('p${i}','diagnostic','${T}','Passée ${i}','2026-11-0${i}');
      INSERT INTO mission_visits(id,mission_id,status) VALUES('vp${i}','p${i}','done');
      INSERT INTO mission_form_entries(id,mission_id,form_id,visit_id,target_type,values_json)
        VALUES('ep${i}','p${i}','fc','vp${i}','mission','${JSON.stringify(puissanceSurPlace ? { puissance: 500 } : {})}');
    `);
    await traceVisite(db, `p${i}`, `vp${i}`);
    // Au bureau : la puissance est complétée après coup, la remarque reste vide.
    db.sqlite.exec(`UPDATE mission_form_entries SET values_json='{"puissance":700,"plaque":[{"id":"x"}],"exploitant":"BANC"}' WHERE id='ep${i}'`);
    if (i < 3) db.sqlite.exec(`INSERT INTO mission_visit_checks(id,mission_id,visit_id,check_key,label,status) VALUES('ck${i}','p${i}','vp${i}','photo_ensemble_missing','Photo d’ensemble','open')`);
  }
}

test('trace de fin de visite : champs visibles vides seulement, sans titres ni calculs', () => {
  const fields = normalizeFormFields(CHAUFFERIE);
  assert.deepEqual(champsVides(fields, { puissance: 0, remarque: ' ' }).map((c) => c.key), ['plaque', 'remarque', 'exploitant']);
});

test('appris : rempli après la visite 2 fois sur 3, oubli ouvert 2 fois sur 3 ; jamais vide « sans objet »', async () => {
  const db = await openDb();
  await seedAppris(db);
  const appris = await queryAppris(db, { missionId: 'cur', missionType: T });
  assert.equal(appris.total, 3);
  assert.deepEqual(appris.oublis.get('photo_ensemble_missing'), { fois: 2, total: 3, label: 'Photo d’ensemble' });
  const puissance = appris.champs.get('fiche chaufferie|puissance');
  assert.deepEqual([puissance.fois, puissance.total], [2, 3]);
  assert.ok(appris.champs.get('fiche chaufferie|plaque'), 'photo prise après coup : 3 fois sur 3');
  assert.ok(!appris.champs.has('fiche chaufferie|remarque'), 'toujours vide : sans objet, pas un oubli');
  assert.equal((await queryAppris(db, { missionId: 'cur', missionType: 'det_chantier' })).champs.size, 0, 'autre type : rien appris');
  assert.equal((await queryResteAFaire(db, 'p1')).some((i) => i.check_key.startsWith('champ_vide') || i.check_key === 'fin_visite'), false, 'les traces ne sont pas des oublis');
});

test('visite suivante : rappel sur la fiche ouverte, obligatoire déjà signalé, désactivable', async () => {
  const db = await openDb();
  await seedAppris(db);
  db.sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('cur','diagnostic','${T}','Nouvelle');
    INSERT INTO mission_visits(id,mission_id,status) VALUES('vc','cur','in_progress');
    INSERT INTO mission_form_links(mission_id,form_id) VALUES('cur','fc');
    INSERT INTO mission_form_entries(id,mission_id,form_id,visit_id,target_type,values_json) VALUES('ec','cur','fc','vc','mission','{"plaque":[{"id":"p"}]}');
  `);
  const list = await queryOublis(db, { missionId: 'cur', visitId: 'vc' });
  const appris = list.filter((i) => i.regle === 'appris');
  assert.deepEqual(appris.map((i) => i.check_key), ['appris_champ:puissance'], 'plaque déjà prise : rien à rappeler');
  assert.equal(appris[0].entity_type, 'form_entry');
  assert.equal(appris[0].famille, 'valeurs');
  assert.match(appris[0].message, /2 visites sur 3 du même type/);
  assert.ok(!list.some((i) => i.check_key === 'appris_champ:exploitant'), 'obligatoire : déjà dans les champs obligatoires');
  db.sqlite.exec(`INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label,archived) VALUES('off','mission','cur','oubli_regle','appris','x',1)`);
  assert.equal((await queryOublis(db, { missionId: 'cur', visitId: 'vc' })).some((i) => i.regle === 'appris'), false);
});

test('oubli habituel : marqué et remonté devant les autres informations', () => {
  const list = [
    { check_key: 'a', severity: 'info', message: 'A' },
    { check_key: 'photo_ensemble_missing', severity: 'info', message: null },
  ];
  const appris = { oublis: new Map([['photo_ensemble_missing', { fois: 4, total: 5 }]]), champs: new Map() };
  appliquerAppris(list, appris, []);
  assert.equal(list[1].message, 'souvent oublié : 4 visites sur 5');
  assert.deepEqual(list[1].souvent, { fois: 4, total: 5 });
});

test('trame du constructeur : colonne Choix « Non conforme » ouvre une réserve, « Conforme » la lève', async () => {
  const { attachForm, completeEntry, createEntry, saveEntryValues, saveForm } = await import('../missionFormsQueries.js');
  const db = await openDb();
  db.sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('mb','control','controle','BANC contrôle'); INSERT INTO mission_visits(id,mission_id) VALUES('vb','mb');`);
  const fields = [{ type: 'table', label: 'Contrôles', key: 'controles', rowsToReserves: true, columns: [
    { label: 'Point contrôlé', type: 'text' }, { label: 'Avis BANC', type: 'select', options: ['Conforme', 'Non conforme'] },
  ] }];
  const formId = await saveForm(db, { label: 'Contrôle BANC', targetType: 'mission', fields });
  await attachForm(db, 'mb', formId);
  const e = await createEntry(db, { missionId: 'mb', formId, targetType: 'mission', visitId: 'vb' });
  await saveEntryValues(db, e, { controles: [{ __id: 'r1', point_controle: 'Soupape', avis_banc: 'Non conforme' }] });
  await completeEntry(db, e);
  const statut = () => db.sqlite.prepare(`SELECT status FROM mission_points WHERE mission_id='mb'`).all().map((r) => r.status);
  assert.deepEqual(statut(), ['open']);
  await saveEntryValues(db, e, { controles: [{ __id: 'r1', point_controle: 'Soupape', avis_banc: 'Conforme' }] });
  await completeEntry(db, e);
  assert.deepEqual(statut(), ['closed']);
});
