// Rubrique : conception bioclimatique et confort d'été.
export default {
  id: 'bioclimatique',
  titre: 'Bioclimatique',
  icone: 'temperature',
  resume: 'Orientation, apports solaires, inertie, protections, rafraîchissement passif.',
  fiches: [
    {
      id: 'bio-orientation-sud', t: 'Orienter au sud', m: 'orientation sud vitrages apports solaires hiver bioclimatique',
      el: {
        s: ['soleil', 160, 120, { on: 1 }],
        m: ['maison', 480, 260, { w: 280, h: 220, n: 0.4 }],
        f: ['fenetre', 360, 260, { w: 60 }],
        r: ['fleche', 220, 160, { dx: 120, dy: 80, c: '#F1C40F', on: 1 }],
      },
      e: [
        ['Le soleil d’hiver', 'Bas sur l’horizon, il entre loin par les vitrages sud.', 'L’hiver, le soleil entre loin par le sud.', {}],
        ['Les apports gratuits', 'Ces apports réduisent le besoin de chauffage.', 'Cette chaleur gratuite réduit le chauffage.', {}],
        ['Limiter au nord', 'Peu de vitrages au nord, plus froid.', 'Peu de fenêtres au nord.', {}],
      ],
    },
    {
      id: 'bio-casquette-ete', t: 'La casquette solaire', m: 'casquette avancée toit protection solaire été hiver angle',
      el: {
        s: ['soleil', 220, 80, { on: 1 }],
        c: ['pl', 380, 150, { w: 160, n: 0.1 }],
        f: ['fenetre', 420, 260, { w: 80 }],
        r: ['fleche', 260, 100, { dx: 100, dy: 50, c: '#F1C40F', on: 1 }],
      },
      e: [
        ['L’été', 'Le soleil haut est arrêté par l’avancée de toit.', 'L’été, l’avancée fait de l’ombre.', {}],
        ['L’hiver', 'Le soleil bas passe sous la casquette.', 'L’hiver, le soleil passe dessous.', { r: { dy: 140 } }],
        ['Le dimensionnement', 'Profondeur calculée selon la hauteur de la fenêtre.', 'Sa taille dépend de la fenêtre.', {}],
      ],
    },
    {
      id: 'bio-inertie-ete', t: 'L’inertie contre la chaleur', m: 'inertie thermique été déphasage murs lourds fraîcheur',
      el: {
        m: ['mur', 400, 230, { w: 80, h: 300, k: 'beton' }],
        a: ['thermo', 200, 230, { n: 35 }],
        b: ['thermo', 600, 230, { n: 25 }],
        h: ['horl', 400, 420, { on: 1 }],
      },
      e: [
        ['Stocker', 'Les matériaux lourds absorbent la chaleur de la journée.', 'Les murs lourds absorbent la chaleur.', {}],
        ['Décaler', 'La chaleur arrive à l’intérieur avec des heures de retard.', 'La chaleur arrive bien plus tard.', {}],
        ['Évacuer la nuit', 'La ventilation nocturne décharge les murs.', 'La nuit, on aère pour rafraîchir les murs.', {}],
      ],
    },
    {
      id: 'bio-surventilation-nocturne', t: 'Rafraîchir la nuit', m: 'surventilation nocturne fraîcheur nuit fenêtres ouvertes courant air',
      el: {
        m: ['maison', 400, 230, { w: 360, h: 260, n: 0.4 }],
        a: ['fleche', 180, 230, { dx: 120, dy: 0, c: '#3498DB', on: 1 }],
        b: ['fleche', 500, 230, { dx: 120, dy: 0, c: '#E67E22', on: 1 }],
        l: ['onda', 400, 80, { on: 1 }],
      },
      e: [
        ['L’air frais', 'La nuit, l’air extérieur est plus frais.', 'La nuit, l’air dehors est plus frais.', {}],
        ['Traverser', 'Ouvrir sur deux façades crée un courant d’air.', 'On ouvre de deux côtés.', {}],
        ['Le matin', 'Refermer et occulter avant que l’extérieur chauffe.', 'Le matin, on ferme tout.', {}],
      ],
    },
    {
      id: 'bio-occultations', t: 'Fermer les volets au bon moment', m: 'volets occultation extérieure intérieure store chaleur fenêtre',
      el: {
        s: ['soleil', 140, 120, { on: 1 }],
        v: ['boite', 340, 230, { w: 20, h: 200, t: '' }],
        f: ['fenetre', 400, 230, { w: 80 }],
        p: ['piece', 600, 230, { w: 200, h: 200, t: '' }],
      },
      e: [
        ['À l’extérieur', 'Une protection extérieure arrête la chaleur avant la vitre.', 'Un volet dehors arrête la chaleur.', {}],
        ['À l’intérieur', 'Un rideau intérieur laisse la chaleur déjà entrée.', 'Un rideau dedans arrête moins bien.', {}],
        ['Le moment', 'Fermer avant que le soleil atteigne la façade.', 'On ferme avant que le soleil arrive.', {}],
      ],
    },
    {
      id: 'bio-vegetation', t: 'L’ombre des arbres', m: 'végétation arbres caducs ombre été soleil hiver',
      el: {
        a: ['arbre', 220, 230, { n: 1 }],
        s: ['soleil', 100, 80, { on: 1 }],
        m: ['maison', 520, 260, { w: 260, h: 200, n: 0.4 }],
      },
      e: [
        ['L’été', 'Un arbre à feuilles caduques ombre la façade.', 'L’été, l’arbre fait de l’ombre.', {}],
        ['L’hiver', 'Sans feuilles, il laisse passer le soleil.', 'L’hiver, il laisse passer le soleil.', { a: { n: 0.3 } }],
        ['L’îlot de fraîcheur', 'L’évaporation des feuilles rafraîchit l’air.', 'Les arbres rafraîchissent l’air.', {}],
      ],
    },
    {
      id: 'bio-effet-cheminee', t: 'L’effet cheminée', m: 'tirage thermique effet cheminée ventilation naturelle air chaud monte',
      el: {
        m: ['maison', 400, 260, { w: 300, h: 280, n: 0.4 }],
        a: ['fleche', 300, 360, { dx: 0, dy: -200, c: '#E67E22', on: 1 }],
        b: ['fenetre', 300, 380, { w: 60 }],
        c: ['fenetre', 500, 140, { w: 60 }],
      },
      e: [
        ['L’air chaud monte', 'Il sort par une ouverture haute.', 'L’air chaud monte et sort en haut.', {}],
        ['L’appel d’air', 'De l’air frais entre par les ouvertures basses.', 'De l’air frais entre en bas.', {}],
        ['Sans ventilateur', 'Une ventilation naturelle efficace la nuit.', 'Cela ventile sans ventilateur.', {}],
      ],
    },
    {
      id: 'bio-couleur-toiture', t: 'Toit clair ou foncé', m: 'toiture claire foncée réflexion chaleur albédo cool roof',
      el: {
        s: ['soleil', 400, 70, { on: 1 }],
        a: ['pl', 240, 230, { w: 220, n: 0.9 }],
        b: ['pl', 560, 230, { w: 220, n: 0.1 }],
        ta: ['thermo', 240, 360, { n: 70 }],
        tb: ['thermo', 560, 360, { n: 40 }],
      },
      e: [
        ['Une surface foncée', 'Elle absorbe le rayonnement et chauffe beaucoup.', 'Un toit foncé chauffe beaucoup.', {}],
        ['Une surface claire', 'Elle réfléchit une grande part du rayonnement.', 'Un toit clair renvoie la chaleur.', {}],
        ['L’effet', 'Combles et derniers étages bien plus frais.', 'Le dernier étage reste plus frais.', {}],
      ],
    },
    {
      id: 'bio-serre-veranda', t: 'La véranda capteur', m: 'véranda serre capteur solaire tampon hiver surchauffe été',
      el: {
        v: ['boite', 240, 260, { w: 160, h: 200, t: 'Véranda' }],
        m: ['maison', 520, 260, { w: 260, h: 220, n: 0.4 }],
        s: ['soleil', 100, 90, { on: 1 }],
      },
      e: [
        ['L’hiver', 'Elle capte le soleil et préchauffe l’air.', 'L’hiver, la véranda capte la chaleur.', {}],
        ['Un tampon', 'Elle protège le mur de la maison du froid.', 'Elle protège la maison du froid.', {}],
        ['L’été', 'Sans ombrage ni ventilation, elle surchauffe.', 'L’été, elle peut devenir un four.', {}],
      ],
    },
    {
      id: 'bio-compacite', t: 'La compacité', m: 'compacité forme bâtiment surface déperditive volume',
      el: {
        a: ['boite', 240, 230, { w: 200, h: 200, t: 'Compact' }],
        b: ['boite', 560, 230, { w: 300, h: 100, t: 'Étalé' }],
        c: ['thermo', 400, 400, { n: 18 }],
      },
      e: [
        ['Moins de parois', 'Une forme compacte a moins de surface en contact avec l’extérieur.', 'Une maison compacte a moins de murs dehors.', {}],
        ['Moins de pertes', 'À volume égal, elle perd moins de chaleur.', 'Elle perd moins de chaleur.', {}],
        ['Le compromis', 'Avec un accès suffisant à la lumière naturelle.', 'Il faut quand même de la lumière.', {}],
      ],
    },
    {
      id: 'bio-zonage-pieces', t: 'Organiser les pièces', m: 'zonage pièces orientation séjour sud chambres nord tampon',
      el: {
        a: ['piece', 260, 160, { w: 220, h: 120, t: 'Séjour sud' }],
        b: ['piece', 540, 160, { w: 220, h: 120, t: 'Chambre' }],
        c: ['piece', 400, 320, { w: 400, h: 100, t: 'Garage nord' }],
      },
      e: [
        ['Les pièces de vie', 'Au sud, là où on vit le jour.', 'Les pièces de vie au soleil.', {}],
        ['Les espaces tampons', 'Garage, cellier, entrée au nord protègent.', 'Garage et cellier au nord.', {}],
        ['Les chambres', 'Plus fraîches, à l’est ou protégées du soleil couchant.', 'Les chambres au frais.', {}],
      ],
    },
    {
      id: 'bio-puits-climatique', t: 'Le puits climatique', m: 'puits canadien provençal climatique air sol tube',
      el: {
        s: ['sol', 400, 360, { w: 600 }],
        t: ['ga', [120, 160, 120, 380, 680, 380, 680, 200], { c: 'neuf', v: 1 }],
        m: ['maison', 600, 160, { w: 200, h: 160, n: 0.4 }],
      },
      e: [
        ['Passer sous terre', 'L’air neuf circule dans un tube enterré.', 'L’air passe dans un tuyau sous la terre.', {}],
        ['Tempérer', 'Le sol réchauffe l’air l’hiver et le rafraîchit l’été.', 'La terre réchauffe l’hiver et rafraîchit l’été.', {}],
        ['Les précautions', 'Pente, évacuation des condensats, filtre.', 'Il faut une pente et un filtre.', {}],
      ],
    },
    {
      id: 'bio-brasseur-air', t: 'Le brasseur d’air', m: 'brasseur air ventilateur plafond confort été vitesse air',
      el: {
        v: ['vent', 400, 120, { on: 1 }],
        p: ['perso', 400, 330, { n: 0.6 }],
        a: ['part', 400, 230, { on: 1, c: '#3498DB' }],
      },
      e: [
        ['Une sensation', 'Le mouvement d’air donne une impression de fraîcheur.', 'L’air qui bouge donne une sensation de frais.', {}],
        ['Le gain', 'Environ 2 à 3 °C ressentis en moins.', 'On ressent 2 à 3 degrés de moins.', {}],
        ['Économique', 'Quelques dizaines de watts seulement.', 'Il consomme très peu.', {}],
      ],
    },
    {
      id: 'bio-eclairage-naturel', t: 'La lumière naturelle', m: 'éclairage naturel lumière jour fenêtres puits lumière',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        f: ['fenetre', 320, 200, { w: 80 }],
        p: ['piece', 520, 260, { w: 300, h: 220, t: '' }],
        l: ['lamp', 520, 180, { on: 0 }],
      },
      e: [
        ['Moins d’éclairage', 'La lumière du jour réduit l’éclairage artificiel.', 'On allume moins la lumière.', {}],
        ['La profondeur', 'La lumière pénètre environ deux fois la hauteur de la fenêtre.', 'La lumière entre assez loin.', {}],
        ['Sans surchauffe', 'Équilibrer lumière et protection solaire.', 'De la lumière sans trop de chaleur.', {}],
      ],
    },
    {
      id: 'bio-humidite-ete', t: 'L’humidité en été', m: 'humidité été inconfort moiteur déshumidification',
      el: {
        p: ['perso', 260, 260, { n: 0.6 }],
        h: ['humi', 520, 200, { on: 1, n: 0.7 }],
        g: ['goutte', 520, 340, { on: 1 }],
      },
      e: [
        ['La moiteur', 'Un air humide gêne l’évaporation de la transpiration.', 'L’air humide rend la chaleur pénible.', {}],
        ['Le ressenti', 'À même température, on a plus chaud.', 'On a plus chaud à même température.', {}],
        ['La solution', 'Ventiler, déshumidifier ou climatiser en mode sec.', 'On ventile ou on déshumidifie.', {}],
      ],
    },
    {
      id: 'bio-confort-adaptatif', t: 'Le confort d’été', m: 'confort été température acceptable adaptation tenue',
      el: {
        t: ['thermo', 200, 230, { n: 27 }],
        p: ['perso', 400, 260, { n: 0.6 }],
        v: ['vent', 600, 160, { on: 1 }],
      },
      e: [
        ['S’adapter', 'En été, on accepte une température plus élevée.', 'L’été, on supporte plus de chaleur.', {}],
        ['Les leviers', 'Tenue, mouvement d’air, ombre.', 'Vêtements légers, air qui bouge, ombre.', {}],
        ['Avant de climatiser', 'Épuiser d’abord les solutions passives.', 'On essaie d’abord sans clim.', {}],
      ],
    },
  ],
};
