import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getDb } from './db.js';
import { missionLabel } from './missionLabels.js';
import { COULEUR_ANNOTATION, legendeAnnotations } from './missionPhotoAnnotee.js';

const PDF_MIME = 'application/pdf';

function safe(value = 'Mission') {
  return String(value || 'Mission')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_\.-]+|[_\.-]+$/g, '')
    .slice(0, 100) || 'Mission';
}

function clean(value) {
  const out = String(value ?? '').trim();
  return out || '';
}

function wrapText(value, maxChars = 82) {
  const words = clean(value).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
      continue;
    }
    if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

async function imageBytes(uri) {
  if (!uri) return null;
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists || info.isDirectory) return null;
    return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  } catch {
    return null;
  }
}

async function embedPhoto(pdf, row) {
  const uri = row.thumbnail_uri || row.preview_uri || row.file_uri;
  const base64 = await imageBytes(uri);
  if (!base64) return null;
  const lower = String(uri || '').toLowerCase();
  try {
    if (lower.endsWith('.png')) return pdf.embedPng(base64);
    return pdf.embedJpg(base64);
  } catch {
    try { return await pdf.embedJpg(base64); } catch {}
    try { return await pdf.embedPng(base64); } catch {}
    return null;
  }
}

async function loadAlbumData(missionId, mode = 'all') {
  const db = await getDb();
  const mission = await db.getFirstAsync(
    `SELECT m.*,c.name AS client_name
     FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id
     WHERE m.id=?`,
    [missionId]
  );
  if (!mission) throw new Error('Mission introuvable.');

  const rows = await db.getAllAsync(
    `SELECT p.*,s.name AS site_name,l.label AS location_label,
      e.type AS equipment_type,e.brand AS equipment_brand,e.model AS equipment_model,
      pt.label AS point_label,pt.status AS point_status,pt.type AS point_type,
      a.label AS action_label,a.status AS action_status
     FROM mission_photos p
     LEFT JOIN mission_sites s ON s.id=p.site_id
     LEFT JOIN mission_locations l ON l.id=p.location_id
     LEFT JOIN mission_equipment e ON e.id=p.equipment_id
     LEFT JOIN mission_points pt ON pt.id=p.point_id
     LEFT JOIN mission_actions a ON a.id=p.action_id
     WHERE p.mission_id=?
     ORDER BY s.name,COALESCE(p.taken_at,p.created_at),p.created_at`,
    [missionId]
  );

  let photos = rows;
  if (mode === 'report') {
    photos = rows.filter((row) => ['report','client'].includes(String(row.visibility || '')));
  } else if (mode === 'issues') {
    photos = rows.filter((row) =>
      Boolean(row.point_id || row.action_id)
      || ['before','after'].includes(String(row.phase_role || ''))
      || ['reserve','control','action'].includes(String(row.point_type || ''))
    );
  }

  const annotations = await db.getAllAsync(
    `SELECT a.* FROM mission_photo_annotations a JOIN mission_photos p ON p.id=a.photo_id WHERE p.mission_id=? ORDER BY a.created_at`,
    [missionId]
  ).catch(() => []);
  for (const row of photos) row.annotations = annotations.filter((a) => a.photo_id === row.id);

  return { mission, photos };
}

function couleurPdf(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  const v = parseInt(m ? m[1] : COULEUR_ANNOTATION.slice(1), 16);
  return rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
}

function json(value) {
  if (value && typeof value === 'object') return value;
  try { return JSON.parse(value || '{}') || {}; } catch { return {}; }
}

/** Annotations dessinées en vectoriel sur l'image posée en (x, y, w, h) ; repères texte numérotés. */
function dessinerAnnotationsPdf(page, annotations, { x, y, w, h }, font) {
  const px = (v) => x + Math.max(0, Math.min(1, Number(v) || 0)) * w;
  const py = (v) => y + h - Math.max(0, Math.min(1, Number(v) || 0)) * h;
  const trait = Math.max(1.2, w / 260);
  let numero = 0;
  for (const a of annotations || []) {
    const g = json(a.geometry_json ?? a.geometry);
    const color = couleurPdf(json(a.style_json ?? a.style).color);
    if (a.annotation_type === 'circle') {
      page.drawCircle({ x: px(g.x), y: py(g.y), size: Math.max(3, Number(g.r || 0.08) * Math.min(w, h)), borderColor: color, borderWidth: trait, color, opacity: 0.1, borderOpacity: 1 });
    } else if (a.annotation_type === 'zone') {
      const x0 = Math.min(px(g.x1), px(g.x2)), x1 = Math.max(px(g.x1), px(g.x2));
      const y0 = Math.min(py(g.y1), py(g.y2)), y1 = Math.max(py(g.y1), py(g.y2));
      page.drawRectangle({ x: x0, y: y0, width: x1 - x0, height: y1 - y0, borderColor: color, borderWidth: trait, color, opacity: 0.14, borderOpacity: 1 });
    } else if (a.annotation_type === 'arrow') {
      const x1 = px(g.x1), y1 = py(g.y1), x2 = px(g.x2), y2 = py(g.y2);
      const angle = Math.atan2(y2 - y1, x2 - x1), pointe = Math.max(5, w * 0.03);
      page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: trait, color });
      for (const d of [-Math.PI / 6, Math.PI / 6]) {
        page.drawLine({ start: { x: x2, y: y2 }, end: { x: x2 - pointe * Math.cos(angle + d), y: y2 - pointe * Math.sin(angle + d) }, thickness: trait, color });
      }
    } else if (a.annotation_type === 'text') {
      numero += 1;
      const r = Math.max(5, w * 0.022), cx = px(g.x), cy = py(g.y);
      page.drawCircle({ x: cx, y: cy, size: r + trait * 0.6, color: rgb(1, 1, 1) });
      page.drawCircle({ x: cx, y: cy, size: r, color });
      const t = String(numero), size = r * 1.2;
      page.drawText(t, { x: cx - font.widthOfTextAtSize(t, size) / 2, y: cy - size * 0.36, size, font, color: rgb(1, 1, 1) });
    }
  }
}

function contextText(row) {
  return [
    row.site_name,
    row.location_label,
    [row.equipment_type,row.equipment_brand,row.equipment_model].filter(Boolean).join(' · '),
  ].filter(Boolean).join(' › ');
}

function linkedText(row) {
  return [
    row.point_label ? 'Point : ' + row.point_label : null,
    row.action_label ? 'Action : ' + row.action_label : null,
    row.phase_role ? 'Rôle : ' + missionLabel('photoRole', row.phase_role, row.phase_role) : null,
  ].filter(Boolean).join(' · ');
}

export async function preparerAlbumPhotosMission(missionId, { mode = 'all' } = {}) {
  const { mission, photos } = await loadAlbumData(missionId, mode);
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 40;
  const usableWidth = pageWidth - margin * 2;
  const slotHeight = 355;

  if (!photos.length) {
    const page = pdf.addPage([pageWidth,pageHeight]);
    page.drawText('Album photos Mission', { x: margin, y: pageHeight - 70, size: 18, font: bold, color: rgb(0.12,0.22,0.17) });
    page.drawText(mission.label || mission.reference || mission.id, { x: margin, y: pageHeight - 96, size: 11, font: regular, color: rgb(0.25,0.32,0.29) });
    page.drawText('Aucune photo dans cette sélection.', { x: margin, y: pageHeight - 140, size: 11, font: regular, color: rgb(0.35,0.40,0.38) });
  }

  for (let index = 0; index < photos.length; index += 1) {
    const slot = index % 2;
    let page;
    if (slot === 0) {
      page = pdf.addPage([pageWidth,pageHeight]);
      page.drawText('Album photos · ' + (mission.label || mission.reference || 'Mission'), {
        x: margin, y: pageHeight - 32, size: 10, font: bold, color: rgb(0.12,0.30,0.21),
      });
      page.drawText(
        mode === 'report' ? 'Sélection rapport/client' : mode === 'issues' ? 'Photos liées aux points / actions' : 'Toutes les photos',
        { x: margin, y: pageHeight - 47, size: 7.5, font: regular, color: rgb(0.40,0.45,0.43) }
      );
    } else {
      page = pdf.getPages()[pdf.getPageCount() - 1];
    }

    const row = photos[index];
    const top = pageHeight - 65 - slot * slotHeight;
    const image = await embedPhoto(pdf, row);

    page.drawText(String(index + 1).padStart(3,'0') + ' · ' + (row.label || row.type || 'Photo'), {
      x: margin, y: top, size: 10, font: bold, color: rgb(0.12,0.22,0.17),
    });

    let metaY = top - 15;
    const contextLines = wrapText(contextText(row), 88);
    for (const line of contextLines) {
      page.drawText(line, { x: margin, y: metaY, size: 7.2, font: regular, color: rgb(0.35,0.40,0.38) });
      metaY -= 10;
    }
    const linkedLines = wrapText([linkedText(row), legendeAnnotations(row.annotations)].filter(Boolean).join(' · '), 88);
    for (const line of linkedLines) {
      page.drawText(line, { x: margin, y: metaY, size: 7.2, font: regular, color: rgb(0.18,0.38,0.27) });
      metaY -= 10;
    }

    const imageTop = metaY - 5;
    const imageBottom = top - 300;
    const maxHeight = Math.max(120, imageTop - imageBottom);
    if (image) {
      const dims = image.scale(1);
      const ratio = Math.min(usableWidth / dims.width, maxHeight / dims.height);
      const w = dims.width * ratio;
      const h = dims.height * ratio;
      page.drawImage(image, {
        x: margin + (usableWidth - w) / 2,
        y: imageTop - h,
        width: w,
        height: h,
      });
      dessinerAnnotationsPdf(page, row.annotations, { x: margin + (usableWidth - w) / 2, y: imageTop - h, w, h }, bold);
    } else {
      page.drawRectangle({
        x: margin, y: imageBottom, width: usableWidth, height: maxHeight,
        borderWidth: 0.8, borderColor: rgb(0.75,0.78,0.77),
      });
      page.drawText('Image indisponible dans le stockage local.', {
        x: margin + 12, y: imageBottom + maxHeight / 2, size: 8, font: regular, color: rgb(0.45,0.48,0.47),
      });
    }

    page.drawText(clean(row.taken_at || row.created_at), {
      x: margin, y: top - 319, size: 6.7, font: regular, color: rgb(0.48,0.50,0.49),
    });
  }

  const base64 = await pdf.saveAsBase64({ dataUri: false });
  const suffix = mode === 'report' ? 'Selection_rapport' : mode === 'issues' ? 'Points_actions' : 'Toutes';
  return {
    base64,
    name: 'Album_photos_' + safe(mission.label || mission.reference || mission.id) + '_' + suffix + '.pdf',
    count: photos.length,
    mission,
  };
}

export async function exporterAlbumPhotosMission(missionId, { mode = 'all', share = true } = {}) {
  const out = await preparerAlbumPhotosMission(missionId, { mode });
  const root = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (!root) throw new Error('Stockage temporaire indisponible.');
  const uri = root + out.name;
  await FileSystem.writeAsStringAsync(uri, out.base64, { encoding: FileSystem.EncodingType.Base64 });
  if (share && await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: PDF_MIME, dialogTitle: 'Exporter l’album photos de la Mission' });
  }
  return { ...out, uri };
}
