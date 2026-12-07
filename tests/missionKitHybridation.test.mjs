/**
 * Visite hybridation PAC → kit V19 : projection (B29/B30, rendement en %,
 * Année 1 contre mois, loi d'eau du circuit retenu, parts électriques),
 * sortie intermédiaire, puis écriture directe d'une copie du vrai kit.
 * Scénarios PAC-01 à PAC-05 de la spécification du 7 décembre 2026.
 * Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as XLSX from '../node_modules/xlsx/xlsx.mjs';
import { migrateDatabase } from '../database/migrate.js';
import {
  HYBRIDATION_SOURCE, TRAME_HYBRIDATION_PAC, cellulesKitV19, classeurKitV19, projectionAnnee1, projectionChaudieres, projectionKitV19, queryKitHybridation,
} from '../missionKitHybridation.js';
import {
  KIT_V19_PROFIL, activerRecalcul, cheminFeuille, lireChainesPartagees, remplirKitV19, valeurCellule, verifierKit,
} from '../missionKitV19Xlsx.js';
import { normalizeFormFields } from '../missionFormEngine.js';
import { attachForm, createEntry, saveEntryValues, saveForm } from '../missionFormsQueries.js';
import { FORM_STARTERS } from '../missionFormStarters.js';

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const ANCIEN = {
  moa: 'BANC Bailleur', installation: 'Chaufferie BANC', date_visite: '2026-12-06',
  conso_annuelles: [{ __ligne: 'Année 1', annee: 2024, gaz: '3131,2', dju: 2124 }, { __ligne: 'Année 2' }, { __ligne: 'Année 3' }],
  ecs_gaz: 0, nb_chaudieres: 4, p_chaudiere: 1040, p_pointe: 2480, rendement: 0.92,
  loi_eau: [{ __ligne: 'Point 1', air: -8, retour: 66 }, { __ligne: 'Point 2', air: 0, retour: 50 }, { __ligne: 'Point 3', air: 20, retour: 30 }],
  prix_elec: [{ __ligne: 'HCH – heures creuses hiver', prix: 131, part: 1 }],
  conso_mensuelles: [{ __ligne: 'Janvier', gaz: 693, dju: 410 }],
};

// PAC-01 : valeurs sentinelles différentes pour chaque case.
const SENTINELLES = {
  moa: 'MOA-S', installation: 'CH-S', reference: 'REF-S', date_visite: '2026-12-01', date_etude: '2026-12-07',
  chaudieres: [{ __id: 'c1', repere: 'C1', statut: 'Existante en service', puissance: 450 }, { __id: 'c2', repere: 'C2', statut: 'Existante hors service', puissance: 450 }, { __id: 'c3', repere: 'C0', statut: 'Déposée', puissance: 300 }],
  parc_chaudieres_complet: true, rendement_pct: 92,
  circuit_retenu: 'Radiateurs',
  loi_eau: [
    { __id: 'p1', point: 'Point 1', circuit: 'Radiateurs', air: -7.5, retour: 61, depart: 75, origine: 'Réglage' },
    { __id: 'p2', point: 'Point 2', circuit: 'Radiateurs', air: 0, retour: 51 },
    { __id: 'p3', point: 'Point 3', circuit: 'Radiateurs', air: 17, retour: 31 },
    { __id: 'px', point: 'Point 1', circuit: 'CTA', air: -9, retour: 70 },
  ],
  conso_annuelles: [
    { __ligne: 'Année 1', annee: 2023, gaz: 1001.5, dju: 2001 },
    { __ligne: 'Année 2', annee: 2024, gaz: 1002.5, dju: 2002 },
    { __ligne: 'Année 3', annee: 2025, gaz: 1003.5, dju: 2003 },
  ],
  conso_mensuelles: MOIS.map((m, i) => ({ __ligne: m, gaz: 80 + i / 10, dju: 150 + i })),
  source_annee1: 'Total facturé',
  ecs_gaz: 0, dju_normaux: 2111, t_int: 19.5, t_base: -7, p_pointe: 812,
  prix_gaz: ['Poste 1', 'Poste 2', 'Poste 3', 'Poste 4', 'Poste 5'].map((p, i) => ({ __ligne: p, montant: 30 + i + 0.25 })),
  prix_elec: ['HPH – heures pleines hiver', 'HCH – heures creuses hiver', 'HPE – heures pleines été', 'HCE – heures creuses été'].map((p, i) => ({ __ligne: p, prix: 140 + i, part_pct: [40, 30, 20, 10][i] })),
  abonnement_gaz: 5701, p2: 0, p3: '',
};

const parCellule = (cellules) => Object.fromEntries(cellules.map((x) => [x.cellule, x.valeur]));

test('trame hybridation : une fiche par chaufferie, colonnes valides, rôles photo', () => {
  assert.ok(FORM_STARTERS.some((s) => s.key === 'hybridation_pac'));
  assert.equal(TRAME_HYBRIDATION_PAC.target, 'location');
  const fields = normalizeFormFields(TRAME_HYBRIDATION_PAC.fields);
  for (const f of fields.filter((x) => x.type === 'table')) assert.equal(f.columns.length, TRAME_HYBRIDATION_PAC.fields.find((x) => x.key === f.key).columns.length, f.key);
  assert.equal(fields.find((f) => f.key === 'photo_chaufferie').photoRole, 'vue_chaufferie');
  assert.equal(fields.find((f) => f.key === 'parc_chaudieres_complet').jour, true);
  assert.equal(fields.find((f) => f.key === 'installation').prefill, 'target_label');
});

test('fiche ancienne : mêmes cellules qu’avant, rien d’inventé', () => {
  const c = parCellule(cellulesKitV19(ANCIEN, { site: 'BANC Site' }));
  assert.equal(c.B5, 'BANC Bailleur');
  assert.equal(c.B6, 'BANC Site');
  assert.equal(c.B9, '2026-12-06');
  assert.deepEqual([c.B13, c.C13, c.D13], [2024, 3131.2, 2124]);
  assert.equal(c.B14, undefined, 'année 2 non saisie : cellule vide');
  assert.equal(c.B17, 0, 'zéro est une valeur');
  assert.deepEqual([c.B24, c.B29, c.B30, c.B31], [0.92, 4, 1040, 2480]);
  assert.deepEqual([c.B35, c.C35, c.B37, c.C37], [-8, 66, 20, 30]);
  assert.deepEqual([c.B50, c.C50, c.B49], [131, 1, undefined]);
  assert.deepEqual([c.B80, c.C80], [693, 410]);
  assert.equal(c.B41, undefined);
  assert.equal(c.B8, undefined);
});

test('PAC-01 : chaque entrée à sa cellule, avec son type', () => {
  const { cellules, aVerifier } = projectionKitV19(SENTINELLES, { site: 'SITE-S' });
  const c = parCellule(cellules);
  assert.deepEqual(aVerifier, []);
  assert.deepEqual([c.B5, c.B6, c.B7, c.B8, c.B9], ['MOA-S', 'SITE-S', 'CH-S', 'REF-S', '2026-12-07']);
  assert.equal(cellules.find((x) => x.cellule === 'B9').type, 'date');
  assert.deepEqual([c.B13, c.C13, c.D13, c.B14, c.C14, c.D14, c.B15, c.C15, c.D15], [2023, 1001.5, 2001, 2024, 1002.5, 2002, 2025, 1003.5, 2003]);
  assert.equal(c.B17, 0);
  assert.equal(typeof c.B17, 'number');
  assert.deepEqual([c.B18, c.B22, c.B23, c.B24], [2111, 19.5, -7, 0.92]);
  assert.deepEqual([c.B29, c.B30, c.B31], [2, 450, 812], 'déposée non comptée');
  assert.deepEqual([c.B35, c.C35, c.B36, c.C36, c.B37, c.C37], [-7.5, 61, 0, 51, 17, 31], 'circuit retenu seulement, 0 °C gardé');
  assert.deepEqual([c.B41, c.B42, c.B43, c.B44, c.B45], [30.25, 31.25, 32.25, 33.25, 34.25]);
  assert.deepEqual([c.B49, c.C49, c.B50, c.C50, c.B51, c.C51, c.B52, c.C52], [140, 0.4, 141, 0.3, 142, 0.2, 143, 0.1], 'parts en ratio, comme le kit');
  assert.deepEqual([c.B57, c.B58, c.B59], [5701, 0, undefined]);
  assert.deepEqual([c.B80, c.C80, c.B91, c.C91], [80, 150, 81.1, 161], 'décembre en B91');
});

test('PAC-02 : parc hétérogène laissé vide et signalé ; parc homogène calculé', () => {
  const h = projectionChaudieres({ parc_chaudieres_complet: true, chaudieres: [{ repere: 'C1', statut: 'Existante en service', puissance: 450 }, { repere: 'C2', statut: 'Existante en service', puissance: 600 }] });
  assert.equal(h.nb, 2);
  assert.equal(h.puissance, null);
  assert.equal(h.totalConnu, 1050);
  assert.ok(h.aVerifier.some((a) => a.cellule === 'B30' && /hétérogène/.test(a.message)));
  const ok = projectionChaudieres({ parc_chaudieres_complet: true, chaudieres: [{ statut: 'Existante en service', puissance: 900 }, { statut: 'Existante en service', puissance: '900' }] });
  assert.deepEqual([ok.nb, ok.puissance, ok.aVerifier.length], [2, 900, 0]);
  const nonConfirme = projectionChaudieres({ chaudieres: [{ statut: 'Existante en service', puissance: 900 }] });
  assert.equal(nonConfirme.nb, null);
  assert.ok(nonConfirme.aVerifier.some((a) => a.cellule === 'B29'));
});

test('PAC-03 : Année 1 contre douze mois, période décalée, P3 vide et P2 à zéro', () => {
  const mois = MOIS.map((m) => ({ __ligne: m, gaz: 10, dju: 100 }));
  assert.equal(projectionAnnee1({ conso_mensuelles: mois }).gaz.valeur, 120, 'somme proposée sans total facturé');
  const ecart = projectionKitV19({ conso_annuelles: [{ __ligne: 'Année 1', annee: 2024, gaz: 125, dju: 1200 }], conso_mensuelles: mois });
  const c = parCellule(ecart.cellules);
  assert.equal(c.C13, undefined, 'écart : vide tant que la source n’est pas choisie');
  assert.equal(c.D13, 1200);
  assert.ok(ecart.aVerifier.some((a) => a.cellule === 'C13'));
  assert.equal(parCellule(projectionKitV19({ conso_annuelles: [{ __ligne: 'Année 1', gaz: 125 }], conso_mensuelles: mois, source_annee1: 'Somme des 12 mois' }).cellules).C13, 120);
  const decale = projectionKitV19({ conso_annuelles: [{ __ligne: 'Année 1' }, { __ligne: 'Année 2', debut: '2023-07-01', fin: '2024-06-30', gaz: 900 }] });
  assert.equal(parCellule(decale.cellules).B14, undefined, 'pas d’affectation calendaire automatique');
  assert.ok(decale.aVerifier.some((a) => a.cellule === 'B14'));
  const p = parCellule(cellulesKitV19({ p2: 0, p3: '' }));
  assert.deepEqual([p.B58, p.B59], [0, undefined]);
});

test('sortie intermédiaire : Saisie aux mêmes adresses, date Excel, provenance et points à vérifier', () => {
  const wb = classeurKitV19(XLSX, [{ site: 'SST 2', values: ANCIEN }, { site: 'SST 10', values: { moa: 'BANC', chaudieres: [{ statut: 'Existante en service', puissance: 100 }] } }]);
  assert.deepEqual(wb.SheetNames, ['Saisie SST 2', 'Correspondance SST 2', 'Saisie SST 10', 'Correspondance SST 10']);
  const ws = wb.Sheets['Saisie SST 2'];
  assert.equal(ws.C13.v, 3131.2);
  assert.equal(ws.A29.v, 'Nombre de chaudières gaz existantes');
  assert.equal(ws.B9.t, 'n');
  assert.equal(XLSX.SSF.format('yyyy-mm-dd', ws.B9.v), '2026-12-06');
  assert.match(ws.A1.v, /intermédiaire/);
  const corr = XLSX.utils.sheet_to_json(wb.Sheets['Correspondance SST 10'], { header: 1 });
  assert.deepEqual(corr[0], ['Cellule du kit', 'Donnée', 'Valeur', 'Provenance']);
  assert.ok(corr.some((r) => r[0] === 'B29' && /complet/.test(r[1])));
  assert.deepEqual(classeurKitV19(XLSX, [{ site: 'X', values: ANCIEN }]).SheetNames, ['Saisie', 'Correspondance']);
});

test('fiches : une par chaufferie, la dernière exploitable, site et installation', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) { return fn(); },
  };
  await migrateDatabase(db);
  sqlite.exec(`
    INSERT INTO missions(id,family,type,label) VALUES('m1','study','hybridation','BANC PAC');
    INSERT INTO mission_sites(id,name) VALUES('s1','Site BANC');
    INSERT INTO mission_locations(id,site_id,kind,label) VALUES('c1','s1','chaufferie','Chaufferie Nord'),('c2','s1','chaufferie','Chaufferie Sud');
  `);
  const formId = await saveForm(db, { label: TRAME_HYBRIDATION_PAC.label, targetType: 'location', fields: TRAME_HYBRIDATION_PAC.fields, source: HYBRIDATION_SOURCE });
  await attachForm(db, 'm1', formId);
  const e1 = await createEntry(db, { missionId: 'm1', formId, targetType: 'location', targetId: 'c1', targetLabel: 'Chaufferie Nord' });
  const e2 = await createEntry(db, { missionId: 'm1', formId, targetType: 'location', targetId: 'c2', targetLabel: 'Chaufferie Sud' });
  await saveEntryValues(db, e1, { date_etude: '2026-12-07', parc_chaudieres_complet: true, chaudieres: [{ statut: 'Existante en service', puissance: 450 }, { statut: 'Existante en service', puissance: 600 }] });
  await saveEntryValues(db, e2, { date_etude: '2026-12-07', parc_chaudieres_complet: true, chaudieres: [{ statut: 'Existante en service', puissance: 900 }, { statut: 'Existante en service', puissance: 900 }] });
  await createEntry(db, { missionId: 'm1', formId, targetType: 'location', targetId: 'c2', targetLabel: 'Chaufferie Sud' });
  const { fiches } = await queryKitHybridation(db, 'm1');
  assert.deepEqual(fiches.map((f) => [f.site, f.installation]), [['Site BANC', 'Chaufferie Nord'], ['Site BANC', 'Chaufferie Sud']]);
  const sud = parCellule(cellulesKitV19(fiches[1].values, { site: fiches[1].site }));
  assert.deepEqual([sud.B29, sud.B30], [2, 900]);
  const nord = projectionKitV19(fiches[0].values, { site: fiches[0].site });
  assert.equal(parCellule(nord.cellules).B30, undefined, 'aucune puissance d’une chaufferie ne passe dans l’autre');
});

// --- Écriture directe dans le vrai kit -------------------------------------

const KIT = process.env.METRA_KIT_V19 || path.join(os.homedir(), 'Downloads', 'E&S_Kit_Hybridation_Gaz_PAC_V19.xlsx');
const kitDispo = fs.existsSync(KIT);

const trouver = (cfb, p) => XLSX.CFB.find(cfb, `/${p}`);

function ouvrirPaquet(buf) {
  const cfb = XLSX.CFB.read(buf, { type: 'buffer' });
  const lire = (p) => {
    const e = trouver(cfb, p);
    return e ? Buffer.from(e.content).toString('utf8') : null;
  };
  return { cfb, lire };
}

function generer(buf, values, site) {
  const pk = ouvrirPaquet(buf);
  const workbookXml = pk.lire('xl/workbook.xml');
  const chemin = cheminFeuille(workbookXml, pk.lire('xl/_rels/workbook.xml.rels'), 'Saisie');
  const r = remplirKitV19({ workbookXml, sheetXml: pk.lire(chemin), partagees: lireChainesPartagees(pk.lire('xl/sharedStrings.xml')) }, projectionKitV19(values, { site }).cellules);
  if (r.erreurs.length) return { ...r, chemin };
  const e = trouver(pk.cfb, chemin);
  e.content = Buffer.from(r.sheetXml, 'utf8');
  trouver(pk.cfb, 'xl/workbook.xml').content = Buffer.from(r.workbookXml, 'utf8');
  return { ...r, chemin, sortie: Buffer.from(XLSX.CFB.write(pk.cfb, { fileType: 'zip', type: 'buffer' })) };
}

test('recalcul demandé à l’ouverture', () => {
  assert.equal(activerRecalcul('<workbook><calcPr calcId="191029"/></workbook>'), '<workbook><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
  assert.equal(activerRecalcul('<workbook></workbook>'), '<workbook><calcPr fullCalcOnLoad="1"/></workbook>');
});

test('PAC-04 (structure) : profil incompatible ou entrée remplacée par une formule refusés', () => {
  const wbXml = `<workbook><sheets><sheet name="Saisie" sheetId="2" r:id="rId2"/></sheets><definedNames>${Object.entries(KIT_V19_PROFIL.noms).map(([n, a]) => `<definedName name="${n}">Saisie!$${a.replace(/(\d+)/, '$$$1')}</definedName>`).join('')}</definedNames></workbook>`;
  const sheet = '<worksheet><sheetData><row r="29"><c r="A29" t="s"><v>1</v></c><c r="B29" s="15"><f>2+2</f><v>4</v></c></row></sheetData></worksheet>';
  assert.deepEqual(verifierKit(wbXml, sheet), ['B29 porte une formule : écriture refusée.']);
  assert.ok(verifierKit(wbXml.replace('Saisie!$B$30', 'Saisie!$B$31'), '<worksheet><sheetData/></worksheet>').some((e) => /Chaud_P/.test(e)));
  const r = remplirKitV19({ workbookXml: wbXml, sheetXml: '<worksheet><sheetData><row r="29"><c r="A29"/></row></sheetData></worksheet>' }, [{ cellule: 'B29', valeur: 2, type: 'nombre' }, { cellule: 'B30', valeur: 900, type: 'nombre' }]);
  assert.deepEqual(r.erreurs, []);
  assert.match(r.sheetXml, /<row r="29"><c r="A29"\/><c r="B29"><v>2<\/v><\/c><\/row><row r="30"><c r="B30"><v>900<\/v><\/c><\/row>/);
  assert.ok(remplirKitV19({ workbookXml: wbXml, sheetXml: '<worksheet><sheetData/></worksheet>' }, [{ cellule: 'E14', valeur: 1 }]).erreurs.some((e) => /E14/.test(e)));
});

test('PAC-04 / PAC-05 : copie du vrai kit, entrées écrites, formules et feuilles gardées, original intact', { skip: !kitDispo && 'kit V19 absent de ce poste' }, () => {
  const original = fs.readFileSync(KIT);
  const empreinte = original.toString('base64');
  const r = generer(original, SENTINELLES, 'SITE-S');
  assert.deepEqual(r.erreurs, []);
  assert.equal(r.chemin, 'xl/worksheets/sheet2.xml');
  const pk = ouvrirPaquet(r.sortie);
  const sheet = pk.lire(r.chemin);
  const v = (ref) => valeurCellule(sheet, ref);
  assert.deepEqual([v('B5'), v('B6'), v('B7'), v('B8')], ['MOA-S', 'SITE-S', 'CH-S', 'REF-S']);
  assert.equal(v('B9'), 46363, '07/12/2026 en date Excel');
  assert.deepEqual([v('B17'), v('B23'), v('B24'), v('B29'), v('B30'), v('B36'), v('C49'), v('B91')], [0, -7, 0.92, 2, 450, 0, 0.4, 81.1]);
  assert.equal(v('B59'), null, 'P3 vide : valeur du modèle effacée');
  assert.ok(r.journal.some((j) => j.cellule === 'B59' && j.action === 'vidée'));
  assert.match(sheet, /<c r="B29" s="15"><v>2<\/v><\/c>/, 'style gardé');
  assert.match(pk.lire('xl/workbook.xml'), /fullCalcOnLoad="1"/);
  // Formules, feuilles et parties du paquet inchangées hors Saisie et workbook.
  const avant = ouvrirPaquet(original);
  const formules = (s) => (s.match(/<f[\s>]/g) || []).length;
  assert.equal(formules(sheet), formules(avant.lire(r.chemin)));
  const noms = (cfb) => cfb.FullPaths.filter((p) => !p.endsWith('/')).sort();
  assert.deepEqual(noms(pk.cfb), noms(avant.cfb));
  for (const p of noms(avant.cfb).filter((p) => !/sheet2\.xml$|workbook\.xml$/.test(p))) {
    const a = trouver(avant.cfb, p.replace(/^Root Entry\//, ''));
    const b = trouver(pk.cfb, p.replace(/^Root Entry\//, ''));
    assert.ok(a && b && Buffer.compare(Buffer.from(a.content), Buffer.from(b.content)) === 0, p);
  }
  // PAC-05 : une consommation corrigée puis régénérée change la cellule ; l'original est identique.
  const r2 = generer(original, { ...SENTINELLES, conso_annuelles: [{ __ligne: 'Année 1', annee: 2023, gaz: 1100, dju: 2001 }] }, 'SITE-S');
  assert.equal(valeurCellule(ouvrirPaquet(r2.sortie).lire(r2.chemin), 'C13'), 1100);
  assert.equal(fs.readFileSync(KIT).toString('base64'), empreinte);
  if (process.env.METRA_KIT_SORTIE) fs.writeFileSync(process.env.METRA_KIT_SORTIE, r.sortie);
});
