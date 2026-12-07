/**
 * Feuille « Photos » de la visite : les photos prises d'habitude sur ce type
 * de Mission, à cocher en les prenant, et une photo nommée (appareil ou
 * galerie). Nommer ses photos permet à l'app d'apprendre les habitudes.
 */
import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BottomSheet } from './VisitKit.js';
import { CIBLE_MIN, COLORS, FONTS } from './styles.js';
import { MISSION_COLORS } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';

export function PhotosHabituellesSheet({ visible, photos = [], busy = false, onClose, onPhoto, onGalerie }) {
  const [nom, setNom] = useState('');
  useEffect(() => { if (!visible) setNom(''); }, [visible]);
  const aPrendre = photos.filter((p) => !p.prise).length;
  const nomPropre = nom.trim();
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Photos"
      subtitle={photos.length ? `${photos.length - aPrendre}/${photos.length} photos habituelles prises` : 'Nomme tes photos : l’app apprend celles du type de Mission'}>
      {photos.length ? (
        <>
          <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, marginBottom: 4 }}>PRISES D’HABITUDE SUR CE TYPE DE MISSION</Text>
          {photos.map((p) => (
            <TouchableOpacity key={p.cle} accessibilityRole="button" disabled={busy}
              accessibilityLabel={`${p.prise ? 'Reprendre' : 'Prendre'} la photo ${p.label}`}
              onPress={() => onPhoto?.(p.label)}
              style={{ minHeight: CIBLE_MIN, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: MISSION_COLORS.accentLine, paddingVertical: 8 }}>
              <CvcIcon name={p.prise ? 'tick' : 'camera'} size={20} color={p.prise ? MISSION_COLORS.accentDark : COLORS.inkSoft} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.prise ? COLORS.inkSoft : COLORS.ink, fontSize: 14, fontFamily: FONTS.bold }}>{p.label}</Text>
                <Text style={{ color: COLORS.inkFaint, fontSize: 12 }}>{p.prise ? 'Prise · toucher pour en reprendre une' : `${p.fois} visites sur ${p.total}`}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </>
      ) : null}
      <Text style={{ color: COLORS.inkFaint, fontSize: 12, fontFamily: FONTS.black, marginTop: 14, marginBottom: 6 }}>PHOTO NOMMÉE</Text>
      <TextInput accessibilityLabel="Nom de la photo" value={nom} onChangeText={setNom} editable={!busy} maxLength={120}
        placeholder="Ex. Plaque chaudière, Compteur, Vue d’ensemble"
        style={{ minHeight: 48, borderWidth: 1, borderColor: COLORS.line, borderRadius: 12, paddingHorizontal: 12, fontFamily: FONTS.bodyMedium, fontSize: 15, color: COLORS.ink, backgroundColor: COLORS.white }} />
      <View style={{ flexDirection: 'row', gap: 9, marginTop: 10, marginBottom: 8 }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Prendre la photo nommée" disabled={busy || !nomPropre}
          onPress={() => onPhoto?.(nomPropre)}
          style={{ flex: 2, minHeight: 49, borderRadius: 12, backgroundColor: MISSION_COLORS.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: busy || !nomPropre ? 0.5 : 1 }}>
          <CvcIcon name="camera" size={18} color="#FFFFFF" strokeWidth={2.2} />
          <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: '#FFFFFF' }}>Appareil photo</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Photo de galerie pour la mission" disabled={busy}
          onPress={() => onGalerie?.(nomPropre)}
          style={{ flex: 1, minHeight: 49, borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.ink }}>Galerie</Text>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
}
