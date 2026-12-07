/**
 * Dossier Mission : bloc « Reste à faire » et feuille « Ce qu'il ne faut pas
 * oublier ». Le bloc reprend ce qui manque au dossier (fiches, constats,
 * photos, documents, sites) et ce qui restait ouvert à la dernière fin de
 * visite. La feuille règle la liste du métier pour cette Mission ou partout.
 * Rien n'est bloquant.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Switch, Text, TouchableOpacity, View } from 'react-native';
import { CIBLE_MIN, FONTS } from './styles.js';
import { MISSION_COLORS } from './missionTheme.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TONES, SHEET_TYPE, SheetCard, SheetChip, SheetEmptyLine, SheetRow } from './missionSheetUi.js';
import { destinationOubli, OUBLI_FAMILLES } from './missionOublis.js';
import { cleOubli } from './missionOublisQueries.js';
import { changerRegleOubli, lireReglesOubliMission, listerResteAFaireMission, retablirRegleOubli } from './missionVisitQualityDb.js';
import { showToast } from './PremiumDialogs.js';

const ICONES = { visite: 'clock', photos: 'camera', valeurs: 'gauge', lieux: 'location', constats: 'edit', documents: 'document', suivi: 'flag' };
const SOURCE = { metier: 'liste du métier', partout: 'réglé pour toutes les Missions', mission: 'réglé pour cette Mission' };
const familleLabel = (key) => (OUBLI_FAMILLES.find((f) => f.key === key) || { label: 'Suivi' }).label;

/** « Aller » depuis le dossier : un local ou une photo d'ensemble passe par la visite d'origine. */
function aller(navigation, item, missionId) {
  const dest = destinationOubli(item, { missionId, visitId: item.visit_id || null });
  if (!dest) return false;
  if (dest.route) { navigation.navigate(dest.route, dest.params); return true; }
  if (item.visit_id) {
    navigation.navigate('MissionVisit', { missionId, visitId: item.visit_id, locationId: dest.context?.locationId || undefined });
    return true;
  }
  return false;
}

export function ResteAFaireBlock({ navigation, missionId, missionType, refreshKey = 0 }) {
  const [items, setItems] = useState(null);
  const [sheet, setSheet] = useState(null); // 'liste' | 'regles'

  const reload = useCallback(async () => {
    if (!missionId) return;
    try { setItems(await listerResteAFaireMission(missionId)); } catch { setItems([]); }
  }, [missionId]);
  useEffect(() => { reload(); }, [reload, refreshKey]);

  if (items == null) return null;
  const warnings = items.filter((i) => i.severity === 'warning').length;
  const apercu = items.slice(0, 4);

  return (
    <>
      <SheetCard
        title="Reste à faire"
        icon="list"
        count={items.length || null}
        countTone={warnings ? 'warning' : 'accent'}
        action={{ label: items.length > apercu.length ? 'Tout voir' : 'Régler', onPress: () => setSheet(items.length > apercu.length ? 'liste' : 'regles') }}
      >
        {!items.length ? <SheetEmptyLine text="Rien d’oublié d’après la liste de ce métier." actionLabel="Régler la liste" onAction={() => setSheet('regles')} /> : null}
        {apercu.map((item, index) => (
          <SheetRow
            key={cleOubli(item)}
            icon={ICONES[item.famille] || 'flag'}
            iconTone={item.severity === 'warning' ? 'warning' : 'accent'}
            title={item.label}
            meta={item.message}
            last={index === apercu.length - 1}
            onPress={destinationOubli(item, { missionId, visitId: item.visit_id || null }) ? () => aller(navigation, item, missionId) : null}
            accessibilityLabel={`${item.label}. ${item.message || ''}`}
          />
        ))}
      </SheetCard>
      <ResteAFaireSheet visible={sheet === 'liste'} onClose={() => setSheet(null)} items={items} onRegles={() => setSheet('regles')} onOpen={(item) => { setSheet(null); aller(navigation, item, missionId); }} missionId={missionId} />
      <ReglesOubliSheet visible={sheet === 'regles'} onClose={() => { setSheet(null); reload(); }} missionId={missionId} missionType={missionType} />
    </>
  );
}

function ResteAFaireSheet({ visible, onClose, items, onOpen, onRegles, missionId }) {
  const familles = [...new Set(items.map((i) => i.famille || 'suivi'))];
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Reste à faire" subtitle="Ce qui manque au dossier et ce qui restait ouvert à la dernière visite.">
      {familles.map((famille) => {
        const rows = items.filter((i) => (i.famille || 'suivi') === famille);
        return (
          <View key={famille} style={{ marginBottom: 10 }}>
            <Text style={[SHEET_TYPE.label, { marginBottom: 4 }]}>{familleLabel(famille)} · {rows.length}</Text>
            {rows.map((item, index) => (
              <SheetRow
                key={cleOubli(item)}
                icon={ICONES[item.famille] || 'flag'}
                iconTone={item.severity === 'warning' ? 'warning' : 'accent'}
                title={item.label}
                meta={item.message}
                last={index === rows.length - 1}
                onPress={destinationOubli(item, { missionId, visitId: item.visit_id || null }) ? () => onOpen(item) : null}
              />
            ))}
          </View>
        );
      })}
      <TouchableOpacity accessibilityRole="button" onPress={onRegles} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', alignSelf: 'flex-start' }}>
        <Text style={{ color: MISSION_COLORS.accentDark, fontSize: 14, fontFamily: FONTS.black }}>Régler ce qu’il ne faut pas oublier</Text>
      </TouchableOpacity>
    </BottomSheet>
  );
}

export function ReglesOubliSheet({ visible, onClose, missionId, missionType }) {
  const [scope, setScope] = useState('mission');
  const [regles, setRegles] = useState([]);
  const reload = useCallback(async () => {
    setRegles(await lireReglesOubliMission(scope === 'mission' ? missionId : null, missionType).catch(() => []));
  }, [missionId, missionType, scope]);
  useEffect(() => { if (visible) reload(); }, [visible, reload]);

  const basculer = async (regle, active) => {
    try {
      await changerRegleOubli({ scope, missionId, key: regle.key, active });
      await reload();
    } catch (e) {
      Alert.alert('Réglage non enregistré', String(e?.message || e));
    }
  };
  const retablir = async (regle) => {
    await retablirRegleOubli({ scope, missionId, key: regle.key }).catch(() => {});
    await reload();
    showToast(regle.label, { title: 'Liste du métier reprise', tone: 'success' });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Ce qu’il ne faut pas oublier" subtitle="La liste du métier est proposée d’office. Coupe ou ajoute ce qui compte pour toi. Les champs obligatoires de tes trames comptent toujours.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <SheetChip label="Cette Mission" icon="pin" active={scope === 'mission'} onPress={() => setScope('mission')} />
        <SheetChip label="Toutes mes Missions" icon="layout" active={scope === 'global'} onPress={() => setScope('global')} />
      </View>
      <Text style={[SHEET_TYPE.meta, { marginBottom: 10 }]}>{scope === 'mission' ? 'Ne vaut que pour cette Mission.' : 'Vaut pour toutes les Missions, sauf réglage propre à une Mission.'}</Text>
      {regles.map((regle) => (
        <View key={regle.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: CIBLE_MIN + 8, borderBottomWidth: 1, borderBottomColor: MISSION_COLORS.accentLine, paddingVertical: 6 }}>
          <View style={{ flex: 1 }}>
            <Text style={SHEET_TYPE.bodyStrong}>{regle.label}</Text>
            <Text style={SHEET_TYPE.meta}>{familleLabel(regle.famille)} · {SOURCE[regle.source]}</Text>
            {(scope === 'mission' ? regle.source === 'mission' : regle.source === 'partout') ? (
              <TouchableOpacity accessibilityRole="button" onPress={() => retablir(regle)} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', alignSelf: 'flex-start' }}>
                <Text style={{ color: SHEET_TONES.info.fg, fontSize: 12, fontFamily: FONTS.bold }}>Revenir à la liste du métier</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <Switch
            value={regle.active}
            onValueChange={(v) => basculer(regle, v)}
            trackColor={{ true: MISSION_COLORS.accentLineStrong, false: '#D5DBD8' }}
            thumbColor={regle.active ? MISSION_COLORS.accent : '#F4F6F5'}
            accessibilityLabel={regle.label}
          />
        </View>
      ))}
    </BottomSheet>
  );
}
