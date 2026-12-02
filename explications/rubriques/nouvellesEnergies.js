// Rubrique : cogénération, biomasse, hydrogène, récupération et stockage d'énergie.
export default {
  id: 'nouvellesEnergies',
  titre: 'Cogénération et stockage',
  icone: 'flash',
  resume: 'Cogénération, pile à combustible, hydrogène, stockage thermique et électrique.',
  fiches: [
    {
      id: 'cogeneration', t: 'La cogénération', m: 'cogénération chaleur électricité moteur rendement global',
      el: {
        m: ['mot', 300, 230, { on: 1, k: 'tri', s: 1.3 }],
        f: ['fi', [360, 160, 640, 160], { c: 'L', v: 1 }],
        t: ['tu', [360, 300, 640, 300], { c: 'ch', v: 1 }],
        r: ['rad', 680, 300, { n: 1 }],
        l: ['lamp', 680, 160, { on: 1 }],
      },
      e: [
        ['Produire deux énergies', 'Un moteur ou une turbine produit de l’électricité ; sa chaleur est récupérée.', 'Une machine produit à la fois électricité et chaleur.', {}],
        ['Le rendement global', 'Électricité et chaleur ensemble valorisent une grande part du combustible.', 'Presque toute l’énergie du combustible est utilisée.', {}],
        ['La condition', 'Il faut un besoin de chaleur régulier pour qu’elle tourne longtemps.', 'Il faut un besoin de chaleur important toute l’année.', {}],
      ],
    },
    {
      id: 'micro-cogeneration', t: 'La micro-cogénération', m: 'micro-cogénération chaudière moteur stirling électricité domestique',
      el: {
        c: ['chaud', 300, 230, { on: 1, k: 'gaz', s: 0.8 }],
        f: ['fi', [370, 160, 620, 160], { c: 'L', v: 1 }],
        c2: ['cptE', 660, 160, { t: 'kWh' }],
        r: ['rad', 640, 320, { n: 1 }],
      },
      e: [
        ['À l’échelle d’une maison', 'Une chaudière intègre un petit générateur électrique.', 'Une chaudière qui produit aussi un peu d’électricité.', {}],
        ['Quand elle chauffe', 'L’électricité est produite pendant la marche du chauffage.', 'Elle produit de l’électricité en chauffant.', {}],
        ['L’autoconsommation', 'Elle couvre une partie de la consommation du logement.', 'Cette électricité sert dans la maison.', {}],
      ],
    },
    {
      id: 'pile-combustible', t: 'La pile à combustible', m: 'pile à combustible hydrogène électrolyte électricité chaleur eau',
      el: {
        p: ['boite', 400, 230, { w: 160, h: 120, t: 'Pile' }],
        a: ['tu', [100, 200, 320, 200], { c: 'gz', v: 1 }],
        b: ['ga', [100, 270, 320, 270], { c: 'neuf', v: 1, w: 20 }],
        f: ['fi', [480, 200, 700, 200], { c: 'dcp', v: 1 }],
        g: ['goutte', 600, 300, { on: 1 }],
      },
      e: [
        ['Une réaction sans flamme', 'L’hydrogène et l’oxygène de l’air réagissent à travers un électrolyte.', 'L’hydrogène réagit avec l’air sans brûler.', {}],
        ['Électricité et chaleur', 'La réaction produit un courant continu, de la chaleur et de l’eau.', 'Cela produit de l’électricité, de la chaleur et de l’eau.', {}],
        ['Le défi', 'Coût et origine de l’hydrogène.', 'L’enjeu est de produire de l’hydrogène propre.', {}],
      ],
    },
    {
      id: 'hydrogene-electrolyse', t: 'Produire de l’hydrogène', m: 'hydrogène électrolyse électricité renouvelable stockage',
      el: {
        s: ['pv', 160, 140, { on: 1 }],
        e: ['boite', 400, 230, { w: 140, h: 100, t: 'Électrolyseur' }],
        c: ['cuve', 640, 260, { n: 0.6, c: 'gz', s: 0.6 }],
        f: ['fi', [200, 140, 400, 140, 400, 180], { c: 'dcp', v: 1 }],
      },
      e: [
        ['L’électrolyse', 'Le courant sépare l’eau en hydrogène et oxygène.', 'L’électricité casse l’eau en hydrogène et oxygène.', {}],
        ['Stocker l’électricité', 'L’hydrogène stocke l’électricité renouvelable excédentaire.', 'Cela permet de stocker l’électricité solaire.', { c: { n: 0.9 } }],
        ['Le rendement', 'Les pertes de conversion sont importantes à chaque étape.', 'Une bonne partie de l’énergie est perdue en route.', {}],
      ],
    },
    {
      id: 'stockage-thermique-eau', t: 'Stocker de la chaleur dans l’eau', m: 'stockage thermique ballon tampon eau capacité kwh',
      el: {
        b: ['bal', 300, 230, { k: 'tampon', n: 0.9, s: 1.4 }],
        s: ['soleil', 600, 100, { on: 1 }],
        r: ['rad', 600, 330, { n: 0.6 }],
      },
      e: [
        ['Simple et efficace', 'L’eau stocke beaucoup de chaleur par litre et par degré.', 'L’eau garde très bien la chaleur.', {}],
        ['Décaler', 'Stocker quand l’énergie est disponible, utiliser plus tard.', 'On stocke quand c’est possible, on utilise plus tard.', { s: { on: 0 }, b: { n: 0.5 }, r: { n: 1 } }],
        ['Bien isoler', 'Les pertes du stock dépendent de son isolation.', 'Le ballon doit être bien isolé.', {}],
      ],
    },
    {
      id: 'materiaux-changement-phase', t: 'Les matériaux à changement de phase', m: 'mcp matériaux changement phase paraffine sel stockage latent',
      el: {
        a: ['boite', 300, 230, { w: 180, h: 140, t: 'MCP' }],
        g: ['graph', 580, 230, { w: 220, h: 180, pts: [0.1, 0.5, 0.5, 0.5, 0.9] }],
        th: ['thermo', 300, 380, { n: 28 }],
      },
      e: [
        ['Fondre pour stocker', 'Le matériau stocke la chaleur en fondant, à température quasi constante.', 'Le matériau fond en stockant la chaleur.', {}],
        ['Compact', 'Beaucoup d’énergie dans un petit volume autour de sa température de fusion.', 'Il stocke beaucoup dans peu de place.', {}],
        ['Restituer', 'En se solidifiant, il rend la chaleur.', 'En redevenant solide, il rend la chaleur.', { a: { a: 1 } }],
      ],
    },
    {
      id: 'batterie-domestique', t: 'La batterie domestique', m: 'batterie domestique lithium autoconsommation capacité cycles',
      el: {
        p: ['pv', 160, 120, { on: 1 }],
        b: ['batte', 400, 260, { n: 0.4, s: 1.3 }],
        m: ['maison', 640, 260, { w: 180, h: 150, n: 0.5 }],
        f: ['fi', [200, 120, 400, 120, 400, 210], { c: 'dcp', v: 1 }],
      },
      e: [
        ['Charger le jour', 'L’excédent solaire charge la batterie.', 'Le surplus solaire charge la batterie.', { b: { n: 0.9 } }],
        ['Utiliser le soir', 'Elle alimente la maison le soir.', 'Le soir, elle alimente la maison.', { f: { v: 0 }, b: { n: 0.3 } }],
        ['Ses limites', 'Coût, durée de vie en cycles, capacité à dimensionner sur les besoins.', 'Elle coûte cher et doit être bien dimensionnée.', {}],
      ],
    },
    {
      id: 'chaleur-fatale-eaux-grises', t: 'Récupérer la chaleur des eaux grises', m: 'récupération chaleur eaux grises douche échangeur',
      el: {
        r: ['robi', 300, 120, {}],
        a: ['tu', [300, 160, 300, 380], { c: 'va', v: 1, w: 16 }],
        b: ['tu', [340, 380, 340, 160, 520, 160], { c: 'ef', v: 1 }],
        e: ['ech', 320, 280, { on: 1 }],
      },
      e: [
        ['De la chaleur perdue', 'L’eau tiède de la douche part à l’égout.', 'L’eau tiède de la douche part dans l’égout.', {}],
        ['Un échangeur', 'Elle préchauffe l’eau froide qui alimente la douche.', 'Elle réchauffe l’eau froide qui arrive.', {}],
        ['Le gain', 'Moins d’énergie pour l’eau chaude, sans aucune action de l’utilisateur.', 'On économise sans rien changer à ses habitudes.', {}],
      ],
    },
    {
      id: 'chaleur-eaux-usees-reseau', t: 'La chaleur des égouts', m: 'récupération chaleur eaux usées égout pac collectif',
      el: {
        t: ['tu', [100, 360, 700, 360], { c: 'va', v: 1, w: 30 }],
        e: ['ech', 400, 300, { on: 1 }],
        p: ['comp', 400, 170, { on: 1 }],
        m: ['maison', 650, 170, { w: 160, h: 120, n: 0.4 }],
      },
      e: [
        ['Une source tiède', 'Les eaux usées restent tièdes toute l’année.', 'L’eau des égouts reste tiède toute l’année.', {}],
        ['Une PAC', 'Un échangeur dans le collecteur alimente une pompe à chaleur.', 'Une pompe à chaleur récupère cette chaleur.', {}],
        ['Pour les bâtiments', 'Chauffage et ECS de bâtiments proches.', 'Elle chauffe des bâtiments voisins.', {}],
      ],
    },
    {
      id: 'solaire-hybride-pvt', t: 'Le panneau hybride', m: 'panneau hybride pvt photovoltaïque thermique refroidissement',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        p: ['pv', 400, 160, { on: 1 }],
        t: ['tu', [440, 200, 680, 200, 680, 330], { c: 'ch', v: 1 }],
        f: ['fi', [360, 200, 360, 360], { c: 'dcp', v: 1 }],
      },
      e: [
        ['Deux productions', 'Électricité par les cellules, chaleur récupérée à l’arrière.', 'Il produit électricité et chaleur.', {}],
        ['Un bonus', 'Refroidies, les cellules produisent un peu plus d’électricité.', 'Refroidi, le panneau produit mieux.', {}],
        ['Usages', 'Préchauffage d’ECS ou source froide de PAC.', 'La chaleur sert à l’eau chaude ou à une PAC.', {}],
      ],
    },
    {
      id: 'cogeneration-biomasse', t: 'La biomasse en réseau', m: 'chaufferie biomasse réseau chaleur plaquettes appoint gaz',
      el: {
        s: ['silo', 160, 230, { n: 0.7 }],
        c: ['chaud', 360, 230, { on: 1, k: 'bois', s: 0.8 }],
        g: ['chaud', 360, 380, { on: 0, k: 'gaz', s: 0.5 }],
        t: ['tu', [430, 230, 700, 230], { c: 'ch', v: 1 }],
      },
      e: [
        ['La base bois', 'La chaudière biomasse couvre l’essentiel des besoins.', 'Le bois fournit l’essentiel de la chaleur.', {}],
        ['L’appoint', 'Une chaudière gaz couvre les pointes et les arrêts.', 'Le gaz prend le relais en pointe.', { g: { on: 1 } }],
        ['L’approvisionnement', 'Plaquettes locales, qualité et humidité contrôlées.', 'Le bois vient de la région.', { g: { on: 0 } }],
      ],
    },
    {
      id: 'stockage-intersaisonnier-cuve', t: 'Stocker l’été pour l’hiver', m: 'stockage saisonnier fosse cuve solaire collectif',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        c: ['capt', 340, 130, { on: 1, n: 0.8 }],
        b: ['bal', 560, 300, { k: 'tampon', n: 0.9, s: 1.5 }],
        n: ['nuage', 700, 100, { n: 0 }],
      },
      e: [
        ['Récolter l’été', 'Des capteurs solaires chauffent un très grand stockage enterré.', 'L’été, le soleil chauffe un énorme réservoir.', {}],
        ['Conserver', 'Grâce à sa taille et son isolation, il garde la chaleur des mois.', 'Il garde la chaleur pendant des mois.', {}],
        ['Utiliser l’hiver', 'Le stock alimente un réseau de chaleur en hiver.', 'L’hiver, on utilise cette chaleur.', { s: { on: 0 }, n: { n: 0.8 }, b: { n: 0.3 } }],
      ],
    },
    {
      id: 'effacement-thermique-ballon', t: 'Le ballon comme batterie', m: 'ballon eau chaude stockage flexibilité solaire routeur',
      el: {
        p: ['pv', 180, 130, { on: 1 }],
        b: ['bal', 420, 260, { k: 'ecs', n: 0.3 }],
        r: ['auto', 420, 110, { on: 1, t: 'Routeur' }],
        f: ['fi', [220, 130, 380, 110], { c: 'L', v: 1 }],
      },
      e: [
        ['Une énergie stockée', 'Chauffer l’eau quand l’électricité est abondante revient à la stocker.', 'Chauffer l’eau au bon moment revient à stocker l’énergie.', {}],
        ['Piloter', 'Un routeur ou une commande envoie l’excédent dans le ballon.', 'Un appareil envoie le surplus dans le ballon.', { b: { n: 0.9 } }],
        ['Moins cher qu’une batterie', 'Un ballon stocke beaucoup d’énergie à faible coût.', 'C’est bien moins cher qu’une batterie.', {}],
      ],
    },
    {
      id: 'reseau-electrique-equilibre', t: 'L’équilibre du réseau électrique', m: 'réseau électrique équilibre production consommation fréquence pointe',
      el: {
        a: ['transfo', 200, 230, { on: 1 }],
        b: ['maison', 560, 230, { w: 200, h: 160, n: 0.5 }],
        f: ['fi', [240, 230, 460, 230], { c: 'L', v: 1 }],
        o: ['cadran', 380, 360, { n: 0.5, t: '50 Hz' }],
      },
      e: [
        ['À chaque instant', 'La production doit égaler la consommation en permanence.', 'Il faut produire autant que l’on consomme, à chaque instant.', {}],
        ['La fréquence', 'Un déséquilibre fait varier la fréquence autour de 50 Hz.', 'Un déséquilibre se voit sur la fréquence.', { o: { n: 0.4, t: '49,9 Hz' } }],
        ['La flexibilité', 'Décaler des usages aide le réseau aux heures de pointe.', 'Décaler ses usages aide le réseau.', { o: { n: 0.5, t: '50 Hz' } }],
      ],
    },
    {
      id: 'rendement-conversion-chaine', t: 'Les pertes de conversion', m: 'rendement chaîne conversion pertes énergie électricité chaleur',
      el: {
        a: ['jauge', 160, 230, { w: 120, n: 1, t: '100' }],
        b: ['jauge', 400, 230, { w: 120, n: 0.7, t: '70' }],
        c: ['jauge', 640, 230, { w: 120, n: 0.5, t: '50' }],
        f1: ['fleche', 230, 230, { dx: 90, dy: 0, c: '#8A8178', on: 1 }],
        f2: ['fleche', 470, 230, { dx: 90, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Chaque étape perd', 'Toute conversion d’énergie perd une partie en chaleur.', 'Chaque transformation perd un peu d’énergie.', {}],
        ['Les pertes se multiplient', 'Le rendement d’une chaîne est le produit des rendements de chaque étape.', 'Les pertes s’accumulent étape après étape.', {}],
        ['Le bon réflexe', 'Moins d’étapes, c’est moins de pertes.', 'Moins d’étapes, moins de pertes.', {}],
      ],
    },
    {
      id: 'chaleur-data-center', t: 'Chauffer avec des serveurs', m: 'chaleur data center récupération serveurs réseau chaleur',
      el: {
        a: ['boite', 200, 230, { w: 100, h: 160, t: 'Serveurs' }],
        e: ['ech', 400, 230, { on: 1 }],
        t: ['tu', [440, 230, 700, 230], { c: 'ch', v: 1 }],
        m: ['maison', 640, 120, { w: 140, h: 100, n: 0.4 }],
      },
      e: [
        ['Une chaleur permanente', 'Les serveurs produisent de la chaleur toute l’année.', 'Les ordinateurs chauffent en permanence.', {}],
        ['La récupérer', 'Elle alimente un réseau de chaleur ou des bâtiments voisins, parfois via une PAC.', 'Cette chaleur peut chauffer des logements.', {}],
        ['Double gain', 'Moins de climatisation et moins de chauffage à produire.', 'On économise des deux côtés.', {}],
      ],
    },
  ],
};
