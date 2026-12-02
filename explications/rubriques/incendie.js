// Rubrique : sécurité incendie dans les installations.
export default {
  id: 'incendie',
  titre: 'Sécurité incendie',
  icone: 'flame',
  resume: 'Triangle du feu, extincteurs, sprinklers, clapets coupe-feu, compartimentage.',
  fiches: [
    {
      id: 'triangle-feu', t: 'Le triangle du feu', m: 'triangle feu combustible comburant chaleur extinction',
      el: {
        a: ['boite', 400, 100, { w: 160, h: 40, t: 'Combustible' }],
        b: ['boite', 220, 340, { w: 160, h: 40, t: 'Oxygène' }],
        c: ['boite', 580, 340, { w: 160, h: 40, t: 'Chaleur' }],
        f: ['flam', 400, 250, { on: 1, n: 0.6 }],
      },
      e: [
        ['Trois éléments', 'Un feu a besoin d’un combustible, d’oxygène et d’une source de chaleur.', 'Un feu a besoin de trois choses.', {}],
        ['Supprimer un côté', 'Retirer l’un des trois éteint le feu.', 'Retirer l’une d’elles éteint le feu.', { b: { a: 1 }, f: { n: 0.2 } }],
        ['Les moyens', 'Refroidir (eau), étouffer (CO₂, couverture), retirer le combustible.', 'On refroidit, on étouffe ou on retire ce qui brûle.', { b: { a: 0 }, f: { on: 0 } }],
      ],
    },
    {
      id: 'extincteur-choix', t: 'Choisir l’extincteur', m: 'extincteur eau co2 poudre classe feu électrique',
      el: {
        a: ['cuve', 200, 260, { n: 0.8, c: 'ef', s: 0.5 }],
        b: ['cuve', 400, 260, { n: 0.8, c: 'gz', s: 0.5 }],
        c: ['cuve', 600, 260, { n: 0.8, c: 'fi', s: 0.5 }],
        la: ['txt', 200, 380, { t: 'Eau', s: 13 }],
        lb: ['txt', 400, 380, { t: 'CO₂', s: 13 }],
        lc: ['txt', 600, 380, { t: 'Poudre', s: 13 }],
      },
      e: [
        ['Eau pulvérisée', 'Feux de solides (bois, papier) ; additif pour certains liquides.', 'L’eau pour le bois et le papier.', {}],
        ['CO₂', 'Feux d’origine électrique : n’abîme pas les équipements.', 'Le CO₂ pour les feux électriques.', { b: { a: 1 } }],
        ['Poudre', 'Polyvalente, mais salissante ; utilisée en chaufferie et extérieur.', 'La poudre est polyvalente mais salit.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'clapet-coupe-feu', t: 'Le clapet coupe-feu', m: 'clapet coupe-feu gaine traversée paroi fusible déclenchement',
      el: {
        m: ['mur', 400, 230, { w: 40, h: 320, k: 'beton' }],
        g: ['ga', [100, 230, 700, 230], { c: 'vi', v: 1 }],
        c: ['reg', 400, 230, { n: 1 }],
      },
      e: [
        ['Traverser un mur coupe-feu', 'Une gaine qui traverse une paroi coupe-feu crée un passage pour le feu.', 'Une gaine qui traverse un mur peut laisser passer le feu.', {}],
        ['Le clapet', 'Il se ferme sur fusible thermique ou commande et reconstitue la paroi.', 'En cas d’incendie, le clapet se ferme.', { c: { n: 0 }, g: { v: 0 } }],
        ['L’entretien', 'Essais de fonctionnement périodiques, accès à prévoir.', 'Il doit être testé régulièrement.', {}],
      ],
    },
    {
      id: 'sprinkler', t: 'Les sprinklers', m: 'sprinkler extinction automatique ampoule eau réseau',
      el: {
        t: ['tu', [100, 100, 700, 100], { c: 'ef', v: 0 }],
        s: ['boite', 400, 120, { w: 20, h: 20 }],
        f: ['flam', 400, 360, { on: 1, n: 0.6 }],
        g: ['goutte', 400, 200, { on: 0 }],
      },
      e: [
        ['Un réseau en eau', 'Des têtes réparties au plafond sont alimentées en permanence.', 'Des têtes d’arrosage sont réparties au plafond.', {}],
        ['Déclenchement local', 'L’ampoule de la tête éclate à la chaleur : seule celle-ci arrose.', 'Seule la tête au-dessus du feu s’ouvre.', { g: { on: 1 }, t: { v: 1 } }],
        ['Efficace', 'Le feu est maîtrisé tôt avec peu d’eau.', 'Le feu est maîtrisé très tôt.', { f: { n: 0.1 } }],
      ],
    },
    {
      id: 'ria-colonne', t: 'RIA et colonnes sèches', m: 'ria robinet incendie armé colonne sèche pompiers',
      el: {
        r: ['robi', 220, 230, {}],
        c: ['tu', [500, 420, 500, 60], { c: 'ef', v: 0, w: 16 }],
        p: ['perso', 650, 380, { n: 0.6 }],
      },
      e: [
        ['Le RIA', 'Un tuyau semi-rigide sous pression, utilisable par les occupants formés.', 'Un tuyau d’incendie prêt à l’emploi.', {}],
        ['La colonne sèche', 'Une colonne vide que les pompiers alimentent depuis l’extérieur.', 'Un tuyau vide que les pompiers remplissent.', { c: { v: 1 } }],
        ['Les vérifications', 'Contrôles périodiques de pression et d’état.', 'Ils sont vérifiés régulièrement.', {}],
      ],
    },
    {
      id: 'compartimentage', t: 'Le compartimentage', m: 'compartimentage portes coupe-feu ferme-porte désenfumage propagation',
      el: {
        a: ['piece', 260, 240, { w: 280, h: 260, t: 'Zone 1' }],
        b: ['piece', 560, 240, { w: 280, h: 260, t: 'Zone 2' }],
        f: ['flam', 260, 280, { on: 1, n: 0.5 }],
        p: ['boite', 410, 300, { w: 20, h: 80 }],
      },
      e: [
        ['Limiter la propagation', 'Le bâtiment est découpé en zones séparées par des parois coupe-feu.', 'Le bâtiment est découpé en zones.', {}],
        ['Les portes', 'Portes coupe-feu munies de ferme-porte, jamais calées ouvertes.', 'Les portes coupe-feu doivent rester fermées.', { p: { a: 1 } }],
        ['Les traversées', 'Calfeutrer chaque passage de tuyau ou câble.', 'Chaque trou de passage doit être rebouché.', { p: { a: 0 } }],
      ],
    },
    {
      id: 'calfeutrement-traversees', t: 'Calfeutrer les traversées', m: 'calfeutrement traversée coupe-feu mortier mastic collier intumescent',
      el: {
        m: ['mur', 400, 230, { w: 60, h: 320, k: 'beton' }],
        t: ['tu', [100, 200, 700, 200], { c: 'ch' }],
        u: ['tu', [100, 280, 700, 280], { c: 'va', v: 0 }],
        x: ['boite', 400, 280, { w: 70, h: 30 }],
      },
      e: [
        ['Après les travaux', 'Chaque passage créé dans une paroi coupe-feu doit être refermé.', 'Chaque trou fait dans un mur coupe-feu se rebouche.', {}],
        ['Des produits adaptés', 'Mortier, mastic, collier intumescent pour les tubes plastiques.', 'On utilise des produits spéciaux.', { $r: [['x', 'Collier']] }],
        ['Tracer', 'Étiquette et photo de chaque calfeutrement.', 'On note et on photographie chaque rebouchage.', {}],
      ],
    },
    {
      id: 'detection-incendie', t: 'La détection incendie', m: 'détecteur fumée chaleur centrale alarme ssi',
      el: {
        d: ['detect', 260, 110, { on: 1, k: 'fumee' }],
        e: ['detect', 540, 110, { on: 1, k: 'fumee' }],
        a: ['auto', 400, 330, { on: 1, t: 'Centrale' }],
        f: ['fi', [260, 140, 260, 330, 360, 330], { c: 'bus', v: 1 }],
      },
      e: [
        ['Détecter tôt', 'Détecteurs de fumée ou de chaleur selon les locaux.', 'Des détecteurs repèrent la fumée.', {}],
        ['Alerter', 'La centrale déclenche l’alarme et des actions automatiques.', 'Une centrale déclenche l’alarme.', { d: { a: 1 }, a: { a: 1 } }],
        ['Asservir', 'Arrêt de la ventilation, fermeture des clapets, ouverture du désenfumage.', 'Elle arrête la ventilation et ferme les clapets.', {}],
      ],
    },
    {
      id: 'arret-ventilation-incendie', t: 'Couper la ventilation en cas de feu', m: 'arrêt ventilation incendie cta asservissement fumées propagation',
      el: {
        c: ['caiss', 400, 120, { on: 1 }],
        g: ['ga', [400, 160, 400, 320], { c: 'so', v: 1 }],
        d: ['detect', 600, 320, { on: 1, k: 'fumee' }],
      },
      e: [
        ['Le risque', 'Une centrale de ventilation peut propager les fumées dans tout le bâtiment.', 'La ventilation pourrait répandre la fumée.', {}],
        ['L’asservissement', 'La détection arrête la centrale et ferme les clapets.', 'L’alarme arrête la ventilation.', { d: { a: 1 }, c: { on: 0 }, g: { v: 0 } }],
        ['Ne pas shunter', 'Ces liaisons doivent rester actives et testées.', 'Ces sécurités doivent toujours fonctionner.', {}],
      ],
    },
    {
      id: 'stockage-chaufferie-interdit', t: 'Rien de stocké en chaufferie', m: 'stockage chaufferie interdit combustible cartons incendie',
      el: {
        p: ['piece', 400, 240, { w: 560, h: 300, t: 'Chaufferie' }],
        c: ['chaud', 300, 260, { on: 1, k: 'gaz', s: 0.6 }],
        b: ['boite', 560, 300, { w: 100, h: 80, t: 'Cartons' }],
      },
      e: [
        ['Une erreur fréquente', 'Cartons, bidons et meubles entreposés près des chaudières.', 'On y entrepose souvent des objets.', { b: { a: 1 } }],
        ['Le danger', 'Ils alimentent un feu et gênent l’accès.', 'Ils peuvent prendre feu et gêner l’accès.', {}],
        ['La règle', 'Local dégagé, accès libre, extincteur à l’entrée.', 'La chaufferie doit rester vide.', { b: { hid: 1 } }],
      ],
    },
    {
      id: 'permis-feu', t: 'Le permis de feu', m: 'permis feu travaux par point chaud soudure surveillance',
      el: {
        f: ['flam', 300, 260, { on: 1, n: 0.5 }],
        x: ['boite', 560, 160, { w: 180, h: 60, t: 'Permis de feu' }],
        h: ['horl', 560, 320, { on: 1 }],
      },
      e: [
        ['Avant', 'Analyse des risques, protection des matériaux, extincteur prêt.', 'Avant de souder, on protège autour.', {}],
        ['Pendant', 'Surveillance des projections.', 'On surveille les étincelles.', {}],
        ['Après', 'Surveillance prolongée après la fin des travaux.', 'On surveille encore après la fin.', { f: { on: 0 } }],
      ],
    },
    {
      id: 'feu-electrique-reaction', t: 'Un feu électrique', m: 'feu électrique couper courant co2 pas eau',
      el: {
        t: ['tabl', 300, 230, { w: 220, h: 260 }],
        f: ['flam', 300, 200, { on: 1, n: 0.4 }],
        c: ['cuve', 580, 280, { n: 0.8, c: 'gz', s: 0.5 }],
      },
      e: [
        ['Couper le courant', 'Si possible, couper l’alimentation en amont.', 'D’abord, on coupe le courant.', {}],
        ['Le bon extincteur', 'CO₂ ; jamais d’eau en jet sur une installation sous tension.', 'On utilise un extincteur CO₂, jamais d’eau.', { c: { a: 1 } }],
        ['Appeler', 'Prévenir les secours, évacuer si le feu ne cède pas.', 'On appelle les secours si nécessaire.', { f: { on: 0 } }],
      ],
    },
    {
      id: 'fumees-dangers', t: 'Pourquoi les fumées tuent', m: 'fumées toxiques monoxyde opacité chaleur évacuation bas',
      el: {
        p: ['piece', 400, 240, { w: 560, h: 300, t: 'Couloir' }],
        g: ['gaz', 400, 140, { on: 1, n: 0.8, c: '#3B332C', t: 'Fumées' }],
        q: ['perso', 400, 330, { n: 0.5 }],
      },
      e: [
        ['Toxiques', 'Les fumées contiennent du monoxyde de carbone et des gaz toxiques.', 'Les fumées sont toxiques.', {}],
        ['Elles montent', 'L’air reste plus respirable près du sol.', 'L’air est meilleur près du sol.', {}],
        ['Évacuer', 'Sortir vite en restant bas, fermer les portes derrière soi.', 'On sort vite, baissé, en fermant les portes.', {}],
      ],
    },
    {
      id: 'eclairage-securite', t: 'L’éclairage de sécurité', m: 'éclairage sécurité baes évacuation batterie test',
      el: {
        l: ['lamp', 400, 110, { on: 1 }],
        f: ['fleche', 300, 300, { dx: 200, dy: 0, c: '#2E8B57', on: 1, t: 'Sortie' }],
        b: ['batte', 600, 110, { n: 0.9 }],
      },
      e: [
        ['Coupure de courant', 'Des blocs autonomes s’allument sur batterie.', 'En cas de coupure, des blocs s’allument.', {}],
        ['Guider', 'Ils balisent le chemin vers les sorties.', 'Ils indiquent la sortie.', {}],
        ['Tester', 'Tests réguliers d’autonomie, batteries à remplacer.', 'On les teste régulièrement.', { b: { n: 0.3, a: 1 } }],
      ],
    },
    {
      id: 'materiaux-reaction-feu', t: 'La réaction au feu des matériaux', m: 'réaction feu matériaux isolant classement incombustible',
      el: {
        a: ['mur', 260, 230, { w: 80, h: 240, k: 'iso' }],
        b: ['mur', 540, 230, { w: 80, h: 240, k: 'pierre' }],
        f: ['flam', 260, 380, { on: 1, n: 0.4 }],
      },
      e: [
        ['Un classement', 'Chaque matériau est classé selon sa contribution au feu.', 'Chaque matériau a un classement au feu.', {}],
        ['Les isolants', 'Certains brûlent, d’autres sont incombustibles (laines minérales).', 'Certains isolants brûlent, d’autres non.', {}],
        ['Le choix', 'Le classement exigé dépend de l’emplacement et du bâtiment.', 'Le choix dépend de l’endroit.', {}],
      ],
    },
    {
      id: 'consignes-evacuation', t: 'Les consignes d’évacuation', m: 'consignes évacuation plan point rassemblement exercice',
      el: {
        x: ['boite', 300, 230, { w: 260, h: 200, t: 'Plan' }],
        p: ['perso', 600, 300, { n: 0.6 }],
        f: ['fleche', 520, 200, { dx: 140, dy: 0, c: '#2E8B57', on: 1 }],
      },
      e: [
        ['Le plan affiché', 'Plans et consignes près des accès et en chaufferie.', 'Les plans d’évacuation sont affichés.', {}],
        ['Le point de rassemblement', 'Tout le monde se retrouve dehors pour être compté.', 'On se retrouve à un point de rassemblement.', {}],
        ['S’entraîner', 'Des exercices réguliers vérifient que chacun connaît le chemin et les consignes.', 'On s’entraîne régulièrement.', {}],
      ],
    },
  ],
};
