/**
 * « Inventaire CEE par SST » : trame, Source automatique (photo de chaufferie),
 * journal des modifications, classeur. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import * as XLSX from '../node_modules/xlsx/xlsx.mjs';
import {
  CEE_SST_SOURCE, TRAME_CEE_SST, changementsFiche, classeurInventaireCee, lignesInventaireCee, queryInventaireCee, sourceSst,
} from '../missionInventaireCee.js';
import { normalizeFormFields } from '../missionFormEngine.js';
import { attachForm, createEntry, saveEntryValues, saveForm } from '../missionFormsQueries.js';
import { FORM_STARTERS } from '../missionFormStarters.js';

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

test('trame CEE : dans les exemples, rôles photo gardés, tableau de 6 colonnes', () => {
  assert.ok(FORM_STARTERS.some((s) => s.key === 'cee_sst'));
  const fields = normalizeFormFields(TRAME_CEE_SST.fields);
  assert.equal(fields.find((f) => f.key === 'photo_chaufferie').photoRole, 'vue_chaufferie');
  assert.equal(fields.find((f) => f.key === 'photo_plan').photoRole, 'plan');
  assert.equal(fields.find((f) => f.key === 'batiments').columns.length, 6);
  assert.equal(normalizeFormFields([{ type: 'photo', label: 'X', photoRole: 'autre' }])[0].photoRole, undefined);
});

test('Source : Visite avec une photo de chaufferie, sinon Hypothèse', () => {
  const photos = [{ site_id: 's1', phase_role: 'vue_chaufferie' }, { site_id: 's2', phase_role: 'plan' }];
  assert.equal(sourceSst('s1', photos), 'Visite');
  assert.equal(sourceSst('s2', photos), 'Hypothèse');
  assert.equal(sourceSst('s3', photos), 'Hypothèse');
});

test('journal : seule une valeur déjà remplie puis changée compte', () => {
  const fields = normalizeFormFields(TRAME_CEE_SST.fields);
  const c = changementsFiche({ nb_logements: 120, ville: '', photo_plan: [{ id: 'p' }], __reprise: {} }, { nb_logements: 125, ville: 'BANC-Ville', photo_plan: [] }, fields);
  assert.deepEqual(c.map((x) => [x.key, x.avant, x.apres]), [['nb_logements', 120, 125]]);
});

test('bout en bout : fiches, photos, journal puis classeur', async () => {
  const db = await openDb();
  db.sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('m1','campaign','inventaire_patrimonial','BANC CEE');
    INSERT INTO mission_sites(id,name) VALUES('s1','SST-BANC-2'),('s2','SST-BANC-10');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('m1','s1'),('m1','s2');
  `);
  const formId = await saveForm(db, { label: TRAME_CEE_SST.label, targetType: 'site', fields: TRAME_CEE_SST.fields, source: CEE_SST_SOURCE });
  await attachForm(db, 'm1', formId);
  const e1 = await createEntry(db, { missionId: 'm1', formId, targetType: 'site', targetId: 's1', targetLabel: 'SST-BANC-2' });
  const e2 = await createEntry(db, { missionId: 'm1', formId, targetType: 'site', targetId: 's2', targetLabel: 'SST-BANC-10' });
  await saveEntryValues(db, e1, { abonne: 'Résidence BANC', nb_logements: 120, logements_sociaux: true, batiments: [{ depart: 'SST-BANC-2-1', batiment: 'Bâtiment A', logements: 60, place: 'oui' }, {}] });
  await saveEntryValues(db, e1, { abonne: 'Résidence BANC', nb_logements: 125, logements_sociaux: true, batiments: [{ depart: 'SST-BANC-2-1', batiment: 'Bâtiment A', logements: 60, place: 'oui' }, {}] });
  await saveEntryValues(db, e2, { abonne: 'Domaine BANC', logements_sociaux: false });
  db.sqlite.exec(`INSERT INTO mission_photos(id,mission_id,site_id,file_uri,phase_role) VALUES('p1','m1','s1','file:///x/chaufferie_2.jpg','vue_chaufferie'),('p2','m1','s2','file:///x/plan_10.jpg','plan')`);

  const data = await queryInventaireCee(db, 'm1');
  assert.equal(data.entries.length, 2);
  assert.equal(data.journal.length, 1);
  const lignes = lignesInventaireCee(data);
  // Tri naturel : SST-BANC-2 avant SST-BANC-10.
  assert.deepEqual(lignes.synthese.map((r) => [r[0], r[1], r[5], r[6]]), [['Visite', 'SST-BANC-2', 'OUI', 125], ['Hypothèse', 'SST-BANC-10', 'NON', '']]);
  assert.deepEqual(lignes.batiments, [['Visite', 'SST-BANC-2', 'Résidence BANC', 'SST-BANC-2-1', 'Bâtiment A', 60, 'OUI', '', '']]);
  assert.deepEqual(lignes.photos.map((r) => r.slice(2)), [['chaufferie_2.jpg', ''], ['', 'plan_10.jpg']]);
  assert.deepEqual(lignes.journal[0].slice(1, 5), ['Synthèse', 'SST-BANC-2 · Nombre total de logements desservis', '120', '125']);

  // Revenir à la valeur d'origine efface la ligne du journal.
  await saveEntryValues(db, e1, { abonne: 'Résidence BANC', nb_logements: 120, logements_sociaux: true });
  assert.equal((await queryInventaireCee(db, 'm1')).journal.filter((j) => j.key === 'nb_logements').length, 0);

  const wb = classeurInventaireCee(XLSX, lignes);
  assert.deepEqual(wb.SheetNames, ['Synthèse', 'Chaufferie', 'Bâtiments', 'Photos', 'Journal modifications']);
  assert.equal(XLSX.utils.sheet_to_json(wb.Sheets['Synthèse'], { header: 1 })[0][0], 'Source');
});

test('sans trame CEE : rien', async () => {
  const db = await openDb();
  db.sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('m1','campaign','inventaire_patrimonial','BANC')`);
  assert.equal((await queryInventaireCee(db, 'm1')).forms, 0);
});
