// Rubrique : sécurité des installations et des personnes.
export default {
  id: 'securite',
  titre: 'Sécurité',
  icone: 'warning',
  resume: 'Gaz, monoxyde de carbone, chaufferies, soupapes, incendie et travail en sécurité.',
  fiches: [
    {
      id: 'monoxyde-carbone', t: 'Le monoxyde de carbone', m: 'monoxyde carbone co intoxication inodore symptômes',
      el: {
        c: ['chaud', 200, 260, { on: 1, k: 'gaz', n: 0.6 }],
        g: ['gaz', 400, 180, { on: 1, n: 0.6, c: '#9E9E9E', t: 'CO' }],
        p: ['perso', 600, 280, { n: 0.5 }],
        d: ['detect', 600, 120, { on: 1, k: 'CO' }],
      },
      e: [
        ['Un gaz invisible', 'Le CO est produit par une combustion incomplète. Il est inodore, incolore et ne se voit pas.', 'Le monoxyde de carbone ne se voit pas et ne se sent pas.', {}],
        ['Les symptômes', 'Maux de tête, nausées, vertiges, plusieurs personnes ou animaux touchés dans le même logement : penser au CO.', 'Maux de tête et nausées chez plusieurs personnes doivent alerter.', { p: { n: 0.15 }, d: { a: 1 } }],
        ['Les réflexes', 'Aérer, arrêter les appareils, sortir, appeler les secours. Faire vérifier les appareils et conduits avant toute remise en service.', 'Aérez, sortez et appelez les secours.', { g: { on: 0 }, c: { on: 0 }, p: { n: 0.5 }, d: { a: 0 } }],
      ],
    },
    {
      id: 'odeur-gaz', t: 'Une odeur de gaz', m: 'odeur gaz fuite réflexes ne pas allumer couper compteur',
      el: {
        r: ['robgaz', 160, 230, { n: 1 }],
        t: ['tu', [200, 230, 560, 230], { c: 'gz', v: 1 }],
        g: ['gaz', 460, 160, { on: 1, n: 0.5, c: '#C9D96A', t: 'Gaz' }],
        i: ['inter', 640, 120, { n: 0 }],
        f: ['fenetre', 640, 300, { n: 0 }],
      },
      e: [
        ['Ne rien allumer', 'Une étincelle peut enflammer le mélange : ne pas actionner d’interrupteur, ne pas utiliser de flamme ni de téléphone sur place.', 'Ne touchez à aucun interrupteur et n’allumez rien.', { $r: [['i', 'Ne pas toucher']] }],
        ['Couper et aérer', 'Fermer le robinet de coupure du gaz, ouvrir les fenêtres.', 'Fermez le robinet du gaz et ouvrez les fenêtres.', { r: { n: 0 }, t: { v: 0 }, f: { n: 1 } }],
        ['Sortir et appeler', 'Quitter les lieux et appeler le numéro d’urgence gaz depuis l’extérieur.', 'Sortez et appelez le service d’urgence depuis dehors.', { g: { n: 0.2 } }],
      ],
    },
    {
      id: 'detecteur-co', t: 'Le détecteur de CO', m: 'détecteur co alarme emplacement pile norme',
      el: {
        pi: ['piece', 400, 240, { w: 540, h: 300 }],
        d: ['detect', 400, 130, { on: 1, k: 'CO' }],
        c: ['chaud', 220, 280, { on: 1, k: 'gaz', s: 0.7 }],
        p: ['perso', 600, 300, { n: 0.5 }],
      },
      e: [
        ['Le rôle', 'Il mesure le CO ambiant et déclenche une alarme sonore avant que la concentration ne devienne dangereuse.', 'Il sonne si du monoxyde de carbone est détecté.', {}],
        ['L’emplacement', 'Dans les pièces avec appareil à combustion et près des chambres, à hauteur de respiration, selon la notice.', 'On le place près des appareils et des chambres.', {}],
        ['Il ne remplace rien', 'Il complète l’entretien annuel et le ramonage, il ne les remplace pas.', 'Il ne remplace pas l’entretien de la chaudière.', {}],
      ],
    },
    {
      id: 'chaufferie-securite', t: 'La sécurité d’une chaufferie', m: 'chaufferie coupure extérieure ventilation haute basse vanne police',
      el: {
        pi: ['piece', 400, 250, { w: 560, h: 280, t: 'Chaufferie' }],
        c: ['chaud', 400, 280, { on: 1, k: 'gaz' }],
        vb: ['ga', [130, 360, 200, 360], { c: 'neuf', v: 1, w: 20 }],
        vh: ['ga', [600, 140, 680, 140], { c: 'ex', v: 1, w: 20 }],
        cu: ['robgaz', 720, 300, { n: 1 }],
        d: ['detect', 600, 200, { on: 1, k: 'gaz' }],
      },
      e: [
        ['Ventilation haute et basse', 'Amenée d’air basse pour la combustion, ventilation haute pour évacuer d’éventuelles fuites ou chaleur.', 'La chaufferie doit être aérée en haut et en bas.', {}],
        ['La coupure extérieure', 'Une vanne de coupure gaz et un arrêt d’urgence électrique accessibles depuis l’extérieur.', 'On peut couper le gaz et l’électricité depuis dehors.', { $r: [['cu', 'Coupure extérieure']] }],
        ['Détection et accès', 'Détection gaz selon la puissance, porte coupe-feu, local non encombré, consignes affichées.', 'Le local est protégé et doit rester dégagé.', {}],
      ],
    },
    {
      id: 'soupape-securite', t: 'La soupape de sécurité', m: 'soupape sécurité 3 bar chauffage tarage manœuvre écoulement',
      el: {
        s: ['soup', 400, 160, { on: 0, s: 1.5 }],
        t: ['tu', [80, 260, 720, 260], { c: 'ch', v: 1 }],
        tt: ['tu', [400, 260, 400, 195], { c: 'ch' }],
        m: ['mano', 600, 140, { n: 2, mx: 4 }],
        g: ['goutte', 460, 200, { on: 0, n: 3, h: 60 }],
      },
      e: [
        ['Le dernier rempart', 'La soupape s’ouvre si la pression dépasse son tarage (souvent 3 bar sur un chauffage individuel) et évacue l’eau.', 'Elle s’ouvre si la pression devient dangereuse.', {}],
        ['Elle s’ouvre', 'Pression excessive : surchauffe, vase dégonflé, remplissage resté ouvert. L’eau s’écoule par l’entonnoir.', 'Si la pression monte trop, l’eau s’échappe par la soupape.', { m: { n: 3.1, a: 1 }, s: { on: 1 }, g: { on: 1 } }],
        ['Ne jamais l’obstruer', 'Évacuation visible et libre ; chercher la cause de l’ouverture ; remplacer une soupape qui goutte.', 'On ne bouche jamais une soupape : on cherche pourquoi elle s’est ouverte.', { m: { n: 1.5, a: 0 }, s: { on: 0 }, g: { on: 0 } }],
      ],
    },
    {
      id: 'thermostat-securite', t: 'Le thermostat de sécurité', m: 'thermostat sécurité surchauffe réarmement manuel 110 °C',
      el: {
        c: ['chaud', 300, 240, { on: 1, k: 'gaz' }],
        th: ['thermo', 520, 200, { n: 85 }],
        b: ['boite', 520, 340, { w: 160, h: 40, t: 'Réarmement' }],
      },
      e: [
        ['Une coupure indépendante', 'Indépendant de la régulation, il coupe le brûleur si la température dépasse un seuil de sécurité (souvent 100 à 110 °C).', 'Une sécurité coupe la chaudière si l’eau devient trop chaude.', {}],
        ['Le déclenchement', 'Causes : circulateur bloqué, manque d’eau, vannes fermées, régulation défaillante.', 'Cela arrive si l’eau ne circule plus.', { th: { n: 110 }, c: { on: 0, a: 1 } }],
        ['Réarmer après diagnostic', 'Réarmement manuel une fois refroidi, seulement après avoir identifié et corrigé la cause.', 'On réarme seulement après avoir trouvé la cause.', { th: { n: 70 }, c: { on: 1, a: 0 } }],
      ],
    },
    {
      id: 'travail-hauteur', t: 'Travailler en hauteur', m: 'travail hauteur toiture harnais garde-corps échelle chute',
      el: {
        ma: ['maison', 400, 300, { w: 400, h: 220 }],
        p: ['perso', 400, 150, { n: 0.5 }],
        f: ['tr', [400, 120, 520, 60], { c: '#E0452F', k: 'plein' }],
        x: ['boite', 660, 120, { w: 160, h: 40, t: 'Point d’ancrage' }],
      },
      e: [
        ['Le risque', 'Les chutes de hauteur sont une cause majeure d’accidents graves, y compris de faible hauteur.', 'Une chute, même de faible hauteur, peut être grave.', {}],
        ['Protéger collectivement', 'Priorité aux protections collectives : garde-corps, plateforme, nacelle.', 'On installe d’abord des garde-corps ou une nacelle.', {}],
        ['Sinon, individuellement', 'Harnais relié à un point d’ancrage adapté, formation, jamais seul.', 'Sinon, on porte un harnais attaché à un point solide.', {}],
      ],
    },
    {
      id: 'incendie-classes', t: 'Les extincteurs', m: 'extincteur classe feu a b c électrique co2 eau pulvérisée',
      el: {
        f: ['flam', 300, 250, { on: 1, n: 1, s: 1.5 }],
        e1: ['bout', 520, 230, { on: 1 }],
        e2: ['bout', 640, 230, { on: 1 }],
        l1: ['txt', 520, 330, { t: 'Eau + additif', s: 13 }],
        l2: ['txt', 640, 330, { t: 'CO₂', s: 13 }],
      },
      e: [
        ['Les classes de feux', 'Classe A : solides (bois, papier). B : liquides. C : gaz. Feux d’origine électrique : appareil adapté.', 'Chaque type de feu a son extincteur.', {}],
        ['Le CO₂', 'Le CO₂ convient aux feux d’origine électrique : il ne conduit pas le courant et ne laisse pas de résidus.', 'Le CO₂ sert pour les feux électriques.', { $r: [['e2', 'Électrique']] }],
        ['L’usage', 'Viser la base des flammes, garder une sortie derrière soi, donner l’alerte.', 'On vise la base des flammes en gardant une sortie derrière soi.', { f: { n: 0.2 } }],
      ],
    },
    {
      id: 'electrovanne-gaz', t: 'L’électrovanne gaz de sécurité', m: 'électrovanne gaz détection coupure réarmement manuel chaufferie',
      el: {
        d: ['detect', 600, 120, { on: 1, k: 'gaz' }],
        v: ['v2', 300, 230, { n: 1 }],
        t: ['tu', [80, 230, 265, 230], { c: 'gz', v: 1 }],
        t2: ['tu', [335, 230, 720, 230], { c: 'gz', v: 1 }],
        w: ['fi', [600, 150, 600, 180, 300, 180, 300, 210], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Ouverte en service', 'L’électrovanne de coupure est maintenue ouverte tant que tout est normal.', 'La vanne reste ouverte quand tout va bien.', {}],
        ['Détection', 'Gaz détecté, arrêt d’urgence ou coupure de courant : elle se ferme et coupe le gaz de la chaufferie.', 'Si du gaz est détecté, elle se ferme aussitôt.', { d: { a: 1 }, v: { n: 0 }, t2: { v: 0 }, w: { v: 0 } }],
        ['Réarmement', 'Réarmement manuel après levée de doute et recherche de la cause.', 'On la réarme à la main après avoir trouvé la cause.', { d: { a: 0 } }],
      ],
    },
    {
      id: 'brulure-ecs', t: 'Le risque de brûlure', m: 'brûlure eau chaude 50 °C temps enfants mitigeur',
      el: {
        r: ['robi', 300, 160, { on: 1 }],
        g: ['goutte', 300, 230, { on: 1, n: 3, h: 60, c: '#E0452F' }],
        th: ['thermo', 520, 200, { n: 65 }],
        j: ['jauge', 520, 360, { w: 260, n: 0.95, t: 'Brûlure en 2 s' }],
      },
      e: [
        ['Une question de temps', 'À 65 °C, une brûlure grave survient en quelques secondes ; à 50 °C, en plusieurs minutes.', 'L’eau très chaude brûle en quelques secondes.', {}],
        ['Les personnes exposées', 'Enfants et personnes âgées réagissent moins vite : limiter la température aux points de puisage.', 'Les enfants et les personnes âgées sont plus exposés.', {}],
        ['La solution', 'Produire chaud pour l’hygiène, distribuer limité à 50 °C dans les salles de bains grâce aux mitigeurs.', 'Un mitigeur limite la température au robinet.', { th: { n: 45 }, g: { c: '#69B7E8' }, j: { n: 0.1, t: 'Pas de brûlure' } }],
      ],
    },
    {
      id: 'amiante-chaufferie', t: 'Le risque amiante', m: 'amiante calorifuge tresse joint chaudière ancienne repérage',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'ch', w: 34 }],
        pa: ['part', 400, 230, { on: 1, w: 200, h: 30, n: 0.4, c: '#E8E2D5' }],
        b: ['boite', 400, 360, { w: 280, h: 40, t: 'Repérage avant travaux' }],
      },
      e: [
        ['Où le trouver', 'Calorifuges anciens, tresses de chaudière, joints, flocages : l’amiante est fréquente dans les installations anciennes.', 'Les vieilles installations peuvent contenir de l’amiante.', {}],
        ['Le danger', 'Les fibres inhalées provoquent des maladies graves, parfois des décennies plus tard.', 'Respirer ces fibres est très dangereux.', {}],
        ['La règle', 'Consulter le repérage avant travaux, ne pas intervenir sur un matériau suspect sans formation et protections adaptées.', 'On vérifie le diagnostic avant de toucher à quoi que ce soit.', {}],
      ],
    },
    {
      id: 'consignation-hydraulique', t: 'Consigner un circuit hydraulique', m: 'consignation hydraulique vanne isolement vidange pression résiduelle',
      el: {
        v1: ['van', 200, 230, { n: 1 }],
        v2: ['van', 600, 230, { n: 1 }],
        t: ['tu', [80, 230, 720, 230], { c: 'ch', v: 1 }],
        m: ['mano', 400, 120, { n: 2, mx: 4 }],
        th: ['thermo', 400, 330, { n: 80 }],
      },
      e: [
        ['Isoler', 'Fermer les vannes de part et d’autre de l’organe à démonter et les condamner.', 'On ferme et on bloque les vannes de chaque côté.', { v1: { n: 0 }, v2: { n: 0 }, t: { v: 0 } }],
        ['Dépressuriser et refroidir', 'Vidanger le tronçon, vérifier l’absence de pression et laisser refroidir : l’eau à 80 °C sous pression brûle gravement.', 'On vide et on laisse refroidir pour éviter les brûlures.', { m: { n: 0 }, th: { n: 35 } }],
        ['Arrêter les pompes', 'Consigner électriquement les circulateurs concernés.', 'On coupe aussi les pompes.', {}],
      ],
    },
    {
      id: 'gaz-propane', t: 'Le propane, plus lourd que l’air', m: 'propane gpl densité sous-sol accumulation point bas',
      el: {
        pi: ['piece', 400, 240, { w: 540, h: 300, t: 'Sous-sol' }],
        g: ['gaz', 400, 350, { on: 1, n: 0.6, c: '#C9D96A', t: 'Propane' }],
        cu: ['cuve', 700, 330, { n: 0.6, c: 'gz', s: 0.7 }],
        d: ['detect', 250, 360, { on: 1, k: 'gaz' }],
      },
      e: [
        ['Il descend', 'Le propane est plus lourd que l’air : en cas de fuite, il s’accumule au sol et dans les points bas.', 'Le propane coule vers le sol en cas de fuite.', {}],
        ['Le danger des sous-sols', 'Caves, fosses et regards peuvent se remplir d’un mélange explosif.', 'Il peut s’accumuler dans les caves.', {}],
        ['Les précautions', 'Pas d’appareil propane en sous-sol sans dispositions spécifiques, détecteurs placés bas.', 'On place les détecteurs près du sol.', { $r: [['d', 'Détecteur bas']] }],
      ],
    },
    {
      id: 'arret-urgence', t: 'L’arrêt d’urgence de chaufferie', m: 'arrêt urgence coup de poing coupure électrique brûleur',
      el: {
        b: ['boite', 160, 220, { w: 80, h: 80, t: 'STOP', c: '#E0452F' }],
        c1: ['chaud', 400, 230, { on: 1, k: 'gaz', s: 0.8 }],
        c2: ['chaud', 600, 230, { on: 1, k: 'gaz', s: 0.8 }],
        f: ['fi', [200, 220, 340, 220], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Hors du local', 'Un arrêt d’urgence situé à l’extérieur de la chaufferie coupe l’alimentation des brûleurs.', 'Un gros bouton à l’extérieur arrête tout.', {}],
        ['L’action', 'Coupure immédiate des brûleurs et de l’électrovanne gaz.', 'Les brûleurs s’arrêtent immédiatement.', { c1: { on: 0 }, c2: { on: 0 }, f: { v: 0 } }],
        ['L’accessibilité', 'Signalé, dégagé, connu des occupants et des secours.', 'Il doit être visible et accessible.', {}],
      ],
    },
    {
      id: 'protection-auditive', t: 'Le bruit en chaufferie', m: 'bruit chaufferie protection auditive décibels exposition',
      el: {
        c: ['chaud', 260, 240, { on: 1, k: 'fioul' }],
        o: ['onda', 420, 200, { on: 1, w: 140, c: '#E0452F' }],
        p: ['perso', 600, 280, { n: 0.5 }],
        e: ['ecran', 600, 140, { t: '88 dB(A)' }],
      },
      e: [
        ['Une exposition', 'Brûleurs, pompes et ventilateurs peuvent dépasser 85 dB(A) : au-delà, l’exposition prolongée abîme l’audition.', 'Le bruit d’une chaufferie peut abîmer l’audition.', {}],
        ['Se protéger', 'Bouchons ou casque dès que le niveau l’exige.', 'On porte des protections auditives.', {}],
        ['Réduire à la source', 'Silencieux de brûleur, capotages, supports antivibratiles.', 'On peut aussi réduire le bruit des machines.', { o: { on: 0 }, e: { t: '72 dB(A)' } }],
      ],
    },
    {
      id: 'espace-confine', t: 'Les espaces confinés', m: 'espace confiné regard fosse cuve atmosphère détecteur multigaz',
      el: {
        sl: ['sol', 400, 330, { w: 800, h: 240 }],
        c: ['cuve', 400, 330, { n: 0.1, c: 'bo', s: 1.6 }],
        g: ['gaz', 400, 300, { on: 1, n: 0.5, c: '#8E9E6A', t: 'H₂S' }],
        d: ['detect', 600, 120, { on: 1, k: 'gaz' }],
        p: ['perso', 260, 160, { n: 0.5 }],
      },
      e: [
        ['Un piège', 'Regards, fosses, cuves : l’air peut manquer d’oxygène ou contenir des gaz toxiques sans aucun signe.', 'Dans une fosse ou une cuve, l’air peut être mortel.', {}],
        ['Mesurer avant d’entrer', 'Contrôler l’atmosphère au détecteur multigaz, ventiler.', 'On mesure l’air avant d’entrer.', {}],
        ['Jamais seul', 'Surveillant à l’extérieur, moyens de secours prêts, autorisation de travail.', 'On n’y entre jamais seul.', {}],
      ],
    },
  ],
};
