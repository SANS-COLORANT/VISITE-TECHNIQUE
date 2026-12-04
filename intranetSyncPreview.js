// Texte exact de la confirmation « Synchroniser » d'un site ou d'un local.
//
// La synchronisation envoie les dernières visites de chaque local/trame :
// visites terminées, visites « à compléter » (finalisées à l'envoi, par
// exemple celles copiées par une duplication de site) et nouvelles versions
// des visites déjà confirmées puis modifiées. L'invite annonçait seulement
// « dernières visites terminées non envoyées » : elle décrit désormais ce qui
// partira réellement, sans changer le périmètre de l'envoi.
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

export function classerApercuSynchronisation(aEnvoyer = [], enCours = []) {
  const apercu = { terminees: 0, aCompleter: 0, nouvellesVersions: 0, brouillons: enCours.length, noms: [] };
  for (const v of aEnvoyer) {
    if (Number(v?.needs_resend) === 1) apercu.nouvellesVersions += 1;
    else if (v?.statut === 'a_completer') apercu.aCompleter += 1;
    else apercu.terminees += 1;
    const nom = [v?.nom_site, v?.nom_local].filter(Boolean).join(' · ');
    if (nom && apercu.noms.length < 6) apercu.noms.push(nom);
  }
  apercu.total = apercu.terminees + apercu.aCompleter + apercu.nouvellesVersions;
  return apercu;
}

export function messageApercuSynchronisation(apercu, { portee = 'site' } = {}) {
  const structure = portee === 'local'
    ? 'METRA vérifie ou crée le site parent et ce local sur l’Intranet.'
    : 'METRA vérifie ou crée ce site et ses locaux sur l’Intranet.';
  if (!apercu || !apercu.total) {
    return [structure, 'Aucune visite à envoyer.',
      apercu?.brouillons ? `${pluriel(apercu.brouillons, 'visite en cours reste', 'visites en cours restent')} sur l’appareil.` : null,
    ].filter(Boolean).join('\n');
  }
  const lignes = [structure, 'Visites envoyées dès que leur local est confirmé :'];
  if (apercu.terminees) lignes.push(`• ${pluriel(apercu.terminees, 'visite terminée', 'visites terminées')}`);
  if (apercu.aCompleter) lignes.push(`• ${pluriel(apercu.aCompleter, 'visite « à compléter », finalisée', 'visites « à compléter », finalisées')} à l’envoi`);
  if (apercu.nouvellesVersions) lignes.push(`• ${pluriel(apercu.nouvellesVersions, 'nouvelle version', 'nouvelles versions')} de visite déjà envoyée puis modifiée`);
  if (apercu.noms.length) lignes.push(apercu.noms.join(', ') + (apercu.total > apercu.noms.length ? '…' : ''));
  if (apercu.brouillons) lignes.push(`${pluriel(apercu.brouillons, 'visite en cours reste', 'visites en cours restent')} sur l’appareil.`);
  return lignes.join('\n');
}
