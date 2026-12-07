import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blocManquants, documentRelsES, documentXmlES, estVide, htmlES, legendePhoto, nettoyerBlocs, nettoyerRapport,
  stylesXmlES, tailleImage, texteES,
} from '../missionReportStyle.js';

test('texteES applique les règles de la maison', () => {
  assert.equal(texteES('En bref : trois chaudières'), 'Synthèse : 3 chaudières');
  assert.equal(texteES('GPS (WGS84) : 48.8, 2.3'), 'Coordonnées : 48.8, 2.3');
  assert.equal(texteES('Constat\nSources : relevé terrain\nFin'), 'Constat\nFin');
  assert.equal(texteES('deux pompes et un ballon'), '2 pompes et un ballon');
  assert.equal(texteES('matériel neuf installé en septembre'), 'matériel neuf installé en septembre');
});

test('estVide reconnaît les tirets et « À compléter »', () => {
  for (const v of ['', ' ', '—', '-', '/', 'À compléter', 'non renseigné', null, undefined, NaN]) assert.equal(estVide(v), true, String(v));
  for (const v of ['0', 0, 'Bon', 'Non']) assert.equal(estVide(v), false, String(v));
});

test('nettoyerBlocs retire les vides et les reporte', () => {
  const { blocks, manquants } = nettoyerBlocs([
    { type: 'paragraph', text: '' },
    { type: 'table', headers: ['Élément', 'Valeur'], rows: [['Client', 'BANC'], ['Référence', '—'], ['Responsable', '']] },
    { type: 'table', headers: ['Local', 'Équipement', 'Marque', 'Coût'], rows: [['Chaufferie', 'Chaudière', '', ''], ['', '', '', ''], ['SST', 'Échangeur', 'Alfa', '']] },
    blocManquants(['3 équipement(s) sans coût'], 'Projection'),
  ], { section: 'Contexte' });
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0].rows, [['Client', 'BANC']]);
  // Colonne « Coût » vide partout : retirée ; ligne vide : retirée.
  assert.deepEqual(blocks[1].headers, ['Local', 'Équipement', 'Marque']);
  assert.deepEqual(blocks[1].rows, [['Chaufferie', 'Chaudière', ''], ['SST', 'Échangeur', 'Alfa']]);
  const items = manquants.map((m) => m.item);
  assert.ok(items.includes('Référence'));
  assert.ok(items.includes('Responsable'));
  assert.ok(items.includes('Chaufferie : Marque, Coût'));
  assert.ok(items.includes('3 équipement(s) sans coût'));
  assert.equal(manquants.find((m) => m.item.startsWith('3 ')).section, 'Projection');
  // Aucun tiret ni « À compléter » ne survit.
  assert.ok(!JSON.stringify(blocks).match(/—|À compléter/));
});

test('nettoyerRapport retire les sections vides et cachées', () => {
  const report = { sections: [
    { title: 'En bref', content_json: JSON.stringify([{ type: 'paragraph', text: 'Deux SST visitées' }]) },
    { title: 'Vide', content_json: JSON.stringify([{ type: 'table', headers: ['A', 'B'], rows: [['x', '']] }]) },
    { title: 'Cachée', hidden: 1, content_json: JSON.stringify([{ type: 'paragraph', text: 'non' }]) },
  ] };
  const { sections, manquants } = nettoyerRapport(report, (s) => JSON.parse(s.content_json));
  assert.deepEqual(sections.map((s) => s.title), ['Synthèse']);
  assert.equal(sections[0].blocks[0].text, '2 SST visitées');
  assert.deepEqual(manquants, [{ section: 'Vide', item: 'x' }]);
});

test('Word E&S : Tahoma, filet orange, en-tête ardoise, photos intégrées', () => {
  const styles = stylesXmlES();
  assert.match(styles, /w:ascii="Tahoma"/);
  assert.match(styles, /w:color="F07E31"/);
  assert.match(styles, /w:color w:val="5A6770"/);
  assert.doesNotMatch(styles, /Arial/);
  const photos = [{ rId: 'rIdImg1', file: 'image1.jpeg', legende: 'Vue chaufferie', ...tailleImage(1100, 825) }];
  const doc = documentXmlES({ titre: 'Rapport', sousTitre: 'BANC', sections: [{ title: 'Contexte', blocks: [{ type: 'table', headers: ['A', 'B'], rows: [['1', '2']] }] }], photos });
  assert.match(doc, /w:fill="5A6770"/);
  assert.match(doc, /w:color="D9D9D9"/);
  assert.match(doc, /r:embed="rIdImg1"/);
  assert.match(doc, /xmlns:pic=/);
  assert.doesNotMatch(doc, /METRA Missions/);
  assert.match(documentRelsES(photos), /Target="media\/image1.jpeg"/);
});

test('tailleImage garde les proportions dans le cadre', () => {
  const paysage = tailleImage(1100, 600);
  assert.equal(paysage.cx, Math.round(15.5 * 360000));
  const portrait = tailleImage(825, 1100);
  assert.equal(portrait.cy, 10 * 360000);
  assert.ok(Math.abs(portrait.cx / portrait.cy - 0.75) < 0.01);
});

test('PDF E&S sans badge ni vert', () => {
  const html = htmlES({ titre: 'Rapport', sections: [{ title: 'Contexte', blocks: [{ type: 'paragraph', text: 'OK' }] }], photos: [{ dataUri: 'data:image/jpeg;base64,AA', legende: 'Vue' }] });
  assert.match(html, /Tahoma/);
  assert.match(html, /#F07E31/);
  assert.doesNotMatch(html, /badge|METRA Missions|#245f45|#2f7d58/i);
});

test('legendePhoto : libellé puis contexte', () => {
  assert.equal(legendePhoto({ label: 'Plaque', site_name: 'SST 12', location_label: 'Chaufferie', equipment_type: 'Chaudière', equipment_brand: 'BANC' }), 'Plaque · SST 12 · Chaufferie · Chaudière BANC');
  assert.equal(legendePhoto({}, 2), 'Photo 3');
});

test('Informations manquantes : par site, rapport et dossier, sans doublon', async () => {
  const { lignesManquants, classeurManquants, MANQUANTS_FEUILLE } = await import('../missionManquants.js');
  const XLSX = await import('../node_modules/xlsx/xlsx.mjs');
  const oublis = [
    { label: 'Photo de plaque', message: 'Pompe', famille: 'photos', site_id: 's1' },
    { label: 'Photo de plaque', message: 'Pompe', famille: 'photos', site_id: 's1' },
    { label: 'Site jamais visité', message: 'SST 14', famille: 'lieux', entity_type: 'site', entity_id: 's2', site_id: 's2' },
    { label: 'Document attendu', famille: 'documents', site_id: null },
  ];
  const sites = { s1: 'SST 12', s2: 'SST 14' };
  const tout = lignesManquants({ rapport: [{ section: 'Contexte', item: 'Référence' }], oublis, sites });
  assert.equal(tout.length, 4);
  const s1 = lignesManquants({ rapport: [], oublis, sites, siteId: 's1', siteRapport: 'SST 12' });
  assert.deepEqual(s1.map((l) => l.information), ['Document attendu', 'Photo de plaque']);
  const wb = classeurManquants(XLSX, { titre: 'BANC', lignes: tout });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[MANQUANTS_FEUILLE], { header: 1 });
  assert.equal(rows[3][2], 'Information manquante');
  assert.equal(rows.length, 4 + 4);
});

test('photos à rôle fixe : vue puis plan, site par site, en tête', async () => {
  const { ordrePhotosRapport } = await import('../missionReportStyle.js');
  const photos = [
    { id: 'a', site_name: 'SST 10' },
    { id: 'b', site_name: 'SST 10', phase_role: 'plan' },
    { id: 'c', site_name: 'SST 2', phase_role: 'plan' },
    { id: 'd', site_name: 'SST 10', phase_role: 'vue_chaufferie' },
    { id: 'e', site_name: 'SST 2', phase_role: 'vue_chaufferie' },
    { id: 'f', phase_role: 'after' },
  ];
  assert.deepEqual(ordrePhotosRapport(photos).map((p) => p.id), ['e', 'c', 'd', 'b', 'a', 'f']);
  assert.equal(legendePhoto({ phase_role: 'vue_chaufferie', label: 'Photo trame', site_name: 'SST 2' }), 'Vue de la chaufferie · SST 2');
});

test('contrôle données ↔ rapport : écarts et formulations interdites', async () => {
  const { controlerRapport } = await import('../missionReportStyle.js');
  const auto = [{ title: 'Inventaire', blocks: [{ type: 'table', headers: ['Site', 'Équipement', 'Année'], rows: [['SST 12', 'Échangeur', '2012'], ['SST 14', 'Pompe', '2019']] }] }];
  const rendu = [
    { title: 'Inventaire', blocks: [{ type: 'table', headers: ['Site', 'Équipement', 'Année'], rows: [['SST 12', 'Echangeur', '2012'], ['SST 14', 'Pompe', '2018']] }] },
    { title: 'Synthèse', blocks: [{ type: 'paragraph', text: 'En bref : à compléter' }] },
  ];
  const r = controlerRapport({ rendu, auto });
  assert.equal(r.controles, 6);
  assert.deepEqual(r.ecarts, [{ section: 'Inventaire', valeur: '2019', ligne: 'SST 14' }]);
  assert.deepEqual(r.interdits.map((i) => i.motif), ['information manquante écrite dans le rapport', '« En bref » au lieu de « Synthèse »']);
  assert.equal(controlerRapport({ rendu: auto, auto }).ecarts.length, 0);
});
