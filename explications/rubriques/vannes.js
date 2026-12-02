// Rubrique : vannes et robinetterie de régulation.
export default {
  id: 'vannes',
  titre: 'Vannes V2V, V3V et robinetterie',
  icone: 'control',
  resume: 'Pourquoi et comment choisir, monter et régler les vannes de régulation.',
  fiches: [
    {
      id: 'v2v-principe', t: 'La vanne deux voies (V2V)', m: 'v2v deux voies vanne régulation débit variable étrangler',
      el: {
        e: ['tu', [80, 230, 365, 230], { c: 'ch', v: 1.4 }],
        s: ['tu', [435, 230, 720, 230], { c: 'ch', v: 1.4 }],
        v: ['v2', 400, 230, { n: 1, s: 1.8 }],
        sv: ['boite', 400, 130, { w: 110, h: 40, t: 'Servomoteur' }],
      },
      e: [
        ['Une seule entrée, une seule sortie', 'La V2V laisse passer plus ou moins d’eau en étranglant le passage : elle fait varier le débit dans le circuit.', 'Cette vanne ouvre ou ferme le passage de l’eau, comme un robinet automatique.', { $r: [['v', 'Ouverte 100 %']] }],
        ['Moins de besoin, moins de débit', 'Le servomoteur referme la vanne quand la température approche de la consigne : le débit chute dans le circuit.', 'Quand il fait assez chaud, elle se ferme en partie.', { v: { n: 0.35 }, e: { v: 0.5 }, s: { v: 0.5 } }],
        ['Conséquence sur le réseau', 'Le réseau devient à débit variable : il faut une pompe à vitesse variable ou une soupape différentielle pour éviter la montée en pression et les bruits.', 'Le reste de l’installation doit s’adapter à ce débit qui varie.', { v: { n: 0.1 }, e: { v: 0.15 }, s: { v: 0.15 } }],
      ],
    },
    {
      id: 'v3v-melange', t: 'La V3V en mélange', m: 'v3v trois voies mélange départ retour température voie a ab b',
      el: {
        ch: ['tu', [80, 160, 365, 160], { c: 'ch', v: 1 }],
        ab: ['tu', [435, 160, 720, 160], { c: 'ti', v: 1.4 }],
        rt: ['tu', [720, 320, 400, 320, 400, 195], { c: 'fr', v: 0.6 }],
        rg: ['tu', [400, 320, 80, 320], { c: 'fr', v: 1 }],
        v: ['v3', 400, 160, { n: 0.6, s: 1.6 }],
        th: ['sond', 600, 120, { n: 45 }],
      },
      e: [
        ['Deux eaux qui se mélangent', 'Voie A : eau chaude de la chaudière. Voie B : eau froide du retour. Voie AB : départ vers les émetteurs. La vanne dose la part de chacune.', 'La vanne mélange de l’eau chaude et de l’eau plus froide.', { $r: [['ch', 'Voie A chaude'], ['rt', 'Voie B retour']] }],
        ['Plus froid dehors', 'La régulation ouvre la voie A : le départ se réchauffe. Le débit total vers les émetteurs reste constant.', 'Quand il fait froid, elle prend plus d’eau chaude.', { v: { n: 0.9 }, th: { n: 60 }, ab: { c: 'ch' }, rt: { v: 0.2 } }],
        ['Mi-saison', 'La voie B s’ouvre : on recycle plus de retour, le départ est plus tiède. C’est l’usage classique d’un circuit chauffage régulé sur loi d’eau.', 'Quand il fait doux, elle prend surtout l’eau du retour.', { v: { n: 0.25 }, th: { n: 35 }, ab: { c: 'ti' }, rt: { v: 1.2 } }],
      ],
    },
    {
      id: 'v3v-repartition', t: 'La V3V en répartition (dérivation)', m: 'v3v répartition dérivation by-pass débit constant production',
      el: {
        e: ['tu', [80, 230, 365, 230], { c: 'ch', v: 1.4 }],
        u: ['tu', [435, 230, 600, 230, 600, 120, 720, 120], { c: 'ch', v: 1 }],
        b: ['tu', [400, 265, 400, 360, 720, 360], { c: 'ch', v: 0.4 }],
        v: ['v3', 400, 230, { n: 0.7, s: 1.6 }],
        bt: ['batt', 680, 200, { on: 1, s: 0.8 }],
      },
      e: [
        ['Une entrée, deux sorties', 'Montée en répartition, la V3V reçoit le débit et le partage entre l’utilisation et un by-pass.', 'Ici la vanne partage l’eau entre l’appareil et un raccourci.', {}],
        ['Débit constant côté production', 'Le débit total qui revient à la production reste constant, seule la part qui traverse l’utilisation (batterie, échangeur) varie.', 'La chaudière voit toujours le même débit d’eau.', { v: { n: 0.3 }, u: { v: 0.4 }, b: { v: 1.2 } }],
        ['Quand la choisir', 'Utile quand la production exige un débit minimal ou constant (groupe froid, certaines chaudières) et pour réguler une batterie de CTA.', 'Ce montage protège les machines qui ont besoin d’un débit fixe.', {}],
      ],
    },
    {
      id: 'v2v-ou-v3v', t: 'V2V ou V3V : pourquoi choisir', m: 'choix v2v v3v débit variable constant pompe variation',
      el: {
        a: ['boite', 220, 100, { w: 220, h: 40, t: 'V2V' }],
        b: ['boite', 580, 100, { w: 220, h: 40, t: 'V3V' }],
        va: ['v2', 220, 230, { n: 0.5, s: 1.4 }],
        vb: ['v3', 580, 230, { n: 0.5, s: 1.4 }],
        ja: ['jauge', 220, 360, { w: 200, n: 0.5, t: 'Débit variable' }],
        jb: ['jauge', 580, 360, { w: 200, n: 1, t: 'Débit constant' }],
      },
      e: [
        ['Ce que fait chacune', 'La V2V fait varier le débit, la V3V en mélange fait varier la température à débit constant.', 'L’une change la quantité d’eau, l’autre sa température.', {}],
        ['Avantage de la V2V', 'Débit variable : la pompe électronique baisse sa vitesse, gros gain électrique, et le retour est plus froid, ce qui favorise la condensation et les réseaux de chaleur.', 'La V2V fait économiser l’électricité de la pompe et aide la chaudière à condensation.', { $r: [['ja', 'Pompe ralentie']] }],
        ['Avantage de la V3V', 'Température de départ maîtrisée sur un circuit à débit constant, indispensable pour un plancher chauffant ou une loi d’eau par circuit.', 'La V3V règle précisément la température envoyée dans les radiateurs.', { $r: [['jb', 'Température maîtrisée']] }],
      ],
    },
    {
      id: 'autorite-vanne', t: 'L’autorité d’une vanne', m: 'autorité vanne perte charge régulation instable pompage',
      el: {
        v: ['v2', 300, 230, { n: 0.5, s: 1.6 }],
        t: ['tu', [80, 230, 265, 230], { c: 'ch', v: 1 }],
        t2: ['tu', [335, 230, 720, 230], { c: 'ch', v: 1 }],
        mv: ['mano', 300, 120, { n: 0.1, mx: 1, k: 'bar' }],
        mr: ['mano', 560, 120, { n: 0.9, mx: 1, k: 'bar' }],
        g: ['graph', 560, 360, { w: 220, h: 100, pts: [0, 0.55, 0.78, 0.9, 0.96, 1], n: 1 }],
      },
      e: [
        ['Définition', 'L’autorité est la part de la perte de charge prise par la vanne grande ouverte, par rapport au total du circuit qu’elle règle. Visée : au moins 0,5.', 'Une bonne vanne doit freiner l’eau autant que le reste du circuit.', { $r: [['mv', 'Perte vanne'], ['mr', 'Perte circuit']] }],
        ['Vanne surdimensionnée', 'Autorité faible : presque tout le débit passe dès les premiers pourcents d’ouverture. La régulation pompe, la température oscille.', 'Une vanne trop grosse agit comme un interrupteur : la température oscille.', { $r: [['g', 'Tout se joue au début']] }],
        ['Vanne bien choisie', 'Kvs adapté pour une autorité correcte : la réponse est progressive sur toute la course et la régulation reste stable.', 'Une vanne bien choisie règle en douceur.', { mv: { n: 0.5 }, mr: { n: 0.5 }, g: { pts: [0, 0.12, 0.28, 0.48, 0.72, 1] } }],
      ],
    },
    {
      id: 'kvs-vanne', t: 'Le Kvs d’une vanne', m: 'kvs kv dimensionnement débit perte charge m3/h',
      el: {
        v: ['v2', 400, 220, { n: 1, s: 2 }],
        t: ['tu', [80, 220, 355, 220], { c: 'ch', v: 1 }],
        t2: ['tu', [445, 220, 720, 220], { c: 'ch', v: 1 }],
        f: ['boite', 400, 370, { w: 360, h: 60, t: 'Kv = débit (m³/h)\nsous 1 bar de perte', hid: 1 }],
        c: ['cpt', 160, 140, { on: 1 }],
        m: ['mano', 620, 140, { n: 1, mx: 2 }],
      },
      e: [
        ['Ce que mesure le Kvs', 'Le Kvs est le débit d’eau en m³/h qui traverse la vanne grande ouverte avec une perte de charge de 1 bar.', 'Le Kvs dit quelle quantité d’eau la vanne laisse passer.', { f: { hid: 0 } }],
        ['Choisir avec la formule', 'Kv = Q / √Δp. Pour 2 m³/h et 0,2 bar de perte voulue dans la vanne : Kv ≈ 4,5, on retient le Kvs normalisé juste au-dessus.', 'Le technicien le calcule avec le débit et la perte de charge voulue.', { m: { n: 0.2 } }],
        ['Ne pas choisir au diamètre', 'Choisir une vanne au diamètre du tube donne souvent un Kvs trop grand et une mauvaise autorité.', 'Une vanne ne se choisit pas au diamètre du tuyau.', { $r: [['v', 'Choisie au calcul']] }],
      ],
    },
    {
      id: 'servomoteur', t: 'Le servomoteur de vanne', m: 'servomoteur 0-10 v 3 points tout ou rien commande course',
      el: {
        r: ['reg', 140, 180, { on: 1 }],
        w: ['fi', [180, 180, 340, 180, 340, 140], { c: 'cmd', v: 1 }],
        sv: ['boite', 400, 120, { w: 120, h: 44, t: 'Servomoteur' }],
        v: ['v3', 400, 240, { n: 0.5, s: 1.5 }],
        o: ['onde', 160, 340, { k: 'dc', on: 1, w: 200, h: 60 }],
        t: ['tu', [80, 240, 365, 240, 365, 240], { c: 'ch', v: 1 }],
      },
      e: [
        ['Tout ou rien', 'Commande ouverte ou fermée : simple, pour une vanne de zone ou d’inversion.', 'Version simple : la vanne est ouverte ou fermée.', { v: { n: 1 } }],
        ['Trois points', 'Deux fils commandent ouverture et fermeture, la position dépend du temps d’alimentation. Le temps de course doit être connu du régulateur.', 'Version plus fine : le régulateur pousse la vanne un peu à la fois.', { v: { n: 0.6 } }],
        ['Proportionnel 0-10 V', 'Le signal 0-10 V (ou 4-20 mA) fixe directement la position : 5 V égale 50 %. Un retour de position permet de contrôler la course réelle.', 'Version précise : une tension donne directement la position.', { v: { n: 0.5 }, o: { k: 'dc' } }],
      ],
    },
    {
      id: 'vanne-zone', t: 'La vanne de zone', m: 'vanne zone thermostat chambre circuit zone électrothermique',
      el: {
        m1: ['piece', 250, 160, { w: 260, h: 160, t: 'Séjour' }],
        m2: ['piece', 560, 160, { w: 260, h: 160, t: 'Chambres' }],
        r1: ['rad', 250, 200, { n: 1 }],
        r2: ['rad', 560, 200, { n: 0.2 }],
        v1: ['v2', 250, 340, { n: 1 }],
        v2: ['v2', 560, 340, { n: 0 }],
        th: ['thst', 500, 120, { n: 20 }],
        d: ['tu', [80, 380, 720, 380], { c: 'ch', v: 1 }],
      },
      e: [
        ['Une vanne par zone', 'Chaque zone a sa vanne motorisée commandée par son thermostat d’ambiance.', 'Chaque partie de la maison a sa propre vanne.', {}],
        ['Une zone satisfaite', 'Quand les chambres atteignent la consigne, leur vanne se ferme : seule la zone en demande reçoit de l’eau chaude.', 'Quand les chambres sont assez chaudes, leur vanne se ferme.', { th: { n: 19 }, v2: { n: 0 }, $r: [['v2', 'Fermée']] }],
        ['Précautions', 'Prévoir un by-pass ou une pompe à vitesse variable, et un contact fin de course pour couper la chaudière si toutes les zones sont fermées.', 'Le reste de l’installation doit savoir quand toutes les zones sont fermées.', {}],
      ],
    },
    {
      id: 'vanne-equilibrage', t: 'La vanne d’équilibrage', m: 'vanne équilibrage stad prises pression réglage débit',
      el: {
        v: ['van', 400, 230, { n: 0.6, s: 1.8 }],
        t: ['tu', [80, 230, 365, 230], { c: 'ch', v: 1 }],
        t2: ['tu', [435, 230, 720, 230], { c: 'ch', v: 1 }],
        p1: ['mano', 330, 120, { n: 0.3, mx: 0.5 }],
        p2: ['mano', 470, 120, { n: 0.1, mx: 0.5 }],
        ap: ['multi', 400, 360, { t: '0,85 m³/h' }],
      },
      e: [
        ['Un robinet gradué', 'La vanne d’équilibrage a un réglage gradué (nombre de tours) et deux prises de pression.', 'C’est un robinet de réglage avec des repères précis.', {}],
        ['Mesurer le débit', 'Un appareil mesure la différence de pression aux prises et, connaissant la position, calcule le débit réel.', 'Un appareil mesure combien d’eau passe.', { $r: [['ap', 'Débit mesuré']] }],
        ['Régler puis plomber', 'On ajuste la position jusqu’au débit de calcul, puis on note et on bloque le réglage pour qu’il ne soit pas modifié.', 'On règle au bon débit et on bloque le réglage.', { v: { n: 0.45 }, ap: { t: '0,60 m³/h' } }],
      ],
    },
    {
      id: 'vanne-picv', t: 'La vanne indépendante de la pression', m: 'picv vanne indépendante pression combinée régulation équilibrage',
      el: {
        v: ['v2', 400, 230, { n: 0.6, s: 1.8 }],
        rg: ['boite', 400, 320, { w: 150, h: 34, t: 'Régulateur Δp' }],
        t: ['tu', [80, 230, 355, 230], { c: 'ch', v: 1 }],
        t2: ['tu', [445, 230, 720, 230], { c: 'ch', v: 1 }],
        p: ['mano', 160, 120, { n: 0.6, mx: 1 }],
        cp: ['cpt', 620, 140, { on: 1 }],
      },
      e: [
        ['Trois fonctions en une', 'La vanne combine régulation (servomoteur), limitation du débit maximal et régulateur de pression différentielle intégré.', 'Cette vanne règle, limite et se protège des variations de pression.', {}],
        ['Le réseau bouge', 'Quand d’autres vannes se ferment, la pression disponible augmente. Une V2V classique laisserait passer plus d’eau.', 'Quand le reste de l’installation change, la pression change aussi.', { p: { n: 0.95 } }],
        ['Le débit ne bouge pas', 'Le régulateur intégré absorbe la variation : le débit ne dépend que de la position demandée. Équilibrage automatique et autorité de 1.', 'Ici le débit reste stable malgré tout : l’équilibrage est automatique.', { rg: { on: 1 }, $r: [['cp', 'Débit stable']] }],
      ],
    },
    {
      id: 'robinet-quart-tour', t: 'Vanne quart de tour ou robinet à soupape', m: 'quart tour vanne sphérique boisseau soupape isolement',
      el: {
        a: ['van', 220, 200, { n: 1, s: 1.6 }],
        b: ['robi', 580, 200, { on: 1, s: 1.6 }],
        ta: ['tu', [80, 200, 185, 200], { c: 'ef', v: 1 }],
        ta2: ['tu', [255, 200, 360, 200], { c: 'ef', v: 1 }],
        tb: ['tu', [440, 200, 545, 200], { c: 'ef', v: 1 }],
        tb2: ['tu', [615, 200, 720, 200], { c: 'ef', v: 1 }],
        la: ['txt', 220, 330, { t: 'Isoler', s: 16 }],
        lb: ['txt', 580, 330, { t: 'Régler', s: 16 }],
      },
      e: [
        ['Isoler : le quart de tour', 'La vanne à boisseau sphérique s’ouvre ou se ferme en un quart de tour. Faible perte de charge ouverte, mais réglage imprécis entre-deux.', 'La vanne quart de tour sert à ouvrir ou fermer d’un geste.', {}],
        ['Régler : la soupape', 'Le robinet à soupape ferme progressivement : adapté au réglage, mais il freine plus l’eau.', 'Le robinet à soupape sert à régler finement.', {}],
        ['Manœuvrer régulièrement', 'Une vanne jamais manœuvrée grippe. Les manœuvrer une fois par an évite de les trouver bloquées le jour d’une intervention.', 'Il faut manœuvrer les vannes de temps en temps pour qu’elles ne se bloquent pas.', { a: { n: 0 }, ta2: { v: 0 }, $r: [['a', 'Vérifier la manœuvre']] }],
      ],
    },
    {
      id: 'vanne-4-voies', t: 'La vanne quatre voies de chauffage', m: 'vanne 4 voies mélange chaudière retour relevé température',
      el: {
        v: ['v3', 400, 230, { n: 0.5, s: 1.8, r: 45 }],
        cd: ['chaud', 140, 230, { on: 1, k: 'fioul', s: 0.9 }],
        d: ['tu', [200, 180, 400, 180, 400, 195], { c: 'ch', v: 1 }],
        r: ['tu', [400, 265, 400, 290, 200, 290], { c: 'ti', v: 1 }],
        u: ['tu', [435, 230, 720, 230], { c: 'ti', v: 1 }],
        ru: ['tu', [720, 330, 360, 330, 360, 250], { c: 'fr', v: 1 }],
      },
      e: [
        ['Deux mélanges à la fois', 'La vanne quatre voies mélange côté départ et côté retour en même temps. Typique des anciennes chaudières fonte ou fioul.', 'Cette vanne mélange l’eau dans les deux sens à la fois.', {}],
        ['Protéger la chaudière', 'Le retour vers la chaudière est réchauffé par une partie du départ : on évite les condensations acides dans une chaudière non prévue pour.', 'Elle évite d’envoyer de l’eau trop froide dans une vieille chaudière.', { $r: [['r', 'Retour réchauffé']] }],
        ['Avec une chaudière moderne', 'Avec une chaudière à condensation, on veut au contraire un retour froid : la vanne quatre voies est alors à remplacer par une V3V.', 'Avec une chaudière moderne, on la remplace par une autre vanne.', {}],
      ],
    },
    {
      id: 'vanne-thermostatique-ecs', t: 'Le robinet de bouclage thermostatique', m: 'bouclage ecs équilibrage thermostatique vanne retour boucle',
      el: {
        b: ['bal', 140, 230, { n: 0.9 }],
        d: ['tu', [190, 140, 720, 140], { c: 'ecs', v: 1 }],
        r: ['tu', [720, 140, 720, 320, 190, 320], { c: 'ecs', v: 0.6 }],
        v: ['van', 540, 320, { n: 0.5 }],
        t: ['sond', 640, 280, { n: 55 }],
      },
      e: [
        ['Une boucle d’eau chaude', 'Le bouclage fait circuler l’eau chaude sanitaire en permanence pour avoir de l’eau chaude tout de suite à chaque robinet.', 'L’eau chaude tourne en boucle pour arriver vite au robinet.', {}],
        ['Sans réglage', 'Les colonnes les plus proches prennent tout le débit, les plus éloignées refroidissent : eau tiède et risque de légionelles.', 'Sans réglage, les points loin du ballon refroidissent.', { t: { n: 42 }, v: { a: 1 } }],
        ['Avec robinet thermostatique', 'Le robinet réduit le débit quand la colonne est chaude et l’ouvre quand elle refroidit : chaque colonne reste au-dessus de 50 °C.', 'Le robinet automatique garde chaque colonne bien chaude.', { t: { n: 55 }, v: { a: 0 } }],
      ],
    },
    {
      id: 'electrovanne', t: 'L’électrovanne', m: 'électrovanne bobine solenoïde ouverture coupure eau gaz',
      el: {
        v: ['v2', 400, 230, { n: 0, s: 1.6 }],
        bo: ['boite', 400, 140, { w: 90, h: 44, t: 'Bobine' }],
        w: ['fi', [120, 120, 355, 120], { c: 'cmd' }],
        t: ['tu', [80, 230, 365, 230], { c: 'ef' }],
        t2: ['tu', [435, 230, 720, 230], { c: 'ef' }],
        ai: ['aimant', 400, 180, { on: 0 }],
      },
      e: [
        ['Une bobine et un noyau', 'Une bobine alimentée crée un champ magnétique qui attire un noyau et ouvre le clapet.', 'Un petit électroaimant ouvre la vanne.', {}],
        ['Sous tension', 'Électrovanne normalement fermée : elle s’ouvre quand la bobine est alimentée.', 'Courant présent : la vanne s’ouvre.', { w: { v: 1 }, ai: { on: 1 }, v: { n: 1 }, t: { v: 1 }, t2: { v: 1 } }],
        ['Sécurité positive', 'Coupure de courant : un ressort referme la vanne. C’est le principe des électrovannes gaz et d’arrêt d’eau.', 'Sans courant, la vanne se referme seule : c’est une sécurité.', { w: { v: 0 }, ai: { on: 0 }, v: { n: 0 }, t: { v: 0 }, t2: { v: 0 } }],
      ],
    },
    {
      id: 'vanne-boue-coince', t: 'La V3V qui reste bloquée', m: 'v3v bloquée grippée axe servomoteur dépannage boues',
      el: {
        v: ['v3', 400, 230, { n: 0.5, s: 1.8, a: 1 }],
        sv: ['boite', 400, 130, { w: 120, h: 44, t: 'Servomoteur' }],
        r: ['rad', 640, 220, { n: 0.2 }],
        th: ['thermo', 160, 200, { n: 17 }],
        pa: ['part', 400, 230, { w: 40, h: 30, n: 0.5, c: '#3B332C' }],
      },
      e: [
        ['Le symptôme', 'Le régulateur demande l’ouverture, le servomoteur tourne, mais le départ ne se réchauffe pas : radiateurs tièdes.', 'La régulation demande de la chaleur mais rien ne change.', {}],
        ['Le diagnostic', 'Débrayer le servomoteur et manœuvrer l’axe à la main : s’il est dur ou bloqué, la vanne est grippée (boues, calcaire). Sinon contrôler l’accouplement et la commande.', 'Le technicien vérifie à la main si la vanne bouge.', { pa: { on: 1 } }],
        ['La réparation', 'Dégripper ou remplacer le corps, vérifier l’indicateur de position et traiter la cause : qualité d’eau, filtration.', 'On répare la vanne et on traite l’eau pour que cela ne revienne pas.', { v: { a: 0, n: 0.9 }, pa: { on: 0 }, r: { n: 0.9 }, th: { n: 20 } }],
      ],
    },
    {
      id: 'vanne-caracteristique', t: 'Caractéristique linéaire ou exponentielle', m: 'caractéristique égal pourcentage linéaire vanne courbe ouverture',
      el: {
        g: ['graph', 300, 230, { w: 300, h: 220, pts: [0, 0.2, 0.4, 0.6, 0.8, 1], n: 1, xl: 'Ouverture', yl: 'Débit' }],
        e: ['batt', 620, 200, { on: 1 }],
        j: ['jauge', 620, 330, { w: 180, n: 0.5, t: 'Puissance émise' }],
      },
      e: [
        ['Caractéristique linéaire', 'Le débit est proportionnel à l’ouverture. Adapté aux vannes de répartition ou de by-pass.', 'Ici, ouvrir moitié laisse passer moitié de l’eau.', {}],
        ['L’émetteur n’est pas linéaire', 'Une batterie ou un radiateur donne déjà beaucoup de puissance à faible débit : avec une vanne linéaire, la puissance monte trop vite.', 'Un radiateur chauffe déjà fort avec peu d’eau.', { j: { n: 0.8, t: 'Puissance 80 %' } }],
        ['Égal pourcentage', 'La vanne exponentielle laisse passer peu d’eau au début de la course : elle compense l’émetteur et la puissance devient proportionnelle à l’ouverture.', 'Une vanne spéciale compense cet effet pour un réglage régulier.', { g: { pts: [0, 0.05, 0.12, 0.25, 0.5, 1] }, j: { n: 0.5, t: 'Puissance 50 %' } }],
      ],
    },
  ],
};
