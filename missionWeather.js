/**
 * Météo du dossier : modèle pur (testable sous Node).
 * Le résumé qu'on montre au client ou au chef : quelques indicateurs, tous
 * calculés depuis les données de la Mission (visites, réserves, mesures,
 * actions, documents, phases, jalons), un ciel qui les résume, et pour chaque
 * chiffre la liste qui le compose. Les indicateurs affichés, leur ordre et
 * leurs objectifs sont des préférences d'affichage (rien n'est stocké en base).
 */
import { dayLabel, toDay } from './missionTimeline.js';

export const WEATHER_INDICATORS = Object.freeze([
  { key: 'progress', label: 'Avancement', target: { kind: 'min', value: 100, unit: '%' } },
  { key: 'reserves', label: 'Réserves ouvertes', target: { kind: 'max', value: 0 } },
  { key: 'measures', label: 'Mesures hors plage', target: { kind: 'max', value: 0 } },
  { key: 'nextStep', label: 'Prochaine étape', target: null },
  { key: 'actionsLate', label: 'Actions en retard', target: { kind: 'max', value: 0 } },
  { key: 'documents', label: 'Documents attendus', target: { kind: 'max', value: 0 } },
  { key: 'milestone', label: 'Prochain jalon', target: null },
  { key: 'visits', label: 'Visites', target: null },
]);
const BY_KEY = Object.fromEntries(WEATHER_INDICATORS.map((i) => [i.key, i]));
export const DEFAULT_WEATHER_PREFS = Object.freeze({ shown: ['progress', 'reserves', 'measures', 'nextStep'], targets: {} });

export function weatherPrefKey(missionId) {
  return `mission.weather.view:${missionId}`;
}

/** Préférences relues sans jamais casser : clés inconnues ignorées, au moins un indicateur. */
export function normalizeWeatherPrefs(raw) {
  let value = raw;
  if (typeof raw === 'string') { try { value = JSON.parse(raw); } catch { value = null; } }
  const shown = Array.isArray(value?.shown) ? [...new Set(value.shown.filter((k) => BY_KEY[k]))] : [];
  const targets = {};
  for (const [k, v] of Object.entries(value?.targets || {})) {
    if (BY_KEY[k]?.target && Number.isFinite(Number(v))) targets[k] = Number(v);
  }
  return { shown: shown.length ? shown : [...DEFAULT_WEATHER_PREFS.shown], targets };
}

export function targetOf(key, prefs) {
  const def = BY_KEY[key]?.target;
  if (!def) return null;
  return { ...def, value: prefs?.targets?.[key] ?? def.value };
}

/** Déplace un indicateur d'un cran dans l'ordre affiché. */
export function moveIndicator(prefs, key, delta) {
  const shown = [...prefs.shown];
  const i = shown.indexOf(key);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= shown.length) return prefs;
  [shown[i], shown[j]] = [shown[j], shown[i]];
  return { ...prefs, shown };
}

export function toggleIndicator(prefs, key) {
  if (!BY_KEY[key]) return prefs;
  const on = prefs.shown.includes(key);
  if (on && prefs.shown.length === 1) return prefs;
  return { ...prefs, shown: on ? prefs.shown.filter((k) => k !== key) : [...prefs.shown, key] };
}

const CLOSED = new Set(['closed', 'no_follow_up', 'cancelled', 'done', 'validated']);
const DOC_DONE = new Set(['received', 'validated', 'approved', 'not_applicable', 'cancelled']);
const BLOCKING = /urgent|bloqu|critique|haute|high/i;
const NOT_TRACKED = new Set(['information', 'decision']);

const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const who = (row) => row.responsible_company || row.responsible_name || '';

function closedDay(row) {
  return toDay(row.closed_at) ?? toDay(row.verified_at) ?? toDay(row.updated_at);
}

function fmtValue(m) {
  const v = m.value_number ?? m.value_text;
  if (v === null || v === undefined || v === '') return '';
  const n = typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v);
  return `${n}${m.unit ? ` ${m.unit}` : ''}`;
}

function toneFor(value, target) {
  if (!target || value === null || value === undefined) return 'info';
  if (target.kind === 'max') return value <= target.value ? 'good' : value >= target.value + 3 ? 'bad' : 'warn';
  return value >= target.value ? 'good' : 'info';
}

function progress({ phases, progressValues, visits }, target) {
  const byVisitDay = new Map(visits.map((v) => [v.id, toDay(v.visit_date) ?? toDay(v.started_at) ?? toDay(v.created_at)]));
  const values = progressValues
    .filter((p) => Number.isFinite(Number(p.value_number)))
    .map((p) => ({ value: Math.max(0, Math.min(100, Number(p.value_number))), day: byVisitDay.get(p.visit_id) ?? toDay(p.source_date) ?? toDay(p.created_at) ?? 0, visit: p.visit_id || p.id }))
    .sort((a, b) => a.day - b.day);
  if (values.length) {
    const last = values[values.length - 1];
    const prev = [...values].reverse().find((v) => v.visit !== last.visit && v.day <= last.day);
    const delta = prev ? Math.round(last.value - prev.value) : null;
    return {
      value: Math.round(last.value), display: `${Math.round(last.value)} %`,
      detail: delta === null ? 'saisi pendant la visite' : `${delta >= 0 ? '+' : ''}${delta} point${Math.abs(delta) > 1 ? 's' : ''} depuis la visite précédente`,
      tone: delta !== null && delta < 0 ? 'warn' : toneFor(last.value, target), target,
      items: [...values].reverse().map((v, i) => ({ id: `p${i}`, label: `${Math.round(v.value)} %`, meta: v.day ? dayLabel(v.day, { withYear: true }) : '' })),
      route: 'MissionTimeline',
    };
  }
  const counted = phases.filter((p) => !['skipped', 'cancelled'].includes(p.status));
  if (counted.length) {
    const score = counted.reduce((s, p) => s + (['done', 'completed'].includes(p.status) ? 1 : ['active', 'in_progress'].includes(p.status) ? 0.5 : 0), 0);
    const pct = Math.round((score / counted.length) * 100);
    const done = counted.filter((p) => ['done', 'completed'].includes(p.status)).length;
    return {
      value: pct, display: `${pct} %`, detail: `selon les phases · ${done}/${counted.length} terminée${done > 1 ? 's' : ''}`,
      tone: toneFor(pct, target), target,
      items: counted.map((p) => ({ id: p.id, label: p.label || 'Phase', meta: ['done', 'completed'].includes(p.status) ? 'Terminée' : ['active', 'in_progress'].includes(p.status) ? 'En cours' : 'Prévue' })),
      route: 'MissionTimeline',
    };
  }
  return { value: null, display: '—', detail: 'à saisir pendant la visite', tone: 'idle', target, items: [], route: 'MissionTimeline' };
}

function reserves({ points }, target, today) {
  const tracked = points.filter((p) => !NOT_TRACKED.has(p.type));
  const open = tracked.filter((p) => !CLOSED.has(p.status));
  const blocking = open.filter((p) => BLOCKING.test(String(p.priority || '')));
  const liftedWeek = tracked.filter((p) => CLOSED.has(p.status) && (closedDay(p) ?? -Infinity) > today - 7).length;
  const sorted = [...open].sort((a, b) => Number(BLOCKING.test(String(b.priority || ''))) - Number(BLOCKING.test(String(a.priority || ''))) || String(a.due_date || '9').localeCompare(String(b.due_date || '9')));
  return {
    value: open.length, display: String(open.length),
    detail: [blocking.length ? `dont ${plural(blocking.length, 'bloquante')}` : null, liftedWeek ? `${plural(liftedWeek, 'levée')} cette semaine` : null].filter(Boolean).join(', ') || (open.length ? 'aucune bloquante' : 'tout est levé'),
    tone: blocking.length ? 'bad' : toneFor(open.length, target), target,
    items: sorted.map((p) => ({ id: p.id, label: p.label || 'Réserve', meta: [BLOCKING.test(String(p.priority || '')) ? 'Bloquante' : null, who(p), p.due_date ? `échéance ${dayLabel(toDay(p.due_date))}` : null].filter(Boolean).join(' · '), tone: BLOCKING.test(String(p.priority || '')) ? 'bad' : null })),
    blocking: blocking.length,
  };
}

function measuresOut({ measures }, target) {
  const latest = new Map();
  for (const m of measures) {
    const key = `${m.equipment_id || m.point_id || m.location_id || m.site_id || '-'}|${String(m.type || '').trim().toLowerCase()}`;
    const at = String(m.measured_at || m.created_at || '');
    if (!latest.has(key) || at > latest.get(key).at) latest.set(key, { ...m, at });
  }
  const out = [...latest.values()].filter((m) => m.anomaly_status === 'to_check');
  return {
    value: out.length, display: String(out.length),
    detail: out.length ? out.slice(0, 2).map((m) => [m.type || 'Mesure', fmtValue(m)].filter(Boolean).join(' ')).join(', ') : latest.size ? `${plural(latest.size, 'mesure')} dans la plage` : 'aucune mesure',
    tone: latest.size || out.length ? toneFor(out.length, target) : 'idle', target,
    items: out.map((m) => ({ id: m.id, label: m.type || 'Mesure', meta: [fmtValue(m), m.equipment_label || m.equipment_type || ''].filter(Boolean).join(' · '), tone: 'warn' })),
    route: 'MissionMeasurements',
  };
}

function nextStep({ actions, points, milestones, phases }, today) {
  const rank = (row) => [toDay(row.due_date) ?? Infinity, BLOCKING.test(String(row.priority || '')) ? 0 : 1];
  const cmp = (a, b) => { const [da, pa] = rank(a); const [db, pb] = rank(b); return da - db || pa - pb; };
  const openActions = actions.filter((a) => !CLOSED.has(a.status)).sort(cmp);
  const dueOpenPoints = points.filter((p) => !CLOSED.has(p.status) && !NOT_TRACKED.has(p.type) && p.due_date).sort(cmp);
  const candidates = [
    ...openActions.map((a) => ({ id: a.id, label: a.label, who: who(a), day: toDay(a.due_date), kind: 'Action' })),
    ...dueOpenPoints.map((p) => ({ id: p.id, label: p.label || 'Réserve', who: who(p), day: toDay(p.due_date), kind: 'Réserve' })),
  ].sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity));
  const mark = milestones.filter((m) => !m.done_at && toDay(m.due_date) !== null).sort((a, b) => toDay(a.due_date) - toDay(b.due_date))[0];
  const phase = phases.find((p) => ['active', 'in_progress'].includes(p.status)) || phases.find((p) => p.status === 'planned');
  const first = candidates[0] || (mark ? { id: mark.id, label: mark.label, who: '', day: toDay(mark.due_date), kind: 'Jalon' } : null) || (phase ? { id: phase.id, label: phase.label, who: '', day: toDay(phase.end_date), kind: 'Phase' } : null);
  if (!first) return { value: null, display: 'Rien de prévu', detail: 'ajoute une action ou un jalon', tone: 'idle', target: null, items: [], route: 'MissionActions' };
  const late = first.day !== null && first.day < today;
  return {
    value: first.label, display: first.label,
    detail: [first.kind !== 'Action' ? first.kind : null, first.who, first.day !== null ? `${late ? 'en retard depuis le' : 'échéance'} ${dayLabel(first.day)}` : null].filter(Boolean).join(' · '),
    tone: late ? 'bad' : 'info', target: null,
    items: candidates.slice(0, 8).map((c) => ({ id: c.id, label: c.label, meta: [c.kind, c.who, c.day !== null ? dayLabel(c.day) : null].filter(Boolean).join(' · '), tone: c.day !== null && c.day < today ? 'bad' : null })),
    route: first.kind === 'Jalon' || first.kind === 'Phase' ? 'MissionTimeline' : 'MissionActions',
  };
}

function actionsLate({ actions }, target, today) {
  const late = actions.filter((a) => !CLOSED.has(a.status) && toDay(a.due_date) !== null && toDay(a.due_date) < today).sort((a, b) => toDay(a.due_date) - toDay(b.due_date));
  const open = actions.filter((a) => !CLOSED.has(a.status)).length;
  return {
    value: late.length, display: String(late.length), detail: `${plural(open, 'action ouverte', 'actions ouvertes')}`,
    tone: open || late.length ? toneFor(late.length, target) : 'idle', target,
    items: late.map((a) => ({ id: a.id, label: a.label, meta: [who(a), `prévue le ${dayLabel(toDay(a.due_date))}`].filter(Boolean).join(' · '), tone: 'bad' })),
    route: 'MissionActions',
  };
}

function documents({ expectedDocuments }, target, today) {
  const missing = expectedDocuments.filter((d) => !DOC_DONE.has(d.status));
  const late = missing.filter((d) => toDay(d.due_date) !== null && toDay(d.due_date) < today);
  return {
    value: missing.length, display: String(missing.length),
    detail: expectedDocuments.length ? (late.length ? `dont ${plural(late.length, 'en retard', 'en retard')}` : `${expectedDocuments.length - missing.length}/${expectedDocuments.length} reçus`) : 'aucun document attendu',
    tone: expectedDocuments.length ? (late.length ? 'bad' : toneFor(missing.length, target)) : 'idle', target,
    items: missing.map((d) => ({ id: d.id, label: d.label, meta: d.due_date ? `attendu le ${dayLabel(toDay(d.due_date))}` : '', tone: late.includes(d) ? 'bad' : null })),
  };
}

function milestone({ milestones }, today) {
  const open = milestones.filter((m) => !m.done_at && toDay(m.due_date) !== null).sort((a, b) => toDay(a.due_date) - toDay(b.due_date));
  const late = open.filter((m) => toDay(m.due_date) < today);
  const next = open.find((m) => toDay(m.due_date) >= today);
  return {
    value: next ? next.label : null, display: late.length ? late[0].label : next ? next.label : 'Aucun',
    detail: late.length ? `dépassé depuis le ${dayLabel(toDay(late[0].due_date))}` : next ? `le ${dayLabel(toDay(next.due_date), { withYear: true })}` : 'pose-les sur la frise',
    tone: late.length ? 'bad' : next ? 'info' : 'idle', target: null,
    items: open.map((m) => ({ id: m.id, label: m.label, meta: dayLabel(toDay(m.due_date), { withYear: true }), tone: toDay(m.due_date) < today ? 'bad' : null })),
    route: 'MissionTimeline',
  };
}

function visitsInd({ visits }, today) {
  const days = visits.map((v) => toDay(v.visit_date) ?? toDay(v.started_at) ?? toDay(v.created_at)).filter((d) => d !== null).sort((a, b) => b - a);
  const since = days.length ? today - days[0] : null;
  return {
    value: visits.length, display: String(visits.length),
    detail: since === null ? 'aucune visite' : since === 0 ? 'dernière aujourd’hui' : `dernière il y a ${plural(since, 'jour')}`,
    tone: since !== null && since > 30 ? 'warn' : visits.length ? 'info' : 'idle', target: null,
    items: [...visits].sort((a, b) => String(b.visit_date || b.created_at).localeCompare(String(a.visit_date || a.created_at))).map((v) => ({ id: v.id, label: v.visit_type || 'Visite', meta: [v.site_name || '', (toDay(v.visit_date) ?? toDay(v.created_at)) !== null ? dayLabel(toDay(v.visit_date) ?? toDay(v.created_at), { withYear: true }) : ''].filter(Boolean).join(' · ') })),
  };
}

/** Tous les indicateurs (affichés ou non) et le ciel calculé sur ceux affichés. */
export function computeWeather(data = {}, prefs = DEFAULT_WEATHER_PREFS, todayValue = new Date()) {
  const d = {
    phases: [], visits: [], points: [], actions: [], measures: [], progressValues: [], expectedDocuments: [], milestones: [], ...data,
  };
  // Une action née d'une réserve se termine avec elle : réserve levée = action plus à faire.
  const closedPoints = new Set(d.points.filter((pt) => CLOSED.has(pt.status)).map((pt) => pt.id));
  d.actions = d.actions.map((a) => (a.source_point_id && closedPoints.has(a.source_point_id) && !CLOSED.has(a.status) ? { ...a, status: 'closed' } : a));
  const today = toDay(todayValue);
  const p = normalizeWeatherPrefs(prefs);
  const all = {
    progress: progress(d, targetOf('progress', p)),
    reserves: reserves(d, targetOf('reserves', p), today),
    measures: measuresOut(d, targetOf('measures', p)),
    nextStep: nextStep(d, today),
    actionsLate: actionsLate(d, targetOf('actionsLate', p), today),
    documents: documents(d, targetOf('documents', p), today),
    milestone: milestone(d, today),
    visits: visitsInd(d, today),
  };
  for (const [key, ind] of Object.entries(all)) ind.key = key;
  for (const [key, ind] of Object.entries(all)) ind.label = BY_KEY[key].label;
  const shown = p.shown.map((k) => all[k]);
  return { indicators: all, shown, sky: sky(shown), prefs: p };
}

/** Le ciel : beau temps, éclaircies, averses ou orage, avec ses raisons. */
export function sky(shown) {
  const bad = shown.filter((i) => i.tone === 'bad');
  const warn = shown.filter((i) => i.tone === 'warn');
  const reasons = [...bad, ...warn].map((i) => `${i.label} : ${i.display}${i.detail ? ` (${i.detail})` : ''}`);
  if (shown.every((i) => i.tone === 'idle')) return { kind: 'idle', label: 'Pas encore de relevé', reasons: ['La météo se calcule dès la première visite.'] };
  if (bad.length >= 2) return { kind: 'storm', label: 'Orage', reasons };
  if (bad.length === 1) return { kind: 'rain', label: 'Averses', reasons };
  if (warn.length) return { kind: 'partly', label: 'Éclaircies', reasons };
  return { kind: 'sun', label: 'Beau temps', reasons: ['Rien de bloquant, tout est dans les objectifs.'] };
}

/** Texte à coller dans un courriel ou Teams. */
export function weatherText(missionLabel, weather, todayValue = new Date()) {
  const lines = [`Météo du dossier — ${missionLabel || 'Mission'} — ${dayLabel(toDay(todayValue), { withYear: true })}`, `${weather.sky.label}`];
  for (const i of weather.shown) lines.push(`• ${i.label} : ${i.display}${i.detail ? ` — ${i.detail}` : ''}`);
  return lines.join('\n');
}
