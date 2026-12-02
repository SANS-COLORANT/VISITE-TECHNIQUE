// Rubrique : installation et maintenance photovoltaïque.
export default {
  id: 'pvInstallation',
  titre: 'Poser et suivre du solaire',
  icone: 'flash',
  resume: 'Orientation, ombrages, chaînes, protections, raccordement, suivi et nettoyage.',
  fiches: [
    {
      id: 'pvi-orientation-inclinaison', t: 'Orientation et inclinaison', m: 'orientation inclinaison panneaux sud est ouest production',
      el: {
        s: ['soleil', 160, 90, { on: 1 }],
        p: ['pv', 420, 220, { on: 1 }],
        j: ['jauge', 420, 380, { w: 260, n: 0.9, t: 'Production' }],
      },
      e: [
        ['L’optimum', 'Plein sud, inclinaison d’environ 30 à 35 degrés.', 'Plein sud et un peu incliné, c’est le mieux.', {}],
        ['Est-ouest', 'Production étalée sur la journée, un peu moindre.', 'Est et ouest produisent matin et soir.', { j: { n: 0.8 } }],
        ['L’autoconsommation', 'Un étalement peut mieux coller aux usages.', 'Ça peut mieux suivre les besoins.', {}],
      ],
    },
    {
      id: 'pvi-ombrage', t: 'L’effet d’une ombre', m: 'ombrage panneau chaîne perte production diode bypass optimiseur',
      el: {
        a: ['pv', 220, 230, { on: 1 }],
        b: ['pv', 400, 230, { on: 0 }],
        c: ['pv', 580, 230, { on: 1 }],
        t: ['arbre', 400, 90, { n: 1 }],
      },
      e: [
        ['Une ombre partielle', 'Un panneau ombragé peut freiner toute la chaîne.', 'Un panneau à l’ombre ralentit les autres.', {}],
        ['Les diodes', 'Des diodes de contournement limitent la perte.', 'Des diodes limitent la perte.', {}],
        ['Les optimiseurs', 'Optimiseurs ou micro-onduleurs isolent chaque panneau.', 'Des boîtiers rendent chaque panneau indépendant.', { a: { a: 1 }, c: { a: 1 } }],
      ],
    },
    {
      id: 'pvi-chaine-tension', t: 'Les chaînes de panneaux', m: 'chaîne string tension série onduleur plage mppt',
      el: {
        a: ['pv', 180, 160, { on: 1 }],
        b: ['pv', 340, 160, { on: 1 }],
        c: ['pv', 500, 160, { on: 1 }],
        o: ['ond', 400, 340, { on: 1 }],
        l: ['fi', [180, 220, 400, 300], { c: 'dcp', v: 1 }],
      },
      e: [
        ['En série', 'Les tensions des panneaux s’additionnent.', 'Les panneaux en ligne additionnent leur tension.', {}],
        ['La plage', 'La tension doit rester dans la plage de l’onduleur.', 'La tension doit convenir à l’onduleur.', {}],
        ['Par grand froid', 'La tension monte : à vérifier au calcul.', 'Par grand froid, la tension monte.', {}],
      ],
    },
    {
      id: 'pvi-protection-dc', t: 'Les protections côté continu', m: 'protection courant continu sectionneur parafoudre arc électrique',
      el: {
        p: ['pv', 200, 160, { on: 1 }],
        s: ['inter', 400, 260, { on: 1 }],
        o: ['ond', 600, 260, { on: 1 }],
        e: ['eclair', 400, 140, { on: 0 }],
      },
      e: [
        ['Le danger', 'Le courant continu ne s’éteint pas tout seul : arc durable.', 'Le courant continu est dangereux.', {}],
        ['Le sectionneur', 'Un sectionneur adapté permet de couper sous charge.', 'Un interrupteur spécial permet de couper.', {}],
        ['Les surtensions', 'Parafoudres côté continu selon l’exposition.', 'Des protections contre la foudre.', { e: { on: 1 } }],
      ],
    },
    {
      id: 'pvi-raccordement-reseau', t: 'Le raccordement au réseau', m: 'raccordement réseau gestionnaire demande injection compteur',
      el: {
        o: ['ond', 200, 260, { on: 1 }],
        c: ['cptE', 420, 260, { t: 'Compteur' }],
        r: ['transfo', 640, 260, { on: 1 }],
      },
      e: [
        ['La demande', 'Une demande de raccordement est faite au gestionnaire.', 'On déclare l’installation au réseau.', {}],
        ['Le compteur', 'Le compteur mesure ce qui est injecté.', 'Le compteur compte ce qui part.', {}],
        ['La conformité', 'Attestation de conformité avant mise en service.', 'Un contrôle est fait avant.', {}],
      ],
    },
    {
      id: 'pvi-fixation-toiture', t: 'La fixation en toiture', m: 'fixation toiture crochets rails étanchéité tuiles vent',
      el: {
        t: ['pl', 400, 260, { w: 480, n: 0.6 }],
        a: ['boite', 260, 230, { w: 20, h: 40, t: '' }],
        b: ['boite', 540, 230, { w: 20, h: 40, t: '' }],
        p: ['pv', 400, 180, { on: 1 }],
      },
      e: [
        ['Les crochets', 'Fixés à la charpente, sous les tuiles.', 'Des crochets s’accrochent à la charpente.', {}],
        ['L’étanchéité', 'Les tuiles sont recoupées pour ne pas créer de fuite.', 'Le toit doit rester étanche.', {}],
        ['Le vent', 'Les fixations résistent aux efforts d’arrachement.', 'Les fixations tiennent face au vent.', {}],
      ],
    },
    {
      id: 'pvi-suivi-production', t: 'Suivre la production', m: 'suivi production application monitoring alerte défaut',
      el: {
        e: ['ecran', 260, 230, { t: 'kWh' }],
        g: ['graph', 520, 230, { w: 260, h: 160, pts: [0.1, 0.5, 0.9, 0.5, 0.1] }],
        p: ['pv', 260, 380, { on: 1 }],
      },
      e: [
        ['La courbe', 'La production suit une cloche dans la journée.', 'La production monte et descend avec le soleil.', {}],
        ['Comparer', 'Comparer aux jours ensoleillés précédents.', 'On compare avec d’autres beaux jours.', {}],
        ['Alerter', 'Une chute anormale révèle un défaut.', 'Une baisse anormale signale un problème.', { g: { pts: [0.1, 0.2, 0.3, 0.2, 0.1] } }],
      ],
    },
    {
      id: 'pvi-nettoyage', t: 'Nettoyer les panneaux', m: 'nettoyage panneaux poussière pollen fientes eau douce',
      el: {
        p: ['pv', 400, 200, { on: 1 }],
        d: ['part', 400, 200, { on: 1, c: '#A04000' }],
        g: ['goutte', 600, 140, { on: 1 }],
      },
      e: [
        ['La pluie suffit souvent', 'Inclinés, les panneaux se nettoient en partie seuls.', 'La pluie nettoie souvent.', {}],
        ['Les salissures', 'Fientes, pollens, poussières agricoles réduisent la production.', 'Certaines saletés réduisent la production.', {}],
        ['Le nettoyage', 'Eau douce, brosse souple, jamais de produit abrasif.', 'De l’eau et une brosse douce.', { d: { on: 0 } }],
      ],
    },
    {
      id: 'pvi-degradation', t: 'Le vieillissement des panneaux', m: 'dégradation panneaux perte annuelle garantie production 25 ans',
      el: {
        p: ['pv', 260, 230, { on: 1 }],
        g: ['graph', 540, 230, { w: 260, h: 160, pts: [1, 0.95, 0.9, 0.85] }],
        h: ['horl', 260, 380, { on: 1 }],
      },
      e: [
        ['Une baisse lente', 'Environ 0,5 % de production en moins par an.', 'Ils perdent un tout petit peu chaque année.', {}],
        ['La garantie', 'Garantie de production souvent sur 25 ans.', 'Ils sont garantis longtemps.', {}],
        ['Les défauts', 'Une baisse rapide n’est pas normale : à contrôler.', 'Une baisse rapide n’est pas normale.', {}],
      ],
    },
    {
      id: 'pvi-routeur-ecs', t: 'Le routeur solaire', m: 'routeur solaire surplus ballon résistance autoconsommation',
      el: {
        p: ['pv', 180, 160, { on: 1 }],
        r: ['boite', 400, 260, { w: 120, h: 80, t: 'Routeur' }],
        b: ['cuve', 620, 260, { n: 0.6, c: 'ecs', s: 0.6 }],
      },
      e: [
        ['Le surplus', 'Le routeur détecte l’électricité qui partirait sur le réseau.', 'Il repère le surplus solaire.', {}],
        ['Le ballon', 'Il l’envoie dans la résistance du chauffe-eau.', 'Il chauffe le ballon avec.', { b: { n: 0.9 } }],
        ['Le gain', 'L’eau chaude est produite gratuitement.', 'L’eau chaude devient gratuite.', {}],
      ],
    },
    {
      id: 'pvi-batterie-stockage', t: 'Stocker dans une batterie', m: 'batterie stockage solaire soir autonomie coût',
      el: {
        p: ['pv', 180, 160, { on: 1 }],
        b: ['batt', 420, 260, { n: 0.7 }],
        m: ['maison', 640, 260, { w: 180, h: 160, n: 0.5 }],
      },
      e: [
        ['Le principe', 'Le surplus de la journée est stocké pour le soir.', 'On garde le surplus pour le soir.', {}],
        ['La rentabilité', 'Le coût de la batterie pèse sur le retour sur investissement.', 'Une batterie coûte cher.', {}],
        ['Avant', 'Décaler les usages est souvent plus rentable.', 'Décaler ses usages est souvent mieux.', {}],
      ],
    },
    {
      id: 'pvi-securite-intervention', t: 'Intervenir sur une installation solaire', m: 'sécurité intervention photovoltaïque tension permanente pompiers',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        p: ['pv', 320, 180, { on: 1 }],
        x: ['boite', 560, 260, { w: 180, h: 60, t: 'Danger DC' }],
      },
      e: [
        ['Toujours sous tension', 'Tant qu’il y a de la lumière, les panneaux produisent.', 'Au soleil, les panneaux produisent toujours.', {}],
        ['Les précautions', 'Habilitation adaptée, coupure côté onduleur, outils isolés.', 'Il faut être formé et équipé.', {}],
        ['La signalisation', 'Étiquettes pour avertir les secours.', 'Des étiquettes préviennent les secours.', { x: { a: 1 } }],
      ],
    },
    {
      id: 'pvi-surimposition-integration', t: 'Intégré ou surimposé', m: 'intégration bâti surimposition toiture ventilation panneaux',
      el: {
        a: ['pl', 240, 260, { w: 220, n: 0.6 }],
        b: ['pv', 240, 220, { on: 1 }],
        c: ['pl', 560, 260, { w: 220, n: 0.6 }],
        d: ['pv', 560, 260, { on: 1 }],
      },
      e: [
        ['Surimposé', 'Les panneaux sont posés au-dessus de la couverture.', 'Les panneaux sont posés sur le toit.', {}],
        ['Intégré', 'Ils remplacent la couverture.', 'Ils remplacent les tuiles.', {}],
        ['La ventilation', 'Un panneau bien ventilé produit plus.', 'Un panneau aéré produit plus.', {}],
      ],
    },
    {
      id: 'pvi-temperature-rendement', t: 'La chaleur réduit la production', m: 'température panneaux rendement chaleur été perte coefficient',
      el: {
        s: ['soleil', 160, 90, { on: 1 }],
        p: ['pv', 400, 200, { on: 1 }],
        t: ['thermo', 620, 200, { n: 65 }],
      },
      e: [
        ['Le paradoxe', 'Chauds, les panneaux produisent moins.', 'Trop chauds, les panneaux produisent moins.', {}],
        ['L’ordre de grandeur', 'Environ 0,4 % de moins par degré au-dessus de 25 °C.', 'Un peu moins pour chaque degré en plus.', {}],
        ['Le printemps', 'Les meilleures journées sont souvent froides et ensoleillées.', 'Le printemps est souvent idéal.', { t: { n: 30 } }],
      ],
    },
    {
      id: 'pvi-onduleur-entretien', t: 'Entretenir l’onduleur', m: 'onduleur entretien ventilation poussière durée vie remplacement',
      el: {
        o: ['ond', 300, 230, { on: 1 }],
        v: ['vent', 500, 160, { on: 1 }],
        h: ['horl', 500, 320, { on: 1 }],
      },
      e: [
        ['La chaleur', 'Placé au frais et ventilé, il dure plus longtemps.', 'Il doit rester au frais.', {}],
        ['La poussière', 'Dépoussiérer les ailettes de refroidissement.', 'On enlève la poussière.', {}],
        ['La durée', 'Souvent remplacé une fois pendant la vie des panneaux.', 'On le change souvent une fois.', {}],
      ],
    },
    {
      id: 'pvi-dimensionner-autoconso', t: 'Dimensionner pour autoconsommer', m: 'dimensionnement autoconsommation puissance consommation journée',
      el: {
        p: ['pv', 200, 160, { on: 1 }],
        g: ['graph', 460, 230, { w: 300, h: 180, pts: [0.2, 0.7, 0.9, 0.5] }],
        c: ['cptE', 200, 340, { t: 'kWh' }],
      },
      e: [
        ['Partir des usages', 'Étudier la consommation de journée.', 'On regarde ce qu’on consomme en journée.', {}],
        ['Le bon niveau', 'Une installation trop grande revend beaucoup à bas prix.', 'Trop grande, on revend à bas prix.', {}],
        ['Évoluer', 'Prévoir les usages futurs : véhicule, PAC.', 'On pense aux besoins futurs.', {}],
      ],
    },
  ],
};
