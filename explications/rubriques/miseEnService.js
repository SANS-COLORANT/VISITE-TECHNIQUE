// Rubrique : mise en service et réception.
export default {
  id: 'miseEnService',
  titre: 'Mise en service',
  icone: 'document',
  resume: 'Rinçage, remplissage, purge, essais, réglages et réception d’une installation.',
  fiches: [
    {
      id: 'mes-rincage-reseau-neuf', t: 'Rincer un réseau neuf', m: 'rinçage réseau neuf copeaux résidus brasure avant mise en service',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 1 }],
        p: ['part', 300, 230, { on: 1, w: 100, h: 20, n: 0.6, c: '#8A8178' }],
        e: ['tu', [700, 230, 700, 380], { c: 'va', v: 1 }],
      },
      e: [
        ['Des résidus', 'Copeaux, résidus de décapant, graisse restent dans un réseau neuf.', 'Il reste des débris dans les tuyaux neufs.', {}],
        ['Rincer avant', 'Rinçage à fort débit avant de raccorder générateur et organes sensibles.', 'On rince avant de brancher la chaudière.', { p: { n: 0.2 } }],
        ['Puis protéger', 'Filtre, traitement de l’eau, remplissage final.', 'On ajoute ensuite filtre et traitement.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'mes-remplissage-purge', t: 'Remplir et purger', m: 'remplissage purge installation point bas point haut pression',
      el: {
        r: ['rad', 300, 160, { n: 0 }],
        s: ['rad', 520, 160, { n: 0 }],
        p: ['purg', 300, 100, { on: 1 }],
        m: ['mano', 160, 330, { n: 0.5, mx: 4, t: 'bar' }],
        t: ['tu', [100, 280, 700, 280], { c: 'ef', v: 1 }],
      },
      e: [
        ['Remplir lentement', 'Par le point bas, lentement, pour chasser l’air vers le haut.', 'On remplit doucement par le bas.', {}],
        ['Purger du haut', 'Purger tous les points hauts, du plus bas au plus haut.', 'On purge les radiateurs.', { m: { n: 1.2 } }],
        ['Répéter', 'Faire circuler, purger à nouveau, ajuster la pression à froid.', 'On recommence après quelques heures.', { r: { n: 1 }, s: { n: 1 }, m: { n: 1.5 } }],
      ],
    },
    {
      id: 'mes-pression-froid', t: 'La bonne pression à froid', m: 'pression froid hauteur statique installation 1 bar étages',
      el: {
        m: ['maison', 400, 220, { w: 300, h: 300, n: 0.4 }],
        a: ['mano', 160, 380, { n: 1.5, mx: 4, t: 'bar' }],
        x: ['txt', 640, 120, { t: '10 m = 1 bar', s: 14 }],
      },
      e: [
        ['La hauteur compte', 'La pression doit dépasser la hauteur d’eau au-dessus de la chaufferie.', 'Plus le bâtiment est haut, plus la pression doit être élevée.', {}],
        ['Une marge', 'Ajouter une marge pour que le point haut reste en surpression.', 'On garde une marge.', {}],
        ['Le vase', 'Le prégonflage du vase se règle juste en dessous.', 'Le vase est réglé en conséquence.', {}],
      ],
    },
    {
      id: 'mes-analyse-combustion', t: 'Régler la combustion', m: 'mise en service analyse combustion co2 o2 co réglage',
      el: {
        h: ['chaud', 260, 230, { on: 1, k: 'cond', s: 0.8 }],
        a: ['cadran', 560, 150, { n: 0.5, t: 'CO₂ 9 %' }],
        b: ['cadran', 560, 310, { n: 0.1, t: 'CO 25 ppm' }],
      },
      e: [
        ['Pleine puissance', 'Mesurer à puissance maximale : CO₂ ou O₂, CO, température des fumées.', 'On mesure en pleine puissance.', {}],
        ['Puissance minimale', 'Refaire la mesure à puissance minimale.', 'Puis en petite puissance.', { a: { t: 'CO₂ 8,6 %' } }],
        ['Ajuster', 'Corriger selon la notice ; consigner les valeurs.', 'On règle et on note les valeurs.', {}],
      ],
    },
    {
      id: 'mes-reglage-loi-eau', t: 'Le premier réglage de la régulation', m: 'mise en service régulation loi eau heures programmation',
      el: {
        e: ['ecran', 400, 160, { t: 'Pente 1,2' }],
        g: ['graph', 400, 330, { w: 300, h: 140, pts: [0.9, 0.7, 0.5, 0.3], xl: 'T ext', yl: 'T eau' }],
        s: ['sond', 680, 160, { n: 5 }],
      },
      e: [
        ['Les bases', 'Date, heure, sonde extérieure contrôlée.', 'On règle la date, l’heure et on vérifie la sonde.', {}],
        ['La courbe', 'Pente initiale selon les émetteurs, à affiner après quelques semaines.', 'On règle une première courbe de chauffe.', {}],
        ['Programmation', 'Horaires d’occupation, réduits, ECS.', 'On programme les horaires.', {}],
      ],
    },
    {
      id: 'mes-equilibrage-final', t: 'L’équilibrage à la réception', m: 'équilibrage réception débits mesure vannes procès-verbal',
      el: {
        r1: ['rad', 180, 160, { n: 1 }],
        r2: ['rad', 400, 160, { n: 1 }],
        r3: ['rad', 620, 160, { n: 0.5 }],
        v: ['van', 620, 300, { n: 0.5 }],
        d: ['debm', 400, 360, { on: 1, t: '180 L/h' }],
        t: ['tu', [100, 260, 700, 260], { c: 'ch', v: 1 }],
      },
      e: [
        ['Mesurer les débits', 'Avec un appareil de mesure sur les vannes d’équilibrage, relever chaque débit.', 'On mesure l’eau qui passe dans chaque branche.', {}],
        ['Ajuster', 'Régler les vannes pour obtenir les débits de calcul, du plus loin au plus proche.', 'On règle chaque vanne à la bonne valeur.', { r3: { n: 1 }, v: { n: 0.8 } }],
        ['Consigner', 'Débits et positions de réglage reportés au procès-verbal.', 'On note les réglages pour plus tard.', {}],
      ],
    },
    {
      id: 'mes-essais-securites', t: 'Essayer les sécurités', m: 'essais sécurités thermostat surchauffe pressostat manque eau',
      el: {
        a: ['auto', 400, 120, { on: 1, t: 'Sécurités' }],
        b: ['thermo', 200, 300, { n: 95 }],
        c: ['mano', 400, 300, { n: 0.3, mx: 4, t: 'bar' }],
        d: ['detect', 600, 300, { on: 1, k: 'gaz' }],
      },
      e: [
        ['Chaque sécurité', 'Thermostat de sécurité, pressostats, contrôle de flamme, détection gaz.', 'On teste chaque sécurité.', {}],
        ['Provoquer le défaut', 'Simuler la condition et vérifier la coupure.', 'On provoque le défaut pour voir si ça coupe.', { a: { a: 1 } }],
        ['Consigner', 'Noter les résultats au procès-verbal.', 'On note les résultats.', { a: { a: 0 } }],
      ],
    },
    {
      id: 'mes-proces-verbal', t: 'Le procès-verbal de mise en service', m: 'procès-verbal mise en service réception mesures valeurs',
      el: {
        x: ['boite', 400, 230, { w: 260, h: 220, t: 'PV' }],
        a: ['cadran', 160, 140, { n: 0.5, t: 'Mesures' }],
        p: ['perso', 640, 280, { n: 0.6 }],
      },
      e: [
        ['Les valeurs de départ', 'Pressions, températures, combustion, débits, réglages : l’état initial.', 'On note toutes les valeurs de départ.', {}],
        ['Une référence', 'Comparer plus tard pour détecter les dérives.', 'Elles serviront de référence.', {}],
        ['Signé', 'Remis au client et à l’exploitant.', 'Il est signé et remis.', {}],
      ],
    },
    {
      id: 'mes-formation-utilisateur', t: 'Expliquer au client', m: 'formation utilisateur explication réglages client remise notice',
      el: {
        p: ['perso', 300, 280, { n: 0.6 }],
        q: ['perso', 500, 280, { n: 0.6 }],
        t: ['thst', 400, 120, { t: '20 °C' }],
      },
      e: [
        ['Les gestes utiles', 'Régler la température, programmer, lire la pression, réarmer.', 'On montre les réglages utiles.', {}],
        ['Ce qu’il ne faut pas faire', 'Ne pas couper la ventilation, ne pas toucher aux sécurités.', 'On explique ce qu’il ne faut pas toucher.', {}],
        ['Les documents', 'Notices, PV, coordonnées du dépannage.', 'On remet les documents.', {}],
      ],
    },
    {
      id: 'mes-pac-controles', t: 'Mettre en service une PAC', m: 'mise en service pac débit eau delta t pressions fluide',
      el: {
        u: ['ue', 200, 230, { on: 1, n: 1 }],
        a: ['tu', [260, 200, 600, 200], { c: 'ch', v: 1 }],
        b: ['tu', [600, 260, 260, 260], { c: 'fr', v: 1 }],
        t1: ['sond', 420, 150, { n: 35 }],
        t2: ['sond', 420, 310, { n: 30 }],
      },
      e: [
        ['Le débit d’eau', 'Vérifier l’écart départ-retour : ni trop grand (débit faible) ni trop petit.', 'On vérifie la circulation de l’eau.', {}],
        ['Le circuit frigorifique', 'Pressions, surchauffe, sous-refroidissement selon la notice.', 'On contrôle le circuit de fluide.', {}],
        ['Les réglages', 'Loi d’eau, appoint, dégivrage, ECS.', 'On règle la régulation.', {}],
      ],
    },
    {
      id: 'mes-vmc-debits', t: 'Mettre en service une VMC', m: 'mise en service vmc mesure débits bouches pression',
      el: {
        c: ['caiss', 400, 100, { on: 1 }],
        b: ['bouche', 250, 300, { on: 1 }],
        d: ['bouche', 550, 300, { on: 1 }],
        a: ['multi', 400, 380, { t: '45 m³/h' }],
      },
      e: [
        ['Mesurer', 'Débit à chaque bouche avec un cône de mesure.', 'On mesure le débit à chaque bouche.', {}],
        ['Ajuster', 'Ajuster vitesse ou réglages pour atteindre les débits prévus.', 'On ajuste pour atteindre les bons débits.', {}],
        ['Consigner', 'Valeurs reportées au procès-verbal.', 'On note les mesures.', {}],
      ],
    },
    {
      id: 'mes-consignation-avant', t: 'Avant de mettre sous tension', m: 'contrôle avant mise sous tension serrages isolement sens rotation',
      el: {
        t: ['tabl', 300, 230, { w: 240, h: 260 }],
        m: ['multi', 560, 140, { t: '> 1 MΩ' }],
        o: ['mot', 560, 320, { on: 0, k: 'tri' }],
      },
      e: [
        ['Contrôler', 'Serrages, repérage, isolement des circuits.', 'On vérifie les connexions et l’isolement.', {}],
        ['Mettre sous tension', 'Circuit par circuit, en observant.', 'On alimente circuit par circuit.', {}],
        ['Sens de rotation', 'Vérifier le sens des moteurs triphasés.', 'On vérifie le sens des moteurs.', { o: { on: 1, v: 1 } }],
      ],
    },
    {
      id: 'mes-autocontrole-photos', t: 'Photographier avant de refermer', m: 'photos chantier réseaux cachés autocontrôle traçabilité',
      el: {
        m: ['mur', 400, 230, { w: 400, h: 280, k: 'platre' }],
        t: ['tu', [220, 160, 580, 160], { c: 'ch' }],
        u: ['tu', [220, 300, 580, 300], { c: 'ef' }],
        c: ['ecran', 650, 100, { t: 'Photo' }],
      },
      e: [
        ['Avant de fermer', 'Photographier réseaux et raccords avant doublage ou chape.', 'On photographie les tuyaux avant de fermer.', {}],
        ['Avec repères', 'Mètre visible, orientation, référence de la pièce.', 'Avec un repère de distance.', {}],
        ['Utile plus tard', 'Évite de percer un tuyau, aide à localiser une fuite.', 'Cela évite de percer un tuyau plus tard.', {}],
      ],
    },
    {
      id: 'mes-plancher-premiere-chauffe', t: 'La première chauffe d’un plancher', m: 'première chauffe plancher chauffant protocole chape montée progressive',
      el: {
        p: ['pl', 400, 300, { w: 560, n: 0.2 }],
        g: ['graph', 400, 140, { w: 400, h: 140, pts: [0.1, 0.2, 0.35, 0.5, 0.5, 0.5], xl: 'jours', yl: 'T eau' }],
        c: ['coll', 120, 300, { n: 4, c: 'ch' }],
      },
      e: [
        ['Attendre le séchage', 'La chape doit avoir séché le temps prévu avant toute chauffe.', 'On attend que la chape sèche.', {}],
        ['Monter progressivement', 'Température d’eau augmentée par paliers sur plusieurs jours.', 'On monte la température petit à petit.', { p: { n: 0.5 } }],
        ['Protéger la chape', 'Une montée brutale fissure la chape.', 'Une chauffe trop rapide fissure la dalle.', {}],
      ],
    },
    {
      id: 'mes-reserve-levee', t: 'Lever les réserves', m: 'réserves réception levée délai garantie parfait achèvement',
      el: {
        x: ['boite', 300, 230, { w: 220, h: 200, t: 'Réserves' }],
        h: ['horl', 560, 160, { on: 1 }],
        k: ['boite', 560, 320, { w: 140, h: 40, t: 'Levée' }],
      },
      e: [
        ['À la réception', 'Les défauts constatés sont listés en réserves.', 'Les défauts sont listés à la réception.', {}],
        ['Corriger', 'L’entreprise corrige dans le délai convenu.', 'L’entreprise les corrige.', {}],
        ['Constater', 'La levée est constatée par écrit.', 'On constate la correction par écrit.', { k: { a: 1 } }],
      ],
    },
    {
      id: 'mes-ecs-temperature-points', t: 'Contrôler l’ECS aux points de puisage', m: 'mise en service ecs température point puisage bouclage délai',
      el: {
        b: ['bal', 200, 230, { k: 'ecs', n: 0.9 }],
        t: ['tu', [260, 200, 640, 200], { c: 'ecs', v: 1 }],
        r: ['robi', 640, 260, {}],
        th: ['thermo', 640, 120, { n: 55 }],
      },
      e: [
        ['Au ballon', 'Température de production conforme.', 'On vérifie la température au ballon.', {}],
        ['Au robinet', 'Mesurer au point le plus éloigné, après un temps d’écoulement.', 'On mesure au robinet le plus loin.', {}],
        ['Le bouclage', 'Température de retour de boucle contrôlée.', 'On vérifie la boucle d’eau chaude.', {}],
      ],
    },
  ],
};
