// Rubrique : pompes à chaleur, réglages et cas avancés.
export default {
  id: 'pacAvancee',
  titre: 'PAC : aller plus loin',
  icone: 'fan',
  resume: 'Bivalence, SCOP, inverter, hybrides, haute température et réglages fins.',
  fiches: [
    {
      id: 'paca-point-bivalence', t: 'Le point de bivalence', m: 'point bivalence appoint température extérieure pac puissance',
      el: {
        g: ['graph', 400, 200, { w: 440, h: 240, pts: [0.9, 0.7, 0.5, 0.3] }],
        p: ['ue', 160, 400, { on: 1 }],
        r: ['fi', [500, 400, 680, 400], { c: 'L', v: 0 }],
      },
      e: [
        ['Les courbes', 'Le besoin monte quand il fait froid, la puissance PAC baisse.', 'Plus il fait froid, plus il faut chauffer.', {}],
        ['Le croisement', 'En dessous de ce point, la PAC ne suffit plus.', 'En dessous, la PAC ne suffit plus.', {}],
        ['L’appoint', 'Un appoint complète par grand froid.', 'Un appoint aide par grand froid.', { r: { v: 1 } }],
      ],
    },
    {
      id: 'paca-scop', t: 'Le SCOP', m: 'scop cop saisonnier performance annuelle climat',
      el: {
        a: ['jauge', 300, 140, { w: 260, n: 0.8, t: 'COP à 7 °C' }],
        b: ['jauge', 300, 240, { w: 260, n: 0.5, t: 'COP à -7 °C' }],
        c: ['jauge', 300, 340, { w: 260, n: 0.65, t: 'SCOP' }],
        h: ['horl', 620, 240, { on: 1 }],
      },
      e: [
        ['Le COP instantané', 'Il varie selon la température extérieure.', 'Le rendement change avec la météo.', {}],
        ['La moyenne', 'Le SCOP mesure la performance sur toute la saison.', 'Le SCOP mesure sur toute la saison.', { c: { a: 1 } }],
        ['Comparer', 'C’est la valeur à comparer entre appareils.', 'C’est le chiffre à comparer.', { c: { a: 0 } }],
      ],
    },
    {
      id: 'paca-inverter', t: 'Le compresseur inverter', m: 'inverter compresseur vitesse variable modulation pac',
      el: {
        c: ['comp', 260, 260, { on: 1 }],
        v: ['var', 480, 260, { on: 1 }],
        g: ['graph', 480, 400, { w: 240, h: 80, pts: [0.4, 0.6, 0.5, 0.4] }],
      },
      e: [
        ['Vitesse variable', 'Le compresseur tourne plus ou moins vite.', 'Le moteur change de vitesse.', {}],
        ['L’adaptation', 'La puissance suit le besoin sans s’arrêter.', 'Il s’adapte sans s’arrêter.', {}],
        ['Le gain', 'Moins de cycles et meilleur rendement à charge partielle.', 'Plus efficace et plus doux.', {}],
      ],
    },
    {
      id: 'paca-hybride', t: 'La PAC hybride', m: 'pac hybride chaudière gaz basculement prix température',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        c: ['chaud', 440, 260, { on: 0, k: 'gaz', s: 0.5 }],
        r: ['reg', 640, 160, { n: 0.5 }],
      },
      e: [
        ['Deux générateurs', 'Une PAC et une chaudière pilotées ensemble.', 'Une PAC et une chaudière ensemble.', {}],
        ['Le choix', 'Le régulateur choisit le plus intéressant selon la température.', 'Le régulateur choisit le meilleur.', {}],
        ['Grand froid', 'La chaudière prend le relais quand la PAC devient moins efficace.', 'Par grand froid, la chaudière prend le relais.', { p: { on: 0 }, c: { on: 1 } }],
      ],
    },
    {
      id: 'paca-haute-temperature', t: 'La PAC haute température', m: 'pac haute température radiateurs rénovation 65 degrés',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        r: ['rad', 520, 260, { n: 1 }],
        t: ['thermo', 520, 120, { n: 65 }],
      },
      e: [
        ['Le besoin', 'Les radiateurs anciens demandent une eau chaude.', 'Les vieux radiateurs demandent de l’eau chaude.', {}],
        ['La solution', 'Certaines PAC produisent 65 °C ou plus.', 'Certaines PAC chauffent assez fort.', {}],
        ['Le prix', 'Le COP baisse quand la température monte.', 'Plus c’est chaud, moins c’est économique.', {}],
      ],
    },
    {
      id: 'paca-volume-minimum', t: 'Le volume d’eau minimum', m: 'volume eau minimum pac dégivrage ballon tampon cycles',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        b: ['cuve', 440, 260, { n: 0.6, c: 'ch', s: 0.5 }],
        r: ['rad', 640, 260, { n: 0.5 }],
      },
      e: [
        ['Le besoin', 'Une PAC a besoin d’un volume d’eau suffisant.', 'La PAC a besoin d’assez d’eau.', {}],
        ['Le dégivrage', 'Ce volume fournit l’énergie pour dégivrer.', 'Cette eau sert à dégivrer.', {}],
        ['Le ballon tampon', 'Il complète un réseau au volume trop faible.', 'Un ballon ajoute de l’eau si besoin.', {}],
      ],
    },
    {
      id: 'paca-loi-eau', t: 'La loi d’eau d’une PAC', m: 'loi eau courbe pac température départ basse cop',
      el: {
        g: ['graph', 400, 200, { w: 420, h: 220, pts: [0.2, 0.3, 0.45, 0.6] }],
        p: ['ue', 160, 400, { on: 1 }],
        t: ['thermo', 640, 400, { n: 35 }],
      },
      e: [
        ['Chauffer juste', 'La température d’eau suit la température extérieure.', 'L’eau chauffe selon la météo.', {}],
        ['Le plus bas possible', 'Chaque degré en moins améliore le COP.', 'Plus l’eau est tiède, mieux c’est.', {}],
        ['Ajuster', 'Baisser la courbe tant que le confort est assuré.', 'On baisse tant qu’on a chaud.', {}],
      ],
    },
    {
      id: 'paca-resistance-appoint', t: 'La résistance d’appoint', m: 'résistance appoint pac électrique consommation temporisation',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        r: ['fi', [400, 220, 560, 220], { c: 'L', v: 0, w: 6 }],
        c: ['cptE', 600, 360, { t: 'kWh' }],
      },
      e: [
        ['Le rôle', 'Elle complète par grand froid ou en secours.', 'Elle aide quand il fait très froid.', {}],
        ['Le piège', 'Mal réglée, elle s’enclenche trop souvent.', 'Mal réglée, elle consomme beaucoup.', { r: { v: 1 } }],
        ['Le réglage', 'Seuil de température et temporisation adaptés.', 'On règle quand elle peut démarrer.', { r: { v: 0 } }],
      ],
    },
    {
      id: 'paca-emplacement-ue', t: 'Placer l’unité extérieure', m: 'emplacement unité extérieure pac recyclage air neige condensats',
      el: {
        u: ['ue', 300, 300, { on: 1 }],
        m: ['mur', 160, 260, { w: 30, h: 260, k: 'brique' }],
        s: ['sol', 400, 380, { w: 500 }],
        n: ['nuage', 560, 100, { on: 1 }],
      },
      e: [
        ['L’air libre', 'L’air soufflé ne doit pas être réaspiré.', 'L’air rejeté ne doit pas revenir.', {}],
        ['Surélevée', 'Au-dessus de la neige, condensats évacués hors gel.', 'Surélevée au-dessus de la neige.', {}],
        ['Les voisins', 'Distance et orientation contre le bruit.', 'Loin des fenêtres voisines.', {}],
      ],
    },
    {
      id: 'paca-reglage-debit-pac', t: 'Le débit d’eau d’une PAC', m: 'débit eau pac écart température 5 k réglage pompe',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        d: ['debm', 420, 260, { on: 1, t: '1,2 m³/h' }],
        a: ['thermo', 600, 160, { n: 35 }],
        b: ['thermo', 600, 360, { n: 30 }],
      },
      e: [
        ['L’écart cible', 'Autour de 5 K entre départ et retour.', 'Environ 5 degrés d’écart.', {}],
        ['Trop faible débit', 'Écart élevé, haute pression, mise en défaut.', 'Pas assez d’eau : la PAC se met en défaut.', {}],
        ['Vérifier', 'Mesurer le débit ou l’écart et ajuster la pompe.', 'On mesure et on ajuste la pompe.', {}],
      ],
    },
    {
      id: 'paca-mode-silence', t: 'Le mode silence', m: 'mode silence nuit pac réduction vitesse bruit puissance',
      el: {
        u: ['ue', 260, 260, { on: 1 }],
        o: ['onda', 440, 260, { on: 1 }],
        h: ['horl', 620, 160, { on: 1 }],
      },
      e: [
        ['La nuit', 'La PAC limite la vitesse du ventilateur et du compresseur.', 'La nuit, elle tourne moins vite.', {}],
        ['Moins de bruit', 'Quelques décibels de moins pour le voisinage.', 'Elle fait moins de bruit.', { o: { on: 0 } }],
        ['Moins de puissance', 'Vérifier que le confort reste assuré par grand froid.', 'Elle chauffe un peu moins.', {}],
      ],
    },
    {
      id: 'paca-rafraichissement', t: 'Rafraîchir avec une PAC', m: 'rafraîchissement pac plancher point rosée réversible',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        f: ['pl', 540, 340, { w: 260, n: 0.2 }],
        t: ['thermo', 540, 160, { n: 18 }],
      },
      e: [
        ['Inverser', 'La PAC réversible envoie de l’eau fraîche.', 'La PAC peut envoyer de l’eau fraîche.', {}],
        ['Le point de rosée', 'L’eau doit rester au-dessus pour éviter la condensation.', 'Pas trop froid pour ne pas mouiller le sol.', {}],
        ['L’effet', 'Gain de 2 à 4 K en ambiance, rayonnement doux, pas de déshumidification.', 'Quelques degrés de moins, sans courant d’air.', {}],
      ],
    },
    {
      id: 'paca-codes-defaut', t: 'Lire les codes de défaut', m: 'code défaut pac historique haute pression basse pression capteur',
      el: {
        e: ['ecran', 260, 230, { t: 'E-21' }],
        u: ['ue', 520, 260, { on: 0 }],
        x: ['boite', 260, 380, { w: 200, h: 40, t: 'Notice' }],
      },
      e: [
        ['Le code', 'Il oriente vers une famille de causes.', 'Le code indique une piste.', {}],
        ['L’historique', 'La succession des défauts aide au diagnostic.', 'L’historique aide à comprendre.', {}],
        ['Vérifier', 'Toujours confirmer par des mesures.', 'On confirme toujours par des mesures.', {}],
      ],
    },
    {
      id: 'paca-glycol-ou-hors-gel', t: 'Protéger le circuit du gel', m: 'gel pac monobloc glycol vanne antigel circuit extérieur',
      el: {
        u: ['ue', 220, 260, { on: 1 }],
        t: ['tu', [280, 260, 600, 260], { c: 'ch', v: 1 }],
        v: ['van', 420, 260, { n: 1 }],
        th: ['thermo', 220, 120, { n: -8 }],
      },
      e: [
        ['Le risque', 'Une monobloc a de l’eau dehors : risque de gel en coupure.', 'L’eau dehors peut geler.', {}],
        ['Les solutions', 'Eau glycolée ou vannes antigel qui vidangent.', 'Antigel ou vannes qui vident.', {}],
        ['Le choix', 'Le glycol réduit un peu la performance.', 'L’antigel baisse un peu le rendement.', {}],
      ],
    },
    {
      id: 'paca-suivi-performance', t: 'Suivre la performance d’une PAC', m: 'suivi performance pac compteur énergie cop réel',
      el: {
        a: ['cptE', 220, 230, { t: 'Élec' }],
        b: ['cpt', 420, 230, { t: 'Chaleur' }],
        x: ['boite', 620, 230, { w: 160, h: 50, t: 'COP réel' }],
      },
      e: [
        ['Deux compteurs', 'Électricité consommée et chaleur produite.', 'On compte l’électricité et la chaleur.', {}],
        ['Le rapport', 'Leur rapport donne la performance réelle.', 'On divise l’une par l’autre.', {}],
        ['Alerter', 'Une baisse révèle un défaut ou un mauvais réglage.', 'Une baisse signale un problème.', { x: { a: 1 } }],
      ],
    },
    {
      id: 'paca-remplacement-chaudiere', t: 'Remplacer une chaudière par une PAC', m: 'remplacement chaudière pac radiateurs étude puissance température',
      el: {
        c: ['chaud', 200, 260, { on: 0, k: 'fioul', s: 0.5 }],
        f: ['fleche', 280, 260, { dx: 160, dy: 0, c: '#27AE60', on: 1 }],
        p: ['ue', 560, 260, { on: 1 }],
      },
      e: [
        ['Étudier', 'Besoin réel, émetteurs, température nécessaire.', 'On étudie d’abord la maison.', {}],
        ['Les radiateurs', 'Vérifier qu’ils chauffent à température plus basse.', 'On vérifie que les radiateurs suffisent.', {}],
        ['Ne pas surdimensionner', 'Calculer, pas copier la puissance de l’ancienne chaudière.', 'On calcule la bonne puissance.', {}],
      ],
    },
  ],
};
