// Rubrique : réseaux de chaleur et sous-stations.
export default {
  id: 'reseauxChaleur',
  titre: 'Réseaux de chaleur',
  icone: 'distribution',
  resume: 'Sous-stations, échangeurs, primaire et secondaire, comptage, températures et pannes.',
  fiches: [
    {
      id: 'reseau-principe', t: 'Le principe d’un réseau de chaleur', m: 'réseau chaleur urbain centrale production distribution quartier',
      el: {
        c: ['chaud', 140, 230, { on: 1, k: 'bois', s: 0.9 }],
        d: ['tu', [200, 180, 720, 180], { c: 'ch', v: 1 }],
        r: ['tu', [720, 280, 200, 280], { c: 'fr', v: 1 }],
        m1: ['maison', 380, 100, { w: 120, h: 90 }],
        m2: ['maison', 560, 100, { w: 120, h: 90 }],
        m3: ['maison', 470, 380, { w: 120, h: 90 }],
      },
      e: [
        ['Une production centralisée', 'Une ou plusieurs centrales produisent la chaleur (bois, géothermie, récupération, gaz).', 'Une grande chaufferie produit la chaleur pour tout un quartier.', {}],
        ['Des canalisations enterrées', 'Un réseau de canalisations isolées transporte l’eau chaude ou surchauffée jusqu’aux bâtiments.', 'Des tuyaux enterrés transportent l’eau chaude.', {}],
        ['Une sous-station par bâtiment', 'Chaque bâtiment est raccordé par une sous-station qui transfère la chaleur à ses propres circuits.', 'Chaque bâtiment récupère la chaleur dans sa sous-station.', {}],
      ],
    },
    {
      id: 'sous-station', t: 'La sous-station', m: 'sous-station échangeur primaire secondaire vanne régulation compteur',
      el: {
        e: ['ech', 400, 230, { on: 1, s: 1.2 }],
        p1: ['tu', [80, 170, 350, 170], { c: 'ch', v: 1 }],
        p2: ['tu', [350, 290, 80, 290], { c: 'fr', v: 1 }],
        s1: ['tu', [450, 170, 720, 170], { c: 'ch', v: 1 }],
        s2: ['tu', [720, 290, 450, 290], { c: 'ti', v: 1 }],
        v: ['v2', 220, 170, { n: 0.6 }],
        c: ['cpt', 220, 290, { t: 'MWh' }],
      },
      e: [
        ['Le primaire', 'Côté primaire, l’eau du réseau traverse l’échangeur. Elle appartient à l’exploitant du réseau.', 'D’un côté passe l’eau du réseau.', { $r: [['p1', 'Primaire']] }],
        ['Le secondaire', 'Côté secondaire, l’eau des circuits du bâtiment se réchauffe sans jamais se mélanger avec le primaire.', 'De l’autre côté, l’eau du bâtiment se réchauffe.', { $r: [['s1', 'Secondaire']] }],
        ['Régulation et comptage', 'Une vanne deux voies règle le débit primaire selon la température secondaire ; un compteur d’énergie mesure la chaleur livrée.', 'Une vanne règle la chaleur prise et un compteur la mesure.', {}],
      ],
    },
    {
      id: 'retour-froid-reseau', t: 'Pourquoi le réseau veut un retour froid', m: 'retour froid delta t réseau chaleur pénalité débit performance',
      el: {
        e: ['ech', 400, 230, { on: 1 }],
        p1: ['tu', [80, 170, 350, 170], { c: 'ch', v: 1 }],
        p2: ['tu', [350, 290, 80, 290], { c: 'ti', v: 1.5 }],
        s1: ['sond', 200, 120, { n: 90 }],
        s2: ['sond', 200, 340, { n: 70 }],
        j: ['jauge', 600, 230, { w: 200, n: 0.3, t: 'Écart 20 K' }],
      },
      e: [
        ['Un retour trop chaud', 'Un retour chaud signifie que l’on a fait circuler beaucoup d’eau pour peu d’énergie : pompes du réseau sollicitées, capacité limitée.', 'Si l’eau revient chaude, on a fait circuler de l’eau pour rien.', {}],
        ['Les causes', 'Vannes qui fuient, by-pass ouverts côté secondaire, mauvais équilibrage, régulation inadaptée.', 'Des vannes qui fuient ou des mauvais réglages en sont la cause.', {}],
        ['Un retour froid', 'Grand écart de température : moins de débit, moins de pertes, meilleure valorisation de la géothermie ou de la condensation.', 'Un retour froid rend tout le réseau plus efficace.', { p2: { c: 'fr', v: 0.6 }, s2: { n: 45 }, j: { n: 0.75, t: 'Écart 45 K' } }],
      ],
    },
    {
      id: 'compteur-energie', t: 'Le compteur d’énergie thermique', m: 'compteur énergie thermique calculateur débitmètre sondes appairées',
      el: {
        d: ['cpt', 400, 290, { t: 'Débit' }],
        s1: ['sond', 250, 150, { n: 80 }],
        s2: ['sond', 250, 290, { n: 50 }],
        t1: ['tu', [80, 150, 720, 150], { c: 'ch', v: 1 }],
        t2: ['tu', [720, 290, 80, 290], { c: 'fr', v: 1 }],
        e: ['ecran', 580, 220, { t: '12 345 kWh' }],
      },
      e: [
        ['Trois mesures', 'Un débitmètre et deux sondes appairées (aller et retour) alimentent un calculateur.', 'Le compteur mesure le débit et deux températures.', {}],
        ['Le calcul', 'Énergie = débit × écart de température × capacité thermique de l’eau, intégré en continu.', 'Il calcule la chaleur livrée en continu.', {}],
        ['Les erreurs', 'Sondes inversées, mal immergées ou débitmètre mal placé faussent la facturation : contrôler à la mise en service.', 'Des sondes mal placées faussent la mesure.', {}],
      ],
    },
    {
      id: 'eau-surchauffee', t: 'Eau chaude ou eau surchauffée', m: 'eau surchauffée 180 °C pression réseau basse température 4e génération',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'ch', v: 1, w: 20 }],
        th: ['thermo', 250, 120, { n: 150 }],
        m: ['mano', 500, 120, { n: 12, mx: 20 }],
        g: ['graph', 400, 360, { w: 340, h: 80, pts: [0.95, 0.75, 0.5, 0.3], n: 1 }],
      },
      e: [
        ['L’eau surchauffée', 'Les anciens réseaux transportent de l’eau à plus de 110 °C, maintenue liquide par une forte pression.', 'Certains réseaux transportent de l’eau très chaude sous pression.', {}],
        ['Baisser les températures', 'Les réseaux récents fonctionnent à plus basse température : moins de pertes, intégration des énergies renouvelables.', 'Les réseaux modernes utilisent de l’eau moins chaude.', { th: { n: 75 }, m: { n: 6 } }],
        ['La 4e génération', 'Réseaux basse température, parfois tempérés avec PAC dans les bâtiments.', 'Les plus récents fonctionnent presque à l’eau tiède.', { th: { n: 45 } }],
      ],
    },
    {
      id: 'canalisations-preisolees', t: 'Les canalisations pré-isolées', m: 'canalisation pré-isolée mousse fil détection fuite enterrée',
      el: {
        sl: ['sol', 400, 330, { w: 800, h: 240 }],
        t1: ['tu', [80, 320, 720, 320], { c: 'ch', v: 1, w: 20 }],
        t2: ['tu', [720, 380, 80, 380], { c: 'fr', v: 1, w: 20 }],
        f: ['fi', [80, 305, 720, 305], { c: 'cmd' }],
        g: ['goutte', 500, 340, { on: 0, n: 2, h: 30 }],
      },
      e: [
        ['Tube, mousse et gaine', 'Un tube acier entouré de mousse isolante et d’une gaine plastique : les pertes sont limitées.', 'Les tuyaux sont très bien isolés dans le sol.', {}],
        ['Le fil de détection', 'Des fils noyés dans la mousse détectent l’humidité : une fuite ou une entrée d’eau est localisée.', 'Des fils détectent les fuites.', { g: { on: 1 }, f: { v: 1 } }],
        ['Intervenir vite', 'Une infiltration dégrade l’isolant et corrode le tube : réparer rapidement.', 'On répare vite pour ne pas abîmer le tuyau.', { g: { on: 0 } }],
      ],
    },
    {
      id: 'ecs-sous-station', t: 'L’eau chaude sanitaire en sous-station', m: 'ecs sous-station échangeur priorité ballon bouclage',
      el: {
        e1: ['ech', 300, 160, { on: 1 }],
        e2: ['ech', 300, 320, { on: 1 }],
        p: ['tu', [80, 160, 260, 160], { c: 'ch', v: 1 }],
        p2: ['tu', [80, 320, 260, 320], { c: 'ch', v: 1 }],
        b: ['bal', 560, 320, { n: 0.7, s: 0.9 }],
        r: ['rad', 560, 140, { n: 0.6 }],
      },
      e: [
        ['Deux échangeurs', 'Un échangeur pour le chauffage, un autre pour l’eau chaude sanitaire, chacun avec sa régulation.', 'Un échangeur pour le chauffage, un pour l’eau chaude.', {}],
        ['La priorité', 'La production d’eau chaude peut être prioritaire et limiter temporairement le chauffage.', 'L’eau chaude peut passer en priorité.', {}],
        ['La légionelle', 'Températures de production et de bouclage surveillées, avec un échangeur dimensionné pour les pointes.', 'Les températures sont surveillées pour l’hygiène.', {}],
      ],
    },
    {
      id: 'pression-differentielle-reseau', t: 'La pression différentielle disponible', m: 'pression différentielle disponible régulateur delta p sous-station bout réseau',
      el: {
        m1: ['mano', 160, 120, { n: 3, mx: 5 }],
        m2: ['mano', 640, 120, { n: 0.4, mx: 5 }],
        t: ['tu', [80, 220, 720, 220], { c: 'ch', v: 1 }],
        t2: ['tu', [720, 320, 80, 320], { c: 'fr', v: 1 }],
        r: ['reduc', 640, 220, { n: 0.5 }],
      },
      e: [
        ['Elle varie le long du réseau', 'Près de la centrale, l’écart entre aller et retour est fort ; en bout de réseau, il est faible.', 'La pression disponible diminue en s’éloignant de la centrale.', {}],
        ['Le régulateur', 'Un régulateur de pression différentielle stabilise la pression vue par la vanne de régulation.', 'Un régulateur stabilise la pression à l’entrée du bâtiment.', { $r: [['r', 'Régulateur Δp']] }],
        ['En bout de réseau', 'Pression insuffisante : débit limité, puissance non atteinte en grand froid. À signaler à l’exploitant.', 'En bout de réseau, la puissance peut manquer.', {}],
      ],
    },
    {
      id: 'recuperation-chaleur-fatale', t: 'La chaleur de récupération', m: 'chaleur fatale récupération incinération industrie data center',
      el: {
        u: ['boite', 160, 220, { w: 180, h: 80, t: 'Usine\nData center' }],
        e: ['ech', 380, 220, { on: 1 }],
        f: ['fu', [160, 170, 160, 70], { c: 'vp', v: 1 }],
        t: ['tu', [420, 220, 720, 220], { c: 'ch', v: 1 }],
        ue: ['ue', 600, 340, { on: 1, s: 0.7 }],
      },
      e: [
        ['Une chaleur perdue', 'Industries, incinérateurs, data centers rejettent de la chaleur dans l’air ou l’eau.', 'Beaucoup d’activités rejettent de la chaleur perdue.', {}],
        ['La récupérer', 'Un échangeur, parfois une PAC pour remonter la température, injecte cette chaleur dans le réseau.', 'On la récupère pour chauffer des logements.', { f: { v: 0.2 } }],
        ['L’intérêt', 'Énergie déjà produite, peu carbonée, prix stable.', 'C’est une énergie peu chère et peu polluante.', {}],
      ],
    },
    {
      id: 'mise-en-service-sous-station', t: 'Mettre en service une sous-station', m: 'mise en service sous-station rinçage remplissage purge réglages',
      el: {
        e: ['ech', 400, 230, { on: 1 }],
        f: ['filt', 200, 170, { n: 0.3 }],
        p: ['pomp', 560, 290, { on: 1 }],
        pu: ['purg', 560, 120, { on: 1 }],
        e2: ['ecran', 200, 340, { t: 'Loi d’eau' }],
      },
      e: [
        ['Rincer et remplir', 'Rinçage du secondaire, nettoyage des filtres, remplissage avec une eau conforme.', 'On nettoie et on remplit les circuits.', {}],
        ['Purger', 'Purge complète, mise en pression, contrôle des soupapes et vases.', 'On purge l’air et on met en pression.', {}],
        ['Régler', 'Loi d’eau, limitation du débit primaire et de la température de retour, programmation, puis essais de puissance.', 'On règle la régulation puis on teste.', {}],
      ],
    },
    {
      id: 'echangeur-encrasse-ss', t: 'Un échangeur de sous-station encrassé', m: 'échangeur encrassé pincement écart température nettoyage plaques',
      el: {
        e: ['ech', 400, 230, { on: 1, a: 1 }],
        s1: ['sond', 200, 130, { n: 90 }],
        s2: ['sond', 600, 130, { n: 62 }],
        s3: ['sond', 200, 330, { n: 72 }],
        pa: ['part', 400, 230, { on: 1, w: 70, h: 120, n: 0.6, c: '#8A6A4A' }],
      },
      e: [
        ['Le pincement', 'Écart entre l’entrée primaire et la sortie secondaire : il augmente quand l’échangeur s’encrasse.', 'On compare les températures des deux côtés.', {}],
        ['Les symptômes', 'Secondaire qui n’atteint plus sa consigne, retour primaire chaud, vanne ouverte en grand.', 'Le bâtiment ne chauffe plus assez malgré une vanne grande ouverte.', {}],
        ['Nettoyer', 'Nettoyage chimique en place ou démontage des plaques, puis traitement de la cause côté secondaire.', 'On nettoie l’échangeur et on traite l’eau.', { pa: { on: 0 }, e: { a: 0 }, s2: { n: 75 }, s3: { n: 50 } }],
      ],
    },
    {
      id: 'mix-energetique-reseau', t: 'Le mix énergétique d’un réseau', m: 'mix énergétique renouvelable taux enr tva réduite classement',
      el: {
        c1: ['chaud', 160, 200, { on: 1, k: 'bois', s: 0.7 }],
        c2: ['puits', 330, 150, { h: 120, on: 1 }],
        c3: ['chaud', 500, 200, { on: 0, k: 'gaz', s: 0.7 }],
        j: ['jauge', 400, 380, { w: 400, n: 0.65, t: '65 % renouvelable' }],
      },
      e: [
        ['Plusieurs sources', 'Un réseau combine souvent plusieurs productions : biomasse, géothermie, récupération, gaz en appoint.', 'Un réseau utilise plusieurs sources d’énergie.', {}],
        ['Le taux d’énergies renouvelables', 'Au-delà de 50 % d’énergies renouvelables et de récupération, les abonnés bénéficient d’une TVA réduite.', 'Plus il est renouvelable, plus la chaleur est avantageuse.', {}],
        ['Le classement', 'Une collectivité peut rendre le raccordement obligatoire pour les bâtiments neufs dans une zone desservie.', 'Le raccordement peut devenir obligatoire dans certaines zones.', {}],
      ],
    },
    {
      id: 'abonnement-r1-r2', t: 'La facture : R1 et R2', m: 'facture réseau chaleur r1 r2 abonnement consommation puissance souscrite',
      el: {
        c: ['cpt', 200, 220, { t: 'MWh' }],
        a: ['boite', 480, 150, { w: 240, h: 40, t: 'R1 : énergie consommée' }],
        b: ['boite', 480, 290, { w: 240, h: 40, t: 'R2 : puissance souscrite' }],
      },
      e: [
        ['R1, la part variable', 'Le terme R1 facture l’énergie réellement consommée, relevée au compteur en MWh.', 'Une partie de la facture dépend de votre consommation.', {}],
        ['R2, la part fixe', 'Le terme R2 rémunère l’abonnement, proportionnel à la puissance souscrite.', 'Une autre partie est un abonnement fixe.', {}],
        ['Ajuster la puissance', 'Une puissance souscrite surdimensionnée coûte chaque année : la réviser après des travaux d’isolation.', 'Après des travaux, il faut réajuster l’abonnement.', {}],
      ],
    },
    {
      id: 'reseau-froid', t: 'Le réseau de froid', m: 'réseau froid urbain eau glacée rivière stockage glace',
      el: {
        c: ['ue', 160, 230, { on: 1, n: 1 }],
        d: ['tu', [230, 180, 720, 180], { c: 'gl', v: 1 }],
        r: ['tu', [720, 280, 230, 280], { c: 'fr', v: 1 }],
        b1: ['maison', 480, 380, { w: 140, h: 90 }],
        n: ['nappe', 160, 400, { w: 240, h: 60, on: 1 }],
      },
      e: [
        ['Distribuer du froid', 'Sur le même principe, une centrale produit de l’eau glacée distribuée aux bâtiments.', 'Un réseau peut aussi distribuer du froid.', {}],
        ['Rafraîchir efficacement', 'Les grosses machines, parfois refroidies par une rivière, sont plus performantes que des climatiseurs individuels.', 'Les grosses machines sont plus efficaces que des climatiseurs individuels.', {}],
        ['Moins de chaleur rejetée en ville', 'Pas d’unités extérieures sur chaque toit : moins de bruit et d’îlot de chaleur.', 'Moins de climatiseurs sur les façades et moins de chaleur rejetée en ville.', {}],
      ],
    },
    {
      id: 'rcu-panne-primaire', t: 'Panne côté réseau ou côté bâtiment', m: 'panne sous-station diagnostic primaire secondaire exploitant',
      el: {
        e: ['ech', 400, 230, { on: 1 }],
        s1: ['sond', 160, 130, { n: 45, a: 1 }],
        s2: ['sond', 640, 130, { n: 40 }],
        v: ['v2', 240, 170, { n: 1 }],
        p: ['pomp', 600, 290, { on: 1 }],
      },
      e: [
        ['Mesurer le primaire', 'Si la température primaire arrivant en sous-station est anormalement basse, le problème vient du réseau : prévenir l’exploitant.', 'Si l’eau du réseau arrive froide, c’est le réseau qui est en cause.', {}],
        ['Sinon, le secondaire', 'Primaire correct mais secondaire froid : vanne, sonde, régulation, pompe ou échangeur côté bâtiment.', 'Si l’eau du réseau est chaude, le problème est dans le bâtiment.', { s1: { n: 95, a: 0 } }],
        ['Noter les valeurs', 'Relever températures et pressions de chaque côté avant d’appeler : le diagnostic va plus vite.', 'Noter les températures aide le dépannage.', {}],
      ],
    },
    {
      id: 'raccordement-bati-existant', t: 'Raccorder un bâtiment existant', m: 'raccordement bâtiment existant chaudière remplacement adaptation température',
      el: {
        c: ['chaud', 240, 230, { on: 0, k: 'fioul', s: 0.9, a: 1 }],
        e: ['ech', 520, 230, { on: 1 }],
        r: ['rad', 680, 230, { n: 0.7 }],
        t: ['tu', [80, 160, 480, 160], { c: 'ch', v: 1 }],
      },
      e: [
        ['Remplacer la chaufferie', 'La chaudière existante est déposée et remplacée par une sous-station, plus compacte.', 'La vieille chaudière est remplacée par une sous-station.', {}],
        ['Vérifier les températures', 'Les émetteurs existants doivent pouvoir chauffer avec les températures du réseau ; sinon adapter.', 'On vérifie que les radiateurs suffisent avec cette eau.', { c: { hid: 1 } }],
        ['Améliorer le retour', 'Supprimer les bouteilles et by-pass inutiles pour obtenir un retour froid.', 'On simplifie l’installation pour qu’elle renvoie une eau froide.', {}],
      ],
    },
  ],
};
