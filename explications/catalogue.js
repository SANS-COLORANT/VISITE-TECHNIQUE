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
import emetteurs from './rubriques/emetteurs.js';
import gaz from './rubriques/gaz.js';
import fioul from './rubriques/fioul.js';
import chaufferieCollective from './rubriques/chaufferieCollective.js';
import depannage from './rubriques/depannage.js';
import maintenance from './rubriques/maintenance.js';
import fluides from './rubriques/fluides.js';
import vapeur from './rubriques/vapeur.js';
import installationElectrique from './rubriques/installationElectrique.js';
import electronique from './rubriques/electronique.js';
import chauffageElectrique from './rubriques/chauffageElectrique.js';
import climTertiaire from './rubriques/climTertiaire.js';
import pannesFroid from './rubriques/pannesFroid.js';
import qualiteAir from './rubriques/qualiteAir.js';
import acoustique from './rubriques/acoustique.js';
import piscine from './rubriques/piscine.js';
import enveloppe from './rubriques/enveloppe.js';
import eauPotable from './rubriques/eauPotable.js';
import assainissement from './rubriques/assainissement.js';
import capteurs from './rubriques/capteurs.js';
import automatismes from './rubriques/automatismes.js';
import miseEnService from './rubriques/miseEnService.js';
import outillage from './rubriques/outillage.js';
import nouvellesEnergies from './rubriques/nouvellesEnergies.js';
import conseilsClient from './rubriques/conseilsClient.js';
import visiteTechnique from './rubriques/visiteTechnique.js';
import incendie from './rubriques/incendie.js';
import eclairage from './rubriques/eclairage.js';
import domotique from './rubriques/domotique.js';
import calculsMetier from './rubriques/calculsMetier.js';
import lectureSchemas from './rubriques/lectureSchemas.js';
import mobiliteElectrique from './rubriques/mobiliteElectrique.js';
import bioclimatique from './rubriques/bioclimatique.js';
import electrotechnique from './rubriques/electrotechnique.js';
import thermodynamique from './rubriques/thermodynamique.js';
import climResidentielle from './rubriques/climResidentielle.js';
import froidCommercial from './rubriques/froidCommercial.js';
import chantier from './rubriques/chantier.js';
import environnement from './rubriques/environnement.js';
import materiaux from './rubriques/materiaux.js';
import rentabilite from './rubriques/rentabilite.js';
import cuisinePro from './rubriques/cuisinePro.js';
import ventilationTertiaire from './rubriques/ventilationTertiaire.js';
import regulationChaudiere from './rubriques/regulationChaudiere.js';
import hydrauliqueAvancee from './rubriques/hydrauliqueAvancee.js';
import ecsAvancee from './rubriques/ecsAvancee.js';
import pacAvancee from './rubriques/pacAvancee.js';
import pvInstallation from './rubriques/pvInstallation.js';
import exploitation from './rubriques/exploitation.js';
import chauffageAir from './rubriques/chauffageAir.js';
import piecesEclatees from './rubriques/piecesEclatees.js';

export const SOURCES = [
  piecesEclatees, combustion, gaz, fioul, conduits, bois, chaufferieCollective, regulationChaudiere, hydraulique,
  hydrauliqueAvancee, emetteurs, chauffageAir, pompes, vannes, regulation, automatismes, domotique,
  capteurs, ecs, ecsAvancee, eau, eauPotable, plomberie, assainissement, electricite,
  installationElectrique, electrotechnique, electronique, eclairage, moteurs, chauffageElectrique,
  mobiliteElectrique, froid, froidCommercial, pac, pacAvancee, pannesFroid, climResidentielle,
  climTertiaire, ventilation, ventilationTertiaire, aeraulique, qualiteAir, acoustique, cuisinePro,
  geothermie, solaireThermique, photovoltaique, pvInstallation, nouvellesEnergies, reseauxChaleur,
  vapeur, piscine, fluides, physique, thermodynamique, materiaux, batiment, enveloppe,
  bioclimatique, mesures, calculsMetier, lectureSchemas, visiteTechnique, miseEnService,
  maintenance, exploitation, depannage, outillage, chantier, securite, incendie, energie,
  environnement, rentabilite, conseilsClient,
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
