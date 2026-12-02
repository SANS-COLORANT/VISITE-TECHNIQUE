// Rubrique : photovoltaïque.
export default {
  id: 'photovoltaique',
  titre: 'Photovoltaïque',
  icone: 'flash',
  resume: 'Cellules, onduleurs, autoconsommation, stockage, ombrage et sécurité.',
  fiches: [
    {
      id: 'cellule-pv', t: 'Comment une cellule produit du courant', m: 'cellule photovoltaïque silicium photon électron courant continu',
      el: {
        s: ['soleil', 160, 80, { on: 1 }],
        p: ['pv', 400, 200, { on: 1, s: 1.6 }],
        f: ['fi', [470, 180, 640, 180], { c: 'dcp', v: 1 }],
        f2: ['fi', [470, 220, 640, 220], { c: 'dcm', v: 1 }],
        l: ['lamp', 680, 200, { on: 1 }],
      },
      e: [
        ['La lumière frappe le silicium', 'Les photons arrachent des électrons dans le silicium dopé de la cellule.', 'La lumière met en mouvement des électrons dans le panneau.', {}],
        ['Un courant continu', 'La jonction de la cellule sépare les charges : un courant continu apparaît entre les deux faces.', 'Cela crée un courant électrique continu.', { $r: [['f', 'Courant continu']] }],
        ['Les modules', 'Les cellules sont assemblées en série dans un module pour atteindre une tension utile, typiquement 30 à 40 V par module.', 'Plusieurs cellules forment un panneau.', {}],
      ],
    },
    {
      id: 'onduleur-pv', t: 'L’onduleur', m: 'onduleur courant continu alternatif réseau synchronisation',
      el: {
        p: ['pv', 160, 200, { on: 1 }],
        a: ['fi', [220, 200, 340, 200], { c: 'dcp', v: 1 }],
        o: ['ond', 400, 200, { on: 1 }],
        b: ['fi', [460, 200, 600, 200], { c: 'L', v: 1 }],
        w1: ['onde', 280, 330, { k: 'dc', on: 1, w: 120, h: 50 }],
        w2: ['onde', 530, 330, { k: 'mono', on: 1, w: 120, h: 50 }],
        m: ['maison', 680, 200, { w: 120, h: 100 }],
      },
      e: [
        ['Convertir', 'L’onduleur transforme le courant continu des panneaux en courant alternatif 230 V 50 Hz.', 'L’onduleur transforme le courant des panneaux en courant de la maison.', {}],
        ['Se synchroniser', 'Il se cale sur la tension et la fréquence du réseau pour pouvoir injecter.', 'Il se met au même rythme que le réseau.', {}],
        ['La sécurité', 'En cas de coupure du réseau, il se déconnecte automatiquement pour ne pas mettre en danger les intervenants.', 'Si le réseau est coupé, il s’arrête automatiquement.', { b: { v: 0 }, o: { on: 0 }, w2: { on: 0 } }],
      ],
    },
    {
      id: 'autoconsommation', t: 'L’autoconsommation', m: 'autoconsommation surplus injection compteur consommation directe',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        p: ['pv', 260, 160, { on: 1 }],
        o: ['ond', 260, 300, { on: 1 }],
        m: ['maison', 520, 230, { w: 220, h: 180 }],
        c: ['cptE', 720, 300, { t: 'Injection' }],
        f: ['fi', [300, 300, 460, 300], { c: 'L', v: 1 }],
        f2: ['fi', [580, 300, 690, 300], { c: 'L', v: 0.4 }],
      },
      e: [
        ['Consommer sa production', 'L’électricité produite alimente d’abord les appareils en fonctionnement dans la maison.', 'Vous utilisez d’abord votre propre électricité.', {}],
        ['Le surplus', 'Ce qui n’est pas consommé part sur le réseau, vendu ou non selon le contrat.', 'Ce que vous ne consommez pas part sur le réseau.', { f2: { v: 1 } }],
        ['Décaler ses usages', 'Programmer le chauffe-eau, le lave-linge ou la recharge en journée augmente le taux d’autoconsommation.', 'Faire tourner les appareils en journée augmente les économies.', { f2: { v: 0.1 } }],
      ],
    },
    {
      id: 'ombrage-pv', t: 'L’effet de l’ombre', m: 'ombrage diodes bypass string optimiseur micro-onduleur',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        p1: ['pv', 280, 200, { on: 1 }],
        p2: ['pv', 400, 200, { on: 1 }],
        p3: ['pv', 520, 200, { on: 1 }],
        n: ['nuage', 400, 110, { n: 0 }],
        j: ['jauge', 400, 350, { w: 300, n: 1, t: 'Production 100 %' }],
      },
      e: [
        ['Des modules en série', 'Dans une chaîne (string), le courant est le même partout : le module le plus faible limite toute la chaîne.', 'Les panneaux sont reliés en chaîne : le plus faible freine les autres.', {}],
        ['Une ombre partielle', 'Une ombre sur une partie d’un module peut faire chuter fortement la production de la chaîne. Les diodes de dérivation limitent la perte.', 'Une petite ombre peut faire baisser beaucoup la production.', { n: { n: 1 }, p2: { on: 0 }, j: { n: 0.5, t: 'Production 50 %' } }],
        ['Les solutions', 'Éviter les ombres à la conception, ou utiliser des optimiseurs ou micro-onduleurs module par module.', 'Des petits boîtiers par panneau limitent ce problème.', { n: { n: 0 }, p2: { on: 1 }, j: { n: 0.9, t: 'Production 90 %' } }],
      ],
    },
    {
      id: 'mppt', t: 'Le suivi du point de puissance maximale', m: 'mppt point puissance maximale courbe iv tension courant',
      el: {
        g: ['graph', 330, 220, { w: 380, h: 240, pts: [0.9, 0.9, 0.89, 0.87, 0.8, 0.55, 0.1], pts2: [0, 0.18, 0.36, 0.53, 0.65, 0.5, 0.1], xl: 'Tension', yl: 'Courant / Puissance', n: 1, m: 0.6 }],
        o: ['ond', 650, 220, { on: 1 }],
        p: ['pv', 650, 90, { on: 1, s: 0.8 }],
      },
      e: [
        ['La courbe du module', 'Le courant reste presque constant puis chute quand la tension approche la tension à vide.', 'Le panneau donne plus ou moins de courant selon la tension.', {}],
        ['Le point de puissance maximale', 'La puissance (courant × tension) passe par un maximum : c’est là qu’il faut faire travailler les modules.', 'Il existe un point où le panneau donne le plus de puissance.', { $r: [['g', 'Puissance maximale']] }],
        ['L’onduleur le cherche', 'Le MPPT de l’onduleur ajuste en permanence la tension pour rester à ce point malgré les variations de lumière et de température.', 'L’onduleur cherche ce point en permanence.', {}],
      ],
    },
    {
      id: 'temperature-pv', t: 'La chaleur fait baisser la production', m: 'température module coefficient perte puissance été ventilation',
      el: {
        s: ['soleil', 140, 70, { on: 1 }],
        p: ['pv', 360, 200, { on: 1, s: 1.4 }],
        th: ['thermo', 560, 180, { n: 25 }],
        j: ['jauge', 400, 350, { w: 300, n: 1, t: 'Puissance 100 %' }],
      },
      e: [
        ['Le coefficient de température', 'La puissance d’un module baisse d’environ 0,3 à 0,4 % par degré au-dessus de 25 °C.', 'Un panneau trop chaud produit moins.', {}],
        ['En plein été', 'À 65 °C de cellule, la perte atteint 12 à 16 % : une journée froide et claire produit souvent mieux.', 'En plein été, un panneau brûlant perd des pourcents de production.', { th: { n: 65 }, j: { n: 0.86, t: 'Puissance 86 %' } }],
        ['Ventiler', 'Une lame d’air sous les modules limite leur échauffement.', 'Laisser l’air circuler sous les panneaux aide.', {}],
      ],
    },
    {
      id: 'batterie-stockage', t: 'Stocker dans une batterie', m: 'batterie stockage lithium autoconsommation soir décharge',
      el: {
        p: ['pv', 160, 160, { on: 1 }],
        o: ['ond', 340, 220, { on: 1 }],
        b: ['batte', 340, 360, { n: 0.3 }],
        m: ['maison', 600, 220, { w: 220, h: 180 }],
        f: ['fi', [340, 250, 340, 335], { c: 'dcp', v: 1 }],
        h: ['horl', 160, 340, { on: 1 }],
      },
      e: [
        ['Charger le jour', 'Le surplus de la journée charge la batterie au lieu de partir sur le réseau.', 'Le surplus de la journée remplit la batterie.', { b: { n: 0.9 } }],
        ['Décharger le soir', 'Le soir, la batterie restitue l’énergie stockée aux appareils de la maison.', 'Le soir, la batterie alimente la maison.', { p: { on: 0 }, f: { v: -1 }, b: { n: 0.4 } }],
        ['Rentabilité et sécurité', 'Rentabilité à étudier selon les tarifs. Local ventilé, protections adaptées, respect des préconisations du fabricant.', 'La rentabilité dépend des tarifs et la batterie doit être bien installée.', {}],
      ],
    },
    {
      id: 'dangers-dc', t: 'Le danger du courant continu', m: 'courant continu arc électrique danger coupure sectionneur pompier',
      el: {
        s: ['soleil', 120, 70, { on: 1 }],
        p: ['pv', 280, 180, { on: 1 }],
        f: ['fi', [340, 180, 560, 180], { c: 'dcp', v: 1 }],
        e: ['eclair', 460, 200, { on: 0 }],
        d: ['inter', 600, 180, { n: 1 }],
      },
      e: [
        ['Toujours sous tension', 'Tant qu’il y a de la lumière, les modules produisent : les câbles côté continu restent sous tension même onduleur coupé.', 'Tant qu’il fait jour, les panneaux produisent, même si l’onduleur est coupé.', {}],
        ['L’arc électrique', 'Le courant continu ne passe pas par zéro : un arc ouvert sous charge s’entretient et peut provoquer un incendie.', 'Le courant continu peut créer un arc électrique dangereux.', { e: { on: 1 } }],
        ['Les règles', 'Sectionneur DC, connecteurs compatibles, pas de déconnexion en charge, signalisation pour les secours.', 'L’installation doit avoir des coupures adaptées et une signalisation.', { e: { on: 0 }, d: { n: 0 }, f: { v: 0 } }],
      ],
    },
    {
      id: 'kwc-production', t: 'Puissance crête et production', m: 'kwc puissance crête production kwh an france',
      el: {
        p1: ['pv', 220, 160, { on: 1 }],
        p2: ['pv', 330, 160, { on: 1 }],
        p3: ['pv', 440, 160, { on: 1 }],
        x: ['boite', 330, 280, { w: 220, h: 40, t: '3 kWc' }],
        c: ['cptE', 630, 220, { t: '3 600 kWh/an' }],
      },
      e: [
        ['Le kilowatt-crête', 'La puissance crête est la puissance des modules dans des conditions normalisées (1 000 W/m², 25 °C).', 'Le kWc est la puissance des panneaux dans des conditions idéales.', {}],
        ['Ce que l’on produit', 'En France, 1 kWc produit environ 1 000 à 1 400 kWh par an selon la région et l’orientation.', 'Un kWc produit environ 1 000 à 1 400 kWh par an.', {}],
        ['Comparer', 'Rapporter la production réelle aux kWc installés permet de détecter une panne ou un encrassement.', 'Comparer la production permet de repérer un problème.', {}],
      ],
    },
    {
      id: 'routeur-solaire', t: 'Le routeur solaire', m: 'routeur solaire surplus chauffe-eau résistance gradateur',
      el: {
        p: ['pv', 160, 160, { on: 1 }],
        r: ['boite', 380, 220, { w: 110, h: 50, t: 'Routeur' }],
        b: ['bal', 620, 240, { n: 0.3, s: 0.9 }],
        c: ['cptE', 380, 360, { t: '0 W injecté' }],
        f: ['fi', [440, 220, 570, 220], { c: 'L', v: 1 }],
      },
      e: [
        ['Détecter le surplus', 'Le routeur mesure en permanence ce qui part vers le réseau.', 'Le routeur repère l’électricité en trop.', {}],
        ['L’envoyer au chauffe-eau', 'Il dirige ce surplus vers la résistance du chauffe-eau en modulant la puissance.', 'Il l’envoie dans le chauffe-eau.', { b: { n: 0.8 } }],
        ['Le résultat', 'L’eau chaude est en partie solaire ; la résistance n’utilise le réseau qu’en complément.', 'Votre eau chaude est chauffée en partie par le soleil.', {}],
      ],
    },
    {
      id: 'nettoyage-pv', t: 'L’encrassement des modules', m: 'encrassement nettoyage poussière fiente mousse perte',
      el: {
        p: ['pv', 400, 200, { on: 1, s: 1.6 }],
        pa: ['part', 400, 200, { on: 1, w: 160, h: 90, n: 0.5, c: '#8A7F72' }],
        j: ['jauge', 400, 360, { w: 300, n: 0.85, t: 'Production 85 %' }],
        g: ['goutte', 250, 150, { on: 0, n: 3, h: 60 }],
      },
      e: [
        ['La saleté', 'Poussières, pollens, fientes, mousses en bas de module réduisent la lumière reçue.', 'La saleté empêche la lumière d’atteindre les cellules.', {}],
        ['La pluie nettoie', 'Une inclinaison suffisante permet à la pluie de nettoyer en grande partie.', 'La pluie nettoie souvent les panneaux.', { g: { on: 1 }, pa: { n: 0.2 } }],
        ['Nettoyer prudemment', 'Si nécessaire, eau douce et brosse souple, sans haute pression ni produit abrasif, avec les précautions de travail en hauteur.', 'Si besoin, on nettoie doucement à l’eau.', { g: { on: 0 }, pa: { on: 0 }, j: { n: 1, t: 'Production 100 %' } }],
      ],
    },
    {
      id: 'micro-onduleur', t: 'Micro-onduleurs et onduleur central', m: 'micro-onduleur central string comparaison surveillance',
      el: {
        p1: ['pv', 200, 140, { on: 1 }],
        p2: ['pv', 330, 140, { on: 1 }],
        o1: ['ond', 200, 260, { on: 1, s: 0.6 }],
        o2: ['ond', 330, 260, { on: 1, s: 0.6 }],
        o: ['ond', 600, 200, { on: 1 }],
        p3: ['pv', 600, 80, { on: 1 }],
      },
      e: [
        ['Un onduleur central', 'Un seul onduleur pour une ou plusieurs chaînes : économique, mais sensible aux ombres et au module le plus faible.', 'Un seul onduleur pour tous les panneaux.', {}],
        ['Un micro-onduleur par module', 'Chaque module a son onduleur : production indépendante, suivi module par module, plus de tension continue élevée sur le toit.', 'Un petit onduleur par panneau.', {}],
        ['Choisir', 'Toiture ombragée ou multi-orientée : micro-onduleurs ou optimiseurs. Grande toiture homogène : onduleur central.', 'Le choix dépend de la toiture.', {}],
      ],
    },
    {
      id: 'raccordement-reseau', t: 'Le raccordement au réseau', m: 'raccordement réseau enedis contrat injection compteur production',
      el: {
        m: ['maison', 220, 230, { w: 220, h: 180 }],
        c: ['cptE', 420, 230, { t: 'Double sens' }],
        r: ['transfo', 640, 230, { on: 1 }],
        f: ['fi', [330, 230, 380, 230], { c: 'L', v: 1 }],
        f2: ['fi', [460, 230, 600, 230], { c: 'L', v: 1 }],
      },
      e: [
        ['Déclarer', 'Toute installation raccordée au réseau doit être déclarée au gestionnaire de réseau, même en autoconsommation.', 'Une installation solaire doit être déclarée.', {}],
        ['Le compteur', 'Le compteur communicant mesure à la fois ce qui est soutiré et ce qui est injecté.', 'Le compteur mesure ce qui entre et ce qui sort.', {}],
        ['Le contrat', 'Vente du surplus, vente totale ou autoconsommation sans vente : chaque option a ses conditions.', 'Plusieurs contrats sont possibles.', {}],
      ],
    },
    {
      id: 'pv-pac', t: 'Associer photovoltaïque et PAC', m: 'pv pac pilotage surplus ballon tampon préchauffage',
      el: {
        s: ['soleil', 100, 70, { on: 1 }],
        p: ['pv', 220, 160, { on: 1 }],
        ue: ['ue', 460, 260, { on: 1 }],
        b: ['bal', 660, 260, { n: 0.4, k: 'tampon' }],
        f: ['fi', [270, 160, 440, 160, 440, 220], { c: 'L', v: 1 }],
      },
      e: [
        ['Un décalage', 'Le chauffage est surtout nécessaire en hiver et le soir, quand la production solaire est faible.', 'On chauffe surtout quand le soleil produit peu.', {}],
        ['Stocker en chaleur', 'Faire fonctionner la PAC en journée quand le soleil produit, en chargeant un ballon ou la masse du bâtiment.', 'On fait fonctionner la PAC quand le soleil produit.', { b: { n: 0.8 } }],
        ['L’eau chaude', 'L’eau chaude sanitaire en journée est la meilleure façon de valoriser le surplus toute l’année.', 'Chauffer l’eau en journée est la meilleure utilisation.', {}],
      ],
    },
    {
      id: 'degradation-modules', t: 'Le vieillissement des modules', m: 'dégradation module garantie 25 ans perte annuelle',
      el: {
        p: ['pv', 220, 160, { on: 1, s: 1.4 }],
        h: ['horl', 220, 330, { on: 1 }],
        g: ['graph', 520, 220, { w: 340, h: 200, pts: [1, 0.98, 0.96, 0.94, 0.92, 0.9, 0.88], xl: 'Années', yl: 'Puissance', n: 1 }],
      },
      e: [
        ['Une baisse lente', 'Un module perd environ 0,3 à 0,5 % de puissance par an.', 'Un panneau perd un peu de puissance chaque année.', {}],
        ['La garantie', 'Les fabricants garantissent souvent 80 à 90 % de la puissance après 25 ans.', 'Après 25 ans, il produit encore la majorité de sa puissance.', {}],
        ['Les défauts', 'Une baisse brutale signale un défaut : module abîmé, connecteur, onduleur. La surveillance le détecte.', 'Une baisse soudaine signale une panne.', { g: { pts: [1, 0.98, 0.96, 0.7, 0.68, 0.66, 0.64] } }],
      ],
    },
    {
      id: 'sens-courant-batterie', t: 'Batterie : capacité et profondeur de décharge', m: 'capacité kwh profondeur décharge cycles durée vie',
      el: {
        b: ['batte', 260, 230, { n: 0.9, s: 1.6 }],
        j: ['jauge', 560, 160, { w: 240, n: 0.9, t: 'Charge 90 %' }],
        c: ['cadran', 560, 320, { n: 0.3, t: '3 000 cycles' }],
      },
      e: [
        ['La capacité', 'La capacité utile en kWh dit combien d’énergie la batterie restitue réellement.', 'La capacité dit combien d’énergie la batterie peut rendre.', {}],
        ['La profondeur de décharge', 'Ne pas décharger complètement préserve la durée de vie ; le système limite la décharge.', 'On évite de la vider complètement pour qu’elle dure.', { b: { n: 0.15 }, j: { n: 0.15, t: 'Charge 15 %' } }],
        ['Les cycles', 'La durée de vie s’exprime en nombre de cycles et en années ; la température du local compte aussi.', 'Sa durée de vie dépend du nombre de charges et de la température.', {}],
      ],
    },
  ],
};
