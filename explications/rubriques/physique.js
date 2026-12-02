// Rubrique : physique utile au génie climatique.
export default {
  id: 'physique',
  titre: 'Physique de base',
  icone: 'calculator',
  resume: 'Chaleur, température, transferts, pression, changements d’état et écoulements.',
  fiches: [
    {
      id: 'chaleur-temperature', t: 'Chaleur et température', m: 'chaleur température énergie joule kwh différence',
      el: {
        a: ['cuve', 240, 260, { n: 0.3, c: 'ch', s: 0.7 }],
        b: ['cuve', 540, 260, { n: 0.9, c: 'ch', s: 1.4 }],
        ta: ['thermo', 240, 110, { n: 60 }],
        tb: ['thermo', 540, 100, { n: 60 }],
      },
      e: [
        ['La température', 'La température mesure le niveau d’agitation des molécules, en °C ou en kelvins.', 'La température dit si quelque chose est chaud ou froid.', {}],
        ['La chaleur', 'La chaleur est une énergie : elle dépend de la température, mais aussi de la quantité de matière.', 'La chaleur, c’est une quantité d’énergie.', {}],
        ['Même température, plus d’énergie', 'Une baignoire à 60 °C contient bien plus de chaleur qu’une tasse à 60 °C.', 'Une baignoire chaude contient plus de chaleur qu’une tasse à la même température.', { $r: [['b', 'Plus d’énergie']] }],
      ],
    },
    {
      id: 'conduction', t: 'La conduction', m: 'conduction conductivité lambda métal isolant contact',
      el: {
        f: ['flam', 160, 260, { on: 1, n: 0.8 }],
        b: ['tu', [200, 220, 700, 220], { c: 'ti', w: 22 }],
        t1: ['thermo', 300, 120, { n: 80 }],
        t2: ['thermo', 560, 120, { n: 30 }],
        m: ['mur', 400, 380, { w: 300, h: 60, k: 'iso' }],
      },
      e: [
        ['De proche en proche', 'La chaleur passe dans la matière de molécule en molécule, du chaud vers le froid.', 'La chaleur avance dans la matière, du chaud vers le froid.', {}],
        ['Conducteurs et isolants', 'Les métaux conduisent très bien (cuivre λ ≈ 380 W/m.K), les isolants très mal (laine minérale λ ≈ 0,035).', 'Le métal transmet très bien la chaleur, l’isolant très mal.', { t2: { n: 60 } }],
        ['En pratique', 'On veut conduire dans un échangeur et freiner dans un mur ou autour d’un tuyau.', 'On veut qu’elle passe dans un radiateur et pas à travers un mur.', { $r: [['m', 'Isolant']] }],
      ],
    },
    {
      id: 'convection', t: 'La convection', m: 'convection naturelle forcée air chaud monte radiateur',
      el: {
        pi: ['piece', 400, 240, { w: 540, h: 300 }],
        r: ['rad', 220, 300, { n: 1 }],
        a: ['ga', [220, 260, 220, 120, 580, 120, 580, 340, 260, 340], { c: 'ch', v: 1, w: 8 }],
        v: ['vent', 600, 260, { on: 0 }],
      },
      e: [
        ['L’air chaud monte', 'L’air réchauffé au contact du radiateur devient plus léger et monte ; l’air froid descend le remplacer.', 'L’air chauffé monte et l’air froid descend.', {}],
        ['Une boucle', 'Une circulation naturelle s’établit dans la pièce : c’est la convection naturelle.', 'Une boucle d’air se forme dans la pièce.', {}],
        ['La convection forcée', 'Un ventilateur accélère l’échange : ventilo-convecteur, batterie de CTA.', 'Un ventilateur peut accélérer ce mouvement.', { v: { on: 1 }, a: { v: 2 } }],
      ],
    },
    {
      id: 'rayonnement', t: 'Le rayonnement', m: 'rayonnement infrarouge soleil paroi froide confort température ressentie',
      el: {
        s: ['soleil', 160, 120, { on: 1 }],
        p: ['perso', 460, 280, { n: 0.6 }],
        a: ['fleche', 210, 150, { dx: 220, dy: 100, c: '#F2A23A', on: 1, t: 'Infrarouge' }],
        f: ['fenetre', 680, 240, { n: 0 }],
      },
      e: [
        ['Sans contact', 'Tout corps émet un rayonnement infrarouge selon sa température, qui traverse l’air sans le chauffer.', 'La chaleur peut voyager sans toucher, comme celle du soleil.', {}],
        ['Le confort', 'Notre corps échange par rayonnement avec les parois : une paroi froide donne une sensation de froid même avec un air à 20 °C.', 'Près d’une vitre froide, on a froid même si l’air est chaud.', { p: { n: 0.3 }, $r: [['f', 'Paroi froide']] }],
        ['Les émetteurs rayonnants', 'Planchers chauffants et panneaux rayonnants chauffent surtout par rayonnement : confort à température d’air plus basse.', 'Un plancher chauffant chauffe surtout par rayonnement.', { p: { n: 0.5 } }],
      ],
    },
    {
      id: 'pression-hydrostatique', t: 'La pression due à la hauteur d’eau', m: 'pression hydrostatique hauteur mce bar 10 m',
      el: {
        t: ['tu', [400, 80, 400, 380], { c: 'ef', w: 26 }],
        m1: ['mano', 520, 100, { n: 0.2, mx: 2 }],
        m2: ['mano', 520, 360, { n: 1.2, mx: 2 }],
        x: ['boite', 220, 230, { w: 160, h: 40, t: '10 m = 1 bar' }],
      },
      e: [
        ['Le poids de l’eau', 'Une colonne d’eau exerce une pression à sa base proportionnelle à sa hauteur : 10 m d’eau donnent environ 1 bar.', 'Plus il y a d’eau au-dessus, plus la pression est forte.', {}],
        ['En chaufferie', 'Dans un immeuble de 30 m, la pression statique en bas vaut environ 3 bar de plus qu’en haut.', 'En bas d’un immeuble, la pression est plus forte qu’en haut.', {}],
        ['Le remplissage', 'La pression de remplissage doit dépasser la hauteur statique pour que l’eau monte jusqu’au point haut.', 'Il faut assez de pression pour remplir jusqu’en haut.', {}],
      ],
    },
    {
      id: 'dilatation-eau', t: 'L’eau se dilate en chauffant', m: 'dilatation eau volume 4 % vase expansion',
      el: {
        c: ['cuve', 300, 260, { n: 0.6, c: 'fr', s: 1.2 }],
        th: ['thermo', 520, 220, { n: 10 }],
        j: ['jauge', 520, 380, { w: 220, n: 0.5, t: 'Volume 100 L' }],
      },
      e: [
        ['Le volume augmente', 'L’eau chauffée de 10 à 90 °C augmente son volume d’environ 3,5 %.', 'L’eau chaude prend plus de place que l’eau froide.', {}],
        ['Dans un circuit fermé', 'Le circuit ne peut pas grossir : sans vase d’expansion, la pression monterait jusqu’à l’ouverture de la soupape.', 'Dans un circuit fermé, il faut de la place pour ce surplus.', { c: { n: 0.75, c: 'ch' }, th: { n: 90 }, j: { n: 0.55, t: 'Volume 103,5 L' } }],
        ['L’exception à 4 °C', 'L’eau est la plus dense vers 4 °C et augmente de volume en gelant : un tuyau qui gèle éclate.', 'L’eau gonfle aussi quand elle gèle et fait éclater les tuyaux.', {}],
      ],
    },
    {
      id: 'changement-etat', t: 'Les changements d’état', m: 'changement état chaleur latente évaporation condensation fusion',
      el: {
        c: ['cuve', 300, 280, { n: 0.6, c: 'ef', s: 1.1 }],
        f: ['flam', 300, 380, { on: 1, n: 0.8 }],
        g: ['gaz', 300, 120, { on: 0, n: 0.6, c: '#E8F1F6' }],
        th: ['thermo', 540, 220, { n: 100 }],
      },
      e: [
        ['La chaleur latente', 'À 100 °C, l’eau continue d’absorber de la chaleur pour devenir vapeur, sans changer de température.', 'Pour transformer l’eau en vapeur, il faut beaucoup d’énergie.', {}],
        ['Beaucoup d’énergie', 'Vaporiser 1 kg d’eau demande environ 630 Wh, plus de six fois ce qu’il faut pour la chauffer de 10 à 100 °C.', 'C’est beaucoup plus que pour la chauffer.', { g: { on: 1 } }],
        ['Récupérée à la condensation', 'Cette énergie est rendue quand la vapeur se condense : c’est le principe des chaudières à condensation et des PAC.', 'Cette énergie revient quand la vapeur redevient eau.', {}],
      ],
    },
    {
      id: 'debit-vitesse-section', t: 'Débit, vitesse et section', m: 'débit vitesse section diamètre continuité',
      el: {
        a: ['tu', [80, 230, 400, 230], { c: 'ef', v: 1, w: 34 }],
        b: ['tu', [400, 230, 720, 230], { c: 'ef', v: 2.5, w: 14 }],
        x: ['boite', 400, 360, { w: 260, h: 40, t: 'Q = v × S' }],
      },
      e: [
        ['Le même débit partout', 'Dans un tube sans dérivation, le débit est le même dans toutes les sections.', 'La même quantité d’eau passe partout dans le tuyau.', {}],
        ['Section réduite, vitesse augmentée', 'Si la section diminue, la vitesse augmente dans le même rapport.', 'Si le tuyau rétrécit, l’eau va plus vite.', {}],
        ['Les conséquences', 'Vitesse élevée : bruit, érosion et pertes de charge. On choisit les diamètres pour rester sous des vitesses limites.', 'Trop de vitesse fait du bruit et use les tuyaux.', {}],
      ],
    },
    {
      id: 'bernoulli-venturi', t: 'L’effet Venturi', m: 'venturi bernoulli dépression rétrécissement vitesse pression',
      el: {
        a: ['tu', [80, 230, 330, 230], { c: 'ef', v: 1, w: 34 }],
        b: ['tu', [330, 230, 470, 230], { c: 'ef', v: 2.5, w: 14 }],
        c: ['tu', [470, 230, 720, 230], { c: 'ef', v: 1, w: 34 }],
        m1: ['mano', 200, 110, { n: 2, mx: 3 }],
        m2: ['mano', 400, 110, { n: 1.2, mx: 3 }],
      },
      e: [
        ['Vitesse contre pression', 'Quand l’eau accélère dans un rétrécissement, sa pression baisse.', 'Quand l’eau accélère, sa pression baisse.', {}],
        ['Mesurer un débit', 'L’écart de pression entre l’entrée et le col d’un Venturi permet de calculer le débit.', 'On peut mesurer un débit avec ce phénomène.', {}],
        ['Aspirer', 'La dépression au col peut aspirer un autre fluide : éjecteurs, injection de produit, certains brûleurs.', 'Cette baisse de pression peut aspirer un autre liquide ou de l’air.', {}],
      ],
    },
    {
      id: 'capacite-thermique', t: 'La capacité thermique de l’eau', m: 'capacité thermique massique 1,16 wh/kg.k eau air comparaison',
      el: {
        e: ['cuve', 240, 260, { n: 0.6, c: 'ch', s: 0.8 }],
        a: ['ga', [440, 260, 720, 260], { c: 'ch', v: 1, w: 80 }],
        x: ['boite', 240, 100, { w: 200, h: 40, t: '1 L d’eau' }],
        y: ['boite', 580, 100, { w: 220, h: 40, t: '3 400 L d’air' }],
      },
      e: [
        ['Combien pour chauffer l’eau', 'Il faut environ 1,16 Wh pour réchauffer 1 litre d’eau de 1 °C.', 'Chauffer un litre d’eau d’un degré demande une petite quantité d’énergie précise.', {}],
        ['L’air en stocke peu', 'Pour stocker autant de chaleur, il faut environ 3 400 fois plus de volume d’air que d’eau.', 'L’air transporte beaucoup moins de chaleur que l’eau.', {}],
        ['La conséquence', 'C’est pourquoi on transporte la chaleur avec de l’eau dans des tubes fins plutôt qu’avec de l’air dans de grosses gaines.', 'C’est pour cela qu’on chauffe avec de l’eau.', {}],
      ],
    },
    {
      id: 'pertes-thermiques-u', t: 'Le coefficient U d’une paroi', m: 'coefficient u déperditions w/m2.k isolation paroi',
      el: {
        m: ['mur', 400, 230, { w: 80, h: 260, k: 'beton', n: 0.7 }],
        i: ['perso', 220, 280, { n: 0.6 }],
        th1: ['thermo', 220, 120, { n: 20 }],
        th2: ['thermo', 600, 120, { n: 0 }],
        f: ['fleche', 300, 300, { dx: 300, dy: 0, c: '#E0452F', on: 1, t: 'Pertes' }],
      },
      e: [
        ['Ce que mesure U', 'U indique la puissance perdue par m² de paroi et par degré d’écart entre intérieur et extérieur.', 'Ce chiffre dit combien de chaleur passe à travers un mur.', {}],
        ['Un mur non isolé', 'Mur béton non isolé : U ≈ 2,5 W/m².K. Pour 20 K d’écart, 50 W perdus par m².', 'Un mur non isolé laisse passer beaucoup de chaleur.', {}],
        ['Un mur isolé', 'Avec 14 cm d’isolant, U ≈ 0,25 : les pertes sont divisées par dix.', 'Avec un bon isolant, les pertes sont divisées par dix.', { m: { k: 'beton,iso', n: 0.1 }, f: { t: 'Pertes ÷ 10' } }],
      ],
    },
    {
      id: 'loi-gaz', t: 'Pression et température d’un gaz', m: 'gaz parfait pression température volume vase gonflage',
      el: {
        v: ['vase', 300, 230, { n: 0.5, s: 1.4 }],
        m: ['mano', 520, 160, { n: 1, mx: 3 }],
        th: ['thermo', 520, 320, { n: 20 }],
      },
      e: [
        ['Comprimer un gaz', 'Un gaz se comprime : réduire son volume augmente sa pression. C’est le coussin du vase d’expansion.', 'Un gaz peut se comprimer comme un ressort.', {}],
        ['La température compte', 'À volume fixe, un gaz chauffé voit sa pression augmenter.', 'Chauffé, un gaz pousse plus fort.', { th: { n: 60 }, m: { n: 1.15 } }],
        ['Au gonflage', 'On mesure le prégonflage d’un vase à froid, circuit vide de pression côté eau.', 'On vérifie le gonflage du vase à froid.', { th: { n: 20 }, m: { n: 1 } }],
      ],
    },
    {
      id: 'puissance-energie', t: 'Puissance et énergie', m: 'puissance kw énergie kwh temps différence',
      el: {
        c: ['chaud', 220, 230, { on: 1, k: 'elec', s: 0.8 }],
        h: ['horl', 420, 150, { on: 1 }],
        e: ['cptE', 600, 230, { t: '0 kWh' }],
        x: ['boite', 420, 360, { w: 260, h: 40, t: 'kWh = kW × heures' }],
      },
      e: [
        ['La puissance', 'La puissance (kW) est un débit d’énergie : ce que l’appareil fournit à chaque instant.', 'La puissance, c’est la force de l’appareil à un instant.', {}],
        ['L’énergie', 'L’énergie (kWh) est la puissance accumulée dans le temps : 2 kW pendant 3 heures font 6 kWh.', 'L’énergie, c’est cette force multipliée par le temps.', { e: { t: '6 kWh' } }],
        ['Sur la facture', 'On paie l’énergie consommée (kWh) ; l’abonnement dépend souvent de la puissance (kVA, kW).', 'On paie surtout les kWh consommés.', {}],
      ],
    },
    {
      id: 'tension-vapeur', t: 'Ébullition et pression', m: 'ébullition pression température saturation altitude autocuiseur',
      el: {
        c: ['cuve', 300, 280, { n: 0.6, c: 'ch', s: 1.1 }],
        b: ['bulles', 300, 280, { on: 1, w: 80, h: 40 }],
        m: ['mano', 540, 140, { n: 1, mx: 3 }],
        th: ['thermo', 540, 300, { n: 100 }],
      },
      e: [
        ['À pression atmosphérique', 'L’eau bout à 100 °C sous 1 bar absolu.', 'À l’air libre, l’eau bout à 100 °C.', {}],
        ['Sous pression', 'Plus la pression est élevée, plus la température d’ébullition est haute : 120 °C sous 2 bar absolus.', 'Sous pression, l’eau bout plus tard.', { m: { n: 2 }, th: { n: 120 } }],
        ['Sous faible pression', 'Pression faible : l’eau bout à basse température. C’est la cause de la cavitation et le principe du froid.', 'Si la pression baisse, l’eau bout à plus basse température.', { m: { n: 0.3 }, th: { n: 70 } }],
      ],
    },
    {
      id: 'contre-courant', t: 'L’échange à contre-courant', m: 'contre-courant co-courant échangeur efficacité températures',
      el: {
        a: ['tu', [80, 180, 720, 180], { c: 'ch', v: 1, w: 18 }],
        b: ['tu', [720, 280, 80, 280], { c: 'fr', v: 1, w: 18 }],
        t1: ['sond', 120, 130, { n: 80 }],
        t2: ['sond', 680, 130, { n: 40 }],
        t3: ['sond', 680, 330, { n: 15 }],
        t4: ['sond', 120, 330, { n: 70 }],
      },
      e: [
        ['Deux sens opposés', 'Le fluide chaud et le fluide froid circulent en sens opposés de part et d’autre de la paroi.', 'Les deux liquides circulent en sens inverse.', {}],
        ['Un écart maintenu', 'Tout au long de l’échangeur, un écart de température subsiste : l’échange reste actif d’un bout à l’autre.', 'Il reste toujours un écart de température pour échanger.', {}],
        ['Le froid sort très chaud', 'Le fluide froid peut sortir plus chaud que la sortie du fluide chaud, impossible à co-courant.', 'L’eau froide peut sortir presque aussi chaude que l’eau chaude qui entre.', {}],
      ],
    },
    {
      id: 'inertie-thermique', t: 'L’inertie thermique', m: 'inertie thermique masse stockage déphasage béton bois',
      el: {
        m1: ['mur', 250, 230, { w: 120, h: 240, k: 'pierre', n: 0.6 }],
        m2: ['mur', 560, 230, { w: 60, h: 240, k: 'bois', n: 0.3 }],
        g: ['graph', 400, 400, { w: 400, h: 70, pts: [0.2, 0.6, 1, 0.6, 0.2], pts2: [0.4, 0.45, 0.55, 0.6, 0.5], n: 1 }],
      },
      e: [
        ['Stocker la chaleur', 'Les matériaux lourds (pierre, béton) stockent beaucoup de chaleur et la restituent lentement.', 'Les murs lourds gardent la chaleur longtemps.', {}],
        ['Le déphasage', 'La chaleur du jour traverse un mur lourd avec plusieurs heures de retard et amortie.', 'La chaleur de la journée arrive à l’intérieur plusieurs heures plus tard.', {}],
        ['Le confort d’été', 'Une forte inertie, associée à la ventilation nocturne, limite la surchauffe en été.', 'C’est utile pour garder la fraîcheur en été.', {}],
      ],
    },
  ],
};
