// Rubrique : piscines (filtration, chauffage, traitement, déshumidification).
export default {
  id: 'piscine',
  titre: 'Piscine',
  icone: 'water',
  resume: 'Filtration, chauffage, PAC piscine, traitement d’eau et halls de piscine.',
  fiches: [
    {
      id: 'piscine-circuit-filtration', t: 'Le circuit de filtration', m: 'piscine filtration skimmer bonde refoulement pompe filtre',
      el: {
        b: ['bal', 200, 300, { k: 'tampon', n: 0.8, s: 1, c: '#4FA3D9' }],
        p: ['pomp', 400, 300, { on: 1, v: 1 }],
        f: ['filt', 560, 300, { n: 0.3 }],
        a: ['tu', [260, 300, 360, 300], { c: 'ef', v: 1 }],
        r: ['tu', [600, 300, 700, 300, 700, 140, 260, 140, 260, 240], { c: 'ef', v: 1 }],
      },
      e: [
        ['Aspirer', 'L’eau est aspirée par les skimmers en surface et la bonde de fond.', 'L’eau est aspirée en surface et au fond.', {}],
        ['Filtrer', 'La pompe la pousse à travers le filtre qui retient les impuretés.', 'Un filtre retient les saletés.', {}],
        ['Refouler', 'L’eau propre revient au bassin par les buses de refoulement.', 'L’eau propre retourne dans la piscine.', {}],
      ],
    },
    {
      id: 'piscine-temps-filtration', t: 'Combien de temps filtrer', m: 'durée filtration température eau moitié règle piscine',
      el: {
        th: ['thermo', 200, 230, { n: 26 }],
        h: ['horl', 420, 230, { on: 1, s: 1.4 }],
        x: ['boite', 620, 230, { w: 160, h: 50, t: '13 h / jour' }],
      },
      e: [
        ['Selon la température', 'Plus l’eau est chaude, plus les algues et bactéries se développent.', 'Plus l’eau est chaude, plus il faut filtrer.', {}],
        ['La règle simple', 'Durée quotidienne d’environ la moitié de la température de l’eau, en heures.', 'On filtre environ la moitié de la température, en heures.', {}],
        ['Aux heures chaudes', 'Filtrer pendant les heures chaudes et fréquentées.', 'On filtre surtout dans la journée.', {}],
      ],
    },
    {
      id: 'piscine-filtre-sable-lavage', t: 'Le lavage du filtre à sable', m: 'filtre sable lavage contre-lavage vanne six voies pression',
      el: {
        f: ['filt', 400, 230, { n: 0.8, s: 1.6 }],
        m: ['mano', 400, 90, { n: 1.4, mx: 2.5, t: 'bar' }],
        v: ['v4', 560, 230, { n: 0 }],
      },
      e: [
        ['La pression monte', 'Le sable se charge : la pression du filtre monte au-dessus de la normale.', 'Quand le filtre est sale, la pression augmente.', { m: { a: 1 } }],
        ['Le contre-lavage', 'Vanne en position lavage : l’eau traverse le sable à l’envers et part à l’égout.', 'On fait passer l’eau à l’envers pour nettoyer le sable.', { v: { n: 1 }, f: { n: 0.2 } }],
        ['Le rinçage', 'Quelques secondes de rinçage avant de revenir en filtration.', 'On rince puis on remet en filtration.', { v: { n: 0 }, m: { n: 0.8, a: 0 } }],
      ],
    },
    {
      id: 'piscine-pac', t: 'La pompe à chaleur de piscine', m: 'pompe chaleur piscine by-pass débit cop saison',
      el: {
        u: ['ue', 560, 230, { on: 1, n: 1 }],
        t: ['tu', [100, 300, 700, 300], { c: 'ef', v: 1 }],
        a: ['tu', [480, 300, 480, 230, 520, 230], { c: 'ef', v: 1 }],
        th: ['thermo', 200, 160, { n: 27 }],
      },
      e: [
        ['Après le filtre', 'La PAC se branche sur le refoulement, après le filtre, avec un by-pass.', 'La pompe à chaleur se branche après le filtre.', {}],
        ['Le by-pass', 'Il règle le débit passant dans la PAC.', 'Un réglage dose l’eau qui y passe.', {}],
        ['Très efficace en été', 'Air chaud, eau tiède : COP élevé ; utiliser une bâche la nuit.', 'Elle est très efficace en été ; une bâche garde la chaleur.', {}],
      ],
    },
    {
      id: 'piscine-bache-pertes', t: 'La bâche limite les pertes', m: 'bâche couverture piscine évaporation pertes chaleur',
      el: {
        b: ['pl', 400, 260, { w: 560, n: 0.4 }],
        g: ['gaz', 400, 150, { on: 1, n: 0.5, c: '#D9D9D9', t: 'Évaporation' }],
        th: ['thermo', 680, 120, { n: 14 }],
      },
      e: [
        ['L’évaporation', 'L’essentiel des pertes d’un bassin vient de l’évaporation en surface.', 'La piscine perd surtout sa chaleur par évaporation.', {}],
        ['Couvrir', 'Une couverture réduit fortement l’évaporation et les pertes nocturnes.', 'Une bâche limite beaucoup ces pertes.', { g: { on: 0 } }],
        ['En plus', 'Moins d’eau et de produits à ajouter.', 'On économise aussi l’eau et les produits.', {}],
      ],
    },
    {
      id: 'piscine-ph', t: 'Le pH de l’eau de piscine', m: 'ph piscine 7,2 7,4 chlore efficacité correcteur',
      el: {
        c: ['cadran', 300, 230, { n: 0.5, t: 'pH 7,3' }],
        g: ['goutte', 540, 230, { on: 1 }],
        x: ['boite', 540, 340, { w: 160, h: 40, t: '7,2 à 7,4' }],
      },
      e: [
        ['La bonne plage', 'Un pH proche de 7,2-7,4 garantit confort et efficacité du désinfectant.', 'L’eau doit être légèrement au-dessus du neutre.', {}],
        ['pH trop haut', 'Le chlore devient bien moins efficace, l’eau s’entartre.', 'Si le pH est trop haut, le chlore marche mal.', { c: { n: 0.8, t: 'pH 8', a: 1 } }],
        ['Corriger', 'Corriger le pH avant d’ajuster le chlore.', 'On corrige d’abord le pH.', { c: { n: 0.5, t: 'pH 7,3', a: 0 } }],
      ],
    },
    {
      id: 'piscine-chlore', t: 'Le chlore', m: 'chlore libre combiné chloramines odeur désinfection',
      el: {
        a: ['part', 300, 230, { on: 1, w: 160, h: 100, n: 0.5, c: '#2E8B57' }],
        c: ['cadran', 560, 230, { n: 0.4, t: '1,5 mg/L' }],
        o: ['gaz', 300, 110, { on: 0, n: 0.4, c: '#C9A227', t: 'Odeur' }],
      },
      e: [
        ['Désinfecter', 'Le chlore libre détruit bactéries et algues.', 'Le chlore tue les microbes.', {}],
        ['Les chloramines', 'Combiné aux matières organiques, il forme des chloramines : odeur, yeux irrités.', 'L’odeur de piscine vient du chlore usé, pas d’un excès.', { o: { on: 1 } }],
        ['Renouveler', 'Apport d’eau neuve, ventilation et bon taux de chlore libre.', 'On renouvelle l’eau et on aère.', { o: { on: 0 } }],
      ],
    },
    {
      id: 'piscine-electrolyse-sel', t: 'L’électrolyse au sel', m: 'électrolyse sel piscine cellule chlore production',
      el: {
        c: ['boite', 400, 230, { w: 140, h: 60, t: 'Cellule' }],
        t: ['tu', [100, 230, 330, 230], { c: 'ef', v: 1 }],
        u: ['tu', [470, 230, 700, 230], { c: 'ef', v: 1 }],
        f: ['fi', [400, 120, 400, 200], { c: 'dcp', v: 1 }],
        b: ['bulles', 520, 210, { on: 1, w: 60, h: 20 }],
      },
      e: [
        ['Eau légèrement salée', 'Le bassin contient un peu de sel dissous.', 'L’eau de la piscine est un peu salée.', {}],
        ['Fabriquer le chlore', 'Le courant dans la cellule transforme le sel en chlore actif.', 'Un courant transforme le sel en chlore.', {}],
        ['Entretien', 'Détartrer la cellule et surveiller pH et taux de sel.', 'On détartre la cellule et on surveille le pH.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'piscine-hall-deshumidification', t: 'Le hall de piscine couverte', m: 'déshumidification hall piscine condensation récupération',
      el: {
        p: ['piece', 400, 250, { w: 600, h: 300, t: 'Hall' }],
        d: ['df', 400, 110, { on: 1 }],
        g: ['goutte', 200, 200, { on: 1 }],
        h: ['multi', 600, 200, { t: '75 % HR' }],
      },
      e: [
        ['Beaucoup d’humidité', 'L’eau du bassin s’évapore en permanence dans le hall.', 'L’eau de la piscine s’évapore dans le hall.', {}],
        ['Le danger', 'Condensation sur parois et charpente : dégradations.', 'L’humidité abîme le bâtiment.', { g: { a: 1 } }],
        ['Déshumidifier et récupérer', 'Une centrale déshumidifie et récupère la chaleur pour chauffer air et eau.', 'Une machine assèche l’air et récupère la chaleur.', { g: { on: 0 }, h: { t: '60 % HR' } }],
      ],
    },
    {
      id: 'piscine-solaire', t: 'Chauffer la piscine au soleil', m: 'chauffage solaire piscine capteurs moquette vanne',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        c: ['capt', 400, 140, { on: 1, n: 0.7 }],
        t: ['tu', [440, 170, 680, 170, 680, 330], { c: 'ef', v: 1 }],
        b: ['pl', 400, 360, { w: 360, n: 0.5 }],
      },
      e: [
        ['Des capteurs simples', 'Capteurs non vitrés : l’eau du bassin y circule directement.', 'L’eau de la piscine passe dans des capteurs au soleil.', {}],
        ['Piloter', 'Une vanne dirige l’eau vers les capteurs quand ils sont plus chauds.', 'Une vanne envoie l’eau aux capteurs quand le soleil chauffe.', {}],
        ['Prolonger la saison', 'Gain de quelques degrés, saison allongée.', 'On gagne quelques degrés et la saison dure plus.', {}],
      ],
    },
    {
      id: 'piscine-hivernage', t: 'Hiverner la piscine', m: 'hivernage piscine actif passif gel flotteurs',
      el: {
        b: ['pl', 400, 260, { w: 560, n: 0.2 }],
        th: ['thermo', 680, 120, { n: -3 }],
        f: ['boite', 400, 250, { w: 120, h: 30, t: 'Flotteurs' }],
        p: ['pomp', 160, 360, { on: 0 }],
      },
      e: [
        ['Actif', 'Filtration réduite et maintenue, utile en climat doux.', 'On peut garder une petite filtration l’hiver.', { p: { on: 1 } }],
        ['Passif', 'Niveau abaissé, canalisations vidangées, équipements à l’abri.', 'Ou on vide les tuyaux et on arrête tout.', { p: { on: 0 } }],
        ['Contre le gel', 'Flotteurs pour absorber la poussée de la glace, protection hors-gel.', 'Des flotteurs protègent contre la glace.', {}],
      ],
    },
    {
      id: 'piscine-hydraulique-debit', t: 'Débit et recyclage', m: 'débit recyclage taux renouvellement volume pompe filtre',
      el: {
        b: ['pl', 300, 260, { w: 360, n: 0.5 }],
        p: ['pomp', 600, 260, { on: 1, v: 1 }],
        x: ['boite', 600, 120, { w: 180, h: 40, t: '50 m³ en 4 h' }],
      },
      e: [
        ['Faire passer tout le bassin', 'La filtration doit faire passer plusieurs fois le volume du bassin par jour.', 'Toute l’eau doit passer plusieurs fois dans le filtre.', {}],
        ['Dimensionner', 'Débit de pompe et surface du filtre adaptés au volume.', 'La pompe et le filtre sont choisis selon la taille.', {}],
        ['Vitesse variable', 'Une pompe à vitesse variable filtre plus longtemps à bas régime : moins d’électricité.', 'Une pompe à vitesse variable consomme moins.', { p: { v: 0.5 } }],
      ],
    },
    {
      id: 'piscine-tac', t: 'L’alcalinité', m: 'tac alcalinité piscine stabilité ph tampon',
      el: {
        a: ['cadran', 260, 230, { n: 0.5, t: 'TAC 10 °f' }],
        b: ['cadran', 540, 230, { n: 0.5, t: 'pH stable' }],
        g: ['goutte', 400, 360, { on: 1 }],
      },
      e: [
        ['Un amortisseur', 'L’alcalinité (TAC) amortit les variations de pH.', 'L’alcalinité stabilise le pH.', {}],
        ['Trop basse', 'Le pH varie sans cesse et devient difficile à régler.', 'Trop basse, le pH bouge sans arrêt.', { a: { n: 0.1, t: 'TAC 3 °f' }, b: { a: 1, t: 'pH instable' } }],
        ['Ajuster', 'Ajuster le TAC d’abord, puis le pH, puis le désinfectant.', 'On règle dans l’ordre : alcalinité, pH, chlore.', { a: { n: 0.5, t: 'TAC 10 °f' }, b: { a: 0, t: 'pH stable' } }],
      ],
    },
    {
      id: 'piscine-collective-reglementation', t: 'La piscine collective', m: 'piscine collective contrôle sanitaire analyses carnet fréquentation',
      el: {
        p: ['perso', 260, 260, { n: 0.6 }],
        q: ['perso', 380, 260, { n: 0.6 }],
        x: ['boite', 600, 160, { w: 180, h: 40, t: 'Carnet sanitaire' }],
        c: ['cadran', 600, 300, { n: 0.4, t: 'Analyses' }],
      },
      e: [
        ['Ouverte au public', 'Hôtels, campings, établissements : règles sanitaires spécifiques.', 'Les piscines ouvertes au public ont des règles strictes.', {}],
        ['Contrôles', 'Analyses quotidiennes par l’exploitant et contrôles sanitaires officiels.', 'L’eau est analysée chaque jour.', {}],
        ['Traçabilité', 'Résultats, apports d’eau et fréquentation notés au carnet.', 'Tout est noté dans un carnet.', {}],
      ],
    },
    {
      id: 'piscine-fuite', t: 'La piscine perd de l’eau', m: 'fuite piscine évaporation test seau canalisation',
      el: {
        b: ['pl', 300, 260, { w: 380, n: 0.5 }],
        s: ['bal', 620, 260, { k: 'tampon', n: 0.6, s: 0.5 }],
        g: ['goutte', 300, 340, { on: 1 }],
      },
      e: [
        ['Évaporation ou fuite', 'Un bassin perd quelques millimètres par jour en été par évaporation.', 'Il est normal de perdre un peu d’eau en été.', {}],
        ['Le test du seau', 'Seau rempli posé sur une marche : si le bassin baisse plus que le seau, il y a fuite.', 'Un seau d’eau sur une marche permet de comparer.', { $r: [['s', 'Seau témoin']] }],
        ['Chercher', 'Arrêter la filtration pour distinguer canalisations et bassin.', 'Un spécialiste cherche ensuite la fuite.', { g: { a: 1 } }],
      ],
    },
    {
      id: 'piscine-uv-traitement', t: 'Le traitement par UV', m: 'uv lampe piscine désinfection chloramines complément',
      el: {
        l: ['lamp', 400, 200, { on: 1, s: 1.4 }],
        t: ['tu', [100, 300, 700, 300], { c: 'ef', v: 1 }],
        x: ['boite', 400, 390, { w: 240, h: 40, t: 'En complément du chlore' }],
      },
      e: [
        ['Détruire par la lumière', 'Les rayons UV détruisent micro-organismes et chloramines au passage.', 'Une lumière spéciale détruit les microbes.', {}],
        ['Sans effet rémanent', 'Elle n’agit que dans l’appareil : un désinfectant résiduel reste nécessaire.', 'Elle agit seulement dans l’appareil.', {}],
        ['Entretien', 'Lampe à remplacer selon les heures, gaine à nettoyer.', 'La lampe se change régulièrement.', { l: { a: 1 } }],
      ],
    },
  ],
};
