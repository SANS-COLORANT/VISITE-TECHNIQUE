// Rubrique : froid commercial.
export default {
  id: 'froidCommercial',
  titre: 'Froid commercial',
  icone: 'temperature',
  resume: 'Chambres froides, vitrines, dégivrage, centrales, chaîne du froid.',
  fiches: [
    {
      id: 'chambre-froide-positive', t: 'La chambre froide positive', m: 'chambre froide positive 0 4 degrés conservation frais',
      el: {
        c: ['piece', 400, 230, { w: 360, h: 260, t: '+2 °C' }],
        e: ['evap', 400, 130, { on: 1, n: 0.5 }],
        t: ['thermo', 640, 230, { n: 3 }],
      },
      e: [
        ['Les températures', 'Entre 0 et +4 °C pour les produits frais.', 'Pour garder les produits frais.', {}],
        ['L’évaporateur', 'Ventilé, il brasse l’air de la chambre.', 'Un ventilateur répartit le froid.', {}],
        ['L’humidité', 'Une humidité adaptée évite le dessèchement des produits.', 'Il faut aussi éviter que tout sèche.', {}],
      ],
    },
    {
      id: 'chambre-froide-negative', t: 'La chambre froide négative', m: 'chambre froide négative surgelés -18 -25 réchauffage porte',
      el: {
        c: ['piece', 400, 230, { w: 360, h: 260, t: '-20 °C' }],
        e: ['evap', 400, 130, { on: 1, n: 0.2 }],
        p: ['boite', 220, 300, { w: 30, h: 140, t: '' }],
        r: ['fi', [205, 230, 205, 370], { c: 'L', v: 1 }],
      },
      e: [
        ['Les températures', '-18 à -25 °C pour les surgelés.', 'Pour garder les surgelés.', {}],
        ['La porte', 'Un cordon chauffant empêche le joint de geler.', 'Un fil chauffant évite que la porte colle.', { r: { a: 1 } }],
        ['Le sol', 'Le sol est isolé et parfois réchauffé contre le gel.', 'Le sol est protégé du gel.', { r: { a: 0 } }],
      ],
    },
    {
      id: 'degivrage-electrique-chambre', t: 'Le dégivrage', m: 'dégivrage électrique gaz chauds évaporateur givre cycle',
      el: {
        e: ['evap', 400, 160, { on: 1, n: 0.5 }],
        g: ['part', 400, 160, { on: 1, c: '#ECF0F1' }],
        r: ['fi', [280, 220, 520, 220], { c: 'L', v: 0 }],
        h: ['horl', 640, 160, { on: 1 }],
      },
      e: [
        ['Le givre', 'L’humidité givre sur l’évaporateur et bloque l’air.', 'Du givre se forme sur l’échangeur.', {}],
        ['Le dégivrage', 'Résistances ou gaz chauds le font fondre périodiquement.', 'On le fait fondre régulièrement.', { r: { v: 1 }, g: { on: 0 } }],
        ['La fin', 'Une sonde arrête le dégivrage dès que la batterie est propre.', 'Une sonde arrête quand c’est fondu.', {}],
      ],
    },
    {
      id: 'vitrine-froide', t: 'La vitrine réfrigérée', m: 'vitrine froide meuble frigorifique rideau air supermarché',
      el: {
        v: ['boite', 400, 230, { w: 300, h: 260, t: 'Vitrine' }],
        f: ['fleche', 280, 120, { dx: 0, dy: 220, c: '#3498DB', on: 1 }],
        p: ['perso', 640, 260, { n: 0.6 }],
      },
      e: [
        ['Le rideau d’air', 'Un flux d’air froid ferme la vitrine ouverte.', 'Un rideau d’air froid garde le froid.', {}],
        ['Les pertes', 'L’air ambiant perturbe le rideau : les portes réduisent la consommation.', 'Des portes réduisent les pertes.', {}],
        ['Le chargement', 'Ne pas dépasser la ligne de charge.', 'On ne remplit pas trop haut.', {}],
      ],
    },
    {
      id: 'centrale-frigorifique', t: 'La centrale frigorifique', m: 'centrale frigorifique plusieurs compresseurs parallèle supermarché',
      el: {
        a: ['comp', 200, 260, { on: 1 }],
        b: ['comp', 340, 260, { on: 1 }],
        c: ['comp', 480, 260, { on: 0 }],
        l: ['fl', [160, 160, 640, 160], { c: 'hpg', v: 1 }],
      },
      e: [
        ['Plusieurs compresseurs', 'Montés en parallèle sur des collecteurs communs.', 'Plusieurs compresseurs travaillent ensemble.', {}],
        ['Le réglage', 'Ils démarrent selon le besoin.', 'Ils s’allument selon le besoin.', { c: { on: 1 } }],
        ['Le secours', 'La panne d’un compresseur ne coupe pas tout.', 'Si un tombe en panne, les autres continuent.', { a: { on: 0 } }],
      ],
    },
    {
      id: 'chaine-du-froid', t: 'La chaîne du froid', m: 'chaîne froid rupture température enregistrement traçabilité',
      el: {
        a: ['boite', 160, 230, { w: 120, h: 80, t: 'Transport' }],
        b: ['boite', 400, 230, { w: 120, h: 80, t: 'Stockage' }],
        c: ['boite', 640, 230, { w: 120, h: 80, t: 'Vente' }],
        g: ['graph', 400, 380, { w: 480, h: 80, pts: [0.3, 0.3, 0.3, 0.3] }],
      },
      e: [
        ['Ne pas rompre', 'Le produit doit rester froid de bout en bout.', 'Le produit reste froid du début à la fin.', {}],
        ['Enregistrer', 'Les températures sont relevées et conservées.', 'On enregistre les températures.', {}],
        ['La rupture', 'Une rupture peut imposer de jeter les produits.', 'Sinon, il faut parfois tout jeter.', { b: { a: 1 } }],
      ],
    },
    {
      id: 'alarme-temperature-froid', t: 'L’alarme de température', m: 'alarme température chambre froide seuil temporisation télésurveillance',
      el: {
        t: ['thermo', 220, 230, { n: 8 }],
        r: ['reg', 420, 230, { n: 0.5 }],
        e: ['ecran', 620, 230, { t: 'ALARME' }],
      },
      e: [
        ['Le seuil', 'Une alarme se déclenche si la température dépasse un seuil.', 'Une alarme sonne si c’est trop chaud.', {}],
        ['La temporisation', 'Un délai évite les fausses alarmes après une ouverture de porte.', 'Un délai évite les fausses alertes.', {}],
        ['Le report', 'L’alarme est transmise au téléphone ou à la télésurveillance.', 'L’alerte arrive sur un téléphone.', { e: { a: 1 } }],
      ],
    },
    {
      id: 'groupe-logette', t: 'Le groupe de condensation', m: 'groupe condensation logé extérieur chambre froide compresseur condenseur',
      el: {
        g: ['ue', 200, 260, { on: 1 }],
        l: ['fl', [260, 260, 520, 260], { c: 'hpl', v: 1 }],
        e: ['evap', 600, 160, { on: 1, n: 0.4 }],
        c: ['piece', 600, 260, { w: 200, h: 200, t: '' }],
      },
      e: [
        ['Séparé', 'Compresseur et condenseur sont à l’extérieur.', 'La partie bruyante est dehors.', {}],
        ['La liaison', 'Des tuyaux frigorifiques relient à l’évaporateur de la chambre.', 'Des tuyaux relient à la chambre.', {}],
        ['La ventilation', 'Le groupe doit avoir de l’air frais pour bien condenser.', 'Il a besoin d’air pour bien marcher.', {}],
      ],
    },
    {
      id: 'joint-porte-froid', t: 'Les joints de porte', m: 'joint porte chambre froide étanchéité givre entrée air',
      el: {
        p: ['boite', 300, 230, { w: 140, h: 260, t: 'Porte' }],
        j: ['boite', 370, 230, { w: 10, h: 260, t: '' }],
        a: ['part', 460, 230, { on: 1, c: '#3498DB' }],
      },
      e: [
        ['Le rôle', 'Le joint empêche l’air chaud et humide d’entrer.', 'Le joint garde le froid dedans.', {}],
        ['Le défaut', 'Un joint abîmé fait givrer et consommer davantage.', 'Un joint abîmé fait du givre.', { j: { a: 1 } }],
        ['Le contrôle', 'Test de la feuille : elle doit être retenue partout.', 'Une feuille coincée dans la porte doit tenir.', {}],
      ],
    },
    {
      id: 'rideau-lanieres', t: 'Le rideau à lanières', m: 'rideau lanières porte chambre froide pertes ouverture',
      el: {
        p: ['boite', 400, 230, { w: 200, h: 260, t: '' }],
        a: ['fi', [340, 110, 340, 350], { c: 'N', v: 0 }],
        b: ['fi', [400, 110, 400, 350], { c: 'N', v: 0 }],
        c: ['fi', [460, 110, 460, 350], { c: 'N', v: 0 }],
      },
      e: [
        ['Pendant l’ouverture', 'Les lanières limitent l’entrée d’air chaud porte ouverte.', 'Les bandes limitent les pertes porte ouverte.', {}],
        ['Le passage', 'On passe sans avoir à fermer.', 'On passe facilement.', {}],
        ['L’entretien', 'Remplacer les lanières opaques ou déchirées.', 'On remplace les bandes abîmées.', {}],
      ],
    },
    {
      id: 'evaporation-condensats-froid', t: 'Évacuer l’eau de dégivrage', m: 'évacuation eau dégivrage siphon cordon chauffant gel tuyau',
      el: {
        e: ['evap', 400, 120, { on: 1, n: 0.4 }],
        g: ['goutte', 400, 200, { on: 1 }],
        t: ['tu', [400, 220, 400, 380], { c: 'va', v: 1 }],
        r: ['fi', [420, 220, 420, 380], { c: 'L', v: 1 }],
      },
      e: [
        ['Après dégivrage', 'L’eau doit sortir de la chambre.', 'L’eau fondue doit sortir.', {}],
        ['En négatif', 'Le tuyau est réchauffé pour ne pas geler.', 'Le tuyau est chauffé pour ne pas geler.', { r: { a: 1 } }],
        ['Le siphon', 'Un siphon à l’extérieur évite l’entrée d’air.', 'Un siphon empêche l’air d’entrer.', { r: { a: 0 } }],
      ],
    },
    {
      id: 'froid-co2-transcritique', t: 'Le froid au CO2', m: 'co2 r744 transcritique fluide naturel haute pression supermarché',
      el: {
        c: ['comp', 220, 260, { on: 1 }],
        g: ['cond', 220, 100, { on: 1 }],
        m: ['mano', 480, 100, { n: 0.9, mx: 1, t: '90 bar' }],
        e: ['evap', 560, 260, { on: 1, n: 0.4 }],
      },
      e: [
        ['Un fluide naturel', 'Le CO2 a un très faible impact climatique.', 'Un fluide naturel qui pollue peu.', {}],
        ['Hautes pressions', 'Il fonctionne à des pressions bien plus élevées.', 'Il travaille sous très forte pression.', { m: { a: 1 } }],
        ['Les compétences', 'Matériels et formations spécifiques nécessaires.', 'Il faut des techniciens formés.', { m: { a: 0 } }],
      ],
    },
    {
      id: 'chambre-froide-panneaux', t: 'Les panneaux isolants', m: 'panneaux sandwich isolation chambre froide épaisseur jonction',
      el: {
        a: ['mur', 300, 230, { w: 60, h: 300, k: 'iso' }],
        b: ['mur', 500, 230, { w: 100, h: 300, k: 'iso' }],
        x: ['txt', 400, 410, { t: '80 mm / 150 mm', s: 13 }],
      },
      e: [
        ['La structure', 'Deux tôles et une mousse isolante.', 'Deux plaques avec de l’isolant au milieu.', {}],
        ['L’épaisseur', 'Plus épaisse pour les chambres négatives.', 'Plus épais pour le surgelé.', { b: { a: 1 } }],
        ['Les jonctions', 'Les joints entre panneaux doivent rester étanches.', 'Les raccords doivent être étanches.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'refroidissement-rapide', t: 'La cellule de refroidissement', m: 'cellule refroidissement rapide restauration hygiène 90 minutes',
      el: {
        c: ['boite', 300, 230, { w: 200, h: 220, t: 'Cellule' }],
        t: ['thermo', 560, 230, { n: 60 }],
        h: ['horl', 560, 380, { on: 1 }],
      },
      e: [
        ['Le besoin', 'Les plats cuisinés doivent refroidir vite.', 'Les plats doivent refroidir vite.', {}],
        ['La règle', 'Passer de +63 °C à +10 °C en moins de deux heures.', 'De chaud à froid en moins de deux heures.', { t: { n: 10 } }],
        ['La sonde', 'Une sonde à cœur pilote le cycle.', 'Une sonde dans l’aliment contrôle.', {}],
      ],
    },
    {
      id: 'machine-glacons', t: 'La machine à glaçons', m: 'machine glaçons entretien détartrage hygiène',
      el: {
        m: ['boite', 300, 230, { w: 180, h: 220, t: 'Glaçons' }],
        e: ['robi', 540, 160, { on: 1 }],
        f: ['filt', 540, 320, { n: 0.5 }],
      },
      e: [
        ['Le cycle', 'L’eau gèle sur une plaque froide puis se détache.', 'L’eau gèle puis tombe en glaçons.', {}],
        ['Le tartre', 'Il réduit la production : détartrer régulièrement.', 'Le calcaire réduit la production.', {}],
        ['L’hygiène', 'Bac et circuits désinfectés : les glaçons sont un aliment.', 'Les glaçons se mangent : tout doit être propre.', {}],
      ],
    },
    {
      id: 'recuperation-chaleur-froid-commercial', t: 'Chauffer avec les meubles froids', m: 'récupération chaleur centrale froid chauffage eau chaude magasin',
      el: {
        c: ['comp', 200, 260, { on: 1 }],
        x: ['ech', 420, 260, { on: 1 }],
        b: ['cuve', 640, 260, { n: 0.6, c: 'ecs', s: 0.6 }],
      },
      e: [
        ['La chaleur rejetée', 'Le froid produit de la chaleur au condenseur.', 'Faire du froid produit de la chaleur.', {}],
        ['La récupérer', 'Un échangeur la transfère vers l’ECS ou le chauffage.', 'On s’en sert pour chauffer de l’eau.', {}],
        ['Le gain', 'Moins de chauffage à acheter pour le magasin.', 'Le magasin achète moins de chauffage.', {}],
      ],
    },
  ],
};
