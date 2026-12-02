// Rubrique : évacuations et assainissement.
export default {
  id: 'assainissement',
  titre: 'Évacuations et assainissement',
  icone: 'arrow-out',
  resume: 'Eaux usées, eaux pluviales, ventilation des chutes, fosse, micro-station, relevage.',
  fiches: [
    {
      id: 'eaux-usees-vannes-pluviales', t: 'Eaux usées, vannes et pluviales', m: 'eaux usées eaux vannes eaux pluviales séparatif unitaire',
      el: {
        m: ['maison', 400, 200, { w: 360, h: 220, n: 0.4 }],
        a: ['tu', [300, 310, 300, 420], { c: 'va', v: 1 }],
        b: ['tu', [500, 310, 500, 420], { c: 'ef', v: 1 }],
        la: ['txt', 220, 400, { t: 'Usées', s: 13 }],
        lb: ['txt', 580, 400, { t: 'Pluviales', s: 13 }],
      },
      e: [
        ['Trois familles', 'Eaux vannes (WC), eaux ménagères (cuisine, salle de bains), eaux pluviales.', 'Il y a les eaux des WC, des éviers et de pluie.', {}],
        ['Séparer la pluie', 'En réseau séparatif, la pluie ne va jamais à l’égout des eaux usées.', 'L’eau de pluie va dans un réseau à part.', {}],
        ['Pourquoi', 'Ne pas saturer les stations d’épuration par temps de pluie.', 'Pour ne pas surcharger les stations d’épuration.', {}],
      ],
    },
    {
      id: 'chute-ventilation-primaire', t: 'La ventilation des chutes', m: 'ventilation primaire chute toiture siphon désamorçage odeurs',
      el: {
        m: ['maison', 400, 230, { w: 360, h: 300, n: 0.4 }],
        c: ['tu', [400, 60, 400, 420], { c: 'va', v: 1, w: 14 }],
        a: ['fleche', 400, 90, { dx: 0, dy: -40, c: '#8A8178', on: 1 }],
        r: ['robi', 300, 250, {}],
      },
      e: [
        ['La chute', 'Le tuyau vertical collecte les évacuations des étages.', 'Un gros tuyau descend les eaux usées.', {}],
        ['Prolongée en toiture', 'Elle débouche en toiture pour équilibrer la pression.', 'Il sort par le toit pour respirer.', {}],
        ['Sinon', 'L’eau qui descend aspire les siphons : glouglous et odeurs.', 'Sinon, les siphons se vident et ça sent mauvais.', {}],
      ],
    },
    {
      id: 'clapet-aerateur', t: 'Le clapet aérateur', m: 'clapet aérateur membrane entrée air chute ventilation secondaire',
      el: {
        c: ['tu', [400, 120, 400, 420], { c: 'va', v: 1, w: 14 }],
        k: ['clap', 400, 100, { on: 1 }],
        a: ['fleche', 480, 100, { dx: -50, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Une entrée d’air', 'Il laisse entrer l’air quand la chute est en dépression.', 'Il laisse entrer l’air dans le tuyau quand il faut.', {}],
        ['Se referme', 'Il se referme au repos : pas d’odeurs.', 'Il se referme ensuite, sans odeur.', { a: { on: 0 } }],
        ['Ses limites', 'Il ne remplace pas toujours la ventilation primaire en toiture.', 'Il ne remplace pas toujours la sortie en toiture.', {}],
      ],
    },
    {
      id: 'fosse-toutes-eaux', t: 'La fosse toutes eaux', m: 'fosse toutes eaux assainissement individuel épandage vidange boues',
      el: {
        f: ['cuve', 260, 300, { n: 0.7, c: 'va', s: 0.9 }],
        a: ['tu', [60, 250, 180, 250], { c: 'va', v: 1 }],
        b: ['tu', [340, 260, 600, 260, 600, 360], { c: 'va', v: 1 }],
        s: ['sol', 600, 400, { w: 300, h: 60 }],
      },
      e: [
        ['Décanter', 'Les matières lourdes se déposent, les graisses flottent, la fermentation liquéfie.', 'Les déchets se séparent et se décomposent dans la fosse.', {}],
        ['Traiter', 'L’effluent prétraité est épuré dans le sol ou un filtre.', 'L’eau est ensuite épurée dans le sol.', {}],
        ['Vidanger', 'Vidange quand les boues atteignent une part du volume.', 'On la vide régulièrement.', { f: { n: 0.2 } }],
      ],
    },
    {
      id: 'micro-station', t: 'La micro-station', m: 'micro-station épuration aération bactéries compresseur',
      el: {
        a: ['cuve', 220, 300, { n: 0.7, c: 'va', s: 0.6 }],
        b: ['cuve', 420, 300, { n: 0.7, c: 'va', s: 0.6 }],
        c: ['comp', 420, 140, { on: 1 }],
        u: ['bulles', 420, 290, { on: 1, w: 60, h: 40 }],
      },
      e: [
        ['Décanter', 'Un premier compartiment sépare les matières.', 'Un premier bac sépare les déchets.', {}],
        ['Aérer', 'Un compresseur insuffle de l’air : les bactéries dégradent la pollution.', 'De l’air nourrit des bactéries qui nettoient l’eau.', {}],
        ['Entretenir', 'Compresseur et vidanges des boues à surveiller.', 'Le compresseur et les vidanges sont à surveiller.', {}],
      ],
    },
    {
      id: 'poste-relevage-eaux-usees', t: 'Le poste de relevage', m: 'poste relevage eaux usées sous-sol pompe dilacératrice alarme',
      el: {
        b: ['cuve', 300, 340, { n: 0.6, c: 'va', s: 0.7 }],
        p: ['pomp', 300, 360, { on: 1, v: 1 }],
        t: ['tu', [300, 300, 300, 120, 700, 120], { c: 'va', v: 1 }],
        a: ['auto', 560, 300, { on: 1, t: 'Alarme niveau' }],
      },
      e: [
        ['Plus bas que l’égout', 'Les évacuations du sous-sol sont plus basses que le réseau.', 'Le sous-sol est plus bas que l’égout.', {}],
        ['Pomper', 'Une pompe relève les eaux quand le niveau monte.', 'Une pompe remonte les eaux.', {}],
        ['Alarme', 'Une alarme de niveau haut prévient d’une panne avant débordement.', 'Une alarme prévient en cas de panne.', { a: { a: 1 }, b: { n: 0.9 } }],
      ],
    },
    {
      id: 'clapet-anti-refoulement', t: 'Le clapet anti-refoulement', m: 'clapet anti-refoulement égout inondation sous-sol orage',
      el: {
        t: ['tu', [100, 300, 700, 300], { c: 'va', v: 1 }],
        c: ['clap', 400, 300, { on: 1 }],
        p: ['nuage', 600, 100, { n: 0.9 }],
        m: ['maison', 180, 180, { w: 180, h: 140, n: 0.3 }],
      },
      e: [
        ['Le refoulement', 'Lors d’un orage, l’égout saturé peut refouler vers les sous-sols.', 'En cas d’orage, l’égout peut refouler dans la maison.', {}],
        ['Le clapet', 'Il laisse sortir les eaux mais empêche le retour.', 'Un clapet empêche le retour.', { c: { on: 0, a: 1 }, t: { v: 0 } }],
        ['L’entretien', 'Contrôler qu’il n’est pas bloqué par des dépôts.', 'Il faut vérifier qu’il n’est pas bloqué.', { c: { on: 1, a: 0 }, t: { v: 1 } }],
      ],
    },
    {
      id: 'recuperation-eau-pluie', t: 'Récupérer l’eau de pluie', m: 'récupération eau pluie cuve arrosage wc réseau séparé',
      el: {
        m: ['maison', 260, 200, { w: 260, h: 200, n: 0.4 }],
        c: ['cuve', 560, 330, { n: 0.6, c: 'ef', s: 0.7 }],
        t: ['tu', [390, 120, 560, 120, 560, 270], { c: 'ef', v: 1 }],
        n: ['nuage', 300, 60, { n: 0.7 }],
      },
      e: [
        ['Stocker', 'La toiture alimente une cuve après filtration grossière.', 'L’eau du toit est stockée dans une cuve.', {}],
        ['Utiliser', 'Arrosage, WC, lave-linge selon les règles en vigueur.', 'Elle sert à l’arrosage et aux WC.', {}],
        ['Ne jamais mélanger', 'Réseau totalement séparé du réseau d’eau potable, repéré.', 'Ce réseau doit rester séparé de l’eau potable.', {}],
      ],
    },
    {
      id: 'bac-degraisseur', t: 'Le bac à graisses', m: 'bac graisses restaurant séparateur cuisine collective',
      el: {
        c: ['cuve', 400, 300, { n: 0.7, c: 'va', s: 1 }],
        g: ['part', 400, 250, { on: 1, w: 160, h: 20, n: 0.6, c: '#E8C547' }],
        a: ['tu', [100, 260, 300, 260], { c: 'va', v: 1 }],
        b: ['tu', [500, 300, 700, 300], { c: 'va', v: 1 }],
      },
      e: [
        ['Les graisses figent', 'Refroidies, les graisses des cuisines bouchent les canalisations.', 'Les graisses bouchent les tuyaux en refroidissant.', {}],
        ['Séparer', 'Dans le bac, elles flottent et restent piégées.', 'Elles flottent et restent dans le bac.', { $r: [['g', 'Graisses']] }],
        ['Vidanger', 'Vidange régulière, sinon il ne joue plus son rôle.', 'Il faut le vider régulièrement.', { g: { on: 0 } }],
      ],
    },
    {
      id: 'evacuation-condensats-raccord', t: 'Raccorder les condensats', m: 'raccordement condensats siphon garde eau évacuation chaudière clim',
      el: {
        h: ['chaud', 220, 180, { on: 1, k: 'cond', s: 0.5 }],
        t: ['tu', [220, 250, 220, 330, 520, 330], { c: 'va', v: 1 }],
        s: ['boite', 520, 330, { w: 50, h: 40, t: 'Siphon' }],
        c: ['tu', [560, 330, 700, 330, 700, 420], { c: 'va', v: 1 }],
      },
      e: [
        ['Avec garde d’eau', 'Raccordement à l’évacuation via un siphon pour bloquer les odeurs.', 'Un siphon bloque les odeurs.', {}],
        ['Avec rupture visible', 'Un entonnoir ou une rupture de charge visible évite les retours.', 'Une coupure visible évite les retours d’eau.', {}],
        ['Matériau', 'Tuyaux résistants à l’acidité, jamais en cuivre.', 'Les tuyaux doivent résister à l’acidité.', {}],
      ],
    },
    {
      id: 'odeurs-egout-maison', t: 'Odeurs d’égout', m: 'odeur égout siphon sec ventilation chute joint',
      el: {
        r: ['robi', 300, 160, {}],
        s: ['boite', 300, 280, { w: 60, h: 40, t: 'Siphon' }],
        g: ['gaz', 300, 220, { on: 1, n: 0.4, c: '#8A8178', t: 'Odeur' }],
        c: ['tu', [330, 280, 600, 280, 600, 420], { c: 'va', v: 1 }],
      },
      e: [
        ['Siphon sec', 'Un appareil peu utilisé voit son siphon s’évaporer.', 'Un siphon qui sèche laisse passer les odeurs.', {}],
        ['Désamorçage', 'Ventilation insuffisante : les siphons se vident en cascade.', 'Une mauvaise ventilation vide les siphons.', {}],
        ['Joints', 'Joint de WC ou de raccord défaillant.', 'Un joint défectueux peut aussi être en cause.', { g: { on: 0 } }],
      ],
    },
    {
      id: 'curage-canalisation', t: 'Déboucher une canalisation', m: 'débouchage curage furet haute pression canalisation bouchée',
      el: {
        t: ['tu', [100, 260, 700, 260], { c: 'va', v: 0, w: 20 }],
        b: ['part', 450, 260, { on: 1, w: 60, h: 20, n: 0.8, c: '#3B332C' }],
        f: ['tr', [100, 260, 400, 260], {}],
      },
      e: [
        ['Le bouchon', 'Graisses, cheveux, lingettes, calcaire réduisent la section.', 'Graisses et lingettes bouchent les tuyaux.', {}],
        ['Le furet ou l’hydrocurage', 'Furet mécanique ou jet d’eau haute pression selon le diamètre.', 'On débouche avec un furet ou un jet d’eau.', { b: { n: 0.2 } }],
        ['Prévenir', 'Pas de lingettes ni de graisses dans les évacuations.', 'On ne jette ni lingettes ni graisses.', { b: { on: 0 }, t: { v: 1 } }],
      ],
    },
    {
      id: 'pente-diametre-evacuation', t: 'Diamètre et pente des évacuations', m: 'diamètre évacuation pente 1 % wc 100 lavabo 40',
      el: {
        a: ['tu', [100, 160, 700, 200], { c: 'va', v: 1, w: 10 }],
        b: ['tu', [100, 300, 700, 340], { c: 'va', v: 1, w: 22 }],
        la: ['txt', 400, 140, { t: 'Lavabo', s: 13 }],
        lb: ['txt', 400, 380, { t: 'WC', s: 13 }],
      },
      e: [
        ['Le diamètre', 'Chaque appareil a un diamètre minimal ; le WC demande le plus gros.', 'Chaque appareil a sa taille de tuyau.', {}],
        ['La pente', 'Une pente régulière, ni trop faible (dépôts) ni trop forte (séparation des matières).', 'La pente doit être régulière.', {}],
        ['Les raccordements', 'Pas de réduction dans le sens de l’écoulement.', 'Le tuyau ne doit jamais se rétrécir.', {}],
      ],
    },
    {
      id: 'controle-assainissement', t: 'Le contrôle de l’assainissement', m: 'contrôle assainissement spanc conformité vente',
      el: {
        f: ['cuve', 260, 300, { n: 0.6, c: 'va', s: 0.7 }],
        p: ['perso', 520, 300, { n: 0.6 }],
        x: ['boite', 520, 140, { w: 180, h: 40, t: 'Rapport' }],
      },
      e: [
        ['Un contrôle périodique', 'Le service public d’assainissement non collectif contrôle les installations.', 'Un service public contrôle les installations.', {}],
        ['Lors d’une vente', 'Un rapport de contrôle récent est joint au dossier.', 'Lors d’une vente, un rapport est fourni.', {}],
        ['Mise en conformité', 'Travaux à réaliser dans un délai en cas de non-conformité.', 'Des travaux peuvent être demandés.', { x: { a: 1 } }],
      ],
    },
    {
      id: 'separateur-hydrocarbures', t: 'Le séparateur d’hydrocarbures', m: 'séparateur hydrocarbures parking station obturateur',
      el: {
        c: ['cuve', 400, 300, { n: 0.6, c: 'ef', s: 1 }],
        h: ['part', 400, 260, { on: 1, w: 160, h: 16, n: 0.6, c: '#3B332C' }],
        a: ['tu', [100, 270, 300, 270], { c: 'ef', v: 1 }],
        b: ['tu', [500, 310, 700, 310], { c: 'ef', v: 1 }],
      },
      e: [
        ['Les eaux de parkings', 'Les eaux de ruissellement contiennent des hydrocarbures.', 'L’eau des parkings contient des huiles.', {}],
        ['Séparer', 'Plus légers, les hydrocarbures flottent et restent piégés.', 'Les huiles flottent et restent piégées.', {}],
        ['Obturateur', 'Un obturateur automatique ferme la sortie quand le séparateur est plein.', 'Un clapet ferme quand il est plein.', { b: { v: 0 } }],
      ],
    },
    {
      id: 'wc-broyeur', t: 'Le WC broyeur', m: 'wc broyeur sanibroyeur relevage petit diamètre panne',
      el: {
        w: ['boite', 260, 300, { w: 120, h: 80, t: 'WC' }],
        p: ['pomp', 400, 330, { on: 1, v: 1 }],
        t: ['tu', [430, 330, 600, 330, 600, 120, 700, 120], { c: 'va', v: 1 }],
      },
      e: [
        ['Quand la chute est loin', 'Il broie et refoule dans un petit diamètre, éventuellement en hauteur.', 'Il permet d’installer des WC loin de l’évacuation.', {}],
        ['Ce qu’il accepte', 'Uniquement papier toilette et matières : pas de lingettes.', 'Pas de lingettes ni d’objets.', {}],
        ['Ses pannes', 'Bruit, détartrage nécessaire, pressostat encrassé.', 'Il faut le détartrer régulièrement.', { p: { a: 1 } }],
      ],
    },
  ],
};
