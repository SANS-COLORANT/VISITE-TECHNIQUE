/**
 * Petits composants visuels partagés — socle "premium" appliqué au-dessus
 * des thèmes existants (orange Visite Technique / vert Missions / palette
 * runtime des visual packs). Ces composants ne redéfinissent aucune couleur :
 * ils reçoivent toujours `accent`/`light` de l'écran appelant, exactement
 * comme le fait déjà PhotoPhoneScreen.js.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from '@react-native-community/blur';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { getPrefSync, PREFS } from './uiPrefs.js';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
// Plein soleil : halos atténués et verre plus opaque (lisibilité).
const SUN = getPrefSync(PREFS.pleinSoleil, '0') === '1';
const HALO = SUN ? 0.4 : 1;

/**
 * Fond ambiant de la DA "Verre chaud" : deux halos de la couleur d'accent en
 * dégradé radial (bords réellement doux, contrairement à des cercles pleins
 * semi-transparents). Posé une seule fois à la racine, derrière les écrans.
 */
function AmbientBackground({ accent = '#F26426', idPrefix = 'ambient' }) {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id={`${idPrefix}Top`} cx={width * 0.92} cy={height * 0.02} r={width * 0.78} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent} stopOpacity={0.30 * HALO} />
            <Stop offset="0.55" stopColor={accent} stopOpacity={0.08 * HALO} />
            <Stop offset="1" stopColor={accent} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`${idPrefix}Side`} cx={-width * 0.05} cy={height * 0.46} r={width * 0.62} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent} stopOpacity={0.14 * HALO} />
            <Stop offset="1" stopColor={accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill={`url(#${idPrefix}Top)`} />
        <Rect x="0" y="0" width={width} height={height} fill={`url(#${idPrefix}Side)`} />
      </Svg>
    </View>
  );
}

/**
 * Carte "verre" : flou natif réel (contrairement à expo-blur, qui ne fait
 * jamais de vrai flou sur Android) posé derrière un voile blanc translucide,
 * avec bordure + ombre à deux niveaux — reproduit l'effet de la maquette.
 */
function GlassCard({ children, style, radius = 20 }) {
  return (
    <View style={[styles.glassShadow, { borderRadius: radius }, style]}>
      <View style={[styles.glassClip, { borderRadius: radius }]}>
        <BlurView style={StyleSheet.absoluteFill} blurType="light" blurAmount={18} reducedTransparencyFallbackColor="rgba(255,255,255,0.85)" />
        <View style={styles.glassTint} />
        <View style={styles.glassContent}>{children}</View>
      </View>
    </View>
  );
}

/**
 * Conteneur d'icône "duoton" : dégradé doux de la couleur d'accent vers
 * transparent, au lieu d'un simple carré à fond plat. Remplace l'usage de
 * `iconBox()` dans les écrans qui affichent des pictogrammes CvcIcon.
 */
function IconOrb({ accent, light, size = 44, radius, children }) {
  const r = radius ?? Math.round(size * 0.32);
  const base = light || '#FCE4D3';
  // Fond opaque (clair -> blanc chaud) et bordure fine : pas d'ombre Android,
  // qui se voyait à travers un fond translucide (petit carré gris derrière
  // l'icône) ni d'anneau partiel, qui ressemblait à un bord abîmé.
  return (
    <LinearGradient
      colors={[base, '#FFF9F4']}
      start={{ x: 0.15, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.orbFill, { width: size, height: size, borderRadius: r, borderColor: (accent || '#F26426') + '40' }]}
    >
      {children}
    </LinearGradient>
  );
}

/**
 * Fait apparaître son contenu en fondu + léger décalage vertical au montage.
 * Un seul enchaînement au chargement de l'écran, jamais répété au scroll —
 * volontairement discret (durée courte, pas de rebond).
 */
function FadeUp({ children, delay = 0, style }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const timer = Animated.timing(anim, {
      toValue: 1,
      duration: 360,
      delay,
      useNativeDriver: true,
    });
    timer.start();
    return () => timer.stop();
  }, [anim, delay]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Anneau de progression animé (ex: avancement d'une visite). Purement SVG,
 * aucune dépendance supplémentaire au-delà de react-native-svg déjà présent.
 */
function ProgressRing({ pct = 0, size = 56, strokeWidth = 6, accent, track = 'rgba(0,0,0,0.08)' }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = Animated.timing(anim, {
      toValue: Math.max(0, Math.min(100, pct)),
      duration: 700,
      useNativeDriver: false, // strokeDashoffset n'est pas pilotable par le native driver
    });
    timer.start();
    return () => timer.stop();
  }, [anim, pct]);

  const dashoffset = anim.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });

  return (
    <Svg width={size} height={size}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={track}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <AnimatedCircle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={accent}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${circumference}, ${circumference}`}
        strokeDashoffset={dashoffset}
        rotation="-90"
        originX={size / 2}
        originY={size / 2}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  orbFill: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  // Pas d'elevation Android : l'ombre se verrait à travers le verre
  // translucide (cadre gris). La profondeur vient de la bordure et du voile.
  glassShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  glassClip: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SUN ? 'rgba(22,21,15,0.22)' : 'rgba(22,21,15,0.09)',
  },
  glassTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SUN ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)',
  },
  glassContent: {
    position: 'relative',
  },
});

export { IconOrb, FadeUp, ProgressRing, GlassCard, AmbientBackground };
