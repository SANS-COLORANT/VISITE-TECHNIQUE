// Rubrique : plomberie sanitaire.
export default {
  id: 'plomberie',
  titre: 'Plomberie',
  icone: 'water',
  resume: 'Pression, réducteur, coup de bélier, anti-retour, évacuations, matériaux et fuites.',
  fiches: [
    {
      id: 'reducteur-pression', t: 'Le réducteur de pression', m: 'réducteur pression 3 bar réseau public ressort membrane',
      el: {
        r: ['reduc', 400, 230, { n: 0.5, s: 1.6 }],
        t: ['tu', [80, 230, 365, 230], { c: 'ef', v: 1 }],
        t2: ['tu', [435, 230, 720, 230], { c: 'ef', v: 1 }],
        m1: ['mano', 220, 120, { n: 6.5, mx: 10 }],
        m2: ['mano', 580, 120, { n: 3, mx: 10 }],
      },
      e: [
        ['Une pression réseau trop forte', 'La pression du réseau public peut dépasser 5 à 6 bar : bruits, usure des robinetteries, soupape de chauffe-eau qui coule.', 'L’eau arrive parfois avec trop de pression.', {}],
        ['Le réducteur', 'Un ressort et une membrane ajustent le passage pour maintenir une pression aval constante, souvent réglée vers 3 bar.', 'Le réducteur ramène la pression à une valeur confortable.', { $r: [['m2', '3 bar en aval']] }],
        ['Le régler et le surveiller', 'Réglage par vis, manomètre en aval ; un réducteur défaillant laisse remonter la pression.', 'On le règle et on surveille son manomètre.', {}],
      ],
    },
    {
      id: 'coup-belier', t: 'Le coup de bélier', m: 'coup bélier fermeture rapide onde pression anti-bélier',
      el: {
        t: ['tu', [80, 230, 600, 230], { c: 'ef', v: 2 }],
        r: ['robi', 640, 200, { on: 1 }],
        o: ['onda', 400, 230, { on: 0, w: 300, c: '#E0452F' }],
        m: ['mano', 400, 110, { n: 3, mx: 15 }],
        a: ['vase', 560, 120, { n: 0.5, s: 0.6, hid: 1 }],
      },
      e: [
        ['L’eau en mouvement', 'Une colonne d’eau en mouvement possède une énergie importante.', 'L’eau qui circule a de l’élan.', {}],
        ['Fermeture brutale', 'Un robinet ou une électrovanne qui se ferme brusquement arrête l’eau d’un coup : une onde de surpression parcourt le tuyau. Bruit de coup de marteau.', 'Si on ferme d’un coup, l’eau cogne dans le tuyau.', { r: { on: 0 }, t: { v: 0 }, o: { on: 1 }, m: { n: 12, a: 1 } }],
        ['Les remèdes', 'Antibélier à membrane près de l’organe à fermeture rapide, réduction de la pression, fixations correctes des tubes.', 'Un petit amortisseur absorbe ce choc.', { o: { on: 0 }, m: { n: 3, a: 0 }, a: { hid: 0 } }],
      ],
    },
    {
      id: 'clapet-anti-retour', t: 'Le clapet anti-retour', m: 'clapet anti-retour retour eau ea sens écoulement',
      el: {
        c: ['clap', 400, 230, { n: 1, s: 1.6 }],
        t: ['tu', [80, 230, 370, 230], { c: 'ef', v: 1 }],
        t2: ['tu', [430, 230, 720, 230], { c: 'ef', v: 1 }],
      },
      e: [
        ['Un seul sens', 'Le clapet s’ouvre sous la poussée de l’eau dans le sens normal.', 'Le clapet laisse passer l’eau dans un seul sens.', {}],
        ['Le retour', 'Si l’écoulement s’inverse, le ressort referme le clapet.', 'Si l’eau veut revenir, il se ferme.', { c: { n: 0 }, t: { v: 0 }, t2: { v: -0.3 } }],
        ['Ses limites', 'Un simple clapet ne suffit pas pour protéger le réseau public contre une eau polluée : on utilise alors un disconnecteur.', 'Pour les eaux dangereuses, il faut une protection plus forte.', {}],
      ],
    },
    {
      id: 'disconnecteur', t: 'Le disconnecteur', m: 'disconnecteur ba zone pression réduite contrôlable chauffage remplissage',
      el: {
        d: ['disco', 400, 230, { on: 1, s: 1.6 }],
        t: ['tu', [80, 230, 355, 230], { c: 'ef', v: 1 }],
        t2: ['tu', [445, 230, 720, 230], { c: 'ch', v: 0 }],
        g: ['goutte', 400, 300, { on: 0, n: 3, h: 60 }],
      },
      e: [
        ['Protéger l’eau potable', 'Un remplissage de chauffage relie l’eau potable à une eau traitée et chargée : il faut empêcher tout retour.', 'On protège l’eau du robinet contre l’eau sale du chauffage.', {}],
        ['Trois zones', 'Deux clapets encadrent une zone intermédiaire maintenue à pression plus basse que l’amont.', 'Il contient deux clapets et une zone de sécurité entre eux.', {}],
        ['Il vidange', 'Si la pression aval devient trop forte ou l’amont trop faible, la zone intermédiaire s’ouvre à l’égout : aucun retour possible. Contrôle annuel obligatoire.', 'En cas de risque, il évacue l’eau à l’égout plutôt que de la laisser revenir.', { g: { on: 1 }, t: { v: 0 } }],
      ],
    },
    {
      id: 'evacuation-pente', t: 'La pente des évacuations', m: 'évacuation pente 1 cm par mètre diamètre écoulement gravitaire',
      el: {
        e: ['tu', [100, 150, 700, 300], { c: 'bo', v: 1, w: 18 }],
        x: ['boite', 400, 360, { w: 260, h: 40, t: '1 à 3 cm par mètre' }],
        r: ['robi', 100, 100, { on: 1 }],
      },
      e: [
        ['L’écoulement par gravité', 'Les eaux usées s’écoulent par gravité : il faut une pente continue.', 'Les eaux usées coulent grâce à la pente.', {}],
        ['La bonne pente', 'Trop faible : dépôts et bouchons. Trop forte : l’eau part sans entraîner les matières. Viser 1 à 3 cm par mètre.', 'Il faut une pente ni trop faible ni trop forte.', {}],
        ['Le diamètre', 'Le diamètre augmente avec le nombre d’appareils raccordés ; ne jamais réduire le diamètre dans le sens de l’écoulement.', 'Le tuyau ne doit jamais rétrécir vers l’aval.', {}],
      ],
    },
    {
      id: 'siphon-ventilation', t: 'Le siphon et la ventilation primaire', m: 'siphon garde eau odeurs ventilation primaire désiphonnage',
      el: {
        s: ['tu', [200, 150, 200, 260, 280, 260, 280, 200, 420, 200], { c: 'bo', v: 0.5, w: 14 }],
        c: ['tu', [420, 200, 620, 200, 620, 60], { c: 'bo', v: 0.3, w: 20 }],
        g: ['gaz', 400, 140, { on: 0, n: 0.5, c: '#8E9E6A' }],
        cu: ['cuve', 240, 290, { n: 0.6, c: 'ef', s: 0.3 }],
      },
      e: [
        ['La garde d’eau', 'Le siphon retient un peu d’eau qui bloque les odeurs des égouts.', 'Un peu d’eau dans le siphon bloque les mauvaises odeurs.', {}],
        ['Le désiphonnage', 'Une grosse vidange dans la colonne peut aspirer l’eau des siphons voisins : les odeurs remontent.', 'Une grosse évacuation peut vider les siphons voisins.', { cu: { n: 0 }, g: { on: 1 } }],
        ['La ventilation', 'La colonne prolongée en toiture (ventilation primaire) équilibre la pression et protège les gardes d’eau.', 'La colonne doit monter jusqu’au toit pour laisser entrer l’air.', { cu: { n: 0.6 }, g: { on: 0 } }],
      ],
    },
    {
      id: 'materiaux-tubes', t: 'Cuivre, multicouche, PER', m: 'cuivre multicouche per tube sertissage brasure',
      el: {
        a: ['tu', [80, 140, 720, 140], { c: 'ch', w: 14 }],
        b: ['tu', [80, 230, 720, 230], { c: 'ef', w: 14 }],
        c: ['tu', [80, 320, 720, 320], { c: 'ecs', w: 14 }],
        l1: ['txt', 400, 110, { t: 'Cuivre', s: 14 }],
        l2: ['txt', 400, 200, { t: 'Multicouche', s: 14 }],
        l3: ['txt', 400, 290, { t: 'PER', s: 14 }],
      },
      e: [
        ['Le cuivre', 'Robuste, durable, résistant à la chaleur, assemblé par brasure ou sertissage. Plus cher.', 'Le cuivre est solide et durable.', {}],
        ['Le multicouche', 'Tube synthétique avec une âme aluminium : se cintre et garde sa forme, assemblé par sertissage.', 'Le multicouche est souple et se travaille vite.', {}],
        ['Le PER', 'Souple, posé sous gaine en grande longueur, adapté à la distribution sanitaire et au plancher chauffant.', 'Le PER est souple et se passe dans des gaines.', {}],
      ],
    },
    {
      id: 'fuite-detection', t: 'Détecter une fuite d’eau', m: 'fuite eau compteur relevé nuit index consommation cachée',
      el: {
        c: ['cpt', 200, 230, { t: '0412,537' }],
        t: ['tu', [240, 230, 720, 230], { c: 'ef', v: 0.2 }],
        g: ['goutte', 560, 260, { on: 1, n: 2, h: 40 }],
        h: ['horl', 200, 360, { on: 1 }],
      },
      e: [
        ['Tout fermé', 'Fermer tous les robinets et appareils, relever l’index du compteur.', 'On ferme tous les robinets et on note le compteur.', {}],
        ['Attendre', 'Après une ou deux heures sans puisage, relire : l’index ne doit pas avoir bougé.', 'Quelques heures plus tard, on relit le compteur.', { c: { t: '0412,561' } }],
        ['Localiser', 'L’index a bougé : fuite. Chasse d’eau qui coule, groupe de sécurité, canalisation enterrée : on isole par zones.', 'S’il a bougé, il y a une fuite à chercher.', {}],
      ],
    },
    {
      id: 'chasse-eau-fuite', t: 'La chasse d’eau qui coule', m: 'chasse eau fuite joint mécanisme robinet flotteur litres',
      el: {
        c: ['cuve', 300, 220, { n: 0.8, c: 'ef', s: 1.2 }],
        g: ['goutte', 300, 330, { on: 1, n: 2, h: 50 }],
        j: ['jauge', 560, 230, { w: 240, n: 0.6, t: '200 L par jour' }],
      },
      e: [
        ['Une fuite discrète', 'Un mécanisme mal étanche laisse couler un filet permanent dans la cuvette.', 'Une chasse qui coule en permanence gaspille beaucoup d’eau.', {}],
        ['Le coût', 'Un filet d’eau peut représenter des centaines de litres par jour.', 'Cela peut représenter des centaines de litres par jour.', {}],
        ['Réparer', 'Remplacer le joint de clapet ou régler le robinet flotteur.', 'On change le joint ou on règle le mécanisme.', { g: { on: 0 }, j: { n: 0, t: '0 L' } }],
      ],
    },
    {
      id: 'compteur-divisionnaire', t: 'Les compteurs divisionnaires', m: 'compteur divisionnaire eau froide chaude répartition charges télérelève',
      el: {
        c1: ['cpt', 240, 160, { t: 'EF 12 m³' }],
        c2: ['cpt', 240, 300, { t: 'EC 5 m³' }],
        t1: ['tu', [80, 160, 720, 160], { c: 'ef', v: 1 }],
        t2: ['tu', [80, 300, 720, 300], { c: 'ecs', v: 1 }],
        e: ['ecran', 560, 230, { t: 'Télérelève' }],
      },
      e: [
        ['Mesurer chaque logement', 'Des compteurs dans chaque logement mesurent l’eau froide et l’eau chaude consommées.', 'Chaque logement a ses propres compteurs.', {}],
        ['Répartir les charges', 'La facture collective est répartie selon les consommations réelles.', 'Chacun paie selon sa consommation.', {}],
        ['La télérelève', 'Les index sont relevés à distance : détection rapide des fuites et des dérives.', 'Les compteurs sont lus à distance.', {}],
      ],
    },
    {
      id: 'bruit-canalisation', t: 'Les bruits de canalisations', m: 'bruit canalisation sifflement vitesse dilatation craquement fixation',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'ch', v: 2 }],
        o: ['onda', 400, 230, { on: 1, w: 200, c: '#E0452F' }],
        f1: ['boite', 240, 290, { w: 40, h: 26, t: 'F' }],
        f2: ['boite', 560, 290, { w: 40, h: 26, t: 'F' }],
        m: ['mano', 600, 110, { n: 5.5, mx: 10 }],
      },
      e: [
        ['Les sifflements', 'Vitesse trop élevée ou pression excessive : l’eau siffle dans les robinets et les coudes.', 'Une eau trop rapide siffle.', {}],
        ['Les craquements', 'La dilatation des tubes d’eau chaude frotte sur les fixations ou les traversées.', 'En chauffant, les tuyaux s’allongent et craquent.', {}],
        ['Les remèdes', 'Réduire la pression, colliers isophoniques, fourreaux aux traversées, lyres de dilatation.', 'On réduit la pression et on adapte les fixations.', { o: { on: 0 }, t: { v: 1 }, m: { n: 3 } }],
      ],
    },
    {
      id: 'gel-canalisation', t: 'Protéger les canalisations du gel', m: 'gel canalisation vidange cordon chauffant purge extérieur',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'ef', w: 18 }],
        so: ['sond', 160, 120, { n: -6 }],
        g: ['part', 420, 230, { on: 1, w: 200, h: 24, n: 0.5, c: '#DDEFF8' }],
        f: ['fi', [80, 260, 720, 260], { c: 'L', v: 0 }],
      },
      e: [
        ['Le risque', 'L’eau qui gèle prend du volume et fait éclater les tubes, souvent dans les garages, vides sanitaires, robinets extérieurs.', 'L’eau gelée fait éclater les tuyaux.', {}],
        ['Prévenir', 'Isoler, vidanger les robinets extérieurs, poser un cordon chauffant régulé sur les tronçons exposés.', 'On isole et on vide les robinets extérieurs.', { f: { v: 1 }, g: { on: 0 } }],
        ['Après un gel', 'Dégeler progressivement à l’air chaud, jamais à la flamme ; vérifier l’absence de fissure.', 'On dégèle doucement, jamais avec une flamme.', {}],
      ],
    },
    {
      id: 'eau-chaude-collective-equilibre', t: 'Les colonnes d’eau chaude collectives', m: 'colonnes montantes ecs collectif bouclage retour équilibrage',
      el: {
        b: ['bal', 140, 330, { n: 0.9 }],
        c1: ['tu', [200, 300, 300, 300, 300, 80], { c: 'ecs', v: 1 }],
        c2: ['tu', [200, 300, 500, 300, 500, 80], { c: 'ecs', v: 1 }],
        c3: ['tu', [200, 300, 700, 300, 700, 80], { c: 'ecs', v: 0.3 }],
        th: ['sond', 700, 120, { n: 46 }],
      },
      e: [
        ['Plusieurs colonnes', 'Dans un immeuble, l’eau chaude monte par plusieurs colonnes avec chacune son retour de bouclage.', 'L’eau chaude monte par plusieurs colonnes.', {}],
        ['Une colonne défavorisée', 'La colonne la plus éloignée reçoit trop peu de débit et refroidit.', 'La colonne la plus loin reçoit trop peu d’eau et refroidit.', { $r: [['c3', 'Trop froide']] }],
        ['Équilibrer', 'Régler les vannes de pied de colonne pour garder chaque retour au-dessus de 50 °C.', 'On règle chaque colonne pour garder l’eau bien chaude.', { c3: { v: 1 }, th: { n: 54 } }],
      ],
    },
    {
      id: 'separateur-graisses', t: 'Le séparateur de graisses', m: 'bac séparateur graisses restaurant cuisine vidange',
      el: {
        c: ['cuve', 400, 300, { n: 0.6, c: 'bo', s: 1.6 }],
        g: ['part', 400, 250, { on: 1, w: 200, h: 20, n: 0.6, c: '#E8C66A' }],
        e: ['tu', [80, 260, 320, 260], { c: 'bo', v: 1 }],
        s: ['tu', [480, 320, 720, 320], { c: 'bo', v: 1 }],
      },
      e: [
        ['Le rôle', 'En cuisine professionnelle, les graisses figeraient dans les canalisations : un bac les retient.', 'Un bac retient les graisses des cuisines.', {}],
        ['La séparation', 'Plus légères, les graisses flottent en surface ; l’eau repart par le bas.', 'Les graisses flottent, l’eau passe dessous.', {}],
        ['La vidange', 'Vidange et nettoyage réguliers par un prestataire : sinon odeurs et colmatage.', 'Il doit être vidé régulièrement.', { g: { n: 0.2 } }],
      ],
    },
    {
      id: 'calorifuge-ef', t: 'Isoler aussi l’eau froide', m: 'calorifuge eau froide condensation réchauffement légionelles',
      el: {
        t1: ['tu', [80, 180, 720, 180], { c: 'ef', w: 16 }],
        t2: ['tu', [80, 300, 720, 300], { c: 'ecs', v: 1, w: 16 }],
        g: ['goutte', 400, 210, { on: 1, n: 3, h: 40 }],
        th: ['sond', 600, 130, { n: 24 }],
      },
      e: [
        ['La condensation', 'Un tube d’eau froide dans un local chaud et humide se couvre de gouttes.', 'Un tuyau froid peut goutter.', {}],
        ['Le réchauffement', 'Proche des tubes d’eau chaude, l’eau froide se réchauffe au-dessus de 25 °C : risque sanitaire.', 'Près de l’eau chaude, l’eau froide se réchauffe trop.', {}],
        ['Isoler', 'Calorifuger l’eau froide dans les gaines communes et séparer les réseaux.', 'On isole aussi les tuyaux d’eau froide.', { g: { on: 0 }, th: { n: 16 } }],
      ],
    },
    {
      id: 'robinetterie-economie', t: 'Les robinetteries économes', m: 'mousseur douchette débit litres minute économie eau chaude',
      el: {
        r: ['robi', 300, 160, { on: 1, s: 1.4 }],
        g: ['goutte', 300, 260, { on: 1, n: 4, h: 80 }],
        cp: ['cpt', 560, 160, { t: '12 L/min' }],
        j: ['jauge', 560, 300, { w: 220, n: 0.8, t: 'Eau chaude' }],
      },
      e: [
        ['Le débit', 'Une douche classique peut débiter 12 à 15 litres par minute.', 'Une douche classique consomme beaucoup d’eau.', {}],
        ['Les réducteurs', 'Mousseurs et pommeaux économes réduisent le débit à 6-8 L/min avec un confort comparable.', 'Un pommeau économe divise presque le débit par deux.', { g: { n: 2 }, cp: { t: '7 L/min' }, j: { n: 0.45 } }],
        ['Double économie', 'Moins d’eau consommée, c’est aussi moins d’énergie pour la chauffer.', 'On économise l’eau et l’énergie pour la chauffer.', {}],
      ],
    },
  ],
};
