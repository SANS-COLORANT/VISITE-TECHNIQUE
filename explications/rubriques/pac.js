// Rubrique : pompes à chaleur.
export default {
  id: 'pac',
  titre: 'Pompes à chaleur',
  icone: 'fan',
  resume: 'COP, sources, dimensionnement, dégivrage, appoint, hybride et réglages.',
  fiches: [
    {
      id: 'pac-principe', t: 'Comment une PAC chauffe avec l’air froid', m: 'pompe chaleur principe air extérieur froid chaleur gratuite',
      el: {
        ue: ['ue', 160, 260, { on: 1, n: 1, s: 1.2 }],
        n: ['nuage', 160, 90, { n: 0.5 }],
        f: ['fl', [230, 200, 450, 200], { c: 'hpg', v: 1 }],
        f2: ['fl', [450, 320, 230, 320], { c: 'bpl', v: 1 }],
        e: ['ech', 500, 260, { on: 1 }],
        r: ['rad', 680, 260, { n: 0.8 }],
        so: ['sond', 160, 380, { n: 2 }],
      },
      e: [
        ['Même à 2 °C, l’air contient de la chaleur', 'Le fluide frigorigène s’évapore à une température inférieure à celle de l’air extérieur : il capte de la chaleur même par temps froid.', 'Même quand il fait froid, l’air contient de la chaleur que la PAC récupère.', {}],
        ['Le compresseur la remonte', 'La compression élève la température du fluide à un niveau utile pour chauffer l’eau du chauffage.', 'Le compresseur augmente la température de cette chaleur.', { $r: [['f', 'Gaz chaud']] }],
        ['La chaleur passe à l’eau', 'Au condenseur, le fluide cède sa chaleur à l’eau du circuit de chauffage.', 'Cette chaleur est donnée à l’eau des radiateurs.', { $r: [['e', 'Condenseur']] }],
      ],
    },
    {
      id: 'cop-scop', t: 'COP et SCOP', m: 'cop scop coefficient performance saisonnier rendement pac',
      el: {
        c: ['cptE', 160, 200, { t: '1 kWh' }],
        a: ['fleche', 160, 330, { dx: 200, dy: 0, t: '2 kWh gratuits', c: '#3F7FC1', on: 1 }],
        j: ['jauge', 560, 220, { w: 260, n: 0.75, t: '3 kWh de chaleur' }],
        x: ['boite', 560, 330, { w: 140, h: 40, t: 'COP 3' }],
      },
      e: [
        ['Le COP', 'Le COP est le rapport entre la chaleur fournie et l’électricité consommée à un instant donné : COP 3 signifie 3 kWh de chaleur pour 1 kWh électrique.', 'Pour 1 kWh d’électricité, la PAC donne environ 3 kWh de chaleur.', {}],
        ['Il varie', 'Le COP baisse quand l’écart de température entre la source et l’eau de chauffage augmente : par grand froid ou avec une eau très chaude.', 'Quand il fait très froid dehors, la PAC est moins efficace.', { j: { n: 0.5, t: '2 kWh de chaleur' }, x: { t: 'COP 2' }, a: { t: '1 kWh gratuit' } }],
        ['Le SCOP', 'Le SCOP est le COP moyen sur une saison de chauffe : c’est lui qui donne la consommation annuelle réelle.', 'Le SCOP donne la performance moyenne sur l’hiver.', { j: { n: 0.8, t: '3,8 kWh en moyenne' }, x: { t: 'SCOP 3,8' }, a: { t: '2,8 kWh gratuits' } }],
      ],
    },
    {
      id: 'temperature-depart-pac', t: 'Pourquoi une PAC aime l’eau tiède', m: 'température départ pac basse température radiateurs cop 35 55',
      el: {
        g: ['graph', 330, 220, { w: 360, h: 220, pts: [0.95, 0.8, 0.65, 0.52, 0.4, 0.3], xl: 'Température de départ', yl: 'COP', n: 1, m: 0.1 }],
        pl: ['pl', 640, 300, { w: 200, n: 0.6 }],
        r: ['rad', 640, 150, { n: 0.9 }],
      },
      e: [
        ['Plus l’eau est chaude, moins le COP est bon', 'Produire de l’eau à 35 °C demande moins de compression qu’à 55 °C : le COP est nettement meilleur.', 'Une PAC est plus efficace avec de l’eau tiède.', {}],
        ['Le plancher chauffant', 'Le plancher fonctionne vers 30-35 °C : configuration idéale.', 'Le plancher chauffant est idéal pour une PAC.', { $r: [['pl', 'Départ 35 °C']] }],
        ['Les radiateurs', 'Avec des radiateurs, vérifier qu’ils sont assez grands pour chauffer à 45-55 °C. Isoler le logement aide à baisser la température.', 'Avec des radiateurs, il faut vérifier qu’ils sont assez grands.', { g: { m: 0.75 }, $r: [['r', 'Départ 50 °C']] }],
      ],
    },
    {
      id: 'degivrage-pac', t: 'Le dégivrage', m: 'dégivrage givre unité extérieure inversion cycle vapeur',
      el: {
        ue: ['ue', 300, 230, { on: 1, n: 1, s: 1.4 }],
        g: ['part', 300, 230, { on: 0, w: 140, h: 120, n: 0.6, c: '#DDEFF8' }],
        v: ['gaz', 300, 110, { on: 0, n: 0.6, c: '#E8F1F6' }],
        so: ['sond', 540, 140, { n: 3 }],
        r: ['rad', 620, 300, { n: 0.8 }],
      },
      e: [
        ['Le givre se forme', 'Entre environ −5 et +7 °C avec un air humide, l’évaporateur extérieur passe sous 0 °C et se couvre de givre.', 'Par temps froid et humide, du givre se forme sur l’unité dehors.', { g: { on: 1 } }],
        ['Le cycle s’inverse', 'La PAC inverse son cycle quelques minutes : le gaz chaud réchauffe la batterie extérieure et fait fondre le givre.', 'La PAC envoie un peu de chaleur dehors pour faire fondre la glace.', { g: { n: 0.2 }, v: { on: 1 }, r: { n: 0.6 } }],
        ['C’est normal', 'Le nuage de vapeur et l’eau qui coule sont normaux. Prévoir l’évacuation de cette eau hors gel.', 'La vapeur qui s’échappe est normale.', { g: { on: 0 }, v: { on: 0 }, r: { n: 0.8 } }],
      ],
    },
    {
      id: 'pac-air-eau-monobloc-split', t: 'PAC monobloc ou bibloc', m: 'monobloc bibloc split pac air eau liaison frigorifique hydraulique',
      el: {
        ma: ['maison', 300, 250, { w: 360, h: 260 }],
        ue: ['ue', 640, 320, { on: 1, n: 1 }],
        ui: ['bal', 300, 260, { n: 0.6, k: 'ecs', s: 0.8 }],
        h: ['tu', [580, 300, 360, 300], { c: 'ch', v: 1 }],
        f: ['fl', [580, 330, 360, 330], { c: 'hpg', hid: 1 }],
      },
      e: [
        ['Monobloc', 'Tout le circuit frigorifique est dans l’unité extérieure : seuls des tuyaux d’eau entrent dans la maison. Attention au gel des tuyaux.', 'Avec le monobloc, seule de l’eau entre dans la maison.', {}],
        ['Bibloc', 'Le circuit frigorifique est réparti entre les deux unités, reliées par des liaisons frigorifiques. L’installation nécessite une attestation de capacité fluide.', 'Avec le bibloc, le fluide frigorigène circule jusqu’à l’intérieur.', { h: { hid: 1 }, f: { hid: 0, v: 1 } }],
        ['Choisir', 'Distance entre unités, risque de gel, compétences fluides de l’installateur et place disponible orientent le choix.', 'Le choix dépend de la distance et de l’installation.', {}],
      ],
    },
    {
      id: 'pac-dimensionnement', t: 'Dimensionner une PAC', m: 'dimensionnement pac puissance température base surdimensionnement point bivalence',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.95, 0.8, 0.65, 0.5, 0.35, 0.2], pts2: [0.45, 0.5, 0.55, 0.6, 0.65, 0.7], xl: 'Température extérieure', yl: 'Puissance', n: 1 }],
        ue: ['ue', 660, 220, { on: 1 }],
        so: ['sond', 660, 360, { n: -7 }],
      },
      e: [
        ['Les besoins du logement', 'Les déperditions augmentent quand il fait plus froid : on les calcule à la température de base du lieu.', 'Plus il fait froid, plus la maison a besoin de chaleur.', {}],
        ['La puissance de la PAC', 'La puissance d’une PAC air-eau baisse quand il fait plus froid. Le croisement des deux courbes est le point de bivalence.', 'La PAC donne moins de puissance quand il fait froid.', { $r: [['g', 'Point de bivalence']] }],
        ['Ni trop, ni trop peu', 'Sous-dimensionnée : l’appoint électrique travaille beaucoup. Surdimensionnée : courts cycles et usure. Viser une couverture de 80 à 100 % des besoins à la base.', 'Une PAC trop grosse ou trop petite fonctionne mal.', {}],
      ],
    },
    {
      id: 'appoint-electrique', t: 'L’appoint électrique', m: 'appoint électrique résistance relève pac grand froid consommation',
      el: {
        ue: ['ue', 160, 230, { on: 1, n: 0.6 }],
        ap: ['boite', 420, 230, { w: 130, h: 50, t: 'Appoint' }],
        t: ['tu', [230, 230, 355, 230], { c: 'ch', v: 1 }],
        t2: ['tu', [485, 230, 700, 230], { c: 'ch', v: 1 }],
        so: ['sond', 160, 380, { n: -10 }],
        c: ['cptE', 620, 360, { t: '+3 kW' }],
      },
      e: [
        ['Le rôle', 'Une résistance électrique complète la PAC quand elle ne suffit plus, par grand froid.', 'Une résistance aide la PAC quand il fait très froid.', {}],
        ['Le coût', 'L’appoint a un COP de 1 : chaque heure de fonctionnement coûte trois fois plus cher que la PAC.', 'Cette résistance consomme beaucoup plus que la PAC.', { ap: { on: 1, c: '#E0452F' } }],
        ['Bien le régler', 'Seuil d’enclenchement bas, temporisation, pas d’appoint pendant les dégivrages courts. Vérifier les compteurs d’heures.', 'On règle l’appoint pour qu’il ne s’allume que si nécessaire.', { ap: { on: 0, c: '#F26426' } }],
      ],
    },
    {
      id: 'pac-hybride', t: 'La PAC hybride', m: 'hybride pac chaudière gaz basculement prix énergie',
      el: {
        ue: ['ue', 160, 200, { on: 1, n: 1 }],
        c: ['chaud', 420, 220, { on: 0, k: 'cond', s: 0.8 }],
        r: ['rad', 650, 220, { n: 0.8 }],
        so: ['sond', 160, 360, { n: 5 }],
        t: ['tu', [230, 200, 360, 200], { c: 'ch', v: 1 }],
        t2: ['tu', [480, 220, 610, 220], { c: 'ch', v: 1 }],
      },
      e: [
        ['Deux générateurs', 'Une PAC et une chaudière gaz à condensation, pilotées par une même régulation.', 'Une PAC et une chaudière travaillent ensemble.', {}],
        ['La PAC quand il fait doux', 'Par temps doux, la PAC chauffe seule avec un bon COP.', 'Quand il fait doux, la PAC fait tout.', {}],
        ['La chaudière quand il gèle', 'Sous un seuil (température ou rapport de prix), la chaudière prend le relais. Utile en rénovation avec des radiateurs haute température.', 'Quand il fait très froid, la chaudière prend le relais.', { so: { n: -6 }, ue: { on: 0 }, c: { on: 1 }, t: { v: 0 } }],
      ],
    },
    {
      id: 'pac-eau-eau', t: 'La PAC eau-eau sur nappe', m: 'pac eau eau nappe forage puits rejet échangeur',
      el: {
        sl: ['sol', 400, 320, { w: 800, h: 260 }],
        n: ['nappe', 400, 420, { w: 800, h: 60, on: 1 }],
        p1: ['puits', 200, 190, { h: 230, on: 1 }],
        p2: ['puits', 600, 190, { h: 230, on: 1 }],
        pa: ['ue', 400, 130, { on: 1, s: 0.8 }],
        a: ['tu', [200, 190, 200, 130, 340, 130], { c: 'fr', v: 1 }],
        b: ['tu', [460, 130, 600, 130, 600, 190], { c: 'gl', v: 1 }],
      },
      e: [
        ['Une source stable', 'L’eau de nappe est entre 10 et 14 °C toute l’année : le COP est élevé et stable même en plein hiver.', 'L’eau souterraine reste tiède toute l’année.', {}],
        ['Pomper et rendre', 'L’eau est pompée dans un forage, passe dans un échangeur, puis est réinjectée dans un second forage, légèrement refroidie.', 'On pompe l’eau, on prend un peu de chaleur, puis on la remet dans le sol.', { $r: [['p2', 'Réinjection']] }],
        ['Les conditions', 'Débit suffisant, qualité d’eau compatible, déclaration ou autorisation administrative selon la puissance et la profondeur.', 'Il faut assez d’eau de bonne qualité et des autorisations.', {}],
      ],
    },
    {
      id: 'pac-air-air', t: 'La PAC air-air', m: 'pac air air multisplit gainable soufflage chauffage clim réversible',
      el: {
        ma: ['maison', 340, 250, { w: 420, h: 260 }],
        u1: ['ui', 240, 170, { on: 1, c: 'ch' }],
        u2: ['ui', 440, 170, { on: 1, c: 'ch' }],
        ue: ['ue', 680, 320, { on: 1, n: 1 }],
        f: ['fl', [620, 300, 600, 140, 240, 140], { c: 'hpg', v: 1 }],
      },
      e: [
        ['Chauffer l’air directement', 'Les unités intérieures soufflent l’air réchauffé : pas d’eau ni de radiateurs.', 'La PAC air-air chauffe directement l’air de la pièce.', {}],
        ['Réversible', 'Elle peut rafraîchir l’été en inversant le cycle.', 'Elle peut aussi rafraîchir en été.', { u1: { c: 'fr' }, u2: { c: 'fr' } }],
        ['Les limites', 'Pas d’eau chaude sanitaire, confort par soufflage, filtres à nettoyer régulièrement.', 'Elle ne fait pas l’eau chaude et ses filtres doivent être nettoyés.', { u1: { c: 'ch' }, u2: { c: 'ch' } }],
      ],
    },
    {
      id: 'pac-bruit-implantation', t: 'Bien placer l’unité extérieure', m: 'implantation unité extérieure bruit voisinage dégagement vent',
      el: {
        ma: ['maison', 260, 260, { w: 300, h: 240 }],
        ue: ['ue', 560, 330, { on: 1 }],
        o: ['onda', 650, 300, { on: 1, w: 80 }],
        m2: ['mur', 760, 260, { w: 40, h: 240 }],
        ar: ['arbre', 420, 300, {}],
      },
      e: [
        ['Le bruit', 'Ventilateur et compresseur émettent du bruit : éloigner des fenêtres de chambre et du voisinage, éviter les angles qui réverbèrent.', 'L’unité extérieure fait du bruit : on l’éloigne des chambres et des voisins.', {}],
        ['Le dégagement', 'L’air doit circuler librement : respecter les distances de la notice, ne pas souffler contre un mur proche.', 'Elle a besoin d’air autour d’elle.', { $r: [['m2', 'Trop proche']] }],
        ['Le support', 'Supports antivibratiles, surélévation au-dessus de la neige, évacuation de l’eau de dégivrage.', 'On la pose sur des supports qui absorbent les vibrations.', { o: { on: 0 } }],
      ],
    },
    {
      id: 'pac-volume-eau', t: 'Le volume d’eau minimal', m: 'volume eau minimal ballon tampon court cycle dégivrage pac',
      el: {
        ue: ['ue', 160, 230, { on: 1 }],
        b: ['bal', 420, 230, { n: 0.6, k: 'tampon', s: 0.9 }],
        r: ['rad', 660, 230, { n: 0.7 }],
        t: ['tu', [230, 230, 370, 230], { c: 'ch', v: 1 }],
        t2: ['tu', [470, 230, 620, 230], { c: 'ch', v: 1 }],
        h: ['horl', 160, 380, { on: 1 }],
      },
      e: [
        ['Pourquoi un volume minimal', 'Si le volume d’eau est trop faible, la PAC atteint sa consigne en quelques minutes et s’arrête : courts cycles.', 'Avec trop peu d’eau, la PAC s’arrête et repart sans cesse.', {}],
        ['Le dégivrage', 'Pendant le dégivrage, la PAC prend de la chaleur à l’eau : il en faut assez pour ne pas refroidir le circuit.', 'Le dégivrage a aussi besoin d’une réserve de chaleur.', {}],
        ['Les solutions', 'Ballon tampon ou volume minimal de circuit toujours ouvert, conformément à la notice du fabricant.', 'Un ballon tampon apporte le volume d’eau nécessaire.', { $r: [['b', 'Volume ajouté']] }],
      ],
    },
    {
      id: 'pac-loi-eau', t: 'Régler la loi d’eau d’une PAC', m: 'loi eau pac courbe basse consommation réglage',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.7, 0.6, 0.5, 0.4, 0.3, 0.22], pts2: [0.95, 0.82, 0.69, 0.56, 0.43, 0.3], n: 1 }],
        e: ['ecran', 650, 180, { t: 'Pente 0,6' }],
        c: ['cptE', 650, 320, { t: 'SCOP 3,9' }],
      },
      e: [
        ['Une courbe trop haute', 'Les installateurs règlent parfois large : l’eau est plus chaude que nécessaire, le COP baisse.', 'Si l’eau est trop chaude, la PAC consomme plus.', { e: { t: 'Pente 1,2' }, c: { t: 'SCOP 3,1' } }],
        ['Descendre progressivement', 'Baisser la pente par petits pas tant que le confort reste assuré dans les pièces les plus froides.', 'On baisse la courbe petit à petit tant que vous avez assez chaud.', { e: { t: 'Pente 0,6' }, c: { t: 'SCOP 3,9' } }],
        ['Pas de thermostatiques fermés', 'Robinets thermostatiques ouverts au maximum dans la pièce de référence pour laisser la loi d’eau travailler.', 'On laisse les robinets bien ouverts pour que la PAC fonctionne bien.', {}],
      ],
    },
    {
      id: 'pac-ecs-priorite', t: 'PAC et eau chaude sanitaire', m: 'pac ecs priorité ballon 55 °C appoint anti-légionelle',
      el: {
        ue: ['ue', 160, 230, { on: 1 }],
        v: ['v3', 380, 230, { n: 1 }],
        b: ['bal', 600, 150, { n: 0.4, s: 0.8 }],
        r: ['rad', 600, 340, { n: 0.3 }],
        th: ['thermo', 720, 150, { n: 48 }],
      },
      e: [
        ['La production ECS', 'La PAC chauffe le ballon via une vanne d’inversion, à une température plus élevée que le chauffage : COP plus faible.', 'La PAC chauffe aussi l’eau chaude, mais avec plus d’effort.', { b: { n: 0.9 }, th: { n: 52 } }],
        ['La limite de température', 'Au-delà de 50-55 °C, le COP chute ou la PAC n’y arrive plus : l’appoint complète.', 'Au-delà d’une certaine température, la résistance prend le relais.', {}],
        ['Le cycle anti-légionelle', 'Une montée périodique à 60 °C ou plus, assurée par l’appoint, est souvent programmée.', 'Une fois par semaine, l’eau est montée plus chaud pour l’hygiène.', { th: { n: 62 } }],
      ],
    },
    {
      id: 'pac-pannes-courantes', t: 'Pannes courantes d’une PAC', m: 'panne pac débit eau filtre pression défaut haute pression',
      el: {
        ue: ['ue', 200, 230, { on: 0, n: 0.3, a: 1 }],
        f: ['filt', 420, 230, { n: 0.9 }],
        t: ['tu', [270, 230, 385, 230], { c: 'ch', v: 0.2 }],
        t2: ['tu', [455, 230, 700, 230], { c: 'ch', v: 0.2 }],
        e: ['ecran', 200, 380, { t: 'Défaut débit' }],
        m: ['mano', 600, 120, { n: 0.6, mx: 3 }],
      },
      e: [
        ['Le défaut de débit', 'Filtre d’entrée PAC colmaté, air dans le circuit ou vanne fermée : le contrôleur de débit met la PAC en sécurité.', 'Un filtre bouché empêche l’eau de circuler et bloque la PAC.', {}],
        ['La pression', 'Pression du circuit trop basse : purger et compléter, chercher la fuite.', 'Si la pression est trop basse, on recharge et on cherche la fuite.', { m: { n: 1.5 } }],
        ['Remettre en service', 'Nettoyer le filtre, purger, acquitter le défaut et vérifier l’écart départ-retour (souvent 5 K).', 'On nettoie le filtre et la PAC repart.', { f: { n: 0.1 }, t: { v: 1 }, t2: { v: 1 }, ue: { on: 1, n: 1, a: 0 }, e: { t: 'Fonctionnement' } }],
      ],
    },
    {
      id: 'pac-inverter', t: 'La PAC inverter', m: 'inverter vitesse variable compresseur modulation tout ou rien',
      el: {
        ue: ['ue', 200, 220, { on: 1, n: 0.5 }],
        v: ['var', 420, 220, { on: 1, n: 0.5 }],
        g: ['graph', 580, 360, { w: 300, h: 90, pts: [1, 0, 1, 0, 1, 0, 1, 0], n: 1 }],
      },
      e: [
        ['Le tout ou rien', 'Un compresseur à vitesse fixe fonctionne à 100 % puis s’arrête : cycles nombreux, température qui oscille.', 'Une PAC classique s’allume à fond puis s’arrête.', {}],
        ['La vitesse variable', 'L’inverter fait varier la vitesse du compresseur : la puissance suit le besoin réel.', 'L’inverter adapte sa vitesse au besoin.', { g: { pts: [0.6, 0.55, 0.5, 0.5, 0.45, 0.5, 0.55, 0.5] } }],
        ['Les gains', 'Moins de démarrages, meilleur COP à charge partielle, confort plus stable.', 'Moins d’usure, moins de consommation, plus de confort.', {}],
      ],
    },
  ],
};
