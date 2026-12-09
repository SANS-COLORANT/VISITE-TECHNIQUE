/** The production serializer must accept named ICPE circuits in numbered API slots. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../../intranetVisitPayload.js'), 'utf8')
  .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
  .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
const definition = {
  id: 'icpe', ui: {specialPanels: ['p-regulation'], panels: {'p-regulation': {}}},
  excel: {networks: {starts: [66,76,86,96,106,116], exportOffsets: {nom_reseau: 2}}},
};
const fields = ['Nom réseau', 'T ext °C', 'T dep °C', 'Courbe de chauffe', 'TNC', 'Consigne et programme horaire'];
const groups = Array.from({length: 6}, (_, i) => ({
  id: String(20 + i), nom: 'Réseau n°' + (i + 1),
  criteres: fields.map((nom, j) => ({id: String(100 + i * 10 + j), nom, avisApplicable: false})),
}));
let networks = [], provenances = [];
const db = {async getAllAsync(sql) {
  if (sql.includes('FROM reseaux WHERE')) return networks;
  if (sql.includes('FROM provenances p')) return provenances;
  if (/FROM (champs_visite|controles_visite|compteurs|points_mesure_visite)/.test(sql)) return [];
  throw new Error('Unexpected SQL: ' + sql);
}};
const mocks = {
  obtenirTrame: () => definition,
  candidateStorageCodes: () => [],
  candidateStoredValue: () => null,
  formaterReleves: () => '',
  formaterTemperatureGroupee: (_key, value) => value,
};
const {buildCriteria} = new Function(...Object.keys(mocks), source + '\nreturn {buildCriteria};')(...Object.values(mocks));
const createNetworks = count => Array.from({length: count}, (_, i) => ({
  id: 'network-' + (i + 1), ordre: i + 1,
  nom_reseau: ['Radiateurs', 'Plancher chauffant', 'Batterie CTA'][i] || 'Chauffage bâtiment ' + (i + 1),
  t_ext_c: i === 6 ? '' : String(-2 + i), t_dep_c: String(60 + i),
  courbe_de_chauffe: '1,' + i, tnc: String(19 + i),
  consigne_programme_horaire: '6h–22h\nWeek-end 8h–20h',
}));
const provenance = (id, slot) => ({entite_id: id, details_json: JSON.stringify({remoteCategoryId: '10', remoteSubCategoryId: groups[slot - 1].id})});
async function run(sousCategories = groups, categories = null) {
  const issues = Object.assign([], {freeTextFallbacks: []});
  const before = JSON.stringify(networks);
  const result = await buildCriteria(db, {id: 'visit', trame_id: 'icpe'}, {
    trame: {categories: categories || [{id: '10', nom: 'Régulation', sousCategories}]},
  }, issues);
  assert.equal(JSON.stringify(networks), before, 'serialization must not change saved observations');
  return {issues, result};
}
const value = (out, slot, column = 0) => out.result.find(item =>
  String(item.sousCategorieId) === String(19 + slot) && String(item.critereId) === String(90 + slot * 10 + column))?.commentaire;
function valid(out) { assert.equal(out.issues.length, 0, out.issues.join('\n')); }

(async () => {
  for (const count of [2, 3]) {
    networks = createNetworks(count);
    const out = await run([...groups].reverse());
    valid(out);
    assert.equal(out.result.length, 36, 'use only existing category/subcategory/criterion IDs');
    for (let n = 1; n <= count; n++) {
      assert.equal(value(out, n), networks[n - 1].nom_reseau);
      assert.equal(value(out, n, 2), networks[n - 1].t_dep_c);
      assert.equal(value(out, n, 5), networks[n - 1].consigne_programme_horaire);
    }
    assert.equal(value(out, count + 1), '/');
    assert.equal(out.issues.freeTextFallbacks.length, 0, 'networks belong in official slots');
  }

  // Provenance remains authoritative after a rename, even when it displaces list order.
  networks = createNetworks(3);
  provenances = [provenance(networks[0].id, 3)];
  let out = await run(); valid(out);
  assert.equal(value(out, 3), 'Radiateurs');
  assert.equal(value(out, 1), 'Plancher chauffant');
  assert.equal(value(out, 2), 'Batterie CTA');
  provenances = [];

  // Explicit slot names beat positions; no slot/record may be used twice.
  networks = createNetworks(3);
  networks[0].nom_reseau = 'Réseau 3';
  out = await run(); valid(out);
  assert.equal(value(out, 3), 'Réseau 3');
  assert.equal(value(out, 1), 'Plancher chauffant');
  networks[1].nom_reseau = 'Réseau 3';
  out = await run();
  assert.ok(out.issues.some(issue => /plusieurs noms/.test(issue)));

  networks = createNetworks(3);
  out = await run(groups.filter((_group, index) => index !== 1));
  assert.ok(out.issues.some(issue => /ne peuvent pas être rattachés/.test(issue)), 'missing slot 2 must not silently shift networks');
  assert.equal(value(out, 3), '/', 'leave slot after a gap untouched');
  out = await run([...groups, {...groups[0], id: '99'}]);
  assert.ok(out.issues.some(issue => /plusieurs cases/.test(issue)), 'duplicate slot number is an error');
  networks = [];
  out = await run([...groups, {...groups[0], id: '99'}]); valid(out);
  assert.ok(out.result.every(item => item.commentaire === '/'), 'empty visit does not need network mapping');
  networks = createNetworks(3);
  provenances = [provenance(networks[0].id, 1), provenance(networks[0].id, 2)];
  out = await run();
  assert.ok(out.issues.some(issue => /référence Intranet désigne plusieurs cases/.test(issue)));
  provenances = [provenance(networks[0].id, 1), provenance(networks[1].id, 1)];
  out = await run();
  assert.ok(out.issues.some(issue => /plusieurs réseaux locaux portent/.test(issue)));
  provenances = [];

  // Named groups without numbered slots remain identity based; never infer a permutation.
  out = await run(groups.slice(0, 3).map((group, i) => ({...group, nom: ['Nord','Sud','Est'][i]})));
  assert.ok(out.issues.some(issue => /3 réseau\(x\)/.test(issue)));
  out = await run(groups.slice(0, 3).map((group, i) => ({...group, nom: networks[i].nom_reseau})));
  valid(out);
  assert.equal(value(out, 1), 'Radiateurs');
  networks = createNetworks(1);
  out = await run(groups.slice(0, 2).map(group => ({...group, nom: 'Radiateurs'})));
  assert.ok(out.issues.some(issue => /plusieurs groupes Intranet portent le même nom/.test(issue)));

  networks = createNetworks(8);
  out = await run(); valid(out);
  for (const n of [6, 7, 8]) {
    assert.ok(value(out, 6).includes('Chauffage bâtiment ' + n));
    assert.ok(value(out, 6, 2).includes('Chauffage bâtiment ' + n + ') : ' + (59 + n)));
    assert.ok(value(out, 6, 5).includes('Chauffage bâtiment ' + n + ') : 6h–22h'));
  }
  assert.ok(value(out, 6, 1).includes('Chauffage bâtiment 7) : /'), 'missing value keeps its circuit label');
  assert.equal(value(out, 5), 'Chauffage bâtiment 5', 'no overflow into other slots');
  assert.equal(out.issues.freeTextFallbacks.length, 0);
  out = await run(groups.slice(0, 5));
  assert.ok(out.issues.some(issue => /ne peuvent pas être rattachés/.test(issue)), 'no invented sixth slot or overflow into slot 5');

  networks = [{...createNetworks(8)[7], nom_reseau: 'Réseau 8'}];
  out = await run(); valid(out);
  assert.equal(value(out, 1), '/');
  assert.equal(value(out, 6), 'Réseau 8', 'explicit overflow also uses an empty last official slot');

  // Partial API groups must not silently discard names, settings or ECS observations.
  networks = [{...createNetworks(1)[0], nom_reseau: 'Boucle ECS',
    t_retour_ecs_c: '52,5', t_stockage_ecs_c: '62'}];
  const partial = groups.map(group => ({...group, criteres: group.criteres.slice(1, 3)}));
  out = await run(partial); valid(out);
  assert.ok(value(out, 1, 1).includes('Boucle ECS'));
  assert.ok(value(out, 1, 1).includes('Courbe de chauffe : 1,0'));
  assert.ok(value(out, 1, 1).includes('TNC : 19'));
  assert.ok(value(out, 1, 1).includes('Consigne / programme horaire : 6h–22h\nWeek-end 8h–20h'));
  assert.ok(value(out, 1, 1).includes('Température retour ECS (°C) : 52,5'));
  assert.ok(value(out, 1, 1).includes('Température de stockage ECS (°C) : 62'));
  assert.equal(value(out, 1, 2), 'Réseau 1 (Boucle ECS) : 60');
  out = await run(); valid(out);
  assert.ok(value(out, 1).startsWith('Boucle ECS\n'));
  assert.ok(value(out, 1).includes('Température retour ECS (°C) : 52,5'));
  assert.equal(value(out, 1, 2), '60', 'ordinary column unchanged when name is published separately');
  out = await run(groups.map(group => ({...group, criteres: [...group.criteres,
    {id: '800', nom: 'Température retour ECS (°C)', avisApplicable: false},
    {id: '801', nom: 'Température de stockage ECS (°C)', avisApplicable: false}]})));
  valid(out);
  assert.equal(out.result.find(item => Number(item.sousCategorieId) === 20 && Number(item.critereId) === 800).commentaire, '52,5');
  assert.equal(out.result.find(item => Number(item.sousCategorieId) === 20 && Number(item.critereId) === 801).commentaire, '62');
  assert.equal(value(out, 1), 'Boucle ECS', 'dedicated ECS columns do not duplicate values into network name');

  // Symfony may number the categories instead of the subcategories.
  networks = createNetworks(2);
  out = await run([], groups.map((group, i) => ({id: String(50 + i), nom: 'Réseau ' + (i + 1),
    sousCategories: [{...group, nom: 'Paramètres'}]})));
  valid(out);
  assert.equal(value(out, 1), 'Radiateurs');
  assert.equal(value(out, 2), 'Plancher chauffant');
  out = await run([], [{id: '10', nom: 'Réseau 2', sousCategories: [groups[0]]}]);
  assert.ok(out.issues.some(issue => /se contredisent/.test(issue)));
  console.log('ICPE named networks: 2/3 circuits, provenance, explicit/reordered slots, holes, duplicates, named groups, labelled overflow and complete partial/ECS values OK');
})().catch(error => {console.error(error); process.exitCode = 1;});
