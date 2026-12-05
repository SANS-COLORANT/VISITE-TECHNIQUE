/**
 * Raccourci photo métier transversal : ICPE, VMC, Réseau de chaleur,
 * REMAR, Pré-allumage et autres panneaux utilisant les mêmes contrôles.
 *
 * Un avis ouvre uniquement l'accès à la photo ; jamais la caméra de force.
 * L'identité physique de la photo reste le controleKey historique, même si
 * l'utilisateur change S / N.S / S.O. Aucune suppression de photos.
 */
import React from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { CIBLE_MIN, COLORS, FONTS } from './styles.js';
import { PhotoButton } from './PhotoButton.js';

const AVIS_PHOTO = new Set(['S', 'N.S', 'S.O', 'N.R', 'N.V']);
const LARGEUR_EN_LIGNE = 600;

/**
 * Control rows of a list on a tablet: outside N.S the photo is a small icon
 * in the row itself, next to S / N.S. A block « Photo du contrôle ·
 * Facultative » under every row made a section put « Tout en S » two screens
 * long (Armoire électrique, banc terrain 05/12). N.S keeps the full block.
 */
export function photoEnLigne(avis, largeur) {
  return AVIS_PHOTO.has(avis) && avis !== 'N.S' && largeur >= LARGEUR_EN_LIGNE;
}

export function ControlPhotoInline({ visiteId, entiteKey, label, avis, PhotoComponent = PhotoButton }) {
  const { width } = useWindowDimensions();
  if (!visiteId || !entiteKey || !photoEnLigne(avis, width)) return null;
  const Photo = PhotoComponent;
  return <Photo visiteId={visiteId} entiteKey={entiteKey} label={label} controlPhoto iconOnly
    style={{ width: CIBLE_MIN, minWidth: CIBLE_MIN, height: CIBLE_MIN, minHeight: CIBLE_MIN, borderRadius: 10 }} />;
}

export function ControlPhotoAction({
  visiteId, entiteKey, label, avis, PhotoComponent = PhotoButton, enLigne = false, detail = false,
}) {
  const { width } = useWindowDimensions();
  if (!AVIS_PHOTO.has(avis) || !visiteId || !entiteKey) return null;
  if (enLigne && photoEnLigne(avis, width)) return null;
  const Photo = PhotoComponent;
  const isNs = avis === 'N.S';
  // Outside N.S, in a list: nothing to document in most cases. Only the small
  // button stays, so a section put « Tout en S » or « Tout en S.O » is not
  // stretched by one photo block per row. The detail sheet keeps the block.
  if (!isNs && !detail) return <View accessibilityLabel={`Photo du contrôle : ${label}`}
    style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 2 }}>
    <Photo visiteId={visiteId} entiteKey={entiteKey} label={label}
      controlPhoto style={{ minHeight: 36, minWidth: 42 }} />
  </View>;
  return <View accessibilityLabel={`Photo du contrôle : ${label}`}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48,
      paddingVertical: 4, marginTop: 6, marginBottom: 4 }}>
    <Photo visiteId={visiteId} entiteKey={entiteKey} label={label}
      controlPhoto style={{ minHeight: 42, minWidth: 42 }} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ fontSize: 12, color: isNs ? COLORS.red : COLORS.ink,
        fontFamily: FONTS.bodyBold }}>Photo du contrôle</Text>
      <Text numberOfLines={2} style={{ marginTop: 2, fontSize: 10.5, lineHeight: 14,
        color: COLORS.inkSoft }}>
        {isNs ? 'Recommandée pour documenter l’anomalie · facultative'
          : 'Facultative · ajout possible à tout moment'}
      </Text>
    </View>
  </View>;
}
