import { getDb } from './db.js';
import { createId } from './database/ids.js';
import { getMissionReportRecipe } from './missionReportRecipes.js';
import { missionDate, missionLabel } from './missionLabels.js';
import { flattenEntry, normalizeFormFields } from './missionFormEngine.js';
import { buildTrace, nodeTypeLabel } from './missionNetworkTrace.js';
import { computeWeather } from './missionWeather.js';
import { WEATHER_EXTRA_SQL, lirePrefsMeteo } from './missionWeatherDb.js';
import { blocManquants } from './missionReportStyle.js';
import { FROID_SOURCE, sectionAvancementNiveaux } from './missionAvancementNiveaux.js';

function clean(value) {
  return String(value ?? '').trim();
}

function blockParagraph(value) {
  return { type: 'paragraph', text: clean(value) };
}

function blockTable(headers, rows) {
  return { type: 'table', headers, rows };
}

function measureValue(row) {
  if (row.value_number !== null && row.value_number !== undefined) {
    return String(row.value_number) + (row.unit ? ' ' + row.unit : '');
  }
  return clean(row.value_text) || '/';
}

async function loadMissionReportData(db, missionId) {
  const mission = await db.getFirstAsync(
    'SELECT m.*,c.name AS client_name FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id WHERE m.id=?',
    [missionId]
  );
  if (!mission) throw new Error('Mission introuvable.');

  const [
    sites, visits, points, actions, measures, tests, scenarios, calculations, expectedDocuments, photos,
    equipment, locations, installations, systems, networks, components, workstreams, subjects, observations, hypotheses, decisions, lifecycle, actionHistory, validations,
  ] = await Promise.all([
    db.getAllAsync('SELECT s.* FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name', [missionId]),
    db.getAllAsync('SELECT v.*,s.name AS site_name FROM mission_visits v LEFT JOIN mission_sites s ON s.id=v.site_id WHERE v.mission_id=? ORDER BY COALESCE(v.visit_date,v.created_at)', [missionId]),
    db.getAllAsync('SELECT p.*,s.name AS site_name,a.company AS responsible_company,a.name AS responsible_name,d.cost_estimate,d.allocation,d.requested_action FROM mission_points p LEFT JOIN mission_sites s ON s.id=p.site_id LEFT JOIN mission_actors a ON a.id=p.responsible_actor_id LEFT JOIN mission_point_details d ON d.point_id=p.id WHERE p.mission_id=? ORDER BY p.created_at', [missionId]),
    db.getAllAsync('SELECT a.*,s.name AS site_name,ma.company AS responsible_company,ma.name AS responsible_name FROM mission_actions a LEFT JOIN mission_sites s ON s.id=a.site_id LEFT JOIN mission_actors ma ON ma.id=a.responsible_actor_id WHERE a.mission_id=? ORDER BY a.created_at', [missionId]),
    db.getAllAsync('SELECT m.*,d.source_type,d.source_label,d.quality,d.delta_number,d.delta_percent,d.anomaly_status,r.value_number AS reference_number,r.value_text AS reference_text FROM mission_measures m LEFT JOIN mission_measure_details d ON d.measure_id=m.id LEFT JOIN mission_references r ON r.id=d.reference_id WHERE m.mission_id=? ORDER BY m.created_at', [missionId]),
    db.getAllAsync('SELECT tr.*,p.label AS protocol_label,e.type AS equipment_type FROM mission_test_runs tr JOIN mission_test_protocols p ON p.id=tr.protocol_id LEFT JOIN mission_equipment e ON e.id=tr.equipment_id WHERE tr.mission_id=? ORDER BY tr.created_at', [missionId]),
    db.getAllAsync('SELECT * FROM mission_scenarios WHERE mission_id=? ORDER BY created_at', [missionId]),
    db.getAllAsync("SELECT * FROM mission_calculations WHERE mission_id=? AND status='active' ORDER BY created_at", [missionId]),
    db.getAllAsync('SELECT * FROM mission_expected_documents WHERE mission_id=? ORDER BY created_at', [missionId]),
    db.getAllAsync(
      `SELECT p.*,s.name AS site_name,l.label AS location_label,
        e.type AS equipment_type,e.brand AS equipment_brand,e.model AS equipment_model
       FROM mission_photos p
       LEFT JOIN mission_sites s ON s.id=p.site_id
       LEFT JOIN mission_locations l ON l.id=p.location_id
       LEFT JOIN mission_equipment e ON e.id=p.equipment_id
       WHERE p.mission_id=? AND COALESCE(p.visibility,'')<>'excluded'
       ORDER BY COALESCE(p.taken_at,p.created_at)`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT e.*,s.name AS site_name,l.label AS location_label,i.label AS installation_label,sy.label AS system_label,n.label AS network_label
       FROM mission_equipment e
       JOIN mission_site_links ml ON ml.site_id=e.site_id
       LEFT JOIN mission_sites s ON s.id=e.site_id
       LEFT JOIN mission_locations l ON l.id=e.location_id
       LEFT JOIN mission_installations i ON i.id=e.installation_id
       LEFT JOIN mission_systems sy ON sy.id=e.system_id
       LEFT JOIN mission_networks n ON n.id=e.network_id
       WHERE ml.mission_id=?
       ORDER BY s.name,l.sort_order,e.type,e.brand,e.model`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT l.*,s.name AS site_name FROM mission_locations l
       JOIN mission_site_links ml ON ml.site_id=l.site_id
       LEFT JOIN mission_sites s ON s.id=l.site_id
       WHERE ml.mission_id=? ORDER BY s.name,l.sort_order,l.label`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT i.*,s.name AS site_name,l.label AS location_label
       FROM mission_installations i
       LEFT JOIN mission_sites s ON s.id=i.site_id
       LEFT JOIN mission_locations l ON l.id=i.location_id
       WHERE i.mission_id=? ORDER BY s.name,i.label`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT sy.*,i.label AS installation_label,s.name AS site_name
       FROM mission_systems sy
       LEFT JOIN mission_installations i ON i.id=sy.installation_id
       LEFT JOIN mission_sites s ON s.id=i.site_id
       WHERE sy.mission_id=? ORDER BY s.name,i.label,sy.label`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT n.*,s.name AS site_name,l.label AS location_label,i.label AS installation_label,sy.label AS system_label
       FROM mission_networks n
       LEFT JOIN mission_sites s ON s.id=n.site_id
       LEFT JOIN mission_locations l ON l.id=n.location_id
       LEFT JOIN mission_installations i ON i.id=n.installation_id
       LEFT JOIN mission_systems sy ON sy.id=n.system_id
       WHERE n.mission_id=? ORDER BY s.name,i.label,sy.label,n.label`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT c.*,e.type AS equipment_type,e.brand AS equipment_brand,e.model AS equipment_model
       FROM mission_components c
       JOIN mission_equipment e ON e.id=c.equipment_id
       WHERE c.mission_id=? ORDER BY e.type,c.label`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT w.*,
        (SELECT COUNT(*) FROM mission_subjects sub WHERE sub.workstream_id=w.id) AS subject_count,
        (SELECT COUNT(*) FROM mission_subjects sub WHERE sub.workstream_id=w.id AND sub.status<>'closed') AS open_subject_count,
        (SELECT COUNT(*) FROM mission_actions a JOIN mission_subjects sub ON sub.id=a.subject_id
          WHERE sub.workstream_id=w.id AND a.status NOT IN ('closed','cancelled')) AS open_action_count
       FROM mission_workstreams w
       WHERE w.mission_id=? ORDER BY w.sort_order,w.label`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT sub.*,s.name AS site_name,
        (SELECT COUNT(*) FROM mission_actions a WHERE a.subject_id=sub.id AND a.status NOT IN ('closed','cancelled')) AS open_actions_count
       FROM mission_subjects sub
       LEFT JOIN mission_sites s ON s.id=sub.site_id
       WHERE sub.mission_id=? ORDER BY sub.created_at`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT o.*,sub.label AS subject_label,s.name AS site_name
       FROM mission_observations o
       LEFT JOIN mission_subjects sub ON sub.id=o.subject_id
       LEFT JOIN mission_sites s ON s.id=o.site_id
       WHERE o.mission_id=? ORDER BY COALESCE(o.observed_at,o.created_at)`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT h.*,sub.label AS subject_label,o.content AS source_fact
       FROM mission_hypotheses h
       LEFT JOIN mission_subjects sub ON sub.id=h.subject_id
       LEFT JOIN mission_observations o ON o.id=h.observation_id
       WHERE h.mission_id=? ORDER BY h.created_at`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT d.*,sub.label AS subject_label,a.company AS actor_company,a.name AS actor_name
       FROM mission_decisions d
       LEFT JOIN mission_subjects sub ON sub.id=d.subject_id
       LEFT JOIN mission_actors a ON a.id=d.decided_by_actor_id
       WHERE d.mission_id=? ORDER BY COALESCE(d.decided_at,d.created_at)`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT h.*,e.type AS equipment_type,e.brand AS equipment_brand,e.model AS equipment_model,
        s.name AS site_name
       FROM mission_equipment_lifecycle h
       JOIN mission_equipment e ON e.id=h.equipment_id
       LEFT JOIN mission_sites s ON s.id=e.site_id
       WHERE h.mission_id=? ORDER BY COALESCE(h.effective_date,h.created_at)`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT p.*,a.label AS action_label
       FROM mission_provenance p
       JOIN mission_actions a ON a.id=p.entity_id
       WHERE p.mission_id=? AND p.entity_type='action' AND p.source_kind='action_change'
       ORDER BY p.created_at`,
      [missionId]
    ),
    db.getAllAsync(
      `SELECT v.*,d.name AS document_name,a.company AS reviewer_company,a.name AS reviewer_name
       FROM mission_validations v
       LEFT JOIN mission_documents d ON d.id=v.document_id
       LEFT JOIN mission_actors a ON a.id=v.reviewer_actor_id
       WHERE v.mission_id=? ORDER BY COALESCE(v.validated_at,v.created_at)`,
      [missionId]
    ),
  ]);

  // Fiches de trames remplies : leurs valeurs entrent dans le rapport (une section par trame).
  const formEntries = await db.getAllAsync(
    `SELECT e.*,f.label AS form_label,f.fields_json,f.source AS form_source
     FROM mission_form_entries e JOIN mission_forms f ON f.id=e.form_id
     WHERE e.mission_id=? ORDER BY f.label COLLATE NOCASE,e.target_label COLLATE NOCASE,e.created_at`,
    [missionId]
  ).catch(() => []);

  // Tracé de réseau (migration 055) : tronçons et nœuds dans l'ordre, avec leurs caractéristiques.
  const networkTrace = await db.getAllAsync(
    `SELECT t.*,l.label FROM mission_network_trace t JOIN mission_locations l ON l.id=t.location_id WHERE t.mission_id=? ORDER BY t.sort_order`,
    [missionId]
  ).catch(() => []);

  // Météo du dossier : phases, avancement saisi et jalons (migration 056).
  const [weatherPhases, weatherProgress, weatherMilestones] = await Promise.all(
    [WEATHER_EXTRA_SQL.phases, WEATHER_EXTRA_SQL.progressValues, WEATHER_EXTRA_SQL.milestones].map((sql) => db.getAllAsync(sql, [missionId]).catch(() => []))
  );

  // Annotations des photos (cercle, flèche, zone, texte) : dessinées dans les livrables.
  const annotations = await db.getAllAsync(
    `SELECT a.* FROM mission_photo_annotations a JOIN mission_photos p ON p.id=a.photo_id WHERE p.mission_id=? ORDER BY a.created_at`,
    [missionId]
  ).catch(() => []);
  for (const photo of photos) photo.annotations = annotations.filter((a) => a.photo_id === photo.id);

  return {
    weatherPhases, weatherProgress, weatherMilestones,
    mission, sites, visits, points, actions, measures, tests, scenarios, calculations, expectedDocuments, photos,
    equipment, locations, installations, systems, networks, components, workstreams, subjects, observations, hypotheses, decisions, lifecycle, actionHistory, validations,
    formEntries, networkTrace,
  };
}

function makeAutoSections(data) {
  const sections = [];
  const m = data.mission;
  const recipe = getMissionReportRecipe(m.type);

  sections.push({
    key: 'contexte',
    title: 'Contexte de la Mission',
    content: [
      blockParagraph(m.description || ''),
      blockTable(['Élément', 'Valeur'], [
        ['Client', m.client_name],
        ['Mission', m.label || m.type],
        ['Référence', m.reference],
        ['Responsable', m.responsible_name],
        ['Période', [m.start_date, m.end_date].filter(Boolean).map((d) => missionDate(d)).join(' → ')],
        ['Sites', data.sites.map((s) => s.name).join(', ')],
      ]),
    ],
  });

  // Météo du dossier en tête : les mêmes indicateurs que l'écran, dans l'ordre choisi.
  try {
    const weather = computeWeather({
      phases: data.weatherPhases || [], visits: data.visits || [], points: data.points || [], actions: data.actions || [],
      measures: data.measures || [], progressValues: data.weatherProgress || [], expectedDocuments: data.expectedDocuments || [], milestones: data.weatherMilestones || [],
    }, lirePrefsMeteo(m.id));
    if (weather.sky.kind !== 'idle') {
      sections.push({
        key: 'meteo',
        title: 'Météo du dossier',
        content: [
          blockParagraph(`${weather.sky.label}. ${weather.sky.reasons.join(' ; ')}`),
          blockTable(['Indicateur', 'Valeur', 'Détail'], weather.shown.map((i) => [i.label, i.display, i.detail || ''])),
        ],
      });
    }
  } catch (e) { /* la météo ne bloque jamais le compte rendu */ }

  if (data.equipment?.length) {
    sections.push({
      key: 'inventaire',
      title: 'Inventaire et état des équipements',
      content: [blockTable(
        ['Site', 'Local', 'Équipement', 'Marque', 'Modèle', 'État', 'Vérification', 'Cycle projet', 'Année', 'Coût renouvellement', 'Année cible'],
        data.equipment.map((e) => [
          e.site_name || '',
          e.location_label || '',
          e.type || '',
          e.brand || '',
          e.model || '',
          e.state || '',
          missionLabel('generic', e.verification_status),
          missionLabel('generic', e.lifecycle_status),
          e.installation_year || '',
          e.replacement_cost ?? '',
          e.replacement_year ?? '',
        ])
      )],
    });
  }

  if (m.type === 'assistance_p2_p3' && data.equipment?.length) {
    const byYear = new Map();
    let incomplete = 0;
    for (const equipment of data.equipment) {
      const targetYear = Number(equipment.replacement_year);
      const cost = Number(equipment.replacement_cost) || 0;
      if (!targetYear || equipment.replacement_cost === null || equipment.replacement_cost === undefined || !equipment.expected_lifetime_years) incomplete += 1;
      if (!targetYear) continue;
      const current = byYear.get(targetYear) || { count: 0, cost: 0 };
      current.count += 1;
      current.cost += cost;
      byYear.set(targetYear, current);
    }
    const rows = [...byYear.entries()]
      .sort((a,b) => a[0] - b[0])
      .map(([year,values]) => [year, values.count, values.cost]);
    sections.push({
      key: 'projection_p3',
      title: 'Projection indicative des renouvellements',
      content: [
        blockParagraph('Projection construite à partir des durées de vie, coûts et années cibles renseignés dans la Mission. Elle ne constitue pas automatiquement une décision contractuelle P3.'),
        blockTable(['Année', 'Équipements', 'Coût renseigné'], rows),
        // Jamais dans le rapport : reporté dans « Informations manquantes ».
        ...(incomplete ? [blocManquants([`${incomplete} équipement(s) sans durée de vie, coût ou année cible`], 'Projection indicative des renouvellements')] : []),
      ],
    });
  }

  if (data.installations?.length || data.systems?.length || data.networks?.length) {
    const rows = [];
    for (const installation of data.installations || []) {
      rows.push([
        installation.site_name || '',
        installation.location_label || '',
        'Installation',
        installation.label || '',
        installation.type || '',
        missionLabel('generic', installation.status),
      ]);
    }
    for (const system of data.systems || []) {
      rows.push([
        system.site_name || '',
        '',
        'Système',
        system.label || '',
        [system.installation_label, system.type].filter(Boolean).join(' · '),
        missionLabel('generic', system.status),
      ]);
    }
    for (const network of data.networks || []) {
      rows.push([
        network.site_name || '',
        network.location_label || '',
        'Réseau / circuit',
        network.label || '',
        [network.installation_label, network.system_label, network.type].filter(Boolean).join(' · '),
        missionLabel('generic', network.status),
      ]);
    }
    sections.push({
      key: 'architecture',
      title: 'Architecture technique',
      content: [blockTable(['Site', 'Local', 'Niveau', 'Nom', 'Rattachement / type', 'Statut'], rows)],
    });
  }

  if (data.workstreams?.length) {
    sections.push({
      key: 'volets',
      title: 'Volets / axes de la Mission',
      content: [blockTable(
        ['Volet', 'Type', 'Statut', 'Sujets', 'Sujets ouverts', 'Actions ouvertes', 'Description'],
        data.workstreams.map((row) => [
          row.label || '',
          row.kind || '',
          missionLabel('generic', row.status),
          row.subject_count ?? 0,
          row.open_subject_count ?? 0,
          row.open_action_count ?? 0,
          row.description || '',
        ])
      )],
    });
  }

  if (data.subjects?.length) {
    const rows = [];
    for (const subject of data.subjects) {
      rows.push([
        subject.site_name || '',
        subject.label || '',
        missionLabel('generic', subject.status),
        subject.priority || '',
        subject.open_actions_count ?? 0,
        subject.description || '',
      ]);
      for (const observation of (data.observations || []).filter((row) => row.subject_id === subject.id)) {
        rows.push([
          observation.site_name || subject.site_name || '',
          '↳ Constat',
          '',
          '',
          '',
          [observation.observed_at || observation.created_at || '', observation.content || ''].filter(Boolean).join(' · '),
        ]);
      }
      for (const decision of (data.decisions || []).filter((row) => row.subject_id === subject.id)) {
        rows.push([
          subject.site_name || '',
          '↳ Décision',
          missionLabel('generic', decision.status),
          '',
          '',
          [decision.decided_at || decision.created_at || '', decision.label || '', decision.description || ''].filter(Boolean).join(' · '),
        ]);
      }
    }
    sections.push({
      key: 'sujets',
      title: 'Sujets, constats et décisions',
      content: [blockTable(
        ['Site', 'Sujet / événement', 'Statut', 'Priorité', 'Actions ouvertes', 'Historique / détail'],
        rows
      )],
    });
  }

  if (data.mission?.type === 'expertise_sinistre' && ((data.observations || []).length || (data.hypotheses || []).length)) {
    const rows = [];
    for (const observation of data.observations || []) {
      rows.push([
        observation.observed_at || observation.created_at || '',
        observation.subject_label || '',
        'FAIT',
        observation.content || '',
        [observation.source_type,observation.confidence].filter(Boolean).join(' · '),
        '',
      ]);
    }
    for (const hypothesis of data.hypotheses || []) {
      rows.push([
        hypothesis.created_at || '',
        hypothesis.subject_label || '',
        'HYPOTHÈSE',
        hypothesis.label || '',
        missionLabel('generic', hypothesis.status),
        hypothesis.conclusion || '',
      ]);
    }
    rows.sort((a,b) => String(a[0] || '').localeCompare(String(b[0] || '')));
    sections.push({
      key: 'expertise',
      title: 'Chronologie factuelle, hypothèses et conclusions',
      content: [blockTable(
        ['Date', 'Sujet', 'Nature', 'Élément', 'Source / statut', 'Conclusion'],
        rows
      )],
    });
  }

  if (data.lifecycle?.length) {
    sections.push({
      key: 'cycle_projet',
      title: 'Historique du cycle projet des ouvrages',
      content: [blockTable(
        ['Date', 'Site', 'Équipement', 'État précédent', 'Nouvel état', 'Commentaire'],
        data.lifecycle.map((row) => [
          missionDate(row.effective_date || row.created_at, { withTime: true }),
          row.site_name || '',
          [row.equipment_type,row.equipment_brand,row.equipment_model].filter(Boolean).join(' · '),
          row.from_state || '',
          row.to_state || '',
          row.comment || '',
        ])
      )],
    });
  }

  if (data.visits.length) {
    sections.push({
      key: 'visites',
      title: 'Visites et interventions',
      content: [blockTable(
        ['Date', 'Site', 'Type', 'Statut'],
        data.visits.map((v) => [missionDate(v.visit_date || v.created_at), v.site_name || '', missionLabel('visitType', v.visit_type, 'Visite'), missionLabel('visitStatus', v.status)])
      )],
    });
  }

  if (data.points.length) {
    sections.push({
      key: 'points',
      title: 'Constats, réserves et points à suivre',
      content: [blockTable(
        ['Type', 'Site', 'Point', 'Statut', 'Résultat / qualification', 'Responsable', 'Échéance', 'Coût', 'Imputation'],
        data.points.map((p) => [
          missionLabel('pointType', p.type),
          p.site_name || '',
          p.label || p.description || '',
          missionLabel('pointStatus', p.status),
          p.qualification || '',
          p.responsible_company || p.responsible_name || '',
          missionDate(p.due_date) || p.due_text || '',
          p.cost_estimate ?? '',
          p.allocation || '',
        ])
      )],
    });
  }

  if (data.actionHistory?.length) {
    sections.push({
      key: 'historique_actions',
      title: 'Historique des évolutions d’actions',
      content: [blockTable(
        ['Date', 'Action', 'Champ', 'Avant', 'Après'],
        data.actionHistory.map((row) => {
          let change = {};
          try { change = JSON.parse(row.source_value || '{}'); } catch {}
          return [
            missionDate(row.created_at, { withTime: true }),
            row.action_label || '',
            row.field_name || '',
            change.before ?? '',
            change.after ?? '',
          ];
        })
      )],
    });
  }

  if (data.actions.length) {
    sections.push({
      key: 'actions',
      title: 'Plan d’actions',
      content: [blockTable(
        ['Action', 'Site', 'Responsable', 'Priorité', 'Échéance', 'Coût', 'Statut'],
        data.actions.map((a) => [
          a.label || '',
          a.site_name || '',
          a.responsible_company || a.responsible_name || '',
          a.priority || '',
          missionDate(a.due_date) || a.due_text || '',
          a.cost_estimate ?? '',
          missionLabel('actionStatus', a.status),
        ])
      )],
    });
  }

  if (data.measures.length) {
    sections.push({
      key: 'mesures',
      title: 'Mesures et comparaisons',
      content: [blockTable(
        ['Mesure', 'Valeur', 'Référence', 'Écart', 'Source', 'Statut'],
        data.measures.map((row) => [
          row.type || '',
          measureValue(row),
          row.reference_number !== null && row.reference_number !== undefined
            ? String(row.reference_number) + (row.unit ? ' ' + row.unit : '')
            : (row.reference_text || ''),
          row.delta_percent !== null && row.delta_percent !== undefined
            ? Number(row.delta_percent).toFixed(1) + ' %'
            : (row.delta_number !== null && row.delta_number !== undefined ? String(row.delta_number) : ''),
          row.source_label || missionLabel('measureSource', row.source_type),
          row.anomaly_status === 'to_check' ? 'À contrôler' : '',
        ])
      )],
    });
  }

  if (data.tests.length) {
    sections.push({
      key: 'essais',
      title: 'Essais et mise en service',
      content: [blockTable(
        ['Protocole', 'Équipement', 'Statut', 'Début', 'Fin'],
        data.tests.map((t) => [
          t.protocol_label || '',
          t.equipment_type || '',
          missionLabel('generic', t.status),
          missionDate(t.started_at, { withTime: true }),
          missionDate(t.completed_at, { withTime: true }),
        ])
      )],
    });
  }

  if (data.calculations.length) {
    sections.push({
      key: 'calculs',
      title: 'Calculs',
      content: [blockTable(
        ['Calcul', 'Résultat', 'Unité', 'Formule'],
        data.calculations.map((c) => [
          c.label || '',
          c.result_number ?? c.result_text ?? '',
          c.unit || '',
          c.formula || '',
        ])
      )],
    });
  }

  if (data.scenarios.length) {
    sections.push({
      key: 'scenarios',
      title: 'Scénarios',
      content: [blockTable(
        ['Scénario', 'Investissement', 'Économie annuelle', 'Énergie', 'CO₂', 'TRB'],
        data.scenarios.map((sc) => [
          sc.label || '',
          sc.investment ?? '',
          sc.annual_saving ?? '',
          sc.energy_saving_kwh ?? '',
          sc.co2_saving_kg ?? '',
          sc.payback_years ?? '',
        ])
      )],
    });
  }

  if (data.validations?.length) {
    sections.push({
      key: 'revue_documents',
      title: 'Historique des revues documentaires / VISA',
      content: [blockTable(
        ['Date', 'Document', 'Version', 'Statut', 'Relecteur', 'Commentaire'],
        data.validations.map((row) => [
          missionDate(row.validated_at || row.created_at, { withTime: true }),
          row.document_name || '',
          row.version_label || '',
          missionLabel('generic', row.status),
          row.reviewer_company || row.reviewer_name || '',
          row.comment || '',
        ])
      )],
    });
  }

  if (data.expectedDocuments.length) {
    sections.push({
      key: 'documents',
      title: 'Documents attendus / validation',
      content: [blockTable(
        ['Document', 'Statut', 'Échéance', 'Commentaire'],
        data.expectedDocuments.map((d) => [
          d.label || '',
          missionLabel('generic', d.status),
          d.due_date || d.due_text || '',
          d.comment || '',
        ])
      )],
    });
  }

  const traceRows = buildTrace(data.networkTrace || []);
  if (traceRows.some((i) => i.item_kind === 'segment')) {
    const num = (n, unit) => (n === null || n === undefined ? '' : `${String(n).replace('.', ',')} ${unit}`);
    sections.push({
      key: 'reseau',
      title: 'Réseau · tronçons et regards',
      content: [blockTable(
        ['Élément', 'Chaînage', 'Longueur', 'DN', 'Profondeur', 'État', 'Essai de pression'],
        traceRows.map((i) => (i.item_kind === 'segment'
          ? [`Tronçon ${i.label}`, `${num(i.from, 'm')} → ${num(i.to, 'm')}`, num(i.length_m, 'm'), i.dn || '', '', missionLabel('generic', i.status), [num(i.test_pressure_bar, 'bar'), missionLabel('generic', i.test_result)].filter(Boolean).join(' · ')]
          : [`${nodeTypeLabel(i.node_type)} ${i.label}`, num(i.chainage, 'm'), '', '', num(i.depth_m, 'm'), '', '']))
      )],
    });
  }

  const byForm = new Map();
  for (const entry of data.formEntries || []) {
    if (!byForm.has(entry.form_id)) byForm.set(entry.form_id, { label: entry.form_label, entries: [] });
    byForm.get(entry.form_id).entries.push(entry);
  }
  for (const [formId, form] of byForm) {
    const rows = [];
    for (const entry of form.entries) {
      let fields = [];
      let values = {};
      try { fields = normalizeFormFields(JSON.parse(entry.fields_json || '[]')); } catch {}
      try { values = JSON.parse(entry.values_json || '{}') || {}; } catch {}
      const target = [entry.target_label, entry.status === 'done' ? null : 'brouillon'].filter(Boolean).join(' · ') || 'Fiche';
      for (const item of flattenEntry(fields, values)) {
        if (item.value !== '') rows.push([target, item.label, item.value]);
      }
    }
    if (rows.length) {
      sections.push({
        key: `trame_${formId}`,
        title: `Trame · ${form.label || 'Fiche'}`,
        content: [blockTable(['Fiche', 'Champ', 'Valeur'], rows)],
      });
    }
  }

  // Réseau de froid : compte rendu de la dernière visite, dernier avancement de
  // chaque ouvrage, photos sous leur ouvrage, réserves à jour.
  const visitesParId = new Map((data.visits || []).map((v) => [v.id, v]));
  const froid = sectionAvancementNiveaux((data.formEntries || []).filter((e) => e.form_source === FROID_SOURCE).map((e) => {
    const v = visitesParId.get(e.visit_id);
    return { ...e, visit_date: v?.visit_date || null, visit_time: v?.started_at || v?.created_at || '' };
  }), { points: data.points || [], photos: data.photos || [], aJour: true });
  if (froid) sections.push(froid);

  if (data.photos?.length) {
    sections.push({
      key: 'photos',
      title: 'Index photographique',
      content: [blockTable(
        ['Date', 'Type', 'Libellé', 'Contexte', 'Rôle'],
        data.photos.map((photo) => [
          missionDate(photo.taken_at || photo.created_at, { withTime: true }),
          missionLabel('photoRole', photo.type),
          photo.label || '',
          [
            photo.site_name,
            photo.location_label,
            [photo.equipment_type, photo.equipment_brand, photo.equipment_model].filter(Boolean).join(' · '),
          ].filter(Boolean).join(' · '),
          missionLabel('photoRole', photo.phase_role),
        ])
      )],
    });
  }

  const orderIndex = new Map((recipe.order || []).map((key, index) => [key, index]));
  for (const section of sections) {
    if (recipe.titles?.[section.key]) section.title = recipe.titles[section.key];
  }
  return sections.sort((a, b) => {
    // Trames : juste avant l'index photographique (ou en fin de rapport).
    // Météo du dossier : en tête, juste après le contexte.
    const rank = (key) => (orderIndex.has(key) ? orderIndex.get(key)
      : key === 'meteo' ? (orderIndex.has('contexte') ? orderIndex.get('contexte') + 0.5 : -1)
      : key === 'avancement_niveaux' ? (orderIndex.has('contexte') ? orderIndex.get('contexte') + 0.6 : -0.5)
      : key.startsWith('trame_') ? (orderIndex.has('photos') ? orderIndex.get('photos') - 0.5 : 998) : 999);
    const ai = rank(a.key);
    const bi = rank(b.key);
    return ai - bi;
  });
}

export async function construireRapportMissionPortee(missionId, { siteId = null } = {}) {
  const db = await getDb();
  const data = await loadMissionReportData(db, missionId);
  let scoped = data;
  if (siteId) {
    scoped = {
      ...data,
      sites: data.sites.filter((row) => row.id === siteId),
      visits: data.visits.filter((row) => row.site_id === siteId),
      points: data.points.filter((row) => row.site_id === siteId),
      actions: data.actions.filter((row) => !row.site_id || row.site_id === siteId),
      measures: data.measures.filter((row) => !row.site_id || row.site_id === siteId),
      tests: data.tests.filter((row) => !row.site_id || row.site_id === siteId),
      calculations: data.calculations.filter((row) => !row.site_id || row.site_id === siteId),
      expectedDocuments: data.expectedDocuments.filter((row) => !row.site_id || row.site_id === siteId),
      photos: data.photos.filter((row) => !row.site_id || row.site_id === siteId),
      formEntries: (data.formEntries || []).filter((row) => row.target_type !== 'site' || row.target_id === siteId),
      equipment: data.equipment.filter((row) => row.site_id === siteId),
      locations: data.locations.filter((row) => row.site_id === siteId),
      installations: data.installations.filter((row) => !row.site_id || row.site_id === siteId),
      systems: data.systems.filter((row) => !row.site_name || data.installations.some((installation) => installation.id === row.installation_id && installation.site_id === siteId)),
      networks: data.networks.filter((row) => !row.site_id || row.site_id === siteId),
      components: data.components.filter((row) => data.equipment.some((equipment) => equipment.id === row.equipment_id && equipment.site_id === siteId)),
      subjects: data.subjects.filter((row) => !row.site_id || row.site_id === siteId),
      observations: data.observations.filter((row) => !row.site_id || row.site_id === siteId),
      hypotheses: data.hypotheses.filter((row) => {
        if (!row.subject_id) return true;
        return data.subjects.some((subject) => subject.id === row.subject_id && (!subject.site_id || subject.site_id === siteId));
      }),
      decisions: data.decisions.filter((row) => {
        if (!row.subject_id) return true;
        return data.subjects.some((subject) => subject.id === row.subject_id && (!subject.site_id || subject.site_id === siteId));
      }),
    };
  }
  const profile = await db.getFirstAsync(
    'SELECT * FROM mission_report_profiles WHERE mission_id=? ORDER BY is_default DESC,created_at LIMIT 1',
    [missionId]
  );
  return {
    profile: profile || { id: null, mission_id: missionId, label: getMissionReportRecipe(scoped.mission?.type).label },
    sections: makeAutoSections(scoped).map((section, index) => ({
      id: 'scope_' + (siteId || 'mission') + '_' + section.key,
      mission_id: missionId,
      scope_type: siteId ? 'site' : 'mission',
      scope_id: siteId,
      section_key: section.key,
      title: section.title,
      content_json: JSON.stringify(section.content),
      content_text: null,
      sort_order: index,
      hidden: 0,
      source_type: 'auto_scope',
    })),
    data: scoped,
    scope: { type: siteId ? 'site' : 'mission', id: siteId },
  };
}

export async function initialiserRapportMission(missionId, { forceRefresh = false } = {}) {
  const db = await getDb();
  const data = await loadMissionReportData(db, missionId);
  let profile = await db.getFirstAsync(
    'SELECT * FROM mission_report_profiles WHERE mission_id=? ORDER BY is_default DESC,created_at LIMIT 1',
    [missionId]
  );

  if (!profile) {
    const id = createId('mrp');
    const reportRecipe = getMissionReportRecipe(data.mission.type);
    await db.runAsync(
      'INSERT INTO mission_report_profiles(id,mission_id,type,label,scope,is_default,config_json) VALUES(?,?,?,?,?,?,?)',
      [id, missionId, data.mission.type || 'mission', reportRecipe.label, 'mission', 1, JSON.stringify({ version: 2, recipe: reportRecipe.group })]
    );
    profile = await db.getFirstAsync('SELECT * FROM mission_report_profiles WHERE id=?', [id]);
  }

  if (forceRefresh) {
    await db.runAsync(
      "DELETE FROM mission_report_sections WHERE mission_id=? AND profile_id=? AND source_type='auto'",
      [missionId, profile.id]
    );
  }

  let sections = await db.getAllAsync(
    'SELECT * FROM mission_report_sections WHERE mission_id=? AND profile_id=? ORDER BY sort_order,created_at',
    [missionId, profile.id]
  );

  const existingKeys = new Set(sections.map((row) => row.section_key).filter(Boolean));
  const generated = makeAutoSections(data);
  let nextOrder = sections.length ? Math.max(...sections.map((row) => Number(row.sort_order || 0))) + 1 : 0;
  // Sections jamais retouchées : leur contenu suit les données actuelles (points, mesures, trames…).
  // Une section modifiée, déplacée ou masquée passe en « edited » et reste telle quelle.
  const autoByKey = new Map(sections.filter((row) => row.source_type === 'auto' && row.section_key).map((row) => [row.section_key, row]));
  for (const section of generated) {
    const auto = autoByKey.get(section.key);
    const content = JSON.stringify(section.content);
    if (auto && auto.content_json !== content) {
      await db.runAsync("UPDATE mission_report_sections SET content_json=?,updated_at=datetime('now') WHERE id=?", [content, auto.id]);
    }
  }
  for (const section of generated) {
    if (existingKeys.has(section.key)) continue;
    // La météo va en tête (juste après le contexte), même dans un compte rendu déjà commencé.
    const context = section.key === 'meteo' ? sections.find((row) => row.section_key === 'contexte') : null;
    const order = context ? Number(context.sort_order || 0) + 0.5 : nextOrder++;
    await db.runAsync(
      'INSERT INTO mission_report_sections(id,mission_id,profile_id,scope_type,section_key,title,content_json,sort_order,source_type) VALUES(?,?,?,?,?,?,?,?,?)',
      [createId('mrsec'), missionId, profile.id, 'mission', section.key, section.title, JSON.stringify(section.content), order, 'auto']
    );
  }

  sections = await db.getAllAsync(
    'SELECT * FROM mission_report_sections WHERE mission_id=? AND profile_id=? ORDER BY sort_order,created_at',
    [missionId, profile.id]
  );
  return { profile, sections, data };
}

export async function modifierSectionRapportMission(sectionId, changes = {}) {
  const db = await getDb();
  const allowed = {
    title: 'title',
    contentText: 'content_text',
    contentJson: 'content_json',
    sortOrder: 'sort_order',
    hidden: 'hidden',
  };
  const entries = Object.entries(changes).filter(([key]) => allowed[key]);
  if (!entries.length) return;
  const setters = entries.map(([key]) => allowed[key] + '=?');
  const values = entries.map(([key, value]) => {
    if (key === 'hidden') return value ? 1 : 0;
    if (key === 'contentJson' && value && typeof value !== 'string') return JSON.stringify(value);
    return value;
  });
  setters.push("source_type='edited'");
  setters.push("updated_at=datetime('now')");
  values.push(sectionId);
  await db.runAsync('UPDATE mission_report_sections SET ' + setters.join(',') + ' WHERE id=?', values);
}

export async function ajouterSectionRapportMission({ missionId, profileId, title = 'Nouvelle section', contentText = '', sortOrder = 999 } = {}) {
  const db = await getDb();
  const id = createId('mrsec');
  await db.runAsync(
    'INSERT INTO mission_report_sections(id,mission_id,profile_id,scope_type,title,content_text,sort_order,source_type) VALUES(?,?,?,?,?,?,?,?)',
    [id, missionId, profileId, 'mission', title, contentText, Number(sortOrder) || 999, 'edited']
  );
  return id;
}

export async function supprimerSectionRapportMission(sectionId) {
  const db = await getDb();
  await db.runAsync('DELETE FROM mission_report_sections WHERE id=?', [sectionId]);
}

export async function chargerRapportMission(missionId) {
  const db = await getDb();
  const profile = await db.getFirstAsync(
    'SELECT * FROM mission_report_profiles WHERE mission_id=? ORDER BY is_default DESC,created_at LIMIT 1',
    [missionId]
  );
  if (!profile) return initialiserRapportMission(missionId);
  const [sections, data] = await Promise.all([
    db.getAllAsync('SELECT * FROM mission_report_sections WHERE mission_id=? AND profile_id=? ORDER BY sort_order,created_at', [missionId, profile.id]),
    loadMissionReportData(db, missionId),
  ]);
  return { profile, sections, data };
}
