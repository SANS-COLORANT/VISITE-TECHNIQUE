// Rubrique : diagnostics de dépannage, du symptôme à la cause.
export default {
  id: 'depannage',
  titre: 'Dépannage',
  icone: 'warning',
  resume: 'Du symptôme à la cause : méthode de diagnostic sur les pannes courantes.',
  fiches: [
    {
      id: 'diag-methode', t: 'La méthode de diagnostic', m: 'méthode diagnostic panne symptôme hypothèse mesure',
      el: {
        a: ['boite', 160, 230, { w: 160, h: 50, t: 'Symptôme' }],
        b: ['boite', 400, 230, { w: 160, h: 50, t: 'Hypothèses' }],
        c: ['boite', 640, 230, { w: 160, h: 50, t: 'Mesure' }],
        f1: ['fleche', 245, 230, { dx: 70, dy: 0, c: '#8A8178', on: 1 }],
        f2: ['fleche', 485, 230, { dx: 70, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Écouter et observer', 'Quand, depuis quand, dans quelles conditions ? Codes défaut, bruits, odeurs.', 'On commence par comprendre ce qui se passe.', { a: { a: 1 } }],
        ['Lister les causes', 'Du plus simple et probable au plus rare : alimentation, consigne, sécurité, organe.', 'On liste les causes possibles, des plus simples aux plus rares.', { a: { a: 0 }, b: { a: 1 } }],
        ['Mesurer avant de changer', 'Une mesure confirme la cause : on ne remplace pas une pièce au hasard.', 'On vérifie par une mesure avant de changer une pièce.', { b: { a: 0 }, c: { a: 1 } }],
      ],
    },
    {
      id: 'diag-pas-chauffage', t: 'Plus de chauffage', m: 'panne pas de chauffage radiateurs froids chaudière arrêt',
      el: {
        h: ['chaud', 200, 230, { on: 0, k: 'gaz', s: 0.7 }],
        r: ['rad', 600, 230, { n: 0 }],
        t: ['thst', 400, 110, { t: '19 °C' }],
        m: ['mano', 400, 340, { n: 0.3, mx: 4, t: 'bar' }],
      },
      e: [
        ['La demande', 'Thermostat, programmation, mode été : la chaudière reçoit-elle une demande ?', 'On vérifie d’abord le thermostat et le mode été/hiver.', { $r: [['t', 'Demande ?']] }],
        ['La pression', 'Pression trop basse : la chaudière se protège. Remettre en pression et chercher la fuite.', 'Si la pression est trop basse, la chaudière s’arrête.', { m: { a: 1 }, $r: [['m', 'Pression']] }],
        ['Le code défaut', 'Lire le code : allumage, flamme, surchauffe, sonde… il oriente vers l’organe.', 'Le code affiché indique la cause.', { m: { a: 0, n: 1.5 }, h: { on: 1 }, r: { n: 1 } }],
      ],
    },
    {
      id: 'diag-pas-ecs', t: 'Plus d’eau chaude', m: 'panne pas eau chaude sanitaire priorité vanne inversion débit',
      el: {
        h: ['chaud', 200, 230, { on: 1, k: 'gaz', s: 0.7 }],
        v: ['v3', 400, 230, { n: 0 }],
        b: ['bal', 620, 230, { k: 'ecs', n: 0.2 }],
        r: ['robi', 620, 380, {}],
      },
      e: [
        ['Chauffage OK, ECS non', 'Si le chauffage fonctionne, la production est en cause, pas la chaudière elle-même.', 'Si le chauffage marche, le problème vient de la production d’eau chaude.', {}],
        ['La vanne d’inversion', 'Vanne trois voies bloquée côté chauffage : le ballon ne se recharge pas.', 'Une vanne bloquée empêche de chauffer le ballon.', { v: { a: 1 } }],
        ['Sur une instantanée', 'Débitmètre ou échangeur entartré : l’eau ne chauffe pas ou reste tiède.', 'Sur une chaudière instantanée, le calcaire peut être en cause.', { v: { a: 0, n: 1 }, b: { n: 0.9 } }],
      ],
    },
    {
      id: 'diag-pression-chute', t: 'La pression baisse sans cesse', m: 'pression chute fuite soupape vase expansion dégonflé',
      el: {
        m: ['mano', 160, 150, { n: 0.6, mx: 4, t: 'bar' }],
        s: ['soup', 360, 150, { on: 0 }],
        v: ['vase', 560, 150, {}],
        g: ['goutte', 360, 230, { on: 0 }],
        t: ['tu', [100, 330, 700, 330], { c: 'ch', v: 1 }],
      },
      e: [
        ['Une fuite visible ?', 'Chercher traces au pied des radiateurs, raccords, chaudière.', 'On cherche d’abord une fuite visible.', {}],
        ['La soupape coule ?', 'Une soupape qui goutte à chaque chauffe signale une surpression : souvent le vase.', 'Si la soupape coule en chauffant, c’est souvent le vase.', { g: { on: 1 }, s: { on: 1, a: 1 } }],
        ['Le vase d’expansion', 'Contrôler sa prégonflage à vide ; vase dégonflé ou membrane percée = à regonfler ou remplacer.', 'Le vase doit être regonflé ou remplacé.', { v: { a: 1 }, s: { a: 0 } }],
      ],
    },
    {
      id: 'diag-pression-monte', t: 'La pression monte trop', m: 'pression monte disconnecteur remplissage fuit échangeur ecs',
      el: {
        m: ['mano', 160, 150, { n: 2.9, mx: 4, t: 'bar' }],
        r: ['robi', 400, 330, {}],
        e: ['ech', 600, 230, { on: 1 }],
        t: ['tu', [100, 330, 360, 330], { c: 'ef', v: 1 }],
      },
      e: [
        ['Le robinet de remplissage', 'Un robinet de remplissage qui fuit laisse entrer l’eau du réseau dans le chauffage.', 'Un robinet de remplissage mal fermé fait monter la pression.', { $r: [['r', 'Fuit ?']] }],
        ['L’échangeur sanitaire', 'Un échangeur percé fait passer l’eau sanitaire dans le chauffage.', 'Un échangeur percé peut aussi en être la cause.', { e: { a: 1 } }],
        ['Le test', 'Fermer l’arrivée d’eau froide : si la pression se stabilise, la cause est confirmée.', 'On ferme l’eau froide pour vérifier.', { t: { v: 0 }, e: { a: 0 }, m: { n: 1.5 } }],
      ],
    },
    {
      id: 'diag-bruit-chaudiere', t: 'La chaudière fait du bruit', m: 'bruit chaudière sifflement bouillonnement tartre air pompe',
      el: {
        h: ['chaud', 400, 230, { on: 1, k: 'gaz', s: 0.9 }],
        o: ['onda', 400, 120, { w: 160 }],
        b: ['bulles', 400, 260, { on: 1, w: 60, h: 30 }],
      },
      e: [
        ['Bouillonnement', 'Un bruit de bouilloire : débit insuffisant ou échangeur entartré, l’eau surchauffe localement.', 'Un bruit de bouilloire montre que l’eau circule mal.', {}],
        ['Gargouillis', 'De l’air dans le circuit : purger et contrôler la pression.', 'Des gargouillis indiquent de l’air dans le circuit.', { $r: [['b', 'Air']] }],
        ['Sifflement', 'Au brûleur ou au ventilateur : encrassement, roulement fatigué.', 'Un sifflement peut venir du ventilateur.', { b: { on: 0 } }],
      ],
    },
    {
      id: 'diag-un-radiateur-froid', t: 'Un seul radiateur froid', m: 'un radiateur froid robinet thermostatique bloqué pointeau équilibrage',
      el: {
        r1: ['rad', 200, 230, { n: 1 }],
        r2: ['rad', 400, 230, { n: 1 }],
        r3: ['rad', 600, 230, { n: 0 }],
        t: ['tu', [100, 340, 700, 340], { c: 'ch', v: 1 }],
      },
      e: [
        ['Purger', 'Froid en haut : purger.', 'S’il est froid en haut, on le purge.', {}],
        ['Le pointeau collé', 'Robinet thermostatique bloqué fermé : démonter la tête et débloquer le pointeau.', 'Le robinet thermostatique peut rester bloqué fermé.', { r3: { a: 1 }, $r: [['r3', 'Pointeau ?']] }],
        ['L’équilibrage', 'Si le radiateur le plus loin reste tiède, le réseau est mal équilibré.', 'S’il est au bout du circuit, il faut équilibrer.', { r3: { a: 0, n: 0.8 } }],
      ],
    },
    {
      id: 'diag-mise-securite-repetee', t: 'Mises en sécurité répétées', m: 'mise en sécurité répétée défaut allumage ionisation électrode gaz',
      el: {
        b: ['brul', 300, 230, { on: 0, s: 1.3 }],
        e: ['eclair', 300, 130, {}],
        s: ['sond', 460, 230, {}],
        a: ['auto', 620, 160, { on: 1, a: 1, t: 'Défaut flamme' }],
      },
      e: [
        ['Ne pas réarmer en boucle', 'Une sécurité qui se répète a une cause ; réarmer sans comprendre peut aggraver.', 'Si la chaudière se bloque souvent, il faut chercher pourquoi.', {}],
        ['Allumage', 'Pas d’étincelle, électrode usée, gaz qui n’arrive pas.', 'L’allumage peut être en cause.', { $r: [['e', 'Étincelle ?']] }],
        ['Détection de flamme', 'Flamme présente mais non vue : électrode d’ionisation encrassée, mauvaise masse.', 'Ou la flamme est là mais n’est pas détectée.', { b: { on: 1 }, $r: [['s', 'Ionisation']] }],
      ],
    },
    {
      id: 'diag-chaudiere-court-cycle', t: 'La chaudière s’allume et s’éteint sans cesse', m: 'court cycle chaudière surpuissance débit faible thermostat',
      el: {
        g: ['graph', 400, 210, { w: 480, h: 200, pts: [0, 1, 0, 1, 0, 1, 0, 1, 0], xl: 'temps', yl: 'brûleur' }],
        h: ['horl', 700, 380, { on: 1 }],
        c: ['chaud', 120, 380, { on: 1, k: 'gaz', s: 0.5 }],
      },
      e: [
        ['Le symptôme', 'Allumages toutes les quelques minutes : usure, encrassement et surconsommation.', 'La chaudière démarre et s’arrête trop souvent.', {}],
        ['Les causes', 'Chaudière surpuissante, débit trop faible (vannes fermées), réglage d’hystérésis serré.', 'Elle est trop puissante, ou l’eau circule mal.', {}],
        ['Les remèdes', 'Abaisser la puissance maxi, ajuster la temporisation, assurer un débit minimal.', 'On réduit sa puissance et on règle une pause minimale.', { g: { pts: [0, 1, 1, 1, 0, 0, 1, 1, 1] } }],
      ],
    },
    {
      id: 'diag-disjoncteur-saute', t: 'Le disjoncteur saute', m: 'disjoncteur saute surcharge court-circuit différentiel défaut isolement',
      el: {
        d: ['disj', 200, 230, { on: 0, s: 1.3 }],
        f: ['diff', 400, 230, { on: 1, s: 1.3 }],
        m: ['multi', 620, 230, { t: '0,2 MΩ' }],
      },
      e: [
        ['Lequel a déclenché ?', 'Disjoncteur divisionnaire : surcharge ou court-circuit. Différentiel : fuite à la terre.', 'Selon l’appareil qui saute, la cause n’est pas la même.', {}],
        ['Surcharge ou court-circuit', 'Déclenche immédiatement : court-circuit. Après un moment : trop d’appareils.', 'Tout de suite : court-circuit ; au bout d’un moment : surcharge.', { d: { a: 1 } }],
        ['Fuite à la terre', 'Débrancher les appareils un à un, mesurer l’isolement pour trouver le circuit en défaut.', 'On débranche les appareils un par un pour trouver le fautif.', { d: { a: 0 }, f: { on: 0, a: 1 }, m: { a: 1 } }],
      ],
    },
    {
      id: 'diag-pompe-tourne-pas', t: 'Le circulateur ne tourne pas', m: 'circulateur ne tourne pas tension condensateur grippé débloquer',
      el: {
        p: ['pomp', 400, 230, { on: 0, s: 1.6 }],
        m: ['multi', 200, 120, { t: '230 V' }],
        c: ['condo', 620, 140, { n: 0, t: '2 µF' }],
        w: ['fi', [230, 140, 360, 200], { c: 'L', v: 1 }],
      },
      e: [
        ['La tension', 'Mesurer la tension aux bornes : sans tension, la commande est en cause.', 'On vérifie d’abord qu’il reçoit du courant.', {}],
        ['Grippé', 'Avec tension mais immobile et chaud : rotor grippé, débloquer par la vis centrale.', 'Il peut être bloqué ; on le débloque.', { p: { a: 1 } }],
        ['Le condensateur', 'Sur les anciens modèles, un condensateur hors service empêche le démarrage.', 'Une petite pièce de démarrage peut être en panne.', { p: { a: 0, on: 1, v: 1 }, c: { a: 1 } }],
      ],
    },
    {
      id: 'diag-chauffe-trop', t: 'Il fait trop chaud', m: 'trop chaud surchauffe pièces loi eau trop haute vanne mélange',
      el: {
        th: ['thermo', 200, 230, { n: 25 }],
        g: ['graph', 500, 210, { w: 360, h: 220, pts: [0.9, 0.7, 0.5, 0.3, 0.1], xl: 'T ext', yl: 'T départ' }],
        v: ['v3', 200, 380, { n: 1 }],
      },
      e: [
        ['La loi d’eau', 'Courbe de chauffe trop haute : l’eau est plus chaude que nécessaire.', 'L’eau envoyée est trop chaude.', {}],
        ['La régulation', 'Sonde extérieure mal placée (au soleil, près d’une sortie d’air) : elle croit qu’il fait doux… ou froid.', 'Une sonde mal placée peut tromper la régulation.', {}],
        ['La vanne de mélange', 'Vanne bloquée ouverte : départ à la température chaudière.', 'Une vanne bloquée laisse passer l’eau trop chaude.', { g: { pts: [0.7, 0.55, 0.4, 0.25, 0.1] }, th: { n: 20 } }],
      ],
    },
    {
      id: 'diag-eau-tiede-ballon', t: 'L’eau du ballon est tiède', m: 'ballon tiède résistance thermostat calcaire anode',
      el: {
        b: ['bal', 400, 230, { k: 'ecs', n: 0.4, s: 1.3 }],
        th: ['thermo', 620, 160, { n: 40 }],
        p: ['part', 400, 330, { on: 1, w: 120, h: 30, n: 0.6, c: '#E8E2D0' }],
      },
      e: [
        ['La consigne', 'Thermostat réglé trop bas ou heures creuses insuffisantes.', 'Le réglage est peut-être trop bas.', {}],
        ['Le calcaire', 'Une couche de tartre isole la résistance ou le serpentin.', 'Le calcaire empêche de bien chauffer.', { $r: [['p', 'Tartre']] }],
        ['Une résistance coupée', 'Sur un ballon blindé triphasé, un élément sur trois peut être hors service : mesurer.', 'Une résistance peut être grillée.', { p: { on: 0 }, b: { n: 0.9 }, th: { n: 58 } }],
      ],
    },
    {
      id: 'diag-odeur-brule-ventilo', t: 'Odeur de chaud ou de brûlé', m: 'odeur brûlé électrique moteur résistance poussière première chauffe',
      el: {
        m: ['mot', 300, 230, { on: 1, k: 'mono' }],
        g: ['gaz', 300, 120, { on: 1, n: 0.3, c: '#8A8178', t: 'Odeur' }],
        th: ['thermo', 560, 230, { n: 90 }],
      },
      e: [
        ['Première chauffe', 'Poussière brûlée sur les radiateurs ou convecteurs : normale, passagère.', 'En début de saison, une odeur de poussière est normale.', {}],
        ['Moteur en souffrance', 'Moteur bloqué ou mal ventilé : chauffe anormale, odeur de vernis.', 'Un moteur qui chauffe trop sent le brûlé.', { m: { a: 1 }, th: { a: 1 } }],
        ['Agir', 'Couper l’alimentation, contrôler échauffements et serrages.', 'On coupe le courant et on fait vérifier.', { m: { on: 0, a: 0 }, g: { on: 0 }, th: { n: 30, a: 0 } }],
      ],
    },
    {
      id: 'diag-condensats-bloque', t: 'Chaudière bloquée par les condensats', m: 'condensats bouchés siphon chaudière condensation gel évacuation',
      el: {
        h: ['chaud', 300, 200, { on: 0, k: 'cond', s: 0.7 }],
        s: ['boite', 300, 330, { w: 60, h: 40, t: 'Siphon' }],
        t: ['tu', [330, 330, 620, 330, 620, 420], { c: 'va', v: 0 }],
        th: ['thermo', 620, 200, { n: -6 }],
      },
      e: [
        ['Le siphon bouché', 'Le siphon encrassé ne s’évacue plus : un capteur met la chaudière en sécurité.', 'Le petit siphon bouché arrête la chaudière.', { s: { a: 1 } }],
        ['Le gel', 'Évacuation extérieure gelée en hiver : même symptôme.', 'Dehors, le tuyau peut geler.', { s: { a: 0 }, t: { a: 1 } }],
        ['Remèdes', 'Nettoyer le siphon, faire passer l’évacuation à l’intérieur ou la protéger du gel.', 'On nettoie et on protège le tuyau du gel.', { t: { a: 0, v: 1 }, h: { on: 1 } }],
      ],
    },
    {
      id: 'diag-clim-coule', t: 'La clim goutte', m: 'climatisation fuit eau condensats bouchés pente pompe relevage',
      el: {
        u: ['ui', 400, 120, { on: 1, c: 'fr', s: 1.4 }],
        g: ['goutte', 460, 200, { on: 1 }],
        t: ['tu', [500, 150, 680, 150, 680, 400], { c: 'va', v: 0 }],
      },
      e: [
        ['D’où vient l’eau', 'En froid, l’unité intérieure condense l’humidité ; elle doit s’évacuer.', 'La clim retire l’eau de l’air ; elle doit partir par un tuyau.', {}],
        ['Les causes', 'Bac ou tuyau bouché, pente insuffisante, pompe de relevage en panne.', 'Le tuyau peut être bouché ou mal incliné.', { t: { a: 1 } }],
        ['Remèdes', 'Nettoyer bac et évacuation, vérifier la pente et la pompe.', 'On nettoie et on vérifie l’évacuation.', { t: { a: 0, v: 1 }, g: { on: 0 } }],
      ],
    },
  ],
};
