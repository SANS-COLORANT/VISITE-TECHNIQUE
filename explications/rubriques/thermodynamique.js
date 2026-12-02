// Rubrique : thermodynamique pour le terrain.
export default {
  id: 'thermodynamique',
  titre: 'Thermodynamique',
  icone: 'temperature',
  resume: 'Cycle frigorifique, diagramme enthalpique, Carnot, fluides et échanges.',
  fiches: [
    {
      id: 'thermo-premier-principe', t: 'Rien ne se perd', m: 'premier principe conservation énergie bilan entrée sortie',
      el: {
        a: ['fleche', 160, 230, { dx: 140, dy: 0, c: '#E67E22', on: 1 }],
        b: ['boite', 400, 230, { w: 160, h: 140, t: 'Système' }],
        c: ['fleche', 500, 230, { dx: 140, dy: 0, c: '#E67E22', on: 1 }],
      },
      e: [
        ['La conservation', 'L’énergie ne disparaît pas, elle change de forme.', 'L’énergie ne disparaît jamais.', {}],
        ['Le bilan', 'Ce qui entre = ce qui sort + ce qui est stocké.', 'Ce qui entre ressort ou reste stocké.', {}],
        ['Pour une PAC', 'Chaleur rendue = chaleur captée + travail du compresseur.', 'Une PAC rend la chaleur captée plus l’électricité.', {}],
      ],
    },
    {
      id: 'thermo-second-principe', t: 'La chaleur va du chaud au froid', m: 'second principe chaleur sens chaud froid travail pompe',
      el: {
        a: ['thermo', 200, 230, { n: 60 }],
        b: ['thermo', 600, 230, { n: 10 }],
        f: ['fleche', 280, 230, { dx: 240, dy: 0, c: '#E67E22', on: 1 }],
        c: ['comp', 400, 380, { on: 0 }],
      },
      e: [
        ['Le sens naturel', 'La chaleur passe spontanément du chaud vers le froid.', 'La chaleur va toujours du chaud au froid.', {}],
        ['Remonter', 'Pour l’inverse, il faut fournir du travail.', 'Pour l’inverse, il faut un moteur.', { c: { on: 1 }, f: { dx: -240 } }],
        ['C’est la PAC', 'Le compresseur fait remonter la chaleur.', 'C’est ce que fait une pompe à chaleur.', {}],
      ],
    },
    {
      id: 'cop-carnot', t: 'Le COP maximal', m: 'carnot cop théorique écart températures limite',
      el: {
        a: ['thermo', 200, 230, { n: 35 }],
        b: ['thermo', 600, 230, { n: 0 }],
        x: ['boite', 400, 380, { w: 300, h: 40, t: 'COP max = Tc / (Tc - Tf)' }],
      },
      e: [
        ['La limite', 'Aucune machine ne fait mieux que le COP de Carnot.', 'Il existe un maximum impossible à dépasser.', {}],
        ['L’écart', 'Plus l’écart de température est faible, plus il est élevé.', 'Moins d’écart, meilleur rendement.', {}],
        ['La réalité', 'Une PAC réelle atteint environ la moitié de cette limite.', 'Une vraie PAC fait environ la moitié.', {}],
      ],
    },
    {
      id: 'diagramme-enthalpique', t: 'Le diagramme enthalpique', m: 'diagramme enthalpique mollier pression enthalpie cycle',
      el: {
        g: ['graph', 400, 230, { w: 480, h: 300, pts: [0.2, 0.6, 0.8, 0.8, 0.2] }],
        p: ['txt', 140, 100, { t: 'Pression', s: 13 }],
        h: ['txt', 640, 400, { t: 'Enthalpie', s: 13 }],
      },
      e: [
        ['Les axes', 'Pression verticale, enthalpie horizontale.', 'Un graphique avec pression et énergie.', {}],
        ['La cloche', 'Sous la cloche, le fluide est en mélange liquide-vapeur.', 'Une courbe montre où le fluide bout.', {}],
        ['Le cycle', 'Le cycle frigorifique s’y dessine comme un quadrilatère.', 'Le cycle se dessine dessus.', {}],
      ],
    },
    {
      id: 'detente-isenthalpique', t: 'Pourquoi le détendeur refroidit', m: 'détente détendeur pression chute vaporisation partielle froid',
      el: {
        a: ['fl', [100, 230, 340, 230], { c: 'hpl', v: 1 }],
        d: ['det', 400, 230, { n: 0.5 }],
        b: ['fl', [460, 230, 700, 230], { c: 'bpl', v: 1 }],
        t: ['thermo', 600, 120, { n: -5 }],
      },
      e: [
        ['La chute de pression', 'Le liquide passe brutalement en basse pression.', 'La pression chute d’un coup.', {}],
        ['Une partie bout', 'Une fraction se vaporise et prend sa chaleur au reste.', 'Une partie bout et refroidit le reste.', {}],
        ['Le résultat', 'Un mélange froid entre dans l’évaporateur.', 'Le fluide ressort très froid.', {}],
      ],
    },
    {
      id: 'pression-saturation', t: 'Pression et température liées', m: 'pression saturation température ébullition fluide frigorigène tableau',
      el: {
        m: ['mano', 260, 230, { n: 0.5, mx: 1, t: 'bar' }],
        t: ['thermo', 520, 230, { n: 5 }],
        x: ['boite', 400, 400, { w: 260, h: 36, t: 'P ↔ T saturation' }],
      },
      e: [
        ['En ébullition', 'Tant qu’il bout, un fluide a une température fixée par sa pression.', 'Quand il bout, pression et température sont liées.', {}],
        ['La lecture', 'Le manomètre frigorifique affiche la température correspondante.', 'Le manomètre donne aussi la température.', {}],
        ['Le diagnostic', 'On compare cette température aux mesures réelles.', 'On compare avec la vraie température.', {}],
      ],
    },
    {
      id: 'glissement-temperature', t: 'Le glissement de température', m: 'glissement température fluide zéotrope mélange r407c',
      el: {
        e: ['evap', 400, 230, { on: 1, n: 0.5 }],
        a: ['thermo', 220, 230, { n: -4 }],
        b: ['thermo', 580, 230, { n: 1 }],
      },
      e: [
        ['Un mélange', 'Certains fluides sont des mélanges de plusieurs composants.', 'Certains fluides sont des mélanges.', {}],
        ['Le glissement', 'Leur température change pendant l’ébullition.', 'Leur température varie en bouillant.', {}],
        ['La charge', 'Ils se chargent en phase liquide pour garder la composition.', 'On les charge en liquide.', {}],
      ],
    },
    {
      id: 'chaleur-massique', t: 'La chaleur massique', m: 'chaleur massique capacité thermique eau air 4,18',
      el: {
        a: ['cuve', 260, 260, { n: 0.6, c: 'ch', s: 0.6 }],
        b: ['boite', 540, 260, { w: 160, h: 160, t: 'Air' }],
        x: ['txt', 400, 100, { t: 'Eau 4,18 / Air 1 kJ/kg·K', s: 13 }],
      },
      e: [
        ['La définition', 'L’énergie pour chauffer 1 kg de 1 degré.', 'L’énergie pour chauffer un kilo d’un degré.', {}],
        ['L’eau', 'L’eau en demande quatre fois plus que l’air à masse égale.', 'L’eau stocke beaucoup de chaleur.', { a: { a: 1 } }],
        ['Pourquoi l’eau', 'C’est pour ça qu’on transporte la chaleur avec de l’eau.', 'C’est pour ça qu’on chauffe à l’eau.', { a: { a: 0 } }],
      ],
    },
    {
      id: 'echange-contre-courant', t: 'L’échange à contre-courant', m: 'contre-courant co-courant échangeur efficacité températures',
      el: {
        a: ['tu', [100, 180, 700, 180], { c: 'ch', v: 1 }],
        b: ['tu', [700, 280, 100, 280], { c: 'fr', v: 1 }],
        x: ['ech', 400, 230, { on: 1 }],
      },
      e: [
        ['Les sens opposés', 'Les deux fluides circulent en sens inverse.', 'Les deux fluides vont en sens opposé.', {}],
        ['L’efficacité', 'L’écart reste régulier sur toute la longueur.', 'L’échange est plus efficace.', {}],
        ['Le gain', 'Le fluide froid peut sortir plus chaud que le chaud ne sort.', 'Le fluide froid peut sortir très chaud.', {}],
      ],
    },
    {
      id: 'pincement-echangeur', t: 'Le pincement', m: 'pincement échangeur écart minimal température approche',
      el: {
        g: ['graph', 400, 200, { w: 420, h: 200, pts: [0.8, 0.6, 0.45, 0.4] }],
        a: ['thermo', 200, 380, { n: 45 }],
        b: ['thermo', 600, 380, { n: 42 }],
      },
      e: [
        ['L’écart minimal', 'Le plus petit écart de température entre les deux fluides.', 'Le plus petit écart entre les deux fluides.', {}],
        ['Grand échangeur', 'Un faible pincement demande une grande surface.', 'Un petit écart demande un grand échangeur.', {}],
        ['Encrassement', 'Un pincement qui grandit révèle un échangeur encrassé.', 'S’il augmente, l’échangeur s’encrasse.', {}],
      ],
    },
    {
      id: 'travail-compression', t: 'Le travail de compression', m: 'travail compression taux compression consommation compresseur',
      el: {
        c: ['comp', 400, 230, { on: 1 }],
        a: ['mano', 200, 230, { n: 0.2, mx: 1 }],
        b: ['mano', 600, 230, { n: 0.8, mx: 1 }],
      },
      e: [
        ['Le taux', 'Rapport entre pression de refoulement et d’aspiration.', 'Le compresseur fait monter la pression.', {}],
        ['La consommation', 'Plus le taux est élevé, plus le compresseur consomme.', 'Plus il monte haut, plus il consomme.', {}],
        ['Réduire', 'Condenseur propre, évaporateur propre : taux plus faible.', 'Des échangeurs propres réduisent l’effort.', { b: { n: 0.6 } }],
      ],
    },
    {
      id: 'titre-vapeur', t: 'Le titre en vapeur', m: 'titre vapeur mélange liquide vapeur proportion',
      el: {
        e: ['evap', 400, 230, { on: 1, n: 0.5 }],
        b: ['bulles', 300, 230, { on: 1 }],
        j: ['jauge', 400, 380, { w: 260, n: 0.3 }],
      },
      e: [
        ['La proportion', 'Part de vapeur dans le mélange.', 'La part de gaz dans le mélange.', {}],
        ['À l’entrée', 'Après détente, environ un quart de vapeur.', 'À l’entrée, un peu de gaz.', {}],
        ['À la sortie', 'Le fluide doit être entièrement vaporisé.', 'À la sortie, tout est devenu gaz.', { j: { n: 1 } }],
      ],
    },
    {
      id: 'frigorie-kw-froid', t: 'Frigories et kW froid', m: 'frigorie kw froid puissance frigorifique unité btu',
      el: {
        u: ['ue', 260, 230, { on: 1 }],
        a: ['boite', 540, 160, { w: 220, h: 40, t: '1 kW = 860 fg/h' }],
        b: ['boite', 540, 300, { w: 220, h: 40, t: '1 kW ≈ 3 400 BTU/h' }],
      },
      e: [
        ['La même chose', 'La puissance frigorifique s’exprime en kW.', 'Le froid se mesure aussi en kW.', {}],
        ['Les anciennes unités', 'Frigories par heure et BTU restent dans les catalogues.', 'D’anciennes unités existent encore.', {}],
        ['Convertir', 'Toujours ramener en kW pour comparer.', 'On convertit tout en kW.', {}],
      ],
    },
    {
      id: 'chaleur-latente-condenseur', t: 'Où le condenseur rejette', m: 'condenseur désurchauffe condensation sous-refroidissement zones',
      el: {
        k: ['cond', 400, 230, { on: 1 }],
        a: ['txt', 220, 140, { t: 'Désurchauffe', s: 13 }],
        b: ['txt', 400, 140, { t: 'Condensation', s: 13 }],
        c: ['txt', 580, 140, { t: 'Sous-refroid.', s: 13 }],
      },
      e: [
        ['Trois zones', 'Le gaz chaud se refroidit, se condense, puis le liquide se refroidit.', 'Le gaz refroidit, devient liquide, puis refroidit encore.', {}],
        ['La plus grosse', 'La condensation rejette la majeure partie de la chaleur.', 'C’est la condensation qui rejette le plus.', { b: { a: 1 } }],
        ['Récupérer', 'La désurchauffe peut chauffer de l’eau très chaude.', 'Le début peut chauffer de l’eau.', { b: { a: 0 }, a: { a: 1 } }],
      ],
    },
    {
      id: 'effet-frigorifique', t: 'L’effet frigorifique', m: 'effet frigorifique enthalpie évaporateur débit massique puissance',
      el: {
        e: ['evap', 300, 230, { on: 1, n: 0.5 }],
        d: ['debm', 540, 230, { on: 1, t: 'kg/s' }],
        x: ['boite', 400, 380, { w: 280, h: 36, t: 'P = débit × Δh' }],
      },
      e: [
        ['Par kilo', 'L’énergie absorbée par chaque kilo de fluide dans l’évaporateur.', 'Chaque kilo de fluide absorbe de la chaleur.', {}],
        ['Le débit', 'Multiplié par le débit, il donne la puissance froid.', 'Avec le débit, on obtient la puissance.', {}],
        ['La charge', 'Un manque de fluide réduit le débit et la puissance.', 'Moins de fluide, moins de froid.', { d: { a: 1 } }],
      ],
    },
    {
      id: 'cycle-reel-ideal', t: 'Cycle réel ou idéal', m: 'cycle réel idéal pertes frottements échauffement compresseur',
      el: {
        g: ['graph', 400, 220, { w: 420, h: 220, pts: [0.3, 0.7, 0.75, 0.3] }],
        a: ['boite', 200, 400, { w: 160, h: 36, t: 'Idéal' }],
        b: ['boite', 600, 400, { w: 160, h: 36, t: 'Réel' }],
      },
      e: [
        ['L’idéal', 'Sans pertes, sans frottements, échanges parfaits.', 'Sur le papier, tout est parfait.', {}],
        ['Le réel', 'Pertes de charge, échauffements, compression imparfaite.', 'En vrai, il y a des pertes.', { b: { a: 1 } }],
        ['L’intérêt', 'L’écart montre où gagner en performance.', 'L’écart montre où s’améliorer.', { b: { a: 0 } }],
      ],
    },
  ],
};
