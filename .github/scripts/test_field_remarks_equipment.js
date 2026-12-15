/** Retours terrain : remarques contextualisées et actionnables, familles distinctes.
 * Exécute les DAO sur le schéma SQLite complet et les projections de production.
 * Aucun fichier utilisateur, service distant ou moteur Android n'est utilisé.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { DatabaseSync } = require('node:sqlite');
const XLSX = require('xlsx');
const root = path.resolve(__dirname, '../..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const imported = name => import(pathToFileURL(path.join(root, name)).href);
let checks = 0;
const check = (condition, name) => { assert.ok(condition, name); checks++; };
function load(name, deps = {}, extra = []) {
  const raw = source(name);
  const names = [...raw.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map(m => m[1]);
  const code = raw.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(deps), `${code}\nreturn {${[...new Set([...names, ...extra])].join(',')}}`)(...Object.values(deps));
}
function segment(file, start, end) {
  const code = source(file), a = code.indexOf(start), b = code.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `${file} production boundaries`);
  return code.slice(a, b).replace(/^export /, '');
}

async function main() {
  const presentation = await imported('remarkPresentation.js');
  const labels = await imported('remarkLabelsDb.js');
  const grouping = await imported('equipmentGrouping.js');
  const registry = await imported('trameRegistry.js');
  const aliases = await imported('intranetStorageAliases.js');
  const severity = await imported('reserveSeverity.js');
  const policy = await imported('previousRemarkPolicy.js');
  const guides = await imported('remarControlPresets.js');
  const vmc = await imported('vmcTrame.js');
  const pre = await imported('preAllumageTrame.js');
  const { migrateDatabase } = await imported('database/migrate.js');
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
  };
  db.withExclusiveTransactionAsync = fn => db.withTransactionAsync(() => fn(db));
  try {
    await migrateDatabase(db);
    sqlite.exec(`PRAGMA foreign_keys=ON;
      INSERT INTO clients(id,nom) VALUES('c','Client témoin');
      INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site témoin');
      INSERT INTO installations(id,site_id,type_code,nom) VALUES('i','s','chaufferie','Chaufferie'),('other','s','local','Autre local');
      INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut) VALUES
        ('icpe','s','i','icpe_v1','2026-12-14','en_cours'),
        ('remar','s','i','remar_v1','2026-12-14','en_cours'),
        ('vmc','s','i','vmc','2026-12-14','en_cours'),
        ('pre','s','i','pre_allumage','2026-12-14','en_cours');`);
    let id = 0;
    const remarks = load('remarkDb.js', {
      openAppDatabase: async () => db, createId: () => `remark-${++id}`,
      supprimerPhotosEntiteComplete: async () => {}, ...registry, ...labels, ...severity,
    });
    const dynamic = load('remarDynamicDb.js', {
      getDb: async () => db, createId: () => `equipment-${++id}`, ...registry, ...grouping,
    });

    const raw = Object.freeze({ prestation: 'Mesurer à 1.5 bar. Vérifier le pH 7,5.', poste: 'Entretien P2' });
    const shown = presentation.remarquePourExport(raw);
    check(shown.prestation === 'Mesurer à 1.5 bar. Vérifier le pH 7,5', 'only the final period is removed; decimal and internal sentence remain');
    check(raw.prestation.endsWith('7,5.'), 'source text is untouched');
    check(presentation.texteRemarqueSansPointFinal('A.\nB...  ') === 'A.\nB', 'line breaks and previous sentences are retained');
    check(presentation.texteRemarqueSansPointFinal('Valeur 3.14') === 'Valeur 3.14', 'a decimal value is never truncated');

    const heatingKey = 'conf-chauffage.conduits_de_fum_es||Type';
    const label = 'Conformité chauffage · Conduits de fumées · Type';
    check(presentation.libelleControleRemarque(heatingKey, registry.obtenirTrame('icpe_v1')) === label,
      'the real heating section is present before an ambiguous Type control');
    const rId = await remarks.upsertRemarquePrescription('icpe', heatingKey,
      { poste: 'Travaux de conformité', prestation: 'Remplacer le conduit. Vérifier la référence 1.5.' }, 'Motif choisi');
    const stored = await db.getFirstAsync('SELECT * FROM remarques WHERE id=?', [rId]);
    check(stored.reference_libelle === label, 'new remarks store the full control context');
    await db.runAsync('UPDATE remarques SET reference_libelle=? WHERE id=?', ['Type', rId]);
    const legacy = (await remarks.listerRemarquesVisite('icpe')).find(r => r.id === rId);
    check(legacy.reference_libelle === label, 'old generic labels are repaired in the display projection');
    check((await db.getFirstAsync('SELECT reference_libelle FROM remarques WHERE id=?', [rId])).reference_libelle === 'Type',
      'reading an older visit does not rewrite it');
    const freeText = 'Contrôle réalisé par Martin. Ajuster à 1,5 bar après essai.';
    await remarks.modifierRemarqueVisite(rId, { prestation: freeText });
    await remarks.rattacherRemarqueVisite(rId, { type: 'controle', id: heatingKey, libelle: 'Conduit chaudière 2 · Contrôle spécifique', onglet: 'p-conf-chauffage' });
    const personalized = (await remarks.listerRemarquesVisite('icpe')).find(r => r.id === rId);
    check(personalized.prestation === freeText && personalized.reference_libelle === 'Conduit chaudière 2 · Contrôle spécifique',
      'custom free text and custom context remain exact');

    const vaseField = guides.enrichirControleRemar({ cle: "Vase d'expansion", type: 'controle', presets: {} }, 'p-conf-chauffage');
    const vaseAbsent = presentation.presetsAvecActions(vaseField.presets, vaseField.cle)['N.S'].find(p => p.label === 'Absent');
    check(vaseAbsent.commentaire === "Ajouter un vase d'expansion" && vaseAbsent.reserve === vaseAbsent.commentaire,
      'selecting the absence of an expansion vessel proposes the requested action');
    check(presentation.actionPourPreset({ commentaire: "Absence de vase d'expansion." }) === "Ajouter un vase d'expansion",
      'the known absence preset is an action, without rewriting arbitrary user text');
    const officialRemar = registry.obtenirTrame('remar_v1');
    const controlSets = [
      ...Object.entries(officialRemar.ui.panels).flatMap(([panel, sections]) => Object.values(sections).flat().filter(f => f.type === 'controle').map(f => guides.enrichirControleRemar(f, panel))),
      ...Object.values(vmc.VMC_PANELS).flatMap(sections => Object.values(sections).flat()).filter(f => f.type === 'controle'),
      ...Object.values(pre.PREALLUMAGE_PANELS).flatMap(sections => Object.values(sections).flat()).filter(f => f.type === 'controle'),
    ];
    const countBefore = checks;
    for (const field of controlSets) {
      const sourcePresets = JSON.stringify(field.presets);
      const prepared = presentation.presetsAvecActions(field.presets, field.cle);
      for (const option of prepared['N.S']) {
        check(option.commentaire === option.reserve && !option.reserve.endsWith('.'), 'each new NS selection uses its corrective action');
        check(/^(?:[\p{L}’'-]+(?:er|ir|re)|Faire|Mettre|Préciser|Fournir)\b/u.test(option.reserve), `NS action starts with a verb: ${option.reserve}`);
      }
      check(JSON.stringify(field.presets) === sourcePresets, 'built-in trame definitions are never rewritten');
    }
    console.log(`Presets: ${checks - countBefore} assertions across ${controlSets.length} controls`);
    const { PRESCRIPTIONS } = await imported('data.js');
    const { fusionnerPrescriptions } = await imported('reserveExtensions.js');
    const { defaultPointPresets } = await imported('tramePointPresets.js');
    let prescriptions = 0;
    for (const [control, options] of Object.entries(fusionnerPrescriptions(PRESCRIPTIONS))) {
      for (const option of options) {
        check(/^(?:[\p{L}’'-]+(?:er|ir|re)|Faire|Mettre|Préciser|Fournir)\b/u.test(presentation.actionPourPreset(option, control)),
          `ICPE/RCU prescription starts with an action: ${control} / ${option.critere}`);
        prescriptions++;
      }
    }
    check(defaultPointPresets('Pompe')['N.S'][0].reserve === "Préciser l'action corrective pour Pompe",
      'a newly defined control asks for an action without inventing a fault');
    console.log(`Prescriptions: ${prescriptions} ICPE/RCU actions checked`);

    const extraction = { categorie: 'Équipement', designation: 'Extracteur parking 1' };
    const froid = { categorie: 'Équipement', designation: 'Groupe froid toiture' };
    check(grouping.groupeEquipementTerrain(extraction) === 'Extracteurs' && grouping.groupeEquipementTerrain(froid) === 'Groupes froids',
      'generic imported material splits extraction and cooling into distinct screen groups');
    check(grouping.groupeEquipementTerrain({ ...extraction, categorie: 'Extracteurs / groupes froids' }) === 'Extracteurs' &&
      grouping.groupeEquipementTerrain({ ...froid, categorie: 'Extracteurs / groupes froids' }) === 'Groupes froids',
      'legacy mixed categories are separated using explicit designations, without modifying stored types');
    check(grouping.familleEquipementTerrain({ categorie: 'Ventilateur', designation: 'Ventilateur du groupe froid' }) === null,
      'a component mentioning another asset does not become that asset');
    const fan = await dynamic.creerRemarEquipement('remar', 'vmc', 'Extracteur parking 1');
    const chiller = await dynamic.creerRemarEquipement('remar', 'froid', 'Groupe froid toiture');
    const fanRows = await dynamic.listerRemarEquipements('remar', 'vmc');
    const coldRows = await dynamic.listerRemarEquipements('remar', 'froid');
    check(fanRows.length === 1 && fanRows[0].id === fan && coldRows.length === 1 && coldRows[0].id === chiller && fan !== chiller,
      'real SQLite keeps independent family lists and physical IDs');
    const dynamicKey = `remar||equipement||${fan}||p-remar-vmc||caisson||Fonctionnement`;
    const fanRemark = await remarks.upsertRemarquePrescription('remar', dynamicKey,
      { poste: 'Entretien P2', prestation: 'Remettre le moteur en service.' });
    check((await db.getFirstAsync('SELECT reference_libelle FROM remarques WHERE id=?', [fanRemark])).reference_libelle === 'Extracteur parking 1 · Fonctionnement',
      'the precise equipment name precedes its remark');
    const filter = await dynamic.creerRemarItem('remar', { typeCode: 'filtre_cta', nom: 'Filtre F7', parentEquipementId: fan });
    const filterKey = `remar||item||${filter}||p-remar-filtres||filtre_cta||Etat du filtre`;
    check(await labels.resoudreLibelleElementControle(db, 'remar', filterKey, officialRemar) === 'Extracteur parking 1 · Filtre F7 · Etat du filtre',
      'child filter remarks include their exact parent and child name');

    // Test the actual report-loading function against real rows, then each
    // serializer consumes that shared projection (classic, Word and premium).
    await db.runAsync('UPDATE remarques SET reference_libelle=? WHERE id=?', ['Type', rId]);
    const deps = {
      getDb: async () => db, ...registry, ...aliases, ...labels, ...presentation,
      ...(await imported('reportFidelity.js')), ...(await imported('releveMultiligne.js')),
      ...(await imported('ecsApplicability.js')), ...(await imported('visitTime.js')),
      ...(await imported('visitMeasurements.js')),
      ...(await imported('visitTrameContext.js')),
      ...(await imported('networkProgramming.js')),
      PA_REPORT_ORDER: [], REPORT_SECTION_META: {}, readNetworkProgrammingForVisit: async () => new Map(),
      chargerPreAllumageModulaire: async () => null, listerAliasesPreAllumage: async () => ({}),
      lireContextePhotosRemar: async () => null,
      construireRemarDynamiquePourRapport: async () => ({ replacements: new Map(), details: [], hasDynamic: false }),
      remarDynamicOwnsMapping: () => false, titreLocalDepuisChamps: () => '', typeLocalDepuisChamps: () => '',
      titreSectionRapport: (id, name) => name || id, court: v => String(v ?? ''),
    };
    const reportLoader = new Function(...Object.keys(deps),
      segment('reportBuilder.js', 'export async function chargerDonneesVisiteRapport', 'function libelleReserveCourt') + '\nreturn chargerDonneesVisiteRapport;')(...Object.values(deps));
    const report = await reportLoader('icpe');
    const expected = `${label} — Contrôle réalisé par Martin. Ajuster à 1,5 bar après essai`;
    check(report.remarques.find(r => r.id === rId).prestation === expected, 'production report data includes heating context and retains all custom wording except the final display period');
    const standard = new Function(
      segment('reportBuilder.js', 'function esc(', 'function court(') +
      segment('reportBuilder.js', 'function dateFr(', 'function valeurChamp(') +
      segment('reportBuilder.js', 'function reservesHtml(', 'function notesHtml(') + '\nreturn {reservesHtml,esc};')();
    check(standard.reservesHtml(report, { remarques: true }).includes(standard.esc(expected)), 'classic PDF/Word HTML carries the complete remark');
    const word = load('wordDocxExporter.js', await imported('reportRowVisibility.js'), ['siteDocumentXml', 'esc']);
    check(word.siteDocumentXml(report, { remarques: true, photos: false }, new Map()).includes(word.esc(expected)), 'DOCX XML carries the same remark');
    const premium = await imported('reportPremium/premiumTemplate.js');
    check(premium.construireHtmlCorps({ datas: [report], config: { remarques: true, photos: false } }).portrait.includes('Conformité chauffage · Conduits de fumées · Type'),
      'premium PDF keeps the heating section context');
    const excel = load('excelExport.js', { XLSX, ...policy, ...presentation }, ['normaliserRemarquesPourExport', 'remplirTable']);
    const table = registry.obtenirTrame('icpe_v1').excel.tables.remarques;
    const workbook = XLSX.read(registry.obtenirTrame('icpe_v1').excel.templateBase64, { type: 'base64' });
    const normalized = excel.normaliserRemarquesPourExport(report.remarques, 'icpe_v1');
    excel.remplirTable(workbook.Sheets[table.sheet], normalized, table);
    const reloaded = XLSX.read(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });
    check(reloaded.Sheets[table.sheet][`B${table.startRow}`].v === expected, 'real XLSX write/read keeps exact display text, with no duplicate context');
    check((await db.getFirstAsync('SELECT prestation FROM remarques WHERE id=?', [rId])).prestation === freeText,
      'all exports leave the exact original wording in SQLite');
    check(sqlite.prepare('PRAGMA foreign_key_check').all().length === 0, 'schema integrity preserved');
    console.log(`PASS ${checks} field remarks, actions, equipment families and export assertions`);
  } finally { sqlite.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
