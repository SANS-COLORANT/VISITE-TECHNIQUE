import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATIERES, avancementParties, ombrer, boite, cadreDefaut, centroide, cyl, etiquettesPieces, helice, largeurTexte3d, normale, pales,
  rendreModele, sphere, tube,
} from '../explications/moteur3d.js';
import { PIECES_3D, nomsParties } from '../explications/pieces3d.js';
import { readFileSync } from 'node:fs';
import { trouverFicheCatalogue } from '../explications/catalogue.js';
import { LIENS_3D, fichesPourPiece, piece3dPour } from '../explications/liens3d.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const DEMI_L = 400;
const DEMI_H = 230;

test('primitives fermées : faces orientées vers l’extérieur', () => {
  const formes = {
    boite: boite({ x: 20, y: 10, z: 6 }),
    cylindre: cyl({ r: 8, h: 20 }),
    cylindreX: cyl({ r: 8, h: 20, axe: 'x' }),
    cylindreZ: cyl({ r: 8, h: 20, axe: 'z' }),
    cone: cyl({ r: 10, r2: 4, h: 12 }),
    sphere: sphere({ r: 10 }),
  };
  for (const [nom, faces] of Object.entries(formes)) {
    assert.ok(faces.length >= 6, nom);
    for (const f of faces) {
      const n = normale(f);
      assert.ok(n.every(Number.isFinite), `${nom} : normale invalide`);
      assert.ok(dot(n, centroide(f)) > 0, `${nom} : face tournée vers l’intérieur`);
    }
  }
  for (const faces of [tube({ r: 10, ri: 6, h: 8 }), helice({ r: 8, tours: 3 }), pales({ n: 5 })]) {
    assert.ok(faces.length > 0);
    for (const f of faces) assert.ok(normale(f).every(Number.isFinite));
  }
});

test('le moteur cache les faces arrière', () => {
  const modele = { titre: 'Cube', parties: [{ id: 'c', nom: 'Cube', mat: 'acier', faces: boite({ x: 20, y: 20, z: 20 }) }] };
  const r = rendreModele(modele, { yaw: 0.6, pitch: -0.4 });
  assert.ok(r.faces.length >= 1 && r.faces.length <= 3, `${r.faces.length} faces visibles`);
  for (let i = 1; i < r.faces.length; i += 1) assert.ok(r.faces[i - 1].z >= r.faces[i].z, 'ordre du peintre');
});

test('chaque pièce 3D se rend sans erreur, dans le cadre et assez vite', () => {
  const noms = Object.keys(PIECES_3D);
  assert.ok(noms.length >= 15, `${noms.length} modèles`);
  for (const k of noms) {
    const m = PIECES_3D[k];
    assert.ok(m.titre, `${k} sans titre`);
    const ids = m.parties.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, `${k} : parties en double`);
    assert.ok(Object.keys(nomsParties(m)).length >= 4, `${k} : pas assez de parties nommées`);
    for (const ecl of [0, 0.5, 1]) {
      for (const yaw of [0, 1.2, -2.4]) {
        const debut = performance.now();
        const r = rendreModele(m, { ecl, yaw, yawCadre: 0.6, ph: 2.3, coupe: ecl === 0, flux: 'ch' });
        const ms = performance.now() - debut;
        assert.ok(ms < 60, `${k} : rendu trop lent (${ms.toFixed(1)} ms)`);
        assert.ok(r.faces.length > 20, `${k} : trop peu de faces`);
        for (const f of r.faces) assert.ok(!/NaN|Infinity/.test(f.d), `${k} : coordonnée invalide`);
        for (const [id, [x, y]] of Object.entries(r.ancres)) {
          assert.ok(Number.isFinite(x) && Number.isFinite(y), `${k}.${id} : ancre invalide`);
        }
        for (const q of r.flux) assert.ok(q.xy.every(Number.isFinite) && q.c, `${k} : flux invalide`);
      }
    }
    // À l'orientation de base, la pièce tient dans la scène (800 x 460) assemblée comme éclatée.
    for (const ecl of [0, 1]) {
      const r = rendreModele(m, { ecl });
      const [cw, ch] = cadreDefaut(m, ecl);
      for (const f of r.faces) {
        for (const [, x, y] of f.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
          assert.ok(Math.abs(+x) <= Math.min(DEMI_L, cw / 2 + 2), `${k} (ecl ${ecl}) déborde en x : ${x}`);
          assert.ok(Math.abs(+y) <= Math.min(DEMI_H, ch / 2 + 2), `${k} (ecl ${ecl}) déborde en y : ${y}`);
        }
      }
    }
  }
});

test('vue éclatée : étiquettes dans la scène et sans chevauchement', () => {
  for (const [k, m] of Object.entries(PIECES_3D)) {
    const r = rendreModele(m, { ecl: 1 });
    const etiquettes = etiquettesPieces(r.ancres, nomsParties(m), { sens: m.sens || 'h' });
    assert.equal(etiquettes.length, Object.keys(nomsParties(m)).length, `${k} : étiquette perdue`);
    const boites = etiquettes.map((e) => {
      const l = largeurTexte3d(e.nom);
      const x = e.ancre === 'middle' ? e.lx - l / 2 : e.ancre === 'start' ? e.lx : e.lx - l;
      return { nom: e.nom, x, y: e.ly - 11, l, h: 22 };
    });
    for (const b of boites) {
      assert.ok(b.x >= -DEMI_L && b.x + b.l <= DEMI_L, `${k} : ${b.nom} hors cadre en x`);
      assert.ok(b.y >= -DEMI_H && b.y + b.h <= DEMI_H, `${k} : ${b.nom} hors cadre en y`);
    }
    for (let i = 0; i < boites.length; i += 1) {
      for (let j = i + 1; j < boites.length; j += 1) {
        const a = boites[i];
        const b = boites[j];
        const separe = a.x + a.l <= b.x || b.x + b.l <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        assert.ok(separe, `${k} : ${a.nom} chevauche ${b.nom}`);
      }
    }
  }
});

test('focus et coupe : la partie choisie ressort, l’enveloppe devient transparente', () => {
  const m = PIECES_3D.circulateur;
  const focus = rendreModele(m, { ecl: 1, focus: 'roue' });
  assert.ok(focus.faces.some((f) => f.partie === 'roue' && f.op === 1));
  assert.ok(focus.faces.filter((f) => f.partie !== 'roue').every((f) => f.op < 1));
  const env = m.parties.filter((p) => p.env).map((p) => p.id);
  assert.ok(env.length > 0, 'le circulateur a une enveloppe');
  const coupe = rendreModele(m, { coupe: true });
  assert.ok(coupe.faces.filter((f) => env.includes(f.partie)).every((f) => f.op < 0.5));
});

test('les fiches en 3D citent des modèles et des parties existants', () => {
  for (const id of ['3d-circulateur', '3d-vanne3v', '3d-echangeur-plaques', '3d-compresseur-scroll', '3d-disconnecteur']) {
    const trouve = trouverFicheCatalogue(id);
    assert.ok(trouve, id);
    const p = trouve.fiche.elements.find((e) => e.type === 'p3d');
    assert.ok(p && PIECES_3D[p.k], `${id} : modèle inconnu`);
  }
});

test('fiches animées liées aux pièces en 3D', () => {
  const pieces = new Set();
  for (const [piece, fiches] of Object.entries(LIENS_3D)) {
    const p = trouverFicheCatalogue(piece);
    assert.ok(p && p.rubrique.id === 'piecesEclatees', `${piece} : fiche 3D absente`);
    assert.ok(fiches.length > 0, `${piece} sans fiche liée`);
    for (const id of fiches) {
      const f = trouverFicheCatalogue(id);
      assert.ok(f, `${id} : fiche 2D absente`);
      assert.notEqual(f.rubrique.id, 'piecesEclatees', `${id} n’est pas une fiche 2D`);
      assert.ok(piece3dPour(id), `${id} sans pièce`);
    }
    pieces.add(p.fiche.elements.find((e) => e.type === 'p3d')?.k);
  }
  // Les quinze pièces modélisées ont toutes au moins une fiche animée qui y renvoie.
  for (const modele of Object.keys(PIECES_3D)) assert.ok(pieces.has(modele), `${modele} sans lien depuis une fiche 2D`);
  assert.equal(piece3dPour('v3v-melange'), '3d-vanne3v');
  assert.deepEqual(fichesPourPiece('inconnue'), []);
  const panneau = readFileSync(new URL('../ExplicationsPanel.js', import.meta.url), 'utf8');
  for (const libelle of ['Voir la pièce en 3D', 'Voir l’explication animée', 'Revenir à']) assert.ok(panneau.includes(libelle), libelle);
});

test('rendu réaliste : matières, ombre au sol, éclatement pièce par pièce', () => {
  // Les métaux reflètent le décor : leur teinte change avec l'orientation bien plus que le caoutchouc.
  const lum = (txt) => txt.match(/\d+/g).map(Number).reduce((a, b) => a + b, 0);
  const ecartTeinte = (mat) => {
    const m = { couleur: MATIERES[mat].c, ...MATIERES[mat] };
    return Math.abs(lum(ombrer(m, [0, 0.7, -0.71])) - lum(ombrer(m, [0, -0.7, -0.71])));
  };
  for (const metal of ['laiton', 'cuivre', 'inox']) assert.ok(ecartTeinte(metal) > 2 * ecartTeinte('caoutchouc'), `${metal} sans reflet`);
  for (const mat of ['fonte', 'laiton', 'cuivre', 'inox', 'caoutchouc']) assert.ok(MATIERES[mat], mat);
  const m = PIECES_3D.circulateur;
  const r = rendreModele(m, { ecl: 0.5 });
  assert.ok(r.ombre.length >= 3 && r.ombre.every((o) => o.op > 0 && o.op < 0.2 && !/NaN/.test(o.d)), 'ombre au sol');
  assert.equal(rendreModele(m, { ecl: 0.5, ombre: false }).ombre.length, 0);
  // Pièce par pièce : à mi-course la première partie mobile est sortie, la dernière pas encore.
  const mobiles = m.parties.filter((p) => p.ecl && p.ecl.some((v) => v)).map((p) => p.id);
  assert.ok(mobiles.length >= 3);
  const mi = avancementParties(m, 0.5);
  assert.ok(mi[mobiles[0]] > 0.95 && mi[mobiles[mobiles.length - 1]] < 0.05, JSON.stringify(mi));
  for (const id of mobiles) {
    assert.equal(avancementParties(m, 0)[id], 0);
    assert.equal(avancementParties(m, 1)[id], 1);
  }
  const panneau = readFileSync(new URL('../ExplicationsSceneLibre.js', import.meta.url), 'utf8');
  assert.match(panneau, /DUREE_ECLATEMENT = [3-9]/, 'éclatement lent');
});
