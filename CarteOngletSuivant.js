/**
 * Bas de chaque onglet, dans toutes les trames : ce qui reste dans l'onglet et
 * le bouton « Suivant : … ». Avant, seuls les onglets génériques l'avaient :
 * en fin de Relevés, de Régulation ou d'Équipements il fallait viser la barre
 * d'onglets, souvent hors écran (banc terrain 05/12).
 */
import React, { memo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { styles } from './styles.js';
import { ButtonGlow } from './ButtonGlow.js';
import { CvcIcon } from './MetraCvcIcons.js';

export const CarteOngletSuivant = memo(function CarteOngletSuivant({ nextPanel, onNextPanel, restants = null }) {
  if (!nextPanel || !onNextPanel) return null;
  const n = Number(restants);
  const hint = Number.isFinite(n) && restants !== null
    ? (n > 0 ? `${n} élément${n > 1 ? 's' : ''} encore à renseigner dans cet onglet` : 'Onglet complet')
    : null;
  return <View style={styles.nextTabCard}>
    {hint ? <Text style={styles.nextTabHint}>{hint}</Text> : null}
    <TouchableOpacity accessibilityRole="button" onPress={() => onNextPanel(nextPanel.id)} activeOpacity={0.85}
      style={[styles.btnPrimary, { flex: 0, flexDirection: 'row', gap: 8 }]}>
      <ButtonGlow /><Text style={styles.btnPrimaryText}>{nextPanel.label}</Text><CvcIcon name="chevron-right" size={18} color="#FFFFFF" strokeWidth={2.4} />
    </TouchableOpacity>
  </View>;
});
