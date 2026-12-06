/**
 * Import rapide (classeur à faire remplir par ChatGPT) : modèle, lecture
 * tolérante, aperçu sans écriture, import, réimport sans doublon, fusion
 * sans écrasement, valeurs de fiches « reprises, à revoir ». Données BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import * as XLSX from 'xlsx';
import { migrateDatabase } from '../database/migrate.js';
import {
  construireModeleImportRapide, dateIso, donneesImportRapide, estClasseurImportRapide, importerImportRapide,
  lireClasseurImportRapide, nombre, resumeImportRapide, valeurChamp,
} from '../missionImportRapide.js';

const CATALOGUES = {
  missionTypes: [['diagnostic_chaufferie_ss', 'Diagnostic chaufferie / sous-station', 'etude_audit'], ['det_chantier', 'Suivi de chantier', 'travaux']],
  locationKinds: [['room', 'Local / pièce'], ['substation', 'Sous-station'], ['level', 'Niveau / étage']],
};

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

const count = (db, table) => db.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;

/** Ce que rendrait ChatGPT : le modèle, rempli, réécrit en .xlsx puis relu. */
function classeurRempli() {
  const wb = construireModeleImportRapide(XLSX, { catalogues: CATALOGUES });
  const put = (name, rows) => { wb.Sheets[name] = XLSX.utils.aoa_to_sheet(rows); };
  put('Mission', [['Champ', 'Valeur'], ['Nom de la Mission', 'BANC Tilleuls CEE'], ['Référence', 'BANC-014'], ['Client', 'BANC Syndic'], ['Type de Mission', 'diagnostic_chaufferie_ss'], ['Date de début', '06/12/2026']]);
  put('Sites', [['Site', 'Code', 'Ville'], ['BANC SST 01', 'SST-01', 'Versailles'], ['BANC SST 02', 'SST-02', 'Versailles']]);
  put('Locaux', [['Site', 'Local', 'Type de local', 'Dans'], ['BANC SST 01', 'Local échangeur', 'Sous-station', 'Sous-sol'], ['BANC SST 01', 'Sous-sol', 'Niveau / étage', '']]);
  put('Equipements', [['Site', 'Local', 'Type', 'Marque', 'Modèle', 'Année', 'N° de série', 'Puissance', 'Colonne en trop'], ['BANC SST 01', 'Local échangeur', 'Échangeur', 'BANC', 'PL-40', 2012, 'X1', '450 kW', 'zzz'], ['BANC SST 02', '', 'Pompe', 'BANC', 'P2', '', '', '', '']]);
  put('Intervenants', [['Nom', 'Entreprise', 'Rôle'], ['BANC Martin', 'BANC Thermique', 'Exploitant']]);
  put('Points', [['Type', 'Titre', 'Site', 'Equipement', 'Responsable', 'Échéance', 'Statut'], ['Réserve', 'Calorifuge arraché', 'BANC SST 01', 'Échangeur', 'BANC Thermique', '15/01/2027', 'Ouvert'], ['Action', '', 'BANC SST 01', '', '', '', '']]);
  put('Mesures', [['Site', 'Équipement', 'Grandeur', 'Valeur', 'Unité'], ['BANC SST 01', 'Échangeur', 'Température départ', '72,5', '°C']]);
  put('Documents_attendus', [['Document', 'Site', 'Type'], ['PV d’essai', 'BANC SST 01', 'PV']]);
  put('Notes', [['Site', 'Note'], ['BANC SST 01', 'Clé chez le gardien.']]);
  put('Trames', [['Trame', 'Une fiche pour', 'Champ', 'Type de champ', 'Obligatoire', 'Choix', 'Unité', 'Seuil bas', 'Seuil haut', 'Réserve si non conforme'],
    ['Fiche SST', 'Chaque site', 'Température départ', 'Nombre', 'Oui', '', '°C', 60, 90, ''],
    ['Fiche SST', 'Chaque site', 'État calorifuge', 'Avis', '', '', '', '', '', 'Oui'],
    ['Fiche SST', 'Chaque site', 'Régulation', 'Choix', '', 'Loi d’eau ; Fixe', '', '', '', ''],
    ['Fiche SST', 'Chaque site', 'Bouclage ECS', 'Oui/Non', '', '', '', '', '', '']]);
  put('Fiches', [['Trame', 'Site', 'Champ', 'Valeur'], ['Fiche SST', 'BANC SST 01', 'Température départ', '72'], ['Fiche SST', 'BANC SST 01', 'Bouclage ECS', 'oui'], ['Fiche SST', 'BANC SST 01', 'État calorifuge', 'Non conforme'], ['Fiche SST', 'BANC SST 01', 'Champ inconnu', 'x']]);
  put('Listes', [['Liste', 'Valeur'], ['Lots CVC', 'Lot 1'], ['Lots CVC', 'Lot 2']]);
  const bin = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return XLSX.read(bin, { type: 'buffer' });
}

test('conversions : nombres, dates, valeurs de champs', () => {
  assert.equal(nombre('72,5'), 72.5);
  assert.equal(nombre('450 kW'), 450);
  assert.equal(dateIso('6/12/2026'), '2026-12-06');
  assert.equal(dateIso(46362), '2026-12-06', 'numéro de série Excel');
  assert.equal(valeurChamp({ type: 'yesno' }, 'OUI'), true);
  assert.equal(valeurChamp({ type: 'verdict' }, 'non conforme'), 'nok');
  assert.equal(valeurChamp({ type: 'verdict' }, 'NC'), 'nok');
  assert.deepEqual(valeurChamp({ type: 'multiselect' }, 'a ; b'), ['a', 'b']);
  assert.equal(valeurChamp({ type: 'photo' }, 'x'), null, 'une photo ne s’importe pas en texte');
});

test('modèle : reconnu, consignes ChatGPT, valeurs possibles', () => {
  const wb = construireModeleImportRapide(XLSX, { catalogues: CATALOGUES });
  assert.ok(estClasseurImportRapide(wb));
  assert.ok(wb.SheetNames.includes('Valeurs_possibles'));
  const lisez = XLSX.utils.sheet_to_json(wb.Sheets['LISEZ-MOI'], { header: 1 }).flat().join('\n');
  assert.match(lisez, /Consigne à copier dans ChatGPT/);
  assert.match(lisez, /n’invente rien/);
  // ChatGPT a retiré la feuille LISEZ-MOI : toujours reconnu.
  const sans = { SheetNames: wb.SheetNames.filter((n) => n !== 'LISEZ-MOI'), Sheets: wb.Sheets };
  assert.ok(estClasseurImportRapide(sans));
  assert.ok(!estClasseurImportRapide({ SheetNames: ['Feuil1'], Sheets: {} }));
});

test('aperçu sans écriture, puis import, puis réimport sans doublon', async () => {
  const db = await openDb();
  const lu = lireClasseurImportRapide(XLSX, classeurRempli());
  assert.ok(lu.problemes.some((p) => /Colonne « Colonne en trop » inconnue/.test(p.message)));
  assert.ok(lu.problemes.some((p) => p.feuille === 'Points' && /Titre manquant/.test(p.message)));

  const apercu = await importerImportRapide(db, lu, { catalogues: CATALOGUES, apercu: true });
  assert.equal(apercu.crees.sites, 2);
  assert.equal(count(db, 'missions'), 0, 'aperçu : rien n’est écrit');
  assert.match(resumeImportRapide(apercu), /Créés : .*2 sites/);

  const r = await importerImportRapide(db, lu, { catalogues: CATALOGUES });
  const m = db.sqlite.prepare('SELECT * FROM missions').get();
  assert.equal(m.label, 'BANC Tilleuls CEE');
  assert.equal(m.type, 'diagnostic_chaufferie_ss');
  assert.equal(m.start_date, '2026-12-06');
  assert.equal(count(db, 'mission_site_links'), 2);
  const eq = db.sqlite.prepare("SELECT * FROM mission_equipment WHERE type='Échangeur'").get();
  assert.equal(eq.verification_status, 'a_verifier', 'importé : à vérifier sur place');
  assert.equal(String(eq.installation_year), '2012');
  assert.equal(JSON.parse(eq.properties_json).serial, 'X1');
  const loc = db.sqlite.prepare("SELECT * FROM mission_locations WHERE label='Local échangeur'").get();
  assert.equal(loc.kind, 'substation');
  assert.ok(loc.parent_location_id, 'rangé dans le sous-sol');
  const pt = db.sqlite.prepare('SELECT * FROM mission_points').get();
  assert.deepEqual([pt.type, pt.status, pt.due_date, pt.equipment_id], ['reserve', 'open', '2027-01-15', eq.id]);
  assert.ok(pt.responsible_actor_id);
  const me = db.sqlite.prepare('SELECT * FROM mission_measures').get();
  assert.deepEqual([me.value_number, me.unit, me.equipment_id], [72.5, '°C', eq.id]);
  const form = db.sqlite.prepare('SELECT * FROM mission_forms').get();
  const fields = JSON.parse(form.fields_json);
  assert.equal(form.target_type, 'site');
  assert.deepEqual(fields.map((f) => f.type), ['number', 'verdict', 'select', 'yesno']);
  assert.equal(fields[0].required, true);
  assert.equal(fields[0].max, 90);
  assert.equal(fields[1].reserveOnNok, true);
  assert.deepEqual(fields[2].options, ['Loi d’eau', 'Fixe']);
  const entry = db.sqlite.prepare('SELECT * FROM mission_form_entries').get();
  const values = JSON.parse(entry.values_json);
  assert.equal(values[fields[0].key], 72);
  assert.equal(values[fields[3].key], true);
  assert.equal(values[fields[1].key], 'nok');
  assert.equal(values.__repris.length, 3, 'tout ce qui vient du fichier est « à revoir »');
  assert.ok(r.problemes.some((p) => /Champ « Champ inconnu »/.test(p.message)));
  assert.equal(JSON.parse(db.sqlite.prepare('SELECT items_json FROM mission_ref_lists').get().items_json).length, 2);

  const avant = ['mission_sites', 'mission_locations', 'mission_equipment', 'mission_points', 'mission_measures', 'mission_expected_documents', 'mission_notes', 'mission_forms', 'mission_form_entries', 'mission_actors'].map((t) => count(db, t));
  const encore = await importerImportRapide(db, lireClasseurImportRapide(XLSX, classeurRempli()), { catalogues: CATALOGUES });
  const apres = ['mission_sites', 'mission_locations', 'mission_equipment', 'mission_points', 'mission_measures', 'mission_expected_documents', 'mission_notes', 'mission_forms', 'mission_form_entries', 'mission_actors'].map((t) => count(db, t));
  assert.deepEqual(apres, avant, 'réimport : aucun doublon');
  assert.equal(count(db, 'missions'), 1, 'Mission retrouvée par sa référence');
  assert.equal(encore.missionId, m.id);
});

test('Mission en cours : export pré-rempli, ChatGPT complète, rien n’est écrasé', async () => {
  const db = await openDb();
  await importerImportRapide(db, lireClasseurImportRapide(XLSX, classeurRempli()), { catalogues: CATALOGUES });
  const mid = db.sqlite.prepare('SELECT id FROM missions').get().id;
  db.sqlite.prepare("UPDATE missions SET description='Saisi dans METRA' WHERE id=?").run(mid);

  const data = await donneesImportRapide(db, mid, { catalogues: CATALOGUES });
  assert.equal(data.sites.length, 2);
  assert.equal(data.equipements.find((e) => e.type === 'Échangeur').local, 'Local échangeur');
  const wb = construireModeleImportRapide(XLSX, { catalogues: CATALOGUES, data });
  // ChatGPT ajoute un équipement et propose une autre description.
  const eqs = XLSX.utils.sheet_to_json(wb.Sheets.Equipements, { header: 1 });
  eqs.push(['BANC SST 02', '', 'Ballon ECS', 'BANC', 'B500']);
  wb.Sheets.Equipements = XLSX.utils.aoa_to_sheet(eqs);
  const mission = XLSX.utils.sheet_to_json(wb.Sheets.Mission, { header: 1 });
  mission.find((r) => r[0] === 'Description')[1] = 'Proposé par ChatGPT';
  wb.Sheets.Mission = XLSX.utils.aoa_to_sheet(mission);

  const r = await importerImportRapide(db, lireClasseurImportRapide(XLSX, wb), { missionId: mid, catalogues: CATALOGUES });
  assert.deepEqual(r.crees, { equipements: 1 });
  assert.equal(db.sqlite.prepare('SELECT description FROM missions WHERE id=?').get(mid).description, 'Saisi dans METRA');
  assert.equal(count(db, 'mission_equipment'), 3);
});

test('lignes « Exemple : » du modèle laissées telles quelles : ignorées et signalées', async () => {
  const wb = construireModeleImportRapide(XLSX, { catalogues: CATALOGUES });
  // Seules Mission et Sites sont remplies ; les autres feuilles gardent leur ligne d'exemple.
  wb.Sheets.Mission = XLSX.utils.aoa_to_sheet([['Champ', 'Valeur'], ['Nom de la Mission', 'BANC Vraie Mission'], ['Type de Mission', 'diagnostic_chaufferie_ss']]);
  wb.Sheets.Sites = XLSX.utils.aoa_to_sheet([['Site', 'Code'], ['BANC SST 77', 'SST-77']]);
  const lu = lireClasseurImportRapide(XLSX, XLSX.read(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' }));
  assert.equal(lu.mission.type, 'diagnostic_chaufferie_ss');
  assert.deepEqual(lu.sites.map((s) => s.nom), ['BANC SST 77']);
  for (const cle of ['locaux', 'equipements', 'intervenants', 'points', 'mesures', 'notes', 'trames', 'fiches']) assert.equal((lu[cle] || []).length, 0, cle);
  assert.ok(lu.problemes.some((p) => /exemple du modèle/.test(p.message)));
  const db = await openDb();
  await importerImportRapide(db, lu, { catalogues: CATALOGUES });
  assert.equal(count(db, 'mission_sites'), 1);
  assert.equal(count(db, 'mission_equipment'), 0);
  // Modèle vierge rendu tel quel : rien à importer, la feuille Mission est vide.
  const vierge = lireClasseurImportRapide(XLSX, XLSX.read(XLSX.write(construireModeleImportRapide(XLSX, { catalogues: CATALOGUES }), { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' }));
  assert.deepEqual(vierge.mission, {});
  assert.equal((vierge.sites || []).length, 0);
});

test('résumé : lignes d’exemple en une ligne, accords', () => {
  const ex = (feuille) => ({ feuille, ligne: 2, message: 'Ligne d’exemple du modèle : ignorée.' });
  const txt = resumeImportRapide({ crees: { missions: 1, sites: 2, equipements: 1 }, problemes: [ex('Sites'), ex('Locaux'), { feuille: 'Sites', ligne: 5, message: 'Site sans nom : ignoré.' }] });
  assert.match(txt, /Créés : 1 Mission, 2 sites, 1 équipement\./);
  assert.match(txt, /1 remarque\(s\) : Sites l\.5 · Site sans nom/);
  assert.match(txt, /2 lignes d’exemple du modèle ignorées\./);
});
