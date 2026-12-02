// Rubrique : ventilation des logements.
export default {
  id: 'ventilation',
  titre: 'Ventilation (VMC)',
  icone: 'vmc',
  resume: 'VMC simple flux, hygroréglable, double flux, bouches, entrées d’air et entretien.',
  fiches: [
    {
      id: 'pourquoi-ventiler', t: 'Pourquoi ventiler un logement', m: 'ventiler air humidité polluants co2 renouvellement',
      el: {
        ma: ['maison', 400, 250, { w: 520, h: 280 }],
        p: ['perso', 300, 280, { n: 0.5 }],
        h: ['goutte', 480, 220, { on: 1, n: 3, h: 40 }],
        g: ['gaz', 420, 180, { on: 1, n: 0.5, c: '#B9AE98', t: 'CO₂' }],
      },
      e: [
        ['Ce que l’on produit', 'Respiration, cuisine, douches et matériaux libèrent humidité, CO₂ et polluants dans l’air intérieur.', 'Nous produisons de l’humidité et des polluants en vivant.', {}],
        ['Sans ventilation', 'L’humidité condense sur les parois froides : moisissures, odeurs, air vicié, dégradation du bâti.', 'Sans ventilation, l’humidité fait apparaître des moisissures.', { $r: [['h', 'Condensation']] }],
        ['Renouveler l’air', 'La ventilation remplace en continu l’air intérieur par de l’air neuf, en balayant les pièces sèches vers les pièces humides.', 'La ventilation renouvelle l’air en permanence.', { h: { on: 0 }, g: { on: 0 } }],
      ],
    },
    {
      id: 'vmc-simple-flux', t: 'La VMC simple flux', m: 'vmc simple flux extraction entrées air bouches pièces humides',
      el: {
        ma: ['maison', 400, 260, { w: 600, h: 280 }],
        c: ['caiss', 400, 110, { on: 1 }],
        ea: ['ga', [130, 260, 250, 260], { c: 'neuf', v: 1, w: 20 }],
        tr: ['ga', [250, 260, 560, 260], { c: 'vi', v: 0.6, w: 10 }],
        ex: ['ga', [560, 240, 560, 130, 460, 130], { c: 'vi', v: 1, w: 20 }],
        r: ['ga', [340, 110, 340, 40, 120, 40], { c: 'ex', v: 1, w: 24 }],
        b: ['bouche', 560, 230, { on: 1 }],
      },
      e: [
        ['L’air entre dans les pièces sèches', 'Des entrées d’air au-dessus des fenêtres du séjour et des chambres laissent entrer l’air neuf.', 'L’air neuf entre par des grilles dans les chambres et le séjour.', { $r: [['ea', 'Entrée d’air']] }],
        ['Il traverse le logement', 'L’air passe sous les portes (détalonnage) vers les pièces humides.', 'Il traverse la maison en passant sous les portes.', {}],
        ['Il est extrait', 'Un caisson aspire l’air par des bouches dans la cuisine, la salle de bains et les WC, puis le rejette dehors.', 'Un moteur aspire l’air dans la cuisine et la salle de bains.', { $r: [['b', 'Bouche d’extraction']] }],
      ],
    },
    {
      id: 'vmc-hygro', t: 'La VMC hygroréglable', m: 'hygroréglable hygro a hygro b humidité bouche variable',
      el: {
        b: ['bouche', 260, 200, { on: 1, k: 'hygro' }],
        h: ['humi', 260, 330, { on: 0 }],
        j: ['jauge', 560, 160, { w: 220, n: 0.3, t: 'Humidité 40 %' }],
        g: ['ga', [260, 180, 260, 80, 700, 80], { c: 'vi', v: 0.4, w: 20 }],
        ea: ['bouche', 560, 300, { on: 1, k: 'ins' }],
      },
      e: [
        ['Des bouches qui réagissent', 'Une tresse sensible à l’humidité ouvre plus ou moins la bouche : le débit suit le besoin réel.', 'Les bouches s’ouvrent plus quand l’air est humide.', {}],
        ['Une douche', 'L’humidité monte : la bouche s’ouvre, le débit augmente.', 'Après une douche, la bouche s’ouvre en grand.', { h: { on: 1 }, j: { n: 0.8, t: 'Humidité 80 %' }, g: { v: 1.2 } }],
        ['Hygro A et B', 'En hygro A, seules les bouches varient ; en hygro B, les entrées d’air aussi. Moins de débit inutile : moins de chaleur perdue.', 'En version B, les entrées d’air s’adaptent aussi.', { h: { on: 0 }, j: { n: 0.4, t: 'Humidité 45 %' }, g: { v: 0.5 } }],
      ],
    },
    {
      id: 'vmc-double-flux', t: 'La VMC double flux', m: 'double flux échangeur récupération chaleur soufflage extraction',
      el: {
        d: ['df', 400, 220, { on: 1, s: 1.3 }],
        n: ['ga', [80, 160, 330, 160], { c: 'neuf', v: 1, w: 22 }],
        s: ['ga', [470, 160, 720, 160], { c: 'so', v: 1, w: 22 }],
        x: ['ga', [720, 290, 470, 290], { c: 'vi', v: 1, w: 22 }],
        r: ['ga', [330, 290, 80, 290], { c: 'ex', v: 1, w: 22 }],
        t1: ['sond', 160, 110, { n: 2 }],
        t2: ['sond', 640, 110, { n: 17 }],
      },
      e: [
        ['Deux ventilateurs', 'Un ventilateur extrait l’air vicié des pièces humides, un autre souffle de l’air neuf dans les pièces sèches.', 'Un ventilateur sort l’air vicié, un autre fait entrer l’air neuf.', {}],
        ['L’échangeur', 'Les deux flux se croisent dans un échangeur sans se mélanger : l’air extrait réchauffe l’air neuf.', 'L’air qui sort réchauffe l’air qui entre.', { $r: [['d', 'Échangeur']] }],
        ['Le résultat', 'Jusqu’à 85-90 % de la chaleur récupérée. Exige une bonne étanchéité à l’air du bâtiment et des filtres entretenus.', 'Presque toute la chaleur est récupérée.', { $r: [['t2', 'Air neuf préchauffé']] }],
      ],
    },
    {
      id: 'entree-air', t: 'Les entrées d’air', m: 'entrée air menuiserie mortaise module acoustique obstruée',
      el: {
        f: ['fenetre', 400, 260, { n: 0, s: 1.5 }],
        e: ['bouche', 400, 120, { on: 1, k: 'ins' }],
        g: ['ga', [400, 60, 400, 100], { c: 'neuf', v: 1, w: 16 }],
        p: ['perso', 640, 280, { n: 0.5 }],
      },
      e: [
        ['Leur rôle', 'Elles laissent entrer l’air neuf de façon répartie dans les pièces principales, sans courant d’air gênant.', 'Ces petites grilles laissent entrer l’air neuf.', {}],
        ['Ne pas les boucher', 'Obstruées, elles empêchent le renouvellement : l’air entre par ailleurs, ou n’entre plus.', 'Il ne faut jamais les boucher.', { e: { on: 0, a: 1 }, g: { v: 0 } }],
        ['Adapter', 'Modules adaptés au débit de la VMC, versions acoustiques en zone bruyante. Nettoyer la grille extérieure.', 'Il existe des modèles qui atténuent le bruit extérieur.', { e: { on: 1, a: 0 }, g: { v: 1 } }],
      ],
    },
    {
      id: 'detalonnage', t: 'Le détalonnage des portes', m: 'détalonnage porte passage air 1 cm transfert',
      el: {
        p1: ['piece', 250, 230, { w: 260, h: 200, t: 'Chambre' }],
        p2: ['piece', 550, 230, { w: 260, h: 200, t: 'Salle de bains' }],
        g: ['ga', [280, 320, 520, 320], { c: 'vi', v: 1, w: 8 }],
        m: ['mur', 400, 230, { w: 14, h: 180 }],
        b: ['bouche', 560, 160, { on: 1 }],
      },
      e: [
        ['Un passage sous la porte', 'Un jour d’environ 1 à 2 cm sous les portes intérieures permet à l’air de passer des pièces sèches vers les pièces humides.', 'Un petit espace sous les portes laisse passer l’air.', {}],
        ['Sans détalonnage', 'Porte jointive ou moquette épaisse : la bouche d’extraction aspire mal, les pièces sèches ne sont pas ventilées.', 'Si la porte touche le sol, l’air ne circule plus.', { g: { v: 0 }, b: { a: 1 } }],
        ['Vérifier', 'Contrôler le jour sous porte, en particulier après la pose d’un nouveau revêtement de sol.', 'On vérifie surtout après un changement de sol.', { g: { v: 1 }, b: { a: 0 } }],
      ],
    },
    {
      id: 'entretien-vmc', t: 'Entretenir une VMC', m: 'entretien vmc nettoyage bouches filtres caisson gaines',
      el: {
        b: ['bouche', 200, 200, { on: 1 }],
        pa: ['part', 200, 200, { on: 1, w: 70, h: 30, n: 0.6, c: '#8A7F72' }],
        c: ['caiss', 480, 180, { on: 1 }],
        f: ['filt', 680, 200, { n: 0.8 }],
        j: ['jauge', 400, 360, { w: 260, n: 0.4, t: 'Débit 60 %' }],
      },
      e: [
        ['Les bouches', 'Les bouches s’encrassent (graisses en cuisine) : nettoyage tous les trois à six mois à l’eau savonneuse.', 'Les bouches se salissent : on les nettoie quelques fois par an.', {}],
        ['Le caisson et les filtres', 'Contrôler le caisson, les courroies éventuelles et changer les filtres d’une double flux selon l’encrassement.', 'Le moteur et les filtres doivent être vérifiés.', { $r: [['f', 'Filtre à changer']] }],
        ['Le résultat', 'Débits retrouvés, moins de bruit, moins de consommation électrique.', 'Une VMC propre ventile mieux et fait moins de bruit.', { pa: { on: 0 }, f: { n: 0.1 }, j: { n: 1, t: 'Débit 100 %' } }],
      ],
    },
    {
      id: 'mesure-debit-bouche', t: 'Mesurer le débit d’une bouche', m: 'débit bouche cône mesure m3/h anémomètre dépression',
      el: {
        b: ['bouche', 400, 140, { on: 1 }],
        a: ['multi', 400, 300, { t: '30 m³/h' }],
        c: ['ga', [400, 170, 400, 250], { c: 'vi', v: 1, w: 40 }],
        m: ['mano', 640, 160, { n: 110, k: 'Pa', mx: 200 }],
      },
      e: [
        ['Le cône de mesure', 'Un cône étanche est plaqué sur la bouche et canalise tout l’air vers l’anémomètre.', 'Un cône relié à un appareil mesure l’air aspiré.', {}],
        ['La lecture', 'Comparer le débit mesuré aux débits réglementaires de la pièce (par exemple cuisine en grand débit).', 'On compare la mesure à ce qui est attendu.', {}],
        ['La pression', 'Mesurer aussi la dépression derrière la bouche : elle doit être dans la plage de fonctionnement de la bouche.', 'On vérifie aussi la force d’aspiration.', { $r: [['m', 'Plage bouche']] }],
      ],
    },
    {
      id: 'vmc-gaz-sécurité', t: 'VMC et appareils à gaz', m: 'vmc gaz dsc sécurité collective raccordement chaudière',
      el: {
        c: ['chaud', 220, 260, { on: 1, k: 'gaz', s: 0.9 }],
        x: ['fu', [220, 180, 220, 90, 600, 90], { c: 'fu', v: 1 }],
        k: ['caiss', 620, 90, { on: 1 }],
        d: ['detect', 400, 200, { on: 1, k: 'CO' }],
      },
      e: [
        ['Un même réseau', 'Dans certains immeubles, les chaudières sont raccordées au réseau de VMC qui évacue aussi leurs fumées (VMC gaz).', 'Dans certains immeubles, la VMC évacue aussi les fumées des chaudières.', {}],
        ['La sécurité', 'Si l’extraction s’arrête, un dispositif de sécurité collective coupe les chaudières pour éviter le refoulement de fumées.', 'Si la ventilation s’arrête, les chaudières sont coupées.', { k: { on: 0, a: 1 }, c: { on: 0 }, x: { v: 0 } }],
        ['Ne pas modifier', 'Jamais de hotte motorisée raccordée sur ce réseau, ni de bouche bouchée.', 'On ne branche jamais une hotte sur ce réseau.', { k: { on: 1, a: 0 }, c: { on: 1 }, x: { v: 1 } }],
      ],
    },
    {
      id: 'bypass-df', t: 'Le by-pass de double flux', m: 'by-pass double flux été free cooling surventilation nocturne',
      el: {
        d: ['df', 400, 220, { on: 1, s: 1.2 }],
        n: ['ga', [80, 160, 330, 160], { c: 'neuf', v: 1, w: 20 }],
        s: ['ga', [470, 160, 720, 160], { c: 'so', v: 1, w: 20 }],
        bp: ['ga', [330, 120, 400, 90, 470, 120], { c: 'neuf', v: 0, w: 14 }],
        so: ['sond', 160, 100, { n: 16 }],
        lu: ['soleil', 680, 60, { on: 0 }],
      },
      e: [
        ['L’été, l’échangeur gêne', 'En été, l’air extrait plus chaud réchaufferait l’air neuf frais de la nuit : on veut l’inverse.', 'En été, on ne veut pas réchauffer l’air frais de la nuit.', {}],
        ['Le by-pass', 'Un volet dévie l’air neuf autour de l’échangeur quand l’extérieur est plus frais que l’intérieur.', 'Un volet fait contourner l’échangeur.', { bp: { v: 1 }, n: { v: 0.2 } }],
        ['Rafraîchir la nuit', 'Combiné à une surventilation nocturne, il évacue la chaleur accumulée dans la journée.', 'La nuit, on fait entrer l’air frais pour rafraîchir.', {}],
      ],
    },
    {
      id: 'reseau-gaines', t: 'Le réseau de gaines', m: 'gaine souple rigide pertes charge écrasement isolation comble',
      el: {
        c: ['caiss', 400, 100, { on: 1 }],
        g1: ['ga', [400, 130, 400, 200, 160, 200, 160, 300], { c: 'vi', v: 1, w: 16 }],
        g2: ['ga', [400, 200, 640, 200, 640, 300], { c: 'vi', v: 0.3, w: 16 }],
        b1: ['bouche', 160, 320, { on: 1 }],
        b2: ['bouche', 640, 320, { on: 1, a: 1 }],
      },
      e: [
        ['Les pertes de charge', 'Longueur, coudes et gaines souples écrasées freinent l’air : la bouche la plus défavorisée aspire moins.', 'Des gaines trop longues ou écrasées freinent l’air.', { $r: [['g2', 'Gaine écrasée']] }],
        ['Bien poser', 'Gaines tendues, rayons de courbure larges, colliers étanches, réseau le plus court possible.', 'On pose les gaines bien droites et bien serrées.', { g2: { v: 1 }, b2: { a: 0 } }],
        ['Isoler en comble froid', 'En comble non chauffé, gaines isolées : sinon condensation et perte de chaleur (double flux).', 'Dans un grenier froid, les gaines doivent être isolées.', {}],
      ],
    },
    {
      id: 'hotte-cuisine', t: 'La hotte de cuisine', m: 'hotte recyclage extraction compensation air cuisine',
      el: {
        h: ['caiss', 400, 120, { on: 1 }],
        c: ['flam', 400, 280, { on: 1, n: 0.6 }],
        g: ['gaz', 400, 210, { on: 1, n: 0.5, c: '#C9C1B4' }],
        r: ['ga', [400, 90, 400, 40, 700, 40], { c: 'ex', v: 1, w: 22 }],
        f: ['fenetre', 120, 220, { n: 0 }],
      },
      e: [
        ['Extraction', 'Une hotte à extraction rejette les fumées et graisses dehors : très efficace, mais elle aspire un fort débit d’air.', 'La hotte évacue les fumées de cuisson dehors.', {}],
        ['L’air de compensation', 'Ce débit doit rentrer quelque part : sans entrée d’air dédiée, il peut faire refouler un conduit de cheminée ou une chaudière.', 'L’air aspiré doit pouvoir rentrer, sinon une cheminée peut refouler.', { f: { n: 1 } }],
        ['Recyclage', 'La hotte à recyclage filtre les graisses et les odeurs (charbon actif) mais ne retire ni l’humidité ni la chaleur.', 'Une hotte à recyclage filtre mais n’enlève pas l’humidité.', { r: { v: 0 }, f: { n: 0 } }],
      ],
    },
    {
      id: 'qai-co2', t: 'La qualité d’air et le CO₂', m: 'qualité air intérieur co2 ppm capteur salle classe',
      el: {
        pi: ['piece', 400, 240, { w: 560, h: 300, t: 'Salle de réunion' }],
        p1: ['perso', 300, 290, { n: 0.5 }],
        p2: ['perso', 380, 290, { n: 0.5 }],
        p3: ['perso', 460, 290, { n: 0.5 }],
        d: ['ecran', 560, 160, { t: '1 600 ppm' }],
        g: ['gaz', 400, 200, { on: 1, n: 0.7, c: '#B9AE98', t: 'CO₂' }],
      },
      e: [
        ['Un indicateur de confinement', 'Le CO₂ expiré par les occupants s’accumule si le renouvellement d’air est insuffisant.', 'Plus il y a de monde, plus le CO₂ monte.', {}],
        ['Les seuils', 'Air extérieur vers 420 ppm. Au-delà d’environ 1 000 ppm, le confinement devient sensible : fatigue, maux de tête.', 'Au-dessus de 1 000, l’air est trop confiné.', {}],
        ['Agir', 'Augmenter le débit, aérer, ou piloter la ventilation sur sonde CO₂.', 'On aère ou on augmente la ventilation.', { g: { on: 0 }, d: { t: '750 ppm' } }],
      ],
    },
    {
      id: 'ventilation-naturelle', t: 'La ventilation naturelle', m: 'ventilation naturelle tirage thermique conduits shunt grilles',
      el: {
        ma: ['maison', 400, 270, { w: 400, h: 260 }],
        ch: ['chem', 520, 130, { h: 120, on: 1 }],
        g: ['ga', [520, 260, 520, 30], { c: 'vi', v: 1, w: 18 }],
        e: ['ga', [160, 300, 280, 300], { c: 'neuf', v: 1, w: 18 }],
        t: ['sond', 300, 200, { n: 20 }],
        so: ['sond', 680, 200, { n: 5 }],
      },
      e: [
        ['Le tirage thermique', 'L’air intérieur chaud, plus léger, monte dans des conduits verticaux et sort en toiture ; l’air neuf entre par des grilles basses.', 'L’air chaud monte naturellement et sort par le toit.', {}],
        ['Dépend de la météo', 'Le débit dépend de l’écart de température et du vent : fort en hiver, faible en mi-saison.', 'Ça marche mieux quand il fait froid dehors.', { so: { n: 18 }, g: { v: 0.2 }, e: { v: 0.2 } }],
        ['Ne pas obstruer', 'Grilles hautes et basses ne doivent jamais être bouchées. Souvent associée à des conduits shunt en immeuble ancien.', 'Il ne faut jamais boucher les grilles.', { so: { n: 5 }, g: { v: 1 }, e: { v: 1 } }],
      ],
    },
    {
      id: 'vmi-insufflation', t: 'La ventilation par insufflation', m: 'vmi insufflation surpression comble préchauffage',
      el: {
        ma: ['maison', 400, 270, { w: 520, h: 260 }],
        c: ['vent', 400, 150, { on: 1 }],
        lc: ['txt', 400, 100, { t: 'Insufflation', s: 14 }],
        s: ['ga', [400, 180, 400, 250], { c: 'so', v: 1, w: 20 }],
        x1: ['ga', [180, 300, 120, 300], { c: 'vi', v: 1, w: 12 }],
        x2: ['ga', [620, 300, 680, 300], { c: 'vi', v: 1, w: 12 }],
      },
      e: [
        ['Souffler au lieu d’aspirer', 'Un caisson insuffle de l’air neuf filtré et tempéré dans le logement, qui se met en légère surpression.', 'L’air neuf est soufflé dans la maison au lieu d’aspirer l’air vicié.', {}],
        ['L’air sort par les fuites', 'L’air vicié sort par des grilles et les défauts d’étanchéité.', 'L’air vicié sort par des grilles.', {}],
        ['Usage', 'Solution de rénovation sans gaines d’extraction. Attention à la migration d’humidité dans les parois en surpression.', 'C’est une solution simple en rénovation.', {}],
      ],
    },
    {
      id: 'debits-reglementaires', t: 'Les débits d’extraction', m: 'débits réglementaires cuisine salle bains wc logement m3/h',
      el: {
        p1: ['piece', 180, 230, { w: 200, h: 180, t: 'Cuisine' }],
        p2: ['piece', 400, 230, { w: 200, h: 180, t: 'Salle de bains' }],
        p3: ['piece', 620, 230, { w: 200, h: 180, t: 'WC' }],
        b1: ['bouche', 180, 200, { on: 1 }],
        b2: ['bouche', 400, 200, { on: 1 }],
        b3: ['bouche', 620, 200, { on: 1 }],
      },
      e: [
        ['Des débits par pièce', 'Les débits d’extraction dépendent du nombre de pièces du logement et du type de pièce humide.', 'Chaque pièce humide a un débit d’air à respecter.', {}],
        ['Grand débit cuisine', 'La cuisine a un débit de base et un grand débit temporaire pendant la cuisson, commandé par cordon ou détection.', 'En cuisine, la ventilation peut accélérer pendant la cuisson.', { $r: [['b1', 'Grand débit']] }],
        ['Contrôler', 'La réception et les contrôles comparent les débits mesurés aux valeurs attendues du système installé.', 'On mesure pour vérifier que chaque pièce est bien ventilée.', {}],
      ],
    },
  ],
};
