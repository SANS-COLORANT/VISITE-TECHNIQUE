// Rubrique : qualité de l'air intérieur.
export default {
  id: 'qualiteAir',
  titre: 'Qualité de l’air',
  icone: 'vmc',
  resume: 'Polluants, CO₂, COV, radon, particules, moisissures et solutions.',
  fiches: [
    {
      id: 'polluants-interieurs', t: 'D’où viennent les polluants intérieurs', m: 'polluants intérieurs sources meubles produits cuisson occupants',
      el: {
        p: ['piece', 400, 240, { w: 600, h: 320, t: 'Logement' }],
        a: ['perso', 260, 300, { n: 0.6 }],
        b: ['flam', 520, 300, { on: 1, n: 0.3 }],
        g: ['gaz', 400, 160, { on: 1, n: 0.4, c: '#8A8178', t: 'Polluants' }],
      },
      e: [
        ['Les occupants', 'Respiration (CO₂, humidité), activités, cuisson.', 'Nous produisons nous-mêmes du CO₂ et de l’humidité.', {}],
        ['Les matériaux', 'Meubles, colles, peintures, produits ménagers émettent des composés organiques volatils.', 'Meubles et produits ménagers dégagent des substances.', {}],
        ['La solution', 'Réduire à la source et ventiler en continu.', 'On limite les sources et on aère.', { g: { n: 0.1 } }],
      ],
    },
    {
      id: 'co2-confinement', t: 'Le CO₂, indicateur de confinement', m: 'co2 ppm confinement concentration salle classe capteur',
      el: {
        c: ['cadran', 260, 230, { n: 0.4, t: '800 ppm' }],
        p: ['piece', 560, 240, { w: 360, h: 260, t: 'Salle' }],
        q: ['perso', 560, 280, { n: 0.6 }],
      },
      e: [
        ['Un traceur', 'Le CO₂ expiré s’accumule quand le renouvellement d’air est insuffisant.', 'Le CO₂ montre si l’air est assez renouvelé.', {}],
        ['Les seuils', 'Dehors ~420 ppm ; au-delà de 1 000-1 500 ppm, l’air est confiné : fatigue, maux de tête.', 'Au-delà de 1 000, l’air est confiné.', { c: { n: 0.85, t: '1 600 ppm', a: 1 } }],
        ['Agir', 'Aérer, vérifier la ventilation, réguler le débit sur le CO₂.', 'On aère et on vérifie la ventilation.', { c: { n: 0.4, t: '800 ppm', a: 0 } }],
      ],
    },
    {
      id: 'cov-formaldehyde', t: 'Les composés organiques volatils', m: 'cov formaldéhyde émission étiquette produits construction',
      el: {
        m: ['boite', 260, 300, { w: 180, h: 80, t: 'Meuble' }],
        g: ['gaz', 260, 180, { on: 1, n: 0.5, c: '#C9A227', t: 'COV' }],
        x: ['boite', 580, 230, { w: 160, h: 60, t: 'Étiquette A+' }],
      },
      e: [
        ['Ce que c’est', 'Substances émises par colles, vernis, panneaux, parfums.', 'Des substances invisibles émises par les meubles et produits.', {}],
        ['Plus de neuf', 'Les émissions sont plus fortes dans du neuf : aérer davantage.', 'Elles sont plus fortes quand c’est neuf.', {}],
        ['Choisir', 'Préférer les produits étiquetés faiblement émissifs.', 'On choisit des produits peu émissifs.', { g: { n: 0.1 }, x: { a: 1 } }],
      ],
    },
    {
      id: 'radon', t: 'Le radon', m: 'radon gaz radioactif sol granit ventilation sous-sol mesure',
      el: {
        m: ['maison', 400, 220, { w: 400, h: 220, n: 0.4 }],
        s: ['sol', 400, 390, { w: 600, h: 80 }],
        g: ['gaz', 400, 330, { on: 1, n: 0.4, c: '#8A8178', t: 'Radon' }],
      },
      e: [
        ['Un gaz du sol', 'Gaz radioactif naturel issu de certains sols (granites), invisible et inodore.', 'Un gaz naturel qui sort de certains sols.', {}],
        ['Il s’accumule', 'Il entre par les fissures et s’accumule dans les pièces basses peu ventilées.', 'Il s’accumule dans les pièces basses.', { g: { n: 0.7 } }],
        ['Mesurer et agir', 'Mesure par dosimètre sur plusieurs semaines ; étanchéité et ventilation du soubassement.', 'On le mesure et on ventile sous la maison.', { g: { n: 0.1 } }],
      ],
    },
    {
      id: 'particules-fines-interieur', t: 'Les particules fines', m: 'particules fines pm2,5 pm10 bougie cuisson filtration',
      el: {
        p: ['part', 400, 200, { on: 1, w: 300, h: 140, n: 0.6, c: '#8A8178' }],
        f: ['filt', 640, 300, { n: 0.3 }],
        c: ['cadran', 160, 300, { n: 0.5, t: 'PM2,5' }],
      },
      e: [
        ['D’où elles viennent', 'Cuisson, bougies, encens, chauffage au bois, air extérieur.', 'Cuisine, bougies et feu de bois en produisent.', {}],
        ['Pourquoi s’en méfier', 'Les plus fines pénètrent profondément dans les poumons.', 'Les plus fines vont loin dans les poumons.', {}],
        ['Réduire', 'Hotte extérieure, filtration fine en ventilation double flux, éviter les sources.', 'Une bonne hotte et de bons filtres aident.', { p: { n: 0.2 }, c: { n: 0.2 } }],
      ],
    },
    {
      id: 'moisissures', t: 'Les moisissures', m: 'moisissures humidité pont thermique condensation santé',
      el: {
        m: ['mur', 400, 230, { w: 80, h: 320, k: 'brique,platre' }],
        p: ['part', 440, 150, { on: 1, w: 60, h: 80, n: 0.6, c: '#2F4F2F' }],
        h: ['multi', 640, 230, { t: '80 % HR' }],
      },
      e: [
        ['Humidité et froid', 'Les moisissures apparaissent là où l’humidité condense : angles froids, ponts thermiques.', 'Elles poussent là où le mur est froid et humide.', {}],
        ['La santé', 'Spores allergisantes, irritations respiratoires.', 'Elles peuvent provoquer des allergies.', {}],
        ['Traiter la cause', 'Ventiler, chauffer correctement, traiter le pont thermique ; nettoyer ensuite.', 'On ventile, on chauffe et on traite la cause.', { p: { on: 0 }, h: { t: '50 % HR' } }],
      ],
    },
    {
      id: 'aerer-dix-minutes', t: 'Aérer dix minutes', m: 'aérer fenêtres ouvrir chauffage perte courte durée',
      el: {
        f: ['fenetre', 400, 200, { n: 1, s: 1.3 }],
        h: ['horl', 620, 120, { on: 1 }],
        a: ['fleche', 250, 200, { dx: 100, dy: 0, c: '#4FA3D9', on: 1 }],
      },
      e: [
        ['Court et franc', 'Ouvrir grand quelques minutes renouvelle l’air sans refroidir les murs.', 'Ouvrir en grand quelques minutes suffit.', {}],
        ['Couper le chauffage', 'Fermer le robinet du radiateur sous la fenêtre pendant l’aération.', 'On ferme le radiateur pendant ce temps.', {}],
        ['Pas d’oscillo-battant permanent', 'Une fenêtre entrouverte longtemps refroidit les parois et gaspille.', 'Laisser entrouvert longtemps gaspille la chaleur.', { f: { n: 0.2 } }],
      ],
    },
    {
      id: 'purificateur-air', t: 'Le purificateur d’air', m: 'purificateur air filtre hepa charbon actif débit',
      el: {
        c: ['caiss', 400, 230, { on: 1, s: 1.2 }],
        a: ['fleche', 230, 230, { dx: 100, dy: 0, c: '#8A8178', on: 1 }],
        b: ['fleche', 480, 230, { dx: 100, dy: 0, c: '#4FA3D9', on: 1 }],
        f: ['filt', 400, 360, { n: 0.3 }],
      },
      e: [
        ['Filtrer l’air de la pièce', 'Un ventilateur fait passer l’air à travers un filtre très fin (HEPA) et parfois du charbon actif.', 'Il filtre l’air de la pièce.', {}],
        ['Ses limites', 'Il ne renouvelle pas l’air : pas d’effet sur le CO₂ ni l’humidité.', 'Il ne remplace pas l’aération.', {}],
        ['Entretien', 'Filtres à remplacer régulièrement.', 'Les filtres se changent régulièrement.', { f: { n: 0.9, a: 1 } }],
      ],
    },
    {
      id: 'humidite-ideale', t: 'L’humidité idéale', m: 'humidité relative 40 60 % confort acariens sécheresse',
      el: {
        g: ['graph', 400, 210, { w: 460, h: 220, pts: [0.2, 0.7, 0.95, 0.95, 0.7, 0.2], xl: 'HR %', yl: 'confort' }],
        h: ['multi', 700, 380, { t: '50 %' }],
        x: ['goutte', 100, 380, { on: 1 }],
      },
      e: [
        ['Trop sec', 'Sous 30 % : muqueuses irritées, électricité statique.', 'Trop sec, la gorge et les yeux s’irritent.', { g: { m: 0.1 } }],
        ['La zone confortable', 'Entre 40 et 60 % environ.', 'L’idéal est entre 40 et 60 %.', { g: { m: 0.5 } }],
        ['Trop humide', 'Au-delà : acariens, moisissures, condensation.', 'Trop humide, les acariens et moisissures se développent.', { g: { m: 0.9 } }],
      ],
    },
    {
      id: 'ventilation-chantier-renovation', t: 'Rénover sans oublier la ventilation', m: 'rénovation fenêtres étanches ventilation humidité',
      el: {
        m: ['maison', 400, 240, { w: 420, h: 240, n: 0.6 }],
        f: ['fenetre', 280, 230, { n: 0 }],
        v: ['caiss', 520, 150, { on: 0 }],
        h: ['multi', 680, 300, { t: '75 % HR' }],
      },
      e: [
        ['Le piège', 'Changer les fenêtres supprime les fuites d’air qui ventilaient le logement.', 'Des fenêtres neuves ferment les entrées d’air naturelles.', {}],
        ['La conséquence', 'Humidité qui monte, condensation, moisissures.', 'L’humidité monte et des moisissures peuvent apparaître.', { h: { a: 1 } }],
        ['La solution', 'Prévoir entrées d’air et ventilation mécanique adaptées.', 'On installe une ventilation adaptée.', { v: { on: 1 }, h: { a: 0, t: '55 % HR' } }],
      ],
    },
    {
      id: 'filtres-vmc-encrasse', t: 'Des filtres sales dégradent l’air', m: 'filtre vmc double flux encrassé changement qualité air',
      el: {
        d: ['df', 400, 230, { on: 1 }],
        f: ['filt', 220, 230, { n: 0.9 }],
        a: ['ga', [100, 230, 170, 230], { c: 'neuf', v: 0.3 }],
      },
      e: [
        ['Le filtre se charge', 'Un filtre colmaté réduit le débit d’air neuf.', 'Un filtre sale laisse passer moins d’air.', { f: { a: 1 } }],
        ['Il peut même polluer', 'Humide et chargé, il peut favoriser des développements microbiens.', 'Un vieux filtre peut même salir l’air.', {}],
        ['Changer', 'Remplacement régulier, plus souvent en zone urbaine ou pollinique.', 'On change les filtres régulièrement.', { f: { a: 0, n: 0.1 }, a: { v: 1 } }],
      ],
    },
    {
      id: 'pollens', t: 'Les pollens', m: 'pollens allergie filtre insufflation saison',
      el: {
        a: ['arbre', 180, 260, {}],
        p: ['part', 360, 200, { on: 1, w: 140, h: 80, n: 0.5, c: '#E8C547' }],
        f: ['filt', 560, 230, { n: 0.3 }],
        m: ['maison', 690, 230, { w: 140, h: 120, n: 0.3 }],
      },
      e: [
        ['Une pollution extérieure', 'Les pollens entrent par les fenêtres et les entrées d’air.', 'Les pollens entrent dans la maison.', {}],
        ['Filtrer l’air neuf', 'Une ventilation avec filtre fin sur l’air neuf les arrête.', 'Un bon filtre les arrête.', { p: { n: 0.2 } }],
        ['Aérer au bon moment', 'En saison, aérer plutôt tôt le matin ou après la pluie.', 'On aère tôt le matin ou après la pluie.', {}],
      ],
    },
    {
      id: 'monoxyde-chauffage-appoint', t: 'Le chauffage d’appoint au pétrole', m: 'poêle pétrole appoint monoxyde co2 humidité ventilation',
      el: {
        c: ['chaud', 300, 280, { on: 1, k: 'fioul', s: 0.5 }],
        g: ['gaz', 300, 160, { on: 1, n: 0.5, c: '#5F5750', t: 'Combustion' }],
        d: ['detect', 580, 160, { on: 1, k: 'CO' }],
      },
      e: [
        ['Les fumées dans la pièce', 'Sans conduit, tous les produits de combustion restent dans la pièce.', 'Ses fumées restent dans la pièce.', {}],
        ['Les risques', 'CO₂, humidité, monoxyde de carbone en cas de mauvaise combustion.', 'Il peut produire du monoxyde de carbone.', { d: { a: 1 } }],
        ['Usage limité', 'Usage occasionnel, pièce aérée, jamais la nuit dans une chambre.', 'À utiliser rarement, pièce aérée.', { d: { a: 0 } }],
      ],
    },
    {
      id: 'mesure-qai-capteurs', t: 'Mesurer la qualité de l’air', m: 'capteur qualité air co2 cov pm température humidité',
      el: {
        e: ['ecran', 400, 180, { t: 'CO₂ 650 ppm' }],
        a: ['cadran', 200, 330, { n: 0.3, t: 'CO₂' }],
        b: ['cadran', 400, 330, { n: 0.2, t: 'COV' }],
        c: ['multi', 600, 330, { t: '48 % HR' }],
      },
      e: [
        ['Plusieurs grandeurs', 'CO₂, humidité, COV, particules : chacune renseigne sur une cause.', 'Plusieurs mesures renseignent sur l’air.', {}],
        ['Des capteurs inégaux', 'Les capteurs bon marché de COV ou CO₂ estimé sont peu fiables.', 'Tous les capteurs ne se valent pas.', {}],
        ['Interpréter', 'Suivre l’évolution dans le temps plutôt qu’une valeur isolée.', 'On regarde surtout l’évolution.', {}],
      ],
    },
    {
      id: 'air-garage-communication', t: 'Le garage attenant', m: 'garage attenant gaz échappement porte étanche ventilation',
      el: {
        g: ['piece', 220, 240, { w: 280, h: 240, t: 'Garage' }],
        h: ['piece', 560, 240, { w: 320, h: 240, t: 'Maison' }],
        x: ['gaz', 220, 200, { on: 1, n: 0.4, c: '#5F5750' }],
        p: ['fleche', 330, 240, { dx: 120, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Une source de pollution', 'Gaz d’échappement, carburants, solvants stockés.', 'Le garage contient voitures et produits.', {}],
        ['Ne pas les aspirer', 'Une VMC peut aspirer l’air du garage vers la maison via une porte non étanche.', 'La ventilation peut attirer cet air dans la maison.', {}],
        ['Séparer', 'Porte étanche, ventilation propre au garage.', 'On rend la porte étanche et on ventile le garage.', { p: { on: 0 } }],
      ],
    },
    {
      id: 'ventilation-chambre-nuit', t: 'Bien dormir : l’air de la chambre', m: 'chambre nuit co2 porte fermée ventilation sommeil',
      el: {
        c: ['piece', 400, 240, { w: 360, h: 260, t: 'Chambre' }],
        p: ['perso', 400, 300, { n: 0.5 }],
        a: ['cadran', 660, 180, { n: 0.6, t: '1 400 ppm' }],
        b: ['bouche', 400, 120, { on: 1, k: 'ins' }],
      },
      e: [
        ['Porte fermée', 'Porte close et sans entrée d’air, le CO₂ monte pendant la nuit.', 'Porte fermée, l’air s’appauvrit la nuit.', { a: { a: 1 } }],
        ['Le transfert d’air', 'Entrée d’air dans la chambre et passage sous la porte assurent le renouvellement.', 'Une entrée d’air et un passage sous la porte suffisent.', { a: { a: 0, n: 0.35, t: '900 ppm' } }],
        ['Température', 'Une chambre autour de 17-18 °C favorise le sommeil.', 'Une chambre fraîche aide à bien dormir.', {}],
      ],
    },
  ],
};
