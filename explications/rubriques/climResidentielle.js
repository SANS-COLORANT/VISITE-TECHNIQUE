// Rubrique : climatisation résidentielle.
export default {
  id: 'climResidentielle',
  titre: 'Climatisation résidentielle',
  icone: 'fan',
  resume: 'Mono et multi-split, gainable, consoles, réglages, condensats et usages.',
  fiches: [
    {
      id: 'clim-multisplit', t: 'Le multi-split', m: 'multi split plusieurs unités intérieures une extérieure',
      el: {
        u: ['ue', 160, 260, { on: 1 }],
        a: ['ui', 560, 120, { on: 1 }],
        b: ['ui', 560, 260, { on: 1 }],
        c: ['ui', 560, 400, { on: 1 }],
        l: ['fl', [220, 260, 500, 260], { c: 'bpg', v: 1 }],
      },
      e: [
        ['Un pour plusieurs', 'Une unité extérieure alimente plusieurs unités intérieures.', 'Un seul appareil dehors pour plusieurs pièces.', {}],
        ['L’avantage', 'Une seule unité en façade.', 'Moins d’appareils sur la façade.', {}],
        ['La limite', 'Une panne extérieure arrête toutes les pièces.', 'Une panne dehors arrête toutes les pièces.', { u: { on: 0 } }],
      ],
    },
    {
      id: 'clim-gainable', t: 'La climatisation gainable', m: 'gainable faux plafond gaines bouches discret',
      el: {
        g: ['boite', 260, 120, { w: 200, h: 60, t: 'Gainable' }],
        a: ['ga', [360, 120, 700, 120], { c: 'so', v: 1 }],
        b: ['bouche', 500, 200, { on: 1 }],
        c: ['bouche', 660, 200, { on: 1 }],
      },
      e: [
        ['Caché', 'L’unité est dans les combles ou un faux plafond.', 'L’appareil est caché au plafond.', {}],
        ['Les gaines', 'L’air est distribué par des bouches dans chaque pièce.', 'L’air arrive par de petites grilles.', {}],
        ['Les conditions', 'Place, accès pour l’entretien, réglage par zone.', 'Il faut de la place et un accès.', {}],
      ],
    },
    {
      id: 'clim-console', t: 'La console au sol', m: 'console sol unité intérieure basse chauffage confort',
      el: {
        p: ['piece', 400, 230, { w: 460, h: 300, t: '' }],
        c: ['boite', 260, 340, { w: 120, h: 80, t: 'Console' }],
        f: ['fleche', 260, 290, { dx: 0, dy: -120, c: '#E67E22', on: 1 }],
      },
      e: [
        ['Posée bas', 'Elle remplace un radiateur, sous une fenêtre.', 'Elle se pose en bas comme un radiateur.', {}],
        ['En chauffage', 'L’air chaud part du bas : bon confort.', 'L’air chaud part du sol.', {}],
        ['En froid', 'Le soufflage vers le haut évite les courants d’air.', 'En froid, elle souffle vers le haut.', { f: { c: '#3498DB' } }],
      ],
    },
    {
      id: 'clim-mode-dry', t: 'Le mode déshumidification', m: 'mode dry déshumidification clim humidité ventilation lente',
      el: {
        u: ['ui', 400, 120, { on: 1 }],
        g: ['goutte', 400, 220, { on: 1 }],
        h: ['humi', 600, 300, { on: 1, n: 0.7 }],
      },
      e: [
        ['Le principe', 'L’unité tourne lentement : l’air passe longtemps sur l’échangeur froid.', 'L’appareil tourne doucement.', {}],
        ['L’effet', 'L’humidité condense, l’air baisse peu en température.', 'Il retire l’humidité sans trop refroidir.', { h: { n: 0.5 } }],
        ['Quand', 'Temps lourd, chaleur modérée.', 'Utile par temps lourd.', {}],
      ],
    },
    {
      id: 'clim-ecart-exterieur', t: 'Ne pas trop refroidir', m: 'écart température extérieur intérieur clim choc thermique consigne',
      el: {
        a: ['thermo', 200, 230, { n: 34 }],
        b: ['thermo', 600, 230, { n: 26 }],
        u: ['ui', 600, 100, { on: 1 }],
      },
      e: [
        ['L’écart', 'Viser 6 à 8 °C de moins qu’à l’extérieur.', 'Quelques degrés de moins suffisent.', {}],
        ['Le confort', 'Un écart trop fort donne une sensation de choc.', 'Trop froid, on ressent un choc en sortant.', {}],
        ['La consommation', 'Chaque degré en moins augmente la consommation.', 'Chaque degré en moins coûte plus.', {}],
      ],
    },
    {
      id: 'clim-orientation-volets', t: 'Orienter le soufflage', m: 'volets orientation soufflage clim courant air direction',
      el: {
        u: ['ui', 400, 100, { on: 1 }],
        f: ['fleche', 400, 140, { dx: 0, dy: 80, c: '#3498DB', on: 1 }],
        p: ['perso', 500, 340, { n: 0.6 }],
      },
      e: [
        ['En froid', 'Souffler à l’horizontale : l’air froid retombe tout seul.', 'En froid, on souffle droit devant.', { f: { dx: 160, dy: 0 } }],
        ['En chaud', 'Souffler vers le bas : l’air chaud remonte.', 'En chaud, on souffle vers le bas.', { f: { dx: 0, dy: 160, c: '#E67E22' } }],
        ['Pas sur les personnes', 'Éviter le flux directement sur les occupants.', 'On évite de souffler sur les gens.', {}],
      ],
    },
    {
      id: 'clim-pompe-relevage', t: 'La pompe de relevage', m: 'pompe relevage condensats clim évacuation hauteur',
      el: {
        u: ['ui', 240, 120, { on: 1 }],
        p: ['pomp', 240, 260, { on: 1 }],
        t: ['tu', [270, 260, 600, 260, 600, 400], { c: 'va', v: 1 }],
        g: ['goutte', 240, 190, { on: 1 }],
      },
      e: [
        ['Le besoin', 'Les condensats ne peuvent pas descendre par gravité.', 'L’eau ne peut pas s’écouler seule.', {}],
        ['La pompe', 'Une petite pompe les remonte vers une évacuation.', 'Une petite pompe la remonte.', {}],
        ['La sécurité', 'Un flotteur coupe la clim si la pompe est en panne.', 'Si la pompe casse, la clim s’arrête.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'clim-bruit-unite-ext', t: 'Le bruit de l’unité extérieure', m: 'bruit unité extérieure voisinage plots antivibratiles emplacement',
      el: {
        u: ['ue', 260, 260, { on: 1 }],
        o: ['onda', 440, 260, { on: 1 }],
        m: ['maison', 640, 240, { w: 160, h: 160, n: 0.4 }],
      },
      e: [
        ['Le voisinage', 'Le bruit doit rester acceptable chez les voisins, la nuit surtout.', 'Le bruit ne doit pas gêner les voisins.', {}],
        ['L’emplacement', 'Éviter les angles et cours fermées qui amplifient.', 'Certains coins renforcent le bruit.', {}],
        ['Les supports', 'Plots antivibratiles, support découplé du mur.', 'Des supports souples réduisent les vibrations.', {}],
      ],
    },
    {
      id: 'clim-dimensionnement', t: 'Bien dimensionner', m: 'dimensionnement clim puissance surface apports pièce',
      el: {
        p: ['piece', 300, 230, { w: 300, h: 240, t: '25 m²' }],
        s: ['soleil', 560, 100, { on: 1 }],
        u: ['ui', 300, 130, { on: 1 }],
        x: ['boite', 600, 330, { w: 160, h: 40, t: '2,5 kW' }],
      },
      e: [
        ['Pas que la surface', 'Exposition, vitrages, occupants, appareils comptent.', 'La surface ne suffit pas.', {}],
        ['Trop gros', 'Un appareil surdimensionné fait des cycles courts et déshumidifie mal.', 'Trop puissant, il marche mal.', {}],
        ['Trop petit', 'Il ne tient pas la température les jours chauds.', 'Trop petit, il ne suffit pas.', {}],
      ],
    },
    {
      id: 'clim-filtres-nettoyage', t: 'Nettoyer les filtres', m: 'filtre clim nettoyage poussière débit odeur',
      el: {
        u: ['ui', 400, 120, { on: 1 }],
        f: ['filt', 400, 260, { n: 0.8 }],
        r: ['robi', 600, 300, { on: 1 }],
      },
      e: [
        ['Le rôle', 'Ils protègent l’échangeur de la poussière.', 'Ils arrêtent la poussière.', {}],
        ['Le nettoyage', 'Aspirer ou rincer à l’eau tiède, sécher.', 'On les lave et on les sèche.', { f: { n: 0.1 } }],
        ['La fréquence', 'Toutes les deux à quatre semaines en saison.', 'Toutes les quelques semaines.', {}],
      ],
    },
    {
      id: 'clim-odeur-moisi', t: 'Une odeur de moisi', m: 'odeur moisi clim bactéries échangeur bac condensats nettoyage',
      el: {
        u: ['ui', 400, 120, { on: 1 }],
        p: ['part', 400, 230, { on: 1, c: '#7F8C8D' }],
        b: ['boite', 400, 340, { w: 200, h: 40, t: 'Bac humide' }],
      },
      e: [
        ['L’origine', 'Humidité stagnante dans le bac ou sur la turbine.', 'L’humidité reste dans l’appareil.', {}],
        ['Le nettoyage', 'Désinfecter échangeur, turbine et bac.', 'On nettoie et désinfecte l’intérieur.', {}],
        ['Prévenir', 'Ventiler quelques minutes après l’arrêt pour sécher.', 'On laisse sécher l’appareil après usage.', {}],
      ],
    },
    {
      id: 'clim-reversible-chauffage', t: 'La clim qui chauffe', m: 'climatisation réversible chauffage air air pac cop hiver',
      el: {
        u: ['ue', 200, 260, { on: 1 }],
        i: ['ui', 600, 120, { on: 1 }],
        f: ['fleche', 600, 160, { dx: 0, dy: 100, c: '#E67E22', on: 1 }],
        t: ['thermo', 200, 120, { n: 3 }],
      },
      e: [
        ['Une PAC air-air', 'En hiver, elle inverse le cycle et chauffe.', 'L’hiver, elle chauffe la maison.', {}],
        ['Efficace', 'Elle restitue plusieurs fois l’électricité consommée.', 'Elle chauffe en consommant peu.', {}],
        ['Le dégivrage', 'Par grand froid, elle s’arrête parfois pour dégivrer.', 'Par grand froid, elle fait des pauses.', {}],
      ],
    },
    {
      id: 'clim-telecommande-modes', t: 'Les modes de la télécommande', m: 'télécommande modes auto froid chaud ventilation sommeil',
      el: {
        e: ['ecran', 260, 230, { t: 'AUTO' }],
        u: ['ui', 560, 140, { on: 1 }],
        h: ['horl', 560, 320, { on: 1 }],
      },
      e: [
        ['Les modes', 'Froid, chaud, déshumidification, ventilation, automatique.', 'Plusieurs modes selon le besoin.', {}],
        ['Le mode nuit', 'Consigne qui évolue doucement, ventilateur silencieux.', 'Un mode nuit plus silencieux.', {}],
        ['La minuterie', 'Arrêt ou démarrage programmés.', 'On peut programmer l’arrêt.', {}],
      ],
    },
    {
      id: 'clim-charge-ligne-longue', t: 'Les liaisons longues', m: 'liaison frigorifique longueur complément charge dénivelé',
      el: {
        u: ['ue', 160, 360, { on: 1 }],
        l: ['fl', [220, 360, 620, 360, 620, 120], { c: 'bpg', v: 1 }],
        i: ['ui', 620, 100, { on: 1 }],
      },
      e: [
        ['Précharge', 'L’unité est préchargée pour une longueur de liaison donnée.', 'L’appareil est rempli pour une certaine longueur.', {}],
        ['Au-delà', 'Il faut ajouter du fluide selon la notice.', 'Au-delà, on complète le fluide.', {}],
        ['Le dénivelé', 'Les écarts de hauteur ont aussi des limites.', 'La différence de hauteur est limitée.', {}],
      ],
    },
    {
      id: 'clim-absence-ete', t: 'Partir en vacances l’été', m: 'clim vacances absence arrêt surchauffe volets',
      el: {
        m: ['maison', 300, 240, { w: 240, h: 200, n: 0.4 }],
        u: ['ue', 560, 300, { on: 0 }],
        v: ['boite', 300, 240, { w: 40, h: 80, t: '' }],
      },
      e: [
        ['Arrêter', 'Inutile de climatiser une maison vide.', 'On éteint quand on part.', {}],
        ['Fermer', 'Volets clos pour limiter la chaleur au retour.', 'On ferme les volets.', {}],
        ['Au retour', 'Ventiler d’abord, puis relancer la clim.', 'Au retour, on aère avant de rallumer.', { u: { on: 1 } }],
      ],
    },
    {
      id: 'clim-mobile-limites', t: 'Le climatiseur mobile', m: 'climatiseur mobile monobloc gaine fenêtre rendement',
      el: {
        c: ['boite', 300, 300, { w: 100, h: 160, t: 'Mobile' }],
        g: ['ga', [300, 220, 300, 140, 560, 140], { c: 'ex', v: 1 }],
        f: ['fenetre', 600, 140, { w: 80 }],
      },
      e: [
        ['Tout dedans', 'Compresseur et condenseur sont dans la pièce.', 'Tout l’appareil est dans la pièce.', {}],
        ['La gaine', 'L’air chaud sort par une gaine dans la fenêtre entrouverte.', 'L’air chaud sort par un tuyau.', {}],
        ['La limite', 'L’air chaud rentre par l’ouverture : rendement faible et bruit.', 'Il est bruyant et peu efficace.', {}],
      ],
    },
  ],
};
