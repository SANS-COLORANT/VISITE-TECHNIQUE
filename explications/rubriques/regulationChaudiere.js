// Rubrique : régulation des chaudières et générateurs.
export default {
  id: 'regulationChaudiere',
  titre: 'Régler une chaudière',
  icone: 'regulation',
  resume: 'Modulation, anti-court-cycle, cascade, priorité ECS, températures mini et maxi.',
  fiches: [
    {
      id: 'regch-modulation-plage', t: 'La plage de modulation', m: 'modulation plage puissance minimale maximale brûleur chaudière',
      el: {
        c: ['chaud', 240, 260, { on: 1, k: 'gaz', s: 0.6 }],
        f: ['flam', 240, 330, { on: 1 }],
        j: ['jauge', 540, 230, { w: 240, n: 0.3, t: '20 % à 100 %' }],
      },
      e: [
        ['Moduler', 'Le brûleur ajuste sa puissance au besoin.', 'La flamme s’adapte au besoin.', {}],
        ['La puissance mini', 'Plus elle est basse, moins la chaudière fait de cycles.', 'Une chaudière qui descend bas s’arrête moins.', {}],
        ['Le surdimensionnement', 'Trop puissante, même au minimum elle cycle.', 'Trop puissante, elle s’allume et s’éteint sans cesse.', { j: { n: 0.6 } }],
      ],
    },
    {
      id: 'regch-anti-court-cycle', t: 'La temporisation anti-court-cycle', m: 'anti court cycle temporisation redémarrage brûleur réglage',
      el: {
        c: ['chaud', 240, 260, { on: 0, k: 'gaz', s: 0.6 }],
        h: ['horl', 500, 160, { on: 1 }],
        g: ['graph', 500, 330, { w: 240, h: 100, pts: [0.8, 0.1, 0.1, 0.8] }],
      },
      e: [
        ['Le problème', 'Des démarrages trop fréquents usent et consomment.', 'Trop de démarrages usent la chaudière.', {}],
        ['La temporisation', 'Un délai minimum est imposé avant un nouveau démarrage.', 'On impose une pause entre deux démarrages.', {}],
        ['Le réglage', 'Quelques minutes, selon l’installation.', 'Quelques minutes suffisent souvent.', { c: { on: 1 } }],
      ],
    },
    {
      id: 'regch-temperature-maxi', t: 'Limiter la température maximale', m: 'température maximale départ plancher chauffant limite réglage',
      el: {
        c: ['chaud', 200, 260, { on: 1, k: 'gaz', s: 0.5 }],
        t: ['thermo', 420, 160, { n: 45 }],
        p: ['pl', 560, 320, { w: 220, n: 0.5 }],
      },
      e: [
        ['Protéger', 'Un plancher chauffant ne supporte pas une eau trop chaude.', 'Un plancher ne doit pas être trop chaud.', {}],
        ['Le réglage', 'Température maximale de départ limitée dans la chaudière.', 'On limite la température dans la chaudière.', {}],
        ['La sécurité', 'Un thermostat de sécurité coupe en plus la pompe.', 'Une sécurité coupe si ça chauffe trop.', {}],
      ],
    },
    {
      id: 'regch-priorite-ecs', t: 'La priorité eau chaude', m: 'priorité ecs ballon chauffage coupure temporaire vanne directionnelle',
      el: {
        c: ['chaud', 200, 260, { on: 1, k: 'gaz', s: 0.5 }],
        v: ['v3', 400, 260, { n: 1 }],
        b: ['cuve', 600, 160, { n: 0.6, c: 'ecs', s: 0.5 }],
        r: ['rad', 600, 360, { n: 0.5 }],
      },
      e: [
        ['Le principe', 'Pendant le réchauffage du ballon, le chauffage est suspendu.', 'Quand le ballon chauffe, les radiateurs attendent.', {}],
        ['La raison', 'Toute la puissance va à l’eau chaude : réchauffage rapide.', 'Le ballon chauffe plus vite.', {}],
        ['Sans gêne', 'Coupure courte : la maison ne refroidit pas.', 'La coupure est courte.', { v: { n: 0 } }],
      ],
    },
    {
      id: 'regch-cascade', t: 'Les chaudières en cascade', m: 'cascade chaudières permutation rotation puissance appoint',
      el: {
        a: ['chaud', 200, 260, { on: 1, k: 'gaz', s: 0.5 }],
        b: ['chaud', 400, 260, { on: 0, k: 'gaz', s: 0.5 }],
        c: ['chaud', 600, 260, { on: 0, k: 'gaz', s: 0.5 }],
        r: ['reg', 400, 100, { n: 0.5 }],
      },
      e: [
        ['Démarrer au besoin', 'Les chaudières s’ajoutent quand la demande monte.', 'Les chaudières s’allument selon le besoin.', {}],
        ['La rotation', 'L’ordre change pour répartir l’usure.', 'Elles se relaient pour s’user pareil.', { a: { on: 0 }, b: { on: 1 } }],
        ['Le secours', 'Une chaudière en panne ne coupe pas le chauffage.', 'Si une tombe en panne, les autres continuent.', { c: { on: 1 } }],
      ],
    },
    {
      id: 'regch-retour-minimum', t: 'La température de retour minimale', m: 'température retour minimale chaudière fonte condensation corrosion recyclage',
      el: {
        c: ['chaud', 220, 260, { on: 1, k: 'fioul', s: 0.5 }],
        t: ['thermo', 420, 360, { n: 50 }],
        p: ['pomp', 560, 360, { on: 1 }],
      },
      e: [
        ['Une chaudière classique', 'Un retour trop froid fait condenser des fumées acides.', 'Une eau trop froide abîme la chaudière.', {}],
        ['La protection', 'Pompe de recyclage ou vanne mélangeuse relève le retour.', 'On réchauffe l’eau avant qu’elle rentre.', { p: { a: 1 } }],
        ['À l’inverse', 'Une chaudière à condensation recherche un retour froid.', 'Une chaudière à condensation aime l’eau froide.', { p: { a: 0 } }],
      ],
    },
    {
      id: 'regch-post-circulation', t: 'La post-circulation', m: 'post circulation pompe après arrêt brûleur chaleur résiduelle',
      el: {
        c: ['chaud', 240, 260, { on: 0, k: 'gaz', s: 0.6 }],
        p: ['pomp', 480, 260, { on: 1, v: 1 }],
        h: ['horl', 640, 140, { on: 1 }],
      },
      e: [
        ['Après l’arrêt', 'Le corps de chauffe reste chaud.', 'La chaudière est encore chaude.', {}],
        ['La pompe continue', 'Quelques minutes pour évacuer cette chaleur.', 'La pompe tourne encore un peu.', {}],
        ['Le gain', 'Pas de surchauffe et chaleur récupérée.', 'On récupère cette chaleur.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'regch-mode-ete', t: 'Le mode été', m: 'mode été chaudière eau chaude seule chauffage arrêt',
      el: {
        c: ['chaud', 240, 260, { on: 1, k: 'gaz', s: 0.6 }],
        s: ['soleil', 520, 100, { on: 1 }],
        r: ['rad', 520, 300, { n: 0 }],
      },
      e: [
        ['L’été', 'Seule l’eau chaude sanitaire est produite.', 'L’été, seulement l’eau chaude.', {}],
        ['Le basculement', 'Manuel ou automatique selon la température extérieure.', 'On bascule à la main ou automatiquement.', {}],
        ['Le dégommage', 'La pompe tourne brièvement pour ne pas se bloquer.', 'La pompe tourne un peu pour ne pas se gripper.', {}],
      ],
    },
    {
      id: 'regch-hors-gel', t: 'La protection hors gel', m: 'hors gel chaudière pompe température seuil maison vide',
      el: {
        c: ['chaud', 240, 260, { on: 1, k: 'gaz', s: 0.6 }],
        t: ['thermo', 500, 160, { n: 5 }],
        p: ['pomp', 500, 320, { on: 1 }],
      },
      e: [
        ['Le seuil', 'Sous quelques degrés, la chaudière se protège.', 'Quand il gèle, la chaudière se protège.', {}],
        ['L’action', 'Pompe puis brûleur démarrent pour réchauffer l’eau.', 'Elle se met en marche un peu.', {}],
        ['La condition', 'Alimentation électrique et gaz maintenus.', 'Il faut laisser le courant et le gaz.', {}],
      ],
    },
    {
      id: 'regch-puissance-chauffage-reglee', t: 'Régler la puissance chauffage', m: 'réglage puissance chauffage maximale chaudière adapter besoin',
      el: {
        c: ['chaud', 240, 260, { on: 1, k: 'gaz', s: 0.6 }],
        e: ['ecran', 500, 160, { t: 'P max 12 kW' }],
        m: ['maison', 540, 330, { w: 200, h: 140, n: 0.5 }],
      },
      e: [
        ['Adapter', 'La puissance maximale chauffage peut être réduite au besoin.', 'On limite la puissance au besoin réel.', {}],
        ['L’effet', 'Cycles plus longs, meilleur rendement.', 'La chaudière tourne plus régulièrement.', {}],
        ['L’ECS', 'La puissance eau chaude reste souvent maximale.', 'L’eau chaude garde toute sa puissance.', {}],
      ],
    },
    {
      id: 'regch-pente-courbe-lecture', t: 'Lire une courbe de chauffe', m: 'courbe chauffe pente lecture température extérieure départ',
      el: {
        g: ['graph', 400, 200, { w: 420, h: 240, pts: [0.2, 0.4, 0.6, 0.8] }],
        a: ['thermo', 180, 400, { n: -5 }],
        b: ['thermo', 620, 400, { n: 55 }],
      },
      e: [
        ['Les axes', 'Température extérieure en abscisse, départ en ordonnée.', 'Plus il fait froid, plus l’eau est chaude.', {}],
        ['Le point', 'À -5 °C dehors, la chaudière vise 55 °C.', 'À -5 °C dehors, 55 °C dans les radiateurs.', {}],
        ['Ajuster', 'Pente si ça dérive par grand froid, décalage si c’est constant.', 'On ajuste selon le ressenti.', {}],
      ],
    },
    {
      id: 'regch-influence-ambiance', t: 'L’influence de la sonde d’ambiance', m: 'influence ambiance sonde intérieure correction courbe apports',
      el: {
        s: ['sond', 200, 230, { n: 21 }],
        r: ['reg', 420, 230, { n: 0.5 }],
        c: ['chaud', 620, 260, { on: 1, k: 'gaz', s: 0.5 }],
      },
      e: [
        ['La correction', 'La sonde intérieure corrige la courbe.', 'La sonde dans la maison corrige.', {}],
        ['Les apports', 'Soleil ou cuisson : la chaudière baisse.', 'Avec du soleil, la chaudière baisse.', { s: { n: 22 } }],
        ['Le réglage', 'Un facteur règle la force de cette correction.', 'On règle la force de cette correction.', {}],
      ],
    },
    {
      id: 'regch-relance-matinale', t: 'La relance du matin', m: 'relance matin optimisation démarrage anticipé programmation',
      el: {
        h: ['horl', 200, 230, { on: 1 }],
        g: ['graph', 460, 230, { w: 300, h: 160, pts: [0.3, 0.3, 0.8, 0.7] }],
        t: ['thermo', 680, 230, { n: 20 }],
      },
      e: [
        ['Anticiper', 'Le chauffage démarre avant l’heure de confort.', 'Le chauffage démarre avant le réveil.', {}],
        ['L’optimisation', 'Le régulateur apprend le temps de relance nécessaire.', 'Le régulateur apprend combien de temps il faut.', {}],
        ['La puissance', 'Une relance forte peut demander toute la puissance.', 'Le matin, la chaudière chauffe fort.', {}],
      ],
    },
    {
      id: 'regch-defaut-allumage', t: 'Le défaut d’allumage', m: 'défaut allumage mise sécurité ionisation électrode gaz réarmement',
      el: {
        c: ['chaud', 240, 260, { on: 0, k: 'gaz', s: 0.6 }],
        e: ['ecran', 500, 160, { t: 'Défaut' }],
        f: ['flam', 240, 330, { on: 0 }],
      },
      e: [
        ['Pas de flamme', 'La chaudière n’a pas détecté de flamme après l’allumage.', 'La flamme ne s’est pas allumée.', {}],
        ['Les causes', 'Gaz absent, électrode encrassée, ionisation faible.', 'Pas de gaz ou pièce sale.', {}],
        ['Ne pas insister', 'Plusieurs réarmements sans succès : appeler un technicien.', 'Après deux essais, on appelle.', {}],
      ],
    },
    {
      id: 'regch-thermostat-on-off', t: 'Thermostat tout ou rien sur chaudière modulante', m: 'thermostat on off chaudière modulante opentherm communication',
      el: {
        t: ['thst', 200, 230, { on: 1 }],
        c: ['chaud', 520, 260, { on: 1, k: 'gaz', s: 0.6 }],
        l: ['fi', [240, 230, 460, 230], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Le tout ou rien', 'Le thermostat ne dit que marche ou arrêt.', 'Le thermostat dit seulement marche ou arrêt.', {}],
        ['La perte', 'La chaudière ne peut pas adapter finement sa puissance.', 'La chaudière ne peut pas bien moduler.', {}],
        ['Le mieux', 'Un thermostat communicant transmet une consigne d’eau.', 'Un thermostat qui communique fait mieux.', {}],
      ],
    },
    {
      id: 'regch-relever-parametres', t: 'Relever les paramètres', m: 'paramètres chaudière relevé menu technicien sauvegarde',
      el: {
        e: ['ecran', 260, 230, { t: 'Menu' }],
        c: ['chaud', 520, 260, { on: 1, k: 'gaz', s: 0.6 }],
        x: ['boite', 260, 380, { w: 200, h: 40, t: 'Fiche' }],
      },
      e: [
        ['Avant de modifier', 'Noter les valeurs existantes.', 'On note les réglages avant de toucher.', {}],
        ['Modifier un à un', 'Un réglage à la fois pour en voir l’effet.', 'On change un réglage à la fois.', {}],
        ['Consigner', 'Laisser une fiche des réglages près de la chaudière.', 'On laisse une fiche près de la chaudière.', {}],
      ],
    },
  ],
};
