import { formaterReleves } from './releveMultiligne.js';
import { filtrerLignesRapport } from './reportRowVisibility.js';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as ImageManipulator from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { NativeModules } from 'react-native';
import { lireOctetsFichier, ecrirePdfFichier } from './reportFileIo.js';
import { creerFichierSafDepuisFichier } from './metraStorage.js';
import { getDb } from './db.js';
import { projectReportMaterials, fullReportLabel, formatReportMeasurement, A4_REPORT_POINTS, ensureReportA4 } from './reportFidelity.js';
import { reportMarker, installReportNavigation } from './reportPdfNavigation.js';
import { obtenirTrame, DEFAULT_TRAME_ID, normaliserSectionCode } from './trameRegistry.js';
import { lireTramePourVisite } from './visitTrameContext.js';
import { construireRemarDynamiquePourRapport, remarDynamicOwnsMapping } from './remarDynamicExportDb.js';
import { readNetworkProgrammingForVisit } from './networkProgrammingDb.js';
import { networkTemperatureSeries, validateWeeklySchedule, formatWeeklySchedule, pointsFromLegacy } from './networkProgramming.js';
import { lireContextePhotosRemar, contextePhotoRemar } from './remarPhotoContext.js';
import { REPORT_COVER, REPORT_LOGO, REPORT_OPQIBI } from './reportBrandAssets.js';
import { listerAliasesPreAllumage } from './preAllumageAliases.js';
import { chargerPreAllumageModulaire } from './preAllumageModularDb.js';
import { getStatsPatrimoineSelection } from './patrimoineDb.js';
import { filterEcsSections, hasEcsForVisit, isEcsOnlyContent } from './ecsApplicability.js';
import { candidateSectionCodes } from './intranetStorageAliases.js';
import { measurementReportComment } from './visitMeasurements.js';
import { withVisitTimePanels, VISIT_TIME_KEY } from './visitTime.js';
import { enrichirLibellesRemarques } from './remarkLabelsDb.js';
import { remarquePourExport } from './remarkPresentation.js';

const MIME_PDF = 'application/pdf';
const MIME_WORD = 'application/msword';
const ORANGE = '#F07E31';
const ORANGE_DARK = '#EF720B';
const PEACH = '#F8CBAD';
const GREY = '#595959';

// Fichiers binaires embarques directement dans l'APK. Aucun visuel de rapport
// n'est stocke en Base64 dans le code JavaScript.
const REPORT_ASSET_MODULES = Object.freeze({
  businessSpirals: [
    require('./assets/report/spiral-red-orange.jpg'),
    require('./assets/report/spiral-yellow-green.jpg'),
    require('./assets/report/spiral-green-red.jpg'),
    require('./assets/report/spiral-multicolor-alt.jpg'),
  ],
  pageMark: require('./assets/report/spiral-multicolor.png'),
});

// Report order is independent of the simplified field navigation.
const PA_REPORT_ORDER = Object.freeze([
  'p-pa-infos', 'p-pa-batiments', 'p-pa-compteurs', 'p-pa-regulation',
  'p-pa-chaufferie', 'p-pa-sst', 'p-pa-conclusion',
]);

const REPORT_SECTION_META = Object.freeze({
  'p-infos': { titre: 'INFORMATIONS GÉNÉRALES', banner: true },
  'p-distrib': { titre: null, banner: false },
  'p-regulation': { titre: 'PARAMÈTRES DE RÉGULATION', banner: true },
  'p-releves': { titre: 'RELEVÉS DES INDICATEURS', banner: true },
  'p-conf-local': { titre: 'CONFORMITÉ LOCAL', banner: true },
  'p-conf-energie': { titre: 'CONFORMITÉ ÉNERGIE', banner: true },
  'p-conf-chauffage': { titre: 'CONFORMITÉ CHAUFFAGE', banner: true },
  'p-conf-ecs': { titre: 'CONFORMITÉ ECS', banner: true },
  'p-conf-adouc': { titre: 'CONFORMITÉ ADOUCISSEUR', banner: true },
});

function esc(v = '') {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function court(v = '', max = 52) {
  const brut = String(v || '').split('||')[0].replace(/\s+/g, ' ').trim();
  if (!brut) return '';
  const phrase = brut.split(/[\n.;!?]/)[0].trim() || brut;
  return phrase.length > max ? `${phrase.slice(0, max - 1).trim()}…` : phrase;
}

function propre(v = 'Rapport') {
  return String(v || 'Rapport')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'Rapport';
}

function dateFr(v) {
  if (!v) return '';
  const m = String(v).slice(0, 10).split('-');
  return m.length === 3 ? `${m[2]}/${m[1]}/${m[0]}` : String(v);
}

function valeurChamp(champs, cle) {
  const row = (champs || []).find((r) => r.cle === cle && String(r.valeur ?? '').trim() !== '');
  return row?.valeur || '';
}

function titreLocalDepuisChamps(champs) {
  return fullReportLabel(valeurChamp(champs, 'Nom du local') || valeurChamp(champs, 'Type de LT'), 'Installation technique');
}

function typeLocalDepuisChamps(champs) {
  return court(valeurChamp(champs, 'Type de LT') || '', 80);
}

function titreSectionRapport(panelId, fallback) {
  return REPORT_SECTION_META[panelId]?.titre || fallback || panelId;
}

function classeAvis(avis) {
  const v = String(avis || '').trim().toUpperCase();
  if (v === 'S') return 'avisOk';
  if (v === 'N.S' || v === 'NS') return 'avisKo';
  return '';
}

function chunk(array, taille) {
  const out = [];
  for (let i = 0; i < array.length; i += taille) out.push(array.slice(i, i + taille));
  return out;
}

export async function finaliserVisiteRapport(visiteId) {
  const db = await getDb();
  await db.runAsync(`UPDATE visites SET statut='terminee', modifie_le=datetime('now') WHERE id=?`, [visiteId]);
}

export async function rouvrirVisiteRapport(visiteId) {
  const db = await getDb();
  await db.runAsync(`UPDATE visites SET statut='en_cours', modifie_le=datetime('now') WHERE id=?`, [visiteId]);
}

export async function listerVisitesRapportClient(clientId) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT v.id,v.date_visite,v.statut,v.progression_pct,v.trame_id,v.technicien,v.installation_id,
            s.id site_id,s.nom_site,s.adresse,c.nom nom_client,
            i.nom nom_local,i.type_code type_local
     FROM visites v
     JOIN sites s ON s.id=v.site_id
     JOIN clients c ON c.id=s.client_id
     LEFT JOIN installations i ON i.id=v.installation_id
     WHERE c.id=?
     ORDER BY s.nom_site COLLATE NOCASE, COALESCE(i.nom,'') COLLATE NOCASE, COALESCE(v.date_visite,'') DESC, v.modifie_le DESC`,
    [clientId]
  );
}

export async function chargerDonneesVisiteRapport(visiteId) {
  const db = await getDb();
  const visite = await db.getFirstAsync(
    `SELECT v.*,s.nom_site,s.adresse,c.id client_id,c.nom nom_client,
            i.nom nom_local_db,i.type_code type_local_db
     FROM visites v
     JOIN sites s ON s.id=v.site_id
     JOIN clients c ON c.id=s.client_id
     LEFT JOIN installations i ON i.id=v.installation_id
     WHERE v.id=?`,
    [visiteId]
  );
  if (!visite) throw new Error('Visite introuvable');

  const trame = await lireTramePourVisite(db, visite);
  const modelePreAllumage = trame.id === 'pre_allumage' ? await chargerPreAllumageModulaire(visiteId) : null;
  const [champs, controles, reseauxBruts, compteursBruts, remarques, photos, materielBrut, note, aliases, pointsLibresBruts, materialProvenances] = await Promise.all([
    db.getAllAsync(`SELECT * FROM champs_visite WHERE visite_id=?`, [visiteId]),
    db.getAllAsync(`SELECT * FROM controles_visite WHERE visite_id=?`, [visiteId]),
    db.getAllAsync(`SELECT * FROM reseaux WHERE visite_id=? ORDER BY ordre,id`, [visiteId]),
    db.getAllAsync(`SELECT * FROM compteurs WHERE visite_id=? ORDER BY rowid`, [visiteId]),
    db.getAllAsync(`SELECT * FROM remarques WHERE visite_id=? ORDER BY cree_le,id`, [visiteId]),
    db.getAllAsync(`SELECT * FROM photos WHERE visite_id=? ORDER BY cree_le,id`, [visiteId]),
    db.getAllAsync(`SELECT * FROM materiel WHERE visite_id=? ORDER BY cree_le,id`, [visiteId]),
    db.getFirstAsync(`SELECT contenu FROM notes WHERE visite_id=?`, [visiteId]),
    trame.id === 'pre_allumage' ? listerAliasesPreAllumage(visiteId) : Promise.resolve({}),
    db.getAllAsync('SELECT id,libelle,valeur,unite FROM points_mesure_visite WHERE visite_id=? ORDER BY cree_le,id', [visiteId]),
    db.getAllAsync(`SELECT DISTINCT p.entite_id,p.reference_externe,p.details_json FROM provenances p JOIN materiel m ON m.equipement_id=p.entite_id WHERE p.entite_type='equipement' AND p.origine='api_symfony' AND m.visite_id=?`, [visiteId]),
  ]);

  const ecsPresent = hasEcsForVisit(champs);
  const reseaux = reseauxBruts.filter(row => ecsPresent || !isEcsOnlyContent(row.nom_reseau));
  const compteurs = compteursBruts.filter(row => ecsPresent || !isEcsOnlyContent(row.label, row.destination));
  const materiel = materielBrut.filter(row => ecsPresent || !isEcsOnlyContent(row.categorie, row.designation));
  const pointsLibres = pointsLibresBruts.filter(row => ecsPresent || !isEcsOnlyContent(row.libelle));

  // Same stored structured network authority as the Excel export.
  // Never rewrite legacy columns in SQLite merely to construct a report.
  const programmed = await readNetworkProgrammingForVisit(db, visiteId);
  const reseauxRapport = reseaux.map((network) => {
    const extra = programmed.get(network.id);
    if (!extra) return network;
    const result = { ...network };
    if (extra.points?.length) {
      try {
        const series = networkTemperatureSeries(extra.points);
        result.t_ext_c = series.ext;
        result.t_dep_c = series.dep;
      } catch (error) {
        throw new Error('Courbe du réseau « ' + (network.nom_reseau || network.id) + ' » invalide : ' + String(error.message || error));
      }
    } else if (Array.isArray(extra.points) && pointsFromLegacy(network.t_ext_c, network.t_dep_c).length) {
      result.t_ext_c = '';
      result.t_dep_c = '';
    }
    const hasSchedule = extra.schedule && Object.values(extra.schedule.days || {})
      .some((periods) => Array.isArray(periods) && periods.length);
    if (hasSchedule) {
      try {
        validateWeeklySchedule(extra.schedule);
        result.consigne_programme_horaire = formatWeeklySchedule(extra.schedule);
      } catch (error) {
        throw new Error('Programme du réseau « ' + (network.nom_reseau || network.id) + ' » invalide : ' + String(error.message || error));
      }
    }
    return result;
  });

  const photosRemar = (trame.familyId || trame.id)==='remar_v1'
    ? await lireContextePhotosRemar(visiteId)
    : null;
  const remarDynamic = (trame.familyId || trame.id)==='remar_v1'
    ? await construireRemarDynamiquePourRapport(visiteId,trame)
    : { replacements:new Map(),details:[],hasDynamic:false };
  const dynamicPanels = new Set([
    'p-remar-cta','p-remar-filtres','p-remar-cta-mesures','p-remar-cta-energie',
    'p-remar-vmc','p-remar-froid','p-remar-reseaux','p-remar-releves',
  ]);

  const champMap = new Map(champs.map((r) => [`${r.section_code}||${r.cle}`, r.valeur ?? '']));
  const ctrlMap = new Map(controles.map((r) => [`${r.section_code}||${r.cle}`, r]));
  const sections = [];
  const consumedMeterIds=new Set();

  // PA technical rubriques remain reportable even though the UI hides their tabs.
  const reportOrder = modelePreAllumage
    ? [...new Set([...PA_REPORT_ORDER,
        ...modelePreAllumage.rubriques.map((r) => r.panel_id).filter((p) => p?.startsWith('p-pa-'))])]
    : (trame.ui?.tabOrder || []);
  const paLocals = new Map((modelePreAllumage?.locaux || []).map((l) => [l.id, l.nom]));
  for (const panelId of reportOrder) {
    if (panelId === 'SEP' || ['p-equip', 'p-remarques', 'p-photos'].includes(panelId)) continue;
    if (!ecsPresent && isEcsOnlyContent(panelId)) continue;
    const groups = [];

    if (modelePreAllumage && panelId.startsWith('p-pa-')) {
      for (const rubrique of modelePreAllumage.rubriques.filter((r) => r.panel_id === panelId)) {
        const localName = paLocals.get(rubrique.local_id);
        groups.push({
          title: localName && !String(rubrique.nom || '').includes(localName)
            ? `${localName} — ${rubrique.nom}` : rubrique.nom,
          sectionCode: rubrique.section_code,
          localId: rubrique.local_id,
          rows: [
            ...(rubrique.champs.some(c => c.cle_stockage === 'Date de visite') && !rubrique.champs.some(c => c.cle_stockage === VISIT_TIME_KEY)
              ? [{ label: VISIT_TIME_KEY, storageKey: VISIT_TIME_KEY, type: 'champ', avis: '', comment: champMap.get(`${rubrique.section_code}||${VISIT_TIME_KEY}`) || '' }] : []),
            ...rubrique.champs.map((c) => {
            const controle = ctrlMap.get(`${rubrique.section_code}||${c.cle_stockage}`);
            return {
              label: c.libelle,
              storageKey: c.cle_stockage,
              type: c.type_code,
              avis: c.type_code === 'controle' ? (controle?.avis || '') : '',
              comment: c.type_code === 'controle' ? (controle?.commentaire || '') : (champMap.get(`${rubrique.section_code}||${c.cle_stockage}`) || ''),
            };
          })],
        });
      }
      sections.push({
        panelId,
        title: titreSectionRapport(panelId, trame.ui.labels?.[panelId]),
        banner: false,
        breakBefore: false,
        groups,
      });
      continue;
    }

    for (const [section, fields] of Object.entries(filterEcsSections(panelId, withVisitTimePanels(trame.ui?.panels)?.[panelId], ecsPresent))) {
      // Une ancienne visite reste au format REMAR v1. Dans une visite avec
      // fiches multi-instances, ces rubriques fixes ne sont plus le formulaire :
      // les objets sont restitues plus bas par identifiant reel.
      const replacedSections = dynamicPanels.has(panelId) && (
        remarDynamic.details.some(row=>row[6]===panelId) ||
        (panelId==='p-remar-reseaux'&&reseaux.length>0) ||
        (panelId==='p-remar-releves'&&compteurs.length>0)
      );
      if (panelId === 'p-infos' && section === 'Général') continue;
      const code = normaliserSectionCode(panelId, section);
      groups.push({
        title: section,
        sectionCode: code,
        rows: (fields || []).map((f) => {
          const storageKeys = candidateSectionCodes(trame, panelId, section, f).map(sc => `${sc}||${f.cle}`);
          const measuredKey = storageKeys.find(key => champMap.has(key));
          const measuredValue = measuredKey ? champMap.get(measuredKey) : '';
          const controlKey = storageKeys.find(key => ctrlMap.has(key)) || `${code}||${f.cle}`;
          const remplacement = remarDynamic.replacements.get([panelId,section,f.cle].join('||'));
          const dynamiquePrioritaire = remarDynamicOwnsMapping({ panelId, section, cle: f.cle }, remarDynamic);
          // When a dynamic instance owns the official cell but is currently
          // empty, the legacy control must not be resurrected in PDF/Word.
          if (dynamiquePrioritaire && !remplacement) return null;
          const controle = remplacement && f.type==='controle'
            ? remplacement : ctrlMap.get(controlKey);
          const meterMatches=(['p-releves','p-remar-releves'].includes(panelId)&&f.type==='champ')?compteurs.filter(c=>String(c.destination||'')===String(f.cle||'')&&String(c.valeur??'').trim()):[];
          if(meterMatches.length){for(const c of meterMatches)consumedMeterIds.add(c.id);return {label:f.cle,type:f.type,avis:'',comment:meterMatches.map(c=>formatReportMeasurement(c.valeur,c.unite)).join('\n')};}
          return {
            label: f.cle,
            type: f.type,
            avis: f.type === 'controle' ? (controle?.avis || '') : '',
            comment: f.type === 'controle' ? (f.temperature === true || (panelId === 'p-releves' && section === 'Températures et pH')
              ? measurementReportComment(measuredValue, controle?.commentaire, Boolean(measuredKey))
              : (controle?.commentaire || ''))
              : (remplacement && f.type==='champ' ? (remplacement.valeur??'')
              : (panelId === 'p-remar-releves' && f.numericIndex && compteurs.some((c) => c.destination === f.cle)
                ? formaterReleves(compteurs.filter((c) => c.destination === f.cle))
                : measuredValue)),
          };
        }).filter((r) => r && (!replacedSections || r.avis || r.comment)),
      });
    }

    if (panelId==='p-remar-reseaux'&&reseauxRapport.length) {
      reseauxRapport.forEach((reseau,i)=>groups.push({
        title:reseau.nom_reseau||`Réseau ${i+1}`,
        rows:[
          {label:'Nom réseau',type:'champ',comment:reseau.nom_reseau||''},
          ...(/\becs\b/i.test(String(reseau.nom_reseau||''))&&/boucle|bouclage|retour|distribution/i.test(String(reseau.nom_reseau||''))
            ? [{label:'Température départ ECS',type:'champ',comment:reseau.t_dep_c||''},
               {label:'Température retour ECS',type:'champ',comment:reseau.t_retour_ecs_c||''},
               {label:'Température de Stockage',type:'champ',comment:reseau.t_stockage_ecs_c||''}]
            : [{label:'Température extérieure',type:'champ',comment:reseau.t_ext_c||''},
               {label:'Température départ',type:'champ',comment:reseau.t_dep_c||''},
               {label:'Courbe de chauffe',type:'champ',comment:reseau.courbe_de_chauffe||''}]),
          {label:'TNC',type:'champ',comment:reseau.tnc||''},
          {label:'Programmation',type:'champ',comment:reseau.consigne_programme_horaire||''},
        ],
      }));
    }
    if (panelId==='p-remar-releves'&&compteurs.length) {
      groups.push({title:'Compteurs complémentaires',rows:compteurs.filter(c=>!consumedMeterIds.has(c.id)).map(c=>({
        label:c.label||'Compteur',type:'champ',
        comment:formatReportMeasurement(c.valeur,c.unite),
      }))});
    }
    if (remarDynamic.hasDynamic && dynamicPanels.has(panelId)) {
      const grouped = new Map();
      for(const line of remarDynamic.details.filter(row=>row[6]===panelId
          && (ecsPresent || !isEcsOnlyContent(row[1], row[3], row[7], row[8])))) {
        const [famille,parent,parentId,element,elementId,type,onglet,rubrique,cle,valeur,avis,commentaire,source,statut] = line;
        const groupId = [parentId,elementId].join('::');
        if (!grouped.has(groupId)) grouped.set(groupId,{
          title: parent && parent!==element ? `${parent} — ${element}` : element,
          sectionCode: `remar.dynamic.${groupId}`,rows:[],
        });
        grouped.get(groupId).rows.push({
          label: cle==='Type / presence'?'Elément ajouté':cle,
          type:avis?'controle':'champ',avis:avis||'',
          comment:[valeur,commentaire,source?`Source : ${source}`:''].filter(Boolean).join(' · '),
        });
      }
      groups.push(...grouped.values());
    }

    if (panelId === 'p-regulation') {
      reseauxRapport.forEach((r, i) => groups.push({
        title: r.nom_reseau || `Réseau n°${i + 1}`,
        rows: [
          ...(/\becs\b/i.test(String(r.nom_reseau||''))&&/boucle|bouclage|retour|distribution/i.test(String(r.nom_reseau||''))
            ? [{label:'Température départ ECS',type:'champ',avis:'',comment:r.t_dep_c||''},
               {label:'Température retour ECS',type:'champ',avis:'',comment:r.t_retour_ecs_c||''},
               {label:'Température de Stockage',type:'champ',avis:'',comment:r.t_stockage_ecs_c||''}]
            : [{label:'T°ext(°C)',type:'champ',avis:'',comment:r.t_ext_c||''},
               {label:'T°dép(°C)',type:'champ',avis:'',comment:r.t_dep_c||''},
               {label:'Courbe de chauffe',type:'champ',avis:'',comment:r.courbe_de_chauffe||''}]),
          { label: 'Nom réseau', type: 'champ', avis: '', comment: r.nom_reseau || '' },
          { label: 'TNC', type: 'champ', avis: '', comment: r.tnc || '' },
          { label: 'Consigne et Programme horaire', type: 'champ', avis: '', comment: r.consigne_programme_horaire || '' },
        ],
      }));
    }

    if (panelId === 'p-releves' && compteurs.length) {
      groups.push({
        title: 'Compteurs complémentaires',
        rows: compteurs.filter(c=>!consumedMeterIds.has(c.id)).map((c) => ({
          label: c.label || 'Compteur',
          type: 'champ',
          avis: '',
          comment: formatReportMeasurement(c.valeur,c.unite),
        })),
      });
    }

    sections.push({
      panelId,
      title: titreSectionRapport(panelId, trame.ui.labels?.[panelId]),
      banner: REPORT_SECTION_META[panelId]?.banner === true,
      breakBefore: REPORT_SECTION_META[panelId]?.breakBefore === true,
      groups,
    });
  }

  if (pointsLibres.length) {
    sections.push({
      panelId: 'p-mesures-complementaires',
      title: 'MESURES COMPLÉMENTAIRES',
      banner: true,
      breakBefore: false,
      groups: [{
        title: 'Relevés complémentaires',
        rows: pointsLibres.map((point) => ({
          label: point.libelle || 'Mesure',
          storageKey: point.id,
          type: 'champ', avis: '',
          comment: formatReportMeasurement(point.valeur,point.unite),
        })),
      }],
    });
  }

  const localName = fullReportLabel(visite.nom_local_db || titreLocalDepuisChamps(champs), 'Installation technique');
  const localType = fullReportLabel(visite.type_local_db || typeLocalDepuisChamps(champs));
  const materialProjection=projectReportMaterials(materiel,materialProvenances);
  return {
    visite: { ...visite, nom_local: localName, type_local: localType },
    trame,
    sections,
    remarques: (await enrichirLibellesRemarques(db, visiteId, remarques, trame))
      .map(row => remarquePourExport(row, trame)),
    photos,
    photosRemar,
    materiel:materialProjection.rows,
    materielSource:materiel,
    materielDiagnostics:{removed:materialProjection.removed,conflicts:materialProjection.conflicts},
    reseaux: reseauxRapport,
    compteurs,
    pointsLibres,
    note: note?.contenu || '',
    aliases,
  };
}

function libelleReserveCourt(remarque) {
  const rattachement = court(remarque?.reference_libelle || '', 48);
  if (rattachement) return rattachement;
  const prestation = court(remarque?.prestation || '', 48);
  return prestation || 'Réserve';
}

function libellePhoto(photo, data) {
  // A caption edited in the Photos viewer takes precedence over the
  // equipment/reserve inferred name; the trailing ||filename is internal.
  const personnalisee = Number(photo.libelle_personnalise || 0) === 1 ? String(photo.label || '').split('||')[0].trim() : '';
  if (personnalisee) return personnalisee;
  const key = String(photo.entite_key || '');
  const [type, id] = key.split('||');
  const remarContext = data.photosRemar ? contextePhotoRemar(key,data.photosRemar) : null;
  const photoAvecOrigine = texte => {
    const label=String(texte||'Photo');
    return court(remarContext && !label.includes(remarContext.prefix)
      ? `${remarContext.prefix} · ${label}` : label,160);
  };

  if (type === 'remarque') {
    const r = data.remarques.find((x) => x.id === id);
    return photoAvecOrigine(libelleReserveCourt(r));
  }
  if (type === 'materiel' || type === 'equipement') {
    const m = (data.materielSource || data.materiel).find((x) => x.id === id || x.equipement_id === id);
    return photoAvecOrigine(m?.designation || m?.categorie || 'Équipement');
  }
  if (type === 'compteur' || type === 'compteur_site') {
    const c = data.compteurs?.find((x) => x.id === id || x.compteur_site_id === id);
    return court(c?.label || 'Compteur', 60);
  }
  if (type === 'reseau' || type === 'reseau_site') {
    const r = data.reseaux?.find((x) => x.id === id || x.reseau_site_id === id);
    return court(r?.nom_reseau || 'Réseau', 60);
  }

  const saved = fullReportLabel(String(photo.label || '').split('||')[0]);
  return photoAvecOrigine(saved || remarContext?.prefix || 'Photo générale');
}

export function preparerPhotosRapport(data, existantes = []) {
  const ancien = new Map((existantes || []).map((x) => [x.id, x]));
  return data.photos.map((p, i) => ({
    id: p.id,
    uri: p.uri,
    visiteId: data.visite.id,
    siteId: data.visite.site_id,
    siteLabel: data.visite.nom_site || 'Site',
    localLabel: data.visite.nom_local || data.visite.type_local || 'Installation technique',
    label: ancien.get(p.id)?.label || libellePhoto(p, data),
    exportAllowed: Number(p.inclure_export ?? (p.entite_key ? 1 : 0)) === 1,
    include: Number(p.inclure_export ?? (p.entite_key ? 1 : 0)) === 1 && ancien.get(p.id)?.include !== false,
    ordre: ancien.get(p.id)?.ordre ?? i,
    entiteKey: p.entite_key || null,
  })).sort((a, b) => a.ordre - b.ordre);
}

async function imageRapportBase64(uri, output = 'pdf', size = 'medium') {
  try {
    // PDF variants are private, fingerprinted and prepared with bounded concurrency.
    if(output==='pdf')return await require('./reportPhotoCache.js').getReportPhotoData(uri,size);
    const pdf = output === 'pdf';
    const r = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: pdf ? 720 : 900 } }],
      { compress: pdf ? 0.46 : 0.55, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return r.base64 ? `data:image/jpeg;base64,${r.base64}` : null;
  } catch {
    return null;
  }
}

function tableHtml(group, afficherLignesVides) {
  const rows = filtrerLignesRapport(group.rows, afficherLignesVides);
  if (!rows.length) return '';

  return `<div class="groupBlock"><h3>${esc(group.title)}</h3><table class="techTable"><thead><tr><th class="labelCol">Intitulé</th><th class="avisCol">Avis</th><th>Commentaire</th></tr></thead><tbody>${rows.map((r) => {
    const comment = String(r.comment || '').trim() || '/';
    const avis = String(r.avis || '').trim();
    const champClass = r.type === 'champ' ? 'champAvis' : '';
    return `<tr><td class="labelCell">${esc(r.label)}</td><td class="avisCell ${champClass} ${classeAvis(avis)}">${esc(avis)}</td><td class="reportComment">${esc(comment)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function sectionHtml(section, config) {
  const groups=(section.groups||[]).map(g=>tableHtml(g,config.afficherLignesVides)).filter(Boolean);
  if(!groups.length)return '';
  const banner=section.banner&&section.title?`<div class="sectionBanner">${esc(section.title)}</div>`:'';
  const breakClass=section.breakBefore?' pageBreakBefore':'';
  return `<section class="reportSection${breakClass}">${banner}${groups.join('')}</section>`;
}

function reservesHtml(data, config) {
  if (!config.remarques) return '';
  const lignes = data.remarques || [];
  if (!lignes.length && !config.afficherLignesVides) return '';
  const rows = lignes.length ? lignes : [{ poste: '', prestation: '', cree_le: '' }];
  return `<section class="reportSection"><div class="sectionBanner">REMARQUES PARTICULIÈRES</div><table class="reserveTable"><thead><tr><th>Poste</th><th>Prestation</th><th>Date de la réserve</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.poste || 'Remarques particulières')}</td><td>${esc(r.prestation || '/')}</td><td class="reserveDateCell">${esc(dateFr(String(r.intranet_date_reserve || r.cree_le || '').slice(0, 10)) || '/')}</td></tr>`).join('')}</tbody></table></section>`;
}

function notesHtml(data, config) {
  // Notes may be internal. The user must explicitly opt in for a client report.
  if (config.notes !== true || !String(data.note || '').trim()) return '';
  return `<section class="reportSection"><div class="sectionBanner">NOTE DE VISITE</div><div class="groupBlock" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(data.note)}</div></section>`;
}

function materielHtml(data, config) {
  if (!config.materiel) return '';
  const lignes = data.materiel || [];
  if (!lignes.length && !config.afficherLignesVides) return '';
  const rows = lignes.length ? lignes : [{}];
  return `<section class="reportSection"><div class="sectionBanner">LISTING MATÉRIEL</div><table class="materialTable"><thead><tr><th>Catégorie</th><th class="qty">Nombre</th><th>Désignation</th><th>Marque</th><th>Modèle</th><th class="year">Année</th></tr></thead><tbody>${rows.map((m) => `<tr><td>${esc(m.categorie || '')}</td><td class="qty">${esc(m.nombre || 1)}</td><td>${esc(m.designation || '')}</td><td>${esc(m.marque || '')}</td><td>${esc(m.modele || '')}</td><td class="year">${esc(m.annee || '')}</td></tr>`).join('')}</tbody></table></section>`;
}

async function photosHtml(data, config, photosConfig, output = 'pdf') {
  if (!config.photos) return '';
  const items = (photosConfig || [])
    .filter((p) => p.visiteId === data.visite.id && p.include && p.exportAllowed !== false)
    .sort((a, b) => a.ordre - b.ordre);
  if (!items.length) return '';

  const prepared = [];
  const failed = [];
  // At most two native image operations; preserve the selected order.
  const parallel=output==='pdf'?2:1;
  for(let i=0;i<items.length;i+=parallel){
    if(config.shouldCancel?.())throw Object.assign(new Error('Génération annulée.'),{code:'METRA_REPORT_CANCELLED'});
    const batch=items.slice(i,i+parallel);
    const images=await Promise.all(batch.map(p=>imageRapportBase64(p.uri,output,p.size)));
    batch.forEach((p,j)=>{
      const src=images[j];
      if(src)prepared.push({...p,src});else failed.push(p.id);
      config.onPhotoPrepared?.();
    });
  }
  if (failed.length) throw new Error(
    'Rapport incomplet : ' + failed.length + ' photo(s) sélectionnée(s) illisible(s). ' +
    'Aucun document présenté comme complet. IDs : ' + failed.join(', '));

  return chunk(prepared, 6).map((page) => `<section class="photoPage pageBreakBefore"><div class="sectionBanner">PHOTOGRAPHIES</div><div class="photoGrid">${page.map((p) => `<div class="photoCard" data-photo-id="${esc(p.id)}"><div class="photoImageWrap"><img src="${p.src}"/></div><div class="photoCaption">${esc(p.label || 'Photo')}</div></div>`).join('')}</div></section>`).join('');
}

async function siteHtml(data, config, photosConfig, output = 'pdf') {
  const sections = (data.sections || []).map((s) => sectionHtml(s, config)).join('');
  const first=config.__fragmentRapport?.premierLocal!==false;
  const last=config.__fragmentRapport?.dernierLocal!==false;
  const reserves = first?reservesHtml(data, config):'';
  const photos = await photosHtml(data, config, photosConfig, output);
  const materiel = last?materielHtml(data, config):'';
  const local = data.visite.nom_local || data.visite.type_local || 'Installation technique';
  return `<article class="siteReport"><div class="siteStart"><h1>${esc(data.visite.nom_site || 'Site')}</h1><h4>${output==='pdf'?`<a class="reportNavLink" href="${reportMarker('local',data.visite.id)}">${esc(local)}</a>`:esc(local)}</h4></div>${sections}${first?notesHtml(data, config):''}${reserves}${photos}${materiel}</article>`;
}

function logoHtml(classe = 'reportLogo') {
  return `<img class="${classe}" src="${REPORT_LOGO}" alt="Energie & Service"/>`;
}

function footerCorporateHtml() {
  return `<div class="coverFooter">
    <div class="cities"><b>VERSAILLES</b><span>NANTES</span><span>TOURS</span><span>RENNES</span><span>LYON</span><span>BORDEAUX</span></div>
    <div class="contactBar"><div class="contactOrange">Tél. 01 39 55 17 20 - 143 rue Yves Le Coz - 78000 VERSAILLES - contact.versailles@energieetservice.fr</div><div class="website">energieetservice.fr</div></div>
    <div class="legalRow"><img src="${REPORT_OPQIBI}" alt="OPQIBI"/><div>SAS au capital de 292 500 € - Siège social : 143 rue Yves Le Coz - 78000 Versailles - RCS Versailles B 338 335 201 / NAF 7112B</div></div>
  </div>`;
}

function cssRapport(output = 'pdf') {
  const fixedUi = output === 'word' ? `
    .interiorHeader{display:block}.interiorFooter{display:flex}
  ` : `
    .interiorHeader,.interiorFooter{display:none}
  `;
  return `
    @page{size:A4;margin:20mm 18mm 29mm 18mm}
    *{box-sizing:border-box}
    html,body{padding:0;margin:0}
    body{font-family:'PT Sans',Arial,Helvetica,sans-serif;color:#111;font-size:9.1pt;line-height:1.22}
    .cover{height:235mm;position:relative;page-break-after:always;background:#fff;z-index:20;margin:0;break-inside:avoid-page}
    .reportLogo{display:block;width:72mm;height:auto;object-fit:contain}
    .cover .reportLogo{position:absolute;left:0;top:0;width:78mm}
    .coverDate{position:absolute;right:2mm;top:22mm;font-size:11pt;text-transform:uppercase}
    .ref{position:absolute;left:13mm;top:42mm;font-size:11pt;font-weight:700;text-decoration:underline}
    .coverClient{position:absolute;left:9%;right:9%;top:58mm;background:${ORANGE};color:#fff;border-radius:6mm;text-align:center;padding:8mm 6mm;font-size:23pt;font-weight:700;z-index:3}
    .coverVisual{position:absolute;left:6%;right:6%;top:80mm;height:89mm;overflow:hidden;background:#eee}
    .coverVisual img{width:100%;height:100%;object-fit:cover;display:block}
    .coverObject{position:absolute;left:8%;right:8%;top:182mm;text-align:center;font-size:16pt;font-weight:700}
    .coverBusiness{position:absolute;left:0;right:0;top:199mm;text-align:center;font-size:7.7pt;font-weight:700;color:#555;white-space:nowrap}
    .coverBusiness span{margin:0 2.2mm}
    .coverFooter{position:absolute;left:-18mm;right:-18mm;bottom:-2mm;color:#666;font-size:7pt}
    .cities{text-align:center;margin-bottom:2mm;letter-spacing:.1mm}.cities>*{margin:0 2.2mm}.cities b{color:${ORANGE_DARK}}
    .contactBar{display:flex;height:10mm}.contactOrange{flex:1;background:${ORANGE_DARK};color:#fff;padding:3mm 3mm 2mm;text-align:center;font-size:7.3pt;letter-spacing:.15mm}.website{width:42mm;background:${GREY};color:#fff;font-size:12pt;font-weight:700;display:flex;align-items:center;justify-content:center}
    .legalRow{display:flex;align-items:center;gap:3mm;padding:1.2mm 5mm 0;font-size:6.7pt;color:#666}.legalRow img{width:20mm;height:8mm;object-fit:contain}
    .toc,.intro,.siteReport{position:relative}
    .toc{page-break-after:always;padding-top:4mm}.tocBrand{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:9mm}.tocBrand img{width:16mm;height:10mm;object-fit:contain;object-position:left center}.tocRunning{font-size:10pt;font-weight:700;text-transform:uppercase;margin-top:2mm}
    .tocTitle{font-size:22pt;font-weight:800;margin:0 0 11mm 6mm;position:relative;text-transform:uppercase}.tocTitle:before{content:'';position:absolute;left:-6mm;top:0;width:1.6mm;height:9mm;background:${ORANGE_DARK};box-shadow:2.3mm 0 0 ${ORANGE}}
    .tocSite{font-size:14pt;font-weight:800;margin:4mm 0 2mm}.tocRow{display:flex;align-items:flex-end;margin-left:9mm;font-size:11pt;padding:1.1mm 0}.tocRow>span:first-child{min-width:0;overflow-wrap:anywhere}.tocMeta{flex-shrink:0}.tocDots{flex:1;border-bottom:1px dotted #888;margin:0 2mm 1.5mm}.tocMeta{font-size:8.5pt;color:#666}
    .intro{page-break-after:always;padding-top:5mm}.introTitle{font-size:20pt;text-decoration:underline;margin:10mm 0 8mm;font-weight:800}.intro p{font-size:11.5pt;line-height:1.55}.introLead{text-decoration:underline}.intro ul{font-size:11.5pt;line-height:1.5;margin-top:5mm}
    .siteStart{text-align:center;margin:5mm 0 5mm;break-after:avoid-page;page-break-after:avoid}.reportNavLink{color:inherit;text-decoration:inherit}.reportComment{white-space:pre-wrap}.tocCount{font-size:9pt;color:#666;margin:0 0 3mm}.tocRow{break-inside:avoid-page}.siteStart h1{font-size:22pt;text-decoration:underline;margin:0 0 6mm}.siteStart h4{font-size:16pt;text-decoration:underline;margin:0}
    .reportSection{margin:0 0 4mm}.pageBreakBefore{page-break-before:always;padding-top:5mm}.sectionBanner{break-after:avoid-page;page-break-after:avoid;width:84%;margin:0 auto 3mm;background:${ORANGE};color:#fff;border:1px solid #111;text-align:center;font-size:14pt;font-weight:800;padding:1.9mm 3mm}
    .groupBlock{break-inside:auto;margin-bottom:3mm}.groupBlock h3{text-align:center;text-decoration:underline;font-size:11.5pt;margin:2mm 0 2mm;break-after:avoid-page;page-break-after:avoid}
    table{width:100%;border-collapse:collapse;margin-bottom:3mm;font-size:8.2pt;table-layout:fixed}thead{display:table-header-group;break-after:avoid-page;page-break-after:avoid}tr{break-inside:avoid-page;page-break-inside:avoid}
    th,td{border:.8px solid #111;padding:1.25mm 1.3mm;vertical-align:middle;overflow-wrap:anywhere}th{text-align:left;font-weight:800;background:#fff}
    .techTable .labelCol{width:30%}.techTable .avisCol{width:8%}.techTable .labelCell{background:${PEACH}}.techTable .avisCell{text-align:center}.techTable .avisCell.champAvis{background:#929292;color:#111}.techTable .avisOk{color:#008c1a;font-weight:800}.techTable .avisKo{color:#c51f1f;font-weight:800}
    .reserveTable th:nth-child(1){width:26%}.reserveTable th:nth-child(2){width:55%}.reserveTable th:nth-child(3){width:19%;text-align:center}.reserveTable td:nth-child(1){background:#F6B888}.reserveTable td:nth-child(2){background:#FBE3D0}.reserveDateCell{text-align:center;white-space:nowrap;font-size:7.8pt}
    .materialTable th:nth-child(1){width:17%}.materialTable th:nth-child(2){width:9%}.materialTable th:nth-child(3){width:27%}.materialTable th:nth-child(4){width:19%}.materialTable th:nth-child(5){width:20%}.materialTable th:nth-child(6){width:8%}.materialTable td:nth-child(1),.materialTable td:nth-child(3){background:#F6B888}.materialTable td:nth-child(2),.materialTable td:nth-child(4){background:#FBE3D0}.qty,.year{text-align:center}
    .photoPage{break-inside:auto}.photoGrid{display:grid;grid-template-columns:1fr 1fr;gap:5mm 11mm}.photoCard{min-height:65mm;border:1px solid #111;break-inside:avoid-page;display:flex;flex-direction:column;background:#fff}.photoImageWrap{height:50mm;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#fff}.photoImageWrap img{width:100%;height:100%;object-fit:contain;display:block}.photoCaption{min-height:13mm;background:${PEACH};border-top:1px solid #111;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9pt;line-height:1.15;padding:1.5mm 2mm;overflow-wrap:anywhere}
    .patrimoineSummary{page-break-after:always;padding-top:5mm}.patrimoineScope{text-align:center;font-size:9pt;color:#666;margin:-1mm 0 2mm}.patrimoineLocaux{text-align:center;font-size:8.2pt;color:#777;margin-bottom:4mm}.patrimoineCards{display:flex;gap:3mm;margin:4mm 0 6mm}.patrimoineCards>div{flex:1;border:1px solid #ddd;border-radius:2mm;padding:3mm;text-align:center}.patrimoineCards b{display:block;font-size:20pt;color:${ORANGE_DARK}}.patrimoineCards span{display:block;font-size:7.7pt;color:#555;margin-top:1mm}.patrimoineTable th:nth-child(1){width:30%}.patrimoineTable th:not(:first-child),.patrimoineTable td:not(:first-child){text-align:center}.patrimoineNote{font-size:7.2pt;color:#777;font-style:italic;margin-top:3mm}
    .interiorHeader{position:fixed;top:3mm;left:9mm;right:9mm;height:10mm;z-index:4}.interiorHeader img{width:20mm;height:9mm;object-fit:contain;object-position:left center}.interiorHeader span{position:absolute;right:0;top:2mm;font-size:8.5pt;font-weight:700;text-transform:uppercase}
    .interiorFooter{position:fixed;left:18mm;right:0;bottom:5mm;align-items:flex-end;justify-content:space-between;color:#777;font-size:7pt;line-height:1.25}.interiorBadge{display:flex;color:#fff}.interiorArrow{background:#666;padding:2mm 3mm}.interiorPage{background:${ORANGE};padding:2mm 5mm;min-width:18mm;text-align:center}
    ${fixedUi}
  `;
}

function construireToc(datas, config, output='pdf') {
  if ((datas || []).length <= 1) return '';
  const groupes = [];
  const bySite = new Map();
  for (const data of datas) {
    const key = data.visite.site_id || data.visite.nom_site || data.visite.id;
    if (!bySite.has(key)) {
      const g = { site: data.visite.nom_site || 'Site', items: [] };
      bySite.set(key, g);
      groupes.push(g);
    }
    bySite.get(key).items.push(data);
  }
  return `<div class="toc"><div class="tocBrand">${logoHtml('tocLogo')}<div class="tocRunning">${esc(config.objet || 'Compte rendu de visite technique')}</div></div><div class="tocTitle">Sommaire</div><div class="tocCount">${datas.length} visite(s) · ${groupes.length} site(s)</div>${groupes.map((g) => `<div class="tocSite">${esc(g.site)}</div>${g.items.map((d) => `<div class="tocRow"><span>${output==='pdf'?`<a class="reportNavLink" href="${reportMarker('toc',d.visite.id)}">${esc(d.visite.nom_local || d.visite.type_local || 'Installation technique')}</a>`:esc(d.visite.nom_local || d.visite.type_local || 'Installation technique')}</span><span class="tocDots"></span><span class="tocMeta">${esc(dateFr(d.visite.date_visite))}</span></div>`).join('')}`).join('')}</div>`;
}

async function construireSynthesePatrimoineHtml(datas, config) {
  if (!config?.patrimoine || !(datas || []).length) return '';
  const clientId = datas[0]?.visite?.client_id;
  if (!clientId) return '';
  const siteIds = [...new Set(datas.map((d) => d.visite?.site_id).filter(Boolean))];
  const installationIds = [...new Set(datas.map((d) => d.visite?.installation_id).filter(Boolean))];
  const scope = config.patrimoineScope === 'locals' && installationIds.length ? 'locals' : 'sites';
  const synthese = await getStatsPatrimoineSelection({ clientId, siteIds, installationIds, scope });
  const nomsSites = new Map();
  for (const d of datas) if (d.visite?.site_id && !nomsSites.has(d.visite.site_id)) nomsSites.set(d.visite.site_id, d.visite.nom_site || 'Site');

  const rows = [...(synthese.stats || new Map()).entries()].map(([siteId, stats]) => `<tr><td>${esc(nomsSites.get(siteId) || 'Site')}</td><td>${stats.reserves?.ouvertes || 0}</td><td>${stats.reserves?.levees || 0}</td><td>${stats.equipements?.actifs || 0}</td><td>${stats.equipements?.aSurveiller || 0}</td></tr>`).join('');
  const t = synthese.totals || {};
  const locaux = scope === 'locals'
    ? [...new Set(datas.map((d) => d.visite?.nom_local).filter(Boolean))].join(' · ')
    : '';
  return `<section class="patrimoineSummary pageBreakBefore">
    <div class="sectionBanner">SYNTHÈSE DU PATRIMOINE</div>
    <div class="patrimoineScope">${scope === 'locals' ? 'Périmètre : locaux sélectionnés uniquement' : 'Périmètre : sites concernés par le rapport'}</div>
    ${locaux ? `<div class="patrimoineLocaux">${esc(locaux)}</div>` : ''}
    <div class="patrimoineCards">
      <div><b>${t.sites || 0}</b><span>Site(s)</span></div>
      <div><b>${t.reserves?.ouvertes || 0}</b><span>Réserves à traiter</span></div>
      <div><b>${t.equipements?.actifs || 0}</b><span>Équipements actifs</span></div>
      <div><b>${t.equipements?.aSurveiller || 0}</b><span>À surveiller</span></div>
    </div>
    <table class="patrimoineTable"><thead><tr><th>Site</th><th>Réserves ouvertes</th><th>Réserves levées</th><th>Équipements actifs</th><th>À surveiller</th></tr></thead><tbody>${rows || '<tr><td colspan="5">Aucune donnée patrimoniale disponible sur le périmètre sélectionné.</td></tr>'}</tbody></table>
    <div class="patrimoineNote">Synthèse calculée au moment de l’export à partir des mêmes données locales que l’écran Synthèse patrimoine.</div>
  </section>`;
}

function wordInteriorDecor(config, siteFooter) {
  return `<div class="interiorHeader">${logoHtml('interiorLogo')}<span>${esc(config.objet || 'Compte rendu de visite technique')}</span></div><div class="interiorFooter"><div>Nos réf. : ${esc(config.chrono || '')}<br/>Site : ${esc(siteFooter)}<br/>Objet : ${esc(config.objet || '')}</div><div class="interiorBadge"><span class="interiorArrow">→</span><span class="interiorPage">Page</span></div></div>`;
}

// Signatures client recueillies en fin de visite (visitSignature.js).
async function signaturesRapportHtml(datas, output) {
  try {
    const { lireSignatureVisite, signatureHtml } = require('./visitSignature.js');
    const blocs = [];
    for (const d of datas || []) {
      const sig = await lireSignatureVisite(d?.visite?.id);
      if (sig) blocs.push(signatureHtml(sig, { output, site: (datas || []).length > 1 ? d.visite.nom_site : '' }));
    }
    return blocs.join('');
  } catch (e) {
    return '';
  }
}

export async function construireHtmlRapport(datas, config, photosConfig = [], output = 'pdf') {
  const contenus = [];
  if(config.__enteteSeulement)contenus.push('<article class="siteReport"></article>');
  else for (const d of datas) contenus.push(await siteHtml(d, config, photosConfig, output));
  // Avoid rebuilding the cover, summary, table of contents and signatures for
  // every print fragment. The complete header is rendered once separately.
  if(config.__fragmentRapport){
    const signatures=config.__fragmentRapport.dernierLocal?await signaturesRapportHtml(datas,output):'';
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${cssRapport(output)}</style></head><body>${contenus.join('')}${signatures}</body></html>`;
  }

  const client = datas[0]?.visite?.nom_client || 'Rapport';
  const patrimoineHtml = await construireSynthesePatrimoineHtml(datas, config);
  const dateRapport = dateFr(config.dateRapport || new Date().toISOString().slice(0, 10));
  const sites = [...new Set(datas.map((d) => d.visite.nom_site).filter(Boolean))];
  const siteFooter = sites.length === 1 ? sites[0] : `${sites.length} sites sélectionnés`;
  const clientCover = datas[0]?.visite?.nom_client || 'Rapport';
  const toc = construireToc(datas, config, output);

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${cssRapport(output)}</style></head><body>
    <div class="cover">
      ${logoHtml()}
      <div class="coverDate">VERSAILLES, le ${esc(dateRapport)}</div>
      <div class="ref">Nos réf. : ${esc(config.chrono || '')}</div>
      <div class="coverClient">${esc(client)}</div>
      <div class="coverVisual"><img src="${REPORT_COVER}" alt="Energie & Service"/></div>
      <div class="coverObject">${esc(config.objet || 'Compte rendu de visite technique')}</div>
      <div class="coverBusiness"><span>◉ COPROPRIÉTÉS</span><span>◉ BAILLEURS SOCIAUX</span><span>◉ COLLECTIVITÉS</span><span>◉ TERTIAIRE</span></div>
      ${footerCorporateHtml()}
    </div>
    ${patrimoineHtml}
    ${toc}
    <div class="intro">
      <div class="introTitle">Présentation de la trame de visite des installations</div>
      <p>Pour chaque chaufferie, sous-station chauffage et sous-station ECS, une fiche de conformité a été remplie.</p>
      <p>Dans ce compte rendu nous vous présentons un résumé par sous-station et chaufferie de chaque fiche.</p>
      <p class="introLead">Les principales abréviations sont :</p>
      <ul><li>S : Satisfaisant</li><li>N.S : Non satisfaisant</li><li>S.O : Sans objet</li><li>N.R : Non relevé</li><li>N.V : Non visible</li></ul>
    </div>
    ${contenus.join('')}
    ${config.__enteteSeulement?'':await signaturesRapportHtml(datas, output)}
    ${output === 'word' ? wordInteriorDecor(config, siteFooter) : ''}
  </body></html>`;
}

async function choisirDossier() {
  const SAF = FileSystem.StorageAccessFramework;
  if (!SAF?.requestDirectoryPermissionsAsync || !SAF?.createFileAsync) {
    throw new Error("L'enregistrement dans Documents n'est pas disponible sur cet appareil.");
  }
  let initial = null;
  try { initial = SAF.getUriForDirectoryInRoot ? SAF.getUriForDirectoryInRoot('Documents') : null; } catch {}
  const p = await SAF.requestDirectoryPermissionsAsync(initial || undefined);
  return p?.granted ? p.directoryUri : null;
}

async function copierPdfVersDossier(uriSource, dossier, nom) {
  // Streamed native copy with size check; no base64 string of the whole PDF.
  if (typeof NativeModules.MetraPdf?.copyReportToDocument === 'function') {
    return creerFichierSafDepuisFichier(dossier, nom, MIME_PDF, uriSource,
      (source, dest) => NativeModules.MetraPdf.copyReportToDocument(source, dest));
  }
  const SAF = FileSystem.StorageAccessFramework;
  const b64 = await FileSystem.readAsStringAsync(uriSource, { encoding: FileSystem.EncodingType.Base64 });
  const uri = await SAF.createFileAsync(dossier, nom, MIME_PDF);
  await FileSystem.writeAsStringAsync(uri, b64, { encoding: FileSystem.EncodingType.Base64 });
  return uri;
}

async function ecrireWordHtml(dossier, nom, html) {
  const SAF = FileSystem.StorageAccessFramework;
  const wordHtml = html.replace('<html>', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">');
  const uri = await SAF.createFileAsync(dossier, nom, MIME_WORD);
  await FileSystem.writeAsStringAsync(uri, wordHtml, { encoding: FileSystem.EncodingType.UTF8 });
  return uri;
}

function dataUriBase64(dataUri) {
  return String(dataUri || '').split(',')[1] || '';
}

async function lireAssetBinaire(moduleId) {
  const asset = Asset.fromModule(moduleId);
  const estUriFichierLisible = (uri) => /^(file|content):\/\//i.test(String(uri || ''));

  // Ne rematerialise pas un asset deja disponible localement : sur le
  // build 171, downloadAsync() systematique pouvait laisser l'export PDF
  // en attente indefiniment sur Android release.
  if (estUriFichierLisible(asset.localUri)) {
    return FileSystem.readAsStringAsync(asset.localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }

  // Si l'asset n'est pas encore local, on autorise une materialisation
  // courte. Un asset de garde ne doit jamais pouvoir bloquer tout le PDF.
  try {
    const charge = await Promise.race([
      asset.downloadAsync(),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error('Timeout de materialisation asset PDF')),
        5000
      )),
    ]);
    const localUri = charge?.localUri || asset.localUri;
    if (estUriFichierLisible(localUri)) {
      return FileSystem.readAsStringAsync(localUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
    }
  } catch (error) {
    console.warn('Materialisation asset PDF impossible', error);
  }

  // Fallback Metro/developpement uniquement. On evite les fetch sur URI
  // APK/file/content, qui sont non fiables dans l'APK Android installe.
  const uri = String(asset.uri || '');
  if (/^https?:/i.test(uri)) {
    const response = await Promise.race([
      fetch(uri),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error('Timeout de lecture asset PDF')),
        5000
      )),
    ]);
    if (!response.ok) throw new Error(`Lecture asset PDF impossible (${response.status}).`);
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 0) return new Uint8Array(buffer);
  }

  throw new Error('Asset de rapport introuvable ou illisible dans le bundle Android.');
}
async function habillerPdf(uriSource, config, siteFooter, clientCover) {
  const pdf = await PDFDocument.load(await lireOctetsFichier(uriSource));
  pdf.getPages().forEach(ensureReportA4);
  pdf.removePage(0);pdf.insertPage(0,[A4_REPORT_POINTS.width,A4_REPORT_POINTS.height]);
  const pages = pdf.getPages();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mm = (value) => value * 72 / 25.4;
  const embedJpgSafe = async (base64) => {
    try { return base64 ? await pdf.embedJpg(base64) : null; } catch { return null; }
  };
  const embedBundledSafe = async (moduleId, format) => {
    try {
      const bytes = await lireAssetBinaire(moduleId);
      return format === 'png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    } catch (error) {
      console.warn('Impossible de charger un asset PDF embarque', error);
      return null;
    }
  };

  // Le logo et la couverture utilisent la méthode Base64 historique, qui ne
  // dépend d'aucune URI de ressource Android dans l'APK release.
  const [coverVisualImage, coverLogoImage, pageMarkImage, ...businessSpiralImages] = await Promise.all([
    pdf.embedPng(dataUriBase64(REPORT_COVER)),
    pdf.embedPng(dataUriBase64(REPORT_LOGO)),
    embedBundledSafe(REPORT_ASSET_MODULES.pageMark, 'png'),
    ...REPORT_ASSET_MODULES.businessSpirals.map((moduleId) => embedBundledSafe(moduleId, 'jpg')),
  ]);
  const coverOpqibiImage = await pdf.embedPng(dataUriBase64(REPORT_OPQIBI));

  const fit = (image, maxWidth, maxHeight) => {
    if (!image) return { width: 0, height: 0 };
    const ratio = image.width / image.height;
    let width = maxWidth;
    let height = width / ratio;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * ratio;
    }
    return { width, height };
  };

  const total = pages.length;
  pages.forEach((page, index) => {
    const { width, height } = page.getSize();

    if (index === 0) {
      // La garde PDF est redessinee integralement avec pdf-lib. Le moteur HTML
      // ne participe plus au rendu des images de couverture.
      const orange = rgb(0.94, 0.45, 0.05);
      const grey = rgb(0.35, 0.35, 0.35);
      const dark = rgb(0.12, 0.12, 0.12);
      const white = rgb(1, 1, 1);
      page.drawRectangle({ x: 0, y: 0, width, height, color: white });

      if (coverLogoImage) {
        const sLogo = fit(coverLogoImage, mm(93), mm(22));
        page.drawImage(coverLogoImage, {
          x: mm(15),
          y: height - mm(11) - sLogo.height,
          width: sLogo.width,
          height: sLogo.height,
        });
      }

      const dateLine = `VERSAILLES, LE ${String(config.dateRapport ? dateFr(config.dateRapport) : dateFr(new Date().toISOString().slice(0, 10))).toUpperCase()}`;
      const dateSize = 7.2;
      const dateWidth = bold.widthOfTextAtSize(dateLine, dateSize);
      page.drawText(dateLine, {
        x: width - mm(19) - dateWidth,
        y: height - mm(25),
        size: dateSize,
        font: bold,
        color: dark,
      });

      page.drawText(`Nos réf. : ${config.chrono || ''}`, {
        x: mm(20),
        y: height - mm(48),
        size: 7.4,
        font: bold,
        color: dark,
      });
      page.drawLine({
        start: { x: mm(20), y: height - mm(49) },
        end: { x: mm(54), y: height - mm(49) },
        thickness: 0.6,
        color: dark,
      });

      const clientLabel = String(clientCover || '').trim() || 'Rapport de visite technique';
      const boxX = mm(28);
      const boxY = height - mm(82);
      const boxW = mm(153);
      const boxH = mm(20);
      const radius = boxH / 2;
      page.drawRectangle({ x: boxX + radius, y: boxY, width: boxW - 2 * radius, height: boxH, color: orange });
      page.drawCircle({ x: boxX + radius, y: boxY + radius, size: radius, color: orange });
      page.drawCircle({ x: boxX + boxW - radius, y: boxY + radius, size: radius, color: orange });
      let clientSize = 14.5;
      while (clientSize > 8 && bold.widthOfTextAtSize(clientLabel, clientSize) > boxW - mm(12)) clientSize -= 0.5;
      const clientWidth = bold.widthOfTextAtSize(clientLabel, clientSize);
      page.drawText(clientLabel, {
        x: boxX + (boxW - clientWidth) / 2,
        y: boxY + boxH / 2 - clientSize * 0.34,
        size: clientSize,
        font: bold,
        color: white,
      });

      if (coverVisualImage) {
        const sCover = fit(coverVisualImage, mm(159), mm(99));
        page.drawImage(coverVisualImage, {
          x: (width - sCover.width) / 2,
          y: height - mm(94) - sCover.height,
          width: sCover.width,
          height: sCover.height,
        });
      }

      const objectText = String(config.objet || 'Compte rendu de visite technique');
      let objectSize = 11.4;
      while (objectSize > 8 && bold.widthOfTextAtSize(objectText, objectSize) > mm(160)) objectSize -= 0.4;
      const objectWidth = bold.widthOfTextAtSize(objectText, objectSize);
      page.drawText(objectText, {
        x: (width - objectWidth) / 2,
        y: height - mm(190),
        size: objectSize,
        font: bold,
        color: dark,
      });

      const business = ['COPROPRIÉTÉS', 'BAILLEURS SOCIAUX', 'COLLECTIVITÉS', 'TERTIAIRE'];
      const businessY = height - mm(205);
      const businessSize = 5.2;
      const iconSize = mm(6);
      const gap = mm(1.1);
      const itemGap = mm(3.4);
      const widths = business.map((label) => iconSize + gap + bold.widthOfTextAtSize(label, businessSize));
      const businessTotal = widths.reduce((sum, value) => sum + value, 0) + itemGap * (business.length - 1);
      let businessX = (width - businessTotal) / 2;
      business.forEach((label, i) => {
        const icon = businessSpiralImages[i];
        if (icon) page.drawImage(icon, { x: businessX, y: businessY - mm(0.5), width: iconSize, height: iconSize });
        businessX += iconSize + gap;
        page.drawText(label, { x: businessX, y: businessY, size: businessSize, font: bold, color: grey });
        businessX += bold.widthOfTextAtSize(label, businessSize) + itemGap;
      });

      const cities = [
        ['VERSAILLES', true], ['NANTES', false], ['TOURS', false],
        ['RENNES', false], ['LYON', false], ['BORDEAUX', false],
      ];
      const citySize = 5.2;
      const cityGap = mm(4.1);
      const cityWidths = cities.map(([label]) => font.widthOfTextAtSize(label, citySize));
      const cityTotal = cityWidths.reduce((sum, value) => sum + value, 0) + cityGap * (cities.length - 1);
      let cityX = (width - cityTotal) / 2;
      cities.forEach(([label, active], i) => {
        page.drawText(label, { x: cityX, y: mm(25.5), size: citySize, font: active ? bold : font, color: active ? orange : grey });
        cityX += cityWidths[i] + cityGap;
      });

      const barY = mm(14.2);
      const barH = mm(7.7);
      const websiteW = mm(48);
      page.drawRectangle({ x: 0, y: barY, width: width - websiteW, height: barH, color: orange });
      page.drawRectangle({ x: width - websiteW, y: barY, width: websiteW, height: barH, color: grey });
      const contact = 'Tél. 01 39 55 17 20 - 21 avenue Georges Pompidou - 69486 LYON CEDEX 3 - contact@energieetservice.fr';
      let contactSize = 4.65;
      while (contactSize > 3.8 && font.widthOfTextAtSize(contact, contactSize) > width - websiteW - mm(8)) contactSize -= 0.15;
      page.drawText(contact, { x: mm(5), y: barY + mm(2.65), size: contactSize, font, color: white });
      const website = 'energieetservice.fr';
      const websiteSize = 8.2;
      const websiteTextW = bold.widthOfTextAtSize(website, websiteSize);
      page.drawText(website, { x: width - websiteW + (websiteW - websiteTextW) / 2, y: barY + mm(2.25), size: websiteSize, font: bold, color: white });

      if (coverOpqibiImage) {
        const sOpqibi = fit(coverOpqibiImage, mm(17), mm(7.5));
        page.drawImage(coverOpqibiImage, { x: mm(5), y: mm(4.5), width: sOpqibi.width, height: sOpqibi.height });
      }
      const legal = 'SAS au capital de 292 500 € - Siège social : 64 avenue de Paris - 78000 Versailles - RCS Versailles B 338 335 201 / NAF 7112B';
      let legalSize = 4.45;
      while (legalSize > 3.7 && font.widthOfTextAtSize(legal, legalSize) > width - mm(28)) legalSize -= 0.15;
      page.drawText(legal, { x: mm(25), y: mm(6.3), size: legalSize, font, color: grey });
      return;
    }
    const left = 50;
    const footerY = 20;
    const grey = rgb(0.35, 0.35, 0.35);
    const orange = rgb(0.94, 0.45, 0.05);

    if (pageMarkImage) {
      const s = fit(pageMarkImage, mm(6), mm(6));
      page.drawImage(pageMarkImage, {
        x: mm(4.5),
        y: height - mm(4.5) - s.height,
        width: s.width,
        height: s.height,
      });
    }
    const running = String(config.objet || 'Compte rendu de visite technique').toUpperCase();
    const runSize = 7.2;
    const runWidth = bold.widthOfTextAtSize(running, runSize);
    page.drawText(running, { x: Math.max(left + 90, width - 50 - runWidth), y: height - 24, size: runSize, font: bold, color: rgb(0.15, 0.15, 0.15) });

    const meta = [`Nos réf. : ${config.chrono || ''}`, `Site : ${siteFooter || ''}`, `Objet : ${config.objet || ''}`];
    meta.forEach((line, i) => page.drawText(String(line), { x: left, y: footerY + 15 - i * 7, size: 5.8, font, color: grey }));

    const pageText = `${index + 1}/${total}`;
    const arrowW = 23;
    const numW = 38;
    const boxH = 17;
    const x = width - arrowW - numW;
    page.drawRectangle({ x, y: footerY - 1, width: arrowW, height: boxH, color: grey });
    page.drawRectangle({ x: x + arrowW, y: footerY - 1, width: numW, height: boxH, color: orange });
    const arrowColor = rgb(1, 1, 1);
    const arrowY = footerY + 7.5;
    page.drawLine({ start: { x: x + 6, y: arrowY }, end: { x: x + 16, y: arrowY }, thickness: 1.2, color: arrowColor });
    page.drawLine({ start: { x: x + 12.5, y: arrowY + 3.2 }, end: { x: x + 16, y: arrowY }, thickness: 1.2, color: arrowColor });
    page.drawLine({ start: { x: x + 12.5, y: arrowY - 3.2 }, end: { x: x + 16, y: arrowY }, thickness: 1.2, color: arrowColor });
    const tW = bold.widthOfTextAtSize(pageText, 6.6);
    page.drawText(pageText, { x: x + arrowW + (numW - tW) / 2, y: footerY + 4, size: 6.6, font: bold, color: rgb(1, 1, 1) });
  });

  installReportNavigation(pdf);
  const outUri = `${FileSystem.cacheDirectory}rapport_habille_${Date.now()}.pdf`;
  try { return await ecrirePdfFichier(outUri, pdf); }
  catch (error) { await FileSystem.deleteAsync(outUri, { idempotent: true }).catch(() => {}); throw error; }
}

async function exporterUnFormat({ datas, config, photosConfig, format, dossier }) {
  const base = propre(`${config.chrono || 'Rapport'}_${datas.length === 1 ? datas[0].visite.nom_site : datas[0].visite.nom_client}_${config.objet || 'CRV'}`);
  const sites = [...new Set(datas.map((d) => d.visite.nom_site).filter(Boolean))];
  const siteFooter = sites.length === 1 ? sites[0] : `${sites.length} sites sélectionnés`;
  const clientCover = datas[0]?.visite?.nom_client || 'Rapport';

  if (format === 'word') {
    const html = await construireHtmlRapport(datas, config, photosConfig, 'word');
    const nom = `${base}.doc`;
    return { format, uri: await ecrireWordHtml(dossier, nom, html), nom };
  }

  const html = await construireHtmlRapport(datas, config, photosConfig, 'pdf');
  const printed = await Print.printToFileAsync({ html, ...A4_REPORT_POINTS, base64: false });
  let habille = null;
  const nom = `${base}.pdf`;
  try {
    habille = await habillerPdf(printed.uri, config, siteFooter, clientCover);
    return { format: 'pdf', uri: await copierPdfVersDossier(habille, dossier, nom), nom };
  } finally {
    await FileSystem.deleteAsync(printed.uri, { idempotent: true }).catch(() => {});
    if (habille) await FileSystem.deleteAsync(habille, { idempotent: true }).catch(() => {});
  }
}

export async function exporterRapport({ datas, config, photosConfig, format = 'pdf', dossierUri = null }) {
  const dossier = dossierUri || await choisirDossier();
  if (!dossier) return { annule: true };

  if (format === 'both') {
    const pdf = await exporterUnFormat({ datas, config, photosConfig, format: 'pdf', dossier });
    const word = await exporterUnFormat({ datas, config, photosConfig, format: 'word', dossier });
    return { annule: false, nom: `${pdf.nom} + ${word.nom}`, resultats: [pdf, word] };
  }

  return { annule: false, ...(await exporterUnFormat({ datas, config, photosConfig, format, dossier })) };
}

export async function exporterRapportsParSite({ datas, config, photosConfig, format = 'pdf' }) {
  const dossier = await choisirDossier();
  if (!dossier) return { annule: true, resultats: [] };

  const groupes = new Map();
  for (const data of datas) {
    const key = data.visite.site_id || data.visite.nom_site || data.visite.id;
    if (!groupes.has(key)) groupes.set(key, []);
    groupes.get(key).push(data);
  }

  const resultats = [];
  for (const siteDatas of groupes.values()) {
    resultats.push(await exporterRapport({ datas: siteDatas, config, photosConfig, format, dossierUri: dossier }));
  }
  return { annule: false, resultats };
}
