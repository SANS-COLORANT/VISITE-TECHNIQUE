/**
 * Réglages > Explications : fiches animées sur les phénomènes techniques CVC.
 *
 * Données pures, sans React ni SQLite, testées sous Node (tests/explications.test.mjs).
 * Une fiche est une suite d'étapes. Chaque étape décrit seulement ce qui change
 * dans la scène (état cumulatif) et porte deux niveaux de texte :
 * « technicien » (causes, valeurs, méthode) et « client » (simple, rassurant).
 * Le dessin et l'animation sont dans ExplicationsScene.js, la géométrie dans
 * explicationsGeometrie.js.
 */

export const NIVEAUX = Object.freeze({ technicien: 'Technicien', client: 'Client' });

export const THEMES = Object.freeze([
  { id: 'eau', titre: 'Boues et qualité d’eau' },
  { id: 'air', titre: 'Air et pression' },
  { id: 'hydraulique', titre: 'Hydraulique' },
]);

/** Points de la scène auxquels un repère (bulle de légende) peut s'accrocher. */
export const ANCRES = Object.freeze([
  'generateur', 'echangeur', 'circulateur', 'manometre', 'soupape', 'appoint',
  'depart', 'retour', 'radiateur0', 'radiateur1', 'radiateur2', 'purgeur0',
  'vase', 'pot', 'pompe', 'separateur',
]);

export const EAUX = Object.freeze(['claire', 'chargee', 'noire', 'desembouant', 'neutralisant', 'inhibiteur']);
export const CHALEURS = Object.freeze(['chaud', 'tiede', 'froid_bas', 'froid_haut', 'froid']);
export const VANNES = Object.freeze(['ouvert', 'regle', 'ferme']);

/** Durée d'une étape : assez pour lire la légende client sans se presser. */
export const DUREE_MIN = 4000;
export const DUREE_MAX = 15000;

/** Scène de départ : réseau sain, chaudière, trois radiateurs chauds. */
export const SCENE_DEFAUT = Object.freeze({
  generateur: 'chaudiere', // 'chaudiere' | 'pac'
  debit: 2, // vitesse de circulation : 0 arrêt, 1 faible, 2 normal, 3 fort
  debits: null, // [n, n, n] : débit propre à chaque radiateur (équilibrage)
  sensInverse: false,
  eau: 'claire',
  particules: 0, // densité de particules en suspension, 0 à 1
  boues: 0, // dépôt au fond des radiateurs, 0 à 1, ou [r0, r1, r2]
  bouesEchangeur: 0,
  corrosion: 0,
  oxygene: false, // bulles d'oxygène qui entrent dans le réseau
  appoint: false, // robinet de remplissage ouvert
  radiateurs: ['chaud', 'chaud', 'chaud'],
  vannes: ['ouvert', 'ouvert', 'ouvert'],
  air: 0, // poche d'air en haut des radiateurs, 0 à 1
  purge: false,
  separateurAir: false,
  bruit: false,
  pot: null, // null | 'simple' | 'magnetique'
  potCharge: 0,
  potPurge: false,
  pompeDesembouage: false,
  rincage: null, // index du radiateur rincé au jet
  radiateurDepose: null, // index du radiateur déposé
  vase: 'ok', // 'ok' | 'degonfle'
  vaseEau: 0.3, // part du vase occupée par l'eau
  pression: 1.5, // bar, aiguille du manomètre
  soupape: false,
  alerte: null, // texte affiché sur le générateur (défaut)
  reperes: [], // [{ ancre, texte }] : propres à l'étape, jamais hérités
});

const s = (n) => n * 1000;

export const FICHES = Object.freeze([
  {
    id: 'boues-formation',
    theme: 'eau',
    titre: 'Les boues dans un réseau de chauffage',
    resume: 'D’où viennent les boues, où elles se déposent et comment les reconnaître.',
    vignette: 3,
    etapes: [
      {
        titre: 'Un réseau sain',
        duree: s(7),
        scene: {},
        technicien: 'Circuit fermé : la même eau tourne en boucle. Une fois l’oxygène du remplissage consommé, l’acier ne se corrode presque plus. Les radiateurs chauffent sur toute leur hauteur et l’écart départ/retour reste stable.',
        client: 'L’eau de votre chauffage tourne en boucle dans un circuit fermé. Quand elle reste propre, chaque radiateur chauffe de haut en bas.',
        points: ['Circuit fermé : la même eau en boucle', 'pH usuel de l’eau de chauffage : 8,2 à 10 (8,2 à 9 avec de l’aluminium)', 'Repère : écart départ/retour stable'],
      },
      {
        titre: 'L’oxygène entre',
        duree: s(9),
        scene: { oxygene: true, appoint: true, reperes: [{ ancre: 'appoint', texte: 'Appoints d’eau répétés' }, { ancre: 'vase', texte: 'Vase dégonflé' }, { ancre: 'radiateur2', texte: 'Purgeurs, joints' }] },
        technicien: 'Chaque appoint d’eau neuve apporte de l’oxygène dissous. Causes fréquentes : fuite et appoints répétés, vase d’expansion dégonflé qui met des points hauts en dépression (l’air entre par les purgeurs et les joints), tubes de synthèse sans barrière anti-oxygène.',
        client: 'De l’air entre petit à petit : remplissages d’eau répétés, petite fuite, équipement fatigué. Cet air apporte de l’oxygène dans le circuit.',
        points: ['Appoints fréquents = fuite à chercher', 'Vase dégonflé = dépression en point haut', 'Plancher ancien : tube sans barrière anti-oxygène'],
      },
      {
        titre: 'La corrosion fabrique des particules',
        duree: s(9),
        scene: { appoint: false, corrosion: 0.8, particules: 0.45, eau: 'chargee', reperes: [{ ancre: 'radiateur0', texte: 'L’acier rouille' }, { ancre: 'depart', texte: 'Particules en suspension' }] },
        technicien: 'L’oxygène attaque l’acier : rouille rouge (hématite) puis magnétite noire (Fe₃O₄), fine et magnétique, qui forme l’essentiel des boues. S’y ajoutent le calcaire si l’eau est dure et, en plancher chauffant, des boues organiques (biofilm).',
        client: 'L’oxygène fait rouiller l’intérieur des radiateurs et des tuyaux. Cette rouille se détache en fines particules noires : ce sont les boues.',
        points: ['Magnétite Fe₃O₄ : noire, fine, magnétique', 'Hématite Fe₂O₃ : rouille rouge', 'Calcaire si eau dure, biofilm en plancher'],
      },
      {
        titre: 'Les boues se déposent',
        duree: s(9),
        scene: { boues: [0.35, 0.6, 0.75], bouesEchangeur: 0.55, particules: 0.6, eau: 'noire', radiateurs: ['chaud', 'froid_bas', 'froid_bas'], reperes: [{ ancre: 'radiateur1', texte: 'Dépôt au fond du radiateur' }, { ancre: 'echangeur', texte: 'Échangeur encrassé' }] },
        technicien: 'Les particules décantent là où la vitesse chute : bas des radiateurs, échangeur du générateur, corps de vanne, points bas. Le dépôt réduit la section de passage et isole la surface d’échange.',
        client: 'Ces particules tombent au fond des radiateurs et dans la chaudière. Elles forment une boue épaisse qui gêne le passage de l’eau chaude.',
        points: ['Dépôt aux points de faible vitesse', 'Section réduite, échange thermique dégradé', 'Radiateurs les plus éloignés souvent les plus touchés'],
      },
      {
        titre: 'Les symptômes',
        duree: s(10),
        scene: { oxygene: false, debit: 1, bruit: true, radiateurs: ['froid_bas', 'froid_bas', 'froid_bas'], reperes: [{ ancre: 'radiateur2', texte: 'Froid en bas' }, { ancre: 'generateur', texte: 'Bruits, surchauffe' }, { ancre: 'circulateur', texte: 'Circulateur freiné' }] },
        technicien: 'Radiateurs chauds en haut, froids en bas ; eau noire à la purge ; chaudière qui siffle ou cogne (ébullition locale sur l’échangeur encrassé) ; circulateur grippé ; consommation en hausse. Test simple : un aimant plongé dans l’eau de purge ressort couvert de magnétite.',
        client: 'Résultat : radiateurs froids en bas, bruits dans la chaudière, chauffage moins efficace et facture plus élevée. Cela se traite très bien.',
        points: ['Eau noire à la purge', 'Test à l’aimant sur l’eau prélevée', 'Bruits d’ébullition sur l’échangeur'],
      },
    ],
  },
  {
    id: 'desembouage',
    theme: 'eau',
    titre: 'Le désembouage du réseau',
    resume: 'Nettoyer tout le circuit : produit, circulation forcée, rinçage, protection.',
    vignette: 2,
    scene: { boues: [0.35, 0.6, 0.75], bouesEchangeur: 0.55, particules: 0.5, eau: 'noire', corrosion: 0.4, radiateurs: ['froid_bas', 'froid_bas', 'froid_bas'], debit: 1 },
    etapes: [
      {
        titre: 'Diagnostic',
        duree: s(8),
        scene: { reperes: [{ ancre: 'purgeur0', texte: 'Eau noire à la purge' }, { ancre: 'radiateur1', texte: 'Froid en bas' }] },
        technicien: 'Avant d’intervenir : relever les symptômes, prélever l’eau (couleur, test à l’aimant, pH), repérer les matériaux (acier, fonte, cuivre, aluminium, synthétique) pour choisir un produit compatible, vérifier les points de vidange et de remplissage.',
        client: 'On vérifie d’abord l’état de l’eau et des radiateurs pour choisir le traitement adapté à votre installation.',
        points: ['Prélèvement : couleur, aimant, pH', 'Matériaux du réseau = choix du produit', 'Points de vidange accessibles'],
      },
      {
        titre: 'Injection du produit',
        duree: s(9),
        scene: { pompeDesembouage: true, eau: 'desembouant', reperes: [{ ancre: 'pompe', texte: 'Injection du désembouant' }] },
        technicien: 'Injection du désembouant au dosage du fabricant (souvent 1 L pour 100 L d’eau, à vérifier sur la fiche produit). Deux approches : curative lente, produit laissé en circulation chauffage en marche pendant quelques jours à quelques semaines, ou intervention en une journée avec pompe de désembouage.',
        client: 'On ajoute dans le circuit un produit qui décolle les boues sans abîmer les radiateurs ni la chaudière.',
        points: ['Dosage courant : 1 L pour 100 L (fiche produit)', 'Curatif lent : jours à semaines', 'Pompe de désembouage : une journée'],
      },
      {
        titre: 'Circulation forcée, zone par zone',
        duree: s(9),
        scene: { debit: 3, debits: [3, 0, 0], vannes: ['ouvert', 'ferme', 'ferme'], boues: [0.05, 0.6, 0.75], particules: 0.8, reperes: [{ ancre: 'radiateur0', texte: 'Un radiateur à la fois' }, { ancre: 'radiateur2', texte: 'Fermé' }] },
        technicien: 'La pompe fait circuler à fort débit. On ferme les autres radiateurs pour concentrer la vitesse sur un seul, ou sur une zone. Chaleur et vibrations aident le produit. Les boues décollées passent en suspension.',
        client: 'Une pompe puissante fait circuler l’eau très vite, radiateur par radiateur, pour décrocher les boues de chacun.',
        points: ['Isoler pour concentrer la vitesse', 'Le produit agit mieux à chaud', 'Boues remises en suspension'],
      },
      {
        titre: 'Inversions de sens',
        duree: s(8),
        scene: { debits: null, vannes: ['ouvert', 'ouvert', 'ouvert'], sensInverse: true, boues: [0.05, 0.1, 0.12], bouesEchangeur: 0.1, particules: 0.9, reperes: [{ ancre: 'retour', texte: 'Sens inversé' }] },
        technicien: 'Inverser régulièrement le sens de circulation décroche les dépôts tassés derrière les coudes et dans les bas de radiateurs. On enchaîne ainsi toutes les zones, générateur compris.',
        client: 'On fait aussi circuler l’eau à l’envers : les dépôts coincés se décrochent.',
        points: ['Inversions régulières', 'Toutes les zones, générateur compris'],
      },
      {
        titre: 'Rinçage à l’eau claire',
        duree: s(9),
        scene: { sensInverse: false, eau: 'claire', particules: 0.15, boues: 0, bouesEchangeur: 0, reperes: [{ ancre: 'pompe', texte: 'Évacuation jusqu’à eau claire' }] },
        technicien: 'Rinçage à l’eau propre jusqu’à eau claire en sortie. Contrôle : la conductivité (ou le TDS) de l’eau du réseau revient proche de celle de l’eau de remplissage. Purger chaque radiateur.',
        client: 'On rince à l’eau propre jusqu’à ce que l’eau ressorte bien claire.',
        points: ['Jusqu’à eau claire en sortie', 'Conductivité proche de l’eau de remplissage', 'Purge de chaque radiateur'],
      },
      {
        titre: 'Neutralisation',
        duree: s(8),
        scene: { eau: 'neutralisant', particules: 0.05, reperes: [{ ancre: 'pompe', texte: 'Contrôle du pH' }] },
        technicien: 'Un désembouant acide doit être neutralisé, ou rincé jusqu’au retour du pH d’origine, avant la remise en eau : un réseau resté acide redevient corrosif. Un produit à pH neutre demande seulement un bon rinçage. Vérifier au papier pH ou au testeur.',
        client: 'On vérifie qu’il ne reste plus aucun produit de nettoyage dans le circuit.',
        points: ['Produit acide : neutraliser', 'Produit neutre : rinçage soigné', 'pH contrôlé avant remise en eau'],
      },
      {
        titre: 'Protection durable',
        duree: s(10),
        scene: { pompeDesembouage: false, eau: 'inhibiteur', particules: 0.04, corrosion: 0, debit: 2, radiateurs: ['chaud', 'chaud', 'chaud'], pot: 'magnetique', potCharge: 0.15, reperes: [{ ancre: 'pot', texte: 'Pot à boues magnétique' }, { ancre: 'generateur', texte: 'Inhibiteur dosé' }] },
        technicien: 'Remplissage (eau adoucie ou déminéralisée selon volume et dureté), inhibiteur de corrosion au dosage prescrit, pot à boues sur le retour s’il n’y en a pas, étiquette d’intervention (date, produits, dosages). Contrôler la concentration d’inhibiteur à chaque entretien et traiter la cause de l’oxygène.',
        client: 'On ajoute un produit protecteur et un filtre qui piège les futures particules. Votre circuit est propre et protégé.',
        points: ['Inhibiteur au dosage prescrit', 'Pot à boues sur le retour', 'Étiquette : date, produits, dosages', 'Traiter la cause : fuite, vase'],
      },
    ],
  },
  {
    id: 'pot-a-boues',
    theme: 'eau',
    titre: 'Le pot à boues, simple ou magnétique',
    resume: 'Un piège posé sur le retour qui nettoie le réseau en continu.',
    vignette: 2,
    scene: { pot: 'simple', particules: 0.45, eau: 'chargee', boues: 0.1 },
    etapes: [
      {
        titre: 'Sur le retour, avant le générateur',
        duree: s(8),
        scene: { reperes: [{ ancre: 'pot', texte: 'Sur le retour' }, { ancre: 'generateur', texte: 'Générateur protégé' }] },
        technicien: 'Le pot à boues se monte sur le retour, en amont du générateur, pour protéger l’échangeur et le circulateur. Vannes d’isolement de part et d’autre, vanne de purge accessible en bas, sens de circulation respecté (flèche sur le corps).',
        client: 'C’est un filtre posé sur le tuyau qui revient vers la chaudière. Toute l’eau qui revient des radiateurs passe dedans.',
        points: ['Retour, en amont du générateur', 'Vannes d’isolement des deux côtés', 'Respecter la flèche de sens'],
      },
      {
        titre: 'Pot simple : décantation',
        duree: s(9),
        scene: { potCharge: 0.35, particules: 0.35, reperes: [{ ancre: 'pot', texte: 'L’eau ralentit, les particules tombent' }] },
        technicien: 'Le corps élargi ralentit l’eau ; une grille ou des chicanes font tomber les particules lourdes au fond. Efficace sur les grosses particules, limité sur la magnétite très fine qui reste en suspension.',
        client: 'Dans le pot, l’eau ralentit et les plus grosses saletés tombent au fond.',
        points: ['Décantation par ralentissement', 'Limité sur la magnétite fine'],
      },
      {
        titre: 'Pot magnétique : piégeage continu',
        duree: s(9),
        scene: { pot: 'magnetique', potCharge: 0.7, particules: 0.12, eau: 'claire', reperes: [{ ancre: 'pot', texte: 'L’aimant capte la magnétite' }] },
        technicien: 'Un barreau aimanté placé dans un doigt de gant capte la magnétite, même très fine, à chaque passage. Le réseau se nettoie un peu plus à chaque tour, sans arrêter le chauffage.',
        client: 'Avec un aimant à l’intérieur, il attrape aussi les particules les plus fines, en continu, à chaque passage de l’eau.',
        points: ['Aimant dans un doigt de gant', 'Capte la magnétite fine', 'Efficace à chaque tour d’eau'],
      },
      {
        titre: 'La purge',
        duree: s(10),
        scene: { potPurge: true, potCharge: 0.05, reperes: [{ ancre: 'pot', texte: 'Purge dans un seau' }] },
        technicien: 'Isoler le pot si le modèle le demande, sortir l’aimant de son doigt de gant : les boues tombent. Ouvrir la vanne de purge dans un seau, puis refaire la pression. À faire à chaque entretien, et plus souvent les premières semaines après un désembouage.',
        client: 'À l’entretien, le technicien vide le pot. L’eau noire qui sort, c’est la boue retirée de votre installation.',
        points: ['Aimant retiré, boues libérées', 'Refaire la pression après purge', 'Purges rapprochées après désembouage'],
      },
      {
        titre: 'Ce qu’il ne fait pas',
        duree: s(9),
        scene: { potPurge: false, boues: [0.3, 0.45, 0.5], radiateurs: ['chaud', 'froid_bas', 'froid_bas'], reperes: [{ ancre: 'radiateur1', texte: 'Dépôts anciens restants' }] },
        technicien: 'Le pot capte ce qui circule. Il ne décolle pas les dépôts anciens tassés au fond des radiateurs. Sur un réseau déjà embouché : désembouer d’abord, puis poser le pot pour garder le réseau propre.',
        client: 'Il protège pour l’avenir. Si le circuit est déjà très encrassé, on le nettoie d’abord, puis le pot le garde propre.',
        points: ['Ne décolle pas les dépôts tassés', 'Réseau embouché : désembouer d’abord'],
      },
    ],
  },
  {
    id: 'rincage-radiateur',
    theme: 'eau',
    titre: 'Rinçage d’un radiateur ou désembouage ?',
    resume: 'Pourquoi rincer un radiateur ne règle pas le problème du réseau.',
    vignette: 1,
    scene: { boues: [0.6, 0.6, 0.6], bouesEchangeur: 0.4, particules: 0.4, eau: 'noire', radiateurs: ['froid_bas', 'froid_bas', 'froid_bas'] },
    etapes: [
      {
        titre: 'Le radiateur est déposé',
        duree: s(8),
        scene: { radiateurDepose: 1, vannes: ['ouvert', 'ferme', 'ouvert'], reperes: [{ ancre: 'radiateur1', texte: 'Isolé, vidangé, déposé' }] },
        technicien: 'Fermer les robinets aller et retour (noter le réglage du té de retour), vidanger le radiateur, le déposer.',
        client: 'On démonte le radiateur qui chauffe mal.',
        points: ['Noter le réglage du té avant de fermer'],
      },
      {
        titre: 'Rinçage au jet',
        duree: s(9),
        scene: { rincage: 1, boues: [0.6, 0.05, 0.6], reperes: [{ ancre: 'radiateur1', texte: 'Rincé jusqu’à eau claire' }] },
        technicien: 'Rinçage à l’eau sous pression, à l’extérieur, en alternant les sens, jusqu’à eau claire. Effet immédiat sur ce radiateur uniquement.',
        client: 'On le rince à fond à l’eau : il ressort propre.',
        points: ['Alterner les sens de rinçage', 'Effet limité à ce radiateur'],
      },
      {
        titre: 'Remonté : un radiateur propre',
        duree: s(8),
        scene: { rincage: null, radiateurDepose: null, boues: [0.6, 0, 0.6], vannes: ['ouvert', 'ouvert', 'ouvert'], radiateurs: ['froid_bas', 'chaud', 'froid_bas'], reperes: [{ ancre: 'radiateur1', texte: 'Chaud sur toute sa hauteur' }] },
        technicien: 'Remontage, purge, remise en pression, réglage du té retrouvé. Ce radiateur chauffe de nouveau sur toute sa hauteur.',
        client: 'Remonté, ce radiateur chauffe de nouveau bien.',
        points: ['Purge et remise en pression', 'Re-réglage du té'],
      },
      {
        titre: 'Mais le réseau reste chargé',
        duree: s(10),
        scene: { particules: 0.55, boues: [0.6, 0.25, 0.6], radiateurs: ['froid_bas', 'froid_bas', 'froid_bas'], reperes: [{ ancre: 'radiateur1', texte: 'Les boues reviennent' }, { ancre: 'echangeur', texte: 'Échangeur non traité' }, { ancre: 'depart', texte: 'Particules toujours en circulation' }] },
        technicien: 'Les boues des autres radiateurs, des tuyaux et de l’échangeur restent en place. Elles recirculent et se redéposent, souvent dès la saison suivante. La cause (entrée d’oxygène) n’est pas traitée.',
        client: 'Les autres radiateurs, les tuyaux et la chaudière restent sales : les boues reviennent dans le radiateur rincé.',
        points: ['Recirculation des boues restantes', 'Cause non traitée'],
      },
      {
        titre: 'Le désembouage traite tout',
        duree: s(9),
        scene: { pompeDesembouage: true, eau: 'desembouant', debit: 3, boues: 0.05, bouesEchangeur: 0.05, particules: 0.8, reperes: [{ ancre: 'pompe', texte: 'Tout le circuit, chaudière comprise' }] },
        technicien: 'Le désembouage traite tout le réseau et le générateur en une intervention, puis on protège : inhibiteur, pot à boues, recherche de la cause.',
        client: 'Le désembouage nettoie tout le circuit d’un coup, chaudière comprise.',
        points: ['Réseau + générateur', 'Suivi d’une protection'],
      },
      {
        titre: 'Comparatif',
        duree: s(12),
        scene: { pompeDesembouage: false, eau: 'inhibiteur', debit: 2, boues: 0, bouesEchangeur: 0, particules: 0.04, pot: 'magnetique', potCharge: 0.15, radiateurs: ['chaud', 'chaud', 'chaud'] },
        technicien: 'Le rinçage radiateur par radiateur est local et ponctuel : utile pour un émetteur isolé très chargé ou en complément. Le désembouage traite le réseau entier, le générateur, et s’accompagne d’une protection durable.',
        client: 'Rincer un radiateur, c’est soigner un symptôme. Désembouer, c’est soigner tout le circuit et le protéger pour les années suivantes.',
        points: ['Rinçage : local, ponctuel', 'Désembouage : global et durable'],
        comparatif: {
          colonnes: ['Rinçage d’un radiateur', 'Désembouage'],
          lignes: [
            ['Zone traitée', 'Un radiateur', 'Tout le réseau'],
            ['Chaudière ou PAC', 'Non traitée', 'Traitée'],
            ['Durée de l’effet', 'Une saison, souvent moins', 'Durable avec protection'],
            ['Cause', 'Non traitée', 'Recherchée et corrigée'],
          ],
        },
      },
    ],
  },
  {
    id: 'pac-embouage',
    theme: 'eau',
    titre: 'Pompe à chaleur et boues',
    resume: 'Pourquoi une PAC supporte mal un ancien réseau non nettoyé.',
    vignette: 1,
    scene: { generateur: 'pac', boues: [0.35, 0.45, 0.5], particules: 0.5, eau: 'noire', radiateurs: ['chaud', 'froid_bas', 'froid_bas'] },
    etapes: [
      {
        titre: 'Ancien réseau, nouvelle PAC',
        duree: s(8),
        scene: { reperes: [{ ancre: 'radiateur1', texte: 'Boues accumulées depuis des années' }, { ancre: 'generateur', texte: 'PAC neuve' }] },
        technicien: 'Remplacer une chaudière par une PAC sur un réseau ancien : les boues accumulées pendant des années partent vers un échangeur à plaques aux canaux étroits, bien plus sensible qu’un corps de chauffe de chaudière.',
        client: 'Votre nouvelle pompe à chaleur reçoit l’eau de vos anciens radiateurs, souvent chargée de boues.',
        points: ['Échangeur à plaques : canaux étroits', 'Plus sensible qu’une chaudière'],
      },
      {
        titre: 'Échangeur à plaques encrassé',
        duree: s(10),
        scene: { bouesEchangeur: 0.85, debit: 1, alerte: 'Défaut débit', reperes: [{ ancre: 'echangeur', texte: 'Canaux bouchés' }, { ancre: 'circulateur', texte: 'Débit trop faible' }] },
        technicien: 'Le débit chute, l’écart de température augmente : la PAC se met en défaut (débit, haute pression en chauffe) et dégivre mal. Avec un débit trop faible, l’échangeur peut même geler pendant un dégivrage.',
        client: 'Les petits passages de l’échangeur se bouchent : la pompe à chaleur s’arrête en défaut et chauffe moins bien.',
        points: ['Défaut débit ou haute pression', 'Risque de gel en dégivrage', 'Écart départ/retour qui augmente'],
      },
      {
        titre: 'La bonne méthode',
        duree: s(11),
        scene: { bouesEchangeur: 0, boues: 0, debit: 2, alerte: null, eau: 'inhibiteur', particules: 0.04, pot: 'magnetique', potCharge: 0.2, radiateurs: ['chaud', 'chaud', 'chaud'], reperes: [{ ancre: 'pot', texte: 'Filtre magnétique sur le retour' }] },
        technicien: 'Avant la mise en service : désembouage du réseau existant, rinçage, inhibiteur compatible, filtre magnétique sur le retour avec vannes d’isolement, contrôle du débit minimal de la PAC. Nettoyer le filtre après les premières semaines.',
        client: 'On nettoie d’abord le circuit et on protège la PAC par un filtre magnétique. Elle fonctionne alors dans de bonnes conditions.',
        points: ['Désemboué avant mise en service', 'Filtre magnétique isolable', 'Débit minimal vérifié'],
      },
    ],
  },
  {
    id: 'air-purge',
    theme: 'air',
    titre: 'Air dans le réseau : désaération et purge',
    resume: 'Radiateur froid en haut, glouglous : l’air et comment l’évacuer.',
    vignette: 0,
    scene: { air: 0.6, radiateurs: ['froid_haut', 'chaud', 'froid_haut'] },
    etapes: [
      {
        titre: 'Les symptômes',
        duree: s(9),
        scene: { bruit: true, reperes: [{ ancre: 'radiateur0', texte: 'Froid en haut' }, { ancre: 'radiateur2', texte: 'Glouglous' }] },
        technicien: 'Air piégé en point haut : radiateur froid en haut, glouglous, circulateur bruyant ou désamorcé, pression qui baisse après purge. L’air vient du remplissage, des appoints ou d’une entrée d’air en dépression.',
        client: 'De l’air coincé en haut du radiateur l’empêche de chauffer et fait des bruits de glouglou.',
        points: ['Froid en haut = air ; froid en bas = boues', 'Origine : remplissage, appoints, dépression'],
      },
      {
        titre: 'Purge des radiateurs',
        duree: s(9),
        scene: { bruit: false, purge: true, debit: 0, air: 0.1, reperes: [{ ancre: 'purgeur0', texte: 'Ouvrir jusqu’à l’eau sans bulles' }] },
        technicien: 'Arrêter le circulateur quelques minutes pour laisser l’air monter. Purger chaque radiateur en commençant par le niveau le plus bas, refermer dès que l’eau sort sans bulles.',
        client: 'On ouvre la petite vis en haut du radiateur jusqu’à ce que l’air sorte et que l’eau arrive.',
        points: ['Circulateur à l’arrêt pendant la purge', 'Du niveau le plus bas vers le plus haut'],
      },
      {
        titre: 'Remise en pression',
        duree: s(9),
        scene: { purge: false, debit: 2, air: 0, radiateurs: ['chaud', 'chaud', 'chaud'], pression: 1.5, reperes: [{ ancre: 'manometre', texte: 'Pression à froid' }] },
        technicien: 'Après purge, refaire la pression à froid : environ 1 à 1,5 bar en maison individuelle, davantage en immeuble (hauteur d’eau plus une marge). Des appoints fréquents signalent une fuite à chercher : chaque appoint apporte de l’oxygène.',
        client: 'On remet la bonne pression, lisible sur le manomètre de la chaudière.',
        points: ['Maison : 1 à 1,5 bar à froid', 'Immeuble : selon la hauteur d’eau', 'Appoints fréquents = fuite'],
      },
      {
        titre: 'Séparateur d’air',
        duree: s(9),
        scene: { separateurAir: true, reperes: [{ ancre: 'separateur', texte: 'Séparateur de microbulles' }] },
        technicien: 'Purgeurs automatiques en points hauts et séparateur de microbulles sur le départ, en sortie de générateur, là où l’eau est la plus chaude et retient le moins de gaz. Fini les purges répétées.',
        client: 'Un séparateur d’air retire en continu les petites bulles : plus besoin de purger souvent.',
        points: ['Sur le départ, sortie générateur', 'Purgeurs automatiques en points hauts'],
      },
    ],
  },
  {
    id: 'vase-expansion',
    theme: 'air',
    titre: 'Le vase d’expansion',
    resume: 'Il absorbe la dilatation de l’eau. Dégonflé, il fait monter la pression.',
    vignette: 2,
    etapes: [
      {
        titre: 'Son rôle',
        duree: s(9),
        scene: { reperes: [{ ancre: 'vase', texte: 'Membrane : eau / gaz' }] },
        technicien: 'L’eau se dilate en chauffant (environ 3,5 % entre 10 et 90 °C). Le vase absorbe ce volume : une membrane sépare l’eau du gaz sous pression (azote ou air). La pression du réseau reste stable.',
        client: 'En chauffant, l’eau prend un peu plus de place. Le vase est un réservoir à coussin d’air qui absorbe ce surplus.',
        points: ['Dilatation ≈ 3,5 % de 10 à 90 °C', 'Membrane : eau d’un côté, gaz de l’autre'],
      },
      {
        titre: 'En chauffe',
        duree: s(8),
        scene: { vaseEau: 0.6, pression: 2, reperes: [{ ancre: 'vase', texte: 'L’eau entre, le gaz se comprime' }, { ancre: 'manometre', texte: 'Monte de quelques dixièmes' }] },
        technicien: 'En chauffe, l’eau entre dans le vase et comprime le gaz : la pression monte de quelques dixièmes de bar, puis redescend au refroidissement.',
        client: 'Quand le chauffage tourne, l’eau entre dans le vase, puis en ressort quand il refroidit.',
        points: ['Variation de pression modérée et réversible'],
      },
      {
        titre: 'Vase dégonflé',
        duree: s(10),
        scene: { vase: 'degonfle', vaseEau: 1, pression: 3, soupape: true, appoint: true, oxygene: true, reperes: [{ ancre: 'soupape', texte: 'La soupape crache' }, { ancre: 'manometre', texte: 'Pression qui grimpe' }, { ancre: 'appoint', texte: 'Appoints répétés' }] },
        technicien: 'Gaz perdu ou membrane percée : le vase est plein d’eau et n’absorbe plus rien. En chauffe la pression grimpe jusqu’à l’ouverture de la soupape (3 bar en individuel), puis chute à froid. Les appoints répétés apportent de l’oxygène : corrosion et boues.',
        client: 'Si le vase n’a plus d’air, la pression monte trop, la soupape de sécurité laisse couler de l’eau et il faut souvent en remettre.',
        points: ['Soupape 3 bar en individuel', 'Pression instable chaud/froid', 'Appoints = oxygène = boues'],
      },
      {
        titre: 'Contrôle et regonflage',
        duree: s(10),
        scene: { vase: 'ok', vaseEau: 0.3, pression: 1.5, soupape: false, appoint: false, oxygene: false, reperes: [{ ancre: 'vase', texte: 'Prégonflage contrôlé' }] },
        technicien: 'Contrôle côté eau à pression nulle (vase isolé et vidangé) : prégonflage ≈ hauteur statique en bar (hauteur d’eau / 10) + 0,3 bar. Regonfler à l’azote ou à l’air ; remplacer le vase si de l’eau sort par la valve (membrane percée).',
        client: 'À l’entretien, on vérifie la pression du coussin d’air et on le regonfle si besoin.',
        points: ['Prégonflage ≈ hauteur / 10 + 0,3 bar', 'Mesure côté eau à pression nulle', 'Eau à la valve = membrane percée'],
      },
    ],
  },
  {
    id: 'equilibrage',
    theme: 'hydraulique',
    titre: 'Équilibrage hydraulique',
    resume: 'Donner à chaque radiateur sa juste part d’eau chaude.',
    vignette: 0,
    etapes: [
      {
        titre: 'Réseau déséquilibré',
        duree: s(10),
        scene: { debits: [3, 2, 1], radiateurs: ['chaud', 'tiede', 'froid'], reperes: [{ ancre: 'radiateur0', texte: 'Trop de débit' }, { ancre: 'radiateur2', texte: 'Pas assez' }] },
        technicien: 'L’eau prend le chemin le plus facile : les radiateurs proches du générateur reçoivent trop de débit, les plus éloignés pas assez. Monter la température ou la vitesse du circulateur ne corrige pas : bruits et consommation en plus.',
        client: 'L’eau chaude passe surtout dans les radiateurs les plus proches. Les plus éloignés restent froids.',
        points: ['Le débit suit le chemin le moins résistant', 'Pousser le circulateur ne corrige pas'],
      },
      {
        titre: 'Réglage des organes',
        duree: s(10),
        scene: { vannes: ['regle', 'regle', 'ouvert'], debits: [2, 2, 2], radiateurs: ['chaud', 'chaud', 'tiede'], reperes: [{ ancre: 'radiateur0', texte: 'Té de réglage freiné' }] },
        technicien: 'Déterminer le débit de chaque émetteur (calcul ou relevé), régler les tés de retour, robinets d’équilibrage ou préréglages des robinets thermostatiques en freinant les plus proches. Contrôler par l’écart aller/retour de chaque émetteur (de 10 à 20 K selon le dimensionnement).',
        client: 'On règle une petite vanne sur chaque radiateur pour que chacun reçoive sa juste part d’eau chaude.',
        points: ['Freiner les émetteurs proches', 'Écart aller/retour : 10 à 20 K selon régime'],
      },
      {
        titre: 'Résultat',
        duree: s(9),
        scene: { radiateurs: ['chaud', 'chaud', 'chaud'], reperes: [{ ancre: 'circulateur', texte: 'Vitesse réduite possible' }] },
        technicien: 'Confort homogène, température de départ abaissable, circulateur en vitesse réduite, meilleur rendement (condensation, PAC). Équilibrer après un désembouage ou un changement de générateur.',
        client: 'Tous les radiateurs chauffent pareil, sans bruit, et l’installation consomme moins.',
        points: ['Départ plus bas = meilleur rendement', 'À refaire après désembouage ou changement de générateur'],
      },
    ],
  },
]);

/* ------------------------------------------------------------------ */
/* Lecture des données                                                  */
/* ------------------------------------------------------------------ */

export function trouverFiche(id, fiches = FICHES) {
  return fiches.find((f) => f.id === id) || null;
}

export function fichesParTheme(fiches = FICHES) {
  return THEMES
    .map((t) => ({ ...t, fiches: fiches.filter((f) => f.theme === t.id) }))
    .filter((t) => t.fiches.length > 0);
}

/** État complet de la scène à l'étape `index` : défaut, base de la fiche, puis étapes cumulées. */
export function etatScene(fiche, index) {
  const etapes = fiche?.etapes || [];
  const fin = Math.max(0, Math.min(etapes.length - 1, Number(index) || 0));
  const etat = { ...SCENE_DEFAUT, ...(fiche?.scene || {}), reperes: [] };
  for (let i = 0; i <= fin && i < etapes.length; i += 1) {
    const { reperes, ...reste } = etapes[i].scene || {};
    Object.assign(etat, reste);
    etat.reperes = i === fin ? (reperes || []) : [];
  }
  return etat;
}

/** Valeur propre à un radiateur d'un réglage donné en nombre ou en tableau. */
export function valeurRadiateur(valeur, i) {
  if (Array.isArray(valeur)) return Number(valeur[i]) || 0;
  return Number(valeur) || 0;
}

/** Débit d'un radiateur : son débit propre, nul s'il est fermé ou déposé. */
export function debitRadiateur(scene, i) {
  if (scene.vannes?.[i] === 'ferme' || scene.radiateurDepose === i) return 0;
  return Array.isArray(scene.debits) ? Number(scene.debits[i]) || 0 : scene.debit;
}

export function texteEtape(etape, niveau) {
  if (!etape) return { titre: '', texte: '', points: [] };
  const client = niveau === 'client';
  return {
    titre: etape.titre,
    texte: client ? etape.client : etape.technicien,
    points: client ? [] : etape.points || [],
  };
}

export function dureeFiche(fiche) {
  return (fiche?.etapes || []).reduce((total, e) => total + (e.duree || 0), 0);
}

export function formatDuree(ms) {
  const total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  if (min === 0) return `${sec} s`;
  if (sec === 0) return `${min} min`;
  return `${min} min ${String(sec).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ */
/* Lecteur pas à pas                                                    */
/* ------------------------------------------------------------------ */

export function lecteurInitial(fiche, { enLecture = true } = {}) {
  return { index: 0, total: fiche?.etapes?.length || 0, enLecture, termine: false };
}

/**
 * Transitions du lecteur.
 * Actions : lecture, pause, basculer, suivante, precedente, aller (index), finEtape, recommencer.
 * `finEtape` arrive quand la barre de progression de l'étape est pleine.
 */
export function lecteurReducer(etat, action) {
  const dernier = Math.max(0, etat.total - 1);
  switch (action?.type) {
    case 'lecture':
      if (etat.termine) return { ...etat, index: 0, termine: false, enLecture: true };
      return { ...etat, enLecture: true };
    case 'pause':
      return { ...etat, enLecture: false };
    case 'basculer':
      return lecteurReducer(etat, { type: etat.enLecture ? 'pause' : 'lecture' });
    case 'suivante':
      if (etat.index >= dernier) return { ...etat, enLecture: false, termine: true };
      return { ...etat, index: etat.index + 1, termine: false };
    case 'precedente':
      return { ...etat, index: Math.max(0, etat.index - 1), termine: false };
    case 'aller': {
      const index = Math.max(0, Math.min(dernier, Number(action.index) || 0));
      return { ...etat, index, termine: false };
    }
    case 'finEtape':
      if (!etat.enLecture) return etat;
      return lecteurReducer(etat, { type: 'suivante' });
    case 'recommencer':
      return { ...etat, index: 0, termine: false, enLecture: true };
    default:
      return etat;
  }
}

/* ------------------------------------------------------------------ */
/* Contrôle de cohérence (tests et garde en développement)              */
/* ------------------------------------------------------------------ */

const CLES_SCENE = new Set(Object.keys(SCENE_DEFAUT));

function verifierScene(scene, ou, erreurs) {
  for (const [cle, valeur] of Object.entries(scene || {})) {
    if (!CLES_SCENE.has(cle)) erreurs.push(`${ou} : réglage de scène inconnu « ${cle} »`);
    if (cle === 'eau' && !EAUX.includes(valeur)) erreurs.push(`${ou} : eau inconnue « ${valeur} »`);
    if (cle === 'radiateurs' && (!Array.isArray(valeur) || valeur.length !== 3 || valeur.some((v) => !CHALEURS.includes(v)))) erreurs.push(`${ou} : radiateurs invalides`);
    if (cle === 'vannes' && (!Array.isArray(valeur) || valeur.length !== 3 || valeur.some((v) => !VANNES.includes(v)))) erreurs.push(`${ou} : vannes invalides`);
    if (cle === 'reperes') {
      for (const r of valeur || []) {
        if (!ANCRES.includes(r.ancre)) erreurs.push(`${ou} : ancre inconnue « ${r.ancre} »`);
        if (!r.texte || r.texte.length > 40) erreurs.push(`${ou} : repère vide ou trop long « ${r.texte} »`);
      }
    }
  }
}

export function validerFiches(fiches = FICHES) {
  const erreurs = [];
  const ids = new Set();
  for (const f of fiches) {
    if (!f.id || ids.has(f.id)) erreurs.push(`identifiant manquant ou en double : ${f.id}`);
    ids.add(f.id);
    if (!THEMES.some((t) => t.id === f.theme)) erreurs.push(`${f.id} : thème inconnu`);
    if (!f.titre || !f.resume) erreurs.push(`${f.id} : titre ou résumé manquant`);
    if (!Array.isArray(f.etapes) || f.etapes.length < 3) erreurs.push(`${f.id} : moins de trois étapes`);
    if (!(f.vignette >= 0 && f.vignette < (f.etapes?.length || 0))) erreurs.push(`${f.id} : vignette hors des étapes`);
    verifierScene(f.scene, `${f.id} (base)`, erreurs);
    (f.etapes || []).forEach((e, i) => {
      const ou = `${f.id} étape ${i + 1}`;
      if (!e.titre) erreurs.push(`${ou} : titre manquant`);
      if (!e.technicien || !e.client) erreurs.push(`${ou} : un niveau de texte manque`);
      if (e.technicien === e.client) erreurs.push(`${ou} : textes technicien et client identiques`);
      if (!(e.duree >= DUREE_MIN && e.duree <= DUREE_MAX)) erreurs.push(`${ou} : durée hors bornes`);
      if (e.client && e.client.length > 200) erreurs.push(`${ou} : texte client trop long`);
      if (e.comparatif) {
        const n = e.comparatif.colonnes?.length || 0;
        if (n < 2 || (e.comparatif.lignes || []).some((l) => l.length !== n + 1)) erreurs.push(`${ou} : comparatif mal formé`);
      }
      verifierScene(e.scene, ou, erreurs);
    });
  }
  return erreurs;
}
