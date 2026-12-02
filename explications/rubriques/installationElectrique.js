// Rubrique : l'installation électrique du bâtiment.
export default {
  id: 'installationElectrique',
  titre: 'Installation électrique',
  icone: 'bolt',
  resume: 'Circuits, protections, délestage, heures creuses, parafoudre, borne de recharge.',
  fiches: [
    {
      id: 'circuit-specialise', t: 'Le circuit spécialisé', m: 'circuit spécialisé chaudière pac four lave-linge protection dédiée',
      el: {
        t: ['tabl', 200, 230, { w: 200, h: 260 }],
        d: ['disj', 200, 230, { on: 1 }],
        f: ['fi', [240, 230, 560, 230], { c: 'L', v: 1 }],
        h: ['chaud', 640, 230, { on: 1, k: 'elec', s: 0.6 }],
      },
      e: [
        ['Un circuit pour un appareil', 'Les gros appareils ont leur propre circuit et leur propre disjoncteur.', 'Les gros appareils ont leur propre ligne électrique.', {}],
        ['Pourquoi', 'Section et calibre adaptés à sa puissance ; une panne ne coupe que lui.', 'Une panne ne coupe que cet appareil.', {}],
        ['Le repérage', 'Chaque disjoncteur est étiqueté au tableau.', 'Chaque disjoncteur est étiqueté.', { $r: [['d', 'Étiqueté']] }],
      ],
    },
    {
      id: 'contacteur-heures-creuses', t: 'Le contacteur heures creuses', m: 'contacteur jour nuit heures creuses chauffe-eau signal compteur',
      el: {
        c: ['cptE', 160, 160, { t: 'HC' }],
        k: ['kont', 400, 160, { on: 0 }],
        f: ['fi', [430, 160, 560, 160, 560, 250], { c: 'L', v: 0 }],
        b: ['bal', 560, 320, { k: 'ecs', n: 0.3 }],
        s: ['fi', [190, 160, 370, 160], { c: 'cmd', v: 0 }],
      },
      e: [
        ['Le signal', 'Le compteur envoie un signal au début des heures creuses.', 'Le compteur prévient quand les heures creuses commencent.', {}],
        ['Le contacteur', 'Il alimente alors le chauffe-eau ; un sélecteur permet la marche forcée.', 'Un interrupteur automatique allume le chauffe-eau.', { s: { v: 1 }, k: { on: 1 }, f: { v: 1 }, b: { n: 0.9 } }],
        ['Les positions', 'Auto, Arrêt, Marche forcée : à remettre en Auto après usage.', 'Il faut le remettre en Auto après une marche forcée.', {}],
      ],
    },
    {
      id: 'delesteur', t: 'Le délesteur', m: 'délesteur coupure chauffage puissance souscrite disjoncteur abonné',
      el: {
        c: ['cptE', 160, 230, { t: '9 kVA' }],
        a: ['auto', 400, 140, { on: 1, t: 'Délesteur' }],
        r1: ['chaud', 600, 160, { on: 1, k: 'elec', s: 0.5 }],
        r2: ['chaud', 600, 320, { on: 1, k: 'elec', s: 0.5 }],
        j: ['jauge', 300, 360, { w: 200, n: 0.8, t: 'Puissance' }],
      },
      e: [
        ['Surveiller la puissance', 'Il mesure la puissance appelée par rapport à l’abonnement.', 'Il surveille la consommation totale.', {}],
        ['Couper temporairement', 'Proche du seuil, il coupe quelques secondes ou minutes les circuits non prioritaires.', 'Près de la limite, il coupe un peu le chauffage.', { j: { n: 0.98, a: 1 }, r2: { on: 0 } }],
        ['Éviter la coupure générale', 'Le disjoncteur d’abonné ne déclenche pas.', 'Cela évite que tout le courant se coupe.', { j: { n: 0.85, a: 0 } }],
      ],
    },
    {
      id: 'parafoudre', t: 'Le parafoudre', m: 'parafoudre surtension foudre tableau protection électronique',
      el: {
        e: ['eclair', 160, 100, {}],
        p: ['boite', 400, 230, { w: 80, h: 100, t: 'Parafoudre' }],
        t: ['terre', 400, 380, {}],
        f: ['fi', [100, 230, 360, 230], { c: 'L', v: 1 }],
        g: ['fi', [400, 280, 400, 360], { c: 'PE', v: 0 }],
      },
      e: [
        ['La surtension', 'La foudre tombée à proximité crée une surtension brève sur le réseau.', 'La foudre peut envoyer une forte tension dans les fils.', {}],
        ['La dériver', 'Le parafoudre envoie cette surtension à la terre.', 'Le parafoudre l’envoie vers la terre.', { g: { v: 1 }, p: { a: 1 } }],
        ['Protéger l’électronique', 'Chaudières, PAC et box électroniques sont ainsi protégées.', 'Les appareils électroniques sont protégés.', { g: { v: 0 }, p: { a: 0 } }],
      ],
    },
    {
      id: 'telerupteur', t: 'Le télérupteur', m: 'télérupteur bouton poussoir éclairage plusieurs points',
      el: {
        a: ['inter', 160, 120, { n: 0 }],
        b: ['inter', 160, 340, { n: 0 }],
        r: ['rel', 400, 230, { on: 0 }],
        l: ['lamp', 640, 230, { on: 0 }],
        f: ['fi', [430, 230, 610, 230], { c: 'L', v: 0 }],
      },
      e: [
        ['Des boutons poussoirs', 'Plusieurs poussoirs commandent le même éclairage.', 'Plusieurs boutons allument la même lumière.', {}],
        ['Une impulsion', 'Chaque impulsion fait changer d’état le télérupteur.', 'Chaque appui allume ou éteint.', { r: { on: 1 }, f: { v: 1 }, l: { on: 1 } }],
        ['Avantage', 'Câblage simple, autant de points de commande que nécessaire.', 'On peut mettre autant de boutons que l’on veut.', {}],
      ],
    },
    {
      id: 'minuterie-escalier', t: 'La minuterie d’escalier', m: 'minuterie escalier éclairage temporisation parties communes',
      el: {
        h: ['horl', 400, 140, { on: 1 }],
        l: ['lamp', 220, 300, { on: 1 }],
        m: ['lamp', 580, 300, { on: 1 }],
        p: ['inter', 400, 380, { n: 1 }],
      },
      e: [
        ['Allumer', 'Un appui allume pour une durée réglée.', 'Un appui allume la lumière.', {}],
        ['Temporiser', 'Au bout de la durée, extinction automatique ; préavis possible.', 'Elle s’éteint toute seule après un temps.', { l: { on: 0 }, m: { on: 0 } }],
        ['Régler', 'La durée doit laisser le temps de parcourir l’escalier.', 'La durée est réglée pour avoir le temps de monter.', {}],
      ],
    },
    {
      id: 'irve-borne', t: 'La borne de recharge', m: 'borne recharge véhicule électrique irve wallbox puissance pilotage',
      el: {
        b: ['boite', 400, 220, { w: 80, h: 140, t: 'Borne' }],
        t: ['tabl', 160, 220, { w: 140, h: 200 }],
        f: ['fi', [230, 220, 360, 220], { c: 'L', v: 1 }],
        x: ['batte', 620, 260, { n: 0.4 }],
      },
      e: [
        ['Un circuit dédié', 'Circuit spécialisé avec protection différentielle adaptée.', 'La borne a sa propre ligne protégée.', {}],
        ['La puissance', 'De quelques kW en monophasé à plus en triphasé, à adapter à l’abonnement.', 'Sa puissance dépend de votre abonnement.', { x: { n: 0.8 } }],
        ['Le pilotage', 'Recharge en heures creuses, modulation selon la consommation du logement.', 'Elle peut charger quand l’électricité est moins chère.', {}],
      ],
    },
    {
      id: 'volumes-salle-bains', t: 'Les volumes de salle de bains', m: 'volumes salle bains 0 1 2 hors volume ip protection',
      el: {
        p: ['piece', 400, 230, { w: 600, h: 320, t: 'Salle de bains' }],
        r: ['robi', 220, 160, {}],
        a: ['boite', 220, 300, { w: 120, h: 100, t: '0 - 1' }],
        b: ['boite', 400, 300, { w: 140, h: 100, t: '2' }],
        c: ['prise', 620, 300, {}],
      },
      e: [
        ['Des zones de risque', 'Autour de la baignoire ou douche, des volumes définissent ce qui est permis.', 'Autour de la douche, des zones limitent les appareils.', {}],
        ['Près de l’eau', 'Dans les volumes proches, seuls des appareils très basse tension ou spécifiques.', 'Près de l’eau, très peu d’appareils sont autorisés.', { $r: [['a', 'Très protégé']] }],
        ['Hors volume', 'Les prises se placent hors volume, protégées par différentiel 30 mA.', 'Les prises se mettent plus loin.', { $r: [['c', 'Hors volume']] }],
      ],
    },
    {
      id: 'indice-ip', t: 'L’indice de protection IP', m: 'indice ip protection poussière eau ip44 ip65 extérieur',
      el: {
        a: ['boite', 260, 230, { w: 120, h: 120, t: 'IP 6' }],
        b: ['boite', 540, 230, { w: 120, h: 120, t: 'IP x5' }],
        p: ['part', 260, 130, { on: 1, w: 120, h: 30, n: 0.5, c: '#8A8178' }],
        g: ['goutte', 540, 130, { on: 1 }],
      },
      e: [
        ['Premier chiffre', 'Protection contre les corps solides et la poussière (0 à 6).', 'Le premier chiffre indique la protection contre la poussière.', {}],
        ['Second chiffre', 'Protection contre l’eau : gouttes, projections, jets, immersion (0 à 8).', 'Le second indique la protection contre l’eau.', {}],
        ['Choisir', 'Plus l’emplacement est exposé, plus l’indice doit être élevé.', 'Dehors, il faut un indice élevé.', {}],
      ],
    },
    {
      id: 'chute-tension-longueur', t: 'La chute de tension', m: 'chute tension longueur câble section moteur démarrage',
      el: {
        a: ['tabl', 140, 230, { w: 120, h: 180 }],
        f: ['fi', [200, 230, 620, 230], { c: 'L', v: 1 }],
        m: ['mot', 680, 230, { on: 1, k: 'mono' }],
        v1: ['multi', 220, 360, { t: '230 V' }],
        v2: ['multi', 600, 360, { t: '212 V' }],
      },
      e: [
        ['Le câble résiste', 'Un câble long ou fin perd une partie de la tension.', 'Un long câble fait perdre un peu de tension.', {}],
        ['Les effets', 'Moteurs qui démarrent mal, chauffent ; éclairages faibles.', 'Les moteurs démarrent mal.', { m: { a: 1 } }],
        ['Le remède', 'Augmenter la section en fonction de la longueur et du courant.', 'On prend un câble plus gros.', { m: { a: 0 }, v2: { t: '225 V' } }],
      ],
    },
    {
      id: 'liaison-equipotentielle', t: 'La liaison équipotentielle', m: 'liaison équipotentielle salle de bains canalisations métalliques terre',
      el: {
        t: ['tu', [120, 160, 680, 160], { c: 'ef', v: 0 }],
        u: ['tu', [120, 230, 680, 230], { c: 'ch', v: 0 }],
        f: ['fi', [400, 160, 400, 380], { c: 'PE', v: 0 }],
        g: ['terre', 400, 400, {}],
      },
      e: [
        ['Relier les masses', 'Toutes les parties métalliques accessibles sont reliées entre elles et à la terre.', 'Les tuyaux métalliques sont reliés entre eux.', {}],
        ['Pourquoi', 'Aucune différence de potentiel dangereuse ne peut apparaître entre deux masses.', 'On ne peut pas recevoir de choc en touchant deux tuyaux.', { f: { v: 1 } }],
        ['Où', 'Locaux contenant baignoire ou douche, et entrée des canalisations.', 'On le fait notamment dans la salle de bains.', {}],
      ],
    },
    {
      id: 'linky-index', t: 'Lire le compteur communicant', m: 'compteur linky lecture index puissance apparente défilement',
      el: {
        c: ['cptE', 400, 200, { t: 'Index HP / HC', s: 1.5 }],
        a: ['boite', 200, 360, { w: 140, h: 40, t: 'Index' }],
        b: ['boite', 400, 360, { w: 140, h: 40, t: 'kVA' }],
        d: ['boite', 600, 360, { w: 140, h: 40, t: 'Tarif' }],
      },
      e: [
        ['Faire défiler', 'Les touches du compteur font défiler index, puissances et informations tarifaires.', 'Les boutons font défiler les informations.', {}],
        ['Les index', 'Un index par période tarifaire.', 'Un compteur par tarif.', { a: { a: 1 } }],
        ['La puissance', 'Puissance apparente instantanée et maximale : utile pour vérifier l’abonnement.', 'La puissance utilisée aide à vérifier l’abonnement.', { a: { a: 0 }, b: { a: 1 } }],
      ],
    },
    {
      id: 'interrupteur-differentiel-type', t: 'Les types de différentiel', m: 'différentiel type ac a f b pac variateur borne',
      el: {
        a: ['diff', 200, 230, { on: 1 }],
        b: ['diff', 400, 230, { on: 1 }],
        c: ['diff', 600, 230, { on: 1 }],
        la: ['txt', 200, 330, { t: 'AC', s: 14 }],
        lb: ['txt', 400, 330, { t: 'A', s: 14 }],
        lc: ['txt', 600, 330, { t: 'F / B', s: 14 }],
      },
      e: [
        ['Type AC', 'Détecte les fuites en courant alternatif pur : circuits classiques.', 'Le modèle courant pour les circuits simples.', {}],
        ['Type A', 'Détecte aussi les fuites avec composante continue : plaques, lave-linge, borne.', 'Un modèle pour l’électroménager et la borne.', { b: { a: 1 } }],
        ['Types F et B', 'Pour variateurs de fréquence et PAC : fuites à hautes fréquences ou continues lisses.', 'Un modèle spécial pour les pompes à chaleur et variateurs.', { b: { a: 0 }, c: { a: 1 } }],
      ],
    },
    {
      id: 'eclairage-detection', t: 'L’éclairage sur détection', m: 'détecteur présence mouvement éclairage économie luminosité',
      el: {
        d: ['boite', 400, 90, { w: 120, h: 40, t: 'Détecteur' }],
        p: ['perso', 400, 330, { n: 0.6 }],
        l1: ['lamp', 220, 160, { on: 0 }],
        l2: ['lamp', 580, 160, { on: 0 }],
      },
      e: [
        ['Détecter', 'Un détecteur infrarouge repère un mouvement.', 'Un détecteur repère quand quelqu’un passe.', {}],
        ['Allumer si nécessaire', 'Il allume si la luminosité naturelle est insuffisante.', 'La lumière s’allume seulement s’il fait sombre.', { l1: { on: 1 }, l2: { on: 1 } }],
        ['Éteindre seul', 'Extinction après une temporisation sans présence.', 'Elle s’éteint seule quand il n’y a plus personne.', { p: { hid: 1 }, l1: { on: 0 }, l2: { on: 0 } }],
      ],
    },
    {
      id: 'regulation-fil-pilote', t: 'Le fil pilote', m: 'fil pilote radiateur électrique ordres confort éco hors gel',
      el: {
        a: ['auto', 160, 230, { on: 1, t: 'Programmateur' }],
        f: ['fi', [200, 230, 640, 230], { c: 'cmd', v: 1 }],
        r1: ['chaud', 420, 140, { on: 1, k: 'elec', s: 0.5 }],
        r2: ['chaud', 640, 140, { on: 1, k: 'elec', s: 0.5 }],
        o: ['onde', 420, 360, { k: 'redr', on: 1, w: 220, h: 70 }],
      },
      e: [
        ['Un fil de commande', 'Un fil supplémentaire envoie des ordres aux radiateurs.', 'Un fil supplémentaire commande les radiateurs.', {}],
        ['Des ordres codés', 'Le signal (absent, demi-alternance…) code Confort, Éco, Hors-gel ou Arrêt.', 'Il leur dit : confort, économie ou hors-gel.', {}],
        ['Programmer', 'Un programmateur central gère les zones et horaires.', 'Un programmateur gère les horaires.', { r2: { on: 0 } }],
      ],
    },
    {
      id: 'circuit-prises-nombre', t: 'Combien de prises par circuit', m: 'nombre prises circuit 16 A 20 A section 1,5 2,5',
      el: {
        d: ['disj', 140, 230, { on: 1 }],
        f: ['fi', [180, 230, 700, 230], { c: 'L', v: 1 }],
        p1: ['prise', 300, 300, {}],
        p2: ['prise', 450, 300, {}],
        p3: ['prise', 600, 300, {}],
      },
      e: [
        ['Un nombre limité', 'Le nombre de prises par circuit est limité selon le calibre et la section.', 'Le nombre de prises par circuit est limité.', {}],
        ['Section et calibre', 'La section du câble détermine le calibre maximal du disjoncteur.', 'La taille du fil fixe le disjoncteur.', {}],
        ['Les multiprises', 'Les multiprises en cascade surchargent un circuit prévu pour moins.', 'Trop de multiprises surchargent le circuit.', { f: { a: 1 } }],
      ],
    },
  ],
};
