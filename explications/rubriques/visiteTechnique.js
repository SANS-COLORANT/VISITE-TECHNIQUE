// Rubrique : réussir une visite technique.
export default {
  id: 'visiteTechnique',
  titre: 'Visite technique',
  icone: 'document',
  resume: 'Relevé de l’existant, mesures, photos, plaques signalétiques et questions à poser.',
  fiches: [
    {
      id: 'vt-preparer', t: 'Préparer la visite', m: 'préparer visite technique dossier plans historique matériel',
      el: {
        x: ['boite', 220, 230, { w: 180, h: 160, t: 'Dossier' }],
        m: ['multi', 460, 160, { t: 'Outils' }],
        c: ['ecran', 460, 320, { t: 'Tablette' }],
        h: ['horl', 660, 230, { on: 1 }],
      },
      e: [
        ['Le dossier', 'Plans, factures, anciens rapports, contrat : ce qui existe déjà.', 'On rassemble les documents existants.', {}],
        ['Le matériel', 'Mètre, appareils de mesure chargés, lampe, tablette.', 'On prépare les outils de mesure.', {}],
        ['Le rendez-vous', 'Accès aux locaux techniques, clés, présence d’un interlocuteur.', 'On s’assure de pouvoir accéder à tout.', {}],
      ],
    },
    {
      id: 'vt-plaque-signaletique', t: 'Lire une plaque signalétique', m: 'plaque signalétique chaudière puissance année numéro série modèle',
      el: {
        x: ['boite', 400, 220, { w: 320, h: 200, t: 'Plaque' }],
        c: ['chaud', 120, 230, { on: 0, k: 'gaz', s: 0.5 }],
        e: ['ecran', 680, 230, { t: 'Photo' }],
      },
      e: [
        ['Les informations clés', 'Marque, modèle, numéro de série, année, puissances, pression maxi, gaz.', 'La plaque donne l’identité de l’appareil.', {}],
        ['La photographier', 'Photo nette et lisible, avant toute autre manipulation.', 'On la photographie lisiblement.', { e: { a: 1 } }],
        ['L’exploiter', 'Pièces détachées, notice, âge et performances.', 'Elle permet de retrouver pièces et notice.', { e: { a: 0 } }],
      ],
    },
    {
      id: 'vt-photos-methode', t: 'Prendre de bonnes photos', m: 'photos visite vue générale détail repère cadrage',
      el: {
        e: ['ecran', 400, 120, { t: 'Vue générale' }],
        a: ['chaud', 260, 300, { on: 1, k: 'cond', s: 0.5 }],
        b: ['pomp', 480, 320, { on: 1 }],
        c: ['van', 620, 320, { n: 1 }],
      },
      e: [
        ['Du général au détail', 'Une vue d’ensemble, puis chaque organe, puis les détails.', 'D’abord la vue d’ensemble, puis les détails.', {}],
        ['Avec repère', 'Un repère d’échelle ou d’emplacement aide à relire plus tard.', 'Un repère aide à s’y retrouver.', { e: { t: 'Détail' } }],
        ['Nommer', 'Légender la photo avec l’organe et le local.', 'Chaque photo est légendée.', {}],
      ],
    },
    {
      id: 'vt-schema-existant', t: 'Relever le schéma existant', m: 'relevé schéma hydraulique existant croquis organes sens',
      el: {
        c: ['chaud', 160, 230, { on: 1, k: 'gaz', s: 0.5 }],
        p: ['pomp', 340, 160, { on: 1, v: 1 }],
        v: ['v3', 500, 160, { n: 0.5 }],
        t: ['tu', [210, 160, 700, 160], { c: 'ch', v: 1 }],
        r: ['tu', [700, 300, 210, 300], { c: 'fr', v: 1 }],
      },
      e: [
        ['Suivre les tuyaux', 'Partir du générateur et suivre chaque départ.', 'On suit chaque tuyau depuis la chaudière.', {}],
        ['Noter chaque organe', 'Pompes, vannes, sondes, vases, avec leur position.', 'On note chaque appareil rencontré.', {}],
        ['Le sens de circulation', 'Indiquer départ et retour, sens des pompes.', 'On note le sens de l’eau.', {}],
      ],
    },
    {
      id: 'vt-questions-occupant', t: 'Les questions à poser', m: 'questions occupant usage confort plaintes historique pannes',
      el: {
        p: ['perso', 260, 280, { n: 0.6 }],
        q: ['perso', 520, 280, { n: 0.6 }],
        x: ['boite', 400, 110, { w: 260, h: 50, t: 'Écouter' }],
      },
      e: [
        ['Le confort', 'Pièces froides ou trop chaudes, bruits, odeurs.', 'Quelles pièces posent problème ?', {}],
        ['L’historique', 'Pannes, interventions, travaux récents.', 'Quelles pannes ou travaux récents ?', {}],
        ['Les attentes', 'Ce que le client veut obtenir : économies, confort, remplacement.', 'Qu’attendez-vous des travaux ?', {}],
      ],
    },
    {
      id: 'vt-mesures-de-base', t: 'Les mesures de base', m: 'mesures visite pression température débit tension',
      el: {
        a: ['mano', 180, 200, { n: 1.4, mx: 4, t: 'bar' }],
        b: ['thermo', 360, 200, { n: 62 }],
        c: ['pince', 540, 200, { t: '4,2 A' }],
        d: ['multi', 700, 200, { t: '231 V' }],
      },
      e: [
        ['Pression et températures', 'Pression du circuit, températures départ et retour.', 'On relève pression et températures.', {}],
        ['Électricité', 'Tension et courant des gros consommateurs.', 'On mesure la consommation électrique.', {}],
        ['Noter les conditions', 'Température extérieure et état de marche au moment de la mesure.', 'On note la météo et l’état de l’installation.', {}],
      ],
    },
    {
      id: 'vt-etat-general', t: 'Évaluer l’état général', m: 'état général corrosion fuites traces calorifuge vétusté',
      el: {
        t: ['tu', [100, 230, 700, 230], { c: 'ch', v: 1 }],
        g: ['goutte', 300, 270, { on: 1 }],
        p: ['part', 520, 230, { on: 1, w: 80, h: 20, n: 0.6, c: '#8B4513' }],
      },
      e: [
        ['Les traces', 'Fuites, coulures, corrosion, dépôts.', 'On cherche les traces de fuite ou de rouille.', { g: { a: 1 } }],
        ['Les isolants', 'Calorifuge absent ou dégradé.', 'On vérifie les isolants.', { g: { a: 0 } }],
        ['Classer', 'Bon, à surveiller, à remplacer.', 'On classe : bon, à surveiller, à remplacer.', {}],
      ],
    },
    {
      id: 'vt-mesurer-pieces', t: 'Mesurer les pièces', m: 'relevé dimensions pièces surface volume télémètre',
      el: {
        p: ['piece', 400, 240, { w: 480, h: 280, t: '4,20 × 3,80' }],
        f: ['fleche', 160, 100, { dx: 480, dy: 0, c: '#8A8178', on: 1 }],
        x: ['fenetre', 560, 240, { n: 0 }],
      },
      e: [
        ['Longueurs et hauteur', 'Télémètre pour les dimensions, hauteur sous plafond.', 'On mesure longueur, largeur et hauteur.', {}],
        ['Les ouvertures', 'Fenêtres et portes, leur type et leur orientation.', 'On note les fenêtres et leur orientation.', {}],
        ['Pour calculer', 'Surfaces et volumes servent aux calculs de déperditions et de ventilation.', 'Ces mesures servent aux calculs.', {}],
      ],
    },
    {
      id: 'vt-acces-contraintes', t: 'Repérer les contraintes', m: 'contraintes accès passage gaines évacuation emplacement chantier',
      el: {
        m: ['maison', 400, 240, { w: 440, h: 260, n: 0.4 }],
        a: ['boite', 200, 380, { w: 120, h: 40, t: 'Accès' }],
        b: ['boite', 600, 380, { w: 120, h: 40, t: 'Évacuation' }],
      },
      e: [
        ['Les accès', 'Passage des équipements : portes, escaliers, poids.', 'Par où faire passer le matériel ?', {}],
        ['Les réseaux', 'Où passer tuyaux, gaines, câbles ; évacuations disponibles.', 'Où passer les tuyaux et les câbles ?', {}],
        ['L’emplacement', 'Place pour les nouveaux équipements, bruit, distances.', 'Où placer les nouveaux appareils ?', {}],
      ],
    },
    {
      id: 'vt-electricite-existante', t: 'Relever l’électricité existante', m: 'tableau électrique abonnement puissance disponible différentiel relevé',
      el: {
        t: ['tabl', 300, 230, { w: 260, h: 280 }],
        c: ['cptE', 600, 160, { t: '9 kVA' }],
        d: ['diff', 600, 320, { on: 1 }],
      },
      e: [
        ['L’abonnement', 'Puissance souscrite et type (mono ou tri).', 'Quelle puissance d’abonnement ?', {}],
        ['Le tableau', 'Place disponible, protections, état.', 'Le tableau a-t-il de la place ?', {}],
        ['La terre', 'Présence d’une terre et de différentiels.', 'Y a-t-il une prise de terre ?', {}],
      ],
    },
    {
      id: 'vt-conduit-existant', t: 'Relever le conduit de fumée', m: 'relevé conduit fumée diamètre hauteur tubage état ramonage',
      el: {
        c: ['chem', 400, 260, { h: 320, n: 0.6, on: 0 }],
        x: ['boite', 620, 160, { w: 160, h: 40, t: 'Ø 153 mm' }],
        y: ['boite', 620, 300, { w: 160, h: 40, t: 'Hauteur 8 m' }],
      },
      e: [
        ['Dimensions', 'Section, hauteur, nombre de coudes.', 'On mesure le conduit.', {}],
        ['État', 'Tubage, dégradations, certificat de ramonage.', 'On vérifie son état.', {}],
        ['Compatibilité', 'Le futur appareil peut-il s’y raccorder ?', 'Le nouvel appareil pourra-t-il l’utiliser ?', {}],
      ],
    },
    {
      id: 'vt-consommations', t: 'Récupérer les consommations', m: 'consommations factures historique kwh comparaison',
      el: {
        g: ['graph', 400, 200, { w: 480, h: 220, pts: [0.8, 0.7, 0.5, 0.3, 0.2, 0.3, 0.6, 0.85] }],
        x: ['cptE', 680, 380, { t: 'kWh/an' }],
        f: ['boite', 120, 380, { w: 140, h: 40, t: 'Factures' }],
      },
      e: [
        ['Les factures', 'Plusieurs années de consommations.', 'On récupère les factures.', {}],
        ['Normaliser', 'Corriger selon la rigueur des hivers (DJU).', 'On tient compte des hivers plus ou moins froids.', {}],
        ['Comparer', 'Comparer aux ratios habituels pour ce type de bâtiment.', 'On compare aux bâtiments similaires.', {}],
      ],
    },
    {
      id: 'vt-securite-constat', t: 'Signaler un danger constaté', m: 'danger constaté sécurité co gaz électrique signalement immédiat',
      el: {
        d: ['detect', 260, 200, { on: 1, k: 'CO', a: 1 }],
        e: ['eclair', 460, 200, {}],
        p: ['perso', 620, 300, { n: 0.6 }],
      },
      e: [
        ['Un danger immédiat', 'Fuite de gaz, CO, risque électrique : priorité absolue.', 'Un danger passe avant tout.', {}],
        ['Informer', 'Prévenir l’occupant immédiatement, mettre en sécurité si possible.', 'On prévient tout de suite.', {}],
        ['Tracer', 'Noter le constat, l’action et l’heure.', 'On note ce qui a été constaté.', {}],
      ],
    },
    {
      id: 'vt-rapport-structure', t: 'Structurer le rapport', m: 'rapport visite structure constats préconisations photos',
      el: {
        a: ['boite', 400, 100, { w: 260, h: 40, t: 'Contexte' }],
        b: ['boite', 400, 200, { w: 260, h: 40, t: 'Constats' }],
        c: ['boite', 400, 300, { w: 260, h: 40, t: 'Préconisations' }],
        f: ['fleche', 560, 120, { dx: 0, dy: 160, c: '#8A8178', on: 1 }],
      },
      e: [
        ['Le contexte', 'Site, date, interlocuteurs, objet.', 'On rappelle le contexte.', {}],
        ['Les constats', 'Faits observés et mesurés, photos à l’appui.', 'On décrit ce qui a été vu.', {}],
        ['Les préconisations', 'Actions proposées, priorisées.', 'On propose des actions, par priorité.', {}],
      ],
    },
    {
      id: 'vt-prioriser', t: 'Prioriser les actions', m: 'priorités sécurité conformité économie confort urgence',
      el: {
        a: ['jauge', 400, 120, { w: 300, n: 1, t: 'Sécurité' }],
        b: ['jauge', 400, 220, { w: 300, n: 0.7, t: 'Conformité' }],
        c: ['jauge', 400, 320, { w: 300, n: 0.5, t: 'Économies / confort' }],
        p: ['perso', 680, 230, { n: 0.6 }],
      },
      e: [
        ['D’abord la sécurité', 'Ce qui met en danger passe en premier.', 'La sécurité passe en premier.', { a: { a: 1 } }],
        ['Puis la conformité', 'Les écarts réglementaires.', 'Puis ce qui doit être mis aux normes.', { a: { a: 0 } }],
        ['Enfin le confort et les économies', 'Avec chiffrage et gains estimés.', 'Puis les améliorations.', {}],
      ],
    },
    {
      id: 'vt-restituer-client', t: 'Restituer au client', m: 'restitution client explication simple visuel décision',
      el: {
        p: ['perso', 260, 280, { n: 0.6 }],
        e: ['ecran', 480, 200, { t: 'Synthèse' }],
        q: ['perso', 660, 280, { n: 0.6 }],
      },
      e: [
        ['Simple', 'Trois messages clés plutôt qu’une liste exhaustive.', 'On résume en quelques points clairs.', {}],
        ['Visuel', 'Photos et schémas parlent plus qu’un long texte.', 'Les photos aident à comprendre.', {}],
        ['Une décision', 'Les options et leurs conséquences pour choisir.', 'On présente les choix possibles.', {}],
      ],
    },
  ],
};
