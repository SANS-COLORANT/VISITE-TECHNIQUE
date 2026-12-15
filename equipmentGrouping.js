/** Familles d'affichage : ne fusionne ni identifiants, ni lignes de patrimoine. */
const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const GENERIC = /^(?:equipements?|materiels?|appareils?|installations? techniques?|autres?|cvc)?$/;
const EXTRACTION = /^(?:extracteur|extracteurs|caisson (?:d |de )?extraction|tourelle(?: (?:d |de )?extraction)?)(?: |$)/;
const FROID = /^(?:froid|production (?:de )?froid|(?:groupes?|installations?) (?:de )?(?:froids?|eau glacee|frigorifiques?)|chiller|dry cooler|pac reversible)(?: |$)/;
const VMC = /^(?:vmc|caisson vmc|ventilation mecanique controlee)(?: |$)/;
const CTA = /^(?:cta|centrale (?:de )?traitement (?:d )?air)(?: |$)/;

const inType = pattern => new RegExp(pattern.source.replace(/^\^/, '(?:^| )'));
const CTA_TYPE = inType(CTA), FROID_TYPE = inType(FROID), EXTRACTION_TYPE = inType(EXTRACTION), VMC_TYPE = inType(VMC);
function natures(value, designation = false) {
  return [
    (designation ? CTA : CTA_TYPE).test(value) ? 'cta' : null,
    (designation ? FROID : FROID_TYPE).test(value) ? 'froid' : null,
    ((designation ? EXTRACTION : EXTRACTION_TYPE).test(value) || (designation ? VMC : VMC_TYPE).test(value)) ? 'vmc' : null,
  ].filter(Boolean);
}

function categorieUtile(equipement) {
  const type = norm(equipement?.type_code), categorie = norm(equipement?.categorie);
  return (!GENERIC.test(type) ? type : categorie) || type;
}

export function familleEquipementTerrain(equipement) {
  const categorie = categorieUtile(equipement);
  // Le type explicite fait autorité : un « ventilateur du groupe froid »
  // ne devient pas un groupe froid parce que sa désignation le mentionne.
  const familles = natures(categorie);
  if (!GENERIC.test(categorie) && familles.length <= 1) return familles[0] || null;
  // Une ancienne catégorie mixte « Extracteurs / groupes froids » est
  // détaillée à l'affichage seulement lorsque la désignation est explicite.
  const noms = natures(norm(equipement?.designation), true);
  return noms.length === 1 ? noms[0] : null;
}

export function groupeEquipementTerrain(equipement) {
  const categorie = categorieUtile(equipement);
  const classification = GENERIC.test(categorie) || natures(categorie).length > 1 ? norm(equipement?.designation) : categorie;
  if (familleEquipementTerrain(equipement) === 'froid') return 'Groupes froids';
  if (familleEquipementTerrain(equipement) === 'vmc' && EXTRACTION_TYPE.test(classification)) return 'Extracteurs';
  if (GENERIC.test(categorie) && CTA.test(classification)) return 'CTA';
  if (GENERIC.test(categorie) && VMC.test(classification)) return 'VMC';
  return String(equipement?.categorie || equipement?.type_code || '').trim() || 'Équipements';
}
