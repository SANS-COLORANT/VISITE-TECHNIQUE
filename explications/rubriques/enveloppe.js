// Rubrique : enveloppe du bâtiment (isolants, parois, vitrages).
export default {
  id: 'enveloppe',
  titre: 'Enveloppe et isolation',
  icone: 'building',
  resume: 'Isolants, résistance thermique, pare-vapeur, vitrages, toitures et planchers.',
  fiches: [
    {
      id: 'lambda-isolant', t: 'La conductivité d’un isolant', m: 'lambda conductivité thermique isolant w/m.k comparaison',
      el: {
        a: ['mur', 220, 230, { w: 60, h: 260, k: 'beton' }],
        b: ['mur', 400, 230, { w: 60, h: 260, k: 'bois' }],
        c: ['mur', 580, 230, { w: 60, h: 260, k: 'iso' }],
        la: ['txt', 220, 390, { t: 'Béton', s: 13 }],
        lc: ['txt', 580, 390, { t: 'Isolant', s: 13 }],
      },
      e: [
        ['Le lambda', 'La conductivité λ mesure la facilité avec laquelle la chaleur traverse un matériau.', 'Chaque matériau laisse plus ou moins passer la chaleur.', {}],
        ['Petit lambda, bon isolant', 'Un isolant a un λ très faible, le béton un λ élevé.', 'Plus le chiffre est petit, mieux le matériau isole.', { c: { a: 1 } }],
        ['L’air immobile', 'Les isolants piègent de l’air ou un gaz immobile.', 'Les isolants enferment de l’air immobile.', { c: { a: 0 } }],
      ],
    },
    {
      id: 'resistance-thermique-r', t: 'La résistance thermique R', m: 'résistance thermique r épaisseur lambda m2.k/w',
      el: {
        a: ['mur', 260, 230, { w: 40, h: 260, k: 'iso' }],
        b: ['mur', 540, 230, { w: 120, h: 260, k: 'iso' }],
        x: ['boite', 400, 400, { w: 240, h: 40, t: 'R = épaisseur / λ' }],
      },
      e: [
        ['Épaisseur et lambda', 'R = épaisseur divisée par la conductivité.', 'La résistance dépend de l’épaisseur et du matériau.', {}],
        ['Plus épais, mieux', 'Doubler l’épaisseur double la résistance.', 'Deux fois plus épais isole deux fois mieux.', { b: { a: 1 } }],
        ['Les rendements décroissants', 'Le gain des derniers centimètres diminue : viser le bon compromis.', 'Au-delà d’une certaine épaisseur, le gain devient faible.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'pare-vapeur', t: 'Le pare-vapeur', m: 'pare-vapeur frein vapeur condensation isolant côté chaud',
      el: {
        m: ['mur', 400, 230, { w: 160, h: 300, k: 'platre,iso,brique' }],
        g: ['goutte', 420, 230, { on: 1 }],
        a: ['fleche', 200, 230, { dx: 100, dy: 0, c: '#4FA3D9', on: 1, t: 'Vapeur' }],
      },
      e: [
        ['La vapeur migre', 'La vapeur d’eau intérieure traverse les parois vers l’extérieur plus froid.', 'L’humidité de la maison traverse les murs.', {}],
        ['La condensation dans l’isolant', 'En se refroidissant, elle peut condenser dans l’isolant et le dégrader.', 'Elle peut se transformer en eau dans l’isolant.', { g: { a: 1 } }],
        ['Côté chaud', 'Un pare-vapeur ou frein-vapeur continu côté intérieur la bloque.', 'Une membrane côté intérieur la bloque.', { g: { on: 0 }, a: { on: 0 } }],
      ],
    },
    {
      id: 'double-triple-vitrage', t: 'Double ou triple vitrage', m: 'double triple vitrage uw argon faible émissivité',
      el: {
        a: ['fenetre', 260, 230, { n: 0 }],
        b: ['fenetre', 540, 230, { n: 0 }],
        la: ['txt', 260, 360, { t: 'Double', s: 14 }],
        lb: ['txt', 540, 360, { t: 'Triple', s: 14 }],
      },
      e: [
        ['Des lames de gaz', 'Entre les verres, une lame d’argon isole ; une couche faiblement émissive renvoie la chaleur.', 'Un gaz entre les vitres isole.', {}],
        ['Triple', 'Meilleure isolation mais plus lourd et laisse entrer un peu moins de soleil.', 'Le triple isole mieux mais est plus lourd.', { b: { a: 1 } }],
        ['Le choix', 'Selon l’orientation et le climat : le double performant suffit souvent.', 'Un bon double vitrage suffit souvent.', { b: { a: 0 } }],
      ],
    },
    {
      id: 'isolation-toiture-sarking', t: 'Isoler une toiture par l’extérieur', m: 'sarking isolation toiture extérieur rampants',
      el: {
        m: ['maison', 400, 260, { w: 440, h: 240, n: 0.5 }],
        i: ['mur', 400, 120, { w: 360, h: 24, k: 'iso' }],
        s: ['soleil', 700, 80, { on: 1 }],
      },
      e: [
        ['Par-dessus la charpente', 'Panneaux isolants posés sur les chevrons, sous la couverture.', 'L’isolant est posé par-dessus la charpente.', {}],
        ['Avantages', 'Pas de pont thermique au droit des chevrons, charpente visible à l’intérieur.', 'Pas de perte de place à l’intérieur.', {}],
        ['Quand', 'Au moment de refaire la couverture.', 'On le fait quand on refait le toit.', {}],
      ],
    },
    {
      id: 'isolation-plancher-bas', t: 'Isoler le plancher bas', m: 'isolation plancher bas sous-sol vide sanitaire flocage',
      el: {
        m: ['maison', 400, 200, { w: 440, h: 200, n: 0.5 }],
        p: ['pl', 400, 300, { w: 440, n: 0.1 }],
        i: ['mur', 400, 320, { w: 440, h: 24, k: 'iso' }],
        th: ['thermo', 680, 380, { n: 10 }],
      },
      e: [
        ['Le sol froid', 'Au-dessus d’un sous-sol ou d’un vide sanitaire, le plancher est froid aux pieds.', 'Un plancher au-dessus d’une cave est froid.', {}],
        ['Isoler en sous-face', 'Panneaux ou flocage sous le plancher, depuis le sous-sol.', 'On isole par en dessous, depuis la cave.', {}],
        ['Confort immédiat', 'Pieds au chaud, moins de pertes.', 'Le confort est tout de suite meilleur.', {}],
      ],
    },
    {
      id: 'inertie-mur-epais', t: 'Murs lourds et confort d’été', m: 'inertie lourde mur épais déphasage été confort',
      el: {
        m: ['mur', 400, 230, { w: 140, h: 280, k: 'pierre' }],
        s: ['soleil', 140, 90, { on: 1 }],
        g: ['graph', 640, 230, { w: 200, h: 160, pts: [0.2, 0.8, 0.2], pts2: [0.4, 0.5, 0.4] }],
      },
      e: [
        ['Un tampon', 'Les murs lourds absorbent la chaleur du jour.', 'Les murs épais absorbent la chaleur.', {}],
        ['Le déphasage', 'La chaleur traverse avec plusieurs heures de retard, amortie.', 'La chaleur arrive avec beaucoup de retard.', {}],
        ['La nuit', 'Une ventilation nocturne décharge les murs : le lendemain reste frais.', 'Aérer la nuit rafraîchit les murs.', {}],
      ],
    },
    {
      id: 'isolant-biosource', t: 'Les isolants biosourcés', m: 'isolant biosourcé fibre bois ouate cellulose chanvre déphasage',
      el: {
        a: ['mur', 260, 230, { w: 80, h: 260, k: 'bois' }],
        b: ['arbre', 520, 260, {}],
        x: ['boite', 400, 400, { w: 220, h: 40, t: 'Fibre de bois' }],
      },
      e: [
        ['Des matières végétales', 'Fibre de bois, ouate de cellulose, chanvre, paille.', 'Des isolants d’origine végétale.', {}],
        ['Le confort d’été', 'Plus denses, ils ralentissent la chaleur en été.', 'Ils protègent mieux de la chaleur en été.', {}],
        ['La vapeur', 'Ils gèrent bien l’humidité, avec un frein-vapeur adapté.', 'Ils régulent bien l’humidité.', {}],
      ],
    },
    {
      id: 'tassement-isolant-combles', t: 'L’isolant qui se tasse', m: 'tassement isolant soufflé combles épaisseur perte',
      el: {
        p: ['pl', 400, 330, { w: 560, n: 0.1 }],
        i: ['mur', 400, 290, { w: 560, h: 60, k: 'iso' }],
        x: ['boite', 400, 150, { w: 220, h: 40, t: 'Épaisseur réelle ?' }],
      },
      e: [
        ['Avec le temps', 'Un isolant mal posé ou piétiné perd de l’épaisseur.', 'Un isolant écrasé isole moins.', {}],
        ['Vérifier', 'Mesurer l’épaisseur réelle à plusieurs endroits.', 'On mesure l’épaisseur à plusieurs endroits.', { i: { h: 30 } }],
        ['Compléter', 'Ajouter une couche plutôt que tout refaire.', 'On ajoute une couche si nécessaire.', { i: { h: 70 } }],
      ],
    },
    {
      id: 'coffre-volet-roulant', t: 'Le coffre de volet roulant', m: 'coffre volet roulant fuite air pont thermique isolation',
      el: {
        f: ['fenetre', 400, 270, { n: 0 }],
        c: ['boite', 400, 140, { w: 200, h: 50, t: 'Coffre' }],
        a: ['fleche', 600, 140, { dx: -100, dy: 0, c: '#4FA3D9', on: 1 }],
      },
      e: [
        ['Une faiblesse', 'Les anciens coffres intérieurs laissent passer l’air froid.', 'Les vieux coffres de volet laissent passer l’air.', {}],
        ['Isoler et étancher', 'Isolant dans le coffre et joints sur la trappe.', 'On isole et on rend le coffre étanche.', { a: { on: 0 } }],
        ['En rénovation', 'Coffre extérieur ou monobloc isolé lors du changement de fenêtre.', 'À changer en même temps que la fenêtre.', {}],
      ],
    },
    {
      id: 'mesure-etancheite-air', t: 'Mesurer l’étanchéité à l’air', m: 'test infiltrométrie porte soufflante n50 q4',
      el: {
        m: ['maison', 400, 240, { w: 440, h: 260, n: 0.4 }],
        v: ['vent', 260, 280, { on: 1 }],
        e: ['ecran', 650, 120, { t: 'Q4 = 0,6' }],
      },
      e: [
        ['La porte soufflante', 'Un ventilateur dans une porte met le logement en dépression.', 'Un ventilateur aspire l’air de la maison.', {}],
        ['Mesurer la fuite', 'Le débit nécessaire pour tenir la dépression mesure les fuites.', 'On mesure combien d’air rentre par les fuites.', {}],
        ['Localiser', 'Pendant l’essai, on repère les fuites à la main, à la fumée ou à la caméra thermique.', 'On repère où l’air rentre.', {}],
      ],
    },
    {
      id: 'protection-solaire-vitrage', t: 'Le facteur solaire', m: 'facteur solaire vitrage g transmission apports été hiver',
      el: {
        s: ['soleil', 140, 90, { on: 1 }],
        f: ['fenetre', 400, 230, { n: 0 }],
        a: ['fleche', 200, 130, { dx: 180, dy: 80, c: '#F2A23A', on: 1 }],
        b: ['jauge', 640, 230, { w: 160, n: 0.6, t: 'g = 0,6' }],
      },
      e: [
        ['Ce qui passe', 'Le facteur solaire g est la part de l’énergie solaire qui traverse le vitrage.', 'Il indique combien de chaleur solaire entre.', {}],
        ['Hiver', 'Au sud, un g élevé apporte de la chaleur gratuite.', 'En hiver, c’est de la chaleur gratuite.', {}],
        ['Été', 'Protéger par des stores ou choisir un g plus faible sur les façades exposées.', 'En été, il faut se protéger.', { b: { n: 0.3, t: 'g = 0,3' } }],
      ],
    },
    {
      id: 'isolation-reseaux-greniers', t: 'Les réseaux dans les combles', m: 'gaines tuyaux combles froids isolation pertes gel',
      el: {
        m: ['maison', 400, 260, { w: 480, h: 260, n: 0.5 }],
        g: ['ga', [220, 150, 580, 150], { c: 'vi', v: 1 }],
        th: ['thermo', 680, 100, { n: 2 }],
      },
      e: [
        ['Un lieu froid', 'Gaines et tuyaux passant en combles froids perdent de la chaleur.', 'Les combles sont froids l’hiver.', {}],
        ['Condensation et gel', 'Gaines non isolées : condensation ; tuyaux d’eau : gel.', 'L’eau peut geler ou les gaines goutter.', { g: { a: 1 } }],
        ['Isoler', 'Gaines isolées et tuyaux calorifugés, ou passage dans le volume chauffé.', 'On isole gaines et tuyaux.', { g: { a: 0 } }],
      ],
    },
    {
      id: 'isolation-par-exterieur-details', t: 'Les points délicats de l’ITE', m: 'isolation extérieur appuis fenêtres débord toiture ponts',
      el: {
        m: ['mur', 400, 230, { w: 140, h: 320, k: 'brique,iso' }],
        f: ['fenetre', 400, 200, { n: 0 }],
        x: ['boite', 640, 120, { w: 160, h: 40, t: 'Retours' }],
      },
      e: [
        ['Autour des fenêtres', 'Prévoir les retours d’isolant en tableau et des appuis adaptés.', 'L’isolant doit faire le tour des fenêtres.', {}],
        ['En pied et en tête', 'Protection au pied contre les chocs et l’humidité, raccord à la toiture.', 'On soigne le bas et le haut du mur.', {}],
        ['Continuité', 'La continuité de l’isolant évite les ponts thermiques.', 'L’isolant ne doit pas être interrompu.', {}],
      ],
    },
    {
      id: 'ventilation-lame-air-bardage', t: 'La lame d’air ventilée', m: 'lame air ventilée bardage façade humidité séchage',
      el: {
        m: ['mur', 380, 230, { w: 160, h: 320, k: 'brique,iso,air,bois' }],
        a: ['fleche', 470, 380, { dx: 0, dy: -260, c: '#4FA3D9', on: 1 }],
        g: ['goutte', 600, 140, { on: 1 }],
      },
      e: [
        ['Derrière le bardage', 'Une lame d’air ouverte en bas et en haut circule derrière le parement.', 'Un espace d’air circule derrière le bardage.', {}],
        ['Sécher', 'Elle évacue l’humidité et la pluie infiltrée.', 'Elle sèche l’humidité.', {}],
        ['Rafraîchir', 'En été, elle évacue une partie de la chaleur solaire.', 'En été, elle évacue la chaleur.', {}],
      ],
    },
    {
      id: 'isolation-porte-entree', t: 'La porte d’entrée', m: 'porte entrée isolation joints seuil fuite air',
      el: {
        p: ['boite', 400, 240, { w: 140, h: 260, t: 'Porte' }],
        a: ['fleche', 600, 360, { dx: -100, dy: 0, c: '#4FA3D9', on: 1 }],
        x: ['txt', 400, 400, { t: 'Seuil', s: 13 }],
      },
      e: [
        ['Les fuites', 'Joints usés et seuil mal réglé laissent entrer l’air froid.', 'L’air froid passe sous et autour de la porte.', {}],
        ['Les joints', 'Joints remplacés, porte réglée pour bien plaquer.', 'On remplace les joints et on règle la porte.', { a: { on: 0 } }],
        ['Le sas', 'Un sas ou une porte isolante limite les pertes.', 'Un sas d’entrée limite les pertes.', {}],
      ],
    },
  ],
};
