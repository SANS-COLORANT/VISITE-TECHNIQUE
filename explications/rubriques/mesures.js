// Rubrique : mesures et instruments du technicien.
export default {
  id: 'mesures',
  titre: 'Mesures et instruments',
  icone: 'meter',
  resume: 'Analyseur de combustion, pince, multimètre, thermographie, débit, pression, étalonnage.',
  fiches: [
    {
      id: 'analyseur-combustion', t: 'L’analyse de combustion', m: 'analyseur combustion o2 co2 co température fumées rendement sonde',
      el: {
        c: ['chaud', 200, 250, { on: 1, k: 'gaz' }],
        f: ['fu', [200, 170, 200, 80, 500, 80], { c: 'fu', v: 1 }],
        s: ['tr', [360, 80, 360, 200, 520, 200], { c: '#3B332C', k: 'plein' }],
        a: ['ecran', 600, 220, { w: 180, t: 'O₂ 4,2 %  CO 18 ppm' }],
      },
      e: [
        ['Prélever au bon endroit', 'La sonde est placée au centre du conduit, au point de prélèvement prévu, chaudière stabilisée à pleine charge.', 'On place une sonde dans le conduit de fumée.', {}],
        ['Ce qu’on mesure', 'Oxygène, CO, température des fumées et de l’air ; l’appareil calcule CO₂, excès d’air et rendement.', 'L’appareil mesure les gaz et calcule le rendement.', { a: { t: 'Rdt 96 %  CO₂ 9,4 %' } }],
        ['Interpréter', 'CO élevé : combustion incomplète. O₂ élevé : trop d’air. Fumées très chaudes : échangeur encrassé.', 'Les valeurs disent si la chaudière brûle bien.', { a: { t: 'CO 180 ppm : à régler' } }],
      ],
    },
    {
      id: 'pince-amperemetrique', t: 'La pince ampèremétrique', m: 'pince ampèremétrique courant un conducteur champ magnétique mesure sans couper',
      el: {
        p: ['pince', 400, 180, { t: '4,2 A' }],
        f: ['fi', [80, 230, 720, 230], { c: 'L', v: 1 }],
        m: ['mot', 680, 320, { on: 1, k: 'mono' }],
        f2: ['fi', [80, 270, 720, 270], { c: 'N', v: 1, hid: 1 }],
      },
      e: [
        ['Mesurer sans couper', 'La pince mesure le champ magnétique créé par le courant qui traverse le conducteur : aucun besoin d’ouvrir le circuit.', 'La pince mesure le courant sans débrancher.', {}],
        ['Un seul conducteur', 'Pincer la phase seule. Si on pince phase et neutre ensemble, les champs s’annulent : la pince affiche zéro.', 'On ne pince qu’un seul fil, sinon elle affiche zéro.', { f2: { hid: 0 }, p: { t: '0,0 A' } }],
        ['Usage', 'Comparer à l’intensité nominale du moteur, vérifier l’équilibre des phases, rechercher un courant de fuite en pinçant tous les conducteurs.', 'Elle sert à vérifier qu’un moteur ne force pas.', { f2: { hid: 1 }, p: { t: '4,2 A' } }],
      ],
    },
    {
      id: 'multimetre', t: 'Le multimètre', m: 'multimètre tension continuité résistance calibre sécurité cat',
      el: {
        m: ['multi', 400, 230, { t: '231 V' }],
        a: ['fi', [380, 270, 380, 340, 200, 340], { c: 'cmd' }],
        b: ['fi', [420, 270, 420, 340, 600, 340], { c: 'dcm' }],
        p: ['prise', 400, 120, {}],
      },
      e: [
        ['Mesurer une tension', 'Sélecteur sur V alternatif, pointes en parallèle sur le circuit sous tension : on lit la tension entre les deux points.', 'Il mesure la tension entre deux points.', {}],
        ['Continuité et résistance', 'Circuit hors tension uniquement : on vérifie qu’un fil n’est pas coupé ou on mesure une résistance de sonde.', 'Hors tension, il vérifie qu’un fil n’est pas coupé.', { m: { t: '1,2 Ω' } }],
        ['La sécurité', 'Appareil de catégorie adaptée (CAT III ou IV), cordons en bon état, jamais en position ohmmètre sur un circuit sous tension.', 'Il faut un appareil adapté et en bon état.', {}],
      ],
    },
    {
      id: 'thermographie', t: 'La caméra thermique', m: 'thermographie caméra infrarouge émissivité pont thermique tableau',
      el: {
        e: ['ecran', 400, 120, { w: 200, t: 'Infrarouge' }],
        ma: ['mur', 400, 300, { w: 360, h: 180, k: 'brique', n: 0.3 }],
        d: ['disj', 680, 300, { n: 1, t: '20 A', a: 1 }],
      },
      e: [
        ['Voir la chaleur', 'La caméra mesure le rayonnement infrarouge émis par les surfaces et le traduit en image de températures.', 'La caméra montre les zones chaudes et froides.', {}],
        ['Bâtiment et réseaux', 'Ponts thermiques, défauts d’isolation, fuites sur plancher chauffant, émetteurs mal irrigués apparaissent nettement.', 'Elle montre les défauts d’isolation et les fuites.', { ma: { n: 0.8 } }],
        ['Électricité', 'Un serrage défectueux chauffe : la thermographie des tableaux en charge le détecte avant l’incident.', 'Elle repère aussi les connexions électriques qui chauffent.', { $r: [['d', 'Point chaud']] }],
      ],
    },
    {
      id: 'emissivite', t: 'L’émissivité des surfaces', m: 'émissivité thermomètre infrarouge surface brillante cuivre erreur',
      el: {
        t1: ['tu', [100, 170, 700, 170], { c: 'ch', w: 24 }],
        m: ['ecran', 400, 320, { w: 180, t: '28 °C ?' }],
        r: ['fleche', 400, 290, { dx: 0, dy: -100, c: '#E0452F', on: 1 }],
        th: ['thermo', 640, 320, { n: 65 }],
      },
      e: [
        ['Une surface brillante trompe', 'Un tube cuivre poli émet peu d’infrarouge et reflète son environnement : le thermomètre infrarouge lit une valeur trop basse.', 'Sur une surface brillante, le thermomètre infrarouge se trompe.', {}],
        ['Corriger', 'Régler l’émissivité ou poser un ruban adhésif mat d’émissivité connue sur la surface.', 'On colle un ruban mat pour mesurer juste.', { m: { t: '64 °C' } }],
        ['Comparer', 'Contrôler avec une sonde de contact sur le même point.', 'On vérifie avec un thermomètre de contact.', {}],
      ],
    },
    {
      id: 'mesure-debit-ultrasons', t: 'Le débitmètre à ultrasons', m: 'débitmètre ultrasons non intrusif temps transit tube',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'ch', v: 1, w: 22 }],
        a: ['boite', 300, 180, { w: 60, h: 30, t: 'A' }],
        b: ['boite', 500, 280, { w: 60, h: 30, t: 'B' }],
        o: ['onda', 400, 230, { on: 1, w: 160, c: '#7E57C2' }],
        e: ['ecran', 400, 380, { t: '1,85 m³/h' }],
      },
      e: [
        ['Mesurer sans couper le tube', 'Deux capteurs fixés à l’extérieur du tube envoient des ultrasons à travers l’eau.', 'Deux capteurs posés sur le tuyau mesurent le débit sans le couper.', {}],
        ['Le temps de transit', 'L’onde va plus vite dans le sens de l’écoulement : l’écart de temps donne la vitesse de l’eau.', 'Le son va plus vite dans le sens du courant : l’appareil en déduit la vitesse.', {}],
        ['Les conditions', 'Saisir diamètre, épaisseur et matériau exacts, placer sur une longueur droite, gel de contact.', 'Il faut bien renseigner le tuyau et le placer sur une partie droite.', {}],
      ],
    },
    {
      id: 'mesure-pression-differentielle', t: 'Le manomètre différentiel', m: 'manomètre différentiel prises pression perte charge filtre pompe',
      el: {
        f: ['filt', 400, 230, { n: 0.5, s: 1.4 }],
        t: ['tu', [80, 230, 360, 230], { c: 'ch', v: 1 }],
        t2: ['tu', [440, 230, 720, 230], { c: 'ch', v: 1 }],
        m: ['mano', 400, 90, { n: 0.25, mx: 1, k: 'bar' }],
        a: ['tr', [300, 230, 300, 90, 370, 90], {}],
        b: ['tr', [500, 230, 500, 90, 430, 90], {}],
      },
      e: [
        ['Deux prises', 'Le manomètre différentiel est raccordé en amont et en aval d’un appareil et affiche l’écart de pression.', 'L’appareil compare la pression avant et après.', {}],
        ['Ce qu’il révèle', 'Perte de charge d’un filtre, d’un échangeur ou d’une vanne ; hauteur fournie par une pompe.', 'Il montre si un filtre est bouché ou si une pompe pousse bien.', {}],
        ['Interpréter', 'Comparer à la valeur propre ou à la courbe du fabricant : une hausse signale un encrassement.', 'Si l’écart augmente, l’appareil s’encrasse.', { f: { n: 0.9 }, m: { n: 0.7 } }],
      ],
    },
    {
      id: 'sonde-pt100', t: 'Les sondes de température', m: 'sonde pt100 pt1000 ntc thermocouple résistance doigt de gant',
      el: {
        s: ['sond', 300, 200, { n: 55 }],
        m: ['multi', 560, 200, { t: '1 213 Ω' }],
        t: ['tu', [80, 260, 720, 260], { c: 'ch', v: 1 }],
        f: ['fi', [300, 180, 300, 120, 520, 120, 520, 170], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Une résistance qui varie', 'Les sondes Pt1000 ou NTC changent de résistance avec la température ; le régulateur convertit cette résistance.', 'La sonde change de valeur électrique avec la température.', {}],
        ['Contrôler une sonde', 'Débrancher, mesurer la résistance et comparer au tableau du fabricant pour la température réelle.', 'On mesure sa valeur et on la compare à un tableau.', {}],
        ['Le montage', 'Doigt de gant avec pâte conductrice, sonde d’applique isolée : une sonde mal posée mesure faux.', 'Une sonde mal posée mesure mal.', {}],
      ],
    },
    {
      id: 'mesure-tirage-co-ambiant', t: 'Mesurer le CO ambiant', m: 'co ambiant détecteur ppm chaufferie intervention sécurité',
      el: {
        c: ['chaud', 220, 260, { on: 1, k: 'gaz' }],
        d: ['detect', 520, 180, { on: 1, k: 'CO' }],
        e: ['ecran', 520, 320, { t: '3 ppm' }],
        g: ['gaz', 300, 140, { on: 0, n: 0.6, c: '#9E9E9E', t: 'CO' }],
      },
      e: [
        ['Avant d’entrer', 'Mesurer le CO ambiant en entrant dans un local de chauffe ou un logement avec appareil à combustion.', 'On mesure le CO en entrant dans le local.', {}],
        ['Les seuils', 'Quelques ppm : normal. Au-delà de quelques dizaines de ppm : situation anormale à traiter, aérer et chercher la source.', 'Une valeur élevée impose d’aérer et de chercher la cause.', { g: { on: 1 }, e: { t: '65 ppm' }, d: { a: 1 } }],
        ['Mettre en sécurité', 'Arrêter l’appareil, évacuer si nécessaire, ne pas remettre en service sans avoir trouvé la cause.', 'On arrête l’appareil et on ne le remet en route qu’après réparation.', { c: { on: 0 } }],
      ],
    },
    {
      id: 'etancheite-gaz-mesure', t: 'Contrôler l’étanchéité gaz', m: 'étanchéité gaz manomètre test pression chute détecteur',
      el: {
        t: ['tu', [80, 230, 720, 230], { c: 'gz' }],
        r: ['robgaz', 160, 230, { n: 0 }],
        m: ['mano', 400, 110, { n: 50, k: 'mbar', mx: 100 }],
        h: ['horl', 640, 120, { on: 1 }],
      },
      e: [
        ['Mettre en pression', 'Installation isolée, on la met sous une pression d’épreuve et on stabilise.', 'On met le tuyau de gaz sous pression.', {}],
        ['Observer', 'La pression ne doit pas chuter pendant la durée d’essai.', 'La pression ne doit pas baisser.', {}],
        ['En cas de chute', 'Rechercher la fuite au produit moussant ou au détecteur, réparer, refaire l’essai.', 'Si elle baisse, on cherche la fuite.', { m: { n: 38, a: 1 } }],
      ],
    },
    {
      id: 'enregistreur', t: 'L’enregistreur de données', m: 'enregistreur data logger température courbe campagne mesure',
      el: {
        e: ['ecran', 200, 220, { t: 'Enregistreur' }],
        s: ['sond', 200, 330, { n: 21 }],
        g: ['graph', 520, 220, { w: 360, h: 200, pts: [0.4, 0.42, 0.6, 0.65, 0.62, 0.45, 0.4, 0.58], n: 0 }],
      },
      e: [
        ['Mesurer dans la durée', 'Un enregistreur relève températures, humidité ou courant toutes les quelques minutes pendant des jours.', 'Un petit appareil mesure en continu pendant plusieurs jours.', {}],
        ['Voir ce qu’une visite ne montre pas', 'Relances, réduits, cycles courts, surchauffes nocturnes apparaissent sur la courbe.', 'On voit ce qui se passe quand personne n’est là.', { g: { n: 1 } }],
        ['Exploiter', 'Synchroniser l’horloge, noter l’emplacement exact, comparer avec la programmation.', 'On compare les mesures avec les réglages.', {}],
      ],
    },
    {
      id: 'controle-terre-mesure', t: 'Mesurer une résistance de terre', m: 'mesure terre telluromètre piquets boucle',
      el: {
        sl: ['sol', 400, 340, { w: 800, h: 220 }],
        t: ['terre', 200, 300, {}],
        p1: ['terre', 450, 300, {}],
        p2: ['terre', 650, 300, {}],
        m: ['multi', 400, 120, { t: '35 Ω' }],
        f: ['fi', [200, 280, 200, 150, 650, 150, 650, 280], { c: 'cmd', v: 1 }],
      },
      e: [
        ['Le telluromètre', 'Un courant est injecté entre la prise de terre et un piquet auxiliaire ; un second piquet mesure la tension.', 'Un appareil injecte un petit courant dans le sol.', {}],
        ['Le calcul', 'Résistance = tension / courant. Déplacer le piquet de mesure pour vérifier la stabilité.', 'Il calcule la résistance de la terre.', {}],
        ['La valeur', 'Comparer à la valeur compatible avec les différentiels installés.', 'On vérifie que la valeur est assez faible.', {}],
      ],
    },
    {
      id: 'anemometre', t: 'L’anémomètre', m: 'anémomètre vitesse air hélice fil chaud gaine débit',
      el: {
        g: ['ga', [80, 230, 720, 230], { c: 'so', v: 1, w: 80 }],
        a: ['vent', 400, 230, { on: 1, k: 'axial', s: 0.6 }],
        e: ['ecran', 400, 370, { t: '3,2 m/s' }],
      },
      e: [
        ['Mesurer la vitesse de l’air', 'Hélice ou fil chaud mesurent la vitesse de l’air dans une gaine ou à une bouche.', 'L’appareil mesure la vitesse de l’air.', {}],
        ['Plusieurs points', 'La vitesse varie dans la section : moyenner plusieurs points selon une grille.', 'On mesure à plusieurs endroits et on fait la moyenne.', {}],
        ['Le débit', 'Débit = vitesse moyenne × section. 3,2 m/s dans une gaine de 0,1 m² donnent 1 150 m³/h.', 'Avec la vitesse et la taille de la gaine, on obtient le débit.', { e: { t: '1 150 m³/h' } }],
      ],
    },
    {
      id: 'incertitude-etalonnage', t: 'Précision et étalonnage', m: 'incertitude étalonnage précision appareil mesure vérification',
      el: {
        c: ['cadran', 260, 220, { n: 0.5, t: '50,3 °C' }],
        r: ['cadran', 540, 220, { n: 0.5, t: 'Réf. 50,0 °C' }],
        x: ['boite', 400, 380, { w: 260, h: 40, t: 'Écart 0,3 K' }],
      },
      e: [
        ['Toute mesure a une incertitude', 'Un thermomètre annoncé à ± 0,5 K peut afficher 50,3 pour 50,0 réels.', 'Aucun appareil n’est parfait : il y a toujours un petit écart.', {}],
        ['L’étalonnage', 'Comparer périodiquement l’appareil à une référence et corriger ou remplacer s’il dérive.', 'On vérifie régulièrement l’appareil avec une référence.', {}],
        ['En pratique', 'Pour un écart de température faible (départ-retour), les sondes doivent être appairées : une petite erreur fausse beaucoup le résultat.', 'Pour comparer deux températures proches, il faut des sondes très précises.', {}],
      ],
    },
    {
      id: 'hygrometre', t: 'Mesurer l’humidité', m: 'hygromètre humidité relative point rosée moisissure confort',
      el: {
        pi: ['piece', 400, 240, { w: 520, h: 280, t: 'Chambre' }],
        e: ['ecran', 300, 200, { t: 'HR 72 %' }],
        f: ['fenetre', 560, 200, { n: 0 }],
        g: ['goutte', 560, 260, { on: 1, n: 2, h: 30 }],
      },
      e: [
        ['L’humidité relative', 'Pourcentage de vapeur d’eau par rapport au maximum que l’air peut contenir à cette température.', 'L’hygromètre dit si l’air est sec ou humide.', {}],
        ['Les repères', 'Confort entre 40 et 60 %. Au-delà de 70 % durablement : risque de moisissures.', 'Au-delà de 70 %, des moisissures peuvent apparaître.', {}],
        ['Chercher la cause', 'Ventilation insuffisante, séchage de linge, infiltration : l’enregistrement aide à trouver.', 'On cherche d’où vient l’humidité.', { g: { on: 0 }, e: { t: 'HR 52 %' } }],
      ],
    },
    {
      id: 'controleur-isolement-vat', t: 'Le vérificateur d’absence de tension', m: 'vat vérificateur absence tension test source sécurité',
      el: {
        v: ['multi', 400, 220, { t: 'VAT' }],
        p: ['prise', 200, 220, {}],
        l: ['lamp', 600, 220, { on: 0 }],
        b: ['boite', 400, 360, { w: 260, h: 40, t: 'Tester avant et après' }],
      },
      e: [
        ['Un outil dédié', 'Le VAT est conçu pour vérifier l’absence de tension : pas de calibre à choisir, indication claire.', 'Le VAT sert uniquement à vérifier qu’il n’y a plus de courant.', {}],
        ['Le tester', 'Vérifier son fonctionnement sur une source connue avant et après la vérification.', 'On le teste avant et après sur une prise qui fonctionne.', {}],
        ['Tous les conducteurs', 'Contrôler entre tous les conducteurs actifs et entre chacun et la terre.', 'On vérifie entre tous les fils.', {}],
      ],
    },
  ],
};
