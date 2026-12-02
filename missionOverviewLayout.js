/**
 * Vue d'ensemble d'une Mission : constellation Mission → sites → zones → objets.
 * Module pur (testable sous Node).
 * - buildOverviewGraph : nœuds et liens à partir des données SQLite, statut le
 *   plus grave remonté vers les parents (objet → zone → site → Mission) ;
 * - layoutOverview : dessin radial automatique ; une position posée à la main
 *   (fraction de largeur / hauteur) remplace le calcul et n'est jamais écrasée ;
 * - au-delà de LOD_MAX_NODES, les objets se regroupent dans leur zone (badge).
 */

export const STATUS_RANK = Object.freeze({ todo: 0, ok: 1, warn: 2, bad: 3 });
export const LOD_MAX_NODES = 60;

const BAD_STATES = new Set(['hs', 'mauvais', 'to_redo_bad']);
const WARN_STATES = new Set(['degrade', 'to_redo']);
const OK_STATES = new Set(['bon', 'correct', 'tested', 'backfilled', 'commissioned']);

export function worstStatus(a, b) {
  return (STATUS_RANK[b] ?? 0) > (STATUS_RANK[a] ?? 0) ? b : a;
}

function pointStatus(point) {
  const urgent = /urgent|bloquant/i.test(String(point.priority || ''));
  if (point.type === 'reserve' && urgent) return 'bad';
  return 'warn';
}

function equipmentStatus(eq, stateColors = {}) {
  const color = stateColors[eq.state];
  if (color === 'bad') return 'bad';
  if (color === 'warn') return 'warn';
  if (color === 'ok') return 'ok';
  if (BAD_STATES.has(eq.state)) return 'bad';
  if (WARN_STATES.has(eq.state)) return 'warn';
  if (OK_STATES.has(eq.state)) return 'ok';
  return 'todo';
}

/**
 * @param stateColors map state key → 'ok' | 'warn' | 'bad' | … (vocabulaire de l'utilisateur)
 * @param kindLabel   (kind) => libellé lisible du niveau / de la zone
 */
export function buildOverviewGraph({ mission = {}, sites = [], locations = [], equipment = [], points = [], stateColors = {}, kindLabel = (k) => k || '' } = {}) {
  const nodes = new Map();
  const edges = [];
  const missionId = `mission:${mission.id || 'm'}`;
  nodes.set(missionId, { id: missionId, kind: 'mission', refId: mission.id || null, parentId: null, label: mission.label || 'Mission', sub: '', status: 'todo', count: 0 });
  for (const site of sites) {
    const id = `site:${site.id}`;
    nodes.set(id, { id, kind: 'site', refId: site.id, parentId: missionId, label: site.name || 'Site', sub: '', status: 'todo', count: 0 });
    edges.push([missionId, id]);
  }
  for (const loc of locations) {
    const id = `location:${loc.id}`;
    const parentId = loc.parent_location_id ? `location:${loc.parent_location_id}` : `site:${loc.site_id}`;
    nodes.set(id, { id, kind: 'location', refId: loc.id, siteId: loc.site_id, parentId, label: loc.label || 'Zone', sub: kindLabel(loc.kind), kindKey: loc.kind || null, status: 'todo', count: 0 });
  }
  for (const node of nodes.values()) if (node.kind === 'location' && !nodes.has(node.parentId)) node.parentId = `site:${node.siteId}`;
  for (const node of nodes.values()) if (node.kind === 'location') edges.push([node.parentId, node.id]);
  for (const eq of equipment) {
    const id = `equipment:${eq.id}`;
    const parentId = eq.location_id && nodes.has(`location:${eq.location_id}`) ? `location:${eq.location_id}` : `site:${eq.site_id}`;
    if (!nodes.has(parentId)) continue;
    nodes.set(id, { id, kind: 'equipment', refId: eq.id, siteId: eq.site_id, parentId, label: eq.type || 'Objet', sub: [eq.brand, eq.model].filter(Boolean).join(' '), stateKey: eq.state || null, status: equipmentStatus(eq, stateColors), count: 0 });
    edges.push([parentId, id]);
  }
  // Points ouverts : rattachés à l'objet, sinon à la zone, sinon au site.
  for (const point of points) {
    if (['closed', 'no_follow_up', 'cancelled'].includes(point.status)) continue;
    const target = (point.equipment_id && nodes.get(`equipment:${point.equipment_id}`))
      || (point.location_id && nodes.get(`location:${point.location_id}`))
      || (point.site_id && nodes.get(`site:${point.site_id}`))
      || nodes.get(missionId);
    target.status = worstStatus(target.status, pointStatus(point));
    target.count += 1;
  }
  // Remontée du statut le plus grave et du nombre de points vers les parents.
  const depth = (node) => { let d = 0; let p = node; while (p?.parentId) { d += 1; p = nodes.get(p.parentId); } return d; };
  const ordered = [...nodes.values()].sort((a, b) => depth(b) - depth(a));
  for (const node of ordered) {
    const parent = node.parentId ? nodes.get(node.parentId) : null;
    if (!parent) continue;
    if (node.status !== 'todo') parent.status = worstStatus(parent.status === 'todo' ? 'ok' : parent.status, node.status);
    parent.descendantPoints = (parent.descendantPoints || 0) + node.count + (node.descendantPoints || 0);
  }
  return { nodes: [...nodes.values()], edges, rootId: missionId };
}

const clamp01 = (v) => Math.max(0.04, Math.min(0.96, v));

/**
 * Positions en fractions (0..1) de la zone de dessin. overrides : { [nodeId]: { x, y } } posés à la main.
 * Renvoie aussi les nœuds masqués par le niveau de détail et le badge de leur parent.
 */
export function layoutOverview(graph, { width = 800, height = 600, overrides = {} } = {}) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const children = new Map();
  for (const n of graph.nodes) if (n.parentId) children.set(n.parentId, [...(children.get(n.parentId) || []), n.id]);
  const lod = graph.nodes.length > LOD_MAX_NODES;
  const hidden = new Set(lod ? graph.nodes.filter((n) => n.kind === 'equipment').map((n) => n.id) : []);
  const aspect = width / Math.max(1, height);
  const pos = new Map();
  const place = (id, x, y) => pos.set(id, { x: clamp01(x), y: clamp01(y) });
  place(graph.rootId, 0.5, 0.5);
  const sites = children.get(graph.rootId) || [];
  const r1 = 0.24;
  sites.forEach((siteId, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, sites.length);
    const sx = 0.5 + (r1 / Math.max(1, aspect)) * Math.cos(angle) * (aspect > 1 ? 1.25 : 1);
    const sy = 0.5 + r1 * Math.sin(angle) * (aspect > 1 ? 1 : 1.2);
    place(siteId, sx, sy);
    const spread = sites.length > 1 ? (2 * Math.PI) / sites.length * 0.8 : Math.PI * 1.6;
    // Place libre : l'angle prévu, sinon de côté, sinon vers l'intérieur, sans sortir du cadre
    // ni se poser sur un élément déjà dessiné (sinon tout s'écrase sur le bord).
    const freeSpot = (p, a, r) => {
      const tries = [a, a + Math.PI / 2, a - Math.PI / 2, a + Math.PI / 4, a - Math.PI / 4, a + Math.PI];
      let fallback = null;
      for (const t of tries) {
        const x = p.x + (r / aspect) * Math.cos(t) * 1.1;
        const y = p.y + r * Math.sin(t);
        const inside = x >= 0.05 && x <= 0.95 && y >= 0.05 && y <= 0.95;
        const clear = [...pos.values()].every((q) => Math.hypot((q.x - x) * aspect, q.y - y) > r * 0.6);
        if (inside && clear) return { x, y, a: t };
        if (inside && !fallback) fallback = { x, y, a: t };
      }
      return fallback || { x: p.x + (r / aspect) * Math.cos(a), y: p.y + r * Math.sin(a), a };
    };
    const placeChildren = (parentId, baseAngle, radius, arc) => {
      const kids = (children.get(parentId) || []).filter((id) => !hidden.has(id));
      const p = pos.get(parentId);
      kids.forEach((kidId, k) => {
        const a = kids.length === 1 ? baseAngle : baseAngle - arc / 2 + (arc * k) / (kids.length - 1);
        const kid = byId.get(kidId);
        const r = kid.kind === 'equipment' ? Math.max(0.07, radius * 0.6) : Math.max(0.09, radius);
        const spot = freeSpot(p, a, r);
        place(kidId, spot.x, spot.y);
        placeChildren(kidId, spot.a, radius * 0.75, Math.min(arc, Math.PI * 0.9));
      });
    };
    placeChildren(siteId, angle, 0.17, spread);
  });
  // Positions posées à la main : prioritaires, jamais recalculées.
  for (const [id, xy] of Object.entries(overrides || {})) {
    if (pos.has(id) && Number.isFinite(xy?.x) && Number.isFinite(xy?.y)) pos.set(id, { x: clamp01(xy.x), y: clamp01(xy.y), manual: true });
  }
  const badges = {};
  for (const id of hidden) { const parent = byId.get(id).parentId; badges[parent] = (badges[parent] || 0) + 1; }
  return { positions: pos, hidden, badges, lod };
}

export function overviewPrefKey(missionId) {
  return `mission.overview.positions:${missionId}`;
}

export function parseOverrides(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!value || typeof value !== 'object') return {};
    const out = {};
    for (const [id, xy] of Object.entries(value)) if (Number.isFinite(xy?.x) && Number.isFinite(xy?.y)) out[id] = { x: xy.x, y: xy.y };
    return out;
  } catch { return {}; }
}
