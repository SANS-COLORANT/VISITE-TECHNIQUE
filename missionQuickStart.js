/**
 * Démarrage d'une Mission en trois touches : Quoi → Où (facultatif) → C'est parti.
 * Module pur (testable sous Node) : intentions de terrain, rapprochement d'un
 * objet écrit librement vers le type le plus proche, rangée « Comme d'habitude ».
 * On ne demande jamais un profil : on part de ce que la personne fait maintenant.
 */

// Chaque intention propose un type par défaut et quelques variantes proches.
export const QUICK_INTENTS = Object.freeze([
  { key: 'chantier', label: 'Je visite un chantier', icon: 'journey', types: ['det_chantier', 'moe_travaux', 'amo_travaux'] },
  { key: 'chaufferie', label: 'Nouvelle chaufferie', icon: 'flame', types: ['chaufferie_neuve', 'commissioning'] },
  { key: 'reseau', label: 'Réseau enterré', icon: 'network', types: ['reseau_enterre'] },
  { key: 'reception', label: 'Je réceptionne', icon: 'done', types: ['opr_reception', 'levee_reserves', 'passation_travaux_exploitant'] },
  { key: 'diagnostic', label: 'Je diagnostique', icon: 'gauge', types: ['audit_technique', 'diagnostic_chaufferie_ss', 'audit_energetique', 'diagnostic_cible'] },
  { key: 'releve', label: 'Je relève avant travaux', icon: 'layout', types: ['etude_renovation', 'inventaire_patrimonial', 'etude_cvc'] },
  { key: 'mesure', label: 'Je mesure', icon: 'meter', types: ['campagne_mesures', 'campagne_technique'] },
  { key: 'controle', label: 'Je contrôle une installation', icon: 'control', types: ['controle_exploitation', 'assistance_p2_p3', 'expertise_sinistre', 'controle_reglementaire'] },
]);

const norm = (value) => String(value || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Mots du terrain → type, en plus des libellés des types eux-mêmes.
const KEYWORDS = Object.freeze([
  ['reseau_enterre', ['reseau', 'tranchee', 'enterre', 'canalisation', 'rcu', 'chaleur urbain', 'troncon', 'regard', 'soudure']],
  ['chaufferie_neuve', ['nouvelle chaufferie', 'chaufferie neuve', 'creation chaufferie', 'sous station neuve', 'remplacement chaudiere']],
  ['opr_reception', ['opr', 'reception', 'reserves']],
  ['levee_reserves', ['levee']],
  ['det_chantier', ['chantier', 'det', 'suivi travaux']],
  ['commissioning', ['mise en service', 'commissioning']],
  ['campagne_mesures', ['mesure', 'sonde', 'enregistreur', 'debitmetre', 'comptage']],
  ['inventaire_patrimonial', ['inventaire', 'cee', 'plaque']],
  ['etude_renovation', ['cctp', 'releve', 'avant travaux', 'renovation']],
  ['expertise_sinistre', ['sinistre', 'expertise', 'degat', 'fuite']],
  ['controle_exploitation', ['p2', 'exploitation', 'controle']],
  ['audit_energetique', ['audit energetique', 'energie']],
  ['diagnostic_ecs', ['ecs', 'eau chaude', 'legionelle']],
  ['diagnostic_ventilation_cta', ['vmc', 'cta', 'ventilation']],
  ['diagnostic_climatisation_pac', ['pac', 'clim', 'climatisation', 'pompe a chaleur']],
  ['diagnostic_gtb', ['gtb', 'gtc', 'regulation', 'supervision']],
]);

/** Type le plus proche d'un objet écrit librement ; null si rien de sûr (fiche vide, rien d'imposé). */
export function guessMissionType(text, families = []) {
  const q = ` ${norm(text)} `;
  if (!q.trim()) return null;
  let best = null;
  let bestScore = 0;
  const consider = (type, score) => { if (score > bestScore) { best = type; bestScore = score; } };
  for (const [type, words] of KEYWORDS) {
    for (const word of words) if (q.includes(` ${word} `) || q.includes(` ${word}`)) consider(type, 2 + word.split(' ').length);
  }
  for (const family of families) {
    for (const [type, label] of family.types || []) {
      const words = norm(label).split(' ').filter((w) => w.length > 3);
      const hits = words.filter((w) => q.includes(` ${w}`)).length;
      if (hits) consider(type, hits * 1.5);
    }
  }
  return bestScore >= 2.5 ? best : null;
}

export function familyOfType(type, families = []) {
  return families.find((family) => (family.types || []).some(([key]) => key === type))?.key || null;
}

/**
 * Rangée « Comme d'habitude » : modèles les plus utilisés puis derniers types utilisés,
 * sans doublon, au plus `limit`. Les tuiles d'intention, elles, ne bougent jamais.
 */
export function buildHabitRow({ missions = [], models = [], limit = 3 } = {}) {
  const out = [];
  const seen = new Set();
  const sortedModels = [...models].sort((a, b) => (Number(b.use_count || 0) - Number(a.use_count || 0))
    || String(b.last_used_at || b.updated_at || '').localeCompare(String(a.last_used_at || a.updated_at || '')));
  for (const model of sortedModels) {
    if (out.length >= limit) break;
    if (!Number(model.use_count || 0)) continue;
    const key = `model:${model.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ key, kind: 'model', modelId: model.id, type: model.type || null, family: model.family || null, label: model.label });
  }
  const sortedMissions = [...missions].sort((a, b) => String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || '')));
  for (const mission of sortedMissions) {
    if (out.length >= limit) break;
    if (!mission.type) continue;
    const key = `type:${mission.type}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ key, kind: 'type', type: mission.type, family: mission.family || null, fromMissionId: mission.id, label: null });
  }
  return out;
}

/**
 * Sites saisis dans la touche 2 : lignes vides ignorées, noms et clients nettoyés.
 * Le client de la Mission n'est fixé que si tous les sites partagent le même client.
 */
export function planQuickSites(rows = []) {
  const sites = rows
    .map((row) => ({ name: String(row?.name || '').trim(), client: String(row?.client || '').trim(), siteId: row?.siteId || null }))
    .filter((row) => row.name || row.siteId);
  const clients = [...new Set(sites.map((row) => row.client.toLocaleLowerCase('fr')).filter(Boolean))];
  const shared = clients.length === 1 && sites.every((row) => row.client) ? sites[0].client : null;
  return { sites, missionClient: shared };
}

export function defaultMissionLabel(typeLabel, sites = [], date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
  const where = sites[0]?.name ? ` · ${sites[0].name}${sites.length > 1 ? ` +${sites.length - 1}` : ''}` : '';
  return `${typeLabel || 'Mission'}${where} · ${day}`;
}
