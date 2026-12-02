// Rubrique : émetteurs de chaleur.
export default {
  id: 'emetteurs',
  titre: 'Émetteurs de chaleur',
  icone: 'temperature',
  resume: 'Radiateurs, convecteurs, planchers, ventilo-convecteurs : choix, puissance, réglage.',
  fiches: [
    {
      id: 'radiateur-puissance-delta', t: 'La puissance d’un radiateur selon l’eau', m: 'radiateur puissance delta t 50 catalogue température moyenne',
      el: {
        r: ['rad', 260, 230, { n: 1, s: 1.5 }],
        s1: ['sond', 120, 120, { n: 75 }],
        s2: ['sond', 120, 340, { n: 65 }],
        j: ['jauge', 560, 230, { w: 240, n: 1, t: '1 000 W (ΔT 50)' }],
      },
      e: [
        ['La puissance catalogue', 'La puissance annoncée correspond à un écart de 50 K entre l’eau moyenne (70 °C) et la pièce (20 °C).', 'La puissance d’un radiateur est donnée pour une eau très chaude.', {}],
        ['Eau plus tiède', 'À 50 °C d’eau moyenne (ΔT 30), il ne donne plus qu’environ la moitié de sa puissance.', 'Avec une eau plus tiède, il chauffe environ deux fois moins.', { s1: { n: 55 }, s2: { n: 45 }, r: { n: 0.5 }, j: { n: 0.5, t: '510 W (ΔT 30)' } }],
        ['Conséquence', 'Pour passer en basse température (PAC, condensation), vérifier que les radiateurs sont assez grands ou en ajouter.', 'Pour chauffer avec une eau tiède, il faut parfois des radiateurs plus grands.', {}],
      ],
    },
    {
      id: 'radiateur-fonte-acier', t: 'Fonte, acier ou aluminium', m: 'radiateur fonte acier aluminium inertie montée température',
      el: {
        a: ['rad', 200, 200, { n: 0.8 }],
        b: ['rad', 400, 200, { n: 0.8 }],
        c: ['rad', 600, 200, { n: 0.8 }],
        la: ['txt', 200, 300, { t: 'Fonte', s: 14 }],
        lb: ['txt', 400, 300, { t: 'Acier', s: 14 }],
        lc: ['txt', 600, 300, { t: 'Aluminium', s: 14 }],
      },
      e: [
        ['La fonte', 'Lourde, beaucoup d’eau : monte lentement en température et garde la chaleur longtemps. Très durable.', 'La fonte chauffe lentement mais garde la chaleur longtemps.', {}],
        ['L’acier', 'Panneaux légers, peu d’eau, réaction rapide. Le plus courant aujourd’hui.', 'L’acier chauffe vite.', {}],
        ['L’aluminium', 'Très réactif, attention à la compatibilité de l’eau (pH) avec les autres métaux du circuit.', 'L’aluminium est très réactif mais demande une eau adaptée.', {}],
      ],
    },
    {
      id: 'radiateur-raccordement', t: 'Raccorder un radiateur', m: 'raccordement radiateur haut bas opposé même côté rendement',
      el: {
        r: ['rad', 400, 230, { n: 0.7, s: 1.6 }],
        a: ['tu', [120, 160, 330, 160], { c: 'ch', v: 1 }],
        b: ['tu', [470, 300, 680, 300], { c: 'fr', v: 1 }],
        x: ['boite', 400, 400, { w: 300, h: 40, t: 'Haut / bas opposés' }],
      },
      e: [
        ['Haut-bas opposés', 'Entrée en haut d’un côté, sortie en bas de l’autre : l’eau balaie tout le radiateur, rendement maximal.', 'L’eau entre en haut d’un côté et ressort en bas de l’autre.', {}],
        ['Même côté', 'Entrée et sortie du même côté : correct pour les petits radiateurs, la partie éloignée chauffe moins sur les grands.', 'Branché d’un seul côté, un grand radiateur chauffe moins au bout.', { x: { t: 'Même côté' } }],
        ['Bas-bas', 'Raccordement par le bas avec canne interne : discret, un peu moins performant selon les modèles.', 'Branché en bas, c’est discret mais un peu moins efficace.', { x: { t: 'Bas / bas' } }],
      ],
    },
    {
      id: 'radiateur-froid-haut', t: 'Radiateur froid en haut', m: 'radiateur froid haut air purge chaud bas',
      el: {
        r: ['rad', 400, 230, { n: 0.5, s: 1.6 }],
        b: ['bulles', 400, 170, { on: 1, w: 120, h: 20 }],
        p: ['purg', 520, 160, { on: 0 }],
        th: ['thermo', 640, 230, { n: 40 }],
      },
      e: [
        ['Le symptôme', 'Le bas du radiateur est chaud, le haut reste froid.', 'Le haut du radiateur reste froid.', {}],
        ['La cause', 'De l’air s’est accumulé au point haut du radiateur.', 'De l’air est coincé en haut.', { $r: [['b', 'Air']] }],
        ['Purger', 'Ouvrir le purgeur, laisser sortir l’air jusqu’à l’eau, refermer, contrôler la pression.', 'On ouvre le petit purgeur jusqu’à ce que l’eau sorte.', { p: { on: 1 }, b: { on: 0 }, r: { n: 1 }, th: { n: 60 } }],
      ],
    },
    {
      id: 'radiateur-froid-bas', t: 'Radiateur froid en bas', m: 'radiateur froid bas boues désembouage',
      el: {
        r: ['rad', 400, 230, { n: 0.5, s: 1.6 }],
        pa: ['part', 400, 290, { on: 1, w: 160, h: 30, n: 0.7, c: '#3B332C' }],
        th: ['thermo', 640, 230, { n: 45 }],
        t: ['tu', [120, 170, 330, 170], { c: 'ch', v: 1 }],
      },
      e: [
        ['Le symptôme', 'Le haut est chaud, le bas reste froid même après purge.', 'Le bas du radiateur reste froid.', {}],
        ['La cause', 'Des boues se sont déposées au fond du radiateur et bloquent la circulation.', 'Des boues se sont accumulées au fond.', { $r: [['pa', 'Boues']] }],
        ['Le remède', 'Rincer le radiateur ou désembouer le réseau, puis protéger : filtre, inhibiteur.', 'On nettoie le radiateur ou tout le circuit.', { pa: { on: 0 }, r: { n: 1 }, th: { n: 62 } }],
      ],
    },
    {
      id: 'ventilo-convecteur', t: 'Le ventilo-convecteur', m: 'ventilo-convecteur batterie ventilateur 2 tubes 4 tubes chaud froid',
      el: {
        u: ['ui', 400, 160, { on: 1, c: 'ch', s: 1.5 }],
        t: ['tu', [120, 300, 360, 300, 360, 200], { c: 'ch', v: 1 }],
        g: ['ga', [400, 220, 400, 320], { c: 'ch', v: 1, w: 20 }],
        th: ['thst', 640, 200, { t: '21 °C' }],
      },
      e: [
        ['Batterie et ventilateur', 'Un ventilateur souffle l’air de la pièce à travers une batterie alimentée en eau chaude ou froide.', 'Un ventilateur souffle de l’air à travers une batterie chaude ou froide.', {}],
        ['Deux ou quatre tubes', 'En 2 tubes, le réseau est chaud ou froid selon la saison ; en 4 tubes, chaque appareil choisit chaud ou froid.', 'Selon l’installation, on peut avoir chaud ou froid au choix dans chaque pièce.', { u: { c: 'fr' }, t: { c: 'gl' }, g: { c: 'fr' } }],
        ['Entretien', 'Filtres à nettoyer, bac à condensats à vérifier en mode froid.', 'Les filtres doivent être nettoyés régulièrement.', {}],
      ],
    },
    {
      id: 'plancher-chauffant-pose', t: 'La pose d’un plancher chauffant', m: 'plancher chauffant isolant tubes chape pas de pose boucle',
      el: {
        pl: ['pl', 400, 300, { w: 600, n: 0.6 }],
        i: ['mur', 400, 360, { w: 600, h: 30, k: 'iso' }],
        c: ['coll', 140, 160, { n: 5, c: 'ch' }],
        x: ['boite', 560, 160, { w: 200, h: 40, t: 'Pas 10 à 20 cm' }],
      },
      e: [
        ['L’isolant dessous', 'Un isolant sous les tubes envoie la chaleur vers le haut, pas vers le sol.', 'Un isolant sous les tubes évite de chauffer le sol inutilement.', {}],
        ['Les boucles', 'Les tubes sont posés en boucles de longueur limitée, avec un pas resserré près des murs froids.', 'Les tuyaux forment des boucles dans la dalle.', {}],
        ['La chape', 'Une chape enrobe les tubes et diffuse la chaleur. Première mise en chauffe progressive selon un protocole.', 'Une chape recouvre les tuyaux ; la première chauffe se fait doucement.', {}],
      ],
    },
    {
      id: 'collecteur-reglage-debits', t: 'Régler les débits d’un collecteur', m: 'collecteur plancher débitmètres réglage boucles équilibrage',
      el: {
        c: ['coll', 400, 160, { n: 6, c: 'ch', s: 1.4 }],
        d: ['cpt', 400, 260, { t: '1,5 L/min' }],
        p: ['pl', 400, 380, { w: 520, n: 0.5 }],
      },
      e: [
        ['Des boucles de longueurs différentes', 'Une boucle courte prend trop de débit, une longue pas assez.', 'Les boucles n’ont pas toutes la même longueur.', {}],
        ['Les débitmètres', 'Chaque boucle a un débitmètre réglable sur le collecteur.', 'Chaque boucle a un petit réglage avec indicateur.', {}],
        ['Régler', 'Ajuster chaque boucle au débit calculé, proportionnel à sa surface et à ses besoins.', 'On règle chaque boucle à la bonne valeur.', { p: { n: 0.7 } }],
      ],
    },
    {
      id: 'tete-electrothermique', t: 'La tête électrothermique', m: 'tête électrothermique actionneur plancher collecteur thermostat',
      el: {
        c: ['coll', 400, 220, { n: 4, c: 'ch' }],
        t: ['boite', 340, 140, { w: 50, h: 30, t: 'T' }],
        th: ['thst', 640, 160, { t: '20 °C' }],
        f: ['fi', [610, 160, 365, 140], { c: 'cmd', v: 0 }],
      },
      e: [
        ['Une cire chauffée', 'Une petite résistance chauffe un élément dilatable qui pousse ou libère la vanne de la boucle.', 'Un petit moteur thermique ouvre ou ferme la boucle.', {}],
        ['Commandée par le thermostat', 'La pièce demande : la tête s’alimente et ouvre en 2 à 4 minutes.', 'Quand la pièce a froid, la boucle s’ouvre doucement.', { f: { v: 1 }, t: { c: '#F26426' } }],
        ['Les pannes', 'Tête bloquée : la pièce reste froide ou trop chaude. Vérifier l’alimentation et la course.', 'Une tête bloquée laisse la pièce trop froide ou trop chaude.', {}],
      ],
    },
    {
      id: 'convecteur-electrique', t: 'Convecteur, panneau, inertie', m: 'convecteur électrique panneau rayonnant inertie radiateur électrique',
      el: {
        a: ['chaud', 200, 230, { on: 1, k: 'elec', s: 0.7 }],
        b: ['chaud', 400, 230, { on: 1, k: 'elec', s: 0.7 }],
        c: ['chaud', 600, 230, { on: 1, k: 'elec', s: 0.7 }],
        la: ['txt', 200, 330, { t: 'Convecteur', s: 13 }],
        lb: ['txt', 400, 330, { t: 'Rayonnant', s: 13 }],
        lc: ['txt', 600, 330, { t: 'Inertie', s: 13 }],
      },
      e: [
        ['Même rendement', 'Tous transforment 1 kWh d’électricité en 1 kWh de chaleur.', 'Tous ces radiateurs donnent autant de chaleur qu’ils consomment.', {}],
        ['La différence : le confort', 'Le convecteur chauffe l’air (stratification), le rayonnant chauffe les surfaces, l’inertie lisse la température.', 'Ils diffèrent par le confort qu’ils procurent.', {}],
        ['La régulation compte', 'Un thermostat électronique précis et une programmation font plus d’économies que le type d’appareil.', 'Un bon thermostat compte plus que le type de radiateur.', {}],
      ],
    },
    {
      id: 'seche-serviettes', t: 'Le sèche-serviettes', m: 'sèche-serviettes salle de bains mixte résistance appoint',
      el: {
        r: ['rad', 300, 230, { n: 0.8, s: 1.4 }],
        f: ['fi', [440, 300, 640, 300], { c: 'L', v: 0 }],
        x: ['boite', 560, 160, { w: 160, h: 40, t: 'Mixte' }],
        h: ['horl', 560, 360, { on: 1 }],
      },
      e: [
        ['Sur le chauffage central', 'Raccordé au circuit d’eau, il ne chauffe que lorsque le chauffage fonctionne.', 'Il chauffe avec le chauffage central.', {}],
        ['Mixte', 'Une résistance permet de l’utiliser seul, en mi-saison ou en été.', 'Une résistance permet de l’allumer seul.', { f: { v: 1 } }],
        ['Programmer', 'Une minuterie évite qu’il reste allumé inutilement.', 'Une minuterie évite de le laisser allumé.', { f: { v: 0 } }],
      ],
    },
    {
      id: 'aerotherme', t: 'L’aérotherme', m: 'aérotherme atelier entrepôt soufflage hauteur déstratificateur',
      el: {
        u: ['vent', 400, 120, { on: 1 }],
        g: ['ga', [400, 150, 400, 320], { c: 'ch', v: 1, w: 30 }],
        pi: ['piece', 400, 260, { w: 600, h: 320, t: 'Atelier' }],
        th: ['thermo', 650, 120, { n: 28 }],
      },
      e: [
        ['Chauffer un grand volume', 'Batterie et ventilateur puissant soufflent l’air chaud dans les ateliers et entrepôts.', 'Un gros ventilateur souffle de l’air chaud dans les grands locaux.', {}],
        ['La stratification', 'L’air chaud monte et s’accumule sous la toiture : il fait chaud en haut, froid en bas.', 'L’air chaud reste sous le toit.', {}],
        ['Le déstratificateur', 'Un ventilateur en hauteur renvoie l’air chaud vers le sol.', 'Un ventilateur renvoie la chaleur vers le bas.', { th: { n: 20 } }],
      ],
    },
    {
      id: 'panneau-radiant-gaz', t: 'Les tubes radiants', m: 'tubes radiants gaz industriel rayonnement hauteur',
      el: {
        t: ['tu', [120, 100, 680, 100], { c: 'ch', w: 18 }],
        f: ['flam', 120, 100, { on: 1, n: 0.5 }],
        a: ['fleche', 400, 120, { dx: 0, dy: 160, c: '#F2A23A', on: 1, t: 'Infrarouge' }],
        p: ['perso', 400, 330, { n: 0.6 }],
      },
      e: [
        ['Chauffer les personnes', 'Un brûleur chauffe un tube qui rayonne vers le bas : on chauffe les personnes et le sol, pas tout l’air.', 'Ce tube chaud chauffe directement les personnes en dessous.', {}],
        ['Pour les grands volumes', 'Idéal en hall haut sous plafond, mal isolé ou souvent ouvert.', 'C’est idéal dans les grands halls.', {}],
        ['La sécurité', 'Évacuation des produits de combustion, distances aux matériaux combustibles.', 'Les fumées doivent être évacuées et les distances respectées.', {}],
      ],
    },
    {
      id: 'emetteur-dimension-piece', t: 'Dimensionner l’émetteur d’une pièce', m: 'dimensionnement émetteur déperditions pièce w/m2',
      el: {
        pi: ['piece', 300, 230, { w: 360, h: 260, t: 'Séjour 25 m²' }],
        r: ['rad', 300, 300, { n: 0.8 }],
        j: ['jauge', 620, 160, { w: 200, n: 0.6, t: 'Besoin 1 500 W' }],
        k: ['jauge', 620, 300, { w: 200, n: 0.6, t: 'Émetteur 1 600 W' }],
      },
      e: [
        ['Calculer le besoin', 'Les déperditions de la pièce (parois, fenêtres, air) donnent la puissance nécessaire au froid de base.', 'On calcule combien la pièce perd de chaleur.', {}],
        ['Choisir à la bonne température', 'Choisir l’émetteur à la température d’eau réelle de l’installation, pas au ΔT 50 du catalogue.', 'On choisit le radiateur avec la vraie température de l’eau.', {}],
        ['Ne pas surdimensionner', 'Un léger surplus permet de baisser la loi d’eau ; un gros surdimensionnement coûte sans gain.', 'Un peu plus grand permet de chauffer avec une eau plus tiède.', {}],
      ],
    },
    {
      id: 'plafond-rafraichissant', t: 'Plafond et poutre froide', m: 'plafond rafraîchissant poutre froide eau 16 °C point rosée',
      el: {
        p: ['pl', 400, 90, { w: 560, n: 0.1 }],
        a: ['ga', [400, 110, 400, 280], { c: 'fr', v: 0.5, w: 30 }],
        pe: ['perso', 400, 330, { n: 0.5 }],
        h: ['ecran', 650, 260, { t: 'Rosée 13 °C' }],
      },
      e: [
        ['Rafraîchir par le plafond', 'De l’eau autour de 16-18 °C circule dans le plafond : il absorbe la chaleur par rayonnement et convection.', 'Le plafond rafraîchit doucement la pièce.', {}],
        ['Un grand confort', 'Pas de souffle d’air froid ni de bruit.', 'Pas de courant d’air ni de bruit.', {}],
        ['Le point de rosée', 'L’eau doit rester au-dessus du point de rosée de la pièce, sinon condensation au plafond : sonde d’humidité indispensable.', 'L’eau ne doit pas être trop froide pour éviter que le plafond goutte.', {}],
      ],
    },
    {
      id: 'radiateur-vanne-detentrice', t: 'Le té de réglage du radiateur', m: 'té réglage coude réglage détenteur radiateur préréglage',
      el: {
        r: ['rad', 400, 200, { n: 0.8, s: 1.3 }],
        v: ['van', 560, 310, { n: 0.4 }],
        t: ['tu', [500, 290, 560, 290, 560, 400], { c: 'fr', v: 0.5 }],
        o: ['boite', 680, 220, { w: 140, h: 40, t: '2,5 tours' }],
      },
      e: [
        ['Sur la sortie', 'Le té de réglage (détenteur), sur le retour du radiateur, limite son débit.', 'Un petit réglage sur la sortie du radiateur limite le débit.', {}],
        ['L’équilibrage', 'Il permet de réduire le débit des radiateurs proches pour en laisser aux éloignés.', 'On freine les radiateurs proches pour aider les plus loin.', {}],
        ['Ne pas confondre', 'Il ne sert pas à éteindre : la manœuvre au quotidien se fait sur le robinet thermostatique.', 'Pour régler la chaleur, on utilise l’autre robinet.', {}],
      ],
    },
  ],
};
