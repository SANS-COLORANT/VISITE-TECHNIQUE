/**
 * Feuille « Vocabulaire » : niveaux et zones, objets, états.
 * Toucher une valeur la modifie sur place (nom, pictogramme, couleur), la masque
 * ou la remet. Ajouter crée une valeur. Portée : cette Mission ou partout.
 * Rien n'est effacé des données : une valeur masquée reste lisible là où elle sert.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS } from './missionTheme.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetChip } from './missionSheetUi.js';
import { BUILTIN_OBJECT_STATES, VOCABULARY_COLORS, VOCABULARY_ICONS, VOCABULARY_KINDS, colorHex, vocabularySlug } from './missionVocabulary.js';
import { compterUsageVocabulaire, enregistrerVocabulaire, oublierVocabulaire, vocabulaireMission } from './missionVocabularyDb.js';
import { MISSION_LOCATION_KINDS } from './missionStructureDb.js';
import { showToast } from './PremiumDialogs.js';

export const VOCABULARY_BUILTINS = Object.freeze({
  location_kind: MISSION_LOCATION_KINDS,
  object_type: [],
  object_state: BUILTIN_OBJECT_STATES,
});

const inputStyle = { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: MISSION_COLORS.accentLine, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: COLORS.ink, fontSize: 15, fontFamily: FONTS.bodyMedium };

function Swatch({ color, selected, onPress, label }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
      style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: selected ? 3 : 1, borderColor: selected ? MISSION_COLORS.accentStrong : MISSION_COLORS.accentLine }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color }} />
    </TouchableOpacity>
  );
}

export function MissionVocabularySheet({ visible, onClose, missionId, missionType = null, initialKind = 'location_kind', onChanged }) {
  const [kind, setKind] = useState(initialKind);
  const [scope, setScope] = useState('mission');
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ label: '', icon: null, color: null });
  const [newLabel, setNewLabel] = useState('');
  const kindDef = VOCABULARY_KINDS.find((k) => k.key === kind) || VOCABULARY_KINDS[0];

  useEffect(() => { if (visible) setKind(initialKind); }, [visible, initialKind]);

  const reload = useCallback(async () => {
    setItems(await vocabulaireMission({ missionId, missionType, kind, builtins: VOCABULARY_BUILTINS[kind], includeHidden: true }));
  }, [missionId, missionType, kind]);
  useEffect(() => { if (visible) reload().catch(() => setItems([])); }, [visible, reload]);

  const changed = async (message) => {
    await reload();
    onChanged?.();
    if (message) showToast(message, { tone: 'success' });
  };

  const open = (item) => {
    if (editing === item.key) { setEditing(null); return; }
    setEditing(item.key);
    setDraft({ label: item.label, icon: item.icon, color: item.color });
  };

  const save = async (item, patch = {}) => {
    try {
      const next = { ...draft, ...patch };
      await enregistrerVocabulaire({ scope, missionId, kind, key: item.key, label: next.label || item.label, icon: next.icon, color: next.color, archived: patch.archived ?? item.hidden });
      await changed(patch.archived === true ? `« ${item.label} » masqué` : patch.archived === false ? `« ${item.label} » remis` : 'Enregistré');
    } catch (e) { Alert.alert('Non enregistré', String(e?.message || e)); }
  };

  const hide = async (item) => {
    const used = await compterUsageVocabulaire({ missionId, kind, key: item.key }).catch(() => 0);
    const run = () => save(item, { archived: true });
    if (used) {
      Alert.alert(`Masquer « ${item.label} » ?`, `${used} élément(s) le portent déjà et le garderont, lisible. Il ne sera simplement plus proposé.`, [
        { text: 'Annuler', style: 'cancel' }, { text: 'Masquer', onPress: run },
      ]);
    } else run();
  };

  const forget = async (item) => {
    await oublierVocabulaire(item.rowId).catch(() => {});
    setEditing(null);
    await changed(item.builtin ? 'Libellé d’origine repris' : `« ${item.label} » retiré`);
  };

  const add = async () => {
    const label = newLabel.trim();
    if (!label) return;
    try {
      const key = vocabularySlug(label, items.map((i) => i.key));
      await enregistrerVocabulaire({ scope, missionId, kind, key, label, color: kind === 'object_state' ? 'progress' : null, sortOrder: items.length });
      setNewLabel('');
      await changed(`« ${label} » ajouté`);
    } catch (e) { Alert.alert('Non ajouté', String(e?.message || e)); }
  };

  const visibleCount = useMemo(() => items.filter((i) => !i.hidden).length, [items]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Vocabulaire de la Mission" subtitle="Nomme les choses comme sur ton terrain. Rien n’est effacé.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        {VOCABULARY_KINDS.map((k) => <SheetChip key={k.key} label={k.label} active={kind === k.key} onPress={() => { setKind(k.key); setEditing(null); }} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
        <SheetChip label="Cette Mission" icon="pin" active={scope === 'mission'} onPress={() => setScope('mission')} />
        <SheetChip label="Partout" icon="layout" active={scope === 'global'} onPress={() => setScope('global')} />
      </View>
      <Text style={[SHEET_TYPE.meta, { marginBottom: 12 }]}>{scope === 'mission' ? 'Les changements ne valent que pour cette Mission.' : 'Les changements valent pour toutes les Missions (sauf réglage propre à une Mission).'} · {visibleCount} proposé(s)</Text>

      {items.map((item) => {
        const open_ = editing === item.key;
        return (
          <View key={item.key} style={{ borderWidth: 1, borderColor: open_ ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, borderRadius: 16, marginBottom: 8, backgroundColor: '#FFFFFF', opacity: item.hidden ? 0.6 : 1 }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Modifier ${item.label}`} onPress={() => open(item)} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 }}>
              <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: item.color ? colorHex(item.color) : MISSION_COLORS.accentSoft }}>
                <CvcIcon name={item.icon || (kind === 'object_state' ? 'flag' : kind === 'object_type' ? 'equipment' : 'local')} size={18} color={item.color ? '#FFFFFF' : MISSION_COLORS.accentDark} strokeWidth={2.1} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={SHEET_TYPE.bodyStrong} numberOfLines={1}>{item.label}</Text>
                <Text style={SHEET_TYPE.meta} numberOfLines={1}>{item.hidden ? 'Masqué' : item.custom ? 'Créé par toi' : item.source === 'recipe' ? 'Proposé pour ce type de Mission' : item.source === 'builtin' ? 'D’origine' : item.source === 'mission' ? 'Modifié pour cette Mission' : 'Modifié partout'}</Text>
              </View>
              <CvcIcon name={open_ ? 'chevron-up' : 'edit'} size={18} color={MISSION_COLORS.accent} strokeWidth={2.1} />
            </TouchableOpacity>
            {open_ ? (
              <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 10 }}>
                <TextInput value={draft.label} onChangeText={(v) => setDraft((d) => ({ ...d, label: v }))} onSubmitEditing={() => save(item)} style={inputStyle} accessibilityLabel="Nom" />
                <Text style={SHEET_TYPE.label}>Pictogramme</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {VOCABULARY_ICONS.map((icon) => (
                    <TouchableOpacity key={icon} accessibilityRole="button" accessibilityLabel={`Pictogramme ${icon}`} accessibilityState={{ selected: draft.icon === icon }} onPress={() => setDraft((d) => ({ ...d, icon }))}
                      style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: draft.icon === icon ? 2 : 1, borderColor: draft.icon === icon ? MISSION_COLORS.accent : MISSION_COLORS.accentLine, backgroundColor: draft.icon === icon ? MISSION_COLORS.accentLight : '#FFFFFF' }}>
                      <CvcIcon name={icon} size={20} color={MISSION_COLORS.accentDark} strokeWidth={2} />
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={SHEET_TYPE.label}>Couleur</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {VOCABULARY_COLORS.map((c) => <Swatch key={c.key} color={c.hex} label={c.label} selected={draft.color === c.key} onPress={() => setDraft((d) => ({ ...d, color: c.key }))} />)}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <SheetButton label="Enregistrer" icon="check" onPress={() => save(item)} />
                  {item.hidden
                    ? <SheetButton label="Remettre" icon="eye" tone="neutral" onPress={() => save(item, { archived: false })} />
                    : <SheetButton label="Masquer" icon="eye-off" tone="neutral" onPress={() => hide(item)} />}
                  {item.rowId && item.source === scope ? <SheetButton label={item.builtin ? 'Libellé d’origine' : 'Retirer'} icon="undo" tone="neutral" onPress={() => forget(item)} /> : null}
                </View>
              </View>
            ) : null}
          </View>
        );
      })}

      <Text style={[SHEET_TYPE.label, { marginTop: 12, marginBottom: 6 }]}>Ajouter un {kindDef.single}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput value={newLabel} onChangeText={setNewLabel} onSubmitEditing={add} placeholder={kindDef.example} placeholderTextColor={COLORS.inkFaint} style={[inputStyle, { flex: 1 }]} accessibilityLabel={`Nouveau ${kindDef.single}`} />
        <SheetButton label="Ajouter" icon="plus" onPress={add} disabled={!newLabel.trim()} />
      </View>
    </BottomSheet>
  );
}
