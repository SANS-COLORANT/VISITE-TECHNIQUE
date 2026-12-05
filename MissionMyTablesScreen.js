/**
 * Mon tableau Excel : on importe une fois son classeur de suivi, on touche
 * chaque colonne pour dire quelle donnée METRA y va, et chaque visite y
 * ajoute ses lignes (mise en forme, formules et autres feuilles gardées).
 * L'association est rangée dans le classeur : le partager suffit.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS } from './styles.js';
import { MISSION_COLORS, missionStyles } from './missionTheme.js';
import { BottomSheet } from './VisitKit.js';
import { SHEET_TYPE, SheetButton, SheetCard, SheetChip, SheetEmptyLine, SheetRow, StatusPill } from './missionSheetUi.js';
import { showToast } from './PremiumDialogs.js';
import { CLEAN_TABLES } from './missionCleanData.js';
import { fieldsFor, suggestMapping } from './missionMyTable.js';
import {
  ajouterAuTableau, choisirClasseur, copieExiste, enregistrerMonTableau, lireEntetes, listerMesTableaux,
  partagerCopie, partagerModele, reprendreCopie, supprimerMonTableau,
} from './missionMyTableDb.js';

const ENTITIES = Object.keys(CLEAN_TABLES);
const mappedCount = (mapping) => Object.values(mapping || {}).filter(Boolean).length;

function bestEntity(headers) {
  let best = 'points';
  let n = -1;
  for (const e of ENTITIES) { const c = mappedCount(suggestMapping(headers, e)); if (c > n) { n = c; best = e; } }
  return best;
}

export function MissionMyTablesScreen({ route }) {
  const missionId = route?.params?.missionId || null;
  const visitId = route?.params?.visitId || null;
  const [tables, setTables] = useState([]);
  const [copies, setCopies] = useState({});
  const [draft, setDraft] = useState(null);
  const [pickCol, setPickCol] = useState(null);
  const [busy, setBusy] = useState(null);

  const reload = useCallback(async () => {
    const list = await listerMesTableaux();
    setTables(list);
    if (missionId) {
      const entries = await Promise.all(list.map(async (t) => [t.id, await copieExiste(t, missionId).catch(() => false)]));
      setCopies(Object.fromEntries(entries));
    }
  }, [missionId]);
  useEffect(() => { reload().catch((e) => Alert.alert('Tableaux indisponibles', String(e?.message || e))); }, [reload]);

  const run = async (key, fn) => {
    setBusy(key);
    try { await fn(); } catch (e) { Alert.alert('Action impossible', String(e?.message || e)); } finally { setBusy(null); }
  };

  const importer = () => run('import', async () => {
    const picked = await choisirClasseur();
    if (!picked) return;
    const preset = picked.preset;
    const sheet = (preset && picked.sheets.find((s) => s.name === preset.sheetName)) || picked.sheets.find((s) => s.headers.length >= 2) || picked.sheets[0];
    let { headers, headerRow } = sheet;
    if (preset && preset.headerRow !== headerRow) ({ headers, headerRow } = await lireEntetes(picked.fileUri, sheet.path, preset.headerRow));
    const entity = preset?.entity || bestEntity(headers);
    setDraft({
      label: String(picked.originalName || 'Mon tableau').replace(/\.xls[xm]$/i, ''), entity, fileUri: picked.fileUri, originalName: picked.originalName,
      sheets: picked.sheets, sheetPath: sheet.path, sheetName: sheet.name, headerRow, headers, keyField: preset?.keyField || 'id',
      mapping: preset ? preset.mapping : suggestMapping(headers, entity), fromPreset: !!preset,
    });
  });

  const editer = (t) => run(`edit-${t.id}`, async () => {
    const { headers, headerRow } = await lireEntetes(t.file_uri, t.sheet_path, t.header_row);
    setDraft({ id: t.id, label: t.label, entity: t.entity, fileUri: t.file_uri, originalName: t.original_name, sheets: null, sheetPath: t.sheet_path, sheetName: t.sheet_name, headerRow, headers, keyField: t.key_field, mapping: t.mapping });
  });

  const changerFeuille = (sheet) => setDraft((d) => ({ ...d, sheetPath: sheet.path, sheetName: sheet.name, headerRow: sheet.headerRow, headers: sheet.headers, mapping: suggestMapping(sheet.headers, d.entity) }));
  const changerLigne = (delta) => run('row', async () => {
    const row = Math.max(1, draft.headerRow + delta);
    const { headers } = await lireEntetes(draft.fileUri, draft.sheetPath, row);
    setDraft((d) => ({ ...d, headerRow: row, headers, mapping: suggestMapping(headers, d.entity) }));
  });
  const changerType = (entity) => setDraft((d) => ({ ...d, entity, mapping: suggestMapping(d.headers, entity) }));
  const associer = (col, key) => {
    setDraft((d) => {
      const mapping = { ...d.mapping };
      if (key) for (const c of Object.keys(mapping)) if (mapping[c] === key) delete mapping[c];
      if (key) mapping[col] = key; else delete mapping[col];
      return { ...d, mapping };
    });
    setPickCol(null);
  };

  const enregistrer = () => run('save', async () => {
    if (!mappedCount(draft.mapping)) throw new Error('Associe au moins une colonne à une donnée METRA.');
    const id = await enregistrerMonTableau(draft);
    setDraft(null);
    await reload();
    const hasKey = Object.values(draft.mapping).includes(draft.keyField);
    showToast(hasKey ? 'Les lignes déjà présentes seront mises à jour, pas dupliquées.' : 'Sans colonne « Identifiant », chaque envoi ajoute des lignes.', { title: 'Tableau enregistré' });
    if (missionId && !draft.id) await ajouter(id);
  });

  const ajouter = (id) => run(`add-${id}`, async () => {
    const r = await ajouterAuTableau(id, missionId, { visitId });
    await reload();
    showToast(`${r.added} ligne${r.added > 1 ? 's' : ''} ajoutée${r.added > 1 ? 's' : ''}${r.updated ? `, ${r.updated} mise${r.updated > 1 ? 's' : ''} à jour` : ''}.`, { title: r.label, action: { label: 'Partager', onPress: () => partagerCopie(id, missionId).catch((e) => Alert.alert('Partage impossible', String(e?.message || e))) } });
  });

  const supprimer = (t) => Alert.alert('Retirer ce tableau ?', `« ${t.label} » et les copies remplies des Missions seront supprimés de la tablette. Les fichiers déjà partagés ne changent pas.`, [
    { text: 'Garder', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => run(`del-${t.id}`, async () => { await supprimerMonTableau(t.id); await reload(); }) },
  ]);

  const fields = draft ? fieldsFor(draft.entity) : [];
  const fieldLabel = (key) => fields.find((f) => f.key === key)?.label;

  return (
    <View style={[{ flex: 1 }, missionStyles.screen]}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 110, gap: 12 }}>
        <SheetCard title="Mes tableaux" icon="grid" count={tables.length || null}>
          {tables.length ? tables.map((t, i) => (
            <View key={t.id} style={{ gap: 8, paddingBottom: 10 }}>
              <SheetRow icon="grid" title={t.label} last={i === tables.length - 1 && !missionId}
                meta={`${CLEAN_TABLES[t.entity]?.label || t.entity} · feuille « ${t.sheet_name || '?'} » · ${mappedCount(t.mapping)} colonne${mappedCount(t.mapping) > 1 ? 's' : ''} associée${mappedCount(t.mapping) > 1 ? 's' : ''}`}
                right={missionId && copies[t.id] ? <StatusPill label="Copie remplie" tone="accent" /> : null}
                onPress={() => editer(t)} accessibilityLabel={`Modifier l’association de ${t.label}`} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {missionId ? <SheetButton label={visitId ? 'Ajouter les lignes de la visite' : 'Ajouter les lignes de la Mission'} icon="add" busy={busy === `add-${t.id}`} onPress={() => ajouter(t.id)} /> : null}
                {missionId && copies[t.id] ? <SheetButton label="Partager ma copie" icon="export" tone="neutral" onPress={() => run('share', () => partagerCopie(t.id, missionId))} /> : null}
                {missionId ? <SheetButton label="Reprendre une version" icon="import" tone="neutral" onPress={() => run('reprise', async () => { if (await reprendreCopie(t.id, missionId)) { await reload(); showToast('Les prochains ajouts partiront de cette version.', { title: 'Version reprise' }); } })} /> : null}
                <SheetButton label="Partager le modèle" icon="upload" tone="neutral" onPress={() => run('model', () => partagerModele(t.id))} />
                <SheetButton label="Retirer" icon="trash" tone="danger" onPress={() => supprimer(t)} />
              </View>
            </View>
          )) : <SheetEmptyLine icon="grid" text="Importe ton classeur de suivi (.xlsx) : METRA y ajoutera ses lignes à chaque visite, avec ta mise en forme." />}
          <SheetButton label="Importer mon classeur Excel" icon="import" busy={busy === 'import'} onPress={importer} />
        </SheetCard>
        <Text style={[SHEET_TYPE.meta, { paddingHorizontal: 4 }]}>
          Une ligne par élément, identifiant fixe : un second envoi met à jour les lignes au lieu de les dupliquer. Chaque Mission a sa copie ; ton classeur d’origine reste intact.
        </Text>
      </ScrollView>

      <BottomSheet visible={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Association des colonnes' : 'Nouveau tableau'}
        subtitle={draft?.fromPreset ? 'Association retrouvée dans le classeur.' : 'Touche une colonne pour choisir la donnée METRA qui y va.'}>
        {draft ? <View style={{ gap: 12 }}>
          <TextInput value={draft.label} onChangeText={(label) => setDraft((d) => ({ ...d, label }))} placeholder="Nom du tableau" accessibilityLabel="Nom du tableau"
            style={{ borderWidth: 1, borderColor: MISSION_COLORS.accentLine, borderRadius: 12, paddingHorizontal: 12, minHeight: 48, fontFamily: FONTS.bodySemi, fontSize: 16, color: COLORS.ink }} />
          {draft.sheets && draft.sheets.length > 1 ? <View style={{ gap: 6 }}>
            <Text style={SHEET_TYPE.meta}>Feuille</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {draft.sheets.map((s) => <SheetChip key={s.path} label={s.name} active={s.path === draft.sheetPath} onPress={() => changerFeuille(s)} />)}
            </View>
          </View> : null}
          <View style={{ gap: 6 }}>
            <Text style={SHEET_TYPE.meta}>Chaque ligne du tableau est…</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ENTITIES.map((e) => <SheetChip key={e} label={CLEAN_TABLES[e].label} active={draft.entity === e} onPress={() => changerType(e)} />)}
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={SHEET_TYPE.meta}>En-têtes en ligne</Text>
            <SheetChip label="−" onPress={() => changerLigne(-1)} accessibilityLabel="Ligne d’en-tête précédente" />
            <Text style={{ fontFamily: FONTS.black, fontSize: 17, color: COLORS.ink, minWidth: 26, textAlign: 'center' }}>{draft.headerRow}</Text>
            <SheetChip label="+" onPress={() => changerLigne(1)} accessibilityLabel="Ligne d’en-tête suivante" />
          </View>
          {draft.headers.length ? draft.headers.map((h) => {
            const key = draft.mapping[h.col];
            return (
              <SheetRow key={h.col} icon={key ? 'check' : 'more'} iconTone={key ? 'accent' : 'neutral'} title={`${h.letter} · ${h.label}`}
                meta={key ? `← ${fieldLabel(key)}${key === draft.keyField ? ' (sert à reconnaître la ligne)' : ''}` : 'non remplie par METRA'}
                onPress={() => setPickCol(h)} accessibilityLabel={`Colonne ${h.label} : ${key ? fieldLabel(key) : 'non associée'}. Toucher pour changer`} />
            );
          }) : <SheetEmptyLine icon="warning" text="Pas d’en-têtes sur cette ligne : change la ligne d’en-tête." />}
          {!Object.values(draft.mapping).includes(draft.keyField) && draft.headers.length ? (
            <Text style={[SHEET_TYPE.meta, { color: '#9A5F0C' }]}>Conseil : associe une colonne (même masquée) à « Identifiant » pour mettre à jour les lignes au lieu de les dupliquer.</Text>
          ) : null}
          <SheetButton label={missionId && !draft.id ? 'Enregistrer et ajouter les lignes' : 'Enregistrer'} icon="check" busy={busy === 'save'} onPress={enregistrer} />
        </View> : null}
      </BottomSheet>

      <BottomSheet visible={!!pickCol} onClose={() => setPickCol(null)} title={pickCol ? `Colonne ${pickCol.letter} · ${pickCol.label}` : ''} subtitle="Donnée METRA écrite dans cette colonne">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <SheetChip label="Rien (laisser la colonne)" active={pickCol && !draft?.mapping[pickCol.col]} onPress={() => associer(pickCol.col, null)} />
          {fields.map((f) => <SheetChip key={f.key} label={f.label} active={pickCol && draft?.mapping[pickCol.col] === f.key} onPress={() => associer(pickCol.col, f.key)} />)}
        </View>
      </BottomSheet>
    </View>
  );
}
