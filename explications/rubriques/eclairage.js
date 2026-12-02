// Rubrique : éclairage.
export default {
  id: 'eclairage',
  titre: 'Éclairage',
  icone: 'flash',
  resume: 'Lumens, lux, rendu des couleurs, température de couleur, gradation, gestion.',
  fiches: [
    {
      id: 'lumen-lux', t: 'Lumens et lux', m: 'lumen lux flux lumineux éclairement surface',
      el: {
        l: ['lamp', 400, 100, { on: 1 }],
        a: ['fleche', 400, 130, { dx: 0, dy: 160, c: '#F2A23A', on: 1 }],
        p: ['pl', 400, 330, { w: 400, n: 0.1 }],
        m: ['multi', 640, 330, { t: '500 lux' }],
      },
      e: [
        ['Le lumen', 'Quantité totale de lumière émise par la source.', 'Le lumen mesure la lumière produite.', {}],
        ['Le lux', 'Quantité de lumière reçue par m² sur la surface éclairée.', 'Le lux mesure la lumière reçue sur la table.', {}],
        ['Les besoins', 'Bureau autour de 500 lux, circulation bien moins.', 'Un bureau demande plus de lumière qu’un couloir.', {}],
      ],
    },
    {
      id: 'efficacite-lumineuse', t: 'L’efficacité lumineuse', m: 'efficacité lumineuse lm/w led halogène incandescence',
      el: {
        a: ['jauge', 400, 120, { w: 340, n: 0.1, t: 'Incandescence' }],
        b: ['jauge', 400, 220, { w: 340, n: 0.2, t: 'Halogène' }],
        c: ['jauge', 400, 320, { w: 340, n: 0.9, t: 'LED' }],
      },
      e: [
        ['Lumière par watt', 'L’efficacité se mesure en lumens par watt.', 'On compare la lumière produite par watt consommé.', {}],
        ['Les anciennes lampes', 'L’incandescence transforme surtout l’électricité en chaleur.', 'Les vieilles ampoules chauffent plus qu’elles n’éclairent.', {}],
        ['La LED', 'Plusieurs fois plus efficace, et durable.', 'La LED éclaire beaucoup plus pour moins d’énergie.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'temperature-couleur', t: 'La température de couleur', m: 'température couleur kelvin blanc chaud froid 2700 4000',
      el: {
        a: ['lamp', 220, 200, { on: 1 }],
        b: ['lamp', 580, 200, { on: 1 }],
        la: ['txt', 220, 300, { t: '2 700 K', s: 14 }],
        lb: ['txt', 580, 300, { t: '5 000 K', s: 14 }],
      },
      e: [
        ['En kelvins', 'Une valeur basse donne un blanc chaud, une valeur haute un blanc froid.', 'Le chiffre indique si la lumière est chaude ou froide.', {}],
        ['Le logement', 'Blanc chaud pour les pièces de vie.', 'Une lumière chaude pour se détendre.', {}],
        ['Le travail', 'Blanc neutre pour les bureaux et ateliers.', 'Une lumière plus blanche pour travailler.', {}],
      ],
    },
    {
      id: 'irc-rendu-couleurs', t: 'Le rendu des couleurs', m: 'irc ra rendu couleurs led qualité lumière',
      el: {
        l: ['lamp', 400, 100, { on: 1 }],
        a: ['boite', 260, 300, { w: 100, h: 60, t: 'IRC 70' }],
        b: ['boite', 540, 300, { w: 100, h: 60, t: 'IRC 90' }],
      },
      e: [
        ['Voir les vraies couleurs', 'L’IRC indique la fidélité des couleurs sous la lumière.', 'Il indique si les couleurs paraissent naturelles.', {}],
        ['Un IRC élevé', 'Au-dessus de 80 pour les locaux courants, 90 pour les usages exigeants.', 'Plus le chiffre est élevé, mieux c’est.', { b: { a: 1 } }],
        ['Bien choisir', 'Une LED bon marché a parfois un rendu terne.', 'Une ampoule bon marché peut rendre les couleurs ternes.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'gradation-dali', t: 'Graduer et piloter l’éclairage', m: 'gradation dali 1-10v commande éclairage scénarios',
      el: {
        a: ['auto', 200, 230, { on: 1, t: 'Commande' }],
        f: ['fi', [240, 230, 640, 230], { c: 'bus', v: 1 }],
        l1: ['lamp', 400, 140, { on: 1, n: 0.5 }],
        l2: ['lamp', 600, 140, { on: 1, n: 0.8 }],
      },
      e: [
        ['Faire varier', 'Une commande ajuste le niveau de chaque luminaire.', 'On peut régler l’intensité de chaque lampe.', {}],
        ['Par bus', 'Un bus numérique adresse chaque luminaire individuellement.', 'Chaque lampe peut être commandée séparément.', {}],
        ['Des scénarios', 'Réunion, présentation, ménage : ambiances préréglées.', 'On prépare des ambiances selon l’usage.', { l1: { n: 0.2 }, l2: { n: 0.3 } }],
      ],
    },
    {
      id: 'lumiere-du-jour', t: 'Profiter de la lumière du jour', m: 'lumière naturelle capteur luminosité gradation automatique',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        f: ['fenetre', 220, 230, { n: 0 }],
        l: ['lamp', 560, 120, { on: 1, n: 0.3 }],
        c: ['multi', 560, 320, { t: '500 lux' }],
      },
      e: [
        ['Un capteur', 'Un capteur mesure la lumière disponible dans la pièce.', 'Un capteur mesure la lumière du jour.', {}],
        ['Compléter seulement', 'L’éclairage fournit seulement le complément.', 'Les lampes ne donnent que ce qui manque.', {}],
        ['Le soir', 'Quand le jour baisse, l’éclairage augmente progressivement.', 'Le soir, les lampes augmentent doucement.', { s: { on: 0 }, l: { n: 1 } }],
      ],
    },
    {
      id: 'led-chaleur-duree', t: 'Une LED craint la chaleur', m: 'led chaleur durée vie dissipateur encastré',
      el: {
        l: ['lamp', 400, 200, { on: 1 }],
        d: ['boite', 400, 120, { w: 160, h: 30, t: 'Dissipateur' }],
        th: ['thermo', 620, 200, { n: 85 }],
      },
      e: [
        ['Elle chauffe peu, mais', 'La LED dégage moins de chaleur, mais son électronique craint la température.', 'La LED n’aime pas la chaleur.', {}],
        ['Le dissipateur', 'Il évacue la chaleur : à ne pas étouffer sous un isolant.', 'Une partie métallique évacue la chaleur.', {}],
        ['Durée de vie', 'Trop chaude, sa durée de vie chute.', 'Trop chaude, elle dure beaucoup moins.', { th: { a: 1 } }],
      ],
    },
    {
      id: 'eblouissement', t: 'L’éblouissement', m: 'éblouissement ugr luminaire écran confort visuel',
      el: {
        l: ['lamp', 400, 100, { on: 1, s: 1.3 }],
        e: ['ecran', 400, 300, { t: 'Reflet' }],
        p: ['perso', 600, 320, { n: 0.6 }],
      },
      e: [
        ['Une source trop brillante', 'Une source visible trop lumineuse fatigue les yeux.', 'Une lumière trop vive fatigue les yeux.', {}],
        ['Les reflets', 'Les reflets sur les écrans gênent le travail.', 'Les reflets sur l’écran gênent.', { e: { a: 1 } }],
        ['Les remèdes', 'Luminaires à diffuseur, bonne implantation.', 'On choisit des luminaires qui diffusent la lumière.', { e: { a: 0 } }],
      ],
    },
    {
      id: 'eclairage-exterieur', t: 'L’éclairage extérieur', m: 'éclairage extérieur détection horloge astronomique pollution lumineuse',
      el: {
        l: ['lamp', 300, 120, { on: 1 }],
        h: ['horl', 560, 120, { on: 1 }],
        m: ['maison', 560, 300, { w: 180, h: 130, n: 0.3 }],
      },
      e: [
        ['Horloge astronomique', 'Elle allume et éteint selon le lever et le coucher du soleil.', 'Une horloge suit le coucher du soleil.', {}],
        ['Détection', 'Allumage seulement au passage.', 'La lumière s’allume au passage.', {}],
        ['Vers le bas', 'Orienter vers le sol limite la pollution lumineuse.', 'On éclaire vers le sol, pas vers le ciel.', {}],
      ],
    },
    {
      id: 'remplacement-tubes-led', t: 'Remplacer les tubes fluorescents', m: 'tube fluorescent led ballast starter remplacement',
      el: {
        t: ['boite', 400, 160, { w: 400, h: 30, t: 'Tube' }],
        b: ['boite', 400, 260, { w: 120, h: 40, t: 'Ballast' }],
        f: ['fi', [140, 260, 340, 260], { c: 'L', v: 1 }],
      },
      e: [
        ['Les tubes anciens', 'Ils utilisent un ballast et un starter.', 'Les anciens tubes ont un boîtier d’allumage.', {}],
        ['Le tube LED', 'Selon le modèle, le ballast est conservé ou doit être shunté par recâblage.', 'Le tube LED demande parfois de modifier le câblage.', { b: { a: 1 } }],
        ['Ou le luminaire complet', 'Remplacer le luminaire entier est souvent plus fiable.', 'Changer tout le luminaire est souvent plus simple.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'scintillement-led', t: 'Le scintillement', m: 'scintillement flicker led driver gradateur incompatible',
      el: {
        l: ['lamp', 300, 200, { on: 1, n: 0.6 }],
        o: ['onde', 560, 200, { k: 'pwm', on: 1, w: 200, h: 70 }],
        g: ['inter', 300, 360, { n: 1 }],
      },
      e: [
        ['Le symptôme', 'La lumière scintille, surtout en gradation.', 'La lumière clignote.', { l: { a: 1 } }],
        ['Les causes', 'Driver de mauvaise qualité ou variateur incompatible.', 'Un variateur ou une alimentation inadaptés.', {}],
        ['Le remède', 'Choisir lampe et variateur compatibles.', 'On choisit des modèles compatibles.', { l: { a: 0 } }],
      ],
    },
    {
      id: 'eclairage-consommation-bureaux', t: 'L’éclairage dans les bureaux', m: 'éclairage bureaux consommation extinction nuit détection',
      el: {
        p: ['piece', 400, 240, { w: 600, h: 300, t: 'Plateau' }],
        l1: ['lamp', 250, 130, { on: 1 }],
        l2: ['lamp', 550, 130, { on: 1 }],
        h: ['horl', 680, 330, { on: 1 }],
      },
      e: [
        ['Un poste important', 'L’éclairage pèse dans la consommation électrique des bureaux.', 'L’éclairage consomme beaucoup dans les bureaux.', {}],
        ['Éteindre la nuit', 'Extinction programmée et sur détection.', 'On éteint automatiquement la nuit.', { l1: { on: 0 }, l2: { on: 0 } }],
        ['Moderniser', 'LED et gestion divisent fortement la consommation.', 'Les LED et une bonne gestion réduisent beaucoup la facture.', {}],
      ],
    },
    {
      id: 'luminaire-ip-exterieur', t: 'Luminaires et humidité', m: 'luminaire étanche ip salle bains extérieur parking',
      el: {
        l: ['lamp', 300, 160, { on: 1 }],
        g: ['goutte', 300, 80, { on: 1 }],
        x: ['boite', 560, 160, { w: 120, h: 50, t: 'IP65' }],
      },
      e: [
        ['Locaux humides', 'Salles de bains, parkings, extérieurs : luminaires étanches.', 'Dans les lieux humides, les luminaires doivent être étanches.', {}],
        ['L’indice', 'L’indice de protection indique la résistance à l’eau et la poussière.', 'Un indice indique l’étanchéité.', { x: { a: 1 } }],
        ['Les presse-étoupes', 'Une entrée de câble mal serrée annule l’étanchéité.', 'L’entrée du câble doit être bien serrée.', { x: { a: 0 } }],
      ],
    },
    {
      id: 'eclairage-local-technique', t: 'Éclairer les locaux techniques', m: 'éclairage local technique chaufferie lecture intervention',
      el: {
        p: ['piece', 400, 240, { w: 560, h: 300, t: 'Chaufferie' }],
        l: ['lamp', 400, 120, { on: 1 }],
        c: ['chaud', 300, 280, { on: 1, k: 'gaz', s: 0.5 }],
        m: ['mano', 520, 280, { n: 1.5, mx: 4, t: 'bar' }],
      },
      e: [
        ['Pour intervenir', 'Un bon éclairage permet de lire les appareils et travailler en sécurité.', 'Il faut bien voir pour intervenir.', {}],
        ['Bien répartir', 'Éviter les zones d’ombre derrière les équipements.', 'Pas de zones d’ombre.', {}],
        ['Le secours', 'Un éclairage de sécurité permet de sortir en cas de coupure.', 'Un éclairage de secours en cas de coupure.', {}],
      ],
    },
    {
      id: 'lampe-culot-choix', t: 'Choisir une lampe', m: 'choisir lampe culot e27 gu10 lumens équivalence',
      el: {
        a: ['lamp', 200, 200, { on: 1 }],
        b: ['lamp', 400, 200, { on: 1 }],
        c: ['lamp', 600, 200, { on: 1 }],
        x: ['boite', 400, 340, { w: 280, h: 40, t: 'Lumens, culot, K' }],
      },
      e: [
        ['Le culot', 'Vérifier le culot adapté au luminaire.', 'On vérifie le culot.', {}],
        ['Les lumens', 'Choisir par lumens, plus par watts.', 'On choisit par la lumière produite, pas par les watts.', {}],
        ['La teinte', 'Température de couleur adaptée à la pièce.', 'On choisit une teinte adaptée.', {}],
      ],
    },
    {
      id: 'eclairage-dechets-recyclage', t: 'Recycler les lampes', m: 'recyclage lampes fluorescentes mercure collecte déchets',
      el: {
        l: ['lamp', 260, 200, { on: 0 }],
        b: ['boite', 520, 260, { w: 160, h: 120, t: 'Collecte' }],
        f: ['fleche', 320, 220, { dx: 100, dy: 20, c: '#2E8B57', on: 1 }],
      },
      e: [
        ['Pas à la poubelle', 'Les lampes fluorescentes contiennent du mercure.', 'Certaines lampes contiennent du mercure.', {}],
        ['La collecte', 'Points de collecte dédiés pour lampes et luminaires.', 'On les dépose dans un point de collecte.', {}],
        ['Le recyclage', 'Verre, métaux et poudres sont récupérés.', 'Leurs matériaux sont recyclés.', {}],
      ],
    },
  ],
};
