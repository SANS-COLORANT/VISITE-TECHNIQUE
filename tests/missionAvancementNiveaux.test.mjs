/**
 * Suivi de travaux d'un réseau de froid : constats par ouvrage, dernier
 * avancement à la date de la visite, essais, réserves au statut historique,
 * photos sous leur ouvrage, anciennes fiches à quatre niveaux.
 * Scénarios FROID-01 à FROID-05 de la spécification du 7 décembre 2026.
 * Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import {
  FROID_SOURCE, NIVEAUX_FROID, TRAME_FROID, avancementGlobal, avancementParNiveau, constatsFiche, contexteFroidModele, essaisFiche, ficheFroid,
  projectionFroid, queryFroid, sectionAvancementNiveaux, sectionFroid, statutALaDate,
} from '../missionAvancementNiveaux.js';
import { normalizeFormFields } from '../missionFormEngine.js';
import { attachForm, completeEntry, createEntry, saveEntryValues, saveForm } from '../missionFormsQueries.js';
import { FORM_STARTERS } from '../missionFormStarters.js';
import { documentRelsES, documentXmlES, nettoyerBlocs } from '../missionReportStyle.js';

const L = NIVEAUX_FROID;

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

test('trame froid : quatre parties, tableaux d’ouvrage, essais et qualité à réserve, actions suivies', () => {
  assert.equal(FORM_STARTERS[0].key, 'suivi_travaux');
  assert.ok(FORM_STARTERS.some((s) => s.key === 'froid_primaire_terminaux'));
  const fields = normalizeFormFields(TRAME_FROID.fields);
  const by = (k) => fields.find((f) => f.key === k);
  assert.equal(by('constats').columns.length, 12);
  assert.deepEqual(by('constats').columns[0].options, ['Primaire', 'Sous-station', 'Secondaire', 'Terminaux']);
  assert.ok(by('essais').rowsToReserves && by('qualite').rowsToReserves && by('actions').rowsToPoints);
  assert.ok(['constats', 'essais', 'qualite', 'actions', 'securite'].every((k) => by(k).jour), 'constat du jour : jamais repris');
  assert.equal(by('essais').columns.find((c) => c.key === 'date').type, 'date');
});

test('FROID-01, FROID-02, FROID-03 : deux visites, non revu, essai non conforme, une seule réserve, borne historique', async () => {
  const db = await openDb();
  db.sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('m1','works','suivi_travaux','BANC Froid');
    INSERT INTO mission_visits(id,mission_id,visit_date,started_at) VALUES('v1','m1','2026-11-20','2026-11-20T09:00:00'),('v2','m1','2026-12-04','2026-12-04T09:00:00'),('v3','m1','2026-12-18','2026-12-18T09:00:00');
    INSERT INTO mission_photos(id,mission_id,file_uri,taken_at) VALUES('pA','m1','file:///x/IMG_1.jpg','2026-12-04T10:00:00'),('pB','m1','file:///y/IMG_1.jpg','2026-11-20T10:00:00');
  `);
  const formId = await saveForm(db, { label: TRAME_FROID.label, targetType: 'free', fields: TRAME_FROID.fields, source: FROID_SOURCE });
  await attachForm(db, 'm1', formId);
  const e1 = await createEntry(db, { missionId: 'm1', formId, targetType: 'free', visitId: 'v1' });
  await saveEntryValues(db, e1, { date_visite: '2026-11-20', constats: [
    { __id: 'c1', partie: 'Primaire', ouvrage: 'A', entreprise: 'BANC Réseaux', avancement: 40, etat_execution: 'En cours' },
    { __id: 'c2', partie: 'Terminaux', ouvrage: 'B', avancement: 65, etat_execution: 'En cours', photos: [{ id: 'pB' }] },
  ] });
  await completeEntry(db, e1);
  const e2 = await createEntry(db, { missionId: 'm1', formId, targetType: 'free', visitId: 'v2' });
  const v2 = {
    date_visite: '2026-12-04',
    constats: [{ __id: 'c3', partie: 'Primaire', ouvrage: 'A', avancement: 70, etat_execution: 'En cours', etat_planning: 'En retard', cause_planning: 'Livraison vannes' }],
    essais: [
      { __id: 'es1', ouvrage: 'A', type: 'Épreuve en pression', date: '2026-12-04', execution: 'Réalisé', resultat: 'Non conforme', mesure: '9,2 bar pour 10 bar attendus', pv: 'PV-BANC-01', photos: [{ id: 'pA' }] },
      { __id: 'es2', ouvrage: 'A', type: 'Rinçage', execution: 'Réalisé', resultat: 'À confirmer' },
      { __id: 'es3', ouvrage: 'A', type: 'Équilibrage', execution: 'Sans objet', resultat: 'Conforme' },
    ],
    actions: [{ __id: 'ac1', intitule: 'Reprendre l’épreuve', ouvrage: 'A', responsable: 'BANC Réseaux', echeance: '2026-12-11', statut: 'Ouverte' }],
  };
  await saveEntryValues(db, e2, v2);
  const r1 = await completeEntry(db, e2);
  // FROID-03 : le même essai enregistré deux fois puis « Terminer » relancé : une seule réserve.
  await saveEntryValues(db, e2, { ...v2, essais: v2.essais.map((e) => ({ ...e })) });
  const r2 = await completeEntry(db, e2);
  assert.equal(r1.reserves.length, 2, 'réserve de l’essai et action');
  assert.equal(r2.reserves.length, 0);
  const pts = db.sqlite.prepare("SELECT type,label,status,due_date FROM mission_points WHERE mission_id='m1' ORDER BY label").all();
  assert.equal(pts.filter((p) => p.type === 'reserve').length, 1);
  assert.equal(pts.find((p) => p.type === 'reserve').label, 'A · Épreuve en pression · non conforme');
  assert.equal(pts.find((p) => p.type === 'action').due_date, '2026-12-11');

  let data = await queryFroid(db, 'm1');
  const p2 = projectionFroid({ ...data, visitId: 'v2' });
  const prim = p2.parties.find((x) => x.code === 'primaire');
  const term = p2.parties.find((x) => x.code === 'terminaux');
  assert.deepEqual([prim.lignes[0].avancement, prim.lignes[0].revu], [70, true]);
  assert.deepEqual([term.lignes[0].avancement, term.lignes[0].date, term.lignes[0].mention], [65, '2026-11-20', 'Non revu lors de cette visite']);
  assert.deepEqual(p2.essais.map((e) => [e.ouvrage, e.type, e.execution, e.resultat]), [
    ['A', 'Épreuve en pression', 'Réalisé', 'Non conforme'], ['A', 'Rinçage', 'Réalisé', 'À confirmer'], ['A', 'Équilibrage', 'Sans objet', ''],
  ]);
  assert.deepEqual(p2.photos.map((x) => [x.media_id, x.ouvrage, x.partie]), [['pA', 'A', 'primaire']], 'photo du jour sous son ouvrage, pas celle de la visite 1');
  const action = p2.points.find((x) => x.intitule === 'Reprendre l’épreuve');
  assert.deepEqual([action.responsable, action.echeance, action.statut], ['BANC Réseaux', '11/12/2026', 'Ouverte']);
  assert.ok(p2.points.some((x) => x.intitule === 'A · Épreuve en pression · non conforme'));

  // FROID-02 : le compte rendu de la visite 1 ignore la visite 2.
  const p1 = projectionFroid({ ...data, visitId: 'v1' });
  assert.equal(p1.parties.find((x) => x.code === 'primaire').lignes[0].avancement, 40);
  assert.deepEqual([p1.essais.length, p1.points.length], [0, 0]);
  // Statut modifié lors d'une visite 3 : la visite 2 garde le statut connu à sa clôture.
  const idAction = db.sqlite.prepare("SELECT id FROM mission_points WHERE type='action'").get().id;
  db.sqlite.exec(`UPDATE mission_points SET status='closed' WHERE id='${idAction}';
    INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,created_at) VALUES('h9','${idAction}','v3','open','closed','2099-01-01T10:00:00Z')`);
  data = await queryFroid(db, 'm1');
  assert.equal(projectionFroid({ ...data, visitId: 'v2' }).points.find((x) => x.id === idAction).statut, 'Ouverte');
  assert.equal(projectionFroid({ ...data, visitId: 'v2', aJour: true }).points.find((x) => x.id === idAction).statut, 'Levée');

  // L'essai repassé conforme lève la même réserve ; de nouveau non conforme, il la rouvre.
  await saveEntryValues(db, e2, { ...v2, essais: [{ ...v2.essais[0], resultat: 'Conforme' }] });
  await completeEntry(db, e2);
  assert.equal(db.sqlite.prepare("SELECT status FROM mission_points WHERE type='reserve'").get().status, 'closed');
  await saveEntryValues(db, e2, v2);
  await completeEntry(db, e2);
  assert.deepEqual(db.sqlite.prepare("SELECT status FROM mission_points WHERE type='reserve'").all().map((r) => r.status), ['open']);

  // Clés du modèle Word.
  const ctx = contexteFroidModele(p2);
  assert.deepEqual(ctx.froid_avancement.map((r) => [r.partie, r.ouvrage, r.avancement, r.mention_revue]), [['Primaire', 'A', '70 %', ''], ['Terminaux', 'B', '65 %', 'Non revu lors de cette visite']]);
  assert.equal(ctx.froid_essais[0].reference_pv, 'PV-BANC-01');
  assert.equal(ctx.froid_photos[0].media_id, 'pA');
});

test('FROID-03 : 0 % est une valeur, retard sans cause signalé', () => {
  const p = projectionFroid({ entries: [{ id: 'f', values: { date_visite: '2026-12-04', constats: [{ partie: 'Secondaire', ouvrage: 'S1', avancement: 0, etat_planning: 'Bloqué' }] } }] });
  const s = sectionFroid(p);
  const t = s.content.find((b) => b.type === 'table' && b.rows.some((r) => r[0] === 'S1'));
  assert.equal(t.rows[0][2], '0 %');
  assert.ok(p.aVerifier.some((a) => /S1 : cause du blocage/.test(a)));
});

test('FROID-04 : quatre parties dans l’ordre, photos dans la section de leur ouvrage, relations DOCX sans orphelin, pièce manquante signalée', () => {
  const p = projectionFroid({
    entries: [{ id: 'f', values: { date_visite: '2026-12-04', constats: [
      { partie: 'Terminaux', ouvrage: 'CTA 1', travaux: 'Raccordement', photos: [{ id: 'p1' }] },
      { partie: 'Primaire', ouvrage: 'Vanne P1', travaux: 'Pose', photos: [{ id: 'p2' }, { id: 'p3' }] },
    ], essais: [{ ouvrage: 'CTA 1', type: 'Mise en service', execution: 'À faire', photos: [{ id: 'p1' }] }] } }],
    photos: [{ id: 'p1', file_uri: 'file:///a/IMG_1.jpg' }, { id: 'p2', file_uri: 'file:///b/IMG_1.jpg' }],
  });
  assert.ok(p.aVerifier.some((a) => /Photo introuvable pour Vanne P1/.test(a)));
  const s = sectionFroid(p);
  const titres = s.content.filter((b) => b.type === 'heading').map((b) => b.text);
  assert.deepEqual(titres.slice(0, 4), ['Primaire', 'Sous-station', 'Secondaire', 'Terminaux']);
  const { blocks } = nettoyerBlocs(s.content, { section: s.title });
  const photos = [{ ref: 'p1', legende: 'CTA 1', cx: 10, cy: 10, rId: 'rIdImg1', file: 'image1.jpeg' }, { ref: 'p2', legende: 'Vanne P1', cx: 10, cy: 10, rId: 'rIdImg2', file: 'image2.jpeg' }];
  const xml = documentXmlES({ titre: 'Compte rendu', sections: [{ title: s.title, blocks }], photos });
  const rels = documentRelsES(photos);
  for (const rid of xml.match(/r:embed="([^"]+)"/g).map((m) => m.slice(9, -1))) assert.ok(rels.includes(`Id="${rid}"`), rid);
  assert.equal((xml.match(/r:embed=/g) || []).length, 2, 'p1 une seule fois, même cité par l’essai');
  assert.ok(xml.indexOf('rIdImg2') < xml.indexOf('Terminaux') && xml.indexOf('rIdImg1') > xml.indexOf('Terminaux'), 'chaque image dans la section de son ouvrage');
  assert.ok(!xml.includes('Photographies'), 'rien en fin de rapport');
  assert.ok(!/\{\{|\}\}/.test(xml));
});

test('FROID-05 : ancienne fiche (Fait, Bloqué), visite détaillée sur une partie, pas de taux sans base complète', () => {
  const ancienne = { id: 'old', created_at: '2026-11-01', values_json: JSON.stringify({
    date_visite: '2026-11-01',
    avancement_niveaux: [{ __ligne: L[0], avancement: 100, etat: 'Terminé' }, { __ligne: L[1], avancement: 40, etat: 'Bloqué' }, { __ligne: L[2] }, { __ligne: L[3], avancement: 10, etat: 'En retard' }],
    essais_niveaux: [{ __ligne: L[0], pression: 'Fait', rincage: 'Non conforme', equilibrage: 'Sans objet' }],
  }) };
  const f = ficheFroid(ancienne);
  const c = constatsFiche(f);
  assert.deepEqual(c.map((x) => [x.partie, x.avancement, x.etat_execution, x.etat_planning]), [['primaire', 100, 'Terminé', ''], ['sous_station', 40, '', 'Bloqué'], ['terminaux', 10, '', 'En retard']]);
  assert.deepEqual(essaisFiche(f).map((e) => [e.type, e.execution, e.resultat]), [['Épreuve en pression', 'Réalisé', 'À confirmer'], ['Rinçage et désembouage', 'Réalisé', 'Non conforme'], ['Équilibrage', 'Sans objet', '']]);
  const detail = { id: 'new', created_at: '2026-12-04', values: { date_visite: '2026-12-04', constats: [
    { partie: 'Terminaux', ouvrage: 'CTA 1', qte_prevue: 10, qte_posee: 4 },
    { partie: 'Terminaux', ouvrage: 'Ventilo R+1', qte_prevue: 20 },
  ] } };
  const p = projectionFroid({ entries: [ancienne, detail] });
  assert.equal(p.parties.find((x) => x.code === 'primaire').lignes[0].mention, 'Non revu lors de cette visite', 'l’historique garde ses quatre parties');
  const term = p.parties.find((x) => x.code === 'terminaux');
  assert.equal(term.pourcentage, null, 'quantité posée manquante : pas de taux');
  assert.equal(term.lignes.find((l) => l.ouvrage === 'CTA 1').progression, 40);
  const complet = projectionFroid({ entries: [{ id: 'n', values: { date_visite: '2026-12-04', constats: [{ partie: 'Terminaux', ouvrage: 'CTA 1', qte_prevue: 10, qte_posee: 4 }, { partie: 'Terminaux', ouvrage: 'CTA 2', qte_prevue: 30, qte_posee: 6 }] } }] });
  assert.equal(complet.parties.find((x) => x.code === 'terminaux').pourcentage, 25);
  // La vue historique des anciennes fiches garde sa synthèse par niveau.
  const n = avancementParNiveau([ancienne]);
  assert.deepEqual(n.map((x) => x.avancement), [100, 40, null, 10]);
  assert.equal(avancementGlobal(n), 50);
});

test('statut à une date : historique, sinon création', () => {
  const h = [{ point_id: 'p', status_after: 'open', created_at: '2026-12-04 10:00:00' }, { point_id: 'p', status_after: 'closed', created_at: '2026-12-20T10:00:00Z' }];
  assert.equal(statutALaDate({ id: 'p', status: 'closed' }, h, '2026-12-04T23:59:59'), 'open');
  assert.equal(statutALaDate({ id: 'p', status: 'closed' }, h, '2026-12-01T23:59:59'), null);
  assert.equal(statutALaDate({ id: 'p', status: 'closed' }, h, ''), 'closed');
});

test('rapport de Mission : rien de renseigné, pas de section', () => {
  assert.equal(sectionAvancementNiveaux([{ id: 'x', values_json: JSON.stringify({ date_visite: '2026-12-01', avancement_niveaux: [{ __ligne: L[0] }] }) }]), null);
  assert.equal(sectionAvancementNiveaux([]), null);
});
