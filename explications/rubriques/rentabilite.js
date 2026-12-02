// Rubrique : rentabilité et aides.
export default {
  id: 'rentabilite',
  titre: 'Rentabilité et coûts',
  icone: 'chart',
  resume: 'Temps de retour, coût global, abonnement, aides et comparaison d’offres.',
  fiches: [
    {
      id: 'renta-temps-retour', t: 'Le temps de retour', m: 'temps retour investissement économie annuelle amortissement',
      el: {
        g: ['graph', 400, 200, { w: 480, h: 220, pts: [0.1, 0.3, 0.5, 0.7, 0.9] }],
        a: ['boite', 200, 400, { w: 160, h: 36, t: 'Investissement' }],
        b: ['boite', 600, 400, { w: 160, h: 36, t: 'Économies / an' }],
      },
      e: [
        ['La division', 'Investissement divisé par l’économie annuelle.', 'On divise le prix par l’économie par an.', {}],
        ['Exemple', '6 000 € pour 600 € d’économie par an : 10 ans.', '6 000 € qui font gagner 600 € par an : 10 ans.', {}],
        ['La limite', 'Il ignore la durée de vie et l’évolution des prix.', 'C’est un calcul simplifié.', {}],
      ],
    },
    {
      id: 'renta-cout-global', t: 'Le coût global', m: 'coût global investissement énergie entretien durée vie',
      el: {
        a: ['jauge', 300, 140, { w: 260, n: 0.4, t: 'Achat' }],
        b: ['jauge', 300, 230, { w: 260, n: 0.8, t: 'Énergie' }],
        c: ['jauge', 300, 320, { w: 260, n: 0.2, t: 'Entretien' }],
        h: ['horl', 620, 230, { on: 1 }],
      },
      e: [
        ['Tout compter', 'Achat + énergie + entretien sur la durée de vie.', 'On compte tout sur toute la durée.', {}],
        ['L’énergie pèse', 'Sur 15 ans, l’énergie dépasse souvent l’achat.', 'Sur 15 ans, l’énergie coûte le plus.', { b: { a: 1 } }],
        ['Comparer', 'Le moins cher à l’achat n’est pas forcément le moins cher.', 'Le moins cher au départ ne l’est pas toujours.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'renta-abonnement-puissance', t: 'Ajuster l’abonnement', m: 'abonnement puissance souscrite kva compteur électrique ajuster',
      el: {
        c: ['cptE', 220, 230, { t: '12 kVA' }],
        j: ['jauge', 480, 230, { w: 220, n: 0.5 }],
        g: ['graph', 480, 380, { w: 220, h: 80, pts: [0.3, 0.5, 0.4, 0.6] }],
      },
      e: [
        ['La part fixe', 'L’abonnement se paie même sans consommer.', 'L’abonnement se paie toujours.', {}],
        ['Trop élevé', 'Une puissance jamais atteinte coûte pour rien.', 'Trop haut, on paie pour rien.', {}],
        ['Ajuster', 'Les relevés de puissance maximale guident le bon choix.', 'On regarde la puissance utilisée.', { c: { t: '9 kVA' } }],
      ],
    },
    {
      id: 'renta-option-tarifaire', t: 'Choisir son option tarifaire', m: 'option tarifaire base heures creuses tempo profil consommation',
      el: {
        h: ['horl', 220, 230, { on: 1 }],
        a: ['jauge', 500, 160, { w: 220, n: 0.6, t: 'Base' }],
        b: ['jauge', 500, 300, { w: 220, n: 0.45, t: 'Heures creuses' }],
      },
      e: [
        ['Le profil', 'L’intérêt dépend de la part consommée la nuit.', 'Tout dépend de quand on consomme.', {}],
        ['Les heures creuses', 'Intéressant si ballon et appareils sont programmés.', 'Utile si on programme le ballon la nuit.', { b: { a: 1 } }],
        ['Vérifier', 'Comparer sur une année de consommation réelle.', 'On compare sur une vraie année.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'renta-aides', t: 'Les aides à la rénovation', m: 'aides rénovation prime cee subvention artisan qualifié',
      el: {
        m: ['maison', 260, 240, { w: 240, h: 220, n: 0.5 }],
        a: ['boite', 560, 160, { w: 180, h: 50, t: 'Prime' }],
        b: ['boite', 560, 300, { w: 180, h: 50, t: 'Certificats' }],
      },
      e: [
        ['Les dispositifs', 'Primes, certificats d’économies d’énergie, aides locales.', 'Plusieurs aides existent.', {}],
        ['Les conditions', 'Artisan qualifié, matériel performant, dossier avant signature.', 'Il faut un artisan qualifié et un dossier avant.', {}],
        ['L’ordre', 'Déposer la demande avant d’accepter le devis.', 'On demande l’aide avant de signer.', {}],
      ],
    },
    {
      id: 'renta-comparer-devis', t: 'Comparer des devis', m: 'comparer devis prestations matériel garanties détail',
      el: {
        a: ['boite', 240, 230, { w: 180, h: 220, t: 'Devis A' }],
        b: ['boite', 560, 230, { w: 180, h: 220, t: 'Devis B' }],
        p: ['perso', 400, 380, { n: 0.5 }],
      },
      e: [
        ['Le même périmètre', 'Vérifier que les prestations sont équivalentes.', 'On vérifie que c’est le même travail.', {}],
        ['Le matériel', 'Marque, puissance, performances, garanties.', 'On compare le matériel et les garanties.', {}],
        ['Le prix seul', 'Le moins cher peut oublier des postes.', 'Le moins cher peut oublier des choses.', { a: { a: 1 } }],
      ],
    },
    {
      id: 'renta-evolution-prix', t: 'L’évolution des prix de l’énergie', m: 'évolution prix énergie hausse scénario sensibilité',
      el: {
        g: ['graph', 400, 220, { w: 480, h: 240, pts: [0.2, 0.3, 0.35, 0.55, 0.7] }],
        c: ['cptE', 200, 400, { t: '€/kWh' }],
        h: ['horl', 600, 400, { on: 1 }],
      },
      e: [
        ['L’incertitude', 'Les prix évoluent et ne sont pas prévisibles.', 'Les prix changent sans prévenir.', {}],
        ['Les scénarios', 'Tester l’économie avec plusieurs hypothèses.', 'On fait plusieurs hypothèses.', {}],
        ['La protection', 'Consommer moins protège contre les hausses.', 'Consommer moins protège des hausses.', {}],
      ],
    },
    {
      id: 'renta-contrat-entretien', t: 'Le coût d’un contrat d’entretien', m: 'contrat entretien coût annuel dépannage inclus pièces',
      el: {
        c: ['chaud', 240, 260, { on: 1, k: 'gaz', s: 0.5 }],
        x: ['boite', 520, 160, { w: 180, h: 60, t: 'Visite annuelle' }],
        y: ['boite', 520, 320, { w: 180, h: 60, t: 'Dépannage' }],
      },
      e: [
        ['Ce qu’il couvre', 'Visite annuelle, parfois déplacement et pièces.', 'La visite et parfois les réparations.', {}],
        ['Le bon niveau', 'Comparer le prix aux risques de panne de l’appareil.', 'On choisit selon l’âge de l’appareil.', {}],
        ['L’intérêt caché', 'Un appareil entretenu consomme moins et dure plus.', 'Bien entretenu, il consomme moins.', {}],
      ],
    },
    {
      id: 'renta-valeur-verte', t: 'La valeur du logement', m: 'valeur verte logement dpe classe vente location',
      el: {
        m: ['maison', 280, 240, { w: 260, h: 220, n: 0.5 }],
        d: ['boite', 560, 160, { w: 160, h: 60, t: 'Classe C' }],
        f: ['fleche', 560, 260, { dx: 0, dy: -60, c: '#27AE60', on: 1 }],
      },
      e: [
        ['Le classement', 'Le diagnostic classe le logement selon sa performance.', 'Le logement reçoit une note.', {}],
        ['La valeur', 'Un logement performant se vend et se loue mieux.', 'Un logement bien noté vaut plus.', {}],
        ['La location', 'Les logements les moins performants sont progressivement exclus de la location.', 'Les plus mauvais ne peuvent plus être loués.', {}],
      ],
    },
    {
      id: 'renta-economie-realiste', t: 'Annoncer une économie réaliste', m: 'économie réaliste estimation promesse comportement effet rebond',
      el: {
        a: ['jauge', 260, 160, { w: 260, n: 0.7, t: 'Annoncé' }],
        b: ['jauge', 260, 300, { w: 260, n: 0.5, t: 'Constaté' }],
        p: ['perso', 600, 240, { n: 0.6 }],
      },
      e: [
        ['Les écarts', 'Le gain réel dépend de l’usage et de l’état initial.', 'Le gain réel dépend de l’usage.', {}],
        ['L’effet rebond', 'Mieux chauffé, on monte parfois la consigne.', 'Plus confortable, on chauffe parfois plus.', {}],
        ['L’honnêteté', 'Annoncer une fourchette prudente.', 'On annonce un gain prudent.', {}],
      ],
    },
    {
      id: 'renta-mesure-gain', t: 'Mesurer le gain après travaux', m: 'mesure gain après travaux comparaison dju relevés',
      el: {
        a: ['cpt', 220, 230, { t: 'Avant' }],
        b: ['cpt', 580, 230, { t: 'Après' }],
        g: ['graph', 400, 380, { w: 300, h: 100, pts: [0.8, 0.5] }],
      },
      e: [
        ['Relever', 'Relever les consommations avant et après.', 'On note les consommations avant et après.', {}],
        ['Corriger', 'Ramener aux DJU pour effacer la météo.', 'On corrige l’effet de la météo.', {}],
        ['Constater', 'Le gain mesuré valide l’investissement.', 'On vérifie le vrai gain.', {}],
      ],
    },
    {
      id: 'renta-pac-vs-chaudiere', t: 'PAC ou chaudière : le calcul', m: 'comparaison pac chaudière coût annuel cop prix énergie',
      el: {
        p: ['ue', 220, 230, { on: 1 }],
        c: ['chaud', 580, 230, { on: 1, k: 'gaz', s: 0.5 }],
        x: ['boite', 400, 400, { w: 300, h: 40, t: 'Besoin / rendement × prix' }],
      },
      e: [
        ['Le besoin', 'Partir du besoin de chaleur annuel en kWh.', 'On part du besoin de chaleur.', {}],
        ['Le rendement', 'Diviser par le COP saisonnier ou le rendement.', 'On divise par le rendement.', {}],
        ['Le prix', 'Multiplier par le prix de chaque énergie.', 'On multiplie par le prix de l’énergie.', {}],
      ],
    },
    {
      id: 'renta-solaire-autoconso', t: 'La rentabilité du solaire', m: 'rentabilité photovoltaïque autoconsommation revente surplus',
      el: {
        s: ['soleil', 140, 100, { on: 1 }],
        p: ['pv', 320, 180, { on: 1 }],
        m: ['maison', 560, 260, { w: 220, h: 200, n: 0.5 }],
      },
      e: [
        ['Autoconsommer', 'Chaque kWh consommé évite un kWh acheté.', 'Ce qu’on consomme évite d’acheter.', {}],
        ['Revendre', 'Le surplus est revendu, souvent moins cher.', 'Le surplus est revendu moins cher.', {}],
        ['Optimiser', 'Décaler les usages en journée améliore la rentabilité.', 'Utiliser en journée rapporte plus.', {}],
      ],
    },
    {
      id: 'renta-financement', t: 'Financer des travaux', m: 'financement prêt taux zéro mensualité économie',
      el: {
        a: ['jauge', 260, 160, { w: 220, n: 0.5, t: 'Mensualité' }],
        b: ['jauge', 260, 300, { w: 220, n: 0.45, t: 'Économie / mois' }],
        m: ['maison', 600, 240, { w: 200, h: 180, n: 0.5 }],
      },
      e: [
        ['Le prêt', 'Des prêts aidés existent pour la rénovation.', 'Des prêts aidés existent.', {}],
        ['L’équilibre', 'L’économie mensuelle peut couvrir une partie de la mensualité.', 'L’économie aide à rembourser.', {}],
        ['Le reste', 'Le confort et la valeur du bien comptent aussi.', 'Le confort compte aussi.', {}],
      ],
    },
    {
      id: 'renta-petits-gestes-gain', t: 'Les gains sans travaux', m: 'gains sans travaux réglage régulation programmation entretien',
      el: {
        r: ['reg', 220, 230, { n: 0.5 }],
        t: ['thermo', 400, 230, { n: 19 }],
        c: ['cptE', 600, 230, { t: '-10 %' }],
      },
      e: [
        ['Régler', 'Courbe de chauffe, programmation, consignes.', 'On règle mieux le chauffage.', {}],
        ['Entretenir', 'Désembouer, purger, nettoyer.', 'On entretient l’installation.', {}],
        ['Le gain', 'Souvent 5 à 15 % pour un coût très faible.', 'Souvent 5 à 15 % d’économie.', {}],
      ],
    },
    {
      id: 'renta-duree-vie', t: 'Les durées de vie', m: 'durée vie équipements chaudière pac ballon radiateur remplacement',
      el: {
        a: ['jauge', 300, 120, { w: 280, n: 0.6, t: 'Chaudière' }],
        b: ['jauge', 300, 210, { w: 280, n: 0.6, t: 'PAC' }],
        c: ['jauge', 300, 300, { w: 280, n: 0.5, t: 'Ballon' }],
        d: ['jauge', 300, 390, { w: 280, n: 1, t: 'Radiateurs fonte' }],
      },
      e: [
        ['Des ordres de grandeur', 'Chaudières et PAC durent en général 15 à 20 ans.', 'Une chaudière dure environ 15 à 20 ans.', {}],
        ['L’entretien compte', 'Un appareil négligé vieillit plus vite.', 'Mal entretenu, il vieillit plus vite.', {}],
        ['Anticiper', 'Prévoir le remplacement avant la panne en plein hiver.', 'On prévoit avant la panne.', {}],
      ],
    },
  ],
};
