/**
 * Retrouver ses Missions (07/12/2026) : avec des dizaines de Missions, la
 * recherche doit trouver par client, site, type, référence ou année, sans
 * souci d'accents ni d'ordre des mots (« bailleur cee 2025 »). Fonctions pures.
 */

export const normaliser = (v) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').trim();

const annee = (v) => (/^(\d{4})-/.exec(String(v || '')) || [])[1] || '';

/** Texte cherchable d'une Mission. */
export function texteMission(m, typeLabel = () => '') {
  return normaliser([
    m?.label, m?.client_name, typeLabel(m), m?.family, m?.type, m?.reference, m?.site_names, m?.responsible_name,
    annee(m?.start_date), annee(m?.created_at), annee(m?.last_visit_at),
  ].filter(Boolean).join(' '));
}

/** Missions dont le texte contient tous les mots de la recherche, dans n'importe quel ordre. */
export function rechercherMissions(missions, query, typeLabel) {
  const mots = normaliser(query).split(/\s+/).filter(Boolean);
  const list = Array.isArray(missions) ? missions : [];
  if (!mots.length) return list;
  return list.filter((m) => {
    const texte = texteMission(m, typeLabel);
    return mots.every((mot) => texte.includes(mot));
  });
}

/** Types présents dans la liste, du plus employé au moins employé : [{ type, label, count }]. */
export function typesPresents(missions, typeLabel = (m) => m?.type) {
  const map = new Map();
  for (const m of Array.isArray(missions) ? missions : []) {
    if (!m?.type) continue;
    const row = map.get(m.type) || { type: m.type, label: typeLabel(m) || m.type, count: 0 };
    row.count += 1;
    map.set(m.type, row);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'));
}
