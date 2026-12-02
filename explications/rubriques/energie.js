// Rubrique : énergie, rendements et économies.
export default {
  id: 'energie',
  titre: 'Énergie et économies',
  icone: 'chart',
  resume: 'Rendements, énergie primaire, comptage, suivi, CEE, contrats et pistes d’économies.',
  fiches: [
    {
      id: 'rendement-global', t: 'Les rendements d’une installation', m: 'rendement production distribution émission régulation global',
      el: {
        c: ['chaud', 140, 230, { on: 1, k: 'cond', s: 0.8 }],
        j1: ['jauge', 420, 100, { w: 260, n: 0.95, t: 'Production 95 %' }],
        j2: ['jauge', 420, 170, { w: 260, n: 0.9, t: 'Distribution 90 %' }],
        j3: ['jauge', 420, 240, { w: 260, n: 0.95, t: 'Émission 95 %' }],
        j4: ['jauge', 420, 310, { w: 260, n: 0.9, t: 'Régulation 90 %' }],
        g: ['jauge', 420, 400, { w: 260, n: 0.73, t: 'Global 73 %', c: '#E0452F' }],
      },
      e: [
        ['Une chaîne', 'La chaleur passe par plusieurs étapes : production, distribution, émission, régulation. Chacune a son rendement.', 'La chaleur perd un peu d’énergie à chaque étape.', {}],
        ['Ils se multiplient', 'Le rendement global est le produit des rendements : 0,95 × 0,9 × 0,95 × 0,9 ≈ 0,73.', 'Les pertes s’additionnent : le total est plus faible que chaque étape.', { $r: [['g', 'Produit des quatre']] }],
        ['Agir partout', 'Une chaudière neuve ne suffit pas : calorifuger, équilibrer et bien réguler améliorent aussi le global.', 'Il faut améliorer toutes les étapes, pas seulement la chaudière.', { j2: { n: 0.96, t: 'Distribution 96 %' }, j4: { n: 0.95, t: 'Régulation 95 %' }, g: { n: 0.82, t: 'Global 82 %' } }],
      ],
    },
    {
      id: 'energie-primaire-finale', t: 'Énergie finale et énergie primaire', m: 'énergie primaire finale coefficient électricité 2,3',
      el: {
        c: ['cptE', 560, 220, { t: '1 kWh final' }],
        tr: ['transfo', 300, 220, { on: 1 }],
        x: ['boite', 160, 220, { w: 160, h: 50, t: '2,3 kWh\nprimaire' }],
        f: ['fi', [340, 220, 520, 220], { c: 'L', v: 1 }],
      },
      e: [
        ['L’énergie finale', 'C’est l’énergie livrée et comptée chez l’utilisateur : celle de la facture.', 'L’énergie finale, c’est celle de votre compteur.', {}],
        ['L’énergie primaire', 'C’est l’énergie prélevée à la source, avant transformations et transport. Pour l’électricité, un coefficient conventionnel est appliqué.', 'L’énergie primaire, c’est celle utilisée à la source pour la produire.', {}],
        ['Pourquoi c’est utile', 'Les réglementations et le DPE comparent les énergies en primaire pour tenir compte de leur production.', 'Elle permet de comparer les énergies entre elles.', {}],
      ],
    },
    {
      id: 'suivi-consommations', t: 'Suivre ses consommations', m: 'suivi consommation relevés mensuels dérive tableau bord',
      el: {
        g: ['graph', 350, 220, { w: 420, h: 220, pts: [0.8, 0.75, 0.55, 0.35, 0.2, 0.1, 0.1, 0.12, 0.3, 0.5, 0.7, 0.85], pts2: [0.8, 0.75, 0.55, 0.35, 0.2, 0.1, 0.4, 0.42, 0.6, 0.8, 0.95, 1], n: 1 }],
        c: ['cpt', 680, 160, { t: 'Relevé' }],
        e: ['ecran', 680, 320, { t: '+28 %' }],
      },
      e: [
        ['Relever régulièrement', 'Relevés mensuels ou télérelève des compteurs, rapportés à la météo et à l’occupation.', 'On relève les compteurs chaque mois.', {}],
        ['Repérer une dérive', 'Une consommation qui s’écarte de l’habitude signale une panne, un réglage modifié ou une fuite.', 'Une hausse anormale révèle un problème.', { $r: [['g', 'Dérive en été']] }],
        ['Agir vite', 'Plus la dérive est détectée tôt, moins elle coûte.', 'Plus on la repère tôt, moins elle coûte.', {}],
      ],
    },
    {
      id: 'cee', t: 'Les certificats d’économies d’énergie', m: 'cee certificats économies énergie prime obligés fiches standardisées',
      el: {
        m: ['maison', 220, 240, { w: 220, h: 180 }],
        f: ['boite', 480, 160, { w: 200, h: 40, t: 'Fiche standardisée' }],
        p: ['boite', 480, 300, { w: 200, h: 40, t: 'Prime' }],
        j: ['jauge', 680, 230, { w: 140, n: 0.6, t: 'kWh cumac' }],
      },
      e: [
        ['Le principe', 'Les fournisseurs d’énergie doivent financer des économies d’énergie. Ils versent des primes pour des travaux éligibles.', 'Les fournisseurs d’énergie financent une partie de vos travaux.', {}],
        ['Des fiches', 'Chaque type d’opération (isolation, pompe à chaleur, calorifugeage…) a une fiche qui fixe les conditions et les économies conventionnelles.', 'Chaque type de travaux a ses règles.', {}],
        ['Les conditions', 'Engagement avant signature du devis, professionnel qualifié selon l’opération, documents conformes.', 'Il faut faire la démarche avant de signer le devis.', {}],
      ],
    },
    {
      id: 'calorifugeage-gain', t: 'Calorifuger les réseaux', m: 'calorifugeage réseau chaufferie pertes w/m vannes points singuliers',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'ch', v: 1, w: 24 }],
        f: ['fleche', 400, 210, { dx: 0, dy: -100, c: '#E0452F', on: 1, t: '80 W/m' }],
        v: ['van', 600, 230, { n: 1 }],
        th: ['thermo', 200, 120, { n: 70 }],
      },
      e: [
        ['Un tube nu perd beaucoup', 'Un tube d’eau chaude non isolé en chaufferie perd plusieurs dizaines de watts par mètre, toute la saison.', 'Un tuyau chaud non isolé perd beaucoup de chaleur.', {}],
        ['Isoler', 'Un calorifuge adapté divise ces pertes par plusieurs fois : retour sur investissement souvent rapide.', 'L’isolant divise ces pertes.', { t: { w: 34 }, f: { t: '12 W/m' } }],
        ['Les vannes aussi', 'Vannes, filtres et brides nus perdent autant que plusieurs mètres de tube : housses démontables.', 'Les vannes aussi doivent être isolées.', { $r: [['v', 'Housse isolante']] }],
      ],
    },
    {
      id: 'desembouage-gain', t: 'Ce que rapporte un réseau propre', m: 'réseau propre désembouage gain énergie débit échange',
      el: {
        r: ['rad', 300, 230, { n: 0.4 }],
        pa: ['part', 300, 260, { on: 1, w: 120, h: 40, n: 0.6, c: '#3B332C' }],
        p: ['pomp', 520, 300, { on: 1 }],
        c: ['cptE', 600, 150, { t: '+10 %' }],
      },
      e: [
        ['Un réseau embouché', 'Boues dans les radiateurs et échangeurs : moins d’échange, températures montées pour compenser, pompes qui forcent.', 'Un réseau sale chauffe mal et consomme plus.', {}],
        ['Après nettoyage', 'L’échange se rétablit, la loi d’eau peut être baissée, les pompes ralenties.', 'Une fois nettoyé, il chauffe mieux avec moins d’énergie.', { pa: { on: 0 }, r: { n: 0.9 }, c: { t: '−10 %' } }],
        ['Durer', 'Protéger ensuite : filtration, traitement, suivi des appoints.', 'On protège ensuite l’installation.', {}],
      ],
    },
    {
      id: 'contrat-exploitation', t: 'Les contrats d’exploitation', m: 'contrat exploitation p1 p2 p3 maintenance gros entretien',
      el: {
        a: ['boite', 200, 140, { w: 220, h: 40, t: 'P1 : énergie' }],
        b: ['boite', 200, 230, { w: 220, h: 40, t: 'P2 : conduite, entretien' }],
        c: ['boite', 200, 320, { w: 220, h: 40, t: 'P3 : gros entretien' }],
        ch: ['chaud', 560, 230, { on: 1, k: 'gaz' }],
      },
      e: [
        ['P1', 'Fourniture de l’énergie, parfois avec un engagement de consommation ou d’intéressement.', 'P1 : l’énergie.', {}],
        ['P2', 'Conduite, petit entretien, dépannages et réglages courants.', 'P2 : la conduite et l’entretien courant.', {}],
        ['P3', 'Garantie totale : remplacement des matériels défaillants pendant la durée du contrat.', 'P3 : le remplacement des gros équipements.', {}],
      ],
    },
    {
      id: 'veille-electrique', t: 'Les consommations cachées', m: 'veille électrique circulateurs talon nuit consommation permanente',
      el: {
        c: ['cptE', 200, 220, { t: '180 W la nuit' }],
        p: ['pomp', 420, 160, { on: 1 }],
        e: ['ecran', 420, 300, { t: 'Veille' }],
        h: ['horl', 640, 220, { on: 1 }],
      },
      e: [
        ['Le talon de consommation', 'La puissance appelée la nuit, quand rien ne devrait fonctionner, révèle les consommations permanentes.', 'Ce qui consomme la nuit révèle les gaspillages.', {}],
        ['Les suspects', 'Circulateurs qui tournent en été, bouclage non programmé, appareils en veille, résistances antigel.', 'Des pompes ou appareils tournent parfois inutilement.', {}],
        ['Les gains', 'Programmer, couper ou remplacer par des équipements basse consommation.', 'On programme ou on coupe ces appareils.', { c: { t: '60 W la nuit' }, p: { on: 0 } }],
      ],
    },
    {
      id: 'prix-energies', t: 'Comparer le coût des énergies', m: 'prix énergie kwh comparaison gaz électricité bois pac rendement',
      el: {
        j1: ['jauge', 300, 120, { w: 280, n: 0.55, t: 'Gaz chaudière' }],
        j2: ['jauge', 300, 200, { w: 280, n: 0.9, t: 'Électricité directe' }],
        j3: ['jauge', 300, 280, { w: 280, n: 0.32, t: 'PAC (SCOP 3)' }],
        j4: ['jauge', 300, 360, { w: 280, n: 0.45, t: 'Granulés' }],
        x: ['boite', 640, 240, { w: 200, h: 50, t: 'Coût par kWh\nde chaleur' }],
      },
      e: [
        ['Le prix du kWh acheté', 'Chaque énergie a son prix au kWh, mais ce n’est pas le prix de la chaleur obtenue.', 'Chaque énergie a son prix.', {}],
        ['Diviser par le rendement', 'Coût de la chaleur = prix du kWh / rendement (ou / SCOP pour une PAC).', 'Il faut tenir compte de l’efficacité de l’appareil.', {}],
        ['Ajouter les abonnements', 'Abonnement, entretien et investissement complètent la comparaison.', 'L’abonnement et l’entretien comptent aussi.', {}],
      ],
    },
    {
      id: 'pilotage-flexibilite', t: 'Décaler les consommations', m: 'flexibilité effacement heures creuses pilotage stockage',
      el: {
        g: ['graph', 350, 200, { w: 420, h: 200, pts: [0.3, 0.3, 0.5, 0.9, 0.7, 0.6, 0.95, 0.8, 0.4], n: 1 }],
        b: ['bal', 660, 220, { n: 0.5 }],
        h: ['horl', 660, 380, { on: 1 }],
      },
      e: [
        ['Des pointes', 'La demande électrique a des pointes coûteuses, le matin et le soir en hiver.', 'Tout le monde consomme en même temps aux heures de pointe.', {}],
        ['Stocker pour décaler', 'Ballons d’eau chaude, masse du bâtiment, ballon tampon permettent de chauffer avant la pointe.', 'On chauffe à l’avance et on stocke la chaleur.', { b: { n: 0.9 } }],
        ['Le bénéfice', 'Tarifs plus avantageux, réseau moins sollicité, meilleure utilisation des renouvelables.', 'C’est moins cher et meilleur pour le réseau électrique.', { g: { pts: [0.5, 0.55, 0.6, 0.7, 0.65, 0.6, 0.7, 0.65, 0.55] } }],
      ],
    },
    {
      id: 'recuperation-chaleur-groupe-froid', t: 'Récupérer la chaleur d’un groupe froid', m: 'récupération chaleur condenseur groupe froid ecs préchauffage',
      el: {
        g: ['ue', 180, 230, { on: 1, n: 1 }],
        e: ['ech', 420, 230, { on: 1 }],
        b: ['bal', 640, 230, { n: 0.4 }],
        a: ['tu', [250, 230, 380, 230], { c: 'ch', v: 1 }],
        f: ['fu', [180, 160, 180, 80], { c: 'vp', v: 1 }],
      },
      e: [
        ['Une chaleur rejetée', 'Un groupe froid rejette au condenseur toute la chaleur extraite plus l’énergie du compresseur.', 'Une machine à froid rejette beaucoup de chaleur.', {}],
        ['La récupérer', 'Un échangeur sur le circuit de condensation préchauffe l’eau chaude sanitaire ou un circuit basse température.', 'On récupère cette chaleur pour préchauffer l’eau.', { f: { v: 0.2 }, b: { n: 0.8 } }],
        ['Les bons cas', 'Supermarchés, cuisines, data centers : besoins de froid et d’eau chaude simultanés.', 'C’est idéal quand on a besoin de froid et d’eau chaude en même temps.', {}],
      ],
    },
    {
      id: 'empreinte-carbone', t: 'Le contenu carbone de la chaleur', m: 'carbone co2 kwh gaz fioul électricité bois émissions',
      el: {
        j1: ['jauge', 300, 120, { w: 300, n: 0.85, t: 'Fioul' }],
        j2: ['jauge', 300, 200, { w: 300, n: 0.65, t: 'Gaz naturel' }],
        j3: ['jauge', 300, 280, { w: 300, n: 0.15, t: 'Électricité (PAC)' }],
        j4: ['jauge', 300, 360, { w: 300, n: 0.08, t: 'Bois' }],
        g: ['gaz', 640, 200, { on: 1, n: 0.5, c: '#9E9E9E', t: 'CO₂' }],
      },
      e: [
        ['Chaque énergie émet', 'Brûler du fioul ou du gaz émet du CO₂ fossile ; l’électricité dépend de son mode de production.', 'Chaque énergie rejette plus ou moins de CO₂.', {}],
        ['Par kWh de chaleur', 'Rapporté au kWh de chaleur, une PAC alimentée par une électricité peu carbonée émet beaucoup moins qu’une chaudière fioul.', 'Une pompe à chaleur émet bien moins qu’une chaudière fioul.', {}],
        ['Réduire', 'Moins consommer d’abord, puis basculer vers des énergies moins carbonées.', 'On réduit d’abord la consommation, puis on change d’énergie.', { g: { n: 0.2 } }],
      ],
    },
    {
      id: 'audit-energetique', t: 'L’audit énergétique', m: 'audit énergétique état des lieux scénarios travaux gains',
      el: {
        ma: ['maison', 220, 240, { w: 240, h: 200 }],
        x1: ['boite', 540, 120, { w: 220, h: 40, t: 'État des lieux' }],
        x2: ['boite', 540, 230, { w: 220, h: 40, t: 'Scénarios' }],
        x3: ['boite', 540, 340, { w: 220, h: 40, t: 'Plan de travaux' }],
      },
      e: [
        ['L’état des lieux', 'Visite, relevés, factures : l’auditeur reconstitue comment le bâtiment consomme.', 'L’auditeur analyse la maison et ses factures.', {}],
        ['Les scénarios', 'Il propose des bouquets de travaux chiffrés avec leurs gains et l’étiquette atteinte.', 'Il propose plusieurs programmes de travaux.', {}],
        ['Le plan', 'Un ordre de travaux cohérent évite de devoir refaire ou de mal dimensionner.', 'Il donne l’ordre dans lequel faire les travaux.', {}],
      ],
    },
    {
      id: 'eclairage-led', t: 'L’éclairage performant', m: 'éclairage led détection présence lumens watts',
      el: {
        l1: ['lamp', 220, 160, { on: 1 }],
        l2: ['lamp', 400, 160, { on: 1 }],
        l3: ['lamp', 580, 160, { on: 1 }],
        p: ['perso', 400, 320, { n: 0.5, hid: 1 }],
        c: ['cptE', 680, 320, { t: '60 W' }],
      },
      e: [
        ['La LED', 'Pour la même lumière, une LED consomme 5 à 8 fois moins qu’une ampoule à incandescence.', 'Les LED consomment beaucoup moins pour la même lumière.', {}],
        ['La détection', 'Dans les circulations et locaux peu occupés, un détecteur de présence éteint quand personne n’est là.', 'Un détecteur éteint quand il n’y a personne.', { l1: { on: 0 }, l2: { on: 0 }, l3: { on: 0 }, c: { t: '0 W' } }],
        ['À l’entrée', 'La lumière se rallume dès qu’une personne entre.', 'La lumière revient dès que quelqu’un entre.', { p: { hid: 0 }, l1: { on: 1 }, l2: { on: 1 }, l3: { on: 1 }, c: { t: '60 W' } }],
      ],
    },
    {
      id: 'ipmvp-mesure-gains', t: 'Mesurer les économies réelles', m: 'mesure économies référence ajustement climat ipmvp',
      el: {
        g: ['graph', 350, 220, { w: 420, h: 220, pts: [0.8, 0.82, 0.79, 0.81, 0.8, 0.8], pts2: [0.8, 0.82, 0.79, 0.62, 0.6, 0.61], n: 1 }],
        x: ['boite', 680, 220, { w: 160, h: 40, t: '−22 %' }],
        c: ['cpt', 680, 100, { t: 'Relevé' }],
        so: ['sond', 680, 340, { n: 6 }],
      },
      e: [
        ['Une référence', 'On établit la consommation avant travaux sur une période représentative.', 'On mesure la consommation avant les travaux.', {}],
        ['Ajuster', 'On corrige des écarts de météo et d’usage pour comparer à conditions équivalentes.', 'On corrige selon la météo.', {}],
        ['Le gain réel', 'L’écart entre la référence ajustée et la consommation mesurée donne l’économie réelle.', 'La différence donne l’économie réelle.', { $r: [['x', 'Économie mesurée']] }],
      ],
    },
    {
      id: 'eco-gestes-occupants', t: 'Les bons gestes au quotidien', m: 'éco-gestes occupants volets aération robinets thermostatiques',
      el: {
        ma: ['maison', 400, 250, { w: 480, h: 260 }],
        f: ['fenetre', 260, 230, { n: 0 }],
        r: ['rad', 520, 280, { n: 0.7 }],
        t: ['thst', 520, 170, { t: '19 °C' }],
      },
      e: [
        ['Aérer court', 'Aérer 5 à 10 minutes fenêtres grandes ouvertes, radiateur coupé, plutôt que laisser entrouvert longtemps.', 'Aérez quelques minutes en grand plutôt que longtemps entrouvert.', { f: { n: 1 }, r: { n: 0.2 } }],
        ['Fermer les volets la nuit', 'Volets et rideaux fermés la nuit réduisent les pertes par les vitrages.', 'Fermez les volets la nuit.', { f: { n: 0 }, r: { n: 0.7 } }],
        ['Ne pas couvrir les radiateurs', 'Meubles, linge ou rideaux devant un radiateur bloquent la chaleur.', 'Ne posez rien sur les radiateurs.', {}],
      ],
    },
    {
      id: 'petit-eolien', t: 'Le petit éolien', m: 'éolienne petit éolien vent production mât régime',
      el: {
        e: ['eol', 300, 120, { on: 1 }],
        n: ['nuage', 560, 90, { n: 0.4 }],
        o: ['ond', 300, 330, { on: 1 }],
        f: ['fi', [300, 160, 300, 300], { c: 'L', v: 1 }],
        c: ['cptE', 560, 300, { t: '1 200 kWh/an' }],
      },
      e: [
        ['Le vent fait tourner', 'Le rotor entraîne un générateur ; un onduleur adapte le courant au réseau ou à des batteries.', 'Le vent fait tourner les pales qui produisent de l’électricité.', {}],
        ['Le vent compte au cube', 'La puissance varie comme le cube de la vitesse du vent : deux fois plus de vent donnent huit fois plus de puissance.', 'Un peu plus de vent donne beaucoup plus de puissance.', { e: { v: 2 }, c: { t: '2 500 kWh/an' } }],
        ['Le site décide tout', 'En milieu bâti, le vent est faible et turbulent : une étude de vent et un mât haut sont indispensables.', 'Il faut un endroit très venté et dégagé pour que ce soit utile.', { e: { v: 1 } }],
      ],
    },
  ],
};
