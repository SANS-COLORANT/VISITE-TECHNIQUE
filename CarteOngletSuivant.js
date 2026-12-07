/**
 * Bas de chaque onglet, dans toutes les trames : ce qui reste dans l'onglet et
 * le bouton « Suivant : … ». Avant, seuls les onglets génériques l'avaient :
 * en fin de Relevés, de Régulation ou d'Équipements il fallait viser la barre
 * d'onglets, souvent hors écran (banc terrain 05/12).
 */
import React, { memo, useEffect, useState } from 'react';
import { Dimensions, Keyboard, Text, TouchableOpacity, View } from 'react-native';
import { styles } from './styles.js';
import { ButtonGlow } from './ButtonGlow.js';
import { CvcIcon } from './MetraCvcIcons.js';

/**
 * Espace sous la liste quand le clavier est ouvert : les derniers champs d'un
 * onglet peuvent remonter au-dessus du clavier. La liste s'arrêtait en bout
 * de contenu et le dernier champ (T° de stockage ECS) restait caché sous le
 * clavier (banc terrain 05/12). Toutes les trames, tous les onglets.
 */
export function useHauteurClavier() {
  const [hauteur, setHauteur] = useState(0);
  useEffect(() => {
    const montre = Keyboard.addListener('keyboardDidShow', (e) => {
      const y = e?.endCoordinates?.screenY;
      const h = Number.isFinite(y) ? Dimensions.get('screen').height - y : Number(e?.endCoordinates?.height) || 0;
      setHauteur(Math.max(0, Math.round(h)));
    });
    const cache = Keyboard.addListener('keyboardDidHide', () => setHauteur(0));
    return () => { montre.remove(); cache.remove(); };
  }, []);
  return hauteur;
}

export const CarteOngletSuivant = memo(function CarteOngletSuivant({ nextPanel, onNextPanel, restants = null }) {
  const clavier = useHauteurClavier();
  const espace = clavier ? <View style={{ height: clavier }} /> : null;
  if (!nextPanel || !onNextPanel) return espace;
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
    {espace}
  </View>;
});
