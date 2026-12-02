// Rubrique : eau potable dans le bâtiment.
export default {
  id: 'eauPotable',
  titre: 'Eau potable',
  icone: 'drop',
  resume: 'Branchement, compteur, pression, qualité, traitements, protection du réseau.',
  fiches: [
    {
      id: 'branchement-eau', t: 'Du réseau au robinet', m: 'branchement eau potable compteur regard robinet avant après',
      el: {
        a: ['tu', [60, 300, 740, 300], { c: 'ef', v: 1 }],
        c: ['cpt', 220, 300, { t: 'm³' }],
        v: ['van', 140, 300, { n: 1 }],
        r: ['robi', 660, 240, {}],
        k: ['clap', 320, 300, { on: 1 }],
      },
      e: [
        ['Le branchement', 'Une conduite relie le réseau public au compteur.', 'Un tuyau relie la rue à votre compteur.', {}],
        ['Le compteur', 'Robinet avant compteur, compteur, clapet anti-retour.', 'Le compteur est entouré d’un robinet et d’un clapet.', { $r: [['c', 'Compteur'], ['k', 'Anti-retour']] }],
        ['La limite', 'Après compteur, l’installation relève du propriétaire.', 'Après le compteur, c’est votre installation.', {}],
      ],
    },
    {
      id: 'pression-reseau-ville', t: 'La pression de l’eau', m: 'pression eau réseau ville étages réducteur surpresseur',
      el: {
        m: ['maison', 400, 220, { w: 300, h: 300, n: 0.4 }],
        a: ['mano', 160, 380, { n: 5, mx: 10, t: 'bar' }],
        b: ['mano', 640, 120, { n: 2, mx: 10, t: 'bar' }],
      },
      e: [
        ['Elle varie', 'La pression dépend du réseau et de l’altitude du bâtiment.', 'La pression change selon les endroits.', {}],
        ['En hauteur', 'Chaque 10 m de hauteur fait perdre environ 1 bar.', 'Plus on monte, moins il y a de pression.', {}],
        ['Corriger', 'Réducteur si trop forte, surpresseur si insuffisante.', 'On réduit ou on augmente selon le cas.', {}],
      ],
    },
    {
      id: 'eau-plomb-canalisations', t: 'Le plomb dans les canalisations', m: 'plomb canalisations anciennes santé remplacement eau stagnante',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ef', v: 0, w: 14 }],
        p: ['part', 400, 230, { on: 1, w: 200, h: 14, n: 0.4, c: '#8A8178' }],
        r: ['robi', 660, 170, {}],
      },
      e: [
        ['Les anciennes installations', 'Certains bâtiments anciens ont encore des tuyaux en plomb.', 'Les vieux bâtiments peuvent avoir des tuyaux en plomb.', {}],
        ['Le risque', 'Le plomb se dissout dans l’eau stagnante : toxique.', 'Le plomb passe dans l’eau qui stagne.', { p: { a: 1 } }],
        ['Remplacer', 'Remplacement des canalisations ; en attendant, laisser couler avant de boire.', 'Il faut les remplacer.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'eau-qualite-gout-chlore', t: 'Le goût de chlore', m: 'goût chlore eau robinet carafe désinfection réseau',
      el: {
        r: ['robi', 300, 160, {}],
        g: ['goutte', 300, 260, { on: 1 }],
        b: ['bal', 560, 260, { k: 'tampon', n: 0.6, s: 0.5 }],
      },
      e: [
        ['Une désinfection', 'Le distributeur ajoute un peu de chlore pour garder l’eau saine jusqu’au robinet.', 'Un peu de chlore protège l’eau jusqu’au robinet.', {}],
        ['Le goût', 'Il est normal et sans danger.', 'Son goût est normal.', {}],
        ['L’atténuer', 'Une carafe au réfrigérateur quelques heures le fait disparaître.', 'Une carafe au frigo fait partir le goût.', {}],
      ],
    },
    {
      id: 'eau-anti-calcaire-solutions', t: 'Les solutions anticalcaires', m: 'anticalcaire adoucisseur polyphosphates magnétique électronique',
      el: {
        a: ['adouc', 200, 230, { on: 1, n: 0.6 }],
        b: ['filt', 400, 230, { n: 0.3 }],
        c: ['aimant', 600, 230, { on: 1 }],
      },
      e: [
        ['L’adoucisseur', 'Il retire réellement le calcaire par échange d’ions.', 'L’adoucisseur retire vraiment le calcaire.', {}],
        ['Les polyphosphates', 'Ils empêchent le calcaire de se déposer, dans certaines limites de température.', 'Un produit empêche le calcaire de se fixer.', {}],
        ['Les procédés physiques', 'Leur efficacité est variable selon les conditions.', 'D’autres appareils ont une efficacité variable.', {}],
      ],
    },
    {
      id: 'eau-filtre-sediment', t: 'Le filtre à sédiments', m: 'filtre sédiments cartouche entrée eau sable rouille',
      el: {
        f: ['filt', 400, 230, { n: 0.2, s: 1.6 }],
        a: ['tu', [100, 230, 340, 230], { c: 'ef', v: 1 }],
        b: ['tu', [460, 230, 700, 230], { c: 'ef', v: 1 }],
      },
      e: [
        ['Arrêter les particules', 'Sable, rouille et dépôts du réseau sont retenus à l’entrée.', 'Il arrête le sable et la rouille.', {}],
        ['Protéger', 'Il protège mitigeurs, chauffe-eau et réducteurs.', 'Il protège les appareils.', {}],
        ['Changer', 'Cartouche à changer : une cartouche sale réduit la pression et peut devenir un nid à bactéries.', 'On change la cartouche régulièrement.', { f: { n: 0.9, a: 1 } }],
      ],
    },
    {
      id: 'eau-stagnation-bras-mort', t: 'Les bras morts', m: 'bras mort eau stagnante légionelle canalisation supprimée',
      el: {
        t: ['tu', [100, 200, 700, 200], { c: 'ecs', v: 1 }],
        b: ['tu', [400, 200, 400, 360], { c: 'ecs', v: 0 }],
        x: ['bulles', 400, 330, { on: 1, w: 30, h: 30 }],
      },
      e: [
        ['Un tronçon sans débit', 'Un tuyau qui ne dessert plus rien reste rempli d’eau stagnante.', 'Un tuyau qui ne sert plus garde de l’eau qui stagne.', {}],
        ['Le risque', 'Développement bactérien qui contamine le reste du réseau.', 'Des bactéries peuvent s’y développer.', { b: { a: 1 } }],
        ['Supprimer', 'Couper le tronçon au plus près de la conduite principale.', 'On le supprime au ras du tuyau principal.', { b: { hid: 1 }, x: { on: 0 } }],
      ],
    },
    {
      id: 'eau-coup-chaud-froid-melange', t: 'Le mélange eau chaude dans l’eau froide', m: 'mélange chaud froid clapet mitigeur défectueux eau froide tiède',
      el: {
        m: ['robi', 400, 160, {}],
        a: ['tu', [200, 300, 360, 300, 360, 190], { c: 'ef', v: 1 }],
        b: ['tu', [600, 300, 440, 300, 440, 190], { c: 'ecs', v: 1 }],
        th: ['thermo', 160, 160, { n: 30 }],
      },
      e: [
        ['Le symptôme', 'L’eau froide sort tiède à certains robinets.', 'L’eau froide sort tiède.', { th: { a: 1 } }],
        ['La cause', 'Un mitigeur ou clapet défectueux fait passer l’eau chaude dans le froid.', 'Un robinet défectueux mélange chaud et froid.', {}],
        ['Trouver', 'Fermer les robinets d’arrêt un à un pour isoler l’appareil fautif.', 'On ferme les robinets un par un pour trouver le fautif.', { th: { n: 15, a: 0 } }],
      ],
    },
    {
      id: 'eau-surpresseur-immeuble', t: 'Le surpresseur d’immeuble', m: 'surpresseur immeuble étages hauts pompes réservoir',
      el: {
        m: ['maison', 460, 220, { w: 300, h: 340, n: 0.4 }],
        p: ['pomp', 160, 380, { on: 1, v: 1 }],
        q: ['pomp', 260, 380, { on: 0 }],
        v: ['vase', 160, 260, {}],
      },
      e: [
        ['Les étages hauts', 'La pression du réseau ne suffit pas pour les derniers étages.', 'La pression ne suffit pas en haut de l’immeuble.', {}],
        ['Des pompes en relais', 'Plusieurs pompes à vitesse variable maintiennent la pression.', 'Des pompes ajoutent la pression nécessaire.', { q: { on: 1, v: 1 } }],
        ['Le réservoir', 'Un réservoir sous pression limite les démarrages.', 'Un réservoir limite les démarrages.', {}],
      ],
    },
    {
      id: 'eau-compteur-fuite-nuit', t: 'Repérer une fuite au compteur', m: 'fuite compteur relevé nuit consommation anormale',
      el: {
        c: ['cpt', 300, 230, { t: '1 234,567', s: 1.5 }],
        h: ['horl', 560, 130, { on: 1 }],
        g: ['goutte', 560, 330, { on: 1 }],
      },
      e: [
        ['Tout fermer', 'Aucun robinet ouvert, appareils à l’arrêt.', 'On ferme tout.', {}],
        ['Relever deux fois', 'Relever l’index le soir et le matin.', 'On relève le compteur le soir puis le matin.', { c: { t: '1 234,612' } }],
        ['Interpréter', 'L’index a bougé : il y a une fuite. Chasse d’eau en premier suspect.', 'S’il a bougé, il y a une fuite.', { g: { a: 1 } }],
      ],
    },
    {
      id: 'eau-protection-gel-compteur', t: 'Protéger le compteur du gel', m: 'gel compteur eau protection isolant regard hiver',
      el: {
        c: ['cpt', 400, 300, { t: 'm³' }],
        s: ['sol', 400, 390, { w: 400, h: 60 }],
        i: ['mur', 400, 240, { w: 200, h: 24, k: 'iso' }],
        th: ['thermo', 640, 120, { n: -8 }],
      },
      e: [
        ['Le risque', 'Le compteur en regard peut geler et éclater.', 'Le compteur peut geler et casser.', {}],
        ['Isoler', 'Plaque isolante dans le regard, sans matériaux qui retiennent l’humidité.', 'On isole le regard avec un matériau adapté.', {}],
        ['En cas d’absence', 'Fermer et vidanger si le logement est inoccupé l’hiver.', 'Si on part l’hiver, on ferme et on vide.', {}],
      ],
    },
    {
      id: 'eau-adoucie-boire', t: 'Boire l’eau adoucie', m: 'eau adoucie potable sodium robinet non adouci cuisine',
      el: {
        a: ['adouc', 220, 230, { on: 1, n: 0.6 }],
        r: ['robi', 480, 160, {}],
        s: ['robi', 640, 160, {}],
        t: ['tu', [100, 300, 700, 300], { c: 'ef', v: 1 }],
      },
      e: [
        ['Du sodium', 'L’adoucissement remplace le calcium par du sodium.', 'L’eau adoucie contient un peu de sodium.', {}],
        ['Garder un robinet', 'Un robinet d’eau non adoucie en cuisine est recommandé pour la boisson.', 'On garde souvent un robinet d’eau non adoucie pour boire.', { $r: [['s', 'Non adoucie']] }],
        ['Régler', 'Une dureté résiduelle modérée plutôt qu’une eau totalement adoucie.', 'On garde un peu de calcaire.', {}],
      ],
    },
    {
      id: 'eau-coloree-rouille', t: 'Une eau colorée', m: 'eau colorée rouille marron travaux réseau corrosion acier galvanisé',
      el: {
        r: ['robi', 400, 160, {}],
        g: ['goutte', 400, 250, { on: 1 }],
        t: ['tu', [100, 330, 700, 330], { c: 'ef', v: 1 }],
        p: ['part', 300, 330, { on: 1, w: 120, h: 14, n: 0.5, c: '#8B4513' }],
      },
      e: [
        ['Après des travaux', 'Des travaux sur le réseau public remettent des dépôts en suspension.', 'Après des travaux, l’eau peut être colorée.', {}],
        ['Laisser couler', 'Laisser couler l’eau froide jusqu’à ce qu’elle redevienne claire.', 'On laisse couler jusqu’à ce qu’elle soit claire.', {}],
        ['Si ça persiste', 'Corrosion des canalisations intérieures (acier galvanisé ancien) : diagnostic.', 'Si ça dure, les tuyaux rouillent peut-être.', { p: { a: 1 } }],
      ],
    },
    {
      id: 'eau-vanne-arret-logement', t: 'Le robinet d’arrêt du logement', m: 'robinet arrêt général logement fuite couper eau',
      el: {
        v: ['van', 300, 230, { n: 1, s: 1.6 }],
        t: ['tu', [100, 230, 700, 230], { c: 'ef', v: 1 }],
        m: ['maison', 620, 160, { w: 140, h: 110, n: 0.3 }],
      },
      e: [
        ['Le localiser', 'Savoir où il se trouve avant d’en avoir besoin.', 'Il faut savoir où il se trouve.', {}],
        ['Le manœuvrer', 'Le fermer et l’ouvrir de temps en temps pour qu’il ne se grippe pas.', 'On le manœuvre de temps en temps.', { v: { n: 0 }, t: { v: 0 } }],
        ['En cas de fuite', 'C’est le premier geste.', 'En cas de fuite, on le ferme en premier.', {}],
      ],
    },
    {
      id: 'eau-analyse-potabilite', t: 'Faire analyser son eau', m: 'analyse eau potabilité puits forage laboratoire',
      el: {
        p: ['puits', 260, 260, {}],
        g: ['goutte', 460, 200, { on: 1 }],
        x: ['boite', 620, 300, { w: 160, h: 40, t: 'Laboratoire' }],
      },
      e: [
        ['Eau de puits', 'Une eau de puits ou de forage n’est pas contrôlée par un distributeur.', 'L’eau d’un puits n’est pas contrôlée.', {}],
        ['Analyser', 'Prélèvement par un laboratoire : bactéries, nitrates, pesticides.', 'Un laboratoire l’analyse.', {}],
        ['Traiter si besoin', 'Selon les résultats : filtration, désinfection, ou usage limité.', 'On la traite si nécessaire.', {}],
      ],
    },
    {
      id: 'eau-disconnexion-arrosage', t: 'Protéger le réseau côté jardin', m: 'arrosage retour eau robinet extérieur anti-retour piscine',
      el: {
        r: ['robi', 300, 230, {}],
        k: ['clap', 200, 230, { on: 1 }],
        t: ['tu', [60, 230, 170, 230], { c: 'ef', v: 1 }],
        a: ['arbre', 560, 260, {}],
      },
      e: [
        ['Un risque de retour', 'Un tuyau d’arrosage plongé dans un bac ou une piscine peut aspirer de l’eau polluée.', 'Un tuyau d’arrosage peut aspirer de l’eau sale.', {}],
        ['Le clapet', 'Un anti-retour au robinet extérieur empêche ce retour.', 'Un clapet empêche le retour.', { $r: [['k', 'Anti-retour']] }],
        ['L’hiver', 'Robinet extérieur purgé et fermé à l’intérieur.', 'On vide le robinet extérieur l’hiver.', {}],
      ],
    },
  ],
};
