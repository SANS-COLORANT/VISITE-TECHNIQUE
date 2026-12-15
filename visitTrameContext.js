/**
 * Définition d'une trame dans le contexte figé d'une visite.
 *
 * Les visites MINI-CHAUFFERIE historiques utilisent icpe_v1 : conserver cet
 * identifiant préserve le patrimoine, les saisies et les reprises existantes.
 * Le complément appartient à la visite, jamais au catalogue ICPE global.
 */
import { DEFAULT_TRAME_ID, obtenirTrame } from './trameRegistry.js';
import {
  isMiniChaufferieTrame,
  MINI_CHAUFFERIE_EXTRA_FIELDS,
  MINI_CHAUFFERIE_PANEL_ID,
  MINI_CHAUFFERIE_PANEL_LABEL,
} from './miniChaufferieIntranet.js';

export const MINI_CHAUFFERIE_VARIANT_KEY = 'mini_chaufferie_v1';

const miniDefinitions = new WeakMap();
const remoteId = value => String(value ?? '').trim();

/** Aucun champ ni mapping Excel officiel de la définition ICPE n'est modifié. */
export function obtenirTramePourVisite(baseDefinition, remoteTrame) {
  if (baseDefinition?.id !== DEFAULT_TRAME_ID || !isMiniChaufferieTrame(remoteTrame)) return baseDefinition;
  if (baseDefinition.variantKey === MINI_CHAUFFERIE_VARIANT_KEY) return baseDefinition;
  const cached = miniDefinitions.get(baseDefinition);
  if (cached) return cached;

  const sections = {};
  for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS) {
    if (!sections[field.section]) sections[field.section] = [];
    sections[field.section].push({ ...field });
  }
  const tabOrder = [...(baseDefinition.ui?.tabOrder || [])];
  if (!tabOrder.includes(MINI_CHAUFFERIE_PANEL_ID)) {
    const equipmentIndex = tabOrder.indexOf('p-equip');
    // Le complément reste avec les contrôles, avant le patrimoine / réserves.
    const position = equipmentIndex < 0 ? tabOrder.length
      : tabOrder[equipmentIndex - 1] === 'SEP' ? equipmentIndex - 1 : equipmentIndex;
    tabOrder.splice(position, 0, MINI_CHAUFFERIE_PANEL_ID);
  }
  const definition = {
    ...baseDefinition,
    nom: 'MINI-CHAUFFERIE',
    description: 'Visite MINI-CHAUFFERIE avec complément de contrôles propre à cette trame',
    variantKey: MINI_CHAUFFERIE_VARIANT_KEY,
    ui: {
      ...baseDefinition.ui,
      panels: { ...baseDefinition.ui?.panels, [MINI_CHAUFFERIE_PANEL_ID]: sections },
      labels: { ...baseDefinition.ui?.labels, [MINI_CHAUFFERIE_PANEL_ID]: MINI_CHAUFFERIE_PANEL_LABEL },
      tabOrder,
    },
  };
  miniDefinitions.set(baseDefinition, definition);
  return definition;
}

function parseProvenances(rows) {
  return (rows || []).flatMap(row => {
    try {
      const details = JSON.parse(row.details_json || 'null');
      return details && typeof details === 'object' ? [{ ...row, details }] : [];
    } catch { return []; }
  });
}

/**
 * Lecture seule, avec connexion injectée pour les exports et les tests.
 * Une nouvelle préparation du local ne change jamais une visite déjà figée.
 * L'identifiant distant seul ne permet pas de reconnaître MINI-CHAUFFERIE.
 */
export async function lireContexteTrameVisite(db, visite) {
  if (!visite?.id) return null;
  const rows = await db.getAllAsync(`SELECT origine,details_json,importe_le FROM provenances
    WHERE entite_type='visite' AND entite_id=? AND origine IN ('api_symfony','import_excel','copie_locale')
    ORDER BY importe_le DESC`, [visite.id]);
  const provenances = parseProvenances(rows);
  const sourceTypes = Number(visite.api_is_historical) === 1
    ? ['imported_latest_visit', 'upload_binding', 'preparation_visite']
    : ['upload_binding', 'preparation_visite', 'imported_latest_visit'];
  for (const sourceType of sourceTypes) {
    const frozen = provenances.find(row => row.origine === 'api_symfony'
      && row.details.sourceType === sourceType && row.details.trame
      && typeof row.details.trame === 'object');
    if (!frozen) continue;
    const selectedId = remoteId(visite.api_remote_trame_id);
    const frozenId = remoteId(frozen.details.trame.id);
    // Un rattachement incohérent ne doit pas activer un autre formulaire.
    if (selectedId && frozenId && selectedId !== frozenId) return { origine: 'api_symfony', trame: null, incompatible: true };
    return { origine: 'api_symfony', sourceType, trame: frozen.details.trame };
  }

  // Seule une annexe MINI validée à l'import crée ce marqueur. Une vraie
  // référence Intranet, même non MINI, a toujours priorité sur le classeur.
  const local = provenances.find(row => ['import_excel', 'copie_locale'].includes(row.origine)
    && (row.origine !== 'copie_locale' || row.details.sourceType === 'visit_template_copy')
    && row.details.miniChaufferie?.version === 1
    && isMiniChaufferieTrame(row.details.miniChaufferie));
  return local ? { origine: local.origine, trame: local.details.miniChaufferie } : null;
}

export async function lireTramePourVisite(db, visite) {
  const baseDefinition = obtenirTrame(visite?.trame_id || DEFAULT_TRAME_ID);
  if (baseDefinition.id !== DEFAULT_TRAME_ID || !visite?.id) return baseDefinition;
  const contexte = await lireContexteTrameVisite(db, visite);
  return obtenirTramePourVisite(baseDefinition, contexte?.trame);
}
