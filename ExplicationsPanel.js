/**
 * Réglages > Explications : rubriques, recherche instantanée et lecteur plein écran.
 *
 * Catalogue : explications/catalogue.js (une rubrique par fichier).
 * Deux moteurs de scène : « reseau » (ExplicationsScene.js, réseau de chauffage
 * historique) et « libre » (ExplicationsSceneLibre.js, scènes composées).
 * Deux niveaux de texte (Technicien / Client) et un mode présentation client.
 */
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Modal, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS } from './styles.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { ButtonGlow } from './ButtonGlow.js';
import { NIVEAUX, etatScene, lecteurInitial, lecteurReducer, texteEtape } from './explications.js';
import { dureeEtape, dureeFicheNiveau, etatLibre, rechercher } from './explications/moteur.js';
import { indexRecherche, nombreFiches, rubriques, trouverFicheCatalogue } from './explications/catalogue.js';
import { fichesPourPiece, piece3dPour } from './explications/liens3d.js';
import { formatDuree } from './explications.js';
import { ExplicationsScene, ExplicationsVignette } from './ExplicationsScene.js';
import { ExplicationsSceneLibre, ExplicationsVignetteLibre } from './ExplicationsSceneLibre.js';

const VERRE = 'rgba(255,255,255,0.82)';
const BORD = 'rgba(22,21,15,0.1)';

function dureeDe(fiche, etape, niveau) {
  return fiche.moteur === 'reseau' ? etape.duree : dureeEtape(etape, niveau);
}

function SelecteurNiveau({ niveau, onChange, compact = false }) {
  return <View style={{ flexDirection: 'row', backgroundColor: 'rgba(22,21,15,0.06)', borderRadius: 16, padding: 3 }} accessibilityRole="radiogroup">
    {Object.entries(NIVEAUX).map(([id, label]) => {
      const actif = niveau === id;
      return <TouchableOpacity key={id} accessibilityRole="radio" accessibilityState={{ checked: actif }} onPress={() => onChange(id)}
        style={{ paddingVertical: compact ? 7 : 9, paddingHorizontal: compact ? 12 : 16, borderRadius: 13, backgroundColor: actif ? COLORS.white : 'transparent' }}>
        <Text style={{ fontSize: 13, fontFamily: actif ? FONTS.bodyBold : FONTS.bodySemi, color: actif ? COLORS.orangeDark : COLORS.inkSoft }}>{label}</Text>
      </TouchableOpacity>;
    })}
  </View>;
}

function IconePause({ size = 26, color = COLORS.white }) {
  return <Svg width={size} height={size} viewBox="0 0 28 28"><Rect x={7} y={6} width={5} height={16} rx={1.6} fill={color} /><Rect x={16} y={6} width={5} height={16} rx={1.6} fill={color} /></Svg>;
}
function IconeLecture({ size = 26, color = COLORS.white }) {
  return <Svg width={size} height={size} viewBox="0 0 28 28"><Path d="M9 6.5 L21.5 14 L9 21.5 Z" fill={color} stroke={color} strokeWidth={1.6} strokeLinejoin="round" /></Svg>;
}

function Vignette({ fiche }) {
  const etat = useMemo(() => (fiche.moteur === 'reseau' ? etatScene(fiche, fiche.vignette ?? 0) : etatLibre(fiche, fiche.etapes.length - 1)), [fiche]);
  return fiche.moteur === 'reseau' ? <ExplicationsVignette scene={etat} /> : <ExplicationsVignetteLibre etat={etat} />;
}

/* ------------------------------------------------------------------ */
/* Accueil : recherche + rubriques                                      */
/* ------------------------------------------------------------------ */

function CarteRubrique({ r, onPress, largeur }) {
  return <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={`${r.titre}, ${r.fiches.length} fiches`}
    style={{ width: largeur, backgroundColor: VERRE, borderRadius: 18, borderWidth: 1, borderColor: BORD, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(242,100,38,0.12)', borderWidth: 1, borderColor: 'rgba(242,100,38,0.3)', alignItems: 'center', justifyContent: 'center' }}>
      <CvcIcon name={r.icone} size={28} color={COLORS.orangeDark} strokeWidth={2} />
    </View>
    <View style={{ flex: 1 }}>
      <Text numberOfLines={2} style={{ fontSize: 15, fontFamily: FONTS.bold, color: COLORS.ink }}>{r.titre}</Text>
      <Text style={{ fontSize: 12.5, fontFamily: FONTS.bodySemi, color: COLORS.inkSoft, marginTop: 3 }}>{r.fiches.length} fiches</Text>
    </View>
    <CvcIcon name="chevron-right" size={20} color={COLORS.inkFaint} strokeWidth={2.2} />
  </TouchableOpacity>;
}

function LigneFiche({ fiche, rubrique, niveau, onLire, onPresenter, avecVignette }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FDFCFA', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(22,21,15,0.08)', padding: 10, marginBottom: 10 }}>
    <Pressable onPress={onLire} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityRole="button" accessibilityLabel={`Lire ${fiche.titre}`}>
      {avecVignette ? <View style={{ width: 150, borderRadius: 10, overflow: 'hidden' }}><Vignette fiche={fiche} /></View>
        : <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(242,100,38,0.1)', alignItems: 'center', justifyContent: 'center' }}><CvcIcon name={rubrique?.icone || 'document'} size={22} color={COLORS.orangeDark} strokeWidth={2} /></View>}
      <View style={{ flex: 1 }}>
        {rubrique && !avecVignette ? <Text style={{ fontSize: 11, fontFamily: FONTS.bodyBold, color: COLORS.inkFaint, textTransform: 'uppercase', letterSpacing: 0.4 }}>{rubrique.titre}</Text> : null}
        <Text style={{ fontSize: 15, fontFamily: FONTS.bold, color: COLORS.ink }}>{fiche.titre}</Text>
        <Text numberOfLines={2} style={{ fontSize: 12.5, lineHeight: 17, fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft, marginTop: 2 }}>{fiche.resume}</Text>
        <Text style={{ fontSize: 11.5, fontFamily: FONTS.bodySemi, color: COLORS.inkFaint, marginTop: 3 }}>{fiche.etapes.length} étapes · {formatDuree(dureeFicheNiveau(fiche, niveau))}</Text>
      </View>
    </Pressable>
    <TouchableOpacity onPress={onPresenter} accessibilityRole="button" accessibilityLabel="Montrer au client" style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: VERRE, borderWidth: 1, borderColor: BORD }}>
      <CvcIcon name="eye" size={20} color={COLORS.orangeDark} strokeWidth={2.2} />
    </TouchableOpacity>
    <TouchableOpacity onPress={onLire} accessibilityRole="button" accessibilityLabel="Lire" style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <ButtonGlow radius={22} />
      <IconeLecture size={20} />
    </TouchableOpacity>
  </View>;
}

export function ExplicationsPanel() {
  const { width } = useWindowDimensions();
  const [niveau, setNiveau] = useState('technicien');
  const [requete, setRequete] = useState('');
  const [rubriqueId, setRubriqueId] = useState(null);
  const [lecture, setLecture] = useState(null);
  const liste = useMemo(() => rubriques(), []);
  const total = useMemo(() => nombreFiches(), []);
  const resultats = useMemo(() => (requete.trim() ? rechercher(indexRecherche(), requete) : null), [requete]);
  const rubrique = rubriqueId ? liste.find((r) => r.id === rubriqueId) : null;
  const colonnes = width >= 900 ? 3 : width >= 600 ? 2 : 1;
  const largeurCarte = Math.floor((Math.min(width, 1400) - 32 - (colonnes - 1) * 12) / colonnes);
  const ouvrir = useCallback((fiche, presentation = false) => setLecture({ fiche, presentation, retour: null }), []);
  // Passage d’une fiche animée à la pièce éclatée en 3D (et inversement), avec retour à la fiche d’origine.
  const ouvrirLiee = useCallback((id) => setLecture((l) => {
    const cible = trouverFicheCatalogue(id);
    return cible && l ? { fiche: cible.fiche, presentation: l.presentation, retour: l.fiche } : l;
  }), []);
  const revenir = useCallback(() => setLecture((l) => (l?.retour ? { fiche: l.retour, presentation: l.presentation, retour: null } : l)), []);
  const nomRubrique = useCallback((id) => liste.find((r) => r.id === id), [liste]);

  const entete = <View style={{ paddingHorizontal: 16 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(22,21,15,0.12)', paddingHorizontal: 14, minHeight: 50 }}>
      <CvcIcon name="search" size={20} color={COLORS.inkSoft} strokeWidth={2.2} />
      <TextInput
        value={requete}
        onChangeText={setRequete}
        placeholder={`Rechercher parmi ${total} explications (V3V, condensation, tri…)`}
        placeholderTextColor={COLORS.inkFaint}
        style={{ flex: 1, fontSize: 15, fontFamily: FONTS.bodyMedium, color: COLORS.ink, paddingVertical: 10 }}
        returnKeyType="search"
        autoCorrect={false}
      />
      {requete ? <TouchableOpacity onPress={() => setRequete('')} accessibilityLabel="Effacer la recherche" hitSlop={10}><CvcIcon name="close" size={18} color={COLORS.inkSoft} strokeWidth={2.4} /></TouchableOpacity> : null}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 6, gap: 10, flexWrap: 'wrap' }}>
      {rubrique && !resultats
        ? <TouchableOpacity onPress={() => setRubriqueId(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }} accessibilityRole="button">
          <CvcIcon name="chevron-left" size={20} color={COLORS.orangeDark} strokeWidth={2.4} />
          <Text style={{ fontSize: 16, fontFamily: FONTS.black, color: COLORS.ink }}>{rubrique.titre}</Text>
        </TouchableOpacity>
        : <Text style={{ fontSize: 12, fontFamily: FONTS.bodyBold, color: COLORS.inkFaint, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {resultats ? `${resultats.length} résultat${resultats.length > 1 ? 's' : ''}` : `${liste.length} rubriques · ${total} fiches`}
        </Text>}
      <SelecteurNiveau niveau={niveau} onChange={setNiveau} compact />
    </View>
  </View>;

  let contenu;
  if (resultats) {
    contenu = <FlatList
      data={resultats}
      keyExtractor={(x) => x.fiche.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 90 }}
      initialNumToRender={12}
      windowSize={7}
      renderItem={({ item }) => <LigneFiche fiche={item.fiche} rubrique={item.rubrique} niveau={niveau} onLire={() => ouvrir(item.fiche)} onPresenter={() => ouvrir(item.fiche, true)} />}
      ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 30, fontSize: 14, fontFamily: FONTS.bodySemi, color: COLORS.inkSoft }}>Aucune explication ne correspond. Essayez un autre mot.</Text>}
    />;
  } else if (rubrique) {
    contenu = <FlatList
      data={rubrique.fiches}
      keyExtractor={(f) => f.id}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 90 }}
      initialNumToRender={5}
      maxToRenderPerBatch={4}
      windowSize={5}
      ListHeaderComponent={rubrique.resume ? <Text style={{ fontSize: 13.5, lineHeight: 19, fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft, marginBottom: 12 }}>{rubrique.resume}</Text> : null}
      renderItem={({ item }) => <LigneFiche fiche={item} niveau={niveau} avecVignette onLire={() => ouvrir(item)} onPresenter={() => ouvrir(item, true)} />}
    />;
  } else {
    contenu = <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 90, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {liste.map((r) => <CarteRubrique key={r.id} r={r} largeur={largeurCarte} onPress={() => setRubriqueId(r.id)} />)}
    </ScrollView>;
  }

  return <View style={{ flex: 1, minHeight: 0 }}>
    {entete}
    <View style={{ flex: 1, minHeight: 0 }}>{contenu}</View>
    {lecture ? <LecteurFiche key={lecture.fiche.id} fiche={lecture.fiche} rubrique={nomRubrique(lecture.fiche.rubrique)} presentationInitiale={lecture.presentation} niveauInitial={niveau} onNiveau={setNiveau} onFermer={() => setLecture(null)} retour={lecture.retour} onRevenir={revenir} onOuvrirLiee={ouvrirLiee} /> : null}
  </View>;
}

/* ------------------------------------------------------------------ */
/* Lecteur                                                              */
/* ------------------------------------------------------------------ */

function BarreEtapes({ total, index, progression, onAller }) {
  return <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
    {Array.from({ length: total }, (_, i) => {
      const largeur = i < index ? '100%' : i > index ? '0%' : progression.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
      return <Pressable key={i} onPress={() => onAller(i)} hitSlop={{ top: 12, bottom: 12 }} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(22,21,15,0.12)', overflow: 'hidden' }} accessibilityRole="button" accessibilityLabel={`Aller à l’étape ${i + 1}`}>
        <Animated.View style={{ height: '100%', width: largeur, backgroundColor: COLORS.orange, borderRadius: 3 }} />
      </Pressable>;
    })}
  </View>;
}

function Comparatif({ comparatif, grand }) {
  const taille = grand ? 15 : 13;
  return <View style={{ marginTop: 12, borderRadius: 14, borderWidth: 1, borderColor: BORD, overflow: 'hidden' }}>
    <View style={{ flexDirection: 'row', backgroundColor: 'rgba(242,100,38,0.1)' }}>
      <Text style={{ flex: 1, padding: 9 }} />
      {comparatif.colonnes.map((c) => <Text key={c} style={{ flex: 1.2, padding: 9, fontSize: taille, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark }}>{c}</Text>)}
    </View>
    {comparatif.lignes.map(([titre, ...valeurs], i) => <View key={titre} style={{ flexDirection: 'row', backgroundColor: i % 2 ? 'transparent' : 'rgba(255,255,255,0.7)' }}>
      <Text style={{ flex: 1, padding: 9, fontSize: taille, fontFamily: FONTS.bodySemi, color: COLORS.inkSoft }}>{titre}</Text>
      {valeurs.map((v, k) => <Text key={k} style={{ flex: 1.2, padding: 9, fontSize: taille, fontFamily: k === valeurs.length - 1 ? FONTS.bodyBold : FONTS.bodyMedium, color: k === valeurs.length - 1 ? COLORS.green : COLORS.ink }}>{v}</Text>)}
    </View>)}
  </View>;
}

function BoutonRond({ onPress, label, children, principal = false, disabled = false }) {
  const taille = principal ? 68 : 52;
  return <TouchableOpacity onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
    style={{ width: taille, height: taille, borderRadius: taille / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: principal ? COLORS.orange : '#FDFCFA', borderWidth: principal ? 0 : 1, borderColor: BORD, opacity: disabled ? 0.4 : 1, shadowColor: principal ? COLORS.orange : '#000', shadowOpacity: principal ? 0.35 : 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: principal ? 6 : 2 }}>
    {principal ? <ButtonGlow radius={taille / 2} /> : null}
    {children}
  </TouchableOpacity>;
}

/** Bouton vers la fiche liée : pièce en 3D depuis une fiche animée, ou retour à la fiche d’origine. */
function BoutonLien({ libelle, icone, onPress, grand }) {
  return <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={libelle}
    style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, paddingHorizontal: 14, paddingVertical: grand ? 12 : 10, borderRadius: 16, backgroundColor: 'rgba(242,100,38,0.12)', borderWidth: 1, borderColor: 'rgba(242,100,38,0.35)' }}>
    <CvcIcon name={icone} size={grand ? 22 : 19} color={COLORS.orangeDark} strokeWidth={2.3} />
    <Text style={{ fontSize: grand ? 17 : 14.5, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark }}>{libelle}</Text>
  </TouchableOpacity>;
}

function LecteurFiche({ fiche, rubrique, presentationInitiale, niveauInitial, onNiveau, onFermer, retour, onRevenir, onOuvrirLiee }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [presentation, setPresentation] = useState(presentationInitiale);
  const [niveauLocal, setNiveauLocal] = useState(niveauInitial);
  const niveau = presentation ? 'client' : niveauLocal;
  const [etat, dispatch] = useReducer(lecteurReducer, fiche, (f) => lecteurInitial(f));
  const progression = useRef(new Animated.Value(0)).current;
  const etape = fiche.etapes[etat.index];
  const duree = dureeDe(fiche, etape, niveau);
  const scene = useMemo(() => (fiche.moteur === 'reseau' ? etatScene(fiche, etat.index) : etatLibre(fiche, etat.index)), [fiche, etat.index]);
  const texte = texteEtape(etape, niveau);
  const grand = presentation;
  const paysage = width > height;
  const piece3d = useMemo(() => (retour ? null : piece3dPour(fiche.id)), [fiche.id, retour]);
  const fiche2d = useMemo(() => (retour || fiche.rubrique !== 'piecesEclatees' ? null : fichesPourPiece(fiche.id)[0] || null), [fiche.id, fiche.rubrique, retour]);

  useEffect(() => { progression.setValue(0); }, [etat.index, progression]);
  useEffect(() => {
    if (!etat.enLecture) { progression.stopAnimation(); return undefined; }
    let vivant = true;
    progression.stopAnimation((valeur) => {
      const reste = Math.max(0, 1 - (valeur || 0));
      Animated.timing(progression, { toValue: 1, duration: duree * reste, easing: Easing.linear, useNativeDriver: false })
        .start(({ finished }) => { if (finished && vivant) dispatch({ type: 'finEtape' }); });
    });
    return () => { vivant = false; progression.stopAnimation(); };
  }, [etat.enLecture, etat.index, duree, progression]);
  useEffect(() => { if (etat.termine) progression.setValue(1); }, [etat.termine, progression]);

  const changerNiveau = useCallback((n) => { setNiveauLocal(n); onNiveau?.(n); }, [onNiveau]);

  const blocScene = <View style={{ backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 22, borderWidth: 1, borderColor: BORD, padding: 6 }}>
    {fiche.moteur === 'reseau' ? <ExplicationsScene scene={scene} anime={etat.enLecture} /> : <ExplicationsSceneLibre etat={scene} anime={etat.enLecture} />}
  </View>;

  const blocTexte = <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 8 }}>
    <Text style={{ fontSize: grand ? 26 : 21, fontFamily: FONTS.black, color: COLORS.ink }}>{texte.titre}</Text>
    <Text style={{ fontSize: grand ? 21 : 16, lineHeight: grand ? 31 : 24, fontFamily: FONTS.bodyMedium, color: COLORS.ink, marginTop: 8 }}>{texte.texte}</Text>
    {texte.points.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
      {texte.points.map((p) => <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(242,100,38,0.1)', borderColor: 'rgba(242,100,38,0.28)', borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
        <CvcIcon name="check" size={15} color={COLORS.orangeDark} strokeWidth={2.4} />
        <Text style={{ fontSize: 13, fontFamily: FONTS.bodySemi, color: COLORS.ink }}>{p}</Text>
      </View>)}
    </View> : null}
    {etape.comparatif ? <Comparatif comparatif={etape.comparatif} grand={grand} /> : null}
    {retour ? <BoutonLien libelle={`Revenir à « ${retour.titre} »`} icone="undo" grand={grand} onPress={onRevenir} />
      : piece3d ? <BoutonLien libelle="Voir la pièce en 3D" icone="view" grand={grand} onPress={() => onOuvrirLiee(piece3d)} />
        : fiche2d ? <BoutonLien libelle="Voir l’explication animée" icone="play" grand={grand} onPress={() => onOuvrirLiee(fiche2d)} /> : null}
    {etat.termine ? <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.greenBg, borderRadius: 14, padding: 12 }}>
      <CvcIcon name="done" size={22} color={COLORS.green} strokeWidth={2.4} />
      <Text style={{ flex: 1, fontSize: grand ? 17 : 14, fontFamily: FONTS.bodySemi, color: COLORS.green }}>{presentation ? 'Fin de l’explication. Des questions ?' : 'Fiche terminée.'}</Text>
      <TouchableOpacity onPress={() => dispatch({ type: 'recommencer' })} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 13, backgroundColor: COLORS.white }}>
        <Text style={{ fontSize: 14, fontFamily: FONTS.bodyBold, color: COLORS.green }}>Revoir</Text>
      </TouchableOpacity>
    </View> : null}
  </ScrollView>;

  const commandes = <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, paddingTop: 10 }}>
    <BoutonRond label="Étape précédente" onPress={() => dispatch({ type: 'precedente' })} disabled={etat.index === 0}>
      <CvcIcon name="chevron-left" size={26} color={COLORS.ink} strokeWidth={2.4} />
    </BoutonRond>
    <BoutonRond principal label={etat.enLecture ? 'Pause' : 'Lecture'} onPress={() => dispatch({ type: 'basculer' })}>
      {etat.enLecture ? <IconePause size={30} /> : <IconeLecture size={30} />}
    </BoutonRond>
    <BoutonRond label="Étape suivante" onPress={() => dispatch({ type: 'suivante' })} disabled={etat.termine}>
      <CvcIcon name="chevron-right" size={26} color={COLORS.ink} strokeWidth={2.4} />
    </BoutonRond>
  </View>;

  const barre = <BarreEtapes total={etat.total} index={etat.index} progression={progression} onAller={(i) => dispatch({ type: 'aller', index: i })} />;

  return <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onFermer}>
    <View style={{ flex: 1, backgroundColor: COLORS.bg, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 14, paddingHorizontal: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TouchableOpacity onPress={onFermer} accessibilityRole="button" accessibilityLabel="Fermer" style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: VERRE, borderWidth: 1, borderColor: BORD }}>
          <CvcIcon name="close" size={22} color={COLORS.ink} strokeWidth={2.3} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: grand ? 20 : 17, fontFamily: FONTS.black, color: COLORS.ink }}>{fiche.titre}</Text>
          <Text numberOfLines={1} style={{ fontSize: 12.5, fontFamily: FONTS.bodySemi, color: COLORS.inkSoft, marginTop: 1 }}>{rubrique ? `${rubrique.titre} · ` : ''}Étape {etat.index + 1} sur {etat.total}{presentation ? ' · Présentation client' : ''}</Text>
        </View>
        {presentation
          ? <TouchableOpacity onPress={() => setPresentation(false)} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, backgroundColor: VERRE, borderWidth: 1, borderColor: BORD }} accessibilityRole="button">
            <Text style={{ fontSize: 13, fontFamily: FONTS.bodyBold, color: COLORS.inkSoft }}>Quitter la présentation</Text>
          </TouchableOpacity>
          : <>
            <SelecteurNiveau niveau={niveau} onChange={changerNiveau} compact />
            <TouchableOpacity onPress={() => setPresentation(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, backgroundColor: VERRE, borderWidth: 1, borderColor: BORD }} accessibilityRole="button" accessibilityLabel="Mode présentation client">
              <CvcIcon name="eye" size={17} color={COLORS.orangeDark} strokeWidth={2.2} />
              <Text style={{ fontSize: 13, fontFamily: FONTS.bodyBold, color: COLORS.orangeDark }}>Présenter</Text>
            </TouchableOpacity>
          </>}
      </View>
      {paysage
        ? <View style={{ flex: 1, flexDirection: 'row', gap: 16, marginTop: 12 }}>
          <View style={{ flex: 1.45, justifyContent: 'center' }}>{blocScene}{barre}</View>
          <View style={{ flex: 1 }}>{blocTexte}{commandes}</View>
        </View>
        : <View style={{ flex: 1, marginTop: 12 }}>
          {blocScene}
          {barre}
          <View style={{ flex: 1, marginTop: 16, backgroundColor: VERRE, borderRadius: 20, borderWidth: 1, borderColor: BORD, padding: 16 }}>{blocTexte}</View>
          {commandes}
        </View>}
    </View>
  </Modal>;
}
