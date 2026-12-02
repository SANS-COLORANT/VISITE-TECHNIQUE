// Rubrique : installations gaz.
export default {
  id: 'gaz',
  titre: 'Installations gaz',
  icone: 'flame',
  resume: 'Alimentation, pressions, détendeurs, compteur, étanchéité et appareils gaz.',
  fiches: [
    {
      id: 'gaz-chaine-alimentation', t: 'Du réseau à la chaudière', m: 'alimentation gaz branchement compteur détendeur robinet chaudière',
      el: {
        a: ['tu', [60, 230, 740, 230], { c: 'gz', v: 1 }],
        c: ['cpt', 220, 230, { t: 'm³' }],
        r: ['reduc', 360, 230, { n: 0.5 }],
        g: ['robgaz', 520, 230, { n: 1 }],
        h: ['chaud', 680, 160, { on: 1, k: 'gaz', s: 0.6 }],
      },
      e: [
        ['Le branchement', 'Le gaz arrive du réseau de distribution en moyenne ou basse pression jusqu’au coffret.', 'Le gaz arrive de la rue jusqu’à un coffret.', { $r: [['a', 'Réseau']] }],
        ['Compteur et détente', 'Le compteur mesure le volume ; un détendeur ramène la pression à environ 20 mbar pour les appareils.', 'Un compteur mesure le gaz et un détendeur baisse sa pression.', { $r: [['c', 'Compteur'], ['r', 'Détendeur']] }],
        ['Jusqu’à l’appareil', 'Un robinet de commande précède chaque appareil pour pouvoir l’isoler.', 'Un robinet permet de couper le gaz devant chaque appareil.', { $r: [['g', 'Robinet']] }],
      ],
    },
    {
      id: 'gaz-pression-alimentation', t: 'La pression du gaz', m: 'pression gaz 20 mbar 300 mbar mesure manomètre colonne eau',
      el: {
        t: ['tu', [100, 300, 700, 300], { c: 'gz', v: 1 }],
        m: ['mano', 400, 170, { n: 20, mx: 50, t: 'mbar' }],
        a: ['tr', [400, 210, 400, 290], {}],
        b: ['boite', 640, 140, { w: 200, h: 40, t: 'Gaz naturel ~20 mbar' }],
      },
      e: [
        ['Une pression faible', 'Le gaz naturel est distribué aux appareils domestiques autour de 20 mbar, soit 0,02 bar.', 'Le gaz arrive à une pression très faible.', {}],
        ['La mesurer', 'Mesure à la prise de pression de l’appareil, brûleur à l’arrêt (statique) puis en fonctionnement (dynamique).', 'On mesure la pression à l’arrêt puis en marche.', { m: { n: 18 } }],
        ['Pression trop basse', 'Une chute importante en marche signale un détendeur, un compteur ou une conduite sous-dimensionnés.', 'Si la pression chute trop en marche, quelque chose freine le gaz.', { m: { n: 12, a: 1 }, b: { t: 'Chute = conduite trop petite' } }],
      ],
    },
    {
      id: 'gaz-detendeur', t: 'Le détendeur-régulateur', m: 'détendeur régulateur gaz membrane ressort sécurité manque pression',
      el: {
        r: ['reduc', 400, 230, { n: 0.6, s: 1.8 }],
        e: ['tu', [100, 230, 340, 230], { c: 'gz', v: 1, w: 10 }],
        s: ['tu', [460, 230, 700, 230], { c: 'gz', v: 0.6 }],
        m1: ['mano', 220, 120, { n: 300, mx: 500, t: 'mbar' }],
        m2: ['mano', 580, 120, { n: 21, mx: 50, t: 'mbar' }],
      },
      e: [
        ['Abaisser la pression', 'En entrée 300 mbar ou plus, en sortie une pression stable pour les appareils.', 'Il fait baisser la pression du gaz.', {}],
        ['Membrane et ressort', 'Une membrane équilibrée par un ressort ouvre plus ou moins le clapet pour tenir la pression de sortie.', 'Une membrane et un ressort gardent une pression stable.', { r: { n: 0.4 } }],
        ['Les sécurités', 'Certains modèles coupent en cas de manque ou d’excès de pression et demandent un réarmement manuel.', 'Il peut couper le gaz en cas de problème ; il faut le réarmer.', { s: { v: 0 }, m2: { n: 0, a: 1 } }],
      ],
    },
    {
      id: 'gaz-compteur-soufflet', t: 'Le compteur gaz', m: 'compteur gaz soufflet volume m3 kwh coefficient conversion',
      el: {
        c: ['cpt', 300, 230, { t: '12 345 m³', s: 1.6 }],
        t: ['tu', [100, 330, 700, 330], { c: 'gz', v: 1 }],
        x: ['boite', 580, 180, { w: 200, h: 40, t: '× 11 kWh/m³' }],
        k: ['cptE', 580, 260, { t: 'kWh' }],
      },
      e: [
        ['Mesurer un volume', 'Des soufflets se remplissent et se vident alternativement : le compteur totalise les m³.', 'Le compteur compte les mètres cubes de gaz.', {}],
        ['Convertir en énergie', 'La facture convertit en kWh avec un coefficient qui dépend du pouvoir calorifique et de l’altitude.', 'Les mètres cubes sont convertis en kWh sur la facture.', {}],
        ['Le compteur communicant', 'Il transmet les index à distance : suivi de consommation plus fin.', 'Le compteur peut envoyer les relevés à distance.', { c: { on: 1 } }],
      ],
    },
    {
      id: 'gaz-essai-etancheite', t: 'Essai d’étanchéité gaz', m: 'essai étanchéité gaz manomètre chute pression conduite fuite',
      el: {
        t: ['tu', [100, 280, 660, 280], { c: 'gz', v: 0 }],
        g: ['robgaz', 100, 280, { n: 0 }],
        m: ['mano', 500, 160, { n: 50, mx: 100, t: 'mbar' }],
        h: ['horl', 660, 160, { on: 1 }],
      },
      e: [
        ['Isoler et mettre en pression', 'Conduite isolée, appareils fermés, mise en pression d’essai au manomètre.', 'On ferme tout et on met le tuyau sous pression.', {}],
        ['Attendre', 'On laisse se stabiliser puis on observe la pression pendant la durée prévue.', 'On attend quelques minutes en surveillant.', {}],
        ['Interpréter', 'Pas de chute : conduite étanche. Une chute : rechercher la fuite au produit moussant ou au détecteur.', 'Si la pression baisse, il y a une fuite à trouver.', { m: { n: 38, a: 1 }, $r: [['m', 'Chute = fuite']] }],
      ],
    },
    {
      id: 'gaz-recherche-fuite-mousse', t: 'Trouver une fuite de gaz', m: 'recherche fuite gaz produit moussant détecteur électronique raccord',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'gz', v: 1 }],
        b: ['bulles', 400, 210, { on: 1, w: 40, h: 30 }],
        d: ['detect', 560, 330, { on: 1, k: 'gaz' }],
        r: ['boite', 400, 230, { w: 30, h: 30 }],
      },
      e: [
        ['Le produit moussant', 'Appliqué sur les raccords, il forme des bulles à l’endroit de la fuite. Jamais de flamme.', 'Un liquide spécial fait des bulles là où le gaz fuit.', { $r: [['b', 'Bulles']] }],
        ['Le détecteur électronique', 'Il renifle le gaz le long de la conduite et signale la concentration.', 'Un détecteur sent le gaz le long du tuyau.', { d: { a: 1 } }],
        ['Après réparation', 'Refaire l’essai d’étanchéité avant remise en service.', 'Après la réparation, on refait un essai.', { b: { on: 0 }, d: { a: 0, on: 0 } }],
      ],
    },
    {
      id: 'gaz-flexible-date', t: 'Le tuyau souple de gazinière', m: 'flexible gaz date limite tuyau souple gazinière embout',
      el: {
        t: ['tu', [120, 160, 400, 160, 400, 320, 600, 320], { c: 'gz', v: 1 }],
        g: ['robgaz', 120, 160, { n: 1 }],
        f: ['flam', 650, 300, { on: 1, n: 0.4 }],
        x: ['boite', 300, 400, { w: 240, h: 40, t: 'Date limite visible' }],
      },
      e: [
        ['Un tuyau qui vieillit', 'Les tuyaux souples en caoutchouc durcissent et se fissurent avec le temps.', 'Les tuyaux souples s’abîment en vieillissant.', {}],
        ['La date limite', 'Une date d’utilisation est imprimée : remplacer avant échéance, ou préférer un flexible métallique.', 'Une date est inscrite : il faut le changer avant.', { $r: [['x', 'À vérifier']] }],
        ['Bien le poser', 'Visible sur toute sa longueur, loin des parties chaudes, sans être écrasé ni tendu.', 'Il doit être visible, loin de la chaleur et pas écrasé.', {}],
      ],
    },
    {
      id: 'gaz-securite-thermocouple', t: 'Le thermocouple de sécurité', m: 'thermocouple veilleuse sécurité flamme gazinière chauffe-bain',
      el: {
        f: ['flam', 360, 230, { on: 1, n: 0.4 }],
        s: ['sond', 420, 230, {}],
        v: ['v2', 580, 330, { n: 1 }],
        w: ['fi', [420, 250, 420, 330, 545, 330], { c: 'dcp', v: 1 }],
      },
      e: [
        ['Un petit générateur', 'Chauffé par la flamme, le thermocouple produit quelques millivolts.', 'La flamme chauffe une petite tige qui produit un peu de courant.', {}],
        ['Il tient la vanne ouverte', 'Ce courant maintient un électroaimant qui garde la vanne gaz ouverte.', 'Ce courant garde le gaz ouvert.', { $r: [['v', 'Vanne tenue']] }],
        ['Flamme éteinte, gaz coupé', 'Sans flamme, le thermocouple refroidit et la vanne se ferme en quelques secondes.', 'Si la flamme s’éteint, le gaz se coupe tout seul.', { f: { on: 0 }, w: { v: 0 }, v: { n: 0 } }],
      ],
    },
    {
      id: 'gaz-propane-butane', t: 'Propane ou butane', m: 'propane butane bouteille citerne gel température gpl',
      el: {
        a: ['cuve', 240, 260, { n: 0.7, c: 'gz', s: 0.6 }],
        b: ['cuve', 560, 260, { n: 0.7, c: 'gz', s: 0.6 }],
        la: ['txt', 240, 380, { t: 'Butane', s: 14 }],
        lb: ['txt', 560, 380, { t: 'Propane', s: 14 }],
        th: ['thermo', 400, 140, { n: -5 }],
      },
      e: [
        ['Deux gaz liquéfiés', 'Stockés liquides sous pression, ils se vaporisent à l’utilisation.', 'Ce sont des gaz stockés liquides en bouteille.', {}],
        ['Le butane craint le froid', 'Le butane ne se vaporise plus vers 0 °C : réservé à l’intérieur.', 'Le butane ne marche plus quand il gèle.', { a: { a: 1 } }],
        ['Le propane dehors', 'Le propane se vaporise jusqu’à -40 °C : bouteilles et citernes extérieures.', 'Le propane fonctionne même par grand froid, il se stocke dehors.', { a: { a: 0 }, b: { on: 1 } }],
      ],
    },
    {
      id: 'gaz-ventilation-local', t: 'Aérer un local gaz', m: 'ventilation local gaz amenée air évacuation haute basse appareil',
      el: {
        p: ['piece', 400, 240, { w: 520, h: 300, t: 'Local' }],
        h: ['chaud', 400, 260, { on: 1, k: 'gaz', s: 0.6 }],
        b: ['fleche', 170, 360, { dx: 80, dy: 0, c: '#4FA3D9', on: 1, t: 'Air' }],
        s: ['fleche', 600, 120, { dx: 80, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['L’appareil a besoin d’air', 'Un appareil à circuit ouvert prélève l’air de combustion dans la pièce.', 'La chaudière prend son air dans la pièce.', {}],
        ['Entrée basse, sortie haute', 'Une amenée d’air en bas et une évacuation en haut renouvellent l’air.', 'Il faut une entrée d’air en bas et une sortie en haut.', {}],
        ['Ne jamais boucher', 'Obstruer ces grilles provoque une mauvaise combustion et du monoxyde de carbone.', 'Boucher les grilles est dangereux.', { b: { on: 0 }, s: { on: 0 }, h: { a: 1 } }],
      ],
    },
    {
      id: 'gaz-injecteur-changement', t: 'Changer de gaz', m: 'injecteur gicleur gaz naturel propane conversion chaudière réglage',
      el: {
        b: ['brul', 400, 220, { on: 1, s: 1.4 }],
        i: ['boite', 250, 330, { w: 80, h: 40, t: 'Ø 1,3' }],
        j: ['boite', 550, 330, { w: 80, h: 40, t: 'Ø 0,8' }],
        f: ['flam', 400, 140, { on: 1, n: 0.6 }],
      },
      e: [
        ['Des gaz différents', 'Le propane apporte plus d’énergie par m³ que le gaz naturel et arrive à une autre pression.', 'Le propane est plus riche en énergie que le gaz de ville.', {}],
        ['Adapter l’injecteur', 'On change les injecteurs (ou le diaphragme) et on règle la vanne gaz selon la notice.', 'On remplace une petite pièce pour adapter l’appareil.', { $r: [['i', 'Naturel'], ['j', 'Propane']] }],
        ['Contrôler', 'Contrôle de la combustion à l’analyseur et étiquette de conversion sur l’appareil.', 'On vérifie la combustion et on note le changement.', {}],
      ],
    },
    {
      id: 'gaz-robinet-roai', t: 'Le robinet d’arrêt général', m: 'robinet arrêt général gaz coffret couper quart tour',
      el: {
        g: ['robgaz', 400, 230, { n: 1, s: 1.6 }],
        t: ['tu', [100, 230, 700, 230], { c: 'gz', v: 1 }],
        m: ['maison', 640, 200, { w: 160, h: 120, n: 0.3 }],
      },
      e: [
        ['Où il se trouve', 'Au coffret ou à l’entrée du logement, accessible à tout moment.', 'Il se trouve au coffret, à l’entrée.', {}],
        ['Un quart de tour', 'Poignée dans l’axe : ouvert ; en travers : fermé.', 'Poignée dans le sens du tuyau : ouvert ; en travers : fermé.', { g: { n: 0 }, t: { v: 0 } }],
        ['Quand couper', 'Odeur de gaz, travaux, absence prolongée : savoir le fermer rapidement.', 'En cas d’odeur de gaz, on le ferme tout de suite.', {}],
      ],
    },
    {
      id: 'gaz-indice-wobbe', t: 'Pourquoi le réglage dépend du gaz', m: 'indice wobbe gaz type h type b pouvoir calorifique densité',
      el: {
        f1: ['flam', 250, 220, { on: 1, n: 0.6 }],
        f2: ['flam', 550, 220, { on: 1, n: 0.3 }],
        l1: ['txt', 250, 330, { t: 'Gaz riche', s: 13 }],
        l2: ['txt', 550, 330, { t: 'Gaz pauvre', s: 13 }],
      },
      e: [
        ['Énergie et densité', 'L’énergie qui passe par un injecteur dépend du pouvoir calorifique et de la densité du gaz.', 'Tous les gaz ne donnent pas autant d’énergie.', {}],
        ['Un indice pour comparer', 'L’indice de Wobbe compare les gaz : à même indice, même puissance au brûleur.', 'Un indice permet de les comparer.', {}],
        ['En pratique', 'Un appareil est réglé pour une famille de gaz ; hors de sa plage, la flamme se dérègle.', 'L’appareil est réglé pour un type de gaz précis.', { f2: { a: 1 } }],
      ],
    },
    {
      id: 'gaz-biomethane', t: 'Le biométhane dans le réseau', m: 'biométhane méthanisation injection réseau gaz vert',
      el: {
        a: ['arbre', 140, 260, {}],
        m: ['cuve', 330, 260, { n: 0.6, c: 'gz', s: 0.7 }],
        t: ['tu', [420, 260, 700, 260], { c: 'gz', v: 1 }],
        h: ['maison', 680, 200, { w: 140, h: 110, n: 0.4 }],
      },
      e: [
        ['La méthanisation', 'Des déchets agricoles ou alimentaires fermentent sans air et produisent du biogaz.', 'Des déchets qui fermentent produisent du gaz.', {}],
        ['L’épuration', 'Le biogaz est épuré pour obtenir du méthane de même qualité que le gaz naturel.', 'Ce gaz est nettoyé pour devenir comme le gaz de ville.', { m: { on: 1 } }],
        ['L’injection', 'Il est injecté dans le réseau : les chaudières existantes l’utilisent sans réglage.', 'Il passe dans le même réseau, sans rien changer chez vous.', {}],
      ],
    },
    {
      id: 'gaz-conduite-encastree', t: 'Les conduites gaz', m: 'conduite gaz cuivre acier multicouche fourreau traversée mur',
      el: {
        m: ['mur', 400, 230, { w: 60, h: 300, k: 'brique' }],
        t: ['tu', [100, 230, 700, 230], { c: 'gz', v: 1 }],
        f: ['boite', 400, 230, { w: 80, h: 24 }],
        x: ['txt', 400, 120, { t: 'Fourreau', s: 13 }],
      },
      e: [
        ['Les matériaux', 'Cuivre, acier ou multicouche certifié gaz, assemblés selon des méthodes agréées.', 'Les tuyaux de gaz sont en matériaux spéciaux.', {}],
        ['Traverser un mur', 'Dans une traversée, la conduite passe dans un fourreau pour la protéger.', 'Pour traverser un mur, le tuyau passe dans une gaine.', { $r: [['f', 'Fourreau']] }],
        ['Rester accessible', 'Éviter les raccords inaccessibles ; repérer les conduites cachées.', 'Les raccords doivent rester accessibles.', {}],
      ],
    },
    {
      id: 'gaz-coupure-securite-sismique', t: 'Les coupures automatiques', m: 'coupure automatique gaz électrovanne détecteur asservissement chaufferie',
      el: {
        d: ['detect', 200, 140, { on: 1, k: 'gaz' }],
        a: ['auto', 400, 140, { on: 1, t: 'Centrale' }],
        v: ['v2', 600, 300, { n: 1 }],
        t: ['tu', [100, 300, 700, 300], { c: 'gz', v: 1 }],
        f: ['fi', [430, 160, 600, 160, 600, 270], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Détecter', 'Un détecteur de gaz mesure la concentration dans le local.', 'Un détecteur surveille l’air.', {}],
        ['Commander', 'Au seuil d’alarme, la centrale coupe l’électrovanne gaz (fermée par manque de courant).', 'En cas d’alerte, la vanne coupe le gaz.', { d: { a: 1 }, f: { v: 0 }, v: { n: 0 }, t: { v: 0 } }],
        ['Réarmer', 'Le réarmement est manuel, après élimination de la cause.', 'Il faut réarmer à la main une fois le problème réglé.', {}],
      ],
    },
  ],
};
