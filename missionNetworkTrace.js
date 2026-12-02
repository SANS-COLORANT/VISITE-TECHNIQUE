/**
 * Tracé de réseau : modèle pur (testable sous Node).
 * Le tracé est une chaîne ordonnée nœud · tronçon · nœud · tronçon · nœud…
 * - nœud (node) : sous-station, regard, vanne, coude, point de purge ;
 * - tronçon (segment) : longueur, DN, état, essai de pression.
 * buildTrace calcule le chaînage cumulé ; buildProfile le profil en long
 * (profondeur aux nœuds) et repère les points bas (purge / vidange à prévoir).
 */

export const NODE_TYPES = Object.freeze([
  ['sst', 'Sous-station', 'building'],
  ['manhole', 'Regard / chambre', 'location'],
  ['valve', 'Vanne', 'tools'],
  ['elbow', 'Coude / changement de direction', 'route'],
  ['drain', 'Point de purge / vidange', 'water'],
]);

export const SEGMENT_TEST_RESULTS = Object.freeze([
  ['ok', 'Conforme'],
  ['ko', 'Non conforme'],
  ['todo', 'Non réalisé'],
]);

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Normalise l'ordre (nœud, tronçon, nœud…) et calcule le chaînage cumulé (m). */
export function buildTrace(rows = []) {
  const sorted = [...rows].sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
  let chainage = 0;
  let unknownLength = false;
  return sorted.map((row, index) => {
    const item = { ...row, index, length_m: num(row.length_m), depth_m: num(row.depth_m), test_pressure_bar: num(row.test_pressure_bar) };
    if (row.item_kind === 'segment') {
      item.from = chainage;
      if (item.length_m === null) unknownLength = true;
      chainage += item.length_m ?? 0;
      item.to = chainage;
    } else {
      item.chainage = chainage;
    }
    item.approximate = unknownLength;
    return item;
  });
}

export function traceTotals(trace = []) {
  const segments = trace.filter((i) => i.item_kind === 'segment');
  const length = segments.reduce((sum, s) => sum + (s.length_m || 0), 0);
  const byStatus = {};
  for (const s of segments) byStatus[s.status || 'none'] = (byStatus[s.status || 'none'] || 0) + (s.length_m || 0);
  return { length, segments: segments.length, nodes: trace.length - segments.length, byStatus, testsKo: segments.filter((s) => s.test_result === 'ko').length };
}

/**
 * Profil en long : points (chaînage, profondeur) des nœuds renseignés.
 * Point bas = nœud plus profond que ses deux voisins renseignés (purge à prévoir).
 */
export function buildProfile(trace = []) {
  const points = trace.filter((i) => i.item_kind !== 'segment' && i.depth_m !== null && i.depth_m !== undefined)
    .map((i) => ({ id: i.id, label: i.label, chainage: i.chainage, depth: i.depth_m }));
  const lows = points.filter((p, k) => k > 0 && k < points.length - 1 && p.depth > points[k - 1].depth && p.depth > points[k + 1].depth).map((p) => p.id);
  const maxDepth = points.reduce((m, p) => Math.max(m, p.depth), 0);
  return { points, lows, maxDepth };
}

/** Nouveaux numéros d'ordre espacés (10, 20, 30…) après insertion ou suppression. */
export function renumber(items = []) {
  return items.map((item, index) => ({ id: item.id, sort_order: (index + 1) * 10 }));
}

/** Coupe un tronçon en deux : longueurs moitié / moitié (arrondies au décimètre). */
export function splitLength(length) {
  const l = num(length);
  if (l === null) return [null, null];
  const first = Math.round((l / 2) * 10) / 10;
  return [first, Math.round((l - first) * 10) / 10];
}

/**
 * Suppression d'un nœud : il disparaît avec le tronçon qui le suit (ou le précède
 * s'il est le dernier) ; la longueur supprimée s'ajoute au tronçon conservé.
 */
export function planNodeRemoval(trace = [], nodeId) {
  const index = trace.findIndex((i) => i.id === nodeId);
  if (index < 0 || trace[index].item_kind === 'segment') return null;
  const before = trace[index - 1]?.item_kind === 'segment' ? trace[index - 1] : null;
  const after = trace[index + 1]?.item_kind === 'segment' ? trace[index + 1] : null;
  if (!before && !after) return { remove: [trace[index].id], keep: null, length: null };
  if (before && after) {
    const length = (before.length_m === null && after.length_m === null) ? null : (before.length_m || 0) + (after.length_m || 0);
    return { remove: [trace[index].id, after.id], keep: before.id, length };
  }
  const seg = after || before;
  return { remove: [trace[index].id, seg.id], keep: null, length: null };
}

export function nodeTypeLabel(type) {
  return NODE_TYPES.find(([key]) => key === type)?.[1] || 'Nœud';
}
