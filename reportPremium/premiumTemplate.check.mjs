// Contrôle rapide du gabarit « PDF mis en forme » (sans Android ni navigateur).
// Usage : node reportPremium/premiumTemplate.check.mjs
import assert from 'node:assert/strict';
import { construireHtmlCorps, construireHtmlCouverture, rubriqueSansInteret, casseTitre, normaliserAvis, planifierVisite, appliquerMiseEnPagePremium } from './premiumTemplate.js';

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
// Parity with the standard report's editable settings and read-only data.
const source = visite('parite', { id: 'icpe_v1', nom: 'ICPE' });
source.remarques[0].intranet_date_reserve = '2025-03-12';
source.remarques[0].cree_le = '2026-11-10';
source.signatureRapportHtml = '<section class="signatureBlock">SIGNATURE_QA</section>';
const original = JSON.stringify(source);
const layout = { textScale:'large', sections:{ 'parite||p-a':{ title:'Contrôle QA', titleSize:'large', breakBefore:true }, 'parite||p-b':{ visible:false } } };
const proj = appliquerMiseEnPagePremium([source], layout);
assert.equal(JSON.stringify(source), original);
assert.equal(proj[0].sections.length, 1);
assert.equal(proj[0].sections[0].breakBefore, true);
const photos4 = ['small','medium','large','full'].map((size,i)=>({id:'px'+i, size, captionSize:i===0?'small':'large',label:'QA '+i,src:'data:image/jpeg;base64,AA=='}));
const patrimoineData = {scope:'locals', locaux:'Sous-station', totals:{sites:1,reserves:{ouvertes:2},equipements:{actifs:3}},rows:[{nom:'PATRIMOINE_QA',reserves:{ouvertes:2},equipements:{actifs:3}}]};
const args = { datas:proj, config:{layout,patrimoine:true,patrimoineData}, photosParVisite:new Map([['parite',photos4]]) };
const opt = construireHtmlCorps(args);
for (const s of ['Contrôle QA','sec title-large','bloc saut','body{font-size:11pt}','photo small caption-small','photo medium caption-large','photo large caption-large','photo full caption-large','12/03/2025','SIGNATURE_QA','PATRIMOINE_QA']) assert.ok(opt.portrait.includes(s),s);
assert.ok(!opt.portrait.includes('CTA - informations générales'));
const fragmented = construireHtmlCorps({...args,fragmenter:true});
assert.ok(fragmented.fragments.some(f=>f.type==='technique'&&f.blocs.some(b=>b.cle==='patrimoine')));
assert.ok(fragmented.fragments.some(f=>f.type==='technique'&&f.blocs[0].cle==='v0-p-a'));
assert.ok(fragmented.fragments.some(f=>f.type==='technique'&&f.blocs.some(b=>b.html.includes('SIGNATURE_QA'))));
assert.ok(construireHtmlCouverture({datas:[source],config:{dateRapport:'2026-12-01'}}).includes('contact.versailles@energieetservice.fr'));
assert.ok(construireHtmlCouverture({datas:[source],config:{agence:'LYON'}}).includes('contact.lyon@energieetservice.fr'));
assert.ok(construireHtmlCorps({datas:[source],config:{afficherLignesVides:true}}).portrait.includes('Pertes de charge'));
for (const count of [0,10,100,450]) {
  const metas=Array.from({length:count},(_,i)=>({id:'qa'+i,size:'medium',label:'Photo '+i}));
  const plan=construireHtmlCorps({datas:[source],photosParVisite:new Map([['parite',metas]]),fragmenter:true,budgetPhotos:8});
  const lots=plan.fragments.filter(f=>f.type==='photo');
  assert.equal(lots.reduce((n,f)=>n+f.photos.length,0),count);
  assert.deepEqual(lots.flatMap(f=>f.photos.map(p=>p.id)),metas.map(p=>p.id));
  assert.ok(lots.every(f=>f.photos.length<=8));
}
console.log('premiumTemplate : OK');
