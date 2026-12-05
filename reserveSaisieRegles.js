/**
 * Saisie d'une réserve, règles pures communes à toute l'application (toutes
 * les trames, réserve d'un contrôle N.S comme réserve libre de l'onglet
 * Réserves). Aucun import React Native : testé tel quel.
 *
 * 1. Prix à la quantité : « 3 m » × prix unitaire. La bibliothèque ne donne
 *    qu'un forfait (8 500 € de calorifuge, banc terrain 05/12) ; aucun prix
 *    unitaire n'est inventé : il vient du technicien, puis se reprend pour
 *    la même prestation aux réserves suivantes.
 * 2. Phrases par organe : un organe puis un constat composent le début de la
 *    prestation (« Reprendre la fuite sur la vanne »). Une fuite de vanne
 *    demandait 22 s de frappe au banc ; le lieu se complète au clavier ou à
 *    la dictée du clavier.
 */

export const UNITES_RESERVE = ['u', 'm', 'm²'];

/** « 3 », « 3,5 », « 3.5 » ; vide, zéro ou texte : null. */
export function nombreSaisi(valeur) {
  if (valeur == null) return null;
  const n = Number(String(valeur).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const arrondi = (n) => Math.round(n * 100) / 100;

/** Prix HT = quantité × prix unitaire, au centime ; null s'il manque l'un des deux. */
export function prixDepuisQuantite(quantite, prixUnitaire) {
  const q = nombreSaisi(quantite); const pu = nombreSaisi(prixUnitaire);
  return q && pu ? arrondi(q * pu) : null;
}

/** Prix unitaire relu d'une réserve déjà chiffrée à la quantité. */
export function prixUnitaireDeduit(estimatif, quantite) {
  const total = nombreSaisi(estimatif); const q = nombreSaisi(quantite);
  return total && q ? arrondi(total / q) : null;
}

/** Affichage d'un nombre saisi : « 3,5 » ; « 135 » sans décimales inutiles. */
export function texteNombre(n) {
  return n == null ? '' : String(n).replace('.', ',');
}

// Organes courants des installations visitées (chaufferie, sous-station,
// ECS, VMC, local). `art` donne l'article défini, `un` l'indéfini.
export const ORGANES_RESERVE = [
  { nom: 'vanne', art: 'la', un: 'une' },
  { nom: 'circulateur', art: 'le', un: 'un' },
  { nom: 'échangeur', art: "l'", un: 'un' },
  { nom: "vase d'expansion", art: 'le', un: 'un' },
  { nom: 'soupape de sécurité', art: 'la', un: 'une' },
  { nom: 'purgeur', art: 'le', un: 'un' },
  { nom: 'clapet', art: 'le', un: 'un' },
  { nom: 'filtre', art: 'le', un: 'un' },
  { nom: 'manomètre', art: 'le', un: 'un' },
  { nom: 'thermomètre', art: 'le', un: 'un' },
  { nom: 'sonde', art: 'la', un: 'une' },
  { nom: 'calorifuge', art: 'le', un: 'un' },
  { nom: 'tuyauterie', art: 'la', un: 'une' },
  { nom: 'compteur', art: 'le', un: 'un' },
  { nom: 'disconnecteur', art: 'le', un: 'un' },
  { nom: 'pompe', art: 'la', un: 'une' },
  { nom: 'brûleur', art: 'le', un: 'un' },
  { nom: 'ballon ECS', art: 'le', un: 'un' },
  { nom: 'caisson', art: 'le', un: 'un' },
  { nom: 'armoire électrique', art: "l'", un: 'une' },
  { nom: 'porte', art: 'la', un: 'une' },
  { nom: 'éclairage', art: "l'", un: 'un' },
];

const defini = (o) => (o.art === "l'" ? `l'${o.nom}` : `${o.art} ${o.nom}`);
const deDefini = (o) => (o.art === 'le' ? `du ${o.nom}` : `de ${defini(o)}`);

// Constats : libellé court du bouton et début de prestation.
export const CONSTATS_RESERVE = [
  { id: 'fuite', libelle: 'Fuite', phrase: (o) => `Reprendre la fuite sur ${defini(o)}` },
  { id: 'remplacer', libelle: 'Remplacer', phrase: (o) => `Remplacer ${defini(o)}` },
  { id: 'etat', libelle: 'Remettre en état', phrase: (o) => `Remettre en état ${defini(o)}` },
  { id: 'corrosion', libelle: 'Corrosion', phrase: (o) => `Traiter la corrosion sur ${defini(o)}` },
  { id: 'absent', libelle: 'Absent', phrase: (o) => `Mettre en place ${o.un} ${o.nom}` },
  { id: 'fonctionnement', libelle: 'Fonctionnement', phrase: (o) => `Vérifier le fonctionnement ${deDefini(o)}` },
  { id: 'reperage', libelle: 'Repérage', phrase: (o) => `Repérer et étiqueter ${defini(o)}` },
];

/** Début de prestation, première lettre en capitale. */
export function composerPhrase(constatId, organe) {
  const c = CONSTATS_RESERVE.find((x) => x.id === constatId);
  if (!c || !organe) return '';
  const t = c.phrase(organe);
  return t.charAt(0).toUpperCase() + t.slice(1);
}
