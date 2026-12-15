/** Contrôle de conformité persistant : restaure la réserve liée après virtualisation/swipe. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { KeyboardAwareScrollView as ScrollView, KeyboardAwareTextInput as TextInput } from './keyboardFocus.js';
import { COLORS, styles, FONTS } from './styles.js';
import { PRESCRIPTIONS } from './data.js';
import { fusionnerPrescriptions } from './reserveExtensions.js';
import { actionPourPreset } from './remarkPresentation.js';
import { listerBibliothequeReserves, getDb } from './db.js';
import { upsertControlePartiel } from './controlDb.js';
import { commentairePourAvisS, estCommentaireAutomatiqueControle } from './controlPositiveComment.js';
import { executerChoixControle } from './controlChoiceAction.js';
import {
  listerRemarquesVisite,
  upsertRemarquePrescription,
  supprimerRemarqueControle,
  modifierRemarqueVisite,
  modifierCriticiteRemarque,
} from './remarkDb.js';
import { ReserveSeveritySlider } from './ReserveSeveritySlider.js';
import { useDurableAutosave } from './durableAutosave.js';
import { ControlPhotoAction } from './ControlPhotoAction.js';
import { BoundedLruMap } from './boundedCache.js';
import { feedback, hapticTick } from './fieldFeedback.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { perimetreControleTrame } from './trameRegistry.js';
import { ouvrirAideReglementaire } from './AideReglementaireSheet.js';
import { APPUI_LONG_MS } from './aideReglementaire.js';

const PRESCRIPTIONS_COMPLETES = fusionnerPrescriptions(PRESCRIPTIONS);
const AVIS_OPTIONS = ['S', 'N.S', 'N.R', 'S.O', 'N.V'];
// Vue compacte (téléphone) : S et N.S en accès direct, les avis rares
// derrière « … ». Sur tablette (fenêtre ≥ 700 px), les 5 avis sont sur la
// ligne, comme le prévoit DESIGN_SYSTEM.md : un appui au lieu de deux.
const AVIS_SECONDAIRES = ['N.R', 'S.O', 'N.V'];
const LARGEUR_CINQ_AVIS = 700;
const remarquesCache = new BoundedLruMap(3);
let biblioReservePromise = null;
let biblioReserveCache = null;

const CATEGORIE_SECTION_MAP = {
  'conf-local.evacuations_des_eu_du_local||Type': 'Evacuations des EU - Type',
  'conf-local.evacuations_des_eu_du_local||Etat': 'Evacuations des EU - Etat',
  'conf-local.evacuations_des_eu_du_local||Traitement des condensats': 'Evacuations des EU - Condensats',
  'conf-local.evacuations_des_eu_du_local||Caillebotis': 'Evacuations des EU - Caillebotis',
  'conf-energie.coupure_ext_rieure_combustible||Présence à chaque accès': 'Coupure combustible - Présence',
  'conf-energie.coupure_ext_rieure_combustible||Type (2 électrovannes minimum)': 'Coupure combustible - Type',
  'conf-energie.coupure_ext_rieure_combustible||Coffret': 'Coupure combustible - Coffret',
  'conf-energie.coupure_ext_rieure_combustible||Verre dormant': 'Coupure combustible - Verre dormant',
  'conf-energie.coupure_ext_rieure_combustible||Signalétique "Coupure combustible extérieure"': 'Coupure combustible - Signalétique',
  'conf-energie.coupure_ext_rieure_lectrique||Présence à chaque accès': 'Coupure électrique - Présence',
  'conf-energie.coupure_ext_rieure_lectrique||Coffret': 'Coupure électrique - Coffret',
  'conf-energie.coupure_ext_rieure_lectrique||Verre dormant': 'Coupure électrique - Verre dormant',
  'conf-energie.coupure_ext_rieure_lectrique||Signalétique "Coupure électrique extérieure"': 'Coupure électrique - Signalétique',
  'conf-energie.coupure_ext_rieure_lectrique||Séparation Force/Lumière/Relevage': 'Coupure électrique - Séparation F/L/R',
  'conf-energie.coupure_ext_rieure_lectrique||Signalétique Force/Lumière/Relevage': 'Coupure électrique - Signalétique F/L/R',
  'conf-energie.armoire_lectrique||Schéma électrique': 'Armoire - Schéma électrique',
  'conf-energie.armoire_lectrique||Câblage': 'Armoire - Câblage',
  'conf-energie.armoire_lectrique||Protection': 'Armoire - Protection',
  'conf-energie.armoire_lectrique||Espace libre suffisant (≥ 30 %)': 'Armoire - Espace libre',
  'conf-energie.armoire_lectrique||Eclairage': 'Armoire - Eclairage',
  'conf-energie.armoire_lectrique||Prise 220V protégée 30 mA': 'Armoire - Prise',
  'conf-energie.baes||Présence': 'BAES - Presence',
  'conf-energie.baes||Visible partout': 'BAES - Visibilité',
  'conf-energie.baes||Signalétique': 'BAES - Signalétique',
  'conf-energie.baes||Veilleuse': 'BAES - Veilleuse',
  'conf-chauffage.conduits_de_fum_es||Type': 'Conduit de fumées - Type',
  'conf-chauffage.conduits_de_fum_es||Section': 'Conduit de fumées - Section',
  'conf-chauffage.conduits_de_fum_es||Thermomètre': 'Conduit de fumées - Thermomètre',
  'conf-chauffage.soupapes||Canalisation d\'évacuation': 'Soupapes - Canalisation d\'évacuation',
  'conf-chauffage.soupapes||Pression de tarage': 'Soupapes - Pression de tarage',
};

function categoriePour(cle, sectionCode) {
  const mappee = CATEGORIE_SECTION_MAP[`${sectionCode}||${cle}`];
  if (mappee) return mappee;
  if (sectionCode?.startsWith('conf-chauffage.')) return 'Chauffage - ' + cle;
  if (sectionCode?.startsWith('conf-ecs.')) return 'ECS - ' + cle;
  if (sectionCode?.startsWith('conf-adouc.')) return 'Adoucisseur - ' + cle;
  return cle;
}

function avisChipColor(opt) {
  if (opt === 'S') return { bg: COLORS.greenBg, border: COLORS.green, text: COLORS.green };
  if (opt === 'N.S') return { bg: COLORS.redBg, border: COLORS.red, text: COLORS.red };
  return { bg: COLORS.line, border: COLORS.inkFaint, text: COLORS.inkSoft };
}

function libelleApplicationAvis(cle, avis) {
  if (avis === 'S') {
    const presence = /présence|present|présent|existe|disponible|signalétique|signalisation|coupure|extincteur|détection|detection|alarme|baes|prise|éclairage|eclairage|robinet|soupape|thermomètre|thermometre/i.test(String(cle || ''));
    return presence ? 'Présent' : 'Correct';
  }
  if (avis === 'S.O') return 'Sans objet';
  if (avis === 'N.R') return 'Non relevé';
  if (avis === 'N.V') return 'Non visible';
  return null;
}

// Certains critères de la trame Excel sont tronqués (« Absen ») : on corrige
// l'affichage seulement, la valeur stockée (origine des réserves) ne change pas.
const CRITERES_TRONQUES = {
  Absen: 'Absent', Insuffisan: 'Insuffisant', 'Dégrad': 'Dégradé', 'Non adapt': 'Non adapté', Obsol: 'Obsolète',
  Nettoy: 'Nettoyage', 'Déplac': 'Déplacement', Modifi: 'Modification', Identifi: 'Identification', Encombr: 'Encombrement',
  Elev: 'Élevé', 'Dénud': 'Dénudé', Condamn: 'Condamné', 'Brûl': 'Brûlé', 'Légio': 'Légionelle', 'Repére': 'Repérage',
};
function libelleCritere(critere) {
  if (!critere) return 'Non conforme';
  return CRITERES_TRONQUES[critere] || critere;
}

// Règle AGENTS n°5 : un avis satisfaisant propose un commentaire positif en un
// geste. Suggestions courtes et génériques, la première suit le contrôle.
const SUGGESTIONS_POSITIVES = ['Conforme', 'Bon état', 'RAS', 'Conforme à la réglementation'];
function suggestionsCommentaire(cle, avis) {
  if (avis !== 'S') return [];
  const propre = libelleApplicationAvis(cle, 'S');
  return [...new Set([propre, ...SUGGESTIONS_POSITIVES].filter(Boolean))];
}

function palettePanel(avis) {
  if (avis === 'S') return { bg: COLORS.greenBg, border: COLORS.green, text: COLORS.green };
  return { bg: COLORS.bg, border: COLORS.line, text: COLORS.inkSoft };
}

async function chargerBiblioReserve() {
  if (biblioReserveCache) return biblioReserveCache;
  if (!biblioReservePromise) {
    biblioReservePromise = listerBibliothequeReserves()
      .then((rows) => { biblioReserveCache = rows || []; return biblioReserveCache; })
      .finally(() => { biblioReservePromise = null; });
  }
  return biblioReservePromise;
}

async function chargerRemarquesMap(visiteId) {
  const cached = remarquesCache.get(visiteId);
  if (cached?.data) return cached.data;
  if (cached?.promise) return cached.promise;
  const promise = listerRemarquesVisite(visiteId).then((rows) => {
    const map = new Map();
    (rows || []).forEach((r) => { if (r.controle_key) map.set(r.controle_key, r); });
    remarquesCache.set(visiteId, { data: map, promise: null });
    return map;
  }).catch((e) => { remarquesCache.delete(visiteId); throw e; });
  remarquesCache.set(visiteId, { data: null, promise });
  return promise;
}

function patchRemarqueCache(visiteId, controleKey, remarque) {
  const entry = remarquesCache.get(visiteId);
  if (!entry?.data) return;
  if (remarque) entry.data.set(controleKey, remarque);
  else entry.data.delete(controleKey);
}

// Réserve déjà rédigée pour ce même contrôle lors d'autres visites (même site
// en priorité, sinon la plus fréquente) : proposée en un appui.
async function reserveHabituelle(remarque) {
  if (!remarque?.controle_key || !remarque?.visite_id) return null;
  const db = await getDb();
  return db.getFirstAsync(
    `SELECT r.prestation, r.poste, r.estimatif, r.delai, COUNT(*) n,
            MAX(CASE WHEN v.site_id=(SELECT site_id FROM visites WHERE id=?) THEN 1 ELSE 0 END) meme_site
       FROM remarques r JOIN visites v ON v.id=r.visite_id
      WHERE r.controle_key=? AND r.visite_id<>? AND TRIM(COALESCE(r.prestation,''))<>''
      GROUP BY r.prestation ORDER BY meme_site DESC, n DESC LIMIT 1`,
    [remarque.visite_id, remarque.controle_key, remarque.visite_id]
  );
}

function EditionReserve({ remarque, onPatch }) {
  const [suggestion, setSuggestion] = useState(null);
  useEffect(() => {
    let alive = true;
    reserveHabituelle(remarque).then((r) => { if (alive) setSuggestion(r || null); }).catch(() => {});
    return () => { alive = false; };
  }, [remarque?.id]);
  const [prestation, setPrestation, flushPrestation] = useDurableAutosave(remarque?.prestation || '', async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { prestation: v });
    onPatch({ prestation: v });
  });
  const [poste, setPoste, flushPoste] = useDurableAutosave(remarque?.poste || '', async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { poste: v });
    onPatch({ poste: v });
  });
  const [prix, setPrix, flushPrix] = useDurableAutosave(remarque?.estimatif == null ? '' : String(remarque.estimatif), async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { estimatif: v });
    onPatch({ estimatif: v === '' ? null : Number(String(v).replace(',', '.')) });
  });
  const [delai, setDelai, flushDelai] = useDurableAutosave(remarque?.delai == null ? '' : String(remarque.delai), async (v) => {
    if (!remarque?.id) return;
    await modifierRemarqueVisite(remarque.id, { delai: v });
    onPatch({ delai: v === '' ? null : Number(String(v).replace(',', '.')) });
  });

  if (!remarque?.id) return null;
  return <View style={[styles.prestationResult, { gap: 8 }]}>
    <Text style={styles.criterePanelLabel}>Réserve de cette visite — modifiable</Text>
    {remarque.perimetre ? <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, borderWidth: 1, borderColor: COLORS.orange, backgroundColor: COLORS.orangeLight }}>
      <Text style={{ color: COLORS.orangeDark, fontFamily: FONTS.bodyBold, fontSize: 11 }}>Périmètre {remarque.perimetre} · automatique</Text>
    </View> : null}
    {suggestion && String(suggestion.prestation).trim() !== String(prestation || '').trim() ? <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.85}
      onPress={() => {
        const patch = { prestation: suggestion.prestation || '', poste: suggestion.poste || '', estimatif: suggestion.estimatif, delai: suggestion.delai };
        setPrestation(patch.prestation); setPoste(patch.poste);
        setPrix(patch.estimatif == null ? '' : String(patch.estimatif)); setDelai(patch.delai == null ? '' : String(patch.delai));
        modifierRemarqueVisite(remarque.id, patch).then(() => { onPatch(patch); feedback('Réserve habituelle reprise'); }).catch(() => {});
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 14, backgroundColor: '#FFF8F3', borderWidth: 1, borderColor: 'rgba(242,100,38,0.35)' }}
    >
      <CvcIcon name="refresh" size={18} color={COLORS.orangeDark} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 11, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark }}>{Number(suggestion.meme_site) ? 'Déjà relevée sur ce site' : `Utilisée ${suggestion.n} fois`} · toucher pour reprendre</Text>
        <Text numberOfLines={2} style={{ marginTop: 2, fontSize: 12.5, fontFamily: FONTS.bodySemi, color: COLORS.ink }}>{suggestion.prestation}</Text>
      </View>
    </TouchableOpacity> : null}
    <Text style={styles.reserveFieldLabel}>Prestation</Text>
    <TextInput style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]} multiline value={prestation} onChangeText={setPrestation} onBlur={() => flushPrestation().catch(() => {})} placeholder="Prestation / réserve" />
    <Text style={styles.reserveFieldLabel}>Poste</Text>
    <TextInput style={styles.input} value={poste} onChangeText={setPoste} onBlur={() => flushPoste().catch(() => {})} placeholder="Poste" />
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Text style={styles.reserveFieldLabel}>Prix HT (€)</Text><TextInput style={styles.input} value={prix} onChangeText={setPrix} onBlur={() => flushPrix().catch(() => {})} placeholder="—" keyboardType="numeric" /></View>
      <View style={{ flex: 1 }}><Text style={styles.reserveFieldLabel}>Délai (mois)</Text><TextInput style={styles.input} value={delai} onChangeText={setDelai} onBlur={() => flushDelai().catch(() => {})} placeholder="—" keyboardType="numeric" /></View>
    </View>
    {/* Criticité de la réserve, réglable comme en VMC / Pré-allumage ; la
        valeur modifiée est conservée même si la prescription change. */}
    <ReserveSeveritySlider
      value={remarque.criticite ?? remarque.criticite_defaut ?? 2}
      defaultValue={remarque.criticite_defaut ?? 2}
      onChange={(v) => {
        modifierCriticiteRemarque(remarque.id, v)
          .then(() => onPatch({ criticite: v, criticite_modifiee: Number(v) === Number(remarque.criticite_defaut ?? 2) ? 0 : 1 }))
          .catch((e) => console.warn('Criticité non enregistrée', e));
      }}
    />
  </View>;
}

export const PersistentControleGenerique = React.memo(function PersistentControleGenerique({ visiteId, sectionCode, field, etatInitial, onSaved, onEtatChange, trameId = 'icpe_v1', displayLabel }) {
  const libelle = displayLabel || field.cle;
  const controleKey = `${sectionCode}||${field.cle}`;
  const categorieKey = categoriePour(field.cle, sectionCode);
  const perimetreAutomatique = perimetreControleTrame(trameId, sectionCode, field.cle);
  const baseOptions = useMemo(() => (PRESCRIPTIONS_COMPLETES[categorieKey] || PRESCRIPTIONS_COMPLETES[field.cle] || [])
    .map(option => ({ ...option, prestation: actionPourPreset(option, field.cle) })), [categorieKey, field.cle]);
  const [options, setOptions] = useState(baseOptions);
  const [avis, setAvis] = useState(etatInitial?.avis || null);
  const avisRef = useRef(etatInitial?.avis || null);
  const avisGenRef = useRef(0);
  const avisWriteQueueRef = useRef(Promise.resolve());
  const [commentaire, setCommentaireState] = useState(etatInitial?.commentaire || '');
  const commentaireRef = useRef(etatInitial?.commentaire || '');
  const commentaireEditRef = useRef(0);
  const setCommentaire = useCallback((texte) => {
    commentaireRef.current = texte;
    setCommentaireState(texte);
  }, []);
  const [remarque, setRemarque] = useState(null);
  const [critereChoisi, setCritereChoisi] = useState(null);
  const [modeLibre, setModeLibre] = useState(false);
  const [fiche, setFiche] = useState(false);
  const [autresAvis, setAutresAvis] = useState(false);
  const { width: largeurFenetre } = useWindowDimensions();
  const cinqAvis = largeurFenetre >= LARGEUR_CINQ_AVIS;

  useEffect(() => {
    avisRef.current = etatInitial?.avis || null;
    setAvis(avisRef.current);
    setCommentaire(etatInitial?.commentaire || '');
  }, [etatInitial?.avis, etatInitial?.commentaire]);

  useEffect(() => {
    let alive = true;
    const editionAuChargement = commentaireEditRef.current;
    const choixAuChargement = avisGenRef.current;
    Promise.all([chargerRemarquesMap(visiteId), chargerBiblioReserve()]).then(([map, biblio]) => {
      if (!alive) return;
      const perso = (biblio || []).filter((item) => item.nom === categorieKey || item.nom?.startsWith(categorieKey + ' — ')).map((item) => ({
        critere: item.nom?.startsWith(categorieKey + ' — ') ? item.nom.slice(categorieKey.length + 3) : null,
        poste: item.poste,
        prestation: item.description,
        delai: item.delai,
        estimatif: item.prix,
      }));
      const signatures = new Set(baseOptions.map((o) => `${o.critere || ''}||${o.prestation || ''}`));
      const merged = [...baseOptions, ...perso.filter((o) => !signatures.has(`${o.critere || ''}||${o.prestation || ''}`))];
      setOptions(merged);
      const r = map.get(controleKey) || null;
      setRemarque(r);
      if (r) {
        if (avisRef.current === 'N.S' && editionAuChargement === commentaireEditRef.current && choixAuChargement === avisGenRef.current) {
          setCommentaire(r.prestation || etatInitial?.commentaire || '');
        }
        const idx = merged.findIndex((o) => {
          const origine = categorieKey + (o.critere ? ' — ' + o.critere : '');
          return r.origine === origine || (!!o.prestation && o.prestation === r.prestation);
        });
        setCritereChoisi(idx >= 0 ? idx : null);
        setModeLibre(idx < 0);
      } else {
        setCritereChoisi(null);
        setModeLibre(false);
        if (etatInitial?.avis === 'N.S' && avisRef.current === 'N.S' && editionAuChargement === commentaireEditRef.current && choixAuChargement === avisGenRef.current) {
          setCommentaire(etatInitial?.commentaire || '');
        }
      }
    }).catch(console.warn);
    return () => { alive = false; };
  }, [visiteId, controleKey, categorieKey, baseOptions]);

  const notifierEtat = useCallback((patch) => {
    onEtatChange?.(patch);
    onSaved?.();
  }, [onEtatChange, onSaved]);

  const choisirCritere = useCallback(async (opt, idx) => {
    setCritereChoisi(idx); setModeLibre(false); setCommentaire(opt.prestation || '');
    onEtatChange?.({ avis: 'N.S', commentaire: opt.prestation || '' });
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: 'N.S', commentaire: opt.prestation || '' });
    const origine = categorieKey + (opt.critere ? ' — ' + opt.critere : '');
    const prescription = perimetreAutomatique ? { ...opt, perimetre: perimetreAutomatique } : opt;
    const id = await upsertRemarquePrescription(visiteId, controleKey, prescription, origine);
    const next = { ...(remarque || {}), id, visite_id: visiteId, controle_key: controleKey, poste: opt.poste || 'Observation', prestation: opt.prestation || '', delai: opt.delai ?? null, estimatif: opt.estimatif ?? null, origine, perimetre: perimetreAutomatique || remarque?.perimetre || null };
    setRemarque(next); patchRemarqueCache(visiteId, controleKey, next); onSaved?.();
    feedback('Réserve créée');
  }, [visiteId, sectionCode, field.cle, categorieKey, controleKey, remarque, onEtatChange, onSaved, perimetreAutomatique]);

  const sauverLibre = useCallback(async (texte) => {
    const v = String(texte || '');
    setCommentaire(v);
    onEtatChange?.({ avis: 'N.S', commentaire: v });
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: 'N.S', commentaire: v });
    if (v.trim()) {
      const opt = { poste: remarque?.poste || 'Observation', prestation: v, delai: remarque?.delai ?? null, estimatif: remarque?.estimatif ?? null, ...(perimetreAutomatique ? { perimetre: perimetreAutomatique } : {}) };
      const id = await upsertRemarquePrescription(visiteId, controleKey, opt, field.cle);
      const next = { ...(remarque || {}), ...opt, id, visite_id: visiteId, controle_key: controleKey, origine: field.cle };
      setRemarque(next); patchRemarqueCache(visiteId, controleKey, next);
    } else {
      await supprimerRemarqueControle(visiteId, controleKey);
      patchRemarqueCache(visiteId, controleKey, null); setRemarque(null);
    }
    onSaved?.();
  }, [visiteId, sectionCode, field.cle, controleKey, remarque, onEtatChange, onSaved, perimetreAutomatique]);

  const sauverCommentaireSimple = useCallback(async (texte) => {
    const v = String(texte || '');
    setCommentaire(v);
    const avisCourant = avisRef.current;
    await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: avisCourant, commentaire: v });
    notifierEtat({ avis: avisCourant, commentaire: v });
  }, [visiteId, sectionCode, field.cle, notifierEtat]);

  const [libre, setLibre, flushLibre, , adopterLibre] = useDurableAutosave(commentaire, sauverLibre, 450);
  const [commentaireSimple, setCommentaireSimple, flushCommentaireSimple, , adopterCommentaireSimple] = useDurableAutosave(commentaire, sauverCommentaireSimple, 450);
  useEffect(() => {
    if (avis === 'N.S' && critereChoisi === null) {
      setLibre(commentaire || remarque?.prestation || '');
    }
  }, [avis, critereChoisi, commentaire, remarque?.prestation, setLibre]);
  useEffect(() => { if (avis && avis !== 'N.S') setCommentaireSimple(commentaire || ''); }, [avis, commentaire, setCommentaireSimple]);

  const choisirAvis = useCallback((val) => { hapticTick();
    const enregistrer = async ({ retry, force }) => {
      // Une saisie N.S en attente doit finir avant le nouvel avis : elle ne
      // doit ni disparaître, ni rétablir N.S après un appui sur S.
      await Promise.all([flushLibre(), flushCommentaireSimple()]);
      const editionAvantLecture = commentaireEditRef.current;
      const actuel = force ? await (await getDb()).getFirstAsync(
        'SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?',
        [visiteId, sectionCode, field.cle]) : null;
      const saisiePendantLecture = editionAvantLecture !== commentaireEditRef.current;
      const avisPrecedent = actuel ? actuel.avis : avisRef.current;
      const commentairePrecedent = String(actuel && !saisiePendantLecture ? (actuel.commentaire ?? '') : (commentaireRef.current ?? ''));
      let texte = val === 'S'
        ? (saisiePendantLecture ? commentairePrecedent : commentairePourAvisS({ field, sectionCode, avis: avisPrecedent, commentaire: commentairePrecedent }))
        : (val === 'N.S' || avisPrecedent !== 'N.S' ? commentairePrecedent : '');
      if (val !== 'S' && avisPrecedent === 'S' && estCommentaireAutomatiqueControle(field, sectionCode, texte, 'S')) texte = '';
      // Un S historique vide peut être complété par un nouvel appui explicite.
      if (!retry && !force && val === avisPrecedent && texte === commentairePrecedent) return;

      let edition = commentaireEditRef.current;
      for (;;) {
        await upsertControlePartiel(visiteId, sectionCode, field.cle, { avis: val, commentaire: texte });
        if (val !== 'N.S') {
          await supprimerRemarqueControle(visiteId, controleKey);
          patchRemarqueCache(visiteId, controleKey, null);
          setRemarque(null);
        }
        if (edition === commentaireEditRef.current) break;
        // A new keystroke during SQLite's write remains authoritative, even
        // when the technician clears the comment back to its original value.
        await Promise.all([flushLibre(), flushCommentaireSimple()]);
        edition = commentaireEditRef.current;
        texte = String(commentaireRef.current ?? '');
      }
      avisRef.current = val;
      setAvis(val);
      setCritereChoisi(null);
      setModeLibre(false);
      setCommentaire(texte);
      adopterLibre(texte);
      adopterCommentaireSimple(texte);
      notifierEtat({ avis: val, commentaire: texte });
    };
    return executerChoixControle({ visiteId, sectionCode, cle: field.cle, queue: avisWriteQueueRef, action: enregistrer });
  }, [field, sectionCode, visiteId, controleKey, flushLibre, flushCommentaireSimple, adopterLibre, adopterCommentaireSimple, notifierEtat, setCommentaire]);

  const patchReserve = useCallback((patch) => {
    setRemarque((r) => {
      if (!r) return r;
      const next = { ...r, ...patch };
      patchRemarqueCache(visiteId, controleKey, next);
      return next;
    });
  }, [visiteId, controleKey]);

  const libelleEtat = libelleApplicationAvis(field.cle, avis);
  const palette = palettePanel(avis);

  const ouvrirFiche = useCallback(() => { setAutresAvis(false); setFiche(true); }, []);
  const fermerFiche = useCallback(() => {
    flushLibre().catch(() => {});
    flushCommentaireSimple().catch(() => {});
    setFiche(false);
  }, [flushLibre, flushCommentaireSimple]);
  // N.S ouvre directement la fiche : une non-conformité demande une cause.
  const choisirAvisRapide = useCallback((val) => {
    setAutresAvis(false);
    // A failed SQLite write is said plainly and the chip shows what SQLite
    // really holds, so it never shows an unsaved choice and a new tap retries.
    // Only the latest tap does this: a newer choice decides what is shown.
    const gen = ++avisGenRef.current;
    const signalerEchec = (error) => {
      console.warn('Avis non enregistré', error);
      if (gen !== avisGenRef.current) return;
      if (val === 'N.S') setFiche(false);
      feedback('Avis non enregistré, choisis-le à nouveau', { tone: 'error' });
      getDb()
        .then((db) => db.getFirstAsync('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?', [visiteId, sectionCode, field.cle]))
        .then((enregistre) => {
          if (gen !== avisGenRef.current) return;
          avisRef.current = enregistre?.avis || null;
          setAvis(enregistre?.avis || null);
          setCommentaire(enregistre?.commentaire || '');
        })
        .catch((e) => console.warn('Lecture de l’avis enregistré impossible', e));
    };
    if (val === 'N.S') { setFiche(true); }
    return Promise.resolve(choisirAvis(val)).catch(signalerEchec);
  }, [choisirAvis, visiteId, sectionCode, field.cle]);

  const causeAffichee = avis === 'N.S'
    ? (critereChoisi !== null && options[critereChoisi] ? libelleCritere(options[critereChoisi].critere) : (String(commentaire || '').trim() ? 'Autre' : 'Cause à préciser'))
    : null;
  const aCommentaire = !!String(commentaire || '').trim();
  const avisSecondaire = AVIS_SECONDAIRES.includes(avis) ? avis : null;

  const boutonAvis = (opt, extraStyle, onPress) => {
    const c = avisChipColor(opt); const selected = avis === opt;
    return <TouchableOpacity key={opt} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${field.cle} : ${opt}`}
      style={[styles.avisChip, { flex: 0, minHeight: 36, paddingVertical: 0, paddingHorizontal: 0, borderRadius: 10 }, extraStyle, selected && { backgroundColor: c.bg, borderColor: c.border }]}
      onPress={onPress || (() => choisirAvisRapide(opt))}>
      <Text style={[styles.avisChipText, { fontSize: 12.5 }, selected && { color: c.text }]}>{opt}</Text>
    </TouchableOpacity>;
  };

  const suggestions = suggestionsCommentaire(field.cle, avis);
  const appliquerSuggestion = (texte) => {
    hapticTick();
    commentaireEditRef.current += 1;
    const v = String(commentaireSimple || '').trim() === texte ? '' : texte;
    setCommentaire(v); setCommentaireSimple(v); onEtatChange?.({ avis, commentaire: v });
    flushCommentaireSimple().catch(() => {});
  };
  // Commentaire affiché sous la ligne : tous les avis ; pour un N.S, seulement
  // la précision libre (une cause choisie porte déjà le texte de la réserve).
  const commentaireLigne = aCommentaire && avis && (avis !== 'N.S' || critereChoisi === null) ? String(commentaire).trim() : '';
  const noteActive = !!commentaireLigne;

  return <View style={styles.controlRow}>
    {/* Ligne compacte (~42 px) : intitulé + note + S / N.S / … ; le détail s'édite dans la fiche. */}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42 }}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${field.cle}, ouvrir le détail${noteActive ? ', commentaire présent' : ''}`} onPress={ouvrirFiche} onLongPress={() => ouvrirAideReglementaire({ trameId, visiteId, sectionCode, cle: field.cle })} delayLongPress={APPUI_LONG_MS} activeOpacity={0.6} style={{ flex: 1, minWidth: 0, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={[styles.controlLabel, { flexShrink: 1, fontSize: 14, lineHeight: 18 }, avis === 'S' && { color: COLORS.inkSoft }]}>{libelle}</Text>
        <CvcIcon name="note" size={14} color={noteActive ? COLORS.orange : COLORS.inkFaint} strokeWidth={2.1} />
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', gap: 4, flexShrink: 0 }}>
        {boutonAvis('S', { width: 40 })}
        {boutonAvis('N.S', { width: 46 })}
        {cinqAvis ? AVIS_SECONDAIRES.map((opt) => boutonAvis(opt, { width: 46 })) : <TouchableOpacity accessibilityRole="button" accessibilityLabel={avisSecondaire ? `${field.cle} : ${avisSecondaire}, autres avis` : 'Autres avis : N.R, S.O, N.V'}
          onPress={() => setAutresAvis((v) => !v)}
          style={[styles.avisChip, { flex: 0, minHeight: 34, width: avisSecondaire ? 46 : 36, paddingVertical: 0, paddingHorizontal: 0, borderRadius: 10 }, avisSecondaire && { backgroundColor: COLORS.line, borderColor: COLORS.inkFaint }]}>
          {avisSecondaire ? <Text style={[styles.avisChipText, { fontSize: 12.5, color: COLORS.inkSoft }]}>{avisSecondaire}</Text>
            : <CvcIcon name="more" size={16} color={COLORS.inkSoft} strokeWidth={2.2} />}
        </TouchableOpacity>}
      </View>
    </View>
    {autresAvis && !cinqAvis ? <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 4, marginBottom: 4 }}>
      {AVIS_SECONDAIRES.map((opt) => boutonAvis(opt, { width: 50 }))}
    </View> : null}
    <ControlPhotoAction visiteId={visiteId} entiteKey={controleKey} label={field.cle} avis={avis} />
    {avis === 'N.S' ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Non-conformité : ${causeAffichee}, modifier`} onPress={ouvrirFiche} activeOpacity={0.75}
      style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, minHeight: 28, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: COLORS.red, backgroundColor: COLORS.redBg }}>
      <Text numberOfLines={1} style={{ maxWidth: 220, fontSize: 12, fontFamily: FONTS.bodyBold, color: COLORS.red }}>{causeAffichee}</Text>
      <CvcIcon name="chevron-right" size={13} color={COLORS.red} strokeWidth={2.4} />
    </TouchableOpacity> : null}
    {commentaireLigne ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Commentaire : ${commentaireLigne}, modifier`} onPress={ouvrirFiche} activeOpacity={0.7} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginBottom: 6, paddingRight: 8 }}>
      <View style={{ marginTop: 2 }}><CvcIcon name="note" size={12} color={COLORS.orangeDark} strokeWidth={2.2} /></View>
      <Text numberOfLines={2} style={{ flex: 1, fontSize: 12, lineHeight: 16, color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium }}>{commentaireLigne}</Text>
    </TouchableOpacity> : null}

    <Modal visible={fiche} transparent animationType="slide" onRequestClose={fermerFiche}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { maxHeight: '92%', width: '100%' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
            <Text style={{ flex: 1, fontSize: 16, lineHeight: 21, fontFamily: FONTS.bold, color: COLORS.ink }}>{field.cle}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={fermerFiche} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg }}>
              <CvcIcon name="close" size={18} color={COLORS.ink} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
          <View style={styles.avisGroup}>
            {AVIS_OPTIONS.map((opt) => {
              const c = avisChipColor(opt); const selected = avis === opt;
              return <TouchableOpacity key={opt} style={[styles.avisChip, selected && { backgroundColor: c.bg, borderColor: c.border }]} onPress={() => choisirAvisRapide(opt)}>
                <Text style={[styles.avisChipText, selected && { color: c.text }]}>{opt}</Text>
              </TouchableOpacity>;
            })}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ marginTop: 4 }}>
            <ControlPhotoAction visiteId={visiteId} entiteKey={controleKey} label={field.cle} avis={avis} />

    {avis && avis !== 'N.S' && <View style={[styles.criterePanel, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {libelleEtat ? <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: palette.text, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 8 }}>
        <Text style={{ color: palette.text, fontSize: 11, fontFamily: FONTS.bold }}>{libelleEtat}</Text>
      </View> : null}
      {suggestions.length ? <View style={[styles.critereChips, { marginBottom: 8 }]}>
        {suggestions.map((texte) => {
          const pris = String(commentaireSimple || '').trim() === texte;
          return <TouchableOpacity key={texte} accessibilityRole="button" accessibilityState={{ selected: pris }} onPress={() => appliquerSuggestion(texte)}
            style={[styles.critereChip, { borderColor: COLORS.green, backgroundColor: pris ? COLORS.green : '#FFFFFF' }]}>
            <Text style={[styles.critereChipText, { color: pris ? COLORS.white : COLORS.green }]}>{texte}</Text>
          </TouchableOpacity>;
        })}
      </View> : null}
      <Text style={[styles.criterePanelLabel, { color: palette.text }]}>Commentaire facultatif</Text>
      <TextInput
        style={[styles.input, { minHeight: 60, textAlignVertical: 'top', backgroundColor: '#fff' }]}
        multiline
        value={commentaireSimple}
        onChangeText={(v) => { commentaireEditRef.current += 1; setCommentaire(v); setCommentaireSimple(v); onEtatChange?.({ avis, commentaire: v }); }}
        onBlur={() => flushCommentaireSimple().catch(() => {})}
        placeholder="Ajouter un commentaire, même si le contrôle est satisfaisant…"
      />
    </View>}

    {avis === 'N.S' && <View style={styles.criterePanel}>
      {options.length > 0 && <>
        <Text style={styles.criterePanelLabel}>Cause</Text>
        <View style={styles.critereChips}>
          {options.map((opt, idx) => <TouchableOpacity key={`${categorieKey}-${idx}`} style={[styles.critereChip, critereChoisi === idx && styles.critereChipPicked]} onPress={() => choisirCritere(opt, idx)}>
            <Text style={[styles.critereChipText, critereChoisi === idx && styles.critereChipTextPicked]}>{libelleCritere(opt.critere)}</Text>
          </TouchableOpacity>)}
          <TouchableOpacity style={[styles.critereChip, styles.critereChipCustom, modeLibre && styles.critereChipPicked]} onPress={() => { setModeLibre(true); setCritereChoisi(null); }}>
            <Text style={[styles.critereChipText, modeLibre && styles.critereChipTextPicked]}>Autre</Text>
          </TouchableOpacity>
        </View>
      </>}
      {critereChoisi !== null && remarque ? <EditionReserve remarque={remarque} onPatch={patchReserve} /> : null}
      {(critereChoisi === null || modeLibre || options.length === 0) && <Text style={[styles.criterePanelLabel, { marginTop: 8 }]}>Précision libre</Text>}
      {(critereChoisi === null || modeLibre || options.length === 0) && <TextInput style={[styles.input, { height: 60 }]} placeholder="Précision libre sur la non-conformité…" multiline value={libre} onChangeText={(v) => { commentaireEditRef.current += 1; setCommentaire(v); setLibre(v); onEtatChange?.({ avis: 'N.S', commentaire: v }); }} onBlur={() => flushLibre().catch(() => {})} />}

    </View>}
          </ScrollView>
          <TouchableOpacity accessibilityRole="button" onPress={fermerFiche} activeOpacity={0.85} style={[styles.btnPrimary, { flex: 0, marginTop: 10 }]}>
            <Text style={styles.btnPrimaryText}>Terminé</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
});
