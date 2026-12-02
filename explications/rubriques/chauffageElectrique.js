// Rubrique : chauffage électrique.
export default {
  id: 'chauffageElectrique',
  titre: 'Chauffage électrique',
  icone: 'bolt',
  resume: 'Effet Joule, accumulation, plancher rayonnant, chaudière électrique, pilotage.',
  fiches: [
    {
      id: 'effet-joule', t: 'L’effet Joule', m: 'effet joule résistance chaleur courant puissance',
      el: {
        r: ['boite', 400, 230, { w: 200, h: 40, t: 'Résistance' }],
        f: ['fi', [100, 230, 300, 230], { c: 'L', v: 1 }],
        g: ['fi', [500, 230, 700, 230], { c: 'N', v: 1 }],
        th: ['thermo', 400, 360, { n: 90 }],
      },
      e: [
        ['Un courant qui chauffe', 'Un courant dans une résistance produit de la chaleur.', 'Le courant chauffe la résistance.', {}],
        ['Rendement simple', 'Toute l’électricité devient chaleur dans la pièce.', 'Toute l’électricité devient chaleur.', {}],
        ['La comparaison', 'Une PAC produit plusieurs kWh de chaleur pour un kWh électrique.', 'Une pompe à chaleur fait bien mieux avec la même électricité.', {}],
      ],
    },
    {
      id: 'radiateur-accumulation', t: 'Le radiateur à accumulation', m: 'accumulation radiateur briques nuit heures creuses restitution',
      el: {
        r: ['chaud', 300, 230, { on: 1, k: 'elec', s: 0.9 }],
        h: ['horl', 580, 130, { on: 1 }],
        j: ['jauge', 580, 320, { w: 200, n: 0.9, t: 'Charge' }],
      },
      e: [
        ['Charger la nuit', 'Des briques réfractaires stockent la chaleur en heures creuses.', 'Il stocke la chaleur la nuit.', {}],
        ['Restituer le jour', 'La chaleur est restituée pendant la journée, parfois par ventilation.', 'Il la rend dans la journée.', { j: { n: 0.4 } }],
        ['Anticiper', 'La charge se règle selon la météo du lendemain.', 'On règle la charge selon le temps prévu.', {}],
      ],
    },
    {
      id: 'plancher-rayonnant-electrique', t: 'Le plancher rayonnant électrique', m: 'plancher rayonnant électrique câble chauffant dalle',
      el: {
        p: ['pl', 400, 300, { w: 560, n: 0.6 }],
        f: ['fi', [140, 300, 660, 300], { c: 'L', v: 1 }],
        t: ['thst', 640, 140, { t: '20 °C' }],
      },
      e: [
        ['Des câbles dans la dalle', 'Des câbles chauffants noyés dans la chape chauffent le sol.', 'Des câbles chauffent le sol.', {}],
        ['Le confort', 'Chaleur douce et homogène, rien de visible.', 'Une chaleur douce, sans radiateur visible.', {}],
        ['La réparation', 'Un câble endommagé se localise par mesure avant d’ouvrir la dalle.', 'Une panne se localise avant de casser le sol.', {}],
      ],
    },
    {
      id: 'chaudiere-electrique', t: 'La chaudière électrique', m: 'chaudière électrique résistances étages puissance abonnement',
      el: {
        c: ['chaud', 260, 230, { on: 1, k: 'elec', s: 0.8 }],
        t: ['tu', [330, 230, 600, 230], { c: 'ch', v: 1 }],
        r: ['rad', 660, 230, { n: 1 }],
        j: ['jauge', 260, 380, { w: 200, n: 0.5, t: '2 étages / 3' }],
      },
      e: [
        ['Des résistances dans l’eau', 'Elle chauffe l’eau du circuit avec des résistances.', 'Elle chauffe l’eau avec des résistances.', {}],
        ['Par étages', 'Les résistances s’enclenchent par étages selon le besoin.', 'Elle s’allume par paliers selon le besoin.', {}],
        ['L’abonnement', 'Sa puissance pèse sur l’abonnement : délestage souvent nécessaire.', 'Elle demande un abonnement assez puissant.', { j: { n: 1, a: 1 } }],
      ],
    },
    {
      id: 'thermostat-electronique', t: 'Le thermostat électronique', m: 'thermostat électronique précision 0,1 mécanique bilame',
      el: {
        a: ['thst', 260, 230, { t: '±1 °C' }],
        b: ['thst', 540, 230, { t: '±0,2 °C' }],
        la: ['txt', 260, 330, { t: 'Mécanique', s: 13 }],
        lb: ['txt', 540, 330, { t: 'Électronique', s: 13 }],
      },
      e: [
        ['Mécanique', 'Bilame : écarts de plus d’un degré autour de la consigne.', 'Un thermostat mécanique est peu précis.', {}],
        ['Électronique', 'Mesure précise, température plus stable.', 'Un thermostat électronique est bien plus précis.', { b: { a: 1 } }],
        ['Les économies', 'Pas de surchauffe inutile, programmation possible.', 'Il évite de surchauffer.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'detection-fenetre-ouverte', t: 'La détection de fenêtre ouverte', m: 'détection fenêtre ouverte chute température coupure radiateur',
      el: {
        r: ['chaud', 260, 280, { on: 1, k: 'elec', s: 0.6 }],
        f: ['fenetre', 520, 200, { n: 1 }],
        g: ['graph', 520, 360, { w: 200, h: 100, pts: [0.7, 0.7, 0.3, 0.3] }],
      },
      e: [
        ['Une chute brutale', 'Le radiateur détecte une baisse rapide de température.', 'Le radiateur sent que la pièce refroidit vite.', {}],
        ['Il se coupe', 'Il passe en hors-gel pendant l’aération.', 'Il se coupe pendant l’aération.', { r: { on: 0 } }],
        ['Il repart', 'À la fermeture, il reprend la consigne.', 'Il repart quand on ferme.', { f: { n: 0 }, r: { on: 1 } }],
      ],
    },
    {
      id: 'radiateur-connecte', t: 'Le radiateur connecté', m: 'radiateur connecté application présence programmation distance',
      el: {
        r: ['chaud', 260, 230, { on: 1, k: 'elec', s: 0.7 }],
        e: ['ecran', 560, 160, { t: 'Appli' }],
        o: ['onda', 400, 200, { w: 80 }],
      },
      e: [
        ['Piloter à distance', 'Programmation et consigne depuis une application.', 'On le règle depuis son téléphone.', {}],
        ['Détection de présence', 'Certains modèles baissent la consigne en l’absence de mouvement.', 'Il baisse quand personne n’est là.', {}],
        ['Suivi', 'Consommation affichée par appareil.', 'On voit ce qu’il consomme.', {}],
      ],
    },
    {
      id: 'cable-chauffant-hors-gel', t: 'Le câble chauffant hors-gel', m: 'câble chauffant hors gel tuyauterie autorégulant thermostat',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ef', v: 0 }],
        f: ['fi', [100, 250, 700, 250], { c: 'L', v: 1 }],
        th: ['thermo', 400, 120, { n: -5 }],
      },
      e: [
        ['Protéger du gel', 'Un câble le long d’un tuyau exposé l’empêche de geler.', 'Un câble chauffe le tuyau pour qu’il ne gèle pas.', {}],
        ['Autorégulant', 'Il chauffe davantage là où il fait froid.', 'Il chauffe plus là où il fait froid.', {}],
        ['Avec isolant', 'Toujours recouvert d’un calorifuge, et piloté par thermostat.', 'On l’entoure d’un isolant.', {}],
      ],
    },
    {
      id: 'pac-vs-joule-comparaison', t: 'Remplacer des convecteurs par une PAC', m: 'remplacement convecteurs pac air air économie',
      el: {
        a: ['chaud', 200, 230, { on: 1, k: 'elec', s: 0.6 }],
        b: ['ui', 560, 160, { on: 1, c: 'ch' }],
        c: ['ue', 560, 330, { on: 1, n: 1 }],
        f: ['fleche', 280, 230, { dx: 160, dy: 0, c: '#2E8B57', on: 1 }],
      },
      e: [
        ['Le gain', 'Une PAC air-air chauffe avec bien moins d’électricité.', 'Une pompe à chaleur consomme bien moins.', {}],
        ['Le bonus', 'Elle peut rafraîchir en été.', 'Elle peut aussi rafraîchir l’été.', {}],
        ['Les limites', 'Pas d’ECS, diffusion par soufflage, unité extérieure.', 'Elle ne fait pas l’eau chaude et souffle de l’air.', {}],
      ],
    },
    {
      id: 'heures-creuses-chauffage', t: 'Chauffage et heures creuses', m: 'heures creuses chauffage électrique inertie tarification',
      el: {
        h: ['horl', 220, 230, { on: 1 }],
        c: ['cptE', 420, 230, { t: 'HC' }],
        r: ['chaud', 620, 230, { on: 1, k: 'elec', s: 0.6 }],
      },
      e: [
        ['Un prix plus bas', 'Les heures creuses offrent un prix du kWh plus bas.', 'L’électricité coûte moins cher la nuit.', {}],
        ['Avec de l’inertie', 'Les appareils à inertie ou accumulation stockent pendant ces heures.', 'Les radiateurs qui stockent en profitent.', {}],
        ['Sans inertie', 'Un convecteur simple ne peut pas décaler sa consommation.', 'Un convecteur simple ne peut pas en profiter.', {}],
      ],
    },
    {
      id: 'radiateur-electrique-panne', t: 'Un radiateur électrique ne chauffe plus', m: 'panne radiateur électrique fusible thermostat résistance fil pilote',
      el: {
        r: ['chaud', 300, 230, { on: 0, k: 'elec', s: 0.8 }],
        m: ['multi', 560, 160, { t: '230 V' }],
        f: ['fi', [560, 200, 560, 300, 380, 300], { c: 'cmd', v: 1 }],
      },
      e: [
        ['L’alimentation', 'Disjoncteur, boîte de raccordement, tension présente ?', 'On vérifie d’abord le courant.', {}],
        ['Le fil pilote', 'Un ordre d’arrêt ou hors-gel peut venir du programmateur.', 'Il reçoit peut-être un ordre d’arrêt.', { f: { a: 1 } }],
        ['L’appareil', 'Thermostat ou résistance en défaut : mesure de continuité.', 'Sinon, c’est le radiateur lui-même.', { f: { a: 0 }, r: { a: 1 } }],
      ],
    },
    {
      id: 'soufflant-salle-bains', t: 'Le soufflant de salle de bains', m: 'soufflant salle de bains appoint rapide minuterie',
      el: {
        s: ['vent', 400, 160, { on: 1 }],
        a: ['fleche', 400, 200, { dx: 0, dy: 100, c: '#F26426', on: 1 }],
        h: ['horl', 620, 160, { on: 1 }],
        p: ['perso', 400, 360, { n: 0.5 }],
      },
      e: [
        ['Chauffer vite', 'Une résistance et un ventilateur chauffent rapidement une petite pièce.', 'Il chauffe très vite.', {}],
        ['Pour l’appoint', 'Usage ponctuel, avec minuterie.', 'Il sert ponctuellement.', {}],
        ['La pose', 'Hors volumes proches de la douche, appareil adapté.', 'Il doit être placé loin de la douche.', {}],
      ],
    },
    {
      id: 'chauffe-eau-electrique-resistance-steatite', t: 'Résistance blindée ou stéatite', m: 'résistance blindée stéatite chauffe-eau calcaire changement',
      el: {
        b: ['bal', 400, 230, { k: 'ecs', n: 0.7, s: 1.3 }],
        a: ['boite', 300, 330, { w: 120, h: 24, t: 'Blindée' }],
        s: ['boite', 500, 330, { w: 120, h: 24, t: 'Stéatite' }],
      },
      e: [
        ['Blindée', 'Plongée dans l’eau : chauffe directement, mais s’entartre.', 'Elle est dans l’eau et s’entartre.', { a: { a: 1 } }],
        ['Stéatite', 'Dans un fourreau : pas de contact avec l’eau, moins de calcaire.', 'Elle est protégée dans un fourreau.', { a: { a: 0 }, s: { a: 1 } }],
        ['Le remplacement', 'La stéatite se change sans vidanger le ballon.', 'Elle se change sans vider le ballon.', { s: { a: 0 } }],
      ],
    },
    {
      id: 'puissance-chauffage-piece', t: 'Quelle puissance pour une pièce', m: 'puissance radiateur électrique pièce w/m2 isolation',
      el: {
        p: ['piece', 300, 240, { w: 360, h: 260, t: '15 m²' }],
        r: ['chaud', 300, 280, { on: 1, k: 'elec', s: 0.5 }],
        j: ['jauge', 620, 240, { w: 200, n: 0.5, t: '1 000 W' }],
      },
      e: [
        ['Selon l’isolation', 'La puissance dépend des pertes de la pièce, donc de son isolation.', 'La puissance dépend de l’isolation.', {}],
        ['Ordre de grandeur', 'Une pièce bien isolée demande beaucoup moins de W/m² qu’une pièce ancienne.', 'Une pièce bien isolée demande moins.', {}],
        ['Calculer', 'Un calcul de déperditions évite le sur- ou sous-dimensionnement.', 'Un calcul évite les erreurs.', {}],
      ],
    },
    {
      id: 'radiateur-inertie-fluide', t: 'L’inertie fluide ou sèche', m: 'inertie fluide sèche radiateur électrique confort',
      el: {
        a: ['chaud', 260, 230, { on: 1, k: 'elec', s: 0.7 }],
        b: ['chaud', 540, 230, { on: 1, k: 'elec', s: 0.7 }],
        g: ['goutte', 260, 340, { on: 1 }],
        x: ['boite', 540, 340, { w: 100, h: 30, t: 'Pierre' }],
      },
      e: [
        ['Fluide', 'Un liquide caloporteur dans le corps du radiateur lisse la chaleur.', 'Un liquide à l’intérieur garde la chaleur.', {}],
        ['Sèche', 'Un bloc de fonte, pierre ou céramique stocke la chaleur.', 'Une pierre ou de la fonte garde la chaleur.', {}],
        ['Même énergie', 'L’inertie améliore le confort, pas le rendement.', 'Elle améliore le confort, pas la consommation.', {}],
      ],
    },
    {
      id: 'electricite-tarifs-pointe', t: 'Les jours de pointe', m: 'jours pointe tarif rouge effacement chauffage électrique',
      el: {
        c: ['cptE', 220, 230, { t: 'Pointe' }],
        r: ['chaud', 460, 230, { on: 1, k: 'elec', s: 0.6 }],
        e: ['ecran', 660, 140, { t: 'Jour rouge' }],
      },
      e: [
        ['Un prix très élevé', 'Certaines offres ont des jours ou heures très chers.', 'Certains jours, l’électricité est très chère.', {}],
        ['S’effacer', 'Réduire le chauffage ces jours-là, programmé à l’avance.', 'On réduit le chauffage ces jours-là.', { r: { on: 0 } }],
        ['Préchauffer', 'Chauffer un peu avant la période grâce à l’inertie.', 'On chauffe un peu avant.', {}],
      ],
    },
  ],
};
