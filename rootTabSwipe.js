/**
 * Gestes limités aux onglets racine de METRA. Pas de changement de visite ou de données.
 * Quand Missions est actif (verrou LAB), il devient une page du même pager,
 * dans l'ordre du dock : Accueil · Clients · Missions · Réglages.
 */
export const ROOT_TAB_KEYS = Object.freeze(['home', 'clients', 'settings']);
export const ROOT_TAB_KEYS_WITH_MISSIONS = Object.freeze(['home', 'clients', 'missions', 'settings']);
export const ROOT_TAB_ROUTES = Object.freeze({ home: 'Home', clients: 'MetraDirectory', missions: 'Missions', settings: 'Parametres' });
export const ROUTE_ROOT_TABS = Object.freeze({ Home: 'home', MetraDirectory: 'clients', Parametres: 'settings' });

export function rootTabKeys(missionsVisible = false) {
  return missionsVisible ? ROOT_TAB_KEYS_WITH_MISSIONS : ROOT_TAB_KEYS;
}
// Missions n'est un onglet racine que si la fonctionnalité est active.
export function rootTabForRoute(name, missionsVisible = false) {
  if (name === 'Missions') return missionsVisible ? 'missions' : null;
  return ROUTE_ROOT_TABS[name] || null;
}

export function canStartRootSwipe(key, dx, dy, keys = ROOT_TAB_KEYS) {
  const index = keys.indexOf(key);
  if (index < 0 || Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.55) return false;
  return (dx < 0 && index < keys.length - 1) || (dx > 0 && index > 0);
}
export function rootSwipeTarget(key, dx, vx = 0, keys = ROOT_TAB_KEYS) {
  if (Math.abs(dx) < 12 || (Math.abs(dx) < 38 && Math.abs(vx) < 0.65)) return null;
  if(Math.abs(dx)<120&&dx*vx<0 && Math.abs(vx)>.25)return null;
  const index = keys.indexOf(key);
  if (index < 0) return null;
  const direction = dx < 0 ? 1 : -1;
  return keys[index + direction] || null;
}
export function rootSwipeProgress(dx,width=390) {
  // The same fractional page displacement drives the actual page and the dock.
  return Math.max(-1,Math.min(1,-Number(dx||0)/Math.max(1,Number(width)||390)));
}
export function rootSwipePosition(key,dx,width,keys = ROOT_TAB_KEYS) {
  const index=keys.indexOf(key);
  return Math.max(0,Math.min(keys.length-1,Math.max(0,index)+rootSwipeProgress(dx,width)));
}
// 0 loin de Missions, 1 sur Missions : pilote le fondu orange → vert (fond, bulle, +).
export function missionMixRange(keys) {
  const index = keys.indexOf('missions');
  if (index < 0) return null;
  return { inputRange: [index - 1, index, index + 1], outputRange: [0, 1, 0] };
}
