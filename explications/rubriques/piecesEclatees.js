// Rubrique : les pièces en 3D, assemblées, en coupe et en vue éclatée.
// Chaque fiche anime une pièce de explications/pieces3d.js : on la fait
// pivoter (on), on la coupe (cp) pour voir le fluide (c), on l'éclate (n)
// et on met une partie en avant (f). Le doigt fait tourner la pièce.
const P = (k, props = {}) => ['p3d', 400, 232, { k, n: 0, on: 1, ...props }];

export default {
  id: 'piecesEclatees',
  titre: 'Pièces en 3D',
  icone: 'tools',
  resume: 'Les pièces vues de l’intérieur : coupe, vue éclatée, rôle de chaque organe.',
  fiches: [
    /* ---------------- Circulateur ---------------- */
    {
      id: '3d-circulateur', t: 'Le circulateur en vue éclatée', m: 'circulateur pompe rotor noyé éclaté 3d roue stator chemise',
      el: { p: P('circulateur') },
      e: [
        ['La pièce', 'Circulateur à rotor noyé : corps en fonte, moteur et électronique sur le même axe.', 'Voici la pompe qui fait circuler l’eau du chauffage.', {}],
        ['L’eau dans la volute', 'L’eau entre au centre de la roue et ressort par la volute vers le refoulement.', 'L’eau entre par le bas, la roue la pousse vers le haut.', { p: { cp: 1, c: 'ch' } }],
        ['Vue éclatée', 'Roue, flasque, rotor, chemise d’entrefer, stator, carcasse et électronique.', 'On écarte chaque pièce pour voir comment elle est faite.', { p: { cp: 0, c: '', n: 1 } }],
        ['La roue', 'La roue centrifuge transmet l’énergie à l’eau ; une roue usée réduit la hauteur manométrique.', 'C’est la roue qui pousse l’eau.', { p: { f: 'roue' } }],
        ['Le rotor noyé', 'Le rotor baigne dans l’eau, séparé du stator par la chemise : pas de garniture mécanique.', 'Le moteur tourne dans l’eau : pas de joint qui fuit.', { p: { f: 'chemise' } }],
        ['Remonté', 'L’électronique module la vitesse selon la pression ou le débit demandé.', 'Une fois remontée, la pompe règle seule sa vitesse.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-circulateur-bloque', t: 'Circulateur bloqué : ce qui se passe dedans', m: 'circulateur bloqué grippé boues magnétite rotor dégommage',
      el: { p: P('circulateur', { yaw: 150 }) },
      e: [
        ['Le symptôme', 'Moteur alimenté, pas de circulation : rotor grippé ou roue bloquée.', 'La pompe chauffe mais l’eau ne circule plus.', { p: { on: 0 } }],
        ['Les boues', 'La magnétite se dépose dans l’entrefer, attirée par les aimants du rotor.', 'Des boues noires se collent sur le moteur.', { p: { n: 1, f: 'rotor' } }],
        ['La chemise', 'Le dépôt entre rotor et chemise freine jusqu’au blocage.', 'Les boues freinent le moteur jusqu’à le bloquer.', { p: { f: 'chemise' } }],
        ['Dégommer', 'Débloquer l’arbre en façade ou lancer la fonction de déblocage de l’électronique.', 'On le débloque en faisant tourner l’axe.', { p: { f: '', n: 0, on: 1 } }],
        ['La vraie cause', 'Sans désembouage et filtre magnétique, le blocage reviendra.', 'Sans nettoyage du circuit, ça recommencera.', { p: { cp: 1, c: 'bo' } }],
      ],
    },
    /* ---------------- Vanne trois voies ---------------- */
    {
      id: '3d-vanne3v', t: 'La V3V en vue éclatée', m: 'vanne 3 voies v3v secteur servomoteur éclaté 3d mélange',
      el: { p: P('vanne3v') },
      e: [
        ['La pièce', 'Corps à trois voies, obturateur rotatif et servomoteur.', 'Voici la vanne qui mélange l’eau chaude et l’eau de retour.', {}],
        ['Le mélange', 'Voies A et B mélangées vers AB selon la position du secteur.', 'L’eau chaude et l’eau froide se mélangent dans la vanne.', { p: { cp: 1, c: 'ch' } }],
        ['Vue éclatée', 'Corps, secteur, joints, axe, chapeau, accouplement, servomoteur.', 'On sépare chaque pièce de la vanne.', { p: { cp: 0, c: '', n: 1 } }],
        ['Le secteur', 'En tournant, il ouvre une voie pendant qu’il ferme l’autre : le débit total reste constant.', 'Cette pièce tourne et dose le chaud et le froid.', { p: { f: 'secteur' } }],
        ['Le servomoteur', 'Il reçoit un signal de la régulation et positionne le secteur.', 'Le moteur tourne la vanne selon la température voulue.', { p: { f: 'servo' } }],
        ['Remontée', 'Contrôler la course complète et l’absence de jeu à l’accouplement.', 'On vérifie que la vanne va bien d’un bout à l’autre.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-vanne3v-grippee', t: 'V3V grippée vue de l’intérieur', m: 'vanne 3 voies grippée bloquée axe tartre servomoteur tourne dans le vide',
      el: { p: P('vanne3v', { yaw: 140 }) },
      e: [
        ['Le symptôme', 'Le servomoteur bouge mais la température ne change pas.', 'Le moteur bouge mais rien ne change.', { p: { on: 0 } }],
        ['L’axe', 'Tartre et boues bloquent le secteur et l’axe dans le corps.', 'Le calcaire bloque la vanne.', { p: { n: 1, f: 'axe' } }],
        ['L’accouplement', 'Un accouplement cassé fait tourner le servomoteur dans le vide.', 'Parfois, la pièce de liaison est cassée.', { p: { f: 'accouplement' } }],
        ['Le contrôle', 'Moteur déposé, manœuvrer l’axe à la main sur toute la course.', 'On enlève le moteur et on tourne la vanne à la main.', { p: { f: 'secteur' } }],
        ['La remise en état', 'Dégripper, changer les joints toriques ou le corps de vanne.', 'On débloque ou on remplace la vanne.', { p: { f: '', n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Pot à boues ---------------- */
    {
      id: '3d-pot-boues', t: 'Le pot à boues magnétique en 3D', m: 'pot à boues filtre magnétique désemboueur aimant éclaté 3d',
      el: { p: P('potBoues') },
      e: [
        ['La pièce', 'Corps, couvercle, grille, doigt de gant, barreau magnétique, vanne de vidange.', 'Voici le filtre qui piège les boues du chauffage.', {}],
        ['Le parcours de l’eau', 'L’eau ralentit et tourbillonne : les particules tombent au fond.', 'L’eau ralentit et les saletés tombent.', { p: { cp: 1, c: 'bo' } }],
        ['Vue éclatée', 'Chaque organe se démonte pour le nettoyage.', 'Toutes les pièces se démontent pour le nettoyer.', { p: { cp: 0, c: '', n: 1 } }],
        ['L’aimant', 'Le barreau capte la magnétite à travers le doigt de gant.', 'L’aimant attire les boues noires.', { p: { f: 'aimant' } }],
        ['La vidange', 'Aimant retiré, les boues tombent et sortent par la vanne du bas.', 'On retire l’aimant et on vide les boues par le bas.', { p: { f: 'vanne' } }],
        ['Remonté', 'Purger l’air au couvercle après remontage.', 'On remonte et on enlève l’air.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-pot-boues-entretien', t: 'Vider un pot à boues', m: 'vidange pot à boues entretien nettoyage aimant fréquence',
      el: { p: P('potBoues', { yaw: 150 }) },
      e: [
        ['Quand', 'Contrôle à chaque visite annuelle, plus souvent après un désembouage.', 'On le vide à chaque entretien.', { p: { on: 0 } }],
        ['Isoler', 'Fermer les vannes d’isolement si présentes.', 'On ferme l’eau autour.', { p: { cp: 1 } }],
        ['Retirer l’aimant', 'Les particules ne sont plus retenues contre le doigt.', 'On sort l’aimant pour libérer les boues.', { p: { cp: 0, n: 1, f: 'aimant' } }],
        ['Chasser', 'Ouvrir la vanne de vidange jusqu’à eau claire.', 'On ouvre en bas jusqu’à ce que l’eau soit claire.', { p: { f: 'vanne' } }],
        ['Remettre en service', 'Aimant remis, appoint et purge, contrôler la pression.', 'On remet tout et on vérifie la pression.', { p: { f: '', n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Échangeur à plaques ---------------- */
    {
      id: '3d-echangeur-plaques', t: 'L’échangeur à plaques en 3D', m: 'échangeur à plaques plaques joints tirants éclaté 3d contre-courant',
      el: { p: P('echangeur') },
      e: [
        ['La pièce', 'Un empilage de plaques serrées entre deux bâtis par des tirants.', 'Un paquet de plaques serrées entre deux plateaux.', {}],
        ['Deux fluides', 'Le chaud et le froid circulent un canal sur deux, sans se mélanger.', 'Le chaud et le froid passent côte à côte sans se toucher.', { p: { cp: 1, c: 'ch' } }],
        ['Vue éclatée', 'Bâti fixe, plaques, joints, plateau mobile, tirants.', 'On écarte les plaques pour les voir.', { p: { cp: 0, c: '', n: 1 } }],
        ['Les plaques', 'Embouties en chevrons : turbulence et grande surface dans peu de place.', 'Les plaques gaufrées échangent beaucoup de chaleur.', { p: { f: 'plaque4' } }],
        ['Les joints', 'Ils dirigent chaque fluide dans son canal et assurent l’étanchéité.', 'Les joints séparent les deux eaux.', { p: { f: 'joint' } }],
        ['Le serrage', 'Resserrer à la cote indiquée par le fabricant, pas au jugé.', 'On resserre à la bonne cote.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-echangeur-encrasse', t: 'Échangeur à plaques encrassé', m: 'échangeur encrassé tartre pincement nettoyage plaques démontage',
      el: { p: P('echangeur', { yaw: 120 }) },
      e: [
        ['Le symptôme', 'Pincement qui augmente, puissance transmise en baisse.', 'L’eau ne chauffe plus assez.', { p: { on: 0 } }],
        ['Le dépôt', 'Tartre côté sanitaire, boues côté chauffage, sur les plaques.', 'Du calcaire et des boues couvrent les plaques.', { p: { n: 1, f: 'plaque4' } }],
        ['Nettoyer en place', 'Circulation d’un détartrant compatible, puis rinçage.', 'On fait passer un produit détartrant.', { p: { n: 0, f: '', cp: 1, c: 'bo' } }],
        ['Démonter', 'Si nécessaire : desserrer les tirants, nettoyer chaque plaque.', 'Sinon, on démonte et on nettoie chaque plaque.', { p: { cp: 0, c: '', n: 1, f: 'tirants' } }],
        ['Remonter', 'Ordre des plaques respecté, joints contrôlés, serrage à la cote.', 'On remonte dans le bon ordre.', { p: { f: '', n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Vase d'expansion ---------------- */
    {
      id: '3d-vase-expansion', t: 'Le vase d’expansion en 3D', m: 'vase expansion membrane azote coque éclaté 3d pression',
      el: { p: P('vase') },
      e: [
        ['La pièce', 'Deux coques, une membrane, une valve de gonflage, un raccord.', 'Voici le réservoir qui absorbe la dilatation de l’eau.', {}],
        ['L’eau entre', 'L’eau dilatée entre par le bas et repousse la membrane.', 'Quand l’eau chauffe, elle entre et pousse la membrane.', { p: { cp: 1, c: 'ch' } }],
        ['Vue éclatée', 'La membrane sépare l’eau de l’azote sous pression.', 'La membrane sépare l’eau et l’air.', { p: { cp: 0, c: '', n: 1 } }],
        ['La membrane', 'Percée, l’eau envahit la coque d’azote : le vase ne joue plus.', 'Si elle est percée, le vase ne sert plus à rien.', { p: { f: 'membrane' } }],
        ['La valve', 'On contrôle et ajuste la prégonflage hors pression d’eau.', 'On vérifie la pression d’air par la valve.', { p: { f: 'valve' } }],
        ['Remonté', 'Prégonflage ≈ pression statique + 0,2 à 0,3 bar.', 'La pression d’air doit être bien réglée.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-vase-membrane-percee', t: 'Vase à membrane percée', m: 'vase expansion membrane percée eau valve pression monte soupape',
      el: { p: P('vase', { yaw: 160 }) },
      e: [
        ['Le symptôme', 'La pression monte fort à chaque chauffe, la soupape crache.', 'La pression monte trop et la soupape coule.', { p: { on: 0 } }],
        ['Le test', 'Appuyer sur la valve : de l’eau sort au lieu de l’air.', 'Si de l’eau sort de la valve, le vase est mort.', { p: { f: 'valve' } }],
        ['La cause', 'Membrane percée ou décollée.', 'La membrane est percée.', { p: { n: 1, f: 'membrane' } }],
        ['La solution', 'Remplacement du vase, dimensionnement vérifié.', 'On remplace le vase.', { p: { f: 'coqueBas', cp: 1, c: 'ch' } }],
        ['Après', 'Régler le prégonflage avant le remplissage.', 'On règle l’air avant de remettre l’eau.', { p: { f: '', n: 0, cp: 0, c: '', on: 1 } }],
      ],
    },
    /* ---------------- Robinet thermostatique ---------------- */
    {
      id: '3d-robinet-thermostatique', t: 'Le robinet thermostatique en 3D', m: 'robinet thermostatique tête bulbe cire clapet ressort éclaté 3d',
      el: { p: P('robinetThermo') },
      e: [
        ['La pièce', 'Corps, clapet, ressort, tige, tête graduée avec élément sensible.', 'Voici le robinet qui règle seul chaque radiateur.', {}],
        ['L’eau passe', 'Le débit vers le radiateur dépend de la levée du clapet.', 'L’eau passe plus ou moins selon la température.', { p: { cp: 1, c: 'ch' } }],
        ['Vue éclatée', 'Chaque organe démonté, de la tête au clapet.', 'On sépare la tête et le robinet.', { p: { cp: 0, c: '', n: 1 } }],
        ['Le bulbe', 'L’élément se dilate avec la chaleur de la pièce et pousse la tige.', 'Quand la pièce chauffe, cette pièce gonfle et ferme.', { p: { f: 'bulbe' } }],
        ['Le ressort', 'Il rouvre le clapet quand la pièce refroidit.', 'Le ressort rouvre quand il fait plus froid.', { p: { f: 'ressort' } }],
        ['Remonté', 'Tête bien vissée, graduation adaptée à la pièce.', 'On revisse la tête et on choisit le chiffre.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-robinet-thermo-colle', t: 'Tête thermostatique collée', m: 'robinet thermostatique bloqué tige collée radiateur froid été',
      el: { p: P('robinetThermo', { yaw: 150 }) },
      e: [
        ['Le symptôme', 'Radiateur froid alors que la tête est ouverte.', 'Le radiateur reste froid même ouvert.', { p: { on: 0 } }],
        ['La cause', 'Après l’été, la tige reste enfoncée par le tartre.', 'Après l’été, la petite tige reste coincée.', { p: { n: 1, f: 'tige' } }],
        ['Le geste', 'Tête démontée, manœuvrer la tige à petits coups.', 'On enlève la tête et on fait bouger la tige.', { p: { f: 'clapet' } }],
        ['Prévenir', 'Laisser les têtes ouvertes au maximum l’été.', 'L’été, on ouvre les têtes au maximum.', { p: { f: 'tete' } }],
        ['Remonté', 'La tige ressort seule : le ressort a repris le dessus.', 'La tige ressort toute seule : c’est réparé.', { p: { f: '', n: 0, on: 1, cp: 1, c: 'ch' } }],
      ],
    },
    /* ---------------- Soupape ---------------- */
    {
      id: '3d-soupape-securite', t: 'La soupape de sécurité en 3D', m: 'soupape sécurité 3 bar ressort taré clapet éclaté 3d',
      el: { p: P('soupape') },
      e: [
        ['La pièce', 'Corps, clapet, ressort taré, chapeau et molette d’essai.', 'Voici la sécurité qui évite la surpression.', {}],
        ['L’ouverture', 'Au-delà du tarage, la pression soulève le clapet et l’eau s’échappe.', 'Si la pression est trop forte, l’eau s’échappe.', { p: { cp: 1, c: 'ch' } }],
        ['Vue éclatée', 'Clapet et ressort sont les organes de la sécurité.', 'Le clapet et le ressort font tout le travail.', { p: { cp: 0, c: '', n: 1 } }],
        ['Le ressort', 'Taré en usine, il fixe la pression d’ouverture.', 'Le ressort décide de la pression d’ouverture.', { p: { f: 'ressort' } }],
        ['La molette', 'Elle soulève le clapet pour vérifier qu’il n’est pas collé.', 'On la tourne pour tester la soupape.', { p: { f: 'molette' } }],
        ['Remontée', 'Évacuation visible raccordée à l’égout par un entonnoir.', 'Le tuyau d’évacuation doit rester visible.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-soupape-goutte', t: 'Soupape qui goutte', m: 'soupape goutte fuit pression vase impureté clapet',
      el: { p: P('soupape', { yaw: 150 }) },
      e: [
        ['Le symptôme', 'Écoulement permanent ou à chaque chauffe.', 'La soupape coule sans arrêt.', { p: { on: 0, cp: 1, c: 'ch' } }],
        ['Pression trop haute', 'Vase dégonflé ou remplissage excessif : la soupape fait son travail.', 'Souvent, la pression est vraiment trop forte.', { p: { cp: 0, c: '' } }],
        ['Clapet sale', 'Une impureté sur le siège empêche la fermeture.', 'Parfois, une saleté l’empêche de fermer.', { p: { n: 1, f: 'clapet' } }],
        ['L’essai', 'Manœuvrer la molette pour chasser l’impureté.', 'On la fait claquer pour la nettoyer.', { p: { f: 'molette' } }],
        ['Sinon', 'Remplacer la soupape, jamais la boucher.', 'Sinon, on la change. On ne la bouche jamais.', { p: { f: '', n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Moteur asynchrone ---------------- */
    {
      id: '3d-moteur-asynchrone', t: 'Le moteur asynchrone en 3D', m: 'moteur asynchrone triphasé stator rotor cage roulements éclaté 3d',
      el: { p: P('moteurAsync') },
      e: [
        ['La pièce', 'Carcasse ailetée, stator bobiné, rotor à cage, arbre, roulements, flasques, ventilateur.', 'Voici le moteur électrique le plus répandu.', {}],
        ['Vue éclatée', 'Chaque organe sorti de la carcasse.', 'On sort chaque pièce du moteur.', { p: { n: 1 } }],
        ['Le stator', 'Les bobinages alimentés en triphasé créent un champ tournant.', 'Les bobines créent un champ qui tourne.', { p: { f: 'stator' } }],
        ['Le rotor à cage', 'Les barres en court-circuit sont entraînées par le champ, avec un léger glissement.', 'Le rotor suit ce champ sans contact électrique.', { p: { f: 'rotor' } }],
        ['Les roulements', 'Ils portent l’arbre ; un bruit de grattement annonce leur usure.', 'Les roulements font tourner l’axe sans frottement.', { p: { f: 'roulements' } }],
        ['Le refroidissement', 'Le ventilateur en bout d’arbre souffle sur les ailettes.', 'Le ventilateur refroidit le moteur.', { p: { f: 'ventilateur', n: 0 } }],
      ],
    },
    {
      id: '3d-moteur-roulements', t: 'Moteur bruyant : les roulements', m: 'moteur bruyant roulements usés grattement vibration remplacement',
      el: { p: P('moteurAsync', { yaw: 140 }) },
      e: [
        ['Le symptôme', 'Bruit de grattement, vibration, échauffement côté palier.', 'Le moteur gratte et vibre.', {}],
        ['L’origine', 'Graisse usée, désalignement, courants de palier avec variateur.', 'Les roulements sont usés.', { p: { n: 1, f: 'roulements' } }],
        ['Démonter', 'Ventilateur, flasques, puis sortie du rotor.', 'On ouvre le moteur par les côtés.', { p: { f: 'flasques' } }],
        ['Remplacer', 'Roulements extraits à l’arrache-moyeu, neufs montés à chaud.', 'On change les roulements avec un outil adapté.', { p: { f: 'arbre' } }],
        ['Contrôler', 'Alignement, isolement et intensité après remontage.', 'On vérifie l’alignement et le courant.', { p: { f: '', n: 0 } }],
      ],
    },
    /* ---------------- Compresseur scroll ---------------- */
    {
      id: '3d-compresseur-scroll', t: 'Le compresseur scroll en 3D', m: 'compresseur scroll spirale fixe mobile orbite pac clim éclaté 3d',
      el: { p: P('scroll') },
      e: [
        ['La pièce', 'Virole étanche contenant le moteur et deux spirales.', 'Voici le cœur d’une pompe à chaleur.', {}],
        ['L’aspiration', 'Le gaz entre dans la virole puis par la périphérie des spirales.', 'Le gaz froid entre par le côté.', { p: { cp: 1, c: 'bpg' } }],
        ['Vue éclatée', 'Spirale fixe, spirale mobile, palier excentrique, moteur, arbre, réserve d’huile.', 'On sort les spirales et le moteur.', { p: { cp: 0, c: '', n: 1 } }],
        ['L’orbite', 'La spirale mobile orbite sans tourner : les poches se referment vers le centre.', 'Une spirale tourne en rond contre l’autre.', { p: { f: 'mobile' } }],
        ['Le refoulement', 'Le gaz comprimé sort au centre de la spirale fixe.', 'Le gaz chaud et comprimé sort au milieu.', { p: { f: 'fixe' } }],
        ['L’huile', 'Elle lubrifie le palier ; un retour d’huile insuffisant use le compresseur.', 'L’huile protège les pièces qui frottent.', { p: { f: 'huile', n: 0 } }],
      ],
    },
    {
      id: '3d-scroll-coup-liquide', t: 'Le coup de liquide', m: 'coup liquide compresseur scroll surchauffe nulle retour liquide',
      el: { p: P('scroll', { yaw: 150 }) },
      e: [
        ['Le danger', 'Du liquide aspiré ne se comprime pas.', 'Le compresseur ne doit aspirer que du gaz.', { p: { cp: 1, c: 'bpl' } }],
        ['Les spirales', 'Le liquide force les spirales et dilue l’huile.', 'Le liquide abîme les spirales.', { p: { cp: 0, c: '', n: 1, f: 'mobile' } }],
        ['L’huile lavée', 'Le fluide liquide emporte l’huile du palier.', 'Il lave l’huile qui protège le moteur.', { p: { f: 'huile' } }],
        ['La cause', 'Surchauffe trop faible : détendeur trop ouvert, évaporateur sous-ventilé.', 'Souvent, un mauvais réglage du détendeur.', { p: { f: '' } }],
        ['Prévenir', 'Surchauffe contrôlée, résistance de carter, bouteille anti-coup.', 'On règle la surchauffe et on protège le carter.', { p: { n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Brûleur ---------------- */
    {
      id: '3d-bruleur-gaz', t: 'Le brûleur à air soufflé en 3D', m: 'brûleur gaz air soufflé turbine tête combustion électrodes éclaté 3d',
      el: { p: P('bruleur') },
      e: [
        ['La pièce', 'Carter, moteur, turbine, bloc gaz, tête de combustion, électrodes, cellule.', 'Voici le brûleur d’une chaudière au sol.', {}],
        ['Air et gaz', 'La turbine souffle l’air ; le bloc gaz dose le gaz jusqu’à la tête.', 'Le ventilateur pousse l’air, le gaz arrive au bout.', { p: { cp: 1, c: 'air' } }],
        ['Vue éclatée', 'Chaque organe sorti du carter.', 'On sort toutes les pièces du brûleur.', { p: { cp: 0, c: '', n: 1 } }],
        ['L’accroche-flamme', 'Il crée la turbulence qui mélange air et gaz et stabilise la flamme.', 'Cette pièce mélange l’air et le gaz.', { p: { f: 'accroche' } }],
        ['Les électrodes', 'L’étincelle allume ; leur écartement se règle à la cote.', 'Les électrodes font l’étincelle.', { p: { f: 'electrodes' } }],
        ['La cellule', 'Elle surveille la flamme et coupe le gaz si elle disparaît.', 'Elle coupe le gaz si la flamme s’éteint.', { p: { f: 'cellule', n: 0 } }],
      ],
    },
    {
      id: '3d-bruleur-entretien', t: 'Entretenir un brûleur', m: 'entretien brûleur nettoyage tête électrodes turbine réglage combustion',
      el: { p: P('bruleur', { yaw: 140 }) },
      e: [
        ['Déposer', 'Gaz fermé, électricité consignée, brûleur ouvert.', 'On coupe gaz et courant avant d’ouvrir.', { p: { on: 0 } }],
        ['La turbine', 'Poussière sur les aubes : débit d’air réduit, combustion dégradée.', 'Une turbine sale donne moins d’air.', { p: { n: 1, f: 'turbine' } }],
        ['La tête', 'Nettoyer la tête et l’accroche-flamme.', 'On nettoie le bout du brûleur.', { p: { f: 'tete' } }],
        ['Les électrodes', 'Contrôler l’écartement et l’état des isolants.', 'On vérifie les électrodes.', { p: { f: 'electrodes' } }],
        ['Régler', 'Remonter puis analyser la combustion : O2, CO, rendement.', 'On remonte et on mesure les fumées.', { p: { f: '', n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Disconnecteur ---------------- */
    {
      id: '3d-disconnecteur', t: 'Le disconnecteur en 3D', m: 'disconnecteur ba zone pression réduite clapets décharge éclaté 3d',
      el: { p: P('disconnecteur') },
      e: [
        ['La pièce', 'Deux clapets en série et une soupape de décharge entre eux.', 'Voici la protection du réseau d’eau potable.', {}],
        ['En service', 'L’eau traverse les deux clapets ; la zone centrale est à pression réduite.', 'L’eau passe par deux portes successives.', { p: { cp: 1, c: 'ef' } }],
        ['Vue éclatée', 'Clapets, ressorts, soupape de décharge, entonnoir.', 'On sépare chaque pièce.', { p: { cp: 0, c: '', n: 1 } }],
        ['Le clapet amont', 'Sa perte de charge crée la zone à pression réduite.', 'La première porte fait baisser un peu la pression.', { p: { f: 'clapetAmont' } }],
        ['La décharge', 'Si l’aval remonte, la zone se vide à l’égout : pas de retour possible.', 'Si l’eau veut revenir, elle part à l’égout.', { p: { f: 'decharge' } }],
        ['Le contrôle', 'Vérification annuelle par un technicien habilité.', 'Il est contrôlé chaque année.', { p: { f: '', n: 0 } }],
      ],
    },
    {
      id: '3d-disconnecteur-fuite', t: 'Disconnecteur qui coule', m: 'disconnecteur fuit décharge coule clapet sale pression',
      el: { p: P('disconnecteur', { yaw: 150 }) },
      e: [
        ['Le symptôme', 'Écoulement permanent à l’entonnoir.', 'De l’eau coule sans arrêt dessous.', { p: { on: 0 } }],
        ['Clapet aval', 'Un clapet aval qui ne ferme plus laisse remonter la pression.', 'La deuxième porte ne ferme plus bien.', { p: { n: 1, f: 'clapetAval' } }],
        ['Clapet amont', 'Une impureté sous le clapet amont donne le même effet.', 'Ou une saleté bloque la première porte.', { p: { f: 'clapetAmont' } }],
        ['Nettoyer', 'Démontage, nettoyage des sièges, kit de joints.', 'On nettoie et on change les joints.', { p: { f: 'ressortAmont' } }],
        ['Valider', 'Essai aux manomètres différentiels.', 'On teste avec des manomètres.', { p: { f: '', n: 0, on: 1 } }],
      ],
    },
    /* ---------------- Vanne quart de tour ---------------- */
    {
      id: '3d-vanne-quart-tour', t: 'La vanne quart de tour en 3D', m: 'vanne quart de tour boisseau sphérique sphère ptfe éclaté 3d',
      el: { p: P('vanneQuartTour') },
      e: [
        ['La pièce', 'Corps, embout, sièges, sphère percée, axe, poignée.', 'Voici la vanne qui s’ouvre d’un quart de tour.', {}],
        ['Ouverte', 'Le passage de la sphère est aligné : passage intégral.', 'Ouverte, l’eau passe tout droit.', { p: { cp: 1, c: 'ef' } }],
        ['Vue éclatée', 'La sphère tourne entre deux sièges PTFE.', 'La boule tourne entre deux joints.', { p: { cp: 0, c: '', n: 1 } }],
        ['La sphère', 'Un quart de tour suffit pour fermer.', 'Un quart de tour et c’est fermé.', { p: { f: 'sphere' } }],
        ['Ne pas régler', 'À moitié ouverte, l’écoulement abîme les sièges.', 'Elle sert à ouvrir ou fermer, pas à régler.', { p: { f: 'sieges' } }],
        ['Manœuvrer', 'La manœuvrer une ou deux fois par an évite le grippage.', 'On la tourne de temps en temps.', { p: { f: '', n: 0 } }],
      ],
    },
    /* ---------------- Purgeur ---------------- */
    {
      id: '3d-purgeur-automatique', t: 'Le purgeur automatique en 3D', m: 'purgeur automatique flotteur pointeau air éclaté 3d',
      el: { p: P('purgeur') },
      e: [
        ['La pièce', 'Corps, flotteur, levier, pointeau, couvercle, bouchon.', 'Voici le petit appareil qui chasse l’air.', {}],
        ['L’air monte', 'L’air s’accumule en haut du corps et fait baisser l’eau.', 'L’air monte dans l’appareil.', { p: { cp: 1, c: 'air' } }],
        ['Vue éclatée', 'Le flotteur pilote le pointeau par le levier.', 'Un flotteur ouvre un petit trou.', { p: { cp: 0, c: '', n: 1 } }],
        ['Le flotteur', 'Il descend avec l’eau et ouvre le pointeau : l’air sort.', 'Quand il y a de l’air, le flotteur descend et ouvre.', { p: { f: 'flotteur' } }],
        ['Le bouchon', 'Il doit rester dévissé d’un tour en service.', 'Le bouchon doit rester un peu ouvert.', { p: { f: 'bouchon' } }],
        ['L’entretien', 'Un purgeur qui fuit est souvent encrassé : nettoyer ou remplacer.', 'S’il fuit, on le nettoie ou on le change.', { p: { f: '', n: 0 } }],
      ],
    },
    /* ---------------- Mitigeur ---------------- */
    {
      id: '3d-mitigeur-thermostatique', t: 'Le mitigeur thermostatique en 3D', m: 'mitigeur thermostatique cire tiroir ressort cartouche éclaté 3d',
      el: { p: P('mitigeur') },
      e: [
        ['La pièce', 'Corps à trois voies, tiroir, élément à cire, ressort, cartouche, molette.', 'Voici le robinet qui garde l’eau à bonne température.', {}],
        ['Le mélange', 'Chaud et froid entrent de chaque côté et se mélangent autour du tiroir.', 'L’eau chaude et froide se mélangent dedans.', { p: { cp: 1, c: 'ecs' } }],
        ['Vue éclatée', 'L’élément thermostatique pilote le tiroir.', 'Une pièce sensible à la chaleur dose le mélange.', { p: { cp: 0, c: '', n: 1 } }],
        ['La cire', 'Elle se dilate si l’eau mitigée chauffe et déplace le tiroir vers le froid.', 'Si l’eau devient trop chaude, elle corrige seule.', { p: { f: 'cire' } }],
        ['Le tiroir', 'Il ouvre plus le froid ou le chaud selon la position.', 'Cette pièce ouvre plus le froid ou le chaud.', { p: { f: 'tiroir' } }],
        ['L’entretien', 'Détartrer la cartouche et nettoyer les filtres d’entrée.', 'On détartre la cartouche régulièrement.', { p: { f: '', n: 0 } }],
      ],
    },
    /* ---------------- Clapet ---------------- */
    {
      id: '3d-clapet-anti-retour', t: 'Le clapet anti-retour en 3D', m: 'clapet anti-retour ressort obturateur siège éclaté 3d sens',
      el: { p: P('clapet') },
      e: [
        ['La pièce', 'Corps, siège, obturateur, joint, ressort, guide.', 'Voici la pièce qui empêche l’eau de revenir.', {}],
        ['Le bon sens', 'La pression pousse l’obturateur et comprime le ressort : l’eau passe.', 'Dans le bon sens, l’eau pousse et passe.', { p: { cp: 1, c: 'ef' } }],
        ['Vue éclatée', 'L’obturateur revient sur son siège dès que l’écoulement s’arrête.', 'Dès que l’eau s’arrête, le clapet se referme.', { p: { cp: 0, c: '', n: 1 } }],
        ['Le joint', 'Un joint abîmé laisse passer un retour d’eau.', 'Si le joint est abîmé, l’eau revient.', { p: { f: 'joint' } }],
        ['Le ressort', 'Il crée une perte de charge : à prendre en compte dans le calcul.', 'Le ressort freine un peu l’eau.', { p: { f: 'ressort' } }],
        ['Le montage', 'Respecter la flèche de sens gravée sur le corps.', 'On le pose dans le sens de la flèche.', { p: { f: '', n: 0 } }],
      ],
    },
  ],
};
