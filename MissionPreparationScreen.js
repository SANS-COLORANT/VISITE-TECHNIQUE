/**
 * Préparer la visite : à lire au bureau avant de partir. Contacts et accès,
 * documents à demander, réserves ouvertes, ce qui est resté à faire la
 * dernière fois, fiches à faire, ce qui est souvent oublié sur ce type de
 * Mission. Rien n'est modifié ; le texte se partage (courriel, Teams).
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FONTS } from './styles.js';
import { missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { ButtonGlow } from './ButtonGlow.js';
import { missionSheetStore } from './missionSheetStore.js';
import { textePreparation } from './missionPreparation.js';
import { lirePreparationVisite, listerSitesPreparation } from './missionPreparationDb.js';
import { SHEET_TYPE, SheetCard, SheetChip, SheetEmptyLine, SheetErgoProvider, SheetRow } from './missionSheetUi.js';

const errorText = (e) => String(e?.message || e || 'Erreur inconnue');
const ICONES = { contacts: 'location', documents: 'document', points: 'flag', derniere: 'clock', fiches: 'control', souvent: 'warning', photos: 'camera' };

export function MissionPreparationScreen({ route }) {
  const missionId = route?.params?.missionId || null;
  const gloves = useMemo(() => missionSheetStore.getGloves(), []);
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState(route?.params?.siteId || null);
  const [prep, setPrep] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!missionId) return;
    listerSitesPreparation(missionId).then((list) => {
      setSites(list);
      if (!route?.params?.siteId && list.length) setSiteId(list[0].id);
      if (!list.length) setSiteId(null);
    }).catch(() => setSites([]));
  }, [missionId, route?.params?.siteId]);

  const charger = useCallback(async () => {
    if (!missionId) return;
    setLoading(true);
    try { setPrep(await lirePreparationVisite(missionId, siteId)); }
    catch (e) { Alert.alert('Préparation indisponible', errorText(e)); }
    finally { setLoading(false); }
  }, [missionId, siteId]);
  useEffect(() => { charger(); }, [charger]);

  const partager = () => Share.share({ message: textePreparation(prep), title: 'Préparer la visite' }).catch(() => {});

  return (
    <SheetErgoProvider gloves={gloves}>
      <View style={[{ flex: 1 }, missionStyles.screen]}>
        <ScrollView contentContainerStyle={s.content}>
          <Text style={[SHEET_TYPE.meta, { paddingHorizontal: 4 }]}>À lire avant de partir : tout ce que l’app sait déjà de ce site et de ce type de Mission. Rien n’est modifié.</Text>
          {sites.length > 1 ? (
            <View style={s.wrap}>
              {sites.map((site) => <SheetChip key={site.id} label={site.name} active={siteId === site.id} onPress={() => setSiteId(site.id)} />)}
            </View>
          ) : null}
          {loading && !prep ? <Text style={SHEET_TYPE.meta}>Préparation…</Text> : null}
          {prep && !prep.sections.length ? (
            <SheetCard title="Rien de particulier" icon="check"><SheetEmptyLine icon="check" text="Aucun document attendu, aucune réserve ouverte, rien resté à faire la dernière fois." /></SheetCard>
          ) : null}
          {(prep?.sections || []).map((section) => (
            <SheetCard key={section.key} title={section.titre} icon={ICONES[section.key] || 'document'} count={section.items.length} countTone={section.items.some((i) => i.tone === 'danger') ? 'danger' : ['contacts', 'souvent', 'photos'].includes(section.key) ? 'accent' : 'warning'}>
              {section.items.map((item, index) => (
                <SheetRow key={`${section.key}-${index}`} icon={ICONES[section.key] || 'document'} iconTone={item.tone === 'danger' ? 'danger' : item.tone === 'warning' ? 'warning' : 'info'} title={item.label} meta={item.detail || null} last={index === section.items.length - 1} />
              ))}
            </SheetCard>
          ))}
          {prep ? (
            <TouchableOpacity accessibilityRole="button" onPress={partager} style={s.primary}>
              <ButtonGlow tone="mission" radius={17} />
              <CvcIcon name="export" size={20} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={s.primaryText}>Partager la préparation</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </View>
    </SheetErgoProvider>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 132, gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  primary: { minHeight: 54, borderRadius: 17, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  primaryText: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 15.5 },
});
