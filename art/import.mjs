/**
 * npm run art:import            every picture in art/gemini
 * node art/import.mjs fruit     only this sheet
 *
 * Takes repainted sheets from art/gemini/<sheet>.png (or .jpg/.webp), removes the magenta, cuts them
 * up and writes one art/custom/<sprite>.webp per object. The build then uses those pictures instead of
 * the drawings. A file named after a single sprite works too.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SPRITES, toSvg, painted } from './lib.mjs';
import { SHEETS, layout, KEY } from './sheets.mjs';

const dir = path.resolve(import.meta.dirname, 'gemini'), out = path.resolve(import.meta.dirname, 'custom');
fs.mkdirSync(dir, { recursive: true });
const only = process.argv.slice(2), SAVE = { quality: 94, alphaQuality: 100, effort: 5 };
const files = fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && (!only.length || only.includes(path.parse(f).name)));
if (!files.length) console.log('Nothing in art/gemini yet. See art/PROMPTS.md.');

/** Where the drawing itself sits inside its canvas; the painted one is put in the same place. */
async function drawnBox(name) {
  const s = SPRITES[name], alias = s.alias && painted(s.alias);
  const { data, info } = await sharp(s.alias ? alias : Buffer.from(toSvg(s))).resize(s.w, s.h, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return box(info.width, info.height, (i) => data[i * 4 + 3] > 60);
}
function box(w, h, solid) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(y * w + x)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const clampB = (v) => Math.max(0, Math.min(255, Math.round(v)));

/** Magenta becomes see-through, and the blended rim keeps only its own colour. */
async function keyed(file, w, h) {
  const { data } = await sharp(file).flatten({ background: '#ff00ff' }).resize(w, h, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // The painted magenta is rarely exact: measure it along the border.
  const bg = [0, 1, 2].map((c) => { const v = []; for (let x = 0; x < w; x += 7) v.push(data[x * 4 + c], data[((h - 1) * w + x) * 4 + c]); return v.sort((a, b) => a - b)[v.length >> 1]; });
  if (Math.min(bg[0], bg[2]) - bg[1] < 90) throw new Error(`the background is not magenta (${bg})`);
  const full = Math.min(bg[0], bg[2]) - bg[1];
  for (let i = 0; i < w * h; i++) {
    const p = i * 4, pink = Math.min(data[p], data[p + 2]) - data[p + 1];
    // Magenta has red and blue equally far above green. Pinks and purples in the art stay well below it.
    const balance = 1 - Math.min(1, Math.abs(data[p] - bg[0] - (data[p + 2] - bg[2])) / 150);
    let k = Math.max(0, (pink / full - 0.3) / 0.6) * (balance > 0.35 ? 1 : 0);
    if (k <= 0) continue;
    k = Math.min(1, k);
    const a = 1 - k;
    for (let c = 0; c < 3; c++) data[p + c] = a < 0.04 ? 75 : clampB((data[p + c] - k * bg[c]) / a);
    data[p + 3] = Math.round(a * 255);
  }
  // Right at the cut, even a faint pink tint comes from the background.
  let edge = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) edge[i] = data[i * 4 + 3] < 250 ? 1 : 0;
  for (let ring = 0; ring < 3; ring++) {
    const grown = Uint8Array.from(edge);
    for (let i = 0; i < w * h; i++) {
      const x = i % w;
      if (!(edge[i] || (x && edge[i - 1]) || (x < w - 1 && edge[i + 1]) || edge[i - w] || edge[i + w])) continue;
      grown[i] = 1;
      const p = i * 4, tint = Math.min(data[p], data[p + 2]) - data[p + 1];
      if (tint > 0) { data[p] -= tint; data[p + 2] -= tint; }
    }
    edge = grown;
  }
  return data;
}

/** Every separate blob goes to the cell it is centred in, so an object that drifted a little stays whole. */
function split(data, w, h, L) {
  const label = new Int32Array(w * h).fill(-1), blobs = [], stack = [];
  for (let s = 0; s < w * h; s++) {
    if (label[s] >= 0 || data[s * 4 + 3] < 60) continue;
    const id = blobs.length, b = { n: 0, sx: 0, sy: 0 };
    label[s] = id; stack.push(s);
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i - x) / w;
      b.n++; b.sx += x; b.sy += y;
      for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, y > 0], [i + w, y < h - 1]]) if (ok && label[j] < 0 && data[j * 4 + 3] >= 60) { label[j] = id; stack.push(j); }
    }
    blobs.push(b);
  }
  const cols = new Set(L.cells.map((c) => Math.round(c.cx))).size, rows = new Set(L.cells.map((c) => Math.round(c.cy))).size;
  const owner = blobs.map((b) => (b.n < 50 ? -1 : Math.floor(b.sx / b.n / (w / cols)) + Math.floor(b.sy / b.n / (h / rows)) * cols));
  return L.cells.map((_, n) => {
    const mine = (i) => label[i] >= 0 && owner[label[i]] === n;
    return { box: box(w, h, mine), mine };
  });
}

/** Pictures Gemini tends to change the shape of. */
const FIT = {
  stretch: ['sink', 'mound', 'hole', 'kitchen_front', 'table_front'],
  /** Cut a part of the painting (fractions x, y, w, h) before placing it: counters run off both sides of the screen. */
  crop: { kitchen_front: [0.068, 0, 0.864, 0.985], carton: [0, 0.44, 1, 0.56] },
  /** Make a wide book tall by stretching only the plain strip between its rings. */
  middle: { book: [0.42, 0.53] },
};
async function reshape(name, cut) {
  const { width: w, height: h } = await sharp(cut).metadata(), c = FIT.crop[name], m = FIT.middle[name];
  if (c) return sharp(cut).extract({ left: Math.round(c[0] * w), top: Math.round(c[1] * h), width: Math.floor(c[2] * w), height: Math.floor(c[3] * h) }).png().toBuffer();
  if (!m) return cut;
  const s = SPRITES[name], tall = Math.round((w * s.h) / s.w), a = Math.round(m[0] * h), b = Math.round(m[1] * h), mid = tall - a - (h - b);
  const strip = (top, height, to) => sharp(cut).extract({ left: 0, top, width: w, height }).resize(w, to, { fit: 'fill' }).png().toBuffer();
  return sharp({ create: { width: w, height: tall, channels: 4, background: '#0000' } }).composite([{ input: await strip(0, a, a), left: 0, top: 0 }, { input: await strip(a, b - a, mid), left: 0, top: a }, { input: await strip(b, h - b, h - b), left: 0, top: a + mid }]).png().toBuffer();
}
async function place(name, cut, note) {
  cut = await reshape(name, cut);
  const s = SPRITES[name], d = await drawnBox(name), { width, height } = await sharp(cut).metadata();
  // Same size and centre as the drawing. Small differences in proportion are stretched away.
  const rx = d.w / width, ry = d.h / height, r = Math.min(rx, ry), lim = FIT.stretch.includes(name) ? 1e9 : r * 1.1;
  const w = Math.max(1, Math.round(width * Math.min(rx, lim))), h = Math.max(1, Math.round(height * Math.min(ry, lim)));
  const off = Math.max(rx, ry) / r;
  const input = await sharp(cut).resize(w, h, { fit: 'fill' }).png().toBuffer();
  await sharp({ create: { width: s.w, height: s.h, channels: 4, background: '#0000' } }).composite([{ input, left: Math.max(0, Math.round(d.x + (d.w - w) / 2)), top: Math.max(0, Math.round(d.y + (d.h - h) / 2)) }]).webp(SAVE).toFile(path.join(out, `${name}.webp`));
  console.log(`  ${name}${off > 1.25 && !FIT.stretch.includes(name) ? `   <- CHECK: shape differs a lot from the drawing (${off.toFixed(2)}x)` : ''}${note ?? ''}`);
}

let bad = 0;
for (const f of files) {
  const id = path.parse(f).name, src = path.join(dir, f);
  if (!SHEETS[id] && !SPRITES[id]) { console.warn(`skipped ${f}: no sheet or sprite has that name`); bad += 1; continue; }
  console.log(f);
  try {
    const sheet = SHEETS[id] ? layout(id) : { bg: SPRITES[id].opaque, w: 1024, h: 1024, cells: [{ name: id, cx: 512, cy: 512 }] };
    if (sheet.bg) {
      const { w, h } = SPRITES[sheet.cells[0].name];
      await sharp(src).resize(w, h, { fit: 'cover' }).webp(SAVE).toFile(path.join(out, `${sheet.cells[0].name}.webp`));
      console.log(`  ${sheet.cells[0].name}`);
      continue;
    }
    const m = await sharp(src).metadata(), w = Math.min(2048, m.width), h = Math.round((w * m.height) / m.width);
    if (Math.abs(w / h / (sheet.w / sheet.h) - 1) > 0.06 && SHEETS[id]) console.warn(`  CHECK: expected ${sheet.ratio}, got ${m.width}x${m.height}`);
    const data = await keyed(src, w, h), parts = split(data, w, h, sheet);
    for (const [n, part] of parts.entries()) {
      const { name } = sheet.cells[n], b = part.box;
      if (b.w < 8 || b.h < 8) { console.warn(`  ${name}   <- MISSING, keeping the old picture`); bad += 1; continue; }
      const cut = Buffer.alloc(b.w * b.h * 4);
      for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
        const i = (b.y + y) * w + b.x + x;
        // Soft rim pixels are below the blob threshold; keep them if they touch this object.
        if (part.mine(i) || (data[i * 4 + 3] && data[i * 4 + 3] < 60 && (part.mine(i - 1) || part.mine(i + 1) || part.mine(i - w) || part.mine(i + w)))) data.copy(cut, (y * b.w + x) * 4, i * 4, i * 4 + 4);
      }
      await place(name, await sharp(cut, { raw: { width: b.w, height: b.h, channels: 4 } }).png().toBuffer());
    }
  } catch (e) { console.warn(`  skipped: ${e.message}`); bad += 1; }
}
if (bad) console.log(`\n${bad} thing(s) above need a look.`);
