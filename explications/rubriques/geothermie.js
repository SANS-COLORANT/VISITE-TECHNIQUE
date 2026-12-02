// Rubrique : géothermie.
export default {
  id: 'geothermie',
  titre: 'Géothermie',
  icone: 'arrow-in',
  resume: 'Sondes verticales, capteurs horizontaux, nappes, puits canadien et géocooling.',
  fiches: [
    {
      id: 'temperature-sol', t: 'La température du sous-sol', m: 'température sol profondeur stable 12 °C saison',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 340 }],
        t1: ['thermo', 200, 150, { n: 2 }],
        t2: ['thermo', 400, 260, { n: 9 }],
        t3: ['thermo', 600, 380, { n: 12 }],
        s: ['nuage', 200, 60, { n: 0.6 }],
      },
      e: [
        ['En surface, ça varie', 'En surface, la température du sol suit les saisons et la météo.', 'Près de la surface, le sol est froid en hiver et chaud en été.', {}],
        ['En profondeur, c’est stable', 'À partir d’une dizaine de mètres, la température est stable toute l’année, autour de 12 à 14 °C en France.', 'Plus bas, la température reste la même toute l’année.', { $r: [['t3', 'Stable toute l’année']] }],
        ['Une source idéale', 'Cette stabilité fait du sous-sol une source de chaleur en hiver et de fraîcheur en été pour une pompe à chaleur.', 'C’est une source de chaleur très régulière pour une pompe à chaleur.', {}],
      ],
    },
    {
      id: 'sonde-verticale', t: 'La sonde géothermique verticale', m: 'sonde verticale forage 100 m tube u glycol pac sol eau',
      el: {
        sl: ['sol', 400, 290, { w: 800, h: 360 }],
        sg: ['sgeo', 300, 140, { h: 300, on: 1 }],
        pa: ['ue', 600, 80, { on: 1, s: 0.7 }],
        t: ['tu', [300, 140, 300, 80, 550, 80], { c: 'gl', v: 1 }],
        t2: ['thermo', 420, 330, { n: 12 }],
      },
      e: [
        ['Un forage profond', 'Un forage de 50 à 150 m reçoit un tube en U (ou double U) scellé par un coulis conducteur.', 'On fore un trou profond dans lequel on glisse un tube.', {}],
        ['L’eau glycolée circule', 'Un mélange eau-antigel descend, se réchauffe au contact du sol puis remonte vers la pompe à chaleur.', 'Un liquide antigel descend, se réchauffe et remonte.', { $r: [['sg', 'Échange avec le sol']] }],
        ['Peu de place', 'La surface au sol est minime. Le forage exige une déclaration et un foreur qualifié ; une étude dimensionne la longueur.', 'Ça prend très peu de place dans le jardin.', {}],
      ],
    },
    {
      id: 'capteur-horizontal', t: 'Le capteur horizontal', m: 'capteur horizontal enterré nappe tubes surface jardin',
      el: {
        sl: ['sol', 400, 320, { w: 800, h: 260 }],
        c: ['chor', 400, 330, { w: 560, on: 1 }],
        ma: ['maison', 140, 150, { w: 180, h: 140 }],
        t: ['tu', [140, 220, 140, 330, 120, 330], { c: 'gl', v: 1 }],
      },
      e: [
        ['Des tubes peu profonds', 'Des boucles de tube sont enterrées entre 60 cm et 1,2 m sur une grande surface.', 'Des tuyaux sont enterrés dans le jardin, pas très profond.', {}],
        ['La surface nécessaire', 'Il faut environ 1,5 à 2 fois la surface chauffée. Pas d’arbres ni de construction au-dessus.', 'Il faut un grand terrain, environ deux fois la surface de la maison.', {}],
        ['La recharge', 'Le soleil et la pluie rechargent le sol en surface : ne pas recouvrir d’une surface étanche.', 'Le soleil et la pluie rechargent le sol : on ne le recouvre pas.', {}],
      ],
    },
    {
      id: 'champ-sondes', t: 'Le champ de sondes', m: 'champ sondes collectif tertiaire espacement équilibre thermique',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        s1: ['sgeo', 200, 150, { h: 260, on: 1 }],
        s2: ['sgeo', 330, 150, { h: 260, on: 1 }],
        s3: ['sgeo', 460, 150, { h: 260, on: 1 }],
        s4: ['sgeo', 590, 150, { h: 260, on: 1 }],
        c: ['coll', 400, 100, { n: 4, c: 'gl' }],
      },
      e: [
        ['Plusieurs forages', 'Pour un bâtiment tertiaire ou collectif, plusieurs sondes sont reliées à un collecteur.', 'Pour un grand bâtiment, on fait plusieurs forages.', {}],
        ['L’espacement', 'Un espacement d’environ 8 à 10 m évite que les sondes ne se refroidissent mutuellement.', 'Les forages sont espacés pour ne pas se gêner.', {}],
        ['L’équilibre annuel', 'Si on prend beaucoup plus de chaleur l’hiver qu’on n’en rend l’été, le sol se refroidit d’année en année : on l’équilibre avec le rafraîchissement.', 'On rend un peu de chaleur au sol en été pour qu’il ne s’épuise pas.', {}],
      ],
    },
    {
      id: 'geocooling', t: 'Le géocooling', m: 'géocooling rafraîchissement gratuit échangeur sondes été plancher',
      el: {
        sl: ['sol', 400, 330, { w: 800, h: 260 }],
        sg: ['sgeo', 160, 210, { h: 220, on: 1 }],
        e: ['ech', 400, 120, { on: 1 }],
        pl: ['pl', 640, 160, { w: 220, n: 0.2 }],
        a: ['tu', [160, 210, 160, 120, 360, 120], { c: 'gl', v: 1 }],
        b: ['tu', [440, 120, 640, 120, 640, 140], { c: 'fr', v: 1 }],
        s: ['soleil', 640, 50, { on: 1 }],
      },
      e: [
        ['L’été, le sol est frais', 'En été, le sol reste vers 12 à 14 °C, plus frais que la maison.', 'En été, le sol est plus frais que la maison.', {}],
        ['Rafraîchir sans compresseur', 'L’eau des sondes refroidit directement le circuit du plancher via un échangeur : seule la pompe consomme.', 'On fait circuler cette fraîcheur dans le plancher, presque gratuitement.', { $r: [['e', 'Compresseur arrêté']] }],
        ['Les limites', 'Rafraîchissement doux (2 à 3 °C), surveiller le point de rosée pour éviter la condensation au sol.', 'Le rafraîchissement est doux et on évite que le sol ne mouille.', {}],
      ],
    },
    {
      id: 'puits-canadien', t: 'Le puits canadien', m: 'puits canadien provençal air enterré préchauffage rafraîchissement',
      el: {
        sl: ['sol', 400, 330, { w: 800, h: 240 }],
        ma: ['maison', 620, 160, { w: 260, h: 200 }],
        p: ['ga', [100, 140, 100, 300, 560, 300, 560, 200], { c: 'fr', v: 1, w: 22 }],
        so: ['sond', 100, 90, { n: -3 }],
        si: ['sond', 600, 260, { n: 7 }],
      },
      e: [
        ['Faire passer l’air dans le sol', 'L’air neuf de la ventilation traverse un tube enterré à environ 1,5 à 2 m avant d’entrer dans la maison.', 'L’air neuf passe dans un tuyau enterré avant d’entrer.', {}],
        ['En hiver', 'L’air extérieur froid est préchauffé par le sol.', 'En hiver, l’air est réchauffé par le sol.', {}],
        ['En été et précautions', 'En été, l’air est rafraîchi. Pente et évacuation des condensats indispensables, tubes lisses et nettoyables pour l’hygiène.', 'En été, il est rafraîchi. Le tuyau doit pouvoir s’égoutter et se nettoyer.', { so: { n: 32 }, si: { n: 21 }, p: { c: 'ch' } }],
      ],
    },
    {
      id: 'fluide-glycol', t: 'Le fluide caloporteur des sondes', m: 'glycol monopropylène antigel concentration réfractomètre',
      el: {
        sg: ['sgeo', 200, 150, { h: 260, on: 1 }],
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        m: ['multi', 560, 120, { t: '−12 °C' }],
        b: ['bout', 680, 140, { on: 1 }],
      },
      e: [
        ['Pourquoi un antigel', 'Le fluide qui revient de la PAC peut descendre sous 0 °C : il faut un antigel pour qu’il ne gèle pas.', 'Le liquide peut devenir très froid : on ajoute un antigel.', {}],
        ['Le bon dosage', 'Monopropylène glycol dosé selon la température minimale prévue, souvent pour une protection vers −10 à −15 °C.', 'On dose l’antigel selon le froid prévu.', {}],
        ['Contrôler', 'Mesurer la protection au réfractomètre et le pH ; vérifier la pression du circuit.', 'Le technicien vérifie la protection avec un petit appareil.', { $r: [['m', 'Protection mesurée']] }],
      ],
    },
    {
      id: 'test-reponse-thermique', t: 'Le test de réponse thermique', m: 'trt test réponse thermique conductivité sol dimensionnement',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        sg: ['sgeo', 300, 150, { h: 260, on: 1 }],
        c: ['chaud', 560, 90, { on: 1, k: 'elec', s: 0.6 }],
        g: ['graph', 600, 300, { w: 220, h: 120, pts: [0.1, 0.4, 0.55, 0.62, 0.66, 0.69], n: 1 }],
      },
      e: [
        ['Mesurer le sol', 'Sur un grand projet, on chauffe le fluide d’une sonde test pendant plusieurs jours avec une puissance connue.', 'On teste le sol en y injectant de la chaleur pendant plusieurs jours.', {}],
        ['Analyser la courbe', 'L’évolution de la température donne la conductivité thermique du terrain.', 'La courbe de température révèle la qualité du sol.', {}],
        ['Dimensionner juste', 'Le nombre et la profondeur des sondes sont calculés avec ces valeurs mesurées plutôt qu’estimées.', 'On peut ainsi forer juste ce qu’il faut.', {}],
      ],
    },
    {
      id: 'geothermie-profonde', t: 'La géothermie profonde', m: 'géothermie profonde doublet dogger réseau chaleur aquifère',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        n: ['nappe', 400, 430, { w: 800, h: 50, on: 1 }],
        p1: ['puits', 300, 150, { h: 280, on: 1 }],
        p2: ['puits', 500, 150, { h: 280, on: 1 }],
        e: ['ech', 400, 90, { on: 1 }],
        th: ['thermo', 680, 380, { n: 70 }],
      },
      e: [
        ['Une eau chaude profonde', 'À 1 500-2 000 m, certains aquifères contiennent une eau à 60-80 °C (par exemple le Dogger en Île-de-France).', 'Très profond, l’eau du sous-sol est chaude.', {}],
        ['Le doublet', 'Un puits de production remonte l’eau chaude, un échangeur transfère sa chaleur, un puits d’injection la renvoie dans la même couche.', 'On la remonte, on prend sa chaleur, puis on la renvoie sous terre.', {}],
        ['Un réseau de chaleur', 'La chaleur alimente un réseau qui dessert des milliers de logements.', 'Cette chaleur chauffe des quartiers entiers.', {}],
      ],
    },
    {
      id: 'pac-geo-performance', t: 'Pourquoi la PAC géothermique est performante', m: 'pac géothermique cop stable hiver comparaison air eau',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.7, 0.7, 0.71, 0.71, 0.72, 0.72], pts2: [0.3, 0.38, 0.47, 0.56, 0.64, 0.72], xl: 'Température extérieure', yl: 'COP', n: 1 }],
        a: ['txt', 650, 150, { t: 'Géothermie', s: 15 }],
        b: ['txt', 650, 260, { t: 'Air-eau', s: 15 }],
      },
      e: [
        ['Une source stable', 'La source reste vers 5 à 10 °C côté fluide, même quand il gèle dehors : le COP reste stable.', 'La géothermie garde la même efficacité même par grand froid.', {}],
        ['Comparée à l’air', 'Une PAC air-eau perd en efficacité par grand froid, justement quand les besoins sont les plus forts.', 'Une PAC sur l’air devient moins efficace quand il fait très froid.', {}],
        ['Le prix', 'Investissement plus élevé (forage), mais SCOP de 4 à 5, pas de dégivrage ni d’unité extérieure.', 'Elle coûte plus cher à installer mais consomme moins.', {}],
      ],
    },
    {
      id: 'sondes-fuite-pression', t: 'Contrôler un circuit de sondes', m: 'pression circuit sondes fuite purge air glycol entretien',
      el: {
        sg: ['sgeo', 200, 160, { h: 240, on: 1 }],
        sl: ['sol', 400, 310, { w: 800, h: 300 }],
        m: ['mano', 500, 110, { n: 1.5, mx: 4 }],
        v: ['vase', 640, 110, { n: 0.5 }],
        pu: ['purg', 380, 80, { on: 0 }],
      },
      e: [
        ['La pression', 'Le circuit des sondes est fermé, sous pression, avec son propre vase d’expansion et sa soupape.', 'Le circuit des sondes a sa propre pression.', {}],
        ['Une baisse de pression', 'Pression qui baisse : fuite (raccord, échangeur) ou air dégazé. Une fuite dans le sol est rare mais grave.', 'Si la pression baisse, il faut chercher une fuite.', { m: { n: 0.5, a: 1 } }],
        ['Purger et compléter', 'Purger l’air, compléter avec le même fluide glycolé, contrôler la concentration.', 'On purge et on complète avec le même liquide antigel.', { m: { n: 1.5, a: 0 }, pu: { on: 1 } }],
      ],
    },
    {
      id: 'stockage-intersaisonnier', t: 'Le stockage de chaleur dans le sol', m: 'stockage intersaisonnier sol chaleur été hiver solaire',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        s1: ['sgeo', 300, 150, { h: 240, on: 1 }],
        s2: ['sgeo', 500, 150, { h: 240, on: 1 }],
        cp: ['capt', 400, 70, { n: 0.8 }],
        pa: ['part', 400, 280, { on: 1, w: 260, h: 160, n: 0.3, c: '#F2A23A' }],
      },
      e: [
        ['Stocker l’été', 'L’été, la chaleur en excès (capteurs solaires, rafraîchissement) est injectée dans le sol par les sondes.', 'L’été, on stocke la chaleur en trop dans le sol.', {}],
        ['Récupérer l’hiver', 'L’hiver, la PAC puise dans ce sol réchauffé : meilleur COP.', 'L’hiver, on la récupère.', { pa: { n: 0.15 }, cp: { n: 0.2 } }],
        ['Les conditions', 'Sol peu perméable (peu de circulation d’eau qui emporterait la chaleur), champ de sondes compact.', 'Il faut un sol où l’eau ne circule pas trop.', {}],
      ],
    },
    {
      id: 'forage-autorisation', t: 'Avant de forer', m: 'forage déclaration gmi zone réglementaire carte qualification foreur',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        p: ['puits', 400, 150, { h: 240, on: 0 }],
        d: ['boite', 160, 90, { w: 200, h: 50, t: 'Déclaration\npréalable' }],
        z: ['boite', 640, 90, { w: 200, h: 50, t: 'Zone verte\norange ou rouge' }],
      },
      e: [
        ['La réglementation', 'La géothermie de minime importance est soumise à déclaration ; une carte classe le territoire selon les risques géologiques.', 'Avant de forer, il faut déclarer le projet.', {}],
        ['Les risques', 'Cavités, gypse, nappes superposées, sols gonflants : un forage mal réalisé peut mettre en communication des nappes.', 'Un forage mal fait peut abîmer le sous-sol.', { $r: [['z', 'Avis d’expert si orange']] }],
        ['Les professionnels', 'Foreur qualifié, rapport de fin de travaux, test d’étanchéité du coulis.', 'Le forage est réalisé par un professionnel qualifié.', { p: { on: 1 } }],
      ],
    },
    {
      id: 'capteur-corbeille', t: 'Les capteurs compacts (corbeilles)', m: 'corbeille géothermique capteur compact spirale 3 m',
      el: {
        sl: ['sol', 400, 300, { w: 800, h: 320 }],
        c1: ['pot', 250, 300, { n: 0, s: 1.3 }],
        c2: ['pot', 400, 300, { n: 0, s: 1.3 }],
        c3: ['pot', 550, 300, { n: 0, s: 1.3 }],
        t: ['tu', [250, 260, 250, 180, 550, 180, 550, 260], { c: 'gl', v: 1 }],
      },
      e: [
        ['Entre horizontal et vertical', 'Des spirales de tube (corbeilles) sont enterrées à quelques mètres, dans des trous de grand diamètre.', 'Des tuyaux en spirale sont enterrés dans des trous peu profonds.', {}],
        ['Moins de surface', 'Moins d’emprise qu’un capteur horizontal, pas de forage profond.', 'Il faut moins de place qu’un capteur classique et pas de forage.', {}],
        ['Le dimensionnement', 'Le nombre de corbeilles dépend des besoins et de la nature du sol, humide de préférence.', 'Leur nombre dépend de la maison et du terrain.', {}],
      ],
    },
    {
      id: 'eau-de-mer-riviere', t: 'La chaleur des lacs et rivières', m: 'thalassothermie eau mer lac rivière pac source',
      el: {
        n: ['nappe', 400, 380, { w: 800, h: 120, on: 1 }],
        p: ['pomp', 200, 300, { on: 1 }],
        e: ['ech', 400, 180, { on: 1 }],
        b: ['maison', 650, 170, { w: 200, h: 160 }],
        a: ['tu', [200, 300, 200, 180, 360, 180], { c: 'fr', v: 1 }],
      },
      e: [
        ['Une grande masse d’eau', 'Mer, lac ou rivière ont une température plus stable que l’air : une source pour des PAC de grande puissance.', 'L’eau d’un lac ou de la mer peut servir de source de chaleur.', {}],
        ['Un échangeur intermédiaire', 'L’eau brute passe dans un échangeur protégé contre l’encrassement et les organismes marins.', 'Un échangeur sépare l’eau naturelle du circuit.', {}],
        ['Chauffer et rafraîchir', 'Utilisée en réseau pour chauffer l’hiver et rafraîchir l’été (thalassothermie).', 'Elle sert à chauffer l’hiver et rafraîchir l’été.', {}],
      ],
    },
    {
      id: 'sol-gel-capteur', t: 'Un capteur sous-dimensionné', m: 'capteur sous-dimensionné gel sol cop baisse sécurité basse pression',
      el: {
        sl: ['sol', 400, 320, { w: 800, h: 260 }],
        c: ['chor', 400, 330, { w: 420, on: 1 }],
        g: ['part', 400, 330, { on: 0, w: 460, h: 60, n: 0.5, c: '#DDEFF8' }],
        th: ['thermo', 680, 260, { n: 2 }],
        ue: ['ue', 160, 120, { on: 1, s: 0.7 }],
      },
      e: [
        ['Trop peu de tube', 'Un capteur trop court extrait trop de chaleur par mètre : le sol autour se refroidit.', 'Si le capteur est trop petit, le sol se refroidit trop.', {}],
        ['Le sol gèle', 'Le fluide descend très bas, le sol gèle autour des tubes, le COP chute et la PAC se met en sécurité basse pression.', 'Le sol gèle et la pompe à chaleur se met en sécurité.', { g: { on: 1 }, th: { n: -4 }, ue: { a: 1 } }],
        ['La solution', 'Rallonger le capteur ou réduire la puissance prélevée ; l’étude initiale évite ce cas.', 'Il faut agrandir le capteur.', { g: { on: 0 }, c: { w: 600 }, th: { n: 3 }, ue: { a: 0 } }],
      ],
    },
  ],
};
