/**
 * Applicabilité de l'ECS dans une visite. Le choix reste un champ de la trame :
 * aucune donnée, remarque historique ou installation n'est supprimée.
 * Une réponse vide / inconnue ne vaut jamais absence d'ECS.
 */
import { canonicalKnownCode } from './intranetStorageAliases.js';

const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function isEcsPresenceField(fieldOrKey) {
  const field = typeof fieldOrKey === 'object' && fieldOrKey ? fieldOrKey : { cle: fieldOrKey };
  return field.semanticKey === 'production.ecs.type'
    || ['production ecs', 'presence ecs', 'presence d ecs', 'production eau chaude sanitaire']
      .includes(norm(field.cle));
}

export function isExplicitNoEcs(value) {
  const text = norm(value);
  return ['non', 'aucun', 'aucune', 'absent', 'absente', 'absence', 'neant', 'sans objet', 's o', 'so',
    'pas d ecs', 'pas de ecs', 'sans ecs', 'aucune ecs', 'ecs absent', 'ecs absente', 'ecs non presente',
    'absence d ecs', 'pas de production ecs', 'absence de production ecs', 'pas d eau chaude sanitaire',
    'sans eau chaude sanitaire'].includes(text);
}

export function hasEcsForVisit(fields = []) {
  const entryRow = ([key, value]) => {
    const text = String(key), separator = text.indexOf('||');
    const identity = separator < 0 ? { cle: text }
      : { section_code: text.slice(0, separator), cle: text.slice(separator + 2) };
    return typeof value === 'object' && value ? { ...identity, ...value } : { ...identity, valeur: value };
  };
  const rows = fields instanceof Map
    ? [...fields].map(entryRow)
    : Array.isArray(fields) ? fields
      : Object.entries(fields || {}).map(entryRow);
  const presence = rows.filter(row => isEcsPresenceField(row));
  const fieldKey = row => JSON.stringify([canonicalKnownCode(row.section_code), row.cle]);
  const canonicalFields = new Set(presence.filter(row => row.section_code
    && row.section_code === canonicalKnownCode(row.section_code)).map(fieldKey));
  const choices = presence.filter(row => !row.section_code
      || row.section_code === canonicalKnownCode(row.section_code)
      || !canonicalFields.has(fieldKey(row)))
    .map(row => String(row.valeur ?? '').trim()).filter(value => value && value !== '/');
  // La saisie canonique prime uniquement sur son propre alias historique.
  // Des champs distincts contradictoires conservent l'accès aux données.
  return !choices.length || choices.some(value => !isExplicitNoEcs(value));
}

export function isEcsRelated(...values) {
  return values.some(value => /\becs\b|\beau chaude sanitaire\b/.test(norm(value)));
}

/** Un équipement chauffage + ECS reste applicable au chauffage. */
export function isEcsOnlyContent(...values) {
  const text = values.map(norm).join(' ');
  return isEcsRelated(text) && !/\b(chauffage|radiateurs?|plancher chauffant)\b/.test(text);
}

export function isEcsFieldApplicable(panelId, section, field, ecsPresent = true) {
  if (ecsPresent || isEcsPresenceField(field)) return true;
  if (isEcsOnlyContent(panelId) || isEcsOnlyContent(section)) return false;
  if (isEcsOnlyContent(field?.cle, field?.semanticKey)) return false;
  // Ce libellé historique appartient au bloc Production ECS de l'ICPE.
  if (panelId === 'p-infos' && norm(section) === 'description des principaux equipements'
      && norm(field?.cle) === 'puissance volume nb de plaques') return false;
  return true;
}

export function filterEcsSections(panelId, sections, ecsPresent = true) {
  if (ecsPresent) return sections || {};
  return Object.fromEntries(Object.entries(sections || {}).map(([section, fields]) => [
    section, (fields || []).filter(field => isEcsFieldApplicable(panelId, section, field, false)),
  ]).filter(([, fields]) => fields.length));
}

export function filterEcsTabOrder(order, panels, ecsPresent = true) {
  if (ecsPresent) return order || [];
  const applicable = (order || []).filter(panelId => panelId === 'SEP'
    || (!isEcsOnlyContent(panelId)
      && (!panels?.[panelId] || Object.keys(filterEcsSections(panelId, panels[panelId], false)).length > 0)));
  return applicable.filter((panelId, index) => panelId !== 'SEP'
    || (index > 0 && index < applicable.length - 1 && applicable[index - 1] !== 'SEP'));
}
