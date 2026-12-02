// Rubrique : hydraulique avancée.
export default {
  id: 'hydrauliqueAvancee',
  titre: 'Hydraulique avancée',
  icone: 'distribution',
  resume: 'Autorité, Tichelmann, découplage, débit variable, courbes de réseau.',
  fiches: [
    {
      id: 'hydro-autorite-vanne', t: 'L’autorité d’une vanne', m: 'autorité vanne régulation perte charge réseau dimensionnement',
      el: {
        v: ['v2', 300, 230, { n: 0.5 }],
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 1 }],
        a: ['mano', 220, 120, { n: 0.6, mx: 1 }],
        b: ['mano', 380, 120, { n: 0.3, mx: 1 }],
      },
      e: [
        ['La définition', 'Part de la perte de charge prise par la vanne grande ouverte.', 'La part de résistance de la vanne.', {}],
        ['Trop faible', 'La vanne n’agit qu’en fin de course : régulation instable.', 'La vanne réagit mal.', {}],
        ['La cible', 'Autour de 0,5 pour une régulation stable.', 'On vise environ la moitié.', {}],
      ],
    },
    {
      id: 'hydro-tichelmann', t: 'La boucle de Tichelmann', m: 'tichelmann retour inversé équilibrage naturel longueurs égales',
      el: {
        a: ['rad', 260, 160, { n: 1 }],
        b: ['rad', 400, 160, { n: 1 }],
        c: ['rad', 540, 160, { n: 1 }],
        d: ['tu', [120, 260, 660, 260], { c: 'ch', v: 1 }],
        r: ['tu', [200, 330, 700, 330], { c: 'fr', v: 1 }],
      },
      e: [
        ['Le principe', 'Le premier émetteur alimenté est le dernier sur le retour.', 'Le premier servi est le dernier à revenir.', {}],
        ['L’effet', 'Tous les circuits ont la même longueur.', 'Tous les circuits font la même longueur.', {}],
        ['L’intérêt', 'Équilibrage naturel sans réglage.', 'Ils s’équilibrent tout seuls.', {}],
      ],
    },
    {
      id: 'hydro-courbe-reseau', t: 'La courbe du réseau', m: 'courbe réseau perte charge débit carré point fonctionnement pompe',
      el: {
        g: ['graph', 400, 220, { w: 440, h: 260, pts: [0.1, 0.2, 0.4, 0.7, 1] }],
        p: ['pomp', 160, 400, { on: 1 }],
        x: ['txt', 600, 400, { t: 'ΔP ∝ Q²', s: 15 }],
      },
      e: [
        ['Le carré', 'La perte de charge augmente avec le carré du débit.', 'Deux fois plus de débit, quatre fois plus de résistance.', {}],
        ['Le point de fonctionnement', 'Croisement avec la courbe de la pompe.', 'La pompe se cale sur ce point.', {}],
        ['Les changements', 'Vannes qui ferment : la courbe se redresse.', 'Quand les vannes ferment, tout change.', {}],
      ],
    },
    {
      id: 'hydro-debit-variable', t: 'Le débit variable', m: 'débit variable vannes 2 voies pompe variation vitesse économie',
      el: {
        p: ['pomp', 200, 260, { on: 1, v: 1 }],
        a: ['v2', 420, 180, { n: 0.3 }],
        b: ['v2', 420, 340, { n: 0.8 }],
        d: ['debm', 620, 260, { on: 1, t: 'Q variable' }],
      },
      e: [
        ['Vannes deux voies', 'Elles réduisent le débit quand le besoin baisse.', 'Les vannes réduisent le débit.', {}],
        ['La pompe suit', 'Une pompe à vitesse variable ralentit.', 'La pompe ralentit.', {}],
        ['Le gain', 'Énergie de pompage fortement réduite.', 'On économise beaucoup d’électricité.', {}],
      ],
    },
    {
      id: 'hydro-debit-minimum', t: 'Le débit minimum', m: 'débit minimum chaudière pac by-pass soupape différentielle',
      el: {
        g: ['ue', 200, 260, { on: 1 }],
        s: ['soup', 420, 260, { n: 0.5 }],
        a: ['v2', 600, 180, { n: 0 }],
        b: ['v2', 600, 340, { n: 0 }],
      },
      e: [
        ['Le besoin', 'Le générateur a besoin d’un débit minimum.', 'L’appareil a besoin d’un minimum d’eau qui circule.', {}],
        ['Le risque', 'Toutes les vannes fermées : plus de débit, mise en défaut.', 'Si tout ferme, il se met en défaut.', {}],
        ['La solution', 'Soupape différentielle ou bouteille de découplage.', 'Une soupape garde un passage.', { s: { n: 1 } }],
      ],
    },
    {
      id: 'hydro-bouteille-decouplage', t: 'Dimensionner la bouteille de découplage', m: 'bouteille découplage vitesse diamètre trois fois débit',
      el: {
        b: ['bal', 400, 230, { n: 0.5 }],
        a: ['tu', [160, 160, 360, 160], { c: 'ch', v: 1 }],
        c: ['tu', [440, 160, 640, 160], { c: 'ch', v: 1 }],
        x: ['txt', 400, 400, { t: 'Vitesse faible', s: 14 }],
      },
      e: [
        ['Le but', 'Rendre indépendants les débits primaire et secondaire.', 'Chaque circuit garde son débit.', {}],
        ['Le diamètre', 'Environ trois fois le diamètre des tubes raccordés.', 'Elle est bien plus large que les tuyaux.', {}],
        ['La vitesse', 'Une vitesse faible évite le mélange perturbé.', 'L’eau y circule lentement.', {}],
      ],
    },
    {
      id: 'hydro-circuit-primaire-secondaire', t: 'Primaire et secondaires', m: 'primaire secondaire circuits pompes indépendantes collecteur',
      el: {
        c: ['chaud', 160, 260, { on: 1, k: 'gaz', s: 0.5 }],
        b: ['bal', 360, 260, { n: 0.5 }],
        a: ['pomp', 560, 160, { on: 1 }],
        d: ['pomp', 560, 360, { on: 1 }],
      },
      e: [
        ['Le primaire', 'Le générateur a sa propre pompe.', 'La chaudière a sa pompe.', {}],
        ['Les secondaires', 'Chaque circuit d’utilisation a la sienne.', 'Chaque circuit a sa pompe.', {}],
        ['Sans interférence', 'Les pompes ne se gênent pas grâce au découplage.', 'Les pompes ne se gênent pas.', {}],
      ],
    },
    {
      id: 'hydro-pompes-serie-parallele', t: 'Pompes en série ou en parallèle', m: 'pompes série parallèle débit hauteur courbe',
      el: {
        a: ['pomp', 240, 160, { on: 1 }],
        b: ['pomp', 240, 320, { on: 1 }],
        g: ['graph', 560, 240, { w: 260, h: 200, pts: [0.9, 0.7, 0.4, 0.1] }],
      },
      e: [
        ['En parallèle', 'Les débits s’additionnent à hauteur égale.', 'Côte à côte, plus de débit.', {}],
        ['En série', 'Les hauteurs s’additionnent à débit égal.', 'L’une après l’autre, plus de pression.', {}],
        ['Le secours', 'Les pompes jumelées alternent et se secourent.', 'Les pompes doubles se relaient.', {}],
      ],
    },
    {
      id: 'hydro-cavitation-npsh', t: 'La cavitation', m: 'cavitation npsh aspiration pression vapeur bruit pompe',
      el: {
        p: ['pomp', 400, 230, { on: 1 }],
        b: ['bulles', 320, 230, { on: 1 }],
        o: ['onda', 520, 140, { on: 1 }],
      },
      e: [
        ['Le phénomène', 'Pression trop basse à l’aspiration : l’eau forme des bulles de vapeur.', 'L’eau fait des bulles à l’entrée de la pompe.', {}],
        ['Les dégâts', 'Les bulles implosent et rongent la roue, avec un bruit de gravier.', 'Ça fait du bruit et abîme la pompe.', {}],
        ['Éviter', 'Pression suffisante, eau pas trop chaude à l’aspiration.', 'On garde assez de pression.', { b: { on: 0 } }],
      ],
    },
    {
      id: 'hydro-pression-statique', t: 'La pression statique', m: 'pression statique hauteur bâtiment remplissage vase point haut',
      el: {
        m: ['maison', 400, 230, { w: 260, h: 320, n: 0.4 }],
        a: ['mano', 400, 400, { n: 0.5, mx: 4, t: '1,5 bar' }],
        b: ['rad', 400, 110, { n: 1 }],
      },
      e: [
        ['La hauteur', 'Chaque 10 m de hauteur d’eau correspond à environ 1 bar.', '10 mètres de hauteur font environ 1 bar.', {}],
        ['Au point haut', 'Il faut une pression positive pour ne pas aspirer d’air.', 'En haut, il faut encore de la pression.', {}],
        ['Le gonflage du vase', 'Le vase se règle sur cette pression statique.', 'Le vase se règle selon la hauteur.', {}],
      ],
    },
    {
      id: 'hydro-point-neutre', t: 'Le point neutre', m: 'point neutre vase expansion position pompe aspiration refoulement',
      el: {
        v: ['vase', 220, 160, { n: 0.5 }],
        p: ['pomp', 420, 260, { on: 1, v: 1 }],
        t: ['tu', [120, 260, 680, 260], { c: 'ch', v: 1 }],
      },
      e: [
        ['Le point fixe', 'La pression ne change pas là où le vase est raccordé.', 'Au niveau du vase, la pression reste fixe.', {}],
        ['À l’aspiration', 'Vase à l’aspiration : la pompe ajoute de la pression au réseau.', 'Le vase avant la pompe, c’est mieux.', {}],
        ['Au refoulement', 'Sinon, la pompe crée une dépression et aspire de l’air.', 'Sinon, de l’air peut entrer.', {}],
      ],
    },
    {
      id: 'hydro-vitesse-eau', t: 'La vitesse de l’eau', m: 'vitesse eau tuyau bruit érosion dimensionnement m/s',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 1 }],
        m: ['multi', 400, 120, { t: '0,8 m/s' }],
        o: ['onda', 600, 330, { on: 0 }],
      },
      e: [
        ['Les plages', 'Environ 0,5 à 1 m/s dans les logements.', 'L’eau doit circuler à vitesse modérée.', {}],
        ['Trop vite', 'Bruit et érosion des tubes.', 'Trop vite, c’est bruyant.', { m: { t: '2 m/s' }, o: { on: 1 } }],
        ['Trop lent', 'Tubes surdimensionnés, air mal entraîné.', 'Trop lent, les tuyaux sont trop gros.', {}],
      ],
    },
    {
      id: 'hydro-equilibrage-dynamique', t: 'L’équilibrage dynamique', m: 'équilibrage dynamique vanne indépendante pression picv régulateur',
      el: {
        v: ['v2', 400, 230, { n: 0.6 }],
        r: ['boite', 400, 120, { w: 160, h: 50, t: 'Régulateur ΔP' }],
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 1 }],
      },
      e: [
        ['Le problème', 'Quand d’autres vannes ferment, la pression change.', 'La pression change quand d’autres vannes bougent.', {}],
        ['La solution', 'Une vanne intègre un régulateur de pression différentielle.', 'La vanne compense toute seule.', {}],
        ['Le résultat', 'Débit stable quoi qu’il arrive ailleurs.', 'Le débit reste stable.', {}],
      ],
    },
    {
      id: 'hydro-coup-belier-chauffage', t: 'Le coup de bélier', m: 'coup bélier fermeture rapide surpression bruit choc',
      el: {
        t: ['tu', [120, 230, 600, 230], { c: 'ef', v: 1 }],
        v: ['van', 640, 230, { n: 0 }],
        e: ['eclair', 560, 140, { on: 1 }],
      },
      e: [
        ['Le choc', 'Une fermeture rapide arrête brutalement la colonne d’eau.', 'Une vanne fermée d’un coup crée un choc.', {}],
        ['La surpression', 'Une onde de pression parcourt le réseau.', 'La pression monte brutalement.', {}],
        ['Éviter', 'Fermetures lentes, antibélier.', 'On ferme doucement ou on pose un amortisseur.', { e: { on: 0 } }],
      ],
    },
    {
      id: 'hydro-reseau-ouvert-ferme', t: 'Circuit ouvert ou fermé', m: 'circuit ouvert fermé oxygène tour corrosion pompe',
      el: {
        a: ['boite', 240, 230, { w: 220, h: 200, t: 'Fermé' }],
        b: ['boite', 560, 230, { w: 220, h: 200, t: 'Ouvert' }],
        o: ['bulles', 560, 230, { on: 1 }],
      },
      e: [
        ['Fermé', 'L’eau tourne sans contact avec l’air : peu de corrosion.', 'L’eau tourne sans voir l’air.', {}],
        ['Ouvert', 'L’eau est en contact avec l’air : oxygène, traitement nécessaire.', 'L’eau touche l’air et s’oxygène.', { b: { a: 1 } }],
        ['La pompe', 'En circuit ouvert, la pompe doit vaincre la hauteur.', 'La pompe doit aussi monter l’eau.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'hydro-separateur-hydraulique-magnetique', t: 'Le séparateur multifonction', m: 'séparateur multifonction bouteille air boues magnétique',
      el: {
        b: ['bal', 400, 230, { n: 0.5 }],
        a: ['aimant', 400, 330, { on: 1 }],
        p: ['purg', 400, 110, { on: 1 }],
      },
      e: [
        ['Trois en un', 'Découplage, dégazage et désembouage dans un seul corps.', 'Un seul appareil fait trois choses.', {}],
        ['L’aimant', 'Il retient les boues magnétiques.', 'Un aimant attrape les boues.', {}],
        ['L’entretien', 'Purge régulière des boues en partie basse.', 'On vide les boues régulièrement.', {}],
      ],
    },
  ],
};
