/**
 * Préparer la visite (07/12/2026) : page à lire avant de partir, tirée de ce
 * que l'app sait déjà. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { normalizeFormFields } from '../missionFormEngine.js';
import { traceVisite } from '../missionApprentissage.js';
import { dateFr, queryPreparationVisite, textePreparation } from '../missionPreparation.js';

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

const FIELDS = normalizeFormFields([
  { key: 'depart', type: 'number', label: 'Température départ', unit: '°C' },
  { key: 'photo', type: 'photo', label: 'Photo d’ensemble' },
]);

async function seed(db) {
  db.sqlite.exec(`
    INSERT INTO mission_sites(id,name,address,city,notes) VALUES('s1','BANC Chaufferie','12 rue du Banc','Versailles','Clé chez le gardien'),('s2','BANC Annexe',NULL,NULL,NULL);
    INSERT INTO missions(id,family,type,label) VALUES('m','diagnostic','diagnostic_chaufferie_ss','Entretien 2026');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('m','s1'),('m','s2');
    INSERT INTO mission_actors(id,mission_id,site_id,name,company,role,phone) VALUES('a1','m','s1','Paul Banc','BANC Exploitation','Gardien','0102030405');
    INSERT INTO mission_expected_documents(id,mission_id,label,status,due_date,responsible_actor_id) VALUES('d1','m','Contrat d’exploitation','expected','2026-11-30','a1'),('d2','m','Plans','received',NULL,NULL);
    INSERT INTO mission_points(id,mission_id,site_id,type,label,status,due_date) VALUES('p1','m','s1','reserve','Calorifuge à reprendre','open','2026-12-31'),('p2','m','s1','point','Fuite vanne','open','2026-12-01'),('p3','m','s1','point','Clos','closed',NULL);
    INSERT INTO mission_forms(id,label,target_type,fields_json) VALUES('f','Relevés chaufferie','site','${JSON.stringify(FIELDS)}');
    INSERT INTO mission_form_links(mission_id,form_id) VALUES('m','f');
    INSERT INTO mission_visits(id,mission_id,site_id,status,notes,completed_at) VALUES('v1','m','s1','completed','Portail code 1234','2026-11-20T16:00:00Z');
    INSERT INTO mission_form_entries(id,mission_id,form_id,visit_id,target_type,target_id,status,values_json)
      VALUES('e1','m','f','v1','site','s1','done','{"depart":70}');
    INSERT INTO mission_visit_checks(id,mission_id,visit_id,check_key,label,status,severity) VALUES('c1','m','v1','photos_manquantes','Photo du compteur manquante','open','warning');
  `);
  await traceVisite(db, 'm', 'v1');
}

test('dateFr', () => {
  assert.equal(dateFr('2026-11-20T16:00:00Z'), '20/11/2026');
  assert.equal(dateFr(''), '');
});

test('préparation : contacts, documents, réserves, resté à faire, fiches', async () => {
  const db = await openDb();
  await seed(db);
  const prep = await queryPreparationVisite(db, { missionId: 'm', siteId: 's1', aujourdhui: '2026-12-07' });
  const sec = Object.fromEntries(prep.sections.map((s) => [s.key, s.items]));
  assert.deepEqual(sec.contacts.map((i) => i.label), ['Adresse', 'Notes du site', 'Paul Banc · BANC Exploitation', 'Notes de la visite du 20/11/2026']);
  assert.match(sec.contacts[2].detail, /Gardien · 0102030405/);
  assert.deepEqual(sec.documents.map((i) => [i.label, i.tone]), [['Contrat d’exploitation', 'danger']], 'reçu exclu, retard en rouge');
  assert.match(sec.documents[0].detail, /auprès de Paul Banc · attendu depuis le 30\/11\/2026/);
  assert.deepEqual(sec.points.map((i) => i.label), ['Fuite vanne', 'Calorifuge à reprendre'], 'échéance dépassée d’abord, clos exclu');
  assert.equal(sec.points[1].detail.startsWith('Réserve'), true);
  const derniere = sec.derniere.map((i) => i.label);
  assert.ok(derniere.includes('Photo du compteur manquante'));
  assert.ok(derniere.includes('« Photo d’ensemble » resté vide'), 'champ vide en fin de visite et toujours vide');
  assert.equal(prep.derniere.id, 'v1');
  assert.equal(prep.total, prep.sections.reduce((n, s) => n + s.items.length, 0));
  const texte = textePreparation(prep);
  assert.match(texte, /^Préparer la visite · Entretien 2026 · BANC Chaufferie/);
  assert.match(texte, /\nDocuments à demander sur place\n- Contrat d’exploitation : /);
});

test('préparation : champ rempli depuis, plus rappelé ; autre site filtré', async () => {
  const db = await openDb();
  await seed(db);
  db.sqlite.exec(`UPDATE mission_form_entries SET values_json='{"depart":70,"photo":["x.jpg"]}' WHERE id='e1'`);
  const prep = await queryPreparationVisite(db, { missionId: 'm', siteId: 's1', aujourdhui: '2026-12-07' });
  const labels = prep.sections.flatMap((s) => s.items.map((i) => i.label));
  assert.ok(!labels.some((l) => l.includes('resté vide')));
  assert.ok(!labels.includes('Site jamais visité'), 'site s2 non choisi');
  assert.ok(!labels.some((l) => l.includes('non remplie')), 'fiche manquante du site s2 cachée sur s1');
  const s2 = await queryPreparationVisite(db, { missionId: 'm', siteId: 's2', aujourdhui: '2026-12-07' });
  const s2Labels = s2.sections.flatMap((s) => s.items.map((i) => i.label));
  assert.ok(!s2Labels.includes('Fuite vanne'), 'point du site s1 caché sur s2');
  assert.ok(s2Labels.includes('Contrat d’exploitation'), 'document de Mission partout');
  assert.ok(s2Labels.includes('Site jamais visité'));
  assert.ok(s2Labels.includes('Fiche « Relevés chaufferie » non remplie'));
});

test('préparation : souvent oublié sur les Missions du même type', async () => {
  const db = await openDb();
  db.sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('n','diagnostic','t','Nouvelle'),('a','diagnostic','t','A'),('b','diagnostic','t','B');
    INSERT INTO mission_visits(id,mission_id,status) VALUES('va','a','completed'),('vb','b','completed');
    INSERT INTO mission_visit_checks(id,mission_id,visit_id,check_key,label,status,severity) VALUES('x1','a','va','photo_compteur','Photo compteur','open','warning'),('x2','b','vb','photo_compteur','Photo compteur','open','warning');
  `);
  const prep = await queryPreparationVisite(db, { missionId: 'n', aujourdhui: '2026-12-07' });
  const souvent = prep.sections.find((s) => s.key === 'souvent');
  assert.deepEqual(souvent?.items.map((i) => [i.label, i.detail]), [['Photo compteur', '2 visites sur 2']]);
});

test('préparation : rien à signaler', async () => {
  const db = await openDb();
  db.sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('v','diagnostic','vide','Vide')`);
  const prep = await queryPreparationVisite(db, { missionId: 'v' });
  assert.equal(prep.total, 0);
  assert.match(textePreparation(prep), /Rien de particulier/);
  await assert.rejects(queryPreparationVisite(db, { missionId: 'absente' }), /introuvable/);
});
