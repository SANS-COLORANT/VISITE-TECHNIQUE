// Rubrique : automatismes, logique de commande et supervision.
export default {
  id: 'automatismes',
  titre: 'Automatismes',
  icone: 'regulation',
  resume: 'Logique de commande, automates, temporisations, alarmes, supervision et télégestion.',
  fiches: [
    {
      id: 'auto-tout-ou-rien', t: 'Commande tout ou rien', m: 'tout ou rien hystérésis thermostat différentiel marche arrêt',
      el: {
        g: ['graph', 400, 180, { w: 460, h: 200, pts: [0.4, 0.6, 0.4, 0.6, 0.4, 0.6], xl: 'temps', yl: 'T' }],
        r: ['rel', 400, 370, { on: 1 }],
        t: ['thst', 640, 370, { t: '20 °C' }],
      },
      e: [
        ['Marche ou arrêt', 'L’organe est soit à pleine puissance, soit arrêté.', 'L’appareil est soit allumé, soit éteint.', {}],
        ['Le différentiel', 'Un écart entre seuil d’enclenchement et de déclenchement évite les battements.', 'Un petit écart évite qu’il s’allume et s’éteigne sans cesse.', { r: { on: 0 } }],
        ['Les oscillations', 'La température oscille autour de la consigne.', 'La température varie un peu autour du réglage.', { r: { on: 1 } }],
      ],
    },
    {
      id: 'auto-automate', t: 'L’automate programmable', m: 'automate programmable entrées sorties programme cycle api',
      el: {
        a: ['auto', 400, 230, { on: 1, t: 'Automate', s: 1.4 }],
        i: ['sond', 160, 160, { n: 20 }],
        j: ['inter', 160, 300, { n: 1 }],
        p: ['pomp', 640, 160, { on: 1, v: 1 }],
        l: ['lamp', 640, 300, { on: 1 }],
      },
      e: [
        ['Les entrées', 'Il lit capteurs, contacts et mesures.', 'Il lit les capteurs.', {}],
        ['Le programme', 'À chaque cycle, il calcule les sorties selon la logique programmée.', 'Il décide selon un programme.', {}],
        ['Les sorties', 'Il commande pompes, vannes, voyants, alarmes.', 'Il commande les appareils.', {}],
      ],
    },
    {
      id: 'auto-temporisation', t: 'Les temporisations', m: 'temporisation retard travail repos anti-court-cycle relais temporisé',
      el: {
        h: ['horl', 220, 230, { on: 1, s: 1.3 }],
        r: ['rel', 420, 230, { on: 0 }],
        c: ['comp', 620, 230, { on: 0 }],
      },
      e: [
        ['Retard à l’enclenchement', 'L’ordre n’est appliqué qu’après un délai.', 'L’appareil démarre après un petit délai.', {}],
        ['Protéger', 'Un compresseur ne redémarre pas avant quelques minutes : protection anti-court-cycle.', 'Cela protège les compresseurs des redémarrages trop rapides.', { r: { on: 1 }, c: { on: 1 } }],
        ['Retard à la coupure', 'La pompe continue quelques minutes après l’arrêt du brûleur pour évacuer la chaleur.', 'La pompe continue un peu après l’arrêt.', {}],
      ],
    },
    {
      id: 'auto-permutation-pompes', t: 'La permutation automatique', m: 'permutation pompes jumelées secours défaut temps de marche',
      el: {
        a: ['pomp', 300, 230, { on: 1, v: 1 }],
        b: ['pomp', 500, 230, { on: 0 }],
        h: ['horl', 400, 100, { on: 1 }],
      },
      e: [
        ['Équilibrer l’usure', 'Les pompes alternent selon un temps de marche.', 'Les deux pompes se relaient.', {}],
        ['Basculer sur défaut', 'Si la pompe en service tombe en défaut, l’autre démarre.', 'Si l’une tombe en panne, l’autre prend le relais.', { a: { on: 0, a: 1 }, b: { on: 1, v: 1 } }],
        ['Alarmer', 'Le défaut est signalé pour intervention.', 'Une alarme prévient du défaut.', {}],
      ],
    },
    {
      id: 'auto-alarmes-niveaux', t: 'Les niveaux d’alarme', m: 'alarme défaut critique information acquittement priorité',
      el: {
        a: ['boite', 200, 230, { w: 140, h: 50, t: 'Information' }],
        b: ['boite', 400, 230, { w: 140, h: 50, t: 'Alerte' }],
        c: ['boite', 600, 230, { w: 140, h: 50, t: 'Critique' }],
      },
      e: [
        ['Hiérarchiser', 'Toutes les alarmes ne demandent pas la même urgence.', 'Toutes les alertes n’ont pas la même urgence.', {}],
        ['Le critique', 'Arrêt de production, risque pour les personnes : astreinte immédiate.', 'Les alertes graves déclenchent une intervention rapide.', { c: { a: 1 } }],
        ['Éviter la saturation', 'Trop d’alarmes mineures font ignorer les vraies.', 'Trop d’alertes inutiles font oublier les importantes.', { c: { a: 0 } }],
      ],
    },
    {
      id: 'auto-teleassistance', t: 'La télégestion', m: 'télégestion télésurveillance alarme sms accès distance',
      el: {
        c: ['chaud', 200, 260, { on: 1, k: 'gaz', s: 0.6 }],
        a: ['auto', 400, 160, { on: 1, t: 'Télégestion' }],
        e: ['ecran', 640, 260, { t: 'Alarme' }],
        f: ['fi', [430, 160, 640, 160, 640, 220], { c: 'bus', v: 1 }],
      },
      e: [
        ['Surveiller à distance', 'Températures, pressions et états remontent vers un poste central.', 'L’installation est surveillée à distance.', {}],
        ['Être prévenu', 'Une alarme est envoyée au technicien d’astreinte.', 'Le technicien est prévenu automatiquement.', { e: { a: 1 } }],
        ['Agir à distance', 'Certains réglages et réarmements se font à distance.', 'Certains réglages se font à distance.', { e: { a: 0 } }],
      ],
    },
    {
      id: 'auto-courbes-historique', t: 'Lire les courbes', m: 'courbes historique tendance supervision analyse panne',
      el: {
        g: ['graph', 400, 200, { w: 520, h: 240, pts: [0.5, 0.52, 0.5, 0.3, 0.2, 0.5, 0.52], pts2: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4], xl: 'temps', yl: 'T' }],
        e: ['ecran', 680, 380, { t: 'Historique' }],
        h: ['horl', 120, 380, { on: 1 }],
      },
      e: [
        ['Voir le passé', 'Les historiques montrent ce qui s’est passé avant la panne.', 'On voit ce qui s’est passé avant le problème.', {}],
        ['Comparer', 'Mesure et consigne superposées montrent les écarts.', 'On compare la valeur réelle et le réglage.', { g: { m: 0.6 } }],
        ['Diagnostiquer', 'Une chute à heure fixe pointe une programmation ; une dérive lente, un encrassement.', 'Les courbes aident à trouver la cause.', {}],
      ],
    },
    {
      id: 'auto-mode-degrade', t: 'Le mode dégradé', m: 'mode dégradé sonde défaut valeur repli sécurité',
      el: {
        s: ['sond', 200, 230, { n: 0 }],
        a: ['auto', 420, 230, { on: 1, t: 'Repli 60 °C' }],
        c: ['chaud', 640, 230, { on: 1, k: 'gaz', s: 0.6 }],
      },
      e: [
        ['Un capteur en panne', 'Sans mesure fiable, la régulation ne peut plus calculer.', 'Si un capteur tombe en panne, la régulation est perdue.', { s: { a: 1 } }],
        ['Une valeur de repli', 'Elle passe sur une valeur fixe sûre pour continuer à chauffer.', 'Elle continue avec un réglage de secours.', {}],
        ['Signaler', 'Le mode dégradé est signalé : il ne doit pas durer.', 'Une alerte signale qu’il faut réparer.', { a: { a: 1 } }],
      ],
    },
    {
      id: 'auto-securite-cablee', t: 'Sécurité câblée et logicielle', m: 'sécurité câblée logicielle chaîne sécurité relais indépendant',
      el: {
        a: ['auto', 260, 140, { on: 1, t: 'Automate' }],
        t: ['thermo', 260, 320, { n: 110 }],
        r: ['rel', 520, 230, { on: 1 }],
        b: ['brul', 680, 230, { on: 1 }],
      },
      e: [
        ['La régulation', 'Le programme régule et protège en fonctionnement normal.', 'Le programme pilote l’installation.', {}],
        ['La sécurité indépendante', 'Les sécurités ultimes coupent directement par câblage, sans dépendre du programme.', 'Les sécurités coupent directement, même si l’électronique plante.', { t: { a: 1 }, r: { on: 0 }, b: { on: 0 } }],
        ['Ne jamais shunter', 'Ponter une sécurité câblée supprime la dernière protection.', 'On ne contourne jamais une sécurité.', {}],
      ],
    },
    {
      id: 'auto-gtb-points', t: 'Les points de la GTB', m: 'gtb points entrées sorties analogiques logiques nommage',
      el: {
        e: ['ecran', 400, 100, { t: 'Points' }],
        a: ['boite', 200, 260, { w: 140, h: 40, t: 'Mesures' }],
        b: ['boite', 400, 260, { w: 140, h: 40, t: 'États' }],
        c: ['boite', 600, 260, { w: 140, h: 40, t: 'Commandes' }],
      },
      e: [
        ['Des points', 'Chaque mesure, état ou commande est un point de la supervision.', 'Chaque information est un point.', {}],
        ['Bien nommer', 'Un nommage clair et homogène évite les erreurs d’exploitation.', 'Des noms clairs évitent les erreurs.', {}],
        ['Bien documenter', 'Liste de points tenue à jour avec les plans.', 'La liste est tenue à jour.', {}],
      ],
    },
    {
      id: 'auto-calendrier-vacances', t: 'Calendrier et vacances', m: 'calendrier vacances jours fériés programmation occupation école',
      el: {
        h: ['horl', 200, 230, { on: 1 }],
        x: ['boite', 450, 230, { w: 240, h: 140, t: 'Calendrier' }],
        th: ['thermo', 680, 230, { n: 14 }],
      },
      e: [
        ['Programmer l’inoccupation', 'Vacances et jours fériés passent en réduit ou hors-gel.', 'Pendant les vacances, on chauffe au minimum.', {}],
        ['Anticiper le retour', 'Relance programmée pour retrouver le confort à la reprise.', 'Le chauffage redémarre avant le retour.', { th: { n: 19 } }],
        ['Gains importants', 'Dans les écoles et bureaux, l’inoccupation représente la majorité des heures.', 'Les économies sont importantes.', {}],
      ],
    },
    {
      id: 'auto-delestage-tarifaire', t: 'Effacement et pilotage tarifaire', m: 'effacement pilotage tarif pointe signal flexibilité',
      el: {
        c: ['cptE', 200, 160, { t: 'Pointe' }],
        a: ['auto', 400, 230, { on: 1, t: 'Pilotage' }],
        u: ['ue', 620, 160, { on: 1, n: 1 }],
        b: ['bal', 620, 330, { k: 'ecs', n: 0.8 }],
      },
      e: [
        ['Un signal de prix', 'Les jours ou heures de pointe sont signalés.', 'Certains jours, l’électricité est plus chère.', {}],
        ['Décaler', 'Les usages flexibles sont décalés : ECS, préchauffage, recharge.', 'On décale ce qui peut attendre.', { u: { n: 0.5 } }],
        ['Sans inconfort', 'L’inertie du bâtiment et du ballon couvre la période.', 'L’inertie évite l’inconfort.', {}],
      ],
    },
    {
      id: 'auto-regulation-cascade', t: 'La régulation en cascade', m: 'régulation cascade maître esclave boucle imbriquée',
      el: {
        a: ['auto', 200, 230, { on: 1, t: 'Maître' }],
        b: ['auto', 420, 230, { on: 1, t: 'Esclave' }],
        v: ['v3', 640, 230, { n: 0.5, mot: 1 }],
        s: ['sond', 420, 360, { n: 45 }],
      },
      e: [
        ['Deux boucles', 'La boucle maître calcule une consigne pour la boucle esclave.', 'Une régulation donne la consigne à une autre.', {}],
        ['Exemple', 'L’ambiance calcule la température de départ ; la boucle de départ pilote la vanne.', 'La pièce décide de la température de l’eau.', {}],
        ['Avantage', 'Les perturbations rapides sont corrigées avant d’atteindre la pièce.', 'Les variations sont corrigées plus vite.', {}],
      ],
    },
    {
      id: 'auto-reglage-pid-pratique', t: 'Régler une boucle en pratique', m: 'réglage pid pratique gain intégrale oscillation lent',
      el: {
        g: ['graph', 400, 200, { w: 480, h: 220, pts: [0.2, 0.9, 0.3, 0.75, 0.45, 0.6, 0.5] }],
        x: ['boite', 680, 380, { w: 160, h: 40, t: 'Trop nerveux' }],
        v: ['v3', 120, 380, { n: 0.5, mot: 1 }],
      },
      e: [
        ['Trop nerveux', 'Oscillations : réduire le gain ou allonger le temps d’intégrale.', 'Si ça oscille, on adoucit le réglage.', {}],
        ['Trop mou', 'Mesure qui traîne loin de la consigne : augmenter le gain.', 'Si c’est trop lent, on le rend plus vif.', { g: { pts: [0.2, 0.3, 0.38, 0.44, 0.48, 0.5, 0.5] }, x: { t: 'Trop mou' } }],
        ['Bien réglé', 'Un léger dépassement puis stabilisation rapide.', 'Bien réglé, la valeur se stabilise vite.', { g: { pts: [0.2, 0.55, 0.52, 0.5, 0.5, 0.5, 0.5] }, x: { t: 'Correct' } }],
      ],
    },
    {
      id: 'auto-comptage-energie-sousmesure', t: 'Les compteurs d’énergie', m: 'sous-comptage compteur énergie thermique électrique usage suivi',
      el: {
        a: ['cptE', 200, 230, { t: 'kWh chauffage' }],
        b: ['cptE', 400, 230, { t: 'kWh ECS' }],
        c: ['cptE', 600, 230, { t: 'kWh élec' }],
        e: ['ecran', 400, 380, { t: 'Tableau de bord' }],
      },
      e: [
        ['Mesurer par usage', 'Des compteurs séparés distinguent chauffage, ECS, ventilation.', 'On mesure chaque usage séparément.', {}],
        ['Remonter', 'Les index remontent automatiquement à la supervision.', 'Les relevés arrivent automatiquement.', {}],
        ['Agir', 'Une dérive sur un usage se repère vite.', 'On repère vite une consommation anormale.', { b: { a: 1 } }],
      ],
    },
    {
      id: 'auto-cybersecurite', t: 'Sécuriser l’accès à distance', m: 'cybersécurité accès distance mot de passe réseau supervision',
      el: {
        e: ['ecran', 200, 230, { t: 'Accès' }],
        a: ['auto', 600, 230, { on: 1, t: 'Automate' }],
        f: ['fi', [240, 230, 560, 230], { c: 'bus', v: 1 }],
        x: ['boite', 400, 340, { w: 200, h: 40, t: 'Accès protégé' }],
      },
      e: [
        ['Un point d’entrée', 'Un automate connecté à internet sans protection est une porte ouverte.', 'Un appareil connecté doit être protégé.', {}],
        ['Les règles de base', 'Mots de passe changés, accès par réseau privé, mises à jour.', 'Mots de passe changés et accès sécurisé.', { x: { a: 1 } }],
        ['Tracer', 'Comptes nominatifs et journal des connexions.', 'Chaque accès est enregistré.', {}],
      ],
    },
  ],
};
