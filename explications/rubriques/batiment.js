// Rubrique : bâtiment et enveloppe.
export default {
  id: 'batiment',
  titre: 'Bâtiment et confort',
  icone: 'building',
  resume: 'Isolation, ponts thermiques, étanchéité à l’air, humidité, confort et rénovation.',
  fiches: [
    {
      id: 'deperditions-maison', t: 'Par où part la chaleur', m: 'déperditions toit murs fenêtres plancher ventilation répartition',
      el: {
        ma: ['maison', 400, 260, { w: 440, h: 260, n: 0.6 }],
        t: ['fleche', 400, 110, { dx: 0, dy: -70, c: '#E0452F', on: 1, t: 'Toit 25-30 %' }],
        m: ['fleche', 620, 260, { dx: 120, dy: 0, c: '#E0452F', on: 1, t: 'Murs 20-25 %' }],
        f: ['fleche', 180, 260, { dx: -120, dy: 0, c: '#E0452F', on: 1, t: 'Fenêtres 10-15 %' }],
        s: ['fleche', 400, 400, { dx: 0, dy: 50, c: '#E0452F', on: 1, t: 'Sol 7-10 %' }],
      },
      e: [
        ['Une maison non isolée', 'Dans une maison ancienne non isolée, la toiture est souvent le premier poste de pertes, suivie des murs et du renouvellement d’air.', 'Dans une vieille maison, la chaleur s’échappe surtout par le toit.', {}],
        ['Les autres fuites', 'Fenêtres, plancher bas, ponts thermiques et ventilation se partagent le reste.', 'Elle part aussi par les murs, les fenêtres et le sol.', {}],
        ['Prioriser', 'Isoler d’abord la toiture, souvent le meilleur rapport coût-gain, puis traiter les autres postes de façon cohérente.', 'On commence souvent par isoler le toit.', { t: { t: 'Toit isolé' } }],
      ],
    },
    {
      id: 'pont-thermique', t: 'Le pont thermique', m: 'pont thermique jonction plancher mur isolation intérieure condensation',
      el: {
        m: ['mur', 400, 230, { w: 60, h: 300, k: 'beton,iso', n: 0.2 }],
        p: ['mur', 270, 230, { w: 200, h: 30, k: 'beton', n: 0.8 }],
        f: ['fleche', 380, 230, { dx: 160, dy: 0, c: '#E0452F', on: 1 }],
        g: ['goutte', 300, 260, { on: 0, n: 2, h: 30 }],
      },
      e: [
        ['Une rupture d’isolant', 'Là où l’isolant est interrompu (jonction plancher-mur, refend, tableau de fenêtre), la chaleur s’échappe plus vite.', 'Là où l’isolant s’arrête, la chaleur fuit.', {}],
        ['Une paroi froide', 'La surface intérieure y est plus froide : risque de condensation et de moisissures en angle.', 'Ces zones sont froides et peuvent moisir.', { g: { on: 1 } }],
        ['Traiter', 'Isolation par l’extérieur, rupteurs de ponts thermiques, retours d’isolant en tableau.', 'L’isolation par l’extérieur supprime la plupart de ces fuites.', { g: { on: 0 }, p: { n: 0.2 } }],
      ],
    },
    {
      id: 'ite-iti', t: 'Isoler par l’intérieur ou l’extérieur', m: 'ite iti isolation thermique extérieur intérieur inertie surface',
      el: {
        a: ['mur', 250, 230, { w: 100, h: 260, k: 'iso,beton', n: 0.2 }],
        b: ['mur', 560, 230, { w: 100, h: 260, k: 'beton,iso', n: 0.2 }],
        la: ['txt', 250, 390, { t: 'Par l’intérieur', s: 14 }],
        lb: ['txt', 560, 390, { t: 'Par l’extérieur', s: 14 }],
      },
      e: [
        ['Par l’intérieur', 'Moins cher, mais réduit la surface habitable, coupe l’inertie des murs et laisse des ponts thermiques aux planchers.', 'Isoler par l’intérieur est moins cher mais réduit la surface.', {}],
        ['Par l’extérieur', 'Supprime la plupart des ponts thermiques, garde l’inertie intérieure et la surface. Plus cher, modifie la façade.', 'Isoler par l’extérieur est plus efficace mais plus cher.', {}],
        ['Choisir', 'Contraintes de façade, budget, occupation pendant les travaux et état du mur orientent la solution.', 'Le choix dépend du bâtiment et du budget.', {}],
      ],
    },
    {
      id: 'etancheite-air', t: 'L’étanchéité à l’air', m: 'étanchéité air infiltrations test porte soufflante n50 q4',
      el: {
        ma: ['maison', 400, 260, { w: 440, h: 260 }],
        v: ['vent', 200, 300, { on: 1, k: 'axial' }],
        f1: ['fu', [560, 200, 660, 160], { c: 'ai', v: 1 }],
        f2: ['fu', [520, 330, 640, 380], { c: 'ai', v: 1 }],
        e: ['ecran', 680, 260, { t: 'Q4 = 1,2' }],
      },
      e: [
        ['Les fuites d’air', 'Passages de gaines, coffres de volets, jonctions de menuiseries : l’air froid s’infiltre de façon incontrôlée.', 'L’air froid entre par de petites fuites partout.', {}],
        ['Le test', 'Une porte soufflante met le bâtiment en dépression ; on mesure le débit de fuite et on localise les défauts.', 'Un gros ventilateur mesure les fuites de la maison.', {}],
        ['Étanche et ventilé', 'Un bâtiment étanche doit avoir une ventilation maîtrisée : on contrôle l’air au lieu de le subir.', 'Une maison étanche doit être bien ventilée.', { f1: { v: 0 }, f2: { v: 0 }, e: { t: 'Q4 = 0,6' } }],
      ],
    },
    {
      id: 'condensation-paroi', t: 'La condensation sur les murs', m: 'condensation mur moisissure point rosée paroi froide ventilation',
      el: {
        pi: ['piece', 400, 240, { w: 520, h: 300, t: 'Chambre' }],
        m: ['mur', 160, 240, { w: 40, h: 280, k: 'beton', n: 0 }],
        g: ['goutte', 200, 200, { on: 1, n: 3, h: 60 }],
        pa: ['part', 200, 330, { on: 1, w: 40, h: 50, n: 0.6, c: '#3B5A3B' }],
        e: ['ecran', 560, 160, { t: 'HR 75 %' }],
      },
      e: [
        ['Le mécanisme', 'L’air intérieur humide touche une paroi plus froide que son point de rosée : l’eau condense.', 'L’humidité se dépose sur les murs froids.', {}],
        ['Les moisissures', 'Une surface humide en permanence se couvre de moisissures, surtout derrière les meubles et dans les angles.', 'Des moisissures apparaissent dans les coins.', {}],
        ['Les solutions', 'Ventiler, chauffer régulièrement, isoler la paroi pour réchauffer sa surface, décoller les meubles des murs froids.', 'On ventile, on chauffe et on isole.', { g: { on: 0 }, pa: { on: 0 }, e: { t: 'HR 50 %' }, m: { k: 'beton,iso' } }],
      ],
    },
    {
      id: 'remontees-capillaires', t: 'Les remontées capillaires', m: 'remontées capillaires humidité mur ancien salpêtre enduit ciment',
      el: {
        sl: ['sol', 400, 400, { w: 800, h: 120 }],
        m: ['mur', 400, 250, { w: 80, h: 240, k: 'pierre', n: 0 }],
        g: ['part', 400, 320, { on: 1, w: 70, h: 100, n: 0.5, c: '#5A8BB5' }],
        x: ['boite', 640, 200, { w: 200, h: 40, t: 'Enduit respirant' }],
      },
      e: [
        ['L’eau monte du sol', 'Dans les murs anciens sans coupure, l’eau du sol monte par capillarité dans la maçonnerie.', 'L’humidité du sol monte dans les vieux murs.', {}],
        ['L’erreur de l’enduit étanche', 'Un enduit ciment ou une peinture étanche bloque l’évaporation : l’eau monte plus haut.', 'Un enduit étanche aggrave le problème.', { g: { h: 180 } }],
        ['Laisser respirer', 'Enduits à la chaux, drainage périphérique, traitement adapté : le mur doit pouvoir sécher.', 'Il faut laisser le mur respirer.', { g: { h: 60 } }],
      ],
    },
    {
      id: 'confort-thermique', t: 'Le confort thermique', m: 'confort thermique température ressentie air parois vitesse humidité',
      el: {
        p: ['perso', 400, 260, { n: 0.5 }],
        t1: ['thermo', 200, 200, { n: 20 }],
        t2: ['thermo', 600, 200, { n: 14 }],
        f: ['fenetre', 680, 300, { n: 0 }],
        v: ['ga', [120, 340, 320, 340], { c: 'fr', v: 0, w: 10 }],
      },
      e: [
        ['Pas seulement l’air', 'La température ressentie dépend de l’air, mais aussi des parois qui nous entourent.', 'On ne ressent pas seulement la température de l’air.', {}],
        ['Parois froides', 'Avec des parois à 14 °C, un air à 20 °C donne une sensation proche de 17 °C.', 'Des murs froids donnent une sensation de froid.', { p: { n: 0.3 } }],
        ['Courants d’air', 'Un mouvement d’air sur la peau refroidit : un courant d’air ruine le confort même bien chauffé.', 'Un courant d’air rend inconfortable.', { v: { v: 1 }, p: { n: 0.15 } }],
      ],
    },
    {
      id: 'surchauffe-ete', t: 'Limiter la surchauffe d’été', m: 'surchauffe été protection solaire volets brise-soleil ventilation nocturne',
      el: {
        s: ['soleil', 140, 80, { on: 1 }],
        ma: ['maison', 460, 260, { w: 380, h: 240 }],
        f: ['fenetre', 380, 260, { n: 0 }],
        th: ['thermo', 560, 260, { n: 30 }],
        a: ['fleche', 190, 120, { dx: 170, dy: 120, c: '#F2A23A', on: 1 }],
      },
      e: [
        ['Le soleil entre', 'Le rayonnement qui traverse les vitrages est piégé dans le logement.', 'Le soleil qui entre par les fenêtres chauffe la maison.', {}],
        ['Protéger avant le vitrage', 'Volets, stores extérieurs, brise-soleil arrêtent le rayonnement avant qu’il n’entre : bien plus efficaces qu’un rideau.', 'Fermer les volets dans la journée bloque la chaleur.', { a: { on: 0 }, th: { n: 26 } }],
        ['Évacuer la nuit', 'Ouvrir la nuit pour évacuer la chaleur stockée, surtout avec des murs lourds.', 'La nuit, on ouvre pour rafraîchir.', { s: { on: 0 }, f: { n: 1 }, th: { n: 24 } }],
      ],
    },
    {
      id: 'menuiseries', t: 'Le choix des fenêtres', m: 'fenêtre double vitrage uw facteur solaire menuiserie',
      el: {
        f: ['fenetre', 300, 230, { n: 0, s: 1.6 }],
        x: ['boite', 580, 160, { w: 200, h: 40, t: 'Uw = 1,3' }],
        y: ['boite', 580, 260, { w: 200, h: 40, t: 'Sw = 0,45' }],
      },
      e: [
        ['Uw : isolation', 'Uw indique les pertes de la fenêtre complète : plus il est bas, mieux elle isole.', 'Un chiffre bas veut dire une fenêtre qui isole bien.', {}],
        ['Sw : soleil', 'Le facteur solaire indique la part du rayonnement solaire qui entre : utile l’hiver au sud, gênant l’été.', 'Un autre chiffre dit combien de soleil passe.', {}],
        ['La pose', 'Une fenêtre performante mal posée perd tout son intérêt : jonctions étanches, isolant en tableau.', 'Une bonne fenêtre doit être bien posée.', {}],
      ],
    },
    {
      id: 'dpe', t: 'Le diagnostic de performance énergétique', m: 'dpe étiquette énergie climat kwh/m2 classe a g',
      el: {
        j1: ['jauge', 300, 120, { w: 300, n: 0.15, t: 'A', c: '#2E9E5B' }],
        j2: ['jauge', 300, 180, { w: 300, n: 0.4, t: 'C', c: '#B5C94A' }],
        j3: ['jauge', 300, 240, { w: 300, n: 0.65, t: 'E', c: '#F2A23A' }],
        j4: ['jauge', 300, 300, { w: 300, n: 0.95, t: 'G', c: '#D9302F' }],
        ma: ['maison', 640, 220, { w: 160, h: 140 }],
      },
      e: [
        ['Deux étiquettes', 'Le DPE classe le logement selon sa consommation d’énergie primaire et ses émissions de gaz à effet de serre, de A à G.', 'Le DPE note la maison de A à G.', {}],
        ['La méthode', 'Calcul conventionnel à partir de l’enveloppe et des équipements, indépendant des habitudes des occupants.', 'La note dépend de la maison, pas de vos habitudes.', {}],
        ['Les conséquences', 'Les logements les plus mal classés font l’objet de restrictions progressives à la location.', 'Les logements mal notés sont progressivement interdits à la location.', {}],
      ],
    },
    {
      id: 'renovation-ordre', t: 'Dans quel ordre rénover', m: 'rénovation globale ordre isolation puis chauffage dimensionnement',
      el: {
        ma: ['maison', 260, 260, { w: 300, h: 240 }],
        c: ['chaud', 600, 260, { on: 1, k: 'gaz', s: 1.1 }],
        j: ['jauge', 600, 420, { w: 220, n: 0.9, t: 'Puissance 20 kW' }],
      },
      e: [
        ['D’abord l’enveloppe', 'Isoler et traiter l’étanchéité réduit fortement les besoins.', 'On commence par isoler la maison.', { ma: { n: 0.2 } }],
        ['Puis le système', 'Le nouveau générateur est dimensionné sur les besoins réduits : plus petit, moins cher, plus efficace.', 'Ensuite, on choisit un chauffage plus petit et adapté.', { c: { s: 0.7 }, j: { n: 0.45, t: 'Puissance 9 kW' } }],
        ['L’erreur inverse', 'Remplacer d’abord la chaudière puis isoler laisse un appareil surdimensionné qui fonctionne mal.', 'Faire l’inverse laisse un chauffage trop gros.', {}],
      ],
    },
    {
      id: 'isolation-combles', t: 'L’isolation des combles perdus', m: 'combles perdus soufflage laine épaisseur pare-vapeur trappe',
      el: {
        ma: ['maison', 400, 280, { w: 460, h: 240 }],
        i: ['mur', 400, 180, { w: 400, h: 30, k: 'iso' }],
        f: ['fleche', 400, 160, { dx: 0, dy: -80, c: '#E0452F', on: 1 }],
      },
      e: [
        ['Le premier geste', 'Un comble perdu non isolé laisse partir une grande partie de la chaleur ; l’isoler est simple et rentable.', 'Isoler le grenier est simple et très rentable.', {}],
        ['Soufflage', 'Isolant soufflé sur une épaisseur suffisante (souvent 30 à 40 cm) avec repérage des boîtiers électriques et protection des conduits.', 'On souffle une épaisse couche d’isolant.', { f: { on: 0 } }],
        ['Les points de vigilance', 'Pare-vapeur côté chaud si nécessaire, trappe d’accès isolée, distance de sécurité autour des conduits de fumée.', 'On fait attention aux conduits de cheminée et à la trappe.', {}],
      ],
    },
    {
      id: 'temperature-consigne', t: 'Quelle température de consigne', m: 'consigne 19 °C chambres 17 économies chaque degré',
      el: {
        t: ['thst', 300, 200, { t: '19 °C', on: 1 }],
        p: ['perso', 520, 260, { n: 0.5 }],
        j: ['jauge', 400, 400, { w: 300, n: 0.5, t: 'Consommation' }],
      },
      e: [
        ['Les repères', '19 °C dans les pièces de vie, 16 à 17 °C dans les chambres sont des repères courants.', 'On recommande environ 19 °C dans les pièces de vie.', {}],
        ['Un degré de moins', 'Baisser la consigne d’un degré réduit la consommation de chauffage d’environ 7 %.', 'Un degré de moins, c’est environ 7 % d’économie.', { t: { t: '18 °C' }, j: { n: 0.45 } }],
        ['Le confort réel', 'Un logement bien isolé, sans paroi froide ni courant d’air, est confortable à une consigne plus basse.', 'Une maison bien isolée est confortable même un peu moins chauffée.', {}],
      ],
    },
    {
      id: 'parois-vitrees-confort', t: 'Le radiateur sous la fenêtre', m: 'radiateur sous fenêtre allège paroi froide courant air descendant',
      el: {
        pi: ['piece', 400, 240, { w: 540, h: 300 }],
        f: ['fenetre', 220, 180, { n: 0 }],
        r: ['rad', 220, 320, { n: 1 }],
        a: ['ga', [220, 290, 220, 140], { c: 'ch', v: 1, w: 8 }],
        p: ['perso', 520, 280, { n: 0.5 }],
      },
      e: [
        ['L’air froid descend de la vitre', 'Une vitre froide refroidit l’air qui descend et forme un courant froid au sol.', 'L’air refroidi par la vitre descend vers le sol.', {}],
        ['Le radiateur le contrecarre', 'Placé sous la fenêtre, le radiateur réchauffe cet air et crée un rideau d’air chaud.', 'Le radiateur sous la fenêtre bloque ce courant froid.', {}],
        ['Ne pas le masquer', 'Rideaux longs ou tablette couvrante emprisonnent la chaleur derrière : la pièce chauffe moins.', 'Il ne faut pas le cacher derrière un rideau.', {}],
      ],
    },
    {
      id: 'humidite-ventilation-batiment', t: 'Isoler sans ventiler, l’erreur', m: 'isolation sans ventilation humidité condensation rénovation vmc',
      el: {
        ma: ['maison', 400, 260, { w: 440, h: 260 }],
        g: ['goutte', 320, 220, { on: 1, n: 3, h: 50 }],
        e: ['ecran', 520, 200, { t: 'HR 80 %' }],
        c: ['caiss', 400, 100, { on: 0 }],
      },
      e: [
        ['Un bâtiment devenu étanche', 'Changer les fenêtres et isoler supprime les infiltrations qui ventilaient le logement par hasard.', 'Après des travaux, la maison ne laisse plus passer l’air.', {}],
        ['L’humidité s’accumule', 'Sans ventilation adaptée, l’humidité monte : condensation, moisissures, air vicié.', 'Sans ventilation, l’humidité s’installe.', {}],
        ['Toujours associer', 'Toute rénovation énergétique doit prévoir une ventilation adaptée.', 'Toute rénovation doit prévoir une ventilation.', { c: { on: 1 }, g: { on: 0 }, e: { t: 'HR 50 %' } }],
      ],
    },
    {
      id: 'besoins-chauffage-dju', t: 'Les degrés-jours', m: 'dju degrés jours unifiés rigueur climatique comparaison consommation',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 220, pts: [0.9, 0.8, 0.6, 0.35, 0.15, 0.05, 0.05, 0.1, 0.3, 0.55, 0.8, 0.95], n: 1, xl: 'Mois', yl: 'DJU' }],
        so: ['sond', 650, 160, { n: 4 }],
        c: ['cptE', 650, 320, { t: 'kWh/DJU' }],
      },
      e: [
        ['Mesurer la rigueur de l’hiver', 'Chaque jour, on cumule l’écart entre une température de référence (souvent 18 °C) et la température moyenne extérieure.', 'Les degrés-jours mesurent à quel point l’hiver a été froid.', {}],
        ['Comparer des hivers', 'La consommation divisée par les DJU permet de comparer deux saisons malgré une météo différente.', 'On peut comparer deux hivers différents.', {}],
        ['Suivre la performance', 'Une hausse de consommation par DJU révèle une dérive : réglage, panne, comportement.', 'Une hausse inexpliquée signale un problème.', {}],
      ],
    },
  ],
};
