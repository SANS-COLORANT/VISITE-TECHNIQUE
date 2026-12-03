import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  COULEURS_LIENS, DUREE_MAX, DUREE_MIN, HAUTEUR, LARGEUR, TYPES_LIENS, TYPES_SYMBOLES,
  dureeEtape, dureeFicheNiveau, empreinteScene, etatLibre, normaliserFiche, normaliserRubrique,
  normaliserTexte, placerEtiquettes, pointsCourbe, polylignePartielle, rechercher, valeurCourbe,
  validerRubriques,
} from '../explications/moteur.js';
import {
  SOURCES, indexRecherche, nombreFiches, rubriques, trouverFicheCatalogue,
} from '../explications/catalogue.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.resolve(ICI, '..');

const libres = () => rubriques().map((r) => ({ ...r, fiches: r.fiches.filter((f) => f.moteur === 'libre') }));

test('le catalogue contient plus de 1200 explications différentes', () => {
  assert.ok(nombreFiches() >= 1200, `seulement ${nombreFiches()} fiches`);
  const ids = rubriques().flatMap((r) => r.fiches.map((f) => f.id));
  assert.equal(new Set(ids).size, ids.length, 'identifiants en double');
});

test('toutes les rubriques et fiches libres sont valides', () => {
  assert.deepEqual(validerRubriques(libres()), []);
});

test('aucune scène n’est la copie d’une autre', () => {
  const vues = new Map();
  for (const r of libres()) {
    for (const f of r.fiches) {
      const e = empreinteScene(f);
      assert.ok(!vues.has(e), `${f.id} reprend le décor de ${vues.get(e)}`);
      vues.set(e, f.id);
    }
  }
});

test('chaque fichier de rubrique est déclaré dans le catalogue', () => {
  const fichiers = readdirSync(path.join(RACINE, 'explications', 'rubriques')).filter((n) => n.endsWith('.js'));
  assert.equal(fichiers.length, SOURCES.length);
  const ids = new Set(SOURCES.map((s) => s.id));
  for (const n of fichiers) assert.ok(ids.has(n.replace(/\.js$/, '')), `${n} absent de SOURCES`);
});

test('les sujets demandés sont couverts', () => {
  for (const id of [
    'boues-formation', 'desembouage', 'pot-a-boues', 'rincage-radiateur', 'condensation-principe',
    'ramonage-pourquoi', 'pompe-mono-ou-tri', 'variateur-frequence', 'v2v-principe', 'v3v-melange',
    'v2v-ou-v3v', 'triphase', 'differentiel-30ma', 'cycle-frigorifique', 'cop-scop',
    'vmc-double-flux', 'cta-anatomie', 'sonde-verticale', 'cesi', 'onduleur-pv',
  ]) assert.ok(trouverFicheCatalogue(id), id);
  assert.equal(trouverFicheCatalogue('inconnue'), null);
  for (const r of rubriques()) assert.ok(r.fiches.length >= 10, `${r.id} trop maigre`);
});

// Rubriques reprises en profondeur : 5 étapes au moins, un repère à chaque étape, une scène remplie.
const RUBRIQUES_DENSES = ['chaufferieCollective', 'regulationChaudiere', 'pac', 'pacAvancee', 'ecs', 'ecsAvancee', 'ventilation', 'ventilationTertiaire', 'hydraulique', 'hydrauliqueAvancee', 'pompes', 'vannes', 'emetteurs', 'regulation', 'combustion', 'gaz', 'fioul', 'conduits', 'bois', 'piecesEclatees'];

test('les rubriques reprises sont denses', () => {
  for (const r of libres().filter((x) => RUBRIQUES_DENSES.includes(x.id))) {
    for (const f of r.fiches) {
      assert.ok(f.etapes.length >= 5, `${f.id} : ${f.etapes.length} étapes`);
      if (f.elements.some((e) => e.type === 'p3d')) continue;
      assert.ok(f.elements.length >= 6, `${f.id} : scène trop vide`);
      for (const [i, e] of f.etapes.entries()) assert.ok(e.reperes.length > 0, `${f.id} : étape ${i + 1} sans repère`);
    }
  }
});

test('chaque type de symbole est dessiné', () => {
  const source = readFileSync(path.join(RACINE, 'ExplicationsPrimitives.js'), 'utf8');
  const source3d = readFileSync(path.join(RACINE, 'ExplicationsPiece3D.js'), 'utf8');
  for (const type of TYPES_SYMBOLES) {
    if (type === 'p3d') assert.match(source3d, /export const SYMBOLE_P3D = \{/);
    else assert.match(source, new RegExp(`^  ${type}: \\{`, 'm'), type);
  }
  for (const type of TYPES_LIENS) assert.ok(COULEURS_LIENS[type] || type === 'tr', type);
});

test('chaque type de symbole sert au moins une fois', () => {
  const utilises = new Set(libres().flatMap((r) => r.fiches.flatMap((f) => f.elements.map((e) => e.type))));
  const inutilises = TYPES_SYMBOLES.filter((t) => !utilises.has(t));
  assert.deepEqual(inutilises, []);
});

test('état cumulatif et repères non hérités', () => {
  const fiche = normaliserFiche({
    id: 'essai', t: 'Essai', m: 'essai',
    el: { a: ['pomp', 100, 100, { on: 0 }], b: ['rad', 300, 100, { n: 0 }], c: ['tu', [100, 200, 300, 200], { c: 'ch' }] },
    e: [
      ['Un', 'Texte technicien un.', 'Texte client un.', { a: { on: 1 }, $r: [['a', 'Pompe']] }],
      ['Deux', 'Texte technicien deux.', 'Texte client deux.', { b: { n: 1 } }],
      ['Trois', 'Texte technicien trois.', 'Texte client trois.', { a: { on: 0 } }],
    ],
  }, 'essai');
  const s0 = etatLibre(fiche, 0);
  const s1 = etatLibre(fiche, 1);
  const s2 = etatLibre(fiche, 2);
  const el = (s, id) => s.elements.find((e) => e.id === id);
  assert.equal(el(s0, 'a').on, 1);
  assert.equal(s0.reperes.length, 1);
  assert.equal(el(s1, 'a').on, 1);
  assert.equal(el(s1, 'b').n, 1);
  assert.equal(s1.reperes.length, 0);
  assert.equal(el(s2, 'a').on, 0);
  assert.equal(el(s2, 'b').n, 1);
});

test('normalisation : résumé client et rubrique', () => {
  const r = normaliserRubrique({
    id: 'r', titre: 'R', icone: 'tools', resume: 'x',
    fiches: [{ id: 'f', t: 'F', m: '', el: { a: ['pomp', 10, 10, {}] }, e: [['T', 'Tech.', 'Client.', {}]] }],
  });
  assert.equal(r.fiches[0].rubrique, 'r');
  assert.equal(r.fiches[0].resume, 'Client.');
  assert.equal(r.fiches[0].moteur, 'libre');
});

test('le contrôle refuse une fiche mal formée', () => {
  const r = normaliserRubrique({
    id: 'mal', titre: 'Mal', fiches: [{
      id: 'f', t: 'F', m: '',
      el: { a: ['licorne', 10, 10, {}], b: ['tu', [0, 0, 900, 0], { c: 'violet' }], c: ['pomp', 10, 10, { z: 1 }] },
      e: [['T', 'Même.', 'Même.', { x: { on: 1 }, $r: [['a', 'Un repère beaucoup trop long pour tenir à l’écran sans gêner']] }]],
    }],
  });
  const erreurs = validerRubriques([r]).join('\n');
  for (const attendu of ['type inconnu', 'couleur', 'propriété inconnue', 'trois étapes', 'identiques', 'hors cadre']) {
    assert.match(erreurs, new RegExp(attendu), attendu);
  }
});

test('durées : bornes et texte plus long pour le client', () => {
  const court = { technicien: 'Court.', client: 'Court.' };
  const long = { technicien: 'x'.repeat(900), client: 'x'.repeat(900) };
  assert.equal(dureeEtape(court), DUREE_MIN);
  assert.equal(dureeEtape(long), DUREE_MAX);
  const moyen = { technicien: 'x'.repeat(120), client: 'x'.repeat(120) };
  assert.ok(dureeEtape(moyen, 'client') > dureeEtape(moyen, 'technicien'));
  const f = trouverFicheCatalogue('v3v-melange').fiche;
  assert.ok(dureeFicheNiveau(f, 'technicien') >= f.etapes.length * DUREE_MIN);
});

test('courbes : points, tracé partiel, lecture', () => {
  const pts = pointsCourbe([0, 1], 100, 50);
  assert.deepEqual(pts, [{ x: -50, y: 25 }, { x: 50, y: -25 }]);
  assert.deepEqual(polylignePartielle(pts, 0), [pts[0], pts[0]]);
  assert.deepEqual(polylignePartielle(pts, 1), pts);
  assert.deepEqual(polylignePartielle(pts, 0.5), [pts[0], { x: 0, y: 0 }]);
  assert.deepEqual(polylignePartielle([], 0.5), []);
  assert.equal(valeurCourbe([0, 1], 0.5), 0.5);
  assert.equal(valeurCourbe([0, 1, 0], 1), 0);
});

test('étiquettes : dans le cadre et sans chevauchement', () => {
  const places = placerEtiquettes([
    { ax: 400, ay: 230, texte: 'Premier repère' },
    { ax: 405, ay: 232, texte: 'Deuxième repère' },
    { ax: 790, ay: 10, texte: 'Dans le coin' },
  ]);
  const boites = places.map((p) => ({ ...p.boite, texte: p.texte }));
  for (const p of boites) {
    assert.ok(p.x >= 0 && p.x + p.l <= LARGEUR, 'x hors cadre');
    assert.ok(p.y >= 0 && p.y + p.h <= HAUTEUR, 'y hors cadre');
  }
  for (let i = 0; i < boites.length; i += 1) {
    for (let j = i + 1; j < boites.length; j += 1) {
      const a = boites[i];
      const b = boites[j];
      const separe = a.x + a.l <= b.x || b.x + b.l <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
      assert.ok(separe, `${a.texte} chevauche ${b.texte}`);
    }
  }
});

test('recherche : accents, synonymes, pertinence et vitesse', () => {
  const index = indexRecherche();
  assert.equal(normaliserTexte('Désembouage À CŒUR'), 'desembouage a coeur');
  const premier = (q) => rechercher(index, q)[0]?.fiche.id;
  assert.equal(premier('v3v melange'), 'v3v-melange');
  assert.equal(premier('vanne trois voies'), 'v3v-melange');
  assert.equal(premier('cop'), 'cop-scop');
  assert.equal(premier('legionelle'), 'legionelle');
  assert.equal(premier('LÉGIONELLE'), 'legionelle');
  assert.ok(rechercher(index, 'condensation').length >= 10);
  assert.ok(rechercher(index, 'pompe mono tri').some((r) => r.fiche.id === 'pompe-mono-ou-tri'));
  assert.deepEqual(rechercher(index, 'zzzqqq'), []);
  assert.deepEqual(rechercher(index, ' '), []);
  const debut = performance.now();
  for (const q of ['tri', 'chaudiere', 'pac air eau', 'ramonage', 'disjoncteur 30 ma', 'v2v']) rechercher(index, q);
  assert.ok(performance.now() - debut < 200, 'recherche trop lente');
});
