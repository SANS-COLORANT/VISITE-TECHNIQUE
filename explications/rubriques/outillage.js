// Rubrique : outillage et assemblages du technicien.
export default {
  id: 'outillage',
  titre: 'Outillage et assemblages',
  icone: 'tools',
  resume: 'Sertissage, brasure, filetage, cintrage, épreuve, pompe de désembouage, caméra.',
  fiches: [
    {
      id: 'sertissage', t: 'Le sertissage', m: 'sertissage raccord sertir pince mâchoire cuivre multicouche',
      el: {
        a: ['tu', [100, 230, 380, 230], { c: 'ch', w: 14 }],
        b: ['tu', [420, 230, 700, 230], { c: 'ch', w: 14 }],
        r: ['boite', 400, 230, { w: 80, h: 40, t: 'Raccord' }],
        m: ['fleche', 400, 120, { dx: 0, dy: 70, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Préparer', 'Tube coupé d’équerre, ébavuré, inséré jusqu’à la butée repérée.', 'Le tube est coupé net et bien enfoncé.', {}],
        ['Sertir', 'La pince écrase le raccord avec la bonne mâchoire : joint comprimé, tube serré.', 'Une pince écrase le raccord sur le tube.', { r: { a: 1 } }],
        ['Contrôler', 'Marquage de sertissage visible ; certains raccords fuient volontairement s’ils ne sont pas sertis.', 'On vérifie que le raccord est bien serti.', { r: { a: 0 } }],
      ],
    },
    {
      id: 'brasure-cuivre', t: 'Braser le cuivre', m: 'brasure tendre forte cuivre décapant chalumeau capillarité',
      el: {
        a: ['tu', [100, 230, 400, 230], { c: 'ch', w: 14 }],
        b: ['tu', [380, 230, 700, 230], { c: 'ch', w: 18 }],
        f: ['flam', 390, 300, { on: 1, n: 0.5 }],
        g: ['goutte', 390, 200, { on: 1 }],
      },
      e: [
        ['Préparer', 'Tubes propres, décapés, emboîtés.', 'Les tubes sont nettoyés et emboîtés.', {}],
        ['Chauffer et apporter le métal', 'On chauffe l’assemblage ; le métal d’apport fond et pénètre par capillarité.', 'On chauffe et le métal d’apport se glisse dans le joint.', {}],
        ['Tendre ou forte', 'Brasure forte pour le froid et les fortes pressions, tendre pour l’eau sanitaire courante.', 'Il y a deux sortes de brasure selon l’usage.', { f: { on: 0 } }],
      ],
    },
    {
      id: 'etancheite-filetage', t: 'Étancher un filetage', m: 'filetage étanchéité filasse téflon pâte résine conique',
      el: {
        a: ['tu', [100, 230, 400, 230], { c: 'ch', w: 16 }],
        r: ['boite', 450, 230, { w: 100, h: 50, t: 'Raccord' }],
        x: ['boite', 250, 340, { w: 200, h: 40, t: 'Filasse + pâte' }],
      },
      e: [
        ['Le filetage seul ne suffit pas', 'Un filetage conique a besoin d’un produit d’étanchéité dans ses filets.', 'Les filets doivent être étanchés avec un produit.', {}],
        ['Les produits', 'Filasse et pâte, ruban PTFE, fil d’étanchéité ou résine selon le fluide.', 'Plusieurs produits existent selon l’usage.', {}],
        ['Ne pas forcer', 'Trop serrer fend le raccord ; serrer progressivement.', 'Trop serrer peut fendre le raccord.', { r: { a: 1 } }],
      ],
    },
    {
      id: 'raccord-joint-plat', t: 'Le raccord à joint plat', m: 'raccord union joint plat fibre démontable',
      el: {
        a: ['tu', [100, 230, 370, 230], { c: 'ch', w: 16 }],
        b: ['tu', [430, 230, 700, 230], { c: 'ch', w: 16 }],
        j: ['boite', 400, 230, { w: 14, h: 50 }],
        e: ['boite', 400, 120, { w: 120, h: 40, t: 'Écrou' }],
      },
      e: [
        ['Démontable', 'Un écrou serre deux faces planes avec un joint entre elles.', 'Ce raccord se démonte facilement.', {}],
        ['Le joint', 'Joint fibre ou caoutchouc selon la température.', 'Un joint fait l’étanchéité.', { $r: [['j', 'Joint']] }],
        ['Toujours neuf', 'Un joint plat se remplace à chaque démontage.', 'On remet un joint neuf à chaque démontage.', {}],
      ],
    },
    {
      id: 'cintrage', t: 'Cintrer un tube', m: 'cintrage tube cuivre cintreuse rayon écrasement',
      el: {
        t: ['tu', [120, 330, 400, 330, 400, 120], { c: 'ch', w: 14 }],
        r: ['roue', 400, 330, { on: 0 }],
        x: ['txt', 600, 230, { t: 'Rayon mini', s: 14 }],
      },
      e: [
        ['Moins de raccords', 'Un tube cintré évite des coudes : moins de pertes de charge et de risques de fuite.', 'Un tube courbé évite des raccords.', {}],
        ['La cintreuse', 'Un galet à la bonne taille guide le tube sans l’écraser.', 'Un outil plie le tube sans l’écraser.', { r: { on: 1 } }],
        ['Le rayon', 'Respecter le rayon minimal, sinon le tube s’ovalise ou se plisse.', 'Un pli trop serré écrase le tube.', {}],
      ],
    },
    {
      id: 'pompe-epreuve', t: 'L’épreuve hydraulique', m: 'pompe épreuve pression essai étanchéité réseau neuf',
      el: {
        p: ['pomp', 160, 300, { on: 0 }],
        t: ['tu', [200, 300, 700, 300], { c: 'ch', v: 0 }],
        m: ['mano', 400, 160, { n: 6, mx: 10, t: 'bar' }],
        h: ['horl', 620, 160, { on: 1 }],
      },
      e: [
        ['Mettre en pression', 'Avant mise en service, le réseau est éprouvé à une pression supérieure à celle de service.', 'On met le réseau sous forte pression pour le tester.', {}],
        ['Tenir', 'La pression doit rester stable pendant la durée d’essai.', 'La pression doit rester stable.', {}],
        ['Consigner', 'Résultat noté au procès-verbal avant de fermer les doublages.', 'Le résultat est noté avant de refermer les murs.', {}],
      ],
    },
    {
      id: 'pompe-desembouage-materiel', t: 'La station de désembouage', m: 'pompe désembouage station filtre inversion flux produit',
      el: {
        p: ['pomp', 200, 300, { on: 1, v: 1, s: 1.3 }],
        f: ['filt', 360, 300, { n: 0.6 }],
        t: ['tu', [420, 300, 700, 300, 700, 150, 120, 150, 120, 300], { c: 'bo', v: 1 }],
        r: ['rad', 400, 220, { n: 0.6 }],
      },
      e: [
        ['Un fort débit', 'La station fait circuler l’eau à fort débit, avec un produit de désembouage.', 'Une pompe puissante fait circuler l’eau avec un produit.', {}],
        ['Inverser le sens', 'L’inversion régulière du sens décroche les dépôts.', 'On change de sens pour décrocher les boues.', { p: { v: -1 }, t: { v: -1 } }],
        ['Filtrer', 'Les boues sont piégées par le filtre de la station.', 'Les boues sont récupérées dans un filtre.', { f: { n: 0.9 }, r: { n: 1 } }],
      ],
    },
    {
      id: 'camera-endoscope', t: 'La caméra d’inspection', m: 'caméra endoscope inspection conduit canalisation',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'va', w: 30 }],
        c: ['ecran', 400, 100, { t: 'Image' }],
        f: ['fi', [400, 140, 400, 230, 560, 230], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Voir sans démonter', 'Une caméra au bout d’un jonc entre dans conduits et canalisations.', 'Une petite caméra entre dans les tuyaux.', {}],
        ['Localiser', 'Le jonc est gradué : on repère la distance du défaut.', 'On sait à quelle distance se trouve le problème.', {}],
        ['Prouver', 'Photos et vidéos documentent l’état avant et après intervention.', 'On garde des images avant et après.', {}],
      ],
    },
    {
      id: 'detecteur-fuite-frigorigene', t: 'Le détecteur de fuite frigorigène', m: 'détecteur fuite frigorigène électronique sensibilité',
      el: {
        u: ['ue', 280, 230, { on: 1, n: 1 }],
        d: ['detect', 500, 230, { on: 1, k: 'gaz' }],
        f: ['fl', [340, 230, 700, 230], { c: 'bpg', v: 1 }],
      },
      e: [
        ['Renifler', 'Le capteur détecte des traces infimes de frigorigène.', 'Un appareil sent le gaz de la clim.', {}],
        ['Méthode', 'Déplacer lentement la sonde sous les raccords (le frigorigène est plus lourd que l’air).', 'On passe lentement sous les raccords.', { d: { a: 1 } }],
        ['Confirmer', 'Confirmer au produit moussant ou par mise sous azote.', 'On confirme avec une autre méthode.', { d: { a: 0 } }],
      ],
    },
    {
      id: 'manifold', t: 'Le manifold', m: 'manifold manomètres frigoriste flexibles haute basse pression',
      el: {
        a: ['mano', 300, 160, { n: 8, mx: 20, t: 'BP' }],
        b: ['mano', 500, 160, { n: 25, mx: 50, t: 'HP' }],
        f1: ['fl', [300, 200, 300, 360], { c: 'bpg', v: 1 }],
        f2: ['fl', [500, 200, 500, 360], { c: 'hpl', v: 1 }],
      },
      e: [
        ['Deux manomètres', 'Basse et haute pression avec échelles de température par fluide.', 'Deux cadrans mesurent les pressions du circuit.', {}],
        ['Usages', 'Diagnostic, tirage au vide, charge.', 'Il sert à diagnostiquer et charger.', {}],
        ['Version électronique', 'Calcule surchauffe et sous-refroidissement avec des sondes de température.', 'Les modèles électroniques calculent tout seuls.', {}],
      ],
    },
    {
      id: 'pompe-a-vide', t: 'La pompe à vide', m: 'pompe vide tirage vide vacuomètre humidité frigorifique',
      el: {
        p: ['pomp', 220, 260, { on: 1, v: 1 }],
        f: ['fl', [260, 260, 600, 260], { c: 'bpg', v: -1 }],
        m: ['mano', 400, 140, { n: 0.1, mx: 1, t: 'mbar abs' }],
        u: ['ue', 640, 260, { on: 0, n: 0 }],
      },
      e: [
        ['Retirer air et humidité', 'Avant la mise en service, on évacue l’air et l’humidité du circuit.', 'On retire l’air et l’humidité du circuit.', {}],
        ['Descendre bas', 'Un vacuomètre électronique vérifie un vide très poussé.', 'On mesure un vide très poussé.', {}],
        ['Tenue du vide', 'Pompe isolée, le vide doit tenir : sinon fuite ou humidité.', 'Le vide doit tenir, sinon il y a une fuite.', { p: { on: 0 }, f: { v: 0 } }],
      ],
    },
    {
      id: 'cle-dynamometrique', t: 'La clé dynamométrique', m: 'clé dynamométrique couple serrage dudgeon frigorifique',
      el: {
        a: ['boite', 300, 230, { w: 260, h: 30, t: 'Clé' }],
        b: ['boite', 480, 230, { w: 60, h: 60, t: 'Écrou' }],
        c: ['cadran', 600, 120, { n: 0.5, t: '55 N·m' }],
      },
      e: [
        ['Le bon couple', 'Elle déclenche quand le couple réglé est atteint.', 'Elle indique quand le serrage est juste.', {}],
        ['Pourquoi', 'Un écrou évasé trop serré se fend, pas assez serré il fuit.', 'Trop serré, ça casse ; pas assez, ça fuit.', { b: { a: 1 } }],
        ['Usages', 'Raccords frigorifiques, brides, bornes électriques.', 'On l’utilise sur les raccords sensibles.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'evasement-dudgeon', t: 'Évaser un tube', m: 'évasement dudgeon tube cuivre frigorifique écrou flare',
      el: {
        t: ['tu', [100, 230, 400, 230], { c: 'ch', w: 14 }],
        x: ['boite', 420, 230, { w: 40, h: 50 }],
        e: ['boite', 560, 230, { w: 100, h: 60, t: 'Écrou' }],
      },
      e: [
        ['Préparer', 'Coupe nette, ébavurage vers l’extérieur, écrou enfilé avant !', 'On coupe net et on enfile l’écrou d’abord.', {}],
        ['Évaser', 'L’outil forme un cône régulier qui viendra en appui sur le raccord.', 'L’outil élargit le bout du tube en cône.', { x: { a: 1 } }],
        ['Contrôler', 'Cône lisse, sans fissure ; une goutte d’huile frigorifique avant serrage.', 'Le cône doit être lisse.', { x: { a: 0 } }],
      ],
    },
    {
      id: 'coupe-tube', t: 'Couper un tube proprement', m: 'coupe-tube ébavureur cuivre coupe nette',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', w: 14 }],
        r: ['roue', 400, 230, { on: 1 }],
        x: ['txt', 400, 330, { t: 'Puis ébavurer', s: 14 }],
      },
      e: [
        ['Le coupe-tube', 'Une molette fait le tour du tube en serrant progressivement.', 'Un outil fait le tour du tube pour le couper.', {}],
        ['Une coupe d’équerre', 'Indispensable pour sertir ou évaser correctement.', 'La coupe doit être bien droite.', {}],
        ['Ébavurer', 'Retirer la bavure intérieure qui freine l’eau et blesse les joints.', 'On retire la petite bavure.', { r: { on: 0 } }],
      ],
    },
    {
      id: 'multicouche-raccord', t: 'Le tube multicouche', m: 'multicouche aluminium per raccord calibrage',
      el: {
        m: ['mur', 400, 230, { w: 300, h: 80, k: 'bois,beton,bois' }],
        x: ['txt', 400, 120, { t: 'Plastique / alu / plastique', s: 13 }],
        r: ['boite', 400, 340, { w: 160, h: 40, t: 'Calibrer' }],
      },
      e: [
        ['Trois couches', 'Une âme d’aluminium entre deux couches de polyéthylène : se cintre et garde sa forme.', 'Un tube en plastique avec de l’aluminium dedans.', {}],
        ['Calibrer et ébavurer', 'L’outil remet le tube rond et chanfreine l’intérieur pour protéger les joints.', 'On arrondit le bout avant de raccorder.', { r: { a: 1 } }],
        ['Raccords', 'Sertis ou à visser selon le système, toujours de la même marque.', 'On utilise les raccords du même fabricant.', { r: { a: 0 } }],
      ],
    },
    {
      id: 'soudure-acier', t: 'Souder l’acier', m: 'soudure acier arc chalumeau chanfrein préparation pénétration',
      el: {
        a: ['tu', [100, 230, 390, 230], { c: 'ch', w: 24 }],
        b: ['tu', [410, 230, 700, 230], { c: 'ch', w: 24 }],
        e: ['eclair', 400, 180, {}],
        x: ['txt', 400, 330, { t: 'Chanfrein', s: 13 }],
      },
      e: [
        ['Préparer', 'Chanfreiner les bords, aligner, pointer.', 'Les bords sont préparés et alignés.', {}],
        ['Souder', 'L’arc ou la flamme fond les bords et le métal d’apport.', 'On fait fondre le métal pour les assembler.', {}],
        ['Sécurité', 'Permis de feu, protection des yeux, extincteur à proximité.', 'On protège ses yeux et on prévoit un extincteur.', {}],
      ],
    },
  ],
};
