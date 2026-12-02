// Rubrique : chaufferie collective.
export default {
  id: 'chaufferieCollective',
  titre: 'Chaufferie collective',
  icone: 'distribution',
  resume: 'Organisation d’une chaufferie d’immeuble : générateurs, collecteurs, maintien de pression.',
  fiches: [
    {
      id: 'chaufferie-schema-general', t: 'Le schéma d’une chaufferie', m: 'schéma chaufferie collective générateurs collecteur départs',
      el: {
        a: ['chaud', 160, 160, { on: 1, k: 'cond', s: 0.5 }],
        b: ['chaud', 160, 320, { on: 1, k: 'cond', s: 0.5 }],
        c: ['coll', 420, 230, { n: 4, c: 'ch', s: 1.3 }],
        t: ['tu', [220, 230, 360, 230], { c: 'ch', v: 1 }],
        d: ['tu', [480, 230, 700, 230], { c: 'ch', v: 1 }],
      },
      e: [
        ['Les générateurs', 'Une ou plusieurs chaudières ou PAC produisent la chaleur.', 'Plusieurs chaudières produisent la chaleur.', {}],
        ['Le collecteur', 'Un collecteur distribue vers les différents circuits.', 'Un collecteur répartit vers les circuits.', {}],
        ['Les départs', 'Chaque circuit a sa pompe, sa vanne et sa régulation.', 'Chaque circuit a sa pompe et sa régulation.', {}],
      ],
    },
    {
      id: 'maintien-pression-automatique', t: 'Le maintien de pression', m: 'maintien pression automatique pompe vase compresseur grand réseau',
      el: {
        p: ['pomp', 220, 300, { on: 0 }],
        v: ['vase', 420, 200, { s: 1.4 }],
        m: ['mano', 620, 160, { n: 2.5, mx: 6, t: 'bar' }],
        t: ['tu', [100, 300, 700, 300], { c: 'ch', v: 1 }],
      },
      e: [
        ['Les grands volumes', 'Dans un grand réseau, la dilatation représente des centaines de litres.', 'Un grand réseau se dilate beaucoup en chauffant.', {}],
        ['Une station', 'Une station automatique (pompes ou compresseur et vase) maintient la pression.', 'Une station automatique garde la pression stable.', { p: { on: 1, v: 1 } }],
        ['Dégazer', 'Beaucoup de stations dégazent l’eau en même temps.', 'Elle retire aussi l’air de l’eau.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'neutralisation-condensats', t: 'Neutraliser les condensats', m: 'neutralisation condensats acide granulats calcaire chaufferie',
      el: {
        c: ['chaud', 220, 200, { on: 1, k: 'cond', s: 0.6 }],
        n: ['boite', 440, 330, { w: 140, h: 70, t: 'Neutraliseur' }],
        t: ['tu', [260, 280, 260, 330, 370, 330], { c: 'va', v: 1 }],
        x: ['cadran', 640, 330, { n: 0.6, t: 'pH 7' }],
      },
      e: [
        ['Des condensats acides', 'Les condensats sont légèrement acides.', 'L’eau rejetée par la chaudière est un peu acide.', {}],
        ['Neutraliser', 'Un bac de granulats calcaires remonte le pH avant rejet.', 'Un bac la rend neutre avant de la rejeter.', {}],
        ['Entretenir', 'Granulats à recharger, pH à contrôler.', 'On recharge le bac régulièrement.', {}],
      ],
    },
    {
      id: 'vanne-isolement-chaudiere', t: 'Isoler une chaudière à l’arrêt', m: 'vanne isolement chaudière arrêt cascade débit inutile',
      el: {
        a: ['chaud', 200, 160, { on: 1, k: 'cond', s: 0.5 }],
        b: ['chaud', 200, 320, { on: 0, k: 'cond', s: 0.5 }],
        v: ['v2', 400, 320, { n: 0, mot: 1 }],
        t: ['tu', [260, 160, 700, 160], { c: 'ch', v: 1 }],
      },
      e: [
        ['Un débit inutile', 'Une chaudière à l’arrêt traversée par l’eau la refroidit et dilue le départ.', 'L’eau ne doit pas traverser une chaudière arrêtée.', {}],
        ['Isoler', 'Une vanne motorisée ferme le générateur à l’arrêt.', 'Une vanne motorisée la ferme.', { $r: [['v', 'Fermée']] }],
        ['Au démarrage', 'La vanne s’ouvre avant l’allumage.', 'Elle s’ouvre avant le démarrage.', { b: { on: 1 }, v: { n: 1 } }],
      ],
    },
    {
      id: 'circuits-secondaires', t: 'Les circuits secondaires', m: 'circuits secondaires façade nord sud radiateurs ecs ventilation',
      el: {
        c: ['coll', 160, 230, { n: 4, c: 'ch' }],
        a: ['tu', [200, 120, 700, 120], { c: 'ch', v: 1 }],
        b: ['tu', [200, 230, 700, 230], { c: 'ch', v: 1 }],
        d: ['tu', [200, 340, 700, 340], { c: 'ch', v: 1 }],
        la: ['txt', 600, 100, { t: 'Façade nord', s: 12 }],
        lb: ['txt', 600, 210, { t: 'Façade sud', s: 12 }],
        ld: ['txt', 600, 320, { t: 'ECS', s: 12 }],
      },
      e: [
        ['Séparer les besoins', 'Chaque usage ou orientation a son circuit.', 'Chaque partie du bâtiment a son circuit.', {}],
        ['Réguler séparément', 'La façade ensoleillée reçoit une eau moins chaude.', 'La façade au soleil reçoit une eau moins chaude.', {}],
        ['Priorités', 'L’ECS peut être prioritaire sur le chauffage.', 'L’eau chaude peut passer en priorité.', {}],
      ],
    },
    {
      id: 'chaufferie-ventilation-reglementaire', t: 'La ventilation de la chaufferie', m: 'ventilation chaufferie amenée air haute basse combustion',
      el: {
        p: ['piece', 400, 240, { w: 560, h: 300, t: 'Chaufferie' }],
        c: ['chaud', 400, 260, { on: 1, k: 'gaz', s: 0.6 }],
        a: ['bouche', 160, 340, { on: 1, k: 'ins' }],
        b: ['bouche', 640, 130, { on: 1 }],
      },
      e: [
        ['Air de combustion', 'Une amenée basse apporte l’air nécessaire aux brûleurs.', 'L’air entre par le bas pour les brûleurs.', {}],
        ['Évacuation haute', 'Une ventilation haute évacue la chaleur et un éventuel gaz.', 'Une sortie en haut évacue la chaleur.', {}],
        ['Jamais obstruées', 'Les grilles restent dégagées en permanence.', 'Les grilles ne doivent jamais être bouchées.', {}],
      ],
    },
    {
      id: 'chaufferie-comptage-calories', t: 'Compter la chaleur produite', m: 'compteur énergie chaufferie production rendement suivi',
      el: {
        c: ['chaud', 180, 230, { on: 1, k: 'gaz', s: 0.6 }],
        g: ['cpt', 180, 380, { t: 'm³ gaz' }],
        e: ['cptE', 500, 160, { t: 'MWh' }],
        t: ['tu', [240, 230, 700, 230], { c: 'ch', v: 1 }],
      },
      e: [
        ['Entrée et sortie', 'Compteur gaz en entrée, compteur d’énergie thermique en sortie.', 'On compte le gaz consommé et la chaleur produite.', {}],
        ['Le rendement réel', 'Le rapport des deux donne le rendement de production.', 'La comparaison donne le rendement réel.', {}],
        ['Suivre', 'Une dérive signale un encrassement ou un réglage dégradé.', 'Une baisse signale un problème.', {}],
      ],
    },
    {
      id: 'chaufferie-cascade-rotation', t: 'Rotation des chaudières', m: 'rotation chaudières cascade heures fonctionnement usure',
      el: {
        a: ['chaud', 200, 230, { on: 1, k: 'cond', s: 0.5 }],
        b: ['chaud', 400, 230, { on: 0, k: 'cond', s: 0.5 }],
        c: ['chaud', 600, 230, { on: 0, k: 'cond', s: 0.5 }],
        h: ['horl', 400, 380, { on: 1 }],
      },
      e: [
        ['Une chaudière pilote', 'La première démarrée tourne le plus.', 'La première chaudière tourne le plus.', {}],
        ['Permuter', 'L’ordre change périodiquement pour équilibrer les heures.', 'L’ordre change régulièrement.', { a: { on: 0 }, b: { on: 1 } }],
        ['Secours', 'Une chaudière en défaut est remplacée automatiquement dans la séquence.', 'Si l’une tombe en panne, une autre la remplace.', {}],
      ],
    },
    {
      id: 'chaufferie-hydraulique-retour-chaud', t: 'Garder des retours froids', m: 'retour froid condensation collectif bouteille mélange',
      el: {
        c: ['chaud', 180, 230, { on: 1, k: 'cond', s: 0.6 }],
        b: ['bout', 400, 230, { on: 1 }],
        t1: ['sond', 300, 330, { n: 55 }],
        th: ['thermo', 620, 120, { n: 55 }],
      },
      e: [
        ['Le piège de la bouteille', 'Un débit primaire supérieur au secondaire renvoie de l’eau chaude vers la chaudière.', 'Un mauvais réglage renvoie de l’eau chaude à la chaudière.', {}],
        ['Plus de condensation', 'Avec un retour chaud, la chaudière ne condense plus.', 'Elle ne condense plus et perd en rendement.', { t1: { a: 1 } }],
        ['Régler les débits', 'Primaire légèrement inférieur au secondaire, pompes à vitesse adaptée.', 'On règle les débits pour garder un retour froid.', { t1: { n: 38, a: 0 } }],
      ],
    },
    {
      id: 'chaufferie-plan-affiche', t: 'Le plan affiché en chaufferie', m: 'plan chaufferie schéma affiché repérage vannes consignes',
      el: {
        x: ['boite', 400, 200, { w: 360, h: 220, t: 'Schéma' }],
        v: ['van', 200, 380, { n: 1 }],
        e: ['txt', 400, 380, { t: 'V12', s: 14 }],
      },
      e: [
        ['Un schéma à jour', 'Le schéma de principe affiché aide tout intervenant.', 'Un schéma affiché aide à comprendre l’installation.', {}],
        ['Repérer', 'Vannes et organes étiquetés avec les mêmes repères que le schéma.', 'Les vannes portent les mêmes numéros que le schéma.', {}],
        ['Consignes', 'Consignes d’urgence et numéros affichés.', 'Les consignes d’urgence sont affichées.', {}],
      ],
    },
    {
      id: 'chaufferie-substitution-pac', t: 'Intégrer une PAC en chaufferie', m: 'pac collective hybride chaufferie existante basse température',
      el: {
        p: ['ue', 160, 160, { on: 1, n: 1 }],
        c: ['chaud', 160, 340, { on: 1, k: 'cond', s: 0.5 }],
        b: ['bal', 420, 230, { k: 'tampon', n: 0.6 }],
        t: ['tu', [480, 230, 700, 230], { c: 'ch', v: 1 }],
      },
      e: [
        ['En base', 'La PAC couvre la majorité des besoins aux températures modérées.', 'La pompe à chaleur couvre la plus grande partie.', {}],
        ['En appoint', 'La chaudière complète par grand froid ou pour l’ECS haute température.', 'La chaudière prend le relais par grand froid.', {}],
        ['Le stockage', 'Un ballon tampon évite les courts cycles de la PAC.', 'Un ballon tampon évite les arrêts trop fréquents.', {}],
      ],
    },
    {
      id: 'chaufferie-ecs-production-collective', t: 'L’ECS d’un immeuble', m: 'production ecs collective ballons échangeur bouclage semi-instantanée',
      el: {
        e: ['ech', 240, 230, { on: 1 }],
        b: ['bal', 440, 230, { k: 'ecs', n: 0.8 }],
        t: ['tu', [500, 180, 700, 180], { c: 'ecs', v: 1 }],
        r: ['tu', [700, 280, 500, 280], { c: 'ecs', v: 0.5 }],
      },
      e: [
        ['Échangeur et stockage', 'Un échangeur chauffe l’eau stockée dans des ballons.', 'Un échangeur chauffe l’eau stockée.', {}],
        ['La boucle', 'Une boucle maintient l’eau chaude près des logements.', 'Une boucle garde l’eau chaude près des logements.', { $r: [['r', 'Retour boucle']] }],
        ['La température', 'Production et retour de boucle assez chauds contre les légionelles.', 'L’eau reste assez chaude contre les bactéries.', {}],
      ],
    },
    {
      id: 'chaufferie-desembouage-collectif', t: 'Désembouer un réseau collectif', m: 'désembouage collectif colonnes nombreux radiateurs logements',
      el: {
        a: ['tu', [200, 100, 200, 380], { c: 'bo', v: 1 }],
        b: ['tu', [400, 100, 400, 380], { c: 'bo', v: 1 }],
        c: ['tu', [600, 100, 600, 380], { c: 'bo', v: 1 }],
        f: ['filt', 400, 410, { n: 0.7 }],
      },
      e: [
        ['Colonne par colonne', 'Chaque colonne est traitée à son tour pour garder un fort débit.', 'On nettoie colonne par colonne.', {}],
        ['Accès aux logements', 'Robinets thermostatiques ouverts dans tous les logements.', 'Il faut ouvrir les robinets dans les logements.', {}],
        ['Protéger ensuite', 'Filtre et traitement d’eau en chaufferie.', 'On installe un filtre ensuite.', { f: { n: 0.2 } }],
      ],
    },
    {
      id: 'chaufferie-colonnes-montantes', t: 'Les colonnes montantes', m: 'colonnes montantes distribution verticale immeuble purge',
      el: {
        m: ['maison', 400, 230, { w: 360, h: 380, n: 0.4 }],
        a: ['tu', [340, 410, 340, 60], { c: 'ch', v: 1 }],
        b: ['tu', [460, 60, 460, 410], { c: 'fr', v: 1 }],
        p: ['purg', 400, 60, { on: 1 }],
      },
      e: [
        ['Distribuer en hauteur', 'Des colonnes montent depuis la chaufferie et desservent chaque étage.', 'Des tuyaux montent à chaque étage.', {}],
        ['Le point haut', 'Purgeurs en tête de colonne.', 'On purge en haut des colonnes.', {}],
        ['Isoler une colonne', 'Vannes en pied de colonne pour intervenir sans tout vidanger.', 'Des vannes permettent d’isoler une colonne.', {}],
      ],
    },
    {
      id: 'chaufferie-individualisation-frais', t: 'Répartir les frais de chauffage', m: 'répartiteur frais chauffage individualisation compteur logement',
      el: {
        r: ['rad', 300, 230, { n: 1 }],
        x: ['boite', 300, 330, { w: 60, h: 30, t: '238' }],
        c: ['cptE', 580, 230, { t: 'Logement' }],
      },
      e: [
        ['Mesurer par logement', 'Compteur d’énergie par logement ou répartiteur par radiateur.', 'On mesure la consommation de chaque logement.', {}],
        ['Responsabiliser', 'Chacun paie une part selon sa consommation.', 'Chacun paie selon sa consommation.', {}],
        ['Une part fixe', 'Une part reste commune : pertes du réseau, parties communes.', 'Une partie reste partagée.', {}],
      ],
    },
    {
      id: 'chaufferie-arret-ete-relance', t: 'Arrêt et relance de saison', m: 'arrêt été relance saison chauffage vérifications',
      el: {
        c: ['chaud', 300, 230, { on: 0, k: 'cond', s: 0.7 }],
        h: ['horl', 560, 140, { on: 1 }],
        x: ['boite', 560, 320, { w: 180, h: 40, t: 'Check-list' }],
      },
      e: [
        ['À l’arrêt', 'Couper le chauffage, maintenir l’ECS, faire tourner les pompes régulièrement.', 'L’été, le chauffage est arrêté mais l’eau chaude continue.', {}],
        ['Avant la relance', 'Contrôler pression, sécurités, régulation et purger.', 'Avant l’hiver, on vérifie tout.', {}],
        ['La relance', 'Remise en chauffe progressive, puis contrôle dans les logements.', 'On redémarre progressivement.', { c: { on: 1 } }],
      ],
    },
  ],
};
