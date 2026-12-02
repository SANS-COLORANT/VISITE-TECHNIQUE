// Rubrique : bois énergie.
export default {
  id: 'bois',
  titre: 'Bois énergie',
  icone: 'flame',
  resume: 'Bûches, granulés, plaquettes, poêles, chaudières, silos, humidité et entretien.',
  fiches: [
    {
      id: 'combustion-bois-phases', t: 'Les trois phases de la combustion du bois', m: 'combustion bois séchage pyrolyse gaz braises',
      el: {
        c: ['chaud', 400, 230, { on: 1, k: 'bois', s: 1.4 }],
        g: ['goutte', 300, 120, { on: 1, n: 2, h: 40, c: '#9BD0F0' }],
        gz: ['gaz', 400, 90, { on: 0, n: 0.5, c: '#F2C14E' }],
        th: ['thermo', 620, 220, { n: 100 }],
      },
      e: [
        ['Le séchage', 'Jusqu’à 100 °C, l’eau contenue dans le bois s’évapore : cette phase consomme de l’énergie.', 'D’abord, le bois sèche et perd son eau.', {}],
        ['La pyrolyse', 'Entre 200 et 500 °C, le bois se décompose et libère des gaz combustibles qui brûlent en flammes.', 'Ensuite, le bois libère des gaz qui brûlent avec de grandes flammes.', { g: { on: 0 }, gz: { on: 1 }, th: { n: 450 } }],
        ['Les braises', 'Il reste le charbon de bois qui brûle sans flamme, en braises, jusqu’aux cendres.', 'Enfin, il reste des braises qui donnent beaucoup de chaleur.', { gz: { on: 0 }, th: { n: 700 }, c: { n: 0.2 } }],
      ],
    },
    {
      id: 'humidite-bois', t: 'Pourquoi brûler du bois sec', m: 'humidité bois sec 20 % pouvoir calorifique fumée goudron',
      el: {
        b1: ['boite', 200, 160, { w: 160, h: 60, t: 'Bois vert\n50 % d’eau' }],
        b2: ['boite', 200, 320, { w: 160, h: 60, t: 'Bois sec\n< 20 %' }],
        j1: ['jauge', 540, 160, { w: 240, n: 0.45, t: '2 kWh/kg' }],
        j2: ['jauge', 540, 320, { w: 240, n: 0.9, t: '4 kWh/kg' }],
        m: ['multi', 380, 240, { t: '18 %' }],
      },
      e: [
        ['L’eau gaspille l’énergie', 'Un bois humide consacre une grande partie de son énergie à évaporer son eau.', 'Un bois humide chauffe deux fois moins.', {}],
        ['Encrassement et pollution', 'Combustion froide : fumées, goudrons, encrassement du conduit et risque de feu de cheminée.', 'Il encrasse la cheminée et pollue.', { $r: [['b1', 'Goudrons']] }],
        ['Vérifier', 'Bois stocké 18 à 24 mois à l’abri ventilé ; un humidimètre doit indiquer moins de 20 %.', 'Un petit appareil vérifie que le bois est bien sec.', { $r: [['m', 'Humidimètre']] }],
      ],
    },
    {
      id: 'poele-granules', t: 'Le poêle à granulés', m: 'poêle granulés vis sans fin réservoir allumage automatique',
      el: {
        p: ['chaud', 400, 240, { on: 1, k: 'granul', s: 1.2 }],
        r: ['silo', 560, 180, { n: 0.7, s: 0.6 }],
        v: ['tr', [540, 220, 440, 260], { c: '#8A5A2B', k: 'plein' }],
        t: ['thst', 160, 160, { t: '20 °C' }],
        f: ['fu', [400, 150, 400, 60, 720, 60], { c: 'fu', v: 1 }],
      },
      e: [
        ['Le réservoir et la vis', 'Une vis sans fin amène les granulés du réservoir vers le creuset en quantité dosée.', 'Une vis amène les granulés dans le foyer.', {}],
        ['L’allumage et la régulation', 'Allumage par résistance, ventilateur d’air de combustion et thermostat : la puissance s’adapte à la demande.', 'Il s’allume et se règle tout seul selon la température.', {}],
        ['L’entretien', 'Vider le creuset et le cendrier, nettoyer l’échangeur, ramoner le conduit, faire entretenir chaque année.', 'Il faut vider les cendres et le faire entretenir chaque année.', { p: { n: 0.5 } }],
      ],
    },
    {
      id: 'chaudiere-granules-silo', t: 'Chaudière à granulés et silo', m: 'chaudière granulés silo aspiration livraison camion souffleur',
      el: {
        s: ['silo', 200, 230, { n: 0.8, s: 1.4 }],
        c: ['chaud', 520, 240, { on: 1, k: 'granul' }],
        a: ['tr', [260, 160, 460, 180], { c: '#8A5A2B' }],
        b: ['bal', 700, 260, { n: 0.6, k: 'tampon', s: 0.7 }],
      },
      e: [
        ['Le silo', 'Le silo stocke la consommation d’une saison ; il est rempli par camion souffleur.', 'Les granulés sont stockés dans un silo rempli par camion.', {}],
        ['Le transfert', 'Un système par aspiration ou par vis amène les granulés jusqu’à la chaudière.', 'Un système les amène automatiquement à la chaudière.', { s: { n: 0.4 } }],
        ['L’automatisme', 'Allumage, modulation et décendrage automatiques : un confort proche d’une chaudière fioul ou gaz.', 'Elle fonctionne presque comme une chaudière classique.', {}],
      ],
    },
    {
      id: 'chaudiere-buches', t: 'La chaudière à bûches', m: 'chaudière bûches flamme inversée tirage ballon hydro-accumulation',
      el: {
        c: ['chaud', 280, 240, { on: 1, k: 'bois', s: 1.2 }],
        b: ['bal', 560, 240, { n: 0.3, k: 'tampon', s: 1.2 }],
        a: ['tu', [340, 180, 500, 180], { c: 'ch', v: 1 }],
        r: ['tu', [500, 320, 340, 320], { c: 'fr', v: 1 }],
      },
      e: [
        ['La flamme inversée', 'Les gaz de pyrolyse sont aspirés vers le bas dans une chambre de combustion haute température : combustion plus complète.', 'La flamme part vers le bas pour mieux brûler les gaz.', {}],
        ['Brûler à pleine puissance', 'Une chaudière à bûches doit fonctionner à pleine puissance pour bien brûler : on charge et on laisse brûler jusqu’au bout.', 'Elle doit brûler fort pour bien fonctionner.', {}],
        ['Le ballon d’hydro-accumulation', 'Un grand ballon tampon stocke la chaleur d’une flambée et la restitue pendant des heures.', 'Un grand ballon garde la chaleur pour plus tard.', { b: { n: 0.9 } }],
      ],
    },
    {
      id: 'plaquettes-forestieres', t: 'Les plaquettes forestières', m: 'plaquettes bois déchiqueté chaufferie collective échelle désileur',
      el: {
        s: ['silo', 200, 240, { n: 0.7, s: 1.6 }],
        c: ['chaud', 520, 230, { on: 1, k: 'bois', s: 1.1 }],
        v: ['tr', [280, 300, 450, 280], { c: '#8A5A2B', k: 'plein' }],
        m: ['multi', 200, 90, { t: 'H 30 %' }],
      },
      e: [
        ['Un combustible en vrac', 'Le bois déchiqueté en plaquettes alimente les chaufferies de forte puissance, souvent à l’échelle d’un quartier.', 'Le bois broyé alimente les grosses chaufferies.', {}],
        ['Le désilage', 'Un fond mouvant ou un racleur rotatif alimente une vis vers le foyer.', 'Un mécanisme pousse les plaquettes vers la chaudière.', {}],
        ['La qualité', 'Granulométrie et humidité régulières sont essentielles pour la combustion et les mécanismes.', 'Les plaquettes doivent être régulières et assez sèches.', {}],
      ],
    },
    {
      id: 'decendrage', t: 'Les cendres', m: 'cendres décendrage automatique cendrier mâchefer',
      el: {
        c: ['chaud', 400, 220, { on: 1, k: 'granul', s: 1.3 }],
        pa: ['part', 400, 320, { on: 1, w: 120, h: 30, n: 0.3, c: '#9E9E9E' }],
        cu: ['cuve', 620, 360, { n: 0.2, c: 'fi', s: 0.6 }],
      },
      e: [
        ['D’où elles viennent', 'Les minéraux du bois ne brûlent pas : environ 0,5 à 1 % du poids des granulés.', 'Une petite partie du bois reste en cendres.', {}],
        ['Le décendrage', 'Une vis évacue les cendres vers un bac externe ; un excès de cendres gêne l’arrivée d’air.', 'Une vis vide les cendres dans un bac.', { pa: { n: 0.1 }, cu: { n: 0.7 } }],
        ['Les mâchefers', 'Des cendres qui fondent forment des blocs (mâchefers) : combustible de mauvaise qualité ou réglage d’air à revoir.', 'Des cendres en blocs indiquent un mauvais combustible ou un mauvais réglage.', {}],
      ],
    },
    {
      id: 'insert-foyer-ferme', t: 'Foyer ouvert ou foyer fermé', m: 'foyer ouvert insert rendement 15 % 75 % air pièce',
      el: {
        a: ['chaud', 220, 240, { on: 1, k: 'bois' }],
        b: ['chaud', 580, 240, { on: 1, k: 'bois' }],
        j1: ['jauge', 220, 390, { w: 200, n: 0.15, t: 'Rendement 15 %' }],
        j2: ['jauge', 580, 390, { w: 200, n: 0.75, t: 'Rendement 75 %' }],
      },
      e: [
        ['Le foyer ouvert', 'L’essentiel de la chaleur part dans le conduit avec un énorme volume d’air de la pièce.', 'Une cheminée ouverte chauffe très peu.', {}],
        ['Le foyer fermé', 'Insert ou poêle : la combustion est maîtrisée, la chaleur est récupérée par la vitre et l’habillage.', 'Un insert ou un poêle chauffe bien plus.', {}],
        ['Le choix', 'Remplacer un foyer ouvert par un appareil performant divise la consommation de bois et la pollution.', 'Remplacer une cheminée ouverte économise beaucoup de bois.', {}],
      ],
    },
    {
      id: 'allumage-par-le-haut', t: 'Allumer un feu par le haut', m: 'allumage par le haut fumée démarrage feu propre',
      el: {
        p: ['chaud', 400, 240, { on: 1, k: 'bois', s: 1.4 }],
        f: ['fu', [400, 130, 400, 40], { c: 'vp', v: 1 }],
        x: ['boite', 640, 200, { w: 180, h: 70, t: 'Petit bois\nau-dessus' }],
      },
      e: [
        ['Le principe', 'Grosses bûches en bas, petit bois et allume-feu au-dessus : le feu descend progressivement.', 'On met les grosses bûches en bas et le petit bois au-dessus.', {}],
        ['Moins de fumée', 'Les gaz libérés par les bûches traversent la flamme du dessus et brûlent : beaucoup moins de fumée au démarrage.', 'La fumée brûle en passant dans la flamme.', {}],
        ['Un conduit qui chauffe vite', 'Le tirage s’établit rapidement, l’appareil et le conduit s’encrassent moins.', 'La cheminée chauffe vite et s’encrasse moins.', {}],
      ],
    },
    {
      id: 'stockage-granules', t: 'Bien stocker les granulés', m: 'stockage granulés humidité sac silo poussière co',
      el: {
        s: ['silo', 300, 240, { n: 0.6, s: 1.4 }],
        g: ['goutte', 500, 140, { on: 0, n: 2, h: 40 }],
        d: ['detect', 560, 300, { on: 1, k: 'CO' }],
        f: ['fenetre', 140, 160, { n: 1 }],
      },
      e: [
        ['Au sec', 'Les granulés gonflent et se délitent à l’humidité : ils bouchent les vis.', 'Les granulés doivent rester au sec.', {}],
        ['Le monoxyde de carbone', 'Les granulés stockés émettent du CO : ventiler le silo et ne pas y entrer sans précaution.', 'Un silo de granulés peut contenir un gaz dangereux : on l’aère avant d’entrer.', { $r: [['d', 'CO']] }],
        ['La poussière', 'Les fines s’accumulent au fond : vider et nettoyer le silo périodiquement.', 'La poussière s’accumule : on nettoie régulièrement.', {}],
      ],
    },
    {
      id: 'condensation-bois', t: 'La chaudière bois à condensation', m: 'chaudière bois condensation échangeur fumées rendement',
      el: {
        c: ['chaud', 300, 240, { on: 1, k: 'granul', s: 1.1 }],
        e: ['ech', 520, 160, { on: 1 }],
        g: ['goutte', 520, 240, { on: 1, n: 2, h: 30 }],
        th: ['thermo', 680, 160, { n: 50 }],
        f: ['fu', [300, 140, 300, 90, 480, 90], { c: 'fu', v: 1 }],
      },
      e: [
        ['Récupérer la vapeur', 'Comme au gaz, un échangeur supplémentaire refroidit les fumées pour condenser la vapeur d’eau qu’elles contiennent.', 'On récupère la chaleur de la vapeur contenue dans les fumées.', {}],
        ['Un retour froid', 'La condensation exige un retour d’eau froid : plancher chauffant ou radiateurs basse température.', 'Elle a besoin d’une eau qui revient froide.', {}],
        ['Le gain', 'Quelques points à plus de dix points de rendement selon les conditions, condensats à évacuer.', 'Elle gagne en rendement et produit de l’eau à évacuer.', {}],
      ],
    },
    {
      id: 'particules-fines', t: 'Bois et particules fines', m: 'particules fines pm2,5 émissions flamme verte labels',
      el: {
        c: ['chaud', 300, 240, { on: 1, k: 'bois' }],
        pa: ['part', 300, 100, { on: 1, w: 120, h: 60, n: 0.6, c: '#6E655C' }],
        x: ['boite', 600, 160, { w: 200, h: 40, t: 'Appareil labellisé' }],
        j: ['jauge', 600, 300, { w: 220, n: 0.8, t: 'Émissions' }],
      },
      e: [
        ['Le problème', 'Une combustion incomplète du bois émet des particules fines nocives pour la santé.', 'Un feu mal maîtrisé émet des particules nocives.', {}],
        ['Ce qui aggrave', 'Foyer ouvert, bois humide, feu étouffé au ralenti : émissions multipliées.', 'Un feu qui couve ou du bois humide pollue beaucoup.', {}],
        ['Ce qui améliore', 'Appareil récent performant, bois sec, allumage par le haut, entretien régulier.', 'Un appareil moderne et du bois sec réduisent fortement la pollution.', { pa: { n: 0.15 }, j: { n: 0.2, t: 'Émissions réduites' } }],
      ],
    },
    {
      id: 'bouilleur-poele', t: 'Le poêle bouilleur', m: 'poêle bouilleur hydro raccordé chauffage central sécurité thermique',
      el: {
        p: ['chaud', 260, 240, { on: 1, k: 'bois' }],
        r1: ['rad', 520, 160, { n: 0.8 }],
        r2: ['rad', 520, 320, { n: 0.8 }],
        a: ['tu', [320, 200, 480, 200, 480, 160], { c: 'ch', v: 1 }],
        s: ['soup', 360, 120, { on: 0 }],
      },
      e: [
        ['Chauffer l’eau', 'Le poêle contient un échangeur qui chauffe l’eau du chauffage central en plus de la pièce.', 'Ce poêle chauffe aussi les radiateurs.', {}],
        ['La sécurité', 'Le feu ne s’arrête pas instantanément : soupape et dispositif de sécurité thermique obligatoires contre la surchauffe en cas de panne de pompe.', 'Comme on ne peut pas éteindre un feu d’un coup, une sécurité évacue la chaleur en trop.', { s: { on: 1 } }],
        ['Le ballon tampon', 'Un ballon tampon améliore la combustion et le confort.', 'Un ballon tampon améliore son fonctionnement.', { s: { on: 0 } }],
      ],
    },
    {
      id: 'ramonage-bois', t: 'Ramonage d’un conduit bois', m: 'ramonage bois deux fois an hérisson certificat assurance',
      el: {
        ch: ['chem', 400, 380, { h: 320, n: 0.8, on: 0 }],
        h: ['boite', 400, 100, { w: 80, h: 30, t: 'Hérisson' }],
        pa: ['part', 400, 260, { on: 1, w: 30, h: 220, n: 0.7, c: '#2E2620' }],
        x: ['boite', 640, 220, { w: 180, h: 50, t: 'Certificat' }],
      },
      e: [
        ['Le dépôt', 'Le bois dépose suie et goudron dans le conduit : risque de feu de cheminée et de mauvais tirage.', 'Le bois laisse des dépôts dans la cheminée.', {}],
        ['La fréquence', 'Ramonage mécanique, généralement deux fois par an dont une pendant la saison de chauffe, selon le règlement local.', 'On ramone en général deux fois par an.', { pa: { n: 0.1 }, ch: { n: 0.1 } }],
        ['Le certificat', 'Le professionnel remet un certificat de ramonage, souvent demandé par l’assurance.', 'Le ramoneur remet un certificat à garder.', {}],
      ],
    },
    {
      id: 'pouvoir-calorifique-essences', t: 'Toutes les essences ne se valent pas', m: 'essence bois chêne hêtre résineux stère densité',
      el: {
        b1: ['boite', 200, 140, { w: 160, h: 40, t: 'Chêne, hêtre' }],
        b2: ['boite', 200, 260, { w: 160, h: 40, t: 'Résineux' }],
        j1: ['jauge', 500, 140, { w: 260, n: 0.9, t: 'Stère dense' }],
        j2: ['jauge', 500, 260, { w: 260, n: 0.65, t: 'Stère léger' }],
        c: ['chaud', 680, 360, { on: 1, k: 'bois', s: 0.6 }],
      },
      e: [
        ['Par kilo, c’est proche', 'À même humidité, un kilo de bois sec donne environ la même énergie quelle que soit l’essence.', 'Au kilo, tous les bois secs chauffent à peu près pareil.', {}],
        ['Par stère, c’est différent', 'Les feuillus durs sont plus denses : un stère de chêne contient plus d’énergie qu’un stère de résineux.', 'Mais une pile de chêne pèse plus lourd et chauffe plus longtemps.', {}],
        ['L’usage', 'Les résineux s’allument vite ; les feuillus durs tiennent la braise.', 'Le résineux allume vite, le chêne dure longtemps.', {}],
      ],
    },
    {
      id: 'chaufferie-bois-collective', t: 'La chaufferie bois collective', m: 'chaufferie bois collective appoint gaz réseau multicyclone filtre',
      el: {
        s: ['silo', 140, 240, { n: 0.7, s: 1.2 }],
        c: ['chaud', 360, 240, { on: 1, k: 'bois' }],
        a: ['chaud', 560, 240, { on: 0, k: 'gaz', s: 0.8 }],
        f: ['filt', 360, 90, { n: 0.4 }],
        r: ['tu', [620, 240, 760, 240], { c: 'ch', v: 1 }],
      },
      e: [
        ['La base bois', 'La chaudière bois couvre la base des besoins, souvent 70 à 90 % de l’énergie annuelle.', 'Le bois fournit la plus grande partie de la chaleur.', {}],
        ['L’appoint', 'Une chaudière gaz couvre les pointes et les arrêts de maintenance.', 'Une chaudière gaz complète par grand froid.', { a: { on: 1 } }],
        ['Le traitement des fumées', 'Multicyclone et filtre (à manches ou électrostatique) captent les poussières.', 'Des filtres retiennent les poussières des fumées.', {}],
      ],
    },
  ],
};
