// Rubrique : chauffage par air et grands volumes.
export default {
  id: 'chauffageAir',
  titre: 'Chauffage par air',
  icone: 'fan',
  resume: 'Aérothermes, rayonnants, générateurs d’air chaud, déstratification, rideaux d’air.',
  fiches: [
    {
      id: 'chair-aerotherme', t: 'L’aérotherme', m: 'aérotherme eau chaude ventilateur atelier batterie',
      el: {
        a: ['boite', 300, 160, { w: 140, h: 100, t: 'Aérotherme' }],
        v: ['vent', 300, 160, { on: 1 }],
        f: ['fleche', 300, 220, { dx: 0, dy: 140, c: '#E67E22', on: 1 }],
        t: ['tu', [380, 160, 680, 160], { c: 'ch', v: 1 }],
      },
      e: [
        ['Le principe', 'Un ventilateur souffle l’air à travers une batterie chaude.', 'Un ventilateur pousse l’air sur un radiateur.', {}],
        ['L’usage', 'Ateliers, entrepôts, garages.', 'Pour les ateliers et entrepôts.', {}],
        ['La relance', 'Chauffe vite, mais l’air chaud monte.', 'Il chauffe vite.', {}],
      ],
    },
    {
      id: 'chair-generateur-air-chaud', t: 'Le générateur d’air chaud', m: 'générateur air chaud gaz combustion échangeur hangar',
      el: {
        g: ['boite', 260, 260, { w: 180, h: 200, t: 'Générateur' }],
        f: ['flam', 260, 320, { on: 1 }],
        a: ['ga', [350, 180, 680, 180], { c: 'so', v: 1 }],
        c: ['chem', 200, 100, { on: 1 }],
      },
      e: [
        ['Direct au gaz', 'Un brûleur chauffe un échangeur traversé par l’air.', 'Un brûleur chauffe l’air directement.', {}],
        ['Les fumées', 'Elles sont évacuées séparément par un conduit.', 'Les fumées partent par un conduit.', {}],
        ['L’entretien', 'Échangeur vérifié : une fissure enverrait des fumées dans l’air soufflé.', 'On vérifie l’échangeur contre les fuites.', {}],
      ],
    },
    {
      id: 'chair-tubes-radiants', t: 'Les tubes radiants', m: 'tubes radiants rayonnement gaz grande hauteur hangar',
      el: {
        t: ['boite', 400, 100, { w: 440, h: 30, t: '' }],
        f: ['flam', 220, 100, { on: 1 }],
        r: ['onda', 400, 220, { on: 1 }],
        p: ['perso', 400, 340, { n: 0.6 }],
      },
      e: [
        ['Le rayonnement', 'Un tube chaud rayonne vers le sol et les personnes.', 'Le tube chauffe comme le soleil.', {}],
        ['Grandes hauteurs', 'L’air n’a pas besoin d’être chauffé partout.', 'Pas besoin de chauffer tout l’air.', {}],
        ['Le confort', 'Température ressentie supérieure à celle de l’air : consigne d’air abaissée.', 'On a chaud même si l’air reste frais.', { r: { on: 0 } }],
      ],
    },
    {
      id: 'chair-panneaux-rayonnants-eau', t: 'Les panneaux rayonnants à eau', m: 'panneaux rayonnants eau chaude plafond gymnase atelier',
      el: {
        p: ['boite', 400, 100, { w: 400, h: 30, t: '' }],
        t: ['tu', [200, 60, 600, 60], { c: 'ch', v: 1 }],
        r: ['onda', 400, 220, { on: 1 }],
        s: ['sol', 400, 380, { w: 500 }],
      },
      e: [
        ['Le principe', 'De l’eau chaude circule dans des panneaux au plafond.', 'De l’eau chaude passe dans des panneaux en hauteur.', {}],
        ['Le rayonnement', 'Ils chauffent le sol et les occupants.', 'Ils chauffent le sol et les gens.', {}],
        ['Le silence', 'Pas de ventilateur, pas de bruit.', 'Ils ne font aucun bruit.', {}],
      ],
    },
    {
      id: 'chair-stratification', t: 'La stratification', m: 'stratification air chaud plafond grande hauteur pertes toiture',
      el: {
        p: ['piece', 400, 230, { w: 400, h: 320, t: '' }],
        a: ['thermo', 640, 100, { n: 30 }],
        b: ['thermo', 640, 360, { n: 15 }],
      },
      e: [
        ['L’air chaud monte', 'Il s’accumule sous la toiture.', 'L’air chaud reste en haut.', {}],
        ['L’écart', 'Plusieurs degrés de plus en haut qu’au sol.', 'Il fait bien plus chaud en haut.', {}],
        ['Les pertes', 'La toiture perd beaucoup plus de chaleur.', 'Le toit perd beaucoup de chaleur.', {}],
      ],
    },
    {
      id: 'chair-destratificateur', t: 'Le déstratificateur', m: 'déstratificateur ventilateur plafond ramener air chaud économie',
      el: {
        v: ['vent', 400, 100, { on: 1 }],
        f: ['fleche', 400, 140, { dx: 0, dy: 180, c: '#E67E22', on: 1 }],
        p: ['piece', 400, 240, { w: 400, h: 320, t: '' }],
      },
      e: [
        ['Ramener', 'Un ventilateur au plafond renvoie l’air chaud vers le bas.', 'Un ventilateur renvoie l’air chaud en bas.', {}],
        ['L’homogénéité', 'Température plus uniforme du sol au plafond.', 'La température devient plus égale.', {}],
        ['Le gain', 'Moins de pertes en toiture, chauffage réduit.', 'On chauffe moins.', {}],
      ],
    },
    {
      id: 'chair-rideau-air', t: 'Le rideau d’air', m: 'rideau air porte entrée magasin froid ouverture',
      el: {
        r: ['boite', 400, 90, { w: 240, h: 40, t: 'Rideau' }],
        f: ['fleche', 400, 110, { dx: 0, dy: 220, c: '#E67E22', on: 1 }],
        p: ['boite', 400, 240, { w: 240, h: 300, t: '' }],
        a: ['fleche', 160, 260, { dx: 100, dy: 0, c: '#3498DB', on: 1 }],
      },
      e: [
        ['La barrière', 'Un flux d’air vertical limite l’entrée d’air froid.', 'Un mur d’air arrête le froid.', {}],
        ['Le réglage', 'Vitesse adaptée à la hauteur de la porte.', 'La vitesse dépend de la porte.', {}],
        ['L’asservissement', 'Fonctionne seulement quand la porte est ouverte.', 'Il marche seulement porte ouverte.', {}],
      ],
    },
    {
      id: 'chair-soufflage-vitesse', t: 'Souffler sans courant d’air', m: 'soufflage vitesse portée diffuseur confort courant air',
      el: {
        b: ['bouche', 300, 100, { on: 1 }],
        f: ['fleche', 300, 140, { dx: 200, dy: 120, c: '#E67E22', on: 1 }],
        p: ['perso', 560, 320, { n: 0.6 }],
      },
      e: [
        ['La portée', 'L’air soufflé doit atteindre la zone sans gêner.', 'L’air doit arriver sans gêner.', {}],
        ['La vitesse', 'Faible vitesse dans la zone occupée.', 'L’air doit être lent là où on est.', {}],
        ['Le diffuseur', 'Choisir le bon diffuseur selon la hauteur.', 'On choisit la bonne grille.', {}],
      ],
    },
    {
      id: 'chair-recyclage-air-neuf', t: 'Recyclage et air neuf', m: 'recyclage air neuf mélange caisson registres économie',
      el: {
        c: ['caiss', 400, 230, { on: 1 }],
        a: ['ga', [120, 160, 340, 160], { c: 'neuf', v: 1 }],
        r: ['ga', [680, 300, 460, 300], { c: 'ex', v: 1 }],
        g: ['reg', 220, 160, { n: 0.3 }],
      },
      e: [
        ['Le recyclage', 'Une part de l’air intérieur est réutilisée.', 'On réutilise une partie de l’air.', {}],
        ['L’air neuf', 'Juste ce qu’il faut pour l’hygiène.', 'On ajoute juste l’air neuf nécessaire.', {}],
        ['L’économie', 'Moins d’air froid à réchauffer.', 'Moins d’air froid à chauffer.', {}],
      ],
    },
    {
      id: 'chair-hauteur-installation', t: 'La hauteur des appareils', m: 'hauteur installation aérotherme rayonnant puissance efficacité',
      el: {
        a: ['boite', 260, 90, { w: 120, h: 50, t: '' }],
        b: ['boite', 540, 200, { w: 120, h: 50, t: '' }],
        p: ['perso', 400, 360, { n: 0.6 }],
        s: ['sol', 400, 400, { w: 500 }],
      },
      e: [
        ['Trop haut', 'L’air chaud n’atteint pas le sol.', 'Trop haut, la chaleur ne descend pas.', { a: { a: 1 } }],
        ['Trop bas', 'Courant d’air gênant, obstacle pour les engins.', 'Trop bas, ça gêne.', { a: { a: 0 }, b: { a: 1 } }],
        ['Le bon compromis', 'Hauteur recommandée par le fabricant.', 'On suit la notice.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'chair-chauffage-par-zones', t: 'Chauffer seulement les postes', m: 'chauffage zones postes travail grand volume local localisé',
      el: {
        p: ['piece', 400, 230, { w: 480, h: 300, t: '' }],
        a: ['perso', 260, 300, { n: 0.5 }],
        r: ['onda', 260, 200, { on: 1 }],
        b: ['boite', 560, 300, { w: 120, h: 80, t: 'Stock' }],
      },
      e: [
        ['Le constat', 'Dans un grand bâtiment, seuls quelques postes sont occupés.', 'Peu d’endroits sont vraiment occupés.', {}],
        ['Le rayonnement local', 'Chauffer seulement les zones de travail.', 'On chauffe seulement là où on travaille.', {}],
        ['Le reste', 'Le stockage reste en hors gel.', 'Le reste est juste protégé du gel.', {}],
      ],
    },
    {
      id: 'chair-gymnase', t: 'Chauffer un gymnase', m: 'gymnase chauffage rayonnant ventilation occupation intermittente',
      el: {
        p: ['piece', 400, 240, { w: 480, h: 300, t: 'Gymnase' }],
        r: ['boite', 400, 120, { w: 300, h: 30, t: '' }],
        h: ['horl', 640, 380, { on: 1 }],
      },
      e: [
        ['Une occupation variable', 'Créneaux d’utilisation, salle souvent vide.', 'La salle est souvent vide.', {}],
        ['Les solutions', 'Rayonnement ou air pulsé avec programmation.', 'On chauffe selon les horaires.', {}],
        ['La température', 'Une température modérée suffit pour le sport.', 'Pour le sport, pas besoin de chauffer fort.', {}],
      ],
    },
    {
      id: 'chair-filtres-aerotherme', t: 'Entretenir un aérotherme', m: 'entretien aérotherme batterie poussière purge moteur',
      el: {
        a: ['boite', 300, 200, { w: 160, h: 120, t: 'Aérotherme' }],
        p: ['part', 300, 200, { on: 1, c: '#7F8C8D' }],
        u: ['purg', 460, 140, { on: 1 }],
      },
      e: [
        ['La batterie', 'Poussière et graisses réduisent l’échange.', 'La poussière bloque la chaleur.', {}],
        ['Le nettoyage', 'Soufflage ou aspiration de la batterie.', 'On nettoie la batterie.', { p: { on: 0 } }],
        ['La purge', 'Purger l’air en partie haute.', 'On purge l’air.', {}],
      ],
    },
    {
      id: 'chair-serre-horticole', t: 'Chauffer une serre', m: 'serre horticole chauffage écran thermique humidité',
      el: {
        s: ['boite', 400, 240, { w: 440, h: 240, t: 'Serre' }],
        t: ['tu', [200, 340, 600, 340], { c: 'ch', v: 1 }],
        e: ['pl', 400, 140, { w: 400, n: 0.2 }],
      },
      e: [
        ['Les pertes', 'Le vitrage perd beaucoup, surtout la nuit.', 'Une serre perd beaucoup de chaleur la nuit.', {}],
        ['L’écran thermique', 'Un écran tiré la nuit réduit fortement les pertes.', 'Un rideau la nuit garde la chaleur.', {}],
        ['Le chauffage bas', 'Tubes près des cultures pour chauffer où il faut.', 'On chauffe près des plantes.', {}],
      ],
    },
    {
      id: 'chair-hors-gel-local', t: 'Le hors gel d’un local', m: 'hors gel local entrepôt température minimale canalisations',
      el: {
        p: ['piece', 400, 230, { w: 420, h: 260, t: '' }],
        t: ['thermo', 620, 160, { n: 5 }],
        c: ['tu', [220, 330, 580, 330], { c: 'ef', v: 1 }],
      },
      e: [
        ['Le but', 'Seulement éviter le gel des réseaux et des stocks.', 'On évite juste que ça gèle.', {}],
        ['La consigne', 'Quelques degrés positifs suffisent.', 'Quelques degrés suffisent.', {}],
        ['L’économie', 'Beaucoup moins cher que le maintien en confort.', 'Ça coûte bien moins cher.', {}],
      ],
    },
    {
      id: 'chair-humidite-air-chaud', t: 'L’air chaud assèche', m: 'air chaud humidité relative sécheresse confort',
      el: {
        a: ['boite', 260, 200, { w: 140, h: 100, t: 'Air chaud' }],
        h: ['humi', 520, 200, { on: 1, n: 0.25 }],
        p: ['perso', 520, 340, { n: 0.6 }],
      },
      e: [
        ['Le phénomène', 'L’air froid extérieur réchauffé devient sec.', 'L’air réchauffé devient sec.', {}],
        ['Les effets', 'Gorge sèche, électricité statique.', 'Gorge sèche et décharges.', {}],
        ['Limiter', 'Ne pas surchauffer, limiter l’air neuf au besoin.', 'On évite de trop chauffer.', {}],
      ],
    },
  ],
};
