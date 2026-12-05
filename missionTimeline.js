/**
 * Frise du dossier : modèle pur (testable sous Node).
 * Une seule ligne de temps pour les phases, les visites, les jalons / objectifs
 * et la courbe des réserves (ouvertes, levées). Les dates sont des numéros de
 * jour (jours depuis 1970, calendrier local) pour que l'étirement d'une phase
 * se fasse au jour près, sans fuseau qui décale.
 */

const DAY_MS = 86400000;

/** Numéro de jour d'une date (AAAA-MM-JJ, horodatage SQLite UTC, ISO ou Date). */
export function toDay(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Math.floor(value);
  const text = String(value);
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (ymd) return Math.round(Date.UTC(+ymd[1], +ymd[2] - 1, +ymd[3]) / DAY_MS);
  const sqliteUtc = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(text);
  const date = value instanceof Date ? value : new Date(sqliteUtc ? `${text.replace(' ', 'T')}Z` : text);
  if (Number.isNaN(date.getTime())) return null;
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** Numéro de jour → « AAAA-MM-JJ ». */
export function fromDay(day) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function dayLabel(day, { withYear = false } = {}) {
  const d = new Date(day * DAY_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ''}`;
}

const CLOSED = new Set(['closed', 'no_follow_up', 'cancelled', 'done']);
const PHASE_DONE = new Set(['done', 'completed']);
const PHASE_OFF = new Set(['skipped', 'cancelled']);

export function phaseTone(status) {
  if (PHASE_DONE.has(status)) return 'done';
  if (status === 'active' || status === 'in_progress') return 'active';
  if (PHASE_OFF.has(status)) return 'off';
  return 'planned';
}

function visitDay(v) {
  return toDay(v.visit_date) ?? toDay(v.started_at) ?? toDay(v.created_at);
}

/**
 * Tout ce que la frise dessine. Une phase sans date prend celles de ses visites
 * (inferred), sinon reste « à placer » (start null).
 */
export function buildTimeline({ mission = {}, phases = [], visits = [], points = [], milestones = [], today = new Date() } = {}) {
  const now = toDay(today);
  const visitList = visits
    .map((v) => ({ id: v.id, day: visitDay(v), status: v.status || 'draft', type: v.visit_type || '', phaseId: v.phase_id || null }))
    .filter((v) => v.day !== null)
    .sort((a, b) => a.day - b.day);

  const phaseList = [...phases]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || String(a.id).localeCompare(String(b.id)))
    .map((p) => {
      let start = toDay(p.start_date);
      let end = toDay(p.end_date);
      let inferred = false;
      const own = visitList.filter((v) => v.phaseId === p.id);
      if (start === null && own.length) { start = own[0].day; inferred = true; }
      if (end === null && own.length) { end = own[own.length - 1].day; inferred = true; }
      if (start !== null && end === null) end = phaseTone(p.status) === 'active' ? Math.max(start, now) : start;
      if (end !== null && start === null) start = end;
      if (start !== null && end < start) end = start;
      return { id: p.id, label: p.label || 'Phase', status: p.status || 'planned', tone: phaseTone(p.status), start, end, inferred, visits: own.length };
    });

  const events = points.map((p) => {
    const opened = toDay(p.source_date) ?? toDay(p.created_at);
    const closed = CLOSED.has(p.status) ? (toDay(p.closed_at) ?? toDay(p.verified_at) ?? toDay(p.updated_at) ?? opened) : null;
    return { opened, closed: closed !== null && opened !== null && closed < opened ? opened : closed };
  }).filter((e) => e.opened !== null);

  const marks = milestones.map((m) => ({
    id: m.id,
    kind: m.kind === 'objective' ? 'objective' : 'milestone',
    label: m.label || (m.kind === 'objective' ? 'Objectif' : 'Jalon'),
    day: toDay(m.due_date),
    done: !!m.done_at,
    targetOpen: m.target_open === null || m.target_open === undefined || m.target_open === '' ? null : Number(m.target_open),
  })).filter((m) => m.day !== null).sort((a, b) => a.day - b.day);

  const days = [now, toDay(mission.start_date), toDay(mission.end_date), toDay(mission.created_at),
    ...visitList.map((v) => v.day), ...marks.map((m) => m.day),
    ...phaseList.flatMap((p) => [p.start, p.end]), ...events.flatMap((e) => [e.opened, e.closed])]
    .filter((d) => d !== null && Number.isFinite(d));
  let start = Math.min(...days) - 2;
  let end = Math.max(...days) + 3;
  if (end - start < 14) { const mid = Math.round((start + end) / 2); start = mid - 7; end = mid + 7; }

  const curve = reserveCurve(events, start, Math.min(end, now));
  const openAt = (day) => events.filter((e) => e.opened <= day && (e.closed === null || e.closed > day)).length;
  for (const m of marks) {
    if (m.kind !== 'objective' || m.targetOpen === null) continue;
    const reachedNow = openAt(Math.min(m.day, now)) <= m.targetOpen;
    m.state = m.day > now ? (reachedNow ? 'reached' : 'upcoming') : (reachedNow ? 'reached' : 'missed');
  }
  for (const m of marks) if (m.kind === 'milestone') m.state = m.done ? 'reached' : m.day < now ? 'late' : 'upcoming';

  return { today: now, start, end, phases: phaseList, visits: visitList, milestones: marks, curve, events, openNow: openAt(now), lifted: events.filter((e) => e.closed !== null && e.closed <= now).length };
}

/** Courbe en marches : un point par jour où le nombre de réserves ouvertes change. */
export function reserveCurve(events, start, end) {
  const changes = new Set([start, end]);
  for (const e of events) { changes.add(e.opened); if (e.closed !== null) changes.add(e.closed); }
  return [...changes].filter((d) => d >= start && d <= end).sort((a, b) => a - b).map((day) => ({
    day,
    open: events.filter((e) => e.opened <= day && (e.closed === null || e.closed > day)).length,
    lifted: events.filter((e) => e.closed !== null && e.closed <= day).length,
  }));
}

/** Le dossier avance-t-il ? Une phrase, un ton. */
export function pulse(timeline, { window = 14, quiet = 21 } = {}) {
  const { today, visits, events, openNow, phases, milestones } = timeline;
  if (!visits.length && !events.length && !phases.some((p) => p.start !== null) && !milestones.length) {
    return { tone: 'idle', text: 'Frise vide : place une phase, une visite ou un jalon.' };
  }
  const activity = [...visits.map((v) => v.day), ...events.flatMap((e) => [e.opened, e.closed])].filter((d) => d !== null && d <= today);
  const last = activity.length ? Math.max(...activity) : null;
  const before = events.filter((e) => e.opened <= today - window && (e.closed === null || e.closed > today - window)).length;
  const liftedRecent = events.filter((e) => e.closed !== null && e.closed > today - window && e.closed <= today).length;
  const late = milestones.filter((m) => m.state === 'late' || m.state === 'missed');
  if (late.length) return { tone: 'warn', text: `${late.length === 1 ? `« ${late[0].label} » dépassé` : `${late.length} jalons dépassés`} · ${openNow} réserve${openNow > 1 ? 's' : ''} ouverte${openNow > 1 ? 's' : ''}.` };
  if (last !== null && today - last > quiet && openNow > 0) return { tone: 'warn', text: `Le dossier stagne : rien depuis ${today - last} jours, ${openNow} réserve${openNow > 1 ? 's' : ''} ouverte${openNow > 1 ? 's' : ''}.` };
  if (liftedRecent > 0 && openNow <= before) return { tone: 'good', text: `Le dossier avance : ${liftedRecent} réserve${liftedRecent > 1 ? 's' : ''} levée${liftedRecent > 1 ? 's' : ''} en ${window} jours, ${openNow} encore ouverte${openNow > 1 ? 's' : ''}.` };
  if (openNow > before) return { tone: 'warn', text: `Les réserves montent : ${openNow} ouverte${openNow > 1 ? 's' : ''}, contre ${before} il y a ${window} jours.` };
  return { tone: 'good', text: openNow ? `${openNow} réserve${openNow > 1 ? 's' : ''} ouverte${openNow > 1 ? 's' : ''} · dernière activité ${last !== null ? dayLabel(last) : '—'}.` : 'Aucune réserve ouverte.' };
}

/** Dates proposées pour poser à la suite les phases sans date : une semaine chacune, après la dernière phase datée. */
export function sequencePhases(timeline, length = 7) {
  const placed = timeline.phases.filter((p) => p.start !== null);
  let next = Math.max(timeline.today, ...placed.map((p) => p.end + 1));
  return timeline.phases.filter((p) => p.start === null).map((p) => {
    const slot = { id: p.id, start: next, end: next + length - 1 };
    next += length;
    return slot;
  });
}

/** Étire une phase par un bord ; le début ne dépasse jamais la fin. */
export function stretchPhase(phase, edge, day) {
  if (edge === 'start') return { start: Math.min(day, phase.end), end: phase.end };
  if (edge === 'end') return { start: phase.start, end: Math.max(day, phase.start) };
  const shift = day - phase.start;
  return { start: phase.start + shift, end: phase.end + shift };
}

/** Échelle : jour ↔ abscisse. */
export function scale(timeline, width, pad = 16) {
  const span = Math.max(1, timeline.end - timeline.start);
  const px = (width - pad * 2) / span;
  return {
    px,
    x: (day) => pad + (day - timeline.start) * px,
    day: (x) => Math.round(timeline.start + (x - pad) / px),
  };
}

/** Graduations lisibles : semaines, quinzaines ou mois selon la place. */
export function ticks(timeline, px) {
  const out = [];
  const step = px >= 18 ? 7 : px >= 7 ? 14 : 0;
  if (step) {
    // Lundis (le 5 janvier 1970 était un lundi : jour 4).
    const first = timeline.start + ((4 - timeline.start) % 7 + 7) % 7;
    for (let d = first; d <= timeline.end; d += step) out.push({ day: d, label: dayLabel(d) });
    return out;
  }
  for (let d = timeline.start; d <= timeline.end; d += 1) {
    if (new Date(d * DAY_MS).getUTCDate() === 1) out.push({ day: d, label: dayLabel(d, { withYear: new Date(d * DAY_MS).getUTCMonth() === 0 }) });
  }
  return out;
}

/** Abscisse → numéro de jour, sans déborder de la frise. */
export function clampDay(timeline, day) {
  return Math.max(timeline.start, Math.min(timeline.end, day));
}
