/**
 * Comparer à la dernière fois et confirmer (07/12/2026) : écart fort signalé
 * et commenté, valeur reprise à confirmer, fiche précédente retrouvée dans une
 * Mission passée sur le même site. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { ecartPrecedent, ecartsSansCommentaire, normalizeFormFields, reprendreValeurs, reprisNonRevus, texteEcart, champRevu } from '../missionFormEngine.js';
import { queryPreviousEntry } from '../missionFormsQueries.js';
import { queryOublis } from '../missionOublisQueries.js';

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
  { key: 'pression', type: 'number', label: 'Pression', unit: 'bar', ecart: 50 },
  { key: 'avancement', type: 'percent', label: 'Avancement' },
  { key: 'exploitant', type: 'text', label: 'Exploitant' },
]);
const by = (k) => FIELDS.find((f) => f.key === k);

test('écart : 20 % par défaut, seuil propre au champ, points pour un pourcentage', () => {
  assert.equal(by('pression').ecart, 50, 'seuil gardé par la normalisation');
  assert.equal(ecartPrecedent(by('depart'), 55, 70).fort, true);
  assert.equal(ecartPrecedent(by('depart'), 65, 70).fort, false);
  assert.equal(ecartPrecedent(by('pression'), 1.5, 2).fort, false, '25 % sous un seuil de 50 %');
  assert.equal(ecartPrecedent(by('avancement'), 65, 40).fort, true, '+25 points');
  assert.equal(ecartPrecedent(by('depart'), 5, 0).fort, true, 'depuis zéro');
  assert.equal(ecartPrecedent(by('depart'), '', 70), null);
  assert.equal(ecartPrecedent(by('exploitant'), 'A', 'B'), null, 'texte : pas d’écart chiffré');
  assert.equal(texteEcart(by('depart'), ecartPrecedent(by('depart'), 55, 70)), '70 → 55 °C (−21 %)');
  assert.equal(texteEcart(by('avancement'), ecartPrecedent(by('avancement'), 65, 40)), '40 → 65 % (+25 pt)');
});

test('écart sans commentaire : signalé tant que la note manque', () => {
  const avant = { depart: 70, avancement: 40 };
  assert.deepEqual(ecartsSansCommentaire(FIELDS, { depart: 55, avancement: 45 }, avant).map((e) => e.key), ['depart']);
  assert.deepEqual(ecartsSansCommentaire(FIELDS, { depart: 55, depart__note: 'Vanne fermée', avancement: 45 }, avant), []);
});

test('reprise : chaque valeur reprise reste à confirmer jusqu’à « Inchangé » ou une saisie', () => {
  const v = reprendreValeurs(FIELDS, { depart: 70, exploitant: 'BANC' });
  assert.deepEqual(reprisNonRevus(FIELDS, v).map((x) => x.key), ['depart', 'exploitant']);
  assert.deepEqual(reprisNonRevus(FIELDS, champRevu(v, 'exploitant')).map((x) => x.key), ['depart']);
});

async function seed(db) {
  db.sqlite.exec(`
    INSERT INTO mission_sites(id,name) VALUES('s1','BANC Chaufferie');
    INSERT INTO missions(id,family,type,label) VALUES('m2025','diagnostic','diagnostic_chaufferie_ss','Entretien 2025'),('m2026','diagnostic','diagnostic_chaufferie_ss','Entretien 2026');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('m2025','s1'),('m2026','s1');
    INSERT INTO mission_forms(id,label,target_type,fields_json) VALUES('f','Relevés chaufferie','site','${JSON.stringify(FIELDS)}');
    INSERT INTO mission_form_links(mission_id,form_id) VALUES('m2025','f'),('m2026','f');
    INSERT INTO mission_visits(id,mission_id,site_id,status) VALUES('v26','m2026','s1','in_progress');
    INSERT INTO mission_form_entries(id,mission_id,form_id,target_type,target_id,status,values_json,created_at,completed_at)
      VALUES('e25','m2025','f','site','s1','done','{"depart":70,"exploitant":"BANC"}','2025-11-10T08:00:00Z','2025-11-10T12:00:00Z');
    INSERT INTO mission_form_entries(id,mission_id,form_id,visit_id,target_type,target_id,status,values_json,created_at)
      VALUES('e26','m2026','f','v26','site','s1','draft','{"depart":52}','2026-12-07T08:00:00Z');
  `);
}

test('dernière fois : fiche d’une Mission passée sur le même site, terminée seulement', async () => {
  const db = await openDb();
  await seed(db);
  const prev = await queryPreviousEntry(db, 'e26');
  assert.equal(prev.id, 'e25');
  assert.equal(prev.mission_label, 'Entretien 2025');
  db.sqlite.exec(`UPDATE mission_form_entries SET status='draft' WHERE id='e25'`);
  assert.equal(await queryPreviousEntry(db, 'e26'), null, 'brouillon d’une autre Mission : ignoré');
});

test('À vérifier : écart fort sans commentaire et valeur reprise non confirmée', async () => {
  const db = await openDb();
  await seed(db);
  db.sqlite.exec(`UPDATE mission_form_entries SET values_json='${JSON.stringify({ depart: 52, exploitant: 'BANC', __repris: ['exploitant'] })}' WHERE id='e26'`);
  const list = await queryOublis(db, { missionId: 'm2026', visitId: 'v26' });
  const ecart = list.find((i) => i.check_key === 'ecart_sans_commentaire');
  assert.equal(ecart?.severity, 'warning');
  assert.match(ecart.message, /Température départ 70 → 52 °C \(−26 %\)/);
  assert.match(list.find((i) => i.check_key === 'repris_non_revu')?.message || '', /Exploitant/);
  db.sqlite.exec(`UPDATE mission_form_entries SET values_json='${JSON.stringify({ depart: 52, depart__note: 'Réglage hiver', exploitant: 'BANC' })}' WHERE id='e26'`);
  const apres = await queryOublis(db, { missionId: 'm2026', visitId: 'v26' });
  assert.ok(!apres.some((i) => ['ecart_sans_commentaire', 'repris_non_revu'].includes(i.check_key)));
});
