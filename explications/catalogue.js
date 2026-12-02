/**
 * Catalogue des explications : toutes les rubriques, dans l'ordre d'affichage.
 *
 * Ajouter une rubrique : créer explications/rubriques/<id>.js (export default
 * { id, titre, icone, resume, fiches: [...] }) puis l'ajouter à SOURCES.
 * Le test tests/explications.test.mjs vérifie tout le catalogue.
 */
import { FICHES as FICHES_RESEAU } from '../explications.js';
import { construireIndex, normaliserRubrique } from './moteur.js';

import combustion from './rubriques/combustion.js';
import conduits from './rubriques/conduits.js';
import hydraulique from './rubriques/hydraulique.js';
import pompes from './rubriques/pompes.js';
import vannes from './rubriques/vannes.js';
import regulation from './rubriques/regulation.js';
import ecs from './rubriques/ecs.js';
import eau from './rubriques/eau.js';
import electricite from './rubriques/electricite.js';
import moteurs from './rubriques/moteurs.js';
import froid from './rubriques/froid.js';
import pac from './rubriques/pac.js';
import ventilation from './rubriques/ventilation.js';
import aeraulique from './rubriques/aeraulique.js';
import geothermie from './rubriques/geothermie.js';
import solaireThermique from './rubriques/solaireThermique.js';
import photovoltaique from './rubriques/photovoltaique.js';
import bois from './rubriques/bois.js';
import reseauxChaleur from './rubriques/reseauxChaleur.js';
import mesures from './rubriques/mesures.js';
import securite from './rubriques/securite.js';
import physique from './rubriques/physique.js';
import batiment from './rubriques/batiment.js';
import plomberie from './rubriques/plomberie.js';
import energie from './rubriques/energie.js';

export const SOURCES = [
  combustion, conduits, hydraulique, pompes, vannes, regulation, ecs, eau, electricite, moteurs,
  froid, pac, ventilation, aeraulique, geothermie, solaireThermique, photovoltaique, bois,
  reseauxChaleur, mesures, securite, physique, batiment, plomberie, energie,
];

/** Fiches dessinées par la scène « réseau » historique, rangées dans leur rubrique. */
const RESEAU_PAR_RUBRIQUE = {
  'boues-formation': 'eau', desembouage: 'eau', 'pot-a-boues': 'eau', 'rincage-radiateur': 'eau',
  'pac-embouage': 'pac', 'air-purge': 'hydraulique', 'vase-expansion': 'hydraulique', equilibrage: 'hydraulique',
};

function ficheReseau(f, rubrique) {
  return {
    ...f,
    moteur: 'reseau',
    rubrique,
    mots: `${f.resume} réseau radiateur`,
  };
}

let cache = null;

/** Rubriques normalisées (calculées une fois). */
export function rubriques() {
  if (cache) return cache;
  cache = SOURCES.map((source) => {
    const r = normaliserRubrique(source);
    const reseau = FICHES_RESEAU.filter((f) => RESEAU_PAR_RUBRIQUE[f.id] === r.id).map((f) => ficheReseau(f, r.id));
    return { ...r, fiches: [...reseau, ...r.fiches] };
  });
  return cache;
}

let index = null;
export function indexRecherche() {
  if (!index) index = construireIndex(rubriques());
  return index;
}

export function nombreFiches() {
  return rubriques().reduce((n, r) => n + r.fiches.length, 0);
}

export function trouverFicheCatalogue(id) {
  for (const r of rubriques()) {
    const f = r.fiches.find((x) => x.id === id);
    if (f) return { fiche: f, rubrique: r };
  }
  return null;
}
