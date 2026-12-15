/** Actions explicites sur les remarques précédentes : vraies transactions SQLite. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const root = path.resolve(__dirname, '../..');

function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const names = [...source.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/g)].map((m) => m[1]);
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) names.push(...match[1].split(',').map((s) => s.trim()).filter(Boolean));
  const script = source
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s*\{[^}]+\};?/g, '')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g, '');
  return new Function(...Object.keys(dependencies), `${script}\nreturn {${[...new Set(names)].join(',')}};`)(...Object.values(dependencies));
}

const policy = load('previousRemarkPolicy.js');
const transactions = load('database/transactionQueue.js');

function databaseProcess(filename) {
  const child = spawn(process.env.PYTHON || 'python3', [path.join(__dirname, 'photo_sqlite_harness.py'), filename]);
  const pending = new Map(); let seq = 0;
  child.stderr.pipe(process.stderr);
  child.on('error', (error) => { for (const waiter of pending.values()) waiter.reject(error); });
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const response = JSON.parse(line); const waiter = pending.get(response.id); pending.delete(response.id);
    if (!waiter) return;
    if (response.error) waiter.reject(new Error(response.error)); else waiter.resolve(response.result);
  });
  const send = (method, sql = '', params = []) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject }); child.stdin.write(JSON.stringify({ id, method, sql, params }) + '\n');
  });
  const db = transactions.installerFileTransactions({
    getAllAsync: (sql, params) => send('all', sql, params),
    getFirstAsync: async (sql, params) => (await send('all', sql, params))[0] || null,
    runAsync: (sql, params) => send('run', sql, params),
    execAsync: (sql) => send('exec', sql),
    withTransactionAsync: async (fn) => {
      await send('run', 'BEGIN');
      try { await fn(); await send('run', 'COMMIT'); }
      catch (error) { await send('run', 'ROLLBACK'); throw error; }
    },
  });
  return { db, send, close: () => new Promise((resolve) => { child.once('exit', resolve); child.stdin.end(); }) };
}

function registry() {
  const data = load('data.js');
  const XLSX = require('xlsx');
  const trames = load('trameRegistry.js', {
    ...load('intranetStorageAliases.js'), ...data,
    ...load('remarTrame.js', load('templateExcelRemar.js')),
    ...load('reseauChaleurTrame.js', { TRAME_DATA: data.TRAME_DATA, TEMPLATE_RESEAU_CHALEUR_BASE64: 'fixture' }),
    TEMPLATE_EXCEL_BASE64: 'fixture', ...load('vmcTrame.js', { XLSX }),
    ...load('preAllumageTrame.js', { XLSX }), ...load('trameValidation.js'),
  });
  trames.registerLocalTrame({ ...trames.obtenirTrame('vmc'), id: 'local_vmc_2', familyId: 'vmc', version: 2 });
  return trames;
}

async function seed(db, type) {
  const local = `${type}-local`;
  await db.runAsync("INSERT INTO installations(id,site_id,type_code,nom) VALUES(?,'s','chaufferie','Local identique')", [local]);
  for (const [suffix, date] of [['old', '2026-01-01'], ['source', '2026-01-10'], ['current', '2026-02-10']]) {
    await db.runAsync("INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite,statut) VALUES(?,'s',?,?,?,'en_cours')", [`${type}-${suffix}`, local, type, date]);
  }
  await db.runAsync("INSERT INTO equipements(id,installation_id,type_code,designation) VALUES(?,?,'cta','CTA homonyme')", [`${type}-eq`, local]);
  const key = type === 'remar_v1' ? `remar||equipement||${type}-eq||general||operation||Etat` : 'vmc-c1.caisson||État';
  await db.runAsync(`INSERT INTO remarques(id,visite_id,controle_key,poste,prestation,delai,estimatif,origine,
    reference_type,reference_id,reference_libelle,criticite,criticite_defaut,criticite_modifiee,
    intranet_date_reserve,intranet_delai,intranet_etat_avancement,perimetre)
    VALUES(?,?,?,'Entretien P2',?,2,1250.5,'Terrain','controle',?,'Caisson 1 — État',5,3,1,'2026-01-10','Urgent','En cours','Primaire')`,
  [`${type}-open`, `${type}-source`, key, '  Courroie à remplacer.\nVérifier également la tension.  ', key]);
  for (const [suffix, status] of [['closed', 'Terminé'], ['cancelled', 'Annulé'], ['untouched', null], ['removed', null], ['rollback', null]]) {
    await db.runAsync(`INSERT INTO remarques(id,visite_id,poste,prestation,origine,intranet_etat_avancement)
      VALUES(?,?,'Observation',?,'Terrain',?)`, [`${type}-${suffix}`, `${type}-source`, `Texte ${suffix}`, status]);
  }
  await db.runAsync("INSERT INTO remarques(id,visite_id,poste,prestation) VALUES(?,?,'Ancien','Ne pas reprendre depuis une visite dépassée')", [`${type}-stale`, `${type}-old`]);
  await db.runAsync("INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,'fixture','essai','N.S','Constat ancien')", [`${type}-source`]);
  await db.runAsync("INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,'fixture','essai',NULL,'Saisie du jour conservée')", [`${type}-current`]);
  await db.runAsync("INSERT INTO photos(id,visite_id,entite_key,uri,label) VALUES(?,?,?,'file:///original.jpg','Photo historique')", [`${type}-photo`, `${type}-source`, `remarque||${type}-open`]);
  await db.runAsync("INSERT INTO notes(visite_id,contenu) VALUES(?,'Conclusion historique')", [`${type}-source`]);
  await db.runAsync("INSERT INTO notes(visite_id,contenu) VALUES(?,'Conclusion du jour')", [`${type}-current`]);
}

async function scenario(initialVersion) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `metra-previous-${initialVersion}-`));
  const filename = path.join(dir, 'remarks.db');
  let server = databaseProcess(filename);
  let sequence = 0;
  const createId = () => `new-${++sequence}`;
  const trames = registry();
  const visitContext = load('visitTrameContext.js', { ...trames,
    ...load('miniChaufferieIntranet.js', load('intranetStorageAliases.js')) });
  const templateCopy = load('visitTrameCopyDb.js', { ...trames, ...visitContext, createId });
  const actions = load('previousRemarkDb.js', {
    openAppDatabase: async () => server.db, createId, obtenirTrame: trames.obtenirTrame,
    ...policy, supportsPreviousRemarkPolicy: policy.supportsPreviousRemarkActions,
  });
  const carry = load('visitCarryForwardDb.js', {
    ...visitContext, ...templateCopy,
    createId, DEFAULT_TRAME_ID: trames.DEFAULT_TRAME_ID, obtenirTrame: trames.obtenirTrame,
    ...load('trameSemanticMesh.js', load('intranetStorageAliases.js')),
  });
  const remarks = load('remarkDb.js', { openAppDatabase: async () => server.db, createId,
    supprimerPhotosEntiteComplete: async () => {}, ...load('reserveSeverity.js') });
  const readRemark = (id) => server.db.getFirstAsync('SELECT * FROM remarques WHERE id=?', [id]);
  const readRows = (visit) => server.db.getAllAsync('SELECT * FROM remarques WHERE visite_id=? ORDER BY id', [visit]);
  const visitSnapshot = async (id) => ({
    rows: await readRows(id),
    controls: await server.db.getAllAsync('SELECT * FROM controles_visite WHERE visite_id=? ORDER BY section_code,cle', [id]),
    photos: await server.db.getAllAsync('SELECT * FROM photos WHERE visite_id=? ORDER BY id', [id]),
    notes: await server.db.getAllAsync('SELECT * FROM notes WHERE visite_id=?', [id]),
  });
  try {
    await server.send('migrate', '', [0, initialVersion]);
    await server.db.execAsync(`INSERT INTO clients(id,nom) VALUES('c','Client');
      INSERT INTO sites(id,client_id,nom_site) VALUES('s','c','Site'),('other-site','c','Autre site');
      INSERT INTO installations(id,site_id,type_code,nom) VALUES('other-local','s','chaufferie','Local identique');
      INSERT INTO equipements(id,installation_id,type_code,designation) VALUES('other-equipment','other-local','cta','CTA homonyme');
      INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite) VALUES('other-visit','s','other-local','vmc','2026-01-10');
      INSERT INTO remarques(id,visite_id,poste,prestation) VALUES('other-remark','other-visit','VMC','Autre local');`);
    for (const type of ['pre_allumage', 'vmc', 'remar_v1']) await seed(server.db, type);
    const beforeUpgrade = await visitSnapshot('pre_allumage-source');
    if (initialVersion < 57) await server.send('migrate', '', [initialVersion, 57]);
    const afterUpgrade = await visitSnapshot('pre_allumage-source');
    for (const [table, beforeRows] of Object.entries(beforeUpgrade)) {
      assert.deepEqual(afterUpgrade[table].map((row, i) => Object.fromEntries(Object.keys(beforeRows[i]).map((key) => [key, row[key]]))), beforeRows,
        'les observations historiques survivent à la mise à niveau (colonnes ajoutées autorisées)');
    }
    for (const type of ['pre_allumage', 'vmc', 'remar_v1', 'local_vmc_2']) assert.equal(actions.supportsPreviousRemarkActions(type), true);
    for (const type of ['icpe_v1', 'reseau_chaleur_v1', 'inconnu', 'local_absente']) assert.equal(actions.supportsPreviousRemarkActions(type), false);

    for (const type of ['pre_allumage', 'vmc', 'remar_v1']) {
      const current = `${type}-current`; const sourceId = `${type}-open`;
      const sourceSnapshot = await visitSnapshot(`${type}-source`);
      const currentSnapshot = await visitSnapshot(current);
      const previous = await actions.listerRemarquesPrecedentesActionnables(current);
      assert.equal(previous.length, 6, 'seule la dernière visite de la trame du local est proposée');
      assert.ok(previous.every((r) => !r.reprise_id));
      await assert.rejects(actions.reprendreRemarquePrecedente(current, `${type}-stale`), /dernière visite/);
      await assert.rejects(actions.reprendreRemarquePrecedente(current, 'other-remark'), /même local/);
      await assert.rejects(actions.reprendreRemarquePrecedente(current, `${type}-closed`), /déjà terminée/);
      await assert.rejects(actions.reprendreRemarquePrecedente(current, `${type}-cancelled`), /déjà terminée/);

      const taps = await Promise.all([
        actions.reprendreRemarquePrecedente(current, sourceId, { action: 'reprendre' }),
        actions.reprendreRemarquePrecedente(current, sourceId, { action: 'reprendre' }),
      ]);
      assert.equal(taps[0].remarqueId, taps[1].remarqueId, 'double appui sérialisé sans doublon');
      assert.equal(taps.filter((r) => r.alreadyExists).length, 1);
      const copyId = taps[0].remarqueId;
      const copied = await readRemark(copyId); const source = await readRemark(sourceId);
      for (const key of ['poste', 'prestation', 'delai', 'estimatif', 'criticite', 'criticite_defaut', 'criticite_modifiee', 'reference_libelle', 'intranet_date_reserve', 'intranet_delai', 'intranet_etat_avancement', 'perimetre']) {
        assert.equal(copied[key], source[key], `reprise conserve ${key}`);
      }
      assert.equal(copied.controle_key, null, 'ne valide ni ne rattache un contrôle du jour');
      assert.equal(copied.reference_id, sourceId);
      assert.equal(copied.reference_type, 'reserve_historique');
      assert.deepEqual((await visitSnapshot(current)).controls, currentSnapshot.controls);
      assert.deepEqual((await visitSnapshot(current)).photos, [], 'aucune photo historique copiée');

      const editedText = '  Constat actuel : la courroie a été remplacée.\nEssai effectué à 14 h.  ';
      await server.db.runAsync('UPDATE remarques SET prestation=?,delai=2,estimatif=2399.75 WHERE id=?', [editedText, copyId]);
      await server.db.runAsync("INSERT INTO photos(id,visite_id,entite_key,uri,label) VALUES(?,?,?,'file:///today.jpg','Photo du jour')", [`${type}-current-photo`, current, `remarque||${copyId}`]);
      const editedCopy = await readRemark(copyId);
      await actions.reprendreRemarquePrecedente(current, sourceId, { action: 'reprendre' });
      assert.deepEqual(await readRemark(copyId), editedCopy, 'une reprise répétée ne remplace jamais la saisie courante');
      const converted = await actions.reprendreRemarquePrecedente(current, sourceId, { action: 'traitee' });
      assert.equal(converted.remarqueId, copyId); assert.equal(converted.convertedExisting, true);
      const treated = await readRemark(copyId);
      assert.equal(policy.isPreviousRemarkTreatment(treated), true);
      assert.equal(treated.poste, 'Remarque particulière'); assert.equal(treated.criticite, 0);
      assert.equal(treated.intranet_etat_avancement, 'Terminé');
      assert.equal(treated.delai, null); assert.equal(treated.estimatif, null); assert.equal(treated.intranet_delai, null);
      assert.ok(treated.prestation.includes(source.prestation), 'ancien texte intégral conservé dans la note');
      assert.ok(treated.prestation.includes(editedText), 'texte courant intégral conservé dans la note');
      assert.ok(treated.prestation.includes('10/01/2026'));
      const treatmentProvenance = await server.db.getFirstAsync("SELECT details_json,importe_le FROM provenances WHERE entite_type='remarque' AND entite_id=? AND origine='reprise_remarque_precedente' ORDER BY rowid DESC LIMIT 1", [copyId]);
      assert.deepEqual(JSON.parse(treatmentProvenance.details_json).couranteAvantTraitement, editedCopy, 'trace intégrale avant conversion, dont coûts et délais');
      assert.match(treatmentProvenance.importe_le, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, 'date de traitement précise à la milliseconde');
      assert.equal((await actions.reprendreRemarquePrecedente(current, sourceId, { action: 'traitee' })).alreadyExists, true);
      assert.deepEqual(await readRemark(copyId), treated, 'traitement répété idempotent sans rajouter de préfixe');
      const map = (await actions.listerRemarquesPrecedentesActionnables(current)).find((r) => r.id === sourceId);
      assert.equal(map.reprise_id, copyId); assert.equal(map.traitement_id, copyId); assert.equal(map.reprise_statut, 'Terminé');
      assert.deepEqual(await visitSnapshot(`${type}-source`), sourceSnapshot, 'sources, états, photos et conclusion immuables');
      const now = await visitSnapshot(current);
      assert.deepEqual(now.controls, currentSnapshot.controls); assert.deepEqual(now.notes, currentSnapshot.notes);
      assert.equal(now.photos.length, 1); assert.equal(now.photos[0].entite_key, `remarque||${copyId}`);

      for (const suffix of ['closed', 'cancelled']) {
        const note = await actions.reprendreRemarquePrecedente(current, `${type}-${suffix}`, { action: 'traitee' });
        assert.equal(policy.isPreviousRemarkTreatment(await readRemark(note.remarqueId)), true, 'historique fermé consigné seulement après action explicite');
      }

      // Une reprise automatique existante est reconnue, même sans provenance
      // créée par le nouveau parcours.
      await server.db.runAsync(`INSERT INTO remarques(id,visite_id,poste,prestation,reference_type,reference_id)
        VALUES(?,?,'Observation','Automatiquement reprise','reserve_historique',?)`, [`${type}-automatic`, current, `${type}-untouched`]);
      const automatic = await actions.reprendreRemarquePrecedente(current, `${type}-untouched`);
      assert.equal(automatic.remarqueId, `${type}-automatic`); assert.equal(automatic.alreadyExists, true);

      // Retirer puis reprendre est volontaire et lève uniquement le verrou de
      // cette lignée ; la trace du retrait reste archivée dans la provenance.
      const removed = await actions.reprendreRemarquePrecedente(current, `${type}-removed`);
      await remarks.supprimerRemarqueVisite(removed.remarqueId);
      const tombstone = await server.db.getFirstAsync("SELECT * FROM provenances WHERE entite_type='reserve_lignee' AND entite_id=? AND origine='retrait_visite'", [`${type}-removed`]);
      assert.ok(tombstone);
      await server.db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe)
        VALUES(?,'reserve_lignee','other-remark','retrait_visite','other-visit')`, [`${type}-foreign-tombstone`]);
      const beforeOtherTombstones = await server.db.getAllAsync("SELECT * FROM provenances WHERE entite_id='other-remark' ORDER BY id");
      await assert.rejects(actions.reprendreRemarquePrecedente(current, 'other-remark'), /même local/);
      assert.deepEqual(await server.db.getAllAsync("SELECT * FROM provenances WHERE entite_id='other-remark' ORDER BY id"), beforeOtherTombstones);
      const resumed = await actions.reprendreRemarquePrecedente(current, `${type}-removed`);
      assert.equal(await server.db.getFirstAsync("SELECT * FROM provenances WHERE entite_type='reserve_lignee' AND entite_id=? AND origine='retrait_visite'", [`${type}-removed`]), null);
      const resumeProvenance = await server.db.getFirstAsync("SELECT details_json FROM provenances WHERE entite_type='remarque' AND entite_id=? AND origine='reprise_remarque_precedente'", [resumed.remarqueId]);
      assert.deepEqual(JSON.parse(resumeProvenance.details_json).retraitsAnnules, [tombstone]);

      // Une erreur de provenance doit annuler aussi l'insertion de la remarque.
      await server.db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe)
        VALUES(?,'reserve_lignee',?,'retrait_visite',?)`, [`${type}-rollback-tombstone`, `${type}-rollback`, current]);
      await server.db.execAsync(`CREATE TRIGGER fail_remark_provenance BEFORE INSERT ON provenances
        WHEN NEW.origine='reprise_remarque_precedente' BEGIN SELECT RAISE(ABORT,'provenance failure'); END;`);
      const beforeFailure = await readRows(current);
      await assert.rejects(actions.reprendreRemarquePrecedente(current, `${type}-rollback`), /provenance failure/);
      await assert.rejects(actions.reprendreRemarquePrecedente(current, `${type}-untouched`, { action: 'traitee' }), /provenance failure/);
      assert.deepEqual(await readRows(current), beforeFailure, 'transaction intégrale en cas d’erreur');
      assert.ok(await server.db.getFirstAsync('SELECT * FROM provenances WHERE id=?', [`${type}-rollback-tombstone`]), 'le retrait annulé est lui aussi restauré après erreur');
      await server.db.execAsync('DROP TRIGGER fail_remark_provenance');

      // Le traitement ferme la lignée pour les visites suivantes, y compris
      // d'une autre trame. Les autres reprises ouvertes restent transmises.
      const future = `${type}-future`;
      await server.db.runAsync("INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite) VALUES(?,'s',?,'icpe_v1','2026-03-10')", [future, `${type}-local`]);
      const context = await server.db.getFirstAsync('SELECT * FROM visites WHERE id=?', [future]);
      await carry.carryForwardPreviousVisit(server.db, future, context);
      const futureRows = await readRows(future);
      const futureLineages = futureRows.map((r) => r.reference_id);
      assert.equal(futureLineages.includes(sourceId), false, 'une note traitée ne ressuscite pas l’ancienne réserve ouverte');
      assert.equal(futureLineages.includes(`${type}-closed`), false);
      assert.equal(futureLineages.includes(`${type}-cancelled`), false);
      assert.ok(futureLineages.includes(`${type}-untouched`), 'reprise ICPE existante préservée');
      assert.ok(futureLineages.includes(`${type}-removed`), 'une reprise explicite annule le retrait futur');
      assert.deepEqual(await visitSnapshot(`${type}-source`), sourceSnapshot);
    }

    const db = server.db;
    await db.execAsync(`INSERT INTO visites(id,site_id,installation_id,trame_id,date_visite) VALUES
      ('wrong-type','s','vmc-local','icpe_v1','2026-02-10'),
      ('missing-local','s',NULL,'vmc','2026-02-10'),
      ('wrong-site','other-site','vmc-local','vmc','2026-02-10'),
      ('wrong-version','s','vmc-local','local_vmc_2','2026-02-10'),
      ('intranet-history','s','vmc-local','vmc','2026-02-11');
      INSERT INTO provenances(id,entite_type,entite_id,origine,details_json)
        VALUES('historic-proof','visite','intranet-history','api_symfony','{"sourceType":"imported_latest_visit"}');`);
    await assert.rejects(actions.reprendreRemarquePrecedente('wrong-type', 'vmc-open'), /Pré-allumage/);
    await assert.rejects(actions.reprendreRemarquePrecedente('missing-local', 'vmc-open'), /Rattache/);
    await assert.rejects(actions.reprendreRemarquePrecedente('wrong-site', 'vmc-open'), /Rattache/);
    await assert.rejects(actions.reprendreRemarquePrecedente('wrong-version', 'vmc-open'), /même trame/);
    await assert.rejects(actions.reprendreRemarquePrecedente('intranet-history', 'vmc-open'), /lecture seule/);
    await assert.rejects(actions.reprendreRemarquePrecedente('vmc-current', 'vmc-open', { action: 'inconnue' }), /Action/);

    // Deux équipements homonymes ne sont jamais confondus. Une ancienne clé
    // explicitement reliée à l'autre local est refusée, et non remappée.
    await db.runAsync(`INSERT INTO remarques(id,visite_id,poste,prestation,controle_key)
      VALUES('wrong-equipment','remar_v1-source','CTA','Mauvais équipement','remar||equipement||other-equipment||general||operation||Etat')`);
    await assert.rejects(actions.reprendreRemarquePrecedente('remar_v1-current', 'wrong-equipment'), /équipement.*autre local/);
    await db.runAsync(`INSERT INTO remarques(id,visite_id,poste,prestation,reference_type,reference_id)
      VALUES('wrong-lineage','remar_v1-source','CTA','Mauvaise lignée','reserve_historique','other-remark')`);
    await assert.rejects(actions.reprendreRemarquePrecedente('remar_v1-current', 'wrong-lineage'), /origine.*autre local/);

    await db.execAsync(`INSERT INTO equipements(id,installation_id,type_code,designation) VALUES('second-cta','remar_v1-local','cta','CTA toiture');
      INSERT INTO remar_items(id,installation_id,parent_equipement_id,type_code,nom) VALUES
      ('filter-here','remar_v1-local','remar_v1-eq','filtre','Filtre n°1'),
      ('filter-second-cta','remar_v1-local','second-cta','filtre','Filtre n°1'),
      ('filter-elsewhere','other-local','other-equipment','filtre','Filtre n°1'),
      ('filter-wrong-parent','remar_v1-local','other-equipment','filtre','Filtre n°2');
      INSERT INTO remarques(id,visite_id,poste,prestation,controle_key,reference_libelle) VALUES
      ('filter-remark','remar_v1-source','CTA','Filtres encrassés à remplacer','remar||item||filter-here||cta||filtres||État','item'),
      ('filter-repeat','remar_v1-source','CTA','Autre point du même filtre','remar||item||filter-here||cta||filtres||Fixation','item'),
      ('filter-second-remark','remar_v1-source','CTA','Filtres encrassés à remplacer','remar||item||filter-second-cta||cta||filtres||État','item'),
      ('filter-foreign','remar_v1-source','CTA','Filtre étranger','remar||item||filter-elsewhere||cta||filtres||État','item'),
      ('filter-parent-foreign','remar_v1-source','CTA','Parent étranger','remar||item||filter-wrong-parent||cta||filtres||État','item'),
      ('filter-missing','remar_v1-source','CTA','Filtre introuvable','remar||item||missing-item||cta||filtres||État','item');`);
    await assert.rejects(actions.reprendreRemarquePrecedente('remar_v1-current', 'filter-foreign'), /élément.*autre local/);
    await assert.rejects(actions.reprendreRemarquePrecedente('remar_v1-current', 'filter-parent-foreign'), /équipement.*autre local/);
    await assert.rejects(actions.reprendreRemarquePrecedente('remar_v1-current', 'filter-missing'), /élément.*introuvable/);
    const beforeHistoryRead = await readRows('remar_v1-source');
    const queryCounts = new Map();
    const realGetFirst = db.getFirstAsync;
    db.getFirstAsync = (sql, params) => {
      const key = `${sql}|${JSON.stringify(params)}`;
      queryCounts.set(key, (queryCounts.get(key) || 0) + 1);
      return realGetFirst(sql, params);
    };
    let displayRows;
    try { displayRows = await actions.listerRemarquesPrecedentesActionnables('remar_v1-current'); }
    finally { db.getFirstAsync = realGetFirst; }
    const displayed = (id) => displayRows.find((r) => r.id === id);
    assert.equal(displayed('filter-remark').display_reference_libelle, 'CTA homonyme · Filtre n°1 · État');
    assert.equal(displayed('filter-second-remark').display_reference_libelle, 'CTA toiture · Filtre n°1 · État', 'deux filtres homonymes distingués avant action');
    assert.equal(displayed('filter-repeat').display_reference_libelle, 'CTA homonyme · Filtre n°1 · Fixation');
    assert.equal(displayed('filter-remark').reprise_indisponible, null);
    assert.match(displayed('filter-foreign').reprise_indisponible, /autre local/);
    assert.match(displayed('filter-parent-foreign').reprise_indisponible, /autre local/);
    assert.match(displayed('filter-missing').reprise_indisponible, /introuvable/);
    assert.equal([...queryCounts].filter(([key]) => key.includes('FROM remar_items') && key.endsWith('["filter-here"]'))[0][1], 1, 'lecture du filtre mutualisée pour ses contrôles');
    assert.equal([...queryCounts].filter(([key]) => key.includes('FROM equipements') && key.endsWith('["remar_v1-eq"]'))[0][1], 1, 'lecture de la CTA mutualisée');
    assert.deepEqual(await readRows('remar_v1-source'), beforeHistoryRead, 'résolution des noms strictement en lecture');
    const filterSource = await readRemark('filter-remark');
    const filterCopy = await actions.reprendreRemarquePrecedente('remar_v1-current', 'filter-remark');
    assert.equal((await readRemark(filterCopy.remarqueId)).reference_libelle, 'CTA homonyme · Filtre n°1 · État', 'contexte parent et enfant déterminé par leurs UUID');
    await actions.reprendreRemarquePrecedente('remar_v1-current', 'filter-remark', { action: 'traitee' });
    assert.ok((await readRemark(filterCopy.remarqueId)).prestation.includes('CTA homonyme · Filtre n°1 · État'));
    assert.deepEqual(await readRemark('filter-remark'), filterSource, 'enrichissement uniquement sur la nouvelle visite');
    const filterProvenance = JSON.parse((await db.getFirstAsync("SELECT details_json FROM provenances WHERE entite_id=? ORDER BY rowid DESC LIMIT 1", [filterCopy.remarqueId])).details_json);
    assert.deepEqual(filterProvenance.equipmentIds, ['remar_v1-eq']);
    assert.deepEqual(filterProvenance.itemIds, ['filter-here']);
    await db.runAsync(`INSERT INTO remarques(id,visite_id,prestation,reference_type,reference_id)
      VALUES('duplicate-filter','remar_v1-current','Copie existante ambiguë','reserve_historique','filter-remark')`);
    const beforeAmbiguous = await readRows('remar_v1-current');
    await assert.rejects(actions.reprendreRemarquePrecedente('remar_v1-current', 'filter-remark', { action: 'traitee' }), /Plusieurs reprises/);
    assert.deepEqual(await readRows('remar_v1-current'), beforeAmbiguous, 'aucune copie choisie arbitrairement');
    assert.equal((await actions.listerRemarquesPrecedentesActionnables('remar_v1-current')).find((r) => r.id === 'filter-remark').reprise_ambigue, true);

    const saved = await readRows('vmc-current');
    await server.close(); server = databaseProcess(filename);
    assert.deepEqual(await readRows('vmc-current'), saved, 'persistance après fermeture et réouverture SQLite');
    assert.deepEqual(await server.db.getAllAsync('PRAGMA foreign_key_check'), []);
    assert.equal((await server.db.getFirstAsync('PRAGMA integrity_check')).integrity_check, 'ok');
    console.log(`Previous remark actions validated on ${initialVersion === 57 ? 'fresh schema 57' : 'schema 46 upgraded to 57'}: scopes, double taps, immutable history, treatment, rollback and carry-forward.`);
  } finally {
    await server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

(async () => { await scenario(57); await scenario(46); })().catch((error) => { console.error(error); process.exitCode = 1; });
