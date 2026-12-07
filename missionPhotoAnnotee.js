/**
 * Photo annotée pour les livrables : les annotations (cercle, flèche, zone,
 * texte) sont dessinées dans les pixels de la photo, pour que le Word, le PDF
 * et toute visionneuse les montrent. Hors connexion, sans module natif :
 * PNG décodé et réencodé en JavaScript (pako).
 *
 * Les textes deviennent des repères numérotés sur la photo ; leur libellé va
 * dans la légende (« Repères : 1 · Fuite ; 2 · Vanne »).
 *
 * Module pur : aucune dépendance React Native.
 */
import pako from 'pako';

export const COULEUR_ANNOTATION = '#2F7D58';

/**
 * Une seule règle pour le Word, le PDF et l'album (06/12/2026) : une photo est
 * dans le rapport, sauf si on a choisi « Dans le rapport : non ». Les photos
 * existantes restent donc incluses ; l'original n'est jamais supprimé.
 */
export const PHOTO_HORS_RAPPORT = 'excluded';
export function photoDansRapport(photo) {
  return String(photo?.visibility || '') !== PHOTO_HORS_RAPPORT;
}

// ---------------------------------------------------------------- base64 --

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = (() => {
  const t = new Int16Array(256).fill(-1);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

export function base64VersOctets(text) {
  const s = String(text || '').replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((s.length * 3) / 4));
  let o = 0;
  for (let i = 0; i + 1 < s.length; i += 4) {
    const a = B64_INDEX[s.charCodeAt(i)], b = B64_INDEX[s.charCodeAt(i + 1)];
    const c = i + 2 < s.length ? B64_INDEX[s.charCodeAt(i + 2)] : -1;
    const d = i + 3 < s.length ? B64_INDEX[s.charCodeAt(i + 3)] : -1;
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}

export function octetsVersBase64(bytes) {
  let out = '';
  const n = bytes.length;
  for (let i = 0; i < n; i += 3) {
    const a = bytes[i], b = i + 1 < n ? bytes[i + 1] : 0, c = i + 2 < n ? bytes[i + 2] : 0;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)]
      + (i + 1 < n ? B64[((b & 15) << 2) | (c >> 6)] : '=')
      + (i + 2 < n ? B64[c & 63] : '=');
  }
  return out;
}

// ------------------------------------------------------------------- PNG --

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes, start, end) {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;

/** PNG 8 bits non entrelacé (gris, RVB, gris+alpha, RVBA) → { width, height, data RVBA }. Null sinon. */
export function decoderPng(bytes) {
  if (!bytes || bytes.length < 33 || SIGNATURE.some((v, i) => bytes[i] !== v)) return null;
  let pos = 8, width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  const idat = [];
  while (pos + 8 <= bytes.length) {
    const len = u32(bytes, pos);
    const name = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    const data = bytes.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') { width = u32(data, 0); height = u32(data, 4); depth = data[8]; type = data[9]; interlace = data[12]; }
    else if (name === 'IDAT') idat.push(data);
    else if (name === 'IEND') break;
    pos += 12 + len;
  }
  const canaux = { 0: 1, 2: 3, 4: 2, 6: 4 }[type];
  if (!width || !height || depth !== 8 || interlace !== 0 || !canaux) return null;
  const total = idat.reduce((n, c) => n + c.length, 0);
  const joint = new Uint8Array(total);
  let o = 0;
  for (const c of idat) { joint.set(c, o); o += c.length; }
  let brut;
  try { brut = pako.inflate(joint); } catch { return null; }
  const ligne = width * canaux;
  if (brut.length < (ligne + 1) * height) return null;
  const pixels = new Uint8Array(ligne * height);
  for (let y = 0; y < height; y++) {
    const filtre = brut[y * (ligne + 1)];
    const src = y * (ligne + 1) + 1, dst = y * ligne, prec = dst - ligne;
    for (let x = 0; x < ligne; x++) {
      const v = brut[src + x];
      const a = x >= canaux ? pixels[dst + x - canaux] : 0;
      const b = y ? pixels[prec + x] : 0;
      const c = y && x >= canaux ? pixels[prec + x - canaux] : 0;
      let r;
      switch (filtre) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: return null;
      }
      pixels[dst + x] = r & 255;
    }
  }
  if (canaux === 4) return { width, height, data: pixels };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < width * height; i++, j += canaux) {
    const g = pixels[j];
    data[i * 4] = canaux >= 3 ? pixels[j] : g;
    data[i * 4 + 1] = canaux >= 3 ? pixels[j + 1] : g;
    data[i * 4 + 2] = canaux >= 3 ? pixels[j + 2] : g;
    data[i * 4 + 3] = canaux === 4 ? pixels[j + 3] : canaux === 2 ? pixels[j + 1] : 255;
  }
  return { width, height, data };
}

function chunk(nom, data) {
  const out = new Uint8Array(12 + data.length);
  const len = data.length;
  out[0] = len >>> 24; out[1] = (len >>> 16) & 255; out[2] = (len >>> 8) & 255; out[3] = len & 255;
  for (let i = 0; i < 4; i++) out[4 + i] = nom.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out, 4, 8 + len);
  out[8 + len] = crc >>> 24; out[9 + len] = (crc >>> 16) & 255; out[10 + len] = (crc >>> 8) & 255; out[11 + len] = crc & 255;
  return out;
}

/** RVBA → PNG RVB (la photo est opaque), filtre « Sub », deflate. */
export function encoderPng({ width, height, data }) {
  const ligne = width * 3;
  const brut = new Uint8Array((ligne + 1) * height);
  for (let y = 0; y < height; y++) {
    const o = y * (ligne + 1);
    brut[o] = 1;
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4, d = o + 1 + x * 3;
      for (let k = 0; k < 3; k++) {
        const prec = x ? data[s - 4 + k] : 0;
        brut[d + k] = (data[s + k] - prec) & 255;
      }
    }
  }
  const ihdr = new Uint8Array(13);
  ihdr[0] = width >>> 24; ihdr[1] = (width >>> 16) & 255; ihdr[2] = (width >>> 8) & 255; ihdr[3] = width & 255;
  ihdr[4] = height >>> 24; ihdr[5] = (height >>> 16) & 255; ihdr[6] = (height >>> 8) & 255; ihdr[7] = height & 255;
  ihdr[8] = 8; ihdr[9] = 2;
  const parts = [new Uint8Array(SIGNATURE), chunk('IHDR', ihdr), chunk('IDAT', pako.deflate(brut, { level: 6 })), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// --------------------------------------------------------------- dessin --

function couleur(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  const v = parseInt(m ? m[1] : COULEUR_ANNOTATION.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function melanger(img, x, y, rgb, alpha) {
  if (alpha <= 0 || x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const i = (y * img.width + x) * 4, a = Math.min(1, alpha);
  for (let k = 0; k < 3; k++) img.data[i + k] = Math.round(img.data[i + k] * (1 - a) + rgb[k] * a);
}

/** Applique f(x, y) → couverture 0..1 sur un rectangle de pixels. */
function peindre(img, x0, y0, x1, y1, rgb, couverture) {
  const xa = Math.max(0, Math.floor(x0)), xb = Math.min(img.width - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0)), yb = Math.min(img.height - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) melanger(img, x, y, rgb, couverture(x + 0.5, y + 0.5));
}

const bord = (d, demi) => Math.max(0, Math.min(1, demi + 0.5 - d));

function segment(img, x1, y1, x2, y2, epaisseur, rgb) {
  const demi = epaisseur / 2, dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
  peindre(img, Math.min(x1, x2) - demi - 1, Math.min(y1, y2) - demi - 1, Math.max(x1, x2) + demi + 1, Math.max(y1, y2) + demi + 1, rgb, (px, py) => {
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return bord(Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)), demi);
  });
}

function cercle(img, cx, cy, r, epaisseur, rgb, fond = 0) {
  const demi = epaisseur / 2;
  peindre(img, cx - r - demi - 1, cy - r - demi - 1, cx + r + demi + 1, cy + r + demi + 1, rgb, (px, py) => {
    const d = Math.hypot(px - cx, py - cy);
    return Math.max(bord(Math.abs(d - r), demi), d < r ? fond : 0);
  });
}

function disque(img, cx, cy, r, rgb) {
  peindre(img, cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1, rgb, (px, py) => bord(Math.hypot(px - cx, py - cy), r));
}

function rectangle(img, x0, y0, x1, y1, epaisseur, rgb, fond = 0) {
  const demi = epaisseur / 2;
  peindre(img, x0 - demi - 1, y0 - demi - 1, x1 + demi + 1, y1 + demi + 1, rgb, (px, py) => {
    const dedans = px >= x0 && px <= x1 && py >= y0 && py <= y1;
    const dx = Math.max(x0 - px, 0, px - x1), dy = Math.max(y0 - py, 0, py - y1);
    const dBord = dedans ? Math.min(px - x0, x1 - px, py - y0, y1 - py) : Math.hypot(dx, dy);
    return Math.max(bord(dBord, demi), dedans ? fond : 0);
  });
}

// Chiffres 5 × 7 pour les repères numérotés.
const CHIFFRES = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
};

function nombre(img, texte, cx, cy, hauteur, rgb) {
  const pas = hauteur / 7, chiffres = String(texte).split('');
  const largeur = chiffres.length * 6 * pas - pas;
  chiffres.forEach((ch, n) => {
    const motif = CHIFFRES[ch];
    if (!motif) return;
    const x0 = cx - largeur / 2 + n * 6 * pas, y0 = cy - hauteur / 2;
    motif.forEach((ligne, j) => [...ligne].forEach((bit, i) => {
      if (bit === '1') peindre(img, x0 + i * pas, y0 + j * pas, x0 + (i + 1) * pas - 1, y0 + (j + 1) * pas - 1, rgb, () => 1);
    }));
  });
}

const BLANC = [255, 255, 255];

/** Textes des annotations, numérotés dans l'ordre : [{ numero, texte }]. */
export function reperesAnnotations(annotations = []) {
  return (annotations || [])
    .filter((a) => a?.annotation_type === 'text')
    .map((a, i) => ({ numero: i + 1, texte: String(a.text || '').trim() || 'Repère' }));
}

/** « Repères : 1 · Fuite ; 2 · Vanne » ou chaîne vide. */
export function legendeAnnotations(annotations = []) {
  const r = reperesAnnotations(annotations);
  return r.length ? 'Repères : ' + r.map((x) => x.numero + ' · ' + x.texte).join(' ; ') : '';
}

const geo = (a) => (a?.geometry && typeof a.geometry === 'object' ? a.geometry : (() => { try { return JSON.parse(a?.geometry_json || '{}'); } catch { return {}; } })());
const styleDe = (a) => (a?.style && typeof a.style === 'object' ? a.style : (() => { try { return JSON.parse(a?.style_json || '{}'); } catch { return {}; } })());
const n01 = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : d; };

/**
 * Dessine les annotations dans l'image RVBA (modifiée sur place).
 * Coordonnées normalisées 0..1, comme à l'écran d'annotation.
 */
export function dessinerAnnotations(img, annotations = []) {
  const W = img.width, H = img.height, base = Math.min(W, H);
  const trait = Math.max(3, Math.round(W / 220));
  let numero = 0;
  for (const a of annotations || []) {
    const g = geo(a), rgb = couleur(styleDe(a).color);
    if (a.annotation_type === 'circle') {
      cercle(img, n01(g.x) * W, n01(g.y) * H, Math.max(4, Number(g.r || 0.08) * base), trait, rgb, 0.1);
    } else if (a.annotation_type === 'zone') {
      const x0 = Math.min(n01(g.x1), n01(g.x2)) * W, x1 = Math.max(n01(g.x1), n01(g.x2)) * W;
      const y0 = Math.min(n01(g.y1), n01(g.y2)) * H, y1 = Math.max(n01(g.y1), n01(g.y2)) * H;
      rectangle(img, x0, y0, x1, y1, trait, rgb, 0.14);
    } else if (a.annotation_type === 'arrow') {
      const x1 = n01(g.x1) * W, y1 = n01(g.y1) * H, x2 = n01(g.x2) * W, y2 = n01(g.y2) * H;
      const angle = Math.atan2(y2 - y1, x2 - x1), pointe = Math.max(12, W * 0.03);
      segment(img, x1, y1, x2, y2, trait, rgb);
      segment(img, x2, y2, x2 - pointe * Math.cos(angle - Math.PI / 6), y2 - pointe * Math.sin(angle - Math.PI / 6), trait, rgb);
      segment(img, x2, y2, x2 - pointe * Math.cos(angle + Math.PI / 6), y2 - pointe * Math.sin(angle + Math.PI / 6), trait, rgb);
    } else if (a.annotation_type === 'text') {
      numero += 1;
      const r = Math.max(10, W * 0.022), cx = n01(g.x) * W, cy = n01(g.y) * H;
      disque(img, cx, cy, r + trait * 0.6, BLANC);
      disque(img, cx, cy, r, rgb);
      nombre(img, numero, cx, cy, r * 1.1, BLANC);
    }
  }
  return img;
}

/** PNG en base64 + annotations → PNG annoté en base64 (null si le PNG n'est pas lisible). */
export function photoAnnoteeBase64(pngBase64, annotations = []) {
  const img = decoderPng(base64VersOctets(pngBase64));
  if (!img) return null;
  dessinerAnnotations(img, annotations);
  return octetsVersBase64(encoderPng(img));
}
