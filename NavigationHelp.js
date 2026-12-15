import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { BottomSheet } from './VisitKit.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { COLORS, FONTS } from './styles.js';

export function NavigationHelp({ current = 'home' }) {
  const [visible, setVisible] = useState(false);
  return <>
    <TouchableOpacity onPress={() => setVisible(true)} accessibilityRole="button" accessibilityLabel="Comprendre Accueil et Clients"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginBottom: 8 }}>
      <CvcIcon name="info" size={17} color={COLORS.orangeDark} />
      <Text style={{ flex: 1, fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft, fontSize: 12 }}>
        {current === 'home' ? 'Accueil : reprendre une visite ou démarrer une visite rapide' : 'Clients : préparer les sites, gérer les visites et envoyer sur l’Intranet'}
      </Text>
      <CvcIcon name="chevron-right" size={16} color={COLORS.inkSoft} />
    </TouchableOpacity>
    <BottomSheet visible={visible} onClose={() => setVisible(false)} title="Accueil et Clients" maxHeight="85%">
      {[
        ['Accueil', 'Retrouve les visites en cours et reprends-les directement. Le bouton + démarre une visite rapide, que tu peux ensuite rattacher à un client et à un local.'],
        ['Clients', 'Recherche un client, prépare ses sites et ses locaux depuis l’Intranet, puis crée ou reprends une visite. Depuis la fiche du client, consulte le patrimoine, génère les documents et envoie plusieurs visites avec « Envoyer ».'],
        ['Les mêmes visites', 'Ouvrir une visite depuis l’Accueil ou depuis un client retrouve les mêmes saisies, photos et remarques enregistrées sur la tablette. Ouvrir un local affiche ses visites ; une nouvelle visite se crée avec l’action prévue à cet effet.'],
        ['Enregistrer et synchroniser', 'La saisie est enregistrée automatiquement sur la tablette, même hors connexion. « Synchroniser » dans la visite et « Envoyer » dans la fiche client envoient les données sur l’Intranet. L’icône devient verte après confirmation de l’envoi ; une modification la remet en gris jusqu’au prochain envoi.'],
      ].map(([title, text]) => <View key={title} style={{ marginBottom: 18 }}>
        <Text style={{ fontFamily: FONTS.bold, color: COLORS.ink, fontSize: 15, marginBottom: 5 }}>{title}</Text>
        <Text style={{ fontFamily: FONTS.bodyMedium, color: COLORS.inkSoft, fontSize: 14, lineHeight: 21 }}>{text}</Text>
      </View>)}
    </BottomSheet>
  </>;
}
