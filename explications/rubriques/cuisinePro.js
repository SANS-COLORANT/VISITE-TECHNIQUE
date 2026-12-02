// Rubrique : cuisines professionnelles.
export default {
  id: 'cuisinePro',
  titre: 'Cuisine professionnelle',
  icone: 'flame',
  resume: 'Hottes, compensation, gaz de cuisson, graisses, lave-vaisselle et sécurité.',
  fiches: [
    {
      id: 'cuis-hotte-pro', t: 'La hotte professionnelle', m: 'hotte professionnelle cuisine extraction filtres graisse débit',
      el: {
        h: ['boite', 400, 110, { w: 360, h: 60, t: 'Hotte' }],
        f: ['flam', 400, 300, { on: 1 }],
        p: ['part', 400, 200, { on: 1, c: '#95A5A6' }],
        g: ['ga', [400, 80, 400, 20], { c: 'ex', v: 1 }],
      },
      e: [
        ['Capter', 'La hotte capte vapeurs, fumées et graisses au-dessus des appareils.', 'La hotte aspire les fumées de cuisson.', {}],
        ['Filtrer', 'Des filtres à chocs arrêtent les graisses.', 'Des filtres arrêtent la graisse.', {}],
        ['Le débit', 'Dimensionné selon les appareils de cuisson.', 'Le débit dépend des appareils.', {}],
      ],
    },
    {
      id: 'cuis-air-compensation', t: 'L’air de compensation', m: 'air compensation cuisine dépression portes sifflement',
      el: {
        h: ['boite', 300, 110, { w: 260, h: 60, t: 'Extraction' }],
        a: ['fleche', 600, 300, { dx: -140, dy: 0, c: '#3498DB', on: 1 }],
        p: ['piece', 400, 260, { w: 480, h: 260, t: '' }],
      },
      e: [
        ['Remplacer l’air', 'Tout l’air extrait doit être compensé par de l’air neuf.', 'L’air aspiré doit être remplacé.', {}],
        ['Sinon', 'Dépression : portes qui sifflent, hotte qui aspire mal.', 'Sinon, les portes sifflent et la hotte aspire mal.', {}],
        ['Le confort', 'Air introduit à basse vitesse, préchauffé en hiver.', 'L’air arrive doucement et réchauffé.', {}],
      ],
    },
    {
      id: 'cuis-asservissement-gaz', t: 'Gaz asservi à la ventilation', m: 'asservissement gaz ventilation électrovanne cuisine sécurité',
      el: {
        v: ['vent', 220, 120, { on: 1 }],
        e: ['robgaz', 400, 300, { n: 1 }],
        b: ['brul', 600, 300, { on: 1 }],
        l: ['fi', [220, 160, 400, 260], { c: 'cmd', v: 1 }],
      },
      e: [
        ['La règle', 'Le gaz n’arrive aux appareils que si l’extraction fonctionne.', 'Pas de gaz sans ventilation.', {}],
        ['L’électrovanne', 'Elle se ferme si la ventilation s’arrête.', 'Une vanne coupe le gaz si le ventilateur s’arrête.', { v: { on: 0 }, e: { n: 0 }, b: { on: 0 } }],
        ['Le réarmement', 'Réarmement manuel après contrôle.', 'On remet en route après vérification.', {}],
      ],
    },
    {
      id: 'cuis-coupure-urgence', t: 'La coupure d’urgence', m: 'coupure urgence gaz électricité cuisine bouton arrêt',
      el: {
        b: ['bout', 220, 230, { on: 1 }],
        g: ['robgaz', 440, 160, { n: 1 }],
        t: ['tabl', 440, 320, { on: 1 }],
      },
      e: [
        ['Un geste', 'Un bouton coupe gaz et électricité des appareils.', 'Un bouton coupe tout.', {}],
        ['Accessible', 'Placé près de la sortie, bien signalé.', 'Il est près de la sortie.', {}],
        ['Tester', 'Essayer régulièrement son fonctionnement.', 'On le teste régulièrement.', { g: { n: 0 } }],
      ],
    },
    {
      id: 'cuis-nettoyage-conduits', t: 'Nettoyer les conduits d’extraction', m: 'nettoyage conduit extraction graisse incendie certificat',
      el: {
        g: ['ga', [120, 160, 680, 160], { c: 'ex', v: 1 }],
        d: ['part', 400, 160, { on: 1, c: '#7E5109' }],
        f: ['flam', 600, 160, { on: 0 }],
      },
      e: [
        ['La graisse s’accumule', 'Les conduits se couvrent d’un dépôt gras.', 'La graisse colle dans les conduits.', {}],
        ['Le risque', 'Ce dépôt peut s’enflammer et propager un feu.', 'Elle peut prendre feu.', { f: { on: 1 } }],
        ['Le nettoyage', 'Nettoyage périodique par une entreprise spécialisée.', 'Un nettoyage régulier par des spécialistes.', { f: { on: 0 }, d: { on: 0 } }],
      ],
    },
    {
      id: 'cuis-bac-graisse', t: 'Le bac à graisse', m: 'séparateur graisse bac cuisine évacuation vidange',
      el: {
        e: ['tu', [120, 160, 300, 160], { c: 'va', v: 1 }],
        b: ['cuve', 400, 260, { n: 0.6, s: 0.6 }],
        s: ['tu', [500, 300, 680, 300], { c: 'va', v: 1 }],
        g: ['part', 400, 200, { on: 1, c: '#F4D03F' }],
      },
      e: [
        ['Séparer', 'Les graisses flottent et restent dans le bac.', 'La graisse flotte et reste dans le bac.', {}],
        ['Protéger', 'Évite de boucher les canalisations.', 'Les tuyaux ne se bouchent pas.', {}],
        ['Vidanger', 'Vidange régulière par une entreprise agréée.', 'On le vide régulièrement.', {}],
      ],
    },
    {
      id: 'cuis-lave-vaisselle-pro', t: 'Le lave-vaisselle professionnel', m: 'lave-vaisselle professionnel rinçage 85 degrés surchauffeur adoucisseur',
      el: {
        l: ['boite', 300, 230, { w: 200, h: 200, t: 'Lave-vaisselle' }],
        t: ['thermo', 540, 160, { n: 85 }],
        a: ['adouc', 540, 320, { on: 1 }],
      },
      e: [
        ['Le rinçage', 'Eau très chaude en rinçage pour l’hygiène.', 'Rinçage à très haute température.', {}],
        ['Le surchauffeur', 'Une résistance porte l’eau à température.', 'Une résistance chauffe l’eau.', {}],
        ['L’eau douce', 'Un adoucisseur évite le tartre sur la vaisselle et les résistances.', 'L’eau adoucie évite le calcaire.', {}],
      ],
    },
    {
      id: 'cuis-recuperation-buees', t: 'Récupérer la chaleur des buées', m: 'récupération chaleur buées lave-vaisselle condensation',
      el: {
        l: ['boite', 260, 260, { w: 180, h: 180, t: 'Lave-vaisselle' }],
        b: ['part', 260, 140, { on: 1, c: '#ECF0F1' }],
        x: ['ech', 520, 140, { on: 1 }],
        e: ['tu', [580, 140, 680, 140], { c: 'ef', v: 1 }],
      },
      e: [
        ['Les buées', 'Les vapeurs chaudes partent à l’extraction.', 'La vapeur chaude est perdue.', {}],
        ['Un échangeur', 'Elles préchauffent l’eau froide d’alimentation.', 'Elle réchauffe l’eau qui arrive.', {}],
        ['Le double gain', 'Moins d’énergie et moins de buées dans la cuisine.', 'On économise et la cuisine est moins humide.', {}],
      ],
    },
    {
      id: 'cuis-four-mixte', t: 'Le four mixte', m: 'four mixte vapeur convection générateur détartrage',
      el: {
        f: ['boite', 300, 230, { w: 220, h: 220, t: 'Four' }],
        v: ['bulles', 300, 230, { on: 1 }],
        t: ['robi', 560, 160, { on: 1 }],
        a: ['adouc', 560, 320, { on: 1 }],
      },
      e: [
        ['Air et vapeur', 'Il combine chaleur sèche et vapeur.', 'Il cuit à l’air chaud et à la vapeur.', {}],
        ['L’eau', 'Le générateur de vapeur demande une eau traitée.', 'Il lui faut une eau traitée.', {}],
        ['L’entretien', 'Détartrage et nettoyage réguliers.', 'On le détartre régulièrement.', {}],
      ],
    },
    {
      id: 'cuis-chambre-negative-cuisine', t: 'Les froids d’une cuisine', m: 'cuisine froid armoire chambre froide groupe chaleur local',
      el: {
        a: ['boite', 200, 230, { w: 120, h: 180, t: 'Armoire' }],
        b: ['boite', 400, 230, { w: 120, h: 180, t: 'Chambre' }],
        u: ['ue', 620, 230, { on: 1 }],
      },
      e: [
        ['Plusieurs équipements', 'Armoires, chambres, cellules, tables réfrigérées.', 'Beaucoup d’appareils de froid.', {}],
        ['La chaleur rejetée', 'Les groupes intégrés chauffent la cuisine.', 'Leurs moteurs chauffent la cuisine.', {}],
        ['Déporter', 'Des groupes à l’extérieur améliorent le confort.', 'Mieux vaut mettre les moteurs dehors.', {}],
      ],
    },
    {
      id: 'cuis-temperature-confort', t: 'La chaleur en cuisine', m: 'chaleur cuisine confort personnel ventilation rafraîchissement',
      el: {
        p: ['perso', 400, 280, { n: 0.6 }],
        f: ['flam', 220, 300, { on: 1 }],
        t: ['thermo', 600, 230, { n: 32 }],
      },
      e: [
        ['Les apports', 'Appareils de cuisson et froid dégagent beaucoup de chaleur.', 'Une cuisine devient très chaude.', {}],
        ['Le confort', 'Air de compensation rafraîchi ou soufflage localisé.', 'On souffle de l’air frais sur les postes.', { t: { n: 27 } }],
        ['La santé', 'La chaleur fatigue et augmente les risques.', 'La chaleur fatigue le personnel.', {}],
      ],
    },
    {
      id: 'cuis-induction', t: 'L’induction en cuisine pro', m: 'induction cuisine professionnelle rendement chaleur ambiante',
      el: {
        i: ['boite', 300, 300, { w: 240, h: 60, t: 'Induction' }],
        a: ['aimant', 300, 220, { on: 1 }],
        t: ['thermo', 580, 230, { n: 26 }],
      },
      e: [
        ['Le principe', 'Le champ chauffe directement le récipient.', 'C’est la casserole qui chauffe.', {}],
        ['Moins de chaleur perdue', 'La cuisine chauffe beaucoup moins.', 'La cuisine reste plus fraîche.', {}],
        ['Moins d’extraction', 'Les débits d’extraction peuvent être réduits.', 'On peut aspirer moins.', {}],
      ],
    },
    {
      id: 'cuis-detection-incendie-hotte', t: 'L’extinction sous hotte', m: 'extinction automatique hotte incendie friteuse agent',
      el: {
        h: ['boite', 400, 110, { w: 360, h: 60, t: 'Hotte' }],
        f: ['flam', 400, 300, { on: 1 }],
        d: ['detect', 260, 160, { k: 'fumee', on: 1 }],
        b: ['goutte', 400, 200, { on: 0 }],
      },
      e: [
        ['Le risque', 'Les feux de friteuse sont violents.', 'Les friteuses peuvent prendre feu.', {}],
        ['L’extinction', 'Un système déclenche un agent extincteur sur les appareils.', 'Un système éteint automatiquement.', { b: { on: 1 }, f: { on: 0 } }],
        ['La coupure', 'Il coupe aussi le gaz et l’électricité.', 'Il coupe aussi le gaz.', {}],
      ],
    },
    {
      id: 'cuis-eau-chaude-cuisine', t: 'L’eau chaude d’une cuisine', m: 'eau chaude cuisine besoin pointe stockage débit',
      el: {
        b: ['cuve', 240, 260, { n: 0.8, c: 'ecs', s: 0.7 }],
        r: ['robi', 520, 160, { on: 1 }],
        g: ['graph', 520, 330, { w: 220, h: 100, pts: [0.2, 0.9, 0.3, 0.8, 0.2] }],
      },
      e: [
        ['Des pointes', 'Forte demande au plonge après les services.', 'Gros besoins après les repas.', {}],
        ['Le stockage', 'Un volume de stockage absorbe ces pointes.', 'Un ballon couvre ces pointes.', {}],
        ['La température', 'Températures adaptées pour l’hygiène et la sécurité.', 'Une température adaptée.', {}],
      ],
    },
    {
      id: 'cuis-gaz-flexibles', t: 'Les raccordements gaz des appareils', m: 'flexible gaz appareil cuisson date validité robinet',
      el: {
        r: ['robgaz', 220, 230, { n: 1 }],
        f: ['tu', [260, 230, 500, 300], { c: 'gz', v: 1 }],
        b: ['brul', 580, 300, { on: 1 }],
      },
      e: [
        ['Le flexible', 'Raccordement souple adapté au gaz, avec date de validité.', 'Le tuyau souple a une date limite.', {}],
        ['Le robinet', 'Un robinet de commande accessible avant chaque appareil.', 'Un robinet devant chaque appareil.', {}],
        ['Le contrôle', 'Vérifier l’état et l’échéance lors des visites.', 'On vérifie l’état et la date.', {}],
      ],
    },
    {
      id: 'cuis-hygiene-reseaux', t: 'L’hygiène des réseaux d’eau', m: 'hygiène réseau eau cuisine bras mort légionelle température',
      el: {
        t: ['tu', [120, 230, 680, 230], { c: 'ecs', v: 1 }],
        m: ['tu', [400, 230, 400, 370], { c: 'ecs', v: 0 }],
        th: ['thermo', 600, 130, { n: 55 }],
      },
      e: [
        ['Les bras morts', 'Les tronçons sans circulation favorisent les bactéries.', 'L’eau qui stagne est risquée.', { m: { a: 1 } }],
        ['Supprimer', 'Retirer les piquages inutilisés.', 'On supprime les tuyaux inutiles.', { m: { a: 0 } }],
        ['Les températures', 'Eau chaude assez chaude, eau froide assez froide.', 'Le chaud reste chaud, le froid reste froid.', {}],
      ],
    },
  ],
};
