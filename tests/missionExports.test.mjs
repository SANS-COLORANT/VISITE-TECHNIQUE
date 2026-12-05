import test from 'node:test';
import assert from 'node:assert/strict';
import { assignPhotoNames, buildCleanTables, fileSlug, toCsv, visitSummaryText } from '../missionCleanData.js';
import {
  columnIndex, columnLetter, extendTableRef, frDateToSerial, parseSheet, readHeaders, readSharedStrings, sheetPaths, sheetTablePaths, suggestMapping, upsertRows,
} from '../missionMyTable.js';

const source = {
  mission: { label: 'Groupe scolaire Est' },
  visits: [{ id: 'v1', visit_type: 'visite chantier', visit_date: '2026-12-02', status: 'completed', site_name: 'École' }, { id: 'v0', visit_date: '2026-11-20', status: 'completed' }],
  points: [
    { id: 'p1', type: 'reserve', label: 'Fuite vanne V3', status: 'open', priority: 'Urgent', site_name: 'École', location_label: 'Chaufferie', responsible_company: 'Entreprise A', due_date: '2026-12-06', created_at: '2026-12-02 08:00:00', visit_origin_id: 'v1' },
    { id: 'p2', type: 'reserve', label: 'Calorifuge', status: 'closed', closed_at: '2026-11-25 09:00:00', created_at: '2026-11-20 08:00:00', visit_origin_id: 'v0' },
  ],
  actions: [{ id: 'a1', label: 'Remplacer V3', status: 'open', source_point_id: 'p1', cost_estimate: 1250.5, responsible_company: 'Entreprise A' }],
  measures: [
    { id: 'm1', visit_id: 'v1', type: 'Température départ', value_number: 78.5, unit: '°C', anomaly_status: 'to_check', equipment_type: 'Chaudière', created_at: '2026-12-02 08:10:00' },
    { id: 'm2', visit_id: 'v0', type: 'Pression', value_number: 1.8, unit: 'bar', created_at: '2026-11-20 08:10:00' },
  ],
  photos: [
    { id: 'f1', visit_id: 'v1', point_id: 'p1', site_name: 'École', location_label: 'Chaufferie', phase_role: 'before', file_uri: 'file:///x/IMG_1.JPG', taken_at: '2026-12-02T08:05:00.000Z' },
    { id: 'f2', visit_id: 'v1', point_id: 'p1', site_name: 'École', location_label: 'Chaufferie', phase_role: 'before', file_uri: 'file:///x/IMG_2.jpg', taken_at: '2026-12-02T09:05:00.000Z' },
  ],
  values: [{ id: 'tv1', visit_id: 'v1', field_code: 'avancement.progression', field_label: 'Avancement estimé (%)', value_number: 62, unit: '%' }, { id: 'tv0', visit_id: 'v1', field_code: '__meta.capture_mode', value_text: 'x' }],
};

test('noms de photos Site_Local_Constat_date, uniques', () => {
  assert.equal(fileSlug('Chaufferie Nord – bât. É'), 'Chaufferie-Nord-bat-E');
  const names = assignPhotoNames(source.photos, { pointLabels: new Map([['p1', 'Fuite vanne V3']]) });
  assert.equal(names.get('f1'), 'Ecole_Chaufferie_Fuite-vanne-V3_avant_2026-12-02.jpg');
  assert.equal(names.get('f2'), 'Ecole_Chaufferie_Fuite-vanne-V3_avant_2026-12-02_2.jpg');
});

test('tables propres : colonnes stables, dates jj/mm/aaaa, valeur et unité séparées', () => {
  const t = buildCleanTables(source);
  assert.deepEqual(t.points.columns.slice(0, 3), ['Identifiant', 'Mission', 'Site']);
  const p1 = t.points.rows.find((r) => r.id === 'p1');
  assert.equal(p1.echeance, '06/12/2026');
  assert.equal(p1.statut, 'Ouvert');
  assert.equal(p1.visite, 'Visite chantier du 02/12/2026');
  assert.match(p1.photos, /Fuite-vanne-V3_avant_2026-12-02\.jpg \| .*_2\.jpg/);
  assert.equal(t.points.rows.find((r) => r.id === 'p2').levee, '25/11/2026');
  const m1 = t.mesures.rows.find((r) => r.id === 'm1');
  assert.deepEqual([m1.valeur, m1.unite, m1.controle], [78.5, '°C', 'Hors plage']);
  assert.equal(t.valeurs.rows.length, 1, 'champs techniques exclus');
  assert.equal(t.actions.rows[0].cout, 1250.5);
});

test('restreint à une visite', () => {
  const t = buildCleanTables(source, { visitId: 'v1' });
  assert.deepEqual(t.points.rows.map((r) => r.id), ['p1']);
  assert.deepEqual(t.mesures.rows.map((r) => r.id), ['m1']);
  assert.equal(t.actions.rows.length, 1, 'action née d’une réserve de la visite');
  assert.equal(t.visites.rows.length, 1);
});

test('CSV français : ; virgule décimale, BOM, guillemets', () => {
  const csv = toCsv({ columns: ['Identifiant', 'Valeur', 'Texte'], keys: ['id', 'v', 't'], rows: [{ id: 'x', v: 78.5, t: 'a;b "c"' }] });
  assert.equal(csv, '﻿Identifiant;Valeur;Texte\r\nx;78,5;"a;b ""c"""\r\n');
});

test('texte pour courriel ou Teams', () => {
  const text = visitSummaryText(source, 'v1');
  assert.match(text, /^Groupe scolaire Est — Visite chantier du 02\/12\/2026 — École/);
  assert.match(text, /• Fuite vanne V3 \(Chaufferie\) — Ouvert — Entreprise A — échéance 06\/12\/2026/);
  assert.match(text, /Mesures : 1, dont 1 hors plage\n• Température départ : 78,5 °C \(Chaudière\)/);
  assert.match(text, /Photos : 2$/);
});

// --- Mon tableau Excel ---------------------------------------------------------------
const shared = '<sst><si><t>N°</t></si><si><t>Désignation</t></si><si><t>Entreprise</t></si><si><t>Date</t></si><si><r><t>Sta</t></r><r><t>tut</t></r></si><si><t>Coût TTC</t></si><si><t>R1</t></si><si><t>Ancienne</t></si></sst>';
const sheet = `<worksheet><dimension ref="A1:F3"/><sheetData>`
  + `<row r="1" spans="1:6"><c r="A1" s="1" t="s"><v>0</v></c><c r="B1" s="1" t="s"><v>1</v></c><c r="C1" s="1" t="s"><v>2</v></c><c r="D1" s="1" t="s"><v>3</v></c><c r="E1" s="1" t="s"><v>4</v></c><c r="F1" s="1" t="s"><v>5</v></c></row>`
  + `<row r="2" ht="20" customHeight="1"><c r="A2" s="2" t="s"><v>6</v></c><c r="B2" s="2" t="s"><v>7</v></c><c r="D2" s="3"><v>46356</v></c><c r="F2" s="4"><f>G2*1.2</f><v>0</v></c></row>`
  + `<row r="3" s="5" customFormat="1"><c r="A3" s="2"/><c r="B3" s="2"/></row>`
  + `</sheetData><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>`;

test('lecture : textes partagés, en-têtes, lettres de colonnes', () => {
  const strings = readSharedStrings(shared);
  assert.equal(strings[4], 'Statut', 'texte enrichi recollé');
  assert.equal(columnLetter(0), 'A');
  assert.equal(columnLetter(27), 'AB');
  assert.equal(columnIndex('AB'), 27);
  const { headerRow, headers } = readHeaders(sheet, strings);
  assert.equal(headerRow, 1);
  assert.deepEqual(headers.map((h) => h.label), ['N°', 'Désignation', 'Entreprise', 'Date', 'Statut', 'Coût TTC']);
  const map = suggestMapping(headers, 'points');
  assert.equal(map[1], 'intitule');
  assert.equal(map[2], 'entreprise');
  assert.equal(map[4], 'statut');
  assert.equal(map[3], 'constat');
  assert.equal(frDateToSerial('02/12/2026'), 46358);
});

test('ajout : style de la dernière ligne, date en série, ligne vide formatée réutilisée, formule recopiée', () => {
  const strings = readSharedStrings(shared);
  const mapping = { 0: 'id', 1: 'intitule', 2: 'entreprise', 3: 'constat', 4: 'statut' };
  const records = [{ id: 'p1', intitule: 'Fuite <V3> & co', entreprise: 'Entreprise A', constat: '02/12/2026', statut: 'Ouvert' }, { id: 'p9', intitule: 'Deuxième', statut: 'Ouvert' }];
  const out = upsertRows(sheet, { shared: strings, headerRow: 1, mapping, records });
  assert.equal(out.added, 2);
  assert.equal(out.lastRow, 4);
  const rows = parseSheet(out.xml, strings).rows;
  assert.equal(rows.get(3).cells.get(1).text, 'Fuite <V3> & co');
  assert.match(rows.get(3).cells.get(1).xml, /s="2" t="inlineStr"/);
  assert.match(rows.get(3).cells.get(3).xml, /<c r="D3" s="3"><v>46358<\/v><\/c>/, 'date au format de la colonne');
  assert.match(out.xml, /<row r="3" s="5" customFormat="1">/, 'la ligne vide formatée garde son format');
  assert.match(rows.get(4).cells.get(5).xml, /<f>G4\*1.2<\/f>/, 'formule de ligne recopiée et décalée');
  assert.match(out.xml, /<dimension ref="A1:F4"\/>/);
  assert.match(out.xml, /<tableParts count="1">/, 'le reste de la feuille est intact');
  assert.ok(rows.get(2).cells.get(0).text === 'R1', 'ligne existante intacte');
});

test('mise à jour par identifiant au lieu de dupliquer ; formule jamais écrasée', () => {
  const strings = readSharedStrings(shared);
  const mapping = { 0: 'id', 1: 'intitule', 5: 'cout' };
  const out = upsertRows(sheet, { shared: strings, headerRow: 1, mapping, records: [{ id: 'R1', intitule: 'Mise à jour', cout: 10 }] });
  assert.deepEqual([out.added, out.updated], [0, 1]);
  const rows = parseSheet(out.xml, strings).rows;
  assert.equal(rows.get(2).cells.get(1).text, 'Mise à jour');
  assert.match(rows.get(2).cells.get(5).xml, /<f>G2\*1.2<\/f>/);
  assert.throws(() => upsertRows(sheet, { shared: strings, headerRow: 1, mapping: {}, records: [] }), /Aucune colonne/);
});

test('tableau Excel étendu, chemins des feuilles', () => {
  const table = '<table id="1" ref="A1:F2" displayName="Suivi"><autoFilter ref="A1:F2"/></table>';
  assert.equal(extendTableRef(table, 1, 4), '<table id="1" ref="A1:F4" displayName="Suivi"><autoFilter ref="A1:F4"/></table>');
  assert.equal(extendTableRef(table, 3, 9), table, 'autre tableau : inchangé');
  const paths = sheetPaths('<sheets><sheet name="Suivi &amp; levées" sheetId="1" r:id="rId1"/></sheets>', '<Relationships><Relationship Id="rId1" Type="x/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  assert.deepEqual(paths, [{ name: 'Suivi & levées', path: 'xl/worksheets/sheet1.xml' }]);
  assert.deepEqual(sheetTablePaths('<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>'), ['xl/tables/table1.xml']);
});

test('compte rendu PDF de la visite : seuls ses constats, images, échappement', async () => {
  const { buildVisitReportHtml, scopeTemplateSource } = await import('../missionVisitReport.js');
  const html = buildVisitReportHtml({ ...source, mission: { label: 'Groupe <Est>' } }, 'v1', { photoData: new Map([['f1', 'data:image/jpeg;base64,AAA']]) });
  assert.match(html, /<h1>Groupe &lt;Est&gt;<\/h1>/);
  assert.match(html, /Visite chantier du 02\/12\/2026 · École/);
  assert.match(html, /1 constat \(1 ouvert\) · 1 mesure, dont 1 hors plage · 2 photos/);
  assert.match(html, /Fuite vanne V3/);
  assert.doesNotMatch(html, /Calorifuge/, 'constat d’une autre visite exclu');
  assert.equal((html.match(/<img /g) || []).length, 1, 'une seule image fournie');
  assert.match(html, /<span class="out">Hors plage<\/span>/);
  assert.match(html, /Avancement estimé \(%\)<\/td><td>62 %/);
  const scoped = scopeTemplateSource({ points: source.points, measures: source.measures, visits: source.visits, entries: [{ id: 'e1', visit_id: 'v0' }] }, 'v1');
  assert.deepEqual([scoped.points.length, scoped.measures.length, scoped.visits.length, scoped.entries.length], [1, 1, 1, 0]);
});

test('l’association voyage dans le classeur (propriétés personnalisées)', async () => {
  const { encodeMapping, decodeMapping, readCustomMapping, writeCustomMapping, declareCustomPart, setFullCalcOnLoad } = await import('../missionMyTable.js');
  const spec = { entity: 'points', headerRow: 3, sheetName: 'Suivi|levées', keyField: 'id', mapping: { 0: 'id', 1: 'intitule', 27: 'statut' } };
  const enc = encodeMapping(spec);
  assert.equal(enc, 'v1|points|3|Suivi levées|id|A=id;B=intitule;AB=statut');
  assert.deepEqual(decodeMapping(enc), { ...spec, sheetName: 'Suivi levées' });
  const long = encodeMapping({ ...spec, mapping: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i, 'description'])) });
  const other = '<Properties xmlns="x" xmlns:vt="y"><property fmtid="f" pid="2" name="Client"><vt:lpwstr>ACME</vt:lpwstr></property></Properties>';
  const xml = writeCustomMapping(other, long);
  assert.match(xml, /name="Client"/, 'autres propriétés gardées');
  assert.match(xml, /name="METRA_association_2"/, 'découpée en morceaux');
  assert.equal(Object.keys(readCustomMapping(xml).mapping).length, 40);
  const again = writeCustomMapping(xml, enc);
  assert.doesNotMatch(again, /METRA_association_2/, 'remplacée, pas ajoutée');
  assert.deepEqual(readCustomMapping(again).mapping, spec.mapping);
  assert.equal(readCustomMapping(writeCustomMapping(null, enc)).headerRow, 3);
  const { contentTypes, rels } = declareCustomPart('<Types></Types>', '<Relationships><Relationship Id="rId1" Target="xl/workbook.xml"/><Relationship Id="rId2"/></Relationships>');
  assert.match(contentTypes, /PartName="\/docProps\/custom.xml"/);
  assert.match(rels, /Id="rId3"[^>]*Target="docProps\/custom.xml"/);
  assert.equal(declareCustomPart(contentTypes, rels).rels, rels, 'déjà déclarée : inchangé');
  assert.equal(setFullCalcOnLoad('<workbook><calcPr calcId="1"/></workbook>'), '<workbook><calcPr fullCalcOnLoad="1" calcId="1"/></workbook>');
  assert.equal(setFullCalcOnLoad('<workbook><sheets/></sheets><definedNames></definedNames><extLst/></workbook>'), '<workbook><sheets/></sheets><definedNames></definedNames><calcPr fullCalcOnLoad="1"/><extLst/></workbook>');
});

test('classeur réel : entités numériques, dates t="n", style des colonnes non associées, styles date', async () => {
  const { readHeaders: rh, upsertRows: up, parseSheet: ps, dateStyleIds } = await import('../missionMyTable.js');
  const xml = '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>D&#233;signation</t></is></c><c r="B1" t="inlineStr"><is><t>Date</t></is></c><c r="C1" t="inlineStr"><is><t>Note</t></is></c><c r="D1" t="inlineStr"><is><t>Vide</t></is></c></row>'
    + '<row r="2"><c r="A2" s="3" t="inlineStr"><is><t>x</t></is></c><c r="B2" s="4" t="n"><v>46346</v></c><c r="C2" s="3"/></row></sheetData></worksheet>';
  assert.equal(rh(xml, []).headers[0].label, 'Désignation');
  const out = up(xml, { headerRow: 1, mapping: { 0: 'intitule', 1: 'constat' }, records: [{ intitule: 'y', constat: '02/12/2026' }] });
  const row = ps(out.xml).rows.get(3);
  assert.match(row.cells.get(1).xml, /<c r="B3" s="4"><v>46358<\/v><\/c>/);
  assert.equal(row.cells.get(2).xml, '<c r="C3" s="3"/>', 'bordure et fond gardés sur la colonne non associée');
  const styles = '<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy;@"/><numFmt numFmtId="165" formatCode="&quot;Lot &quot;0"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/><xf numFmtId="165"/></cellXfs></styleSheet>';
  assert.deepEqual([...dateStyleIds(styles)], ['1', '2']);
  const empty = '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Date</t></is></c></row><row r="2"><c r="A2" s="2"/></row></sheetData></worksheet>';
  const o2 = up(empty, { headerRow: 1, mapping: { 0: 'constat' }, records: [{ constat: '02/12/2026' }], dateStyles: new Set(['2']) });
  assert.match(o2.xml, /<c r="A2" s="2"><v>46358<\/v><\/c>/, 'ligne vide formatée date : numéro de série');
});
