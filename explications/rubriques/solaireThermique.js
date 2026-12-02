// Rubrique : solaire thermique.
export default {
  id: 'solaireThermique',
  titre: 'Solaire thermique',
  icone: 'flash',
  resume: 'Capteurs, chauffe-eau solaire, régulation différentielle, surchauffe et entretien.',
  fiches: [
    {
      id: 'capteur-plan', t: 'Le capteur solaire plan', m: 'capteur plan absorbeur vitrage isolant effet serre',
      el: {
        s: ['soleil', 160, 80, { on: 1 }],
        c: ['capt', 420, 200, { n: 0.4, s: 1.6 }],
        a: ['fleche', 220, 120, { dx: 150, dy: 60, c: '#F2A23A', on: 1, t: 'Rayonnement' }],
        t: ['tu', [500, 140, 700, 140], { c: 'ch', v: 1 }],
        t2: ['tu', [700, 280, 500, 280], { c: 'fr', v: 1 }],
      },
      e: [
        ['L’absorbeur', 'Une plaque noire sélective absorbe le rayonnement solaire et chauffe ; des tubes soudés dessous emportent la chaleur.', 'Une plaque sombre capte la chaleur du soleil.', {}],
        ['Garder la chaleur', 'Un vitrage limite les pertes vers l’avant (effet de serre), un isolant les pertes vers l’arrière.', 'Une vitre et un isolant gardent la chaleur à l’intérieur.', { c: { n: 0.8 } }],
        ['Transporter', 'Le fluide caloporteur réchauffé circule vers le ballon.', 'Un liquide emporte cette chaleur vers le ballon.', { $r: [['t', 'Fluide chaud']] }],
      ],
    },
    {
      id: 'cesi', t: 'Le chauffe-eau solaire individuel', m: 'cesi chauffe-eau solaire individuel ballon appoint',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        c: ['capt', 280, 150, { n: 0.8 }],
        b: ['bal', 560, 260, { n: 0.5, k: 'solaire', s: 1.2 }],
        a: ['tu', [330, 120, 480, 120, 480, 280, 510, 280], { c: 'ch', v: 1 }],
        r: ['tu', [510, 320, 240, 320, 240, 190], { c: 'fr', v: 1 }],
        p: ['pomp', 340, 320, { on: 1 }],
      },
      e: [
        ['Capter', 'Les capteurs chauffent le fluide antigel qui circule grâce à un circulateur.', 'Les panneaux chauffent un liquide qui circule.', {}],
        ['Stocker', 'Le fluide cède sa chaleur à l’eau sanitaire par un serpentin bas dans le ballon.', 'Cette chaleur passe dans l’eau du ballon.', { b: { n: 0.85 } }],
        ['L’appoint', 'Un appoint (serpentin chaudière ou résistance) en haut du ballon garantit la température par manque de soleil. Couverture annuelle : 50 à 70 %.', 'Quand il n’y a pas assez de soleil, un appoint complète.', {}],
      ],
    },
    {
      id: 'regulation-differentielle', t: 'La régulation différentielle', m: 'régulation différentielle sonde capteur ballon delta t marche arrêt',
      el: {
        c: ['capt', 220, 150, { n: 0.5 }],
        s1: ['sond', 300, 90, { n: 45 }],
        b: ['bal', 580, 260, { n: 0.5, k: 'solaire' }],
        s2: ['sond', 660, 330, { n: 38 }],
        p: ['pomp', 400, 330, { on: 0 }],
        r: ['reg', 420, 140, { n: 0.5 }],
      },
      e: [
        ['Deux sondes', 'Une sonde en sortie de capteur, une sonde en bas du ballon. Le régulateur compare les deux.', 'Le régulateur compare la température des panneaux et du ballon.', {}],
        ['Démarrer', 'Capteur plus chaud que le ballon d’environ 5 à 8 K : la pompe démarre.', 'Si les panneaux sont plus chauds, la pompe démarre.', { s1: { n: 55 }, p: { on: 1 } }],
        ['Arrêter', 'Écart réduit à 2 à 3 K : la pompe s’arrête pour ne pas refroidir le ballon.', 'Si l’écart devient faible, elle s’arrête.', { s1: { n: 40 }, p: { on: 0 } }],
      ],
    },
    {
      id: 'surchauffe-solaire', t: 'La surchauffe estivale', m: 'surchauffe solaire stagnation vapeur glycol dégradation vacances',
      el: {
        s: ['soleil', 140, 70, { on: 1 }],
        c: ['capt', 320, 160, { n: 1, s: 1.3 }],
        th: ['thermo', 520, 140, { n: 120 }],
        b: ['bal', 640, 280, { n: 1, k: 'solaire' }],
        v: ['vase', 460, 330, { n: 0.8 }],
        g: ['gaz', 320, 80, { on: 0, n: 0.5, c: '#E8F1F6' }],
      },
      e: [
        ['Ballon plein, soleil fort', 'En été, ballon à température maximale : la pompe s’arrête, le capteur stagne et monte à plus de 150 °C.', 'En été, quand le ballon est plein, les panneaux deviennent brûlants.', {}],
        ['La vapeur', 'Le fluide se vaporise dans le capteur : le vase d’expansion doit encaisser le volume chassé.', 'Le liquide se transforme en vapeur.', { g: { on: 1 }, th: { n: 160 } }],
        ['Les parades', 'Vase bien dimensionné, refroidissement nocturne, décharge vers une piscine, capteurs masqués pendant les absences.', 'On dimensionne bien l’installation ou on couvre les panneaux en vacances.', { g: { on: 0 }, th: { n: 80 } }],
      ],
    },
    {
      id: 'inclinaison-orientation', t: 'Orientation et inclinaison', m: 'orientation sud inclinaison 45 degrés masque ombre solaire',
      el: {
        s: ['soleil', 640, 80, { on: 1 }],
        ma: ['maison', 340, 280, { w: 360, h: 200 }],
        c: ['capt', 300, 170, { n: 0.8, r: -30 }],
        ar: ['arbre', 660, 300, {}],
      },
      e: [
        ['Plein sud', 'L’orientation sud est idéale ; sud-est et sud-ouest perdent peu.', 'Les panneaux doivent regarder vers le sud.', {}],
        ['L’inclinaison', 'Pour l’eau chaude, 30 à 60° conviennent ; plus incliné, on favorise l’hiver quand le soleil est bas.', 'L’angle se choisit selon la saison à privilégier.', {}],
        ['Les ombres', 'Arbres, cheminées, immeubles voisins : un masque réduit fortement la production.', 'Une ombre réduit beaucoup la production.', { $r: [['ar', 'Masque']] }],
      ],
    },
    {
      id: 'tubes-sous-vide', t: 'Les capteurs à tubes sous vide', m: 'tubes sous vide caloduc performance hiver isolation',
      el: {
        s: ['soleil', 120, 80, { on: 1 }],
        c1: ['capt', 330, 200, { n: 0.6 }],
        c2: ['capt', 560, 200, { n: 0.9 }],
        l1: ['txt', 330, 300, { t: 'Plan', s: 15 }],
        l2: ['txt', 560, 300, { t: 'Tubes sous vide', s: 15 }],
        so: ['sond', 120, 260, { n: 2 }],
      },
      e: [
        ['Le vide isole', 'L’absorbeur est enfermé dans un tube de verre où l’on a fait le vide : presque aucune perte par convection.', 'Le vide dans les tubes garde très bien la chaleur.', {}],
        ['Par temps froid', 'Meilleur rendement quand il fait froid ou à haute température de fonctionnement.', 'Ils restent efficaces même quand il fait froid.', {}],
        ['Les contraintes', 'Plus chers, surchauffe estivale plus forte, tubes fragiles à la grêle selon les modèles.', 'Ils sont plus chers et chauffent beaucoup en été.', {}],
      ],
    },
    {
      id: 'ssc', t: 'Le système solaire combiné', m: 'ssc système solaire combiné chauffage ecs ballon hydro-accumulation',
      el: {
        c: ['capt', 200, 130, { n: 0.8 }],
        b: ['bal', 420, 260, { n: 0.6, k: 'mixte', s: 1.3 }],
        pl: ['pl', 660, 360, { w: 200, n: 0.6 }],
        a: ['tu', [250, 100, 360, 100, 360, 300], { c: 'ch', v: 1 }],
        u: ['tu', [480, 300, 600, 300, 600, 340], { c: 'ch', v: 0.8 }],
        e: ['tu', [480, 160, 700, 160], { c: 'ecs', v: 1 }],
      },
      e: [
        ['Eau chaude et chauffage', 'Les capteurs alimentent un grand ballon qui sert à la fois l’eau chaude et le chauffage.', 'Le soleil sert à l’eau chaude et au chauffage.', {}],
        ['Basse température', 'Un plancher chauffant basse température valorise mieux le solaire en mi-saison.', 'Il fonctionne mieux avec un plancher chauffant.', {}],
        ['La couverture', 'Couverture typique de 20 à 40 % des besoins de chauffage et d’eau chaude, avec une chaudière ou une PAC en appoint.', 'Le soleil couvre une partie des besoins, le reste vient d’un appoint.', {}],
      ],
    },
    {
      id: 'thermosiphon-solaire', t: 'Le chauffe-eau solaire thermosiphon', m: 'thermosiphon solaire ballon au-dessus capteur sans pompe',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        c: ['capt', 360, 300, { n: 0.8 }],
        b: ['bal', 560, 130, { n: 0.6, k: 'solaire', r: 90, s: 0.8 }],
        a: ['tu', [400, 260, 520, 160], { c: 'ch', v: 1 }],
        r: ['tu', [600, 170, 600, 360, 400, 340], { c: 'fr', v: 1 }],
      },
      e: [
        ['Sans pompe', 'Le ballon est placé au-dessus du capteur. L’eau chauffée, plus légère, monte naturellement vers le ballon.', 'L’eau chaude monte toute seule vers le ballon.', {}],
        ['L’eau froide redescend', 'L’eau plus froide du bas du ballon redescend vers le capteur : la circulation s’entretient seule.', 'L’eau froide redescend vers le panneau.', {}],
        ['Usage', 'Simple et fiable, courant dans les régions sans gel ; ballon visible en toiture.', 'C’est simple et fiable, surtout dans les régions chaudes.', {}],
      ],
    },
    {
      id: 'vidange-solaire', t: 'Le solaire autovidangeable', m: 'autovidangeable drainback eau sans glycol gel surchauffe',
      el: {
        c: ['capt', 260, 130, { n: 0.5 }],
        b: ['bal', 580, 280, { n: 0.6, k: 'solaire' }],
        r: ['cuve', 420, 360, { n: 0.6, c: 'ch', s: 0.6 }],
        p: ['pomp', 420, 280, { on: 0 }],
        a: ['tu', [300, 160, 420, 160, 420, 260], { c: 'ch' }],
      },
      e: [
        ['À l’arrêt, les capteurs sont vides', 'Quand la pompe s’arrête, l’eau redescend par gravité dans un réservoir : capteurs et tuyaux en toiture sont vides.', 'À l’arrêt, l’eau redescend et les panneaux se vident.', {}],
        ['Au démarrage', 'La pompe remplit les capteurs et la circulation s’établit.', 'Quand il y a du soleil, la pompe remplit les panneaux.', { p: { on: 1 }, a: { v: 1 }, r: { n: 0.2 } }],
        ['Les avantages', 'Pas de gel ni de surchauffe du fluide, eau simple possible. Exige une pente continue des tuyauteries.', 'Pas de risque de gel ni de surchauffe.', {}],
      ],
    },
    {
      id: 'entretien-solaire', t: 'Entretenir une installation solaire', m: 'entretien solaire ph glycol pression débit capteurs',
      el: {
        c: ['capt', 220, 150, { n: 0.6 }],
        m: ['mano', 460, 120, { n: 1.8, mx: 6 }],
        mu: ['multi', 620, 200, { t: 'pH 7,8' }],
        cp: ['cpt', 460, 300, { t: '2,1 L/min' }],
      },
      e: [
        ['Le fluide', 'Contrôler la protection antigel et le pH : un glycol dégradé par surchauffe devient acide et corrosif.', 'On vérifie que le liquide antigel est en bon état.', {}],
        ['Pression et débit', 'Vérifier la pression à froid, le prégonflage du vase et le débit au débitmètre.', 'On contrôle la pression et le débit.', {}],
        ['Le rendement', 'Comparer les températures et les compteurs d’énergie : une installation peut tomber en panne sans que l’appoint ne laisse voir de différence.', 'Une panne peut passer inaperçue : on surveille la production.', {}],
      ],
    },
    {
      id: 'solaire-collectif', t: 'Le solaire thermique collectif', m: 'solaire collectif immeuble ballon solaire appoint centralisé',
      el: {
        c1: ['capt', 200, 100, { n: 0.8 }],
        c2: ['capt', 320, 100, { n: 0.8 }],
        c3: ['capt', 440, 100, { n: 0.8 }],
        b1: ['bal', 300, 310, { n: 0.7, k: 'solaire' }],
        b2: ['bal', 540, 310, { n: 0.8 }],
        t: ['tu', [360, 310, 480, 310], { c: 'ecs', v: 1 }],
      },
      e: [
        ['Préchauffer', 'En collectif, le solaire préchauffe l’eau froide dans un ballon solaire dédié.', 'Dans un immeuble, le soleil préchauffe l’eau.', {}],
        ['Puis l’appoint', 'Le ballon d’appoint, en série, termine la chauffe à la température de distribution.', 'Un deuxième ballon termine la chauffe.', {}],
        ['Le suivi', 'Compteur d’énergie solaire et télésuivi indispensables pour vérifier la production réelle.', 'On mesure la production pour s’assurer que ça fonctionne.', {}],
      ],
    },
    {
      id: 'rendement-capteur', t: 'Le rendement d’un capteur', m: 'rendement capteur température moyenne ambiante pertes courbe',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.8, 0.72, 0.62, 0.5, 0.36, 0.2], xl: 'Écart capteur − air', yl: 'Rendement', n: 1 }],
        s: ['soleil', 650, 100, { on: 1 }],
        c: ['capt', 650, 280, { n: 0.6 }],
      },
      e: [
        ['Un rendement qui baisse', 'Plus le capteur travaille chaud par rapport à l’air extérieur, plus il perd de chaleur et plus son rendement baisse.', 'Plus le panneau est chaud, plus il perd de chaleur.', {}],
        ['Travailler froid', 'Un retour froid vers les capteurs (bonne stratification du ballon) maximise la production.', 'Envoyer de l’eau froide aux panneaux améliore leur rendement.', { g: { m: 0.1 } }],
        ['Le bon usage', 'Préchauffage d’eau froide, piscines et plancher basse température valorisent le mieux le solaire.', 'Le solaire est idéal pour réchauffer de l’eau froide.', {}],
      ],
    },
    {
      id: 'solaire-piscine', t: 'Chauffer une piscine au soleil', m: 'piscine solaire capteur moquette non vitré filtration',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        c: ['capt', 320, 140, { n: 0.6 }],
        n: ['nappe', 520, 360, { w: 400, h: 60, on: 1 }],
        p: ['pomp', 640, 260, { on: 1 }],
        a: ['tu', [370, 140, 600, 140, 600, 330], { c: 'ti', v: 1 }],
      },
      e: [
        ['Des capteurs simples', 'Pour une piscine, des capteurs non vitrés suffisent : on veut gagner quelques degrés, pas produire de l’eau très chaude.', 'Pour une piscine, des panneaux simples suffisent.', {}],
        ['Avec la filtration', 'L’eau de la piscine passe dans les capteurs grâce à la pompe de filtration, pilotée selon le soleil.', 'La pompe de la piscine fait passer l’eau dans les panneaux.', {}],
        ['La couverture', 'Une bâche réduit fortement les pertes nocturnes par évaporation.', 'Une bâche la nuit garde la chaleur.', {}],
      ],
    },
    {
      id: 'productivite-solaire', t: 'Combien produit un capteur', m: 'productivité kwh m2 an ensoleillement région',
      el: {
        s: ['soleil', 200, 90, { on: 1 }],
        c: ['capt', 200, 260, { n: 0.7 }],
        j1: ['jauge', 540, 160, { w: 260, n: 0.55, t: 'Nord : 350 kWh/m²/an' }],
        j2: ['jauge', 540, 260, { w: 260, n: 0.8, t: 'Sud : 500 kWh/m²/an' }],
      },
      e: [
        ['L’ensoleillement', 'La production dépend de l’ensoleillement du lieu, de l’orientation et de l’usage de la chaleur.', 'La production dépend de la région et de l’orientation.', {}],
        ['Ordres de grandeur', 'Pour un chauffe-eau solaire, de l’ordre de 350 à 550 kWh utiles par m² de capteur et par an selon la région.', 'Un mètre carré de panneau produit plusieurs centaines de kWh par an.', {}],
        ['Ne pas surdimensionner', 'Plus de capteurs que nécessaire augmente surtout la surchauffe d’été, pas la production utile.', 'Trop de panneaux surchauffent l’été sans servir plus.', {}],
      ],
    },
    {
      id: 'purge-air-solaire', t: 'L’air dans le circuit solaire', m: 'air circuit solaire purgeur manuel dégazeur bruit circulation',
      el: {
        c: ['capt', 260, 140, { n: 0.6 }],
        pu: ['purg', 380, 80, { on: 0 }],
        b: ['bulles', 330, 110, { on: 1, w: 40, h: 20 }],
        t: ['tu', [310, 110, 600, 110, 600, 300], { c: 'ch', v: 0.2 }],
        p: ['pomp', 600, 300, { on: 1, a: 1 }],
      },
      e: [
        ['Les symptômes', 'Air dans le circuit : bruit, débit nul malgré la pompe en marche, capteurs très chauds et ballon froid.', 'De l’air dans le circuit bloque la circulation.', {}],
        ['Pas de purgeur automatique en toiture', 'Un purgeur automatique laisserait s’échapper la vapeur en surchauffe : purgeur manuel ou dégazeur en chaufferie.', 'Sur le toit, on utilise un purgeur manuel.', { $r: [['pu', 'Purgeur manuel']] }],
        ['Remplir correctement', 'Remplissage et rinçage avec une station de remplissage qui chasse tout l’air.', 'On remplit avec une machine qui chasse l’air.', { b: { on: 0 }, t: { v: 1 }, p: { a: 0 } }],
      ],
    },
    {
      id: 'chaleur-solaire-industrielle', t: 'La chaleur solaire pour l’industrie', m: 'solaire industriel process concentration grand champ',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        c1: ['capt', 260, 180, { n: 0.8 }],
        c2: ['capt', 380, 180, { n: 0.8 }],
        c3: ['capt', 500, 180, { n: 0.8 }],
        bt: ['bal', 680, 280, { n: 0.7, k: 'tampon' }],
        u: ['boite', 400, 380, { w: 200, h: 40, t: 'Procédé 60-90 °C' }],
      },
      e: [
        ['Les besoins de chaleur', 'Lavage, séchage, process alimentaires consomment de la chaleur à basse ou moyenne température.', 'Beaucoup d’usines ont besoin d’eau chaude.', {}],
        ['Le champ solaire', 'De grands champs de capteurs avec stockage produisent cette chaleur à coût fixe.', 'De grands champs de panneaux la produisent.', {}],
        ['Le stockage', 'Un stockage d’eau chaude découple production solaire et consommation du procédé.', 'Un grand réservoir garde la chaleur pour plus tard.', {}],
      ],
    },
  ],
};
