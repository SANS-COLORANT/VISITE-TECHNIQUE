// Rubrique : chaudières et combustion.
export default {
  id: 'combustion',
  titre: 'Chaudières et combustion',
  icone: 'flame',
  resume: 'Combustion, condensation, brûleurs, sécurités et réglages de chaudière.',
  fiches: [
    {
      id: 'combustion-principe', t: 'La combustion du gaz', m: 'méthane oxygène co2 eau réaction flamme',
      el: {
        g: ['tu', [40, 240, 210, 240], { c: 'gz', v: 1 }],
        b: ['brul', 270, 240, { on: 1 }],
        air: ['fleche', 150, 150, { dx: 80, dy: 60, c: '#5AA9E6', t: 'Air (O₂)' }],
        f: ['txt', 400, 90, { t: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O + chaleur', s: 18, hid: 1 }],
        co2: ['gaz', 560, 200, { t: 'CO₂', hid: 1, on: 1 }],
        h2o: ['gaz', 650, 290, { t: 'H₂O', c: '#9CC9E8', hid: 1, on: 1 }],
        ch: ['onda', 420, 230, { w: 120, hid: 1 }],
      },
      e: [
        ['Combustible et comburant', 'Il faut un combustible (gaz naturel, méthane CH₄), un comburant (l’oxygène de l’air) et une énergie d’allumage. Environ 10 m³ d’air sont nécessaires pour brûler 1 m³ de gaz naturel.', 'Pour faire une flamme, il faut du gaz, de l’air et une étincelle.', { $r: [['g', 'Gaz naturel'], ['air', 'Air']] }],
        ['La réaction', 'Le carbone et l’hydrogène du gaz se combinent à l’oxygène. La réaction libère de la chaleur : environ 10 kWh par m³ de gaz naturel (PCS).', 'Le gaz se combine à l’oxygène de l’air et dégage de la chaleur.', { f: { hid: 0 }, ch: { hid: 0, on: 1 } }],
        ['Les produits', 'Une combustion complète ne produit que du CO₂ et de la vapeur d’eau. La vapeur d’eau contient encore de la chaleur : c’est elle que récupère une chaudière à condensation.', 'Il en sort du gaz carbonique et de la vapeur d’eau, évacués par le conduit.', { co2: { hid: 0 }, h2o: { hid: 0 }, $r: [['h2o', 'Vapeur d’eau']] }],
      ],
    },
    {
      id: 'combustion-exces-air', t: 'Excès d’air et rendement', m: 'réglage brûleur o2 co2 analyse fumées rendement',
      el: {
        b: ['brul', 150, 160, { on: 1 }],
        gr: ['graph', 520, 200, { w: 300, h: 170, pts: [0.35, 0.8, 0.95, 0.9, 0.82, 0.74, 0.66, 0.58], xl: 'Excès d’air', yl: 'Rendement', n: 0, m: 0.3 }],
        o2: ['jauge', 170, 300, { n: 0.2, c: '#5AA9E6', t: 'O₂ 3 %', lbl: 'Oxygène dans les fumées' }],
        co: ['jauge', 170, 380, { n: 0.05, c: '#8F8A84', t: 'CO bas', lbl: 'Monoxyde de carbone' }],
      },
      e: [
        ['Pourquoi un excès d’air', 'L’air et le gaz ne se mélangent jamais parfaitement : on donne un peu plus d’air que la stricte théorie pour brûler tout le combustible. Repère courant en gaz : 2 à 4 % d’O₂ dans les fumées.', 'Le brûleur reçoit un peu plus d’air que nécessaire pour que tout le gaz brûle.', { gr: { n: 1 } }],
        ['Trop peu d’air', 'Sous le point optimal, la combustion devient incomplète : le CO monte vite, des imbrûlés et de la suie apparaissent. Danger et encrassement.', 'Avec trop peu d’air, la combustion est incomplète et produit un gaz dangereux.', { gr: { m: 0.08 }, o2: { n: 0.02, t: 'O₂ 0,5 %' }, co: { n: 0.9, c: '#E0452F', t: 'CO élevé' }, b: { c: 'jaune' } }],
        ['Trop d’air', 'Au-delà, l’air en trop est chauffé pour rien et part à la cheminée : les pertes par les fumées augmentent et le rendement baisse. Le réglage se fait à l’analyseur de combustion.', 'Avec trop d’air, on chauffe l’air pour rien. Le technicien règle le brûleur avec un analyseur.', { gr: { m: 0.85 }, o2: { n: 0.7, t: 'O₂ 9 %' }, co: { n: 0.05, c: '#8F8A84', t: 'CO bas' }, b: { c: 'bleu' } }],
      ],
    },
    {
      id: 'combustion-co', t: 'Combustion incomplète et monoxyde de carbone', m: 'co intoxication suie flamme jaune manque air',
      el: {
        ch: ['chaud', 160, 240, { on: 1 }],
        p: ['piece', 500, 240, { w: 420, h: 300, n: 0.6, t: 'Logement' }],
        co: ['gaz', 420, 200, { t: 'CO', n: 0, on: 1 }],
        d: ['detect', 640, 130, { k: 'co' }],
        pe: ['perso', 600, 300, { n: 0.5 }],
        s: ['part', 160, 200, { w: 60, h: 50, n: 0.5, c: '#2E2620' }],
      },
      e: [
        ['Une flamme saine', 'Flamme bleue et stable : combustion complète, pas de CO. Pour la garder, il faut de l’air neuf en quantité (amenée d’air dégagée) et une évacuation correcte des fumées.', 'Une flamme bleue et stable : tout va bien.', {}],
        ['Le manque d’air', 'Amenée d’air bouchée, conduit obstrué ou brûleur déréglé : la flamme jaunit, de la suie se forme et du monoxyde de carbone est produit. Le CO est inodore et incolore.', 'Si l’air manque, la flamme devient jaune et un gaz invisible et sans odeur apparaît : le monoxyde de carbone.', { s: { on: 1 }, co: { n: 0.7 }, $r: [['co', 'Inodore, incolore']] }],
        ['Le danger', 'Le CO se fixe sur l’hémoglobine à la place de l’oxygène : maux de tête, nausées, puis perte de connaissance. Détecteur CO recommandé près des appareils à combustion, entretien annuel obligatoire.', 'Ce gaz est très dangereux : maux de tête, malaises. L’entretien annuel et un détecteur protègent votre famille.', { co: { n: 1 }, d: { on: 1 }, pe: { n: 0.1, a: 1 } }],
      ],
    },
    {
      id: 'chaudiere-anatomie', t: 'Anatomie d’une chaudière murale', m: 'composants brûleur échangeur circulateur vase soupape',
      el: {
        ch: ['chaud', 330, 210, { on: 1, k: 'cond', s: 1.4 }],
        p: ['pomp', 520, 330, { on: 1 }],
        v: ['vase', 600, 200, {}],
        sp: ['soup', 470, 120, {}],
        m: ['mano', 200, 330, { n: 1.5 }],
        d: ['tu', [380, 330, 480, 330, 700, 330], { c: 'fr', v: 1 }],
        dp: ['tu', [380, 120, 450, 120, 700, 120], { c: 'ch', v: 1 }],
      },
      e: [
        ['Production de chaleur', 'Le brûleur chauffe le corps de chauffe (échangeur) dans lequel circule l’eau du chauffage. Les fumées sortent par le haut vers le conduit.', 'Le brûleur chauffe l’eau qui passe dans l’échangeur.', { $r: [['ch', 'Brûleur et échangeur']] }],
        ['Circulation et expansion', 'Le circulateur fait tourner l’eau dans le réseau. Le vase d’expansion absorbe la dilatation, le manomètre affiche la pression (1 à 1,5 bar à froid en maison).', 'La pompe fait circuler l’eau, le vase absorbe sa dilatation.', { $r: [['p', 'Circulateur'], ['v', 'Vase d’expansion'], ['m', 'Manomètre']] }],
        ['Sécurités', 'Soupape tarée à 3 bar, thermostat de sécurité, contrôle de flamme, pressostat de manque d’eau : la chaudière se met en sécurité en cas d’anomalie.', 'Plusieurs sécurités arrêtent la chaudière au moindre problème.', { $r: [['sp', 'Soupape 3 bar']] }],
      ],
    },
    {
      id: 'condensation-principe', t: 'Le principe de la condensation', m: 'chaudière condensation chaleur latente point rosée pcs pci',
      el: {
        ch: ['chaud', 180, 260, { on: 1, k: 'cond' }],
        c: ['fu', [180, 180, 180, 60, 330, 60], { c: 'vp', v: 1 }],
        r: ['tu', [420, 380, 260, 380, 260, 330], { c: 'fr', v: 1 }],
        sr: ['sond', 360, 360, { n: 35 }],
        th: ['thermo', 300, 120, { n: 55 }],
        gr: ['graph', 580, 220, { w: 260, h: 150, pts: [1, 0.98, 0.95, 0.92, 0.88, 0.8, 0.62, 0.52, 0.5], xl: 'T° retour', yl: 'Rendement', n: 0 }],
        g: ['goutte', 230, 350, { n: 3 }],
      },
      e: [
        ['La vapeur cache de la chaleur', 'Les fumées de gaz contiennent beaucoup de vapeur d’eau. En se condensant, elle restitue sa chaleur latente : jusqu’à environ 11 % d’énergie en plus (écart PCS/PCI du gaz naturel).', 'Les fumées contiennent de la vapeur d’eau chaude. Cette vapeur cache encore de la chaleur.', { $r: [['c', 'Vapeur dans les fumées']] }],
        ['Refroidir sous le point de rosée', 'Si l’eau de retour est assez froide (sous environ 55 °C en gaz naturel), les fumées se refroidissent sous leur point de rosée sur l’échangeur : la vapeur se condense et cède sa chaleur à l’eau du chauffage.', 'L’eau froide qui revient des radiateurs refroidit les fumées : la vapeur redevient de l’eau et rend sa chaleur.', { g: { on: 1 }, $r: [['sr', 'Retour froid'], ['ch', 'Condensation']] }],
        ['Le rendement suit le retour', 'Plus le retour est froid, plus on condense. Au-dessus de 55 °C, plus de condensation : rendement d’une chaudière classique. D’où les régulations basse température et les émetteurs bien dimensionnés.', 'Plus l’eau qui revient est froide, plus la chaudière économise.', { gr: { n: 1, m: 0.35 } }],
      ],
    },
    {
      id: 'condensation-retour-chaud', t: 'Pourquoi ma chaudière à condensation ne condense pas', m: 'retour trop chaud bypass température départ réglage',
      el: {
        ch: ['chaud', 140, 250, { on: 1, k: 'cond' }],
        d: ['tu', [190, 150, 640, 150, 640, 220], { c: 'ch', v: 1 }],
        rr: ['rad', 640, 260, { n: 1 }],
        r: ['tu', [690, 290, 720, 290, 720, 380, 190, 380, 190, 330], { c: 'ch', v: 1 }],
        sd: ['sond', 400, 130, { n: 75 }],
        sr: ['sond', 400, 360, { n: 65 }],
        by: ['tu', [300, 150, 300, 380], { c: 'ch', v: 1, hid: 1 }],
        g: ['goutte', 190, 350, { n: 3 }],
      },
      e: [
        ['Départ trop chaud', 'Courbe de chauffe réglée trop haut (départ 75 °C toute l’année) : le retour reste vers 65 °C, au-dessus du point de rosée. La chaudière fonctionne comme une chaudière classique.', 'Si l’eau part trop chaude, elle revient encore chaude et la chaudière ne récupère pas la chaleur des fumées.', { $r: [['sd', 'Départ 75 °C'], ['sr', 'Retour 65 °C']] }],
        ['Bypass et débit excessif', 'Une soupape différentielle mal réglée, une bouteille casse-pression ou un débit trop fort renvoient de l’eau chaude directement au retour.', 'Une partie de l’eau chaude revient sans passer par les radiateurs.', { by: { hid: 0 }, $r: [['by', 'Bypass ouvert']] }],
        ['Les corrections', 'Abaisser la courbe de chauffe, régler l’écart départ/retour (15 à 20 K), réduire la vitesse du circulateur, supprimer les bypass inutiles, équilibrer : le retour passe sous 50 °C et la chaudière condense.', 'Le technicien règle la température et la circulation : l’eau revient plus froide et vous consommez moins.', { by: { hid: 1 }, sd: { n: 55 }, sr: { n: 38 }, r: { c: 'fr' }, rr: { n: 0.75 }, g: { on: 1 } }],
      ],
    },
    {
      id: 'condensats-evacuation', t: 'L’évacuation des condensats', m: 'condensats acide neutraliseur siphon pH évacuation',
      el: {
        ch: ['chaud', 200, 200, { on: 1, k: 'cond' }],
        g: ['goutte', 250, 285, { n: 3, on: 1 }],
        e: ['tu', [250, 290, 250, 360, 420, 360], { c: 'ef', v: 1, w: 7 }],
        n: ['boite', 480, 360, { w: 120, h: 50, t: 'Neutraliseur\ngranulés calcaires', c: '#4FAE6A' }],
        s: ['tu', [540, 360, 680, 360, 680, 420], { c: 'ef', v: 1, w: 7 }],
        ph: ['cadran', 480, 230, { n: 0.25, t: 'pH 3 à 5' }],
      },
      e: [
        ['Une eau acide', 'Une chaudière gaz à condensation produit couramment 1 à 2 litres de condensats par heure de fonctionnement à pleine charge. Ils sont légèrement acides (pH 3 à 5).', 'La chaudière produit un peu d’eau légèrement acide.', { $r: [['g', 'Condensats']] }],
        ['Le siphon', 'Un siphon garde de l’eau pour empêcher les fumées de sortir par l’évacuation. Un siphon sec ou bouché met la chaudière en défaut ou laisse passer des fumées.', 'Un siphon retient l’eau et bloque les fumées.', { $r: [['e', 'Siphon et pente']] }],
        ['Neutraliser si besoin', 'Selon la puissance et le règlement local, un neutraliseur (granulés calcaires) remonte le pH avant le rejet. Entretien : contrôler le pH et recharger les granulés.', 'Un petit boîtier neutralise l’acidité avant le rejet à l’égout.', { ph: { n: 0.6, t: 'pH 6,5' }, n: { on: 1 } }],
      ],
    },
    {
      id: 'chaudiere-modulation', t: 'Modulation de puissance', m: 'modulante tout ou rien cycles brûleur puissance',
      el: {
        f: ['flam', 160, 200, { n: 1 }],
        gr: ['graph', 470, 180, { w: 340, h: 140, pts: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0], pts2: [0.6, 0.55, 0.5, 0.45, 0.45, 0.42, 0.4, 0.4, 0.42, 0.45, 0.45, 0.44], xl: 'Temps', yl: 'Puissance', n: 1 }],
        j: ['jauge', 160, 330, { n: 1, lbl: 'Puissance du brûleur' }],
        h: ['horl', 160, 90, { on: 1 }],
      },
      e: [
        ['Tout ou rien', 'Un brûleur tout ou rien fonctionne à 100 % puis s’arrête. Avec un besoin faible, il enchaîne des cycles courts : pertes à l’arrêt, usure, rendement en baisse.', 'Un brûleur simple s’allume à fond puis s’éteint, encore et encore.', { $r: [['gr', 'Marche / arrêt']] }],
        ['Moduler', 'Un brûleur modulant ajuste sa puissance au besoin (par exemple de 20 à 100 %). La flamme reste allumée plus longtemps à faible puissance : moins de cycles, meilleure condensation.', 'Un brûleur modulant baisse sa flamme pour coller au besoin.', { f: { n: 0.4 }, j: { n: 0.4 }, $r: [['gr', 'Modulation']] }],
        ['Le taux de modulation', 'Plus la puissance mini est basse, plus la chaudière s’adapte aux mi-saisons. Repère : nombre de démarrages par heure de brûleur faible, lisible dans les compteurs de la chaudière.', 'Résultat : moins d’arrêts, moins d’usure et moins de consommation.', { f: { n: 0.25 }, j: { n: 0.25 } }],
      ],
    },
    {
      id: 'cycles-courts', t: 'Les cycles courts', m: 'court cycle surdimensionnement anti court cycle démarrages',
      el: {
        ch: ['chaud', 170, 230, { on: 1 }],
        m: ['maison', 520, 260, { w: 280, h: 200, n: 0.5 }],
        dp: ['onda', 520, 250, { w: 160, c: '#E0452F' }],
        cpt: ['cpt', 170, 380, { t: '12 /h' }],
        h: ['horl', 330, 110, { on: 1, v: 4 }],
      },
      e: [
        ['Chaudière surdimensionnée', 'Une chaudière de 30 kW sur une maison qui en demande 6 kW par grand froid atteint sa consigne en quelques minutes et s’arrête. Elle redémarre peu après.', 'Une chaudière trop puissante chauffe trop vite puis s’arrête sans cesse.', { $r: [['ch', '30 kW'], ['m', 'Besoin 6 kW']] }],
        ['Les conséquences', 'Chaque démarrage comprend une préventilation qui refroidit le foyer, des imbrûlés au rallumage et l’usure de l’allumeur. Plus de 6 démarrages par heure : réglage à revoir.', 'Chaque redémarrage gaspille de l’énergie et use la chaudière.', { cpt: { a: 1 } }],
        ['Les remèdes', 'Limiter la puissance maxi au réglage, activer l’anti-court-cycle, augmenter l’écart de température, régler la régulation, voire ajouter un volume tampon.', 'On règle la puissance et la temporisation pour des cycles plus longs.', { cpt: { a: 0, t: '3 /h' }, h: { v: 1 } }],
      ],
    },
    {
      id: 'bruleur-fioul', t: 'Le brûleur fioul', m: 'gicleur pompe fioul pulvérisation électrodes allumage',
      el: {
        cu: ['cuve', 110, 330, { n: 0.6, c: 'fi' }],
        f: ['tu', [160, 330, 300, 330, 300, 240, 360, 240], { c: 'fi', v: 1, w: 6 }],
        fl: ['filt', 230, 330, {}],
        b: ['brul', 430, 240, { on: 1, c: 'jaune', s: 1.3 }],
        e: ['eclair', 520, 180, {}],
        p: ['pomp', 300, 280, { on: 1, lbl: 'Pompe fioul' }],
      },
      e: [
        ['Alimentation', 'Le fioul est aspiré dans la cuve à travers un filtre, puis mis sous pression (environ 10 à 12 bar) par la pompe du brûleur.', 'Le fioul est aspiré dans la cuve et mis sous pression.', { $r: [['fl', 'Filtre'], ['p', 'Pompe']] }],
        ['Pulvérisation et allumage', 'Le gicleur pulvérise le fioul en fines gouttelettes mélangées à l’air du ventilateur. Les électrodes créent un arc haute tension qui allume le brouillard.', 'Le fioul est pulvérisé en brouillard puis allumé par une étincelle.', { e: { on: 1 }, $r: [['b', 'Gicleur']] }],
        ['Contrôle de flamme', 'Une cellule photoélectrique surveille la flamme. Sans flamme détectée, l’électrovanne coupe le fioul et le boîtier se met en sécurité. Le gicleur se remplace à chaque entretien.', 'Un œil électronique surveille la flamme et coupe tout si elle s’éteint.', { e: { on: 0 } }],
      ],
    },
    {
      id: 'controle-flamme-ionisation', t: 'Le contrôle de flamme par ionisation', m: 'électrode ionisation micro ampère sécurité gaz',
      el: {
        fl: ['flam', 300, 250, { n: 1 }],
        ev: ['robgaz', 140, 300, { n: 1 }],
        g: ['tu', [60, 300, 300, 300, 300, 270], { c: 'gz', v: 1, w: 7 }],
        au: ['auto', 560, 160, { on: 1, t: 'Flamme OK' }],
        w: ['fi', [330, 200, 330, 160, 510, 160], { c: 'cmd', v: 1 }],
        mu: ['multi', 560, 330, { t: '4,5 µA' }],
      },
      e: [
        ['La flamme conduit le courant', 'Une flamme contient des ions. Une électrode placée dans la flamme permet le passage d’un très faible courant redressé, de l’ordre de quelques microampères.', 'La flamme laisse passer un tout petit courant électrique.', { $r: [['fl', 'Électrode dans la flamme']] }],
        ['Le boîtier surveille', 'Le boîtier de contrôle mesure ce courant en permanence. Valeur typique de quelques µA, avec un seuil minimal à vérifier dans la notice de l’appareil.', 'Le boîtier vérifie ce courant à chaque instant.', { $r: [['mu', 'Mesure en µA']] }],
        ['Perte de flamme', 'Courant absent ou trop faible (électrode encrassée ou mal placée, masse défectueuse) : l’électrovanne gaz se ferme en quelques secondes et la chaudière passe en sécurité.', 'S’il disparaît, le gaz est coupé en quelques secondes.', { fl: { on: 0 }, ev: { n: 0 }, g: { v: 0 }, au: { t: 'Sécurité', a: 1 }, mu: { t: '0,0 µA' }, w: { v: 0 } }],
      ],
    },
    {
      id: 'securite-surchauffe', t: 'Thermostat de sécurité et surchauffe', m: 'surchauffe stb réarmement aquastat 110',
      el: {
        ch: ['chaud', 200, 230, { on: 1 }],
        th: ['thermo', 380, 210, { n: 75 }],
        k: ['kont', 540, 210, { n: 1, lbl: 'Sécurité' }],
        w: ['fi', [400, 150, 540, 150, 540, 180], { c: 'cmd' }],
        p: ['pomp', 200, 380, { on: 1 }],
        t: ['tu', [60, 380, 340, 380], { c: 'ch', v: 1 }],
      },
      e: [
        ['Fonctionnement normal', 'Le thermostat de régulation (aquastat) arrête le brûleur à la consigne, par exemple 75 °C.', 'En temps normal, la chaudière s’arrête quand l’eau est assez chaude.', {}],
        ['Défaut de circulation', 'Circulateur bloqué, vannes fermées, air dans le corps de chauffe : la chaleur ne s’évacue plus et la température grimpe.', 'Si l’eau ne circule plus, elle surchauffe dans la chaudière.', { p: { on: 0, a: 1 }, t: { v: 0 }, th: { n: 105 } }],
        ['Mise en sécurité', 'Le thermostat de sécurité (souvent vers 100 à 110 °C) coupe le brûleur et demande un réarmement manuel. Trouver la cause avant de réarmer.', 'Une sécurité coupe la chaudière. Le technicien cherche la cause avant de la relancer.', { k: { n: 0, a: 1 }, ch: { on: 0 } }],
      ],
    },
    {
      id: 'chaudiere-pression', t: 'Manque de pression d’eau', m: 'pression basse remplissage pressostat fuite',
      el: {
        ch: ['chaud', 220, 220, { on: 1 }],
        m: ['mano', 380, 140, { n: 1.4 }],
        r: ['robi', 420, 320, {}],
        e: ['tu', [600, 340, 440, 340, 440, 320], { c: 'ef', w: 7 }],
        f: ['goutte', 620, 220, { n: 2 }],
        tu: ['tu', [270, 200, 700, 200], { c: 'ch', v: 1 }],
      },
      e: [
        ['Pression normale', 'Installation individuelle : environ 1 à 1,5 bar à froid, un peu plus en chauffe.', 'L’aiguille du manomètre doit rester entre 1 et 2 bar.', {}],
        ['La pression chute', 'Fuite, purge récente, vase d’expansion dégonflé : la pression baisse. Sous un seuil (souvent vers 0,5 à 0,8 bar) le pressostat arrête la chaudière.', 'Une petite fuite ou une purge fait baisser la pression. La chaudière s’arrête par sécurité.', { m: { n: 0.4, a: 1 }, f: { on: 1 }, ch: { on: 0 }, tu: { v: 0 } }],
        ['Refaire la pression', 'Ouvrir le robinet de remplissage jusqu’à la bonne pression, refermer. Si l’appoint revient souvent : chercher la fuite et contrôler le vase, car chaque appoint apporte de l’oxygène.', 'On remet de l’eau. Si cela revient souvent, il faut chercher la fuite.', { r: { on: 1 }, e: { v: 1 }, m: { n: 1.3, a: 0 }, f: { on: 0 }, ch: { on: 1 }, tu: { v: 1 } }],
      ],
    },
    {
      id: 'echangeur-encrasse', t: 'Échangeur encrassé côté fumées', m: 'suie encrassement température fumées rendement entretien',
      el: {
        ch: ['chaud', 200, 250, { on: 1, n: 0 }],
        tf: ['thermo', 360, 110, { n: 50 }],
        c: ['fu', [200, 170, 200, 60, 340, 60], { c: 'fu', v: 1 }],
        gr: ['graph', 580, 260, { w: 260, h: 140, pts: [0.95, 0.9, 0.84, 0.77, 0.7], xl: 'Encrassement', yl: 'Rendement', n: 1, m: 0 }],
      },
      e: [
        ['Échangeur propre', 'Les fumées cèdent leur chaleur à l’eau : elles sortent tièdes (en condensation, souvent sous 60 °C).', 'Un échangeur propre récupère bien la chaleur.', {}],
        ['Dépôt isolant', 'Suie et oxydes forment une couche isolante sur l’échangeur. La chaleur passe moins bien : les fumées sortent plus chaudes et le rendement baisse.', 'Les dépôts isolent l’échangeur : la chaleur part dans la cheminée.', { ch: { n: 0.9 }, tf: { n: 85 }, gr: { m: 0.85 } }],
        ['Nettoyage', 'Brossage ou nettoyage selon la notice lors de l’entretien annuel, contrôle de combustion avant et après. La température de fumées redescend.', 'L’entretien annuel nettoie l’échangeur et rétablit le rendement.', { ch: { n: 0 }, tf: { n: 52 }, gr: { m: 0.05 } }],
      ],
    },
    {
      id: 'pci-pcs', t: 'PCI et PCS', m: 'pouvoir calorifique inférieur supérieur rendement plus de 100',
      el: {
        a: ['jauge', 360, 150, { w: 300, n: 0.9, c: '#E0452F', t: 'PCI ≈ 9,0 kWh/m³' }],
        b: ['jauge', 360, 230, { w: 300, n: 1, c: '#F26426', t: 'PCS ≈ 10,0 kWh/m³' }],
        x: ['boite', 360, 340, { w: 360, h: 60, t: 'Écart ≈ 11 % pour le gaz naturel\nchaleur de condensation de la vapeur', hid: 1 }],
        g: ['gaz', 130, 190, { t: 'H₂O', c: '#9CC9E8', on: 1 }],
      },
      e: [
        ['Deux façons de compter', 'Le PCS compte toute la chaleur, y compris celle de la vapeur d’eau condensée. Le PCI ne compte pas cette chaleur latente.', 'On peut compter l’énergie du gaz avec ou sans la chaleur cachée dans la vapeur.', { $r: [['a', 'Sans la vapeur'], ['b', 'Avec la vapeur']] }],
        ['L’écart', 'Pour le gaz naturel, PCS ≈ 1,11 × PCI. Pour le fioul, environ 1,06. La facture de gaz est exprimée en kWh PCS.', 'Pour le gaz, la différence est d’environ 11 %.', { x: { hid: 0 } }],
        ['Les rendements « supérieurs à 100 % »', 'Les rendements de chaudières ont longtemps été exprimés sur PCI : une condensation qui récupère une partie de la chaleur latente affiche alors 105 à 109 % PCI, soit moins de 100 % sur PCS.', 'Un rendement affiché au-dessus de 100 % vient de cette façon de compter.', {}],
      ],
    },
    {
      id: 'chaudiere-dimensionnement', t: 'Dimensionner la puissance', m: 'déperditions puissance kW température extérieure base',
      el: {
        m: ['maison', 300, 250, { w: 300, h: 220, n: 0.6 }],
        d1: ['onda', 170, 200, { w: 40, c: '#E0452F', on: 1 }],
        d2: ['onda', 430, 200, { w: 40, c: '#E0452F', on: 1 }],
        d3: ['onda', 300, 120, { w: 80, c: '#E0452F', on: 1 }],
        ch: ['chaud', 640, 260, { on: 1 }],
        t: ['thermo', 70, 300, { n: 0 }],
      },
      e: [
        ['Les déperditions', 'La puissance nécessaire est la chaleur perdue par les parois, les vitrages, la ventilation et les fuites d’air quand il fait la température extérieure de base (par exemple −7 °C selon la zone).', 'La chaudière doit compenser la chaleur que la maison perd par grand froid.', { $r: [['d3', 'Toiture'], ['t', 'Froid de base']] }],
        ['Le calcul', 'Déperditions = somme des surfaces × coefficient U × écart de température, plus le renouvellement d’air. Une maison récente bien isolée peut ne demander que quelques kW.', 'On calcule les pertes par les murs, les fenêtres et l’air renouvelé.', {}],
        ['Ne pas surdimensionner', 'Une marge raisonnable suffit. Trop de puissance entraîne cycles courts, condensation dégradée et surcoût. L’ECS instantanée peut imposer une puissance plus forte : la regarder à part.', 'Une chaudière juste dimensionnée dure plus longtemps et consomme moins.', { $r: [['ch', 'Puissance adaptée']] }],
      ],
    },
    {
      id: 'sequence-allumage', t: 'La séquence d’allumage', m: 'préventilation allumage sécurité boîtier démarrage brûleur',
      el: {
        th: ['thst', 110, 120, { t: '20 °C' }],
        au: ['auto', 300, 120, { t: 'Attente' }],
        v: ['vent', 520, 120, {}],
        e: ['eclair', 520, 300, {}],
        ev: ['robgaz', 300, 330, { n: 0 }],
        f: ['flam', 600, 320, { on: 0 }],
        g: ['tu', [200, 330, 560, 330], { c: 'gz', w: 7 }],
        c: ['fi', [140, 120, 250, 120], { c: 'cmd' }],
      },
      e: [
        ['La demande', 'Le thermostat ou la régulation demande de la chaleur. Le boîtier de commande vérifie d’abord les sécurités (pression, température, pressostat d’air au repos).', 'Le thermostat demande de la chaleur : la chaudière vérifie ses sécurités.', { th: { on: 1 }, c: { v: 1 }, au: { t: 'Contrôles', on: 1 } }],
        ['Préventilation', 'Le ventilateur balaie la chambre de combustion pour chasser tout reste de gaz. Le pressostat d’air ou la mesure de vitesse confirment le débit.', 'Le ventilateur chasse d’abord tout reste de gaz.', { v: { on: 1 }, au: { t: 'Préventil.' } }],
        ['Allumage et surveillance', 'Étincelle, ouverture de l’électrovanne gaz, détection de flamme dans le temps de sécurité (quelques secondes). Échec : nouvel essai puis mise en sécurité.', 'Étincelle, ouverture du gaz, la flamme est détectée : la chaudière chauffe.', { e: { on: 1 }, ev: { n: 1 }, g: { v: 1 }, f: { on: 1 }, au: { t: 'Flamme OK' } }],
      ],
    },
  ],
};
