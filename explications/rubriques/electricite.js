// Rubrique : électricité.
export default {
  id: 'electricite',
  titre: 'Électricité',
  icone: 'bolt',
  resume: 'Mono et triphasé, protections, terre, puissance, câbles, schémas de commande.',
  fiches: [
    {
      id: 'tension-courant', t: 'Tension, courant, résistance', m: 'tension volt courant ampère résistance ohm loi ohm',
      el: {
        b: ['batte', 160, 220, { n: 1 }],
        f1: ['fi', [160, 190, 160, 110, 600, 110, 600, 190], { c: 'dcp', v: 1 }],
        f2: ['fi', [160, 250, 160, 330, 600, 330, 600, 250], { c: 'dcm', v: 1 }],
        l: ['lamp', 600, 220, { on: 1 }],
        x: ['boite', 380, 220, { w: 200, h: 40, t: 'U = R × I' }],
      },
      e: [
        ['La tension pousse', 'La tension (en volts) est la différence de potentiel qui pousse les électrons, comme une pression pousse l’eau.', 'La tension est la force qui pousse l’électricité.', { $r: [['b', 'Tension U']] }],
        ['Le courant circule', 'Le courant (en ampères) est le débit d’électrons dans le circuit fermé.', 'Le courant est la quantité d’électricité qui circule.', { $r: [['f1', 'Courant I']] }],
        ['La résistance freine', 'La résistance (en ohms) s’oppose au courant : U = R × I. Plus la résistance est grande, plus le courant est faible.', 'La lampe freine le courant et le transforme en lumière.', { $r: [['l', 'Résistance R']] }],
      ],
    },
    {
      id: 'monophase', t: 'Le courant monophasé', m: 'monophasé 230 v phase neutre alternatif 50 hz sinus',
      el: {
        o: ['onde', 400, 120, { k: 'mono', on: 1, w: 360, h: 90 }],
        l: ['fi', [80, 280, 600, 280], { c: 'L', v: 1 }],
        n: ['fi', [80, 340, 600, 340], { c: 'N', v: 1 }],
        p: ['prise', 660, 310, {}],
      },
      e: [
        ['Phase et neutre', 'Le monophasé utilise deux conducteurs : la phase et le neutre. La tension entre eux est de 230 V en France.', 'Une prise de maison a deux fils principaux : la phase et le neutre.', {}],
        ['Un courant alternatif', 'La tension change de sens 50 fois par seconde (50 Hz) en suivant une sinusoïde : 230 V est sa valeur efficace, la crête atteint 325 V.', 'Le courant change de sens 50 fois par seconde.', { $r: [['o', 'Sinusoïde 50 Hz']] }],
        ['Les usages', 'Logements et petits appareils : jusqu’à une douzaine de kVA en général.', 'C’est le courant de toutes les maisons.', {}],
      ],
    },
    {
      id: 'triphase', t: 'Le courant triphasé', m: 'triphasé 400 v trois phases décalées 120 degrés moteur',
      el: {
        o: ['onde', 400, 120, { k: 'tri', on: 1, w: 380, h: 90 }],
        l1: ['fi', [80, 260, 560, 260], { c: 'L', v: 1 }],
        l2: ['fi', [80, 300, 560, 300], { c: 'L2', v: 1 }],
        l3: ['fi', [80, 340, 560, 340], { c: 'L3', v: 1 }],
        n: ['fi', [80, 380, 560, 380], { c: 'N', v: 0.2 }],
        m: ['mot', 650, 320, { on: 1, k: 'tri' }],
      },
      e: [
        ['Trois phases décalées', 'Trois tensions de même valeur, décalées d’un tiers de période (120°). Entre deux phases : 400 V ; entre une phase et le neutre : 230 V.', 'Le triphasé, ce sont trois courants décalés dans le temps.', {}],
        ['Une puissance régulière', 'La puissance transmise est constante, ce qui convient aux moteurs et aux grosses puissances. Le champ tournant fait démarrer les moteurs seul.', 'C’est idéal pour faire tourner les gros moteurs.', { $r: [['m', 'Champ tournant']] }],
        ['Le neutre', 'Charges équilibrées : le courant dans le neutre est presque nul. Déséquilibrées : il augmente.', 'Si tout est bien réparti, le neutre ne transporte presque rien.', {}],
      ],
    },
    {
      id: 'disjoncteur', t: 'Le disjoncteur', m: 'disjoncteur surcharge court-circuit magnétique thermique calibre courbe',
      el: {
        d: ['disj', 200, 220, { n: 1, t: '16 A' }],
        f: ['fi', [200, 250, 200, 320, 600, 320], { c: 'L', v: 1 }],
        r: ['lamp', 600, 260, { on: 1 }],
        r2: ['lamp', 500, 260, { on: 1 }],
        x: ['eclair', 400, 380, { on: 0 }],
      },
      e: [
        ['Surcharge : la partie thermique', 'Un courant un peu trop fort pendant longtemps chauffe un bilame qui finit par déclencher : le câble est protégé contre l’échauffement.', 'Si on branche trop d’appareils, il coupe pour protéger les fils.', {}],
        ['Court-circuit : la partie magnétique', 'Un courant très élevé fait déclencher instantanément la bobine magnétique.', 'En cas de court-circuit, il coupe immédiatement.', { x: { on: 1 }, d: { n: 0, a: 1 }, f: { v: 0 }, r: { on: 0 }, r2: { on: 0 } }],
        ['Le calibre', 'Le calibre est choisi selon la section du câble : par exemple 16 A pour du 1,5 mm² en éclairage, 20 A pour 2,5 mm² en prises.', 'Chaque disjoncteur est choisi selon la grosseur du fil qu’il protège.', { x: { on: 0 }, d: { n: 1, a: 0 }, f: { v: 1 }, r: { on: 1 }, r2: { on: 1 } }],
      ],
    },
    {
      id: 'differentiel-30ma', t: 'Le différentiel 30 mA', m: 'différentiel 30 ma fuite terre protection personnes interrupteur',
      el: {
        d: ['diff', 200, 200, { n: 1, t: '30 mA' }],
        l: ['fi', [180, 230, 180, 300, 520, 300], { c: 'L', v: 1 }],
        n: ['fi', [220, 230, 220, 260, 520, 260], { c: 'N', v: 1 }],
        a: ['lamp', 560, 280, { on: 1 }],
        p: ['perso', 640, 300, { n: 0.5, hid: 1 }],
        e: ['eclair', 600, 330, { on: 0 }],
      },
      e: [
        ['Il compare', 'Le différentiel compare le courant qui part par la phase et celui qui revient par le neutre. Normalement ils sont égaux.', 'Il vérifie que tout le courant qui part revient bien.', {}],
        ['Une fuite', 'Si une partie du courant s’échappe vers la terre (à travers une personne par exemple), l’écart dépasse 30 mA : coupure en quelques dizaines de millisecondes.', 'Si du courant s’échappe, par exemple à travers une personne, il coupe tout de suite.', { p: { hid: 0 }, e: { on: 1 }, d: { n: 0, a: 1 }, l: { v: 0 }, n: { v: 0 }, a: { on: 0 } }],
        ['Le tester', 'Appuyer sur le bouton test régulièrement : il doit déclencher.', 'Appuyez sur le bouton test de temps en temps pour vérifier.', { p: { hid: 1 }, e: { on: 0 }, d: { n: 1, a: 0 }, l: { v: 1 }, n: { v: 1 }, a: { on: 1 } }],
      ],
    },
    {
      id: 'prise-terre', t: 'La prise de terre', m: 'terre piquet résistance terre masse liaison équipotentielle',
      el: {
        sl: ['sol', 400, 360, { w: 800, h: 200 }],
        ap: ['chaud', 400, 160, { on: 1, k: 'elec', s: 0.8 }],
        pe: ['fi', [440, 220, 600, 220, 600, 300], { c: 'PE', v: 0 }],
        t: ['terre', 600, 320, {}],
        e: ['eclair', 400, 260, { on: 0 }],
      },
      e: [
        ['Relier les masses', 'Les carcasses métalliques des appareils sont reliées par le conducteur vert-jaune à une prise de terre enfouie.', 'Le fil vert et jaune relie les appareils à la terre.', {}],
        ['Un défaut d’isolement', 'Si un fil touche la carcasse, le courant de défaut s’écoule par la terre : le différentiel le détecte et coupe.', 'Si un fil touche la carcasse, le courant part dans la terre et l’installation coupe.', { e: { on: 1 }, pe: { v: 1 } }],
        ['La valeur', 'Avec des différentiels 30 mA, la résistance de terre doit rester faible (en pratique sous 100 Ω). Mesure au contrôleur de terre.', 'Le technicien mesure la qualité de la terre.', { e: { on: 0 }, pe: { v: 0 }, $r: [['t', 'Mesure < 100 Ω']] }],
      ],
    },
    {
      id: 'puissance-active', t: 'Puissance, énergie et cos φ', m: 'puissance watt va cos phi énergie kwh réactive',
      el: {
        o: ['onde', 300, 160, { k: 'dephase', on: 1, w: 320, h: 90 }],
        c: ['cptE', 620, 160, { t: '2,3 kW' }],
        m: ['mot', 300, 340, { on: 1, k: 'mono' }],
        x: ['boite', 600, 340, { w: 220, h: 40, t: 'P = U × I × cos φ' }],
      },
      e: [
        ['Puissance', 'En monophasé, P = U × I × cos φ. Un radiateur de 2 300 W sous 230 V absorbe 10 A.', 'La puissance dépend de la tension et du courant.', {}],
        ['Le déphasage', 'Avec un moteur, le courant est en retard sur la tension : cos φ inférieur à 1. Une partie du courant ne produit pas de travail (puissance réactive).', 'Avec un moteur, une partie du courant ne sert pas à faire tourner.', { $r: [['o', 'Courant décalé']] }],
        ['L’énergie', 'L’énergie, c’est la puissance multipliée par le temps : 2 kW pendant 3 h donnent 6 kWh au compteur.', 'Le compteur compte la puissance multipliée par le temps.', { c: { t: '6 kWh' } }],
      ],
    },
    {
      id: 'section-cable', t: 'Choisir la section des câbles', m: 'section câble mm2 chute tension échauffement longueur',
      el: {
        c1: ['fi', [100, 160, 700, 160], { c: 'L', v: 1, w: 3 }],
        c2: ['fi', [100, 280, 700, 280], { c: 'L', v: 1, w: 7 }],
        t1: ['thermo', 400, 100, { n: 70 }],
        t2: ['thermo', 400, 360, { n: 35 }],
        l1: ['txt', 120, 130, { t: '1,5 mm²', s: 14 }],
        l2: ['txt', 120, 250, { t: '4 mm²', s: 14 }],
      },
      e: [
        ['L’échauffement', 'Un câble trop fin pour le courant chauffe : isolant dégradé, risque d’incendie.', 'Un fil trop fin chauffe.', { $r: [['c1', 'Trop fin']] }],
        ['La chute de tension', 'Sur une grande longueur, la résistance du câble fait chuter la tension : le moteur démarre mal, l’appareil fonctionne mal. Limite usuelle autour de 3 à 5 %.', 'Sur une grande longueur, la tension baisse au bout du fil.', {}],
        ['Bien dimensionner', 'Section selon courant, longueur, mode de pose et température, puis protection adaptée à la section choisie.', 'Le technicien choisit le fil selon le courant et la longueur.', { c1: { v: 0.3 }, t1: { n: 30 } }],
      ],
    },
    {
      id: 'contacteur', t: 'Le contacteur', m: 'contacteur bobine puissance commande a1 a2 auto-maintien',
      el: {
        k: ['kont', 400, 220, { n: 0 }],
        c: ['fi', [120, 120, 360, 120, 360, 190], { c: 'cmd' }],
        p: ['fi', [120, 320, 380, 320], { c: 'L', v: 1 }],
        p2: ['fi', [420, 320, 640, 320], { c: 'L' }],
        m: ['mot', 680, 300, { on: 0, k: 'tri' }],
        b: ['inter', 160, 120, { n: 0 }],
      },
      e: [
        ['Commande et puissance', 'Le contacteur sépare deux circuits : un petit courant de commande alimente la bobine, les contacts de puissance alimentent le moteur.', 'Un petit courant commande un gros interrupteur.', {}],
        ['La bobine attire', 'Bobine alimentée (A1-A2) : l’armature est attirée et ferme les contacts. Le moteur démarre.', 'Quand on appuie, l’électroaimant ferme les contacts et le moteur démarre.', { b: { n: 1 }, c: { v: 1 }, k: { n: 1 }, p2: { v: 1 }, m: { on: 1 } }],
        ['Coupure', 'Plus de commande : un ressort ouvre les contacts. Un contact auxiliaire peut maintenir la bobine (auto-maintien) après une impulsion.', 'Sans commande, le ressort ouvre et le moteur s’arrête.', { b: { n: 0 }, c: { v: 0 }, k: { n: 0 }, p2: { v: 0 }, m: { on: 0 } }],
      ],
    },
    {
      id: 'relais-thermique', t: 'Le relais thermique de moteur', m: 'relais thermique protection moteur surcharge réglage intensité nominale',
      el: {
        k: ['kont', 300, 160, { n: 1 }],
        r: ['rel', 300, 260, { n: 1 }],
        f: ['fi', [300, 290, 300, 340, 520, 340], { c: 'L', v: 1 }],
        m: ['mot', 580, 330, { on: 1, k: 'tri' }],
        t: ['thermo', 600, 180, { n: 60 }],
        pi: ['pince', 440, 260, { t: '6,8 A' }],
      },
      e: [
        ['Surveiller le courant', 'Le relais thermique, placé sous le contacteur, est réglé sur l’intensité nominale de la plaque moteur.', 'Le relais surveille le courant du moteur.', {}],
        ['Une surcharge', 'Pompe grippée ou roulement usé : le courant dépasse le réglage, le relais chauffe et ouvre le circuit de commande.', 'Si le moteur force, le relais coupe avant qu’il ne brûle.', { pi: { t: '9,5 A' }, t: { n: 95 }, r: { n: 0, a: 1 }, k: { n: 0 }, f: { v: 0 }, m: { on: 0 } }],
        ['Après déclenchement', 'Chercher la cause avant de réarmer. Ne jamais augmenter le réglage au-dessus de la plaque.', 'On cherche la cause avant de relancer.', { $r: [['r', 'Cause d’abord']] }],
      ],
    },
    {
      id: 'tableau-electrique', t: 'Lire un tableau électrique', m: 'tableau électrique rangée interrupteur différentiel disjoncteur divisionnaire',
      el: {
        tb: ['tabl', 400, 230, { w: 520, h: 300 }],
        a: ['diff', 230, 150, { n: 1, t: 'ID 40 A' }],
        b: ['disj', 330, 150, { n: 1, t: '16 A' }],
        c: ['disj', 410, 150, { n: 1, t: '20 A' }],
        d: ['disj', 490, 150, { n: 1, t: '32 A' }],
        e: ['diff', 230, 300, { n: 1, t: 'ID 40 A' }],
        f: ['disj', 330, 300, { n: 1, t: '20 A' }],
      },
      e: [
        ['En tête de rangée', 'Chaque rangée commence par un interrupteur différentiel 30 mA qui protège les personnes pour les circuits en aval.', 'Chaque rangée commence par un différentiel qui protège les personnes.', { $r: [['a', 'Protection personnes']] }],
        ['Un disjoncteur par circuit', 'Chaque circuit a son disjoncteur divisionnaire calibré pour sa section : éclairage, prises, plaque de cuisson…', 'Chaque circuit a son propre disjoncteur.', { $r: [['d', 'Cuisson 32 A']] }],
        ['Repérer', 'Un tableau bien repéré permet d’isoler un seul circuit pour intervenir.', 'Des étiquettes claires permettent de couper le bon circuit.', { d: { n: 0 } }],
      ],
    },
    {
      id: 'consignation', t: 'Couper et consigner avant d’intervenir', m: 'consignation vat sécurité séparation condamnation vérification absence tension',
      el: {
        d: ['disj', 200, 200, { n: 1, t: 'Q1' }],
        f: ['fi', [200, 230, 200, 320, 560, 320], { c: 'L', v: 1 }],
        m: ['multi', 580, 200, { t: '230 V' }],
        b: ['boite', 200, 110, { w: 120, h: 30, t: 'Cadenas', hid: 1 }],
      },
      e: [
        ['Séparer', 'Ouvrir l’organe de coupure du circuit concerné.', 'D’abord, on coupe le bon circuit.', { d: { n: 0 }, f: { v: 0 } }],
        ['Condamner et signaler', 'Bloquer l’organe en position ouverte (cadenas) et poser une pancarte.', 'On bloque l’interrupteur pour que personne ne le remette.', { b: { hid: 0 } }],
        ['Vérifier l’absence de tension', 'Vérifier avec un VAT sur tous les conducteurs, après avoir testé le VAT sur une source connue. Pas de mesure, pas d’intervention.', 'On vérifie avec un appareil qu’il n’y a plus de courant.', { m: { t: '0 V' } }],
      ],
    },
    {
      id: 'compteur-abonnement', t: 'Abonnement et puissance souscrite', m: 'kva abonnement puissance souscrite disjoncteur branchement délestage',
      el: {
        c: ['cptE', 200, 200, { t: '9 kVA' }],
        d: ['disj', 360, 200, { n: 1, t: '45 A' }],
        a1: ['chaud', 520, 180, { on: 1, k: 'elec', s: 0.6 }],
        a2: ['lamp', 640, 160, { on: 1 }],
        j: ['jauge', 520, 380, { w: 280, n: 0.6, t: '5,4 kVA appelés' }],
      },
      e: [
        ['La puissance souscrite', 'Le contrat fixe une puissance maximale (en kVA) que le compteur ou le disjoncteur de branchement autorise.', 'Votre contrat fixe la puissance maximale disponible.', {}],
        ['Le dépassement', 'Si tous les appareils fonctionnent en même temps et dépassent la puissance souscrite, le disjoncteur de branchement coupe.', 'Si trop d’appareils fonctionnent ensemble, tout coupe.', { j: { n: 1, t: '10 kVA appelés' }, d: { n: 0, a: 1 }, a1: { on: 0 }, a2: { on: 0 } }],
        ['Le délestage', 'Un délesteur coupe temporairement les appareils non prioritaires (chauffage) pour éviter de devoir souscrire plus.', 'Un appareil coupe le chauffage un instant pour éviter la coupure générale.', { j: { n: 0.8, t: '8 kVA appelés' }, d: { n: 1, a: 0 }, a1: { on: 0 }, a2: { on: 1 } }],
      ],
    },
    {
      id: 'schema-tt', t: 'Le schéma de liaison TT', m: 'régime neutre tt terre neutre terre masses distributeur',
      el: {
        tr: ['transfo', 160, 180, { on: 1 }],
        n: ['fi', [200, 220, 400, 220], { c: 'N', v: 1 }],
        l: ['fi', [200, 180, 400, 180], { c: 'L', v: 1 }],
        t1: ['terre', 160, 320, {}],
        tn: ['fi', [160, 220, 160, 300], { c: 'PE' }],
        m: ['maison', 560, 220, { w: 260, h: 200 }],
        t2: ['terre', 600, 380, {}],
      },
      e: [
        ['Neutre à la terre chez le distributeur', 'Première lettre T : le neutre du transformateur est relié à la terre au poste.', 'Au poste électrique, le neutre est relié à la terre.', { $r: [['t1', 'Terre du poste']] }],
        ['Masses à la terre chez vous', 'Seconde lettre T : les masses de l’installation sont reliées à une prise de terre propre au bâtiment.', 'Chez vous, les appareils sont reliés à votre propre terre.', { $r: [['t2', 'Terre du bâtiment']] }],
        ['Ce qui protège', 'Le courant de défaut passe par les deux terres : il est limité, d’où l’obligation des différentiels. C’est le schéma des logements en France.', 'C’est pour cela que les différentiels sont obligatoires dans les logements.', {}],
      ],
    },
    {
      id: 'va-et-vient', t: 'Le va-et-vient', m: 'va et vient interrupteur deux points commande navette éclairage',
      el: {
        i1: ['inter', 160, 220, { n: 0 }],
        i2: ['inter', 560, 220, { n: 0 }],
        a: ['fi', [200, 200, 520, 200], { c: 'L' }],
        b: ['fi', [200, 240, 520, 240], { c: 'L' }],
        l: ['lamp', 680, 220, { on: 0 }],
        x: ['fi', [80, 220, 120, 220], { c: 'L', v: 1 }],
      },
      e: [
        ['Deux interrupteurs, une lampe', 'Deux interrupteurs inverseurs reliés par deux fils (navettes) commandent la même lampe.', 'Deux interrupteurs commandent la même lampe.', {}],
        ['Le chemin', 'La lampe s’allume quand les deux inverseurs choisissent la même navette.', 'La lampe s’allume quand le courant trouve un chemin complet.', { i2: { n: 1 }, a: { v: 1 }, l: { on: 1 } }],
        ['Changer d’état', 'Basculer un seul des deux inverseurs suffit à couper ou rétablir le chemin.', 'Il suffit d’appuyer sur l’un des deux pour changer.', { i1: { n: 1 }, a: { v: 0 }, l: { on: 0 } }],
      ],
    },
    {
      id: 'condensateur', t: 'Le condensateur', m: 'condensateur capacité microfarad stockage charge décharge',
      el: {
        c: ['condo', 400, 220, { n: 0, t: '10 µF' }],
        b: ['batte', 160, 220, { n: 1 }],
        f: ['fi', [160, 190, 160, 120, 400, 120, 400, 195], { c: 'dcp' }],
        f2: ['fi', [160, 250, 160, 320, 400, 320, 400, 245], { c: 'dcm' }],
        l: ['lamp', 620, 220, { on: 0 }],
      },
      e: [
        ['Deux plaques face à face', 'Le condensateur est formé de deux armatures séparées par un isolant. Il accumule des charges sous l’effet d’une tension.', 'Un condensateur stocke un peu d’électricité.', {}],
        ['La charge', 'Branché sur une tension, il se charge rapidement jusqu’à la tension de la source.', 'Branché, il se remplit d’électricité.', { f: { v: 1 }, f2: { v: 1 }, c: { n: 1 } }],
        ['La décharge et le danger', 'Débranché, il peut rester chargé : décharger les condensateurs (variateurs, moteurs) avant d’intervenir.', 'Il peut rester chargé après la coupure : prudence.', { f: { v: 0 }, f2: { v: 0 }, l: { on: 1 }, c: { n: 0.4 } }],
      ],
    },
    {
      id: 'fusible', t: 'Le fusible', m: 'fusible cartouche fusion calibre gg am protection',
      el: {
        fu: ['fus', 300, 220, { n: 1, s: 1.6 }],
        a: ['fi', [80, 220, 260, 220], { c: 'L', v: 1 }],
        b: ['fi', [340, 220, 560, 220], { c: 'L', v: 1 }],
        l: ['lamp', 620, 220, { on: 1 }],
        e: ['eclair', 300, 140, { on: 0 }],
      },
      e: [
        ['Un fil calibré', 'Le fusible contient un fil conducteur calibré qui laisse passer le courant normal.', 'Un fusible est un petit fil qui laisse passer le courant normal.', {}],
        ['Il fond', 'Surintensité ou court-circuit : le fil chauffe et fond, le circuit est ouvert.', 'En cas de problème, le fil fond et coupe le courant.', { e: { on: 1 }, fu: { n: 0, a: 1 }, b: { v: 0 }, l: { on: 0 } }],
        ['Le remplacer à l’identique', 'Chercher la cause, puis remplacer par une cartouche de même calibre et même type (gG usage général, aM moteur).', 'On le remplace par un fusible identique après avoir trouvé la cause.', { e: { on: 0 }, fu: { n: 1, a: 0 }, b: { v: 1 }, l: { on: 1 } }],
      ],
    },
  ],
};
