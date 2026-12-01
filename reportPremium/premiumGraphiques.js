/**
 * Composants graphiques réutilisables du rapport METRA.
 *
 * Chaque composant est calculé à partir des données de la visite : aucune
 * valeur n'est inventée, déduite ou complétée. Un composant sans donnée
 * exploitable ne s'affiche pas, et les tableaux détaillés restent présents
 * là où le graphique ne reprend pas tout le texte saisi.
 */
import { esc, normaliserAvis, valeurAffichee } from './premiumTexte.js';
import { icone, iconeBrute, iconePour, styleposte } from './premiumIcones.js';

export const COULEURS = Object.freeze({
  orange: '#F07E31', orangeFonce: '#D8661B', rouge: '#D9452F', jaune: '#F2B12E', vert: '#7FAE36', bleu: '#2B8EA6',
  bleuClair: '#7FC3D3', gris: '#595959', grisClair: '#D9D9D9', peche: '#FBE3D1', fond: '#F7F5F3',
});

export const COULEURS_AVIS = Object.freeze({ 'S': '#7FAE36', 'N.S': '#D9452F', 'S.O': '#A6A6A6', 'N.R': '#F2B12E', 'N.V': '#D4D4D4' });
const LIBELLES_AVIS = { 'S': 'Satisfaisant', 'N.S': 'Non satisfaisant', 'S.O': 'Sans objet', 'N.R': 'Non relevé', 'N.V': 'Non visible' };
const ORDRE = ['S', 'N.S', 'S.O', 'N.R', 'N.V'];

const nombre = (v) => {
  const m = String(v ?? '').replace(/\s/g, '').replace(',', '.').match(/^-?\d+(\.\d+)?$/);
  return m ? Number(m[0]) : null;
};
/** « 2749 MWh » → { n: 2749, unite: 'MWh' } ; null si ce n'est pas une mesure. */
const mesure = (v) => {
  const m = String(v ?? '').trim().match(/^(-?\d[\d\s\u202F\u00A0]*(?:[.,]\d+)?)\s*([A-Za-zµ°³²/%]{1,8}\d?)?$/);
  if (!m) return null;
  const n = nombre(m[1]);
  return n === null ? null : { n, unite: m[2] || '' };
};
const formatNombre = (n) => {
  const [e, d] = String(n).split('.');
  return e.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? `,${d}` : '');
};

function svgTexte(x, y, texte, { taille = 3, poids = 400, couleur = '#333', ancre = 'start', espacement = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-size="${taille}" font-weight="${poids}" fill="${couleur}" text-anchor="${ancre}"${espacement ? ` letter-spacing="${espacement}"` : ''}>${esc(texte)}</text>`;
}

function couper(texte, maxCar) {
  const mots = String(texte || '').split(/\s+/).filter(Boolean);
  const lignes = [];
  let l = '';
  for (const m of mots) {
    if ((`${l} ${m}`).trim().length > maxCar && l) { lignes.push(l); l = m; } else l = `${l} ${m}`.trim();
  }
  if (l) lignes.push(l);
  return lignes;
}

function svgIcone(nom, x, y, taille, couleur, epaisseur = 1.7) {
  const k = taille / 24;
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${couleur}" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round">${iconeBrute(nom)}</g>`;
}

/* ------------------------------------------------ carte d'identité (tuiles) */

/** Rubrique « informations » : courte, sans texte développé → tuiles. */
export function convientCarteIdentite(group) {
  const rows = group?.rows || [];
  if (rows.length < 2 || rows.length > 12) return false;
  const sansAvis = rows.every((r) => !normaliserAvis(r.avis) && r.type !== 'controle');
  if (!/information|identit|g[ée]n[ée]ral/i.test(group.titre || '') && !sansAvis) return false;
  return rows.every((r) => String(r.comment || '').length <= 90 && !/\n/.test(String(r.comment || '')));
}

export function carteIdentite(group) {
  return `<div class="carte">${group.rows.map((r) => {
    const a = normaliserAvis(r.avis);
    const val = valeurAffichee(r.comment);
    const ic = iconePour(r.label, val);
    return `<div class="tuile"><div class="tuile-ic">${icone(ic)}</div><div class="tuile-tx"><div class="tuile-l">${esc(r.label)}${a ? ` <span class="av ${a === 'S' ? 's' : a === 'N.S' ? 'ns' : ''}">${esc(a)}</span>` : ''}</div><div class="tuile-v">${val && val !== '/' ? esc(val) : '<span class="muet">—</span>'}</div></div></div>`;
  }).join('')}</div>`;
}

/* ------------------------------------------- compteurs et températures */

const UNITE = (label) => (String(label).match(/\(([^)]+)\)\s*$/) || [])[1] || '';
const SANS_UNITE = (label) => String(label).replace(/\s*\([^)]+\)\s*$/, '');

function valeursNumeriques(group) {
  return (group.rows || []).every((r) => {
    const c = String(r.comment || '').trim();
    return !c || /^[\/\-–—]$/.test(c) || mesure(c) !== null;
  });
}

export function convientCompteurs(group) {
  const rows = group?.rows || [];
  const parTitre = /compteur|index|relev/i.test(group?.titre || '');
  return rows.length > 0 && rows.length <= 9 && (parTitre || rows.every((r) => /compteur|index/i.test(r.label))) && valeursNumeriques(group)
    && rows.some((r) => mesure(r.comment) !== null);
}

export function compteurs(group) {
  return `<div class="compteurs">${group.rows.map((r) => {
    const a = normaliserAvis(r.avis);
    const m = mesure(r.comment);
    const n = m ? m.n : null;
    const unite = UNITE(r.label) || m?.unite || '';
    const ic = /wh/i.test(unite) ? 'eclair' : /m³|m3/i.test(unite) ? 'goutte' : 'compteur';
    return `<div class="cpt${n === null ? ' vide' : ''}"><div class="cpt-ic">${icone(ic)}</div><div class="cpt-v">${n === null ? '—' : esc(formatNombre(n))}${n !== null && unite ? `<small>${esc(unite)}</small>` : ''}</div><div class="cpt-l">${esc(SANS_UNITE(r.label))}</div>${a ? `<div class="cpt-a"><span class="av ${a === 'S' ? 's' : a === 'N.S' ? 'ns' : ''}">${esc(a)}</span> ${esc(LIBELLES_AVIS[a] || '')}</div>` : ''}</div>`;
  }).join('')}</div>`;
}

export function convientTemperatures(group) {
  const rows = group?.rows || [];
  return rows.length >= 2 && rows.every((r) => /°\s*c|temp/i.test(r.label)) && valeursNumeriques(group)
    && rows.some((r) => mesure(r.comment) !== null);
}

export function couleurTemperature(t) {
  if (t === null || t === undefined) return COULEURS.grisClair;
  if (t < 14) return COULEURS.bleu;
  if (t < 24) return COULEURS.jaune;
  if (t < 45) return COULEURS.orange;
  return COULEURS.rouge;
}

export function temperatures(group) {
  const vals = group.rows.map((r) => mesure(r.comment)?.n ?? null).filter((n) => n !== null);
  const max = Math.max(80, ...vals.map((v) => Math.ceil(v / 10) * 10));
  return `<div class="temps">${group.rows.map((r) => {
    const t = mesure(r.comment)?.n ?? null;
    const a = normaliserAvis(r.avis);
    const pct = t === null ? 0 : Math.max(2, Math.min(100, (t / max) * 100));
    return `<div class="tp"><div class="tp-l">${icone('thermometre')}<span>${esc(SANS_UNITE(r.label))}</span></div><div class="tp-barre"><i style="width:${pct}%;background:${couleurTemperature(t)}"></i></div><div class="tp-v">${t === null ? `<span class="muet">${esc(LIBELLES_AVIS[a] || '—')}</span>` : `${esc(formatNombre(t))} °C`}</div></div>`;
  }).join('')}</div>`;
}

/* ------------------------------------------- schéma de principe des réseaux */

function libelleTemperature(avant) {
  const segs = String(avant).split(/[:,;]/).map((s) => s.trim()).filter(Boolean);
  let l = segs[segs.length - 1] || '';
  if (/\//.test(l)) l = l.split('/')[0].trim();
  return l.replace(/\s+/g, ' ').slice(0, 18);
}

/** Lit un texte de réseau saisi (« Radiateurs / TNC : 14 °C / … »). */
export function analyserReseau(nom, texte) {
  const lignes = String(texte || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const branche = { reference: nom, nom: '', temperatures: [], notes: [] };
  lignes.forEach((ligne, i) => {
    const trouvees = [...ligne.matchAll(/(-?\d+(?:[.,]\d+)?)\s*°\s*C\b/gi)];
    if (!trouvees.length) {
      if (i === 0) branche.nom = ligne.replace(/\s*:\s*$/, '');
      else branche.notes.push(ligne);
      return;
    }
    let fin = 0;
    for (const m of trouvees) {
      const avant = ligne.slice(0, m.index);
      branche.temperatures.push({ libelle: libelleTemperature(avant) || 'T°', valeur: Number(m[1].replace(',', '.')) });
      fin = m.index + m[0].length;
    }
    const reste = ligne.slice(fin).replace(/^[\s,;.]+/, '').trim();
    if (reste.split(/\s+/).length >= 2) branche.notes.push(reste);
  });
  if (!branche.nom) branche.nom = nom;
  return branche;
}

/** Repère les réseaux d'une rubrique : lignes « Réseau 1 », « Réseau 2 »… */
export function reseauxDepuisGroupe(group) {
  const rows = (group?.rows || []).filter((r) => /^r[ée]seau\s*n?°?\s*\d+/i.test(String(r.label || '').trim()) && String(r.comment || '').trim());
  return rows.map((r) => analyserReseau(r.label, r.comment));
}

/** Réseaux structurés de METRA (table reseaux). */
export function reseauxDepuisTable(reseaux = []) {
  return (reseaux || []).map((r, i) => {
    const b = analyserReseau(`Réseau ${i + 1}`, [r.nom_reseau || `Réseau ${i + 1}`, r.consigne_programme_horaire].filter(Boolean).join('\n'));
    const ajouter = (libelle, v) => { const n = nombre(v); if (n !== null) b.temperatures.push({ libelle, valeur: n }); };
    ajouter('Départ', r.t_dep_c);
    ajouter('Retour ECS', r.t_retour_ecs_c);
    ajouter('Stockage', r.t_stockage_ecs_c);
    ajouter('T° ext', r.t_ext_c);
    ajouter('TNC', r.tnc);
    if (String(r.courbe_de_chauffe || '').trim()) b.notes.push(`Courbe : ${r.courbe_de_chauffe}`);
    return b;
  }).filter((b) => b.nom);
}

const MOTS_GENERIQUES = new Set(['ecs', 'eau', 'chaude', 'chaud', 'froid', 'froide', 'circuit', 'reseau', 'primaire', 'secondaire', 'production',
  'distribution', 'vers', 'depuis', 'avec', 'pour', 'dans', 'chauffage', 'consigne', 'programme', 'fonctionnement', 'boucle_']);
const sansAccent = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Pompes et vannes du listing matériel rattachées à un réseau : uniquement
 * quand la désignation ou le réseau desservi reprend un mot du nom du réseau
 * (« Pompe radiateurs (P12) » → « Radiateurs »). Rien n'est rattaché au hasard.
 */
export function equipementsPourBranche(branche, materiel = []) {
  const mots = sansAccent(branche.nom).split(/[^a-z0-9]+/)
    .filter((m) => (m.length >= 4 || m === 'cta') && !MOTS_GENERIQUES.has(m))
    .map((m) => (m === 'cta' ? m : m.slice(0, 5)));
  if (!mots.length) return [];
  const trouves = [];
  for (const m of materiel) {
    const des = String(m.designation || '');
    if (!/pompe|circulateur|vanne|v[23]v/i.test(des)) continue;
    const cible = sansAccent(`${des} ${m.reseau_desservi || m.reseau || ''}`).split(/[^a-z0-9]+/);
    if (!mots.some((k) => cible.some((c) => (k === 'cta' ? c === 'cta' : c.startsWith(k))))) continue;
    const reperes = [...des.matchAll(/\(([PV]\d{1,3})\)/gi)].map((x) => x[1].toUpperCase());
    trouves.push({
      type: /pompe|circulateur/i.test(des) ? 'pompe' : 'vanne',
      repere: reperes[reperes.length - 1] || '',
      materiel: [m.marque, m.modele].filter(Boolean).join(' ').trim(),
    });
  }
  return trouves.slice(0, 3);
}

function hauteurBranche(b) {
  const nom = couper(b.nom, 32).slice(0, 2).length;
  let lignesChips = 0; let x = 0;
  for (const t of b.temperatures) {
    const w = `${t.libelle} ${t.valeur} °C`.length * 1.5 + 4.4;
    if (!lignesChips || x + w > 50) { lignesChips += 1; x = 0; }
    x += w + 1.4;
  }
  return 10 + nom * 3.6 + lignesChips * 5.8 + Math.min(2, (b.equipements || []).length) * 3.8 + ((b.equipements || []).length ? 0.6 : 0) + (b.notes.length ? 3.8 : 0);
}

export function synoptique({ production = '', installation = '', branches = [], froid = false }) {
  if (!branches.length) return '';
  const W = 176; const gap = 3;
  const hs = branches.map(hauteurBranche);
  const H = Math.max(48, hs.reduce((a, h) => a + h, 0) + gap * (branches.length - 1) + 4);
  const cy = H / 2;
  const chaud = froid ? COULEURS.bleu : COULEURS.rouge;
  const retour = froid ? COULEURS.bleuClair : COULEURS.bleu;
  const teinte = froid ? '#E4F2F6' : '#FDEBDD';
  const accent = froid ? COULEURS.bleu : COULEURS.orange;
  const out = [];
  const lien = (x1, x2, y, c, fleche) => `<path d="M${x1} ${y}H${x2}" stroke="${c}" stroke-width="1.15"/>${fleche ? `<path d="M${x2 - 1.8} ${y - 1.2}L${x2} ${y}L${x2 - 1.8} ${y + 1.2}" fill="none" stroke="${c}" stroke-width="0.8"/>` : ''}`;

  // Production
  const prodLignes = couper(production || (froid ? 'Production de froid' : 'Production'), 15).slice(0, 3);
  out.push(`<rect x="0.5" y="${cy - 18}" width="36" height="36" rx="3" fill="${teinte}" stroke="${accent}" stroke-width="0.45"/>`);
  out.push(svgTexte(18.5, cy - 12, 'PRODUCTION', { taille: 2.1, poids: 700, couleur: accent, ancre: 'middle', espacement: 0.25 }));
  out.push(svgIcone(iconePour(production, froid ? 'froid' : 'chauffage'), 13, cy - 10, 11, accent));
  prodLignes.forEach((l, i) => out.push(svgTexte(18.5, cy + 6 + i * 3.4, l, { taille: 2.9, poids: 700, couleur: '#3F3F3F', ancre: 'middle' })));
  out.push(lien(36.5, 46, cy - 2, chaud, true), lien(36.5, 46, cy + 2, retour, false));

  // Installation
  const instLignes = couper(installation || 'Installation', 14).slice(0, 2);
  out.push(`<rect x="46" y="${cy - 13}" width="30" height="26" rx="3" fill="#fff" stroke="#595959" stroke-width="0.45"/>`);
  out.push(svgIcone('echangeur', 56, cy - 10.5, 10, '#595959'));
  instLignes.forEach((l, i) => out.push(svgTexte(61, cy + 4.6 + i * 3.3, l, { taille: 2.8, poids: 700, couleur: '#3F3F3F', ancre: 'middle' })));

  // Collecteurs
  const xD = 82; const xR = 86; const xB = 112;
  const ys = []; let y = 2;
  hs.forEach((h) => { ys.push(y + h / 2); y += h + gap; });
  const y0 = Math.min(...ys, cy - 2); const y1 = Math.max(...ys, cy + 2);
  out.push(lien(76, xD, cy - 2, chaud, false), lien(76, xR, cy + 2, retour, false));
  out.push(`<path d="M${xD} ${y0 - 1.8}V${y1 - 1.8}" stroke="${chaud}" stroke-width="1.15"/><path d="M${xR} ${y0 + 1.8}V${y1 + 1.8}" stroke="${retour}" stroke-width="1.15"/>`);

  branches.forEach((b, i) => {
    const yc = ys[i]; const h = hs[i]; const top = yc - h / 2;
    out.push(lien(xD, xB, yc - 1.8, chaud, true), lien(xR, xB, yc + 1.8, retour, false));
    out.push(`<circle cx="${xD}" cy="${yc - 1.8}" r="0.95" fill="${chaud}"/><circle cx="${xR}" cy="${yc + 1.8}" r="0.95" fill="${retour}"/>`);
    // Organes repérés au listing, dessinés sur le départ
    const organes = (b.equipements || []).slice(0, 2);
    organes.forEach((o, k) => {
      const x = organes.length === 1 ? 100 : 94.5 + k * 10;
      const yy = yc - 1.8;
      if (o.type === 'pompe') {
        out.push(`<circle cx="${x}" cy="${yy}" r="2.5" fill="#fff" stroke="${chaud}" stroke-width="0.6"/><path d="M${x - 1.1} ${yy - 1.5}L${x + 1.6} ${yy}L${x - 1.1} ${yy + 1.5}Z" fill="${chaud}"/>`);
      } else {
        out.push(`<path d="M${x - 2.2} ${yy - 1.6}L${x + 2.2} ${yy + 1.6}V${yy - 1.6}L${x - 2.2} ${yy + 1.6}Z" fill="#fff" stroke="${chaud}" stroke-width="0.6" stroke-linejoin="round"/>`);
      }
      if (o.repere) out.push(svgTexte(x, yy - 3.4, o.repere, { taille: 2.2, poids: 700, couleur: '#595959', ancre: 'middle' }));
    });
    // Carte du réseau
    out.push(`<rect x="${xB}" y="${top}" width="${W - xB - 0.5}" height="${h}" rx="2.4" fill="#fff" stroke="#E2DDD8" stroke-width="0.35"/>`);
    out.push(`<rect x="${xB}" y="${top}" width="1.4" height="${h}" rx="0.7" fill="${accent}"/>`);
    out.push(`<circle cx="${xB + 7.4}" cy="${top + 7.2}" r="4.5" fill="${teinte}"/>`);
    out.push(svgIcone(iconePour(b.nom, froid ? 'froid' : ''), xB + 4.2, top + 4, 6.4, accent, 1.9));
    out.push(svgTexte(xB + 13.6, top + 5, b.reference.toUpperCase(), { taille: 2, poids: 700, couleur: '#8A8A8A', espacement: 0.2 }));
    const nomLignes = couper(b.nom, 32).slice(0, 2);
    nomLignes.forEach((l, k) => out.push(svgTexte(xB + 13.6, top + 8.9 + k * 3.6, l, { taille: 3.3, poids: 700, couleur: '#3F3F3F' })));
    let x = xB + 13.6; let yC = top + 8.9 + nomLignes.length * 3.6 - 1.2;
    let premiere = true;
    for (const t of b.temperatures) {
      const txt = `${t.libelle} ${String(t.valeur).replace('.', ',')} °C`;
      const w = txt.length * 1.5 + 4.4;
      if (premiere || x + w > W - 2) { x = xB + 13.6; yC += premiere ? 1.6 : 5.8; premiere = false; }
      const fond = couleurTemperature(t.valeur);
      out.push(`<rect x="${x}" y="${yC}" width="${w}" height="4.8" rx="2.4" fill="${fond}"/>`);
      out.push(svgTexte(x + w / 2, yC + 3.4, txt, { taille: 2.75, poids: 700, couleur: fond === COULEURS.jaune ? '#3F3F3F' : '#fff', ancre: 'middle' }));
      x += w + 1.4;
    }
    let yT = b.temperatures.length ? yC + 8.6 : yC + 4.6;
    for (const o of (b.equipements || []).slice(0, 2)) {
      const txt = [o.type === 'pompe' ? 'Pompe' : 'Vanne', o.repere, o.materiel ? `· ${o.materiel}` : ''].filter(Boolean).join(' ');
      out.push(svgTexte(xB + 13.6, yT, couper(txt, 50)[0], { taille: 2.35, poids: 700, couleur: '#595959' }));
      yT += 3.8;
    }
    if (b.notes.length) {
      const brut = b.notes.join(' · ');
      const note = couper(brut, 50)[0];
      out.push(svgTexte(xB + 13.6, yT, note + (brut.length > note.length ? '…' : ''), { taille: 2.35, couleur: '#6B6B6B' }));
    }
  });

  const avecOrganes = branches.some((b) => (b.equipements || []).length);
  const lg = `<div class="syn-lg"><span><i style="background:${chaud}"></i>${froid ? 'Départ eau froide' : 'Départ'}</span><span><i style="background:${retour}"></i>Retour</span>${avecOrganes ? '<span>Pompes et vannes : repères du listing matériel</span>' : ''}${branches.some((b) => b.temperatures.length) ? '<span class="sep">Températures saisies lors de la visite</span>' : ''}</div>`;
  return `<figure class="synoptique"><svg viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" font-family="ES Sans, PT Sans, Arial, sans-serif">${out.join('')}</svg>${lg}</figure>`;
}

/** Bandeau sous un titre de section : nombre de points et répartition des avis. */
export function resumeSection(comptes) {
  const total = ORDRE.reduce((n, a) => n + comptes[a], 0);
  if (!total) return '';
  return `<div class="resume"><b>${total}</b> point${total > 1 ? 's' : ''} contrôlé${total > 1 ? 's' : ''}<span class="rb">${ORDRE.filter((a) => comptes[a]).map((a) =>
    `<i style="flex:${comptes[a]};background:${COULEURS_AVIS[a]}"></i>`).join('')}</span>${ORDRE.filter((a) => comptes[a]).map((a) =>
    `<span class="rl"><i style="background:${COULEURS_AVIS[a]}"></i>${comptes[a]} ${esc(a)}</span>`).join('')}</div>`;
}

/* ---------------------------------------------------- bilan de conformité */

export function compterAvis(rows = []) {
  const c = Object.fromEntries(ORDRE.map((a) => [a, 0]));
  for (const r of rows) { const a = normaliserAvis(r.avis); if (c[a] !== undefined) c[a] += 1; }
  return c;
}

export function donut(comptes, { taille = 44 } = {}) {
  const total = ORDRE.reduce((s, a) => s + comptes[a], 0);
  if (!total) return '';
  const r = 15.9155; // circonférence 100
  let off = 25;
  const arcs = ORDRE.filter((a) => comptes[a]).map((a) => {
    const part = (comptes[a] / total) * 100;
    const s = `<circle cx="21" cy="21" r="${r}" fill="none" stroke="${COULEURS_AVIS[a]}" stroke-width="6.2" stroke-dasharray="${part} ${100 - part}" stroke-dashoffset="${off}"/>`;
    off -= part;
    return s;
  }).join('');
  return `<svg class="donut" viewBox="0 0 42 42" width="${taille}mm" height="${taille}mm">${arcs}
    <text x="21" y="20.4" text-anchor="middle" font-size="7.4" font-weight="700" fill="#3F3F3F">${total}</text>
    <text x="21" y="25" text-anchor="middle" font-size="2.6" fill="#6B6B6B">points contrôlés</text></svg>`;
}

export function legendeAvis(comptes) {
  return `<div class="lg-avis">${ORDRE.map((a) => `<div class="${comptes[a] ? '' : 'zero'}"><i style="background:${COULEURS_AVIS[a]}"></i><b>${comptes[a]}</b><span>${esc(LIBELLES_AVIS[a])}</span></div>`).join('')}</div>`;
}

export function barresParRubrique(lignes) {
  const visibles = lignes.filter((l) => ORDRE.some((a) => l.comptes[a]));
  if (!visibles.length) return '';
  return `<div class="barres">${visibles.map((l) => {
    const total = ORDRE.reduce((s, a) => s + l.comptes[a], 0);
    return `<div class="br"><div class="br-l">${icone(iconePour(l.titre))}<span>${esc(l.titre)}</span></div><div class="br-b">${ORDRE.filter((a) => l.comptes[a]).map((a) =>
      `<i style="flex:${l.comptes[a]};background:${COULEURS_AVIS[a]}">${l.comptes[a] / total >= 0.09 ? l.comptes[a] : ''}</i>`).join('')}</div><div class="br-n">${total}</div></div>`;
  }).join('')}</div>`;
}

/* --------------------------------------------------------------- réserves */

export function reservesInfographie(parPoste) {
  if (!parPoste.length) return '';
  return `<div class="postes-g">${parPoste.map((p) => {
    const st = styleposte(p.poste);
    return `<div class="pg"><div class="pg-ic" style="background:${st.couleur}">${icone(st.icone)}</div><div><div class="pg-n">${p.n}</div><div class="pg-l">${esc(p.poste)}</div></div></div>`;
  }).join('')}</div>`;
}

export function iconePoste(poste) {
  const st = styleposte(poste);
  return `<span class="ip" style="color:${st.couleur}">${icone(st.icone)}</span>`;
}

/* ------------------------------------------------------- parc matériel */

export function totalEquipements(materiel = []) {
  return materiel.reduce((n, m) => n + (nombre(m.nombre) ?? 1), 0);
}

export function parcMateriel(materiel = []) {
  const cats = [];
  for (const m of materiel) {
    let nom = String(m.categorie || 'Autres').trim() || 'Autres';
    if (nom.length > 4 && nom === nom.toUpperCase()) nom = nom.charAt(0) + nom.slice(1).toLocaleLowerCase('fr-FR');
    const cle = nom.toLocaleLowerCase('fr-FR');
    const n = nombre(m.nombre) ?? 1;
    const e = cats.find((c) => c.cle === cle);
    if (e) e.n += n; else cats.push({ cle, nom, n });
  }
  if (!cats.length) return '';
  cats.sort((a, b) => b.n - a.n);
  const total = cats.reduce((s, c) => s + c.n, 0);
  return `<div class="parc"><div class="parc-total"><div class="v">${formatNombre(total)}</div><div class="l">équipements recensés</div><div class="s">${cats.length} catégorie${cats.length > 1 ? 's' : ''} · ${materiel.length} ligne${materiel.length > 1 ? 's' : ''} au listing</div></div><div class="parc-cats">${cats.map((c) =>
    `<div class="pc"><span class="pc-ic">${icone(iconePour(c.nom))}</span><span class="pc-l">${esc(c.nom)}</span><span class="pc-b"><i style="width:${Math.max(4, (c.n / cats[0].n) * 100)}%"></i></span><b>${formatNombre(c.n)}</b></div>`).join('')}</div></div>`;
}

/* --------------------------------------------------------------- styles */

export function cssGraphiques() {
  return `
    .ic{width:100%;height:100%;display:block}
    .sec .pic{width:5.2mm;height:5.2mm;align-self:center;margin-left:3.4mm;margin-right:-1.4mm;flex:none;color:#fff}

    /* Carte d'identité */
    .carte{display:grid;grid-template-columns:repeat(3,1fr);gap:2.6mm;margin:0 0 6mm}
    .tuile{display:flex;gap:2.6mm;align-items:flex-start;background:#fff;border:.5pt solid var(--filet);border-radius:2mm;padding:2.6mm 2.8mm;break-inside:avoid}
    .tuile-ic{flex:none;width:9mm;height:9mm;border-radius:50%;background:var(--orange-clair);color:var(--orange-fonce);padding:1.9mm}
    .tuile-l{font-size:7.6pt;letter-spacing:.06em;text-transform:uppercase;color:var(--texte2);font-weight:700;line-height:1.2}
    .tuile-l .av{font-size:7.4pt;margin-left:1mm}
    .tuile,.pg,.cpt,.lg-avis,.br{hyphens:manual;-webkit-hyphens:manual}
    .tuile-v{font-size:10.4pt;font-weight:700;color:var(--gris-fonce);line-height:1.22;margin-top:.6mm}

    /* Compteurs */
    .compteurs{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:0 0 6mm}
    .cpt{position:relative;border-radius:2.4mm;padding:3.4mm 4mm 3mm;background:linear-gradient(135deg,#FDEBDD,#FFF8F2);border:.5pt solid #F6D2B8;break-inside:avoid;overflow:hidden}
    .cpt.vide{background:var(--fond);border-color:var(--filet)}
    .cpt-ic{position:absolute;right:3mm;top:3mm;width:8mm;height:8mm;color:var(--orange)}
    .cpt.vide .cpt-ic{color:#B5B5B5}
    .cpt-v{font-size:22pt;font-weight:700;line-height:1;color:var(--gris-fonce)}
    .cpt-v small{font-size:10pt;margin-left:1.2mm;color:var(--orange-fonce)}
    .cpt-l{font-size:9.4pt;color:var(--gris-fonce);margin-top:1.6mm;font-weight:700}
    .cpt-a{font-size:8.2pt;color:var(--texte2);margin-top:1mm}

    /* Températures */
    .temps{border:.5pt solid var(--filet);border-radius:2mm;padding:2mm 4mm;margin:0 0 6mm}
    .tp{display:grid;grid-template-columns:52mm 1fr 20mm;align-items:center;gap:3mm;padding:1.6mm 0;border-bottom:.5pt solid #EFEBE7}
    .tp:last-child{border-bottom:0}
    .tp-l{display:flex;align-items:center;gap:1.6mm;font-weight:700;color:var(--gris-fonce)}
    .tp-l .ic{width:4.2mm;height:4.2mm;color:var(--orange)}
    .tp-barre{height:3mm;border-radius:1.5mm;background:#EFEBE7;overflow:hidden}
    .tp-barre i{display:block;height:100%;border-radius:1.5mm}
    .tp-v{text-align:right;font-weight:700;font-size:11pt;color:var(--gris-fonce)}

    /* Schéma de principe */
    .synoptique{margin:0 0 5mm;padding:4mm 4mm 2.4mm;background:var(--fond);border-radius:2.4mm;break-inside:avoid}
    .synoptique svg{display:block;width:100%;height:auto}
    .syn-lg{display:flex;gap:5mm;font-size:8.2pt;color:var(--texte2);margin-top:2mm;padding-left:1mm}
    .syn-lg i{display:inline-block;width:6mm;height:1.1mm;border-radius:.5mm;vertical-align:middle;margin-right:1.6mm}
    .syn-lg .sep{margin-left:auto;font-style:italic}
    .resume{display:flex;align-items:center;gap:2.4mm;font-size:8.8pt;color:var(--texte2);margin:-1.6mm 0 5mm;padding:0 1mm}
    .resume b{color:var(--gris-fonce);font-size:10pt}
    .resume .rb{display:flex;width:38mm;height:2.6mm;border-radius:1.3mm;overflow:hidden;gap:.3mm;margin:0 2mm}
    .resume .rl{display:inline-flex;align-items:center;gap:1mm;margin-right:1.6mm}
    .resume .rl i{width:2.2mm;height:2.2mm;border-radius:.5mm}

    /* Bilan */
    .bilan-g{display:grid;grid-template-columns:44mm 1fr;gap:7mm;align-items:center;margin:0 0 6mm;padding:4mm 5mm;border:.5pt solid var(--filet);border-radius:2.4mm;break-inside:avoid}
    .bilan-g .gauche{display:flex;flex-direction:column;align-items:center;gap:2.6mm}
    .lg-avis{display:grid;grid-template-columns:1fr;gap:.9mm;font-size:8.4pt;width:100%;padding-left:4mm}
    .lg-avis div{display:flex;align-items:center;gap:1.2mm;color:var(--texte2)}
    .lg-avis i{width:2.6mm;height:2.6mm;border-radius:.6mm;flex:none}
    .lg-avis b{color:var(--gris-fonce)}
    .lg-avis .zero{opacity:.45}
    .barres{display:flex;flex-direction:column;gap:2mm}
    .br{display:grid;grid-template-columns:46mm 1fr 8mm;align-items:center;gap:2.4mm}
    .br-l{display:flex;align-items:center;gap:1.6mm;font-size:8.8pt;font-weight:700;color:var(--gris-fonce);line-height:1.15}
    .br-l .ic{width:4.2mm;height:4.2mm;flex:none;color:var(--orange)}
    .br-b{display:flex;height:4.4mm;border-radius:1mm;overflow:hidden;gap:.35mm}
    .br-b i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:7.2pt;font-weight:700;color:#fff}
    .br-n{font-size:8.6pt;color:var(--texte2);text-align:right}

    /* Réserves */
    .postes-g{display:flex;flex-wrap:wrap;gap:2.6mm;margin:0 0 5mm}
    .pg{flex:1 1 27mm;display:flex;align-items:center;gap:2mm;padding:2.2mm 2.4mm;border:.5pt solid var(--filet);border-radius:2mm;break-inside:avoid}
    .pg-ic{flex:none;width:8.5mm;height:8.5mm;border-radius:50%;color:#fff;padding:1.9mm}
    .pg-n{font-size:17pt;font-weight:700;line-height:1;color:var(--gris-fonce)}
    .pg-l{font-size:8.2pt;color:var(--texte2);line-height:1.15;margin-top:.4mm}
    .ip{display:inline-block;width:4mm;height:4mm;vertical-align:-1mm;margin-right:1.4mm}
    .muet{color:var(--texte3)}

    /* Parc matériel */
    .parc{display:grid;grid-template-columns:52mm 1fr;gap:8mm;margin:0 0 6mm;padding:4mm 5mm;background:var(--fond);border-radius:2.4mm;break-inside:avoid}
    .parc-total{border-right:.5pt solid var(--filet);padding-right:6mm;display:flex;flex-direction:column;justify-content:center}
    .parc-total .v{font-size:34pt;font-weight:700;line-height:1;color:var(--orange)}
    .parc-total .l{font-size:11pt;font-weight:700;color:var(--gris-fonce);margin-top:1.6mm}
    .parc-total .s{font-size:8.6pt;color:var(--texte2);margin-top:1.2mm}
    .parc-cats{display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 8mm;align-content:center}
    .pc{display:grid;grid-template-columns:5mm 40mm 1fr 8mm;align-items:center;gap:2mm;font-size:8.8pt}
    .pc-ic{width:5mm;height:5mm;color:var(--orange-fonce)}
    .pc-l{font-weight:700;color:var(--gris-fonce);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .pc-b{height:2.6mm;background:#E9E4DF;border-radius:1.3mm;overflow:hidden}
    .pc-b i{display:block;height:100%;background:var(--orange);border-radius:1.3mm}
    .pc b{text-align:right;color:var(--gris-fonce)}
  `;
}
