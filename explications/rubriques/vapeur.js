// Rubrique : vapeur et condensats.
export default {
  id: 'vapeur',
  titre: 'Vapeur',
  icone: 'gauge',
  resume: 'Production de vapeur, purgeurs, condensats, détente et sécurité.',
  fiches: [
    {
      id: 'vapeur-principe', t: 'Chauffer à la vapeur', m: 'vapeur chauffage principe condensation chaleur latente',
      el: {
        h: ['chaud', 160, 260, { on: 1, k: 'gaz', s: 0.7 }],
        v: ['tu', [230, 200, 620, 200], { c: 'ti', v: 1 }],
        c: ['tu', [620, 320, 230, 320], { c: 'va', v: 1 }],
        e: ['ech', 660, 260, { on: 1 }],
      },
      e: [
        ['Produire', 'La chaudière vaporise l’eau ; la vapeur part seule vers les utilisations.', 'La chaudière transforme l’eau en vapeur.', {}],
        ['Céder la chaleur', 'Dans l’échangeur, la vapeur se condense et cède sa chaleur latente, très importante.', 'La vapeur redevient eau en donnant beaucoup de chaleur.', { $r: [['e', 'Condensation']] }],
        ['Les condensats', 'L’eau condensée retourne à la bâche de la chaudière.', 'L’eau revient à la chaudière.', { $r: [['c', 'Condensats']] }],
      ],
    },
    {
      id: 'purgeur-vapeur', t: 'Le purgeur de vapeur', m: 'purgeur vapeur flotteur thermodynamique condensats perte',
      el: {
        p: ['purg', 400, 230, { on: 1, s: 1.6 }],
        a: ['tu', [120, 230, 350, 230], { c: 'ti', v: 1 }],
        b: ['tu', [450, 230, 680, 230], { c: 'va', v: 1 }],
        g: ['goutte', 400, 300, { on: 1 }],
      },
      e: [
        ['Son rôle', 'Laisser passer les condensats et l’air, retenir la vapeur.', 'Il laisse sortir l’eau mais pas la vapeur.', {}],
        ['Différents types', 'À flotteur, thermostatique ou thermodynamique selon l’usage.', 'Il en existe plusieurs sortes.', {}],
        ['Purgeur fuyard', 'Bloqué ouvert, il laisse fuir la vapeur : pertes importantes. Bloqué fermé, l’échangeur se noie.', 'Un purgeur défaillant gaspille de la vapeur ou bloque le chauffage.', { p: { a: 1 }, b: { c: 'ti' } }],
      ],
    },
    {
      id: 'coup-belier-vapeur', t: 'Coup de bélier vapeur', m: 'coup bélier vapeur condensats accumulés tuyauterie pente purge',
      el: {
        t: ['tu', [100, 200, 700, 200], { c: 'ti', v: 1 }],
        e: ['goutte', 400, 220, { on: 1 }],
        o: ['onda', 400, 140, { w: 200 }],
      },
      e: [
        ['Des condensats stagnent', 'Un point bas sans purge accumule de l’eau dans la conduite vapeur.', 'De l’eau s’accumule dans le tuyau de vapeur.', {}],
        ['Le choc', 'La vapeur projette ce bouchon d’eau à grande vitesse : coups violents, risque de rupture.', 'La vapeur projette l’eau : gros coups dans les tuyaux.', { $r: [['o', 'Choc']] }],
        ['Prévenir', 'Pente vers les points de purge, purgeurs, mise en chauffe lente.', 'On incline les tuyaux et on purge l’eau.', { o: { hid: 1 }, e: { on: 0 } }],
      ],
    },
    {
      id: 'detente-vapeur', t: 'Détendre la vapeur', m: 'détendeur vapeur basse pression température utilisation',
      el: {
        r: ['reduc', 380, 260, { n: 0.5, s: 1.6 }],
        m1: ['mano', 200, 130, { n: 8, mx: 16, t: 'bar' }],
        m2: ['mano', 560, 130, { n: 2, mx: 16, t: 'bar' }],
        a: ['tu', [100, 260, 320, 260], { c: 'ti', v: 1 }],
        b: ['tu', [440, 260, 700, 260], { c: 'ti', v: 1 }],
        s: ['soup', 640, 200, { on: 0 }],
      },
      e: [
        ['Transporter haute pression', 'La vapeur circule à haute pression : conduites plus petites.', 'La vapeur voyage à haute pression.', {}],
        ['Utiliser basse pression', 'Un détendeur abaisse la pression près de l’utilisation : la température baisse aussi.', 'Près de l’utilisation, on baisse la pression.', {}],
        ['Protéger', 'Une soupape en aval protège contre une défaillance du détendeur.', 'Une soupape protège si le détendeur lâche.', {}],
      ],
    },
    {
      id: 'bache-alimentaire', t: 'La bâche alimentaire', m: 'bâche alimentaire condensats dégazage eau appoint chaudière vapeur',
      el: {
        b: ['bal', 300, 230, { k: 'tampon', n: 0.6, s: 1.2 }],
        c: ['tu', [700, 160, 380, 160], { c: 'va', v: 1 }],
        p: ['pomp', 300, 380, { on: 1, v: 1 }],
        g: ['bulles', 300, 130, { on: 1, w: 60, h: 20 }],
      },
      e: [
        ['Récupérer les condensats', 'Les condensats chauds reviennent dans la bâche : eau déjà traitée et chaude.', 'L’eau chaude récupérée revient dans un réservoir.', {}],
        ['Dégazer', 'Chauffée, l’eau libère l’oxygène qui corroderait la chaudière.', 'L’eau y est débarrassée de son oxygène.', { $r: [['g', 'Dégazage']] }],
        ['Alimenter', 'Une pompe alimente la chaudière selon le niveau.', 'Une pompe renvoie l’eau à la chaudière.', {}],
      ],
    },
    {
      id: 'niveau-chaudiere-vapeur', t: 'Le niveau d’eau de la chaudière vapeur', m: 'niveau eau chaudière vapeur sécurité manque eau électrode',
      el: {
        c: ['bal', 400, 230, { k: 'tampon', n: 0.6, s: 1.5 }],
        s: ['sond', 560, 200, {}],
        a: ['auto', 640, 360, { on: 1, t: 'Niveau OK' }],
      },
      e: [
        ['Indispensable', 'Le foyer doit toujours être noyé : un manque d’eau détruit la chaudière.', 'La chaudière doit toujours avoir assez d’eau.', {}],
        ['Régulation', 'Des sondes commandent la pompe alimentaire.', 'Des sondes déclenchent le remplissage.', {}],
        ['Sécurité manque d’eau', 'Au niveau très bas, le brûleur est coupé et verrouillé.', 'S’il manque d’eau, le brûleur se coupe.', { c: { n: 0.2, a: 1 }, a: { t: 'Manque d’eau', a: 1 } }],
      ],
    },
    {
      id: 'traitement-eau-vapeur', t: 'Traiter l’eau d’une chaudière vapeur', m: 'traitement eau vapeur adoucisseur purge déconcentration',
      el: {
        a: ['adouc', 200, 230, { on: 1, n: 0.6 }],
        c: ['bal', 460, 230, { k: 'tampon', n: 0.6 }],
        p: ['tu', [520, 330, 700, 330], { c: 'va', v: 1 }],
        x: ['cadran', 640, 160, { n: 0.5, t: 'µS/cm' }],
      },
      e: [
        ['Adoucir', 'L’eau d’appoint est adoucie pour éviter le tartre.', 'L’eau est adoucie pour éviter le calcaire.', {}],
        ['La concentration monte', 'La vapeur part pure : les sels restent et se concentrent.', 'Les sels restent dans la chaudière et s’accumulent.', { x: { n: 0.8, a: 1 } }],
        ['Déconcentrer', 'Une purge régulée évacue une partie de l’eau selon la conductivité.', 'On purge régulièrement un peu d’eau.', { x: { n: 0.5, a: 0 } }],
      ],
    },
    {
      id: 'vapeur-saturee-surchauffee', t: 'Vapeur saturée ou surchauffée', m: 'vapeur saturée surchauffée humide titre turbine',
      el: {
        g: ['graph', 380, 210, { w: 440, h: 240, pts: [0.1, 0.4, 0.4, 0.4, 0.75, 0.95], xl: 'énergie', yl: 'T' }],
        th: ['thermo', 700, 210, { n: 180 }],
        g2: ['goutte', 700, 370, { on: 1 }],
      },
      e: [
        ['Saturée', 'En contact avec l’eau, à température d’ébullition : idéale pour chauffer.', 'La vapeur saturée est idéale pour chauffer.', { g: { m: 0.5 } }],
        ['Humide', 'Elle contient des gouttelettes : moins d’énergie et érosion.', 'Si elle contient des gouttes, elle est moins efficace.', {}],
        ['Surchauffée', 'Chauffée au-delà de l’ébullition : utilisée pour les turbines.', 'Chauffée davantage, elle fait tourner des turbines.', { g: { m: 0.9 } }],
      ],
    },
    {
      id: 'calorifuge-vapeur', t: 'Calorifuger la vapeur', m: 'calorifuge vapeur pertes vannes jaquette',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ti', v: 1, w: 18 }],
        v: ['van', 400, 230, { n: 1, s: 1.2 }],
        th: ['thermo', 400, 110, { n: 160 }],
      },
      e: [
        ['Des pertes énormes', 'Une conduite vapeur nue perd beaucoup et produit des condensats.', 'Un tuyau de vapeur nu perd beaucoup de chaleur.', { th: { a: 1 } }],
        ['Calorifuger tout', 'Y compris les vannes et brides avec des jaquettes démontables.', 'On isole aussi les vannes avec des housses.', { th: { a: 0 } }],
        ['Sécurité', 'Les surfaces nues dépassent largement 100 °C : risque de brûlure grave au contact.', 'Les surfaces non isolées brûlent.', {}],
      ],
    },
    {
      id: 'vapeur-humidification', t: 'Humidifier avec de la vapeur', m: 'humidificateur vapeur électrodes cylindre centrale traitement air',
      el: {
        h: ['humi', 300, 230, { on: 1 }],
        g: ['ga', [380, 230, 700, 230], { c: 'so', v: 1 }],
        x: ['multi', 600, 120, { t: '45 % HR' }],
      },
      e: [
        ['Produire de la vapeur', 'Un cylindre à électrodes ou à résistances produit de la vapeur propre.', 'Un appareil produit de la vapeur.', {}],
        ['L’injecter', 'Une rampe la diffuse dans la gaine de soufflage.', 'Elle est soufflée dans l’air.', {}],
        ['Entretien', 'Le cylindre s’entartre : remplacement ou nettoyage régulier.', 'Le cylindre doit être changé régulièrement.', { h: { a: 1 } }],
      ],
    },
    {
      id: 'reevaporation-condensats', t: 'La revaporisation des condensats', m: 'revaporisation flash condensats détente récupération',
      el: {
        b: ['bal', 400, 230, { k: 'tampon', n: 0.4, s: 1.2 }],
        a: ['tu', [100, 300, 330, 300], { c: 'va', v: 1 }],
        v: ['tu', [400, 140, 400, 80, 700, 80], { c: 'ti', v: 1 }],
      },
      e: [
        ['Le phénomène', 'Des condensats sous pression détendus se revaporisent en partie.', 'L’eau chaude sous pression se retransforme en partie en vapeur.', {}],
        ['Récupérer', 'Un ballon de revaporisation récupère cette vapeur basse pression.', 'On récupère cette vapeur.', {}],
        ['Gain', 'Énergie réutilisée au lieu d’un panache perdu à l’évent.', 'On évite de gaspiller cette énergie.', {}],
      ],
    },
    {
      id: 'soupape-vapeur', t: 'La soupape de chaudière vapeur', m: 'soupape sûreté vapeur tarage échappement essai',
      el: {
        s: ['soup', 400, 160, { on: 0, s: 1.6 }],
        c: ['bal', 400, 320, { k: 'tampon', n: 0.6 }],
        m: ['mano', 620, 200, { n: 9, mx: 12, t: 'bar' }],
      },
      e: [
        ['Dernier rempart', 'Elle s’ouvre si la pression dépasse le tarage, quoi qu’il arrive.', 'Elle s’ouvre si la pression devient trop forte.', {}],
        ['Évacuer en sécurité', 'Échappement dirigé vers un lieu sûr.', 'La vapeur part vers un endroit sans danger.', { s: { on: 1 }, m: { n: 11, a: 1 } }],
        ['Contrôles', 'Essais et vérifications périodiques réglementaires.', 'Elle est vérifiée régulièrement.', { s: { on: 0 }, m: { n: 8, a: 0 } }],
      ],
    },
    {
      id: 'vapeur-vers-eau-chaude', t: 'Passer de la vapeur à l’eau chaude', m: 'conversion vapeur eau chaude échangeur sous-station réseau',
      el: {
        e: ['ech', 400, 230, { on: 1, s: 1.4 }],
        a: ['tu', [100, 180, 340, 180], { c: 'ti', v: 1 }],
        b: ['tu', [460, 180, 700, 180], { c: 'ch', v: 1 }],
        c: ['tu', [700, 290, 460, 290], { c: 'fr', v: 1 }],
      },
      e: [
        ['Une transformation fréquente', 'Beaucoup de réseaux et de sites passent de la vapeur à l’eau chaude.', 'Beaucoup d’installations abandonnent la vapeur.', {}],
        ['Les gains', 'Moins de pertes, plus de purgeurs ni de traitement lourd, températures plus basses.', 'Moins de pertes et moins d’entretien.', {}],
        ['La transition', 'Des échangeurs vapeur/eau desservent d’abord les circuits secondaires.', 'Des échangeurs font la transition.', {}],
      ],
    },
    {
      id: 'vapeur-securite-brulures', t: 'Les dangers de la vapeur', m: 'danger vapeur brûlure invisible fuite consignation',
      el: {
        t: ['tu', [100, 230, 500, 230], { c: 'ti', v: 1 }],
        g: ['gaz', 560, 230, { on: 1, n: 0.4, c: '#D9D9D9', t: 'Invisible' }],
        p: ['perso', 700, 300, { n: 0.5 }],
      },
      e: [
        ['Invisible', 'Une fuite de vapeur sèche est invisible près de l’orifice.', 'Une fuite de vapeur peut être invisible.', {}],
        ['Brûlures graves', 'La condensation sur la peau cède toute la chaleur latente.', 'La vapeur brûle très gravement.', { p: { a: 1 } }],
        ['Consigner', 'Isoler, purger, dépressuriser avant toute intervention.', 'On coupe et on purge avant d’intervenir.', { t: { v: 0 }, g: { on: 0 }, p: { a: 0 } }],
      ],
    },
    {
      id: 'vapeur-condensats-retour-pompe', t: 'Relever les condensats', m: 'pompe condensats relevage ballon automatique vapeur motrice',
      el: {
        b: ['bal', 250, 280, { k: 'tampon', n: 0.6 }],
        p: ['pomp', 400, 360, { on: 1, v: 1 }],
        t: ['tu', [440, 360, 600, 360, 600, 120, 700, 120], { c: 'va', v: 1 }],
      },
      e: [
        ['Un retour en hauteur', 'Quand la bâche est plus haute, les condensats doivent être relevés.', 'Parfois l’eau doit remonter.', {}],
        ['La pompe à condensats', 'Elle supporte des eaux chaudes proches de l’ébullition.', 'Une pompe spéciale supporte l’eau très chaude.', {}],
        ['Le risque de cavitation', 'Hauteur d’eau suffisante à l’aspiration indispensable.', 'Elle doit être bien alimentée.', {}],
      ],
    },
    {
      id: 'vapeur-isolement-fuite-cout', t: 'Le coût d’une fuite de vapeur', m: 'fuite vapeur coût perte orifice kg/h',
      el: {
        t: ['tu', [100, 230, 400, 230], { c: 'ti', v: 1 }],
        g: ['gaz', 460, 230, { on: 1, n: 0.5, c: '#D9D9D9' }],
        j: ['jauge', 620, 350, { w: 220, n: 0.7, t: 'Pertes' }],
      },
      e: [
        ['Un petit trou', 'Un orifice de quelques millimètres laisse passer des kilos de vapeur par heure.', 'Un petit trou laisse échapper beaucoup de vapeur.', {}],
        ['Toute l’année', 'Sur des milliers d’heures, la perte devient considérable.', 'Sur une année, cela coûte cher.', { j: { n: 0.9, a: 1 } }],
        ['Réparer vite', 'Campagnes régulières de détection et réparation.', 'On répare les fuites rapidement.', { g: { on: 0 }, j: { n: 0.1, a: 0 } }],
      ],
    },
  ],
};
