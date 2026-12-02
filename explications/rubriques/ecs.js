// Rubrique : eau chaude sanitaire.
export default {
  id: 'ecs',
  titre: 'Eau chaude sanitaire',
  icone: 'drop',
  resume: 'Ballons, stratification, légionelles, bouclage, mitigeurs et modes de production.',
  fiches: [
    {
      id: 'ballon-serpentin', t: 'Le ballon à serpentin', m: 'ballon accumulation serpentin échangeur primaire ecs',
      el: {
        b: ['bal', 400, 240, { n: 0.3, k: 'ecs', s: 1.3 }],
        p: ['tu', [120, 300, 340, 300], { c: 'ch', v: 1 }],
        pr: ['tu', [340, 360, 120, 360], { c: 'ti', v: 1 }],
        ef: ['tu', [700, 380, 470, 380], { c: 'ef', v: 1 }],
        es: ['tu', [470, 120, 700, 120], { c: 'ecs', v: 1 }],
      },
      e: [
        ['Le primaire chauffe', 'L’eau de chauffage circule dans un serpentin au bas du ballon, sans se mélanger avec l’eau sanitaire.', 'L’eau de la chaudière chauffe le ballon à travers un tube en spirale.', { $r: [['p', 'Eau de chauffage']] }],
        ['Le stock monte en température', 'La chaleur passe à travers la paroi du serpentin et l’eau sanitaire stockée se réchauffe jusqu’à la consigne.', 'Petit à petit, toute l’eau du ballon devient chaude.', { b: { n: 0.9 } }],
        ['Puisage', 'L’eau froide entre en bas, l’eau chaude est puisée en haut. Le stock couvre les pointes de consommation.', 'Quand vous ouvrez un robinet, l’eau chaude sort par le haut.', { $r: [['es', 'Eau chaude'], ['ef', 'Eau froide']] }],
      ],
    },
    {
      id: 'stratification', t: 'La stratification', m: 'stratification couches chaude froide densité ballon brassage',
      el: {
        b: ['bal', 300, 240, { n: 0.6, s: 1.4 }],
        th1: ['thermo', 520, 140, { n: 60 }],
        th2: ['thermo', 620, 260, { n: 35 }],
        th3: ['thermo', 720, 360, { n: 15 }],
      },
      e: [
        ['Des couches', 'L’eau chaude, moins dense, reste en haut ; l’eau froide reste en bas. Le ballon se comporte comme un empilement de couches.', 'L’eau chaude reste en haut, l’eau froide en bas.', {}],
        ['Une ressource', 'Une bonne stratification permet de puiser de l’eau chaude même quand le ballon n’est qu’à moitié chauffé.', 'Même à moitié chauffé, le ballon donne encore de l’eau chaude.', {}],
        ['Ce qui la détruit', 'Arrivée d’eau froide à grande vitesse, recirculation mal piquée : le brassage mélange tout et donne de l’eau tiède.', 'Si l’eau est trop brassée, tout devient tiède.', { th1: { n: 38 }, th2: { n: 37 }, th3: { n: 36 } }],
      ],
    },
    {
      id: 'legionelle', t: 'Les légionelles', m: 'légionelle légionellose bactérie 50 °C 60 °C température choc',
      el: {
        b: ['bal', 220, 240, { n: 0.5, s: 1.2 }],
        pa: ['part', 220, 300, { w: 60, h: 60, n: 0.8, c: '#D9302F' }],
        th: ['thermo', 420, 230, { n: 35 }],
        d: ['robi', 640, 190, { on: 1 }],
        dg: ['goutte', 640, 260, { on: 1, n: 3, h: 60 }],
      },
      e: [
        ['Où elles se développent', 'Les légionelles prolifèrent entre 25 et 45 °C dans l’eau stagnante, les dépôts et les bras morts.', 'Ces bactéries aiment l’eau tiède qui stagne.', {}],
        ['Le risque', 'Le danger vient de l’inhalation de fines gouttelettes (douche) d’une eau contaminée.', 'On se contamine en respirant les fines gouttes de la douche.', { $r: [['dg', 'Aérosols']] }],
        ['La prévention', 'Production à au moins 55-60 °C, distribution au-dessus de 50 °C, bouclage équilibré, pas de bras morts, entretien et purge des points peu utilisés.', 'On garde l’eau bien chaude et on évite l’eau qui stagne.', { th: { n: 60 }, pa: { on: 0 }, b: { n: 0.9 } }],
      ],
    },
    {
      id: 'bouclage-ecs', t: 'Le bouclage d’eau chaude', m: 'bouclage ecs circulateur boucle attente eau chaude pertes',
      el: {
        b: ['bal', 140, 260, { n: 0.9 }],
        d: ['tu', [190, 170, 680, 170, 680, 230], { c: 'ecs', v: 1 }],
        r: ['tu', [680, 300, 680, 340, 190, 340], { c: 'ecs', v: 0.8 }],
        p: ['pomp', 420, 340, { on: 1 }],
        ro: ['robi', 560, 210, { on: 1 }],
      },
      e: [
        ['Sans bouclage', 'L’eau reste dans le tuyau et refroidit : au robinet, il faut laisser couler longtemps avant d’avoir de l’eau chaude.', 'Sans boucle, on attend longtemps l’eau chaude au robinet.', { p: { on: 0 }, d: { v: 0 }, r: { v: 0 } }],
        ['Avec bouclage', 'Un petit circulateur fait tourner l’eau en permanence : l’eau chaude arrive presque immédiatement.', 'Avec une boucle, l’eau chaude arrive tout de suite.', { p: { on: 1 }, d: { v: 1 }, r: { v: 0.8 } }],
        ['Le coût', 'La boucle perd de la chaleur en permanence : calorifuger, équilibrer et programmer le circulateur selon les règles sanitaires.', 'La boucle consomme un peu : on isole bien les tuyaux.', {}],
      ],
    },
    {
      id: 'mitigeur-thermostatique', t: 'Le mitigeur thermostatique', m: 'mitigeur thermostatique anti-brûlure cire élément mélange',
      el: {
        m: ['v3', 400, 230, { n: 0.5, s: 1.6 }],
        c: ['tu', [80, 180, 400, 180, 400, 195], { c: 'ecs', v: 1 }],
        f: ['tu', [80, 300, 400, 300, 400, 265], { c: 'ef', v: 1 }],
        s: ['tu', [435, 230, 720, 230], { c: 'ti', v: 1 }],
        th: ['sond', 600, 180, { n: 40 }],
      },
      e: [
        ['Mélanger chaud et froid', 'Le mitigeur mélange l’eau chaude et l’eau froide pour délivrer une température réglée.', 'Le mitigeur mélange eau chaude et eau froide pour la bonne température.', {}],
        ['Il s’adapte tout seul', 'Un élément thermostatique (cire) se dilate et ajuste le mélange si la pression ou la température d’arrivée varient.', 'Si l’eau chaude devient plus chaude, il ajoute de l’eau froide tout seul.', { c: { c: 'ch' }, m: { n: 0.35 }, th: { n: 40 } }],
        ['Anti-brûlure', 'Coupure de l’eau froide : l’eau chaude est coupée aussi. Il permet de stocker chaud (anti-légionelles) et distribuer sans brûlure.', 'Si l’eau froide manque, il coupe l’eau chaude pour éviter de vous brûler.', { f: { v: 0 }, c: { v: 0 }, s: { v: 0 }, $r: [['m', 'Sécurité']] }],
      ],
    },
    {
      id: 'chauffe-eau-electrique', t: 'Le chauffe-eau électrique', m: 'cumulus chauffe-eau électrique résistance thermostat heures creuses',
      el: {
        b: ['bal', 300, 240, { n: 0.4, s: 1.3 }],
        r: ['fi', [80, 340, 280, 340], { c: 'L' }],
        t: ['boite', 300, 400, { w: 120, h: 30, t: 'Résistance' }],
        h: ['horl', 600, 120, { on: 1 }],
        c: ['cptE', 600, 300, { t: 'HC' }],
      },
      e: [
        ['La résistance', 'Une résistance électrique immergée chauffe l’eau, un thermostat coupe à la consigne (souvent 55 à 65 °C).', 'Une résistance chauffe l’eau comme une bouilloire.', { r: { v: 1 }, t: { on: 1 }, b: { n: 0.9 } }],
        ['Heures creuses', 'Le contacteur heures creuses n’autorise la chauffe que la nuit, quand le kWh est moins cher.', 'Il chauffe la nuit, quand l’électricité coûte moins cher.', {}],
        ['Le calcaire', 'Le tartre isole la résistance qui surchauffe et casse : détartrage et contrôle de l’anode tous les 2 à 3 ans.', 'Le calcaire abîme la résistance : on détartre régulièrement.', { $r: [['t', 'Tartre']] }],
      ],
    },
    {
      id: 'anode-magnesium', t: 'L’anode du ballon', m: 'anode magnésium titane corrosion cuve acier émaillé sacrificielle',
      el: {
        b: ['bal', 300, 240, { n: 0.8, s: 1.3 }],
        a: ['pot', 300, 230, { n: 0.2, k: 'mag', s: 0.8 }],
        pa: ['part', 300, 240, { w: 30, h: 90, n: 0.3, c: '#9E9E9E' }],
        x: ['boite', 600, 240, { w: 220, h: 60, t: 'Anode usée :\ncorrosion de la cuve', hid: 1 }],
      },
      e: [
        ['Une pièce qui se sacrifie', 'Dans une cuve en acier émaillé, l’anode en magnésium se corrode à la place de l’acier aux défauts d’émail.', 'Une tige en métal s’use à la place de la cuve pour la protéger.', { pa: { on: 1 } }],
        ['Elle s’use', 'L’anode diminue avec le temps, plus vite avec une eau adoucie ou agressive.', 'Avec le temps, cette tige disparaît.', { pa: { on: 0 } }],
        ['Contrôler', 'Contrôle tous les 2 ans environ, remplacement si elle est consommée. Sinon la cuve perce. Les anodes à courant imposé ne s’usent pas.', 'On la vérifie et on la change pour que le ballon ne perce pas.', { x: { hid: 0 } }],
      ],
    },
    {
      id: 'groupe-securite', t: 'Le groupe de sécurité', m: 'groupe sécurité 7 bar ballon dilatation goutte siphon',
      el: {
        b: ['bal', 260, 220, { n: 0.9, s: 1.2 }],
        g: ['soup', 500, 300, { on: 0 }],
        ef: ['tu', [720, 300, 530, 300], { c: 'ef', v: 1 }],
        l: ['tu', [470, 300, 320, 300], { c: 'ef', v: 1 }],
        gt: ['goutte', 500, 360, { on: 0, n: 2, h: 40 }],
        m: ['mano', 620, 180, { n: 5, mx: 10 }],
      },
      e: [
        ['Sur l’arrivée d’eau froide', 'Le groupe de sécurité réunit robinet d’arrêt, clapet anti-retour et soupape tarée à 7 bar.', 'Cet organe protège le ballon sur l’arrivée d’eau froide.', {}],
        ['La dilatation', 'En chauffant, l’eau se dilate : le clapet empêche le retour vers le réseau, la soupape évacue le surplus. Quelques gouttes pendant la chauffe sont normales.', 'Quand l’eau chauffe, elle gonfle : quelques gouttes s’échappent, c’est normal.', { g: { on: 1 }, gt: { on: 1 }, m: { n: 7 } }],
        ['L’entretenir', 'Manœuvrer la soupape chaque mois. Un écoulement permanent signale une pression réseau trop haute (poser un réducteur) ou un siège entartré.', 'Il faut actionner la manette chaque mois.', { g: { on: 0 }, gt: { on: 0 }, m: { n: 3 } }],
      ],
    },
    {
      id: 'ecs-instantanee', t: 'La production instantanée', m: 'instantanée micro accumulation chaudière mixte plaques débit',
      el: {
        c: ['chaud', 240, 230, { on: 0, k: 'gaz' }],
        e: ['ech', 460, 230, { on: 0 }],
        f: ['tu', [720, 330, 500, 330], { c: 'ef', v: 0 }],
        s: ['tu', [500, 130, 720, 130], { c: 'ecs', v: 0 }],
        r: ['robi', 680, 200, { on: 0 }],
      },
      e: [
        ['Au repos', 'Pas de stock : l’eau est chauffée au moment où elle passe.', 'Ici, l’eau est chauffée seulement quand vous en avez besoin.', {}],
        ['Ouverture du robinet', 'Le débit est détecté : le brûleur démarre à pleine puissance et l’échangeur à plaques chauffe l’eau qui traverse.', 'Quand vous ouvrez le robinet, la chaudière s’allume.', { r: { on: 1 }, c: { on: 1 }, e: { on: 1 }, f: { v: 1 }, s: { v: 1 } }],
        ['Les limites', 'Le débit d’eau chaude dépend de la puissance : deux puisages simultanés font chuter la température.', 'Deux douches en même temps peuvent manquer d’eau chaude.', { $r: [['s', 'Débit limité']] }],
      ],
    },
    {
      id: 'chauffe-eau-thermodynamique', t: 'Le chauffe-eau thermodynamique', m: 'chauffe-eau thermodynamique pompe chaleur air ballon cop',
      el: {
        b: ['bal', 400, 270, { n: 0.4, k: 'thermo', s: 1.2 }],
        g1: ['ga', [100, 120, 340, 120], { c: 'ch', v: 1 }],
        g2: ['ga', [460, 120, 700, 120], { c: 'fr', v: 1 }],
        c: ['cptE', 650, 330, { t: '1 kWh' }],
        j: ['jauge', 650, 410, { w: 160, n: 0.3, t: '3 kWh d’eau chaude' }],
      },
      e: [
        ['Prendre la chaleur de l’air', 'Une petite pompe à chaleur au-dessus du ballon capte la chaleur de l’air ambiant ou extérieur.', 'Une pompe à chaleur prend la chaleur de l’air.', {}],
        ['La restituer à l’eau', 'Le condenseur entoure la cuve : pour 1 kWh électrique, environ 2,5 à 3,5 kWh de chaleur dans l’eau.', 'Elle chauffe l’eau en consommant trois fois moins qu’un cumulus.', { b: { n: 0.9 }, j: { n: 0.9 } }],
        ['Bien l’installer', 'Local de plus de 20 m³ ou gainé vers l’extérieur, hors gel. L’air rejeté est refroidi. Appoint électrique pour les pointes.', 'Il faut l’installer dans une pièce assez grande ou le relier à l’extérieur.', { $r: [['g2', 'Air refroidi']] }],
      ],
    },
    {
      id: 'besoin-ecs', t: 'Combien d’eau chaude par jour', m: 'besoin ecs litres jour personne dimensionnement ballon volume',
      el: {
        p1: ['perso', 140, 220, { n: 0.5 }],
        p2: ['perso', 220, 220, { n: 0.5 }],
        p3: ['perso', 300, 220, { n: 0.5, hid: 1 }],
        p4: ['perso', 380, 220, { n: 0.5, hid: 1 }],
        b: ['bal', 600, 240, { n: 0.6, s: 1.1 }],
        j: ['jauge', 600, 420, { w: 200, n: 0.4, t: '100 L/jour à 50 °C' }],
      },
      e: [
        ['Par personne', 'Compter environ 40 à 60 litres d’eau à 50 °C par personne et par jour en logement.', 'Une personne utilise environ 50 litres d’eau chaude par jour.', {}],
        ['Une famille', 'Pour 4 personnes : environ 200 litres par jour. Le ballon est choisi selon ce besoin et le mode de chauffe (heures creuses, appoint).', 'Pour quatre personnes, on prévoit un ballon d’environ 200 litres.', { p3: { hid: 0 }, p4: { hid: 0 }, j: { n: 0.8, t: '200 L/jour' }, b: { s: 1.4 } }],
        ['Les pointes', 'Le volume doit couvrir les pointes (douches du matin) avec la puissance de réchauffage disponible.', 'Le ballon doit tenir les douches du matin.', {}],
      ],
    },
    {
      id: 'retour-eau-chaude', t: 'Ballon et retour froid de chaudière', m: 'priorité ecs vanne inversion chauffage sanitaire chaudière',
      el: {
        c: ['chaud', 160, 230, { on: 1, k: 'cond' }],
        v: ['v3', 380, 230, { n: 1 }],
        b: ['bal', 600, 170, { n: 0.5, s: 0.9 }],
        r: ['rad', 600, 360, { n: 0.2 }],
        a: ['tu', [220, 230, 345, 230], { c: 'ch', v: 1 }],
        bb: ['tu', [380, 195, 380, 150, 560, 150], { c: 'ch', v: 1 }],
        rr: ['tu', [380, 265, 380, 360, 560, 360], { c: 'ch' }],
      },
      e: [
        ['La priorité sanitaire', 'Sur une chaudière mixte avec ballon, une vanne d’inversion envoie toute la puissance vers le ballon quand il demande.', 'Quand le ballon a besoin, toute la chaleur va vers lui.', {}],
        ['Puis le chauffage', 'Ballon satisfait : la vanne bascule vers le chauffage.', 'Ensuite, la chaleur repart vers les radiateurs.', { v: { n: 0 }, bb: { v: 0 }, rr: { v: 1 }, r: { n: 0.9 } }],
        ['Vérifier la vanne', 'Une vanne d’inversion qui fuit en interne réchauffe les radiateurs en été ou chauffe mal le ballon.', 'Si la vanne fuit, les radiateurs chauffent même en été.', { $r: [['v', 'Étanchéité interne']] }],
      ],
    },
    {
      id: 'prepa-ecs-echangeur', t: 'La préparation par échangeur à plaques', m: 'échangeur plaques ecs semi-instantanée collectif primaire secondaire',
      el: {
        e: ['ech', 400, 230, { on: 1 }],
        p1: ['tu', [80, 170, 360, 170], { c: 'ch', v: 1 }],
        p2: ['tu', [360, 290, 80, 290], { c: 'fr', v: 1 }],
        s1: ['tu', [720, 290, 440, 290], { c: 'ef', v: 1 }],
        s2: ['tu', [440, 170, 720, 170], { c: 'ecs', v: 1 }],
        b: ['bal', 650, 360, { n: 0.8, s: 0.6 }],
      },
      e: [
        ['Deux circuits séparés', 'Le primaire chaud (chaufferie, réseau) et l’eau sanitaire circulent à contre-courant de part et d’autre des plaques.', 'Deux circuits d’eau échangent leur chaleur sans se mélanger.', {}],
        ['Production semi-instantanée', 'Un petit ballon tampon sanitaire absorbe les pointes ; l’échangeur réchauffe en continu.', 'Un petit ballon aide à tenir les pics.', {}],
        ['Entretien', 'Le calcaire se dépose côté sanitaire : surveiller l’écart de température et détartrer les plaques.', 'Le calcaire encrasse l’échangeur : on le nettoie régulièrement.', { e: { a: 1 } }],
      ],
    },
    {
      id: 'point-puisage-loin', t: 'Pourquoi l’eau chaude met du temps', m: 'attente eau chaude longueur tuyau volume mort gaspillage',
      el: {
        b: ['bal', 120, 240, { n: 0.9 }],
        t: ['tu', [170, 240, 680, 240], { c: 'fr', v: 1 }],
        r: ['robi', 690, 210, { on: 1 }],
        j: ['jauge', 420, 360, { w: 260, n: 0.2, t: 'Eau froide perdue' }],
      },
      e: [
        ['Le tuyau est plein d’eau froide', 'Avant d’avoir de l’eau chaude, il faut vider l’eau refroidie contenue dans la tuyauterie.', 'Le tuyau est rempli d’eau qui a refroidi.', {}],
        ['Le volume perdu', 'Un tube cuivre de 16 mm intérieur contient environ 0,2 L par mètre : 15 m de distance font 3 L jetés à chaque puisage.', 'Plus le robinet est loin, plus on jette d’eau en attendant.', { t: { c: 'ti' }, j: { n: 0.6, t: '3 L perdus' } }],
        ['Les solutions', 'Rapprocher la production, réduire les diamètres, isoler, installer un bouclage ou un traçage dans les grandes installations.', 'On rapproche le ballon ou on installe une boucle.', { t: { c: 'ecs' }, j: { n: 0.1, t: 'Eau chaude rapide' } }],
      ],
    },
    {
      id: 'choc-thermique', t: 'Le choc thermique anti-légionelles', m: 'choc thermique 70 °C désinfection légionelles purge',
      el: {
        b: ['bal', 240, 240, { n: 0.9, s: 1.2 }],
        th: ['thermo', 420, 220, { n: 55 }],
        pa: ['part', 240, 260, { w: 60, h: 80, n: 0.5, c: '#D9302F' }],
        r: ['robi', 640, 200, { on: 0 }],
        g: ['goutte', 640, 260, { on: 0, n: 3, h: 50 }],
      },
      e: [
        ['Quand on le fait', 'En cas de contamination avérée, on désinfecte par choc thermique, sous procédure et avec information des occupants.', 'En cas de contamination, on chauffe l’eau très fort pour désinfecter.', {}],
        ['Chauffer et purger', 'Montée de la production à 70 °C environ puis écoulement à chaque point de puisage pendant une durée définie.', 'On fait couler l’eau très chaude à chaque robinet.', { th: { n: 70 }, r: { on: 1 }, g: { on: 1 }, pa: { on: 0 } }],
        ['Danger de brûlure', 'Risque de brûlure grave pendant l’opération : signalisation, absence d’usagers, puis analyse de contrôle.', 'Pendant l’opération, attention aux brûlures.', { $r: [['r', 'Brûlure']] }],
      ],
    },
    {
      id: 'ballon-tampon', t: 'Le ballon tampon de chauffage', m: 'ballon tampon chauffage volume inertie pac bois découplage',
      el: {
        b: ['bal', 400, 240, { n: 0.6, k: 'tampon', s: 1.3 }],
        g: ['chaud', 140, 240, { on: 1, k: 'bois', s: 0.8 }],
        r: ['rad', 660, 240, { n: 0.7 }],
        a: ['tu', [200, 180, 345, 180], { c: 'ch', v: 1 }],
        a2: ['tu', [345, 300, 200, 300], { c: 'fr', v: 1 }],
        u: ['tu', [455, 180, 620, 180], { c: 'ch', v: 0.6 }],
        u2: ['tu', [620, 300, 455, 300], { c: 'fr', v: 0.6 }],
      },
      e: [
        ['Pas de l’eau sanitaire', 'Le ballon tampon stocke l’eau du circuit de chauffage, pas l’eau que l’on boit.', 'Ce ballon garde l’eau de chauffage en réserve.', {}],
        ['Encaisser la puissance', 'Une chaudière bois brûle à pleine puissance : le tampon stocke l’excédent et le restitue ensuite.', 'Il garde la chaleur en trop pour plus tard.', { b: { n: 0.95 }, g: { on: 0 }, a: { v: 0 }, a2: { v: 0 } }],
        ['Éviter les courts cycles', 'Avec une pompe à chaleur, il augmente le volume d’eau et allonge les cycles du compresseur.', 'Avec une pompe à chaleur, il évite qu’elle démarre trop souvent.', {}],
      ],
    },
  ],
};
