// Rubrique : eau chaude sanitaire collective et avancée.
export default {
  id: 'ecsAvancee',
  titre: 'Eau chaude collective',
  icone: 'water',
  resume: 'Production instantanée ou semi-instantanée, stockage, bouclage, chocs thermiques.',
  fiches: [
    {
      id: 'ecsa-instantanee-echangeur', t: 'La production instantanée', m: 'production instantanée échangeur plaques ecs collective débit pointe',
      el: {
        c: ['chaud', 180, 260, { on: 1, k: 'gaz', s: 0.5 }],
        x: ['ech', 420, 260, { on: 1 }],
        r: ['robi', 640, 160, { on: 1 }],
        f: ['tu', [480, 340, 680, 340], { c: 'ef', v: 1 }],
      },
      e: [
        ['Sans stock', 'L’eau est chauffée au passage dans un échangeur.', 'L’eau chauffe en passant.', {}],
        ['La puissance', 'Le générateur doit couvrir la pointe de puisage.', 'Il faut beaucoup de puissance d’un coup.', {}],
        ['L’avantage', 'Pas de volume stocké : moins de risque bactérien.', 'Pas d’eau qui stagne.', {}],
      ],
    },
    {
      id: 'ecsa-semi-instantanee', t: 'La production semi-instantanée', m: 'semi instantané petit stockage échangeur compromis puissance',
      el: {
        x: ['ech', 240, 260, { on: 1 }],
        b: ['cuve', 480, 260, { n: 0.6, c: 'ecs', s: 0.5 }],
        r: ['robi', 660, 160, { on: 1 }],
      },
      e: [
        ['Le compromis', 'Un petit stockage amortit les pointes.', 'Un petit ballon aide aux heures de pointe.', {}],
        ['La puissance', 'Moins de puissance qu’en instantané pur.', 'Il faut moins de puissance.', {}],
        ['Le volume', 'Moins d’eau stockée qu’en accumulation.', 'Moins d’eau stockée.', {}],
      ],
    },
    {
      id: 'ecsa-accumulation', t: 'La production par accumulation', m: 'accumulation grand stockage ballons puissance faible stratification',
      el: {
        a: ['cuve', 260, 260, { n: 0.8, c: 'ecs', s: 0.8 }],
        b: ['cuve', 480, 260, { n: 0.8, c: 'ecs', s: 0.8 }],
        c: ['chaud', 680, 260, { on: 1, k: 'gaz', s: 0.4 }],
      },
      e: [
        ['Le stock', 'De grands volumes stockés pendant les périodes calmes.', 'On stocke beaucoup d’eau chaude à l’avance.', {}],
        ['La puissance', 'Un générateur de faible puissance suffit.', 'Un petit générateur suffit.', {}],
        ['La vigilance', 'Températures à maintenir contre les bactéries.', 'Il faut garder l’eau assez chaude.', {}],
      ],
    },
    {
      id: 'ecsa-ballons-serie', t: 'Ballons en série ou parallèle', m: 'ballons série parallèle raccordement équilibrage stratification',
      el: {
        a: ['cuve', 240, 260, { n: 0.7, c: 'ecs', s: 0.6 }],
        b: ['cuve', 460, 260, { n: 0.7, c: 'ecs', s: 0.6 }],
        t: ['tu', [300, 160, 400, 160], { c: 'ecs', v: 1 }],
        f: ['tu', [120, 380, 240, 380], { c: 'ef', v: 1 }],
      },
      e: [
        ['En série', 'L’eau traverse un ballon puis l’autre : bonne stratification.', 'L’eau passe d’un ballon à l’autre.', {}],
        ['En parallèle', 'Les ballons travaillent ensemble, à équilibrer soigneusement.', 'Côte à côte, il faut bien équilibrer.', {}],
        ['Le piège', 'Un parallèle mal équilibré laisse un ballon froid.', 'Mal équilibré, un ballon reste froid.', { b: { n: 0.3 } }],
      ],
    },
    {
      id: 'ecsa-retour-boucle-ballon', t: 'Où raccorder le retour de boucle', m: 'retour bouclage raccordement ballon stratification destratification',
      el: {
        b: ['cuve', 300, 260, { n: 0.7, c: 'ecs', s: 0.8 }],
        r: ['tu', [600, 260, 360, 260], { c: 'ecs', v: 1 }],
        p: ['pomp', 520, 260, { on: 1 }],
      },
      e: [
        ['Le retour', 'L’eau de boucle revient un peu refroidie.', 'L’eau de la boucle revient un peu tiède.', {}],
        ['Le risque', 'Mal raccordé, il mélange tout le ballon.', 'Mal branché, il refroidit tout le ballon.', {}],
        ['Bien placé', 'Raccordé à la bonne hauteur ou sur un réchauffeur de boucle.', 'On le branche au bon endroit.', {}],
      ],
    },
    {
      id: 'ecsa-choc-thermique', t: 'Le choc thermique', m: 'choc thermique légionelle désinfection 70 degrés réseau',
      el: {
        b: ['cuve', 260, 260, { n: 0.8, c: 'ecs', s: 0.6 }],
        t: ['thermo', 480, 160, { n: 70 }],
        r: ['robi', 640, 300, { on: 1 }],
      },
      e: [
        ['Le principe', 'Porter tout le réseau à haute température pendant un temps donné.', 'On chauffe tout le réseau très fort.', {}],
        ['Tous les points', 'Chaque robinet est ouvert pour faire passer l’eau chaude.', 'On ouvre chaque robinet.', {}],
        ['La sécurité', 'Prévenir les occupants : risque de brûlure.', 'On prévient tout le monde : risque de brûlure.', {}],
      ],
    },
    {
      id: 'ecsa-analyses-legionelles', t: 'Les analyses de légionelles', m: 'analyse légionelles prélèvement points laboratoire seuil',
      el: {
        r: ['robi', 220, 200, { on: 1 }],
        f: ['boite', 220, 340, { w: 80, h: 80, t: 'Flacon' }],
        l: ['boite', 540, 260, { w: 180, h: 120, t: 'Laboratoire' }],
      },
      e: [
        ['Les points', 'Prélèvements en production, retour de boucle et points éloignés.', 'On prélève à plusieurs endroits.', {}],
        ['Le laboratoire', 'Résultat en unités par litre.', 'Un laboratoire analyse.', {}],
        ['Les seuils', 'Au-delà d’un seuil, actions correctives et nouvelle analyse.', 'Si c’est trop élevé, on agit.', {}],
      ],
    },
    {
      id: 'ecsa-mitigeur-central', t: 'Le mitigeur central', m: 'mitigeur central thermostatique collectif température distribution',
      el: {
        b: ['cuve', 200, 260, { n: 0.8, c: 'ecs', s: 0.6 }],
        m: ['v3', 420, 260, { n: 0.5 }],
        f: ['tu', [420, 380, 420, 300], { c: 'ef', v: 1 }],
        t: ['thermo', 620, 160, { n: 55 }],
      },
      e: [
        ['Stocker chaud', 'La production reste chaude contre les bactéries.', 'Le ballon reste très chaud.', {}],
        ['Distribuer plus bas', 'Un mitigeur abaisse la température distribuée.', 'Un mitigeur baisse la température envoyée.', {}],
        ['La limite', 'La boucle doit rester assez chaude.', 'La boucle doit rester chaude.', {}],
      ],
    },
    {
      id: 'ecsa-pertes-bouclage', t: 'Les pertes du bouclage', m: 'pertes bouclage calorifuge consommation pompe nuit',
      el: {
        t: ['tu', [120, 160, 680, 160], { c: 'ecs', v: 1 }],
        r: ['tu', [680, 300, 120, 300], { c: 'ecs', v: 1 }],
        p: ['part', 400, 230, { on: 1, c: '#E67E22' }],
      },
      e: [
        ['Une part importante', 'Le bouclage peut représenter une grande part de l’énergie ECS.', 'La boucle consomme beaucoup.', {}],
        ['Isoler', 'Calorifuger tout le réseau bouclé.', 'On isole tous les tuyaux.', { p: { on: 0 } }],
        ['Régler', 'Débit de boucle juste suffisant.', 'On règle le débit au juste nécessaire.', {}],
      ],
    },
    {
      id: 'ecsa-comptage-individuel', t: 'Le comptage individuel', m: 'compteur eau chaude individuel logement répartition charges',
      el: {
        a: ['cpt', 240, 230, { t: 'Lot 1' }],
        b: ['cpt', 400, 230, { t: 'Lot 2' }],
        c: ['cpt', 560, 230, { t: 'Lot 3' }],
        t: ['tu', [120, 330, 680, 330], { c: 'ecs', v: 1 }],
      },
      e: [
        ['Mesurer', 'Chaque logement a son compteur d’eau chaude.', 'Chaque logement a son compteur.', {}],
        ['Répartir', 'Les charges suivent la consommation réelle.', 'Chacun paie ce qu’il utilise.', {}],
        ['L’effet', 'Le comptage incite à économiser.', 'On fait plus attention.', {}],
      ],
    },
    {
      id: 'ecsa-solaire-collectif', t: 'Le solaire collectif', m: 'solaire collectif préchauffage ballon appoint immeuble',
      el: {
        s: ['soleil', 120, 90, { on: 1 }],
        c: ['capt', 300, 140, { on: 1 }],
        b: ['cuve', 460, 300, { n: 0.6, c: 'ecs', s: 0.7 }],
        a: ['cuve', 640, 300, { n: 0.8, c: 'ecs', s: 0.5 }],
      },
      e: [
        ['Le préchauffage', 'Le solaire chauffe un premier ballon.', 'Le soleil préchauffe un ballon.', {}],
        ['L’appoint', 'Un second ballon complète la température.', 'Un deuxième ballon finit de chauffer.', {}],
        ['Le suivi', 'Compteur d’énergie solaire pour vérifier la production.', 'On vérifie la production solaire.', {}],
      ],
    },
    {
      id: 'ecsa-pac-ecs-collective', t: 'La PAC pour l’eau chaude collective', m: 'pac ecs collective co2 haute température stockage',
      el: {
        p: ['ue', 200, 260, { on: 1 }],
        b: ['cuve', 460, 260, { n: 0.7, c: 'ecs', s: 0.7 }],
        t: ['thermo', 660, 160, { n: 65 }],
      },
      e: [
        ['Haute température', 'Certaines PAC atteignent 65 °C ou plus.', 'Certaines PAC chauffent l’eau très chaud.', {}],
        ['Le stockage', 'Elles fonctionnent mieux avec un grand stockage.', 'Elles ont besoin d’un grand ballon.', {}],
        ['Le retour froid', 'Un retour bien froid améliore le COP.', 'De l’eau froide en entrée améliore le rendement.', {}],
      ],
    },
    {
      id: 'ecsa-temps-attente', t: 'Le temps d’attente de l’eau chaude', m: 'temps attente eau chaude distance volume tuyau bouclage',
      el: {
        b: ['cuve', 160, 260, { n: 0.7, c: 'ecs', s: 0.5 }],
        t: ['tu', [200, 260, 640, 260], { c: 'ecs', v: 1 }],
        r: ['robi', 660, 200, { on: 1 }],
        h: ['horl', 420, 120, { on: 1 }],
      },
      e: [
        ['Le volume', 'L’eau froide du tuyau doit d’abord s’écouler.', 'L’eau froide du tuyau sort d’abord.', {}],
        ['La distance', 'Plus le point est loin, plus l’attente est longue.', 'Plus c’est loin, plus on attend.', {}],
        ['Les solutions', 'Bouclage ou production rapprochée.', 'Une boucle ou un chauffe-eau plus proche.', {}],
      ],
    },
    {
      id: 'ecsa-entartrage-echangeur', t: 'L’entartrage de l’échangeur', m: 'entartrage échangeur ecs puissance détartrage chimique',
      el: {
        x: ['ech', 400, 230, { on: 1 }],
        d: ['part', 400, 230, { on: 1, c: '#ECF0F1' }],
        t: ['thermo', 620, 230, { n: 45 }],
      },
      e: [
        ['Le symptôme', 'L’eau chaude n’atteint plus sa température aux pointes.', 'L’eau chaude manque aux heures de pointe.', {}],
        ['La cause', 'Le tartre réduit l’échange.', 'Le calcaire bloque l’échange.', {}],
        ['Le remède', 'Détartrage chimique ou démontage des plaques.', 'On détartre l’échangeur.', { d: { on: 0 }, t: { n: 58 } }],
      ],
    },
    {
      id: 'ecsa-vidange-ballons', t: 'La vidange des ballons', m: 'vidange ballon purge fond boues entretien collectif',
      el: {
        b: ['cuve', 400, 230, { n: 0.7, c: 'ecs', s: 0.7 }],
        p: ['part', 400, 320, { on: 1, c: '#A04000' }],
        v: ['van', 400, 400, { n: 1 }],
      },
      e: [
        ['Les dépôts', 'Boues et tartre s’accumulent au fond.', 'Des dépôts s’accumulent au fond.', {}],
        ['La chasse', 'Purges régulières par le bas.', 'On purge régulièrement par le bas.', {}],
        ['La vidange', 'Vidange et nettoyage complets périodiquement.', 'On vide et nettoie de temps en temps.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'ecsa-dimensionnement-besoins', t: 'Estimer les besoins d’eau chaude', m: 'besoins eau chaude litres personne jour dimensionnement',
      el: {
        a: ['perso', 200, 260, { n: 0.6 }],
        b: ['perso', 280, 260, { n: 0.6 }],
        x: ['boite', 520, 160, { w: 220, h: 40, t: '≈ 50 L/pers./jour' }],
        c: ['cuve', 520, 320, { n: 0.6, c: 'ecs', s: 0.5 }],
      },
      e: [
        ['Par personne', 'Quelques dizaines de litres par jour à 60 °C.', 'Environ 50 litres par personne par jour.', {}],
        ['Les pointes', 'Le matin et le soir concentrent les puisages.', 'Le matin et le soir, tout le monde puise.', {}],
        ['Les usages', 'Hôtels, sports, restauration : profils spécifiques.', 'Chaque bâtiment a son profil.', {}],
      ],
    },
  ],
};
