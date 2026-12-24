/**
 * npm run art:import
 *
 * Takes pictures from art/gemini/<sprite name>.png (or .jpg/.webp), removes the flat background,
 * trims, scales to the sprite's canvas and writes art/custom/<name>.png. The build then uses that
 * picture instead of the drawing. Delete the file in art/custom to go back.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SPRITES } from './lib.mjs';

for (const f of ['props', 'food', 'scenes', 'dishes']) await import(`./sprites/${f}.mjs`);
const dir = path.resolve(import.meta.dirname, 'gemini'), out = path.resolve(import.meta.dirname, 'custom');
fs.mkdirSync(dir, { recursive: true });
const files = fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
if (!files.length) console.log('Nothing in art/gemini yet. Prompts and file names are in art/PROMPTS.md.');

/** Flood fill from the borders, so white plates and eggs inside the outline survive. */
export async function cutout(file) {
  const { data, info } = await sharp(file).resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  if ([0, w - 1, (h - 1) * w, h * w - 1].some((i) => data[i * 4 + 3] < 10)) return sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ background: '#0000', threshold: 4 }).png().toBuffer();
  const bg = [0, 1, 2].map((c) => [0, w - 1, (h - 1) * w, h * w - 1].map((i) => data[i * 4 + c]).sort((a, b) => a - b)[1]);
  const far = (i) => Math.max(...[0, 1, 2].map((c) => Math.abs(data[i * 4 + c] - bg[c])));
  const seen = new Uint8Array(w * h), stack = [];
  const push = (i) => { if (!seen[i] && far(i) < 34) { seen[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    if (x) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  for (let i = 0; i < w * h; i++) if (seen[i]) data[i * 4 + 3] = 0;
  // Soften the one-pixel rim and pull the background colour out of it.
  for (let i = 0; i < w * h; i++) {
    if (seen[i]) continue;
    const x = i % w;
    if ((x && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || seen[i - w] || seen[i + w]) data[i * 4 + 3] = Math.min(255, Math.round((far(i) / 120) * 255));
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ background: '#0000', threshold: 4 }).png().toBuffer();
}

for (const f of files) {
  const name = path.parse(f).name, s = SPRITES[name];
  if (!s) { console.warn(`skipped ${f}: there is no sprite called "${name}"`); continue; }
  const src = path.join(dir, f), dest = path.join(out, `${name}.png`);
  if (s.opaque) await sharp(src).resize(s.w, s.h, { fit: 'cover' }).png().toFile(dest);
  else {
    const pad = 6;
    await sharp(await cutout(src)).resize(s.w - pad * 2, s.h - pad * 2, { fit: 'contain', background: '#0000' }).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#0000' }).png().toFile(dest);
  }
  console.log(`${name} <- ${f}`);
}
