// Contrôle rapide du gabarit « PDF mis en forme » (sans Android ni navigateur).
// Usage : node reportPremium/premiumTemplate.check.mjs
import assert from 'node:assert/strict';
import { construireHtmlCorps, construireHtmlCouverture, rubriqueSansInteret, casseTitre, normaliserAvis, planifierVisite } from './premiumTemplate.js';

const visite = (id, trame) => ({
  visite: { id, nom_client: 'Client test', nom_site: `Site ${id}`, nom_local: 'Sous-station', date_visite: '2026-11-09' },
  trame,
  sections: [
    { panelId: 'p-a', title: 'CONFORMITÉ LOCAL', groups: [
      { title: 'Local', rows: [
        { label: 'Ventilation', type: 'controle', avis: 'NS', comment: 'Le local est insuffisamment ventilé.' },
        { label: 'Gaine pompiers', type: 'controle', avis: 'S.O', comment: 'Gaine pompiers : sans objet pour cette installation.' },
      ] },
      { title: 'Filtre n°1', rows: [
        { label: 'Pertes de charge (Pa)', type: 'controle', avis: 'N.V', comment: '/' },
        { label: 'Etat du filtre', type: 'controle', avis: 'S.O', comment: '' },
      ] },
      { title: 'Compteurs', rows: [
        { label: 'Compteur appoint', type: 'controle', avis: 'N.V', comment: '/' },
        { label: 'Compteur ECS (m³)', type: 'controle', avis: 'N.V', comment: '565' },
      ] },
    ] },
    { panelId: 'p-b', title: 'CTA - INFORMATIONS GÉNÉRALES', groups: [
      { title: 'Entretien', rows: [{ label: 'Calorifugeage', type: 'controle', avis: 'N.V', comment: '/' }] },
    ] },
  ],
  remarques: [{ poste: 'Travaux P2', prestation: 'Fuite du clapet EA, à réparer.', cree_le: '2026-11-10' }],
  materiel: [{ categorie: 'Divers', nombre: '1', designation: 'Vase d’expansion', marque: 'REFLEX', caracteristiques: '8,6 bar', annee: '2020', etat: 'Bon' }],
  note: '',
});

// Règles unitaires
assert.equal(normaliserAvis('ns'), 'N.S');
assert.equal(casseTitre('CTA - INFORMATIONS GÉNÉRALES'), 'CTA - informations générales');
assert.equal(casseTitre('Conformité ECS'), 'Conformité ECS');
assert.equal(rubriqueSansInteret({ rows: [{ avis: 'N.V', comment: '/' }, { avis: 'S.O', comment: 'Brûleur : sans objet pour cette installation.' }] }), true);
assert.equal(rubriqueSansInteret({ rows: [{ avis: 'N.V', comment: '565' }] }), false, 'une valeur suffit à garder la rubrique');
assert.equal(rubriqueSansInteret({ rows: [{ avis: 'S', comment: '' }] }), false);

for (const trame of [{ id: 'icpe_v1', nom: 'ICPE' }, { id: 'vmc', nom: 'VMC' }, { id: 'pre_allumage', nom: 'Pré-allumage' }, { id: 'future', nom: 'Nouvelle trame' }]) {
  const d = visite('v1', trame);
  const plan = planifierVisite(d, {}, 0);
  assert.deepEqual(plan.masquees.map((m) => m.rubrique), ['Filtre n°1', 'Entretien']);
  assert.equal(plan.comptes['N.S'], 1);
  const { portrait, paysage, entrees } = construireHtmlCorps({ datas: [d], config: { chrono: 'REF 1' } });
  assert.ok(portrait.includes('Le local est insuffisamment ventilé.'));
  assert.ok(portrait.includes('Compteur ECS') && portrait.includes('565') && portrait.includes('m³'), 'compteur en tuile avec unité');
  assert.ok(!portrait.includes('Pertes de charge'), 'rubrique N.V masquée');
  assert.ok(paysage && paysage.includes('REFLEX'));
  assert.deepEqual(entrees.filter((e) => e.type !== 'site').map((e) => e.titre), ['Synthèse de la visite', 'Conformité local', 'Réserves et remarques particulières', 'Annexe — Listing du matériel']);
  assert.ok(construireHtmlCouverture({ datas: [d], config: { chrono: 'REF 1' } }).includes('REF 1'));
}

// Plusieurs sites dans un même document
const multi = construireHtmlCorps({ datas: [visite('a', { id: 'vmc' }), visite('b', { id: 'icpe_v1' })], config: {} });
assert.equal(multi.entrees.filter((e) => e.type === 'site').length, 2);

// Option : tout afficher
const tout = construireHtmlCorps({ datas: [visite('v1', { id: 'vmc' })], config: { masquerRubriquesNonVisitees: false } });
assert.ok(tout.portrait.includes('Pertes de charge'));

const privee = visite('private', { id: 'icpe_v1' });
privee.note = 'NOTE_INTERNE_NE_PAS_PUBLIER';
assert.ok(!construireHtmlCorps({ datas: [privee] }).portrait.includes(privee.note));
assert.ok(construireHtmlCorps({ datas: [privee], config: { notes: true } }).portrait.includes(privee.note));
const meta = Array.from({ length: 10 }, (_, i) => ({ id: 'photo-' + i, label: 'Photo QA ' + i, size: 'medium' }));
const frag = construireHtmlCorps({ datas: [privee], photosParVisite: new Map([['private', meta]]), fragmenter: true, budgetPhotos: 4 });
assert.equal(frag.portrait, null);
assert.deepEqual(frag.fragments.filter(f => f.type === 'photo').map(f => f.photos.length), [4,4,2]);
const dernier = frag.fragments.filter(f => f.type === 'photo').at(-1);
assert.ok(dernier.render(dernier.photos).includes('Photo 9'));
assert.ok(frag.rendreSommaire(Object.fromEntries(frag.entrees.filter(e => e.cle).map(e => [e.cle, 123]))).includes('123'));
console.log('premiumTemplate : OK');
