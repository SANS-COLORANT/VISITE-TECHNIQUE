// Rubrique : régulation et programmation.
export default {
  id: 'regulation',
  titre: 'Régulation',
  icone: 'regulation',
  resume: 'Loi d’eau, sondes, thermostats, PID, programmation et optimisation.',
  fiches: [
    {
      id: 'loi-eau', t: 'La loi d’eau (courbe de chauffe)', m: 'loi eau courbe chauffe pente température extérieure départ',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.95, 0.82, 0.68, 0.55, 0.42, 0.3, 0.18], xl: 'Température extérieure', yl: 'Départ', n: 1, m: 0.2 }],
        so: ['sond', 640, 120, { n: -5 }],
        sd: ['sond', 640, 300, { n: 62 }],
        n: ['nuage', 640, 60, { n: 1 }],
      },
      e: [
        ['Le principe', 'La température de l’eau envoyée aux radiateurs dépend de la température extérieure : plus il fait froid, plus le départ est chaud.', 'Plus il fait froid dehors, plus l’eau des radiateurs est chaude.', { $r: [['so', 'Extérieur −5 °C'], ['sd', 'Départ 62 °C']] }],
        ['Par temps doux', 'À 12 °C dehors, la courbe donne un départ d’environ 35 °C : les radiateurs restent tièdes mais suffisants.', 'Quand il fait doux, l’eau est juste tiède.', { so: { n: 12 }, sd: { n: 35 }, g: { m: 0.75 } }],
        ['Pourquoi c’est efficace', 'La chaleur fournie suit les pertes du bâtiment, sans à-coups. Eau moins chaude : moins de pertes et meilleure condensation.', 'On chauffe juste ce qu’il faut, sans gaspiller.', {}],
      ],
    },
    {
      id: 'reglage-pente', t: 'Régler la pente et le décalage', m: 'pente décalage parallèle courbe chauffe réglage trop froid trop chaud',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2], pts2: [0.95, 0.8, 0.65, 0.5, 0.35, 0.2, 0.05], xl: 'Extérieur', yl: 'Départ', n: 1 }],
        p: ['perso', 650, 230, { n: 0.5 }],
        t: ['thst', 650, 90, { t: '20,0 °C' }],
      },
      e: [
        ['Trop froid quand il gèle', 'Confort correct à la mi-saison mais froid par grand froid : la pente est trop faible, l’augmenter.', 'S’il fait froid chez vous seulement quand il gèle, on augmente la pente.', { p: { n: 0.1 }, t: { t: '18,5 °C' } }],
        ['Trop froid tout le temps', 'Écart identique quelle que soit la météo : décaler la courbe vers le haut (translation parallèle).', 'S’il fait un peu froid tout le temps, on décale toute la courbe.', { g: { pts2: [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3] }, p: { n: 0.25 } }],
        ['Méthode', 'Modifier un seul paramètre à la fois par petits pas, attendre au moins 24 h, noter chaque réglage.', 'On ajuste par petites touches, un jour à la fois.', { p: { n: 0.5 }, t: { t: '20,0 °C' } }],
      ],
    },
    {
      id: 'sonde-exterieure', t: 'Bien placer la sonde extérieure', m: 'sonde extérieure façade nord soleil emplacement',
      el: {
        ma: ['maison', 400, 260, { w: 360, h: 240 }],
        s: ['soleil', 680, 80, { on: 1 }],
        so: ['sond', 230, 220, { n: 26, a: 1 }],
        so2: ['sond', 570, 220, { n: 5, hid: 1 }],
      },
      e: [
        ['Mauvais emplacement', 'Sonde au soleil ou au-dessus d’une sortie de chaleur : elle mesure une température trop haute et coupe le chauffage alors qu’il fait froid.', 'Une sonde au soleil croit qu’il fait chaud et coupe le chauffage.', { $r: [['so', 'Au soleil : 26 °C ?']] }],
        ['Bon emplacement', 'Façade nord ou nord-ouest, à l’abri du soleil, des fenêtres, extractions et conduits, à environ 2,5 m de haut.', 'On la place à l’ombre, au nord, loin des sources de chaleur.', { so: { hid: 1 }, so2: { hid: 0 } }],
        ['Vérifier', 'Comparer la valeur affichée par le régulateur avec un thermomètre de référence à l’ombre.', 'On vérifie sa mesure avec un thermomètre.', { $r: [['so2', 'Valeur juste']] }],
      ],
    },
    {
      id: 'thermostat-ambiance', t: 'Le thermostat d’ambiance', m: 'thermostat ambiance tout ou rien hystérésis différentiel',
      el: {
        pi: ['piece', 400, 220, { w: 500, h: 300, t: 'Séjour' }],
        t: ['thst', 250, 180, { t: '19,5 °C', on: 1 }],
        r: ['rad', 520, 260, { n: 1 }],
        g: ['graph', 400, 410, { w: 300, h: 60, pts: [0.3, 0.6, 0.7, 0.45, 0.3, 0.55, 0.7, 0.45], n: 1 }],
      },
      e: [
        ['Il compare', 'Le thermostat compare la température de la pièce à la consigne et commande la chaudière ou la vanne en marche/arrêt.', 'Le thermostat compare la température à ce que vous avez demandé.', {}],
        ['Le différentiel', 'Il enclenche sous la consigne et déclenche au-dessus, avec un petit écart pour éviter les marches trop courtes.', 'Il allume un peu en dessous et coupe un peu au-dessus.', { t: { t: '20,3 °C', on: 0 }, r: { n: 0.3 } }],
        ['Où le placer', 'Mur intérieur, à 1,5 m, loin des radiateurs, du soleil direct, des portes et des appareils qui chauffent.', 'On le met sur un mur intérieur, loin des sources de chaleur.', {}],
      ],
    },
    {
      id: 'regulation-pid', t: 'La régulation PID', m: 'pid proportionnel intégral dérivé dépassement oscillation',
      el: {
        g: ['graph', 400, 200, { w: 520, h: 220, pts: [0.1, 0.5, 0.85, 1, 0.9, 0.78, 0.74, 0.72, 0.7, 0.7], pts2: [0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7], xl: 'Temps', yl: 'Température', n: 1 }],
        r: ['reg', 260, 390, { n: 0.6 }],
        v: ['v2', 520, 390, { n: 0.6 }],
      },
      e: [
        ['Proportionnel', 'La commande est proportionnelle à l’écart avec la consigne. Seul, il laisse un écart permanent.', 'Plus on est loin de la consigne, plus la vanne s’ouvre.', { g: { pts: [0.1, 0.4, 0.55, 0.6, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62] } }],
        ['Intégral', 'L’action intégrale cumule l’écart dans le temps et le supprime. Trop forte, elle provoque dépassement et oscillations.', 'Une deuxième action corrige l’écart restant.', {}],
        ['Dérivé et réglage', 'L’action dérivée anticipe en réagissant à la vitesse de variation. Des réglages adaptés donnent une montée rapide sans oscillation.', 'Bien réglée, la température arrive vite et reste stable.', { g: { pts: [0.1, 0.45, 0.65, 0.7, 0.71, 0.7, 0.7, 0.7, 0.7, 0.7] } }],
      ],
    },
    {
      id: 'reduit-nuit', t: 'Le réduit de nuit', m: 'réduit nuit abaissement programmation économie relance',
      el: {
        h: ['horl', 160, 140, { on: 1 }],
        g: ['graph', 470, 200, { w: 420, h: 200, pts: [0.8, 0.8, 0.8, 0.4, 0.4, 0.4, 0.8, 0.8], xl: 'Heures', yl: 'Consigne', n: 1 }],
        e: ['ecran', 160, 300, { t: 'Réduit 17 °C' }],
      },
      e: [
        ['Baisser la nuit', 'La consigne passe par exemple de 20 à 17 °C la nuit ou en absence. Chaque degré en moins représente environ 7 % de consommation de chauffage.', 'La nuit, on baisse le chauffage de quelques degrés pour économiser.', {}],
        ['La relance', 'Le matin, la relance doit remonter la température avant le lever : plus la baisse est forte, plus la relance est longue et puissante.', 'Le matin, le chauffage remonte avant votre réveil.', { $r: [['g', 'Relance']] }],
        ['Les limites', 'Bâtiment très lourd ou pompe à chaleur basse température : un réduit trop profond n’apporte rien. Réduit modéré conseillé.', 'Pour certaines maisons, il vaut mieux baisser seulement un peu.', { g: { pts: [0.8, 0.8, 0.8, 0.65, 0.65, 0.65, 0.8, 0.8] }, e: { t: 'Réduit 19 °C' } }],
      ],
    },
    {
      id: 'optimiseur-relance', t: 'L’optimisation de la relance', m: 'optimiseur relance auto-adaptatif anticipation inertie',
      el: {
        h: ['horl', 140, 120, { on: 1 }],
        g: ['graph', 470, 220, { w: 420, h: 220, pts: [0.4, 0.4, 0.4, 0.75, 0.8, 0.8], pts2: [0.4, 0.4, 0.4, 0.4, 0.55, 0.8], n: 1 }],
        so: ['sond', 140, 300, { n: -3 }],
      },
      e: [
        ['Relance à heure fixe', 'Relance toujours à la même heure : trop tôt par temps doux (énergie perdue), trop tard par grand froid (inconfort).', 'Une relance à heure fixe est souvent trop tôt ou trop tard.', {}],
        ['Relance optimisée', 'L’optimiseur calcule l’heure de démarrage selon la température extérieure, intérieure et l’inertie apprise, pour atteindre la consigne pile à l’heure.', 'Le régulateur calcule l’heure de départ selon la météo.', { $r: [['g', 'Juste à l’heure']] }],
        ['Arrêt anticipé', 'Il peut aussi couper avant la fin d’occupation en profitant de l’inertie : économie sans perte de confort.', 'Il peut aussi couper un peu avant la fin, la chaleur reste.', {}],
      ],
    },
    {
      id: 'sonde-ambiance-influence', t: 'L’influence de la sonde d’ambiance', m: 'sonde ambiance influence correction apports gratuits',
      el: {
        pi: ['piece', 400, 220, { w: 520, h: 300 }],
        s: ['soleil', 160, 100, { on: 1 }],
        f: ['fenetre', 220, 200, { n: 1 }],
        t: ['sond', 520, 200, { n: 22 }],
        r: ['rad', 600, 280, { n: 0.8 }],
      },
      e: [
        ['Loi d’eau seule', 'Sans sonde d’ambiance, la loi d’eau ne voit pas les apports gratuits : soleil, occupants, cuisson. La pièce surchauffe.', 'Sans sonde dans la pièce, le chauffage ne voit pas le soleil entrer.', {}],
        ['Avec influence', 'La sonde d’ambiance corrige la température de départ : la pièce trop chaude fait baisser le départ.', 'Avec une sonde dans la pièce, le chauffage baisse quand le soleil chauffe.', { r: { n: 0.3 }, t: { n: 20 } }],
        ['Pièce témoin', 'La sonde doit être dans une pièce représentative, sans robinets thermostatiques qui lutteraient contre elle.', 'On la place dans une pièce qui représente bien le logement.', {}],
      ],
    },
    {
      id: 'programmation-horaire', t: 'La programmation horaire', m: 'programmation horaire hebdomadaire plages confort éco hors gel',
      el: {
        e: ['ecran', 400, 130, { w: 260, t: 'Lundi 06:30 – 22:00' }],
        g: ['graph', 400, 300, { w: 520, h: 140, pts: [0.3, 0.9, 0.9, 0.3, 0.3, 0.9, 0.9, 0.3], n: 1 }],
        h: ['horl', 120, 300, { on: 1 }],
      },
      e: [
        ['Des plages de confort', 'On définit pour chaque jour les plages de confort et les périodes réduites.', 'On indique les heures où vous êtes là.', {}],
        ['Des modes', 'Confort, réduit, hors-gel : hors-gel garde environ 7-8 °C pendant une absence longue pour protéger l’installation.', 'En vacances, le mode hors-gel protège la maison sans gaspiller.', { e: { t: 'Hors-gel 8 °C' }, g: { pts: [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1] } }],
        ['Vérifier l’heure', 'Une heure décalée (changement d’heure, coupure) décale tout le chauffage : contrôler l’horloge du régulateur.', 'Il faut vérifier que l’horloge est à la bonne heure.', { e: { t: '06:30 OK' } }],
      ],
    },
    {
      id: 'arret-ete-ete', t: 'La coupure été automatique', m: 'coupure été seuil non chauffage température extérieure moyenne',
      el: {
        s: ['soleil', 200, 110, { on: 1 }],
        so: ['sond', 200, 280, { n: 19 }],
        c: ['chaud', 560, 230, { on: 0, k: 'cond' }],
        e: ['ecran', 560, 380, { t: 'Été' }],
      },
      e: [
        ['Le seuil de non-chauffage', 'Au-dessus d’une température extérieure moyenne (souvent 16 à 18 °C), la régulation arrête le chauffage automatiquement.', 'Quand il fait doux dehors, le chauffage s’arrête tout seul.', {}],
        ['Une moyenne lissée', 'Le régulateur utilise une température moyennée sur plusieurs heures pour ne pas couper sur un après-midi ensoleillé isolé.', 'Il regarde la moyenne de la journée, pas une seule heure.', {}],
        ['L’eau chaude continue', 'L’eau chaude sanitaire reste produite. Les circulateurs sont dégommés périodiquement.', 'L’eau chaude, elle, continue d’être produite.', { c: { on: 1 }, e: { t: 'ECS seule' } }],
      ],
    },
    {
      id: 'cascade-chaudieres', t: 'La cascade de chaudières', m: 'cascade chaudières séquence permutation puissance modulante',
      el: {
        c1: ['chaud', 200, 220, { on: 1, k: 'cond', s: 0.8 }],
        c2: ['chaud', 400, 220, { on: 0, k: 'cond', s: 0.8 }],
        c3: ['chaud', 600, 220, { on: 0, k: 'cond', s: 0.8 }],
        j: ['jauge', 400, 400, { w: 360, n: 0.3, t: 'Besoin 30 %' }],
      },
      e: [
        ['Une seule en marche', 'Faible besoin : une seule chaudière fonctionne en modulation. Les autres sont arrêtées et isolées hydrauliquement.', 'Quand il faut peu de chaleur, une seule chaudière tourne.', {}],
        ['Ajouter des étages', 'Quand la première atteint sa puissance, la régulation démarre la suivante, puis répartit la puissance.', 'Si on a besoin de plus, la deuxième démarre.', { c2: { on: 1 }, j: { n: 0.65, t: 'Besoin 65 %' } }],
        ['Permuter', 'Le rang de démarrage change régulièrement pour équilibrer les heures de fonctionnement.', 'Elles changent d’ordre régulièrement pour s’user pareil.', { c3: { on: 1 }, j: { n: 0.95, t: 'Besoin 95 %' } }],
      ],
    },
    {
      id: 'gtb-supervision', t: 'La GTB et la supervision', m: 'gtb gtc supervision bus alarmes télégestion bacnet modbus',
      el: {
        ec: ['ecran', 400, 100, { w: 220, t: 'Supervision' }],
        a1: ['auto', 200, 270, { t: 'Chaufferie', on: 1 }],
        a2: ['auto', 400, 270, { t: 'CTA', on: 1 }],
        a3: ['auto', 600, 270, { t: 'Compteurs', on: 1 }],
        b: ['fi', [200, 230, 200, 180, 600, 180, 600, 230], { c: 'bus', v: 1 }],
        b2: ['fi', [400, 130, 400, 230], { c: 'bus', v: 1 }],
      },
      e: [
        ['Relier les automates', 'Un bus de communication (BACnet, Modbus, KNX…) relie les automates des équipements à un poste central.', 'Toutes les machines sont reliées à un écran central.', {}],
        ['Voir et agir', 'On visualise températures, états, consommations et on modifie consignes et horaires à distance.', 'On voit tout et on peut régler à distance.', { $r: [['ec', 'Consignes, horaires']] }],
        ['Les alarmes', 'Un défaut remonte immédiatement au technicien : intervention plus rapide, historiques pour diagnostiquer.', 'Une panne est signalée tout de suite au technicien.', { a2: { on: 0 }, $r: [['a2', 'Défaut remonté']] }],
      ],
    },
    {
      id: 'temperature-limite-retour', t: 'La limitation de température de retour', m: 'limitation retour réseau chaleur condensation delta t',
      el: {
        e: ['ech', 400, 220, { on: 1 }],
        p: ['tu', [80, 160, 360, 160], { c: 'ch', v: 1 }],
        pr: ['tu', [360, 280, 80, 280], { c: 'ti', v: 1 }],
        s: ['sond', 220, 330, { n: 55, a: 1 }],
        v: ['v2', 280, 160, { n: 0.8 }],
      },
      e: [
        ['Un retour trop chaud', 'Sur un réseau de chaleur ou une chaudière à condensation, un retour chaud traduit un débit trop fort ou une mauvaise régulation : rendement dégradé.', 'Si l’eau revient trop chaude, l’énergie est mal utilisée.', {}],
        ['Limiter', 'Une sonde de retour agit sur la vanne : au-dessus du seuil, la vanne se ferme progressivement.', 'Une sonde ferme la vanne quand l’eau revient trop chaude.', { v: { n: 0.45 }, s: { n: 42, a: 0 }, pr: { c: 'fr' } }],
        ['Gain', 'Écart de température plus grand, débit réduit, pompes moins sollicitées et meilleure efficacité de la production.', 'L’eau revient plus froide : l’installation est plus efficace.', {}],
      ],
    },
    {
      id: 'regulateur-terminal', t: 'La régulation pièce par pièce', m: 'régulation terminale pièce par pièce tête électrothermique bus radio',
      el: {
        m: ['maison', 400, 250, { w: 560, h: 280 }],
        p1: ['piece', 260, 250, { w: 200, h: 160, t: 'Bureau' }],
        p2: ['piece', 540, 250, { w: 200, h: 160, t: 'Chambre' }],
        t1: ['thst', 260, 220, { t: '20 °C' }],
        t2: ['thst', 540, 220, { t: '17 °C' }],
        r1: ['rad', 260, 300, { n: 0.9 }],
        r2: ['rad', 540, 300, { n: 0.3 }],
      },
      e: [
        ['Une consigne par pièce', 'Chaque pièce a sa sonde et son actionneur sur l’émetteur, avec sa propre consigne et son propre horaire.', 'Chaque pièce a sa température et ses horaires.', {}],
        ['Moins de surchauffe', 'Les pièces inoccupées sont maintenues plus bas : le gain dépasse souvent 10 % sur le chauffage.', 'Les pièces inutilisées restent plus fraîches : vous économisez.', {}],
        ['Avec la production', 'La demande des pièces remonte au régulateur central qui ajuste la température de départ au strict besoin.', 'La chaudière s’adapte aux pièces qui demandent de la chaleur.', { $r: [['r1', 'Demande remontée']] }],
      ],
    },
    {
      id: 'regulation-terre-plancher', t: 'Réguler un plancher chauffant', m: 'plancher chauffant inertie limiteur sécurité 50 °C loi eau basse',
      el: {
        pl: ['pl', 400, 340, { w: 560, n: 0.6 }],
        v: ['v3', 160, 200, { n: 0.4 }],
        t: ['sond', 260, 200, { n: 35 }],
        s: ['thermo', 640, 200, { n: 35 }],
        pi: ['perso', 450, 230, { n: 0.5 }],
      },
      e: [
        ['Basse température', 'Le plancher chauffe avec une eau entre 25 et 40 °C : une loi d’eau à faible pente est nécessaire.', 'Le plancher chauffant fonctionne avec de l’eau tiède.', {}],
        ['La sécurité de surchauffe', 'Un thermostat de sécurité coupe le circulateur si le départ dépasse environ 50 °C pour protéger la dalle et les revêtements.', 'Une sécurité coupe si l’eau devient trop chaude.', { t: { n: 52, a: 1 }, s: { n: 52 } }],
        ['Une grande inertie', 'La dalle réagit lentement : éviter les gros réduits de nuit, préférer une régulation stable et des consignes modérées.', 'Le sol met du temps à chauffer : on évite les grands changements.', { t: { n: 33, a: 0 }, s: { n: 33 } }],
      ],
    },
    {
      id: 'antipompage-tempo', t: 'Les temporisations anti-court-cycle', m: 'temporisation anti court cycle délai redémarrage compresseur brûleur',
      el: {
        h: ['horl', 160, 200, { on: 1 }],
        c: ['comp', 420, 200, { on: 1 }],
        g: ['graph', 420, 360, { w: 420, h: 80, pts: [1, 0, 1, 0, 1, 0, 1, 0], n: 1 }],
        e: ['ecran', 640, 200, { t: 'Attente 5 min' }],
      },
      e: [
        ['Les marches trop courtes', 'Démarrages et arrêts rapprochés usent compresseurs et brûleurs et dégradent le rendement.', 'Une machine qui s’allume et s’éteint sans arrêt s’use vite.', {}],
        ['Imposer des durées', 'La régulation impose une durée minimale de marche, une durée minimale d’arrêt et un nombre maximal de démarrages par heure.', 'On impose un temps minimum de marche et d’arrêt.', { g: { pts: [1, 1, 1, 0, 0, 1, 1, 1] } }],
        ['À ne pas supprimer', 'Ces temporisations sont des protections : les shunter pour « aller plus vite » au dépannage abîme la machine.', 'Ces délais protègent la machine, il ne faut pas les supprimer.', {}],
      ],
    },
  ],
};
