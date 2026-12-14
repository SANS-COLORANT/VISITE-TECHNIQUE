/**
 * Historical remark actions must survive the existing document/wire formats.
 * Executes the production exporters with current-visit fixtures, writes and
 * rereads real XLSX workbooks, and checks PDF HTML / Word XML / Intranet data.
 * No user database, network call, native print engine or remote write is used.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const XLSX = require('xlsx');
const root = path.resolve(__dirname, '../..');
const source = (file) => fs.readFileSync(path.join(root, file), 'utf8');
let checks = 0;
function check(condition, label) {
  assert.ok(condition, label);
  checks += 1;
  console.log(`OK ${checks}: ${label}`);
}
function load(file, dependencies = {}, internals = []) {
  const original = source(file);
  const names = [...original.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map((m) => m[1]);
  for (const match of original.matchAll(/export\s*\{([^}]+)\}/g))
    names.push(...match[1].split(',').map((s) => s.trim()).filter(Boolean));
  const script = original
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies),
    `${script}\nreturn {${[...new Set([...names, ...internals])].join(',')}};`)(...Object.values(dependencies));
}
function segment(file, start, end) {
  const code = source(file), a = code.indexOf(start), b = code.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `${file}: production function boundaries exist`);
  return code.slice(a, b);
}

const originalText = 'Courroie & filtre <usés> : reprendre le réglage.\nContrôle effectué sur CTA 01 — local ventilation.';
const treated = Object.freeze({
  id: 'notice-current', visite_id: 'current', poste: 'Remarque particulière',
  prestation: `Remarque précédente traitée lors de cette visite.\nVisite du 10/01/2026 — CTA 01 / local ventilation.\nRemarque initiale : ${originalText}`,
  origine: 'Reprise historique traitée', reference_type: 'reserve_historique', reference_id: 'source-remark',
  reference_libelle: 'CTA 01 / filtre', controle_key: 'remar_equipement||cta-01||filtre',
  criticite: 0, intranet_etat_avancement: 'Terminé',
  intranet_date_reserve: '2026-12-09', cree_le: '2026-12-09T09:00:00.000Z',
  delai: null, intranet_delai: null, estimatif: null,
});
const unresolved = Object.freeze({
  id: 'reprise-current', visite_id: 'current', poste: 'Entretien P2',
  prestation: 'Réserve non traitée : remettre la poignée en place.',
  origine: 'Reprise historique', reference_type: 'reserve_historique', reference_id: 'other-source',
  reference_libelle: 'CTA 02 / porte', criticite: 2, intranet_etat_avancement: 'En cours',
  intranet_date_reserve: '2026-01-10', cree_le: '2026-12-09T09:01:00.000Z',
  delai: 3, intranet_delai: '2027-01-10', estimatif: '150',
});

async function main() {
  const policy = load('previousRemarkPolicy.js');
  const aliases = load('intranetStorageAliases.js');
  const presentation = load('remarkPresentation.js', aliases);
  const excel = load('excelExport.js', { XLSX, ...policy, ...presentation }, ['normaliserRemarquesPourExport', 'remplirTable']);
  const data = load('data.js');
  const registry = load('trameRegistry.js', {
    ...aliases, ...data,
    ...load('remarTrame.js', load('templateExcelRemar.js')),
    ...load('reseauChaleurTrame.js', { TRAME_DATA: data.TRAME_DATA, TEMPLATE_RESEAU_CHALEUR_BASE64: 'unused' }),
    TEMPLATE_EXCEL_BASE64: 'unused',
    ...load('vmcTrame.js', { XLSX }), ...load('preAllumageTrame.js', { XLSX }),
    ...load('trameValidation.js'),
  });
  const standard = new Function(
    segment('reportBuilder.js', 'function esc(', 'function court(') +
    segment('reportBuilder.js', 'function dateFr(', 'function valeurChamp(') +
    segment('reportBuilder.js', 'function reservesHtml(', 'function notesHtml(') +
    '\nreturn {reservesHtml,esc};')();
  const word = load('wordDocxExporter.js', load('reportRowVisibility.js'), ['siteDocumentXml', 'esc']);
  const premium = await import(pathToFileURL(path.join(root, 'reportPremium/premiumTemplate.js')).href);
  const rows = Object.freeze([treated, unresolved]);
  const original = JSON.stringify(rows);

  for (const trameId of ['pre_allumage', 'vmc', 'remar_v1']) {
    const trame = registry.obtenirTrame(trameId);
    const normalized = excel.normaliserRemarquesPourExport(rows, trameId);
    const config = trame.excel.tables.remarques;
    const workbook = XLSX.read(trame.excel.templateBase64, { type: 'base64' });
    excel.remplirTable(workbook.Sheets[config.sheet], normalized, config);
    const reread = XLSX.read(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });
    const sheet = reread.Sheets[config.sheet], first = config.startRow;
    const cell = (column, offset = 0) => sheet[`${column}${first + offset}`]?.v;
    check(cell('A') === 'Remarque particulière' && cell('B') === treated.prestation.slice(0, -1) && cell('E') === 'Terminé',
      `${trameId}: actual XLSX keeps the treatment label and complete text, removing only the terminal display period`);
    check(cell('C') === '09/12/2026' && !cell('D') && !cell('F'),
      `${trameId}: dedicated reserve date survives XLSX without an invented deadline or estimate`);
    check(cell('A', 1) === (trameId === 'vmc' ? unresolved.reference_libelle : unresolved.poste) &&
      cell('B', 1) === unresolved.prestation.slice(0, -1) && cell('E', 1) === 'En cours',
      `${trameId}: unresolved remark retains its text and progress with no terminal display period`);

    const report = {
      visite: { id: 'current', nom_site: 'Site de contrôle', nom_local: 'Local ventilation', date_visite: '2026-12-09' },
      trame, sections: [], remarques: rows, materiel: [], photos: [], note: '',
    };
    const html = standard.reservesHtml(report, { remarques: true });
    check(html.includes('REMARQUES PARTICULIÈRES') && html.includes('Remarque particulière') &&
      html.includes(standard.esc(treated.prestation)) && html.includes('09/12/2026'),
      `${trameId}: standard PDF/Word HTML preserves the explicit treatment and equipment scope`);
    const xml = word.siteDocumentXml(report, { remarques: true, photos: false }, new Map());
    check(xml.includes('REMARQUES PARTICULIÈRES') && xml.includes(word.esc(treated.prestation)) &&
      xml.includes(word.esc(unresolved.prestation)),
      `${trameId}: Word XML preserves both current remarks, accents and escaped punctuation`);
    const premiumReport = { ...report, remarques: [treated] };
    const plan = premium.planifierVisite(premiumReport);
    const premiumHtml = premium.construireHtmlCorps({ datas: [premiumReport], config: { remarques: true } }).portrait;
    check(plan.remarques.length === 1 && plan.parPoste[0].poste === 'Remarque particulière' &&
      plan.nonSatisfaisants.length === 0 && Object.values(plan.comptes).every((count) => count === 0) &&
      premiumHtml.includes('Remarque précédente traitée lors de cette visite.') &&
      premiumHtml.includes('CTA 01 / local ventilation.') && premiumHtml.includes('Courroie &amp; filtre &lt;usés&gt;'),
      `${trameId}: premium PDF retains the treated notice without creating an adverse control`);
  }

  // The protected nature of a treatment notice must not change ordinary VMC
  // or other trames' display rules, including a hand-written identical title.
  const ordinary = { ...unresolved, poste: 'Remarque particulière', origine: 'Manuelle' };
  check(excel.normaliserRemarquesPourExport([ordinary], 'vmc')[0].poste === ordinary.reference_libelle &&
    excel.normaliserRemarquesPourExport([unresolved], 'icpe_v1')[0].poste === unresolved.poste,
    'VMC special handling is restricted to the explicit historical treatment, preserving older types');

  const intranet = load('intranetVisitPayload.js', {}, ['buildRemarks', 'freeTextAsVisitNotes']);
  const onlyCurrentVisit = (currentRows) => ({
    getAllAsync: async (sql, params) => {
      assert.match(sql, /FROM remarques WHERE visite_id=\?/);
      assert.deepEqual(params, ['current']);
      return currentRows;
    },
  });
  const issues = [];
  issues.freeTextFallbacks = [];
  const wire = await intranet.buildRemarks(onlyCurrentVisit(rows), 'current', issues);
  check(issues.length === 0 && issues.freeTextFallbacks.length === 0 &&
    wire[0].poste === 'Remarque particulière' && wire[0].prestation === treated.prestation &&
    wire[0].etatAvancement === 'Terminé' && wire[0].dateReserve === '2026-12-09' &&
    wire[0].delai === null && wire[0].estimatif === null,
    'Intranet serializes the treated notice in the existing contract with closed status and complete text');
  check(wire[1].prestation === unresolved.prestation && wire[1].etatAvancement === 'En cours' &&
    wire[1].dateReserve === '2026-01-10' && wire[1].delai === '2027-01-10',
    'Intranet retains unresolved remark progress, original business date and deadline');

  const longText = `${treated.prestation}\n${'Complément conservé intégralement : réparation contrôlée 🔧. '.repeat(30)}`.trimEnd();
  const longIssues = [];
  longIssues.freeTextFallbacks = [];
  const longWire = await intranet.buildRemarks(onlyCurrentVisit([{ ...treated, prestation: longText }]), 'current', longIssues);
  const fallback = longIssues.freeTextFallbacks.flatMap(({ path: label, value }) => intranet.freeTextAsVisitNotes(value, label));
  const completeText = fallback.map((note) => note.contenu.slice(note.contenu.indexOf('\n') + 1)).join('');
  check(longIssues.length === 0 && longWire[0].prestation.length <= 765 &&
    longWire[0].etatAvancement === 'Terminé' && fallback.every((note) => note.contenu.length <= 1000) &&
    completeText === longText,
    'A long treated remark remains closed and all original text survives the existing ordered Intranet notes');
  check(JSON.stringify(rows) === original,
    'Excel, PDF, Word and Intranet projections never mutate the source/current remark fixtures');
  console.log(`Historical remark export regressions: ${checks} checks passed.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
