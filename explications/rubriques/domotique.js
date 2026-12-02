// Rubrique : domotique et objets connectés.
export default {
  id: 'domotique',
  titre: 'Domotique',
  icone: 'network',
  resume: 'Box, protocoles, volets roulants, scénarios, thermostats connectés, fiabilité.',
  fiches: [
    {
      id: 'domotique-principe', t: 'Le principe de la domotique', m: 'domotique box capteurs actionneurs scénarios maison',
      el: {
        b: ['auto', 400, 230, { on: 1, t: 'Box' }],
        c: ['sond', 160, 120, { n: 20 }],
        f: ['fenetre', 160, 340, { n: 0 }],
        l: ['lamp', 640, 120, { on: 1 }],
        r: ['chaud', 640, 340, { on: 1, k: 'elec', s: 0.5 }],
      },
      e: [
        ['Capteurs', 'Ils mesurent ou détectent : température, ouverture, présence.', 'Des capteurs observent la maison.', {}],
        ['Une centrale', 'Elle décide selon des règles.', 'Une box décide quoi faire.', {}],
        ['Actionneurs', 'Elle commande lumières, volets, chauffage.', 'Elle commande lumières, volets et chauffage.', {}],
      ],
    },
    {
      id: 'protocoles-radio-filaire', t: 'Filaire ou radio', m: 'protocole filaire radio knx zigbee wifi portée',
      el: {
        a: ['fi', [120, 160, 680, 160], { c: 'bus', v: 1 }],
        o: ['onda', 400, 320, { w: 200 }],
        la: ['txt', 400, 120, { t: 'Filaire', s: 13 }],
        lb: ['txt', 400, 400, { t: 'Radio', s: 13 }],
      },
      e: [
        ['Filaire', 'Fiable et durable, à prévoir à la construction ou en rénovation lourde.', 'Le filaire est très fiable mais demande des travaux.', {}],
        ['Radio', 'Facile à installer en rénovation ; portée et piles à surveiller.', 'La radio s’installe facilement.', {}],
        ['Compatibilité', 'Choisir des équipements compatibles entre eux.', 'Les appareils doivent pouvoir se parler.', {}],
      ],
    },
    {
      id: 'volet-roulant-motorise', t: 'Le volet roulant motorisé', m: 'volet roulant moteur tubulaire fin de course réglage',
      el: {
        f: ['fenetre', 400, 260, { n: 0 }],
        m: ['mot', 400, 110, { on: 1, k: 'mono' }],
        i: ['inter', 640, 260, { n: 1 }],
      },
      e: [
        ['Un moteur dans le tube', 'Un moteur tubulaire enroule le tablier.', 'Un moteur caché enroule le volet.', {}],
        ['Les fins de course', 'Elles arrêtent le moteur en haut et en bas.', 'Le moteur s’arrête tout seul en haut et en bas.', {}],
        ['Le réglage', 'Un mauvais réglage force le tablier ou laisse un jour.', 'Mal réglé, le volet force ou ne ferme pas bien.', { m: { a: 1 } }],
      ],
    },
    {
      id: 'volets-centralises', t: 'Centraliser les volets', m: 'centralisation volets roulants scénario soleil horaires',
      el: {
        a: ['fenetre', 200, 220, { n: 1 }],
        b: ['fenetre', 400, 220, { n: 1 }],
        c: ['fenetre', 600, 220, { n: 1 }],
        h: ['horl', 400, 380, { on: 1 }],
      },
      e: [
        ['Un ordre pour tous', 'Une commande ouvre ou ferme tous les volets.', 'Un bouton commande tous les volets.', {}],
        ['Selon l’heure', 'Fermeture au coucher du soleil.', 'Ils se ferment le soir automatiquement.', { a: { n: 0 }, b: { n: 0 }, c: { n: 0 } }],
        ['Selon le soleil', 'En été, fermeture des façades exposées.', 'L’été, ils protègent du soleil.', {}],
      ],
    },
    {
      id: 'thermostat-connecte', t: 'Le thermostat connecté', m: 'thermostat connecté application apprentissage géolocalisation',
      el: {
        t: ['thst', 260, 230, { t: '19,5 °C' }],
        e: ['ecran', 560, 140, { t: 'Appli' }],
        c: ['chaud', 560, 330, { on: 1, k: 'cond', s: 0.5 }],
      },
      e: [
        ['À distance', 'Réglage depuis le téléphone.', 'On règle depuis son téléphone.', {}],
        ['Anticiper', 'Il apprend le temps de montée en température.', 'Il apprend combien de temps il faut pour chauffer.', {}],
        ['Compatibilité', 'Vérifier la compatibilité avec la chaudière ou la PAC.', 'Il doit être compatible avec la chaudière.', {}],
      ],
    },
    {
      id: 'scenario-depart', t: 'Le scénario « je pars »', m: 'scénario départ absence lumière volets chauffage alarme',
      el: {
        p: ['inter', 160, 230, { n: 1 }],
        l: ['lamp', 400, 120, { on: 1 }],
        f: ['fenetre', 400, 320, { n: 1 }],
        t: ['thst', 640, 230, { t: '19 °C' }],
      },
      e: [
        ['Un seul bouton', 'Un appui lance plusieurs actions.', 'Un seul bouton en partant.', {}],
        ['Les actions', 'Éteindre les lumières, fermer les volets, baisser le chauffage.', 'Tout s’éteint et le chauffage baisse.', { l: { on: 0 }, f: { n: 0 }, t: { t: '16 °C' } }],
        ['Au retour', 'Le scénario inverse rétablit le confort.', 'Au retour, tout reprend.', {}],
      ],
    },
    {
      id: 'prise-connectee-mesure', t: 'La prise connectée', m: 'prise connectée mesure consommation programmation',
      el: {
        p: ['prise', 300, 230, {}],
        e: ['ecran', 560, 160, { t: '42 W' }],
        h: ['horl', 560, 320, { on: 1 }],
      },
      e: [
        ['Mesurer', 'Elle mesure la consommation de l’appareil branché.', 'Elle mesure la consommation d’un appareil.', {}],
        ['Programmer', 'Marche et arrêt à heures fixes.', 'Elle allume et éteint à heures fixes.', {}],
        ['Ses limites', 'Puissance maximale admissible à respecter.', 'Elle ne supporte pas les très gros appareils.', {}],
      ],
    },
    {
      id: 'capteur-ouverture-fenetre', t: 'Le capteur d’ouverture', m: 'capteur ouverture fenêtre aimant chauffage coupure',
      el: {
        f: ['fenetre', 300, 230, { n: 0 }],
        a: ['aimant', 380, 160, { on: 1 }],
        r: ['rad', 600, 280, { n: 1 }],
      },
      e: [
        ['Un aimant', 'Un contact détecte l’ouverture de la fenêtre.', 'Un petit aimant détecte l’ouverture.', {}],
        ['Le chauffage s’arrête', 'Le radiateur de la pièce se coupe.', 'Le radiateur se coupe.', { f: { n: 1 }, r: { n: 0 } }],
        ['Sécurité', 'Le même capteur peut servir à l’alarme.', 'Il peut aussi servir d’alarme.', {}],
      ],
    },
    {
      id: 'domotique-panne-reseau', t: 'Quand internet est coupé', m: 'domotique panne internet local cloud fonctionnement',
      el: {
        b: ['auto', 300, 230, { on: 1, t: 'Box locale' }],
        n: ['nuage', 600, 120, { n: 0.4 }],
        f: ['fi', [340, 200, 560, 140], { c: 'bus', v: 0 }],
      },
      e: [
        ['Le cloud', 'Certains systèmes dépendent d’un serveur distant.', 'Certains systèmes dépendent d’internet.', {}],
        ['La coupure', 'Sans internet, ils ne répondent plus.', 'Sans internet, ils ne marchent plus.', { f: { a: 1 } }],
        ['Préférer le local', 'Un fonctionnement local garde l’essentiel actif.', 'Mieux vaut un système qui fonctionne sans internet.', { f: { a: 0 } }],
      ],
    },
    {
      id: 'domotique-piles', t: 'Les piles des capteurs', m: 'piles capteurs radio autonomie alerte remplacement',
      el: {
        s: ['sond', 260, 230, { n: 20 }],
        b: ['batte', 460, 230, { n: 0.2 }],
        e: ['ecran', 660, 230, { t: 'Pile faible' }],
      },
      e: [
        ['Une autonomie limitée', 'Les capteurs radio fonctionnent sur pile.', 'Les capteurs sans fil ont des piles.', {}],
        ['L’alerte', 'Le système prévient quand la pile faiblit.', 'Le système prévient quand la pile est faible.', { e: { a: 1 } }],
        ['Anticiper', 'Remplacer toutes les piles en même temps chaque année.', 'On change les piles chaque année.', { b: { n: 1 }, e: { a: 0, t: 'OK' } }],
      ],
    },
    {
      id: 'interphone-portail', t: 'Portail et interphone', m: 'portail motorisé interphone sécurité photocellule',
      el: {
        p: ['boite', 300, 260, { w: 200, h: 100, t: 'Portail' }],
        m: ['mot', 160, 300, { on: 1, k: 'mono' }],
        c: ['boite', 500, 220, { w: 30, h: 30 }],
        e: ['ecran', 660, 160, { t: 'Visiophone' }],
      },
      e: [
        ['Motorisation', 'Un moteur ouvre et ferme le portail.', 'Un moteur ouvre le portail.', {}],
        ['Sécurité', 'Des photocellules arrêtent la fermeture en cas d’obstacle.', 'Des cellules arrêtent le portail s’il y a un obstacle.', { $r: [['c', 'Cellule']] }],
        ['Entretien', 'Tester régulièrement les sécurités.', 'On teste les sécurités régulièrement.', {}],
      ],
    },
    {
      id: 'alarme-intrusion', t: 'L’alarme intrusion', m: 'alarme intrusion détecteur sirène centrale télésurveillance',
      el: {
        a: ['auto', 400, 230, { on: 1, t: 'Centrale' }],
        d: ['detect', 180, 120, { on: 1, k: 'fumee' }],
        s: ['onda', 620, 120, { w: 100 }],
        p: ['perso', 180, 330, { n: 0.6 }],
      },
      e: [
        ['Détecter', 'Détecteurs de mouvement et d’ouverture.', 'Des détecteurs repèrent une intrusion.', {}],
        ['Alerter', 'Sirène et transmission vers un téléphone ou un centre.', 'Une sirène et une alerte sur le téléphone.', { a: { a: 1 } }],
        ['Les animaux', 'Choisir des détecteurs adaptés aux animaux.', 'Des détecteurs existent pour les maisons avec animaux.', { a: { a: 0 } }],
      ],
    },
    {
      id: 'delestage-intelligent', t: 'Le délestage piloté', m: 'délestage intelligent priorité appareils puissance',
      el: {
        c: ['cptE', 160, 230, { t: 'kVA' }],
        a: ['auto', 360, 230, { on: 1, t: 'Gestion' }],
        b: ['bal', 580, 140, { k: 'ecs', n: 0.6 }],
        r: ['chaud', 580, 330, { on: 1, k: 'elec', s: 0.5 }],
      },
      e: [
        ['Mesurer en temps réel', 'Le système connaît la puissance consommée.', 'Le système connaît la consommation en direct.', {}],
        ['Des priorités', 'Il coupe en premier les usages différables (ballon, recharge), puis le chauffage par zones.', 'Il coupe d’abord ce qui peut attendre.', { b: { a: 1 } }],
        ['Sans coupure générale', 'Le disjoncteur d’abonné ne saute pas.', 'Le courant ne se coupe pas.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'domotique-accessibilite', t: 'Domotique et autonomie', m: 'domotique autonomie seniors handicap commande vocale',
      el: {
        p: ['perso', 260, 280, { n: 0.6 }],
        o: ['onda', 400, 200, { w: 100 }],
        l: ['lamp', 600, 160, { on: 1 }],
        f: ['fenetre', 600, 320, { n: 1 }],
      },
      e: [
        ['Faciliter le quotidien', 'Commandes centralisées et vocales pour les personnes à mobilité réduite.', 'Elle facilite la vie des personnes à mobilité réduite.', {}],
        ['Sécuriser', 'Éclairage automatique la nuit, détection de chute.', 'Lumière automatique la nuit.', {}],
        ['Simplicité', 'Une interface simple vaut mieux que des fonctions nombreuses.', 'L’essentiel est que ce soit simple.', {}],
      ],
    },
    {
      id: 'domotique-securite-donnees', t: 'Protéger son installation connectée', m: 'sécurité objets connectés mot de passe mise à jour wifi',
      el: {
        b: ['auto', 300, 230, { on: 1, t: 'Box' }],
        x: ['boite', 560, 160, { w: 180, h: 40, t: 'Mot de passe' }],
        y: ['boite', 560, 300, { w: 180, h: 40, t: 'Mises à jour' }],
      },
      e: [
        ['Changer les mots de passe', 'Ne jamais garder les identifiants par défaut.', 'On change les mots de passe d’origine.', {}],
        ['Mettre à jour', 'Les mises à jour corrigent les failles.', 'Les mises à jour protègent.', {}],
        ['Réseau séparé', 'Un réseau dédié aux objets limite les risques.', 'Un réseau séparé est plus sûr.', {}],
      ],
    },
    {
      id: 'domotique-ecs-solaire-pilotage', t: 'Piloter selon la production solaire', m: 'pilotage solaire autoconsommation lave-linge ballon domotique',
      el: {
        p: ['pv', 180, 120, { on: 1 }],
        a: ['auto', 400, 230, { on: 1, t: 'Pilotage' }],
        b: ['bal', 620, 140, { k: 'ecs', n: 0.4 }],
        l: ['prise', 620, 330, {}],
      },
      e: [
        ['Surveiller la production', 'Le système mesure le surplus solaire.', 'Le système voit quand les panneaux produisent.', {}],
        ['Lancer les appareils', 'Il démarre ballon et appareils programmables au bon moment.', 'Il démarre les appareils au bon moment.', { b: { n: 0.9 } }],
        ['Gain', 'Plus d’autoconsommation, moins d’achat au réseau.', 'On achète moins d’électricité.', {}],
      ],
    },
  ],
};
