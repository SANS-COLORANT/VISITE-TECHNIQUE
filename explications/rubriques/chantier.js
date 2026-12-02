// Rubrique : organisation et sécurité de chantier.
export default {
  id: 'chantier',
  titre: 'Chantier',
  icone: 'tools',
  resume: 'Préparation, protections, levage, soudure, essais, réception et propreté.',
  fiches: [
    {
      id: 'chantier-preparation', t: 'Préparer une intervention', m: 'préparation chantier matériel plan accès coupure prévenir client',
      el: {
        d: ['boite', 200, 230, { w: 160, h: 200, t: 'Plan' }],
        o: ['pince', 420, 160, { on: 1 }],
        c: ['horl', 420, 320, { on: 1 }],
        p: ['perso', 620, 260, { n: 0.6 }],
      },
      e: [
        ['Le dossier', 'Relire le devis, les plans et l’historique.', 'On relit le dossier avant de partir.', {}],
        ['Le matériel', 'Pièces, outils et consommables vérifiés la veille.', 'On vérifie le matériel la veille.', {}],
        ['Le client', 'Prévenir des coupures et de la durée.', 'On prévient le client des coupures.', {}],
      ],
    },
    {
      id: 'chantier-protection-sols', t: 'Protéger les lieux', m: 'protection sols bâche poussière propreté client chez soi',
      el: {
        p: ['piece', 400, 230, { w: 480, h: 260, t: '' }],
        b: ['pl', 400, 340, { w: 400, n: 0.2 }],
        r: ['rad', 260, 260, { n: 1 }],
      },
      e: [
        ['Les sols', 'Bâches ou tapis sur le passage et sous la zone de travail.', 'On protège le sol.', {}],
        ['Les meubles', 'Écarter ou couvrir ce qui risque d’être sali.', 'On couvre les meubles.', {}],
        ['La fin', 'Rendre les lieux aussi propres qu’à l’arrivée.', 'On laisse propre en partant.', {}],
      ],
    },
    {
      id: 'chantier-travail-hauteur', t: 'Le travail en hauteur', m: 'travail hauteur échelle escabeau garde-corps harnais chute',
      el: {
        m: ['maison', 400, 260, { w: 320, h: 260, n: 0.4 }],
        e: ['fi', [220, 400, 300, 140], { c: 'N', v: 0, w: 4 }],
        p: ['perso', 280, 200, { n: 0.5 }],
      },
      e: [
        ['Le risque', 'Les chutes de hauteur sont une cause majeure d’accidents graves.', 'Tomber de haut est très dangereux.', {}],
        ['Les équipements', 'Plateforme, échafaudage ou garde-corps plutôt qu’échelle.', 'On préfère une plateforme à une échelle.', {}],
        ['Le harnais', 'En dernier recours, harnais attaché à un point solide.', 'Sinon, un harnais bien attaché.', {}],
      ],
    },
    {
      id: 'chantier-permis-feu', t: 'Le permis de feu', m: 'permis feu soudure brasure incendie surveillance extincteur',
      el: {
        f: ['flam', 300, 230, { on: 1 }],
        x: ['boite', 540, 160, { w: 160, h: 60, t: 'Extincteur' }],
        h: ['horl', 540, 320, { on: 1 }],
      },
      e: [
        ['Avant', 'Éloigner ou protéger les matériaux combustibles.', 'On éloigne ce qui peut brûler.', {}],
        ['Pendant', 'Extincteur à portée, écran thermique.', 'Un extincteur à portée de main.', {}],
        ['Après', 'Surveiller la zone plusieurs heures après les travaux.', 'On surveille longtemps après.', {}],
      ],
    },
    {
      id: 'chantier-brasure-cuivre', t: 'Braser du cuivre', m: 'brasure cuivre décapant chalumeau capillarité soudure tendre forte',
      el: {
        a: ['tu', [120, 230, 400, 230], { c: 'ch', v: 0 }],
        b: ['tu', [400, 230, 680, 230], { c: 'ch', v: 0 }],
        f: ['flam', 400, 150, { on: 1 }],
      },
      e: [
        ['Préparer', 'Couper droit, ébavurer, nettoyer.', 'On coupe et on nettoie le tube.', {}],
        ['Chauffer', 'Chauffer le raccord, pas le métal d’apport.', 'On chauffe le raccord.', {}],
        ['Capillarité', 'Le métal fondu est aspiré dans le jeu entre les pièces.', 'La soudure s’infiltre toute seule.', {}],
      ],
    },
    {
      id: 'chantier-sertissage', t: 'Le sertissage', m: 'sertissage raccord pince mâchoire sans flamme multicouche cuivre',
      el: {
        a: ['tu', [120, 230, 380, 230], { c: 'ef', v: 0 }],
        r: ['boite', 400, 230, { w: 60, h: 50, t: '' }],
        b: ['tu', [420, 230, 680, 230], { c: 'ef', v: 0 }],
        p: ['pince', 400, 110, { on: 1 }],
      },
      e: [
        ['Sans flamme', 'Le raccord est écrasé mécaniquement par une pince.', 'On écrase le raccord avec une pince.', {}],
        ['La bonne mâchoire', 'Profil adapté au raccord et au diamètre.', 'Il faut la bonne mâchoire.', {}],
        ['Le contrôle', 'Marquage d’insertion et témoin de sertissage.', 'On vérifie que le tube est bien enfoncé.', {}],
      ],
    },
    {
      id: 'chantier-essai-pression', t: 'L’essai de pression', m: 'essai pression étanchéité épreuve réseau manomètre durée',
      el: {
        t: ['tu', [120, 260, 680, 260], { c: 'ch', v: 0 }],
        m: ['mano', 400, 140, { n: 0.6, mx: 10, t: '6 bar' }],
        h: ['horl', 620, 140, { on: 1 }],
      },
      e: [
        ['Avant de fermer', 'Tester les réseaux avant les finitions et doublages.', 'On teste avant de refermer.', {}],
        ['La pression', 'Supérieure à la pression de service, durée définie.', 'Plus fort que l’usage normal.', {}],
        ['Le résultat', 'Aucune baisse anormale : le réseau est étanche.', 'Si la pression tient, c’est étanche.', {}],
      ],
    },
    {
      id: 'chantier-levage-charges', t: 'Manutentionner une chaudière', m: 'manutention charge lourde levage diable sangles dos',
      el: {
        c: ['chaud', 400, 230, { on: 0, k: 'gaz', s: 0.6 }],
        a: ['perso', 240, 260, { n: 0.6 }],
        b: ['perso', 560, 260, { n: 0.6 }],
      },
      e: [
        ['Le poids', 'Une chaudière ou un ballon pèse souvent plus de 50 kg.', 'Une chaudière est très lourde.', {}],
        ['Les aides', 'Diable, sangles, monte-charge, à deux.', 'On utilise un diable et on porte à deux.', {}],
        ['Le geste', 'Dos droit, jambes fléchies, charge près du corps.', 'Dos droit, on plie les jambes.', {}],
      ],
    },
    {
      id: 'chantier-amiante', t: 'Le risque amiante', m: 'amiante repérage avant travaux joints calorifuge ancien',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 0, w: 16 }],
        p: ['part', 400, 160, { on: 1, c: '#95A5A6' }],
        x: ['boite', 400, 360, { w: 220, h: 40, t: 'Repérage' }],
      },
      e: [
        ['Avant 1997', 'Calorifuges, joints, conduits peuvent contenir de l’amiante.', 'Les vieux matériaux peuvent contenir de l’amiante.', {}],
        ['Le repérage', 'Obligatoire avant travaux sur ces matériaux.', 'Un diagnostic est obligatoire avant.', { x: { a: 1 } }],
        ['En cas de doute', 'Ne pas percer, ne pas casser : arrêter et faire analyser.', 'Dans le doute, on ne touche pas.', { x: { a: 0 } }],
      ],
    },
    {
      id: 'chantier-percage-reseaux', t: 'Percer sans risque', m: 'percer mur détecteur câbles tuyaux réseaux encastrés',
      el: {
        m: ['mur', 400, 230, { w: 300, h: 300, k: 'brique' }],
        c: ['fi', [300, 100, 300, 380], { c: 'L', v: 0 }],
        t: ['tu', [500, 100, 500, 380], { c: 'ef', v: 0 }],
        d: ['multi', 400, 230, { t: 'Détecteur' }],
      },
      e: [
        ['Les réseaux cachés', 'Câbles et tuyaux passent souvent dans les murs.', 'Des câbles et tuyaux sont cachés.', {}],
        ['Détecter', 'Utiliser un détecteur et consulter les plans.', 'On utilise un détecteur.', {}],
        ['Les zones', 'Éviter les verticales au-dessus des prises et interrupteurs.', 'On évite au-dessus des prises.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'chantier-dechets-tri', t: 'Trier les déchets de chantier', m: 'déchets chantier tri métaux emballages déchetterie bordereau',
      el: {
        a: ['boite', 200, 260, { w: 120, h: 120, t: 'Métaux' }],
        b: ['boite', 400, 260, { w: 120, h: 120, t: 'Emballages' }],
        c: ['boite', 600, 260, { w: 120, h: 120, t: 'Dangereux' }],
      },
      e: [
        ['Trier', 'Métaux, emballages, gravats, déchets dangereux séparés.', 'On sépare les déchets.', {}],
        ['Valoriser', 'Le cuivre et l’acier se revendent et se recyclent.', 'Les métaux se recyclent.', {}],
        ['Tracer', 'Les déchets dangereux suivent avec un bordereau.', 'Les déchets dangereux sont suivis.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'chantier-reception', t: 'La réception des travaux', m: 'réception travaux réserves procès-verbal garantie',
      el: {
        x: ['boite', 300, 230, { w: 220, h: 220, t: 'PV' }],
        a: ['perso', 560, 260, { n: 0.6 }],
        b: ['perso', 660, 260, { n: 0.6 }],
      },
      e: [
        ['Le constat', 'Client et installateur vérifient ensemble l’ouvrage.', 'On vérifie ensemble les travaux.', {}],
        ['Les réserves', 'Les défauts sont notés à corriger.', 'Les défauts sont notés.', {}],
        ['Le départ des garanties', 'La signature fait courir les garanties.', 'La signature lance les garanties.', {}],
      ],
    },
    {
      id: 'chantier-doe', t: 'Le dossier des ouvrages exécutés', m: 'doe dossier ouvrages exécutés notices plans garanties',
      el: {
        a: ['boite', 240, 230, { w: 140, h: 180, t: 'Plans' }],
        b: ['boite', 400, 230, { w: 140, h: 180, t: 'Notices' }],
        c: ['boite', 560, 230, { w: 140, h: 180, t: 'Essais' }],
        p: ['perso', 680, 300, { n: 0.5 }],
      },
      e: [
        ['Le contenu', 'Plans de récolement, notices, fiches techniques, PV d’essais.', 'Tous les documents de l’installation.', {}],
        ['Le remettre', 'Remis au client à la réception.', 'Remis au client à la fin.', {}],
        ['Le garder', 'Indispensable pour la maintenance future.', 'Il sert pour les futures interventions.', {}],
      ],
    },
    {
      id: 'chantier-coactivite', t: 'Travailler avec d’autres corps de métier', m: 'coactivité coordination planning plaquiste électricien interférences',
      el: {
        a: ['perso', 200, 260, { n: 0.6 }],
        b: ['perso', 400, 260, { n: 0.6 }],
        c: ['perso', 600, 260, { n: 0.6 }],
        h: ['horl', 400, 100, { on: 1 }],
      },
      e: [
        ['L’ordre des tâches', 'Les réseaux avant les doublages, les essais avant de fermer.', 'Chacun intervient au bon moment.', {}],
        ['Les réservations', 'Prévoir les passages avec le gros œuvre.', 'On prévoit les trous à l’avance.', {}],
        ['Communiquer', 'Signaler ce qui est sous tension ou en eau.', 'On prévient les autres des dangers.', {}],
      ],
    },
    {
      id: 'chantier-consignation-hydraulique', t: 'Isoler un circuit d’eau', m: 'isolement vannes vidange circuit pression intervention',
      el: {
        a: ['van', 200, 230, { n: 0 }],
        b: ['van', 600, 230, { n: 0 }],
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 0 }],
        m: ['mano', 400, 120, { n: 0, mx: 4 }],
      },
      e: [
        ['Fermer', 'Fermer les vannes de part et d’autre.', 'On ferme les vannes des deux côtés.', {}],
        ['Vidanger', 'Faire tomber la pression et vidanger la partie isolée.', 'On vide la partie isolée.', {}],
        ['Vérifier', 'Le manomètre à zéro avant de démonter.', 'On vérifie qu’il n’y a plus de pression.', {}],
      ],
    },
    {
      id: 'chantier-fin-journee', t: 'Laisser le chantier en sécurité', m: 'fin journée sécurité chantier remise en service client chauffage',
      el: {
        m: ['maison', 300, 240, { w: 260, h: 220, n: 0.5 }],
        c: ['chaud', 300, 280, { on: 1, k: 'gaz', s: 0.4 }],
        l: ['lamp', 600, 160, { on: 0 }],
      },
      e: [
        ['Le client chez lui', 'Chauffage et eau chaude rétablis si possible.', 'Le client garde chauffage et eau chaude.', {}],
        ['Rien de dangereux', 'Pas de câble nu, pas de tuyau ouvert, pas d’outil qui traîne.', 'Rien de dangereux ne reste.', {}],
        ['Informer', 'Expliquer ce qui reste à faire et quand.', 'On explique la suite.', {}],
      ],
    },
  ],
};
