// Rubrique : environnement et impact.
export default {
  id: 'environnement',
  titre: 'Environnement',
  icone: 'drop',
  resume: 'Carbone, fluides frigorigènes, déchets, eau, recyclage et sobriété.',
  fiches: [
    {
      id: 'env-co2-energies', t: 'Le carbone de chaque énergie', m: 'co2 émissions énergie kwh fioul gaz électricité bois',
      el: {
        a: ['jauge', 300, 120, { w: 300, n: 0.9, t: 'Fioul' }],
        b: ['jauge', 300, 200, { w: 300, n: 0.7, t: 'Gaz' }],
        c: ['jauge', 300, 280, { w: 300, n: 0.2, t: 'Électricité' }],
        d: ['jauge', 300, 360, { w: 300, n: 0.1, t: 'Bois' }],
        n: ['nuage', 640, 200, { on: 1 }],
      },
      e: [
        ['Par kWh', 'Chaque énergie émet une quantité de CO2 par kWh.', 'Chaque énergie pollue plus ou moins.', {}],
        ['Les fossiles', 'Fioul et gaz fossile ont les facteurs d’émission les plus élevés.', 'Fioul et gaz émettent le plus.', { a: { a: 1 } }],
        ['Le levier', 'Changer d’énergie réduit fortement les émissions.', 'Changer d’énergie réduit beaucoup la pollution.', { a: { a: 0 } }],
      ],
    },
    {
      id: 'env-pouvoir-rechauffement', t: 'Le pouvoir de réchauffement des fluides', m: 'prg gwp fluide frigorigène réchauffement climatique fuite',
      el: {
        u: ['ue', 220, 260, { on: 1 }],
        f: ['part', 400, 200, { on: 1, c: '#9B59B6' }],
        n: ['nuage', 600, 120, { on: 1 }],
      },
      e: [
        ['Un gaz à effet de serre', 'Certains fluides réchauffent des milliers de fois plus que le CO2.', 'Certains fluides réchauffent beaucoup la planète.', {}],
        ['Le risque', 'Une fuite a un impact climatique majeur.', 'Une fuite pollue fortement.', {}],
        ['L’évolution', 'Les fluides à fort impact sont progressivement interdits.', 'Ces fluides sont peu à peu interdits.', {}],
      ],
    },
    {
      id: 'env-recuperation-fluide', t: 'Récupérer le fluide', m: 'récupération fluide frigorigène bouteille station interdit dégazer',
      el: {
        u: ['ue', 200, 260, { on: 1 }],
        s: ['boite', 420, 260, { w: 120, h: 100, t: 'Station' }],
        b: ['cuve', 620, 260, { n: 0.4, s: 0.5 }],
      },
      e: [
        ['Interdit de dégazer', 'Le fluide ne doit jamais être relâché.', 'Le fluide ne doit jamais partir dans l’air.', {}],
        ['La station', 'Elle transfère le fluide vers une bouteille de récupération.', 'Une machine le récupère.', {}],
        ['Le traitement', 'Le fluide est régénéré ou détruit.', 'Il est recyclé ou détruit.', {}],
      ],
    },
    {
      id: 'env-traitement-dechets-equipements', t: 'Le recyclage des appareils', m: 'deee recyclage appareils chaudière pac reprise filière',
      el: {
        c: ['chaud', 200, 260, { on: 0, k: 'gaz', s: 0.5 }],
        f: ['fleche', 280, 260, { dx: 160, dy: 0, c: '#27AE60', on: 1 }],
        b: ['boite', 560, 260, { w: 160, h: 120, t: 'Filière' }],
      },
      e: [
        ['Une filière', 'Les équipements usagés suivent une filière de recyclage.', 'Les vieux appareils sont recyclés.', {}],
        ['Les matériaux', 'Métaux, plastiques, cartes électroniques séparés.', 'Les matériaux sont séparés.', {}],
        ['La reprise', 'L’installateur reprend souvent l’ancien appareil.', 'L’installateur reprend souvent l’ancien.', {}],
      ],
    },
    {
      id: 'env-eau-glycolee-rejet', t: 'Ne pas rejeter le glycol', m: 'glycol antigel rejet égout récupération solaire pac',
      el: {
        c: ['cuve', 260, 260, { n: 0.6, c: 'gl', s: 0.6 }],
        x: ['boite', 520, 260, { w: 160, h: 80, t: 'Récupération' }],
        e: ['tu', [300, 400, 680, 400], { c: 'va', v: 0 }],
      },
      e: [
        ['Un produit chimique', 'Le liquide antigel ne doit pas partir à l’égout.', 'L’antigel ne doit pas aller à l’égout.', {}],
        ['Récupérer', 'On le vidange dans des bidons.', 'On le récupère dans des bidons.', {}],
        ['Éliminer', 'Il suit une filière déchets dangereux.', 'Il est traité comme un déchet dangereux.', {}],
      ],
    },
    {
      id: 'env-sobriete', t: 'La sobriété', m: 'sobriété économies usage comportement consigne besoin',
      el: {
        t: ['thermo', 220, 230, { n: 19 }],
        l: ['lamp', 400, 160, { on: 0 }],
        p: ['perso', 600, 260, { n: 0.6 }],
      },
      e: [
        ['Consommer moins', 'Réduire le besoin avant d’améliorer les équipements.', 'D’abord consommer moins.', {}],
        ['Les gestes', 'Consigne raisonnable, éteindre, fermer.', 'Des gestes simples comptent.', {}],
        ['Le coût zéro', 'Les premières économies ne coûtent rien.', 'Les premières économies sont gratuites.', {}],
      ],
    },
    {
      id: 'env-analyse-cycle-vie', t: 'Le cycle de vie', m: 'analyse cycle vie fabrication usage fin vie impact',
      el: {
        a: ['boite', 200, 230, { w: 140, h: 80, t: 'Fabrication' }],
        b: ['boite', 400, 230, { w: 140, h: 80, t: 'Usage' }],
        c: ['boite', 600, 230, { w: 140, h: 80, t: 'Fin de vie' }],
        h: ['horl', 400, 380, { on: 1 }],
      },
      e: [
        ['Tout compter', 'L’impact se mesure de la fabrication à la fin de vie.', 'On compte tout, de la fabrication à la fin.', {}],
        ['L’usage domine', 'Pour un générateur, l’énergie consommée pèse le plus.', 'Pour un chauffage, l’usage pèse le plus.', { b: { a: 1 } }],
        ['La durée', 'Un appareil qui dure plus longtemps réduit l’impact.', 'Un appareil qui dure longtemps pollue moins.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'env-particules-bois', t: 'Les particules du bois', m: 'particules fines bois combustion poêle ancien foyer ouvert',
      el: {
        f: ['flam', 260, 300, { on: 1 }],
        c: ['chem', 260, 140, { on: 1 }],
        p: ['part', 260, 60, { on: 1, c: '#7F8C8D' }],
        b: ['jauge', 560, 230, { w: 220, n: 0.8, t: 'Particules' }],
      },
      e: [
        ['Le problème', 'Un foyer ouvert ou un vieux poêle émet beaucoup de particules fines.', 'Un vieux poêle rejette des fumées nocives.', {}],
        ['Les appareils récents', 'Combustion mieux maîtrisée : émissions très réduites.', 'Un poêle récent pollue beaucoup moins.', { b: { n: 0.2 } }],
        ['Le combustible', 'Un bois sec et un bon allumage réduisent les fumées.', 'Du bois sec fait moins de fumée.', {}],
      ],
    },
    {
      id: 'env-eau-economie', t: 'Économiser l’eau', m: 'économie eau mousseurs chasse fuite douche consommation',
      el: {
        r: ['robi', 220, 200, { on: 1 }],
        g: ['goutte', 220, 300, { on: 1 }],
        c: ['cpt', 520, 230, { t: 'm³' }],
      },
      e: [
        ['Les fuites', 'Une chasse qui fuit peut gaspiller des dizaines de m³ par an.', 'Une chasse qui fuit gaspille beaucoup.', {}],
        ['Les équipements', 'Mousseurs, douchettes économes, chasses double débit.', 'Des embouts réduisent le débit.', {}],
        ['L’eau chaude', 'Moins d’eau chaude, c’est aussi moins d’énergie.', 'Moins d’eau chaude, c’est moins d’énergie.', {}],
      ],
    },
    {
      id: 'env-ilot-chaleur', t: 'Les îlots de chaleur', m: 'îlot chaleur urbain ville béton rejet climatisation végétalisation',
      el: {
        a: ['maison', 220, 260, { w: 160, h: 200, n: 0.4 }],
        b: ['maison', 420, 240, { w: 160, h: 240, n: 0.4 }],
        u: ['ue', 600, 300, { on: 1 }],
        t: ['thermo', 600, 140, { n: 35 }],
      },
      e: [
        ['La ville chauffe', 'Béton et bitume stockent la chaleur et la rendent la nuit.', 'La ville garde la chaleur la nuit.', {}],
        ['La clim aggrave', 'Les rejets de chaleur des climatiseurs réchauffent la rue.', 'Les climatiseurs réchauffent la rue.', {}],
        ['Les solutions', 'Végétaliser, surfaces claires, rafraîchissement passif.', 'Des arbres et des surfaces claires aident.', {}],
      ],
    },
    {
      id: 'env-bilan-renovation', t: 'Rénover : par où commencer', m: 'rénovation ordre isolation chauffage ventilation bouquet travaux',
      el: {
        m: ['maison', 300, 240, { w: 280, h: 240, n: 0.5 }],
        a: ['boite', 600, 140, { w: 160, h: 36, t: '1. Isoler' }],
        b: ['boite', 600, 230, { w: 160, h: 36, t: '2. Ventiler' }],
        c: ['boite', 600, 320, { w: 160, h: 36, t: '3. Chauffer' }],
      },
      e: [
        ['Réduire d’abord', 'Isoler réduit le besoin de chauffage.', 'D’abord on isole.', { a: { a: 1 } }],
        ['Ventiler', 'Un logement étanche doit être bien ventilé.', 'Ensuite on ventile bien.', { a: { a: 0 }, b: { a: 1 } }],
        ['Puis chauffer', 'Le générateur se dimensionne sur le besoin réduit.', 'Enfin, un chauffage plus petit suffit.', { b: { a: 0 }, c: { a: 1 } }],
      ],
    },
    {
      id: 'env-etiquettes-energie', t: 'L’étiquette énergie', m: 'étiquette énergie classe appareil a g consommation',
      el: {
        e: ['boite', 300, 230, { w: 180, h: 260, t: 'A … G' }],
        j: ['jauge', 560, 160, { w: 200, n: 0.3, t: 'kWh/an' }],
        b: ['onda', 560, 320, { on: 1 }],
      },
      e: [
        ['Comparer', 'Classes de A à G pour comparer les appareils.', 'Une lettre pour comparer les appareils.', {}],
        ['Les informations', 'Consommation annuelle, puissance, bruit.', 'La consommation et le bruit sont indiqués.', {}],
        ['Le piège', 'Comparer des appareils de même catégorie.', 'On compare des appareils de même type.', {}],
      ],
    },
    {
      id: 'env-electricite-pointe', t: 'L’électricité en hiver', m: 'pointe électrique hiver 19h carbone réseau effacement',
      el: {
        g: ['graph', 400, 200, { w: 480, h: 200, pts: [0.3, 0.4, 0.5, 0.9, 0.6] }],
        h: ['horl', 200, 380, { on: 1 }],
        n: ['nuage', 600, 380, { on: 1 }],
      },
      e: [
        ['La pointe', 'Vers 19 h en hiver, la demande est maximale.', 'Le soir en hiver, tout le monde consomme.', {}],
        ['Plus carboné', 'Les moyens de pointe émettent plus de CO2.', 'À ce moment, l’électricité pollue plus.', {}],
        ['Décaler', 'Programmer ballon et lave-linge hors pointe.', 'On décale le ballon et les machines.', {}],
      ],
    },
    {
      id: 'env-reemploi-pieces', t: 'Réparer plutôt que remplacer', m: 'réparation pièces détachées réemploi durabilité',
      el: {
        c: ['chaud', 260, 260, { on: 0, k: 'gaz', s: 0.5 }],
        o: ['pince', 480, 200, { on: 1 }],
        p: ['boite', 480, 340, { w: 140, h: 60, t: 'Pièce' }],
      },
      e: [
        ['Le premier réflexe', 'Diagnostiquer et remplacer la pièce défaillante.', 'On répare d’abord.', {}],
        ['Les pièces', 'Disponibilité des pièces détachées à vérifier.', 'On vérifie que la pièce existe.', {}],
        ['Le bon moment', 'Remplacer quand la réparation devient déraisonnable.', 'On remplace quand ça ne vaut plus le coup.', { c: { on: 1 } }],
      ],
    },
    {
      id: 'env-qualite-eau-rejets', t: 'Les rejets de condensats', m: 'condensats acides rejet égout neutralisation chaudière',
      el: {
        c: ['chaud', 220, 200, { on: 1, k: 'gaz', s: 0.5 }],
        n: ['boite', 440, 320, { w: 140, h: 60, t: 'Neutraliseur' }],
        t: ['tu', [220, 300, 600, 300, 600, 400], { c: 'va', v: 1 }],
      },
      e: [
        ['Légèrement acides', 'Les condensats de combustion sont acides.', 'L’eau de condensation est un peu acide.', {}],
        ['En maison', 'Rejet direct au réseau en général accepté.', 'En maison, elle va à l’égout.', {}],
        ['En chaufferie', 'Gros débits : un neutraliseur protège les canalisations.', 'En grosse chaufferie, on la neutralise.', { n: { a: 1 } }],
      ],
    },
    {
      id: 'env-controle-etancheite', t: 'Le contrôle d’étanchéité périodique', m: 'contrôle étanchéité fluide frigorigène périodicité détecteur registre',
      el: {
        u: ['ue', 220, 260, { on: 1 }],
        d: ['detect', 440, 200, { k: 'gaz', on: 1 }],
        r: ['boite', 620, 300, { w: 140, h: 100, t: 'Registre' }],
      },
      e: [
        ['L’obligation', 'Au-delà d’une certaine charge, un contrôle périodique est obligatoire.', 'Les grosses installations sont contrôlées régulièrement.', {}],
        ['Le contrôle', 'Détecteur électronique sur tous les raccords et organes.', 'On cherche les fuites avec un détecteur.', { d: { a: 1 } }],
        ['La trace', 'Résultat et quantités consignés dans le registre.', 'Tout est noté dans un registre.', { d: { a: 0 }, r: { a: 1 } }],
      ],
    },
  ],
};
