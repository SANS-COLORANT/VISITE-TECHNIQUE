/**
 * Trames Missions, lot 2 et lot 3 : heure, pourcentage, entreprise (annuaire),
 * code-barres, pièce jointe, signature ; tableau tiré des réserves ouvertes ;
 * modèles plan de prévention, réception, levée de réserves, état des lieux,
 * maintenance.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import {
  computeFormValues,
  createField,
  entriesToRows,
  FIELD_TYPE_BY_KEY,
  formatFieldValue,
  heureEnHeures,
  initialTableRows,
  isEmptyValue,
  isOutOfRange,
  normaliserHeure,
  normalizeFormFields,
  reprendreValeurs,
  signatureLabel,
  summarizeEntry,
  validateFormDefinition,
  visibleFields,
} from '../missionFormEngine.js';
import { FORM_STARTERS } from '../missionFormStarters.js';
import { addMissionCompany, completeEntry, createEntry, queryMissionCompanies, queryOpenReserves, saveEntryValues, saveForm } from '../missionFormsQueries.js';

const starter = (key) => normalizeFormFields(FORM_STARTERS.find((s) => s.key === key).fields);

test('nouveaux types connus du constructeur, gardés tels quels', () => {
  for (const type of ['time', 'percent', 'company', 'barcode', 'file', 'signature']) {
    assert.ok(FIELD_TYPE_BY_KEY[type], type);
    assert.equal(createField(type).type, type);
  }
  const [p] = normalizeFormFields([{ type: 'percent', label: 'Avancement', min: '10', max: 100, unit: 'kW' }]);
  assert.deepEqual([p.min, p.max, p.unit], [10, 100, undefined], 'un pourcentage a des seuils, pas d’unité');
});

test('heure : saisie libre ramenée à HH:MM, utilisable dans un calcul', () => {
  assert.equal(normaliserHeure('14h30'), '14:30');
  assert.equal(normaliserHeure('1430'), '14:30');
  assert.equal(normaliserHeure('930'), '09:30');
  assert.equal(normaliserHeure('9 h'), '09:00');
  assert.equal(normaliserHeure('8:05'), '08:05');
  assert.equal(normaliserHeure('14,30'), '14:30', 'clavier numérique : virgule');
  assert.equal(normaliserHeure('25:00'), null);
  assert.equal(normaliserHeure('midi'), null);
  assert.equal(heureEnHeures('14:30'), 14.5);
  const fields = normalizeFormFields([
    { type: 'time', label: 'Arrivée', key: 'arrivee' },
    { type: 'time', label: 'Départ', key: 'depart' },
    { type: 'calc', label: 'Temps passé', key: 'temps', formula: '{depart} - {arrivee}', decimals: 2, unit: 'h' },
  ]);
  assert.deepEqual(validateFormDefinition(fields), [], 'une heure est acceptée dans une formule');
  assert.equal(computeFormValues(fields, { arrivee: '8h15', depart: '11:45' }).temps, 3.5);
  assert.equal(computeFormValues(fields, { arrivee: '8h15' }).temps, null, 'départ manquant : pas de calcul');
  assert.equal(formatFieldValue(fields[0], '8h15'), '08 h 15');
  const textOnly = normalizeFormFields([{ type: 'text', label: 'T', key: 't' }, { type: 'calc', label: 'C', formula: '{t} * 2' }]);
  assert.match(validateFormDefinition(textOnly)[0].message, /n’est pas un nombre/);
});

test('pourcentage : affichage, seuils, conditions', () => {
  const fields = normalizeFormFields([
    { type: 'percent', label: 'Levée', key: 'levee', min: 80 },
    { type: 'longtext', label: 'Pourquoi', showIf: { field: 'levee', op: 'lt', value: 100 } },
  ]);
  assert.equal(formatFieldValue(fields[0], 62.5), '62,5 %');
  assert.equal(formatFieldValue(fields[0], '40'), '40 %');
  assert.ok(isOutOfRange(fields[0], 50));
  assert.ok(!isOutOfRange(fields[0], 90));
  assert.equal(visibleFields(fields, { levee: 100 }).length, 1);
  assert.equal(visibleFields(fields, { levee: 75 }).length, 2);
  assert.deepEqual(summarizeEntry(fields, { levee: 50 }).outOfRange, ['levee']);
});

test('signature, pièce jointe, entreprise, code : valeurs lisibles dans l’Excel et le rapport', () => {
  const fields = normalizeFormFields([
    { type: 'signature', label: 'Signature', key: 'sig', required: true },
    { type: 'file', label: 'PV', key: 'pv' },
    { type: 'company', label: 'Entreprise', key: 'ent' },
    { type: 'barcode', label: 'Code', key: 'code' },
  ]);
  const sig = { trace: 'M1 1 L20 20', w: 300, h: 220, nom: 'BANC Dupont', le: '2026-12-05T14:07' };
  assert.equal(signatureLabel(sig), 'Signé par BANC Dupont le 05/12/2026 à 14 h 07');
  assert.equal(signatureLabel({ trace: 'M1 1 l0.1 0.1', le: '2026-12-05T09:00' }), 'Signé le 05/12/2026 à 09 h 00');
  assert.equal(signatureLabel({ trace: '' }), '');
  assert.deepEqual(summarizeEntry(fields, {}).missing, ['sig'], 'signature obligatoire signalée');
  assert.ok(isEmptyValue(null));
  const values = { sig, pv: [{ id: 'd1', name: 'PV essais.pdf', uri: 'x' }, { id: 'd2', name: 'DOE.zip', uri: 'y' }], ent: 'BANC Thermique', code: '3760123456789' };
  const [row] = entriesToRows(fields, [{ values_json: JSON.stringify(values), status: 'draft' }]);
  assert.equal(row.Signature, 'Signé par BANC Dupont le 05/12/2026 à 14 h 07');
  assert.equal(row.PV, 'PV essais.pdf, DOE.zip');
  assert.equal(row.Entreprise, 'BANC Thermique');
  assert.equal(row.Code, '3760123456789');
});

test('reprise : entreprise, code et pourcentage repris ; heure, signature et pièces jamais', () => {
  const fields = starter('maintenance');
  const avant = {
    code: 'EQ-BANC-01', date_intervention: '2026-11-05', arrivee: '08:00', depart: '10:00', entreprise: 'BANC Maintenance',
    etat_general: 'ok', pieces: 'Filtre', signature_technicien: { trace: 'M0 0 L5 5', nom: 'BANC' },
  };
  const v = reprendreValeurs(fields, avant);
  assert.equal(v.code, 'EQ-BANC-01');
  assert.equal(v.entreprise, 'BANC Maintenance');
  assert.equal(v.arrivee, undefined);
  assert.equal(v.signature_technicien, undefined, 'une signature ne se reprend jamais');
  assert.equal(v.etat_general, undefined);
  const pct = normalizeFormFields([{ type: 'percent', label: 'Avancement', key: 'av' }, { type: 'number', label: 'Effectif', key: 'eff' }, { type: 'file', label: 'PV', key: 'pv' }]);
  const r = reprendreValeurs(pct, { av: 40, eff: 6, pv: [{ id: 'd', name: 'a.pdf' }] });
  assert.deepEqual(r.__avant, { av: 40, eff: 6 }, 'la valeur d’avant reste lisible');
  assert.equal(r.pv, undefined);
  assert.deepEqual(r.__repris.sort(), ['av', 'eff']);
});

test('levée de réserves : lignes tirées des réserves ouvertes, jamais de la fiche d’avant', () => {
  const fields = starter('levee_reserves');
  const table = fields.find((f) => f.key === 'reserves');
  assert.equal(table.rowSource, 'reserves');
  // Chaque ligne porte un identifiant stable (__id), contrat commun des trames.
  const sansId = (rows) => rows.map(({ __id, ...r }) => (assert.ok(__id, 'ligne identifiée'), r));
  assert.deepEqual(sansId(initialTableRows(table, { reserves: [{ id: 'p1', label: 'Calorifuge à reprendre' }, { id: 'p2', label: '' }] })), [{ __ligne: 'Calorifuge à reprendre', __point: 'p1' }]);
  assert.deepEqual(sansId(initialTableRows(table)), [{}], 'aucune réserve ouverte : une ligne libre');
  const v = reprendreValeurs(fields, { reserves: [{ __ligne: 'Ancienne', levee: 'Levée' }], entreprise: 'BANC' });
  assert.equal(v.reserves, undefined);
  assert.equal(v.entreprise, 'BANC');
});

test('modèles du lot 3 : cohérents, conditions et signatures en place', () => {
  assert.equal(FORM_STARTERS[0].key, 'suivi_travaux');
  for (const key of ['plan_prevention', 'reception_travaux', 'levee_reserves', 'etat_des_lieux', 'maintenance']) {
    const fields = starter(key);
    assert.deepEqual(validateFormDefinition(fields), [], key);
    assert.ok(fields.some((f) => f.type === 'signature'), `${key} : signature`);
  }
  const pdp = starter('plan_prevention');
  assert.equal(visibleFields(pdp, { permis_feu: true }).some((f) => f.key === 'permis_feu_document'), true);
  assert.equal(visibleFields(pdp, { permis_feu: false }).some((f) => f.key === 'permis_feu_document'), false);
  const rec = starter('reception_travaux');
  assert.ok(visibleFields(rec, { decision: 'Réception avec réserves' }).some((f) => f.key === 'levee_avant'));
  assert.ok(!visibleFields(rec, { decision: 'Réception sans réserve' }).some((f) => f.key === 'levee_avant'));
  assert.equal(rec.filter((f) => f.reserveOnNok).length, 4);
  assert.equal(computeFormValues(starter('maintenance'), { arrivee: '13:30', depart: '15:00' }).temps_passe, 1.5);
});

test('annuaire et réserves ouvertes de la Mission', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
  };
  await migrateDatabase(db);
  sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('m1','suivi_ponctuel','suivi_technique','BANC'),('m2','suivi_ponctuel','suivi_technique','BANC 2')`);
  sqlite.exec(`INSERT INTO mission_actors(id,mission_id,name,company,role) VALUES('a1','m1','BANC Martin','BANC Thermique','CVC'),('a2','m1','BANC Durand','banc thermique',NULL),('a3','m1','BANC Électricien','',NULL),('a4','m2',NULL,'BANC Ailleurs',NULL)`);
  assert.deepEqual((await queryMissionCompanies(db, 'm1')).map((c) => c.label), ['BANC Électricien', 'BANC Thermique']);
  const id = await addMissionCompany(db, { missionId: 'm1', company: ' BANC Plomberie ' });
  assert.ok(id);
  assert.equal(await addMissionCompany(db, { missionId: 'm1', company: 'banc plomberie' }), id, 'pas de doublon');
  assert.equal(await addMissionCompany(db, { missionId: 'm1', company: '  ' }), null);
  assert.equal((await queryMissionCompanies(db, 'm1')).length, 3);
  sqlite.exec(`INSERT INTO mission_points(id,mission_id,type,label,status) VALUES('p1','m1','reserve','Calorifuge','open'),('p2','m1','reserve','Étiquetage','closed'),('p3','m1','action','Relancer','open'),('p4','m1','reserve','Fuite vanne','in_progress'),('p5','m2','reserve','Autre','open')`);
  assert.deepEqual((await queryOpenReserves(db, 'm1')).map((r) => r.id).sort(), ['p1', 'p4']);

  // Terminer une fiche de levée : « Levée » clôt, « Partiellement levée » passe en cours (p4 l'est déjà : rien),
  // une réserve close ou d'une autre Mission n'est jamais touchée.
  sqlite.exec(`INSERT INTO mission_points(id,mission_id,type,label,status) VALUES('p6','m1','reserve','Repère vanne','open'),('p7','m2','reserve','Autre Mission','open')`);
  const lev = FORM_STARTERS.find((s) => s.key === 'levee_reserves');
  const formId = await saveForm(db, { label: lev.label, targetType: 'free', fields: lev.fields });
  const entryId = await createEntry(db, { missionId: 'm1', formId });
  await saveEntryValues(db, entryId, { reserves: [
    { __ligne: 'Calorifuge', __point: 'p1', levee: 'Levée', observation: 'Repris' },
    { __ligne: 'Fuite vanne', __point: 'p4', levee: 'Partiellement levée' },
    { __ligne: 'Repère vanne', __point: 'p6', levee: 'Partiellement levée' },
    { __ligne: 'Autre Mission', __point: 'p7', levee: 'Levée' },
    { __ligne: 'Étiquetage', __point: 'p2', levee: 'Levée' },
  ] });
  const res = await completeEntry(db, entryId);
  assert.deepEqual(res.levees, [{ id: 'p1', statut: 'closed' }, { id: 'p6', statut: 'in_progress' }]);
  const st = Object.fromEntries(sqlite.prepare("SELECT id,status,closed_at FROM mission_points WHERE id IN ('p1','p4','p6','p7')").all().map((r) => [r.id, [r.status, Boolean(r.closed_at)]]));
  assert.deepEqual(st, { p1: ['closed', true], p4: ['in_progress', false], p6: ['in_progress', false], p7: ['open', false] }, 'une réserve d’une autre Mission n’est jamais touchée');
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM mission_point_history WHERE point_id IN ('p2','p4','p7')").get().n, 0);
  const hist = sqlite.prepare("SELECT status_before,status_after,comment,source FROM mission_point_history WHERE point_id='p1'").get();
  assert.deepEqual([hist.status_before, hist.status_after, hist.source], ['open', 'closed', 'form_entry']);
  assert.match(hist.comment, /Levée · trame « Levée de réserves »\nRepris/);
  assert.deepEqual((await completeEntry(db, entryId)).levees, [], 'terminer deux fois ne refait rien');
});
