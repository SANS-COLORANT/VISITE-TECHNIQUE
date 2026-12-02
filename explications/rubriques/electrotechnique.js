// Rubrique : électrotechnique appliquée.
export default {
  id: 'electrotechnique',
  titre: 'Électrotechnique',
  icone: 'flash',
  resume: 'Régimes de neutre, sélectivité, chute de tension, court-circuit, compensation.',
  fiches: [
    {
      id: 'regime-tt', t: 'Le régime de neutre TT', m: 'régime neutre tt terre différentiel habitation schéma liaison',
      el: {
        t: ['transfo', 160, 160, { on: 1 }],
        n: ['terre', 160, 360, { on: 1 }],
        a: ['fi', [220, 160, 640, 160], { c: 'L', v: 1 }],
        m: ['boite', 640, 260, { w: 120, h: 100, t: 'Masse' }],
        e: ['terre', 640, 400, { on: 1 }],
      },
      e: [
        ['Deux terres', 'Neutre du transformateur à la terre, masses de l’installation à leur propre terre.', 'Le réseau et la maison ont chacun leur terre.', {}],
        ['Le défaut', 'Le courant de défaut passe par le sol, il reste faible.', 'En cas de défaut, le courant passe par la terre.', { m: { a: 1 } }],
        ['Le différentiel', 'Seul un différentiel peut détecter ce courant et couper.', 'Le différentiel détecte la fuite et coupe.', { m: { a: 0 } }],
      ],
    },
    {
      id: 'regime-tn', t: 'Le régime de neutre TN', m: 'régime neutre tn pen conducteur protection court-circuit industriel',
      el: {
        t: ['transfo', 160, 200, { on: 1 }],
        n: ['terre', 160, 380, { on: 1 }],
        a: ['fi', [220, 160, 640, 160], { c: 'L', v: 1 }],
        p: ['fi', [220, 260, 640, 260], { c: 'PE', v: 1 }],
        m: ['boite', 660, 210, { w: 80, h: 120, t: 'Masse' }],
      },
      e: [
        ['Masses au neutre', 'Les masses sont reliées au neutre par le conducteur de protection.', 'Les carcasses sont reliées au neutre.', {}],
        ['Le défaut', 'Un défaut devient un court-circuit : courant élevé.', 'Un défaut provoque un gros courant.', { m: { a: 1 } }],
        ['La protection', 'Le disjoncteur coupe rapidement, sous réserve de longueurs maîtrisées.', 'Le disjoncteur coupe aussitôt.', { m: { a: 0 } }],
      ],
    },
    {
      id: 'regime-it', t: 'Le régime de neutre IT', m: 'régime neutre it isolé continuité service hôpital contrôleur isolement',
      el: {
        t: ['transfo', 160, 200, { on: 1 }],
        c: ['boite', 160, 360, { w: 120, h: 60, t: 'CPI' }],
        a: ['fi', [220, 200, 640, 200], { c: 'L', v: 1 }],
        m: ['boite', 640, 300, { w: 120, h: 100, t: 'Bloc opératoire' }],
      },
      e: [
        ['Neutre isolé', 'Le neutre n’est pas relié à la terre.', 'Le réseau n’est pas relié à la terre.', {}],
        ['Premier défaut', 'Il ne provoque pas de coupure : le service continue.', 'Un premier défaut ne coupe pas.', { c: { a: 1 } }],
        ['La surveillance', 'Un contrôleur signale le défaut, à réparer avant le second.', 'Une alarme prévient pour réparer vite.', { c: { a: 0 } }],
      ],
    },
    {
      id: 'selectivite-protections', t: 'La sélectivité', m: 'sélectivité disjoncteur amont aval coupure seul circuit défaut',
      el: {
        g: ['disj', 400, 100, { on: 1, t: '63 A' }],
        a: ['disj', 240, 260, { on: 1, t: '16 A' }],
        b: ['disj', 560, 260, { on: 1, t: '20 A' }],
        l1: ['fi', [400, 140, 240, 220], { c: 'L', v: 1 }],
        l2: ['fi', [400, 140, 560, 220], { c: 'L', v: 1 }],
      },
      e: [
        ['Le principe', 'Seule la protection la plus proche du défaut doit couper.', 'Seul le circuit en défaut doit couper.', {}],
        ['Bien choisie', 'Le défaut sur un circuit fait déclencher seulement son disjoncteur.', 'Le reste de l’installation continue.', { a: { on: 0 } }],
        ['Mal choisie', 'Le général déclenche aussi : tout s’arrête.', 'Sinon, tout s’arrête pour un seul défaut.', { g: { on: 0 } }],
      ],
    },
    {
      id: 'chute-tension-cable', t: 'La chute de tension', m: 'chute tension câble longueur section moteur démarrage',
      el: {
        a: ['multi', 160, 230, { t: '230 V' }],
        c: ['fi', [220, 230, 580, 230], { c: 'L', v: 1, w: 3 }],
        b: ['multi', 640, 230, { t: '218 V' }],
      },
      e: [
        ['Le câble résiste', 'Un câble long ou fin fait perdre de la tension.', 'Un câble long perd un peu de tension.', {}],
        ['Les limites', 'Quelques pour cent maximum selon l’usage.', 'Cette perte doit rester faible.', {}],
        ['Les effets', 'Moteur qui démarre mal, éclairage faible, échauffement.', 'Un moteur démarre mal.', { b: { t: '205 V', a: 1 } }],
      ],
    },
    {
      id: 'courant-court-circuit', t: 'Le courant de court-circuit', m: 'courant court-circuit pouvoir coupure icc disjoncteur',
      el: {
        t: ['transfo', 160, 230, { on: 1 }],
        c: ['fi', [220, 230, 500, 230], { c: 'L', v: 1 }],
        d: ['disj', 560, 230, { on: 1 }],
        e: ['eclair', 660, 230, { on: 1 }],
      },
      e: [
        ['Très élevé', 'Près du transformateur, il peut atteindre des milliers d’ampères.', 'Un court-circuit fait passer un courant énorme.', {}],
        ['Le pouvoir de coupure', 'Le disjoncteur doit pouvoir couper ce courant sans exploser.', 'Le disjoncteur doit être assez solide.', { d: { a: 1 } }],
        ['Plus loin', 'Le câble limite le courant : il diminue avec la distance.', 'Plus loin, le courant est plus faible.', { d: { a: 0 } }],
      ],
    },
    {
      id: 'compensation-reactive', t: 'Compenser l’énergie réactive', m: 'compensation énergie réactive condensateur cos phi pénalité',
      el: {
        m: ['mot', 240, 260, { on: 1, k: 'tri' }],
        c: ['condo', 520, 260, { n: 1 }],
        j: ['cadran', 400, 100, { n: 0.7, t: 'cos φ' }],
      },
      e: [
        ['Les moteurs', 'Ils consomment de l’énergie réactive pour leur champ magnétique.', 'Les moteurs consomment une énergie qui ne travaille pas.', {}],
        ['Le condensateur', 'Une batterie de condensateurs fournit cette énergie sur place.', 'Des condensateurs la fournissent sur place.', { c: { a: 1 } }],
        ['Le gain', 'Courant réduit, pas de pénalité sur la facture.', 'Moins de courant et pas de pénalité.', { j: { n: 0.95 } }],
      ],
    },
    {
      id: 'equilibrage-phases', t: 'Équilibrer les phases', m: 'équilibrage phases triphasé déséquilibre neutre charges',
      el: {
        a: ['jauge', 260, 140, { w: 220, n: 0.9, t: 'L1' }],
        b: ['jauge', 260, 230, { w: 220, n: 0.2, t: 'L2' }],
        c: ['jauge', 260, 320, { w: 220, n: 0.3, t: 'L3' }],
        t: ['tabl', 580, 230, { on: 1 }],
      },
      e: [
        ['Le déséquilibre', 'Trop de charges sur une phase la surcharge.', 'Une phase porte tout le travail.', {}],
        ['Les effets', 'Disjonction, échauffement du neutre.', 'Elle peut disjoncter.', { a: { a: 1 } }],
        ['Répartir', 'Répartir les circuits entre les trois phases.', 'On répartit les appareils sur les trois phases.', { a: { n: 0.5, a: 0 }, b: { n: 0.5 }, c: { n: 0.5 } }],
      ],
    },
    {
      id: 'liaison-equipotentielle-principale', t: 'La liaison équipotentielle', m: 'liaison équipotentielle salle de bain canalisations terre masses',
      el: {
        a: ['tu', [120, 160, 680, 160], { c: 'ef', v: 1 }],
        b: ['tu', [120, 240, 680, 240], { c: 'ch', v: 1 }],
        p: ['fi', [400, 140, 400, 380], { c: 'PE', v: 1 }],
        t: ['terre', 400, 400, { on: 1 }],
      },
      e: [
        ['Relier', 'Canalisations et masses métalliques reliées entre elles et à la terre.', 'On relie tous les métaux entre eux.', {}],
        ['Le but', 'Pas de différence de tension entre deux éléments touchés.', 'Pas de choc en touchant deux métaux.', {}],
        ['Salle de bain', 'Liaison locale obligatoire dans les pièces d’eau.', 'Obligatoire dans la salle de bain.', {}],
      ],
    },
    {
      id: 'resistance-terre', t: 'La résistance de terre', m: 'résistance terre piquet mesure valeur différentiel',
      el: {
        t: ['terre', 400, 330, { on: 1 }],
        s: ['sol', 400, 360, { w: 500 }],
        m: ['multi', 600, 160, { t: '50 Ω' }],
      },
      e: [
        ['La mesure', 'On mesure la résistance entre la prise de terre et le sol.', 'On mesure la qualité de la terre.', {}],
        ['La valeur', 'Elle doit être assez basse pour faire déclencher le différentiel.', 'Elle doit être assez basse.', {}],
        ['Améliorer', 'Piquet supplémentaire, boucle à fond de fouille.', 'On peut ajouter un piquet.', { m: { t: '20 Ω' } }],
      ],
    },
    {
      id: 'section-conducteurs', t: 'Choisir la section', m: 'section câble 1,5 2,5 mm2 calibre disjoncteur courant admissible',
      el: {
        a: ['fi', [120, 160, 500, 160], { c: 'L', v: 1, w: 2 }],
        b: ['fi', [120, 260, 500, 260], { c: 'L', v: 1, w: 4 }],
        da: ['disj', 600, 160, { on: 1, t: '16 A' }],
        db: ['disj', 600, 260, { on: 1, t: '20 A' }],
      },
      e: [
        ['Le couple', 'La section du câble et le calibre de la protection vont ensemble.', 'Le câble et le disjoncteur vont ensemble.', {}],
        ['L’exemple', '1,5 mm² avec 16 A ; 2,5 mm² avec 20 A pour les prises.', 'Plus de courant demande un câble plus gros.', {}],
        ['Jamais l’inverse', 'Un disjoncteur trop gros ne protège plus le câble.', 'Un disjoncteur trop gros ne protège plus.', { da: { t: '32 A', a: 1 } }],
      ],
    },
    {
      id: 'demarreur-progressif-pointe', t: 'Le démarreur progressif', m: 'démarreur progressif soft starter pointe démarrage moteur',
      el: {
        d: ['boite', 260, 230, { w: 140, h: 100, t: 'Démarreur' }],
        m: ['mot', 520, 230, { on: 1, k: 'tri' }],
        g: ['graph', 400, 400, { w: 300, h: 100, pts: [0.1, 0.3, 0.5, 0.6, 0.6] }],
      },
      e: [
        ['La pointe', 'Un moteur démarré en direct appelle plusieurs fois son courant.', 'Au démarrage, un moteur tire beaucoup de courant.', {}],
        ['Progressif', 'La tension monte doucement : le courant aussi.', 'Le démarreur monte la tension doucement.', {}],
        ['Différent du variateur', 'Il ne règle pas la vitesse en marche.', 'Il ne règle pas la vitesse ensuite.', {}],
      ],
    },
    {
      id: 'parafoudre-coordination', t: 'Le parafoudre', m: 'parafoudre surtension foudre tableau protection électronique',
      el: {
        n: ['nuage', 160, 90, { on: 1 }],
        e: ['eclair', 160, 180, { on: 1 }],
        t: ['tabl', 420, 260, { on: 1 }],
        p: ['boite', 600, 260, { w: 100, h: 100, t: 'Parafoudre' }],
      },
      e: [
        ['La surtension', 'Un orage provoque des pics de tension sur le réseau.', 'L’orage envoie des pics de tension.', {}],
        ['L’écoulement', 'Le parafoudre envoie ce pic à la terre.', 'Le parafoudre l’envoie à la terre.', { p: { a: 1 } }],
        ['Les conditions', 'Bonne terre et câblage court sont indispensables.', 'Il lui faut une bonne terre.', { p: { a: 0 } }],
      ],
    },
    {
      id: 'contacteur-auxiliaire', t: 'Les contacts auxiliaires', m: 'contact auxiliaire contacteur retour état signalisation automate',
      el: {
        k: ['kont', 260, 230, { on: 1 }],
        a: ['rel', 520, 160, { on: 1 }],
        l: ['lamp', 520, 320, { on: 1 }],
      },
      e: [
        ['Un contact en plus', 'Le contacteur porte des petits contacts pour la commande.', 'Le contacteur a de petits contacts en plus.', {}],
        ['Le retour', 'Ils indiquent à l’automate que le contacteur est fermé.', 'Ils signalent que le contacteur est collé.', {}],
        ['La signalisation', 'Un voyant de marche est souvent câblé dessus.', 'Un voyant s’allume en marche.', {}],
      ],
    },
    {
      id: 'isolement-megohmmetre', t: 'Mesurer l’isolement', m: 'mesure isolement mégohmmètre câble moteur défaut',
      el: {
        m: ['multi', 200, 230, { t: '500 V' }],
        c: ['fi', [260, 230, 520, 230], { c: 'L', v: 1 }],
        mo: ['mot', 600, 230, { on: 0, k: 'tri' }],
      },
      e: [
        ['Le principe', 'On applique une tension continue et on mesure le courant de fuite.', 'On teste si le câble fuit.', {}],
        ['Hors tension', 'Circuit consigné, électronique débranchée.', 'Toujours hors tension.', {}],
        ['Le résultat', 'Une valeur en mégohms : trop basse, isolant dégradé.', 'Une valeur trop basse indique un défaut.', { m: { t: '0,2 MΩ', a: 1 } }],
      ],
    },
    {
      id: 'groupe-electrogene', t: 'Le groupe électrogène', m: 'groupe électrogène secours inverseur source normal secours',
      el: {
        r: ['transfo', 160, 160, { on: 1 }],
        g: ['boite', 160, 340, { w: 140, h: 100, t: 'Groupe' }],
        i: ['inter', 420, 250, { on: 1 }],
        c: ['tabl', 620, 250, { on: 1 }],
      },
      e: [
        ['Le secours', 'Un moteur thermique entraîne un alternateur.', 'Un moteur produit de l’électricité.', {}],
        ['L’inverseur', 'Il bascule entre le réseau et le groupe, jamais les deux.', 'Un inverseur choisit la source.', { i: { a: 1 } }],
        ['L’entretien', 'Essais réguliers en charge, niveaux, batterie de démarrage.', 'On le teste régulièrement.', { i: { a: 0 } }],
      ],
    },
  ],
};
