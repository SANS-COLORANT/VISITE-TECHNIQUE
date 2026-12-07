/**
 * Moteur des trames, contrat commun de la spécification du 7 décembre 2026 :
 * identifiant stable par ligne, valeurs de contexte proposées sans écraser
 * une saisie (même un effacement), champs « du jour » jamais repris, photos
 * et dates dans les tableaux, rapport E&S avec photos placées dans leur
 * section. Données fictives BANC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assurerIdsLignes, formatTableCell, initialTableRows, normalizeFormFields, prefillValues, reprendreValeurs,
} from '../missionFormEngine.js';
import { documentXmlES, htmlES, nettoyerBlocs } from '../missionReportStyle.js';
import { pointStatusFromRow } from '../missionFormsQueries.js';

const FIELDS = normalizeFormFields([
  { type: 'date', label: 'Date de la visite', key: 'date_visite', prefill: 'visit_date' },
  { type: 'text', label: 'Client', key: 'client', prefill: 'mission_client' },
  { type: 'text', label: 'Repère', key: 'repere', prefill: 'inconnu' },
  { type: 'table', label: 'Constats', key: 'constats', jour: true, columns: [{ key: 'ouvrage', label: 'Ouvrage', type: 'text' }, { key: 'photos', label: 'Photos', type: 'photo' }] },
  { type: 'table', label: 'Tronçons', key: 'troncons', columns: [{ key: 'repere', label: 'Repère', type: 'text' }, { key: 'date', label: 'Date', type: 'date' }, { key: 'photos', label: 'Photos', type: 'photo' }] },
  { type: 'text', label: 'Effectif', key: 'effectif', jour: true },
  { type: 'text', label: 'Abonné', key: 'abonne' },
]);

test('champs : contexte, jour, colonnes date et photo gardés par la normalisation', () => {
  const by = (k) => FIELDS.find((f) => f.key === k);
  assert.equal(by('date_visite').prefill, 'visit_date');
  assert.equal(by('repere').prefill, undefined, 'source inconnue ignorée');
  assert.equal(by('constats').jour, true);
  assert.deepEqual(by('troncons').columns.map((c) => c.type), ['text', 'date', 'photo']);
});

test('contexte proposé : seulement pour une clé absente ; un effacement reste un effacement', () => {
  const v = prefillValues(FIELDS, { client: '' }, { visit_date: '2026-12-07T08:30:00', mission_client: 'BANC' });
  assert.equal(v.date_visite, '2026-12-07');
  assert.equal(v.client, '', 'clé présente, même vide : jamais réécrite');
  assert.deepEqual(v.__source, { date_visite: 'Date de la visite' });
  const deja = { date_visite: '2026-12-01', client: 'X' };
  assert.equal(prefillValues(FIELDS, deja, { visit_date: '2026-12-07', mission_client: 'BANC' }), deja, 'rien à proposer : même objet');
});

test('lignes : un identifiant stable, gardé par la reprise, photos jamais reprises', () => {
  const rows = initialTableRows({ rowLabels: ['A', 'B'] });
  assert.ok(rows.every((r) => /^l[a-z0-9]+$/.test(r.__id)));
  assert.notEqual(rows[0].__id, rows[1].__id);
  const ids = assurerIdsLignes([{ repere: 'T1' }, { repere: 'T2', __id: 'garde' }]);
  assert.ok(ids[0].__id && ids[1].__id === 'garde');
  const values = reprendreValeurs(FIELDS, {
    troncons: [{ __id: 'l1', repere: 'T1', date: '2026-11-20', photos: [{ id: 'p' }] }],
    constats: [{ __id: 'c1', ouvrage: 'A' }], effectif: '12', abonne: 'BANC',
  });
  assert.equal(values.constats, undefined, 'constat du jour : jamais repris');
  assert.equal(values.effectif, undefined);
  assert.equal(values.abonne, 'BANC');
  assert.equal(values.troncons[0].__id, 'l1');
  assert.equal(values.troncons[0].photos, undefined, 'photos d’une autre visite : jamais reprises');
});

test('cellules : date JJ/MM/AAAA, nombre de photos', () => {
  assert.equal(formatTableCell({ type: 'date' }, '2026-12-07'), '07/12/2026');
  assert.equal(formatTableCell({ type: 'photo' }, [{ id: 'a' }, { id: 'b' }]), '2 photos');
  assert.equal(formatTableCell({ type: 'photo' }, []), '');
});

test('statut d’une ligne d’action', () => {
  assert.deepEqual(['Levée', 'En cours', 'En attente', 'Ouverte', 'Clôturé'].map(pointStatusFromRow), ['closed', 'in_progress', 'waiting', 'open', 'closed']);
});

test('rapport E&S : bloc photos placé dans sa section, le reste en fin, aussi en PDF', () => {
  const { blocks } = nettoyerBlocs([{ type: 'paragraph', text: 'Constat' }, { type: 'photos', refs: ['a'] }, { type: 'photos', refs: [] }]);
  assert.deepEqual(blocks.map((b) => b.type), ['paragraph', 'photos']);
  const photos = [{ ref: 'a', rId: 'rIdImg1', legende: 'Ouvrage A', cx: 1, cy: 1 }, { ref: 'b', rId: 'rIdImg2', legende: 'Autre', cx: 1, cy: 1 }];
  const xml = documentXmlES({ titre: 'T', sections: [{ title: 'Section A', blocks }], photos });
  assert.ok(xml.indexOf('rIdImg1') < xml.indexOf('Photographies') && xml.indexOf('rIdImg2') > xml.indexOf('Photographies'));
  const html = htmlES({ titre: 'T', sections: [{ title: 'Section A', blocks }], photos: photos.map((p) => ({ ...p, dataUri: `data:${p.ref}` })) });
  assert.ok(html.indexOf('data:a') < html.indexOf('Photographies') && html.indexOf('data:b') > html.indexOf('Photographies'));
});
