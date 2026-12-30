/**
 * Tiny illustration toolkit. Every sprite in the game is authored with these helpers so that ink
 * colour, line weight, light direction and paint texture are identical everywhere.
 *
 * House rules: warm maroon ink outline, light from the top-left, one crescent of shade on the
 * lower-right, one highlight on the upper-left, faint dry-brush gouache texture.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export const INK = '#4b1d1b';
export const SW = 7;

/** The painted version of a sprite, if there is one: art/custom/<name>.webp or .png. */
const dir = path.join(import.meta.dirname, 'custom');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(webp|png)$/.test(f)) : [];
export const painted = (name) => files.filter((f) => path.parse(f).name === name).map((f) => path.join(dir, f))[0];
/** The same as PNG data for pictures inside drawings: the SVG renderer cannot read WebP. Backgrounds are never nested. */
const inline = new Map(await Promise.all(files.filter((f) => !f.startsWith('bg_')).map(async (f) => [path.parse(f).name, (await sharp(path.join(dir, f)).resize(520, 520, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 3 }).toBuffer()).toString('base64')])));

let uid = 0;
export const id = () => `i${(uid += 1).toString(36)}`;

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;

/** Ellipse / rounded-rect / smooth closed blob / smooth open line path strings. */
export const E = (cx, cy, rx, ry = rx) =>
  `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0z`;
export const R = (x, y, w, h, r = 20) => {
  const q = Math.min(r, w / 2, h / 2);
  return `M${f(x + q)} ${f(y)}h${f(w - 2 * q)}q${f(q)} 0 ${f(q)} ${f(q)}v${f(h - 2 * q)}q0 ${f(q)} ${f(-q)} ${f(q)}h${f(-(w - 2 * q))}q${f(-q)} 0 ${f(-q)} ${f(-q)}v${f(-(h - 2 * q))}q0 ${f(-q)} ${f(q)} ${f(-q)}z`;
};
export function S(pts, closed = true, k = 6) {
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / k)} ${f(b[1] + (c[1] - a[1]) / k)} ${f(c[0] - (e[0] - b[0]) / k)} ${f(c[1] - (e[1] - b[1]) / k)} ${f(c[0])} ${f(c[1])}`;
  }
  return closed ? `${d}z` : d;
}
/** Polar blob: r(theta) sampled n times. */
export const P = (cx, cy, r, n = 40, sy = 1) =>
  S(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const q = r(t, i);
    return [cx + Math.cos(t) * q, cy + Math.sin(t) * q * sy];
  }));

/** Main painted shape: base colour + shade crescent + optional clipped extras + ink outline. */
export function shape(d, base, o = {}) {
  const c = id();
  const { sh = null, off = [-9, -12], hi = null, hiOff = [12, 16], in: inner = '', sw = SW, ink = INK } = o;
  let s = `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">`;
  s += `<path d="${d}" fill="${sh ?? base}"/>`;
  if (sh) s += `<path d="${d}" fill="${base}" transform="translate(${off})"/>`;
  if (hi) {
    const m = id();
    s += `<mask id="${m}"><path d="${d}" fill="#fff"/><path d="${d}" fill="#000" transform="translate(${hiOff})"/></mask><path d="${d}" fill="${hi}" mask="url(#${m})"/>`;
  }
  s += `${inner}</g>`;
  if (sw) s += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  return s;
}
export const fill = (d, c, a = 1) => `<path d="${d}" fill="${c}"${a < 1 ? ` opacity="${a}"` : ''}/>`;
export const line = (d, c = INK, w = 5, a = 1) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${a < 1 ? ` opacity="${a}"` : ''}/>`;
export const g = (t, ...b) => `<g transform="${t}">${b.join('')}</g>`;
export const text = (x, y, s, size, c, w = 700) =>
  `<text x="${x}" y="${y}" font-family="DejaVu Sans" font-weight="${w}" font-size="${size}" fill="${c}" text-anchor="middle">${s}</text>`;
/** Soft gouache glint. */
export const glint = (x, y, rx, ry, rot = -30, a = 0.75) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${a}" transform="rotate(${rot} ${x} ${y})"/>`;

export const grad = (stops, o = {}) => {
  const i = id();
  const { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = o;
  const body = stops.map(([p, c, a]) => `<stop offset="${p}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const def = o.radial
    ? `<radialGradient id="${i}" cx="${o.cx ?? 0.5}" cy="${o.cy ?? 0.5}" r="${o.r ?? 0.5}">${body}</radialGradient>`
    : `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${body}</linearGradient>`;
  return [def, `url(#${i})`];
};

/** Registry */
export const SPRITES = {};
export function sprite(name, w, h, body, o = {}) {
  if (SPRITES[name]) throw new Error(`duplicate sprite ${name}`);
  SPRITES[name] = { w, h, body, ...o };
}
/** Re-use an already drawn sprite inside another one (dishes, garden plants, scenes). */
export function use(name, x, y, w, rot = 0, extra = '') {
  const s = SPRITES[name];
  if (!s) throw new Error(`unknown sprite ${name}`);
  const k = w / s.w, own = inline.get(name);
  // A painted version is also used inside dishes and scenes.
  const body = own ? `<image width="${s.w}" height="${s.h}" href="data:image/png;base64,${own}"/>` : s.body;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(k * 1000) / 1000}) translate(${-s.w / 2} ${-s.h / 2})" ${extra}>${body}</g>`;
}

export function toSvg({ w, h, body, texture = 1, wobble = 3 }) {
  const u = Math.max(w, h);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>
<filter id="paint" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed="4" result="w"/>
<feDisplacementMap in="SourceGraphic" in2="w" scale="${wobble * 2.2}" xChannelSelector="R" yChannelSelector="G" result="s"/>
<feTurbulence type="fractalNoise" baseFrequency="${u > 900 ? '0.006 0.02' : '0.014 0.042'}" numOctaves="4" seed="9" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 .30  0 0 0 0 .10  0 0 0 0 .05  0 0 0 ${1.9 * texture} ${-0.86 * texture}" result="dk"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .86  ${-2.2 * texture} 0 0 0 ${0.98 * texture}" result="lt"/>
<feComposite in="dk" in2="s" operator="in" result="d1"/><feComposite in="lt" in2="s" operator="in" result="l1"/>
<feComponentTransfer in="d1" result="d2"><feFuncA type="linear" slope=".12"/></feComponentTransfer>
<feComponentTransfer in="l1" result="l2"><feFuncA type="linear" slope=".22"/></feComponentTransfer>
<feMerge><feMergeNode in="s"/><feMergeNode in="d2"/><feMergeNode in="l2"/></feMerge></filter></defs>
<g filter="url(#paint)">${body}</g></svg>`;
}
