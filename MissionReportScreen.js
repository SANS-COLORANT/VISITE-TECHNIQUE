import React, { useCallback, useEffect, useState } from 'react';
import { KeyboardOverlay } from './keyboardInset.js';
import { Alert, FlatList, Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MetraSpinner as ActivityIndicator } from './MetraSpinner.js';
import { styles, COLORS, FONTS, CIBLE_MIN } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import {
  ajouterSectionRapportMission,
  initialiserRapportMission,
  modifierSectionRapportMission,
  supprimerSectionRapportMission,
} from './missionReportDb.js';
import { apercuRapportMission, controlerRapportMission, exporterInformationsManquantes, exporterRapportMissionDocx, exporterRapportMissionPdf } from './missionReportExporter.js';
import { ButtonGlow } from './ButtonGlow.js';
import { EmptyState } from './EmptyState.js';
import { showToast } from './PremiumDialogs.js';

function parseBlocks(section) {
  try {
    const parsed = JSON.parse(section?.content_json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Boutons d'action : sur deux lignes si besoin, jamais de libellé coupé en deux.
const BOUTON = { flex: 0, flexGrow: 1, flexBasis: 150, minWidth: 150 };

function SectionPreview({ section }) {
  const blocks = parseBlocks(section);
  const tableCount = blocks.filter((b) => b.type === 'table').length;
  const rowCount = blocks.reduce((sum, b) => sum + (Array.isArray(b.rows) ? b.rows.length : 0), 0);
  return <View style={{ marginTop: 7 }}>
    {tableCount ? <Text style={{ color: COLORS.inkFaint, fontSize: 12 }}>{tableCount} tableau(x) · {rowCount} ligne(s) issus des données structurées</Text> : null}
    {section.content_text ? <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 5 }} numberOfLines={3}>{section.content_text}</Text> : null}
  </View>;
}

export function MissionReportScreen({ navigation, route }) {
  const missionId = route?.params?.missionId;
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [editing, setEditing] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftText, setDraftText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (forceRefresh = false) => {
    if (!missionId) return;
    setLoading(true);
    try {
      setReport(await initialiserRapportMission(missionId, { forceRefresh }));
    } catch (e) {
      Alert.alert('Rapport indisponible', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }, [missionId]);

  useEffect(() => { load(false); }, [load]);

  const openEdit = (section) => {
    setEditing(section);
    setDraftTitle(section.title || '');
    setDraftText(section.content_text || '');
  };

  const saveEdit = async () => {
    if (!editing?.id) return;
    await modifierSectionRapportMission(editing.id, { title: draftTitle, contentText: draftText });
    setEditing(null);
    await load(false);
  };

  const toggle = async (section) => {
    await modifierSectionRapportMission(section.id, { hidden: !Number(section.hidden) });
    await load(false);
  };

  const move = async (section, delta) => {
    const all = report?.sections || [];
    const index = all.findIndex((item) => item.id === section.id);
    const other = all[index + delta];
    if (!other) return;
    const a = Number(section.sort_order || index);
    const b = Number(other.sort_order || index + delta);
    await modifierSectionRapportMission(section.id, { sortOrder: b });
    await modifierSectionRapportMission(other.id, { sortOrder: a });
    await load(false);
  };

  const addSection = async () => {
    if (!report?.profile?.id) return;
    const id = await ajouterSectionRapportMission({
      missionId,
      profileId: report.profile.id,
      title: 'Nouvelle section',
      contentText: '',
      sortOrder: (report.sections?.length || 0) + 10,
    });
    await load(false);
    const next = (await initialiserRapportMission(missionId)).sections.find((s) => s.id === id);
    if (next) openEdit(next);
  };

  const remove = (section) => {
    Alert.alert('Supprimer cette section ?', 'Les données techniques sources ne seront pas supprimées.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await supprimerSectionRapportMission(section.id);
          await load(false);
        },
      },
    ]);
  };

  const exportFile = async (format) => {
    if (busy) return;
    setBusy(true);
    try {
      let out = null;
      if (format === 'manquants') out = { manquants: await exporterInformationsManquantes(missionId) };
      else if (format === 'pdf') out = await exporterRapportMissionPdf(missionId);
      else out = await exporterRapportMissionDocx(missionId);
      const n = out?.manquants?.count || 0;
      if (format !== 'manquants' && n) showToast(`${n} information(s) manquante(s), rangée(s) dans un classeur à part. Rien n’est écrit dans le rapport.`, { title: 'Informations manquantes', tone: 'neutral', duration: 4500 });
    } catch (e) {
      Alert.alert('Export impossible', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const controler = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await controlerRapportMission(missionId);
      const lignes = [
        `${r.controles} valeur(s) contrôlée(s) contre les données de la Mission.`,
        r.ecarts.length ? `${r.ecarts.length} valeur(s) absente(s) du rapport :` : 'Toutes les valeurs sont dans le rapport.',
        ...r.ecarts.slice(0, 6).map((e) => `· ${e.section} : ${[e.ligne, e.valeur].filter(Boolean).join(' → ')}`),
        r.ecarts.length > 6 ? `· et ${r.ecarts.length - 6} autre(s)` : null,
        r.interdits.length ? `${r.interdits.length} formulation(s) à revoir :` : null,
        ...r.interdits.slice(0, 4).map((i) => `· ${i.section} : ${i.motif}`),
        r.ecarts.length ? 'Une section retouchée garde son texte : « Actualiser » la remet aux données.' : null,
      ].filter(Boolean);
      Alert.alert(r.ecarts.length || r.interdits.length ? 'Écarts entre données et rapport' : 'Rapport conforme aux données', lignes.join('\n'));
    } catch (e) {
      Alert.alert('Contrôle impossible', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !report) {
    return <View style={styles.center}><ActivityIndicator color={MISSION_COLORS.accent} /><Text style={{ marginTop: 8, color: COLORS.muted }}>Préparation du rapport…</Text></View>;
  }

  return <View style={{ flex: 1, backgroundColor: 'transparent' }}>
    <FlatList
      data={report?.sections || []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
      ListHeaderComponent={<View>
        <Text style={[styles.sectionTitle, missionStyles.title]}>{report?.profile?.label || 'Rapport Mission'}</Text>
        <Text style={{ color: COLORS.inkSoft, fontSize: 12, lineHeight: 17, marginBottom: 12 }}>
          Le rapport est une présentation des données structurées. Vous pouvez modifier les titres, ajouter du texte, masquer ou déplacer les sections sans altérer les constats, mesures, actions et essais d’origine.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, BOUTON]} onPress={addSection}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>＋ Section</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, BOUTON]} onPress={() => load(true)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Actualiser</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, BOUTON]} disabled={busy} onPress={async () => { try { await apercuRapportMission(missionId); } catch (e) { Alert.alert('Aperçu impossible', String(e?.message || e)); } }}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Aperçu</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, BOUTON]} disabled={busy} onPress={controler} accessibilityLabel="Contrôler le rapport contre les données de la Mission"><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Contrôler</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, BOUTON]} disabled={busy} onPress={() => exportFile('manquants')} accessibilityLabel="Informations manquantes, classeur à part du rapport"><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Manquants</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton, BOUTON]} disabled={busy} onPress={() => exportFile('docx')}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Word</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton, BOUTON]} disabled={busy} onPress={() => exportFile('pdf')}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>{busy ? 'Export…' : 'PDF'}</Text></TouchableOpacity>
        </View>
      </View>}
      renderItem={({ item, index }) => {
        const hidden = Number(item.hidden) === 1;
        return <View style={[missionStyles.card, { marginBottom: 10, opacity: hidden ? 0.48 : 1 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: MISSION_COLORS.accentStrong, fontFamily: FONTS.black, fontSize: 12.5 }}>{item.title || 'Section'}</Text>
              <Text style={{ color: COLORS.inkFaint, fontSize: 12, marginTop: 2 }}>{item.source_type === 'edited' ? 'MODIFIÉE' : 'GÉNÉRÉE DEPUIS LES DONNÉES'}</Text>
              <SectionPreview section={item} />
            </View>
            <TouchableOpacity onPress={() => openEdit(item)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding: 6 }}><Text style={{ color: MISSION_COLORS.accent, fontFamily: FONTS.black }}>Modifier</Text></TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 9, gap: 7 }}>
            <TouchableOpacity onPress={() => move(item, -1)} disabled={index === 0} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding: 10 }}><CvcIcon name="chevron-up" size={20} color={index === 0 ? COLORS.inkFaint : COLORS.inkSoft} /></TouchableOpacity>
            <TouchableOpacity onPress={() => move(item, 1)} disabled={index === (report?.sections?.length || 1) - 1} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding: 10 }}><CvcIcon name="chevron-down" size={20} color={COLORS.inkSoft} /></TouchableOpacity>
            <TouchableOpacity onPress={() => toggle(item)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding: 6 }}><Text style={{ color: COLORS.inkSoft }}>{hidden ? 'Afficher' : 'Masquer'}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => remove(item)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding: 6 }}><Text style={{ color: '#8B3A3A' }}>Supprimer</Text></TouchableOpacity>
          </View>
        </View>;
      }}
      ListEmptyComponent={<EmptyState compact icon="document" title="Aucune section." message="Utilisez « Actualiser les données »." />}
    />

    <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
      <KeyboardOverlay><View style={[styles.modalSheet, missionStyles.modalSheet]}>
        <Text style={[styles.modalTitle, missionStyles.title]}>Modifier la section</Text>
        <TextInput style={[styles.input, missionStyles.input]} value={draftTitle} onChangeText={setDraftTitle} placeholder="Titre" />
        <TextInput
          style={[styles.input, missionStyles.input, { marginTop: 9, minHeight: 150, textAlignVertical: 'top' }]}
          value={draftText}
          onChangeText={setDraftText}
          multiline
          placeholder="Texte rédactionnel libre / analyse / conclusion de cette section"
        />
        <Text style={{ color: COLORS.inkFaint, fontSize: 12, lineHeight: 17, marginTop: 7 }}>
          Les tableaux issus des mesures, points, actions ou scénarios restent liés aux données structurées. Modifiez ces données à leur source pour conserver une seule vérité.
        </Text>
        <View style={styles.modalActions}>
          <TouchableOpacity style={[styles.btnSecondary, missionStyles.secondaryButton]} onPress={() => setEditing(null)}><Text style={[styles.btnSecondaryText, missionStyles.secondaryButtonText]}>Annuler</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btnPrimary, missionStyles.primaryButton]} onPress={saveEdit}><ButtonGlow tone="mission" /><Text style={[styles.btnPrimaryText, missionStyles.primaryButtonText]}>Enregistrer</Text></TouchableOpacity>
        </View>
      </View></KeyboardOverlay>
    </Modal>
  </View>;
}
