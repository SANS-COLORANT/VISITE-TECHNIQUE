/**
 * Photos habituelles du type (07/12/2026) : apprises des visites des
 * Missions du même type, cochées pendant la visite, rappelées dans
 * « À vérifier » et « Préparer la visite ». Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { clePhoto, nomPhoto, queryPhotosHabituelles, queryPhotosVisite } from '../missionPhotosHabituelles.js';
import { queryOublis } from '../missionOublisQueries.js';
import { destinationOubli } from '../missionOublis.js';
import { queryPreparationVisite } from '../missionPreparation.js';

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

test('nom de photo : générique ignoré, chiffres et accents retirés', () => {
  assert.equal(clePhoto('Photo terrain'), null);
  assert.equal(clePhoto('IMG_2034'), null);
  assert.equal(clePhoto('Compteur 2'), clePhoto('compteur 1'));
  assert.equal(clePhoto('Plaque signalétique'), 'plaque signaletique');
  assert.equal(nomPhoto('Compteur n° 2'), 'Compteur');
  assert.equal(nomPhoto('Vue d’ensemble'), 'Vue d’ensemble');
});

let n = 0;
const photo = (mission, visit, label, type = 'terrain') => `INSERT INTO mission_photos(id,mission_id,visit_id,label,type,file_uri) VALUES('ph${n += 1}','${mission}','${visit}','${label}','${type}','file:///x.jpg');`;

async function seed(db) {
  db.sqlite.exec(`
    INSERT INTO mission_sites(id,name) VALUES('s1','BANC Chaufferie');
    INSERT INTO missions(id,family,type,label) VALUES('a','diagnostic','t','A'),('b','diagnostic','t','B'),('c','diagnostic','t','C'),('n','diagnostic','t','Nouvelle'),('autre','diagnostic','u','Autre type');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('n','s1');
    INSERT INTO mission_visits(id,mission_id,site_id,status) VALUES('va','a',NULL,'completed'),('vb','b',NULL,'completed'),('vc','c',NULL,'completed'),('vn','n','s1','in_progress'),('vu','autre',NULL,'completed');
    ${photo('a', 'va', 'Plaque chaudière')}${photo('a', 'va', 'Compteur 1')}${photo('a', 'va', 'Photo terrain')}
    ${photo('b', 'vb', 'Plaque chaudière')}${photo('b', 'vb', 'Compteur 2')}${photo('b', 'vb', 'Plaque', 'trame')}
    ${photo('c', 'vc', 'Plaque chaudière')}${photo('c', 'vc', 'Toiture')}
    ${photo('autre', 'vu', 'Toiture')}${photo('autre', 'vu', 'Toiture')}
  `);
}

test('apprises sur le même type : 2 visites et 30 % au moins, fiche et générique exclus', async () => {
  const db = await openDb();
  await seed(db);
  const h = await queryPhotosHabituelles(db, { missionType: 't', visitId: 'vn' });
  assert.equal(h.total, 3);
  assert.deepEqual(h.photos.map((p) => [p.label, p.fois]), [['Plaque chaudière', 3], ['Compteur', 2]]);
});

test('liste à cocher de la visite : une photo du même nom coche la ligne', async () => {
  const db = await openDb();
  await seed(db);
  db.sqlite.exec(photo('n', 'vn', 'Compteur 3'));
  const list = await queryPhotosVisite(db, { missionType: 't', visitId: 'vn' });
  assert.deepEqual(list.map((p) => [p.label, p.prise]), [['Plaque chaudière', false], ['Compteur', true]]);
});

test('À vérifier : photos habituelles non prises, vers la feuille Photos', async () => {
  const db = await openDb();
  await seed(db);
  const list = await queryOublis(db, { missionId: 'n', visitId: 'vn' });
  const item = list.find((i) => i.check_key === 'photos_habituelles_missing');
  assert.equal(item?.severity, 'info');
  assert.equal(item.famille, 'photos');
  assert.match(item.message, /Plaque chaudière/);
  assert.deepEqual(destinationOubli(item, { missionId: 'n', visitId: 'vn' }), { action: 'photos' });
  db.sqlite.exec(`${photo('n', 'vn', 'Plaque chaudière')}${photo('n', 'vn', 'Compteur')}`);
  const apres = await queryOublis(db, { missionId: 'n', visitId: 'vn' });
  assert.ok(!apres.some((i) => i.check_key === 'photos_habituelles_missing'));
});

test('Préparer la visite : photos habituelles à prendre', async () => {
  const db = await openDb();
  await seed(db);
  const prep = await queryPreparationVisite(db, { missionId: 'n', siteId: 's1', aujourdhui: '2026-12-07' });
  const photos = prep.sections.find((s) => s.key === 'photos');
  assert.deepEqual(photos?.items.map((i) => [i.label, i.detail]), [['Plaque chaudière', '3 visites sur 3'], ['Compteur', '2 visites sur 3']]);
});
