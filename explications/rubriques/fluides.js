// Rubrique : les fluides caloporteurs et leurs propriétés.
export default {
  id: 'fluides',
  titre: 'Fluides',
  icone: 'water',
  resume: 'Eau, glycol, frigorigènes, air, vapeur : propriétés et conséquences sur les installations.',
  fiches: [
    {
      id: 'fluide-caloporteur', t: 'Qu’est-ce qu’un fluide caloporteur', m: 'fluide caloporteur transport chaleur eau air glycol',
      el: {
        h: ['chaud', 160, 230, { on: 1, k: 'gaz', s: 0.6 }],
        t: ['tu', [230, 200, 560, 200], { c: 'ch', v: 1 }],
        r: ['tu', [560, 280, 230, 280], { c: 'fr', v: 1 }],
        e: ['rad', 640, 240, { n: 1 }],
      },
      e: [
        ['Transporter la chaleur', 'Un fluide se charge de chaleur à la production et la cède aux émetteurs.', 'Un liquide ou de l’air transporte la chaleur.', {}],
        ['Le choix du fluide', 'Eau, eau glycolée, air, frigorigène ou vapeur selon températures et usages.', 'Selon l’installation, on utilise de l’eau, de l’air ou un autre fluide.', {}],
        ['La boucle', 'Il revient refroidi pour se recharger : c’est un circuit fermé.', 'Il revient refroidi et repart chauffer : c’est une boucle.', { $r: [['r', 'Retour']] }],
      ],
    },
    {
      id: 'capacite-eau-air', t: 'Eau contre air', m: 'eau air capacité thermique volumique comparaison gaine tuyau',
      el: {
        t: ['tu', [120, 150, 680, 150], { c: 'ch', v: 1, w: 8 }],
        g: ['ga', [120, 320, 680, 320], { c: 'ch', v: 1, w: 90 }],
        a: ['txt', 400, 110, { t: 'Eau : petit tuyau', s: 13 }],
        b: ['txt', 400, 420, { t: 'Air : grosse gaine', s: 13 }],
      },
      e: [
        ['Une énorme différence', 'Un litre d’eau transporte environ 3 500 fois plus de chaleur qu’un litre d’air.', 'L’eau transporte beaucoup plus de chaleur que l’air.', {}],
        ['Conséquence', 'Pour la même puissance, une gaine d’air est bien plus grosse qu’un tuyau d’eau.', 'Pour l’air, il faut de très grosses gaines.', {}],
        ['Le choix', 'L’eau pour transporter loin, l’air pour diffuser dans la pièce.', 'L’eau transporte, l’air diffuse.', {}],
      ],
    },
    {
      id: 'glycol-concentration', t: 'La concentration de glycol', m: 'glycol concentration point congélation réfractomètre antigel',
      el: {
        c: ['cadran', 300, 200, { n: 0.3, t: '-15 °C' }],
        g: ['graph', 560, 210, { w: 260, h: 200, pts: [0.95, 0.8, 0.62, 0.4, 0.15], xl: '% glycol', yl: 'gel' }],
        r: ['goutte', 300, 340, { on: 1 }],
      },
      e: [
        ['Abaisser le point de gel', 'Plus il y a de glycol, plus le point de congélation descend.', 'L’antigel empêche l’eau de geler.', {}],
        ['Mesurer', 'Un réfractomètre ou un densimètre donne la protection réelle.', 'On mesure la protection avec un petit appareil.', {}],
        ['Ni trop ni trop peu', 'Trop de glycol : plus visqueux, moins d’échange, pompe sollicitée.', 'Trop d’antigel réduit l’efficacité.', { c: { n: 0.6, t: '-35 °C' }, g: { m: 0.8 } }],
      ],
    },
    {
      id: 'viscosite-temperature', t: 'La viscosité', m: 'viscosité fluide température froid pertes de charge pompe',
      el: {
        a: ['goutte', 240, 200, { on: 1 }],
        b: ['goutte', 560, 200, { on: 1 }],
        la: ['txt', 240, 300, { t: 'Chaud : fluide', s: 13 }],
        lb: ['txt', 560, 300, { t: 'Froid : épais', s: 13 }],
        p: ['pomp', 400, 380, { on: 1, v: 1 }],
      },
      e: [
        ['Ce que c’est', 'La viscosité mesure la résistance d’un fluide à l’écoulement.', 'C’est l’épaisseur du liquide.', {}],
        ['Elle dépend de la température', 'Froid, un fluide (surtout glycolé) est plus visqueux.', 'Froid, le liquide est plus épais.', {}],
        ['Conséquence', 'Plus de pertes de charge : la pompe peine, le débit chute.', 'La pompe a plus de mal à le faire circuler.', { p: { v: 0.5, a: 1 } }],
      ],
    },
    {
      id: 'masse-volumique-eau', t: 'La densité de l’eau change', m: 'masse volumique eau température 4 °C stratification',
      el: {
        b: ['bal', 400, 230, { k: 'tampon', n: 0.7, s: 1.3 }],
        a: ['txt', 600, 140, { t: 'Chaude : légère', s: 13 }],
        c: ['txt', 600, 320, { t: 'Froide : lourde', s: 13 }],
      },
      e: [
        ['Chaude, plus légère', 'L’eau chaude est moins dense : elle monte.', 'L’eau chaude monte.', {}],
        ['La stratification', 'Dans un ballon, l’eau se range en couches chaude en haut, froide en bas.', 'Dans un ballon, l’eau chaude reste en haut.', {}],
        ['La particularité de 4 °C', 'L’eau est la plus dense vers 4 °C : la glace flotte et les lacs gèlent par le dessus.', 'L’eau est la plus lourde à 4 °C, c’est pour ça que la glace flotte.', {}],
      ],
    },
    {
      id: 'chaleur-latente-sensible', t: 'Chaleur sensible et latente', m: 'chaleur sensible latente vaporisation changement état énergie',
      el: {
        g: ['graph', 400, 210, { w: 500, h: 240, pts: [0.05, 0.3, 0.3, 0.3, 0.3, 0.6, 0.9], xl: 'énergie', yl: 'température' }],
        th: ['thermo', 720, 210, { n: 100 }],
        b: ['bulles', 720, 360, { on: 1, w: 60, h: 30 }],
      },
      e: [
        ['Sensible', 'L’énergie apportée fait monter la température.', 'D’abord la chaleur fait monter la température.', { g: { m: 0.15 } }],
        ['Latente', 'Au changement d’état, l’énergie sert à vaporiser : la température reste constante.', 'Quand l’eau bout, elle absorbe beaucoup d’énergie sans chauffer plus.', { g: { m: 0.5 } }],
        ['Pourquoi c’est utile', 'Vapeur, frigorigènes et condensation exploitent cette énergie latente importante.', 'Les clims et chaudières à condensation utilisent cette énergie.', { g: { m: 0.9 } }],
      ],
    },
    {
      id: 'frigorigene-proprietes', t: 'Ce qu’on attend d’un frigorigène', m: 'frigorigène propriétés pression ébullition gwp sécurité',
      el: {
        e: ['evap', 220, 230, { on: 1, n: 0.5 }],
        c: ['cond', 580, 230, { on: 1 }],
        a: ['fl', [280, 200, 520, 200], { c: 'bpg', v: 1 }],
        b: ['fl', [520, 260, 280, 260], { c: 'hpl', v: 1 }],
      },
      e: [
        ['Bouillir à basse température', 'Il doit s’évaporer à basse température pour capter la chaleur de l’air ou du sol.', 'Il doit bouillir même quand il fait froid.', {}],
        ['Des pressions raisonnables', 'Pressions de travail compatibles avec les équipements.', 'Ses pressions doivent rester maîtrisables.', {}],
        ['Sécurité et climat', 'Faible toxicité et inflammabilité maîtrisée, faible effet de serre (GWP).', 'Il doit être sûr et peu polluant pour le climat.', {}],
      ],
    },
    {
      id: 'eau-glacee-glycolee', t: 'Eau glacée et eau glycolée', m: 'eau glacée 7 12 °C glycol groupe froid batterie froide',
      el: {
        u: ['comp', 200, 230, { on: 1 }],
        a: ['tu', [260, 200, 600, 200], { c: 'gl', v: 1 }],
        b: ['tu', [600, 260, 260, 260], { c: 'fr', v: 1 }],
        c: ['batt', 660, 230, { on: 1 }],
        t1: ['sond', 420, 160, { n: 7 }],
        t2: ['sond', 420, 300, { n: 12 }],
      },
      e: [
        ['Le régime classique', 'Départ vers 7 °C, retour vers 12 °C pour les batteries froides.', 'L’eau part à 7 °C et revient à 12 °C.', {}],
        ['Le glycol', 'Ajouté si le circuit passe dehors ou en dessous de 0 °C.', 'On ajoute de l’antigel si le circuit risque de geler.', {}],
        ['Déshumidifier', 'Une eau assez froide condense l’humidité de l’air sur la batterie.', 'L’eau froide retire aussi l’humidité de l’air.', {}],
      ],
    },
    {
      id: 'huile-thermique', t: 'L’huile thermique', m: 'huile thermique fluide haute température industrie sans pression',
      el: {
        h: ['chaud', 200, 230, { on: 1, k: 'fioul', s: 0.7 }],
        t: ['tu', [270, 230, 600, 230], { c: 'ch', v: 1 }],
        th: ['thermo', 420, 120, { n: 280 }],
        m: ['mano', 600, 330, { n: 2, mx: 10, t: 'bar' }],
      },
      e: [
        ['Très chaud sans pression', 'L’huile atteint 250-300 °C sans pression élevée, contrairement à l’eau.', 'Elle peut être très chaude sans pression.', {}],
        ['Pour l’industrie', 'Séchage, cuisson, process.', 'On l’utilise dans les usines.', {}],
        ['Précautions', 'Inflammable, elle vieillit : analyses régulières et sécurités spécifiques.', 'Elle demande des précautions particulières.', { th: { a: 1 } }],
      ],
    },
    {
      id: 'air-humide-contenu', t: 'L’air contient de l’eau', m: 'air humide vapeur eau humidité relative absolue saturation',
      el: {
        p: ['piece', 400, 230, { w: 500, h: 300, t: '20 °C' }],
        h: ['multi', 400, 230, { t: '50 % HR' }],
        g: ['goutte', 600, 140, { on: 0 }],
      },
      e: [
        ['De la vapeur invisible', 'L’air contient de la vapeur d’eau, en quantité limitée par la température.', 'L’air contient de l’eau invisible.', {}],
        ['L’humidité relative', 'Pourcentage de ce que l’air pourrait contenir au maximum à cette température.', 'Le pourcentage indique à quel point l’air est chargé.', {}],
        ['À saturation', 'À 100 %, l’eau se dépose : buée, condensation.', 'À 100 %, l’eau se dépose en buée.', { h: { t: '100 % HR' }, g: { on: 1 } }],
      ],
    },
    {
      id: 'gaz-combustibles-comparaison', t: 'Gaz naturel, propane, fioul, bois', m: 'combustibles comparaison pouvoir calorifique stockage',
      el: {
        a: ['flam', 160, 220, { on: 1, n: 0.6 }],
        b: ['cuve', 340, 240, { n: 0.6, c: 'gz', s: 0.5 }],
        c: ['cuve', 500, 240, { n: 0.6, c: 'fi', s: 0.5 }],
        d: ['silo', 660, 230, { n: 0.6, s: 0.5 }],
      },
      e: [
        ['Réseau ou stockage', 'Gaz naturel en réseau ; propane, fioul, bois stockés sur place.', 'Certains arrivent par réseau, d’autres sont stockés chez vous.', {}],
        ['Énergie et volume', 'Le stockage dépend de l’énergie contenue par m³ : le bois prend beaucoup de place.', 'Le bois demande plus de place de stockage.', { d: { a: 1 } }],
        ['Émissions', 'Le contenu carbone diffère selon le combustible.', 'Ils ne polluent pas tous autant.', { d: { a: 0 } }],
      ],
    },
    {
      id: 'eau-chaude-pression-ebullition', t: 'Bouillir à plus de 100 °C', m: 'ébullition pression eau surchauffée 120 °C cocotte',
      el: {
        m: ['mano', 260, 150, { n: 0, mx: 4, t: 'bar' }],
        th: ['thermo', 540, 150, { n: 100 }],
        b: ['bulles', 400, 320, { on: 1, w: 200, h: 60 }],
      },
      e: [
        ['À pression atmosphérique', 'L’eau bout à 100 °C au niveau de la mer.', 'Normalement, l’eau bout à 100 °C.', {}],
        ['Sous pression', 'Plus la pression est élevée, plus l’eau bout tard : 2 bar relatifs, environ 133 °C.', 'Sous pression, elle bout plus tard, comme dans une cocotte.', { m: { n: 2 }, th: { n: 133 }, b: { on: 0 } }],
        ['Application', 'Les réseaux d’eau surchauffée transportent de l’eau à plus de 100 °C sans vapeur.', 'Certains réseaux transportent de l’eau à plus de 100 °C.', {}],
      ],
    },
    {
      id: 'fluide-incompressible', t: 'L’eau ne se comprime pas', m: 'incompressible eau dilatation pression vase coup bélier',
      el: {
        t: ['tu', [120, 230, 600, 230], { c: 'ch', v: 0 }],
        v: ['van', 600, 230, { n: 0 }],
        m: ['mano', 360, 120, { n: 1.5, mx: 6, t: 'bar' }],
        x: ['vase', 200, 360, {}],
      },
      e: [
        ['Incompressible', 'L’eau ne se comprime presque pas : la moindre dilatation fait monter la pression.', 'L’eau ne se tasse pas.', {}],
        ['Sans vase', 'Circuit fermé qui chauffe sans vase : la pression monte jusqu’à la soupape.', 'Sans vase d’expansion, la pression monterait très vite.', { m: { n: 4, a: 1 } }],
        ['Le vase', 'Le vase d’expansion absorbe ce volume grâce à son coussin de gaz.', 'Le vase absorbe ce surplus.', { m: { n: 1.8, a: 0 }, x: { a: 1 } }],
      ],
    },
    {
      id: 'fluides-melange-interdit', t: 'Ne pas mélanger les fluides', m: 'mélange fluides incompatibles glycol inhibiteur frigorigène huile',
      el: {
        a: ['goutte', 260, 200, { on: 1 }],
        b: ['goutte', 540, 200, { on: 1 }],
        x: ['boite', 400, 340, { w: 260, h: 40, t: 'Vérifier la compatibilité' }],
      },
      e: [
        ['Glycols différents', 'Deux glycols ou inhibiteurs de marques différentes peuvent réagir et former des dépôts.', 'Deux produits différents peuvent mal réagir ensemble.', {}],
        ['Frigorigènes', 'On ne complète jamais un circuit avec un autre frigorigène que celui d’origine.', 'On ne mélange jamais deux gaz de clim.', { b: { a: 1 } }],
        ['La règle', 'Identifier le fluide en place, sinon vidanger et rincer.', 'On identifie le produit en place avant d’ajouter quoi que ce soit.', { b: { a: 0 }, x: { a: 1 } }],
      ],
    },
    {
      id: 'eau-osmosee-remplissage', t: 'Remplir avec de l’eau traitée', m: 'eau déminéralisée osmosée remplissage chauffage norme',
      el: {
        a: ['filt', 200, 230, { n: 0.3 }],
        t: ['tu', [260, 230, 560, 230], { c: 'ef', v: 1 }],
        c: ['cpt', 400, 160, { t: '320 L' }],
        h: ['chaud', 640, 230, { on: 0, k: 'cond', s: 0.6 }],
      },
      e: [
        ['Pourquoi', 'Les échangeurs modernes à faible section craignent le tartre et la corrosion.', 'Les chaudières récentes craignent l’eau calcaire.', {}],
        ['Comment', 'Remplir avec une eau déminéralisée ou adoucie selon les exigences du fabricant.', 'On remplit avec une eau traitée.', {}],
        ['Noter les volumes', 'Un compteur de remplissage suit les appoints : un appoint fréquent signale une fuite.', 'On note l’eau ajoutée pour repérer une fuite.', {}],
      ],
    },
    {
      id: 'saumure-sol-glycol', t: 'Le fluide des capteurs géothermiques', m: 'saumure fluide capteur géothermique monopropylène glycol',
      el: {
        s: ['sgeo', 300, 260, { on: 1 }],
        p: ['pomp', 520, 160, { on: 1, v: 1 }],
        th: ['thermo', 640, 300, { n: -3 }],
      },
      e: [
        ['Sous zéro', 'Le fluide revient de la PAC sous 0 °C : il doit être antigel.', 'Le liquide des capteurs descend sous zéro.', {}],
        ['Monopropylène glycol', 'Faible toxicité, recommandé quand il circule dans le sol.', 'On utilise un antigel peu toxique.', {}],
        ['Contrôle', 'Concentration et pression vérifiées régulièrement.', 'On vérifie sa concentration et sa pression.', {}],
      ],
    },
  ],
};
