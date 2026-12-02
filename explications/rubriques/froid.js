// Rubrique : froid et climatisation.
export default {
  id: 'froid',
  titre: 'Froid et climatisation',
  icone: 'temperature',
  resume: 'Cycle frigorifique, composants, réglages, fluides, pannes et climatiseurs.',
  fiches: [
    {
      id: 'cycle-frigorifique', t: 'Le cycle frigorifique', m: 'cycle frigorifique compresseur condenseur détendeur évaporateur fluide',
      el: {
        c: ['comp', 600, 330, { on: 1 }],
        k: ['cond', 600, 110, { on: 1 }],
        d: ['det', 200, 220, { n: 0.5 }],
        e: ['evap', 200, 330, { on: 1, n: 0.5 }],
        a: ['fl', [600, 300, 600, 145], { c: 'hpg', v: 1 }],
        b: ['fl', [565, 110, 200, 110, 200, 205], { c: 'hpl', v: 1 }],
        x: ['fl', [200, 235, 200, 300], { c: 'bpl', v: 1 }],
        y: ['fl', [235, 330, 570, 330], { c: 'bpg', v: 1 }],
      },
      e: [
        ['Évaporer pour absorber', 'Dans l’évaporateur, le fluide frigorigène à basse pression s’évapore en absorbant la chaleur du milieu à refroidir.', 'Le fluide s’évapore et prend la chaleur, comme la transpiration qui rafraîchit.', { $r: [['e', 'Absorbe la chaleur']] }],
        ['Comprimer', 'Le compresseur aspire la vapeur et la comprime : pression et température montent.', 'Le compresseur serre la vapeur, qui devient très chaude.', { $r: [['c', 'Compression']] }],
        ['Condenser puis détendre', 'Au condenseur, la vapeur chaude cède sa chaleur et redevient liquide. Le détendeur abaisse la pression et le cycle recommence.', 'Elle rejette sa chaleur dehors, redevient liquide et le cycle recommence.', { $r: [['k', 'Rejette la chaleur'], ['d', 'Détente']] }],
      ],
    },
    {
      id: 'compresseur-types', t: 'Les types de compresseurs', m: 'compresseur scroll piston rotatif vis inverter',
      el: {
        a: ['comp', 160, 200, { on: 1 }],
        b: ['comp', 330, 200, { on: 1 }],
        c: ['comp', 500, 200, { on: 1 }],
        d: ['comp', 670, 200, { on: 0 }],
        la: ['txt', 160, 290, { t: 'Piston', s: 14 }],
        lb: ['txt', 330, 290, { t: 'Rotatif', s: 14 }],
        lc: ['txt', 500, 290, { t: 'Scroll', s: 14 }],
        ld: ['txt', 670, 290, { t: 'Vis', s: 14 }],
      },
      e: [
        ['Piston et rotatif', 'Le piston comprime par mouvement alternatif ; le rotatif par un rouleau excentré. Courants en petite puissance.', 'Il existe plusieurs façons de comprimer le gaz.', {}],
        ['Scroll', 'Deux spirales emboîtées, l’une fixe, l’autre orbitale, enferment et compriment le gaz : peu de pièces, silencieux, très répandu en pompe à chaleur.', 'Le scroll utilise deux spirales : il est silencieux et fiable.', { $r: [['c', 'Le plus répandu']] }],
        ['Vis et inverter', 'Les compresseurs à vis équipent les fortes puissances. La technologie inverter fait varier la vitesse pour suivre le besoin.', 'Les gros appareils utilisent des vis ; l’inverter adapte la vitesse.', { d: { on: 1 } }],
      ],
    },
    {
      id: 'surchauffe', t: 'La surchauffe', m: 'surchauffe évaporateur sortie température saturation réglage charge',
      el: {
        e: ['evap', 300, 230, { on: 1, n: 0.6, s: 1.4 }],
        s1: ['sond', 520, 160, { n: 8 }],
        m: ['mano', 520, 300, { n: 2, k: 'bar', mx: 15 }],
        f: ['fl', [360, 230, 700, 230], { c: 'bpg', v: 1 }],
        x: ['boite', 300, 380, { w: 300, h: 40, t: 'Surchauffe = 8 − 2 = 6 K', hid: 1 }],
      },
      e: [
        ['La définition', 'La surchauffe est l’écart entre la température réelle de la vapeur en sortie d’évaporateur et sa température d’évaporation (lue sur le manomètre).', 'La surchauffe dit si le fluide est bien entièrement évaporé.', {}],
        ['La mesurer', 'Exemple : évaporation à 2 °C et tube à 8 °C donnent 6 K de surchauffe, valeur courante.', 'On compare deux températures pour la calculer.', { x: { hid: 0 } }],
        ['Interpréter', 'Surchauffe trop forte : manque de fluide ou détendeur trop fermé. Trop faible : risque de liquide au compresseur.', 'Trop haute ou trop basse, elle signale un problème.', { s1: { n: 18 }, x: { t: 'Surchauffe 16 K : manque' } }],
      ],
    },
    {
      id: 'sous-refroidissement', t: 'Le sous-refroidissement', m: 'sous-refroidissement condenseur liquide charge température',
      el: {
        k: ['cond', 300, 200, { on: 1, s: 1.4 }],
        s1: ['sond', 540, 300, { n: 38 }],
        m: ['mano', 540, 140, { n: 18, k: 'bar', mx: 30 }],
        f: ['fl', [360, 300, 700, 300], { c: 'hpl', v: 1 }],
        x: ['boite', 300, 380, { w: 300, h: 40, t: 'Sous-refroid. = 43 − 38 = 5 K', hid: 1 }],
      },
      e: [
        ['La définition', 'Écart entre la température de condensation (lue sur le manomètre HP) et la température réelle du liquide en sortie de condenseur.', 'On vérifie que le fluide sort bien liquide du condenseur.', {}],
        ['Pourquoi c’est utile', 'Un liquide bien sous-refroidi arrive au détendeur sans bulles : le détendeur fonctionne correctement.', 'Un liquide sans bulles assure un bon fonctionnement.', { x: { hid: 0 } }],
        ['Un indicateur de charge', 'Faible sous-refroidissement : souvent manque de fluide. Fort : excès de charge ou restriction.', 'Il aide à savoir s’il y a assez de fluide.', { s1: { n: 42 }, x: { t: 'Sous-refroid. 1 K : manque' } }],
      ],
    },
    {
      id: 'detendeur-thermostatique', t: 'Le détendeur thermostatique', m: 'détendeur thermostatique bulbe ouverture surchauffe électronique',
      el: {
        d: ['det', 300, 200, { n: 0.5, s: 1.6 }],
        bu: ['sond', 560, 300, { n: 8 }],
        tc: ['tr', [560, 300, 560, 160, 330, 160], { c: '#6E655C' }],
        e: ['evap', 300, 330, { on: 1, n: 0.5 }],
        f: ['fl', [80, 200, 270, 200], { c: 'hpl', v: 1 }],
        f2: ['fl', [360, 330, 720, 330], { c: 'bpg', v: 1 }],
      },
      e: [
        ['Le bulbe', 'Un bulbe fixé en sortie d’évaporateur mesure la température de la vapeur et agit sur la membrane du détendeur.', 'Un capteur en sortie dit au détendeur comment s’ouvrir.', {}],
        ['Il règle la surchauffe', 'Surchauffe trop forte : le bulbe se réchauffe, le détendeur s’ouvre et laisse passer plus de fluide.', 'S’il manque du fluide dans l’évaporateur, il s’ouvre davantage.', { bu: { n: 14 }, d: { n: 0.8 } }],
        ['Le détendeur électronique', 'Version électronique : un moteur pas à pas piloté par des sondes, plus précis et adaptable à la variation de vitesse.', 'La version électronique est plus précise.', { bu: { n: 7 }, d: { n: 0.5 } }],
      ],
    },
    {
      id: 'split-clim', t: 'Le climatiseur split', m: 'split climatiseur unité intérieure extérieure liaisons frigorifiques',
      el: {
        m: ['maison', 300, 250, { w: 380, h: 260 }],
        ui: ['ui', 300, 180, { on: 1, c: 'fr' }],
        ue: ['ue', 640, 320, { on: 1, n: 1 }],
        l1: ['fl', [360, 180, 560, 180, 560, 300], { c: 'bpg', v: 1 }],
        l2: ['fl', [360, 200, 540, 200, 540, 320], { c: 'hpl', v: 1 }],
      },
      e: [
        ['Deux unités', 'L’unité intérieure contient l’évaporateur et un ventilateur ; l’unité extérieure le compresseur et le condenseur.', 'Une partie dedans, une partie dehors.', {}],
        ['Les liaisons', 'Deux tubes cuivre calorifugés relient les unités : une ligne gaz et une ligne liquide.', 'Deux tuyaux transportent le fluide entre les deux.', { $r: [['l1', 'Ligne gaz'], ['l2', 'Ligne liquide']] }],
        ['La chaleur sort', 'La chaleur prise dans la pièce est rejetée dehors par le ventilateur de l’unité extérieure.', 'La chaleur de la pièce est rejetée dehors.', { $r: [['ue', 'Air chaud rejeté']] }],
      ],
    },
    {
      id: 'vanne-4-voies-inversion', t: 'La vanne d’inversion de cycle', m: 'vanne 4 voies inversion réversible chaud froid dégivrage',
      el: {
        v: ['v4', 400, 200, { n: 0 }],
        c: ['comp', 400, 360, { on: 1 }],
        ui: ['ui', 140, 160, { on: 1, c: 'fr' }],
        ue: ['ue', 660, 200, { on: 1 }],
        a: ['fl', [370, 200, 200, 200, 200, 175], { c: 'bpg', v: 1 }],
        b: ['fl', [430, 200, 600, 200], { c: 'hpg', v: 1 }],
      },
      e: [
        ['Mode froid', 'La vanne quatre voies envoie le gaz chaud du compresseur vers l’unité extérieure : l’intérieur est refroidi.', 'En mode froid, la chaleur est envoyée dehors.', {}],
        ['Basculer', 'Bobine alimentée (ou non selon le fabricant) : le tiroir interne se déplace et inverse les circuits.', 'Une vanne inverse le sens du fluide.', { v: { n: 1 } }],
        ['Mode chaud', 'Le gaz chaud va maintenant vers l’unité intérieure qui devient condenseur : l’appareil chauffe, c’est une pompe à chaleur air-air.', 'En mode chaud, la chaleur entre dans la pièce.', { ui: { c: 'ch' }, a: { c: 'hpg' }, b: { c: 'bpg' } }],
      ],
    },
    {
      id: 'fluides-frigorigenes', t: 'Les fluides frigorigènes', m: 'fluide frigorigène r32 r410a r290 pRG gwp f-gaz',
      el: {
        b1: ['bout', 180, 220, { on: 1 }],
        b2: ['bout', 400, 220, { on: 1 }],
        b3: ['bout', 620, 220, { on: 1 }],
        l1: ['txt', 180, 320, { t: 'R410A  PRG 2088', s: 13 }],
        l2: ['txt', 400, 320, { t: 'R32  PRG 675', s: 13 }],
        l3: ['txt', 620, 320, { t: 'R290  PRG 3', s: 13 }],
      },
      e: [
        ['Le rôle du fluide', 'Le fluide est choisi pour ses températures d’ébullition et de condensation adaptées aux pressions de travail.', 'Le fluide est choisi pour bouillir et se condenser aux bonnes températures.', {}],
        ['L’effet de serre', 'Le PRG compare l’effet de serre d’un kilo de fluide à celui d’un kilo de CO₂. La réglementation réduit progressivement les fluides à fort PRG.', 'Certains fluides réchauffent beaucoup la planète en cas de fuite.', { $r: [['b1', 'Fort PRG']] }],
        ['Les nouveaux fluides', 'R32, propane (R290), CO₂ : PRG plus faibles, mais certains sont inflammables et imposent des règles d’installation spécifiques.', 'Les nouveaux fluides polluent moins mais demandent des précautions.', { $r: [['b3', 'Inflammable']] }],
      ],
    },
    {
      id: 'detection-fuite', t: 'Rechercher une fuite de fluide', m: 'fuite fluide détecteur électronique bulles azote contrôle étanchéité',
      el: {
        ue: ['ue', 300, 230, { on: 0, n: 0.3 }],
        f: ['fl', [360, 200, 700, 200], { c: 'hpl' }],
        g: ['gaz', 560, 170, { on: 1, n: 0.4, c: '#9B8DD6' }],
        dt: ['detect', 620, 300, { on: 1, k: 'gaz' }],
        b: ['bulles', 560, 200, { on: 0, w: 30, h: 20 }],
      },
      e: [
        ['Les signes', 'Perte de performance, givrage anormal, surchauffe élevée, pressions basses.', 'Un appareil qui refroidit mal peut avoir une fuite.', {}],
        ['Détecter', 'Détecteur électronique passé lentement le long des raccords, puis confirmation à l’eau savonneuse (bulles).', 'Un détecteur et de l’eau savonneuse trouvent la fuite.', { b: { on: 1 } }],
        ['Réparer correctement', 'Récupérer le fluide, réparer, tirer au vide, recharger à la pesée et consigner l’intervention. Le dégazage volontaire est interdit.', 'On récupère le fluide, on répare et on recharge.', { g: { on: 0 }, b: { on: 0 }, ue: { on: 1, n: 1 } }],
      ],
    },
    {
      id: 'tirage-vide', t: 'Le tirage au vide', m: 'tirage vide pompe vide microns humidité incondensables',
      el: {
        p: ['pomp', 200, 300, { on: 1 }],
        m: ['mano', 400, 140, { n: 0.6, k: 'mbar', mx: 1 }],
        f: ['fl', [230, 300, 600, 300], { c: 'bpg', v: -1 }],
        ue: ['ue', 640, 220, { on: 0 }],
        b: ['bulles', 600, 280, { on: 1, w: 40, h: 30 }],
      },
      e: [
        ['Pourquoi tirer au vide', 'Avant la mise en service, il faut retirer l’air et l’humidité des liaisons : ils dégradent l’huile et le fonctionnement.', 'On enlève l’air et l’humidité des tuyaux avant de mettre le fluide.', {}],
        ['La pompe à vide', 'Une pompe à vide abaisse la pression jusqu’à quelques millibars : l’eau s’évapore et est aspirée.', 'Une pompe aspire tout jusqu’à un vide très poussé.', { m: { n: 0.05 }, b: { on: 0 } }],
        ['Tenue du vide', 'Vanne fermée, le vide doit tenir : s’il remonte, il reste une fuite ou de l’humidité.', 'On vérifie que le vide tient : sinon il y a une fuite.', { p: { on: 0 }, f: { v: 0 } }],
      ],
    },
    {
      id: 'givrage-evaporateur', t: 'L’évaporateur qui givre', m: 'givre évaporateur filtre encrassé manque fluide ventilateur',
      el: {
        e: ['evap', 400, 220, { on: 1, n: 0.9, s: 1.6 }],
        g: ['ga', [80, 220, 330, 220], { c: 'ch', v: 0.3, w: 50 }],
        f: ['filt', 220, 220, { n: 0.9 }],
        v: ['vent', 600, 220, { on: 1 }],
      },
      e: [
        ['Le symptôme', 'Givre épais sur l’évaporateur : l’air ne passe plus, la puissance s’effondre.', 'Une couche de glace bloque l’échange.', {}],
        ['Les causes', 'Filtre encrassé, ventilateur lent, débit d’air trop faible, manque de fluide ou consigne trop basse.', 'Un filtre sale ou un manque de fluide fait givrer.', { $r: [['f', 'Filtre encrassé']] }],
        ['Corriger', 'Dégivrer, nettoyer le filtre, contrôler le débit d’air puis les pressions et la surchauffe.', 'On nettoie le filtre et on contrôle le fluide.', { f: { n: 0.1 }, e: { n: 0.4 }, g: { v: 1 } }],
      ],
    },
    {
      id: 'condenseur-encrasse', t: 'Le condenseur encrassé', m: 'condenseur encrassé haute pression nettoyage ailettes coupure hp',
      el: {
        ue: ['ue', 400, 220, { on: 1, n: 1, s: 1.4 }],
        pa: ['part', 360, 220, { on: 1, w: 120, h: 120, n: 0.7, c: '#8A7F72' }],
        m: ['mano', 640, 120, { n: 32, k: 'bar', mx: 40, a: 1 }],
        s: ['soleil', 140, 90, { on: 1 }],
      },
      e: [
        ['Les ailettes bouchées', 'Poussières, feuilles, pollens : l’air passe mal dans le condenseur extérieur.', 'Les ailettes extérieures se bouchent avec la poussière.', {}],
        ['La pression monte', 'La chaleur est mal évacuée : la haute pression monte, la consommation augmente, le pressostat HP finit par couper.', 'L’appareil force, consomme plus et peut se mettre en sécurité.', {}],
        ['Nettoyer', 'Appareil consigné, nettoyage doux des ailettes (brosse, produit adapté, rinçage à faible pression) et dégagement des abords.', 'On nettoie doucement les ailettes et on dégage l’appareil.', { pa: { on: 0 }, m: { n: 20, a: 0 } }],
      ],
    },
    {
      id: 'eer-seer', t: 'Rendement d’un climatiseur (EER, SEER)', m: 'eer seer efficacité frigorifique saisonnière étiquette',
      el: {
        c: ['cptE', 200, 220, { t: '1 kWh' }],
        ui: ['ui', 460, 160, { on: 1, c: 'fr' }],
        j: ['jauge', 460, 300, { w: 260, n: 0.6, t: '3,5 kWh de froid' }],
        x: ['boite', 680, 220, { w: 120, h: 40, t: 'EER 3,5' }],
      },
      e: [
        ['L’EER', 'Rapport entre la puissance frigorifique fournie et la puissance électrique absorbée, dans des conditions données.', 'L’EER dit combien de froid on obtient pour un kWh d’électricité.', {}],
        ['Le SEER', 'Le SEER intègre toute la saison avec ses charges partielles : plus représentatif de la consommation réelle.', 'Le SEER fait la même chose sur toute la saison.', { x: { t: 'SEER 6,1' }, j: { n: 0.9, t: '6,1 kWh sur la saison' } }],
        ['Ce qui le dégrade', 'Filtres sales, consignes trop basses, unité extérieure au soleil ou mal ventilée, portes et fenêtres ouvertes.', 'Des filtres sales ou une consigne trop basse le font baisser.', {}],
      ],
    },
    {
      id: 'condensats-clim', t: 'Les condensats de climatisation', m: 'condensats clim bac pompe relevage évacuation déshumidification',
      el: {
        ui: ['ui', 300, 140, { on: 1, c: 'fr' }],
        g: ['goutte', 300, 200, { on: 1, n: 3, h: 40 }],
        t: ['tu', [300, 240, 300, 300, 680, 300, 680, 380], { c: 'ef', v: 0.5, w: 6 }],
        p: ['pomp', 480, 300, { on: 0, s: 0.6 }],
      },
      e: [
        ['D’où vient l’eau', 'L’air refroidi sur l’évaporateur sous son point de rosée laisse condenser son humidité : la clim déshumidifie.', 'En refroidissant l’air, l’appareil récupère de l’eau.', {}],
        ['L’évacuer', 'Bac de récupération et évacuation en pente vers un siphon, ou pompe de relevage si la pente manque.', 'Un tuyau évacue cette eau.', { p: { on: 1 } }],
        ['Les pannes', 'Évacuation bouchée ou pompe en panne : débordement et dégâts des eaux. Nettoyer le bac et le circuit.', 'S’il est bouché, l’eau coule par l’appareil.', { p: { on: 0, a: 1 }, t: { v: 0 } }],
      ],
    },
    {
      id: 'pressostats', t: 'Les pressostats HP et BP', m: 'pressostat haute pression basse pression sécurité coupure',
      el: {
        c: ['comp', 400, 240, { on: 1, s: 1.4 }],
        hp: ['mano', 600, 120, { n: 22, k: 'bar', mx: 45 }],
        bp: ['mano', 200, 120, { n: 5, k: 'bar', mx: 15 }],
        a: ['fl', [440, 220, 600, 220, 600, 145], { c: 'hpg', v: 1 }],
        b: ['fl', [200, 145, 200, 240, 360, 240], { c: 'bpg', v: 1 }],
      },
      e: [
        ['Haute pression', 'Le pressostat HP coupe le compresseur si la pression de refoulement devient dangereuse (condenseur encrassé, ventilateur arrêté).', 'Une sécurité coupe si la pression devient trop forte.', { hp: { n: 40, a: 1 }, c: { on: 0 } }],
        ['Basse pression', 'Le pressostat BP coupe si la pression d’aspiration est trop basse (manque de fluide, évaporateur givré).', 'Une autre coupe si la pression devient trop faible.', { hp: { n: 22, a: 0 }, bp: { n: 0.5, a: 1 }, c: { on: 0 } }],
        ['Ne pas shunter', 'Ces sécurités protègent le compresseur et les personnes : chercher la cause, ne jamais les ponter.', 'Ces sécurités ne doivent jamais être supprimées.', { bp: { n: 5, a: 0 }, c: { on: 1 } }],
      ],
    },
    {
      id: 'eau-glacee', t: 'Le groupe d’eau glacée', m: 'groupe eau glacée chiller 7 12 °C ventilo-convecteur réseau froid',
      el: {
        g: ['ue', 160, 230, { on: 1, n: 1, s: 1.2 }],
        d: ['tu', [230, 180, 700, 180], { c: 'gl', v: 1 }],
        r: ['tu', [700, 300, 230, 300], { c: 'fr', v: 1 }],
        vc: ['ui', 520, 240, { on: 1, c: 'fr' }],
        s1: ['sond', 360, 140, { n: 7 }],
        s2: ['sond', 360, 340, { n: 12 }],
      },
      e: [
        ['Produire de l’eau froide', 'Le groupe refroidit de l’eau (classiquement de 12 à 7 °C) qui est distribuée dans le bâtiment.', 'La machine fabrique de l’eau froide.', {}],
        ['Les émetteurs', 'Ventilo-convecteurs, batteries de CTA ou poutres froides refroidissent l’air avec cette eau.', 'Des appareils dans les pièces utilisent cette eau pour rafraîchir.', { $r: [['vc', 'Ventilo-convecteur']] }],
        ['Calorifuger', 'Les tuyaux d’eau glacée doivent être isolés avec un pare-vapeur : sinon condensation, gouttes et corrosion.', 'Les tuyaux froids doivent être bien isolés pour ne pas goutter.', {}],
      ],
    },
  ],
};
