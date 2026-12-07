/**
 * Trames Missions, suivi de travaux : tableau à lignes (lot, entreprise,
 * % d'avancement…), reprise de la fiche précédente et modèle prêt à copier.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import {
  champRevu,
  formatFieldValue,
  initialTableRows,
  isEmptyValue,
  normalizeFormFields,
  reprendreValeurs,
  summarizeEntry,
  tableRows,
  validateFormDefinition,
} from '../missionFormEngine.js';
import { FORM_STARTERS } from '../missionFormStarters.js';
import { createEntry, queryPreviousEntry, saveEntryValues, saveForm } from '../missionFormsQueries.js';
import { buildMissionTemplateData } from '../missionTemplateContext.js';

const SUIVI = FORM_STARTERS.find((s) => s.key === 'suivi_travaux');
const FIELDS = normalizeFormFields(SUIVI.fields);
const LOTS = FIELDS.find((f) => f.key === 'avancement_lots');

test('le modèle Suivi de travaux est cohérent et propose ses lots', () => {
  assert.ok(SUIVI, 'modèle présent');
  assert.equal(FORM_STARTERS[0].key, 'suivi_travaux', 'proposé en premier');
  assert.deepEqual(validateFormDefinition(FIELDS), []);
  assert.deepEqual(LOTS.columns.map((c) => c.type), ['text', 'text', 'percent', 'select', 'text']);
  assert.deepEqual(initialTableRows(LOTS).map((r) => r.__ligne), ['Gros œuvre', 'CVC', 'Plomberie', 'Électricité', 'Second œuvre']);
});

test('tableau : colonnes propres, lignes prévues vides tant que rien n’est saisi', () => {
  const [t] = normalizeFormFields([{ type: 'table', label: 'Lots', columns: [{ label: 'Lot' }, { label: 'Lot' }, { label: 'Avancement', type: 'percent' }, { label: '' }, { label: 'X', type: 'inconnu' }] }]);
  assert.deepEqual(t.columns.map((c) => c.key), ['lot', 'lot_2', 'avancement', 'x']);
  assert.equal(t.columns[3].type, 'text', 'type inconnu ramené à texte');
  assert.equal(normalizeFormFields([{ type: 'table', label: 'Vide' }])[0].columns.length, 0);
  assert.match(validateFormDefinition(normalizeFormFields([{ type: 'table', label: 'Vide' }]))[0].message, /colonne/);
  assert.ok(isEmptyValue(initialTableRows(LOTS)), 'lots prévus non renseignés : champ vide');
  assert.ok(isEmptyValue([{}]));
  assert.ok(!isEmptyValue([{ __ligne: 'CVC', avancement: 40 }]));
});

test('tableau : progression, export lisible, lignes vides ignorées', () => {
  const value = [{ __ligne: 'CVC', entreprise: 'BANC Thermique', avancement: 40, etat: 'En cours' }, { __ligne: 'Plomberie' }, { lot: 'Peinture', avancement: '100' }];
  assert.equal(tableRows(value).length, 2);
  assert.equal(formatFieldValue(LOTS, value), 'CVC · Entreprise BANC Thermique · Avancement 40 % · État En cours ; Peinture · Avancement 100 %');
  const { filled, total } = summarizeEntry(FIELDS, { avancement_lots: value });
  assert.equal(filled, 1);
  assert.ok(total > 5);
});

test('reprise : ce qui se poursuit est repris, les constats du jour jamais', () => {
  const avant = {
    date_de_la_visite: '2026-12-01',
    effectif_sur_site: 6,
    avancement_lots: [{ __ligne: 'CVC', entreprise: 'BANC Thermique', avancement: 40, etat: 'En cours', __avant: { avancement: 10 } }, { __ligne: 'Plomberie' }],
    planning: 'nok',
    retards_et_causes: 'Livraison PAC',
    photos: [{ id: 'p1', uri: 'x' }],
    points_abordes: 'Réservations',
    proprete_et_securite_du_chantier: 'nok',
    proprete_et_securite_du_chantier__note: 'Gravats',
    __reserves: { proprete_et_securite_du_chantier: 'mpt_1' },
  };
  const v = reprendreValeurs(FIELDS, avant, { de: 'mfe_1', le: '2026-12-01' });
  assert.equal(v.date_de_la_visite, undefined, 'date du jour à saisir');
  assert.equal(v.photos, undefined, 'photos jamais reprises');
  assert.equal(v.planning, undefined, 'avis jamais repris');
  assert.equal(v.proprete_et_securite_du_chantier__note, undefined);
  assert.equal(v.__reserves, undefined, 'les réserves restent sur la fiche d’origine');
  assert.equal(v.effectif_sur_site, 6);
  assert.equal(v.points_abordes, 'Réservations');
  assert.equal(v.retards_et_causes, 'Livraison PAC', 'texte repris, affiché seulement si l’avis le redemande');
  assert.deepEqual(v.avancement_lots[0], { entreprise: 'BANC Thermique', avancement: 40, etat: 'En cours', __ligne: 'CVC', __avant: { avancement: 40 } }, 'évolution : 40 % devient « avant »');
  assert.deepEqual(v.__repris.sort(), ['avancement_lots', 'effectif_sur_site', 'points_abordes', 'retards_et_causes'].sort());
  assert.deepEqual(v.__reprise, { de: 'mfe_1', le: '2026-12-01' });
  assert.deepEqual(reprendreValeurs(FIELDS, {}), {}, 'rien à reprendre');
  const actions = reprendreValeurs(FIELDS, { actions: [{ action: 'Relancer', qui: 'BANC' }, {}, { qui: '' }] }).actions;
  assert.deepEqual(actions, [{ action: 'Relancer', qui: 'BANC' }], 'une ligne ajoutée puis laissée vide ne se reprend pas');
  assert.equal(v.avancement_lots.length, 2, 'les lots prévus restent, même vides');
  const revu = champRevu(v, 'effectif_sur_site');
  assert.ok(!revu.__repris.includes('effectif_sur_site'));
  assert.equal(champRevu({ a: 1, __repris: ['a'] }, 'a').__repris, undefined);
  assert.equal(champRevu(v, 'inconnu'), v);
});

test('fiche précédente : même trame, même cible, déjà renseignée, plus ancienne', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
  };
  await migrateDatabase(db);
  sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('m1','suivi_ponctuel','suivi_technique','BANC Chantier'),('m2','suivi_ponctuel','suivi_technique','BANC Autre')`);
  const formId = await saveForm(db, { label: SUIVI.label, targetType: 'free', fields: SUIVI.fields });
  const autre = await saveForm(db, { label: 'Autre', fields: [{ type: 'text', label: 'X' }] });
  const e1 = await createEntry(db, { missionId: 'm1', formId });
  await saveEntryValues(db, e1, { effectif_sur_site: 4 });
  sqlite.prepare(`UPDATE mission_form_entries SET created_at='2026-12-01T08:00:00Z', updated_at='2026-12-01T09:00:00Z' WHERE id=?`).run(e1);
  const vide = await createEntry(db, { missionId: 'm1', formId });
  sqlite.prepare(`UPDATE mission_form_entries SET created_at='2026-12-02T08:00:00Z', updated_at='2026-12-02T08:00:00Z' WHERE id=?`).run(vide);
  await createEntry(db, { missionId: 'm2', formId }).then((id) => saveEntryValues(db, id, { effectif_sur_site: 9 }));
  await createEntry(db, { missionId: 'm1', formId: autre }).then((id) => saveEntryValues(db, id, { x: 'y' }));
  const e3 = await createEntry(db, { missionId: 'm1', formId });
  const prev = await queryPreviousEntry(db, e3);
  assert.equal(prev?.id, e1, 'la fiche vide, l’autre Mission et l’autre trame sont ignorées');
  assert.equal(await queryPreviousEntry(db, e1), null, 'la première fiche n’a pas de précédente');
  assert.equal(await queryPreviousEntry(db, 'absente'), null);
});

test('modèle Word : le tableau est aussi une liste pour une boucle', () => {
  const form = { id: 'f1', label: 'Suivi de travaux', fields_json: JSON.stringify(FIELDS) };
  const entry = { form_id: 'f1', target_label: 'Visite 2', status: 'draft', values_json: JSON.stringify({ avancement_lots: [{ __ligne: 'CVC', avancement: 65, __avant: { avancement: 40 } }, { __ligne: 'Plomberie' }] }) };
  const data = buildMissionTemplateData({ mission: { id: 'm1', label: 'BANC' }, sites: [], points: [], measures: [], visits: [], forms: [form], entries: [entry] });
  const fiche = data.trames[0].fiches[0];
  assert.deepEqual(fiche.avancement_lots_lignes, [{ lot: 'CVC', entreprise: '', avancement: '65 %', etat: '', observation: '' }]);
  assert.equal(fiche.avancement_lots, 'CVC · Avancement 65 %');
});
