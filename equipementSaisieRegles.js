/**
 * Fiche équipement, règles pures communes à toutes les trames (aucun import
 * React Native : testé tel quel). Banc terrain 05/12, onglet Équipements :
 * 46 gestes et 117 s pour 5 équipements, dont 6 à 9 s de frappe par marque
 * hors catalogue et un périmètre à toucher sur chaque fiche.
 *
 * Rien n'est inventé : tout ce qui est proposé a déjà été saisi sur la
 * tablette. L'état constaté n'est jamais repris : c'est un constat propre à
 * chaque équipement, une valeur par défaut passerait inaperçue au rapport.
 */

const cle = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[’‘`´]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();

// Marques de remplissage (« NC », « Inconnu »…) : jamais proposées.
const MARQUES_VIDES = /^(nc|n\/c|n\.c\.?|nr|inconnue?|non renseign[ée]e?|illisible|sans|n[ée]ant|-+|\?+|x+)$/i;

/**
 * Marques et modèles déjà saisis à la main (absents du catalogue) : ajoutés
 * à la recherche, marqués `appris`. « CB112 » retrouve « Alfa Laval CB112 ».
 */
export function fusionnerModelesAppris(catalogue = [], saisis = []) {
  const connus = new Set(catalogue.map((e) => `${cle(e.categorie)}|${cle(e.marque)}|${cle(e.nom || e.modele)}`));
  const out = [];
  for (const r of saisis) {
    const marque = String(r?.marque ?? '').trim();
    if (!marque || MARQUES_VIDES.test(marque)) continue;
    const k = `${cle(r.categorie)}|${cle(marque)}|${cle(r.modele)}`;
    if (connus.has(k)) continue;
    connus.add(k);
    out.push({ id: `appris:${k}`, categorie: String(r.categorie ?? '').trim(), marque, modele: String(r.modele ?? '').trim(), appris: true });
  }
  return [...catalogue, ...out];
}

/**
 * Périmètre (Réseau de chaleur) déjà choisi pour ce type sur la tablette :
 * repris seulement s'il a été choisi au moins 2 fois et à 75 % ou plus.
 * `comptes` : [{ perimetre, n }].
 */
export function perimetreAppris(comptes = []) {
  const valides = comptes.filter((c) => c && (c.perimetre === 'Primaire' || c.perimetre === 'Secondaire'));
  const total = valides.reduce((t, c) => t + Number(c.n || 0), 0);
  const haut = [...valides].sort((a, b) => Number(b.n) - Number(a.n))[0];
  if (!haut || Number(haut.n) < 2 || Number(haut.n) / total < 0.75) return null;
  return haut.perimetre;
}

/** Années déjà saisies dans cette visite (équipements posés ensemble), les plus récentes d'abord. */
export function anneesProposees(materiel = [], sauf = null, max = 4) {
  const vues = new Set();
  for (const i of materiel) {
    if (!i || i.id === sauf) continue;
    const a = String(i.annee ?? '').trim();
    if (/^(19|20)\d\d$/.test(a)) vues.add(a);
  }
  return [...vues].sort((a, b) => Number(b) - Number(a)).slice(0, max);
}

/** Suite d'une série « 2 identiques » : le prochain équipement à ouvrir après `courant`. */
export function suivantDeSerie(ids = [], courant = null) {
  const i = ids.indexOf(courant);
  return i >= 0 && i + 1 < ids.length ? ids[i + 1] : null;
}
