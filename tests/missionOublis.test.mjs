/**
 * « Rien oublier » : liste par métier, réglages partout / Mission, détection
 * des oublis d'une visite (fiches, constats, seuils, photos, lieux, mesures,
 * documents) et du dossier. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { destinationOubli, mesuresMetierManquantes, reglesOubli, resumeListe, OUBLI_KIND } from '../missionOublis.js';
import { cleOubli, compterOublis, ignoreOubli, queryOublis, queryReglesOubli, resetRegleOubli, saveRegleOubli } from '../missionOublisQueries.js';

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

const FICHE_SST = JSON.stringify([
  { key: 'plaque', type: 'photo', label: 'Photo de plaque', required: true },
  { key: 'depart', type: 'number', label: 'Température départ', unit: '°C', min: 60, max: 90, required: true },
  { key: 'etat', type: 'verdict', label: 'État calorifuge', reserveOnNok: true },
]);

async function seed(db) {
  db.sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('m1','diagnostic','diagnostic_chaufferie_ss','BANC CEE');
    INSERT INTO mission_sites(id,name) VALUES('s1','BANC SST 01'),('s2','BANC SST 02');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('m1','s1'),('m1','s2');
    INSERT INTO mission_locations(id,site_id,kind,label) VALUES('l1','s1','room','Local échangeur'),('l2','s1','room','Local pompes'),('l3','s1','room','Couloir');
    INSERT INTO mission_equipment(id,site_id,location_id,type,brand,verification_status) VALUES
      ('e1','s1','l1','Échangeur','BANC','confirme'),('e2','s1','l2','Pompe','BANC','non_verifie');
    INSERT INTO mission_visits(id,mission_id,site_id,status,started_at) VALUES('v1','m1','s1','in_progress','2026-12-06T08:00:00Z');
    INSERT INTO mission_forms(id,label,target_type,fields_json) VALUES('f1','Fiche SST','site','${FICHE_SST}');
    INSERT INTO mission_form_links(mission_id,form_id) VALUES('m1','f1');
  `);
}

test('liste du métier : un suivi de chantier ne demande pas les mesures, un diagnostic si', () => {
  const chantier = reglesOubli({ missionType: 'det_chantier' });
  const diag = reglesOubli({ missionType: 'diagnostic_chaufferie_ss' });
  const on = (list, key) => list.find((r) => r.key === key).active;
  assert.equal(on(chantier, 'mesures_metier'), false);
  assert.equal(on(diag, 'mesures_metier'), true);
  assert.equal(on(chantier, 'photo_reserve'), true, 'photo de réserve : partout');
  assert.equal(on(chantier, 'documents_attendus'), true);
  assert.ok(chantier.every((r) => r.source === 'metier'));
});

test('réglages : partout puis Mission, la Mission gagne', () => {
  const rows = [
    { kind: OUBLI_KIND, scope: 'global', mission_id: null, key: 'mesures_metier', archived: 0 },
    { kind: OUBLI_KIND, scope: 'mission', mission_id: 'M', key: 'mesures_metier', archived: 1 },
    { kind: 'object_type', scope: 'mission', mission_id: 'M', key: 'photo_reserve', archived: 1 },
  ];
  const chantier = (missionId) => reglesOubli({ missionType: 'det_chantier', missionId, rows });
  const mesures = (list) => list.find((r) => r.key === 'mesures_metier');
  assert.deepEqual([mesures(chantier('AUTRE')).active, mesures(chantier('AUTRE')).source], [true, 'partout']);
  assert.deepEqual([mesures(chantier('M')).active, mesures(chantier('M')).source], [false, 'mission']);
  assert.equal(chantier('M').find((r) => r.key === 'photo_reserve').active, true, 'un autre genre de vocabulaire ne compte pas');
});

test('mesures du métier : accents et casse ignorés', () => {
  const manquantes = mesuresMetierManquantes('chaufferie_neuve', [{ type: 'temperature depart' }, { type: 'PRESSION' }]);
  assert.ok(!manquantes.includes('Température départ'));
  assert.ok(!manquantes.includes('Pression'));
  assert.ok(manquantes.includes('CO fumées'));
  assert.equal(resumeListe(['a', 'b', 'c', 'd', 'e'], 3), 'a, b, c et 2 autre(s)');
});

test('visite : fiche attendue sur le site visité seulement, puis champs, constat, seuil', async () => {
  const db = await openDb();
  await seed(db);
  let list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  const keys = () => list.map((i) => `${i.check_key}:${i.entity_id || ''}`);
  assert.ok(keys().includes('fiche_attendue:f1|s1'), 'SST 01 sans fiche');
  assert.ok(!keys().includes('fiche_attendue:f1|s2'), 'SST 02 hors de cette visite');
  assert.ok(keys().includes('visit_empty:'));
  assert.ok(!list.some((i) => i.check_key === 'location_not_seen'), 'visite vide : pas de liste de locaux en plus');

  // La fiche de SST 02 est ouverte pendant la visite : SST 02 entre dans le périmètre.
  const values = { depart: 95, etat: 'nok' };
  db.sqlite.prepare(`INSERT INTO mission_form_entries(id,mission_id,form_id,target_type,target_id,target_label,visit_id,values_json,status) VALUES('fe2','m1','f1','site','s2','BANC SST 02','v1',?, 'draft')`).run(JSON.stringify(values));
  list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  const fe2 = list.filter((i) => i.entity_id === 'fe2').map((i) => i.check_key).sort();
  assert.deepEqual(fe2, ['constat_non_conforme', 'fiche_obligatoire', 'hors_seuil_commentaire']);
  assert.match(list.find((i) => i.check_key === 'fiche_obligatoire').message, /BANC SST 02 · Photo de plaque/);
  assert.ok(keys().includes('fiche_attendue:f1|s1'));

  db.sqlite.prepare(`UPDATE mission_form_entries SET values_json=? WHERE id='fe2'`).run(JSON.stringify({ ...values, plaque: [{ id: 'p', uri: 'x' }], depart__note: 'Loi d’eau déréglée', etat__note: 'Calorifuge arraché' }));
  list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  assert.equal(list.filter((i) => i.entity_id === 'fe2').length, 0, 'commentaire et constat : plus rien sur cette fiche');
  assert.equal(list[0].severity, 'warning', 'avertissements d’abord');
});

test('visite : réserve sans photo ni constat, locaux équipés non vus, photo d’ensemble, mesures, documents', async () => {
  const db = await openDb();
  await seed(db);
  db.sqlite.exec(`
    INSERT INTO mission_points(id,mission_id,site_id,visit_origin_id,location_id,type,label,status) VALUES('p1','m1','s1','v1','l1','reserve','Fuite vanne','open');
    INSERT INTO mission_measures(id,mission_id,visit_id,site_id,equipment_id,type,value_number,unit) VALUES('me1','m1','v1','s1','e1','Température départ',72,'°C');
    INSERT INTO mission_expected_documents(id,mission_id,site_id,label,status) VALUES('d1','m1','s1','PV d’essai','expected'),('d2','m1','s2','DOE','expected'),('d3','m1','s1','Notice','received');
  `);
  let list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  const has = (key, id = null) => list.some((i) => i.check_key === key && (id === null || i.entity_id === id));
  assert.ok(has('photo_reserve', 'p1'));
  assert.ok(has('constat_point', 'p1'));
  assert.ok(has('point_responsible_missing', 'p1'));
  assert.ok(has('location_not_seen', 'l2'), 'local pompes équipé, rien noté');
  assert.ok(!has('location_not_seen', 'l1'), 'local échangeur : mesure et réserve');
  assert.ok(!has('location_not_seen', 'l3'), 'couloir sans équipement : pas attendu');
  assert.ok(has('photo_ensemble_missing'));
  assert.ok(has('mesures_metier_missing'));
  assert.ok(!list.find((i) => i.check_key === 'mesures_metier_missing').message.includes('Température départ'));
  assert.ok(has('equipment_photo_missing', 'e1'));
  assert.ok(has('expected_document_missing', 'd1'));
  assert.ok(!has('expected_document_missing', 'd2'), 'document de SST 02 : hors visite');
  assert.ok(!has('expected_document_missing', 'd3'), 'reçu');
  assert.ok(!has('visit_empty'));

  db.sqlite.exec(`
    INSERT INTO mission_photos(id,mission_id,visit_id,point_id,file_uri) VALUES('ph1','m1','v1','p1','x');
    INSERT INTO mission_photos(id,mission_id,visit_id,file_uri) VALUES('ph2','m1','v1','y');
    INSERT INTO mission_voice_notes(id,mission_id,visit_id,point_id,transcript) VALUES('vn1','m1','v1','p1','La vanne goutte au presse-étoupe');
  `);
  list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  assert.ok(!has('photo_reserve', 'p1'));
  assert.ok(!has('constat_point', 'p1'), 'une dictée sur la réserve vaut constat');
  assert.ok(!has('photo_ensemble_missing'));
});

test('ignorer pour cette visite, règle coupée sur la Mission, compte par famille', async () => {
  const db = await openDb();
  await seed(db);
  db.sqlite.exec(`INSERT INTO mission_points(id,mission_id,site_id,visit_origin_id,type,label,description,status) VALUES('p1','m1','s1','v1','reserve','Fuite','Goutte à goutte','open')`);
  let list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  const photo = list.find((i) => i.check_key === 'photo_reserve');
  assert.ok(photo);
  await ignoreOubli(db, { missionId: 'm1', visitId: 'v1', item: photo });
  list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  assert.ok(!list.some((i) => cleOubli(i) === cleOubli(photo)));
  assert.ok((await queryOublis(db, { missionId: 'm1', visitId: 'v1', withIgnored: true })).some((i) => cleOubli(i) === cleOubli(photo)));

  await saveRegleOubli(db, { missionId: 'm1', key: 'mesures_metier', active: false });
  assert.equal((await queryReglesOubli(db, 'm1', 'diagnostic_chaufferie_ss')).find((r) => r.key === 'mesures_metier').active, false);
  list = await queryOublis(db, { missionId: 'm1', visitId: 'v1' });
  assert.ok(!list.some((i) => i.check_key === 'mesures_metier_missing'));
  await resetRegleOubli(db, { missionId: 'm1', key: 'mesures_metier' });
  assert.equal((await queryReglesOubli(db, 'm1', 'diagnostic_chaufferie_ss')).find((r) => r.key === 'mesures_metier').source, 'metier');

  const n = compterOublis(list);
  assert.equal(n.total, list.length);
  assert.ok(n.lieux >= 1);
});

test('dossier : fiches de tous les sites, site jamais visité', async () => {
  const db = await openDb();
  await seed(db);
  const list = await queryOublis(db, { missionId: 'm1' });
  const ids = list.map((i) => `${i.check_key}:${i.entity_id || ''}`);
  assert.ok(ids.includes('fiche_attendue:f1|s1'));
  assert.ok(ids.includes('fiche_attendue:f1|s2'));
  assert.ok(ids.includes('site_not_seen:s2'));
  assert.ok(!ids.includes('site_not_seen:s1'));
  assert.ok(!ids.some((k) => k.startsWith('visit_empty')), 'rien de propre à une visite');
});

test('bouton « Aller » : chaque oubli mène au bon endroit', () => {
  const ctx = { missionId: 'm1', visitId: 'v1', siteId: 's1' };
  assert.deepEqual(destinationOubli({ entity_type: 'form_target', entity_id: 'f1|s2' }, ctx), { route: 'MissionForms', params: { missionId: 'm1', newEntryFormId: 'f1', newEntryTargetId: 's2' } });
  assert.equal(destinationOubli({ entity_type: 'form_entry', entity_id: 'fe2' }, ctx).route, 'MissionFormFill');
  assert.deepEqual(destinationOubli({ entity_type: 'location', entity_id: 'l2' }, ctx), { context: { locationId: 'l2' } });
  assert.deepEqual(destinationOubli({ entity_type: 'visit_photo' }, ctx), { action: 'photo' });
  assert.equal(destinationOubli({ entity_type: 'site', entity_id: 's2' }, ctx), null);
});
