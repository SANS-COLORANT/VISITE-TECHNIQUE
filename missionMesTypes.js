/**
 * Création de Mission épurée (06/12/2026) : les types que l'utilisateur emploie
 * déjà passent en premier ; les autres restent repliés sous « Autres types ».
 * Fonction pure, testée sans SQLite.
 */

/**
 * @param rows lignes { family, type, n, last } lues dans la table missions
 * @param families MISSION_FAMILIES
 * @returns [{ family, type, label, count }] du plus employé au moins employé
 */
export function mesTypesMission(rows, families, max = 6) {
  const known = new Map();
  for (const family of families || []) {
    for (const [key, label] of family.types || []) known.set(key, { family: family.key, label });
  }
  const out = [];
  const seen = new Set();
  const sorted = (Array.isArray(rows) ? rows : [])
    .filter((row) => row && known.has(row.type))
    .slice()
    .sort((a, b) => (Number(b.n) || 0) - (Number(a.n) || 0) || String(b.last || '').localeCompare(String(a.last || '')));
  for (const row of sorted) {
    if (seen.has(row.type)) continue;
    seen.add(row.type);
    const def = known.get(row.type);
    out.push({ family: def.family, type: row.type, label: def.label, count: Number(row.n) || 0 });
    if (out.length >= max) break;
  }
  return out;
}
