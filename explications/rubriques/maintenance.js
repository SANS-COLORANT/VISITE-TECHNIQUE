// Rubrique : entretien et maintenance.
export default {
  id: 'maintenance',
  titre: 'Entretien et maintenance',
  icone: 'tools',
  resume: 'Entretien annuel, préventif, curatif, contrats et gestes d’entretien.',
  fiches: [
    {
      id: 'maintenance-preventif-curatif', t: 'Préventif ou curatif', m: 'maintenance préventive curative conditionnelle panne coût',
      el: {
        a: ['graph', 260, 210, { w: 300, h: 200, pts: [0.1, 0.1, 0.1, 0.9, 0.1], xl: 'temps', yl: 'coût' }],
        b: ['graph', 580, 210, { w: 300, h: 200, pts: [0.25, 0.25, 0.25, 0.25, 0.25], xl: 'temps', yl: 'coût' }],
        la: ['txt', 260, 350, { t: 'Curatif', s: 13 }],
        lb: ['txt', 580, 350, { t: 'Préventif', s: 13 }],
      },
      e: [
        ['Le curatif', 'On répare après la panne : coût imprévu, interruption de service.', 'Réparer après la panne coûte cher et surprend.', { a: { a: 1 } }],
        ['Le préventif', 'Interventions planifiées pour éviter la panne : coût régulier, moins d’arrêts.', 'Entretenir régulièrement évite les pannes.', { a: { a: 0 } }],
        ['Le conditionnel', 'On intervient selon une mesure (pression, vibration, encrassement).', 'On peut aussi intervenir quand une mesure le demande.', {}],
      ],
    },
    {
      id: 'entretien-annuel-chaudiere', t: 'L’entretien annuel de la chaudière', m: 'entretien annuel chaudière nettoyage contrôle combustion attestation',
      el: {
        h: ['chaud', 260, 230, { on: 0, k: 'gaz', s: 0.8 }],
        a: ['cadran', 560, 160, { n: 0.2, t: 'CO 20 ppm' }],
        x: ['boite', 560, 320, { w: 200, h: 40, t: 'Attestation' }],
      },
      e: [
        ['Nettoyer', 'Brûleur, échangeur, siphon de condensats, électrodes.', 'Le technicien nettoie les pièces de la chaudière.', {}],
        ['Contrôler', 'Combustion à l’analyseur, sécurités, étanchéité, tirage, pression, vase.', 'Il mesure la combustion et vérifie les sécurités.', { h: { on: 1 } }],
        ['Attester', 'Une attestation remise au client indique les mesures et les conseils.', 'Il vous remet un document avec les résultats.', { x: { a: 1 } }],
      ],
    },
    {
      id: 'carnet-entretien', t: 'Le carnet d’entretien', m: 'carnet entretien historique interventions traçabilité chaufferie',
      el: {
        x: ['boite', 400, 230, { w: 300, h: 200, t: 'Carnet' }],
        h: ['horl', 640, 120, { on: 1 }],
        e: ['ecran', 160, 120, { t: 'Interventions' }],
      },
      e: [
        ['Tout noter', 'Date, intervenant, opération, mesures, pièces changées.', 'Chaque intervention est notée.', {}],
        ['Comprendre l’historique', 'Les pannes qui reviennent et les dérives de mesures apparaissent.', 'On voit vite ce qui revient souvent.', {}],
        ['Transmettre', 'Utile au technicien suivant et lors d’une vente ou d’un changement de contrat.', 'C’est utile pour le prochain technicien.', {}],
      ],
    },
    {
      id: 'contrat-p1-p2-p3', t: 'Les contrats P1, P2, P3', m: 'contrat exploitation p1 p2 p3 énergie conduite garantie totale',
      el: {
        a: ['boite', 200, 260, { w: 170, h: 70, t: 'P1 Énergie' }],
        b: ['boite', 400, 260, { w: 170, h: 70, t: 'P2 Conduite' }],
        c: ['boite', 600, 260, { w: 170, h: 70, t: 'P3 Gros entretien' }],
        h: ['chaud', 400, 110, { on: 1, k: 'gaz', s: 0.5 }],
      },
      e: [
        ['P1', 'Fourniture d’énergie, parfois avec intéressement aux économies.', 'P1 : l’énergie.', { a: { a: 1 } }],
        ['P2', 'Conduite, entretien courant, petites fournitures, dépannages.', 'P2 : l’entretien et les dépannages courants.', { a: { a: 0 }, b: { a: 1 } }],
        ['P3', 'Garantie totale : renouvellement des gros équipements sur la durée du contrat.', 'P3 : le remplacement des gros appareils.', { b: { a: 0 }, c: { a: 1 } }],
      ],
    },
    {
      id: 'nettoyage-echangeur-condensation', t: 'Nettoyer un échangeur à condensation', m: 'nettoyage échangeur condensation brosse produit rinçage côté fumées',
      el: {
        e: ['ech', 400, 230, { on: 0, s: 1.6 }],
        p: ['part', 400, 230, { on: 1, w: 120, h: 80, n: 0.7, c: '#5F5750' }],
        g: ['goutte', 400, 360, { on: 1 }],
      },
      e: [
        ['L’encrassement côté fumées', 'Dépôts entre les spires : rendement en baisse, température de fumées en hausse.', 'Des dépôts encrassent l’échangeur.', {}],
        ['Nettoyer', 'Brosse adaptée, produit préconisé par le fabricant, rinçage vers le siphon.', 'On brosse et on rince avec un produit adapté.', { p: { n: 0.2 } }],
        ['Contrôler', 'Joints de porte foyer remplacés si nécessaire, analyse de combustion.', 'On change les joints et on contrôle la combustion.', { p: { on: 0 }, g: { on: 0 }, e: { on: 1 } }],
      ],
    },
    {
      id: 'controle-vase-prechargement', t: 'Contrôler le vase d’expansion', m: 'contrôle vase expansion prégonflage manomètre vide installation',
      el: {
        v: ['vase', 400, 230, { s: 1.4 }],
        m: ['mano', 620, 150, { n: 1, mx: 4, t: 'bar' }],
        r: ['robi', 400, 370, {}],
      },
      e: [
        ['Côté eau à zéro', 'Isoler le vase et vidanger sa partie eau, sinon la mesure est fausse.', 'On vide l’eau du vase avant de mesurer.', {}],
        ['Mesurer l’air', 'Mesurer le prégonflage à la valve : il doit correspondre à la hauteur d’installation.', 'On mesure la pression de l’air dans le vase.', { $r: [['m', 'Prégonflage']] }],
        ['Ajuster', 'Regonfler à l’azote ou à l’air, puis remettre en service et ajuster la pression d’eau.', 'On regonfle si besoin, puis on remet en eau.', { m: { n: 1.2 } }],
      ],
    },
    {
      id: 'graissage-roulements', t: 'Graisser les roulements', m: 'graissage roulements moteur ventilateur graisse quantité intervalle',
      el: {
        m: ['mot', 400, 230, { on: 1, k: 'tri', s: 1.4 }],
        g: ['goutte', 300, 150, { on: 1 }],
        x: ['boite', 620, 140, { w: 160, h: 40, t: 'Bonne quantité' }],
      },
      e: [
        ['Pourquoi', 'La graisse réduit frottement et usure des roulements.', 'La graisse protège les roulements.', {}],
        ['Quand et combien', 'Selon la plaque ou la notice : intervalle et quantité définis.', 'La notice donne la fréquence et la quantité.', {}],
        ['Pas trop', 'Trop de graisse fait chauffer le roulement autant qu’un manque.', 'Trop de graisse fait aussi chauffer.', { m: { a: 1 }, g: { on: 0 } }],
      ],
    },
    {
      id: 'nettoyage-batterie-ailettes', t: 'Nettoyer une batterie à ailettes', m: 'nettoyage batterie ailettes peigne aspiration encrassement',
      el: {
        b: ['batt', 400, 230, { on: 1, s: 1.5 }],
        p: ['part', 400, 230, { on: 1, w: 100, h: 120, n: 0.6, c: '#8A8178' }],
        a: ['ga', [120, 230, 340, 230], { c: 'neuf', v: 0.4 }],
      },
      e: [
        ['L’encrassement', 'Poussières et fibres colmatent les ailettes : débit d’air et échange en baisse.', 'La poussière bouche les ailettes.', {}],
        ['Nettoyer', 'Aspiration ou soufflage dans le sens inverse de l’air, produit adapté si gras.', 'On aspire ou on souffle à l’envers.', { p: { n: 0.2 } }],
        ['Redresser', 'Un peigne redresse les ailettes couchées.', 'Un peigne redresse les ailettes pliées.', { p: { on: 0 }, a: { v: 1 } }],
      ],
    },
    {
      id: 'remplacement-courroie', t: 'Remplacer une courroie', m: 'courroie remplacement tension alignement poulies ventilateur',
      el: {
        a: ['roue', 220, 230, { on: 1 }],
        b: ['roue', 580, 230, { on: 1 }],
        c: ['tr', [220, 190, 580, 190], {}],
        d: ['tr', [220, 270, 580, 270], {}],
      },
      e: [
        ['Consigner', 'Moteur consigné, protections retirées.', 'On coupe et on sécurise avant d’intervenir.', { a: { on: 0 }, b: { on: 0 } }],
        ['Aligner', 'Poulies alignées à la règle : un défaut use la courroie en quelques semaines.', 'Les poulies doivent être bien alignées.', {}],
        ['Tendre', 'Tension selon la flèche préconisée ; contrôle après quelques heures de marche.', 'On règle la tension puis on la revérifie.', { a: { on: 1 }, b: { on: 1 } }],
      ],
    },
    {
      id: 'controle-anode-titane', t: 'Contrôler l’anode du ballon', m: 'anode ballon magnésium titane usure contrôle remplacement',
      el: {
        b: ['bal', 360, 230, { k: 'ecs', n: 0.8, s: 1.3 }],
        a: ['boite', 360, 230, { w: 20, h: 120 }],
        x: ['boite', 600, 160, { w: 160, h: 40, t: 'Usée à 60 %' }],
      },
      e: [
        ['Une pièce sacrificielle', 'L’anode magnésium se corrode à la place de la cuve.', 'Cette tige s’use à la place du ballon.', {}],
        ['Contrôler', 'Vidanger partiellement, démonter, mesurer l’usure ; certaines ont un témoin.', 'On la sort pour vérifier son usure.', { a: { a: 1 } }],
        ['Remplacer', 'Remplacer à l’usure ; une anode à courant imposé (titane) ne s’use pas.', 'On la change quand elle est usée.', { a: { a: 0 }, x: { t: 'Neuve' } }],
      ],
    },
    {
      id: 'nettoyage-filtre-tamis', t: 'Nettoyer le filtre du circuit', m: 'nettoyage filtre tamis circuit chauffage boues isoler vanne',
      el: {
        f: ['filt', 400, 230, { n: 0.8, s: 1.5 }],
        v1: ['van', 220, 230, { n: 1 }],
        v2: ['van', 580, 230, { n: 1 }],
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 0.4 }],
      },
      e: [
        ['Isoler', 'Fermer les vannes de part et d’autre du filtre.', 'On ferme les vannes autour du filtre.', { v1: { n: 0 }, v2: { n: 0 }, t: { v: 0 } }],
        ['Nettoyer', 'Démonter le tamis, rincer, contrôler le joint.', 'On sort le tamis et on le rince.', { f: { n: 0.1 } }],
        ['Remettre en service', 'Rouvrir, purger l’air, contrôler la pression.', 'On rouvre, on purge et on contrôle la pression.', { v1: { n: 1 }, v2: { n: 1 }, t: { v: 1 } }],
      ],
    },
    {
      id: 'manoeuvre-vannes', t: 'Manœuvrer les vannes', m: 'manœuvre vannes blocage entretien annuel robinets',
      el: {
        a: ['van', 200, 230, { n: 1, s: 1.3 }],
        b: ['van', 400, 230, { n: 1, s: 1.3 }],
        c: ['van', 600, 230, { n: 1, s: 1.3 }],
        x: ['txt', 400, 340, { t: 'Une fois par an', s: 14 }],
      },
      e: [
        ['Le blocage', 'Une vanne jamais manœuvrée se grippe : elle ne fermera pas le jour de la panne.', 'Une vanne jamais tournée finit par se bloquer.', { b: { a: 1 } }],
        ['Manœuvrer', 'Fermer puis rouvrir complètement chaque année.', 'On la ferme et on la rouvre chaque année.', { b: { a: 0, n: 0 } }],
        ['Repérer', 'Étiqueter les vannes et noter leur position normale.', 'On étiquette chaque vanne.', { b: { n: 1 } }],
      ],
    },
    {
      id: 'controle-serrages-electriques', t: 'Contrôler les serrages électriques', m: 'serrage bornes thermographie échauffement tableau maintenance',
      el: {
        t: ['tabl', 400, 230, { w: 360, h: 260 }],
        th: ['thermo', 640, 160, { n: 75 }],
        e: ['eclair', 400, 200, {}],
      },
      e: [
        ['L’échauffement', 'Une borne desserrée chauffe : risque d’incendie.', 'Un fil mal serré peut chauffer.', { th: { a: 1 } }],
        ['Détecter', 'La thermographie repère les points chauds sous charge.', 'Une caméra thermique repère les points chauds.', {}],
        ['Resserrer', 'Hors tension, resserrer au couple prescrit.', 'On coupe et on resserre.', { th: { n: 30, a: 0 } }],
      ],
    },
    {
      id: 'gmao', t: 'La GMAO', m: 'gmao gestion maintenance assistée ordinateur planning équipement',
      el: {
        e: ['ecran', 400, 180, { t: 'GMAO' }],
        a: ['boite', 200, 350, { w: 140, h: 40, t: 'Équipements' }],
        b: ['boite', 400, 350, { w: 140, h: 40, t: 'Plans' }],
        c: ['boite', 600, 350, { w: 140, h: 40, t: 'Historique' }],
      },
      e: [
        ['Inventaire', 'Chaque équipement est décrit : caractéristiques, emplacement, documents.', 'Un logiciel recense tous les appareils.', {}],
        ['Planning', 'Les opérations préventives sont générées automatiquement.', 'Il planifie les entretiens.', {}],
        ['Historique', 'Interventions et coûts suivis par équipement pour décider d’un remplacement.', 'Il garde l’historique pour décider des remplacements.', {}],
      ],
    },
    {
      id: 'pieces-detachees-stock', t: 'Le stock de pièces', m: 'pièces détachées stock critique délai panne',
      el: {
        a: ['boite', 250, 230, { w: 150, h: 100, t: 'Critiques' }],
        b: ['boite', 550, 230, { w: 150, h: 100, t: 'Courantes' }],
        h: ['horl', 400, 100, { on: 1 }],
      },
      e: [
        ['Les pièces critiques', 'Pièces dont l’absence arrête l’installation : à avoir en stock.', 'Certaines pièces doivent être disponibles tout de suite.', { a: { a: 1 } }],
        ['Les délais', 'Le délai fournisseur d’une pièce rare peut être de plusieurs semaines.', 'Certaines pièces mettent des semaines à arriver.', { a: { a: 0 } }],
        ['Arbitrer', 'Stocker selon criticité, délai et coût.', 'On choisit quoi stocker selon l’importance.', {}],
      ],
    },
    {
      id: 'reglage-apres-intervention', t: 'Après une intervention', m: 'contrôle après intervention remise en service essais client explication',
      el: {
        h: ['chaud', 220, 230, { on: 1, k: 'cond', s: 0.7 }],
        p: ['perso', 520, 260, { n: 0.6 }],
        x: ['boite', 520, 110, { w: 200, h: 40, t: 'Explication' }],
      },
      e: [
        ['Essayer', 'Faire fonctionner dans tous les modes : chauffage, ECS, sécurité.', 'On fait un essai complet.', {}],
        ['Ranger et nettoyer', 'Pas de déchets ni de traces ; capots remontés.', 'On laisse propre.', {}],
        ['Expliquer', 'Dire ce qui a été fait, ce qui reste à surveiller.', 'On vous explique ce qui a été fait.', { x: { a: 1 } }],
      ],
    },
  ],
};
