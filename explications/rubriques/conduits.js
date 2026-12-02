// Rubrique : conduits de fumée, cheminées et ramonage.
export default {
  id: 'conduits',
  titre: 'Conduits, cheminées et ramonage',
  icone: 'arrow-out',
  resume: 'Tirage, ramonage, ventouses, refoulement et règles d’évacuation des fumées.',
  fiches: [
    {
      id: 'tirage-naturel', t: 'Le tirage naturel', m: 'tirage dépression hauteur fumées chaudes cheminée',
      el: {
        c: ['chem', 400, 380, { h: 300, on: 1 }],
        ch: ['chaud', 250, 330, { on: 1, k: 'fioul', s: 0.8 }],
        f: ['fu', [290, 330, 384, 330], { c: 'fu', v: 1 }],
        a: ['fleche', 120, 420, { dx: 100, dy: 0, c: '#5AA9E6', t: 'Air neuf' }],
        cd: ['cadran', 620, 200, { n: 0.4, t: '12 Pa' }],
        th: ['thermo', 520, 300, { n: 180 * 0.4 }],
      },
      e: [
        ['Des fumées plus légères', 'Les fumées chaudes sont moins denses que l’air extérieur. Dans le conduit, cette colonne légère monte et crée une dépression au pied : c’est le tirage.', 'L’air chaud monte : les fumées s’élèvent seules dans le conduit.', { $r: [['c', 'Colonne chaude']] }],
        ['Ce qui fait le tirage', 'Le tirage augmente avec la hauteur du conduit et l’écart de température entre fumées et extérieur. Il diminue avec les pertes de charge : coudes, section trop faible, conduit froid ou encrassé.', 'Plus le conduit est haut et les fumées chaudes, plus le tirage est fort.', { $r: [['cd', 'Dépression mesurée']] }],
        ['Trop ou pas assez', 'Tirage insuffisant : refoulement et CO. Tirage excessif : combustion trop vive et fumées qui partent trop chaudes. Le tirage se mesure en pascals au déprimomètre.', 'Un tirage trop faible fait refouler les fumées, trop fort il gaspille la chaleur.', { cd: { n: 0.15, t: '3 Pa', a: 1 } }],
      ],
    },
    {
      id: 'ramonage-pourquoi', t: 'Pourquoi ramoner', m: 'ramonage obligation suie bistre certificat assurance',
      el: {
        c: ['chem', 300, 400, { h: 320, n: 0.8, on: 1 }],
        s: ['part', 300, 220, { w: 24, h: 200, n: 0.7, on: 1 }],
        h: ['boite', 580, 180, { w: 220, h: 60, t: 'Certificat de ramonage\nà conserver', c: '#4FAE6A', hid: 1 }],
        b: ['boite', 580, 300, { w: 240, h: 60, t: 'Bois, fioul : 2 fois par an\nGaz : 1 fois par an', hid: 1 }],
      },
      e: [
        ['Les dépôts', 'La combustion dépose suie, et pour le bois du bistre (goudrons). Ils réduisent la section du conduit et peuvent s’enflammer.', 'Les fumées salissent l’intérieur du conduit.', { $r: [['c', 'Suie et bistre']] }],
        ['Ramoner', 'Le ramonage mécanique (hérisson adapté au conduit) retire les dépôts sur toute la hauteur. Il se complète d’un contrôle visuel et du tirage.', 'Le ramoneur brosse le conduit sur toute sa hauteur.', { c: { n: 0.05 }, s: { on: 0 } }],
        ['Obligations', 'Fréquences fixées par le règlement sanitaire départemental, souvent deux ramonages par an pour le bois et le fioul (dont un en période de chauffe) et un pour le gaz. Certificat remis : il compte pour l’assurance.', 'C’est obligatoire, et le certificat est demandé par votre assurance en cas de sinistre.', { h: { hid: 0 }, b: { hid: 0 } }],
      ],
    },
    {
      id: 'feu-de-cheminee', t: 'Le feu de cheminée', m: 'feu conduit bistre goudron inflammation danger',
      el: {
        c: ['chem', 400, 420, { h: 340, n: 0.9 }],
        f1: ['flam', 400, 210, { n: 1, c: 'jaune', hid: 1 }],
        f2: ['flam', 400, 140, { n: 1.2, c: 'rouge', hid: 1 }],
        g: ['gaz', 560, 90, { t: 'Fumée', n: 0.8, hid: 1, on: 1 }],
        t: ['thermo', 560, 290, { n: 30 }],
      },
      e: [
        ['Un conduit chargé', 'Le bistre se forme avec du bois humide, un feu couvant ou un conduit froid. Il colle aux parois en couche épaisse.', 'Le bois humide et les feux qui couvent salissent beaucoup le conduit.', { $r: [['c', 'Bistre accumulé']] }],
        ['L’inflammation', 'Une flambée vive peut enflammer le bistre : le feu se propage dans le conduit, avec des températures pouvant dépasser 1 000 °C. Bruit de ronflement, fumées épaisses.', 'Les dépôts peuvent prendre feu dans le conduit, avec une chaleur énorme.', { f1: { hid: 0 }, f2: { hid: 0 }, g: { hid: 0 }, t: { n: 100, a: 1 } }],
        ['Les bons gestes', 'Fermer l’arrivée d’air de l’appareil, ne pas jeter d’eau dans le foyer, appeler les pompiers (18 ou 112). Après coup : inspection du conduit avant toute remise en service.', 'Fermez l’arrivée d’air et appelez les pompiers. Le conduit doit être contrôlé avant de rallumer.', { f2: { hid: 1 }, f1: { n: 0.4 } }],
      ],
    },
    {
      id: 'ventouse-concentrique', t: 'La ventouse concentrique', m: 'ventouse étanche type c air fumées concentrique',
      el: {
        ch: ['chaud', 200, 240, { on: 1, k: 'cond' }],
        m: ['mur', 470, 160, { w: 40, h: 300, k: 'brique' }],
        fu: ['fu', [200, 160, 200, 120, 560, 120], { c: 'fu', v: 1, w: 12 }],
        ai: ['fu', [600, 150, 300, 150, 300, 170], { c: 'ai', v: 1, w: 10 }],
        v: ['ventouse', 600, 135, { on: 1 }],
      },
      e: [
        ['Deux conduits en un', 'Le conduit intérieur évacue les fumées, l’espace annulaire autour amène l’air de combustion pris dehors.', 'Un seul tuyau fait deux choses : il rejette les fumées et prend l’air dehors.', { $r: [['v', 'Terminal'], ['fu', 'Fumées au centre']] }],
        ['Un appareil étanche', 'La chambre de combustion est fermée et ne prend pas d’air dans le logement : pas de risque de refoulement dans la pièce, pas besoin d’entrée d’air dédiée.', 'La chaudière ne prend pas l’air de la maison : c’est plus sûr.', { $r: [['ai', 'Air extérieur']] }],
        ['Pose', 'Respecter longueur maxi et nombre de coudes de la notice, pente vers la chaudière pour les condensats, distances aux ouvrants et au sol. Joints contrôlés à l’entretien.', 'La pose suit des règles précises de longueur et de distances aux fenêtres.', {}],
      ],
    },
    {
      id: 'conduit-3ce', t: 'Le conduit collectif pour chaudières étanches', m: '3ce 3cep collectif immeuble ventouse conduit',
      el: {
        bt: ['maison', 400, 250, { w: 320, h: 380, n: 0.4 }],
        c: ['fu', [560, 410, 560, 40], { c: 'fu', v: 1, w: 26 }],
        a: ['fu', [600, 40, 600, 410], { c: 'ai', v: 1, w: 16 }],
        c1: ['chaud', 400, 340, { on: 1, k: 'cond', s: 0.5 }],
        c2: ['chaud', 400, 230, { on: 1, k: 'cond', s: 0.5 }],
        c3: ['chaud', 400, 120, { on: 1, k: 'cond', s: 0.5, hid: 1 }],
        l1: ['tu', [430, 320, 545, 320], { c: 'va', w: 5 }],
        l2: ['tu', [430, 210, 545, 210], { c: 'va', w: 5 }],
      },
      e: [
        ['Un conduit pour plusieurs logements', 'En immeuble, un conduit collectif (type 3CE) reçoit les fumées de plusieurs chaudières étanches et leur amène l’air de combustion par un conduit parallèle ou concentrique.', 'Dans un immeuble, plusieurs chaudières partagent le même conduit.', { $r: [['c', 'Fumées'], ['a', 'Air']] }],
        ['Compatibilité', 'Chaque chaudière raccordée doit être certifiée pour ce type de conduit. Une chaudière à condensation sur un 3CE prévu pour du non-condensant demande une vérification (pression, condensats).', 'Chaque chaudière doit être compatible avec ce conduit.', { c3: { hid: 0 } }],
        ['Entretien', 'Contrôle du conduit collectif par le syndic, des raccordements par chaque occupant. Un défaut chez un voisin peut perturber les autres.', 'Le syndic entretient le conduit, chaque logement entretient sa chaudière.', {}],
      ],
    },
    {
      id: 'vmc-gaz-dsc', t: 'VMC gaz et dispositif de sécurité collective', m: 'vmc gaz dsc sécurité collective extraction chaudière type b',
      el: {
        k: ['caiss', 400, 60, { on: 1 }],
        g1: ['ga', [400, 100, 400, 330], { c: 'vi', v: 1, w: 20 }],
        ch: ['chaud', 250, 320, { on: 1, s: 0.7 }],
        r: ['ga', [285, 260, 390, 260], { c: 'vi', v: 1, w: 12 }],
        d: ['boite', 620, 200, { w: 180, h: 50, t: 'DSC\nsurveille l’extraction' }],
        w: ['fi', [460, 60, 620, 60, 620, 175], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Une extraction pour tout', 'En VMC gaz, le caisson en toiture extrait à la fois l’air vicié des pièces et les produits de combustion des chaudières raccordées.', 'Le même ventilateur aspire l’air de la cuisine et les fumées de la chaudière.', { $r: [['k', 'Extracteur en toiture']] }],
        ['Si l’extraction s’arrête', 'Les fumées ne seraient plus évacuées. Le dispositif de sécurité collective (DSC) détecte l’arrêt de l’extracteur et commande la coupure des chaudières.', 'Si le ventilateur s’arrête, les chaudières sont coupées automatiquement.', { k: { on: 0, a: 1 }, g1: { v: 0 }, r: { v: 0 }, ch: { on: 0 }, d: { on: 1 } }],
        ['À contrôler', 'Contrôle périodique du DSC et du caisson, ne jamais boucher une bouche ni brancher une hotte motorisée sur ce réseau.', 'Ne bouchez jamais les bouches et ne raccordez pas de hotte sur ce réseau.', { k: { on: 1, a: 0 }, g1: { v: 1 }, r: { v: 1 }, ch: { on: 1 }, d: { on: 0 } }],
      ],
    },
    {
      id: 'tubage-conduit', t: 'Le tubage d’un conduit', m: 'tubage inox flexible condensation conduit maçonné',
      el: {
        m1: ['mur', 340, 230, { w: 30, h: 360, k: 'brique' }],
        m2: ['mur', 460, 230, { w: 30, h: 360, k: 'brique' }],
        t: ['tu', [400, 410, 400, 50], { c: 'va', w: 22, hid: 1 }],
        g: ['goutte', 400, 160, { n: 3, c: 'bo' }],
        ch: ['chaud', 170, 380, { on: 1, k: 'cond', s: 0.7 }],
        f: ['fu', [205, 380, 385, 380], { c: 'vp', v: 1 }],
      },
      e: [
        ['Un vieux conduit maçonné', 'Les fumées froides d’une chaudière à condensation ou basse température condensent dans un conduit maçonné : les condensats acides attaquent le mortier, traversent les murs et forment des taches.', 'Les fumées froides mouillent le vieux conduit et l’abîment.', { g: { on: 1 }, $r: [['m1', 'Taches, salpêtre']] }],
        ['Le tubage', 'Un tube (inox ou matériau certifié pour la condensation) est glissé dans le conduit existant. Il résiste aux condensats et adapte le diamètre à l’appareil.', 'On glisse un tube neuf dans le conduit.', { t: { hid: 0 }, g: { on: 0 } }],
        ['Les règles', 'Tubage adapté au type d’appareil et à sa température de fumées, plaque signalétique en pied, recueil des condensats. Diamètre selon la notice.', 'Le tube est adapté à la chaudière et identifié par une plaque.', { $r: [['t', 'Tubage certifié']] }],
      ],
    },
    {
      id: 'refoulement-fumees', t: 'Le refoulement des fumées', m: 'refoulement dépression hotte co type b tirage inversé',
      el: {
        p: ['piece', 380, 260, { w: 520, h: 300, n: 0.6, t: 'Cuisine' }],
        ch: ['chaud', 220, 300, { on: 1, s: 0.8 }],
        c: ['fu', [220, 230, 220, 60], { c: 'fu', v: 1 }],
        h: ['vent', 560, 150, {}],
        co: ['gaz', 320, 200, { t: 'CO', n: 0, on: 1 }],
        e: ['fleche', 560, 300, { dx: 0, dy: -100, c: '#A08A6A', t: 'Aspiration' }],
      },
      e: [
        ['Fonctionnement normal', 'Un appareil non étanche (type B) prend son air dans la pièce et compte sur le tirage du conduit pour évacuer ses fumées.', 'La chaudière prend l’air de la pièce et ses fumées montent dans le conduit.', {}],
        ['La pièce se met en dépression', 'Une hotte puissante, une VMC déréglée ou des entrées d’air bouchées aspirent plus d’air qu’il n’en entre : la pression baisse dans la pièce et le conduit s’inverse.', 'Une hotte qui aspire fort peut tirer les fumées vers la pièce.', { h: { on: 1 }, c: { v: -1 }, co: { n: 0.8 } }],
        ['Prévenir', 'Entrées d’air libres, hotte en recyclage ou avec compensation, dispositif anti-refoulement en état, appareil étanche si possible. Détecteur CO recommandé.', 'Il faut laisser entrer l’air, et un détecteur de monoxyde protège la famille.', { h: { on: 0 }, c: { v: 1 }, co: { n: 0 } }],
      ],
    },
    {
      id: 'mesure-tirage', t: 'Mesurer le tirage', m: 'déprimomètre pascal mesure tirage manomètre différentiel',
      el: {
        c: ['chem', 300, 410, { h: 340, on: 1 }],
        s: ['tu', [316, 250, 470, 250], { c: 'va', w: 4 }],
        m: ['mano', 520, 250, { n: 10, mx: 40, k: 'Pa', s: 1.6 }],
        b: ['boite', 560, 380, { w: 260, h: 50, t: 'Repère : valeur de la notice\nde l’appareil', hid: 1 }],
      },
      e: [
        ['La prise de mesure', 'Une sonde est placée dans le conduit de raccordement, en général après l’appareil. Le déprimomètre mesure l’écart de pression avec la pièce.', 'On place une sonde dans le conduit pour mesurer l’aspiration.', { $r: [['s', 'Sonde dans le conduit']] }],
        ['Lire la valeur', 'La valeur s’exprime en pascals. Elle varie avec la météo, la température extérieure et le régime de l’appareil : mesurer en fonctionnement stabilisé.', 'Le résultat s’exprime en pascals.', {}],
        ['Comparer', 'Comparer à la plage donnée par le fabricant. Trop faible : rechercher obstruction, section ou hauteur insuffisante. Trop fort : régulateur de tirage.', 'Le technicien compare à la valeur prévue par le fabricant.', { b: { hid: 0 }, m: { n: 3, a: 1 } }],
      ],
    },
    {
      id: 'regulateur-tirage', t: 'Le régulateur de tirage', m: 'modérateur stabilisateur tirage clapet excès',
      el: {
        c: ['chem', 450, 420, { h: 360, on: 1 }],
        r: ['fu', [260, 330, 434, 330], { c: 'fu', v: 1 }],
        ch: ['chaud', 190, 330, { on: 1, k: 'fioul', s: 0.7 }],
        rg: ['reg', 360, 280, { n: 0 }],
        a: ['fleche', 360, 200, { dx: 0, dy: 60, c: '#5AA9E6', t: 'Air de la pièce', hid: 1 }],
        cd: ['cadran', 640, 230, { n: 0.85, t: '30 Pa' }],
      },
      e: [
        ['Tirage excessif', 'Un conduit haut par grand froid crée un tirage trop fort : l’air traverse le foyer trop vite, la combustion se dérègle et la chaleur part dans le conduit.', 'Par grand froid, le conduit aspire trop fort et la chaleur s’échappe.', { $r: [['cd', 'Tirage trop fort']] }],
        ['Le clapet s’ouvre', 'Le régulateur est un clapet à contrepoids sur le raccordement. Quand la dépression dépasse son réglage, il s’ouvre et laisse entrer de l’air de la pièce dans le conduit.', 'Un petit clapet s’ouvre et laisse entrer de l’air dans le conduit.', { rg: { n: 0.7 }, a: { hid: 0, on: 1 } }],
        ['Tirage stabilisé', 'La dépression au foyer redevient stable. Le réglage se fait au déprimomètre, appareil en marche.', 'Le tirage reste stable, la chaudière fonctionne mieux.', { cd: { n: 0.4, t: '12 Pa' } }],
      ],
    },
    {
      id: 'souche-hauteur', t: 'La hauteur de souche', m: 'souche faîtage 40 cm dtu sortie toiture',
      el: {
        m: ['maison', 360, 300, { w: 340, h: 260 }],
        c: ['chem', 450, 230, { h: 120, on: 1 }],
        f: ['tr', [300, 160, 640, 160], { c: '#E0452F' }],
        t: ['txt', 650, 140, { t: '≥ 0,40 m', s: 14, c: '#E0452F' }],
        v: ['fleche', 120, 120, { dx: 120, dy: 0, c: '#9CC9E8', t: 'Vent' }],
      },
      e: [
        ['Sortir au-dessus du toit', 'Le débouché doit se trouver hors des zones de turbulence du toit, sinon le vent rabat les fumées et peut inverser le tirage.', 'La cheminée doit sortir assez haut pour que le vent ne rabatte pas les fumées.', { $r: [['c', 'Souche']] }],
        ['La règle courante', 'En règle générale (DTU des conduits de fumée), le débouché dépasse d’au moins 0,40 m le faîtage et toute construction située à moins de 8 m.', 'Elle doit dépasser le haut du toit d’au moins 40 cm.', { $r: [['f', 'Faîtage']] }],
        ['Cas particuliers', 'Toits terrasses, bâtiments voisins plus hauts, appareils étanches : les règles diffèrent. Se référer au texte applicable et à la notice.', 'Certains cas ont des règles différentes, le professionnel les vérifie.', {}],
      ],
    },
    {
      id: 'amenee-air-comburant', t: 'L’amenée d’air comburant', m: 'entrée air ventilation basse chaudière type b grille',
      el: {
        p: ['piece', 400, 260, { w: 480, h: 300, n: 0.5, t: 'Chaufferie' }],
        ch: ['chaud', 400, 280, { on: 1, s: 0.9 }],
        g: ['bouche', 170, 360, { k: 'ins', on: 1, r: 90 }],
        a: ['fleche', 200, 370, { dx: 110, dy: 0, c: '#5AA9E6', on: 1, t: 'Air neuf' }],
        b: ['bouche', 630, 140, { k: 'ext', on: 1, r: -90 }],
        x: ['boite', 400, 60, { w: 250, h: 40, t: 'Grille bouchée = danger', c: '#E0452F', hid: 1 }],
      },
      e: [
        ['La flamme consomme de l’air', 'Un appareil non étanche brûle l’oxygène de la pièce. Il faut donc une arrivée d’air neuf permanente, en partie basse, de section réglementaire.', 'La chaudière a besoin d’air pour brûler, pris dans la pièce.', { $r: [['g', 'Entrée d’air basse']] }],
        ['Évacuer aussi', 'Une sortie d’air haute complète la ventilation de la chaufferie et évacue la chaleur et d’éventuelles fuites.', 'Une grille en haut laisse sortir l’air chaud.', { $r: [['b', 'Sortie haute']] }],
        ['Ne jamais boucher', 'Grille obstruée : manque d’air, combustion incomplète et CO. Contrôle à chaque visite.', 'Ne bouchez jamais ces grilles, même s’il fait froid.', { x: { hid: 0 }, g: { a: 1 } }],
      ],
    },
    {
      id: 'conduit-obstrue-spott', t: 'Conduit obstrué et dispositif anti-refoulement', m: 'spott nid obstruction capteur refoulement sécurité',
      el: {
        c: ['chem', 400, 400, { h: 320, on: 0 }],
        o: ['boite', 400, 100, { w: 60, h: 34, t: 'Nid', c: '#8A5A2B', hid: 1 }],
        ch: ['chaud', 230, 340, { on: 1, s: 0.8 }],
        s: ['sond', 300, 230, { n: 60 }],
        f: ['fu', [260, 260, 384, 260], { c: 'fu', v: 1 }],
        d: ['detect', 600, 230, { k: 'co' }],
      },
      e: [
        ['Le capteur', 'Les chaudières gaz non étanches à tirage naturel sont équipées d’un dispositif de contrôle des produits de combustion : un thermostat placé au coupe-tirage.', 'Un capteur surveille que les fumées partent bien.', { c: { on: 1 }, $r: [['s', 'Capteur de refoulement']] }],
        ['Obstruction', 'Nid d’oiseau, chute de matériaux : les fumées refoulent par le coupe-tirage et chauffent le capteur. Il coupe le gaz en quelques minutes.', 'Si le conduit est bouché, les fumées reviennent et le capteur coupe la chaudière.', { o: { hid: 0 }, c: { on: 0 }, f: { v: -1 }, s: { n: 90, a: 1 }, ch: { on: 0 }, d: { on: 1 } }],
        ['Ne pas shunter', 'Une mise en sécurité répétée signale un défaut d’évacuation : faire contrôler le conduit. Ne jamais neutraliser ce dispositif.', 'Si la chaudière se coupe souvent, il faut faire vérifier le conduit.', {}],
      ],
    },
    {
      id: 'section-conduit', t: 'La section du conduit', m: 'diamètre section trop grand trop petit tirage condensation',
      el: {
        a: ['chem', 200, 410, { h: 300, s: 0.6, on: 1 }],
        b: ['chem', 400, 410, { h: 300, on: 1 }],
        c: ['chem', 600, 410, { h: 300, s: 1.7, on: 1 }],
        ta: ['txt', 200, 440, { t: 'Trop petit', s: 13, c: '#E0452F' }],
        tb: ['txt', 400, 440, { t: 'Adapté', s: 13, c: '#2E9E5B' }],
        tc: ['txt', 600, 440, { t: 'Trop grand', s: 13, c: '#E0452F' }],
      },
      e: [
        ['Trop petit', 'Section insuffisante : pertes de charge élevées, les fumées ne s’évacuent pas assez vite, risque de refoulement.', 'Trop étroit, le conduit ne laisse pas passer toutes les fumées.', { $r: [['a', 'Refoulement']] }],
        ['Trop grand', 'Section excessive : les fumées ralentissent et se refroidissent, le tirage baisse et la condensation apparaît dans le conduit.', 'Trop large, les fumées refroidissent et mouillent le conduit.', { $r: [['c', 'Fumées froides']] }],
        ['Adapté', 'Le diamètre se choisit selon l’appareil (notice) et la hauteur. Pour réduire un conduit trop grand : tubage au bon diamètre.', 'Le bon diamètre dépend de l’appareil. Un tubage permet de l’ajuster.', { $r: [['b', 'Bon diamètre']] }],
      ],
    },
    {
      id: 'etancheite-conduit', t: 'L’étanchéité d’un conduit', m: 'fuite conduit fissure test fumigène étanchéité',
      el: {
        m: ['mur', 420, 230, { w: 40, h: 380, k: 'brique,platre' }],
        c: ['chem', 340, 420, { h: 360, on: 1 }],
        p: ['piece', 620, 260, { w: 300, h: 260, n: 0.5, t: 'Chambre' }],
        f: ['part', 500, 200, { w: 60, h: 60, n: 0.4, c: '#8F8A84' }],
        co: ['gaz', 620, 230, { t: 'CO', n: 0 }],
      },
      e: [
        ['Un conduit fissuré', 'Avec le temps, joints et boisseaux se fissurent. En surpression ou par mauvais tirage, des fumées passent dans les pièces traversées.', 'Un vieux conduit peut se fissurer et laisser passer des fumées.', { $r: [['m', 'Fissure']] }],
        ['Les signes', 'Odeurs de fumée, traces noires sur les murs, salpêtre, détecteur CO qui se déclenche dans une pièce voisine du conduit.', 'Odeurs, traces noires sur les murs : il faut alerter.', { f: { on: 1 }, co: { n: 0.6, on: 1 } }],
        ['Contrôler', 'Inspection caméra, essai fumigène pour localiser les fuites, puis tubage ou réfection. L’appareil reste à l’arrêt tant que le conduit n’est pas sûr.', 'Un contrôle par caméra ou fumigène permet de trouver la fuite avant de réparer.', { f: { on: 0 }, co: { n: 0 } }],
      ],
    },
    {
      id: 'condensation-conduit-classique', t: 'Condensation dans un conduit non adapté', m: 'condensation conduit traces salpêtre bistre humidité chaudière basse température',
      el: {
        c: ['chem', 480, 420, { h: 380, on: 1 }],
        g: ['goutte', 480, 120, { n: 4, c: 'bo' }],
        th: ['thermo', 640, 120, { n: 45 }],
        ch: ['chaud', 260, 360, { on: 1, k: 'cond', s: 0.8 }],
        f: ['fu', [300, 360, 464, 360], { c: 'vp', v: 1 }],
        m: ['mur', 560, 260, { w: 26, h: 260, k: 'brique' }],
      },
      e: [
        ['Fumées sous 60 °C', 'Une chaudière basse température ou à condensation rejette des fumées tièdes et humides. En montant, elles refroidissent encore au contact du conduit.', 'Les fumées d’une chaudière moderne sont tièdes et pleines de vapeur.', { $r: [['th', 'Fumées tièdes']] }],
        ['La vapeur condense', 'Sous le point de rosée, la vapeur se condense sur les parois. Dans un conduit non prévu, les condensats acides s’infiltrent et marquent les murs.', 'La vapeur se transforme en eau sur les parois du conduit.', { g: { on: 1 }, m: { a: 1 }, $r: [['m', 'Infiltrations']] }],
        ['Solution', 'Conduit certifié pour la condensation (tubage), avec évacuation des condensats vers la chaudière ou un recueil.', 'On installe un conduit fait pour cela, qui récupère cette eau.', { g: { on: 0 }, m: { a: 0 } }],
      ],
    },
  ],
};
