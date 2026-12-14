/**
 * Présentation des remarques. Les textes saisis restent intacts dans SQLite :
 * la ponctuation finale et le contexte sont préparés sur une copie d'affichage.
 */
import { candidateSectionCodes } from './intranetStorageAliases.js';

const text = value => String(value ?? '').trim();
const norm = value => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const PANEL_LABELS = Object.freeze({
  'p-conf-local': 'Conformité du local',
  'p-conf-energie': 'Conformité énergie',
  'p-conf-chauffage': 'Conformité chauffage',
  'p-conf-ecs': 'Conformité ECS',
  'p-conf-adouc': 'Conformité adoucisseur',
});

export function texteRemarqueSansPointFinal(value) {
  return text(value).replace(/\.+$/, '').trimEnd();
}

/** Retrouve la rubrique réelle de la trame, sans déduire un équipement par son nom. */
export function libelleControleRemarque(controleKey, definition) {
  const parts = text(controleKey).split('||');
  const dynamic = parts[0] === 'remar' && parts.length >= 6;
  const code = dynamic ? parts[4] : parts[0];
  const cle = dynamic ? parts.slice(5).join('||') : parts.slice(1).join('||');
  if (!cle) return '';
  for (const [panelId, sections] of Object.entries(definition?.ui?.panels || {})) {
    if (dynamic && panelId !== parts[3]) continue;
    for (const [section, fields] of Object.entries(sections || {})) {
      const field = (fields || []).find(f => f.cle === cle);
      if (!field) continue;
      const codes = candidateSectionCodes(definition, panelId, section, field);
      if (!codes.includes(code) && !(dynamic && section.toLowerCase().replace(/[^a-z0-9]+/g, '_') === code)) continue;
      const panel = PANEL_LABELS[panelId] || definition.ui.labels?.[panelId] || '';
      // « Autres » ou « Général » ne précise pas l'organe concerné.
      const rubrique = /^(autres?|general|controles?|conformite)$/.test(norm(section)) ? '' : section;
      const labels = [panel, rubrique, field.label || field.displayLabel || cle].filter(Boolean);
      return labels.filter((value, i) => !labels.slice(0, i).some(previous => norm(previous) === norm(value))).join(' · ');
    }
  }
  return cle;
}

/** Respecte un rattachement personnalisé ; complète les anciens libellés réduits à « Type »/« Présence ». */
export function libelleRemarque(remarque, definition) {
  const reference = text(remarque?.reference_libelle);
  const key = text(remarque?.controle_key);
  const field = key.split('||').slice(-1)[0];
  if (reference && reference !== field && reference !== 'equipement' && reference !== 'item') return reference;
  return libelleControleRemarque(key, definition) || reference || text(remarque?.poste) || 'Réserve';
}

export function remarquePourExport(remarque, definition) {
  const reference = libelleRemarque(remarque, definition);
  const prestation = texteRemarqueSansPointFinal(remarque?.prestation);
  // Les reprises historiques portent déjà leur contexte d'origine et leur
  // traitement. Il ne faut pas leur inventer un nouveau contrôle courant.
  const controleCourant = remarque?.controle_key && remarque.reference_type !== 'reserve_historique';
  const avecContexte = controleCourant && reference && prestation &&
    !norm(prestation).startsWith(norm(reference));
  return { ...remarque, reference_libelle: reference,
    prestation: avecContexte ? `${reference} — ${prestation}` : prestation };
}

/**
 * Seulement pour une présélection choisie par le technicien, jamais pour un
 * texte libre ou une visite existante. La réserve métier est l'action source.
 */
export function actionPourPreset(preset, label = 'ce contrôle') {
  const action = texteRemarqueSansPointFinal(preset?.reserve || preset?.prestation || preset?.commentaire);
  if (/^absence de vase d['’]expansion$/i.test(action)) return "Ajouter un vase d'expansion";
  if (!action || /^(?:(?:.+?)\s*:\s*)?(?:anomalie (?:constatée,?\s*)?(?:intervention )?à préciser|intervention à préciser)$/i.test(action) || /^Anomalie constatée sur .+ — à préciser$/i.test(action))
    return `Préciser l'action corrective pour ${text(label) || 'ce contrôle'}`;
  return action;
}

export function presetsAvecActions(presets = {}, label) {
  return { ...presets, 'N.S': (presets['N.S'] || []).map(preset => {
    const action = actionPourPreset(preset, label);
    return { ...preset, commentaire: action, reserve: action };
  }) };
}
