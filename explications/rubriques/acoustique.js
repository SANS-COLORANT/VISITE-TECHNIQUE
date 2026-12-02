// Rubrique : acoustique des installations.
export default {
  id: 'acoustique',
  titre: 'Acoustique',
  icone: 'chart',
  resume: 'Décibels, bruits aériens et solidiens, antivibratiles, silencieux, voisinage.',
  fiches: [
    {
      id: 'decibel-addition', t: 'Additionner des décibels', m: 'décibel addition deux sources 3 db logarithmique',
      el: {
        a: ['ue', 220, 230, { on: 1, n: 1 }],
        b: ['ue', 420, 230, { on: 1, n: 1 }],
        c: ['cadran', 640, 230, { n: 0.6, t: '53 dB' }],
      },
      e: [
        ['Une échelle logarithmique', 'Les décibels ne s’additionnent pas simplement.', 'Les décibels ne s’additionnent pas comme des nombres ordinaires.', {}],
        ['Deux sources identiques', 'Deux machines de 50 dB donnent environ 53 dB, pas 100.', 'Deux machines de 50 dB font environ 53 dB.', {}],
        ['Une source dominante', 'Si l’une est bien plus forte, l’autre ne compte presque plus.', 'C’est la plus bruyante qui compte.', { b: { on: 0 }, c: { t: '50 dB' } }],
      ],
    },
    {
      id: 'bruit-distance', t: 'Le bruit diminue avec la distance', m: 'bruit distance 6 db doublement propagation unité extérieure voisin',
      el: {
        u: ['ue', 140, 230, { on: 1, n: 1 }],
        a: ['onda', 300, 230, { w: 120 }],
        m: ['maison', 620, 230, { w: 180, h: 140, n: 0.3 }],
        c: ['cadran', 450, 380, { n: 0.4, t: '41 dB' }],
      },
      e: [
        ['À l’air libre', 'Le niveau baisse d’environ 6 dB à chaque doublement de la distance.', 'Le bruit diminue quand on s’éloigne.', {}],
        ['Les murs réfléchissent', 'Contre un mur ou dans un angle, le bruit est renforcé.', 'Contre un mur, le bruit est plus fort.', {}],
        ['Bien placer', 'Éloigner les machines des fenêtres voisines, éviter les angles et cours fermées.', 'On place la machine loin des fenêtres des voisins.', {}],
      ],
    },
    {
      id: 'bruit-aerien-solidien', t: 'Bruit aérien et solidien', m: 'bruit aérien solidien vibrations structure transmission',
      el: {
        p: ['pomp', 300, 260, { on: 1, v: 1 }],
        a: ['onda', 300, 150, { w: 120 }],
        s: ['pl', 400, 330, { w: 560, n: 0.1 }],
        o: ['onda', 560, 330, { w: 120 }],
      },
      e: [
        ['Aérien', 'Le bruit se propage dans l’air jusqu’à l’oreille.', 'Une partie du bruit passe par l’air.', {}],
        ['Solidien', 'Les vibrations passent dans la structure et ressortent loin, parfois dans un autre logement.', 'Une autre partie passe par les murs et le sol.', { $r: [['o', 'Par la structure']] }],
        ['Deux traitements', 'Capotage pour l’aérien, découplage pour le solidien.', 'On traite les deux différemment.', {}],
      ],
    },
    {
      id: 'plots-antivibratiles', t: 'Les plots antivibratiles', m: 'plots antivibratiles silentblocs découplage machine dalle',
      el: {
        u: ['ue', 400, 200, { on: 1, n: 1, s: 1.3 }],
        a: ['boite', 320, 300, { w: 40, h: 24 }],
        b: ['boite', 480, 300, { w: 40, h: 24 }],
        s: ['pl', 400, 330, { w: 400, n: 0.1 }],
      },
      e: [
        ['Le problème', 'Une machine posée directement transmet ses vibrations à la dalle.', 'Une machine posée directement fait vibrer le sol.', {}],
        ['Le découplage', 'Des plots souples choisis selon la masse absorbent les vibrations.', 'Des plots souples absorbent les vibrations.', { $r: [['a', 'Plot']] }],
        ['Les liaisons', 'Raccords souples sur tuyaux et gaines, sinon le bruit passe par eux.', 'Les tuyaux doivent aussi être raccordés souplement.', {}],
      ],
    },
    {
      id: 'manchon-souple', t: 'Les manchettes souples', m: 'manchette antivibratile manchon souple pompe gaine',
      el: {
        p: ['pomp', 400, 230, { on: 1, v: 1 }],
        a: ['tu', [100, 230, 330, 230], { c: 'ch', v: 1 }],
        b: ['tu', [470, 230, 700, 230], { c: 'ch', v: 1 }],
        m: ['boite', 330, 230, { w: 30, h: 40 }],
        n: ['boite', 470, 230, { w: 30, h: 40 }],
      },
      e: [
        ['Couper la transmission', 'Des manchettes souples isolent la pompe ou le ventilateur des réseaux.', 'Des raccords souples empêchent les vibrations de passer.', {}],
        ['Bien poser', 'Ni comprimées ni étirées, alignées.', 'Elles doivent être posées droites.', {}],
        ['Les vérifier', 'Elles vieillissent : craquelures, fuites.', 'Elles s’usent avec le temps.', { m: { a: 1 } }],
      ],
    },
    {
      id: 'silencieux-gaine', t: 'Le silencieux de gaine', m: 'silencieux gaine absorbant ventilation bruit ventilateur',
      el: {
        v: ['vent', 160, 230, { on: 1 }],
        a: ['ga', [200, 230, 330, 230], { c: 'so', v: 1 }],
        s: ['boite', 400, 230, { w: 140, h: 70, t: 'Silencieux' }],
        b: ['ga', [470, 230, 700, 230], { c: 'so', v: 1 }],
        o: ['onda', 260, 140, { w: 80 }],
      },
      e: [
        ['Le bruit voyage dans la gaine', 'Le bruit du ventilateur se propage avec l’air jusqu’aux bouches.', 'Le bruit du moteur passe dans les gaines.', {}],
        ['L’absorbant', 'Un matériau absorbant dans le silencieux réduit le bruit sans freiner l’air.', 'Un caisson absorbe le bruit.', {}],
        ['Au calme', 'Bouches silencieuses, surtout dans les chambres.', 'Les pièces restent calmes.', { o: { hid: 1 } }],
      ],
    },
    {
      id: 'vitesse-air-bruit', t: 'Vitesse d’air et bruit', m: 'vitesse air bruit gaine bouche sifflement dimensionnement',
      el: {
        g: ['ga', [100, 230, 600, 230], { c: 'so', v: 1, w: 20 }],
        b: ['bouche', 650, 230, { on: 1 }],
        o: ['onda', 650, 140, { w: 80 }],
      },
      e: [
        ['Trop vite, ça siffle', 'Une gaine trop petite fait circuler l’air trop vite : sifflements.', 'L’air qui passe trop vite siffle.', {}],
        ['Bien dimensionner', 'Des sections suffisantes gardent des vitesses faibles près des pièces.', 'Des gaines assez grandes évitent le bruit.', { g: { w: 50, v: 0.5 }, o: { hid: 1 } }],
        ['Les bouches', 'Une bouche trop fermée pour équilibrer devient bruyante.', 'Une bouche trop fermée peut siffler.', {}],
      ],
    },
    {
      id: 'capotage-acoustique', t: 'Le capotage', m: 'capotage acoustique écran pac groupe froid ventilation',
      el: {
        u: ['ue', 300, 230, { on: 1, n: 1 }],
        e: ['mur', 460, 230, { w: 20, h: 200, k: 'bois' }],
        c: ['cadran', 640, 230, { n: 0.3, t: '-8 dB' }],
      },
      e: [
        ['L’écran', 'Un écran acoustique entre la machine et le voisin réduit le bruit direct.', 'Un écran arrête une partie du bruit.', {}],
        ['Laisser respirer', 'Garder le passage d’air nécessaire : sinon perte de performance.', 'La machine doit pouvoir respirer.', {}],
        ['Absorbant côté machine', 'Face intérieure absorbante pour éviter les réflexions.', 'L’écran est absorbant côté machine.', {}],
      ],
    },
    {
      id: 'bruit-coups-tuyauterie', t: 'Craquements de tuyauterie', m: 'craquement tuyaux dilatation colliers chauffage bruit',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 1 }],
        a: ['boite', 250, 230, { w: 20, h: 40 }],
        b: ['boite', 550, 230, { w: 20, h: 40 }],
        o: ['onda', 400, 150, { w: 100 }],
      },
      e: [
        ['La dilatation', 'Le tube s’allonge en chauffant et frotte dans ses colliers ou traversées.', 'Le tuyau s’allonge en chauffant et frotte.', {}],
        ['Le bruit', 'Craquements à la mise en chauffe et au refroidissement.', 'Cela fait des craquements.', {}],
        ['Le remède', 'Colliers isophoniques, fourreaux, lyres de dilatation.', 'Des colliers adaptés laissent le tuyau bouger.', { o: { hid: 1 } }],
      ],
    },
    {
      id: 'frequences-basses', t: 'Les basses fréquences', m: 'basses fréquences bourdonnement compresseur ressenti',
      el: {
        a: ['onde', 400, 160, { k: 'mono', on: 1, w: 480, h: 80 }],
        u: ['comp', 200, 340, { on: 1 }],
        p: ['perso', 600, 340, { n: 0.6 }],
      },
      e: [
        ['Un bourdonnement', 'Compresseurs et ventilateurs émettent des sons graves.', 'Les machines produisent des sons graves.', {}],
        ['Difficiles à arrêter', 'Les sons graves traversent les parois et se propagent loin.', 'Les sons graves traversent les murs.', {}],
        ['Agir à la source', 'Vitesse réduite, plots adaptés, emplacement réfléchi.', 'On agit sur la machine et son emplacement.', { u: { a: 1 } }],
      ],
    },
    {
      id: 'mode-nuit-pac', t: 'Le mode nuit silencieux', m: 'mode nuit silencieux pac vitesse réduite bruit voisinage',
      el: {
        u: ['ue', 300, 230, { on: 1, n: 1 }],
        h: ['horl', 540, 120, { on: 1 }],
        c: ['cadran', 540, 300, { n: 0.6, t: '52 dB' }],
      },
      e: [
        ['Réduire la vitesse', 'La nuit, la PAC limite la vitesse de ventilateur et de compresseur.', 'La nuit, la machine tourne moins vite.', { u: { n: 0.5 }, c: { n: 0.4, t: '46 dB' } }],
        ['Un peu moins de puissance', 'La puissance disponible baisse : à anticiper par grand froid.', 'Elle chauffe un peu moins fort.', {}],
        ['Programmer', 'Plage horaire réglable dans la régulation.', 'On règle les horaires.', {}],
      ],
    },
    {
      id: 'mesure-sonometre', t: 'Mesurer avec un sonomètre', m: 'sonomètre mesure bruit dba ambiant émergence',
      el: {
        s: ['multi', 400, 230, { t: '38 dB(A)' }],
        u: ['ue', 160, 230, { on: 0, n: 0 }],
        m: ['maison', 640, 230, { w: 160, h: 130, n: 0.3 }],
      },
      e: [
        ['Le bruit ambiant', 'Mesurer d’abord sans la machine : c’est le bruit de fond.', 'On mesure d’abord le bruit sans la machine.', {}],
        ['Avec la machine', 'Puis en fonctionnement, au même point.', 'Puis avec la machine en marche.', { u: { on: 1, n: 1 }, s: { t: '43 dB(A)' } }],
        ['L’émergence', 'La différence est l’émergence, comparée aux limites admissibles.', 'La différence indique la gêne.', {}],
      ],
    },
    {
      id: 'bruit-circulateur', t: 'Un circulateur bruyant', m: 'circulateur bruit sifflement vitesse trop haute air',
      el: {
        p: ['pomp', 300, 230, { on: 1, v: 1, s: 1.4 }],
        o: ['onda', 300, 120, { w: 100 }],
        j: ['jauge', 580, 230, { w: 180, n: 0.9, t: 'Vitesse 3' }],
      },
      e: [
        ['Vitesse trop haute', 'Une vitesse excessive crée bruits d’écoulement dans le réseau.', 'Une pompe trop rapide fait du bruit dans les tuyaux.', {}],
        ['De l’air', 'Un bruit de crépitement signale de l’air ou de la cavitation.', 'Des crépitements montrent de l’air.', {}],
        ['Régler', 'Baisser la vitesse ou passer en pression proportionnelle, purger.', 'On baisse la vitesse et on purge.', { j: { n: 0.4, t: 'Vitesse 1' }, o: { hid: 1 } }],
      ],
    },
    {
      id: 'chaufferie-bruit-voisins', t: 'La chaufferie sous les logements', m: 'chaufferie bruit logements dalle flottante isolation',
      el: {
        a: ['piece', 400, 120, { w: 500, h: 140, t: 'Logement' }],
        b: ['piece', 400, 330, { w: 500, h: 160, t: 'Chaufferie' }],
        c: ['chaud', 400, 340, { on: 1, k: 'gaz', s: 0.5 }],
        o: ['onda', 400, 220, { w: 120 }],
      },
      e: [
        ['Une source permanente', 'Brûleurs, pompes, ventilateurs fonctionnent jour et nuit.', 'Les machines tournent en permanence.', {}],
        ['Par la structure', 'Le bruit remonte par la dalle et les fixations.', 'Le bruit remonte par le plafond.', {}],
        ['Traitement', 'Socles désolidarisés, colliers isophoniques, porte acoustique.', 'On isole les machines de la structure.', { o: { hid: 1 } }],
      ],
    },
    {
      id: 'bruit-vmc-chambres', t: 'VMC trop bruyante', m: 'vmc bruit chambre bouche caisson grande vitesse',
      el: {
        c: ['caiss', 400, 100, { on: 1 }],
        g: ['ga', [400, 140, 400, 260], { c: 'vi', v: 1 }],
        b: ['bouche', 400, 280, { on: 1 }],
        o: ['onda', 560, 280, { w: 80 }],
      },
      e: [
        ['Les causes', 'Caisson posé sans découplage, gaines trop courtes, grande vitesse permanente.', 'Un caisson mal posé ou trop rapide fait du bruit.', {}],
        ['Les remèdes', 'Suspensions souples, gaine isolée, silencieux, petite vitesse la nuit.', 'On suspend le caisson et on ajoute des silencieux.', { o: { hid: 1 } }],
        ['Ne pas couper', 'Couper la VMC pour le bruit dégrade l’air et le bâti.', 'Il ne faut pas éteindre la VMC.', {}],
      ],
    },
    {
      id: 'bruit-eau-robinet', t: 'Les sifflements de robinetterie', m: 'sifflement robinet pression trop haute réducteur bruit',
      el: {
        r: ['robi', 400, 230, {}],
        m: ['mano', 200, 150, { n: 6, mx: 10, t: 'bar' }],
        o: ['onda', 560, 230, { w: 80 }],
      },
      e: [
        ['Pression trop forte', 'Au-delà de 3 à 4 bar, robinets et chasses sifflent.', 'Une pression trop forte fait siffler les robinets.', { m: { a: 1 } }],
        ['Le réducteur', 'Un réducteur de pression ramène une pression confortable.', 'Un réducteur baisse la pression.', { m: { n: 3, a: 0 }, o: { hid: 1 } }],
        ['Bonus', 'Moins de fuites, moins d’usure, moins d’eau gaspillée.', 'Moins de fuites et moins de gaspillage.', {}],
      ],
    },
  ],
};
