/** Add visit metadata without changing any official template cell or control. */
export const VISIT_TIME_KEY = 'Heure de visite';
export function isVisitTimeKey(value) {
  return /^heure (?:de (?:la )?)?visite$/i.test(String(value || '').trim());
}
export function formatVisitTime(date = new Date()) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
export function maskVisitTime(value) {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}
export function validVisitTime(value) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value ?? '').trim());
}
export function visitTimeLocation(panels = {}) {
  const dates = [];
  for (const [panelId, sections] of Object.entries(panels)) {
    for (const [section, fields] of Object.entries(sections || {})) {
      for (const field of fields || []) {
        if (isVisitTimeKey(field.cle)) return { panelId, section, cle: field.cle };
        if (/^date de (?:la )?visite$/i.test(String(field.cle || '')) || field.meta === 'dateVisite') dates.push({ panelId, section, field });
      }
    }
  }
  const date = dates.find(item => item.field.cle === 'Date de visite') || dates[0];
  return date ? { panelId: date.panelId, section: date.section, cle: VISIT_TIME_KEY } : null;
}
export function withVisitTimePanels(panels = {}) {
  const slot = visitTimeLocation(panels);
  if (!slot) return panels;
  const fields = panels[slot.panelId][slot.section];
  const existing = fields.findIndex(field => isVisitTimeKey(field.cle));
  if (existing >= 0 && !fields[existing].hiddenInApp) return panels;
  const next = [...fields];
  if (existing >= 0) next[existing] = { ...next[existing], hiddenInApp: false };
  else {
    const dateIndex = fields.findIndex(field => /^date de (?:la )?visite$/i.test(String(field.cle || '')) || field.meta === 'dateVisite');
    next.splice(dateIndex + 1, 0, { cle: slot.cle, type: 'champ', meta: 'heureVisite', textOnly: true });
  }
  return { ...panels, [slot.panelId]: { ...panels[slot.panelId], [slot.section]: next } };
}
