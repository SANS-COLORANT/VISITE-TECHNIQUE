/** Panneau de saisie générique virtualisé piloté par la définition de la trame. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getDb, getChampsVisite, getControlesVisite, getVisite, upsertChamp } from './db.js';
import { DurableChampGenerique, lireBatLgt } from './DurableChampGenerique.js';
import { RemarMeterField } from './RemarMeterField.js';
import { PersistentControleGenerique } from './PersistentControleGenerique.js';
import { VmcControleGenerique } from './VmcControleGenerique.js';
import { PresetControleGenerique } from './PresetControleGenerique.js';
import { enrichirControleRemar } from './remarControlPresets.js';
import { PreAllumagePlanCard } from './PreAllumagePlanCard.js';
import { CIBLE_MIN, COLORS, FONTS, styles } from './styles.js';
import { enregistrerAliasPreAllumage, fieldAliasKey, libelleChamp, listerAliasesPreAllumage, sectionAliasDescriptor } from './preAllumageAliases.js';
import { PreAllumageModularPanel } from './PreAllumageModularPanel.js';
import { PreAllumageInfoPanelBusiness } from './PreAllumageInfoPanelBusiness.js';
import { PreAllumageInstallationPanelBusiness } from './PreAllumageInstallationPanelBusiness.js';
import { PreAllumageConclusionPanel } from './PreAllumageConclusionPanel.js';
import { BoundedLruMap } from './boundedCache.js';
import { getNavigationScrollOffset, hydrateNavigationState, setNavigationScrollOffset } from './navigationMemory.js';
import { restoreListScrollOffset, useRemonterChampCache } from './useListScrollMemory.js';
import { upsertControlePartiel } from './controlDb.js';
import { feedback } from './fieldFeedback.js';
import { CarteOngletSuivant } from './CarteOngletSuivant.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { BottomSheet, EmptyLine, FilterSeg, KIT, PictoOrb, SectionBanner, SubGroupTitle, useSectionsOuvertes } from './VisitKit.js';
import { groupeDistribution, pictoIncendie, pictoSection, pictoTrame } from './MetraPictos.js';
import { PhotoButton } from './PhotoButton.js';
import { obtenirTrame } from './trameRegistry.js';

const visiteDataCache = new BoundedLruMap(3);

function EditableAlias({ valeur, suffix = '', onSave }) {
  const [texte, setTexte] = useState(valeur || '');
  useEffect(() => { setTexte(valeur || ''); }, [valeur]);
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <TextInput style={[styles.sectionTitle, { flex: 1, borderBottomWidth: 1, borderBottomColor: '#D0D5DD', paddingVertical: 3 }]} value={texte} onChangeText={setTexte} onBlur={() => onSave(texte)} />
    {suffix ? <Text style={styles.sectionTitle}>{suffix}</Text> : null}
  </View>;
}

function codeSection(panelId, section) {
  return panelId.replace('p-', '') + '.' + String(section).toLowerCase().replace(/[^a-z0-9]+/g, '_');
}
function mapperChamps(rows = []) {
  const map = {};
  rows.forEach((row) => { if (row?.section_code && row?.cle) map[`${row.section_code}||${row.cle}`] = row.valeur; });
  return map;
}
function mapperControles(rows = []) {
  const map = {};
  rows.forEach((row) => { if (row?.section_code && row?.cle) map[`${row.section_code}||${row.cle}`] = row; });
  return map;
}
async function chargerDonneesVisite(visiteId, force = false) {
  const existant = visiteDataCache.get(visiteId);
  if (!force && existant?.data) return existant.data;
  if (!force && existant?.promise) return existant.promise;
  const entry = { data: existant?.data || null, promise: null, champsPatches: null, controlesPatches: null };
  const promise = Promise.all([getChampsVisite(visiteId), getControlesVisite(visiteId)])
    .then(([champs, controles]) => {
      // A force, invalidation or a newer worker always wins. A stale SELECT
      // cannot publish over a recent edit or delete a replacement worker.
      if (visiteDataCache.get(visiteId) !== entry) return chargerDonneesVisite(visiteId);
      const data = {
        champsMap: { ...mapperChamps(champs), ...(entry.champsPatches || {}) },
        controlesMap: { ...mapperControles(controles), ...(entry.controlesPatches || {}) },
      };
      visiteDataCache.set(visiteId, { data, promise: null });
      return data;
    })
    .catch((error) => {
      if (visiteDataCache.get(visiteId) !== entry) return chargerDonneesVisite(visiteId);
      visiteDataCache.delete(visiteId);
      throw error;
    });
  entry.promise = promise;
  visiteDataCache.set(visiteId, entry);
  return promise;
}
export function prechargerDonneesTrameGenerique(visiteId, force = false) { return chargerDonneesVisite(visiteId, force); }
export function invaliderCacheTrameGenerique(visiteId) { visiteDataCache.delete(visiteId); }
export function mettreAJourCacheChamp(visiteId, key, valeur) {
  const courant = visiteDataCache.get(visiteId);
  if (!courant) return;
  if (courant.promise) courant.champsPatches = { ...(courant.champsPatches || {}), [key]: valeur };
  if (courant.data) {
    courant.data = { ...courant.data, champsMap: { ...courant.data.champsMap, [key]: valeur } };
  }
  visiteDataCache.set(visiteId, courant);
}
export function mettreAJourCacheControle(visiteId, key, patch) {
  const courant = visiteDataCache.get(visiteId);
  if (!courant) return;
  if (courant.promise) {
    const ancienPatch = courant.controlesPatches?.[key] || {};
    courant.controlesPatches = { ...(courant.controlesPatches || {}), [key]: { ...ancienPatch, ...patch } };
  }
  if (courant.data) {
    const ancien = courant.data.controlesMap?.[key] || {};
    courant.data = {
      ...courant.data,
      controlesMap: { ...courant.data.controlesMap, [key]: { ...ancien, ...patch } },
    };
  }
  visiteDataCache.set(visiteId, courant);
}

// Refonte des onglets (docs/refonte-visite-661/README.md §4, §5.1, §5.2, §5.5) :
// chaque rubrique est une carte à bannière, TOUT EST FERMÉ au départ
// (useSectionsOuvertes, mémoire par visite + onglet pendant la session) ; un
// filtre « À faire / N.S » ouvre les rubriques concernées. Affichage seulement :
// section_code, clés, compteurs et rapports sont inchangés.
const AVIS_EN_MASSE = ['S', 'S.O', 'N.S', 'N.R', 'N.V'];
const SEUIL_DECOUPAGE = 12;
const FILTRES_PAR_PANNEAU = new Map();
const OUVERTURE_AUTO_FAITE = new Set();

// Découpage d'affichage des grandes catégories (ex. « Lutte contre
// l'incendie ») en sous-groupes selon le préfixe « Extincteurs: … ». Rien ne
// change en base ni dans les rapports : section_code et clés sont identiques.
function decouperSection(section) {
  if (section.data.length < SEUIL_DECOUPAGE) return null;
  const groupes = [];
  for (const item of section.data) {
    const cle = String(item.field.cle || '');
    const i = cle.indexOf(':');
    const prefixe = i > 0 ? cle.slice(0, i).trim() : null;
    const nom = prefixe || 'Autres points';
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier.nom === nom) dernier.items.push(item);
    else groupes.push({ nom, items: [item] });
  }
  return groupes.length < 2 ? null : groupes;
}

// Distribution : libellés courts à l'affichage, clés internes inchangées.
const LIBELLES_DISTRIBUTION = {
  'Matériaux tuyauterie': 'Matériaux',
  'Type de distribution': 'Distribution',
  'Equipement sur aller': 'Aller',
  'Equipement sur retour': 'Retour',
  "Type d'émetteur": 'Émetteur',
  'Type de robinetterie': 'Robinetterie',
  'Calorifuge (type / état)': 'Calorifuge',
  'Variation de vitesse': 'Variation de vitesse',
  'Présence mitigeur': 'Mitigeur',
};
// « Idem chauffage » : champs recopiés de la section chauffage vers l'ECS.
// « Type de distribution » is not copied: heating values (Monotube, Bitube,
// Plancher chauffant) mean nothing for hot water (Bouclée, En antenne), and a
// copied « Bitube » ended up in the export. Every trame with an ECS section.
const CLES_IDEM_CHAUFFAGE = ['Matériaux tuyauterie', 'Equipement sur aller', 'Equipement sur retour', 'Calorifuge (type / état)'];
const CHAMPS_JUMEAUX = new Set(['Production primaire']);

// Informations : libellés courts et champs courts posés côte à côte.
const LIBELLES_INFOS = {
  'Energie - pression': 'Énergie · pression',
  'Exploitant - marché': 'Exploitant · marché',
  'Puissance totale installée (kW)': 'Puissance totale',
  'Puissance, volume, nb de plaques...': 'Puissance, volume, nb de plaques',
};
const PAIRES_INFOS = [
  ['Date de visite', 'Heure de visite'],
  ['N° de site', 'Référence du site'],
];
const TITRES_INFOS = { 'Description des principaux équipements': 'Équipements principaux' };
const RE_DATE_VISITE = /date\s*(de\s*)?(la\s*)?visite/i;

function dateAujourdhuiFr() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
function dateAffichee(valeur) {
  const texte = String(valeur || '').trim();
  const iso = texte.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : texte;
}
function nomTrame(trameId) {
  try { return obtenirTrame(trameId)?.nom || ''; } catch { return ''; }
}

function estVide(valeur) { return String(valeur ?? '').trim() === ''; }

// Bandeau « Visite » en lecture seule (client · site · local · trame · date) à
// la place du bloc « Général » ; les champs restent en base et s'éditent dans
// une feuille (ils sont préremplis à l'ouverture de la visite).
function BandeauVisite({ lignes, trameId, editable, onPress }) {
  const contenu = <>
    <PictoOrb picto={pictoTrame(trameId)} size={34} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={bandeau.titre}>{lignes[0] || 'Visite'}</Text>
      {lignes[1] ? <Text numberOfLines={1} style={bandeau.sous}>{lignes[1]}</Text> : null}
    </View>
    {editable ? <CvcIcon name="edit" size={16} color={COLORS.inkSoft} strokeWidth={2.1} /> : null}
  </>;
  if (!editable) return <View style={bandeau.box}>{contenu}</View>;
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Visite : ${lignes.join(', ')}. Modifier`} onPress={onPress} activeOpacity={0.8} style={bandeau.box}>{contenu}</TouchableOpacity>;
}

// « Tout en … » et compteurs du groupe (toutes les trames) : S.O met les
// compteurs vides à 0 ; S et N.S mettent le seul « Nb » d'équipements à 1.
export function compteParDefaut(avis) {
  if (avis === 'S.O') return '0';
  if (avis === 'S' || avis === 'N.S') return '1';
  return null;
}
// Installation sans chaudière ni combustible (sous-station de réseau de
// chaleur) : les rubriques gaz, combustible, fumées sont proposées en S.O
// par « Tout l'onglet ». Une production au gaz, au fioul, au bois ou une
// chaudière déclarée n'est jamais classée sans combustion.
export function productionSansCombustion(champsMap, estRcu) {
  const production = Object.entries(champsMap || {})
    .filter(([cle]) => /\|\|Production primaire$/i.test(cle))
    .map(([, v]) => String((v && typeof v === 'object' ? v.valeur : v) ?? '')).join(' ');
  if (/gaz|fioul|fuel|chaudi|bois|granul|biomasse|cog[ée]n|charbon/i.test(production)) return false;
  if (/r[ée]seau de chaleur|sous-station/i.test(production)) return true;
  return Boolean(estRcu) && !production.trim();
}
const RE_RUBRIQUE_COMBUSTION = /gaz|combustible|fioul|fuel|conduits? de fum|br[ûu]leur|chaudi/i;
export function avisPropose(titre, sansCombustion) {
  return sansCombustion && RE_RUBRIQUE_COMBUSTION.test(String(titre || '')) ? 'S.O' : 'S';
}
export function estCompteParDefaut(cle, avis) {
  const c = String(cle || '').trim();
  if (avis === 'S.O') return /^(Nb|Nombre)(\s|$)/i.test(c);
  return /^Nb$/i.test(c);
}

function construireLignes(section, mode) {
  const lignes = [];
  if (mode === 'distrib') {
    let groupeCourant = null;
    const groupeDe = (it) => (it.field.type === 'champ' ? groupeDistribution(it.field.cle) : null);
    section.data.forEach((item, i) => {
      const groupe = groupeDe(item);
      if (groupe && groupe.key !== groupeCourant) {
        // Only this block's fields: the same group can come back later in the
        // section (Organes before and after Émission) and used to show the
        // counter of both blocks together (banc terrain 05/12).
        const membres = [];
        for (let j = i; j < section.data.length; j += 1) {
          const g = groupeDe(section.data[j]);
          if (g && g.key !== groupe.key) break;
          if (g) membres.push(section.data[j]);
        }
        lignes.push({ kind: 'sub', key: `${section.sectionCode}::g:${groupe.key}:${i}`, title: groupe.label, picto: groupe.picto, items: membres });
      }
      groupeCourant = groupe ? groupe.key : groupeCourant;
      lignes.push({ kind: 'item', key: item.key, item, label: LIBELLES_DISTRIBUTION[item.field.cle] || null });
    });
    return lignes;
  }
  if (mode === 'infos') {
    const parCle = new Map(section.data.map((item) => [item.field.cle, item]));
    const pris = new Set();
    for (const item of section.data) {
      if (pris.has(item.key)) continue;
      const paire = PAIRES_INFOS.find((p) => p[0] === item.field.cle || p[1] === item.field.cle);
      const autre = paire ? parCle.get(paire[0] === item.field.cle ? paire[1] : paire[0]) : null;
      if (autre && !pris.has(autre.key)) {
        const items = paire[0] === item.field.cle ? [item, autre] : [autre, item];
        items.forEach((it) => pris.add(it.key));
        lignes.push({ kind: 'pair', key: `${items[0].key}&&${items[1].key}`, items });
      } else {
        pris.add(item.key);
        lignes.push({ kind: 'item', key: item.key, item, label: LIBELLES_INFOS[item.field.cle] || null });
      }
    }
    return lignes;
  }
  const groupes = decouperSection(section);
  if (!groupes) return section.data.map((item) => ({ kind: 'item', key: item.key, item, label: null }));
  groupes.forEach((g, idx) => {
    lignes.push({ kind: 'sub', key: `${section.sectionCode}::${idx}:${g.nom}`, title: g.nom, picto: pictoIncendie(g.nom), items: g.items, masse: true });
    g.items.forEach((item) => {
      const cle = String(item.field.cle || '');
      const i = cle.indexOf(':');
      lignes.push({ kind: 'item', key: item.key, item, label: i > 0 && cle.slice(0, i).trim() === g.nom ? cle.slice(i + 1).trim() : null });
    });
  });
  return lignes;
}

export function TrameGenericPanel(props) {
  // REMAR garde ses 141 mappings Excel historiques, mais les objets physiques
  // repetables sont exclusivement presents via leur fiche durable. Les controles
  // fixes de conformite/informations et les autres trames ne changent pas.
  const family = props.trameId === 'remar_v1' || obtenirTrame(props.trameId)?.familyId === 'remar_v1';
  if (family && [
    'p-remar-reseaux','p-remar-releves','p-remar-cta','p-remar-filtres',
    'p-remar-cta-mesures','p-remar-cta-energie','p-remar-vmc','p-remar-froid',
  ].includes(props.panelId)) {
    const { RemarDynamicPanel } = require('./RemarDynamicPanel.js');
    return <RemarDynamicPanel {...props} />;
  }
  if (props.panelId === 'p-pa-infos') return <PreAllumageInfoPanelBusiness {...props} />;
  if (props.panelId === 'p-pa-batiments') return <PreAllumageInstallationPanelBusiness {...props} />;
  if (props.panelId === 'p-pa-conclusion') return <PreAllumageConclusionPanel {...props} />;
  if (props.panelId.startsWith('p-pa-')) return <PreAllumageModularPanel {...props} />;
  return <TrameGenericStaticPanel {...props} />;
}

function TrameGenericStaticPanel({ visiteId, panelId, sections, onSaved, nextPanel = null, onNextPanel = null, trameId = 'icpe_v1', navigationScope = '', searchTarget = null }) {
  const cacheInitial = visiteDataCache.get(visiteId)?.data;
  const listRef = useRef(null);
  const searchedFieldRef = useRef(null);
  const focusSearchedFieldRef = useRef(null);
  // Row found by « Rechercher dans la visite », tinted for a few seconds.
  const [surligne, setSurligne] = useState(null);
  const surligneTimerRef = useRef(null);
  useEffect(() => () => { if (surligneTimerRef.current) clearTimeout(surligneTimerRef.current); }, []);
  const navKey = `visit-panel:${String(visiteId || '')}:${String(panelId || '')}${navigationScope ? `:${navigationScope}` : ''}`;
  useRemonterChampCache(listRef, () => getNavigationScrollOffset(navKey));
  const [champsMap, setChampsMap] = useState(cacheInitial?.champsMap || {});
  const [controlesMap, setControlesMap] = useState(cacheInitial?.controlesMap || {});
  const [donneesChargees, setDonneesChargees] = useState(Boolean(cacheInitial));
  const [aliases, setAliases] = useState({});
  const patchRef = useRef(null);
  const champRef = useRef(null);
  const handlersRef = useRef({});
  const estPreAllumage = panelId.startsWith('p-pa-');
  // Les modules dynamiques s'activent par capacité déclarée par la trame.
  // Les champs fixes historiques et leurs clés Excel ne disparaissent pas.
  const dynamicType = obtenirTrame(trameId)?.ui?.dynamicPanels?.[panelId] || null;
  const DynamicNetworks = dynamicType === 'networks'
    ? require('./OptimizedRegulationPanel.js').OptimizedRegulationPanel : null;
  const DynamicMeters = dynamicType === 'meters'
    ? require('./OptimizedRelevesPanel.js').OptimizedRelevesPanel : null;
  const estRemar = trameId === 'remar_v1' || obtenirTrame(trameId)?.familyId === 'remar_v1';
  const mode = panelId === 'p-distrib' ? 'distrib' : (panelId === 'p-infos' || panelId === 'p-vmc-infos') ? 'infos' : 'conf';
  const scopeOuvertes = `${visiteId}|${panelId}|${navigationScope || ''}`;
  const { isOpen, toggle, open, close, closeAll } = useSectionsOuvertes(scopeOuvertes);
  const [filtre, setFiltreState] = useState(() => FILTRES_PAR_PANNEAU.get(scopeOuvertes) || 'all');
  const [visite, setVisite] = useState(null);
  const [ficheVisite, setFicheVisite] = useState(false);

  useEffect(() => {
    let actif = true;
    if (!estPreAllumage) return () => { actif = false; };
    listerAliasesPreAllumage(visiteId).then((r) => { if (actif) setAliases(r); }).catch((e) => console.warn('Noms personnalisés non chargés', e));
    return () => { actif = false; };
  }, [visiteId, estPreAllumage]);

  useEffect(() => {
    let actif = true;
    const cache = visiteDataCache.get(visiteId)?.data;
    if (cache) { setChampsMap(cache.champsMap); setControlesMap(cache.controlesMap); setDonneesChargees(true); return () => { actif = false; }; }
    chargerDonneesVisite(visiteId).then((data) => { if (actif) { setChampsMap(data.champsMap); setControlesMap(data.controlesMap); setDonneesChargees(true); } });
    return () => { actif = false; };
  }, [visiteId]);

  useEffect(() => {
    if (mode !== 'infos') return undefined;
    let actif = true;
    getVisite(visiteId).then((v) => { if (actif) setVisite(v || null); }).catch(() => {});
    return () => { actif = false; };
  }, [visiteId, mode]);

  const listeSections = useMemo(() => {
    if (!sections) return [];
    return Object.entries(sections).map(([sub, fields]) => {
      const sectionCode = codeSection(panelId, sub);
      return { title: sub, sectionCode, data: (fields || []).filter((field) => field?.hiddenInApp !== true).map((field) => ({ field, sectionCode, key: `${sectionCode}||${field.cle}` })) };
    }).filter((section) => section.data.length > 0);
  }, [panelId, sections]);

  // Rubriques affichées : en Informations, « Général » devient le bandeau.
  const sectionGenerale = mode === 'infos' ? listeSections.find((sec) => sec.title === 'Général') || null : null;
  const structure = useMemo(() => listeSections
    .filter((sec) => !(mode === 'infos' && sec.title === 'Général'))
    .map((sec) => {
      const picto = pictoSection(sec.title, panelId);
      return { ...sec, picto: picto.name, water: picto.water, lignes: estPreAllumage ? sec.data.map((item) => ({ kind: 'item', key: item.key, item, label: null })) : construireLignes(sec, mode) };
    }), [listeSections, mode, panelId, estPreAllumage]);

  // F08: keep the exact search target until the section is opened and
  // SectionList has measured its newly mounted rows. Never alter field data.
  useEffect(() => {
    if (!searchTarget || searchTarget.pid !== panelId) return;
    const target = listeSections.find((sec) =>
      sec.title === searchTarget.section &&
      sec.data.some((item) => item.field?.cle === searchTarget.fieldKey)
    );
    if (!target) return;
    if (sectionGenerale?.sectionCode === target.sectionCode) {
      setFicheVisite(true); // General fields live in the existing edit sheet.
      return;
    }
    searchedFieldRef.current = {
      sectionCode: target.sectionCode, fieldKey: searchTarget.fieldKey, scrolls: 0,
    };
    FILTRES_PAR_PANNEAU.set(scopeOuvertes, 'all');
    setFiltreState('all');
    open([target.sectionCode]);
  }, [searchTarget?.nonce, panelId, listeSections, sectionGenerale?.sectionCode, scopeOuvertes, open]);

  // Works even when the searched section is already expanded and its content
  // size does not change (onContentSizeChange would never fire in that case).
  useEffect(() => {
    if (!searchTarget || searchTarget.pid !== panelId) return undefined;
    // Banc 07/12 (ICPE, « Bac à sable + pelle »): the section opened but the
    // screen stayed at the top of the tab. A scroll sent while the tab is
    // still sliding in, or before the rows are measured, is silently lost,
    // and the old code tried once. Now the same scroll is sent again while
    // the tab settles, then the target is released.
    const delais = [60, 220, 480, 850, 1400];
    const timers = delais.map((ms, i) => setTimeout(() => {
      focusSearchedFieldRef.current?.();
      if (i === delais.length - 1) searchedFieldRef.current = null;
    }, ms));
    return () => { timers.forEach(clearTimeout); };
  }, [searchTarget?.nonce, panelId]);

  // La date de visite se renseignait seule à l'affichage du champ ; les
  // rubriques étant fermées au départ, on la pose ici (même valeur, même clé).
  const dateFaiteRef = useRef(false);
  useEffect(() => {
    if (mode !== 'infos' || !donneesChargees || dateFaiteRef.current) return;
    dateFaiteRef.current = true;
    const aujourdHui = dateAujourdhuiFr();
    const cibles = listeSections
      .filter((sec) => sec.title === 'Général' || /informations_g_n_rales$/.test(sec.sectionCode))
      .flatMap((sec) => sec.data)
      .filter((item) => item.field.type === 'champ' && RE_DATE_VISITE.test(String(item.field.cle || '')) && estVide(champsMap[item.key]));
    // The date may be auto-filled once on first creation, but an explicit
    // empty string is a valid saved value. Avoid overwriting it, even when a
    // previous asynchronous UI map still appears empty. INSERT OR IGNORE is
    // atomic with the technician's latest edit.
    getDb().then(db=>Promise.all(cibles.map(async item=>{
      const existing=await db.getFirstAsync(
        'SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
        [visiteId,item.sectionCode,item.field.cle]);
      if(existing)return;
      await db.runAsync(
        'INSERT OR IGNORE INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)',
        [visiteId,item.sectionCode,item.field.cle,aujourdHui]);
      const stored=await db.getFirstAsync(
        'SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code=? AND cle=?',
        [visiteId,item.sectionCode,item.field.cle]);
      if(stored?.valeur===aujourdHui)champRef.current?.(item.key,aujourdHui);
    }))).catch(error=>console.warn('Date de visite non préremplie',error));
  }, [mode, donneesChargees, listeSections, champsMap, visiteId]);

  // Parcours terrain (une seule rubrique dans une fenêtre) : ouverte d'emblée.
  useEffect(() => {
    if (navigationScope) open(listeSections.map((sec) => sec.sectionCode));
  }, [navigationScope, listeSections, open]);

  // Premier passage sur l'onglet : la première rubrique incomplète s'ouvre
  // seule (un toucher de moins par onglet). Une seule fois par visite et
  // onglet pendant la session ; ce que le technicien replie reste replié.
  useEffect(() => {
    if (!donneesChargees || navigationScope || searchTarget || estPreAllumage) return;
    if (OUVERTURE_AUTO_FAITE.has(scopeOuvertes)) return;
    OUVERTURE_AUTO_FAITE.add(scopeOuvertes);
    if (listeSections.some((sec) => isOpen(sec.sectionCode))) return;
    const incomplete = listeSections.find((sec) => !(mode === 'infos' && sec.title === 'Général')
      && sec.data.some((item) => (item.field.type === 'champ' ? estVide(champsMap[item.key]) : estVide(controlesMap[item.key]?.avis))));
    if (incomplete) open([incomplete.sectionCode]);
  }, [donneesChargees, navigationScope, searchTarget, estPreAllumage, scopeOuvertes, listeSections, mode, champsMap, controlesMap, isOpen, open]);

  // Every trame: a section that becomes complete while open folds itself and
  // the next incomplete one opens, so it does not appear at the very bottom
  // of the screen (banc terrain 05/12, « Équipements principaux » 9/9).
  // Only on the incomplete -> complete transition: reopening a complete
  // section to correct it never folds it again.
  const completesRef = useRef(null);
  useEffect(() => {
    if (!donneesChargees || navigationScope || estPreAllumage) return undefined;
    const complete = (sec) => sec.data.length > 0 && sec.data.every((item) => (item.field.type === 'champ'
      ? !estVide(champsMap[item.key]) : !estVide(controlesMap[item.key]?.avis)));
    const etat = new Map(listeSections.map((sec) => [sec.sectionCode, complete(sec)]));
    const avant = completesRef.current;
    completesRef.current = etat;
    if (!avant) return undefined;
    const finies = listeSections.filter((sec) => etat.get(sec.sectionCode) && avant.get(sec.sectionCode) === false && isOpen(sec.sectionCode));
    if (!finies.length) return undefined;
    const replier = () => {
      // Latest state: a section emptied again in the meantime stays open.
      const courant = completesRef.current || etat;
      const aFermer = finies.filter((sec) => courant.get(sec.sectionCode) && isOpen(sec.sectionCode));
      if (!aFermer.length) return;
      close(aFermer.map((sec) => sec.sectionCode));
      const derniere = listeSections.indexOf(aFermer[aFermer.length - 1]);
      const suivante = listeSections.slice(derniere + 1).find((sec) => !courant.get(sec.sectionCode));
      if (suivante && !isOpen(suivante.sectionCode)) open([suivante.sectionCode]);
    };
    // No cleanup: a bulk « Tout en S » changes the maps again within the delay.
    // Text fields save while typing: never fold under the technician's
    // fingers, wait for the keyboard to close (the field would be unmounted).
    setTimeout(() => {
      if (!Keyboard.isVisible?.()) { replier(); return; }
      const sub = Keyboard.addListener('keyboardDidHide', () => { sub.remove(); setTimeout(replier, 150); });
    }, 450);
    return undefined;
  }, [donneesChargees, navigationScope, estPreAllumage, listeSections, champsMap, controlesMap, isOpen, open, close]);

  const basculerRepli = useCallback((key) => toggle(key), [toggle]);

  useEffect(() => {
    let alive = true;
    let timer = null;
    hydrateNavigationState(navKey).then((state) => {
      if (!alive) return;
      const offset = Number(state?.scrollY || 0);
      if (offset && listeSections.length) timer = setTimeout(() => {
        // A search result wins over the remembered position.
        if (alive && !searchedFieldRef.current) restoreListScrollOffset(listRef.current, offset);
      }, 50);
    }).catch(() => {});
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [navKey, listeSections.length]);

  useEffect(() => {
    const offset = getNavigationScrollOffset(navKey);
    if (!offset || !listeSections.length) return undefined;
    const timer = setTimeout(() => { if (!searchedFieldRef.current) restoreListScrollOffset(listRef.current, offset); }, 50);
    return () => clearTimeout(timer);
  }, [navKey, listeSections.length]);

  if (!sections) return null;
  const patchControle = (key, patch) => {
    setControlesMap((courant) => ({ ...courant, [key]: { ...(courant[key] || {}), ...patch } }));
    mettreAJourCacheControle(visiteId, key, patch);
  };
  // Rappels stables par ligne : les cartes (mémoïsées) ne se redessinent plus
  // toutes à chaque saisie, seule la ligne modifiée change.
  patchRef.current = patchControle;
  champRef.current = (key, valeur) => {
    setChampsMap((courant) => ({ ...courant, [key]: valeur })); mettreAJourCacheChamp(visiteId, key, valeur); onSaved?.();
    // A field asked in two sections of the same tab (« Production primaire »
    // in Informations générales and in Principaux équipements) is entered
    // once: the twin takes the value if it is still empty. Every trame.
    const cle = String(key).split('||').pop();
    recopierChampsMiroirs(key, cle, valeur);
    if (!CHAMPS_JUMEAUX.has(cle) || !String(valeur ?? '').trim()) return;
    for (const sec of listeSections) for (const autre of sec.data || []) {
      if (autre.key === key || autre.field?.type !== 'champ' || autre.field.cle !== cle) continue;
      if (String(champsMap[autre.key] ?? '').trim()) continue;
      upsertChamp(visiteId, autre.sectionCode, cle, valeur)
        .then(() => { setChampsMap((courant) => ({ ...courant, [autre.key]: valeur })); mettreAJourCacheChamp(visiteId, autre.key, valeur); })
        .catch((e) => console.warn('Recopie du champ jumeau impossible', e));
    }
  };
  // Hidden copies of a visible field (« Nombre de bâtiments / logements »
  // copy « Nbr de bât / lgt ») always follow it, even when it is cleared, so
  // the Excel annex and the tab counts never disagree with the screen.
  function recopierChampsMiroirs(key, cle, valeur) {
    const sectionCode = String(key).slice(0, String(key).length - cle.length - 2);
    const entree = Object.entries(sections || {}).find(([sub]) => codeSection(panelId, sub) === sectionCode);
    for (const miroir of (entree?.[1] || []).filter((f) => f?.mirrorOf === cle)) {
      const parts = miroir.mirrorPart ? lireBatLgt(valeur) : null;
      const copie = parts ? parts[miroir.mirrorPart] : String(valeur ?? '');
      const cleMiroir = `${sectionCode}||${miroir.cle}`;
      upsertChamp(visiteId, sectionCode, miroir.cle, copie)
        .then(() => { setChampsMap((courant) => ({ ...courant, [cleMiroir]: copie })); mettreAJourCacheChamp(visiteId, cleMiroir, copie); })
        .catch((e) => console.warn('Recopie du champ miroir impossible', e));
    }
  }
  const etatHandler = (key) => handlersRef.current[`e:${key}`] || (handlersRef.current[`e:${key}`] = (patch) => patchRef.current?.(key, patch));
  const champHandler = (key) => handlersRef.current[`c:${key}`] || (handlersRef.current[`c:${key}`] = (valeur) => champRef.current?.(key, valeur));

  const estControle = (item) => item.field.type !== 'champ';
  const avisDe = (item) => String(controlesMap[item.key]?.avis ?? '').trim();

  // Avis en masse sur les contrôles encore sans avis (« Tout en S » ; appui
  // long : S.O, N.S, N.R, N.V), annulable depuis le toast.
  // Every trame: « Tout en S.O » also sets the empty counts of the group
  // (« Nb », « Nombre de … ») to 0. Before, Conduits de fumées stayed 3/4
  // in a sous-station and the count could not even be set to 0.
  // « Tout en S » / « Tout en N.S » set the empty equipment count « Nb »
  // of the group to 1: controlled equipment is there at least once. It
  // saves one gesture per section (banc terrain 05/12); the section opens
  // and the toast says so, to correct when there are several. Other
  // counts (« Nombre de logements »…) are never guessed.
  const appliquerAvisMasse = async (items, avis) => {
    const cibles = items.filter((item) => item.field.type !== 'champ' && !String(controlesMap[item.key]?.avis ?? '').trim());
    if (!cibles.length) return null;
    for (const item of cibles) {
      const commentaire = item.field.presets?.[avis]?.[0]?.commentaire || '';
      await upsertControlePartiel(visiteId, item.sectionCode, item.field.cle, { avis, commentaire });
      patchControle(item.key, { avis, commentaire });
    }
    const valeurCompte = compteParDefaut(avis);
    const comptes = valeurCompte != null ? items.filter((item) => item.field.type === 'champ'
      && estCompteParDefaut(item.field.cle, avis) && String(champsMap[item.key] ?? '').trim() === '') : [];
    for (const item of comptes) {
      await upsertChamp(visiteId, item.sectionCode, item.field.cle, valeurCompte);
      setChampsMap((courant) => ({ ...courant, [item.key]: valeurCompte })); mettreAJourCacheChamp(visiteId, item.key, valeurCompte);
    }
    // Values to type are not covered by the bulk action: the section opens
    // and the toast says how many remain, so none is forgotten.
    const champsVides = items.filter((item) => item.field.type === 'champ' && !comptes.includes(item) && String(champsMap[item.key] ?? '').trim() === '').length;
    const unParDefaut = valeurCompte === '1' && comptes.length > 0;
    return { avis, cibles, comptes, champsVides, unParDefaut, sectionCode: items[0]?.sectionCode || null };
  };
  const annulerAvisMasse = async (resultats) => {
    for (const r of resultats) {
      for (const item of r.cibles) {
        await upsertControlePartiel(visiteId, item.sectionCode, item.field.cle, { avis: null, commentaire: '' });
        patchControle(item.key, { avis: null, commentaire: '' });
      }
      for (const item of r.comptes) {
        await upsertChamp(visiteId, item.sectionCode, item.field.cle, '');
        setChampsMap((courant) => ({ ...courant, [item.key]: '' })); mettreAJourCacheChamp(visiteId, item.key, '');
      }
    }
    onSaved?.();
  };
  const avisEnMasse = async (items, avis) => {
    try {
      const r = await appliquerAvisMasse(items, avis);
      if (!r) return;
      onSaved?.();
      const n = r.cibles.length;
      if ((r.champsVides || r.unParDefaut) && r.sectionCode) open([r.sectionCode]);
      const resteChamps = r.champsVides ? ` · ${r.champsVides} valeur${r.champsVides > 1 ? 's' : ''} à saisir` : '';
      const nbDefaut = r.unParDefaut ? ' · Nb mis à 1, à corriger s’il y en a plusieurs' : '';
      feedback(`${n} contrôle${n > 1 ? 's' : ''} passé${n > 1 ? 's' : ''} en ${avis}${avis === 'N.S' ? ' · anomalies à préciser' : ''}${nbDefaut}${resteChamps}`, {
        action: { label: 'Annuler', onPress: () => annulerAvisMasse([r]).catch((e) => console.warn('Annulation impossible', e)) },
      });
    } catch (e) { console.warn('Avis en masse impossible', e); }
  };
  // « Tout l'onglet » : one touch for every group of the tab still without
  // opinion. Groups already started keep what was chosen. Without boiler or
  // fuel (sous-station), gas, fuel and flue groups go to S.O instead of S:
  // the bench touched « Tout en S » 19 times out of 41 in Contrôles (05/12).
  const estRcu = trameId === 'reseau_chaleur_v1' || obtenirTrame(trameId)?.familyId === 'reseau_chaleur_v1';
  const sansCombustion = productionSansCombustion(champsMap, estRcu);
  const planOnglet = () => listeSections.flatMap((sec) => (decouperSection(sec) || [{ nom: '', items: sec.data }])
    .map((g) => ({ titre: g.nom || sec.title, items: g.items, avis: avisPropose(`${sec.title} ${g.nom}`, sansCombustion) })))
    .filter((g) => g.items.some((item) => item.field.type !== 'champ' && !String(controlesMap[item.key]?.avis ?? '').trim()));
  const toutLOnglet = async () => {
    const plan = planOnglet();
    if (!plan.length) return;
    try {
      const resultats = [];
      for (const g of plan) { const r = await appliquerAvisMasse(g.items, g.avis); if (r) resultats.push(r); }
      if (!resultats.length) return;
      onSaved?.();
      const enS = resultats.filter((r) => r.avis === 'S').reduce((t, r) => t + r.cibles.length, 0);
      const so = plan.filter((g) => g.avis === 'S.O').map((g) => g.titre);
      const champsVides = resultats.reduce((t, r) => t + r.champsVides, 0);
      const nbUn = resultats.filter((r) => r.unParDefaut).length;
      const aOuvrir = resultats.filter((r) => r.champsVides || r.unParDefaut).map((r) => r.sectionCode).filter(Boolean);
      if (aOuvrir.length) open([...new Set(aOuvrir)]);
      const morceaux = [`${enS} contrôle${enS > 1 ? 's' : ''} en S`];
      if (so.length) morceaux.push(`S.O : ${so.join(', ')}`);
      if (nbUn) morceaux.push(`${nbUn} Nb mis à 1`);
      if (champsVides) morceaux.push(`${champsVides} valeur${champsVides > 1 ? 's' : ''} à saisir`);
      feedback(morceaux.join(' · '), {
        action: { label: 'Annuler', onPress: () => annulerAvisMasse(resultats).catch((e) => console.warn('Annulation impossible', e)) },
      });
    } catch (e) { console.warn('Avis de l’onglet impossible', e); }
  };
  const toutEnS = (items) => avisEnMasse(items, 'S');
  const menuAvisEnMasse = (items, titre) => {
    const n = items.filter((item) => item.field.type !== 'champ' && !String(controlesMap[item.key]?.avis ?? '').trim()).length;
    Alert.alert(`${titre}`, `${n} contrôle${n > 1 ? 's' : ''} sans avis. Tout passer en :`, [
      ...AVIS_EN_MASSE.map((avis) => ({ text: `Tout en ${avis}`, onPress: () => avisEnMasse(items, avis) })),
      { text: 'Annuler', style: 'cancel' },
    ]);
  };
  const compter = (items) => {
    let faits = 0; let sansAvis = 0; let ns = 0;
    for (const item of items) {
      if (item.field.type === 'champ') { if (String(champsMap[item.key] ?? '').trim() !== '') faits += 1; }
      else if (String(controlesMap[item.key]?.avis ?? '').trim() !== '') { faits += 1; if (avisDe(item) === 'N.S') ns += 1; }
      else sansAvis += 1;
    }
    return { faits, sansAvis, ns, total: items.length };
  };
  // « Tout en S.O » est affiché à côté de « Tout en S » : en sous-station, les
  // équipements absents (gaz, fioul, sprinkler…) finissaient en S dans le
  // rapport parce que S.O n'était accessible que par appui long.
  const boutonMasse = (items, titre, sansAvis, petit = false) => sansAvis > 1 ? <View style={carte.actions}>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Passer ${sansAvis} contrôles en S`}
      accessibilityHint="Appui long : choisir S.O, N.S, N.R ou N.V"
      onPress={() => toutEnS(items)}
      onLongPress={() => menuAvisEnMasse(items, titre)}
      delayLongPress={350}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 2 }}
      style={[carte.masse, petit && carte.massePetit]}
    ><Text style={[carte.masseTexte, petit && { fontSize: 11 }]}>Tout en S</Text></TouchableOpacity>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Passer ${sansAvis} contrôles en S.O, sans objet`}
      onPress={() => avisEnMasse(items, 'S.O')}
      onLongPress={() => menuAvisEnMasse(items, titre)}
      delayLongPress={350}
      hitSlop={{ top: 6, bottom: 6, left: 2, right: 4 }}
      style={[carte.masse, carte.masseSo, petit && carte.massePetit]}
    ><Text style={[carte.masseTexte, carte.masseSoTexte, petit && { fontSize: 11 }]}>Tout en S.O</Text></TouchableOpacity>
  </View> : null;

  // Filtre « À faire / N.S / Tout » (contrôles) : un filtre actif masque les
  // lignes hors filtre et ouvre les rubriques concernées.
  const aDesControles = !estPreAllumage && listeSections.some((sec) => sec.data.some(estControle));
  const filtreActif = aDesControles ? filtre : 'all';
  const visibleSelonFiltre = (item, f = filtreActif) => {
    if (f === 'all') return true;
    if (!estControle(item)) return f === 'todo' && estVide(champsMap[item.key]);
    return f === 'todo' ? avisDe(item) === '' : avisDe(item) === 'N.S';
  };
  const changerFiltre = (f) => {
    FILTRES_PAR_PANNEAU.set(scopeOuvertes, f);
    setFiltreState(f);
    if (f !== 'all') open(structure.filter((sec) => sec.data.some((item) => visibleSelonFiltre(item, f))).map((sec) => sec.sectionCode));
  };

  // « Idem chauffage » (Distribution ECS) : recopie via le même enregistrement
  // que les champs ; « Annuler » rétablit les valeurs ECS précédentes.
  const sectionChauffage = mode === 'distrib' ? listeSections.find((sec) => /chauffage/i.test(sec.title)) : null;
  const idemChauffage = async (sectionEcs) => {
    if (!sectionChauffage) return;
    // `data` ne contient que les lignes affichées (vide si la rubrique est
    // fermée, groupées sinon) : on cherche les champs dans `allData`.
    const champsEcs = sectionEcs.allData || sectionEcs.data || [];
    const copies = CLES_IDEM_CHAUFFAGE.map((cle) => {
      const source = `${sectionChauffage.sectionCode}||${cle}`;
      const cible = champsEcs.find((item) => item?.field?.cle === cle);
      const valeur = String(champsMap[source] ?? '').trim();
      return cible && valeur ? { item: cible, valeur, avant: champsMap[cible.key] ?? '' } : null;
    }).filter(Boolean).filter((c) => String(c.avant).trim() !== c.valeur);
    if (!copies.length) { feedback('Rien à recopier depuis le chauffage', { tone: 'neutral', haptic: false }); return; }
    const ecrire = async (liste, champ) => {
      for (const c of liste) {
        await upsertChamp(visiteId, c.item.sectionCode, c.item.field.cle, c[champ]);
        champRef.current?.(c.item.key, c[champ]);
      }
    };
    try {
      await ecrire(copies, 'valeur');
      open([sectionEcs.sectionCode]);
      feedback(`${copies.length} valeur${copies.length > 1 ? 's' : ''} reprise${copies.length > 1 ? 's' : ''} du chauffage`, {
        action: { label: 'Annuler', onPress: () => { ecrire(copies, 'avant').catch((e) => console.warn('Annulation impossible', e)); } },
      });
    } catch (e) { console.warn('Recopie impossible', e); }
  };

  const visibles = structure.map((sec) => {
    const stats = compter(sec.data);
    const correspondances = filtreActif === 'all' ? sec.data.length : sec.data.filter((item) => visibleSelonFiltre(item)).length;
    const ouverte = isOpen(sec.sectionCode);
    const lignes = !ouverte ? [] : sec.lignes.filter((ligne) => {
      if (filtreActif === 'all') return true;
      if (ligne.kind === 'item') return visibleSelonFiltre(ligne.item);
      return ligne.items.some((item) => visibleSelonFiltre(item));
    });
    return { ...sec, key: sec.sectionCode, allData: sec.data, data: lignes, ouverte, stats, correspondances };
  }).filter((sec) => filtreActif === 'all' || sec.correspondances > 0);

  const focusSearchedField = () => {
    const wanted = searchedFieldRef.current;
    if (!wanted || !listRef.current) return;
    const sectionIndex = visibles.findIndex((sec) => sec.sectionCode === wanted.sectionCode);
    if (sectionIndex < 0) return;
    // The row of the field itself, never the sub-group title above it.
    const itemIndex = visibles[sectionIndex].data.findIndex((line) => line.kind !== 'sub' && (
      line.item?.field?.cle === wanted.fieldKey ||
      (line.items || []).some((item) => item.field?.cle === wanted.fieldKey)
    ));
    if (itemIndex < 0) return; // Wait for the collapsed section to be mounted.
    if (wanted.scrolls >= 6) return;
    wanted.scrolls += 1;
    try {
      // Same target each time: sending it again is harmless and catches the
      // scroll lost while the tab was sliding in.
      listRef.current.scrollToLocation({ sectionIndex, itemIndex, viewOffset: 96, animated: false });
    } catch (error) {
      console.warn('Champ trouvé mais position non mesurée', wanted.sectionCode, error);
    }
    if (wanted.scrolls === 1) {
      setSurligne(`${wanted.sectionCode}||${wanted.fieldKey}`);
      if (surligneTimerRef.current) clearTimeout(surligneTimerRef.current);
      surligneTimerRef.current = setTimeout(() => setSurligne(null), 3500);
    }
  };
  focusSearchedFieldRef.current = focusSearchedField;

  const restants = listeSections.reduce((n, section) => n + section.data.filter((item) => item.field.type === 'champ'
    ? String(champsMap[item.key] ?? '').trim() === ''
    : String(controlesMap[item.key]?.avis ?? '').trim() === '').length, 0);
  const sauverAlias = (key, valeur, defaut) => {
    setAliases((courant) => ({ ...courant, [key]: valeur }));
    enregistrerAliasPreAllumage(visiteId, key, valeur, defaut).catch((e) => console.warn('Nom personnalisé non enregistré', e));
  };

  const rendreChampOuControle = (item, label) => {
    if (estRemar && panelId === 'p-remar-releves' && item.field.type === 'champ' && item.field.numericIndex) {
      return <RemarMeterField visiteId={visiteId} field={item.field} sectionCode={item.sectionCode}
        legacyValue={champsMap[item.key]} onLegacySaved={champHandler(item.key)} />;
    }
    if (item.field.type === 'champ') {
      return <DurableChampGenerique
        visiteId={visiteId}
        sectionCode={item.sectionCode}
        field={item.field}
        valeurInitiale={champsMap[item.key]}
        displayLabel={item.field.label || (estPreAllumage ? libelleChamp(item.sectionCode, item.field.cle, aliases) : (label || undefined))}
        onRename={item.field.renamable ? (v) => sauverAlias(fieldAliasKey(item.sectionCode, item.field.cle), v, item.field.cle) : null}
        onSaved={champHandler(item.key)}
        choix={mode === 'distrib' || mode === 'infos' || Boolean(item.field.options)}
        compact={mode === 'infos'}
        compactStepper={estRemar}
        water={mode === 'distrib' && /ecs/i.test(item.sectionCode)}
        photo={mode !== 'distrib' && mode !== 'infos'}
      />;
    }
    if (item.field.vmc === true) return <VmcControleGenerique visiteId={visiteId} sectionCode={item.sectionCode} field={item.field} etatInitial={controlesMap[item.key]} onEtatChange={etatHandler(item.key)} onSaved={onSaved} trameId={trameId} />;
    if (item.field.presets) return <PresetControleGenerique visiteId={visiteId} sectionCode={item.sectionCode}
      field={estRemar?enrichirControleRemar(item.field,panelId):item.field}
      etatInitial={controlesMap[item.key]} onEtatChange={etatHandler(item.key)}
      onSaved={onSaved} displayLabel={item.field.label || label || undefined} trameId={trameId} />;
    return <PersistentControleGenerique visiteId={visiteId} sectionCode={item.sectionCode} field={item.field} etatInitial={controlesMap[item.key]} onEtatChange={etatHandler(item.key)} onSaved={onSaved} trameId={trameId} displayLabel={item.field.label || label || undefined} />;
  };

  const actionsBanniere = (section) => {
    const parties = [];
    const masse = boutonMasse(section.allData, section.title, section.stats.sansAvis);
    if (masse) parties.push(<View key="masse">{masse}</View>);
    if (mode === 'distrib') {
      if (section.water && sectionChauffage && sectionChauffage.sectionCode !== section.sectionCode) {
        parties.push(<TouchableOpacity key="idem" accessibilityRole="button" accessibilityLabel="Reprendre les valeurs du chauffage" onPress={() => idemChauffage(section)} hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }} style={[carte.masse, { borderColor: KIT.water + '66', backgroundColor: KIT.waterLight }]}>
          <Text style={[carte.masseTexte, { color: '#0B6372' }]}>Idem chauffage</Text>
        </TouchableOpacity>);
      }
      // Un seul accès photo par rubrique (remplace un bouton par champ).
      parties.push(<PhotoButton key="photo" visiteId={visiteId} entiteKey={`${section.sectionCode}||${section.title}`} label={section.title} style={carte.photo} iconOnly />);
    }
    return parties.length ? <View style={carte.actions}>{parties}</View> : null;
  };

  const lignesBandeau = (() => {
    if (mode !== 'infos') return [];
    const general = sectionGenerale?.sectionCode;
    const champ = (code, cle) => (code ? String(champsMap[`${code}||${cle}`] ?? '').trim() : '');
    const infos = listeSections.find((sec) => /informations_g_n_rales$/.test(sec.sectionCode))?.sectionCode;
    const client = champ(general, 'Nom du client') || visite?.nom_client || '';
    const site = champ(general, 'Nom du site') || visite?.nom_site || '';
    const local = champ(general, 'Nom du local') || visite?.nom_installation || '';
    const trame = champ(general, 'Trame utilisée') || nomTrame(trameId);
    const date = champ(general, 'Date de la visite') || champ(infos, 'Date de visite') || dateAffichee(visite?.date_visite);
    return [[client, site, local].filter(Boolean).join(' · '), [trame, date].filter(Boolean).join(' · ')];
  })();

  const enTeteDynamique = <>
        {DynamicNetworks ? <View style={{ paddingTop: 12 }}>
          <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>Réseaux détaillés · ajout libre</Text>
          <Text style={{ fontSize: 12, color: COLORS.inkSoft, marginBottom: 8 }}>
            Les cinq cases du modèle Excel restent accessibles plus bas. Les réseaux détaillés sont conservés
            entre visites et exportés dans une annexe, sans limite de cinq réseaux.
          </Text>
          <DynamicNetworks visiteId={visiteId} onSaved={onSaved} embedded networksOnly />
        </View> : null}
        {DynamicMeters ? <View style={{ paddingTop: 12 }}>
          <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>Compteurs et mesures · relevés durables</Text>
          <Text style={{ fontSize: 12, color: COLORS.inkSoft, marginBottom: 8 }}>
            Ajoutez, renommez, photographiez et affectez chaque compteur à sa ligne du rapport.
            L'historique des index reste lié au local ; les mesures supplémentaires sont ajoutables et conservées.
          </Text>
          <DynamicMeters visiteId={visiteId} onSaved={onSaved} trameId={trameId}
            panels={obtenirTrame(trameId)?.ui?.panels} meterPanelId={panelId} embedded metersOnly />
        </View> : null}
    {(DynamicNetworks || DynamicMeters) ? <Text style={{ fontSize: 12, fontFamily: FONTS.bold,
      color: COLORS.inkSoft, marginTop: 10, marginBottom: 6 }}>
      Champs fixes du modèle Excel (conservés pour compatibilité)
    </Text> : null}
  </>;

  const enTeteListe = panelId === 'p-pa-batiments' ? <PreAllumagePlanCard visiteId={visiteId} onSaved={onSaved} /> : <>
    {mode === 'infos' ? <BandeauVisite lignes={lignesBandeau} trameId={trameId} editable={Boolean(sectionGenerale)} onPress={() => setFicheVisite(true)} /> : null}
    {estRemar && structure.length > 1 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Déplier toutes les rubriques REMAR"
        onPress={() => open(structure.map((sec) => sec.sectionCode))}
        style={{ minHeight: CIBLE_MIN, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: COLORS.orangeLight, borderRadius: 12 }}>
        <Text style={{ fontFamily: FONTS.bodySemi, fontSize: 11.5, color: COLORS.orangeDark }}>Tout déplier</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Replier toutes les rubriques REMAR"
        onPress={closeAll}
        style={{ minHeight: CIBLE_MIN, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: KIT.card, borderRadius: 12, borderWidth: 1, borderColor: KIT.border }}>
        <Text style={{ fontFamily: FONTS.bodySemi, fontSize: 11.5, color: COLORS.inkSoft }}>Tout replier</Text>
      </TouchableOpacity>
    </View> : null}
    {aDesControles ? (() => {
      const plan = planOnglet();
      if (plan.length < 2) return null;
      const vides = (g) => g.items.filter((item) => item.field.type !== 'champ' && !String(controlesMap[item.key]?.avis ?? '').trim()).length;
      const nS = plan.filter((g) => g.avis === 'S').reduce((t, g) => t + vides(g), 0);
      const nSO = plan.filter((g) => g.avis === 'S.O').reduce((t, g) => t + vides(g), 0);
      const n = nS + nSO;
      const so = plan.filter((g) => g.avis === 'S.O').map((g) => g.titre);
      // The question gives both counts: « 12 en S » while 4 went to S.O
      // was misleading (banc terrain 05/12).
      const question = `Passer ${nS} contrôle${nS > 1 ? 's' : ''} en S${nSO ? ` et ${nSO} en S.O` : ''} ?`;
      return <TouchableOpacity accessibilityRole="button"
        accessibilityLabel={`Tout l'onglet : ${nS} contrôles en S${nSO ? `, ${nSO} en S.O (${so.join(', ')})` : ''}`}
        onPress={() => Alert.alert(question,
          `${so.length ? `Sans objet ici, en S.O : ${so.join(', ')}.
` : ''}Les contrôles déjà renseignés ne changent pas. Annulable depuis le message.`,
          [{ text: 'Annuler', style: 'cancel' }, { text: 'Valider', onPress: () => { toutLOnglet().catch(console.warn); } }])} activeOpacity={0.85}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, marginBottom: 10, borderRadius: 14, borderWidth: 1, borderColor: COLORS.green, backgroundColor: COLORS.greenBg }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.green }}>Tout l'onglet en S · {n} contrôle{n > 1 ? 's' : ''}{nSO ? ` dont ${nSO} en S.O` : ''}</Text>
          {so.length ? <Text numberOfLines={2} style={{ marginTop: 2, fontFamily: FONTS.bodyMedium, fontSize: 11.5, color: COLORS.inkSoft }}>Sans objet ici, en S.O : {so.join(', ')}</Text> : null}
        </View>
      </TouchableOpacity>;
    })() : null}
    {aDesControles ? (() => {
      let aFaire = 0; let ns = 0;
      // « À faire » counts what the filter shows: empty controls and empty
      // fields (Nb de soupapes…), like « x éléments encore à renseigner ».
      // It used to say 0 with a count still empty (banc terrain 05/12).
      for (const sec of listeSections) for (const item of sec.data) {
        if (visibleSelonFiltre(item, 'todo')) aFaire += 1;
        if (estControle(item) && avisDe(item) === 'N.S') ns += 1;
      }
      return <FilterSeg value={filtreActif} onChange={changerFiltre} options={[
        { key: 'todo', label: 'À faire', count: aFaire },
        { key: 'ns', label: 'N.S', count: ns, danger: true },
        { key: 'all', label: 'Tout' },
      ]} />;
    })() : null}
  </>;

  return <>
    <SectionList
      ref={listRef}
      sections={visibles}
      extraData={{ champsMap, controlesMap, filtreActif, surligne }}
      onScroll={(event) => setNavigationScrollOffset(navKey, event.nativeEvent.contentOffset.y)}
      onContentSizeChange={focusSearchedField}
      onScrollToIndexFailed={(info) => {
        // Rows far down are not measured yet: jump close to them with the
        // average row height, then aim again once they are drawn.
        const approx = Number(info?.averageItemLength || 0) * Number(info?.index || 0);
        if (approx > 0) restoreListScrollOffset(listRef.current, approx);
        if (searchedFieldRef.current) setTimeout(() => focusSearchedFieldRef.current?.(), 120);
      }}
      scrollEventThrottle={100}
      keyExtractor={(ligne) => ligne.key}
      ListHeaderComponent={<>{enTeteListe}{enTeteDynamique}</>}
      ListEmptyComponent={filtreActif !== 'all' ? <EmptyLine text={filtreActif === 'ns' ? 'Aucun contrôle N.S dans cet onglet' : 'Tout est renseigné dans cet onglet'} /> : null}
      renderSectionHeader={({ section }) => {
        if (estPreAllumage) {
          const d = sectionAliasDescriptor(panelId, section.title);
          return <EditableAlias valeur={aliases[d.key] || d.base} suffix={d.suffix} onSave={(v) => sauverAlias(d.key, v, d.base)} />;
        }
        const { faits, ns, total } = section.stats;
        return <View style={[carte.haut, !section.ouverte && carte.fermee]}>
          <SectionBanner
            picto={section.picto}
            water={section.water}
            title={mode === 'distrib' ? section.title.replace(/^Distribution\s+/i, '').replace(/^ecs$/i, 'ECS').replace(/^./, (c) => c.toUpperCase()) : (TITRES_INFOS[section.title] || section.title)}
            open={section.ouverte}
            onToggle={() => basculerRepli(section.sectionCode)}
            done={faits}
            total={total}
            alert={ns || null}
            right={actionsBanniere(section)}
          />
        </View>;
      }}
      renderSectionFooter={({ section }) => (!estPreAllumage && section.ouverte ? <View style={carte.bas} /> : null)}
      renderItem={({ item: ligne, index }) => {
        if (estPreAllumage) {
          const item = ligne.item;
          return <View style={item.field.type === 'champ' ? [styles.fieldGroupItem, styles.fieldGroupFirst, styles.fieldGroupLast] : styles.formCard}>{rendreChampOuControle(item, null)}</View>;
        }
        if (ligne.kind === 'sub') {
          const { faits, sansAvis, total } = compter(ligne.items);
          return <View style={carte.ligne}>
            <SubGroupTitle picto={ligne.picto} title={ligne.title} right={<View style={carte.actions}>
              {ligne.masse ? boutonMasse(ligne.items, ligne.title, sansAvis, true) : null}
              <Text style={[carte.sousCompte, faits >= total && { color: KIT.green }]}>{faits}/{total}</Text>
            </View>} />
          </View>;
        }
        const trouve = surligne && (ligne.item?.key === surligne || (ligne.items || []).some((it) => it.key === surligne));
        if (ligne.kind === 'pair') {
          return <View style={[carte.ligne, trouve && carte.trouve]}>
            <View style={carte.paire}>
              {ligne.items.map((item) => <View key={item.key} style={{ flex: 1, minWidth: 0 }}>{rendreChampOuControle(item, LIBELLES_INFOS[item.field.cle] || null)}</View>)}
            </View>
          </View>;
        }
        const item = ligne.item;
        return <View style={[carte.ligne, trouve && carte.trouve]}>
          <View style={[index > 0 && mode === 'conf' && carte.separateur, item.field.type === 'champ' && mode === 'conf' && { paddingTop: 10 }]}>
            {rendreChampOuControle(item, ligne.label)}
          </View>
        </View>;
      }}
      ListFooterComponent={<>
        <CarteOngletSuivant nextPanel={nextPanel} onNextPanel={onNextPanel} restants={restants} />
      </>}
      contentContainerStyle={styles.panelContent}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      initialNumToRender={12}
      maxToRenderPerBatch={10}
      windowSize={5}
      updateCellsBatchingPeriod={50}
      removeClippedSubviews={false}
    />
    {sectionGenerale ? <BottomSheet visible={ficheVisite} onClose={() => setFicheVisite(false)} title="Visite" subtitle="Informations reprises dans le rapport" picto={pictoTrame(trameId)}>
      {ficheVisite ? sectionGenerale.data.map((item) => <DurableChampGenerique key={item.key} visiteId={visiteId} sectionCode={item.sectionCode} field={item.field} valeurInitiale={champsMap[item.key]} onSaved={champHandler(item.key)} photo={false} />) : null}
    </BottomSheet> : null}
  </>;
}

// Carte opaque découpée pour la liste virtualisée : bannière (haut), lignes
// (côtés), pied (bas). Pas d'elevation : surfaces opaques #FDFCFA.
const carte = StyleSheet.create({
  haut: { backgroundColor: KIT.card, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, borderBottomWidth: 0, borderColor: KIT.border },
  fermee: { borderBottomWidth: 1, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, marginBottom: 10 },
  ligne: { backgroundColor: KIT.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: KIT.border, paddingHorizontal: 12 },
  // Search result: amber tint and a thick left edge, for a few seconds.
  trouve: { backgroundColor: KIT.amberBg, borderLeftWidth: 5, borderLeftColor: KIT.amber },
  separateur: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
  bas: { height: 10, backgroundColor: KIT.card, borderWidth: 1, borderTopWidth: 0, borderColor: KIT.border, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, marginBottom: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  masse: { borderWidth: 1, borderColor: 'rgba(46,157,91,0.45)', backgroundColor: KIT.greenBg, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5, minHeight: CIBLE_MIN, justifyContent: 'center' },
  massePetit: { paddingHorizontal: 10, paddingVertical: 3, minHeight: CIBLE_MIN },
  masseTexte: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: '#227A4A' },
  masseSo: { borderColor: 'rgba(100,116,139,0.45)', backgroundColor: '#F1F5F9' },
  masseSoTexte: { color: '#475569' },
  sousCompte: { fontSize: 11, fontFamily: FONTS.semi, color: COLORS.inkFaint, minWidth: 30, textAlign: 'right' },
  photo: { width: CIBLE_MIN, minWidth: CIBLE_MIN, height: CIBLE_MIN, minHeight: CIBLE_MIN, paddingHorizontal: 0, paddingVertical: 0, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  paire: { flexDirection: 'row', gap: 10, paddingTop: 4 },
});

const bandeau = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10, borderRadius: 16, borderWidth: 1, borderColor: KIT.border, backgroundColor: KIT.card },
  titre: { fontSize: 13.5, fontFamily: FONTS.bold, color: COLORS.ink },
  sous: { fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft, marginTop: 2 },
});
