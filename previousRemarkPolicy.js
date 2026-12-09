/** Règles partagées, sans accès à SQLite ni aux rapports. */
export const PREVIOUS_REMARK_TREATED_ORIGIN = 'Reprise historique traitée';

export function supportsPreviousRemarkActions(trame) {
  const family = typeof trame === 'object' && trame
    ? trame.familyId || trame.id
    : trame;
  return ['pre_allumage', 'vmc', 'remar_v1'].includes(family);
}

export function isPreviousRemarkTreatment(remarque) {
  return remarque?.origine === PREVIOUS_REMARK_TREATED_ORIGIN
    && remarque.reference_type === 'reserve_historique'
    && Boolean(String(remarque.reference_id || '').trim())
    && ['Terminé', 'Annulé'].includes(String(remarque.intranet_etat_avancement || '').trim());
}
