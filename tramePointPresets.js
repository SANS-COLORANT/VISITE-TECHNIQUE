/** Commentaires proposés après un choix explicite d’avis. */
export function defaultPointPresets(label) {
  return {
    S: [{ label: 'Satisfaisant', commentaire: `${label} : état satisfaisant au contrôle.` }],
    'N.S': [{ label: 'Anomalie à préciser', commentaire: `Préciser l'action corrective pour ${label}`, reserve: `Préciser l'action corrective pour ${label}` }],
    'N.R': [{ label: 'Non réalisé', commentaire: `${label} : contrôle non réalisé, motif à préciser.` }],
    'S.O': [{ label: 'Sans objet', commentaire: `${label} : sans objet pour cette installation.` }],
    'N.V': [{ label: 'Non visible', commentaire: `${label} : non visible ou inaccessible.` }],
  };
}
