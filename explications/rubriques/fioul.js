// Rubrique : installations fioul.
export default {
  id: 'fioul',
  titre: 'Fioul',
  icone: 'drop',
  resume: 'Cuve, alimentation, filtre, pompe, gicleur, entretien et remplacement du fioul.',
  fiches: [
    {
      id: 'fioul-cuve', t: 'La cuve à fioul', m: 'cuve fioul acier double paroi rétention jauge évent',
      el: {
        c: ['cuve', 300, 280, { n: 0.6, c: 'fi', s: 1 }],
        j: ['jauge', 600, 160, { w: 200, n: 0.6, t: '60 %' }],
        e: ['tu', [300, 200, 300, 90, 460, 90], { c: 'fi' }],
        x: ['txt', 520, 90, { t: 'Évent', s: 13 }],
      },
      e: [
        ['Stocker en sécurité', 'Cuve double paroi ou simple paroi dans un bac de rétention, pour contenir une fuite.', 'La cuve est protégée pour éviter toute fuite au sol.', {}],
        ['L’évent', 'L’évent laisse sortir l’air au remplissage et entrer l’air à la consommation.', 'Un petit tuyau laisse respirer la cuve.', { $r: [['x', 'Ne pas boucher']] }],
        ['La jauge', 'Elle indique le niveau ; certaines alertent avant la panne sèche.', 'Une jauge indique ce qui reste.', { c: { n: 0.2 }, j: { n: 0.2, t: '20 %', a: 1 } }],
      ],
    },
    {
      id: 'fioul-monotube-bitube', t: 'Alimentation monotube ou bitube', m: 'fioul monotube bitube retour cuve aspiration pompe désaérateur',
      el: {
        c: ['cuve', 160, 300, { n: 0.6, c: 'fi', s: 0.7 }],
        a: ['tu', [200, 260, 600, 260], { c: 'fi', v: 1 }],
        r: ['tu', [600, 320, 200, 320], { c: 'fi', v: 0 }],
        b: ['brul', 660, 290, { on: 1 }],
      },
      e: [
        ['Bitube', 'Une conduite aspire, l’autre renvoie à la cuve l’excédent de la pompe.', 'Un tuyau aller, un tuyau retour vers la cuve.', { r: { v: 1 } }],
        ['Monotube', 'Une seule conduite : la pompe est réglée en monotube, souvent avec un désaérateur.', 'Un seul tuyau, avec un petit appareil qui retire l’air.', { r: { v: 0, hid: 1 } }],
        ['Pourquoi monotube', 'Moins de fioul brassé, filtre moins sollicité, moins de risque de prise d’air.', 'C’est plus simple et le filtre dure plus longtemps.', {}],
      ],
    },
    {
      id: 'fioul-filtre', t: 'Le filtre à fioul', m: 'filtre fioul cartouche eau boues encrassement remplacement',
      el: {
        f: ['filt', 400, 230, { n: 0.2, s: 1.6 }],
        a: ['tu', [120, 230, 340, 230], { c: 'fi', v: 1 }],
        b: ['tu', [460, 230, 680, 230], { c: 'fi', v: 1 }],
        p: ['part', 400, 280, { on: 1, w: 50, h: 20, n: 0.3, c: '#3B332C' }],
      },
      e: [
        ['Arrêter les impuretés', 'Le filtre retient boues, particules et une partie de l’eau du fond de cuve.', 'Le filtre arrête les saletés du fioul.', {}],
        ['Le colmatage', 'Encrassé, il freine l’aspiration : bruit de pompe, flamme instable, mise en sécurité.', 'Encrassé, il fait tomber le brûleur en panne.', { f: { n: 0.9, a: 1 }, p: { n: 0.9 }, b: { v: 0.3 } }],
        ['Le remplacer', 'Cartouche changée à chaque entretien, purge de la ligne après.', 'On change la cartouche à chaque entretien.', { f: { n: 0.1, a: 0 }, p: { n: 0.1 }, b: { v: 1 } }],
      ],
    },
    {
      id: 'fioul-pompe-bruleur', t: 'La pompe du brûleur', m: 'pompe fioul brûleur pression 10 bar électrovanne vide aspiration',
      el: {
        p: ['pomp', 300, 230, { on: 1, v: 1 }],
        m: ['mano', 300, 110, { n: 11, mx: 20, t: 'bar' }],
        v: ['mano', 160, 330, { n: 0.2, mx: 1, t: 'bar vide' }],
        g: ['tu', [340, 230, 640, 230], { c: 'fi', v: 1 }],
        f: ['flam', 680, 230, { on: 1, n: 0.5 }],
      },
      e: [
        ['Mettre sous pression', 'La pompe aspire le fioul et le pousse vers le gicleur à 10-14 bar.', 'La pompe pousse le fioul très fort vers la buse.', {}],
        ['Mesurer', 'Manomètre en sortie (pression de pulvérisation) et vacuomètre en aspiration (état du filtre et de la ligne).', 'On mesure la pression et l’aspiration pour vérifier.', {}],
        ['Dépression trop forte', 'Un vide important signale un filtre colmaté, une vanne fermée ou un fioul figé.', 'Si la pompe aspire trop fort, quelque chose bouche la ligne.', { v: { n: 0.6, a: 1 } }],
      ],
    },
    {
      id: 'fioul-gicleur', t: 'Le gicleur', m: 'gicleur fioul pulvérisation angle débit usgph changement',
      el: {
        g: ['boite', 300, 230, { w: 60, h: 40, t: 'Gicleur' }],
        n: ['part', 470, 230, { on: 1, w: 200, h: 80, n: 0.8, c: '#C9A227' }],
        t: ['tu', [100, 230, 270, 230], { c: 'fi', v: 1 }],
        x: ['boite', 400, 380, { w: 280, h: 40, t: '0,50 USgph 60°' }],
      },
      e: [
        ['Pulvériser', 'Le gicleur transforme le fioul en fines gouttelettes qui se mélangent à l’air.', 'La buse transforme le fioul en brouillard.', {}],
        ['Débit et angle', 'Son débit (en USgph) et son angle sont choisis selon la puissance et la chambre de combustion.', 'Sa taille dépend de la puissance de la chaudière.', {}],
        ['Le changer', 'Usé ou encrassé, il pulvérise mal : suies, odeurs. Remplacé à l’entretien.', 'Une buse usée encrasse la chaudière ; on la change à l’entretien.', { n: { n: 0.4, c: '#5F5750' } }],
      ],
    },
    {
      id: 'fioul-paraffine-froid', t: 'Le fioul qui fige', m: 'fioul froid paraffine figeage additif cuve extérieure',
      el: {
        c: ['cuve', 300, 270, { n: 0.6, c: 'fi', s: 0.8 }],
        th: ['thermo', 560, 160, { n: -8 }],
        p: ['part', 300, 280, { on: 1, w: 120, h: 40, n: 0.5, c: '#E8E2D0' }],
        f: ['filt', 560, 330, { n: 0.8 }],
      },
      e: [
        ['Les paraffines', 'Par grand froid, des cristaux de paraffine se forment dans le fioul.', 'Par grand froid, le fioul s’épaissit.', {}],
        ['Le filtre se bouche', 'Les cristaux colmatent le filtre : le brûleur se met en sécurité.', 'Le filtre se bouche et le brûleur s’arrête.', { f: { a: 1 } }],
        ['Prévenir', 'Cuve et conduites protégées du froid, fioul hiver ou additif antifigeant.', 'On protège la cuve du froid ou on ajoute un produit.', { th: { n: 5 }, p: { on: 0 }, f: { a: 0, n: 0.2 } }],
      ],
    },
    {
      id: 'fioul-eau-fond-cuve', t: 'L’eau au fond de la cuve', m: 'eau cuve fioul condensation bactéries boues pompage',
      el: {
        c: ['cuve', 400, 250, { n: 0.6, c: 'fi', s: 1.2 }],
        e: ['goutte', 400, 320, { on: 1 }],
        b: ['part', 400, 330, { on: 1, w: 200, h: 20, n: 0.5, c: '#3B332C' }],
      },
      e: [
        ['La condensation', 'L’air humide entré par l’évent condense sur les parois : l’eau tombe au fond.', 'De l’eau se forme dans la cuve et tombe au fond.', {}],
        ['Bactéries et boues', 'À l’interface eau-fioul, des micro-organismes produisent des boues qui colmatent.', 'Des bactéries y forment des boues.', { $r: [['b', 'Boues']] }],
        ['Nettoyer', 'Contrôle de l’eau au fond, pompage et nettoyage de cuve quand nécessaire.', 'On nettoie la cuve de temps en temps.', { e: { on: 0 }, b: { on: 0 } }],
      ],
    },
    {
      id: 'fioul-desaerateur', t: 'Le désaérateur fioul', m: 'désaérateur fioul monotube bulle air purge',
      el: {
        d: ['purg', 400, 160, { on: 1, s: 1.5 }],
        a: ['tu', [120, 300, 360, 300, 360, 190], { c: 'fi', v: 1 }],
        b: ['tu', [440, 190, 440, 300, 680, 300], { c: 'fi', v: 1 }],
        u: ['bulles', 400, 130, { on: 1, w: 40, h: 20 }],
      },
      e: [
        ['Le monotube', 'En monotube, la pompe tourne en boucle courte via le désaérateur.', 'Sur un seul tuyau, cet appareil sert de petit réservoir.', {}],
        ['Séparer l’air', 'L’air dissous ou aspiré s’accumule en haut et s’évacue.', 'Il retire l’air du fioul.', { $r: [['u', 'Air']] }],
        ['Moins de pannes', 'Moins de prises d’air au brûleur : moins de mises en sécurité.', 'Le brûleur tombe moins en panne.', { u: { on: 0 } }],
      ],
    },
    {
      id: 'fioul-prechauffeur', t: 'Le réchauffeur de ligne', m: 'réchauffeur fioul ligne gicleur viscosité démarrage froid',
      el: {
        r: ['boite', 400, 230, { w: 120, h: 50, t: 'Réchauffeur' }],
        a: ['tu', [100, 230, 340, 230], { c: 'fi', v: 1 }],
        b: ['tu', [460, 230, 700, 230], { c: 'fi', v: 1 }],
        th: ['thermo', 400, 360, { n: 60 }],
      },
      e: [
        ['Fioul trop épais', 'Froid, le fioul est plus visqueux et se pulvérise mal au démarrage.', 'Froid, le fioul est trop épais.', {}],
        ['Le réchauffer', 'Une petite résistance chauffe le fioul près du gicleur avant l’allumage.', 'On le réchauffe juste avant de l’allumer.', { r: { a: 1 } }],
        ['Résultat', 'Allumages plus propres, moins de suies et d’imbrûlés.', 'L’allumage est plus propre.', { r: { a: 0 } }],
      ],
    },
    {
      id: 'fioul-cheminee-suies', t: 'Les suies du fioul', m: 'suies fioul indice bacharach opacité encrassement',
      el: {
        c: ['chem', 400, 260, { h: 300, n: 0.6, on: 1 }],
        s: ['gaz', 400, 120, { on: 1, n: 0.6, c: '#3B332C', t: 'Suies' }],
        x: ['cadran', 620, 200, { n: 0.6, t: 'Indice 3' }],
      },
      e: [
        ['D’où viennent les suies', 'Mauvaise pulvérisation ou manque d’air : du carbone non brûlé se dépose.', 'Une combustion mal réglée fait des suies noires.', {}],
        ['Les mesurer', 'Un test d’opacité (indice de noircissement) compare un papier filtre à une échelle.', 'On mesure leur quantité sur un petit papier.', {}],
        ['Régler', 'Ajuster l’air et le gicleur pour viser un indice proche de zéro.', 'On règle le brûleur pour qu’il n’y ait presque plus de suie.', { s: { n: 0.1 }, x: { n: 0.1, t: 'Indice 0' } }],
      ],
    },
    {
      id: 'fioul-remplacement-sortie', t: 'Remplacer une chaudière fioul', m: 'remplacement chaudière fioul pac granulés neutralisation cuve',
      el: {
        a: ['chaud', 200, 230, { on: 0, k: 'fioul', s: 0.7 }],
        b: ['chaud', 600, 230, { on: 1, k: 'granul', s: 0.7 }],
        f: ['fleche', 300, 230, { dx: 200, dy: 0, c: '#2E8B57', on: 1 }],
        c: ['cuve', 200, 380, { n: 0.1, c: 'fi', s: 0.5 }],
      },
      e: [
        ['Les solutions', 'Pompe à chaleur, chaudière bois, réseau de chaleur ou hybride selon le logement.', 'Plusieurs solutions existent pour remplacer le fioul.', {}],
        ['Vérifier les émetteurs', 'La température d’eau nécessaire oriente le choix (basse ou haute température).', 'On vérifie si les radiateurs peuvent fonctionner plus tièdes.', {}],
        ['La cuve', 'La cuve est vidangée, nettoyée et neutralisée ou retirée.', 'L’ancienne cuve est vidée et nettoyée.', { c: { n: 0, a: 1 } }],
      ],
    },
    {
      id: 'fioul-electrode-allumage', t: 'Les électrodes d’allumage', m: 'électrodes allumage transformateur arc écartement brûleur fioul',
      el: {
        t: ['transfo', 220, 160, { on: 1 }],
        e: ['eclair', 460, 230, {}],
        p: ['part', 560, 230, { on: 1, w: 120, h: 60, n: 0.6, c: '#C9A227' }],
        w: ['fi', [250, 160, 440, 160, 440, 215], { c: 'L', v: 1 }],
      },
      e: [
        ['Un arc électrique', 'Un transformateur produit une haute tension : un arc jaillit entre deux électrodes.', 'Une étincelle allume le brouillard de fioul.', {}],
        ['L’écartement', 'Position et écartement des électrodes par rapport au gicleur sont réglés précisément.', 'Leur position est réglée au millimètre.', { $r: [['e', 'Écartement']] }],
        ['Usure', 'Électrodes encrassées ou porcelaine fêlée : allumages difficiles.', 'Abîmées, l’allumage devient difficile.', {}],
      ],
    },
    {
      id: 'fioul-boite-controle', t: 'Le coffret de sécurité du brûleur', m: 'coffret sécurité brûleur fioul cellule préventilation mise en sécurité',
      el: {
        a: ['auto', 400, 140, { on: 1, t: 'Coffret' }],
        c: ['sond', 600, 260, {}],
        f: ['flam', 600, 340, { on: 1, n: 0.5 }],
        r: ['boite', 200, 300, { w: 140, h: 40, t: 'Réarmement' }],
      },
      e: [
        ['La séquence', 'Préventilation, allumage, ouverture de l’électrovanne, contrôle de flamme.', 'Le coffret enchaîne les étapes de l’allumage.', {}],
        ['La cellule', 'Une cellule photoélectrique voit la flamme ; sans flamme, coupure en quelques secondes.', 'Un petit œil vérifie que la flamme est là.', { $r: [['c', 'Cellule']] }],
        ['La mise en sécurité', 'Le voyant s’allume ; on réarme une fois, et on recherche la cause si cela recommence.', 'On peut réarmer une fois ; si ça recommence, il faut un technicien.', { f: { on: 0 }, a: { a: 1 }, r: { a: 1 } }],
      ],
    },
    {
      id: 'fioul-hvo-biofioul', t: 'Le biofioul', m: 'biofioul f30 hvo compatibilité joint chaudière',
      el: {
        c: ['cuve', 260, 270, { n: 0.6, c: 'fi', s: 0.8 }],
        a: ['arbre', 560, 260, {}],
        x: ['boite', 400, 100, { w: 260, h: 40, t: 'Fioul + part végétale' }],
      },
      e: [
        ['Un mélange', 'Le biofioul contient une part d’huile végétale estérifiée mélangée au fioul.', 'C’est du fioul mélangé à une part d’origine végétale.', {}],
        ['La compatibilité', 'Joints, flexibles et brûleur doivent être compatibles : à vérifier auprès du fabricant.', 'L’appareil doit être compatible.', {}],
        ['L’entretien', 'Ce carburant vieillit plus vite : cuve propre et fioul renouvelé.', 'Il se conserve moins longtemps.', {}],
      ],
    },
    {
      id: 'fioul-anti-debordement', t: 'Le limiteur de remplissage', m: 'limiteur remplissage cuve fioul sifflet débordement livraison',
      el: {
        c: ['cuve', 400, 290, { n: 0.9, c: 'fi', s: 1.1 }],
        l: ['tu', [150, 150, 400, 150, 400, 210], { c: 'fi', v: 1 }],
        s: ['onda', 560, 150, { w: 80 }],
      },
      e: [
        ['Pendant la livraison', 'Le fioul arrive sous pression depuis le camion.', 'Le camion remplit la cuve.', {}],
        ['Le signal', 'Un sifflet ou un limiteur signale que la cuve est presque pleine.', 'Un sifflet prévient quand elle est presque pleine.', { $r: [['s', 'Signal']] }],
        ['Éviter le débordement', 'Le livreur arrête : pas de déversement ni de pollution.', 'Le livreur s’arrête à temps.', { l: { v: 0 }, s: { hid: 1 } }],
      ],
    },
    {
      id: 'fioul-odeur-chaufferie', t: 'Odeur de fioul', m: 'odeur fioul fuite raccord flexible imbrûlés suintement',
      el: {
        b: ['brul', 400, 230, { on: 0, s: 1.3 }],
        t: ['tu', [100, 300, 340, 300], { c: 'fi', v: 0 }],
        g: ['goutte', 300, 340, { on: 1 }],
        x: ['boite', 620, 160, { w: 180, h: 40, t: 'Chercher la cause' }],
      },
      e: [
        ['Une fuite', 'Raccord ou flexible qui suinte : tache au sol, odeur permanente.', 'Une petite fuite peut sentir fort.', { $r: [['g', 'Fuite']] }],
        ['Des imbrûlés', 'Après chaque démarrage, odeur : mauvaise pulvérisation ou allumage retardé.', 'Si ça sent au démarrage, le brûleur est mal réglé.', {}],
        ['Agir', 'Resserrer ou remplacer, nettoyer, régler la combustion.', 'Le technicien répare et règle.', { g: { on: 0 }, b: { on: 1 } }],
      ],
    },
  ],
};
