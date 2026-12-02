/**
 * Météo du dossier : le résumé qu'on montre au client ou au chef. Un ciel
 * (beau temps → orage) et ses raisons, puis les indicateurs choisis, tous
 * calculés depuis la Mission. Toucher un chiffre ouvre la liste qui le compose ;
 * « Personnaliser » choisit les indicateurs, leur ordre et leurs objectifs ;
 * « Partager » donne le texte prêt à coller dans un courriel ou Teams.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { showToast } from './PremiumDialogs.js';
import { DEFAULT_WEATHER_PREFS, WEATHER_INDICATORS, computeWeather, moveIndicator, targetOf, toggleIndicator, weatherText } from './missionWeather.js';
import { chargerMeteo, enregistrerPrefsMeteo, lirePrefsMeteo } from './missionWeatherDb.js';

const TONES = Object.freeze({
  good: { bg: '#E7F3EB', fg: '#276B44', line: 'transparent' },
  warn: { bg: '#FCF1DF', fg: '#9A5F0C', line: 'transparent' },
  bad: { bg: '#FBE7E3', fg: '#A23B2A', line: 'transparent' },
  info: { bg: '#FFFFFF', fg: COLORS.ink, line: MISSION_COLORS.accentLine },
  idle: { bg: '#F4F6F5', fg: COLORS.inkSoft, line: 'transparent' },
});
const SKY_BG = Object.freeze({ sun: '#FFF6DF', partly: '#EEF4F8', rain: '#E9EEF3', storm: '#E6E4EE', idle: '#F4F6F5' });

function SkyIcon({ kind, size = 92 }) {
  const sun = (cx, cy, r) => (
    <G>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i * Math.PI) / 4;
        return <Line key={i} x1={cx + Math.cos(a) * (r + 5)} y1={cy + Math.sin(a) * (r + 5)} x2={cx + Math.cos(a) * (r + 11)} y2={cy + Math.sin(a) * (r + 11)} stroke="#F2B230" strokeWidth={3.2} strokeLinecap="round" />;
      })}
      <Circle cx={cx} cy={cy} r={r} fill="#F7C548" />
    </G>
  );
  const cloud = (dx, dy, fill) => <Path d={`M${18 + dx} ${66 + dy} a14 14 0 0 1 2-27.8 a19 19 0 0 1 36.4-5.4 a15 15 0 0 1 21.6 13.7 a10 10 0 0 1 -1 19.5 Z`} fill={fill} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {kind === 'sun' ? sun(50, 50, 20) : null}
      {kind === 'partly' ? <>{sun(36, 36, 15)}{cloud(8, 8, '#FFFFFF')}{cloud(8, 8, 'rgba(120,140,155,0.18)')}</> : null}
      {kind === 'rain' ? <>{cloud(0, 0, '#9FB0BE')}{[30, 48, 66].map((x) => <Line key={x} x1={x} y1={74} x2={x - 5} y2={88} stroke="#3A8FD6" strokeWidth={3.2} strokeLinecap="round" />)}</> : null}
      {kind === 'storm' ? <>{cloud(0, 0, '#6E7486')}<Path d="M52 64 L42 82 H52 L46 97 L64 74 H54 L60 64 Z" fill="#F7C548" /></> : null}
      {kind === 'idle' ? cloud(0, 4, '#D5DCD8') : null}
    </Svg>
  );
}

function IndicatorCard({ ind, width, onPress }) {
  const t = TONES[ind.tone] || TONES.info;
  const long = String(ind.display).length > 9;
  const target = ind.target;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${ind.label} : ${ind.display}. ${ind.detail || ''}. Toucher pour le détail`}
      style={({ pressed }) => ({ width, minHeight: 150, borderRadius: 18, padding: 16, gap: 6, backgroundColor: t.bg, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.85 : 1 })}>
      <Text style={{ color: t.fg, fontFamily: FONTS.bodySemi, fontSize: 12.5, letterSpacing: 0.8 }}>{ind.label.toUpperCase()}</Text>
      <Text numberOfLines={2} style={{ color: t.fg, fontFamily: FONTS.black, fontSize: long ? 22 : 40, lineHeight: long ? 28 : 46 }}>{ind.display}</Text>
      {ind.detail ? <Text numberOfLines={2} style={{ color: t.fg, fontFamily: FONTS.bodyMedium, fontSize: 13.5, opacity: 0.9 }}>{ind.detail}</Text> : null}
      {target ? <Text style={{ color: t.fg, fontFamily: FONTS.bodyMedium, fontSize: 12, opacity: 0.7 }}>objectif {target.kind === 'max' ? '≤' : '≥'} {target.value}{target.unit ? ` ${target.unit}` : ''}</Text> : null}
    </Pressable>
  );
}

export function MissionWeatherScreen({ route, navigation }) {
  const missionId = route?.params?.missionId;
  const [data, setData] = useState(null);
  const [prefs, setPrefs] = useState(() => lirePrefsMeteo(missionId));
  const [boxWidth, setBoxWidth] = useState(0);
  const [detailKey, setDetailKey] = useState(null);
  const [editing, setEditing] = useState(false);

  const reload = useCallback(async () => { if (missionId) setData(await chargerMeteo(missionId)); }, [missionId]);
  useEffect(() => { reload().catch((e) => Alert.alert('Météo indisponible', String(e?.message || e))); }, [reload]);

  const weather = useMemo(() => (data ? computeWeather(data, prefs) : null), [data, prefs]);
  const updatePrefs = (next) => { setPrefs(next); enregistrerPrefsMeteo(missionId, next); };

  const share = async () => {
    try { await Share.share({ message: weatherText(data?.mission?.label || data?.mission?.reference, weather) }); } catch (e) { Alert.alert('Partage impossible', String(e?.message || e)); }
  };

  if (!weather) {
    return <View style={[{ flex: 1 }, missionStyles.screen]}><Text style={{ padding: 20, color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium }}>Calcul de la météo…</Text></View>;
  }

  const cols = boxWidth >= 640 ? 2 : 1;
  const cardW = cols === 2 ? (boxWidth - 12) / 2 : boxWidth;
  const detail = detailKey ? weather.indicators[detailKey] : null;
  const visitCount = data.visits.length;

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 110, gap: 12 }} onLayout={(e) => setBoxWidth(Math.round(e.nativeEvent.layout.width - 24))}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 20, padding: 18, backgroundColor: SKY_BG[weather.sky.kind] }}
          accessible accessibilityLabel={`Météo du dossier : ${weather.sky.label}. ${weather.sky.reasons.join('. ')}`}>
          <SkyIcon kind={weather.sky.kind} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: COLORS.ink, fontFamily: FONTS.black, fontSize: 28 }}>{weather.sky.label}</Text>
            {weather.sky.reasons.slice(0, 3).map((r, i) => <Text key={i} numberOfLines={2} style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 14 }}>{r}</Text>)}
            <Text style={{ color: COLORS.inkFaint, fontFamily: FONTS.bodyMedium, fontSize: 12 }}>Calculée depuis {visitCount} visite{visitCount > 1 ? 's' : ''} et toutes les données de la Mission · aussi en tête du compte rendu</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {weather.shown.map((ind) => <IndicatorCard key={ind.key} ind={ind} width={cardW} onPress={() => setDetailKey(ind.key)} />)}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <SheetButton label="Personnaliser" icon="customize" tone="neutral" onPress={() => setEditing(true)} />
          <SheetButton label="Partager le résumé" icon="export" tone="neutral" onPress={share} />
        </View>
      </ScrollView>

      <BottomSheet visible={!!detail} onClose={() => setDetailKey(null)} title={detail ? `${detail.label} · ${detail.display}` : ''} subtitle={detail?.detail || ''}>
        {detail ? <View style={{ gap: 8 }}>
          {detail.items.length ? detail.items.slice(0, 40).map((it) => (
            <View key={it.id} style={{ borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: it.tone ? (TONES[it.tone] || TONES.info).bg : '#F7F9F8' }}>
              <Text style={{ color: COLORS.ink, fontFamily: FONTS.bodySemi, fontSize: 15 }}>{it.label}</Text>
              {it.meta ? <Text style={SHEET_TYPE.meta}>{it.meta}</Text> : null}
            </View>
          )) : <Text style={SHEET_TYPE.meta}>Rien à afficher pour l’instant.</Text>}
          {detail.items.length > 40 ? <Text style={SHEET_TYPE.meta}>… et {detail.items.length - 40} de plus.</Text> : null}
          {detail.route ? <SheetButton label="Ouvrir l’outil" icon="chevron-right" onPress={() => { setDetailKey(null); navigation.navigate(detail.route, { missionId }); }} /> : null}
        </View> : null}
      </BottomSheet>

      <BottomSheet visible={editing} onClose={() => setEditing(false)} title="Personnaliser la météo" subtitle="Indicateurs affichés, ordre et objectifs. Le ciel se calcule sur ceux affichés.">
        <View style={{ gap: 10 }}>
          {[...prefs.shown, ...WEATHER_INDICATORS.map((i) => i.key).filter((k) => !prefs.shown.includes(k))].map((key) => {
            const def = WEATHER_INDICATORS.find((i) => i.key === key);
            const on = prefs.shown.includes(key);
            const index = prefs.shown.indexOf(key);
            const target = targetOf(key, prefs);
            const step = key === 'progress' ? 5 : 1;
            return (
              <View key={key} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
                <SheetChip label={on ? `✓ ${def.label}` : def.label} active={on} onPress={() => updatePrefs(toggleIndicator(prefs, key))} accessibilityLabel={`${on ? 'Masquer' : 'Afficher'} ${def.label}`} />
                {on ? <>
                  <SheetChip label="↑" onPress={() => updatePrefs(moveIndicator(prefs, key, -1))} accessibilityLabel={`Monter ${def.label}`} />
                  <SheetChip label="↓" onPress={() => updatePrefs(moveIndicator(prefs, key, 1))} accessibilityLabel={`Descendre ${def.label}`} />
                  <Text style={SHEET_TYPE.meta}>{index + 1}</Text>
                </> : null}
                {on && target ? <>
                  <Text style={SHEET_TYPE.meta}>objectif {target.kind === 'max' ? '≤' : '≥'}</Text>
                  <SheetChip label="−" onPress={() => updatePrefs({ ...prefs, targets: { ...prefs.targets, [key]: Math.max(0, target.value - step) } })} accessibilityLabel={`Baisser l’objectif ${def.label}`} />
                  <Text style={{ color: COLORS.ink, fontFamily: FONTS.black, fontSize: 16, minWidth: 34, textAlign: 'center' }}>{target.value}{target.unit ? ` ${target.unit}` : ''}</Text>
                  <SheetChip label="+" onPress={() => updatePrefs({ ...prefs, targets: { ...prefs.targets, [key]: Math.min(key === 'progress' ? 100 : 999, target.value + step) } })} accessibilityLabel={`Monter l’objectif ${def.label}`} />
                </> : null}
              </View>
            );
          })}
          <SheetButton label="Revenir aux quatre indicateurs" icon="undo" tone="neutral" onPress={() => { updatePrefs({ ...DEFAULT_WEATHER_PREFS }); showToast('Météo remise par défaut'); }} />
        </View>
      </BottomSheet>
    </View>
  );
}
