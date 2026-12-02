// Rubrique : moteurs électriques et variateurs.
export default {
  id: 'moteurs',
  titre: 'Moteurs et variateurs',
  icone: 'fan',
  resume: 'Moteurs asynchrones, démarrage, couplage, variateurs de fréquence, EC et pannes.',
  fiches: [
    {
      id: 'moteur-asynchrone', t: 'Le moteur asynchrone', m: 'moteur asynchrone stator rotor cage écureuil champ tournant glissement',
      el: {
        m: ['mot', 400, 220, { on: 1, k: 'tri', s: 2.4 }],
        l1: ['fi', [80, 160, 290, 160], { c: 'L', v: 1 }],
        l2: ['fi', [80, 200, 290, 200], { c: 'L2', v: 1 }],
        l3: ['fi', [80, 240, 290, 240], { c: 'L3', v: 1 }],
        c: ['cadran', 650, 220, { n: 0.96, t: '1 450 tr/min' }],
      },
      e: [
        ['Le champ tournant', 'Les trois bobinages du stator, alimentés en triphasé, créent un champ magnétique qui tourne à 1 500 tr/min (moteur 4 pôles à 50 Hz).', 'Les bobines créent un aimant invisible qui tourne.', {}],
        ['Le rotor suit', 'Ce champ induit des courants dans la cage du rotor, qui est entraîné et tourne à sa suite.', 'La partie centrale est entraînée par cet aimant tournant.', { $r: [['m', 'Rotor entraîné']] }],
        ['Le glissement', 'Le rotor tourne un peu moins vite que le champ (1 450 au lieu de 1 500 tr/min) : c’est ce glissement qui crée le couple.', 'Il tourne toujours un peu moins vite que le champ : c’est normal.', { $r: [['c', 'Glissement 3 %']] }],
      ],
    },
    {
      id: 'plaque-moteur', t: 'Lire la plaque d’un moteur', m: 'plaque signalétique moteur kw intensité cos phi tension couplage',
      el: {
        b: ['boite', 340, 220, { w: 420, h: 220, t: '3~ 230/400 V  50 Hz\n1,5 kW  6,1/3,5 A\ncos φ 0,82  1 435 tr/min\nIP55  classe F' }],
        m: ['mot', 660, 160, { on: 0, k: 'tri', s: 1.4 }],
        rl: ['rel', 660, 320, { n: 1 }],
      },
      e: [
        ['Tension et couplage', '230/400 V : le moteur se couple en triangle sur un réseau 230 V entre phases, en étoile sur un réseau 400 V.', 'La plaque indique comment brancher le moteur.', {}],
        ['Puissance et intensité', '1,5 kW est la puissance mécanique utile sur l’arbre. L’intensité nominale (3,5 A en 400 V) sert à régler le relais thermique.', 'Elle indique sa puissance et le courant normal.', { $r: [['b', 'Régler le thermique']] }],
        ['Vitesse et protection', 'La vitesse nominale renseigne le nombre de pôles. IP55 : protégé poussières et jets d’eau. Classe F : tenue en température de l’isolation.', 'Elle donne aussi la vitesse et la résistance à l’eau.', {}],
      ],
    },
    {
      id: 'etoile-triangle', t: 'Couplage étoile ou triangle', m: 'étoile triangle couplage barrettes bornier u v w',
      el: {
        e: ['boite', 220, 200, { w: 200, h: 120, t: 'Étoile\nU2-V2-W2 reliés' }],
        t: ['boite', 580, 200, { w: 200, h: 120, t: 'Triangle\nU1-W2, V1-U2, W1-V2' }],
        r: ['onde', 400, 380, { k: 'tri', on: 1, w: 260, h: 60 }],
      },
      e: [
        ['Le bornier', 'Six bornes : début (U1, V1, W1) et fin (U2, V2, W2) des trois enroulements. Des barrettes réalisent le couplage.', 'Le moteur a six bornes et des barrettes.', {}],
        ['Étoile', 'Les fins sont reliées ensemble : chaque enroulement reçoit 230 V sur un réseau 400 V.', 'En étoile, chaque bobine reçoit une tension réduite.', { e: { c: '#F26426' } }],
        ['Triangle', 'Chaque enroulement est entre deux phases. Mauvais couplage : le moteur chauffe et grille, ou manque de couple.', 'Un mauvais branchement fait chauffer et griller le moteur.', { t: { c: '#F26426' } }],
      ],
    },
    {
      id: 'demarrage-etoile-triangle', t: 'Le démarrage étoile-triangle', m: 'démarrage étoile triangle appel courant réduire temporisation',
      el: {
        k1: ['kont', 200, 180, { n: 1 }],
        k2: ['kont', 330, 180, { n: 1 }],
        k3: ['kont', 460, 180, { n: 0 }],
        m: ['mot', 640, 200, { on: 1, k: 'tri', v: 0.4 }],
        g: ['graph', 330, 370, { w: 300, h: 100, pts: [0.35, 0.33, 0.3, 0.28, 0.27], n: 1 }],
      },
      e: [
        ['L’appel de courant', 'Un démarrage direct appelle 6 à 8 fois l’intensité nominale : chute de tension et contraintes mécaniques sur les gros moteurs.', 'Un gros moteur demande beaucoup de courant au démarrage.', {}],
        ['Démarrer en étoile', 'On démarre en étoile : courant et couple divisés par trois. Le moteur prend sa vitesse.', 'On démarre en douceur avec une tension réduite.', { m: { v: 0.8 } }],
        ['Basculer en triangle', 'Après une temporisation, le contacteur étoile s’ouvre et le triangle se ferme : régime nominal.', 'Puis on bascule en pleine tension.', { k2: { n: 0 }, k3: { n: 1 }, m: { v: 1.4 }, g: { pts: [0.35, 0.33, 0.7, 0.3, 0.28] } }],
      ],
    },
    {
      id: 'moteur-mono-condensateur', t: 'Le moteur monophasé à condensateur', m: 'moteur monophasé condensateur permanent démarrage phase auxiliaire pompe ventilateur',
      el: {
        m: ['mot', 420, 220, { on: 0, k: 'mono', s: 2 }],
        c: ['condo', 220, 300, { n: 1, t: '8 µF' }],
        l: ['fi', [80, 160, 330, 160], { c: 'L', v: 1 }],
        n: ['fi', [80, 220, 330, 220], { c: 'N', v: 1 }],
        a: ['fi', [220, 270, 220, 250, 330, 250], { c: 'L' }],
      },
      e: [
        ['Le problème', 'En monophasé, le champ ne tourne pas : un moteur à un seul bobinage vibre mais ne démarre pas seul.', 'Avec du courant simple, un moteur ne sait pas dans quel sens démarrer.', {}],
        ['Le condensateur', 'Un second bobinage alimenté à travers un condensateur reçoit un courant décalé : le champ devient tournant et le moteur démarre.', 'Un condensateur crée le décalage qui le fait tourner.', { a: { v: 1 }, m: { on: 1 } }],
        ['La panne classique', 'Condensateur affaibli : le moteur ronronne, démarre si on lance l’hélice à la main, chauffe. Mesurer la capacité et la comparer à la valeur marquée.', 'Si le condensateur est usé, le moteur ronronne sans démarrer.', { c: { n: 0.4, a: 1 }, a: { v: 0.2 }, m: { on: 0 } }],
      ],
    },
    {
      id: 'variateur-frequence', t: 'Le variateur de fréquence', m: 'variateur fréquence redresseur bus continu onduleur igbt hz vitesse pompe ventilateur',
      el: {
        l: ['fi', [80, 220, 160, 220], { c: 'L', v: 1 }],
        r: ['onde', 230, 120, { k: 'mono', on: 1, w: 120, h: 50 }],
        v: ['var', 300, 220, { on: 1, n: 1 }],
        b: ['onde', 400, 120, { k: 'dc', on: 1, w: 120, h: 50 }],
        o: ['onde', 570, 120, { k: 'pwm', on: 1, w: 140, h: 50 }],
        f: ['fi', [340, 220, 560, 220], { c: 'L', v: 1 }],
        m: ['mot', 620, 220, { on: 1, k: 'tri' }],
      },
      e: [
        ['Redresser', 'Le réseau alternatif est redressé puis filtré par des condensateurs : on obtient une tension continue (bus continu).', 'Le variateur transforme d’abord le courant en courant continu.', { $r: [['b', 'Bus continu']] }],
        ['Recréer une sinusoïde', 'Des transistors (IGBT) découpent ce continu en impulsions de largeur variable (MLI) qui reconstituent un courant alternatif à la fréquence voulue.', 'Puis il recrée un courant alternatif à la fréquence choisie.', { $r: [['o', 'Découpage MLI']] }],
        ['Régler la vitesse', 'La vitesse du moteur est proportionnelle à la fréquence : 25 Hz donnent environ la moitié de la vitesse.', 'En changeant la fréquence, on change la vitesse du moteur.', { v: { n: 0.5 }, m: { v: 0.5 } }],
      ],
    },
    {
      id: 'variateur-parametres', t: 'Paramétrer un variateur', m: 'paramétrage variateur rampe fréquence min max moteur plaque',
      el: {
        v: ['var', 220, 220, { on: 1, n: 0.8 }],
        e: ['ecran', 220, 360, { t: 'P1.01 = 3,5 A' }],
        g: ['graph', 530, 220, { w: 320, h: 180, pts: [0, 0.3, 0.6, 0.8, 0.8, 0.8, 0.5, 0.2, 0], n: 1, xl: 'Temps', yl: 'Fréquence' }],
      },
      e: [
        ['Les données du moteur', 'Saisir les données de la plaque : tension, intensité, fréquence, vitesse, cos φ. Le variateur protège le moteur avec ces valeurs.', 'On renseigne d’abord les données du moteur.', {}],
        ['Les rampes', 'Rampes d’accélération et de décélération : démarrage progressif, pas de coup de bélier, pas de surintensité.', 'On règle des démarrages et arrêts en douceur.', { e: { t: 'Rampe 15 s' } }],
        ['Les limites', 'Fréquence mini pour garder un refroidissement suffisant, fréquence maxi pour ne pas surcharger la pompe ou le ventilateur.', 'On fixe une vitesse minimum et maximum.', { e: { t: 'Fmin 25 Hz' } }],
      ],
    },
    {
      id: 'moteur-ec', t: 'Le moteur EC (électroniquement commuté)', m: 'moteur ec brushless aimants permanents rendement ventilateur circulateur',
      el: {
        m: ['mot', 400, 220, { on: 1, k: 'dc', s: 2 }],
        ai: ['aimant', 400, 100, { on: 1 }],
        ca: ['boite', 400, 360, { w: 160, h: 40, t: 'Électronique' }],
        j1: ['jauge', 650, 180, { w: 160, n: 0.9, t: 'Rendement EC' }],
        j2: ['jauge', 650, 260, { w: 160, n: 0.6, t: 'Asynchrone petit' }],
      },
      e: [
        ['Des aimants dans le rotor', 'Le rotor porte des aimants permanents ; l’électronique intégrée commute les bobinages du stator au bon moment.', 'Le moteur EC a des aimants et une petite électronique.', {}],
        ['Un meilleur rendement', 'Pas de courant induit dans le rotor : rendement bien meilleur, surtout à petite puissance et à vitesse réduite.', 'Il consomme beaucoup moins qu’un moteur classique.', {}],
        ['Vitesse variable intégrée', 'La vitesse se pilote directement par signal 0-10 V ou bus. C’est la technologie des circulateurs et ventilateurs récents.', 'Sa vitesse se règle facilement : c’est le moteur des pompes modernes.', { $r: [['ca', 'Commande 0-10 V']] }],
      ],
    },
    {
      id: 'mesure-isolement', t: 'Mesurer l’isolement d’un moteur', m: 'isolement mégohmmètre 500 v bobinage masse humidité',
      el: {
        m: ['mot', 300, 220, { on: 0, k: 'tri', s: 1.8 }],
        x: ['multi', 600, 220, { t: '250 MΩ' }],
        f: ['fi', [560, 250, 360, 250], { c: 'cmd', v: 1 }],
        f2: ['fi', [560, 280, 560, 330, 300, 330, 300, 280], { c: 'PE', v: 1 }],
      },
      e: [
        ['Le principe', 'Moteur déconnecté, le mégohmmètre applique 500 V continu entre bobinage et masse et mesure la résistance d’isolement.', 'On vérifie que le courant ne peut pas passer vers la carcasse.', {}],
        ['Une bonne valeur', 'Plusieurs dizaines ou centaines de mégohms : isolement sain.', 'Une valeur très élevée est bonne.', {}],
        ['Une valeur faible', 'Moins de 1 MΩ : humidité ou isolant dégradé. Sécher le moteur puis remesurer ; s’il reste faible, rebobiner ou remplacer.', 'Une valeur faible indique de l’humidité ou une usure.', { x: { t: '0,4 MΩ' }, m: { a: 1 } }],
      ],
    },
    {
      id: 'roulement-moteur', t: 'L’usure des roulements', m: 'roulement bruit vibration graissage usure moteur',
      el: {
        m: ['mot', 400, 220, { on: 1, k: 'tri', s: 2 }],
        o: ['onda', 400, 120, { w: 120, c: '#E0452F', on: 0 }],
        th: ['thermo', 620, 200, { n: 45 }],
        p: ['pince', 200, 240, { t: '3,4 A' }],
      },
      e: [
        ['Les signes', 'Bruit de roulement (grondement, sifflement), vibration, échauffement du palier.', 'Un moteur qui gronde ou chauffe a souvent un roulement usé.', { o: { on: 1 }, th: { n: 75 } }],
        ['Pourquoi', 'Graissage absent ou excessif, désalignement, courroie trop tendue, courants de palier avec certains variateurs.', 'Le manque de graisse ou un mauvais alignement l’usent.', {}],
        ['Agir tôt', 'Remplacer les roulements avant la casse évite un rotor qui frotte et un bobinage détruit.', 'Changer les roulements à temps évite une grosse panne.', { o: { on: 0 }, th: { n: 45 } }],
      ],
    },
    {
      id: 'transmission-courroie', t: 'La transmission par courroie', m: 'courroie poulie tension alignement ventilateur caisson',
      el: {
        m: ['mot', 200, 300, { on: 1, k: 'tri' }],
        r: ['roue', 560, 200, { on: 1, s: 1.3 }],
        c1: ['tr', [210, 280, 540, 170], { c: '#3B332C', k: 'plein' }],
        c2: ['tr', [210, 320, 560, 235], { c: '#3B332C', k: 'plein' }],
        x: ['boite', 400, 400, { w: 300, h: 40, t: 'Flèche ≈ 1,5 cm pour 1 m' }],
      },
      e: [
        ['Le rapport de vitesse', 'Le rapport des diamètres de poulies fixe la vitesse du ventilateur. Changer une poulie change le débit.', 'La taille des poulies règle la vitesse du ventilateur.', {}],
        ['La tension', 'Trop lâche : patinage, usure, sifflement. Trop tendue : roulements surchargés. Contrôler la flèche.', 'Une courroie doit être ni trop tendue ni trop lâche.', {}],
        ['L’alignement', 'Poulies alignées à la règle : sinon usure rapide de la courroie sur un flanc.', 'Les poulies doivent être bien alignées.', { $r: [['c1', 'Contrôle alignement']] }],
      ],
    },
    {
      id: 'harmoniques', t: 'Les harmoniques des variateurs', m: 'harmoniques variateur pollution réseau filtre self thd',
      el: {
        o: ['onde', 300, 140, { k: 'redr', on: 1, w: 300, h: 90 }],
        v: ['var', 600, 160, { on: 1, n: 0.8 }],
        tr: ['transfo', 300, 330, { on: 1 }],
        th: ['thermo', 480, 330, { n: 55 }],
      },
      e: [
        ['Un courant déformé', 'Le redresseur d’entrée n’absorbe du courant qu’en pointes : le courant n’est plus sinusoïdal, il contient des harmoniques.', 'Les variateurs déforment le courant qu’ils consomment.', {}],
        ['Les effets', 'Échauffement des transformateurs et des neutres, perturbations d’autres appareils, déclenchements intempestifs.', 'Cela peut faire chauffer des câbles et perturber d’autres appareils.', { th: { n: 80 } }],
        ['Les remèdes', 'Selfs d’entrée, filtres, variateurs à faible taux d’harmoniques, câbles blindés vers le moteur.', 'Des filtres limitent ces perturbations.', { th: { n: 50 } }],
      ],
    },
    {
      id: 'demarreur-progressif', t: 'Le démarreur progressif', m: 'démarreur progressif soft starter thyristors rampe tension',
      el: {
        d: ['var', 300, 220, { on: 1, n: 0.3 }],
        m: ['mot', 560, 220, { on: 1, k: 'tri', v: 0.3 }],
        f: ['fi', [340, 220, 520, 220], { c: 'L', v: 0.4 }],
        g: ['graph', 400, 380, { w: 300, h: 90, pts: [0.1, 0.3, 0.55, 0.8, 1, 1], n: 1 }],
      },
      e: [
        ['Monter la tension', 'Des thyristors augmentent progressivement la tension au démarrage : le courant d’appel et le couple sont limités.', 'Il démarre le moteur en douceur.', {}],
        ['Pleine tension', 'En fin de rampe, un contacteur de court-circuitage prend le relais.', 'Une fois lancé, le moteur reçoit toute la tension.', { m: { v: 1.2 }, f: { v: 1 }, d: { n: 1 } }],
        ['Différent d’un variateur', 'Il ne fait pas varier la vitesse en marche : il sert seulement au démarrage et à l’arrêt doux.', 'Contrairement au variateur, il ne règle pas la vitesse.', {}],
      ],
    },
    {
      id: 'moteur-surchauffe', t: 'Pourquoi un moteur chauffe', m: 'surchauffe moteur ventilation encrassement manque phase surcharge',
      el: {
        m: ['mot', 400, 220, { on: 1, k: 'tri', s: 2, a: 1 }],
        th: ['thermo', 620, 200, { n: 105 }],
        pa: ['part', 400, 160, { on: 1, w: 120, h: 40, n: 0.6, c: '#8A7F72' }],
        l3: ['fi', [80, 260, 300, 260], { c: 'L3' }],
        l1: ['fi', [80, 200, 300, 200], { c: 'L', v: 1 }],
        l2: ['fi', [80, 230, 300, 230], { c: 'L2', v: 1 }],
      },
      e: [
        ['Le refroidissement', 'Ailettes encrassées, capot de ventilation bouché, vitesse trop basse sur variateur : la chaleur n’est plus évacuée.', 'Un moteur sale ou mal ventilé chauffe.', {}],
        ['Le manque de phase', 'Une phase absente : le moteur continue en monophasé, absorbe un courant excessif et chauffe très vite.', 'S’il manque une phase, le moteur force et chauffe.', { $r: [['l3', 'Phase absente']] }],
        ['La charge', 'Pompe ou ventilateur trop sollicité, roulement dur : mesurer l’intensité sur les trois phases et comparer à la plaque.', 'On mesure le courant pour trouver la cause.', { pa: { on: 0 }, l3: { v: 1 }, th: { n: 60 }, m: { a: 0 } }],
      ],
    },
    {
      id: 'inverseur-sens', t: 'L’inverseur de sens de marche', m: 'inverseur sens marche deux contacteurs verrouillage avant arrière',
      el: {
        k1: ['kont', 260, 160, { n: 1 }],
        k2: ['kont', 260, 300, { n: 0 }],
        m: ['mot', 560, 230, { on: 1, k: 'tri', v: 1 }],
        f1: ['fi', [300, 160, 500, 160, 500, 210], { c: 'L', v: 1 }],
        f2: ['fi', [300, 300, 500, 300, 500, 250], { c: 'L2' }],
        x: ['boite', 120, 230, { w: 120, h: 40, t: 'Verrouillage' }],
      },
      e: [
        ['Deux contacteurs', 'Un contacteur pour chaque sens : le second permute deux phases.', 'Deux contacteurs : un pour chaque sens.', {}],
        ['Le verrouillage', 'Verrouillage mécanique et électrique : les deux contacteurs ne peuvent jamais être fermés en même temps (court-circuit entre phases).', 'Ils ne peuvent jamais être fermés en même temps.', { $r: [['x', 'Sécurité']] }],
        ['Inverser', 'Arrêt, puis fermeture de l’autre contacteur : le moteur tourne dans l’autre sens. Usage : registres, portes, treuils.', 'Après un arrêt, l’autre contacteur fait tourner dans l’autre sens.', { k1: { n: 0 }, k2: { n: 1 }, f1: { v: 0 }, f2: { v: 1 }, m: { v: -1 } }],
      ],
    },
    {
      id: 'servomoteur-registre', t: 'Le servomoteur de registre', m: 'servomoteur registre air ressort rappel coupe-feu volet',
      el: {
        g: ['ga', [80, 230, 720, 230], { c: 'neuf', v: 1, w: 60 }],
        s: ['boite', 400, 130, { w: 130, h: 40, t: 'Servomoteur' }],
        r: ['van', 400, 230, { n: 1, s: 1.6 }],
        f: ['fi', [200, 100, 335, 100, 335, 130], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Ouvrir un registre', 'Un petit moteur réducteur fait pivoter les volets d’un registre d’air, en tout ou rien ou en proportionnel.', 'Un petit moteur ouvre et ferme un volet d’air.', {}],
        ['Le ressort de rappel', 'Certains modèles ont un ressort : en cas de coupure, le registre revient à une position de sécurité (fermé contre le gel, par exemple).', 'Si le courant est coupé, un ressort le ramène en position de sécurité.', { f: { v: 0 }, r: { n: 0 }, g: { v: 0 } }],
        ['Vérifier', 'Contrôler la course réelle, l’accouplement sur l’axe et le sens de rotation.', 'On vérifie que le volet bouge vraiment.', {}],
      ],
    },
  ],
};
