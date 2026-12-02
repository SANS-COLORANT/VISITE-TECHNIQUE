// Rubrique : recharge des véhicules électriques.
export default {
  id: 'mobiliteElectrique',
  titre: 'Recharge des véhicules',
  icone: 'bolt',
  resume: 'Bornes, puissances, protections, pilotage et recharge solaire.',
  fiches: [
    {
      id: 'irve-prise-ou-borne', t: 'Prise renforcée ou borne', m: 'irve borne prise renforcée recharge véhicule électrique wallbox',
      el: {
        p: ['prise', 220, 230, { on: 1 }],
        b: ['boite', 560, 230, { w: 120, h: 180, t: 'Borne' }],
        c: ['cptE', 400, 400, { t: 'kW' }],
      },
      e: [
        ['La prise renforcée', 'Environ 2,3 kW en continu : recharge lente, pour dépanner.', 'Une prise renforcée recharge lentement.', { p: { a: 1 } }],
        ['La borne', '7,4 kW en monophasé, 11 à 22 kW en triphasé.', 'Une borne recharge trois à dix fois plus vite.', { p: { a: 0 }, b: { a: 1 } }],
        ['Pas une prise ordinaire', 'Une prise standard n’est pas faite pour des heures à pleine charge.', 'Une prise ordinaire n’est pas faite pour ça.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'irve-protection-dediee', t: 'Protéger une borne', m: 'borne protection disjoncteur différentiel type a type b ligne dédiée',
      el: {
        t: ['tabl', 180, 230, { on: 1 }],
        d: ['diff', 360, 230, { on: 1 }],
        f: ['fi', [420, 230, 680, 230], { c: 'L', v: 1 }],
        b: ['boite', 680, 230, { w: 80, h: 140, t: 'Borne' }],
      },
      e: [
        ['Une ligne dédiée', 'La borne a son propre circuit depuis le tableau.', 'La borne a son propre circuit.', {}],
        ['Le différentiel', 'Protection 30 mA adaptée aux courants continus de fuite.', 'Une protection spéciale contre les fuites.', { d: { a: 1 } }],
        ['La section', 'Section du câble adaptée à la puissance et à la longueur.', 'Un câble assez gros.', { d: { a: 0 } }],
      ],
    },
    {
      id: 'irve-pilotage-puissance', t: 'Piloter la recharge', m: 'pilotage recharge délestage puissance abonnement borne',
      el: {
        c: ['cptE', 180, 230, { t: '9 kVA' }],
        m: ['maison', 420, 230, { w: 200, h: 180, n: 0.5 }],
        b: ['boite', 660, 230, { w: 80, h: 140, t: 'Borne' }],
        j: ['jauge', 420, 400, { w: 200, n: 0.8 }],
      },
      e: [
        ['Le risque', 'Borne + chauffage + cuisson peuvent dépasser l’abonnement.', 'Tout en même temps peut faire disjoncter.', { j: { n: 1 } }],
        ['Le pilotage', 'La borne réduit sa puissance quand la maison consomme.', 'La borne ralentit quand la maison consomme.', { j: { n: 0.8 } }],
        ['L’avantage', 'Pas besoin d’augmenter l’abonnement.', 'On évite d’augmenter l’abonnement.', {}],
      ],
    },
    {
      id: 'irve-heures-creuses', t: 'Recharger la nuit', m: 'heures creuses recharge nuit programmation tarif',
      el: {
        h: ['horl', 220, 230, { on: 1 }],
        b: ['boite', 460, 230, { w: 80, h: 140, t: 'Borne' }],
        g: ['graph', 640, 230, { w: 200, h: 120, pts: [0.3, 0.3, 0.9, 0.9, 0.3] }],
      },
      e: [
        ['Programmer', 'La borne ou le véhicule démarre aux heures creuses.', 'On programme la recharge la nuit.', {}],
        ['L’économie', 'Le kWh est moins cher la nuit.', 'L’électricité coûte moins cher la nuit.', {}],
        ['Le réseau', 'La recharge nocturne soulage le réseau aux pointes.', 'Cela soulage aussi le réseau.', {}],
      ],
    },
    {
      id: 'irve-recharge-solaire', t: 'Recharger au soleil', m: 'recharge solaire photovoltaïque surplus autoconsommation véhicule',
      el: {
        s: ['soleil', 140, 100, { on: 1 }],
        p: ['pv', 320, 160, { on: 1 }],
        o: ['ond', 480, 260, { on: 1 }],
        b: ['boite', 660, 300, { w: 80, h: 140, t: 'Borne' }],
      },
      e: [
        ['Le surplus', 'La borne utilise la production solaire non consommée.', 'Le surplus solaire charge la voiture.', {}],
        ['Le pilotage', 'Puissance de charge ajustée à la production.', 'La recharge suit le soleil.', {}],
        ['La limite', 'Il faut que le véhicule soit branché en journée.', 'La voiture doit être là en journée.', {}],
      ],
    },
    {
      id: 'irve-mono-tri', t: 'Monophasé ou triphasé', m: 'monophasé triphasé borne 7 kw 11 kw 22 kw chargeur embarqué',
      el: {
        a: ['fi', [100, 160, 500, 160], { c: 'L', v: 1 }],
        b: ['fi', [100, 230, 500, 230], { c: 'L2', v: 1 }],
        c: ['fi', [100, 300, 500, 300], { c: 'L3', v: 1 }],
        v: ['boite', 640, 230, { w: 160, h: 100, t: 'Chargeur' }],
      },
      e: [
        ['Monophasé', 'Jusqu’à 7,4 kW sur une phase.', 'En monophasé, jusqu’à 7 kW.', { b: { a: 0.2 }, c: { a: 0.2 } }],
        ['Triphasé', '11 ou 22 kW sur trois phases.', 'En triphasé, jusqu’à 22 kW.', { b: { a: 1 }, c: { a: 1 } }],
        ['Le chargeur embarqué', 'Le véhicule limite aussi la puissance acceptée.', 'La voiture a sa propre limite.', { v: { a: 1 } }],
      ],
    },
    {
      id: 'irve-recharge-rapide', t: 'La recharge rapide en courant continu', m: 'recharge rapide courant continu dc borne autoroute',
      el: {
        t: ['transfo', 180, 230, { on: 1 }],
        r: ['boite', 400, 230, { w: 140, h: 120, t: 'Redresseur' }],
        b: ['batt', 620, 230, { n: 0.6 }],
        f: ['fi', [470, 230, 560, 230], { c: 'dcp', v: 1 }],
      },
      e: [
        ['Le continu', 'La borne transforme elle-même en courant continu.', 'La borne prépare le courant elle-même.', {}],
        ['La puissance', '50 à plus de 300 kW : la batterie se remplit en minutes.', 'La voiture se recharge en quelques minutes.', { b: { n: 0.8 } }],
        ['La courbe', 'La puissance baisse quand la batterie se remplit.', 'Plus la batterie est pleine, plus ça ralentit.', {}],
      ],
    },
    {
      id: 'irve-copropriete', t: 'La recharge en copropriété', m: 'copropriété parking borne collective droit à la prise',
      el: {
        i: ['maison', 400, 150, { w: 400, h: 160, n: 0.4 }],
        a: ['boite', 240, 360, { w: 80, h: 80, t: 'P1' }],
        b: ['boite', 400, 360, { w: 80, h: 80, t: 'P2' }],
        c: ['boite', 560, 360, { w: 80, h: 80, t: 'P3' }],
      },
      e: [
        ['Le droit à la prise', 'Un copropriétaire peut demander une borne pour sa place.', 'Chacun peut demander une borne.', {}],
        ['Une infrastructure collective', 'Une colonne commune facilite les branchements futurs.', 'Un câble commun facilite l’équipement de tous.', {}],
        ['Le comptage', 'Chaque borne est comptée pour facturer son utilisateur.', 'Chacun paie sa consommation.', {}],
      ],
    },
    {
      id: 'irve-cable-type2', t: 'Les câbles et prises', m: 'câble type 2 combo ccs prise véhicule connecteur',
      el: {
        a: ['prise', 220, 230, { on: 1 }],
        c: ['fi', [260, 230, 540, 230], { c: 'L', v: 1, w: 6 }],
        b: ['boite', 620, 230, { w: 120, h: 80, t: 'Type 2' }],
      },
      e: [
        ['Le standard', 'En Europe, prise type 2 pour la recharge en alternatif.', 'En Europe, une prise standard.', {}],
        ['Le rapide', 'Combo CCS pour le courant continu.', 'Une autre prise pour la recharge rapide.', { b: { t: 'CCS' } }],
        ['Le soin', 'Câble enroulé, sans pli serré, connecteurs propres.', 'On range le câble sans le plier.', {}],
      ],
    },
    {
      id: 'irve-communication', t: 'Le dialogue borne-véhicule', m: 'communication borne véhicule pilote signal sécurité verrouillage',
      el: {
        b: ['boite', 220, 230, { w: 100, h: 160, t: 'Borne' }],
        o: ['onde', 400, 230, { on: 1 }],
        v: ['boite', 580, 230, { w: 160, h: 100, t: 'Véhicule' }],
      },
      e: [
        ['Avant de charger', 'La borne et le véhicule échangent un signal de pilotage.', 'La borne et la voiture se parlent.', {}],
        ['La puissance', 'La borne annonce le courant disponible.', 'La borne dit combien elle peut donner.', {}],
        ['La sécurité', 'Pas de tension tant que la prise n’est pas verrouillée.', 'Pas de courant tant que la prise n’est pas bloquée.', {}],
      ],
    },
    {
      id: 'irve-vehicule-reseau', t: 'Le véhicule qui alimente la maison', m: 'v2h v2g bidirectionnel véhicule alimente maison batterie',
      el: {
        v: ['batt', 200, 230, { n: 0.8 }],
        f: ['fleche', 280, 230, { dx: 160, dy: 0, c: '#E67E22', on: 1 }],
        m: ['maison', 560, 230, { w: 220, h: 200, n: 0.5 }],
      },
      e: [
        ['La recharge bidirectionnelle', 'Certaines voitures peuvent rendre l’énergie.', 'Certaines voitures peuvent rendre leur électricité.', {}],
        ['Vers la maison', 'Alimenter la maison le soir avec la batterie.', 'La voiture alimente la maison le soir.', { v: { n: 0.5 } }],
        ['Les conditions', 'Borne, véhicule et installation compatibles nécessaires.', 'Il faut du matériel compatible.', {}],
      ],
    },
    {
      id: 'irve-consommation-km', t: 'Combien coûte un plein', m: 'consommation véhicule électrique kwh 100 km coût recharge',
      el: {
        b: ['batt', 200, 230, { n: 0.9 }],
        x: ['boite', 460, 160, { w: 220, h: 40, t: '15 kWh / 100 km' }],
        c: ['cptE', 460, 320, { t: '€' }],
      },
      e: [
        ['La consommation', 'Une voiture électrique consomme environ 15 à 20 kWh aux 100 km.', 'Environ 15 à 20 kWh pour 100 km.', {}],
        ['Le coût', 'Multiplier par le prix du kWh, plus les pertes de charge.', 'On multiplie par le prix du kWh.', {}],
        ['L’hiver', 'Le chauffage et le froid augmentent la consommation.', 'En hiver, elle consomme plus.', { b: { n: 0.7 } }],
      ],
    },
    {
      id: 'irve-pertes-recharge', t: 'Les pertes de recharge', m: 'pertes recharge rendement chargeur chaleur lente rapide',
      el: {
        a: ['jauge', 200, 230, { w: 160, n: 1, t: 'Réseau' }],
        b: ['jauge', 560, 230, { w: 160, n: 0.88, t: 'Batterie' }],
        c: ['part', 380, 160, { on: 1, c: '#E67E22' }],
      },
      e: [
        ['Des pertes', 'Une partie de l’énergie part en chaleur dans le chargeur.', 'Une partie de l’énergie est perdue en chaleur.', {}],
        ['Ordre de grandeur', '10 à 15 % selon la puissance et la température.', 'Environ 10 à 15 %.', {}],
        ['Le cas lent', 'Sur prise, la charge longue a souvent un moins bon rendement.', 'La recharge sur prise perd souvent plus.', {}],
      ],
    },
    {
      id: 'irve-emplacement-borne', t: 'Bien placer la borne', m: 'emplacement borne garage câble longueur protection mur',
      el: {
        p: ['piece', 400, 230, { w: 460, h: 280, t: 'Garage' }],
        b: ['boite', 220, 230, { w: 60, h: 100, t: 'Borne' }],
        v: ['boite', 460, 260, { w: 220, h: 100, t: 'Véhicule' }],
      },
      e: [
        ['Proche de la trappe', 'La borne côté prise du véhicule, câble sans tension.', 'La borne doit être du côté de la prise.', {}],
        ['Protégée', 'À l’abri des chocs, hauteur adaptée.', 'À l’abri des chocs.', {}],
        ['Près du tableau', 'Une ligne courte limite les coûts et les chutes de tension.', 'Près du tableau, c’est moins cher.', {}],
      ],
    },
    {
      id: 'irve-entretien', t: 'Entretenir une borne', m: 'entretien borne vérification test différentiel câble',
      el: {
        b: ['boite', 260, 230, { w: 100, h: 180, t: 'Borne' }],
        d: ['diff', 500, 160, { on: 1 }],
        m: ['multi', 500, 320, { t: 'test' }],
      },
      e: [
        ['Le test', 'Tester régulièrement la protection différentielle.', 'On teste la protection régulièrement.', {}],
        ['Le câble', 'Inspecter gaine, connecteur, serre-câble.', 'On vérifie l’état du câble.', {}],
        ['Les mises à jour', 'Les bornes connectées reçoivent des mises à jour.', 'Certaines bornes se mettent à jour.', {}],
      ],
    },
    {
      id: 'irve-velo-trottinette', t: 'Recharger vélos et trottinettes', m: 'vélo électrique trottinette batterie lithium recharge sécurité incendie',
      el: {
        b: ['batt', 260, 230, { n: 0.6 }],
        p: ['prise', 460, 230, { on: 1 }],
        d: ['detect', 620, 120, { k: 'fumee', on: 1 }],
      },
      e: [
        ['Le chargeur d’origine', 'Utiliser le chargeur fourni, pas un générique.', 'On utilise le chargeur d’origine.', {}],
        ['Le lieu', 'Charger hors des issues de secours, pas la nuit sans surveillance.', 'On ne charge pas près de la sortie.', {}],
        ['Le détecteur', 'Un détecteur de fumée à proximité.', 'Un détecteur de fumée à côté.', { d: { a: 1 } }],
      ],
    },
  ],
};
