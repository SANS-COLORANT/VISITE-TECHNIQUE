/**
 * Sortie de la visite : en un geste, à la fin de la visite — compte rendu PDF
 * de cette visite, modèle Word maison, texte pour courriel ou Teams, photos
 * renommées Site_Local_Constat_date, données propres (CSV) et lignes ajoutées
 * à « Mon tableau Excel ». S'ouvre après « Terminer la visite » ; aussi depuis
 * la Mission (choix de la visite ou de toute la Mission).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { BottomSheet } from './VisitKit.js';
import { SheetButton, SheetChip } from './missionSheetUi.js';
import { showToast } from './PremiumDialogs.js';
import { missionDate, missionLabel } from './missionLabels.js';
import { buildCleanTables, visitSummaryText } from './missionCleanData.js';
import { chargerDonneesPropres, exporterCsv, exporterPdfVisite, exporterPhotosRenommees, partagerTexteVisite } from './missionExportsDb.js';
import { listerModelesWord } from './missionFormsDb.js';
import { exporterRapportMissionPdf } from './missionReportExporter.js';
import { genererDepuisModeleWord } from './missionReportTemplateExporter.js';
import { ajouterAuTableau, listerMesTableaux, partagerCopie } from './missionMyTableDb.js';
import { aSuiviFroid, exporterCompteRenduFroid } from './missionFroidDb.js';

const visitTitle = (v) => `${v.visit_type ? missionLabel('visitType', v.visit_type) : 'Visite'} du ${missionDate(v.visit_date || v.started_at || v.created_at)}`;

function Tile({ icon, title, subtitle, state, onPress, width, disabled = false }) {
  const done = state && state !== 'busy';
  return (
    <Pressable onPress={onPress} disabled={disabled || state === 'busy'} accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle || ''}`}
      style={({ pressed }) => ({ width, minHeight: 112, borderRadius: 18, padding: 14, gap: 6, backgroundColor: done ? MISSION_COLORS.accentLight : '#FFFFFF',
        borderWidth: 1, borderColor: done ? MISSION_COLORS.accentLineStrong : MISSION_COLORS.accentLine, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? '#FFFFFF' : MISSION_COLORS.accentLight }}>
          <CvcIcon name={done ? 'check' : icon} size={20} color={MISSION_COLORS.accent} strokeWidth={2.1} />
        </View>
        <Text numberOfLines={2} style={{ flex: 1, color: COLORS.ink, fontFamily: FONTS.bodyBold, fontSize: 16 }}>{title}</Text>
      </View>
      <Text numberOfLines={2} style={{ color: done ? MISSION_COLORS.accent : COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 13 }}>
        {state === 'busy' ? 'Patiente…' : done ? state : subtitle}
      </Text>
    </Pressable>
  );
}

export function MissionVisitOutputsScreen({ route, navigation }) {
  const missionId = route?.params?.missionId;
  const justCompleted = !!route?.params?.justCompleted;
  const [visitId, setVisitId] = useState(route?.params?.visitId || null);
  const [source, setSource] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [tables, setTables] = useState([]);
  const [states, setStates] = useState({});
  const [textOpen, setTextOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const defaulted = useRef(route?.params?.visitId !== undefined);
  const [froid, setFroid] = useState(false);
  useEffect(() => {
    let vivant = true;
    if (missionId && visitId) aSuiviFroid(missionId, visitId).then((v) => { if (vivant) setFroid(v); }).catch(() => setFroid(false));
    else setFroid(false);
    return () => { vivant = false; };
  }, [missionId, visitId]);

  const reload = useCallback(async () => {
    const [data, tpl, tabs] = await Promise.all([chargerDonneesPropres(missionId), listerModelesWord().catch(() => []), listerMesTableaux().catch(() => [])]);
    setSource(data);
    setTemplates(tpl);
    setTables(tabs);
    if (!defaulted.current) {
      defaulted.current = true;
      const last = [...data.visits].reverse().find((v) => v.status === 'completed') || data.visits[data.visits.length - 1];
      setVisitId(last?.id || null);
    }
  }, [missionId]);
  // L'écran est remonté au retour d'un réglage (Mon tableau, Modèles Word) : listes à jour.
  useEffect(() => { if (missionId) reload().catch((e) => Alert.alert('Sorties indisponibles', String(e?.message || e))); }, [reload, missionId]);

  const tablesForScope = useMemo(() => (source ? buildCleanTables(source, { visitId }) : null), [source, visitId]);
  const text = useMemo(() => (source && visitId ? visitSummaryText(source, visitId) : ''), [source, visitId]);
  const visit = source?.visits.find((v) => v.id === visitId) || null;

  const act = async (key, fn, doneLabel) => {
    setStates((s) => ({ ...s, [key]: 'busy' }));
    try {
      const r = await fn();
      setStates((s) => ({ ...s, [key]: typeof doneLabel === 'function' ? doneLabel(r) : doneLabel }));
    } catch (e) {
      setStates((s) => ({ ...s, [key]: null }));
      Alert.alert('Sortie impossible', String(e?.message || e));
    }
  };

  const choose = (id) => { setVisitId(id); setStates({}); };

  if (!source || !tablesForScope) {
    return <View style={[{ flex: 1 }, missionStyles.screen]}><Text style={{ padding: 20, color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium }}>Préparation des sorties…</Text></View>;
  }

  const t = tablesForScope;
  const cols = width >= 640 ? 3 : width >= 420 ? 2 : 1;
  const tileW = cols > 1 ? (width - 10 * (cols - 1)) / cols : width;
  const scopeLabel = visit ? visitTitle(visit) : 'Toute la Mission';
  const summary = [
    `${t.points.rows.length} constat${t.points.rows.length > 1 ? 's' : ''}`,
    `${t.mesures.rows.length} mesure${t.mesures.rows.length > 1 ? 's' : ''}`,
    `${t.photos.rows.length} photo${t.photos.rows.length > 1 ? 's' : ''}`,
  ].join(' · ');
  const recentVisits = [...source.visits].reverse().slice(0, 6);
  const pdfLoader = () => (visitId ? exporterPdfVisite(missionId, visitId) : exporterRapportMissionPdf(missionId));

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 110, gap: 12 }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width - 24))}>
        <View style={{ borderRadius: 20, padding: 18, gap: 4, backgroundColor: justCompleted ? MISSION_COLORS.accentLight : '#FFFFFF', borderWidth: 1, borderColor: MISSION_COLORS.accentLine }}>
          {justCompleted ? <Text style={{ color: MISSION_COLORS.accent, fontFamily: FONTS.bodySemi, fontSize: 13, letterSpacing: 0.8 }}>VISITE TERMINÉE</Text> : null}
          <Text style={{ color: COLORS.ink, fontFamily: FONTS.black, fontSize: 24 }}>{scopeLabel}</Text>
          <Text style={{ color: COLORS.inkSoft, fontFamily: FONTS.bodyMedium, fontSize: 14 }}>{[source.mission.label || source.mission.reference, visit?.site_name, summary].filter(Boolean).join(' · ')}</Text>
        </View>

        {!justCompleted && source.visits.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {recentVisits.map((v) => <SheetChip key={v.id} label={visitTitle(v)} active={v.id === visitId} onPress={() => choose(v.id)} />)}
            <SheetChip label="Toute la Mission" active={!visitId} onPress={() => choose(null)} />
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Tile width={tileW} icon="document" title={visitId ? 'Compte rendu PDF' : 'Rapport PDF'} subtitle={visitId ? 'Cette visite seule, avec ses photos' : 'Le rapport complet de la Mission'}
            state={states.pdf} onPress={() => act('pdf', pdfLoader, (r) => `Partagé · ${r?.name || 'PDF'}`)} />
          {templates.slice(0, 3).map((tpl) => (
            <Tile key={tpl.id} width={tileW} icon="edit" title={tpl.label} subtitle={visitId ? 'Mon modèle Word, rempli avec cette visite' : 'Mon modèle Word, rempli avec la Mission'}
              state={states[`w-${tpl.id}`]} onPress={() => act(`w-${tpl.id}`, () => genererDepuisModeleWord(tpl.id, missionId, { visitId }), (r) => `Partagé · ${r?.name || 'Word'}`)} />
          ))}
          {!templates.length ? <Tile width={tileW} icon="edit" title="Mon modèle Word" subtitle="Importer un .docx à balises {{…}}" onPress={() => navigation.navigate('MissionReportTemplates', { missionId })} /> : null}
          {visitId && froid ? <Tile width={tileW} icon="document" title="Compte rendu réseau de froid" subtitle="Word E&S, photos sous leur ouvrage"
            state={states.froid} onPress={() => act('froid', () => exporterCompteRenduFroid(missionId, visitId), (r) => (r?.aVerifier?.length ? `Partagé · ${r.aVerifier.length} point(s) à vérifier` : `Partagé · ${r?.name || 'Word'}`))} /> : null}
          {visitId ? <Tile width={tileW} icon="note" title="Texte courriel ou Teams" subtitle="Résumé propre à coller" state={states.text} onPress={() => setTextOpen(true)} /> : null}
          <Tile width={tileW} icon="camera" title="Photos renommées" subtitle={`${t.photos.rows.length} photo${t.photos.rows.length > 1 ? 's' : ''} · Site_Local_Constat_date`} disabled={!t.photos.rows.length}
            state={states.photos} onPress={() => act('photos', () => exporterPhotosRenommees(missionId, { visitId }), (r) => `${r.count} photo${r.count > 1 ? 's' : ''} partagée${r.count > 1 ? 's' : ''}`)} />
          <Tile width={tileW} icon="download" title="Données propres (CSV)" subtitle="Excel, Power BI, Access, SharePoint" state={states.csv}
            onPress={() => act('csv', () => exporterCsv(missionId, { visitId }), (r) => `Partagé · ${r?.name || 'ZIP'}`)} />
          {tables.map((tab) => (
            <Tile key={tab.id} width={tileW} icon="grid" title={`Ajouter à « ${tab.label} »`} subtitle="Mon tableau Excel, mise en forme gardée" state={states[`x-${tab.id}`]}
              onPress={() => act(`x-${tab.id}`, async () => {
                const r = await ajouterAuTableau(tab.id, missionId, { visitId });
                showToast(`${r.added} ajoutée${r.added > 1 ? 's' : ''}, ${r.updated} mise${r.updated > 1 ? 's' : ''} à jour`, { title: tab.label, action: { label: 'Partager', onPress: () => partagerCopie(tab.id, missionId, source.mission.label).catch((e) => Alert.alert('Partage impossible', String(e?.message || e))) } });
                return r;
              }, (r) => `${r.added} ligne${r.added > 1 ? 's' : ''} ajoutée${r.added > 1 ? 's' : ''}${r.updated ? `, ${r.updated} à jour` : ''}`)} />
          ))}
          <Tile width={tileW} icon="grid" title={tables.length ? 'Mes tableaux Excel' : 'Mon tableau Excel'} subtitle={tables.length ? 'Partager, associer, reprendre une version' : 'Importer mon classeur de suivi une fois'}
            onPress={() => navigation.navigate('MissionMyTables', { missionId, visitId })} />
        </View>

        <SheetButton label="Terminé" icon="check" tone="neutral" onPress={() => navigation.goBack()} />
      </ScrollView>

      <BottomSheet visible={textOpen} onClose={() => setTextOpen(false)} title="Texte courriel ou Teams" subtitle="Le partage propose aussi « Copier ».">
        <View style={{ gap: 12 }}>
          <View style={{ borderRadius: 14, padding: 14, backgroundColor: '#F7F9F8', borderWidth: 1, borderColor: MISSION_COLORS.accentLine }}>
            <Text selectable style={{ color: COLORS.ink, fontFamily: FONTS.bodyMedium, fontSize: 14, lineHeight: 21 }}>{text}</Text>
          </View>
          <SheetButton label="Partager le texte" icon="export" onPress={() => act('text', async () => { await partagerTexteVisite(missionId, visitId); setTextOpen(false); }, 'Texte partagé')} />
        </View>
      </BottomSheet>
    </View>
  );
}
