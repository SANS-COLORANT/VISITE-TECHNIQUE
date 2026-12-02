// Rubrique : électronique de commande et de puissance.
export default {
  id: 'electronique',
  titre: 'Électronique',
  icone: 'control',
  resume: 'Redressement, PWM, triac, relais statique, alimentations, cartes de chaudière.',
  fiches: [
    {
      id: 'redressement-diode', t: 'Redresser le courant', m: 'redressement diode pont alternatif continu',
      el: {
        a: ['onde', 220, 160, { k: 'mono', on: 1, w: 260, h: 80 }],
        b: ['onde', 580, 160, { k: 'redr', on: 1, w: 260, h: 80 }],
        p: ['boite', 400, 330, { w: 120, h: 60, t: 'Pont de diodes' }],
      },
      e: [
        ['Le courant alternatif', 'Le réseau change de sens 50 fois par seconde.', 'Le courant du réseau change de sens en permanence.', {}],
        ['La diode', 'Elle ne laisse passer le courant que dans un sens.', 'La diode laisse passer le courant dans un seul sens.', {}],
        ['Le pont', 'Quatre diodes retournent les alternances négatives : le courant ne change plus de sens.', 'Quatre diodes donnent un courant dans un seul sens.', { $r: [['b', 'Redressé']] }],
      ],
    },
    {
      id: 'lissage-condensateur', t: 'Lisser avec un condensateur', m: 'lissage condensateur ondulation continu bus dc',
      el: {
        a: ['onde', 220, 180, { k: 'redr', on: 1, w: 260, h: 80 }],
        c: ['condo', 400, 330, { n: 0.6, t: '470 µF' }],
        b: ['onde', 580, 180, { k: 'dc', on: 1, w: 260, h: 80 }],
      },
      e: [
        ['Un courant qui pulse', 'Après redressement, la tension pulse de zéro au maximum.', 'Après redressement, la tension monte et descend.', {}],
        ['Le réservoir', 'Le condensateur se charge aux crêtes et se décharge entre elles.', 'Un condensateur stocke et rend l’énergie.', { c: { n: 1 } }],
        ['Une tension continue', 'L’ondulation résiduelle diminue avec la capacité.', 'On obtient une tension presque stable.', {}],
      ],
    },
    {
      id: 'pwm-principe', t: 'La modulation PWM', m: 'pwm modulation largeur impulsion rapport cyclique commande',
      el: {
        o: ['onde', 400, 160, { k: 'pwm', on: 1, w: 480, h: 100 }],
        j: ['jauge', 400, 340, { w: 300, n: 0.5, t: 'Rapport 50 %' }],
        l: ['lamp', 680, 340, { on: 1, n: 0.5 }],
      },
      e: [
        ['Tout ou rien, très vite', 'On allume et éteint très rapidement une tension fixe.', 'On allume et éteint très vite.', {}],
        ['Le rapport cyclique', 'La part du temps allumé donne la valeur moyenne.', 'Plus c’est allumé longtemps, plus l’effet est fort.', { j: { n: 0.8, t: 'Rapport 80 %' }, l: { n: 0.8 } }],
        ['Usages', 'Variateurs, circulateurs (signal de commande), LED, ventilateurs EC.', 'On l’utilise pour régler moteurs et lumières.', {}],
      ],
    },
    {
      id: 'triac-angle-phase', t: 'Le gradateur à triac', m: 'triac gradateur angle phase variation lampe résistance',
      el: {
        o: ['onde', 400, 150, { k: 'dephase', on: 1, w: 420, h: 90 }],
        l: ['lamp', 300, 330, { on: 1, n: 0.5 }],
        r: ['boite', 520, 330, { w: 100, h: 50, t: 'Triac' }],
      },
      e: [
        ['Couper une partie de l’onde', 'Le triac ne conduit qu’à partir d’un certain instant de chaque alternance.', 'On ne laisse passer qu’une partie du courant.', {}],
        ['Régler la puissance', 'Plus il conduit tard, moins la puissance est élevée.', 'Plus on coupe, moins ça chauffe ou éclaire.', { l: { n: 0.2 } }],
        ['Inconvénients', 'Harmoniques et bruit ; inadapté à certains moteurs.', 'Cela crée des perturbations.', {}],
      ],
    },
    {
      id: 'relais-statique', t: 'Le relais statique', m: 'relais statique ssr résistance commutation zéro silence usure',
      el: {
        a: ['rel', 260, 230, { on: 1 }],
        b: ['boite', 540, 230, { w: 120, h: 60, t: 'Statique' }],
        o: ['onda', 260, 130, { w: 80 }],
        c: ['chaud', 540, 360, { on: 1, k: 'elec', s: 0.5 }],
      },
      e: [
        ['Sans contact mécanique', 'Un composant électronique commute la charge.', 'Il commute sans pièce mobile.', {}],
        ['Silencieux et durable', 'Pas d’usure de contacts : idéal pour des commutations fréquentes de résistances.', 'Il ne s’use pas et ne fait pas de bruit.', { o: { hid: 1 } }],
        ['Il chauffe', 'Il dissipe de la chaleur : radiateur nécessaire.', 'Il chauffe et doit être refroidi.', { b: { a: 1 } }],
      ],
    },
    {
      id: 'alim-decoupage', t: 'L’alimentation à découpage', m: 'alimentation découpage 24 v transformateur rendement carte',
      el: {
        a: ['onde', 160, 230, { k: 'mono', on: 1, w: 180, h: 70 }],
        b: ['boite', 400, 230, { w: 140, h: 80, t: 'Découpage' }],
        c: ['onde', 640, 230, { k: 'dc', on: 1, w: 180, h: 70 }],
      },
      e: [
        ['Redresser puis découper', 'Le secteur est redressé puis découpé à haute fréquence.', 'Le courant est transformé très rapidement.', {}],
        ['Un petit transformateur', 'À haute fréquence, le transformateur est minuscule.', 'Le transformateur peut être tout petit.', {}],
        ['Panne fréquente', 'Condensateurs fatigués : alimentation qui s’effondre, carte qui redémarre.', 'Ses condensateurs vieillissent et provoquent des pannes.', { b: { a: 1 } }],
      ],
    },
    {
      id: 'carte-chaudiere', t: 'La carte électronique de chaudière', m: 'carte électronique chaudière microcontrôleur entrées sorties fusible',
      el: {
        c: ['boite', 400, 230, { w: 260, h: 160, t: 'Carte' }],
        s: ['sond', 160, 150, { n: 60 }],
        p: ['pomp', 640, 150, { on: 1, v: 1 }],
        v: ['v2', 640, 330, { n: 1 }],
        e: ['ecran', 160, 330, { t: 'E10' }],
      },
      e: [
        ['Le cerveau', 'Un microcontrôleur lit les sondes et commande brûleur, pompe, vannes.', 'La carte lit les capteurs et commande la chaudière.', {}],
        ['Les entrées et sorties', 'Contrôler une entrée (sonde) ou une sortie (tension vers la pompe) avant de conclure à la carte.', 'On vérifie capteurs et sorties avant d’accuser la carte.', {}],
        ['La protéger', 'Fusible, surtensions, humidité : causes fréquentes de pannes.', 'L’humidité et les surtensions l’abîment.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'signal-0-10v', t: 'Le signal 0-10 V', m: 'signal 0-10 v commande analogique vanne variateur consigne',
      el: {
        a: ['auto', 200, 230, { on: 1, t: 'Régulateur' }],
        f: ['fi', [240, 230, 520, 230], { c: 'cmd', v: 1 }],
        v: ['v3', 600, 230, { n: 0.5, mot: 1 }],
        m: ['multi', 380, 340, { t: '5 V' }],
      },
      e: [
        ['Une tension proportionnelle', 'La tension de 0 à 10 V représente une valeur de 0 à 100 %.', 'Une tension de 0 à 10 V dit à l’appareil quoi faire.', {}],
        ['Commander', 'Ici 5 V : la vanne s’ouvre à moitié.', '5 V : la vanne s’ouvre à moitié.', {}],
        ['Vérifier', 'Au multimètre, on compare la tension envoyée et la position.', 'On mesure la tension pour vérifier.', { m: { t: '8 V' }, v: { n: 0.8 } }],
      ],
    },
    {
      id: 'signal-4-20ma', t: 'Le signal 4-20 mA', m: 'signal 4-20 ma boucle courant capteur pression détection rupture',
      el: {
        s: ['mano', 180, 230, { n: 2, mx: 4, t: 'bar' }],
        f: ['fi', [220, 230, 560, 230], { c: 'cmd', v: 1 }],
        a: ['auto', 620, 230, { on: 1, t: '12 mA' }],
      },
      e: [
        ['Un courant', 'Le capteur fait circuler un courant de 4 à 20 mA selon la mesure.', 'Le capteur envoie un courant qui varie avec la mesure.', {}],
        ['Insensible à la longueur', 'Le courant ne se perd pas dans un long câble.', 'La mesure reste juste même avec un long câble.', {}],
        ['Le zéro vivant', 'La valeur basse vaut 4 mA : 0 mA signale un câble coupé.', 'Un câble coupé est détecté tout de suite.', { f: { v: 0 }, a: { t: '0 mA', a: 1 } }],
      ],
    },
    {
      id: 'thermistance-ctn', t: 'La sonde CTN', m: 'sonde ctn ntc thermistance résistance température mesure ohm',
      el: {
        s: ['sond', 220, 230, { n: 20 }],
        m: ['multi', 460, 230, { t: '10 kΩ' }],
        g: ['graph', 640, 230, { w: 200, h: 160, pts: [0.95, 0.6, 0.35, 0.2, 0.1], xl: 'T', yl: 'Ω' }],
      },
      e: [
        ['La résistance baisse quand ça chauffe', 'Une CTN voit sa résistance diminuer quand la température monte.', 'La résistance de la sonde baisse quand il fait chaud.', {}],
        ['Contrôler', 'Débranchée, sa résistance comparée au tableau du fabricant indique si elle est juste.', 'On mesure sa résistance pour la vérifier.', { m: { t: '3,9 kΩ' }, s: { n: 50 } }],
        ['Défauts', 'Ouverte ou en court-circuit : code défaut sonde.', 'Une sonde coupée provoque un code défaut.', { m: { t: 'OL', a: 1 } }],
      ],
    },
    {
      id: 'bus-modbus', t: 'Le bus de communication', m: 'bus modbus bacnet knx communication équipements supervision',
      el: {
        e: ['ecran', 400, 100, { t: 'Supervision' }],
        f: ['fi', [120, 230, 680, 230], { c: 'bus', v: 1 }],
        a: ['chaud', 200, 330, { on: 1, k: 'gaz', s: 0.5 }],
        b: ['pomp', 400, 330, { on: 1, v: 1 }],
        c: ['ue', 600, 330, { on: 1, n: 1 }],
      },
      e: [
        ['Un fil pour tout', 'Plusieurs équipements partagent un même câble de communication.', 'Un seul câble relie tous les appareils.', {}],
        ['Des messages', 'Chacun a une adresse ; le maître interroge et commande.', 'Chaque appareil a une adresse.', {}],
        ['Ce qu’on gagne', 'Lecture de toutes les valeurs, alarmes et réglages à distance.', 'On voit et règle tout à distance.', {}],
      ],
    },
    {
      id: 'condensateurs-vieillissement', t: 'Les condensateurs qui vieillissent', m: 'condensateur gonflé électrolytique vieillissement chaleur panne',
      el: {
        a: ['condo', 260, 230, { n: 1, t: 'Neuf' }],
        b: ['condo', 540, 230, { n: 0.3, t: 'Gonflé' }],
        th: ['thermo', 400, 380, { n: 60 }],
      },
      e: [
        ['Le point faible', 'Les condensateurs électrolytiques sèchent avec le temps et la chaleur.', 'Ces composants s’usent avec la chaleur.', {}],
        ['Les signes', 'Sommet bombé, fuite, perte de capacité : redémarrages, écran qui clignote.', 'Un condensateur gonflé provoque des pannes bizarres.', { b: { a: 1 } }],
        ['Prévenir', 'Bonne ventilation des coffrets électroniques.', 'Il faut bien ventiler l’électronique.', { th: { n: 35 } }],
      ],
    },
    {
      id: 'optocoupleur-isolement', t: 'Isoler la commande de la puissance', m: 'optocoupleur isolement galvanique commande puissance sécurité',
      el: {
        a: ['boite', 220, 230, { w: 140, h: 80, t: 'Commande' }],
        b: ['boite', 580, 230, { w: 140, h: 80, t: 'Puissance' }],
        l: ['lamp', 400, 230, { on: 1 }],
      },
      e: [
        ['Deux mondes', 'La basse tension de commande ne doit pas toucher le 230 V.', 'La partie commande ne doit pas toucher le courant fort.', {}],
        ['Par la lumière', 'Un optocoupleur transmet l’ordre par une LED et un phototransistor.', 'L’ordre passe par une petite lumière.', { $r: [['l', 'Lumière']] }],
        ['Sécurité', 'En cas de défaut côté puissance, la commande reste protégée.', 'La commande reste protégée en cas de problème.', {}],
      ],
    },
    {
      id: 'led-driver', t: 'Le driver de LED', m: 'driver led courant constant alimentation éclairage',
      el: {
        d: ['boite', 300, 230, { w: 140, h: 70, t: 'Driver' }],
        l1: ['lamp', 560, 160, { on: 1 }],
        l2: ['lamp', 560, 300, { on: 1 }],
        f: ['fi', [370, 230, 520, 230], { c: 'dcp', v: 1 }],
      },
      e: [
        ['Un courant constant', 'Les LED ont besoin d’un courant précis, fourni par le driver.', 'Les LED ont besoin d’une alimentation spéciale.', {}],
        ['Le point faible', 'C’est souvent le driver qui tombe en panne, pas la LED.', 'C’est souvent l’alimentation qui lâche.', { d: { a: 1 }, l1: { on: 0 }, l2: { on: 0 } }],
        ['Gradation', 'Certains drivers acceptent une commande de gradation.', 'Certains permettent de varier la lumière.', { d: { a: 0 }, l1: { on: 1, n: 0.5 }, l2: { on: 1, n: 0.5 } }],
      ],
    },
    {
      id: 'compatibilite-electromagnetique', t: 'Les perturbations électromagnétiques', m: 'cem perturbation blindage câble variateur parasite',
      el: {
        v: ['var', 220, 230, { on: 1 }],
        a: ['fi', [270, 200, 680, 200], { c: 'L', v: 1 }],
        b: ['fi', [270, 270, 680, 270], { c: 'bus', v: 1 }],
        o: ['onda', 470, 235, { w: 200 }],
      },
      e: [
        ['Les parasites', 'Variateurs et alimentations à découpage émettent des perturbations.', 'Certains appareils émettent des parasites.', {}],
        ['Les victimes', 'Câbles de sondes et de bus posés à côté des câbles de puissance captent ces parasites.', 'Les fils de capteurs trop proches sont perturbés.', { b: { a: 1 } }],
        ['Les remèdes', 'Câbles blindés reliés à la masse, séparation des chemins de câbles, filtres.', 'On sépare les câbles et on utilise des câbles blindés.', { b: { a: 0 }, o: { hid: 1 } }],
      ],
    },
    {
      id: 'electricite-statique-carte', t: 'Manipuler une carte électronique', m: 'électricité statique esd carte manipulation bracelet',
      el: {
        c: ['boite', 400, 260, { w: 260, h: 140, t: 'Carte' }],
        p: ['perso', 160, 280, { n: 0.6 }],
        e: ['eclair', 270, 220, {}],
        t: ['terre', 160, 410, {}],
      },
      e: [
        ['La décharge invisible', 'Une décharge électrostatique peut détruire un composant sans qu’on la sente.', 'Une petite décharge peut abîmer la carte.', {}],
        ['Se décharger', 'Toucher une masse reliée à la terre ou porter un bracelet antistatique.', 'On se décharge en touchant une masse.', { e: { hid: 1 } }],
        ['Tenir par les bords', 'Ne pas toucher les composants ; garder la carte dans son sachet.', 'On tient la carte par les bords.', {}],
      ],
    },
  ],
};
