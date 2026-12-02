// Rubrique : ventilation des bâtiments tertiaires.
export default {
  id: 'ventilationTertiaire',
  titre: 'Ventilation tertiaire',
  icone: 'vmc',
  resume: 'Débits par occupant, CO2, VAV, désenfumage, équilibrage et réglementation.',
  fiches: [
    {
      id: 'vtert-debit-occupant', t: 'Le débit par occupant', m: 'débit air neuf occupant bureau salle réunion m3/h personne',
      el: {
        a: ['perso', 200, 260, { n: 0.6 }],
        b: ['perso', 300, 260, { n: 0.6 }],
        c: ['perso', 400, 260, { n: 0.6 }],
        x: ['boite', 620, 230, { w: 180, h: 50, t: '25 m³/h/pers.' }],
      },
      e: [
        ['La base', 'Le débit d’air neuf se calcule par occupant.', 'L’air neuf dépend du nombre de personnes.', {}],
        ['Selon l’usage', 'Bureaux, salles de réunion, classes ont des valeurs différentes.', 'Chaque usage a sa valeur.', {}],
        ['L’effectif', 'Une salle pleine demande bien plus d’air.', 'Une salle pleine demande plus d’air.', {}],
      ],
    },
    {
      id: 'vtert-co2-pilotage', t: 'Piloter par le CO2', m: 'sonde co2 pilotage débit ventilation occupation réelle',
      el: {
        s: ['sond', 200, 230, { n: 1200 }],
        v: ['vent', 420, 230, { on: 1 }],
        g: ['graph', 620, 230, { w: 200, h: 120, pts: [0.3, 0.8, 0.5, 0.3] }],
      },
      e: [
        ['L’indicateur', 'Le CO2 monte avec le nombre d’occupants.', 'Le CO2 monte quand il y a du monde.', {}],
        ['Le pilotage', 'Le débit augmente quand le CO2 dépasse un seuil.', 'La ventilation accélère si le CO2 monte.', {}],
        ['L’économie', 'Salle vide : débit réduit.', 'Salle vide : on ventile moins.', { v: { on: 0 } }],
      ],
    },
    {
      id: 'vtert-volume-variable', t: 'Le débit variable par zone', m: 'vav volume air variable boîte registre zone pression',
      el: {
        c: ['caiss', 160, 230, { on: 1 }],
        g: ['ga', [200, 230, 700, 230], { c: 'so', v: 1 }],
        a: ['reg', 380, 230, { n: 0.3 }],
        b: ['reg', 560, 230, { n: 0.8 }],
      },
      e: [
        ['Par zone', 'Chaque zone règle son débit avec un registre motorisé.', 'Chaque zone règle son air.', {}],
        ['La pression', 'Le ventilateur maintient une pression constante dans la gaine.', 'Le ventilateur garde une pression stable.', {}],
        ['Le gain', 'Le ventilateur ralentit quand les zones demandent peu.', 'Le ventilateur ralentit quand peu d’air est demandé.', {}],
      ],
    },
    {
      id: 'vtert-desenfumage', t: 'Le désenfumage', m: 'désenfumage fumées évacuation incendie volets ouvrants',
      el: {
        p: ['piece', 400, 260, { w: 460, h: 260, t: '' }],
        f: ['part', 400, 180, { on: 1, c: '#5D6D7E' }],
        o: ['fleche', 400, 140, { dx: 0, dy: -80, c: '#5D6D7E', on: 1 }],
        a: ['fleche', 200, 360, { dx: 80, dy: 0, c: '#3498DB', on: 1 }],
      },
      e: [
        ['Le but', 'Évacuer les fumées pour garder les chemins d’évacuation praticables.', 'On évacue la fumée pour pouvoir sortir.', {}],
        ['L’extraction', 'Fumées extraites en partie haute.', 'La fumée sort par le haut.', {}],
        ['L’amenée d’air', 'De l’air frais entre en partie basse.', 'De l’air frais entre par le bas.', {}],
      ],
    },
    {
      id: 'vtert-clapet-coupe-feu', t: 'Le clapet coupe-feu', m: 'clapet coupe-feu fusible traversée paroi incendie test',
      el: {
        m: ['mur', 400, 230, { w: 40, h: 300, k: 'beton' }],
        g: ['ga', [120, 230, 680, 230], { c: 'so', v: 1 }],
        c: ['reg', 400, 230, { n: 1 }],
      },
      e: [
        ['La traversée', 'Placé où la gaine traverse une paroi coupe-feu.', 'Il est placé dans les murs coupe-feu.', {}],
        ['La fermeture', 'Un fusible ou une commande le ferme en cas d’incendie.', 'Il se ferme en cas de feu.', { c: { n: 0 } }],
        ['Le test', 'Essai périodique de fermeture et réarmement.', 'On le teste régulièrement.', {}],
      ],
    },
    {
      id: 'vtert-reprise-plenum', t: 'La reprise par plénum', m: 'reprise plénum faux plafond retour air grilles',
      el: {
        p: ['pl', 400, 120, { w: 480, n: 0.1 }],
        a: ['bouche', 260, 150, { on: 1 }],
        r: ['ga', [400, 90, 700, 90], { c: 'ex', v: 1 }],
        f: ['fleche', 260, 200, { dx: 0, dy: -40, c: '#7F8C8D', on: 1 }],
      },
      e: [
        ['Le principe', 'L’air repris passe par le faux plafond avant de rejoindre la gaine.', 'L’air revient par le faux plafond.', {}],
        ['L’avantage', 'Moins de gaines à poser.', 'Moins de gaines.', {}],
        ['La propreté', 'Le plénum doit rester propre et étanche.', 'Le faux plafond doit rester propre.', {}],
      ],
    },
    {
      id: 'vtert-programmation-horaire', t: 'Arrêter la ventilation la nuit', m: 'programmation horaire ventilation bureaux nuit week-end relance',
      el: {
        h: ['horl', 200, 230, { on: 1 }],
        c: ['caiss', 420, 230, { on: 1 }],
        g: ['graph', 620, 230, { w: 200, h: 120, pts: [0.1, 0.8, 0.8, 0.1] }],
      },
      e: [
        ['Le constat', 'Une ventilation qui tourne la nuit coûte sans servir.', 'Ventiler un bureau vide coûte cher.', {}],
        ['Programmer', 'Marche aux heures d’occupation.', 'On programme les heures d’ouverture.', {}],
        ['La relance', 'Démarrage avant l’arrivée pour renouveler l’air.', 'On démarre un peu avant l’arrivée.', { c: { on: 0 } }],
      ],
    },
    {
      id: 'vtert-mesure-debit-bouches', t: 'Mesurer les débits aux bouches', m: 'mesure débit bouche cône balomètre anémomètre réception',
      el: {
        b: ['bouche', 400, 120, { on: 1 }],
        c: ['boite', 400, 230, { w: 160, h: 120, t: 'Cône' }],
        m: ['multi', 620, 230, { t: '120 m³/h' }],
      },
      e: [
        ['L’outil', 'Un cône de mesure posé sur la bouche.', 'Un cône se pose sur la grille.', {}],
        ['Comparer', 'Débit mesuré comparé au débit prévu.', 'On compare avec le débit prévu.', {}],
        ['Ajuster', 'Régler les registres jusqu’aux bonnes valeurs.', 'On règle jusqu’à la bonne valeur.', {}],
      ],
    },
    {
      id: 'vtert-ecole-classe', t: 'Ventiler une salle de classe', m: 'salle classe école co2 aération confinement',
      el: {
        p: ['piece', 360, 250, { w: 420, h: 260, t: 'Classe' }],
        s: ['sond', 640, 160, { n: 1500 }],
        f: ['fenetre', 640, 300, { w: 60 }],
      },
      e: [
        ['Beaucoup d’élèves', 'Le CO2 monte vite dans une classe pleine.', 'L’air se charge vite dans une classe.', {}],
        ['Les effets', 'Fatigue, baisse d’attention.', 'Les élèves fatiguent.', {}],
        ['Les solutions', 'Ventilation mécanique ou aération régulière guidée par un capteur.', 'On aère régulièrement, guidé par un capteur.', { s: { n: 800 } }],
      ],
    },
    {
      id: 'vtert-parking', t: 'La ventilation d’un parking', m: 'ventilation parking monoxyde carbone détection co extraction',
      el: {
        p: ['piece', 400, 260, { w: 480, h: 220, t: 'Parking' }],
        d: ['detect', 260, 200, { k: 'co', on: 1 }],
        v: ['vent', 600, 200, { on: 1 }],
      },
      e: [
        ['Le danger', 'Les gaz d’échappement contiennent du monoxyde de carbone.', 'Les voitures produisent un gaz toxique.', {}],
        ['La détection', 'Des détecteurs pilotent l’extraction.', 'Des détecteurs déclenchent la ventilation.', {}],
        ['Le désenfumage', 'Le même réseau sert souvent en cas d’incendie.', 'Il sert aussi en cas d’incendie.', {}],
      ],
    },
    {
      id: 'vtert-sanitaires-collectifs', t: 'Les sanitaires collectifs', m: 'sanitaires collectifs extraction dépression odeurs débit',
      el: {
        p: ['piece', 400, 260, { w: 380, h: 220, t: 'Sanitaires' }],
        b: ['bouche', 400, 160, { on: 1 }],
        f: ['fleche', 220, 300, { dx: 80, dy: 0, c: '#3498DB', on: 1 }],
      },
      e: [
        ['En dépression', 'On extrait plus d’air qu’on en souffle.', 'On aspire plus qu’on ne souffle.', {}],
        ['L’effet', 'Les odeurs ne se répandent pas dans les couloirs.', 'Les odeurs restent dans les toilettes.', {}],
        ['Le débit', 'Débit fixé par appareil sanitaire.', 'Le débit dépend du nombre de toilettes.', {}],
      ],
    },
    {
      id: 'vtert-free-cooling-air', t: 'Rafraîchir avec l’air extérieur', m: 'free cooling surventilation air extérieur frais tertiaire',
      el: {
        c: ['caiss', 400, 230, { on: 1 }],
        a: ['fleche', 160, 230, { dx: 160, dy: 0, c: '#3498DB', on: 1 }],
        t: ['thermo', 160, 120, { n: 14 }],
        i: ['thermo', 640, 120, { n: 24 }],
      },
      e: [
        ['L’air frais dehors', 'Quand il fait plus frais dehors, on augmente l’air neuf.', 'Quand il fait frais dehors, on fait entrer l’air.', {}],
        ['Sans compresseur', 'Le rafraîchissement ne coûte que la ventilation.', 'On rafraîchit sans clim.', {}],
        ['La nuit', 'Surventiler la nuit refroidit le bâtiment pour le lendemain.', 'La nuit, on refroidit le bâtiment.', {}],
      ],
    },
    {
      id: 'vtert-reglementation-carnet', t: 'Le carnet de la ventilation', m: 'carnet entretien ventilation contrôle périodique filtres registre',
      el: {
        x: ['boite', 260, 230, { w: 180, h: 220, t: 'Carnet' }],
        f: ['filt', 520, 160, { n: 0.5 }],
        h: ['horl', 520, 320, { on: 1 }],
      },
      e: [
        ['Tracer', 'Date, intervenant, mesures et pièces changées sont consignés.', 'Chaque intervention est notée.', {}],
        ['Les contrôles', 'Débits, filtres, état des réseaux vérifiés périodiquement.', 'On contrôle régulièrement.', {}],
        ['L’intérêt', 'Le carnet prouve l’entretien en cas de contrôle.', 'Il prouve l’entretien.', {}],
      ],
    },
    {
      id: 'vtert-pression-salle-propre', t: 'Les salles en surpression', m: 'surpression dépression salle propre laboratoire hôpital cascade',
      el: {
        a: ['piece', 260, 230, { w: 220, h: 200, t: '+' }],
        b: ['piece', 520, 230, { w: 220, h: 200, t: '-' }],
        f: ['fleche', 340, 230, { dx: 80, dy: 0, c: '#3498DB', on: 1 }],
      },
      e: [
        ['Surpression', 'L’air sort de la pièce : rien n’y entre par les fuites.', 'L’air sort : la saleté n’entre pas.', {}],
        ['Dépression', 'L’air entre : rien ne sort de la pièce contaminée.', 'L’air entre : rien ne s’échappe.', {}],
        ['La cascade', 'Des pressions étagées guident l’air du propre vers le sale.', 'L’air va du propre vers le sale.', {}],
      ],
    },
    {
      id: 'vtert-encrassement-reseau', t: 'L’encrassement des réseaux', m: 'encrassement gaines poussière nettoyage inspection caméra',
      el: {
        g: ['ga', [120, 230, 680, 230], { c: 'so', v: 1 }],
        p: ['part', 400, 230, { on: 1, c: '#7F8C8D' }],
        c: ['ecran', 600, 100, { t: 'Caméra' }],
      },
      e: [
        ['Le dépôt', 'Les poussières s’accumulent avec le temps.', 'La poussière s’accumule dans les gaines.', {}],
        ['L’inspection', 'Une caméra permet de juger l’état.', 'Une caméra montre l’intérieur.', {}],
        ['Le nettoyage', 'Brossage et aspiration si nécessaire.', 'On nettoie si besoin.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'vtert-bruit-reseaux', t: 'Le bruit des réseaux d’air', m: 'bruit réseau air vitesse silencieux sifflement bouche',
      el: {
        g: ['ga', [120, 230, 680, 230], { c: 'so', v: 1 }],
        s: ['boite', 400, 230, { w: 140, h: 70, t: 'Silencieux' }],
        o: ['onda', 620, 140, { on: 1 }],
      },
      e: [
        ['Les causes', 'Vitesse trop élevée, registres trop fermés.', 'L’air va trop vite.', {}],
        ['Le silencieux', 'Il absorbe le bruit du ventilateur.', 'Un silencieux absorbe le bruit.', {}],
        ['Aux bouches', 'Choisir des bouches adaptées au débit.', 'Des grilles bien choisies évitent le sifflement.', { o: { on: 0 } }],
      ],
    },
  ],
};
