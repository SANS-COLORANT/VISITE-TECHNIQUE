// Rubrique : calculs et unités du métier.
export default {
  id: 'calculsMetier',
  titre: 'Calculs et unités',
  icone: 'calculator',
  resume: 'kW et kWh, débits, ΔT, pressions, conversions et ordres de grandeur.',
  fiches: [
    {
      id: 'kw-kwh', t: 'kW ou kWh', m: 'kw kwh puissance énergie différence durée',
      el: {
        a: ['jauge', 260, 160, { w: 220, n: 0.5, t: '2 kW' }],
        h: ['horl', 520, 160, { on: 1 }],
        b: ['cptE', 400, 330, { t: '6 kWh' }],
      },
      e: [
        ['La puissance', 'Le kW mesure une puissance : ce que l’appareil fournit à un instant.', 'Le kW, c’est la force de l’appareil.', {}],
        ['L’énergie', 'Le kWh mesure l’énergie : puissance multipliée par la durée.', 'Le kWh, c’est ce qu’il consomme dans le temps.', {}],
        ['Exemple', 'E = P × t : 2 kW × 3 h = 6 kWh.', 'Un appareil de 2 kW allumé 3 heures consomme 6 kWh.', {}],
      ],
    },
    {
      id: 'formule-puissance-eau', t: 'Calculer une puissance sur l’eau', m: 'puissance débit delta t 1,16 formule calcul',
      el: {
        t: ['tu', [100, 200, 700, 200], { c: 'ch', v: 1 }],
        r: ['tu', [700, 300, 100, 300], { c: 'fr', v: 1 }],
        d: ['debm', 400, 250, { on: 1, t: '1 000 L/h' }],
        x: ['boite', 400, 400, { w: 320, h: 40, t: 'P = 1,16 × Q × ΔT' }],
      },
      e: [
        ['La formule', 'Puissance (W) ≈ 1,16 × débit (L/h) × écart de température (K).', 'La puissance dépend du débit et de l’écart de température.', {}],
        ['Exemple', '1 000 L/h avec 10 K d’écart transportent environ 11,6 kW.', '1 000 litres par heure avec 10 degrés d’écart font environ 11,6 kW.', {}],
        ['L’utiliser', 'Vérifier une puissance réelle avec un débit et deux températures.', 'On vérifie la puissance réelle avec trois mesures.', {}],
      ],
    },
    {
      id: 'unites-pression', t: 'Les unités de pression', m: 'bar pascal mbar mce mètre colonne eau conversion',
      el: {
        a: ['mano', 200, 200, { n: 1, mx: 4, t: 'bar' }],
        b: ['boite', 460, 160, { w: 220, h: 40, t: '1 bar = 100 kPa' }],
        c: ['boite', 460, 260, { w: 220, h: 40, t: '1 bar ≈ 10 mCE' }],
        d: ['boite', 460, 360, { w: 220, h: 40, t: '1 mbar = 100 Pa' }],
      },
      e: [
        ['Le bar', 'Unité courante en hydraulique.', 'Le bar est l’unité la plus courante.', {}],
        ['Le mètre de colonne d’eau', 'Pratique pour les pompes et les hauteurs : 10 m d’eau ≈ 1 bar.', '10 mètres d’eau font environ 1 bar.', {}],
        ['Le pascal', 'En aéraulique et en gaz, on parle en pascals ou mbar.', 'Pour l’air et le gaz, on parle en pascals.', {}],
      ],
    },
    {
      id: 'unites-debit', t: 'Les unités de débit', m: 'débit m3/h l/h l/s conversion',
      el: {
        d: ['debm', 300, 230, { on: 1, t: '3,6 m³/h' }],
        x: ['boite', 560, 160, { w: 220, h: 40, t: '1 L/s = 3,6 m³/h' }],
        y: ['boite', 560, 300, { w: 220, h: 40, t: '1 m³/h = 1 000 L/h' }],
      },
      e: [
        ['m³/h et L/h', 'Un mètre cube par heure vaut mille litres par heure.', 'Un mètre cube, c’est mille litres.', {}],
        ['L/s', 'Un litre par seconde vaut 3,6 m³/h.', 'Un litre par seconde, c’est 3,6 m³ par heure.', {}],
        ['Ne pas mélanger', 'Toujours vérifier l’unité avant de calculer.', 'On vérifie toujours l’unité.', {}],
      ],
    },
    {
      id: 'kelvin-celsius-ecart', t: 'Degrés ou kelvins', m: 'kelvin celsius écart delta t unité',
      el: {
        a: ['thermo', 260, 230, { n: 70 }],
        b: ['thermo', 540, 230, { n: 50 }],
        x: ['boite', 400, 380, { w: 220, h: 40, t: 'ΔT = 20 K' }],
      },
      e: [
        ['Une température', 'On l’exprime en °C.', 'Une température s’exprime en degrés.', {}],
        ['Un écart', 'Un écart s’exprime en kelvins : même taille que le degré.', 'Un écart de 1 degré vaut 1 kelvin.', {}],
        ['Exemple', 'Entre 70 °C et 50 °C, l’écart vaut 20 K.', 'Entre 70 et 50 °C, il y a 20 K d’écart.', {}],
      ],
    },
    {
      id: 'volume-installation', t: 'Estimer le volume d’eau', m: 'volume eau installation litres par kw radiateurs tuyaux',
      el: {
        r: ['rad', 200, 230, { n: 1 }],
        t: ['tu', [260, 300, 700, 300], { c: 'ch', v: 1 }],
        c: ['cpt', 560, 160, { t: '250 L' }],
      },
      e: [
        ['Additionner', 'Volume = générateur + émetteurs + tuyauteries.', 'On additionne l’eau de chaque partie.', {}],
        ['Ordres de grandeur', 'Les catalogues donnent le volume par radiateur et par mètre de tube.', 'Les catalogues donnent les volumes.', {}],
        ['À quoi ça sert', 'Dimensionner le vase, doser un traitement.', 'Cela sert à choisir le vase et doser les produits.', {}],
      ],
    },
    {
      id: 'pourcentage-rendement', t: 'Calculer un rendement', m: 'rendement pourcentage énergie utile consommée calcul',
      el: {
        a: ['jauge', 200, 230, { w: 160, n: 1, t: '100 kWh' }],
        b: ['jauge', 560, 230, { w: 160, n: 0.9, t: '90 kWh' }],
        f: ['fleche', 290, 230, { dx: 180, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Le rapport', 'Rendement = énergie utile / énergie consommée.', 'On divise ce qui sert par ce qui est consommé.', {}],
        ['Exemple', '90 kWh de chaleur pour 100 kWh de gaz : 90 %.', '90 sur 100, c’est 90 %.', {}],
        ['Le COP', 'Pour une PAC, ce rapport dépasse 1 : on parle de COP.', 'Pour une PAC, on dépasse 100 % : c’est le COP.', {}],
      ],
    },
    {
      id: 'section-diametre', t: 'Diamètre et section', m: 'diamètre section surface tuyau carré double débit',
      el: {
        a: ['tu', [100, 160, 700, 160], { c: 'ch', v: 1, w: 10 }],
        b: ['tu', [100, 300, 700, 300], { c: 'ch', v: 1, w: 20 }],
        x: ['txt', 400, 380, { t: '×2 diamètre = ×4 section', s: 14 }],
      },
      e: [
        ['La section', 'La section d’un tube augmente avec le carré du diamètre.', 'Un tuyau deux fois plus large a quatre fois plus de place.', {}],
        ['Conséquence', 'Doubler le diamètre quadruple la section disponible.', 'Il peut faire passer beaucoup plus d’eau.', {}],
        ['Vitesse', 'À même débit, la vitesse est divisée par quatre.', 'À même débit, l’eau va beaucoup moins vite.', { b: { v: 0.25 } }],
      ],
    },
    {
      id: 'dju-calcul', t: 'Comparer deux hivers', m: 'dju degrés jours unifiés correction climatique comparaison',
      el: {
        g: ['graph', 400, 200, { w: 480, h: 200, pts: [0.7, 0.5, 0.8, 0.6] }],
        a: ['cptE', 220, 380, { t: 'kWh / DJU' }],
        th: ['thermo', 620, 380, { n: 5 }],
      },
      e: [
        ['Les DJU', 'Ils mesurent la rigueur de l’hiver.', 'Ils mesurent si l’hiver a été froid.', {}],
        ['Le ratio', 'Consommation divisée par les DJU.', 'On divise la consommation par ce chiffre.', {}],
        ['Comparer', 'Le ratio compare les années indépendamment de la météo.', 'On compare les années sans l’effet de la météo.', {}],
      ],
    },
    {
      id: 'puissance-electrique-calcul', t: 'Calculer une puissance électrique', m: 'puissance électrique tension courant cos phi monophasé triphasé formule',
      el: {
        m: ['multi', 200, 230, { t: '230 V' }],
        p: ['pince', 400, 230, { t: '10 A' }],
        x: ['boite', 620, 230, { w: 180, h: 40, t: '≈ 2,3 kW' }],
      },
      e: [
        ['En monophasé', 'P = U × I × cos φ.', 'La puissance dépend de la tension et du courant.', {}],
        ['En triphasé', 'P = √3 × U × I × cos φ.', 'En triphasé, la formule change un peu.', { x: { t: '≈ 6,9 kW' }, m: { t: '400 V' } }],
        ['Pour une résistance', 'cos φ = 1 : la formule se simplifie.', 'Pour un radiateur, c’est simple.', {}],
      ],
    },
    {
      id: 'ordres-grandeur-maison', t: 'Ordres de grandeur d’une maison', m: 'ordres grandeur consommation maison chauffage ecs kwh',
      el: {
        m: ['maison', 260, 240, { w: 280, h: 220, n: 0.5 }],
        a: ['jauge', 580, 160, { w: 200, n: 0.7, t: 'Chauffage' }],
        b: ['jauge', 580, 260, { w: 200, n: 0.2, t: 'Eau chaude' }],
        c: ['jauge', 580, 360, { w: 200, n: 0.15, t: 'Électricité' }],
      },
      e: [
        ['Le chauffage domine', 'Dans une maison ancienne, le chauffage pèse le plus.', 'Le chauffage est le plus gros poste.', {}],
        ['L’ECS', 'L’eau chaude prend une part croissante dans les maisons isolées.', 'Dans une maison isolée, l’eau chaude compte plus.', {}],
        ['Utiliser', 'Repérer une consommation anormale.', 'Cela aide à repérer une consommation anormale.', {}],
      ],
    },
    {
      id: 'regle-de-trois-pertes', t: 'Estimer des pertes', m: 'pertes calcul u surface delta t déperditions formule',
      el: {
        m: ['mur', 400, 230, { w: 60, h: 300, k: 'brique,iso' }],
        a: ['thermo', 220, 230, { n: 20 }],
        b: ['thermo', 580, 230, { n: 0 }],
        x: ['boite', 400, 410, { w: 260, h: 36, t: 'P = U × S × ΔT' }],
      },
      e: [
        ['La formule', 'Pertes = coefficient U × surface × écart de température.', 'Les pertes dépendent de l’isolation, de la surface et de l’écart.', {}],
        ['Exemple', 'U 0,3 × 50 m² × 20 K = 300 W.', '50 m² de mur bien isolé perdent environ 300 W.', {}],
        ['Comparer', 'Le même mur non isolé perdrait bien plus.', 'Non isolé, il perdrait beaucoup plus.', {}],
      ],
    },
    {
      id: 'conversion-energies', t: 'Convertir les énergies', m: 'conversion énergie m3 gaz litre fioul kg granulés kwh',
      el: {
        a: ['cuve', 200, 260, { n: 0.6, c: 'fi', s: 0.5 }],
        b: ['cpt', 400, 260, { t: 'm³' }],
        c: ['silo', 600, 260, { n: 0.6, s: 0.5 }],
        x: ['txt', 400, 120, { t: 'Tout en kWh', s: 15 }],
      },
      e: [
        ['Ramener en kWh', 'Pour comparer, tout se convertit en kWh.', 'Pour comparer, on convertit tout en kWh.', {}],
        ['Ordres de grandeur', 'Un litre de fioul ≈ 10 kWh ; 1 kg de granulés ≈ 5 kWh.', 'Un litre de fioul vaut environ 10 kWh.', {}],
        ['Utile', 'Comparer des coûts d’énergie différents.', 'Cela permet de comparer les prix.', {}],
      ],
    },
    {
      id: 'debit-air-calcul', t: 'Calculer un débit d’air', m: 'débit air vitesse section m3/h calcul gaine',
      el: {
        g: ['ga', [100, 230, 700, 230], { c: 'neuf', v: 1, w: 60 }],
        a: ['multi', 400, 120, { t: '3 m/s' }],
        x: ['boite', 400, 360, { w: 260, h: 36, t: 'Q = V × S × 3 600' }],
      },
      e: [
        ['Vitesse et section', 'Débit (m³/h) = vitesse (m/s) × section (m²) × 3 600.', 'Le débit d’air dépend de la vitesse et de la taille de la gaine.', {}],
        ['Exemple', '3 m/s dans 0,05 m² ≈ 540 m³/h.', 'Exemple : environ 540 m³ par heure.', {}],
        ['Mesurer', 'La vitesse moyenne se mesure en plusieurs points.', 'On mesure la vitesse en plusieurs points.', {}],
      ],
    },
    {
      id: 'cout-kwh-comparaison', t: 'Comparer le coût du kWh utile', m: 'coût kwh utile rendement cop prix énergie comparer',
      el: {
        a: ['jauge', 260, 160, { w: 220, n: 0.8, t: 'Électrique direct' }],
        b: ['jauge', 260, 260, { w: 220, n: 0.6, t: 'Gaz' }],
        c: ['jauge', 260, 360, { w: 220, n: 0.3, t: 'PAC' }],
        x: ['boite', 600, 260, { w: 180, h: 40, t: 'Prix / rendement' }],
      },
      e: [
        ['Le prix ne suffit pas', 'Un kWh acheté ne donne pas un kWh de chaleur.', 'Le prix seul ne suffit pas.', {}],
        ['Diviser par le rendement', 'Coût utile = prix du kWh / rendement ou COP.', 'On divise le prix par le rendement.', {}],
        ['Résultat', 'Une PAC avec un bon COP produit une chaleur moins chère.', 'Une pompe à chaleur donne souvent la chaleur la moins chère.', { c: { a: 1 } }],
      ],
    },
    {
      id: 'arrondis-marges', t: 'Arrondir et garder des marges', m: 'arrondi marge sécurité calcul précision mesures',
      el: {
        a: ['boite', 260, 230, { w: 180, h: 60, t: '11,63 kW' }],
        b: ['boite', 540, 230, { w: 180, h: 60, t: '≈ 12 kW' }],
        f: ['fleche', 360, 230, { dx: 70, dy: 0, c: '#8A8178', on: 1 }],
      },
      e: [
        ['La précision réelle', 'Les mesures ont une incertitude : inutile d’afficher trop de décimales.', 'Les mesures ne sont jamais parfaites.', {}],
        ['Arrondir', 'Un résultat arrondi est plus honnête et plus lisible.', 'On arrondit pour rester clair.', {}],
        ['Les marges', 'Une marge raisonnable, pas un surdimensionnement systématique.', 'On garde une petite marge, sans exagérer.', {}],
      ],
    },
  ],
};
