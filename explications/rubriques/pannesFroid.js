// Rubrique : diagnostic des pannes de froid et de pompe à chaleur.
export default {
  id: 'pannesFroid',
  titre: 'Pannes froid et PAC',
  icone: 'fan',
  resume: 'Manque de fluide, haute pression, givrage, compresseur, détendeur : symptômes et causes.',
  fiches: [
    {
      id: 'panne-manque-fluide', t: 'Le manque de fluide', m: 'manque fluide frigorigène surchauffe élevée basse pression faible fuite',
      el: {
        a: ['mano', 260, 140, { n: 3, mx: 20, t: 'BP bar' }],
        b: ['mano', 540, 140, { n: 14, mx: 40, t: 'HP bar' }],
        e: ['evap', 260, 330, { on: 1, n: 0.3 }],
        x: ['boite', 540, 330, { w: 200, h: 40, t: 'Surchauffe élevée' }],
      },
      e: [
        ['Les symptômes', 'Basse pression faible, surchauffe élevée, puissance en baisse.', 'La machine produit moins et peine.', { a: { a: 1 } }],
        ['La cause', 'Une fuite : le fluide ne disparaît pas tout seul.', 'Il y a une fuite quelque part.', {}],
        ['Le traitement', 'Trouver et réparer la fuite, tirer au vide, recharger à la pesée.', 'On répare la fuite puis on recharge.', { a: { n: 7, a: 0 }, x: { t: 'Surchauffe normale' } }],
      ],
    },
    {
      id: 'panne-haute-pression', t: 'Coupure haute pression', m: 'haute pression coupure pressostat condenseur encrassé ventilateur débit eau',
      el: {
        c: ['cond', 300, 200, { on: 1 }],
        v: ['vent', 300, 90, { on: 0 }],
        m: ['mano', 560, 200, { n: 38, mx: 45, t: 'HP bar' }],
        a: ['auto', 560, 360, { on: 1, a: 1, t: 'Défaut HP' }],
      },
      e: [
        ['La chaleur ne s’évacue plus', 'Le condenseur n’évacue plus la chaleur : la pression monte jusqu’à la coupure.', 'La chaleur n’est plus évacuée et la machine se coupe.', { m: { a: 1 } }],
        ['Les causes', 'Ventilateur en panne, batterie encrassée, débit d’eau trop faible côté chauffage.', 'Ventilateur en panne, batterie sale ou eau qui circule mal.', {}],
        ['Vérifier', 'Ventilateur, propreté, débit d’eau, filtres, vannes.', 'On vérifie le ventilateur, la propreté et le débit d’eau.', { v: { on: 1 }, m: { n: 26, a: 0 }, a: { a: 0, t: 'OK' } }],
      ],
    },
    {
      id: 'panne-basse-pression-gel', t: 'Coupure basse pression', m: 'basse pression coupure gel évaporateur débit air filtre',
      el: {
        e: ['evap', 300, 230, { on: 1, n: 0.2 }],
        p: ['part', 300, 180, { on: 1, w: 120, h: 30, n: 0.7, c: '#DCEBF5' }],
        m: ['mano', 560, 160, { n: 1, mx: 20, t: 'BP bar' }],
        f: ['filt', 120, 230, { n: 0.9 }],
      },
      e: [
        ['Pas assez de chaleur captée', 'L’évaporateur ne reçoit pas assez de chaleur : la pression chute.', 'La machine ne capte pas assez de chaleur.', { m: { a: 1 } }],
        ['Les causes', 'Filtre colmaté, ventilateur intérieur faible, givre, manque de fluide.', 'Filtre sale, givre ou manque de fluide.', { f: { a: 1 } }],
        ['Remède', 'Nettoyer, dégivrer, vérifier la charge.', 'On nettoie et on vérifie la charge.', { f: { a: 0, n: 0.1 }, p: { on: 0 }, m: { n: 6, a: 0 } }],
      ],
    },
    {
      id: 'panne-compresseur-ne-demarre-pas', t: 'Le compresseur ne démarre pas', m: 'compresseur ne démarre pas protection thermique bobinage condensateur carte',
      el: {
        c: ['comp', 300, 230, { on: 0, s: 1.3 }],
        m: ['multi', 560, 140, { t: '0 V' }],
        h: ['horl', 560, 320, { on: 1 }],
      },
      e: [
        ['La commande', 'La carte demande-t-elle le démarrage ? Temporisation anti-court-cycle en cours ?', 'On vérifie d’abord que la machine lui demande de démarrer.', {}],
        ['L’alimentation', 'Tension aux bornes, protection thermique interne ouverte (compresseur chaud).', 'On vérifie le courant et s’il n’est pas trop chaud.', { m: { t: '230 V' } }],
        ['Le moteur', 'Résistances de bobinage, isolement à la masse.', 'On mesure ses bobinages.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'panne-detendeur', t: 'Le détendeur défaillant', m: 'détendeur bloqué électronique bulbe surchauffe instable',
      el: {
        d: ['det', 400, 230, { n: 0.5, s: 1.5 }],
        a: ['fl', [100, 230, 340, 230], { c: 'hpl', v: 1 }],
        b: ['fl', [460, 230, 700, 230], { c: 'bpl', v: 1 }],
        x: ['boite', 400, 360, { w: 220, h: 40, t: 'Surchauffe instable' }],
      },
      e: [
        ['Trop fermé', 'Surchauffe élevée, BP basse, comme un manque de fluide mais charge correcte.', 'Trop fermé, il imite un manque de gaz.', { d: { n: 0.1 } }],
        ['Trop ouvert', 'Surchauffe nulle : risque de retour liquide au compresseur.', 'Trop ouvert, du liquide revient au compresseur.', { d: { n: 0.9, a: 1 } }],
        ['Vérifier', 'Sondes, bulbe, moteur pas à pas, filtre déshydrateur en amont.', 'On contrôle ses sondes et son moteur.', { d: { n: 0.5, a: 0 } }],
      ],
    },
    {
      id: 'panne-filtre-deshydrateur', t: 'Le filtre déshydrateur bouché', m: 'filtre déshydrateur bouché différence température givre ligne liquide',
      el: {
        f: ['filt', 400, 230, { n: 0.8 }],
        a: ['fl', [100, 230, 350, 230], { c: 'hpl', v: 1 }],
        b: ['fl', [450, 230, 700, 230], { c: 'hpl', v: 0.4 }],
        t1: ['sond', 300, 140, { n: 35 }],
        t2: ['sond', 500, 140, { n: 28 }],
      },
      e: [
        ['Son rôle', 'Il retient humidité et impuretés de la ligne liquide.', 'Il retient l’humidité et les impuretés.', {}],
        ['Bouché', 'Une chute de température à travers le filtre trahit une restriction.', 'Une différence de température montre qu’il est bouché.', { $r: [['t2', 'Plus froid']] }],
        ['Remplacer', 'À chaque ouverture du circuit, on le remplace.', 'On le remplace à chaque intervention sur le circuit.', { f: { n: 0.1 }, b: { v: 1 }, t2: { n: 34 } }],
      ],
    },
    {
      id: 'panne-pac-ne-chauffe-pas-assez', t: 'La PAC ne chauffe pas assez', m: 'pac chauffe pas assez puissance froid loi eau appoint dimensionnement',
      el: {
        u: ['ue', 200, 230, { on: 1, n: 1 }],
        th: ['thermo', 420, 130, { n: -10 }],
        r: ['rad', 620, 230, { n: 0.4 }],
        a: ['jauge', 420, 360, { w: 200, n: 0.5, t: 'Appoint ?' }],
      },
      e: [
        ['Par grand froid', 'La puissance d’une PAC air baisse quand il fait froid ; l’appoint doit prendre le relais.', 'Par grand froid, la PAC a besoin d’un appoint.', {}],
        ['Vérifier l’appoint', 'Appoint autorisé, câblé, réglé au bon seuil ?', 'On vérifie que l’appoint fonctionne.', { a: { n: 0.9 } }],
        ['Vérifier les réglages', 'Loi d’eau trop basse, émetteurs insuffisants, débit d’eau faible.', 'On vérifie aussi la courbe de chauffe et les radiateurs.', { r: { n: 0.9 } }],
      ],
    },
    {
      id: 'panne-givrage-permanent', t: 'L’unité extérieure reste gelée', m: 'givrage permanent dégivrage défaillant sonde vanne 4 voies',
      el: {
        u: ['ue', 400, 230, { on: 1, n: 1, s: 1.3 }],
        p: ['part', 400, 230, { on: 1, w: 160, h: 120, n: 0.8, c: '#DCEBF5' }],
        v: ['v4', 640, 230, { n: 0 }],
      },
      e: [
        ['Normal par intermittence', 'Le givre se forme et est éliminé régulièrement par les dégivrages.', 'Un peu de givre est normal.', {}],
        ['Anormal en bloc', 'Bloc de glace persistant : dégivrage inefficace.', 'Un bloc de glace permanent n’est pas normal.', { p: { a: 1 } }],
        ['Les causes', 'Sonde de dégivrage, vanne 4 voies, évacuation des eaux gelée, manque de fluide.', 'Une sonde, une vanne ou l’évacuation peuvent être en cause.', { v: { a: 1 } }],
      ],
    },
    {
      id: 'panne-debit-eau-pac', t: 'Défaut de débit d’eau', m: 'défaut débit eau pac débitmètre filtre air circulateur',
      el: {
        u: ['ue', 200, 230, { on: 0, n: 0 }],
        f: ['filt', 400, 300, { n: 0.8 }],
        d: ['debm', 560, 300, { on: 1, t: '0,4 m³/h' }],
        t: ['tu', [260, 300, 700, 300], { c: 'ch', v: 0.3 }],
      },
      e: [
        ['La PAC se protège', 'Sans débit suffisant, l’échangeur risque le gel ou la surchauffe : arrêt.', 'Sans assez d’eau, la PAC s’arrête pour se protéger.', {}],
        ['Les causes', 'Filtre colmaté, air, circulateur faible, vannes fermées.', 'Filtre sale, air ou pompe faible.', { f: { a: 1 } }],
        ['Remède', 'Nettoyer le filtre, purger, vérifier le circulateur.', 'On nettoie, on purge et on vérifie la pompe.', { f: { a: 0, n: 0.1 }, t: { v: 1 }, d: { t: '1,2 m³/h' }, u: { on: 1, n: 1 } }],
      ],
    },
    {
      id: 'panne-huile-compresseur', t: 'L’huile du compresseur', m: 'huile compresseur retour huile vitesse gaz piège',
      el: {
        c: ['comp', 300, 280, { on: 1 }],
        g: ['goutte', 300, 340, { on: 1 }],
        a: ['fl', [340, 230, 700, 230], { c: 'bpg', v: 1 }],
      },
      e: [
        ['L’huile voyage', 'Une partie de l’huile circule avec le fluide dans le circuit.', 'L’huile du compresseur circule avec le gaz.', {}],
        ['Elle doit revenir', 'Vitesse du gaz suffisante et pièges sur les remontées.', 'Elle doit pouvoir revenir au compresseur.', {}],
        ['Sinon', 'Manque d’huile : usure et casse du compresseur.', 'Sans huile, le compresseur casse.', { c: { a: 1 }, g: { on: 0 } }],
      ],
    },
    {
      id: 'panne-clim-ne-refroidit-pas', t: 'La clim ne refroidit pas', m: 'clim ne refroidit pas filtre mode télécommande fluide unité extérieure',
      el: {
        u: ['ui', 400, 110, { on: 1, c: 'fr' }],
        f: ['filt', 400, 200, { n: 0.9 }],
        e: ['ue', 640, 330, { on: 0, n: 0 }],
        th: ['thermo', 160, 300, { n: 29 }],
      },
      e: [
        ['Le simple d’abord', 'Mode, consigne, piles de la télécommande.', 'On vérifie d’abord le mode et la consigne.', {}],
        ['Les filtres', 'Filtres colmatés : débit d’air faible.', 'Des filtres sales réduisent le froid.', { f: { a: 1 } }],
        ['L’unité extérieure', 'Tourne-t-elle ? Ventilateur, compresseur, alimentation.', 'On vérifie que l’unité dehors tourne.', { f: { a: 0, n: 0.1 }, e: { on: 1, n: 1 }, th: { n: 25 } }],
      ],
    },
    {
      id: 'panne-communication-ue-ui', t: 'Défaut de communication', m: 'défaut communication unité intérieure extérieure câble bus',
      el: {
        i: ['ui', 200, 140, { on: 0, c: 'fr' }],
        e: ['ue', 600, 300, { on: 0, n: 0 }],
        f: ['fi', [240, 140, 600, 140, 600, 260], { c: 'bus', v: 0 }],
        a: ['ecran', 200, 300, { t: 'E6' }],
      },
      e: [
        ['Les unités ne se parlent plus', 'Code défaut de communication : l’installation s’arrête.', 'Les deux unités ne communiquent plus.', { a: { a: 1 } }],
        ['Les causes', 'Câble abîmé, borne desserrée, inversion de fils, carte en défaut.', 'Un câble ou une connexion est en cause.', { f: { a: 1 } }],
        ['Vérifier', 'Câblage, serrages, tension de communication selon la notice.', 'On vérifie les câbles et les connexions.', { f: { a: 0, v: 1 }, a: { a: 0, t: 'OK' }, i: { on: 1 }, e: { on: 1, n: 1 } }],
      ],
    },
    {
      id: 'panne-incondensables', t: 'Des incondensables dans le circuit', m: 'incondensables air circuit haute pression vide mal fait',
      el: {
        c: ['cond', 400, 200, { on: 1 }],
        b: ['bulles', 400, 160, { on: 1, w: 80, h: 30 }],
        m: ['mano', 620, 200, { n: 32, mx: 45, t: 'HP bar' }],
      },
      e: [
        ['L’origine', 'De l’air entré dans le circuit (vide mal fait) occupe le condenseur.', 'De l’air est resté dans le circuit.', {}],
        ['Le symptôme', 'Haute pression anormalement élevée à charge correcte.', 'La pression haute est trop forte.', { m: { a: 1 } }],
        ['Remède', 'Récupérer le fluide, tirer un vide correct, recharger.', 'On vide, on refait le vide et on recharge.', { b: { on: 0 }, m: { n: 24, a: 0 } }],
      ],
    },
    {
      id: 'panne-surcharge-fluide', t: 'Trop de fluide', m: 'surcharge fluide sous-refroidissement élevé haute pression',
      el: {
        a: ['mano', 260, 160, { n: 9, mx: 20, t: 'BP bar' }],
        b: ['mano', 540, 160, { n: 33, mx: 45, t: 'HP bar' }],
        x: ['boite', 400, 340, { w: 240, h: 40, t: 'Sous-refroid. élevé' }],
      },
      e: [
        ['Les symptômes', 'Haute pression et sous-refroidissement élevés.', 'Les pressions sont trop fortes.', { b: { a: 1 } }],
        ['L’origine', 'Charge « au jugé » sans pesée.', 'La machine a été trop chargée.', {}],
        ['Remède', 'Récupérer le fluide et recharger à la pesée selon la plaque.', 'On recharge à la bonne quantité, pesée.', { b: { n: 26, a: 0 }, x: { t: 'Sous-refroid. normal' } }],
      ],
    },
    {
      id: 'panne-bruit-compresseur', t: 'Compresseur bruyant', m: 'bruit compresseur retour liquide claquement vibration',
      el: {
        c: ['comp', 400, 230, { on: 1, s: 1.4 }],
        o: ['onda', 400, 110, { w: 140 }],
        g: ['goutte', 260, 230, { on: 1 }],
      },
      e: [
        ['Claquements', 'Retour de liquide : coups dans le compresseur, très destructeur.', 'Des claquements signalent du liquide dans le compresseur.', { $r: [['g', 'Liquide']] }],
        ['Vibrations', 'Plots ou fixations fatigués.', 'Les fixations peuvent être usées.', { g: { on: 0 } }],
        ['Usure', 'Bruit métallique continu : usure mécanique interne.', 'Un bruit continu indique une usure.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'panne-condensats-pac-gel', t: 'Les condensats de PAC gèlent', m: 'condensats pac gel bac cordon chauffant évacuation',
      el: {
        u: ['ue', 400, 200, { on: 1, n: 1 }],
        g: ['goutte', 400, 300, { on: 1 }],
        t: ['tu', [400, 320, 400, 420], { c: 'va', v: 0 }],
        th: ['thermo', 640, 200, { n: -7 }],
      },
      e: [
        ['Beaucoup d’eau', 'Chaque dégivrage libère de l’eau sous l’unité.', 'À chaque dégivrage, de l’eau coule.', {}],
        ['Elle gèle', 'Bac ou évacuation gelés : la glace remonte dans la batterie.', 'Si elle gèle, la glace bloque l’unité.', { t: { a: 1 } }],
        ['Prévenir', 'Cordon chauffant, évacuation libre vers un sol drainant, unité surélevée.', 'On chauffe le bac et on surélève l’unité.', { t: { a: 0, v: 1 } }],
      ],
    },
  ],
};
