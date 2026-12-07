/**
 * Modèles Excel à balises : {{balise}} remplacée dans les cellules du
 * classeur de l'utilisateur, nombres écrits en nombres, formules et styles
 * gardés, une copie par fiche quand les balises sont les champs d'une trame.
 * Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import XLSX from 'xlsx';
import { balisesXlsx, chainesPartagees, remplirFeuilleXlsx, trameDuModele, valeurChemin } from '../xlsxTemplateEngine.js';
import { buildMissionTemplateData } from '../missionTemplateContext.js';

const SHARED = '<sst><si><t>{{puissance}}</t></si><si><t xml:space="preserve">Site : {{mission.nom}}</t></si><si><r><t>{{exploi</t></r><r><t>tant}}</t></r></si><si><t>Titre fixe</t></si><si><t>{{#reserves}}</t></si><si><t>{{absent}}</t></si></sst>';
const SHEET = '<worksheet><sheetData><row r="1">'
  + '<c r="A1" s="3" t="s"><v>0</v></c>'
  + '<c r="B1" t="s"><v>1</v></c>'
  + '<c r="C1" s="2" t="s"><v>2</v></c>'
  + '<c r="D1" t="s"><v>3</v></c>'
  + '<c r="E1"><f>A1*2</f><v>0</v></c>'
  + '<c r="F1" t="inlineStr"><is><t>{{rendement}} %</t></is></c>'
  + '<c r="G1" t="s"><v>4</v></c>'
  + '<c r="H1" s="5" t="s"><v>5</v></c>'
  + '<c r="I1" s="1"/>'
  + '</row></sheetData></worksheet>';

test('balises : chaînes partagées (même coupées en plusieurs runs) et textes en ligne', () => {
  assert.deepEqual(chainesPartagees(SHARED).slice(0, 3), ['{{puissance}}', 'Site : {{mission.nom}}', '{{exploitant}}']);
  assert.deepEqual(balisesXlsx([SHEET], SHARED).sort(), ['absent', 'exploitant', 'mission.nom', 'puissance', 'rendement']);
  assert.equal(valeurChemin({ mission: { nom: 'X' } }, 'mission.nom'), 'X');
});

test('remplissage : nombre en nombre, texte en ligne, formule et style gardés, sans valeur vide', () => {
  const { xml, remplies, vides } = remplirFeuilleXlsx(SHEET, SHARED, { puissance: 900, mission: { nom: 'BANC & Co' }, exploitant: 'BANC', rendement: 92 });
  assert.ok(xml.includes('<c r="A1" s="3"><v>900</v></c>'), 'nombre, style gardé');
  assert.ok(xml.includes('<c r="B1" t="inlineStr"><is><t xml:space="preserve">Site : BANC &amp; Co</t></is></c>'));
  assert.ok(xml.includes('<c r="C1" s="2" t="inlineStr"><is><t xml:space="preserve">BANC</t></is></c>'));
  assert.ok(xml.includes('<c r="D1" t="s"><v>3</v></c>'), 'texte sans balise : intact');
  assert.ok(xml.includes('<c r="E1"><f>A1*2</f><v>0</v></c>'), 'formule : jamais touchée');
  assert.ok(xml.includes('92 %'));
  assert.ok(xml.includes('<c r="G1"/>'), 'boucle Word : retirée');
  assert.ok(xml.includes('<c r="H1" s="5"/>'), 'sans valeur : cellule vide, style gardé');
  assert.ok(xml.includes('<c r="I1" s="1"/>'));
  assert.equal(remplies, 4);
  assert.deepEqual(vides, ['absent']);
});

test('trame du modèle : celle dont les champs couvrent le plus de balises', () => {
  const trames = [{ cle: 'fiche_a', champs: ['puissance'] }, { cle: 'fiche_b', champs: ['puissance', 'rendement', 'exploitant'] }];
  assert.equal(trameDuModele(['puissance', 'rendement', 'mission.nom'], trames), 'fiche_b');
  assert.equal(trameDuModele(['mission.nom'], trames), null);
});

test('contexte : nombres bruts de chaque fiche pour Excel, texte formaté pour Word', () => {
  const data = buildMissionTemplateData({
    mission: { id: 'm', label: 'BANC' },
    forms: [{ id: 'f', label: 'Fiche chaufferie', fields_json: JSON.stringify([{ key: 'puissance', type: 'number', label: 'Puissance', unit: 'kW' }, { key: 'nom', type: 'text', label: 'Nom' }]) }],
    entries: [{ id: 'e', form_id: 'f', target_label: 'Chaufferie A', values_json: '{"puissance":"1 250,5","nom":"A"}' }],
  });
  const fiche = data.trames[0].fiches[0];
  assert.match(fiche.puissance, /^1\s250,5 kW$/, 'texte formaté (espace fine)');
  assert.deepEqual(fiche.__brut, { puissance: 1250.5 });
});

// Classeur réel : écrit par SheetJS, rempli, relu ; ouvert dans Excel si METRA_XLSX_SORTIE est fourni.
test('classeur réel : relu avec les valeurs, la formule recalculable', () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([['Puissance', '{{puissance}}'], ['Double', null], ['Site', 'Site : {{mission.nom}}']]);
  ws.B2 = { t: 'n', f: 'B1*2', v: 0 };
  XLSX.utils.book_append_sheet(wb, ws, 'Saisie');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', bookSST: true });
  const cfb = XLSX.CFB.read(buf, { type: 'buffer' });
  const lire = (p) => Buffer.from(XLSX.CFB.find(cfb, `/${p}`).content).toString('utf8');
  const { xml } = remplirFeuilleXlsx(lire('xl/worksheets/sheet1.xml'), lire('xl/sharedStrings.xml'), { puissance: 450, mission: { nom: 'BANC' } });
  XLSX.CFB.utils.cfb_add(cfb, '/xl/worksheets/sheet1.xml', Buffer.from(xml, 'utf8'));
  const out = XLSX.CFB.write(cfb, { type: 'buffer', fileType: 'zip' });
  const relu = XLSX.read(out, { type: 'buffer' }).Sheets.Saisie;
  assert.equal(relu.B1.v, 450);
  assert.equal(relu.B1.t, 'n');
  assert.equal(relu.B2.f, 'B1*2');
  assert.equal(relu.B3.v, 'Site : BANC');
  if (process.env.METRA_XLSX_SORTIE) fs.writeFileSync(process.env.METRA_XLSX_SORTIE, out);
});
