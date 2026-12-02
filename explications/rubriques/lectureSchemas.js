// Rubrique : lire schémas et plans.
export default {
  id: 'lectureSchemas',
  titre: 'Lire un schéma',
  icone: 'network',
  resume: 'Symboles, schéma de principe, couleurs, sens, repères et schémas électriques.',
  fiches: [
    {
      id: 'schema-principe-vs-plan', t: 'Schéma de principe ou plan', m: 'schéma principe plan implantation différence',
      el: {
        a: ['boite', 240, 230, { w: 220, h: 180, t: 'Principe' }],
        b: ['boite', 560, 230, { w: 220, h: 180, t: 'Plan' }],
        f: ['fleche', 360, 230, { dx: 70, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Le schéma de principe', 'Il montre le fonctionnement, sans échelle ni position réelle.', 'Il explique comment ça marche.', { a: { a: 1 } }],
        ['Le plan', 'Il montre où se trouvent les éléments, à l’échelle.', 'Il montre où sont les appareils.', { a: { a: 0 }, b: { a: 1 } }],
        ['Les deux', 'On comprend avec le principe, on intervient avec le plan.', 'On a besoin des deux.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'symboles-hydrauliques', t: 'Les symboles hydrauliques', m: 'symboles hydrauliques pompe vanne clapet filtre schéma',
      el: {
        a: ['pomp', 160, 230, { on: 1 }],
        b: ['van', 300, 230, { n: 1 }],
        c: ['clap', 440, 230, { on: 1 }],
        d: ['v3', 580, 230, { n: 0.5 }],
        e: ['filt', 700, 230, { n: 0.2 }],
      },
      e: [
        ['Une convention', 'Chaque organe a un symbole normalisé.', 'Chaque appareil a son dessin.', {}],
        ['Les reconnaître', 'Pompe : cercle avec triangle ; vanne : deux triangles ; clapet : flèche et barre.', 'Pompe, vanne, clapet ont chacun leur symbole.', {}],
        ['La légende', 'En cas de doute, la légende du schéma fait foi.', 'La légende explique les symboles.', {}],
      ],
    },
    {
      id: 'couleurs-reseaux', t: 'Les couleurs des réseaux', m: 'couleurs réseaux rouge bleu départ retour eau froide gaz',
      el: {
        a: ['tu', [100, 120, 700, 120], { c: 'ch', v: 1 }],
        b: ['tu', [700, 200, 100, 200], { c: 'fr', v: 1 }],
        c: ['tu', [100, 280, 700, 280], { c: 'ef', v: 1 }],
        d: ['tu', [100, 360, 700, 360], { c: 'gz', v: 1 }],
      },
      e: [
        ['Départ et retour', 'Rouge pour le départ chaud, bleu pour le retour.', 'Rouge : l’eau chaude part ; bleu : elle revient.', {}],
        ['Eau et gaz', 'Couleurs dédiées pour eau froide, ECS, gaz.', 'Chaque fluide a sa couleur.', {}],
        ['Sur le terrain', 'Étiquettes et flèches sur les tuyaux reprennent ces repères.', 'Des étiquettes sur les tuyaux reprennent ces couleurs.', {}],
      ],
    },
    {
      id: 'sens-ecoulement-fleches', t: 'Les flèches de sens', m: 'flèche sens écoulement schéma pompe clapet montage',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 1 }],
        p: ['pomp', 300, 230, { on: 1, v: 1 }],
        c: ['clap', 500, 230, { on: 1 }],
        f: ['fleche', 600, 180, { dx: 80, dy: 0, c: '#C0392B', on: 1 }],
      },
      e: [
        ['Indiquer le sens', 'Les flèches montrent le sens de circulation.', 'Les flèches montrent où va l’eau.', {}],
        ['Sur les organes', 'Pompes, clapets, filtres, compteurs ont un sens de montage.', 'Certains appareils se posent dans un sens précis.', {}],
        ['Une erreur fréquente', 'Clapet monté à l’envers : plus de circulation.', 'Monté à l’envers, un clapet bloque tout.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'reperes-schema-terrain', t: 'Des repères partagés', m: 'repères étiquettes schéma terrain numérotation vannes',
      el: {
        x: ['boite', 240, 200, { w: 200, h: 160, t: 'V3 sur le schéma' }],
        v: ['van', 560, 200, { n: 1 }],
        e: ['txt', 560, 280, { t: 'V3', s: 16 }],
      },
      e: [
        ['Numéroter', 'Chaque organe porte un repère unique sur le schéma.', 'Chaque appareil a un numéro.', {}],
        ['Étiqueter', 'Le même repère est posé sur l’organe réel.', 'Le même numéro est collé sur l’appareil.', {}],
        ['Gagner du temps', 'On trouve vite l’organe et on évite les erreurs.', 'On trouve vite le bon appareil.', {}],
      ],
    },
    {
      id: 'schema-electrique-lecture', t: 'Lire un schéma électrique', m: 'schéma électrique puissance commande bornes repères folio',
      el: {
        a: ['fi', [120, 120, 680, 120], { c: 'L', v: 1 }],
        k: ['kont', 300, 230, { on: 1 }],
        m: ['mot', 560, 300, { on: 1, k: 'tri' }],
        c: ['fi', [120, 380, 680, 380], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Puissance et commande', 'Le circuit de puissance alimente les moteurs ; la commande pilote les contacteurs.', 'Une partie alimente, une autre commande.', {}],
        ['Les repères', 'Bornes et fils sont numérotés ; les renvois indiquent d’autres folios.', 'Chaque fil a un numéro.', {}],
        ['Suivre un circuit', 'Partir de l’alimentation et suivre jusqu’à l’organe.', 'On suit le fil depuis l’alimentation.', {}],
      ],
    },
    {
      id: 'contact-no-nf', t: 'Contact NO ou NF', m: 'contact normalement ouvert fermé no nf relais repos',
      el: {
        a: ['rel', 260, 230, { on: 0 }],
        b: ['rel', 540, 230, { on: 1 }],
        la: ['txt', 260, 330, { t: 'NO', s: 14 }],
        lb: ['txt', 540, 330, { t: 'NF', s: 14 }],
      },
      e: [
        ['Au repos', 'Un schéma représente les contacts au repos, hors tension.', 'Le schéma montre l’état au repos.', {}],
        ['NO et NF', 'NO : ouvert au repos ; NF : fermé au repos.', 'Certains contacts sont ouverts au repos, d’autres fermés.', {}],
        ['Les sécurités', 'Les sécurités utilisent des contacts NF : un fil coupé arrête l’installation.', 'Les sécurités coupent si un fil casse.', {}],
      ],
    },
    {
      id: 'isometrie-tuyauterie', t: 'La vue isométrique', m: 'isométrie tuyauterie perspective trois dimensions',
      el: {
        a: ['tu', [200, 330, 400, 230, 600, 330], { c: 'ch', v: 1 }],
        b: ['tu', [400, 230, 400, 90], { c: 'ch', v: 1 }],
        x: ['txt', 640, 120, { t: '3 dimensions', s: 14 }],
      },
      e: [
        ['Trois directions', 'Les axes sont dessinés à 120° pour montrer les trois dimensions.', 'Le dessin montre les tuyaux en relief.', {}],
        ['Usage', 'Préfabrication, montée et descente des réseaux.', 'Il aide à comprendre les montées et descentes.', {}],
        ['Les cotes', 'Longueurs et niveaux sont indiqués sur chaque tronçon.', 'Chaque tronçon porte sa longueur.', {}],
      ],
    },
    {
      id: 'echelle-plan', t: 'L’échelle d’un plan', m: 'échelle plan 1/50 1/100 mesurer cote',
      el: {
        p: ['piece', 360, 230, { w: 400, h: 260, t: '1/50' }],
        r: ['boite', 640, 230, { w: 160, h: 40, t: '1 cm = 50 cm' }],
        f: ['fenetre', 360, 100, { w: 120 }],
      },
      e: [
        ['Le rapport', 'À 1/50, 1 cm sur le plan représente 50 cm réels.', 'Sur le plan, 1 cm vaut 50 cm en vrai.', {}],
        ['Les cotes priment', 'Une cote écrite prime sur la mesure à la règle.', 'Les cotes écrites priment.', {}],
        ['Attention aux impressions', 'Une impression réduite fausse l’échelle.', 'Une copie réduite fausse l’échelle.', {}],
      ],
    },
    {
      id: 'schema-aeraulique-symboles', t: 'Lire un schéma aéraulique', m: 'schéma aéraulique ventilation gaines symboles bouches registres',
      el: {
        c: ['caiss', 160, 230, { on: 1 }],
        g: ['ga', [200, 230, 700, 230], { c: 'so', v: 1 }],
        r: ['reg', 360, 230, { n: 0.6 }],
        b: ['bouche', 560, 320, { on: 1 }],
      },
      e: [
        ['Les gaines', 'Tracées en double trait ou épaisses avec leurs dimensions.', 'Les gaines sont dessinées avec leur taille.', {}],
        ['Les organes', 'Registres, clapets, silencieux, bouches avec leur débit.', 'On repère registres, clapets et bouches.', {}],
        ['Les couleurs', 'Air neuf, soufflé, repris, rejeté distingués par couleur.', 'Chaque type d’air a sa couleur.', {}],
      ],
    },
    {
      id: 'schema-frigorifique-lecture', t: 'Lire un schéma frigorifique', m: 'schéma frigorifique compresseur condenseur détendeur évaporateur lignes',
      el: {
        c: ['comp', 200, 300, { on: 1 }],
        k: ['cond', 200, 120, { on: 1 }],
        d: ['det', 600, 120, { n: 0.5 }],
        e: ['evap', 600, 300, { on: 1, n: 0.5 }],
        l: ['fl', [260, 120, 560, 120], { c: 'hpl', v: 1 }],
        a: ['fl', [560, 300, 260, 300], { c: 'bpg', v: 1 }],
      },
      e: [
        ['Les quatre organes', 'Compresseur, condenseur, détendeur, évaporateur.', 'Quatre éléments principaux.', {}],
        ['Les lignes', 'Refoulement, liquide, aspiration : diamètres différents.', 'Plusieurs tuyaux de tailles différentes.', {}],
        ['Les accessoires', 'Filtre, voyant, vannes, pressostats placés sur le circuit.', 'Des accessoires complètent le circuit.', {}],
      ],
    },
    {
      id: 'plan-recolement', t: 'Le plan de récolement', m: 'plan récolement tel que construit dossier ouvrage exécuté',
      el: {
        a: ['boite', 260, 230, { w: 200, h: 180, t: 'Prévu' }],
        b: ['boite', 540, 230, { w: 200, h: 180, t: 'Réalisé' }],
        p: ['perso', 400, 400, { n: 0.5 }],
      },
      e: [
        ['Ce qui a été fait', 'Le récolement décrit l’installation telle que réalisée.', 'Il montre ce qui a vraiment été fait.', {}],
        ['Différent du projet', 'Le chantier modifie souvent le tracé prévu.', 'Le chantier change souvent le projet.', { b: { a: 1 } }],
        ['Indispensable', 'Base de la maintenance et des futurs travaux.', 'Il sert pour toute intervention future.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'nomenclature-equipements', t: 'La nomenclature', m: 'nomenclature liste équipements références caractéristiques',
      el: {
        x: ['boite', 400, 230, { w: 420, h: 220, t: 'Repère / Désignation / Réf.' }],
        p: ['pomp', 140, 120, { on: 1 }],
        v: ['v3', 660, 120, { n: 0.5 }],
      },
      e: [
        ['La liste', 'Chaque repère avec sa désignation, sa marque, sa référence.', 'Une liste de tous les appareils.', {}],
        ['Les caractéristiques', 'Débit, puissance, diamètre, tension.', 'Avec leurs caractéristiques.', {}],
        ['Commander', 'Elle permet de commander la bonne pièce.', 'Elle sert à commander la bonne pièce.', {}],
      ],
    },
    {
      id: 'synoptique-supervision', t: 'Le synoptique de supervision', m: 'synoptique supervision écran états valeurs schéma animé',
      el: {
        e: ['ecran', 400, 160, { t: 'Synoptique' }],
        c: ['chaud', 220, 330, { on: 1, k: 'gaz', s: 0.5 }],
        p: ['pomp', 400, 330, { on: 1, v: 1 }],
        s: ['sond', 580, 330, { n: 65 }],
      },
      e: [
        ['Un schéma vivant', 'L’écran reprend le schéma de principe avec les valeurs en direct.', 'L’écran montre l’installation en direct.', {}],
        ['Les états', 'Couleurs pour marche, arrêt, défaut.', 'Des couleurs indiquent marche, arrêt ou défaut.', { p: { a: 1 } }],
        ['Agir', 'Cliquer sur un organe donne ses détails et réglages.', 'On clique pour voir les détails.', { p: { a: 0 } }],
      ],
    },
    {
      id: 'coupe-batiment', t: 'Lire une coupe', m: 'coupe bâtiment niveaux hauteurs passages réseaux',
      el: {
        m: ['maison', 400, 230, { w: 420, h: 340, n: 0.4 }],
        a: ['pl', 400, 180, { w: 420, n: 0.1 }],
        b: ['pl', 400, 300, { w: 420, n: 0.1 }],
        t: ['tu', [300, 400, 300, 80], { c: 'ch', v: 1 }],
      },
      e: [
        ['Une tranche', 'La coupe montre le bâtiment comme tranché verticalement.', 'On voit le bâtiment comme coupé en deux.', {}],
        ['Les niveaux', 'Hauteurs des planchers, faux plafonds, passages.', 'On voit les étages et les hauteurs.', {}],
        ['Les réseaux', 'Utile pour les colonnes montantes et les traversées.', 'Utile pour les tuyaux qui montent.', {}],
      ],
    },
    {
      id: 'schema-croquis-terrain', t: 'Faire un croquis clair', m: 'croquis terrain main levée schéma rapide relevé',
      el: {
        x: ['boite', 400, 230, { w: 400, h: 240, t: 'Croquis' }],
        p: ['perso', 680, 300, { n: 0.6 }],
        v: ['van', 300, 200, { n: 1 }],
      },
      e: [
        ['Simple', 'Traits nets, symboles standards, pas de détails inutiles.', 'Un dessin simple et clair.', {}],
        ['Complet', 'Sens, repères, cotes importantes, date.', 'Avec les flèches, numéros et dates.', {}],
        ['Photographié', 'Le photographier et le joindre au rapport.', 'On le photographie pour le rapport.', {}],
      ],
    },
  ],
};
