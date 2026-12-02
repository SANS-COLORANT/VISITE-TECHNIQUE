// Rubrique : qualité et traitement de l'eau.
export default {
  id: 'eau',
  titre: 'Qualité et traitement de l’eau',
  icone: 'water',
  resume: 'Calcaire, corrosion, boues, adoucissement, inhibiteurs, pH et filtration.',
  fiches: [
    {
      id: 'durete-th', t: 'La dureté de l’eau (TH)', m: 'dureté th degré français calcaire calcium magnésium',
      el: {
        v: ['robi', 200, 120, { on: 1, s: 1.6 }],
        g: ['goutte', 200, 200, { on: 1, n: 3, h: 90 }],
        bo: ['cuve', 200, 360, { n: 0.5, c: 'ef', s: 0.8 }],
        pa: ['part', 200, 370, { w: 90, h: 40, n: 0.6, c: '#B9AE98' }],
        j: ['jauge', 520, 160, { w: 260, n: 0.6, t: 'TH 30 °f : eau dure' }],
        b: ['boite', 520, 300, { w: 300, h: 70, t: '0-15 °f douce\n15-30 °f moyenne\n> 30 °f dure' }],
      },
      e: [
        ['Ce qu’est le TH', 'Le titre hydrotimétrique mesure la teneur en calcium et magnésium. 1 °f correspond à 10 mg/L de carbonate de calcium.', 'Le TH indique combien de calcaire contient l’eau.', {}],
        ['Ce que cela change', 'Une eau dure entartre ballons, échangeurs et résistances, surtout au-dessus de 60 °C.', 'Une eau dure laisse du calcaire dans les appareils.', { $r: [['pa', 'Calcaire']] }],
        ['Mesurer', 'Mesure rapide par bandelette ou kit goutte à goutte, à comparer aux préconisations du fabricant des appareils.', 'Le technicien mesure le TH avec un petit kit.', { j: { n: 0.2, t: 'TH 10 °f : eau douce' } }],
      ],
    },
    {
      id: 'entartrage', t: 'Comment se forme le tartre', m: 'tartre calcaire précipitation chaleur échangeur rendement',
      el: {
        e: ['ech', 400, 230, { on: 1 }],
        t: ['tu', [80, 230, 360, 230], { c: 'ef', v: 1 }],
        t2: ['tu', [440, 230, 720, 230], { c: 'ecs', v: 1 }],
        pa: ['part', 400, 230, { w: 70, h: 110, n: 0.1, c: '#E8E2D5' }],
        th: ['thermo', 620, 120, { n: 60 }],
      },
      e: [
        ['La chaleur précipite le calcaire', 'En chauffant, le bicarbonate de calcium dissous se transforme en carbonate de calcium insoluble qui se dépose sur les parois chaudes.', 'En chauffant, le calcaire se dépose sur les parties chaudes.', { pa: { on: 1 } }],
        ['Un isolant', 'Le tartre conduit mal la chaleur : 1 mm de tartre peut augmenter la consommation de plusieurs pourcents et faire surchauffer la paroi.', 'Le calcaire empêche la chaleur de passer : l’appareil consomme plus.', { pa: { n: 0.7 }, e: { a: 1 }, th: { n: 45 } }],
        ['Limiter', 'Ne pas stocker trop chaud sans raison, traiter l’eau si elle est dure, détartrer périodiquement.', 'On traite l’eau et on détartre régulièrement.', { pa: { n: 0.1 }, e: { a: 0 }, th: { n: 60 } }],
      ],
    },
    {
      id: 'adoucisseur', t: 'L’adoucisseur', m: 'adoucisseur résine échange ions sodium sel régénération',
      el: {
        a: ['adouc', 330, 240, { n: 0.6, on: 1, s: 1.3 }],
        e: ['tu', [80, 160, 290, 160], { c: 'ef', v: 1 }],
        s: ['tu', [370, 160, 720, 160], { c: 'ef', v: 1 }],
        j: ['jauge', 600, 300, { w: 200, n: 0.25, t: 'TH sortie 12 °f' }],
        cu: ['cuve', 500, 380, { n: 0.6, c: 'gl', s: 0.6 }],
      },
      e: [
        ['L’échange d’ions', 'L’eau traverse une résine qui retient le calcium et le magnésium et relâche du sodium.', 'Une résine retient le calcaire de l’eau.', {}],
        ['La régénération', 'Saturée, la résine est rincée à l’eau salée (saumure) : le sodium remplace le calcium, qui part à l’égout.', 'Régulièrement, le sel nettoie la résine.', { a: { n: 0.2 }, cu: { n: 0.4 } }],
        ['Bien régler', 'Régler la vanne de mitigeage pour garder un TH résiduel de 8 à 15 °f : une eau trop douce devient agressive pour les métaux.', 'On garde un peu de calcaire pour protéger les tuyaux.', { a: { n: 0.6 } }],
      ],
    },
    {
      id: 'corrosion-reseau', t: 'La corrosion d’un réseau de chauffage', m: 'corrosion oxygène magnétite acier rouille boues noires',
      el: {
        t: ['tu', [80, 220, 720, 220], { c: 'ch', v: 1, w: 18 }],
        o: ['bulles', 300, 220, { on: 1, w: 80, h: 16, c: '#9BD0F0' }],
        pa: ['part', 520, 220, { on: 0, w: 120, h: 16, n: 0.7, c: '#2E2620' }],
        r: ['rad', 400, 360, { n: 0.6 }],
      },
      e: [
        ['L’oxygène entre', 'Appoints d’eau fréquents, matériaux perméables, vase dégonflé : de l’oxygène entre en continu dans le circuit.', 'De l’air entre dans le circuit quand on rajoute de l’eau souvent.', {}],
        ['L’acier s’oxyde', 'L’oxygène attaque l’acier : formation de magnétite (boues noires) et de rouille, perforation des radiateurs.', 'Cet air fait rouiller l’intérieur des tuyaux et des radiateurs.', { pa: { on: 1 }, r: { n: 0.3 } }],
        ['Stopper l’entrée d’air', 'Trouver la cause des appoints, tenir la pression, poser un compteur d’appoint, traiter l’eau avec un inhibiteur.', 'On arrête les entrées d’air et on protège l’eau.', { o: { on: 0 } }],
      ],
    },
    {
      id: 'inhibiteur', t: 'L’inhibiteur de corrosion', m: 'inhibiteur filmogène traitement eau chauffage dosage',
      el: {
        t: ['tu', [80, 220, 720, 220], { c: 'ch', v: 1, w: 18 }],
        i: ['cuve', 160, 360, { n: 0.7, c: 'gl', s: 0.6 }],
        in: ['tu', [160, 340, 160, 232], { c: 'gl', v: 0 }],
        j: ['jauge', 560, 360, { w: 220, n: 0.2, t: 'Concentration' }],
      },
      e: [
        ['Un film protecteur', 'L’inhibiteur forme un film à la surface des métaux et limite la corrosion et l’entartrage.', 'Un produit crée une fine couche qui protège les métaux.', {}],
        ['Doser', 'Injecter au point haut ou par pot d’introduction selon le volume d’eau du circuit, puis faire circuler.', 'On ajoute la bonne quantité selon le volume d’eau.', { in: { v: 1 }, j: { n: 0.8 } }],
        ['Contrôler', 'Vérifier chaque année la concentration avec un kit et compléter après tout appoint important.', 'On vérifie chaque année qu’il y en a assez.', { in: { v: 0 } }],
      ],
    },
    {
      id: 'ph-eau', t: 'Le pH de l’eau de chauffage', m: 'ph acide basique aluminium 8,2 corrosion',
      el: {
        c: ['cadran', 400, 210, { n: 0.55, t: 'pH 8,5' }],
        al: ['ech', 200, 360, { on: 1 }],
        ac: ['rad', 600, 360, { n: 0.7 }],
      },
      e: [
        ['L’échelle', 'Le pH va de 0 (acide) à 14 (basique). 7 est neutre.', 'Le pH dit si l’eau est acide ou non.', {}],
        ['La bonne plage', 'Pour un réseau acier, un pH entre 8,2 et 10 limite la corrosion.', 'Pour l’acier, l’eau doit être légèrement basique.', { $r: [['ac', 'Acier : 8,2 à 10']] }],
        ['Attention à l’aluminium', 'L’aluminium des échangeurs de chaudière se corrode si le pH dépasse 8,5 à 9 : respecter la plage du fabricant.', 'L’aluminium n’aime pas une eau trop basique.', { c: { n: 0.7, t: 'pH 9,8' }, al: { a: 1 }, $r: [['al', 'Aluminium : < 8,5']] }],
      ],
    },
    {
      id: 'filtre-magnetique', t: 'Le filtre magnétique', m: 'filtre magnétique magnétite aimant pot boues',
      el: {
        p: ['pot', 400, 260, { n: 0.2, k: 'mag', s: 1.4 }],
        t: ['tu', [80, 200, 360, 200], { c: 'ti', v: 1 }],
        t2: ['tu', [440, 200, 720, 200], { c: 'ti', v: 1 }],
        pa: ['part', 220, 200, { on: 1, w: 120, h: 14, n: 0.5, c: '#2E2620' }],
        ai: ['aimant', 560, 330, { on: 1 }],
      },
      e: [
        ['Capter la magnétite', 'Un aimant au centre du pot attire les fines particules de magnétite que la décantation seule ne retient pas.', 'Un aimant attrape les petites particules de rouille.', {}],
        ['Le pot se charge', 'Les boues se collent autour du doigt magnétique.', 'Les boues s’accumulent autour de l’aimant.', { p: { n: 0.7 }, pa: { on: 0 } }],
        ['Vidanger', 'Retirer l’aimant et ouvrir la vidange : les boues tombent et sont évacuées. Fréquence selon l’encrassement constaté.', 'On retire l’aimant et on vide les boues.', { p: { n: 0.1 } }],
      ],
    },
    {
      id: 'eau-remplissage', t: 'L’eau de remplissage', m: 'eau remplissage déminéralisée adoucie volume chauffage première mise en eau',
      el: {
        r: ['robi', 160, 140, { on: 1 }],
        f: ['filt', 300, 200, { n: 0.2 }],
        t: ['tu', [160, 200, 270, 200], { c: 'ef', v: 1 }],
        t2: ['tu', [330, 200, 720, 200], { c: 'ef', v: 1 }],
        cp: ['cpt', 520, 120, { t: '0412 L' }],
        j: ['jauge', 520, 330, { w: 220, n: 0.2, t: 'TH remplissage' }],
      },
      e: [
        ['Pourquoi c’est important', 'Tout le calcaire de l’eau de remplissage finit déposé dans la chaudière : sur un grand volume, cela fait des kilos.', 'Le calcaire de l’eau de remplissage finit dans la chaudière.', {}],
        ['Traiter avant de remplir', 'Selon le volume et la puissance, remplir avec une eau adoucie ou déminéralisée, comme le demande le fabricant.', 'On remplit avec une eau traitée.', { f: { n: 0.6 } }],
        ['Compter les appoints', 'Un compteur sur le remplissage permet de détecter les fuites et de suivre les volumes ajoutés.', 'Un compteur surveille l’eau ajoutée.', { $r: [['cp', 'Appoints suivis']] }],
      ],
    },
    {
      id: 'filtre-tamis', t: 'Le filtre à tamis', m: 'filtre tamis y particules sable eau froide entrée',
      el: {
        f: ['filt', 400, 230, { n: 0.1, s: 1.6 }],
        t: ['tu', [80, 230, 360, 230], { c: 'ef', v: 1 }],
        t2: ['tu', [440, 230, 720, 230], { c: 'ef', v: 1 }],
        pa: ['part', 240, 230, { on: 1, w: 110, h: 12, n: 0.4, c: '#A0846A' }],
        m: ['mano', 560, 130, { n: 3, mx: 6 }],
      },
      e: [
        ['Arrêter les particules', 'Le tamis retient sables et particules en amont des appareils sensibles : compteurs, réducteurs, mitigeurs.', 'Une grille fine arrête le sable et les impuretés.', {}],
        ['Il s’encrasse', 'Tamis chargé : la pression en aval chute et le débit baisse.', 'Quand il est plein, la pression baisse.', { f: { n: 0.8 }, m: { n: 1.4 }, t2: { v: 0.4 } }],
        ['Nettoyer', 'Rincer par la purge (filtres autonettoyants) ou démonter le tamis selon le modèle.', 'On le nettoie et le débit revient.', { f: { n: 0.1 }, m: { n: 3 }, t2: { v: 1 } }],
      ],
    },
    {
      id: 'conductivite', t: 'La conductivité de l’eau', m: 'conductivité minéralisation µs/cm sels dissous',
      el: {
        m: ['multi', 600, 200, { t: '450 µS/cm' }],
        g: ['goutte', 300, 220, { on: 1, n: 1, h: 10 }],
        b: ['batte', 300, 120, { n: 0.8 }],
        f1: ['fi', [280, 140, 280, 200], { c: 'dcp', v: 1 }],
        f2: ['fi', [320, 140, 320, 200], { c: 'dcm', v: 1 }],
      },
      e: [
        ['Mesurer les sels dissous', 'Plus l’eau contient de sels dissous, mieux elle conduit le courant. La conductivité donne une image de la minéralisation.', 'La conductivité indique combien de sels sont dissous dans l’eau.', {}],
        ['Pourquoi la suivre', 'Une conductivité élevée accélère la corrosion galvanique. Certaines chaudières imposent une eau peu minéralisée.', 'Une eau très chargée favorise la corrosion.', { m: { t: '1200 µS/cm' } }],
        ['Eau déminéralisée', 'Une eau déminéralisée a une conductivité très faible : elle limite le tartre et la corrosion galvanique.', 'Une eau traitée conduit peu et protège l’installation.', { m: { t: '30 µS/cm' }, f1: { v: 0.2 }, f2: { v: 0.2 } }],
      ],
    },
    {
      id: 'corrosion-galvanique', t: 'La corrosion galvanique', m: 'galvanique couple cuivre acier zinc raccord diélectrique',
      el: {
        c: ['tu', [80, 220, 400, 220], { c: 'ch', w: 20 }],
        a: ['tu', [400, 220, 720, 220], { c: 'fi', w: 20 }],
        e: ['eclair', 400, 160, { on: 1 }],
        x: ['boite', 400, 340, { w: 220, h: 40, t: 'Raccord diélectrique', hid: 1 }],
      },
      e: [
        ['Deux métaux', 'Cuivre et acier en contact dans l’eau forment une pile : le métal le moins noble (acier, zinc) se dissout.', 'Deux métaux différents en contact font une petite pile.', { $r: [['a', 'L’acier s’use']] }],
        ['Les dégâts', 'Corrosion accélérée près de la jonction, fuites, particules dans le circuit.', 'Le tuyau en acier rouille près du raccord.', {}],
        ['Prévenir', 'Raccord diélectrique, respect du sens d’écoulement (cuivre en aval de l’acier galvanisé), eau traitée.', 'On isole les deux métaux avec un raccord spécial.', { e: { on: 0 }, x: { hid: 0 } }],
      ],
    },
    {
      id: 'analyse-eau-chauffage', t: 'Analyser l’eau d’un circuit', m: 'analyse eau prélèvement couleur fer cuivre turbidité',
      el: {
        r: ['robi', 160, 160, { on: 1 }],
        g: ['goutte', 160, 230, { on: 1, n: 2, h: 40, c: '#3B332C' }],
        bo: ['boite', 160, 360, { w: 80, h: 70, t: 'Flacon', c: '#3B332C' }],
        m: ['multi', 460, 200, { t: 'Fe 2,4 mg/L' }],
        x: ['boite', 620, 330, { w: 200, h: 60, t: 'pH, TH, fer,\ncuivre, inhibiteur' }],
      },
      e: [
        ['Prélever', 'Prélèvement au robinet de vidange après avoir laissé couler un peu, flacon propre et identifié.', 'On prélève un peu d’eau du circuit.', {}],
        ['Observer', 'Une eau noire indique de la magnétite, rouge de la rouille, trouble des boues ou bactéries.', 'La couleur de l’eau donne déjà des indices.', { $r: [['bo', 'Eau noire : magnétite']] }],
        ['Mesurer', 'pH, dureté, conductivité, fer, cuivre, aluminium, concentration d’inhibiteur : on décide ensuite d’un désembouage ou d’un traitement.', 'Les mesures disent s’il faut nettoyer ou traiter le circuit.', {}],
      ],
    },
    {
      id: 'polyphosphates', t: 'Le traitement par polyphosphates', m: 'polyphosphates doseur calcaire eau froide filmogène sanitaire',
      el: {
        d: ['filt', 400, 220, { n: 0.6, s: 1.4 }],
        t: ['tu', [80, 220, 365, 220], { c: 'ef', v: 1 }],
        t2: ['tu', [435, 220, 720, 220], { c: 'ef', v: 1 }],
        b: ['bal', 640, 330, { n: 0.8, s: 0.7 }],
      },
      e: [
        ['Le principe', 'Un doseur libère des polyphosphates qui gardent le calcaire en suspension et forment un film protecteur.', 'Un produit empêche le calcaire de se coller.', {}],
        ['Les limites', 'Efficace jusqu’à environ 60 °C. Au-delà, les polyphosphates se dégradent.', 'Il fonctionne mieux si l’eau n’est pas trop chaude.', {}],
        ['Recharger', 'Remplacer la recharge selon la consommation d’eau, utiliser un produit agréé pour l’eau potable.', 'On change la recharge régulièrement.', { d: { n: 0.1, a: 1 } }],
      ],
    },
    {
      id: 'boues-plancher', t: 'L’embouage d’un plancher chauffant', m: 'plancher chauffant embouage tubes pe oxygène bactéries',
      el: {
        pl: ['pl', 400, 320, { w: 560, n: 0.4 }],
        c: ['coll', 400, 160, { n: 6, c: 'ch' }],
        pa: ['part', 400, 320, { on: 1, w: 500, h: 20, n: 0.5, c: '#3B332C' }],
        p: ['perso', 600, 230, { n: 0.2 }],
      },
      e: [
        ['Les tubes perméables', 'Les anciens tubes synthétiques sans barrière anti-oxygène laissent entrer l’oxygène : corrosion des parties métalliques et boues.', 'Les vieux tubes laissent passer l’air, ce qui crée des boues.', {}],
        ['Les conséquences', 'Les boues bouchent les boucles : zones froides au sol, débit qui chute, circulateur qui force.', 'Certaines zones du sol restent froides.', { pl: { n: 0.15 } }],
        ['Les solutions', 'Désembouage boucle par boucle, échangeur de séparation entre chaudière et plancher, inhibiteur adapté.', 'On nettoie chaque boucle et on sépare le plancher de la chaudière.', { pa: { on: 0 }, pl: { n: 0.7 }, p: { n: 0.5 } }],
      ],
    },
    {
      id: 'microorganismes', t: 'Les bactéries dans le chauffage', m: 'bactéries biofilm basse température plancher biocide',
      el: {
        t: ['tu', [80, 220, 720, 220], { c: 'ti', v: 0.5, w: 22 }],
        pa: ['part', 400, 220, { on: 1, w: 600, h: 16, n: 0.4, c: '#4FAE6A' }],
        th: ['thermo', 400, 360, { n: 30 }],
      },
      e: [
        ['Eau tiède et stagnante', 'Les circuits basse température favorisent les bactéries qui forment un biofilm sur les parois.', 'Dans l’eau tiède, des bactéries peuvent se développer.', {}],
        ['Les signes', 'Boue gluante, odeur à la purge, débit qui baisse, corrosion bactérienne.', 'Une boue gluante et une odeur sont des signes.', { pa: { n: 0.8 }, t: { v: 0.2 } }],
        ['Traiter', 'Nettoyage puis biocide compatible avec les matériaux, suivi par analyse. Éviter l’eau stagnante dans les circuits.', 'On nettoie puis on traite l’eau avec un produit adapté.', { pa: { on: 0 }, t: { v: 0.7 } }],
      ],
    },
    {
      id: 'osmose', t: 'L’osmose inverse', m: 'osmose inverse membrane déminéralisation eau pure rejet',
      el: {
        m: ['filt', 400, 220, { n: 0.3, s: 2 }],
        e: ['tu', [80, 220, 355, 220], { c: 'ef', v: 1 }],
        s: ['tu', [445, 200, 720, 200], { c: 'ef', v: 0.5 }],
        r: ['tu', [445, 250, 600, 250, 600, 380], { c: 'bo', v: 1 }],
        p: ['pomp', 220, 220, { on: 1 }],
      },
      e: [
        ['Une membrane très fine', 'L’eau est poussée sous pression à travers une membrane qui ne laisse passer presque que les molécules d’eau.', 'L’eau passe à travers un filtre ultra fin qui retient presque tout.', {}],
        ['Deux sorties', 'Une eau très peu minéralisée (perméat) et un concentré chargé de sels envoyé à l’égout.', 'D’un côté une eau très pure, de l’autre l’eau chargée qui part à l’égout.', { $r: [['s', 'Eau osmosée'], ['r', 'Rejet']] }],
        ['Usage en chauffage', 'Sert à produire l’eau de remplissage déminéralisée des installations exigeantes.', 'Elle sert à remplir les installations qui demandent une eau très pure.', {}],
      ],
    },
  ],
};
