// Rubrique : aéraulique et traitement d'air.
export default {
  id: 'aeraulique',
  titre: 'Aéraulique et CTA',
  icone: 'fan',
  resume: 'Centrales de traitement d’air, batteries, filtres, registres, pressions et débits.',
  fiches: [
    {
      id: 'cta-anatomie', t: 'Anatomie d’une CTA', m: 'cta centrale traitement air caisson filtre batterie ventilateur',
      el: {
        n: ['ga', [60, 230, 150, 230], { c: 'neuf', v: 1, w: 60 }],
        f: ['filt', 190, 230, { n: 0.3, s: 1.4 }],
        bc: ['batt', 300, 230, { n: 0.8 }],
        bf: ['batt', 400, 230, { n: -0.6 }],
        h: ['humi', 500, 230, { on: 1 }],
        v: ['vent', 610, 230, { on: 1 }],
        s: ['ga', [650, 230, 750, 230], { c: 'so', v: 1, w: 60 }],
      },
      e: [
        ['Filtrer', 'L’air neuf passe d’abord dans un filtre qui protège les batteries et la qualité d’air.', 'L’air est d’abord filtré.', { $r: [['f', 'Filtre']] }],
        ['Chauffer, refroidir, humidifier', 'Des batteries chaude et froide ajustent la température, un humidificateur l’humidité.', 'Puis il est chauffé ou refroidi, et humidifié si besoin.', { $r: [['bc', 'Batterie chaude'], ['bf', 'Batterie froide']] }],
        ['Souffler', 'Le ventilateur pousse l’air traité dans le réseau de soufflage vers les locaux.', 'Un ventilateur envoie l’air traité dans les pièces.', { $r: [['v', 'Ventilateur']] }],
      ],
    },
    {
      id: 'batterie-antigel', t: 'La protection antigel de batterie', m: 'antigel batterie eau chaude gel thermostat registre fermeture',
      el: {
        n: ['ga', [60, 230, 250, 230], { c: 'fr', v: 1, w: 60 }],
        b: ['batt', 320, 230, { n: 0.5, s: 1.3 }],
        th: ['sond', 420, 140, { n: 6 }],
        r: ['van', 170, 230, { n: 1 }],
        v: ['v3', 320, 380, { n: 0.5 }],
        so: ['sond', 120, 120, { n: -8 }],
      },
      e: [
        ['Le risque', 'Air extérieur sous zéro et débit d’eau trop faible : l’eau gèle dans les tubes de la batterie qui éclatent.', 'Par grand froid, l’eau peut geler dans la batterie et la casser.', {}],
        ['La détection', 'Un thermostat antigel (capillaire en aval de la batterie) détecte un air proche de 5 °C.', 'Un capteur surveille la température après la batterie.', { th: { n: 4, a: 1 } }],
        ['La réaction', 'Arrêt du ventilateur, fermeture du registre d’air neuf, ouverture complète de la vanne de la batterie.', 'Le ventilateur s’arrête, le volet se ferme, l’eau chaude arrive en grand.', { r: { n: 0 }, n: { v: 0 }, v: { n: 1 }, b: { n: 1 }, th: { n: 12, a: 0 } }],
      ],
    },
    {
      id: 'filtres-classes', t: 'Les filtres et leur encrassement', m: 'filtre iso epm1 epm10 g4 f7 perte charge pressostat différentiel',
      el: {
        f: ['filt', 400, 220, { n: 0.2, s: 2 }],
        g: ['ga', [80, 220, 340, 220], { c: 'neuf', v: 1, w: 60 }],
        g2: ['ga', [460, 220, 720, 220], { c: 'so', v: 1, w: 60 }],
        m: ['mano', 400, 90, { n: 80, k: 'Pa', mx: 300 }],
      },
      e: [
        ['Les classes', 'Les filtres sont classés selon les particules retenues (ISO coarse, ePM10, ePM2,5, ePM1). Préfiltre grossier puis filtre fin.', 'Il existe des filtres plus ou moins fins.', {}],
        ['Il se colmate', 'En se chargeant, le filtre freine l’air : la perte de charge monte et le débit baisse.', 'Un filtre sale freine l’air.', { f: { n: 0.85 }, m: { n: 250 }, g2: { v: 0.5 } }],
        ['Quand le changer', 'Un pressostat différentiel signale la perte de charge finale. Changer selon cette mesure, pas seulement au calendrier.', 'On le change quand l’appareil indique qu’il est trop chargé.', { f: { n: 0.1 }, m: { n: 70 }, g2: { v: 1 } }],
      ],
    },
    {
      id: 'recuperateur-roue', t: 'La roue de récupération', m: 'roue récupération rotative enthalpique transfert humidité',
      el: {
        r: ['roue', 400, 230, { on: 1, s: 1.6 }],
        n: ['ga', [80, 170, 340, 170], { c: 'neuf', v: 1, w: 40 }],
        s: ['ga', [460, 170, 720, 170], { c: 'so', v: 1, w: 40 }],
        x: ['ga', [720, 290, 460, 290], { c: 'vi', v: 1, w: 40 }],
        r2: ['ga', [340, 290, 80, 290], { c: 'ex', v: 1, w: 40 }],
      },
      e: [
        ['Une roue qui tourne', 'Une roue en nid d’abeille tourne lentement entre le flux extrait et le flux neuf.', 'Une roue passe alternativement dans l’air chaud et dans l’air froid.', {}],
        ['Stocker et restituer', 'Elle se réchauffe dans l’air extrait puis restitue sa chaleur à l’air neuf. Rendement élevé, 70 à 85 %.', 'Elle se charge de chaleur et la rend à l’air neuf.', {}],
        ['Les précautions', 'Petit transfert d’air entre flux possible : on l’évite pour des locaux pollués. Version enthalpique : transfère aussi l’humidité.', 'Elle ne convient pas à certains locaux à cause de petits mélanges.', {}],
      ],
    },
    {
      id: 'pression-statique-dynamique', t: 'Pression statique et dynamique', m: 'pression statique dynamique totale pitot gaine pa',
      el: {
        g: ['ga', [80, 230, 720, 230], { c: 'so', v: 1, w: 70 }],
        m1: ['mano', 260, 100, { n: 150, k: 'Pa', mx: 300 }],
        m2: ['mano', 520, 100, { n: 40, k: 'Pa', mx: 300 }],
        t1: ['tr', [260, 125, 260, 195], {}],
        t2: ['tr', [520, 125, 520, 230, 560, 230], {}],
      },
      e: [
        ['La pression statique', 'Elle s’exerce sur les parois de la gaine dans toutes les directions : c’est elle qui vainc les pertes de charge.', 'La pression statique pousse sur les parois de la gaine.', { $r: [['m1', 'Statique']] }],
        ['La pression dynamique', 'Liée à la vitesse de l’air : Pd = ½ × ρ × v². Un tube de Pitot face au flux la mesure.', 'La pression dynamique vient de la vitesse de l’air.', { $r: [['m2', 'Dynamique']] }],
        ['Calculer le débit', 'De la pression dynamique on déduit la vitesse, puis le débit en multipliant par la section de la gaine.', 'On en déduit la quantité d’air qui passe.', {}],
      ],
    },
    {
      id: 'registre-melange', t: 'Le caisson de mélange', m: 'caisson mélange registres air neuf air recyclé économie',
      el: {
        n: ['ga', [60, 160, 300, 160, 300, 230], { c: 'neuf', v: 0.4, w: 40 }],
        rc: ['ga', [60, 320, 300, 320, 300, 250], { c: 'vi', v: 1, w: 40 }],
        s: ['ga', [320, 240, 720, 240], { c: 'so', v: 1, w: 50 }],
        r1: ['van', 180, 160, { n: 0.3 }],
        r2: ['van', 180, 320, { n: 0.7 }],
      },
      e: [
        ['Mélanger', 'Deux registres couplés dosent l’air neuf et l’air repris recyclé avant traitement.', 'On mélange de l’air neuf et de l’air recyclé.', {}],
        ['En hiver', 'Air neuf au minimum hygiénique : moins d’air froid à chauffer.', 'En hiver, on prend juste l’air neuf nécessaire.', {}],
        ['En mi-saison', 'Quand l’air extérieur est frais et qu’il faut refroidir, on ouvre en grand l’air neuf : refroidissement gratuit.', 'Quand il fait frais dehors, on prend beaucoup d’air neuf pour rafraîchir gratuitement.', { r1: { n: 1 }, r2: { n: 0 }, n: { v: 1.2 }, rc: { v: 0 } }],
      ],
    },
    {
      id: 'humidification', t: 'L’humidification', m: 'humidification vapeur adiabatique humidité relative hiver',
      el: {
        h: ['humi', 400, 230, { on: 0, s: 1.4 }],
        g: ['ga', [80, 230, 340, 230], { c: 'ch', v: 1, w: 60 }],
        g2: ['ga', [460, 230, 720, 230], { c: 'so', v: 1, w: 60 }],
        j: ['jauge', 600, 380, { w: 220, n: 0.2, t: 'HR 20 %' }],
      },
      e: [
        ['L’air d’hiver est sec', 'L’air froid extérieur contient peu d’eau ; chauffé, son humidité relative tombe très bas.', 'En hiver, l’air chauffé devient très sec.', {}],
        ['Humidifier', 'Injection de vapeur ou humidification adiabatique (évaporation d’eau) jusqu’à la consigne, souvent 40 à 50 %.', 'On ajoute de la vapeur d’eau dans l’air.', { h: { on: 1 }, j: { n: 0.45, t: 'HR 45 %' } }],
        ['L’hygiène', 'Eau traitée, purges, nettoyage : un humidificateur mal entretenu peut disperser des bactéries.', 'L’humidificateur doit être très bien entretenu.', {}],
      ],
    },
    {
      id: 'diagramme-air-humide', t: 'Point de rosée et air humide', m: 'point rosée humidité relative absolue condensation diagramme psychrométrique',
      el: {
        g: ['graph', 350, 220, { w: 380, h: 240, pts: [0.05, 0.1, 0.17, 0.27, 0.4, 0.58, 0.8], xl: 'Température', yl: 'Eau dans l’air', n: 1 }],
        v: ['fenetre', 660, 200, { n: 0 }],
        gt: ['goutte', 660, 270, { on: 0, n: 2, h: 30 }],
      },
      e: [
        ['Une limite', 'L’air peut contenir d’autant plus de vapeur d’eau qu’il est chaud. La courbe donne la limite de saturation.', 'L’air chaud peut contenir plus d’eau que l’air froid.', {}],
        ['Le point de rosée', 'Si on refroidit un air humide, il atteint la saturation à son point de rosée : l’eau condense.', 'En refroidissant, l’air finit par lâcher son eau.', { g: { m: 0.5 } }],
        ['Sur une vitre', 'La vitre froide refroidit l’air à son contact sous le point de rosée : buée.', 'C’est pour cela que les vitres froides se couvrent de buée.', { gt: { on: 1 } }],
      ],
    },
    {
      id: 'diffuseurs', t: 'Les bouches de soufflage', m: 'diffuseur soufflage portée jet effet coanda courant air',
      el: {
        pi: ['piece', 400, 240, { w: 560, h: 300 }],
        d: ['bouche', 300, 110, { on: 1, k: 'ins' }],
        j: ['ga', [320, 110, 600, 110, 640, 200], { c: 'so', v: 1, w: 10 }],
        p: ['perso', 520, 300, { n: 0.5 }],
      },
      e: [
        ['Le jet', 'L’air soufflé forme un jet qui se mélange progressivement à l’air de la pièce. La portée dépend de la vitesse et du type de diffuseur.', 'L’air soufflé se mélange petit à petit à l’air de la pièce.', {}],
        ['L’effet plafond', 'Soufflé près du plafond, le jet colle à la surface (effet Coanda) et porte plus loin.', 'L’air longe le plafond avant de descendre.', {}],
        ['Le confort', 'Un jet mal réglé tombe sur les occupants : courant d’air. Régler les ailettes et la vitesse.', 'Mal réglé, il crée des courants d’air gênants.', { j: { pts: [320, 110, 420, 200, 500, 280] }, p: { n: 0.2 } }],
      ],
    },
    {
      id: 'equilibrage-aeraulique', t: 'Équilibrer un réseau d’air', m: 'équilibrage aéraulique registres débits bouches méthode proportionnelle',
      el: {
        c: ['vent', 120, 200, { on: 1 }],
        g: ['ga', [160, 200, 700, 200], { c: 'so', v: 1, w: 30 }],
        b1: ['bouche', 280, 280, { on: 1, k: 'ins' }],
        b2: ['bouche', 460, 280, { on: 1, k: 'ins' }],
        b3: ['bouche', 640, 280, { on: 1, k: 'ins' }],
        r1: ['van', 280, 240, { n: 1 }],
        m: ['multi', 640, 380, { t: '60 %' }],
      },
      e: [
        ['Le déséquilibre', 'Les bouches proches du ventilateur soufflent trop, les plus éloignées pas assez.', 'Les bouches proches reçoivent trop d’air, les lointaines pas assez.', {}],
        ['Régler', 'Mesurer chaque bouche, puis fermer progressivement les registres des plus favorisées (méthode proportionnelle).', 'On ferme un peu les bouches qui reçoivent trop.', { r1: { n: 0.5 }, m: { t: '95 %' } }],
        ['Finaliser', 'Ajuster ensuite la vitesse du ventilateur pour atteindre le débit total et noter les réglages.', 'Puis on ajuste la vitesse du ventilateur.', {}],
      ],
    },
    {
      id: 'courbe-ventilateur', t: 'Ventilateur et réseau', m: 'courbe ventilateur réseau point fonctionnement débit pression',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.9, 0.88, 0.84, 0.76, 0.62, 0.42, 0.15], pts2: [0, 0.03, 0.1, 0.22, 0.4, 0.62, 0.9], n: 1, xl: 'Débit', yl: 'Pression' }],
        v: ['vent', 650, 160, { on: 1 }],
        f: ['filt', 650, 310, { n: 0.2 }],
      },
      e: [
        ['Comme une pompe', 'Le ventilateur suit une courbe pression-débit ; le réseau une courbe de pertes de charge qui croît avec le carré du débit.', 'Un ventilateur se comporte comme une pompe.', {}],
        ['Le filtre se charge', 'Filtres encrassés : la courbe du réseau se raidit, le débit chute.', 'Quand le filtre se salit, le débit baisse.', { g: { pts2: [0, 0.05, 0.18, 0.38, 0.65, 0.95, 1] }, f: { n: 0.85 } }],
        ['Compenser', 'Un variateur peut maintenir le débit en augmentant la vitesse, au prix d’une consommation plus élevée : changer le filtre reste la vraie solution.', 'On peut accélérer, mais le mieux reste de changer le filtre.', { f: { n: 0.1 }, g: { pts2: [0, 0.03, 0.1, 0.22, 0.4, 0.62, 0.9] } }],
      ],
    },
    {
      id: 'vav', t: 'Le débit d’air variable (VAV)', m: 'vav débit variable boîte registre zone sonde',
      el: {
        v: ['vent', 120, 200, { on: 1 }],
        g: ['ga', [160, 200, 700, 200], { c: 'so', v: 1, w: 30 }],
        b1: ['boite', 300, 290, { w: 90, h: 40, t: 'VAV' }],
        b2: ['boite', 560, 290, { w: 90, h: 40, t: 'VAV' }],
        t1: ['thst', 300, 390, { t: '22 °C' }],
        t2: ['thst', 560, 390, { t: '25 °C' }],
      },
      e: [
        ['Une boîte par zone', 'Chaque zone a une boîte à débit variable avec un registre motorisé piloté par sa sonde d’ambiance.', 'Chaque zone règle sa propre quantité d’air.', {}],
        ['Ajuster le débit', 'Zone chaude en été : le registre s’ouvre pour souffler plus d’air froid.', 'Une zone trop chaude reçoit plus d’air frais.', { b2: { c: '#3F7FC1' } }],
        ['Le ventilateur suit', 'La pression dans la gaine principale est maintenue par variation de vitesse du ventilateur : économie importante.', 'Le ventilateur adapte sa vitesse au besoin total.', {}],
      ],
    },
    {
      id: 'fuites-reseau-aeraulique', t: 'L’étanchéité des réseaux d’air', m: 'étanchéité réseau aéraulique classe a b c fuites gaines',
      el: {
        g: ['ga', [80, 230, 720, 230], { c: 'so', v: 1, w: 50 }],
        f1: ['fu', [260, 205, 260, 140], { c: 'ai', v: 1 }],
        f2: ['fu', [520, 255, 520, 320], { c: 'ai', v: 1 }],
        v: ['vent', 80, 230, { on: 1 }],
        m: ['multi', 640, 360, { t: '−18 %' }],
      },
      e: [
        ['Les fuites', 'Jonctions mal faites, piquages non étanchés : une partie de l’air n’arrive jamais aux bouches.', 'Une partie de l’air s’échappe par les joints des gaines.', {}],
        ['Les conséquences', 'Débits insuffisants, ventilateur qui compense, énergie de traitement perdue dans les faux plafonds.', 'Il faut plus d’énergie pour obtenir le même résultat.', {}],
        ['Mesurer et traiter', 'Test d’étanchéité par mise en pression, classe d’étanchéité visée, jonctions à joints.', 'On teste et on répare les fuites.', { f1: { v: 0 }, f2: { v: 0 }, m: { t: '−2 %' } }],
      ],
    },
    {
      id: 'desenfumage', t: 'Le désenfumage', m: 'désenfumage ventilateur extraction volet amenée air incendie',
      el: {
        pi: ['piece', 400, 260, { w: 560, h: 260, t: 'Circulation' }],
        f: ['gaz', 400, 180, { on: 1, n: 0.8, c: '#5F5750', t: 'Fumées' }],
        v: ['vent', 640, 90, { on: 0 }],
        a: ['ga', [130, 330, 260, 330], { c: 'neuf', v: 0, w: 20 }],
        x: ['ga', [600, 160, 640, 120], { c: 'ex', w: 30 }],
      },
      e: [
        ['Le but', 'En cas d’incendie, extraire les fumées pour garder les circulations praticables et faciliter l’intervention des secours.', 'En cas d’incendie, on évacue les fumées pour pouvoir sortir.', {}],
        ['Extraction et amenée d’air', 'Ouverture des volets, démarrage des ventilateurs résistant au feu et amenée d’air en partie basse.', 'Des ventilateurs aspirent la fumée et de l’air frais entre en bas.', { v: { on: 1 }, x: { v: 1 }, a: { v: 1 }, f: { n: 0.4 } }],
        ['Les essais', 'Essais périodiques obligatoires de la commande, des volets et des ventilateurs.', 'Le système est testé régulièrement.', {}],
      ],
    },
    {
      id: 'batterie-froide-condensats', t: 'La batterie froide et ses condensats', m: 'batterie froide condensation bac pente déshumidification siphon',
      el: {
        b: ['batt', 400, 200, { n: -0.8, s: 1.4 }],
        g: ['ga', [80, 200, 340, 200], { c: 'ch', v: 1, w: 60 }],
        g2: ['ga', [460, 200, 720, 200], { c: 'fr', v: 1, w: 60 }],
        gt: ['goutte', 400, 280, { on: 1, n: 3, h: 40 }],
        t: ['tu', [400, 330, 400, 380, 640, 380], { c: 'ef', v: 1, w: 6 }],
      },
      e: [
        ['Refroidir et sécher', 'L’air refroidi sous son point de rosée laisse condenser son eau sur les ailettes : la batterie déshumidifie.', 'L’air froid laisse son eau sur la batterie.', {}],
        ['Le bac et le siphon', 'Un bac incliné recueille l’eau, un siphon adapté à la dépression du caisson empêche l’air d’entrer par l’évacuation.', 'Un bac et un siphon évacuent l’eau.', {}],
        ['Hygiène', 'Bac stagnant : développement microbien. Nettoyer et vérifier l’écoulement.', 'Un bac qui stagne doit être nettoyé.', { t: { v: 0 } }],
      ],
    },
    {
      id: 'debit-air-neuf-occupants', t: 'Le débit d’air neuf par occupant', m: 'air neuf occupant m3/h personne bureau règlement sanitaire',
      el: {
        pi: ['piece', 400, 250, { w: 560, h: 280, t: 'Bureau' }],
        p1: ['perso', 320, 290, { n: 0.5 }],
        p2: ['perso', 480, 290, { n: 0.5 }],
        b: ['bouche', 400, 140, { on: 1, k: 'ins' }],
        j: ['jauge', 400, 430, { w: 300, n: 0.5, t: '2 × 25 m³/h' }],
      },
      e: [
        ['Un débit par personne', 'Le débit d’air neuf minimal dépend du nombre d’occupants et de l’usage du local : par exemple environ 25 m³/h par personne en bureau.', 'Chaque personne a besoin d’une quantité d’air neuf.', {}],
        ['Ajuster à l’occupation', 'Une salle pleine demande plus d’air qu’une salle vide : la ventilation à la demande suit l’occupation réelle.', 'Plus il y a de monde, plus il faut d’air.', { j: { n: 1, t: '4 × 25 m³/h' } }],
        ['Le coût énergétique', 'Chaque m³ d’air neuf doit être chauffé ou refroidi : surventiler coûte cher, sous-ventiler dégrade la santé.', 'Trop d’air coûte cher, pas assez nuit à la santé.', {}],
      ],
    },
  ],
};
