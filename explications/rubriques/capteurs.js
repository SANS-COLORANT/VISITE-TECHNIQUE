// Rubrique : capteurs et sondes.
export default {
  id: 'capteurs',
  titre: 'Capteurs et sondes',
  icone: 'meter',
  resume: 'Sondes de température, pression, débit, niveau, présence : principes et pose.',
  fiches: [
    {
      id: 'sonde-applique-immersion', t: 'Sonde en applique ou à immersion', m: 'sonde applique immersion doigt de gant pâte thermique pose',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 1, w: 20 }],
        a: ['sond', 260, 200, { n: 58 }],
        b: ['sond', 540, 230, { n: 60 }],
        la: ['txt', 260, 320, { t: 'Applique', s: 13 }],
        lb: ['txt', 540, 320, { t: 'Immersion', s: 13 }],
      },
      e: [
        ['En applique', 'Plaquée sur le tube : simple, mais sensible à la pose et à l’ambiance.', 'Posée sur le tuyau, elle est simple à installer.', {}],
        ['À immersion', 'Dans un doigt de gant : mesure plus juste et plus rapide.', 'Plongée dans l’eau, elle mesure plus juste.', {}],
        ['La pose', 'Pâte thermique, collier serré, isolant par-dessus.', 'Elle doit être bien serrée et isolée.', {}],
      ],
    },
    {
      id: 'sonde-exterieure-pose', t: 'Où placer la sonde extérieure', m: 'sonde extérieure emplacement nord soleil façade',
      el: {
        m: ['maison', 400, 260, { w: 400, h: 240, n: 0.5 }],
        s: ['sond', 220, 220, { n: 5 }],
        o: ['soleil', 680, 80, { on: 1 }],
        x: ['txt', 220, 150, { t: 'Nord', s: 13 }],
      },
      e: [
        ['À l’abri du soleil', 'Façade nord ou nord-ouest, jamais en plein soleil.', 'Elle se place à l’ombre, au nord.', {}],
        ['Loin des perturbations', 'Ni au-dessus d’une fenêtre, ni près d’une sortie d’air chaud ou d’une ventouse.', 'Loin des fenêtres et des sorties d’air chaud.', {}],
        ['À bonne hauteur', 'Hors d’atteinte et représentative du bâtiment.', 'À une hauteur suffisante.', {}],
      ],
    },
    {
      id: 'sonde-ambiance-pose', t: 'Où placer la sonde d’ambiance', m: 'sonde ambiance thermostat emplacement mur intérieur courant air',
      el: {
        p: ['piece', 400, 240, { w: 560, h: 300, t: 'Séjour' }],
        t: ['thst', 400, 220, { t: '20 °C' }],
        r: ['rad', 200, 320, { n: 1 }],
        f: ['fenetre', 640, 200, { n: 0 }],
      },
      e: [
        ['Pièce de vie', 'Dans la pièce de référence, sur un mur intérieur, à environ 1,5 m.', 'Dans la pièce principale, sur un mur intérieur.', {}],
        ['Loin des sources', 'Pas au-dessus d’un radiateur, pas au soleil, pas dans un courant d’air.', 'Pas près d’un radiateur ou d’une fenêtre.', {}],
        ['Ne pas la cacher', 'Ni derrière un rideau ni dans un meuble.', 'Elle ne doit pas être cachée.', {}],
      ],
    },
    {
      id: 'pressostat-principe', t: 'Le pressostat', m: 'pressostat pression seuil contact réglage différentiel',
      el: {
        p: ['boite', 400, 200, { w: 120, h: 80, t: 'Pressostat' }],
        t: ['tu', [100, 330, 700, 330], { c: 'ch', v: 1 }],
        a: ['tu', [400, 240, 400, 330], { c: 'ch' }],
        m: ['mano', 600, 180, { n: 1.5, mx: 4, t: 'bar' }],
      },
      e: [
        ['Un contact commandé par la pression', 'Une membrane bascule un contact au seuil réglé.', 'Il ferme ou ouvre un contact à une certaine pression.', {}],
        ['Usages', 'Manque d’eau, haute et basse pression frigorifique, air de combustion.', 'Il protège contre le manque d’eau ou les surpressions.', {}],
        ['Le différentiel', 'L’écart entre coupure et réenclenchement évite les battements.', 'Un écart évite qu’il bagote.', { m: { n: 0.5, a: 1 }, p: { a: 1 } }],
      ],
    },
    {
      id: 'capteur-pression-transmetteur', t: 'Le transmetteur de pression', m: 'transmetteur pression capteur analogique 4-20 ma mesure continue',
      el: {
        p: ['mano', 260, 200, { n: 2, mx: 6, t: 'bar' }],
        f: ['fi', [300, 200, 560, 200], { c: 'cmd', v: 1 }],
        a: ['auto', 620, 200, { on: 1, t: '2,0 bar' }],
        t: ['tu', [100, 330, 700, 330], { c: 'ch', v: 1 }],
      },
      e: [
        ['Une mesure continue', 'Il convertit la pression en signal électrique proportionnel.', 'Il mesure la pression en permanence.', {}],
        ['Plus riche qu’un seuil', 'La régulation connaît la valeur exacte et peut alerter avant le seuil.', 'On connaît la valeur exacte et on peut alerter tôt.', {}],
        ['Usages', 'Pompes à vitesse variable, maintien de pression, supervision.', 'Il sert à piloter les pompes et surveiller.', {}],
      ],
    },
    {
      id: 'debitmetre-electromagnetique', t: 'Le débitmètre électromagnétique', m: 'débitmètre électromagnétique champ magnétique conductivité eau',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 1, w: 20 }],
        a: ['aimant', 400, 160, { on: 1 }],
        d: ['debm', 400, 300, { on: 1, t: '4,2 m³/h' }],
      },
      e: [
        ['Un champ magnétique', 'L’eau conductrice traversant un champ magnétique génère une petite tension.', 'L’eau qui passe dans un champ magnétique crée une petite tension.', {}],
        ['Proportionnelle à la vitesse', 'Cette tension est proportionnelle à la vitesse, donc au débit.', 'Elle dépend de la vitesse de l’eau.', {}],
        ['Sans pièce mobile', 'Pas d’usure, pas de perte de charge ; demande une eau conductrice.', 'Il n’a pas de pièce mobile.', {}],
      ],
    },
    {
      id: 'capteur-niveau', t: 'Mesurer un niveau', m: 'capteur niveau flotteur ultrasons électrodes cuve',
      el: {
        c: ['cuve', 300, 270, { n: 0.6, c: 'fi', s: 0.9 }],
        u: ['boite', 300, 110, { w: 80, h: 30, t: 'Capteur' }],
        o: ['onda', 300, 170, { w: 60 }],
        j: ['jauge', 600, 230, { w: 200, n: 0.6, t: '60 %' }],
      },
      e: [
        ['Le flotteur', 'Un flotteur suit le niveau et actionne un contact ou un potentiomètre.', 'Un flotteur suit le niveau.', {}],
        ['Les ultrasons', 'Un capteur mesure le temps d’aller-retour d’une onde sur la surface.', 'Un capteur mesure la distance à la surface.', {}],
        ['Les électrodes', 'Pour les liquides conducteurs, des électrodes détectent la présence d’eau.', 'Des électrodes détectent l’eau.', { c: { n: 0.3 }, j: { n: 0.3, t: '30 %' } }],
      ],
    },
    {
      id: 'thermostat-limiteur-capillaire', t: 'Le thermostat à bulbe', m: 'thermostat bulbe capillaire dilatation fluide contact',
      el: {
        b: ['boite', 400, 140, { w: 120, h: 60, t: 'Thermostat' }],
        c: ['tr', [400, 170, 400, 300, 560, 300], {}],
        s: ['sond', 580, 300, { n: 80 }],
        r: ['rel', 200, 140, { on: 1 }],
      },
      e: [
        ['Un fluide qui se dilate', 'Le fluide du bulbe se dilate et pousse une membrane via le capillaire.', 'Un liquide qui se dilate actionne un contact.', {}],
        ['Le contact bascule', 'Au point de consigne, la membrane fait basculer le contact (ouverture sur hausse de température).', 'À la température réglée, le contact s’ouvre.', { s: { n: 90 }, r: { on: 0 } }],
        ['Fragile', 'Un capillaire plié ou coupé fausse ou supprime la mesure.', 'Le petit tube est fragile.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'capteur-presence-occupation', t: 'Détecter l’occupation', m: 'détecteur présence occupation salle ventilation éclairage chauffage',
      el: {
        p: ['piece', 400, 240, { w: 560, h: 300, t: 'Salle' }],
        d: ['boite', 400, 110, { w: 100, h: 30, t: 'Présence' }],
        q: ['perso', 300, 300, { n: 0.6 }],
        b: ['bouche', 560, 130, { on: 1 }],
      },
      e: [
        ['Savoir si la salle est occupée', 'Infrarouge passif, ultrasons, CO₂ : différents principes.', 'Un capteur sait si quelqu’un est là.', {}],
        ['Adapter', 'Ventilation, éclairage et chauffage réduits quand personne n’est là.', 'On réduit tout quand la salle est vide.', { q: { hid: 1 }, b: { on: 0 } }],
        ['Bien placer', 'Champ de détection couvrant les postes, pas les couloirs.', 'Le capteur doit bien voir la pièce.', {}],
      ],
    },
    {
      id: 'sonde-pt1000-raccordement', t: 'Raccorder une sonde à deux ou trois fils', m: 'pt1000 pt100 deux fils trois fils compensation câble',
      el: {
        s: ['sond', 160, 230, { n: 40 }],
        a: ['fi', [200, 200, 600, 200], { c: 'cmd', v: 1 }],
        b: ['fi', [200, 260, 600, 260], { c: 'cmd', v: 1 }],
        r: ['auto', 660, 230, { on: 1, t: '40,6 °C' }],
      },
      e: [
        ['Le câble ajoute une résistance', 'En deux fils, la résistance du câble s’ajoute à la mesure.', 'Le fil fausse un peu la mesure.', {}],
        ['Compenser', 'Un troisième fil permet de compenser le câble.', 'Un troisième fil corrige l’erreur.', { r: { t: '40,0 °C' } }],
        ['En pratique', 'Pour une PT1000 sur courte distance, l’erreur reste faible.', 'Sur courte distance, l’erreur reste faible.', {}],
      ],
    },
    {
      id: 'sonde-humidite-pose', t: 'La sonde d’humidité', m: 'sonde humidité capacitive dérive étalonnage gaine',
      el: {
        g: ['ga', [100, 230, 700, 230], { c: 'vi', v: 1 }],
        s: ['sond', 400, 180, { n: 55 }],
        h: ['multi', 620, 360, { t: '55 % HR' }],
      },
      e: [
        ['Le principe', 'Un condensateur dont la capacité varie avec l’humidité absorbée.', 'Un capteur dont la valeur change avec l’humidité.', {}],
        ['Il dérive', 'Avec le temps et la pollution, la mesure dérive : vérification régulière.', 'La mesure se décale avec le temps.', {}],
        ['Protéger', 'Pas d’eau liquide, pas de poussières grasses.', 'Il doit être protégé de l’eau et du gras.', {}],
      ],
    },
    {
      id: 'capteur-fuite-eau', t: 'Le détecteur de fuite d’eau', m: 'détecteur fuite eau sol électrovanne coupure dégât',
      el: {
        d: ['boite', 300, 380, { w: 80, h: 24, t: 'Capteur' }],
        g: ['goutte', 300, 330, { on: 1 }],
        v: ['v2', 560, 200, { n: 1 }],
        t: ['tu', [100, 200, 700, 200], { c: 'ef', v: 1 }],
      },
      e: [
        ['Au point bas', 'Un capteur au sol détecte la présence d’eau.', 'Un capteur au sol détecte l’eau.', {}],
        ['Alerter et couper', 'Il déclenche une alarme et peut fermer une électrovanne.', 'Il prévient et peut couper l’eau.', { v: { n: 0 }, t: { v: 0 }, d: { a: 1 } }],
        ['Où', 'Sous chaudière, ballon, lave-linge, en local technique.', 'Sous la chaudière ou le lave-linge.', {}],
      ],
    },
    {
      id: 'capteur-co2-ventilation', t: 'Piloter la ventilation au CO₂', m: 'capteur co2 ventilation modulée débit occupation salle',
      el: {
        c: ['cadran', 220, 200, { n: 0.6, t: '1 100 ppm' }],
        v: ['vent', 480, 200, { on: 1 }],
        g: ['ga', [520, 200, 700, 200], { c: 'neuf', v: 1 }],
        j: ['jauge', 480, 350, { w: 200, n: 0.8, t: 'Débit 80 %' }],
      },
      e: [
        ['Mesurer l’occupation', 'Le CO₂ reflète le nombre d’occupants.', 'Le CO₂ indique combien de personnes sont là.', {}],
        ['Moduler', 'Le débit d’air neuf suit la mesure : plein débit si nécessaire, réduit sinon.', 'La ventilation s’adapte.', { c: { n: 0.3, t: '650 ppm' }, j: { n: 0.3, t: 'Débit 30 %' } }],
        ['Économies', 'Moins d’air à chauffer quand la salle est peu occupée.', 'On chauffe moins d’air inutilement.', {}],
      ],
    },
    {
      id: 'sonde-defaut-diagnostic', t: 'Une sonde affiche n’importe quoi', m: 'sonde défaut valeur aberrante court-circuit coupure câble',
      el: {
        s: ['sond', 200, 230, { n: 0 }],
        a: ['ecran', 420, 140, { t: '-40 °C' }],
        m: ['multi', 620, 300, { t: 'OL' }],
        f: ['fi', [240, 230, 420, 230, 420, 180], { c: 'cmd', v: 0 }],
      },
      e: [
        ['Valeur aberrante', 'Une valeur extrême (très froid ou très chaud) signale une coupure ou un court-circuit.', 'Une valeur impossible signale un problème de sonde.', { a: { a: 1 } }],
        ['Isoler la cause', 'Mesurer la sonde débranchée, puis le câble, puis l’entrée du régulateur.', 'On teste la sonde, puis le câble.', {}],
        ['Réparer', 'Sonde remplacée par le même type, connexion refaite.', 'On remplace la sonde ou on refait le câble.', { a: { a: 0, t: '21 °C' }, m: { t: '10,9 kΩ' }, f: { v: 1 } }],
      ],
    },
    {
      id: 'capteur-anemometre-gaine', t: 'Le contrôleur de débit d’air', m: 'contrôleur débit air pressostat différentiel ventilateur filtre colmaté',
      el: {
        g: ['ga', [100, 230, 700, 230], { c: 'neuf', v: 1 }],
        f: ['filt', 300, 230, { n: 0.3 }],
        p: ['boite', 300, 110, { w: 140, h: 40, t: 'ΔP filtre' }],
        a: ['tr', [260, 130, 260, 200], {}],
        b: ['tr', [340, 130, 340, 200], {}],
      },
      e: [
        ['Mesurer de part et d’autre', 'Un pressostat différentiel compare la pression avant et après le filtre.', 'On compare la pression avant et après le filtre.', {}],
        ['Filtre colmaté', 'L’écart augmente avec l’encrassement : alarme de remplacement.', 'Quand le filtre se bouche, une alarme se déclenche.', { f: { n: 0.9 }, p: { a: 1 } }],
        ['Ventilateur arrêté', 'Même principe pour vérifier que le ventilateur tourne.', 'On vérifie aussi que le ventilateur tourne.', { f: { n: 0.1 }, p: { a: 0 } }],
      ],
    },
    {
      id: 'thermocouple-haute-temperature', t: 'Le thermocouple', m: 'thermocouple haute température fumées four soudure deux métaux',
      el: {
        s: ['sond', 300, 230, { n: 450 }],
        c: ['chem', 300, 260, { h: 260, n: 0.8, on: 1 }],
        m: ['multi', 580, 230, { t: '18 mV' }],
      },
      e: [
        ['Deux métaux soudés', 'La jonction de deux métaux différents produit une tension selon la température.', 'Deux métaux différents produisent une petite tension en chauffant.', {}],
        ['Très hautes températures', 'Il mesure fumées et foyers à plusieurs centaines de degrés.', 'Il mesure de très hautes températures.', {}],
        ['Le bon type', 'Type et câble de compensation adaptés, sinon mesure fausse.', 'Il faut le bon modèle et le bon câble.', {}],
      ],
    },
  ],
};
