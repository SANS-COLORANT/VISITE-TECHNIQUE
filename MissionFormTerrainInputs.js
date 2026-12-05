/**
 * Trames Missions — champs de terrain qui demandent plus qu'une saisie :
 * signature au doigt, code-barres / QR lu par la caméra, pièce jointe,
 * entreprise prise dans l'annuaire de la Mission.
 *
 * Valeurs (voir missionFormEngine.js) :
 *  - signature : { trace: 'M… L…', w, h, nom, le: 'AAAA-MM-JJTHH:MM' } ou null ;
 *  - barcode : texte lu ou saisi ;
 *  - file : [{ id, name, uri }] (le fichier est aussi rangé dans les documents de la Mission) ;
 *  - company : nom de l'entreprise (ajoutée à l'annuaire si elle n'y est pas).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, PanResponder, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { Camera, CameraView } from 'expo-camera';
import { CIBLE_MIN, COLORS, FONTS } from './styles.js';
import { MISSION_COLORS } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { BottomSheet } from './VisitKit.js';
import { showToast } from './PremiumDialogs.js';
import { hapticSuccess, hapticTick } from './fieldFeedback.js';
import { choisirEtAjouterDocumentMission } from './missionMediaDb.js';
import { signatureLabel, signatureRenseignee } from './missionFormEngine.js';
import { SHEET_TYPE, SheetButton, SheetChip, SheetIconButton } from './missionSheetUi.js';

const errorText = (e) => String(e?.message || e || 'Erreur inconnue');
const arrondi = (n) => Math.round(n * 10) / 10;
const deux = (n) => String(n).padStart(2, '0');
// Heure locale de la tablette (pas UTC) : c'est l'heure que le signataire lit.
const horodatageLocal = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`;
const PAD_HAUTEUR = 220;
const TRAIT = { stroke: '#14202C', strokeWidth: 2.6, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

// ---------------------------------------------------------------- signature

/**
 * Feuille de signature. Le cadre est dans le pied de la feuille, hors de tout
 * défilement : le doigt trace sans faire défiler la page.
 */
function SignatureSheet({ visible, title, initialNom, onClose, onValider }) {
  const [nom, setNom] = useState('');
  const [traits, setTraits] = useState([]);
  const [, redessiner] = useState(0);
  const courant = useRef('');
  const taille = useRef({ w: 0, h: PAD_HAUTEUR });

  useEffect(() => {
    if (!visible) return;
    setNom(initialNom || '');
    setTraits([]);
    courant.current = '';
  }, [visible, initialNom]);

  const pan = useMemo(() => {
    const point = (e) => {
      const { w, h } = taille.current;
      const x = Math.max(0, Math.min(w || 9999, e.nativeEvent.locationX));
      const y = Math.max(0, Math.min(h, e.nativeEvent.locationY));
      return `${arrondi(x)} ${arrondi(y)}`;
    };
    const fin = () => {
      const trait = courant.current;
      courant.current = '';
      if (!trait) return;
      // Un simple toucher (point d'un « i ») laisse une marque visible.
      setTraits((list) => [...list, trait.includes(' L') ? trait : `${trait} l0.1 0.1`]);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => { courant.current = `M${point(e)}`; redessiner((n) => n + 1); },
      onPanResponderMove: (e) => { courant.current += ` L${point(e)}`; redessiner((n) => n + 1); },
      onPanResponderRelease: fin,
      onPanResponderTerminate: fin,
    });
  }, []);

  const trace = [...traits, courant.current].filter(Boolean).join(' ');
  const valider = () => {
    if (!traits.length) {
      showToast('Signe dans le cadre avant de valider.', { title: 'Pas encore de signature' });
      return;
    }
    onValider({ trace: traits.join(' '), w: arrondi(taille.current.w), h: arrondi(taille.current.h), nom: nom.trim() || null, le: horodatageLocal() });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle="Signer avec le doigt dans le cadre"
      footer={(
        <View style={{ gap: 10 }}>
          {/* Nom dans le pied, au-dessus du cadre : il reste visible clavier ouvert, même tablette à l'horizontale. */}
          <TextInput value={nom} onChangeText={setNom} placeholder="Signataire : nom et qualité (facultatif)" placeholderTextColor={COLORS.inkFaint} style={s.input} accessibilityLabel="Nom et qualité du signataire" />
          <View
            style={s.pad}
            onLayout={(e) => { taille.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }}
            accessibilityLabel={`Cadre de signature, ${title}`}
            {...pan.panHandlers}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width="100%" height="100%">
                <Line x1="16" x2="96%" y1={PAD_HAUTEUR - 44} y2={PAD_HAUTEUR - 44} stroke="rgba(20,32,44,0.18)" strokeWidth={1} strokeDasharray="6 6" />
                {trace ? <Path d={trace} {...TRAIT} /> : null}
              </Svg>
              {!trace ? <Text style={s.padHint}>Signer ici</Text> : null}
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SheetButton icon="undo" label="Recommencer" tone="neutral" onPress={() => { setTraits([]); courant.current = ''; hapticTick(); }} style={{ flex: 1 }} />
            <SheetButton icon="check" label="Valider la signature" onPress={valider} style={{ flex: 1 }} />
          </View>
        </View>
      )}
    >
      <Text style={SHEET_TYPE.meta}>La date et l’heure de la tablette sont ajoutées à la signature.</Text>
    </BottomSheet>
  );
}

export function SignatureInput({ field, value, onChange }) {
  const [open, setOpen] = useState(false);
  const signee = signatureRenseignee(value);
  const effacer = () => Alert.alert('Effacer la signature ?', 'Il faudra signer à nouveau.', [
    { text: 'Garder', style: 'cancel' },
    { text: 'Effacer', style: 'destructive', onPress: () => onChange(null) },
  ]);
  return (
    <View style={{ gap: 8 }}>
      {signee ? (
        <>
          <View style={s.apercu} accessibilityLabel={signatureLabel(value)}>
            <Svg width="100%" height={110} viewBox={`0 0 ${value.w || 320} ${value.h || PAD_HAUTEUR}`} preserveAspectRatio="xMidYMid meet">
              <Path d={value.trace} {...TRAIT} />
            </Svg>
          </View>
          <Text style={SHEET_TYPE.meta}>{signatureLabel(value)}</Text>
        </>
      ) : null}
      <View style={s.wrap}>
        <SheetButton icon="edit" label={signee ? 'Signer à nouveau' : 'Signer'} onPress={() => setOpen(true)} />
        {signee ? <SheetButton icon="trash" label="Effacer" tone="neutral" onPress={effacer} /> : null}
      </View>
      <SignatureSheet
        visible={open}
        title={field.label}
        initialNom={value?.nom}
        onClose={() => setOpen(false)}
        onValider={(next) => { onChange(next); setOpen(false); hapticSuccess(); }}
      />
    </View>
  );
}

// ------------------------------------------------------------ code-barres

const TYPES_CODES = ['qr', 'ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'code93', 'itf14', 'codabar', 'datamatrix', 'pdf417', 'aztec'];

function ScannerSheet({ visible, title, onClose, onRead }) {
  const [phase, setPhase] = useState('permission');
  const lu = useRef(false);

  useEffect(() => {
    if (!visible) { setPhase('permission'); return undefined; }
    lu.current = false;
    let annule = false;
    (async () => {
      try {
        const actuel = await Camera.getCameraPermissionsAsync();
        const res = actuel.granted || actuel.canAskAgain === false ? actuel : await Camera.requestCameraPermissionsAsync();
        if (!annule) setPhase(res.granted ? 'starting' : 'refused');
      } catch {
        if (!annule) setPhase('error');
      }
    })();
    return () => { annule = true; };
  }, [visible]);

  const lire = (event) => {
    const code = String(event?.data || '').trim();
    if (lu.current || !code) return;
    lu.current = true;
    onRead(code);
  };
  const camera = phase === 'starting' || phase === 'ready';
  const message = phase === 'refused' ? 'Accès à la caméra refusé : saisis le code à la main.'
    : phase === 'error' ? 'La caméra ne démarre pas : saisis le code à la main.'
      : phase === 'permission' ? 'Autorisation caméra…' : phase === 'starting' ? 'Ouverture de la caméra…' : null;
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle="Cadre le code-barres ou le QR code"
      footer={<SheetButton icon="edit" label="Saisir à la main" tone="neutral" onPress={onClose} />}
    >
      <View style={s.camera}>
        {camera ? (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: TYPES_CODES }}
            onCameraReady={() => setPhase('ready')}
            onMountError={() => setPhase('error')}
            onBarcodeScanned={phase === 'ready' ? lire : undefined}
          />
        ) : null}
        {phase === 'ready' ? <View pointerEvents="none" style={s.viseur} /> : null}
        {message ? <Text style={s.cameraText}>{message}</Text> : null}
      </View>
    </BottomSheet>
  );
}

export function BarcodeInput({ field, value, onChange, inputStyle }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.inline}>
      <TextInput value={value ?? ''} onChangeText={onChange} style={[inputStyle, { flex: 1 }]} placeholder="Code lu ou saisi" placeholderTextColor={COLORS.inkFaint} autoCorrect={false} accessibilityLabel={field.label} />
      <SheetButton icon="camera" label="Scanner" onPress={() => setOpen(true)} />
      <ScannerSheet
        visible={open}
        title={field.label}
        onClose={() => setOpen(false)}
        onRead={(code) => { onChange(code); setOpen(false); hapticSuccess(); showToast(code, { title: 'Code lu', tone: 'success' }); }}
      />
    </View>
  );
}

// ------------------------------------------------------------ pièce jointe

export function FileInput({ field, value, onChange, missionId, entry }) {
  const [busy, setBusy] = useState(false);
  const fichiers = Array.isArray(value) ? value : [];
  const joindre = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const doc = await choisirEtAjouterDocumentMission({
        missionId,
        type: 'trame',
        visitId: entry?.visit_id || null,
        siteId: entry?.target_type === 'site' ? entry.target_id : null,
        locationId: entry?.target_type === 'location' ? entry.target_id : null,
        equipmentId: entry?.target_type === 'equipment' ? entry.target_id : null,
      });
      if (doc) {
        onChange([...fichiers, { id: doc.id, name: doc.name, uri: doc.fileUri }]);
        hapticSuccess();
      }
    } catch (e) {
      Alert.alert('Fichier non joint', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const retirer = (f) => Alert.alert(`Retirer « ${f.name} » de la fiche ?`, 'Le fichier reste dans les documents de la Mission.', [
    { text: 'Garder', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => onChange(fichiers.filter((x) => x.id !== f.id)) },
  ]);
  return (
    <View style={{ gap: 8 }}>
      {fichiers.map((f) => (
        <View key={f.id} style={s.fichier}>
          <CvcIcon name="document" size={20} color={MISSION_COLORS.accentDark} />
          <Text style={[SHEET_TYPE.body, { flex: 1 }]} numberOfLines={2}>{f.name}</Text>
          <SheetIconButton icon="trash" tone="neutral" label={`Retirer ${f.name}`} onPress={() => retirer(f)} />
        </View>
      ))}
      <SheetButton icon="import" label={busy ? 'Ouverture…' : fichiers.length ? 'Joindre un autre fichier' : 'Joindre un fichier'} onPress={joindre} />
    </View>
  );
}

// ------------------------------------------------------ entreprise (annuaire)

export function CompanyInput({ field, value, onChange, companies = [], onAddCompany, inputStyle }) {
  const [filtre, setFiltre] = useState('');
  const [nouvelle, setNouvelle] = useState('');
  const [ajout, setAjout] = useState(false);
  const noms = companies.map((c) => c.label);
  // Une valeur reprise ou saisie ailleurs reste visible même hors annuaire.
  if (value && !noms.some((n) => n.toLowerCase() === String(value).toLowerCase())) noms.unshift(String(value));
  const f = filtre.trim().toLowerCase();
  const visibles = f ? noms.filter((n) => n.toLowerCase().includes(f) || n === value) : noms;
  const ajouter = async () => {
    const nom = nouvelle.trim();
    if (!nom || ajout) return;
    setAjout(true);
    try {
      await onAddCompany?.(nom);
      onChange(nom);
      setNouvelle('');
      hapticSuccess();
      showToast(`${nom} est dans l’annuaire de la Mission.`, { title: 'Entreprise choisie', tone: 'success' });
    } catch (e) {
      Alert.alert('Entreprise non ajoutée', errorText(e));
    } finally {
      setAjout(false);
    }
  };
  return (
    <View style={{ gap: 8 }}>
      {noms.length > 10 ? <TextInput value={filtre} onChangeText={setFiltre} placeholder="Chercher une entreprise" placeholderTextColor={COLORS.inkFaint} style={inputStyle} accessibilityLabel={`Chercher, ${field.label}`} /> : null}
      {visibles.length ? (
        <View style={s.wrap}>
          {visibles.map((nom) => <SheetChip key={nom} label={nom} active={value === nom} onPress={() => onChange(value === nom ? null : nom)} />)}
        </View>
      ) : <Text style={SHEET_TYPE.meta}>{noms.length ? 'Aucune entreprise ne correspond.' : 'L’annuaire de cette Mission est vide : saisis l’entreprise, elle y sera ajoutée.'}</Text>}
      <View style={s.inline}>
        <TextInput value={nouvelle} onChangeText={setNouvelle} onSubmitEditing={ajouter} returnKeyType="done" placeholder="Autre entreprise" placeholderTextColor={COLORS.inkFaint} style={[inputStyle, { flex: 1 }]} accessibilityLabel={`Autre entreprise, ${field.label}`} />
        <SheetButton icon="plus" label={ajout ? '…' : 'Ajouter'} onPress={ajouter} disabled={!nouvelle.trim()} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  input: { borderRadius: 14, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, minHeight: CIBLE_MIN, fontFamily: FONTS.bodyMedium, fontSize: 16, color: COLORS.ink },
  pad: { height: PAD_HAUTEUR, borderRadius: 14, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  padHint: { position: 'absolute', left: 18, bottom: 52, fontFamily: FONTS.bodyMedium, fontSize: 14, color: COLORS.inkFaint },
  apercu: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', padding: 6 },
  camera: { height: 280, borderRadius: 14, overflow: 'hidden', backgroundColor: '#17212B', justifyContent: 'center' },
  viseur: { position: 'absolute', top: 40, bottom: 40, left: '15%', right: '15%', borderWidth: 2, borderRadius: 14, borderColor: '#FFFFFF' },
  cameraText: { position: 'absolute', left: 12, right: 12, bottom: 14, textAlign: 'center', color: '#FFFFFF', fontFamily: FONTS.bold },
  fichier: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, paddingLeft: 10, backgroundColor: 'rgba(255,255,255,0.7)' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
