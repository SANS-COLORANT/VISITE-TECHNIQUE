import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANCRES, FICHES, SCENE_DEFAUT, debitRadiateur, dureeFiche, etatScene, fichesParTheme, formatDuree,
  lecteurInitial, lecteurReducer, texteEtape, trouverFiche, validerFiches, valeurRadiateur,
} from '../explications.js';
import {
  HAUTEUR, LARGEUR, POSITIONS_ANCRES, boucleRadiateur, longueurs, placerReperes, pointSurChemin,
} from '../explicationsGeometrie.js';

test('toutes les fiches sont cohérentes', () => {
  assert.deepEqual(validerFiches(FICHES), []);
});

test('les fiches demandées existent : boues, désembouage, pot à boues, rinçage radiateur', () => {
  for (const id of ['boues-formation', 'desembouage', 'pot-a-boues', 'rincage-radiateur']) {
    assert.ok(trouverFiche(id), id);
  }
  assert.ok(FICHES.length >= 8);
  assert.equal(trouverFiche('inconnue'), null);
});

test('le contrôle détecte les fiches mal formées', () => {
  const mauvaise = {
    id: 'x', theme: 'eau', titre: 'X', resume: 'r', vignette: 5,
    etapes: [
      { titre: 'a', duree: 100, technicien: 't', client: 't', scene: { couleur: 'rouge', reperes: [{ ancre: 'lune', texte: 'ici' }] } },
      { titre: 'b', duree: 5000, technicien: 't', client: '', scene: { eau: 'boueuse' } },
    ],
  };
  const erreurs = validerFiches([mauvaise, mauvaise]).join('\n');
  for (const attendu of ['en double', 'moins de trois', 'vignette', 'durée', 'identiques', 'inconnu « couleur »', 'ancre inconnue', 'niveau de texte', 'eau inconnue']) {
    assert.match(erreurs, new RegExp(attendu), attendu);
  }
});

test('la scène est cumulative et les repères ne sont pas hérités', () => {
  const f = trouverFiche('boues-formation');
  const e0 = etatScene(f, 0);
  assert.equal(e0.eau, 'claire');
  assert.equal(e0.boues, 0);
  const e2 = etatScene(f, 2);
  assert.equal(e2.oxygene, true, 'hérité de l’étape 2');
  assert.equal(e2.appoint, false, 'remplacé à l’étape 3');
  assert.equal(e2.eau, 'chargee');
  assert.deepEqual(e2.reperes.map((r) => r.ancre), ['radiateur0', 'depart']);
  const e4 = etatScene(f, 4);
  assert.deepEqual(e4.radiateurs, ['froid_bas', 'froid_bas', 'froid_bas']);
  assert.equal(e4.bruit, true);
  assert.equal(etatScene(f, 99).bruit, true, 'index borné');
  assert.equal(etatScene(f, -3).eau, 'claire');
  assert.equal(SCENE_DEFAUT.eau, 'claire', 'le défaut n’est jamais modifié');
});

test('la base de fiche s’applique avant les étapes', () => {
  const f = trouverFiche('pac-embouage');
  assert.equal(etatScene(f, 0).generateur, 'pac');
  assert.equal(etatScene(f, 0).eau, 'noire');
  assert.equal(etatScene(f, 1).alerte, 'Défaut débit');
  assert.equal(etatScene(f, 2).alerte, null);
});

test('rinçage radiateur : seul le radiateur rincé est propre, puis les boues reviennent', () => {
  const f = trouverFiche('rincage-radiateur');
  const depose = etatScene(f, 0);
  assert.equal(depose.radiateurDepose, 1);
  assert.equal(debitRadiateur(depose, 1), 0);
  assert.equal(debitRadiateur(depose, 0), 2);
  const propre = etatScene(f, 2);
  assert.equal(valeurRadiateur(propre.boues, 1), 0);
  assert.equal(valeurRadiateur(propre.boues, 0), 0.6);
  const retour = etatScene(f, 3);
  assert.ok(valeurRadiateur(retour.boues, 1) > 0);
  const comparatif = f.etapes.at(-1).comparatif;
  assert.equal(comparatif.colonnes.length, 2);
});

test('désembouage : zone par zone puis protection', () => {
  const f = trouverFiche('desembouage');
  const zone = etatScene(f, 2);
  assert.deepEqual([0, 1, 2].map((i) => debitRadiateur(zone, i)), [3, 0, 0]);
  const fin = etatScene(f, f.etapes.length - 1);
  assert.equal(fin.pot, 'magnetique');
  assert.equal(fin.eau, 'inhibiteur');
  assert.equal(valeurRadiateur(fin.boues, 2), 0);
  assert.equal(fin.pompeDesembouage, false);
});

test('deux niveaux de texte', () => {
  const etape = trouverFiche('pot-a-boues').etapes[2];
  const tech = texteEtape(etape, 'technicien');
  const client = texteEtape(etape, 'client');
  assert.notEqual(tech.texte, client.texte);
  assert.ok(tech.points.length > 0);
  assert.deepEqual(client.points, []);
  assert.equal(texteEtape(null, 'client').texte, '');
  for (const f of FICHES) for (const e of f.etapes) assert.ok(e.client.length <= e.technicien.length + 40, `${f.id} : ${e.titre}`);
});

test('durées', () => {
  assert.equal(formatDuree(0), '0 s');
  assert.equal(formatDuree(45000), '45 s');
  assert.equal(formatDuree(60000), '1 min');
  assert.equal(formatDuree(70400), '1 min 10');
  const f = trouverFiche('boues-formation');
  assert.equal(dureeFiche(f), f.etapes.reduce((t, e) => t + e.duree, 0));
  assert.equal(dureeFiche(null), 0);
});

test('regroupement par thème, sans thème vide', () => {
  const groupes = fichesParTheme();
  assert.equal(groupes.reduce((n, g) => n + g.fiches.length, 0), FICHES.length);
  assert.ok(groupes.every((g) => g.fiches.length > 0));
  assert.equal(groupes[0].id, 'eau');
});

test('lecteur : lecture, pause, étapes, fin', () => {
  const f = trouverFiche('equilibrage');
  let e = lecteurInitial(f);
  assert.deepEqual(e, { index: 0, total: 3, enLecture: true, termine: false });
  e = lecteurReducer(e, { type: 'finEtape' });
  assert.equal(e.index, 1);
  e = lecteurReducer(e, { type: 'pause' });
  assert.equal(lecteurReducer(e, { type: 'finEtape' }), e, 'pas d’avance en pause');
  e = lecteurReducer(e, { type: 'suivante' });
  assert.equal(e.index, 2);
  e = lecteurReducer(e, { type: 'basculer' });
  assert.equal(e.enLecture, true);
  e = lecteurReducer(e, { type: 'finEtape' });
  assert.equal(e.termine, true);
  assert.equal(e.enLecture, false);
  assert.equal(e.index, 2);
  e = lecteurReducer(e, { type: 'lecture' });
  assert.deepEqual([e.index, e.termine, e.enLecture], [0, false, true], 'relance depuis le début');
  e = lecteurReducer(e, { type: 'precedente' });
  assert.equal(e.index, 0);
  e = lecteurReducer(e, { type: 'aller', index: 9 });
  assert.equal(e.index, 2);
  e = lecteurReducer(e, { type: 'recommencer' });
  assert.equal(e.index, 0);
  assert.equal(lecteurReducer(e, { type: 'inconnu' }), e);
});

test('géométrie : chaque ancre a une position dans le cadre', () => {
  for (const ancre of ANCRES) {
    const p = POSITIONS_ANCRES[ancre];
    assert.ok(p, ancre);
    assert.ok(p.x >= 0 && p.x <= LARGEUR && p.y >= 0 && p.y <= HAUTEUR, ancre);
  }
});

test('géométrie : boucles fermées et point sur chemin', () => {
  for (const i of [0, 1, 2]) {
    const b = boucleRadiateur(i);
    assert.deepEqual(b[0], b.at(-1));
  }
  const carre = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.deepEqual(longueurs(carre), [0, 10, 20]);
  assert.deepEqual(pointSurChemin(carre, 0.25), { x: 5, y: 0 });
  assert.deepEqual(pointSurChemin(carre, 0.75), { x: 10, y: 5 });
  assert.deepEqual(pointSurChemin(carre, 2), { x: 10, y: 10 });
});

test('géométrie : étiquettes dans le cadre et sans chevauchement', () => {
  for (const f of FICHES) {
    f.etapes.forEach((_, i) => {
      const places = placerReperes(etatScene(f, i).reperes);
      for (const p of places) {
        assert.ok(p.boite.x >= 0 && p.boite.x + p.boite.l <= LARGEUR, `${f.id} ${i} ${p.texte}`);
        assert.ok(p.boite.y >= 0 && p.boite.y + p.boite.h <= HAUTEUR, `${f.id} ${i} ${p.texte}`);
      }
      for (let a = 0; a < places.length; a += 1) {
        for (let b = a + 1; b < places.length; b += 1) {
          const A = places[a].boite; const B = places[b].boite;
          const separees = A.x + A.l <= B.x || B.x + B.l <= A.x || A.y + A.h <= B.y || B.y + B.h <= A.y;
          assert.ok(separees, `${f.id} étape ${i + 1} : ${places[a].texte} / ${places[b].texte}`);
        }
      }
    });
  }
});
