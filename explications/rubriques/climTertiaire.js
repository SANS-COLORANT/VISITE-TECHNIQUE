// Rubrique : climatisation et production de froid dans le tertiaire.
export default {
  id: 'climTertiaire',
  titre: 'Climatisation tertiaire',
  icone: 'fan',
  resume: 'DRV, rooftop, groupe d’eau glacée, tour de refroidissement, free cooling.',
  fiches: [
    {
      id: 'drv-vrv', t: 'Le système à débit de réfrigérant variable', m: 'drv vrv vrf multi-split unités intérieures récupération',
      el: {
        u: ['ue', 160, 230, { on: 1, n: 1 }],
        a: ['fl', [220, 200, 680, 200], { c: 'bpg', v: 1 }],
        i1: ['ui', 320, 120, { on: 1, c: 'fr' }],
        i2: ['ui', 500, 120, { on: 1, c: 'fr' }],
        i3: ['ui', 680, 120, { on: 1, c: 'ch' }],
      },
      e: [
        ['Une unité, beaucoup de pièces', 'Une unité extérieure alimente de nombreuses unités intérieures par le fluide frigorigène.', 'Une seule unité dehors pour beaucoup de pièces.', {}],
        ['Le débit varie', 'Le compresseur inverter et les détendeurs électroniques ajustent le fluide envoyé à chaque unité.', 'Chaque pièce reçoit juste ce qu’il faut.', {}],
        ['Récupération', 'En version 3 tubes, une pièce peut chauffer pendant qu’une autre rafraîchit.', 'Une pièce peut chauffer pendant qu’une autre rafraîchit.', { $r: [['i3', 'Chauffe'], ['i1', 'Rafraîchit']] }],
      ],
    },
    {
      id: 'rooftop', t: 'Le rooftop', m: 'rooftop toiture monobloc air neuf soufflage grandes surfaces',
      el: {
        r: ['caiss', 400, 110, { on: 1 }],
        a: ['ga', [400, 150, 400, 260], { c: 'so', v: 1, w: 40 }],
        p: ['piece', 400, 320, { w: 560, h: 180, t: 'Magasin' }],
        b: ['ga', [250, 260, 250, 150], { c: 'ex', v: 1, w: 30 }],
      },
      e: [
        ['Tout en un sur le toit', 'Un monobloc en toiture assure chauffage, froid, ventilation et filtration.', 'Une machine sur le toit chauffe, rafraîchit et ventile.', {}],
        ['Air neuf et recyclé', 'Il mélange air repris et air neuf selon l’occupation.', 'Il mélange l’air de la salle et de l’air neuf.', {}],
        ['Pour les grands volumes', 'Magasins, salles de sport, entrepôts climatisés.', 'Idéal pour les magasins et grandes salles.', {}],
      ],
    },
    {
      id: 'groupe-eau-glacee', t: 'Le groupe de production d’eau glacée', m: 'groupe eau glacée refroidi air eau chiller compresseur évaporateur',
      el: {
        c: ['comp', 300, 230, { on: 1 }],
        e: ['evap', 300, 360, { on: 1, n: 0.5 }],
        k: ['cond', 300, 100, { on: 1 }],
        a: ['tu', [360, 360, 700, 360], { c: 'gl', v: 1 }],
        v: ['vent', 460, 100, { on: 1 }],
      },
      e: [
        ['Refroidir de l’eau', 'Un cycle frigorifique refroidit de l’eau envoyée aux batteries et ventilo-convecteurs.', 'La machine fabrique de l’eau froide.', {}],
        ['Évacuer la chaleur', 'Condenseur à air (ventilateurs) ou à eau (tour, géothermie).', 'Elle rejette la chaleur dehors.', {}],
        ['La puissance', 'Plusieurs compresseurs ou un compresseur à vitesse variable suivent le besoin.', 'Sa puissance s’adapte au besoin.', {}],
      ],
    },
    {
      id: 'tour-refroidissement', t: 'La tour de refroidissement', m: 'tour aéroréfrigérante évaporation légionelle traitement eau',
      el: {
        t: ['boite', 400, 230, { w: 200, h: 220, t: 'Tour' }],
        v: ['vent', 400, 100, { on: 1 }],
        g: ['goutte', 400, 230, { on: 1 }],
        a: ['tu', [100, 300, 300, 300], { c: 'ch', v: 1 }],
        b: ['tu', [500, 330, 700, 330], { c: 'fr', v: 1 }],
      },
      e: [
        ['Refroidir par évaporation', 'L’eau ruisselle face à un courant d’air ; une petite part s’évapore et refroidit le reste.', 'L’eau se refroidit en s’évaporant un peu.', {}],
        ['Très efficace', 'On peut refroidir l’eau près de la température humide de l’air.', 'C’est très efficace en été.', {}],
        ['Le risque légionelle', 'Eau tiède et aérosols : traitement, surveillance et analyses obligatoires.', 'Elle doit être très surveillée contre les bactéries.', { g: { a: 1 } }],
      ],
    },
    {
      id: 'free-cooling', t: 'Le free cooling', m: 'free cooling refroidissement gratuit air extérieur hiver data center',
      el: {
        e: ['thermo', 140, 160, { n: 5 }],
        b: ['batt', 400, 230, { on: 1 }],
        a: ['tu', [440, 230, 700, 230], { c: 'gl', v: 1 }],
        c: ['comp', 400, 370, { on: 1 }],
      },
      e: [
        ['Besoin de froid en hiver', 'Salles serveurs, process : il faut du froid même quand il fait froid dehors.', 'Certains locaux ont besoin de froid même en hiver.', {}],
        ['Utiliser l’air froid', 'L’air extérieur refroidit directement l’eau via une batterie sèche.', 'On utilise l’air froid du dehors.', {}],
        ['Le compresseur s’arrête', 'Économies importantes : le compresseur ne fonctionne qu’en appoint.', 'La machine frigorifique peut s’arrêter.', { c: { on: 0 } }],
      ],
    },
    {
      id: 'refroidissement-adiabatique', t: 'Le refroidissement adiabatique', m: 'adiabatique évaporation pré-refroidissement air humide',
      el: {
        p: ['part', 300, 230, { on: 1, w: 120, h: 160, n: 0.5, c: '#4FA3D9' }],
        a: ['ga', [100, 230, 240, 230], { c: 'neuf', v: 1 }],
        b: ['ga', [360, 230, 700, 230], { c: 'fr', v: 1 }],
        t1: ['thermo', 140, 120, { n: 32 }],
        t2: ['thermo', 600, 120, { n: 24 }],
      },
      e: [
        ['Évaporer pour refroidir', 'L’air traverse un média humide : l’évaporation absorbe de la chaleur.', 'L’air se rafraîchit en passant sur une surface mouillée.', {}],
        ['Sans compresseur', 'Très peu d’électricité, mais l’air devient plus humide.', 'Cela consomme très peu d’électricité.', {}],
        ['Usage', 'Pré-refroidissement de condenseurs ou de locaux industriels.', 'On l’utilise surtout dans l’industrie.', {}],
      ],
    },
    {
      id: 'zonage-tertiaire', t: 'Façades et zones', m: 'zonage tertiaire façade sud nord bureaux intermédiaire',
      el: {
        m: ['maison', 400, 260, { w: 480, h: 280, n: 0.5 }],
        s: ['soleil', 700, 100, { on: 1 }],
        a: ['thermo', 260, 260, { n: 20 }],
        b: ['thermo', 540, 260, { n: 26 }],
      },
      e: [
        ['Des besoins différents', 'Au même moment, la façade sud a trop chaud et la façade nord a froid.', 'Les pièces au soleil et à l’ombre n’ont pas les mêmes besoins.', {}],
        ['Le zonage', 'On découpe en zones régulées séparément selon orientation et usage.', 'On sépare le bâtiment en zones.', {}],
        ['Les cœurs de bâtiment', 'Les zones centrales ont souvent besoin de froid toute l’année.', 'Le centre du bâtiment a souvent besoin de froid.', { b: { a: 1 } }],
      ],
    },
    {
      id: 'stockage-glace', t: 'Le stockage de froid', m: 'stockage froid glace nuit heures creuses écrêtement',
      el: {
        b: ['bal', 400, 230, { k: 'tampon', n: 0.8, s: 1.3, c: '#4FA3D9' }],
        l: ['nuage', 160, 100, { n: 0.2 }],
        h: ['horl', 640, 100, { on: 1 }],
      },
      e: [
        ['Fabriquer la nuit', 'La nuit, le groupe fabrique de la glace ou de l’eau froide stockée.', 'La nuit, on fabrique du froid à l’avance.', {}],
        ['Utiliser le jour', 'Le jour, le stock couvre la pointe : groupe plus petit, électricité moins chère.', 'Le jour, on utilise ce froid stocké.', { b: { n: 0.3 } }],
        ['Lisser', 'La puissance appelée au réseau est réduite aux heures chargées.', 'On consomme moins aux heures chères.', {}],
      ],
    },
    {
      id: 'clim-confort-ecart', t: 'Pas plus de 7 °C d’écart', m: 'écart température extérieur intérieur choc thermique consigne clim',
      el: {
        a: ['thermo', 220, 230, { n: 33 }],
        b: ['thermo', 580, 230, { n: 26 }],
        u: ['ui', 580, 100, { on: 1, c: 'fr' }],
      },
      e: [
        ['Le confort', 'Un écart modéré avec l’extérieur évite le choc thermique en entrant et sortant.', 'Un trop grand écart avec dehors est désagréable.', {}],
        ['La consommation', 'Chaque degré de moins augmente sensiblement la consommation.', 'Chaque degré en moins coûte de l’énergie.', {}],
        ['Le bon réglage', 'Consigne autour de 26 °C en été, ventilation et protections solaires d’abord.', 'Autour de 26 °C, c’est confortable et économique.', {}],
      ],
    },
    {
      id: 'protection-solaire', t: 'Se protéger du soleil d’abord', m: 'protection solaire store brise-soleil apports gratuits clim',
      el: {
        s: ['soleil', 140, 100, { on: 1 }],
        f: ['fenetre', 420, 230, { n: 0 }],
        a: ['fleche', 200, 140, { dx: 180, dy: 70, c: '#F2A23A', on: 1 }],
        t: ['thermo', 640, 230, { n: 29 }],
      },
      e: [
        ['Le soleil sur la vitre', 'Le rayonnement traversant la vitre chauffe fortement la pièce.', 'Le soleil chauffe la pièce à travers la vitre.', {}],
        ['Protéger dehors', 'Un store extérieur arrête la chaleur avant la vitre, bien mieux qu’un rideau intérieur.', 'Un store extérieur est bien plus efficace qu’un rideau.', { a: { on: 0 }, t: { n: 25 } }],
        ['Puis climatiser', 'La puissance de climatisation nécessaire diminue fortement.', 'Il faut alors beaucoup moins de clim.', {}],
      ],
    },
    {
      id: 'thermofrigopompe', t: 'Chaud et froid en même temps', m: 'thermofrigopompe récupération chaud froid simultané',
      el: {
        p: ['comp', 400, 230, { on: 1 }],
        a: ['tu', [440, 200, 700, 200], { c: 'ch', v: 1 }],
        b: ['tu', [360, 260, 100, 260], { c: 'gl', v: 1 }],
        c: ['bal', 680, 330, { k: 'ecs', n: 0.6 }],
      },
      e: [
        ['Une machine, deux services', 'Le froid produit d’un côté, la chaleur récupérée de l’autre.', 'Une seule machine fait du froid et du chaud.', {}],
        ['Double gain', 'Les deux productions comptent : performance globale très élevée.', 'On profite des deux, c’est très efficace.', {}],
        ['Exemples', 'Hôpitaux, hôtels, piscines, process : besoins simultanés.', 'Idéal dans les hôtels ou hôpitaux.', {}],
      ],
    },
    {
      id: 'centrale-reglementation-fluides', t: 'Les contrôles d’étanchéité obligatoires', m: 'contrôle étanchéité fluide frigorigène périodicité équivalent co2',
      el: {
        u: ['ue', 260, 230, { on: 1, n: 1 }],
        d: ['detect', 460, 230, { on: 1, k: 'gaz' }],
        x: ['boite', 640, 230, { w: 160, h: 50, t: 'Registre' }],
      },
      e: [
        ['Selon la charge', 'Au-delà d’une charge exprimée en équivalent CO₂, un contrôle périodique est obligatoire.', 'Les grosses installations doivent être contrôlées régulièrement.', {}],
        ['Le contrôle', 'Recherche de fuite par un opérateur attesté.', 'Un technicien certifié cherche les fuites.', { d: { a: 1 } }],
        ['La trace', 'Résultats consignés dans le registre de l’équipement.', 'Tout est noté dans un registre.', { d: { a: 0 }, x: { a: 1 } }],
      ],
    },
    {
      id: 'batterie-froide-givre-debit', t: 'Débit d’air et batterie froide', m: 'débit air batterie froide givrage filtre colmaté évaporateur',
      el: {
        f: ['filt', 200, 230, { n: 0.8 }],
        b: ['batt', 400, 230, { on: 1 }],
        a: ['ga', [100, 230, 160, 230], { c: 'neuf', v: 0.3 }],
        c: ['ga', [440, 230, 700, 230], { c: 'fr', v: 0.3 }],
        p: ['part', 400, 180, { on: 1, w: 60, h: 20, n: 0.6, c: '#DCEBF5' }],
      },
      e: [
        ['Débit insuffisant', 'Filtre colmaté ou ventilateur faible : l’air passe trop lentement.', 'Un filtre sale réduit le passage de l’air.', {}],
        ['Le givre', 'La batterie descend sous 0 °C et givre, ce qui réduit encore le débit.', 'La batterie gèle.', { $r: [['p', 'Givre']] }],
        ['Remède', 'Filtres propres, débit vérifié, contrôle de la régulation.', 'On nettoie les filtres et on vérifie le débit.', { f: { n: 0.1 }, a: { v: 1 }, c: { v: 1 }, p: { on: 0 } }],
      ],
    },
    {
      id: 'groupe-froid-cascade', t: 'Plusieurs groupes en cascade', m: 'cascade groupes froid redondance rotation charge',
      el: {
        a: ['comp', 200, 230, { on: 1 }],
        b: ['comp', 400, 230, { on: 0 }],
        c: ['comp', 600, 230, { on: 0 }],
        j: ['jauge', 400, 370, { w: 300, n: 0.3, t: 'Besoin 30 %' }],
      },
      e: [
        ['Suivre le besoin', 'Les groupes démarrent un à un selon la charge.', 'Les machines démarrent selon le besoin.', {}],
        ['Forte charge', 'En pointe, tous fonctionnent.', 'En période chaude, toutes fonctionnent.', { b: { on: 1 }, c: { on: 1 }, j: { n: 0.9, t: 'Besoin 90 %' } }],
        ['Rotation et secours', 'L’ordre tourne pour équilibrer l’usure ; un groupe peut secourir les autres.', 'Elles se relaient et se secourent.', { a: { on: 0 }, c: { on: 0 }, j: { n: 0.3, t: 'Besoin 30 %' } }],
      ],
    },
    {
      id: 'diffusion-air-froid', t: 'Bien diffuser l’air froid', m: 'diffusion air froid courant air plafond effet coanda',
      el: {
        p: ['pl', 400, 80, { w: 560, n: 0.1 }],
        b: ['bouche', 400, 100, { on: 1 }],
        a: ['fleche', 420, 110, { dx: 240, dy: 20, c: '#4FA3D9', on: 1 }],
        e: ['perso', 400, 340, { n: 0.6 }],
      },
      e: [
        ['L’air froid tombe', 'Soufflé vers le bas, l’air froid tombe sur les occupants : gêne.', 'L’air froid qui tombe directement gêne.', {}],
        ['Le long du plafond', 'Soufflé à l’horizontale, il colle au plafond et se mélange avant de descendre.', 'Soufflé le long du plafond, il se mélange avant d’arriver sur vous.', {}],
        ['Régler', 'Ailettes orientées, vitesse modérée, diffuseurs adaptés.', 'On oriente les ailettes vers le haut.', {}],
      ],
    },
    {
      id: 'clim-salle-serveurs', t: 'Climatiser une salle serveurs', m: 'salle serveurs allée chaude allée froide confinement précision',
      el: {
        a: ['boite', 260, 260, { w: 60, h: 180, t: 'Baie' }],
        b: ['boite', 540, 260, { w: 60, h: 180, t: 'Baie' }],
        f: ['fleche', 400, 380, { dx: 0, dy: -120, c: '#4FA3D9', on: 1, t: 'Allée froide' }],
        c: ['thermo', 680, 120, { n: 35 }],
      },
      e: [
        ['Une chaleur concentrée', 'Les serveurs dégagent beaucoup de chaleur, toute l’année.', 'Les serveurs produisent beaucoup de chaleur.', {}],
        ['Allées chaudes et froides', 'Les baies aspirent l’air froid à l’avant et rejettent l’air chaud à l’arrière.', 'L’air froid entre devant, l’air chaud sort derrière.', {}],
        ['Le confinement', 'Fermer une allée évite le mélange : moins d’énergie, températures maîtrisées.', 'On sépare les allées pour économiser.', {}],
      ],
    },
  ],
};
