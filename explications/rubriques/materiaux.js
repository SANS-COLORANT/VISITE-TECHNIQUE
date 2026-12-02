// Rubrique : matériaux, corrosion et compatibilités.
export default {
  id: 'materiaux',
  titre: 'Matériaux et corrosion',
  icone: 'tools',
  resume: 'Corrosion, couples galvaniques, oxygène, dilatation, joints et compatibilités.',
  fiches: [
    {
      id: 'mat-corrosion-galvanique', t: 'La corrosion galvanique', m: 'corrosion galvanique couple cuivre acier zinc raccord diélectrique',
      el: {
        a: ['tu', [120, 230, 400, 230], { c: 'ch', v: 0 }],
        b: ['tu', [400, 230, 680, 230], { c: 'fr', v: 0 }],
        e: ['part', 420, 160, { on: 1, c: '#B9770E' }],
        x: ['txt', 400, 330, { t: 'Cuivre / acier galvanisé', s: 13 }],
      },
      e: [
        ['Deux métaux', 'Deux métaux différents dans l’eau forment une pile.', 'Deux métaux différents réagissent ensemble.', {}],
        ['Le plus faible', 'Le métal le moins noble se dissout.', 'L’un des deux se ronge.', { e: { a: 1 } }],
        ['La parade', 'Raccord isolant ou métaux compatibles.', 'On sépare les deux métaux.', { e: { a: 0 } }],
      ],
    },
    {
      id: 'mat-oxygene-corrosion', t: 'L’oxygène ronge les circuits', m: 'oxygène corrosion circuit chauffage plancher tube perméable boues',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 1 }],
        b: ['bulles', 300, 230, { on: 1 }],
        r: ['part', 520, 230, { on: 1, c: '#922B21' }],
      },
      e: [
        ['L’entrée d’air', 'Appoints répétés et tubes perméables apportent de l’oxygène.', 'De l’air entre dans le circuit.', {}],
        ['La rouille', 'L’oxygène attaque l’acier et forme des boues.', 'L’air fait rouiller l’acier.', {}],
        ['Prévenir', 'Tubes avec barrière anti-oxygène, pas d’appoints répétés.', 'On évite les remplissages répétés.', {}],
      ],
    },
    {
      id: 'mat-dilatation-tubes', t: 'La dilatation des tubes', m: 'dilatation tube lyre compensateur point fixe longueur',
      el: {
        a: ['tu', [120, 230, 600, 230], { c: 'ch', v: 1 }],
        f: ['boite', 120, 230, { w: 20, h: 60, t: '' }],
        l: ['fleche', 600, 180, { dx: 60, dy: 0, c: '#E67E22', on: 1 }],
      },
      e: [
        ['Le tube s’allonge', 'Chaud, un tube s’allonge de quelques millimètres par mètre.', 'Chaud, un tuyau s’allonge.', {}],
        ['Les efforts', 'Bloqué, il force sur les supports et les raccords.', 'Bloqué, il force et casse.', {}],
        ['Les solutions', 'Lyres, compensateurs, points fixes et guidages.', 'On lui laisse de la place pour bouger.', {}],
      ],
    },
    {
      id: 'mat-inox-ecs', t: 'L’inox et l’eau chaude', m: 'inox acier inoxydable ecs ballon chlorures corrosion',
      el: {
        b: ['cuve', 300, 260, { n: 0.7, c: 'ecs', s: 0.6 }],
        c: ['part', 300, 200, { on: 0, c: '#B9770E' }],
        x: ['boite', 560, 260, { w: 160, h: 60, t: 'Inox' }],
      },
      e: [
        ['Résistant', 'L’inox forme une couche protectrice naturelle.', 'L’inox se protège tout seul.', {}],
        ['Le point faible', 'Les chlorures et les dépôts peuvent le piquer.', 'Certaines eaux peuvent le percer.', { c: { on: 1 } }],
        ['Les précautions', 'Qualité d’eau surveillée, pas de mélange de métaux.', 'On surveille la qualité de l’eau.', {}],
      ],
    },
    {
      id: 'mat-joints-elastomere', t: 'Choisir le bon joint', m: 'joint epdm fibre téflon température fluide compatibilité',
      el: {
        a: ['tu', [120, 230, 380, 230], { c: 'ch', v: 1 }],
        j: ['boite', 400, 230, { w: 20, h: 70, t: '' }],
        b: ['tu', [420, 230, 680, 230], { c: 'ch', v: 1 }],
      },
      e: [
        ['Selon le fluide', 'Eau, glycol, fioul, gaz : chaque joint a ses compatibilités.', 'Chaque fluide a son joint.', {}],
        ['Selon la température', 'Un joint inadapté durcit ou fond.', 'Un mauvais joint durcit ou fond.', { j: { a: 1 } }],
        ['Pas de graisse au hasard', 'Certaines graisses gonflent certains joints.', 'Certaines graisses abîment les joints.', { j: { a: 0 } }],
      ],
    },
    {
      id: 'mat-pvc-limites', t: 'Les limites du PVC', m: 'pvc température évacuation fumées condensats limite',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'va', v: 1 }],
        th: ['thermo', 400, 110, { n: 60 }],
        x: ['boite', 400, 340, { w: 220, h: 40, t: 'Évacuations' }],
      },
      e: [
        ['Usage', 'Évacuations d’eaux usées et condensats.', 'Le PVC sert aux évacuations.', {}],
        ['La température', 'Il se déforme au-delà d’environ 60 °C.', 'Il se déforme à la chaleur.', {}],
        ['Interdit', 'Pas de PVC standard pour les fumées ou l’eau de chauffage.', 'Jamais pour les fumées ou le chauffage.', {}],
      ],
    },
    {
      id: 'mat-acier-noir', t: 'L’acier noir', m: 'acier noir tube soudé chaufferie fileté corrosion extérieure peinture',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 1, w: 14 }],
        f: ['flam', 400, 140, { on: 1 }],
        p: ['boite', 400, 340, { w: 200, h: 40, t: 'Peinture' }],
      },
      e: [
        ['Le standard', 'Utilisé en chaufferie et circuits fermés.', 'Le tube classique des chaufferies.', {}],
        ['Assemblage', 'Soudé ou fileté.', 'Il est soudé ou vissé.', {}],
        ['Protection', 'Peinture antirouille à l’extérieur ; jamais d’eau sanitaire.', 'On le peint contre la rouille.', {}],
      ],
    },
    {
      id: 'mat-galvanise-eau-chaude', t: 'L’acier galvanisé et l’eau chaude', m: 'acier galvanisé zinc eau chaude 60 degrés corrosion inversion',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ecs', v: 1 }],
        z: ['part', 400, 230, { on: 1, c: '#BDC3C7' }],
        th: ['thermo', 400, 100, { n: 65 }],
      },
      e: [
        ['Le zinc protège', 'Le zinc protège l’acier en eau froide.', 'Le zinc protège en eau froide.', {}],
        ['Au-dessus de 60 °C', 'La protection peut s’inverser : l’acier est attaqué.', 'En eau très chaude, il rouille.', {}],
        ['Ne pas mélanger', 'Pas de cuivre en amont du galvanisé.', 'On ne met pas de cuivre avant.', {}],
      ],
    },
    {
      id: 'mat-per-pex', t: 'Le PER', m: 'per pex polyéthylène réticulé gaine souple encastré',
      el: {
        t: ['tu', [120, 300, 300, 160, 500, 300, 680, 160], { c: 'ef', v: 1 }],
        g: ['boite', 400, 400, { w: 220, h: 40, t: 'Sous gaine' }],
        s: ['soleil', 680, 80, { on: 1 }],
      },
      e: [
        ['Souple', 'Il se cintre et passe en grandes longueurs sans raccord.', 'Il se plie facilement.', {}],
        ['Sous gaine', 'Encastré dans une gaine pour pouvoir être remplacé.', 'On le passe dans une gaine.', {}],
        ['Les limites', 'Sensible aux UV et aux hautes températures prolongées.', 'Il craint le soleil.', {}],
      ],
    },
    {
      id: 'mat-isolant-tuyaux', t: 'Isoler les tuyaux', m: 'calorifuge isolant tuyau épaisseur classe pertes',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ch', v: 1, w: 10 }],
        i: ['tu', [120, 230, 680, 230], { c: 'ti', v: 0, w: 26 }],
        p: ['part', 400, 150, { on: 1, c: '#E67E22' }],
      },
      e: [
        ['Les pertes', 'Un tuyau nu chauffe un local qui n’en a pas besoin.', 'Un tuyau nu perd de la chaleur.', {}],
        ['L’épaisseur', 'L’épaisseur dépend du diamètre et de la température.', 'Plus il est chaud, plus on isole.', { p: { on: 0 } }],
        ['Les points singuliers', 'Vannes et coudes aussi.', 'On isole aussi les vannes.', {}],
      ],
    },
    {
      id: 'mat-isolant-froid', t: 'Isoler un réseau froid', m: 'isolant froid pare-vapeur condensation eau glacée',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'gl', v: 1, w: 10 }],
        i: ['tu', [120, 230, 680, 230], { c: 'ti', v: 0, w: 28 }],
        g: ['goutte', 400, 300, { on: 0 }],
      },
      e: [
        ['La condensation', 'Un tube froid condense l’humidité de l’air.', 'Un tuyau froid se couvre d’eau.', { g: { on: 1 } }],
        ['L’isolant étanche', 'Isolant à cellules fermées, joints collés.', 'On l’isole avec un isolant étanche.', { g: { on: 0 } }],
        ['Sans trou', 'Une seule discontinuité suffit à faire goutter.', 'Le moindre trou fait goutter.', {}],
      ],
    },
    {
      id: 'mat-fonte', t: 'La fonte', m: 'fonte radiateur chaudière corps inertie fissure choc thermique',
      el: {
        r: ['rad', 300, 230, { n: 1 }],
        t: ['thermo', 560, 230, { n: 70 }],
        e: ['eclair', 300, 110, { on: 0 }],
      },
      e: [
        ['L’inertie', 'Lourde, elle garde la chaleur longtemps.', 'La fonte garde la chaleur.', {}],
        ['La durée', 'Très durable si l’eau est bien traitée.', 'Elle dure très longtemps.', {}],
        ['Le choc', 'De l’eau froide sur une fonte chaude peut la fissurer.', 'Un choc de froid peut la fendre.', { e: { on: 1 } }],
      ],
    },
    {
      id: 'mat-aluminium-ph', t: 'L’aluminium et le pH', m: 'aluminium échangeur ph eau traitement corrosion chaudière',
      el: {
        e: ['ech', 300, 230, { on: 1 }],
        p: ['jauge', 560, 160, { w: 200, n: 0.6, t: 'pH' }],
        x: ['boite', 560, 320, { w: 160, h: 40, t: '6,5 à 8,5' }],
      },
      e: [
        ['Léger et conducteur', 'Beaucoup d’échangeurs de chaudières sont en aluminium.', 'Beaucoup de chaudières ont de l’aluminium.', {}],
        ['Sensible au pH', 'Une eau trop basique l’attaque.', 'Une eau mal équilibrée l’abîme.', { p: { n: 0.9 } }],
        ['Les produits', 'Utiliser des traitements compatibles aluminium.', 'On choisit un produit compatible.', { p: { n: 0.6 } }],
      ],
    },
    {
      id: 'mat-supports-colliers', t: 'Les supports de tuyauterie', m: 'collier support entraxe isolant phonique dilatation',
      el: {
        t: ['tu', [120, 260, 680, 260], { c: 'ch', v: 1 }],
        a: ['boite', 220, 220, { w: 20, h: 60, t: '' }],
        b: ['boite', 400, 220, { w: 20, h: 60, t: '' }],
        c: ['boite', 580, 220, { w: 20, h: 60, t: '' }],
      },
      e: [
        ['L’entraxe', 'Distance entre supports selon le diamètre et le matériau.', 'Les supports sont espacés selon le tuyau.', {}],
        ['Le bruit', 'Colliers avec garniture pour ne pas transmettre les vibrations.', 'Des colliers isolés évitent le bruit.', {}],
        ['La dilatation', 'Certains supports doivent laisser glisser.', 'Certains laissent le tuyau bouger.', {}],
      ],
    },
    {
      id: 'mat-tartre-materiaux', t: 'Le tartre selon les matériaux', m: 'tartre dépôt résistance échangeur ballon matériaux température',
      el: {
        r: ['fi', [200, 260, 600, 260], { c: 'L', v: 1, w: 8 }],
        d: ['part', 400, 230, { on: 1, c: '#ECF0F1' }],
        th: ['thermo', 640, 140, { n: 70 }],
      },
      e: [
        ['La chaleur l’accélère', 'Le calcaire se dépose surtout sur les surfaces chaudes.', 'Le calcaire colle sur ce qui chauffe.', {}],
        ['L’isolant', 'Une couche de tartre freine l’échange et fait surchauffer.', 'Le tartre empêche la chaleur de passer.', {}],
        ['Limiter', 'Température modérée, adoucissement si l’eau est dure.', 'On chauffe moins fort ou on adoucit.', { th: { n: 55 } }],
      ],
    },
    {
      id: 'mat-electrolyse-terre', t: 'Les courants vagabonds', m: 'courants vagabonds terre canalisation corrosion électrolytique',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ef', v: 1 }],
        e: ['eclair', 400, 140, { on: 1 }],
        p: ['fi', [400, 250, 400, 380], { c: 'PE', v: 1 }],
        g: ['terre', 400, 390, { on: 1 }],
      },
      e: [
        ['L’origine', 'Un défaut électrique fait circuler du courant dans les tuyaux.', 'Du courant passe dans les tuyaux.', {}],
        ['L’effet', 'Corrosion rapide et localisée aux points de sortie.', 'Les tuyaux se percent vite.', {}],
        ['La recherche', 'Mesurer les courants et reprendre les liaisons à la terre.', 'On mesure et on refait les liaisons.', {}],
      ],
    },
  ],
};
