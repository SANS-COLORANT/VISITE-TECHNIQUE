// Rubrique : conseils d'usage à donner au client.
export default {
  id: 'conseilsClient',
  titre: 'Conseils d’usage',
  icone: 'calculator',
  resume: 'Gestes simples pour le confort et les économies, à expliquer au client.',
  fiches: [
    {
      id: 'conseil-un-degre', t: 'Un degré de moins', m: 'un degré moins économie chauffage consigne 19',
      el: {
        t: ['thst', 260, 230, { t: '20 °C', s: 1.3 }],
        j: ['jauge', 560, 230, { w: 220, n: 0.7, t: 'Consommation' }],
        f: ['fleche', 380, 230, { dx: 80, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Un levier simple', 'Baisser la consigne d’un degré réduit sensiblement la consommation de chauffage.', 'Baisser d’un degré fait économiser sur le chauffage.', {}],
        ['Le bon réglage', 'Autour de 19 °C dans les pièces de vie, moins dans les chambres.', 'Environ 19 °C dans le séjour, moins dans les chambres.', { t: { t: '19 °C' }, j: { n: 0.6 } }],
        ['Sans inconfort', 'Vêtements adaptés, pas de courants d’air.', 'Un pull et pas de courant d’air suffisent.', {}],
      ],
    },
    {
      id: 'conseil-meubles-radiateurs', t: 'Dégager les radiateurs', m: 'radiateur meuble rideau cache radiateur chaleur bloquée',
      el: {
        r: ['rad', 300, 280, { n: 1 }],
        m: ['boite', 300, 200, { w: 180, h: 30, t: 'Tablette' }],
        a: ['fleche', 300, 180, { dx: 0, dy: -60, c: '#F26426', on: 0 }],
        th: ['thermo', 600, 230, { n: 18 }],
      },
      e: [
        ['La chaleur bloquée', 'Meubles, rideaux et cache-radiateurs piègent la chaleur.', 'Un meuble ou un rideau bloque la chaleur.', {}],
        ['Dégager', 'Laisser l’air circuler autour et au-dessus du radiateur.', 'On laisse de l’espace autour du radiateur.', { m: { hid: 1 }, a: { on: 1 }, th: { n: 20 } }],
        ['Le robinet thermostatique', 'Il doit « sentir » la pièce : pas de rideau dessus.', 'Le robinet ne doit pas être caché.', {}],
      ],
    },
    {
      id: 'conseil-volets-nuit', t: 'Fermer les volets la nuit', m: 'volets fermés nuit pertes fenêtres hiver',
      el: {
        f: ['fenetre', 400, 230, { n: 0, s: 1.3 }],
        l: ['nuage', 620, 100, { n: 0.3 }],
        th: ['thermo', 200, 230, { n: 19 }],
      },
      e: [
        ['La nuit', 'Les fenêtres sont une source importante de pertes.', 'La nuit, les fenêtres laissent fuir la chaleur.', {}],
        ['Les volets', 'Volets et rideaux épais ajoutent une couche isolante.', 'Fermer volets et rideaux limite les pertes.', { f: { a: 1 } }],
        ['Le jour', 'Les ouvrir au soleil pour profiter des apports gratuits.', 'Le jour, on les ouvre pour profiter du soleil.', { f: { a: 0 } }],
      ],
    },
    {
      id: 'conseil-ete-fraicheur', t: 'Garder la fraîcheur en été', m: 'été fraîcheur volets fermés aération nuit ventilateur',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        m: ['maison', 450, 260, { w: 360, h: 240, n: 0.5 }],
        th: ['thermo', 700, 260, { n: 26 }],
      },
      e: [
        ['Le jour', 'Fermer volets et fenêtres côté soleil.', 'Le jour, on ferme les volets côté soleil.', {}],
        ['La nuit', 'Ouvrir en grand quand il fait plus frais dehors.', 'La nuit, on ouvre en grand.', { s: { on: 0 }, th: { n: 23 } }],
        ['Un ventilateur', 'Un ventilateur donne une sensation de fraîcheur pour peu d’énergie.', 'Un ventilateur aide pour peu d’énergie.', {}],
      ],
    },
    {
      id: 'conseil-ecs-temperature', t: 'La bonne température du ballon', m: 'température ballon 55 60 °C économie sécurité légionelle',
      el: {
        b: ['bal', 300, 230, { k: 'ecs', n: 0.8 }],
        th: ['thermo', 540, 160, { n: 70 }],
        x: ['boite', 540, 320, { w: 160, h: 40, t: '55 à 60 °C' }],
      },
      e: [
        ['Trop chaud', 'Au-delà de 60 °C : plus de pertes, plus de calcaire, risque de brûlure.', 'Trop chaud, on gaspille et on s’entartre.', { th: { a: 1 } }],
        ['Trop froid', 'En dessous de 50 °C : risque de développement bactérien.', 'Trop froid, des bactéries peuvent se développer.', {}],
        ['Le bon réglage', 'Consigne autour de 55-60 °C : compromis entre hygiène, pertes et entartrage.', 'Autour de 55-60 °C.', { th: { n: 57, a: 0 } }],
      ],
    },
    {
      id: 'conseil-douche-bain', t: 'Douche ou bain', m: 'douche bain consommation eau chaude pommeau économe',
      el: {
        a: ['robi', 260, 160, {}],
        b: ['bal', 260, 320, { k: 'ecs', n: 0.3, s: 0.6 }],
        c: ['bal', 560, 320, { k: 'ecs', n: 0.9, s: 0.6 }],
        la: ['txt', 260, 420, { t: 'Douche', s: 13 }],
        lc: ['txt', 560, 420, { t: 'Bain', s: 13 }],
      },
      e: [
        ['Le bain', 'Un bain consomme beaucoup plus d’eau chaude qu’une douche courte.', 'Un bain consomme bien plus qu’une douche.', {}],
        ['Le pommeau économe', 'Il réduit le débit sans perte de confort.', 'Un pommeau économe réduit le débit.', {}],
        ['La durée', 'Quelques minutes de moins font une grande différence sur l’année.', 'Une douche plus courte économise beaucoup.', {}],
      ],
    },
    {
      id: 'conseil-programmation-absence', t: 'Programmer ses absences', m: 'programmation absence journée réduit thermostat économie',
      el: {
        h: ['horl', 220, 230, { on: 1, s: 1.3 }],
        g: ['graph', 520, 230, { w: 300, h: 180, pts: [0.4, 0.8, 0.5, 0.5, 0.8, 0.4] }],
        t: ['thst', 220, 390, { t: '17 °C' }],
      },
      e: [
        ['Pendant l’absence', 'Baisser de quelques degrés quand le logement est vide.', 'Quand vous êtes absent, on baisse un peu.', {}],
        ['Au retour', 'Programmer la remontée avant le retour.', 'Le chauffage remonte avant votre retour.', { g: { m: 0.8 } }],
        ['Pas d’arrêt complet', 'Couper complètement oblige à réchauffer les murs : moins efficace en hiver froid.', 'Mieux vaut baisser que tout couper.', {}],
      ],
    },
    {
      id: 'conseil-pression-chaudiere', t: 'Surveiller la pression', m: 'pression chaudière client manomètre remplissage seuil',
      el: {
        m: ['mano', 300, 230, { n: 1.5, mx: 4, t: 'bar', s: 1.4 }],
        r: ['robi', 560, 300, {}],
        x: ['boite', 560, 150, { w: 180, h: 40, t: '1 à 2 bar à froid' }],
      },
      e: [
        ['Le manomètre', 'Il indique la pression du circuit de chauffage.', 'Le cadran indique la pression.', {}],
        ['La bonne valeur', 'Généralement entre 1 et 2 bar à froid en maison individuelle.', 'Entre 1 et 2 bar quand l’installation est froide.', {}],
        ['Si elle baisse', 'Remettre à niveau par le robinet de remplissage ; si c’est fréquent, appeler.', 'Si elle baisse souvent, il faut appeler un technicien.', { m: { n: 0.6, a: 1 } }],
      ],
    },
    {
      id: 'conseil-vmc-ne-pas-couper', t: 'Ne pas couper la ventilation', m: 'vmc couper bruit humidité moisissures air',
      el: {
        c: ['caiss', 400, 100, { on: 1 }],
        b: ['bouche', 400, 250, { on: 1 }],
        h: ['multi', 620, 300, { t: '50 % HR' }],
      },
      e: [
        ['Elle doit tourner', 'La ventilation fonctionne en continu, été comme hiver.', 'La ventilation doit fonctionner tout le temps.', {}],
        ['Si on la coupe', 'L’humidité monte : condensation, moisissures, mauvais air.', 'Si on la coupe, l’humidité monte.', { c: { on: 0 }, b: { on: 0 }, h: { t: '75 % HR', a: 1 } }],
        ['Bruit ou courant d’air', 'Signaler le problème plutôt que la couper.', 'En cas de bruit, appelez plutôt que de couper.', { c: { on: 1 }, b: { on: 1 }, h: { t: '50 % HR', a: 0 } }],
      ],
    },
    {
      id: 'conseil-bouches-nettoyer', t: 'Nettoyer les bouches', m: 'nettoyer bouches vmc entrées air poussière eau savonneuse',
      el: {
        b: ['bouche', 300, 200, { on: 1, s: 1.4 }],
        p: ['part', 300, 200, { on: 1, w: 60, h: 40, n: 0.7, c: '#8A8178' }],
        e: ['bouche', 560, 200, { on: 1, k: 'ins' }],
      },
      e: [
        ['Elles s’encrassent', 'Poussière et graisse réduisent le débit.', 'La poussière bouche les bouches.', {}],
        ['Nettoyer', 'Démonter et laver à l’eau savonneuse, deux fois par an environ.', 'On les lave à l’eau savonneuse.', { p: { n: 0.1 } }],
        ['Les entrées d’air', 'Dépoussiérer aussi les entrées d’air des fenêtres, ne jamais les boucher.', 'On nettoie aussi les grilles des fenêtres.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'conseil-lire-facture', t: 'Lire sa facture d’énergie', m: 'facture énergie abonnement consommation kwh prix',
      el: {
        x: ['boite', 300, 230, { w: 220, h: 220, t: 'Facture' }],
        a: ['jauge', 600, 160, { w: 200, n: 0.3, t: 'Abonnement' }],
        b: ['jauge', 600, 300, { w: 200, n: 0.7, t: 'Consommation' }],
      },
      e: [
        ['Deux parts', 'Un abonnement fixe et une consommation en kWh.', 'Une partie fixe et une partie selon la consommation.', {}],
        ['Comparer', 'Comparer d’une année sur l’autre en tenant compte de la rigueur de l’hiver.', 'On compare d’une année à l’autre.', {}],
        ['Agir', 'Une hausse inexpliquée mérite un contrôle de l’installation.', 'Une hausse inexpliquée doit être vérifiée.', { b: { a: 1 } }],
      ],
    },
    {
      id: 'conseil-entretien-utilite', t: 'Pourquoi entretenir', m: 'entretien utilité sécurité économie durée de vie',
      el: {
        h: ['chaud', 260, 230, { on: 1, k: 'gaz', s: 0.8 }],
        a: ['jauge', 560, 140, { w: 200, n: 0.8, t: 'Sécurité' }],
        b: ['jauge', 560, 230, { w: 200, n: 0.7, t: 'Économies' }],
        c: ['jauge', 560, 320, { w: 200, n: 0.75, t: 'Durée de vie' }],
      },
      e: [
        ['Sécurité', 'Contrôle de la combustion et des sécurités.', 'L’entretien garantit votre sécurité.', {}],
        ['Économies', 'Une chaudière propre et bien réglée consomme moins.', 'Bien réglée, elle consomme moins.', {}],
        ['Durée de vie', 'Moins de pannes, appareil qui dure plus longtemps.', 'Elle dure plus longtemps.', {}],
      ],
    },
    {
      id: 'conseil-robinet-thermostatique-usage', t: 'Bien utiliser le robinet thermostatique', m: 'robinet thermostatique chiffres réglage position 3 usage',
      el: {
        r: ['rad', 300, 260, { n: 0.8 }],
        v: ['van', 430, 330, { n: 0.6 }],
        x: ['boite', 600, 200, { w: 160, h: 60, t: 'Position 3' }],
      },
      e: [
        ['Les chiffres', 'Chaque chiffre correspond à une température de pièce approximative.', 'Chaque chiffre correspond à une température.', {}],
        ['Ne pas pousser au maximum', 'Tourner au maximum ne chauffe pas plus vite, juste plus longtemps.', 'Le mettre au maximum ne chauffe pas plus vite.', {}],
        ['Régler et laisser', 'Choisir la position et laisser le robinet travailler.', 'On choisit une position et on n’y touche plus.', {}],
      ],
    },
    {
      id: 'conseil-veille-appareils', t: 'Les appareils en veille', m: 'veille appareils multiprise interrupteur consommation cachée',
      el: {
        p: ['prise', 300, 260, {}],
        a: ['lamp', 500, 200, { on: 1, n: 0.2 }],
        c: ['cptE', 640, 330, { t: 'W' }],
      },
      e: [
        ['Une consommation cachée', 'Box, télé, chargeurs consomment même éteints.', 'Certains appareils consomment même éteints.', {}],
        ['La multiprise à interrupteur', 'Couper l’ensemble d’un geste quand on ne s’en sert pas.', 'Une multiprise à interrupteur coupe tout d’un geste.', { a: { on: 0 } }],
        ['Garder', 'Ne pas couper la chaudière ou la box si elles doivent rester actives.', 'Certains appareils doivent rester branchés.', {}],
      ],
    },
    {
      id: 'conseil-panne-que-faire', t: 'En cas de panne', m: 'panne que faire client code défaut photo appeler',
      el: {
        e: ['ecran', 300, 160, { t: 'F28' }],
        h: ['chaud', 300, 320, { on: 0, k: 'gaz', s: 0.6 }],
        p: ['perso', 600, 280, { n: 0.6 }],
      },
      e: [
        ['Noter le code', 'Photographier l’écran et le code défaut.', 'Prenez en photo le code affiché.', {}],
        ['Vérifier le simple', 'Pression, courant, thermostat, gaz ouvert.', 'Vérifiez la pression et le courant.', {}],
        ['Un seul réarmement', 'Réarmer une fois ; si la panne revient, appeler sans insister.', 'Si ça recommence, appelez.', {}],
      ],
    },
    {
      id: 'conseil-odeur-gaz-geste', t: 'Odeur de gaz : les bons gestes', m: 'odeur gaz gestes sécurité ne pas allumer sortir appeler',
      el: {
        g: ['robgaz', 200, 230, { n: 1 }],
        f: ['fenetre', 420, 200, { n: 0 }],
        p: ['perso', 640, 280, { n: 0.6 }],
        x: ['eclair', 420, 340, {}],
      },
      e: [
        ['Ne rien allumer', 'Aucune flamme, aucun interrupteur, aucun appareil électrique.', 'N’allumez rien, ni lumière ni flamme.', { x: { hid: 1 } }],
        ['Couper et aérer', 'Fermer le robinet de gaz, ouvrir les fenêtres.', 'Fermez le gaz et ouvrez les fenêtres.', { g: { n: 0 }, f: { n: 1 } }],
        ['Sortir et appeler', 'Quitter les lieux et appeler les secours depuis l’extérieur.', 'Sortez et appelez les secours de dehors.', {}],
      ],
    },
  ],
};
