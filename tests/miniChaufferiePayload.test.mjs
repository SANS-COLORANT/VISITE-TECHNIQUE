/**
 * Real migrated SQLite + real registry + authored serializer. The published
 * template fixture contains synthetic IDs and generic labels only. No user
 * backup, credentials, native files, transport, or server is touched. Photo
 * queuing writes only to this test's isolated in-memory outbox.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';
import { obtenirTrame } from '../trameRegistry.js';
import * as aliases from '../intranetStorageAliases.js';
import * as mini from '../miniChaufferieIntranet.js';
import * as readings from '../releveMultiligne.js';
import * as remarContract from '../remarSymfonyCompleteContract.js';

const schema = JSON.parse(readFileSync(new URL('./fixtures/miniChaufferieRemote.json', import.meta.url), 'utf8'));
const GENERAL = 'INFORMATION GÉNÉRALE CHAUFFERIE';
const LOCAL = 'CONFORMITÉ LOCAL MINI CHAUFFERIE';
const HEATING = 'CONFORMITÉ CHAUFFAGE & ECS';
const MEASURES = 'COMPTEUR & TEMPÉRATURE';
const UUID = '11111111-1111-4111-8111-111111111111';
const ENERGY = 'Index compteur énergie (MWh)';
const GAS = 'Index compteur(s) gaz(m³)/Cuve fioul (litres ou %)';
const ECS = 'Index compteur alimentation EF ECS (m³)';
const TOPUP = 'Index compteur d’appoint eau chauffage (m³)';
const allBranches = remote => remote.categories.flatMap(category => category.sousCategories.flatMap(section =>
  section.criteres.map(criterion => ({ category, section, criterion }))));
const branchKey = row => `${row.categorieId}:${row.sousCategorieId}:${row.critereId}`;
const sourceKey = row => `${row.section_code}||${row.cle}`;
const labelKey = label => String(label).trim().replace(/\s+/g, ' ');
const local = (panelId, section, cle) => ({ section_code: aliases.canonicalSectionCode(panelId, section), cle });
const noteText = result => result.payload.visites[0].notes.map(row => row.contenu).join('\n');

function authoredModule(file, deps) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map(match => match[1]);
  const code = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(deps), `${code}\nreturn {${names.join(',')}};`)(...Object.values(deps));
}
function loadPayload() {
  return authoredModule('intranetVisitPayload.js', {
    obtenirTrame, ...mini, ...readings, ...remarContract,
    candidateStorageCodes: aliases.candidateSectionCodes,
    candidateStoredValue: aliases.resolveAliasValue,
    getDb: () => assert.fail('The serializer must use the explicitly supplied test database'),
    construireRemarDynamiquePourRapport: () => assert.fail('MINI must not use a REMAR projection'),
    remarDynamicOwnsMapping: () => false,
  });
}
const payload = loadPayload();

async function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  const db = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async withTransactionAsync(fn) {
      sqlite.exec('BEGIN');
      try { const result = await fn(); sqlite.exec('COMMIT'); return result; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  await migrateDatabase(db);
  sqlite.exec(`INSERT INTO clients(id,nom) VALUES('client-fixture','Client synthétique');
    INSERT INTO sites(id,client_id,nom_site) VALUES('site-fixture','client-fixture','Site synthétique');
    INSERT INTO installations(id,site_id,type_code,nom) VALUES('local-fixture','site-fixture','chaufferie','Local synthétique');
    INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut,
      api_remote_client_id,api_remote_local_id,api_remote_trame_id,api_source_remote_visit_id)
    VALUES('visit-fixture','site-fixture','local-fixture','icpe_v1','2026-01-02','terminee','901','951','9000','981');`);
  const remote = structuredClone(schema);
  function reference(trame = remote) {
    sqlite.prepare(`INSERT OR REPLACE INTO provenances(id,entite_type,entite_id,origine,details_json)
      VALUES('source-fixture','visite','visit-fixture','api_symfony',?)`).run(JSON.stringify({
      sourceType: 'upload_binding', trame, site: { id: 941 }, local: { id: 951 },
      derniereVisite: { id: 981 }, materiels: [],
    }));
  }
  reference();
  function field(row, value) {
    sqlite.prepare('INSERT OR REPLACE INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)')
      .run('visit-fixture', row.section_code ?? row.sectionCode, row.cle, value);
  }
  function control(row, avis, commentaire) {
    sqlite.prepare('INSERT OR REPLACE INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,?,?,?,?)')
      .run('visit-fixture', row.section_code ?? row.sectionCode, row.cle, avis, commentaire);
  }
  function meter(id, label, valeur, unite, destination) {
    sqlite.prepare('INSERT INTO compteurs(id,visite_id,label,valeur,unite,destination) VALUES(?,?,?,?,?,?)')
      .run(id, 'visit-fixture', label, valeur, unite, destination);
  }
  async function build() {
    const changes = sqlite.prepare('SELECT total_changes() n').get().n;
    try { return await payload.buildIntranetVisitPayload('visit-fixture', UUID, { db }); }
    finally {
      assert.equal(sqlite.prepare('SELECT total_changes() n').get().n, changes,
        'Serializing or rejecting a payload must not write, invent meters, or rewrite observations');
    }
  }
  return { sqlite, db, remote, reference, field, control, meter, build, close: () => sqlite.close() };
}

function wireRow(result, categoryName, sectionName, criterionName, remote = schema) {
  const branch = allBranches(remote).find(({ category, section, criterion }) =>
    labelKey(category.nom) === labelKey(categoryName) && labelKey(section.nom) === labelKey(sectionName)
      && labelKey(criterion.nom) === labelKey(criterionName));
  assert.ok(branch, `Fixture branch ${categoryName} / ${sectionName} / ${criterionName}`);
  const key = `${branch.category.id}:${branch.section.id}:${branch.criterion.id}`;
  const rows = result.payload.visites[0].criteres.filter(row => branchKey(row) === key);
  assert.equal(rows.length, 1, `Exactly one outgoing criterion for ${key}`);
  return rows[0];
}

test('MINI payload: all 113 frozen IDs are emitted once, empty answers remain local, no meter is invented', async () => {
  const f = await fixture();
  try {
    assert.equal(obtenirTrame('icpe_v1').excel.networks.starts.length, 6, 'The actual ICPE registry is exercised');
    const result = await f.build(), wire = result.payload.visites[0], branches = allBranches(schema);
    assert.equal(result.remoteClientId, '901');
    assert.equal(wire.localId, 951); assert.equal(wire.trameId, 9000); assert.equal(wire.derniereVisiteIdSource, 981);
    assert.equal(wire.date, '2026-01-02'); assert.equal(wire.statut, 'Terminé');
    assert.equal(result.summary.criteria, 113); assert.equal(wire.criteres.length, 113);
    assert.deepEqual(wire.criteres.map(branchKey), branches.map(row => `${row.category.id}:${row.section.id}:${row.criterion.id}`));
    assert.equal(new Set(wire.criteres.map(branchKey)).size, 113);
    branches.forEach(({ criterion }, index) => {
      assert.equal(wire.criteres[index].avis, criterion.avisApplicable ? 'S.O' : null);
      assert.equal(wire.criteres[index].commentaire, '/');
    });
    assert.deepEqual(JSON.parse(result.serialized), result.payload);
    for (const table of ['champs_visite', 'controles_visite', 'compteurs', 'api_visit_outbox'])
      assert.equal(f.sqlite.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n, 0, table);
  } finally { f.close(); }
});

test('MINI payload: the 21 additional fields, homonymous controls and both cutoffs keep their exact sources', async () => {
  const f = await fixture();
  try {
    const expected = [];
    for (const [index, field] of mini.MINI_CHAUFFERIE_EXTRA_FIELDS.entries()) {
      const value = `Texte MINI ${index}`, comment = `Observation MINI ${index}`;
      const avis = ['S', 'N.S', 'N.R', 'S.O', 'N.V'][index % 5];
      if (field.type === 'champ') f.field(field, value);
      else f.control(field, avis, comment);
      if (field.temperature) f.field(field, '0');
      const category = field.section === 'Informations du site' ? GENERAL
        : field.section === 'Conformité incendie' ? LOCAL
          : ['Compteur', 'Température chaufferie'].includes(field.section) ? MEASURES : HEATING;
      expected.push({ field, category, value, comment, avis });
    }
    f.control(local('p-conf-chauffage', 'Conduits de fumées', 'Type'), 'N.V', 'Fumées : contrôle distinct');
    f.control(local('p-conf-energie', 'Coupure extérieure combustible', 'Coffret'), 'N.S', 'Coffret gaz à reprendre');
    f.control(local('p-conf-energie', 'Coupure extérieure électrique', 'Coffret'), 'S', 'Coffret électrique conforme');
    f.field(local('p-infos', 'Description des principaux équipements', 'Production primaire'), 'Production chauffage synthétique');
    const result = await f.build();
    for (const { field, category, value, comment, avis } of expected) {
      const row = wireRow(result, category, field.section, field.cle);
      assert.equal(row.avis, field.type === 'champ' ? null : avis);
      assert.equal(row.commentaire, field.type === 'champ' ? value : field.temperature ? `0\n${comment}` : comment);
    }
    assert.equal(wireRow(result, HEATING, 'Conduits de fumées', 'Type').commentaire, 'Fumées : contrôle distinct');
    assert.deepEqual([wireRow(result, LOCAL, 'Coupure gaz extérieur', 'Coffret').avis,
      wireRow(result, LOCAL, 'Coupure gaz extérieur', 'Coffret').commentaire], ['N.S', 'Coffret gaz à reprendre']);
    assert.deepEqual([wireRow(result, LOCAL, 'Coupure extérieure électrique', 'Coffret').avis,
      wireRow(result, LOCAL, 'Coupure extérieure électrique', 'Coffret').commentaire], ['S', 'Coffret électrique conforme']);
    assert.equal(wireRow(result, GENERAL, 'Informations du site', 'Production chauffage').commentaire, 'Production chauffage synthétique');
  } finally { f.close(); }
});

test('MINI payload: composite preserves unsplit legacy text and zero counts; explicit clearing keeps old data in notes', async () => {
  const f = await fixture();
  try {
    f.field(local('p-infos', 'Informations générales', 'Nbr de bât / lgt'), 'Atelier / surface non renseignée');
    f.field(local('p-infos', 'Informations générales', 'Nombre de bâtiments'), '2');
    f.field(local('p-infos', 'Informations générales', 'Nombre de logements'), '0');
    const first = await f.build();
    assert.equal(wireRow(first, GENERAL, 'Informations du site', 'Nb bâtiment, nb logement & surface').commentaire,
      'Bâtiments / logements (saisie ICPE) : Atelier / surface non renseignée\nNombre de bâtiments : 2\nNombre de logements : 0');
    assert.ok(!noteText(first).includes('Atelier / surface non renseignée'), 'Covered legacy values are not redundantly sent as notes');
    f.field(local('p-mini-chaufferie', 'Informations du site', 'Nb bâtiment, nb logement & surface'), '');
    const cleared = await f.build();
    assert.equal(wireRow(cleared, GENERAL, 'Informations du site', 'Nb bâtiment, nb logement & surface').commentaire, '/');
    assert.ok(noteText(cleared).includes('Atelier / surface non renseignée'));
    assert.ok(noteText(cleared).includes('Nombre de logements : 0'));
  } finally { f.close(); }
});

test('MINI payload: current meters, opinions and observations stay independent; kWh converts exactly and oil never becomes gas', async () => {
  const f = await fixture();
  try {
    f.control(local('p-mini-chaufferie', 'Compteur', "Compteur d'énergie (MWh)"), 'N.S', 'Afficheur énergie à vérifier');
    f.control(local('p-mini-chaufferie', 'Compteur', 'Compteur ECS (m³)'), 'N.R', 'Lecture ECS à confirmer');
    f.control(local('p-mini-chaufferie', 'Compteur', 'Compteur appoint (m³)'), 'S', 'Observation appoint');
    f.meter('energy', 'Énergie renommée', '12345,678', 'kWh', ENERGY);
    f.meter('gas', 'Gaz renommé', '41,25', 'm³', GAS);
    f.meter('oil', 'Cuve fioul', '725', 'L', GAS);
    f.meter('oil-volume', 'Cuve fioul en volume', '1,25', 'm³', GAS);
    f.meter('ecs', 'ECS renommé', '0', 'm³', ECS);
    f.meter('unsupported-unit', 'Énergie GJ', '31', 'GJ', ENERGY);
    f.meter('unassigned', 'Compteur libre', '42', 'm³', 'supplementaire');
    f.field(local('p-releves', 'Relevés des compteurs et manomètres', ENERGY), '999');
    f.field(local('p-releves', 'Relevés des compteurs et manomètres', TOPUP), '52');
    const result = await f.build(), notes = noteText(result);
    const energy = wireRow(result, MEASURES, 'Compteur', "Compteur d'énergie (MWh)");
    assert.equal(energy.avis, 'N.S'); assert.equal(energy.commentaire, '12,345678\nAfficheur énergie à vérifier');
    const gas = wireRow(result, MEASURES, 'Compteur', 'Compteur Gaz (m³)');
    assert.equal(gas.avis, null); assert.equal(gas.commentaire, '41,25');
    assert.equal(wireRow(result, MEASURES, 'Compteur', 'Compteur ECS (m³)').commentaire, '0\nLecture ECS à confirmer');
    assert.equal(wireRow(result, MEASURES, 'Compteur', 'Compteur appoint (m³)').commentaire, 'Observation appoint');
    assert.match(notes, /Cuve fioul\nIndex : 725\nUnité : L/);
    assert.match(notes, /Cuve fioul en volume\nIndex : 1,25\nUnité : m³/);
    assert.match(notes, /Énergie GJ\nIndex : 31\nUnité : GJ/);
    assert.match(notes, /Compteur libre\nIndex : 42\nUnité : m³/);
    assert.ok(notes.includes(`${ENERGY} : 999`)); assert.ok(notes.includes(`${TOPUP} : 52`));
    assert.equal(f.sqlite.prepare('SELECT valeur,unite FROM compteurs WHERE id=?').get('energy').valeur, '12345,678');
    assert.equal(f.sqlite.prepare('SELECT valeur,unite FROM compteurs WHERE id=?').get('energy').unite, 'kWh');
    f.sqlite.prepare('DELETE FROM compteurs WHERE id=?').run('gas');
    assert.equal(wireRow(await f.build(), MEASURES, 'Compteur', 'Compteur Gaz (m³)').commentaire, '/',
      'An oil-only installation has no invented gas reading');
  } finally { f.close(); }
});

test('MINI payload: outdoor zero and heating values retain opinions; clearing never revives a numeric comment', async () => {
  const f = await fixture();
  try {
    const outdoor = local('p-mini-chaufferie', 'Température chaufferie', 'Extérieur (°C)');
    const flow = local('p-releves', 'Températures et pH', 'CHAUFFAGE: T° départ (°C)');
    const back = local('p-releves', 'Températures et pH', 'CHAUFFAGE: T° retour (°C)');
    f.field(outdoor, '0'); f.control(outdoor, 'N.V', 'Sonde extérieure à contrôler');
    f.field(flow, '62.35'); f.control(flow, 'S', 'Après stabilisation');
    f.field(back, ''); f.control(back, 'N.R', '42 °C');
    const result = await f.build();
    assert.deepEqual([wireRow(result, MEASURES, 'Température chaufferie', 'Extérieur (°C)').avis,
      wireRow(result, MEASURES, 'Température chaufferie', 'Extérieur (°C)').commentaire], ['N.V', '0\nSonde extérieure à contrôler']);
    assert.equal(wireRow(result, MEASURES, 'Température chaufferie', 'Chauffage aller (°C)').commentaire, '62.35\nAprès stabilisation');
    assert.equal(wireRow(result, MEASURES, 'Température chaufferie', 'Chauffage retour (°C)').commentaire, '/');
    assert.equal(wireRow(result, MEASURES, 'Température chaufferie', 'Chauffage retour (°C)').avis, 'N.R');
    f.field(outdoor, ''); f.control(outdoor, 'S.O', '17 °C');
    assert.equal(wireRow(await f.build(), MEASURES, 'Température chaufferie', 'Extérieur (°C)').commentaire, '/');
  } finally { f.close(); }
});

test('MINI payload: absent legacy units use only an exact unambiguous destination; explicit contradictions stay in notes', async () => {
  const f = await fixture();
  try {
    f.meter('legacy-energy', 'Énergie héritée', '17', null, ENERGY);
    f.meter('legacy-ecs', 'ECS hérité', '21', null, ECS);
    f.meter('legacy-topup', 'Appoint hérité', '0', '', TOPUP);
    f.meter('gas-oil-ambiguous', 'Cuve ancienne', '88', null, GAS);
    f.meter('ecs-contradiction', 'ECS unité différente', '13', 'L', ECS);
    f.meter('energy-contradiction', 'Énergie unité différente', '19', 'm³', ENERGY);
    f.meter('unassigned-water', 'Compteur ECS', '99', null, null);
    const result = await f.build(), notes = noteText(result);
    assert.equal(wireRow(result, MEASURES, 'Compteur', "Compteur d'énergie (MWh)").commentaire, '17');
    assert.equal(wireRow(result, MEASURES, 'Compteur', 'Compteur ECS (m³)').commentaire, '21');
    assert.equal(wireRow(result, MEASURES, 'Compteur', 'Compteur appoint (m³)').commentaire, '0');
    assert.equal(wireRow(result, MEASURES, 'Compteur', 'Compteur Gaz (m³)').commentaire, '/');
    assert.match(notes, /Cuve ancienne\nIndex : 88\nUnité : non renseignée/);
    assert.match(notes, /ECS unité différente\nIndex : 13\nUnité : L/);
    assert.match(notes, /Énergie unité différente\nIndex : 19\nUnité : m³/);
    assert.match(notes, /Compteur ECS\nIndex : 99\nUnité : non renseignée/);
    assert.equal(f.sqlite.prepare('SELECT unite FROM compteurs WHERE id=?').get('legacy-ecs').unite, null,
      'The original unit remains unset in local storage');
  } finally { f.close(); }
});

test('MINI payload: a numeric meter observation without a current meter is preserved as identified text', async () => {
  const f = await fixture();
  try {
    f.control(local('p-mini-chaufferie', 'Compteur', "Compteur d'énergie (MWh)"), 'N.S', '123 MWh');
    const result = await f.build();
    const energy = wireRow(result, MEASURES, 'Compteur', "Compteur d'énergie (MWh)");
    assert.equal(energy.avis, 'N.S');
    assert.equal(energy.commentaire, '/', 'An observation is not reinterpreted as a current index');
    const observation = result.payload.visites[0].notes.find(note => note.contenu.includes('123 MWh'));
    assert.ok(observation?.contenu.includes("Compteur d'énergie (MWh)"),
      'A numeric-only observation remains identified independently of the current index');
    assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM compteurs').get().n, 0);
    f.meter('current-energy', 'Énergie courante', '0', 'MWh', ENERGY);
    const current = await f.build();
    assert.equal(wireRow(current, MEASURES, 'Compteur', "Compteur d'énergie (MWh)").commentaire, '0');
    assert.ok(noteText(current).includes('123 MWh'), 'A distinct numeric observation also survives alongside a current zero');
  } finally { f.close(); }
});

test('MINI payload: seven networks use the five published slots and preserve overflow plus ECS parameters', async () => {
  const f = await fixture();
  try {
    for (let index = 1; index <= 7; index++) f.sqlite.prepare(`INSERT INTO reseaux(id,visite_id,ordre,
      nom_reseau,t_ext_c,t_dep_c,courbe_de_chauffe,tnc,consigne_programme_horaire,t_retour_ecs_c,t_stockage_ecs_c)
      VALUES(?,'visit-fixture',?,?,?,?,?,?,?,?,?)`).run(`network-${index}`, index, `Circuit ${String.fromCharCode(64 + index)}`,
      String(-index), String(50 + index), `Courbe ${index}`, String(10 + index), `Programme ${index}`,
      index === 7 ? '48' : null, index === 7 ? '60' : null);
    // Frozen catalogue order cannot shift the local network assignment.
    f.remote.categories.find(category => category.nom === GENERAL).sousCategories.reverse(); f.reference();
    const result = await f.build();
    for (let index = 1; index <= 4; index++) {
      assert.equal(wireRow(result, GENERAL, `Réseau n°${index}`, 'Nom réseau').commentaire, `Circuit ${String.fromCharCode(64 + index)}`);
      assert.equal(wireRow(result, GENERAL, `Réseau n°${index}`, 'T°dép(°C)').commentaire, String(50 + index));
    }
    const names = wireRow(result, GENERAL, 'Réseau n°5', 'Nom réseau').commentaire;
    const departures = wireRow(result, GENERAL, 'Réseau n°5', 'T°dép(°C)').commentaire;
    for (let index = 5; index <= 7; index++) {
      const label = `Réseau ${index} (Circuit ${String.fromCharCode(64 + index)})`;
      assert.ok(names.includes(`${label} : Circuit ${String.fromCharCode(64 + index)}`));
      assert.ok(departures.includes(`${label} : ${50 + index}`));
    }
    assert.ok(noteText(result).includes('T° retour ECS (°C) : 48'));
    assert.ok(noteText(result).includes('T° stockage ECS (°C) : 60'));
    assert.equal(result.payload.visites[0].criteres.length, 113);
    assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM reseaux').get().n, 7);
  } finally { f.close(); }
});

test('MINI payload: ICPE-only fields, controls, measurements and original notes remain fully identified in notes', async () => {
  const f = await fixture();
  try {
    f.field(local('p-infos', 'Description des principaux équipements', 'Puissance totale installée (kW)'), '230');
    f.control(local('p-conf-energie', 'Armoire électrique', 'Espace libre suffisant (≥ 30 %)'), 'N.S', 'Complément armoire à conserver');
    f.field(local('p-releves', 'Températures et pH', 'pH eau chauffage'), '7,35');
    f.sqlite.prepare('INSERT INTO points_mesure_visite(id,visite_id,libelle,valeur,unite) VALUES(?,?,?,?,?)')
      .run('point-fixture', 'visit-fixture', 'Mesure complémentaire synthétique', '0', 'bar');
    f.sqlite.prepare('INSERT INTO notes(visite_id,contenu) VALUES(?,?)').run('visit-fixture', 'Note initiale à conserver');
    const result = await f.build(), notes = noteText(result);
    assert.ok(notes.includes('Complément MINI-CHAUFFERIE / Description des principaux équipements'));
    assert.ok(notes.includes('Puissance totale installée (kW) : 230'));
    assert.ok(notes.includes('Espace libre suffisant (≥ 30 %)\nAvis : N.S\nObservation : Complément armoire à conserver'));
    assert.ok(notes.includes('pH eau chauffage : 7,35'));
    assert.ok(notes.includes('Mesure complémentaire synthétique : 0 bar'));
    assert.ok(notes.includes('Note initiale à conserver'));
    assert.ok(result.summary.miniSupplementalSectionsInNotes >= 3);
    assert.equal(result.payload.visites[0].criteres.length, 113);
  } finally { f.close(); }
});

test('MINI payload: unknown paths, changed avis flags, duplicate branches and duplicate targets all remain blocking', async () => {
  const f = await fixture();
  try {
    const mutations = [
      ['unknown criterion', remote => { remote.categories[0].sousCategories[0].criteres[0].nom = 'Critère non publié'; }, /aucun champ METRA/],
      ['unknown context', remote => { remote.categories[0].nom = 'Catégorie inconnue'; }, /aucun champ METRA/],
      ['opinion flag', remote => { remote.categories[0].sousCategories[0].criteres[0].avisApplicable = true; }, /aucun champ METRA/],
      ['missing opinion flag', remote => { delete remote.categories[0].sousCategories[0].criteres[0].avisApplicable; }, /aucun champ METRA/],
      ['duplicate ID branch', remote => {
        const criteria = remote.categories[0].sousCategories[0].criteres; criteria.push({ ...criteria[0] });
      }, /branche Intranet dupliquée/],
      ['duplicate path with another ID', remote => {
        const criteria = remote.categories[0].sousCategories[0].criteres; criteria.push({ ...criteria[0], id: 99999 });
      }, /destination MINI-CHAUFFERIE dupliquée/],
    ];
    for (const [name, mutate, reason] of mutations) {
      const remote = structuredClone(schema); mutate(remote); f.reference(remote);
      await assert.rejects(f.build, error => error.code === 'local_validation_failed'
        && error.issues.some(issue => reason.test(issue)), name);
    }
    f.reference(); f.sqlite.prepare('UPDATE visites SET trame_id=? WHERE id=?').run('vmc', 'visit-fixture');
    await assert.rejects(f.build, error => error.issues.some(issue => /conserver sa famille locale ICPE/.test(issue)));
  } finally { f.close(); }
});

test('ordinary ICPE payload retains its own mapping and never activates MINI from a numeric ID alone', async () => {
  const f = await fixture();
  try {
    const original = JSON.stringify(obtenirTrame('icpe_v1').ui);
    const remote = { id: schema.id, nom: 'ICPE', categories: [{ id: 7001, nom: 'Conformité énergie',
      sousCategories: [{ id: 7002, nom: 'Coupure extérieure combustible',
        criteres: [{ id: 7003, nom: 'Coffret', avisApplicable: true }] }] }] };
    f.reference(remote);
    f.control(local('p-conf-energie', 'Coupure extérieure combustible', 'Coffret'), 'N.S', 'Observation ICPE');
    f.control(local('p-mini-chaufferie', 'Désemboueur', 'Type'), 'N.V', 'Hors du périmètre ICPE');
    const result = await f.build();
    assert.deepEqual(result.payload.visites[0].criteres, [{ categorieId: 7001, sousCategorieId: 7002,
      critereId: 7003, avis: 'N.S', commentaire: 'Observation ICPE' }]);
    assert.ok(!Object.hasOwn(result.summary, 'miniSupplementalSectionsInNotes'));
    assert.ok(!noteText(result).includes('Complément MINI-CHAUFFERIE'));
    assert.equal(JSON.stringify(obtenirTrame('icpe_v1').ui), original);
  } finally { f.close(); }
});

test('MINI photos: queue resolves meter opinions, legacy index aliases and distinct gas/electric controls without a network call', async () => {
  const f = await fixture();
  try {
    const cases = [
      ['energy-opinion', sourceKey(local('p-mini-chaufferie', 'Compteur', "Compteur d'énergie (MWh)")), MEASURES, 'Compteur', "Compteur d'énergie (MWh)"],
      ['energy-index-alias', `releves.relev_s_des_compteurs_et_manom_tres||${ENERGY}`, MEASURES, 'Compteur', "Compteur d'énergie (MWh)"],
      ['sludge-control', sourceKey(local('p-mini-chaufferie', 'Désemboueur', 'Type')), HEATING, 'Désemboueur', 'Type'],
      ['gas-control', sourceKey(local('p-conf-energie', 'Coupure extérieure combustible', 'Coffret')), LOCAL, 'Coupure gaz extérieur', 'Coffret'],
      ['electric-control', sourceKey(local('p-conf-energie', 'Coupure extérieure électrique', 'Coffret')), LOCAL, 'Coupure extérieure électrique', 'Coffret'],
      ['unknown-control', 'unknown.section||Type', null, null, null],
    ];
    for (const [id, key] of cases) f.sqlite.prepare(`INSERT INTO photos(id,visite_id,uri,label,entite_key,inclure_export)
      VALUES(?,'visit-fixture',?,?,?,1)`).run(id, `file:///synthetic/${id}.jpg`, 'Photo synthétique', key);
    const sent = await f.build();
    f.sqlite.prepare(`INSERT INTO api_visit_outbox(envoi_id,visite_id,remote_client_id,remote_visit_id,
      payload_json,payload_bytes,status) VALUES(?,'visit-fixture','901','991',?,?,'synced')`)
      .run(UUID, sent.serialized, sent.payloadBytes);
    let sequence = 0;
    const photos = authoredModule('intranetVisitPhotoOutboxDb.js', {
      getDb: async () => f.db, inspectIntranetCriterionCandidate: payload.inspectIntranetCriterionCandidate,
      createIntranetUploadId: async () => `22222222-2222-4222-8222-${String(++sequence).padStart(12, '0')}`,
      // This fixture represents a historical successful ACK without a stored
      // revision snapshot. Its queue legitimately reads current local photos.
      getSnapshotUploadPhotos: async () => null,
      uploadProtectedVisitPhoto: () => assert.fail('No upload is allowed in a queue-only test'),
      FileSystem: new Proxy({}, { get: () => assert.fail('Queuing must not read or modify native image files') }),
    });
    assert.equal(await photos.queueMissingVisitPhotos('visit-fixture'), cases.length);
    const queued = f.sqlite.prepare('SELECT * FROM api_visit_photo_outbox ORDER BY photo_id').all();
    assert.equal(queued.length, cases.length);
    for (const [id, , category, section, criterion] of cases) {
      const actual = queued.find(row => row.photo_id === id);
      assert.equal(actual.status, 'pending'); assert.equal(actual.remote_visit_id, '991');
      if (!category) {
        assert.deepEqual([actual.categorie_id, actual.sous_categorie_id, actual.critere_id], [null, null, null]);
      } else {
        const expected = wireRow(sent, category, section, criterion);
        assert.equal(`${actual.categorie_id}:${actual.sous_categorie_id}:${actual.critere_id}`, branchKey(expected), id);
      }
    }
    const photoBranch = row => `${row.categorie_id}:${row.sous_categorie_id}:${row.critere_id}`;
    assert.notEqual(photoBranch(queued.find(row => row.photo_id === 'gas-control')),
      photoBranch(queued.find(row => row.photo_id === 'electric-control')),
      'A shared Coffret criterion ID still has distinct gas/electric subcategory identities');
    assert.equal(await photos.queueMissingVisitPhotos('visit-fixture'), 0, 'Replaying the queue never duplicates photos');
    assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM photos').get().n, cases.length);
  } finally { f.close(); }
});
