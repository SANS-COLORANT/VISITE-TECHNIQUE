/**
 * Chaufferie vivante : modèle pur (testable sous Node).
 * Symboles = équipements de la Mission, tuyaux = relations entre équipements,
 * valeurs = dernières mesures de chaque équipement. Rien de neuf en base :
 * le pictogramme choisi vit dans properties_json.plantIcon de l'équipement.
 */

export const PLANT_SYMBOLS = Object.freeze([
  { key: 'boiler', label: 'Chaudière', words: ['chaudiere', 'generateur', 'bruleur'] },
  { key: 'pump', label: 'Pompe', words: ['pompe', 'circulateur'] },
  { key: 'valve', label: 'Vanne', words: ['vanne', 'robinet', 'clapet'] },
  { key: 'exchanger', label: 'Échangeur', words: ['echangeur', 'sous station', 'sst'] },
  { key: 'tank', label: 'Ballon / bouteille', words: ['ballon', 'bouteille', 'preparateur', 'ecs'] },
  { key: 'expansion', label: 'Vase d’expansion', words: ['vase', 'expansion'] },
  { key: 'sensor', label: 'Sonde', words: ['sonde', 'capteur', 'thermometre'] },
  { key: 'meter', label: 'Compteur', words: ['compteur', 'calorimetre', 'debitmetre'] },
  { key: 'heatpump', label: 'PAC / groupe froid', words: ['pac', 'pompe a chaleur', 'groupe froid'] },
  { key: 'generic', label: 'Autre équipement', words: [] },
]);

export const LINK_KINDS = Object.freeze([
  ['feeds', 'Départ / alimente', 'hot'],
  ['return', 'Retour', 'cold'],
  ['measures', 'Mesure / sonde', 'signal'],
  ['controls', 'Commande', 'signal'],
]);

const norm = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const parse = (raw, fallback) => { try { return raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : fallback; } catch { return fallback; } };

export function symbolFor(equipment = {}) {
  const props = parse(equipment.properties_json, {}) || {};
  if (PLANT_SYMBOLS.some((s) => s.key === props.plantIcon)) return props.plantIcon;
  const text = ` ${norm(equipment.type)} `;
  // Les libellés les plus longs d'abord (« pompe à chaleur » avant « pompe »).
  const candidates = PLANT_SYMBOLS.flatMap((s) => s.words.map((w) => [w, s.key])).sort((a, b) => b[0].length - a[0].length);
  return candidates.find(([w]) => text.includes(` ${w}`))?.[1] || 'generic';
}

export function withPlantIcon(propertiesJson, icon) {
  const props = parse(propertiesJson, {}) || {};
  return { ...props, plantIcon: icon };
}

export function pipeKind(relationType) {
  const t = String(relationType || '').toLowerCase();
  if (t.includes('return') || t.includes('retour')) return 'cold';
  if (t.includes('measure') || t.includes('control') || t.includes('commande') || t.includes('mesure')) return 'signal';
  return 'hot';
}

/** Dernière valeur de chaque type de mesure, par équipement ; anomalie remontée. */
export function latestValues(measures = []) {
  const out = new Map();
  const sorted = [...measures].sort((a, b) => String(b.measured_at || b.created_at || '').localeCompare(String(a.measured_at || a.created_at || '')));
  for (const m of sorted) {
    if (!m.equipment_id) continue;
    const list = out.get(m.equipment_id) || [];
    const key = norm(m.type);
    if (list.some((v) => v.key === key)) continue;
    list.push({ key, type: m.type || 'Mesure', value: m.value_number ?? m.value_text ?? null, unit: m.unit || '', at: m.measured_at || m.created_at || null, alert: m.anomaly_status === 'to_check' });
    out.set(m.equipment_id, list);
  }
  return out;
}

export function formatValue(v) {
  if (v.value === null || v.value === undefined || v.value === '') return '—';
  const n = Number(v.value);
  const text = Number.isFinite(n) ? String(Math.round(n * 100) / 100).replace('.', ',') : String(v.value);
  return v.unit ? `${text} ${v.unit}` : text;
}

/** Valeurs à afficher sur le schéma : choix de l'utilisateur, sinon les deux plus récentes. */
export function shownValues(values = [], chosen = null) {
  if (Array.isArray(chosen)) return values.filter((v) => chosen.includes(v.key));
  return values.slice(0, 2);
}

/**
 * Dessin automatique en colonnes, dans le sens de l'eau : production à gauche,
 * puis chaque équipement une colonne après celui qui l'alimente. Les sondes et
 * commandes se rangent à côté de ce qu'elles mesurent. Positions en fractions.
 */
export function layoutPlant(equipment = [], relations = [], { overrides = {} } = {}) {
  const ids = equipment.map((e) => e.id);
  const hot = relations.filter((r) => pipeKind(r.relation_type) === 'hot' && ids.includes(r.source_equipment_id) && ids.includes(r.target_equipment_id));
  const incoming = new Map(ids.map((id) => [id, 0]));
  for (const r of hot) incoming.set(r.target_equipment_id, incoming.get(r.target_equipment_id) + 1);
  const depth = new Map();
  const queue = ids.filter((id) => incoming.get(id) === 0 && symbolFor(equipment.find((e) => e.id === id)) !== 'sensor');
  for (const id of queue) depth.set(id, 0);
  for (let i = 0; i < queue.length; i += 1) {
    const id = queue[i];
    for (const r of hot.filter((x) => x.source_equipment_id === id)) {
      const next = (depth.get(id) || 0) + 1;
      if (!depth.has(r.target_equipment_id) || depth.get(r.target_equipment_id) < next) {
        if (next > ids.length) continue; // boucle : on n'avance plus
        depth.set(r.target_equipment_id, next);
        queue.push(r.target_equipment_id);
      }
    }
  }
  // Sondes / commandes : colonne de ce qu'elles mesurent ; isolées : dernière colonne.
  for (const e of equipment) {
    if (depth.has(e.id)) continue;
    const link = relations.find((r) => r.source_equipment_id === e.id && depth.has(r.target_equipment_id))
      || relations.find((r) => r.target_equipment_id === e.id && depth.has(r.source_equipment_id));
    const other = link ? (link.source_equipment_id === e.id ? link.target_equipment_id : link.source_equipment_id) : null;
    depth.set(e.id, other !== null ? depth.get(other) : null);
  }
  const maxDepth = Math.max(0, ...[...depth.values()].filter((d) => d !== null));
  for (const [id, d] of depth) if (d === null) depth.set(id, maxDepth + 1);
  const columns = Math.max(1, ...[...depth.values()]) + 1;
  const byColumn = new Map();
  for (const e of equipment) byColumn.set(depth.get(e.id), [...(byColumn.get(depth.get(e.id)) || []), e.id]);
  const pos = new Map();
  for (const [col, list] of byColumn) {
    list.forEach((id, k) => pos.set(id, { x: 0.1 + (0.8 * (col + 0.5)) / columns, y: 0.14 + (0.72 * (k + 0.5)) / list.length }));
  }
  for (const [id, xy] of Object.entries(overrides || {})) {
    if (pos.has(id) && Number.isFinite(xy?.x) && Number.isFinite(xy?.y)) pos.set(id, { x: Math.max(0.04, Math.min(0.96, xy.x)), y: Math.max(0.04, Math.min(0.96, xy.y)), manual: true });
  }
  return pos;
}

/**
 * Tuyau orthogonal entre deux points (pixels) : horizontal, vertical au milieu, horizontal.
 * offset : départ et retour dessinés en lignes parallèles (au lieu de se superposer).
 */
export function pipePath(a, b, offset = 0) {
  const mx = Math.round((a.x + b.x) / 2) + offset;
  return `M${a.x} ${a.y + offset} H${mx} V${b.y + offset} H${b.x}`;
}

export const PIPE_OFFSET = Object.freeze({ hot: -9, cold: 9, signal: 0 });

export function plantPrefKey(missionId) {
  return `mission.plant.view:${missionId}`;
}
