/**
 * « Inventaire CEE par SST » : trame par sous-station, projection avec
 * couverture, Source liée à la fiche, journal ligne par ligne, classeur et
 * rapport individuel. Scénarios CEE-01 à CEE-04 de la spécification du
 * 7 décembre 2026. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import * as XLSX from '../node_modules/xlsx/xlsx.mjs';
import {
  CEE_FEUILLES, CEE_SST_SOURCE, TRAME_CEE_SST, batimentsDistincts, changementsFiche, classeurInventaireCee, ficheExploitable,
  lignesInventaireCee, projectionSst, queryInventaireCee, rapportSst, sourceSst,
} from '../missionInventaireCee.js';
import { normalizeFormFields, prefillValues } from '../missionFormEngine.js';
import { attachForm, createEntry, queryEntryContext, saveEntryValues, saveForm } from '../missionFormsQueries.js';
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

const BAT = (id, batiment, departs, logements, sociaux = 'Non') => ({ __id: id, batiment, departs, logements, sociaux });

test('trame CEE : une fiche par SST (local), ordre de visite, champs gardés par le moteur', () => {
  assert.ok(FORM_STARTERS.some((s) => s.key === 'cee_sst'));
  assert.equal(TRAME_CEE_SST.target, 'location');
  const fields = normalizeFormFields(TRAME_CEE_SST.fields);
  assert.equal(fields.find((f) => f.key === 'photo_chaufferie').photoRole, 'vue_chaufferie');
  assert.equal(fields.find((f) => f.key === 'photo_plan').photoRole, 'plan');
  assert.equal(fields.find((f) => f.key === 'abonne').prefill, 'mission_client');
  assert.equal(fields.find((f) => f.key === 'date_visite').prefill, 'visit_date');
  assert.equal(fields.find((f) => f.key === 'batiments').columns.length, 9);
  assert.equal(fields.find((f) => f.key === 'troncons_primaires').columns.at(-1).type, 'photo');
  const sections = fields.filter((f) => f.type === 'section').map((f) => f.label);
  assert.deepEqual(sections.map((l) => l.split(' · ')[0]), ['1', '2', '3', '4', '5', '6']);
  assert.equal(normalizeFormFields([{ type: 'photo', label: 'X', photoRole: 'autre' }])[0].photoRole, undefined);
});

test('contexte proposé : abonné, commune et date de visite, sans écraser une saisie', async () => {
  const db = await openDb();
  db.sqlite.exec(`
    INSERT INTO mission_clients(id,name) VALUES('c1','Bailleur BANC');
    INSERT INTO missions(id,family,type,label,client_id) VALUES('m1','campaign','inventaire_patrimonial','BANC CEE','c1');
    INSERT INTO mission_sites(id,name,city) VALUES('s1','Résidence BANC','BANC-Ville');
    INSERT INTO mission_locations(id,site_id,kind,label) VALUES('l1','s1','sous_station','SST A');
    INSERT INTO mission_visits(id,mission_id,site_id,visit_date) VALUES('v1','m1','s1','2026-12-07T09:00:00');
  `);
  const ctx = await queryEntryContext(db, { mission_id: 'm1', target_type: 'location', target_id: 'l1', target_label: 'SST A · Résidence BANC', visit_id: 'v1' });
  assert.deepEqual([ctx.mission_client, ctx.site_city, ctx.visit_date, ctx.target_label], ['Bailleur BANC', 'BANC-Ville', '2026-12-07', 'SST A']);
  const fields = normalizeFormFields(TRAME_CEE_SST.fields);
  const v = prefillValues(fields, { ville: 'Autre-Ville' }, ctx);
  assert.equal(v.abonne, 'Bailleur BANC');
  assert.equal(v.ville, 'Autre-Ville');
  assert.equal(v.date_visite, '2026-12-07');
  assert.ok(v.__source.abonne && !v.__source.ville);
  // Une fiche qui ne porte que le contexte proposé n'est pas exploitable.
  assert.equal(ficheExploitable({ abonne: v.abonne, date_visite: v.date_visite, __source: v.__source }), false);
  assert.equal(ficheExploitable({ ...v, annee_raccordement: 1998 }), true);
});

test('CEE-02 : logements par bâtiment distinct, linéaire sur couverture complète, DN différents', () => {
  const v = {
    couverture_desserte: 'Complète',
    batiments: [BAT('b1', 'Bât 1', 'D1', 40), BAT('b1bis', 'Bât 1', 'D2', 40), BAT('b2', 'Bât 2', 'D1', 30)],
    couverture_primaire: 'Complète',
    troncons_primaires: [{ __id: 't1', repere: 'P1', longueur: 120, dn: 80, materiau: 'Acier noir' }, { __id: 't2', repere: 'P2', longueur: 80, dn: 100, materiau: 'Acier noir' }],
  };
  const p = projectionSst(v);
  assert.equal(p.logements, 70);
  assert.equal(p.primaire.longueur, 200);
  assert.equal(p.primaire.dn, '');
  assert.equal(p.primaire.materiau, 'Acier noir');
  assert.deepEqual(p.batiments.map((b) => [b.batiment, b.departs.join('+')]), [['Bât 1', 'D1+D2'], ['Bât 2', 'D1']]);
  assert.equal(p.sociaux, 'NON');
  assert.equal(p.plusieursDeparts, 'OUI');
  const l = lignesInventaireCee({ entries: [{ id: 'e1', target_type: 'location', target_id: 'l1', target_label: 'SST A', values: v }] });
  assert.equal(l.synthese[0][CEE_FEUILLES.synthese.indexOf('Nombre total de logements desservis')], 70);
  assert.equal(l.synthese[0][CEE_FEUILLES.synthese.indexOf('Longueur réseau primaire (m)')], 200);
  assert.equal(l.synthese[0][CEE_FEUILLES.synthese.indexOf('DN réseau primaire')], '');
  assert.deepEqual(l.reseaux.map((r) => [r[2], r[5]]), [['P1', 80], ['P2', 100]]);
  assert.equal(l.batiments.length, 2);
  assert.equal(l.batiments[0][3], 'D1, D2');
});

test('couverture partielle ou valeur inconnue : pas de total publié, sous-total dans Sources', () => {
  const p = projectionSst({
    couverture_desserte: 'Partielle',
    batiments: [BAT('b1', 'Bât 1', 'D1', 40, 'Non'), BAT('b2', 'Bât 2', 'D1', '', 'À confirmer')],
    couverture_primaire: 'Complète',
    troncons_primaires: [{ repere: 'P1', longueur: 120, dn: 80 }, { repere: 'P2', dn: 80 }],
  });
  assert.equal(p.logements, '');
  assert.equal(p.sociaux, '');
  assert.equal(p.primaire.longueur, '');
  assert.equal(p.primaire.dn, 80);
  assert.ok(p.sources.some((s) => s[0] === 'Sous-total relevé' && s[1] === 40));
  assert.ok(p.sources.some((s) => s[0].startsWith('Linéaire primaire') && s[2] === 'Relevé partiel'));
  // Deux SST secondaires distinctes suffisent pour OUI, même en couverture partielle.
  assert.equal(projectionSst({ departs: [{ repere: 'D1', sst_secondaire: 'S1' }, { repere: 'D2', sst_secondaire: 'S2' }] }).plusieursSst, 'OUI');
  assert.equal(projectionSst({ couverture_secondaire: 'Complète', departs: [{ repere: 'D1' }] }).plusieursDeparts, 'NON');
  assert.equal(projectionSst({ departs: [{ repere: 'D1' }] }).plusieursDeparts, '');
  assert.equal(batimentsDistincts([{ id_rnb: 'RNB-1', batiment: 'A' }, { id_rnb: 'rnb-1', batiment: 'A bis', departs: 'D3' }]).length, 1);
});

test('fiche ancienne (une par site, valeurs agrégées) : reprise telle quelle', () => {
  const l = lignesInventaireCee({
    entries: [{ id: 'old', target_type: 'site', target_id: 's1', target_label: 'SST-BANC-2', values: { abonne: 'Résidence BANC', nb_logements: 125, logements_sociaux: true, prim_longueur: 300, prim_dn: 125, schema: '2', batiments: [{ depart: 'SST-BANC-2-1', batiment: 'Bâtiment A', logements: 60, place: 'oui' }, {}] } }],
    photos: [{ id: 'p1', site_id: 's1', file_uri: 'file:///x/chaufferie_2.jpg', phase_role: 'vue_chaufferie' }],
  });
  const s = l.synthese[0];
  assert.equal(s[0], 'Visite');
  assert.equal(s[CEE_FEUILLES.synthese.indexOf('Longueur réseau primaire (m)')], 300);
  assert.equal(s[CEE_FEUILLES.synthese.indexOf('Logements sociaux ?')], 'OUI');
  assert.equal(s[CEE_FEUILLES.synthese.indexOf('Schéma retenu')], '2');
  assert.deepEqual(l.batiments, [['Visite', 'SST-BANC-2', 'Résidence BANC', 'SST-BANC-2-1', 'Bâtiment A', 60, 'OUI', '', '']]);
  assert.deepEqual(l.photos[0].slice(2), ['chaufferie_2.jpg', '']);
  assert.equal(sourceSst('s1', [{ site_id: 's1', phase_role: 'plan' }]), 'Hypothèse');
});

test('journal : valeur simple et cellule d’une ligne suivie par son identifiant', () => {
  const fields = normalizeFormFields(TRAME_CEE_SST.fields);
  const avant = { ville: '', annee_raccordement: 1998, photo_plan: [{ id: 'p' }], __reprise: {}, batiments: [BAT('b1', 'Bât 1', 'D1', 40), BAT('b2', 'Bât 2', 'D1', 30)] };
  // Ligne b2 remontée en tête : seul le 40 → 42 de b1 compte.
  const apres = { ville: 'BANC-Ville', annee_raccordement: 1999, photo_plan: [], batiments: [BAT('b2', 'Bât 2', 'D1', 30), BAT('b1', 'Bât 1', 'D1', 42)] };
  const c = changementsFiche(avant, apres, fields);
  assert.deepEqual(c.map((x) => [x.key, x.avant, x.apres]), [['annee_raccordement', 1998, 1999], ['batiments.b1.logements', 40, 42]]);
  assert.equal(c[1].label, 'Bâtiments · Bât 1 · Logements desservis par cette SST');
});

test('CEE-01, CEE-03, CEE-04 : deux SST du même site, sources, couverture, journal, pièces et rapports', async () => {
  const db = await openDb();
  db.sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('m1','campaign','inventaire_patrimonial','BANC CEE');
    INSERT INTO mission_sites(id,name) VALUES('s1','Résidence BANC');
    INSERT INTO mission_site_links(mission_id,site_id) VALUES('m1','s1');
    INSERT INTO mission_locations(id,site_id,kind,label) VALUES('lA','s1','sous_station','SST A'),('lB','s1','sous_station','SST B');
    INSERT INTO mission_photos(id,mission_id,site_id,location_id,file_uri,phase_role) VALUES
      ('pA','m1','s1','lA','file:///A/IMG_0001.jpg','vue_chaufferie'),
      ('pPlanA','m1','s1','lA','file:///A/plan.jpg','plan'),
      ('pPlanB','m1','s1','lB','file:///B/IMG_0001.jpg','plan'),
      ('pPac','m1','s1',NULL,'file:///pac/vue.jpg','vue_chaufferie');
  `);
  const formId = await saveForm(db, { label: TRAME_CEE_SST.label, targetType: 'location', fields: TRAME_CEE_SST.fields, source: CEE_SST_SOURCE });
  await attachForm(db, 'm1', formId);
  const eA = await createEntry(db, { missionId: 'm1', formId, targetType: 'location', targetId: 'lA', targetLabel: 'SST A' });
  const eB = await createEntry(db, { missionId: 'm1', formId, targetType: 'location', targetId: 'lB', targetLabel: 'SST B' });
  const valeursA = {
    abonne: 'Bailleur BANC', date_visite: '2026-12-07', couverture_desserte: 'Complète', photo_chaufferie: [{ id: 'pA' }], photo_plan: [{ id: 'pPlanA' }],
    batiments: [BAT('b1', 'Bât 1', 'D1, D2', 40), BAT('b2', 'Bât 2', 'D1', 30)],
  };
  const valeursB = { abonne: 'Bailleur BANC', date_visite: '2026-12-07', photo_plan: [{ id: 'pPlanB' }], batiments: [BAT('b9', 'Bât 9', 'D1', 12)] };
  await saveEntryValues(db, eA, valeursA);
  await saveEntryValues(db, eB, valeursB);
  // Une fiche vide plus récente sur la SST A ne remplace pas la fiche remplie.
  await createEntry(db, { missionId: 'm1', formId, targetType: 'location', targetId: 'lA', targetLabel: 'SST A' });

  let data = await queryInventaireCee(db, 'm1');
  assert.equal(data.entries.length, 2);
  let l = lignesInventaireCee(data);
  // CEE-01 : deux lignes, Source A « Visite », B « Hypothèse » malgré la photo PAC du même site.
  assert.deepEqual(l.synthese.map((r) => [r[0], r[1], r[6]]), [['Visite', 'SST A', 70], ['Hypothèse', 'SST B', '']]);
  const rapportB = rapportSst(data.entries.find((e) => e.target_id === 'lB'), { photos: data.photos });
  assert.deepEqual(rapportB.photos.map((p) => p.id), ['pPlanB']);
  assert.ok(!JSON.stringify(rapportB.sections).includes('Bât 1'));
  assert.equal(rapportB.source, 'Hypothèse');

  // CEE-03 : desserte partielle, total documentaire 95, correction 40 → 42.
  await saveEntryValues(db, eA, { ...valeursA, couverture_desserte: 'Partielle', nb_logements_documentaire: 95, nb_logements_source: 'Inventaire bailleur 2025', batiments: [BAT('b1', 'Bât 1', 'D1, D2', 42), BAT('b2', 'Bât 2', 'D1', 30)] });
  data = await queryInventaireCee(db, 'm1');
  l = lignesInventaireCee(data);
  assert.equal(l.synthese[0][6], 95);
  assert.ok(l.sources.some((s) => s[0] === 'SST A' && s[1] === 'Nombre total de logements desservis' && s[3] === 'Total documentaire' && s[4] === 'Inventaire bailleur 2025'));
  assert.ok(l.sources.some((s) => s[0] === 'SST A' && s[1] === 'Sous-total relevé' && s[2] === 72));
  const ligne = l.journal.find((j) => j[2].includes('Logements desservis'));
  assert.deepEqual(ligne.slice(1, 5), ['Bâtiments', 'SST A · Bâtiments · Bât 1 · Logements desservis par cette SST', '40', '42']);
  assert.ok(!l.journal.some((j) => j[2].startsWith('SST B')));
  assert.deepEqual(rapportSst(data.entries.find((e) => e.target_id === 'lB'), { photos: data.photos }), rapportB);

  // CEE-04 : deux photos de même nom d'origine restent liées à leur SST.
  assert.deepEqual(l.photos.map((r) => [r[0], r[2], r[3]]), [['SST A', 'IMG_0001.jpg', 'plan.jpg'], ['SST B', '', 'IMG_0001.jpg']]);
  const rapportA = rapportSst(data.entries.find((e) => e.target_id === 'lA'), { photos: data.photos });
  assert.deepEqual(rapportA.photos.map((p) => p.file_uri), ['file:///A/IMG_0001.jpg', 'file:///A/plan.jpg']);
  const wb = classeurInventaireCee(XLSX, l);
  assert.deepEqual(wb.SheetNames, ['Synthèse', 'Chaufferie', 'Bâtiments', 'Photos', 'Journal modifications', 'Réseaux', 'Sources']);
  for (const [nom, cle] of [['Synthèse', 'synthese'], ['Chaufferie', 'chaufferie'], ['Bâtiments', 'batiments'], ['Photos', 'photos'], ['Journal modifications', 'journal']]) {
    assert.deepEqual(XLSX.utils.sheet_to_json(wb.Sheets[nom], { header: 1 })[0], CEE_FEUILLES[cle]);
  }
  assert.equal(wb.Sheets['Synthèse'].G2?.t, 'n');

  // Revenir à la valeur d'origine efface la ligne du journal.
  await saveEntryValues(db, eA, { ...valeursA, couverture_desserte: 'Partielle', nb_logements_documentaire: 95 });
  assert.equal((await queryInventaireCee(db, 'm1')).journal.filter((j) => j.key.endsWith('.logements')).length, 0);
});

test('sans trame CEE : rien', async () => {
  const db = await openDb();
  db.sqlite.exec(`INSERT INTO missions(id,family,type,label) VALUES('m1','campaign','inventaire_patrimonial','BANC')`);
  assert.equal((await queryInventaireCee(db, 'm1')).forms, 0);
});
