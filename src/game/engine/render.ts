import { ART, type ArtName } from '../artManifest';
import type { Run } from '../run';
import { getImage, getVariant } from './images';
import { clamp, dist, Ease, lerp, type V } from './math';
import type { Particle } from './particles';
import type { Scene } from './scene';
import type { Gesture, Prop } from './types';

export const PLAY_W = 1080, PLAY_H = 1920, BG_H = 2400;
const INK = '#4b1d1b', CREAM = '#fff6e0';
export interface View { w: number; h: number; k: number; ox: number; oy: number }

/**
 * Tall phones show the whole 1080 x 1920 table. On anything wider (tablets, computers) only the part that is used,
 * from `top` to `bottom`, has to fit under the buttons (`hud` pixels), so everything on it is much bigger.
 */
export function fitView(w: number, h: number, [top, bottom]: readonly [number, number] = [0, PLAY_H], hud = 0): View {
  const edge = 10, k = Math.max(Math.min(w / PLAY_W, h / PLAY_H), Math.min(w / PLAY_W, (h - hud - edge) / (bottom - top)));
  const oy = Math.min(Math.max((h - PLAY_H * k) / 2, hud - top * k), h - edge - bottom * k);
  return { w, h, k, ox: (w - PLAY_W * k) / 2, oy };
}
type C = CanvasRenderingContext2D;

function drawArt(c: C, name: ArtName, w: number, src: CanvasImageSource = getImage(name)) {
  if (src instanceof HTMLImageElement && (!src.complete || !src.naturalWidth)) return;
  const h = (w * ART[name][1]) / ART[name][0];
  c.drawImage(src, -w / 2, -h / 2, w, h);
}

function drawProp(c: C, s: Scene, p: Prop) {
  if (p.hidden || p.a <= 0.01) return;
  const h = s.height(p), t = s.time;
  c.save();
  if (p.clipY != null) { c.beginPath(); c.rect(-400, -1000, PLAY_W + 800, 1000 + p.clipY); c.clip(); }
  if (p.clipX != null) { c.beginPath(); c.rect(-600, -1000, 600 + p.clipX, PLAY_H + 2000); c.clip(); }
  const bob = p.bob ? Math.sin(t * 2.2 + p.seq) * 5 * p.bob : 0;
  const wob = p.wob > 0 ? Math.sin(p.wob * 34) * p.wob * 16 : 0;
  const tr = (dx = 0, dy = 0) => { c.translate(p.x + wob + dx, p.y + bob + dy); if (p.rot) c.rotate((p.rot * Math.PI) / 180); c.scale(p.s, p.s * p.sy); };
  c.globalAlpha = clamp(p.a, 0, 1);
  if (p.art && !p.flat && !p.ghost) {
    const sh = getVariant(p.art, 'shadow');
    if (sh) {
      const lift = s.held?.prop === p ? Math.min(1, s.held.age * 8) : 0;
      c.save();
      c.globalAlpha *= 0.2 - lift * 0.05;
      tr(5 + lift * 14, 12 + lift * 30);
      if (p.cut) { const cw = p.w * p.cut.p; c.beginPath(); c.rect(-p.w / 2 + cw, -h, p.w, h * 2); c.clip(); }
      drawArt(c, p.art, p.w, sh);
      c.restore();
    }
  }
  tr();
  if (p.ghost) c.globalAlpha *= 0.3 + Math.sin(t * 3) * 0.07;
  if (p.draw) p.draw(c, p, t);
  if (p.art) {
    if (p.cut) {
      const x = -p.w / 2 + p.w * p.cut.p;
      c.save(); c.beginPath(); c.rect(-p.w, -h, x + p.w, h * 2); c.clip(); drawArt(c, p.cut.art, p.w); c.restore();
      c.save(); c.beginPath(); c.rect(x, -h, p.w * 2, h * 2); c.clip(); drawArt(c, p.art, p.w); c.restore();
    } else drawArt(c, p.art, p.w);
    // A table or cloth as wide as the play area carries on past its sides on wide screens (mirrored, without the rough edge of the picture).
    if (p.flat && p.w >= PLAY_W) for (const side of [-1, 1]) {
      c.save(); c.translate(side * (p.w - 16), 0); c.scale(-1, 1);
      c.beginPath(); c.rect(side > 0 ? -p.w : 8 - p.w / 2, -h, p.w * 1.5 - 8, h * 2); c.clip();
      drawArt(c, p.art, p.w); c.restore();
    }
    const a = c.globalAlpha;
    if (p.mix && p.mix.p > 0.01) { c.globalAlpha = a * p.mix.p; drawArt(c, p.mix.art, p.w); }
    if (p.dirt > 0.01) { const d = getVariant(p.art, 'dirt'); if (d) { c.globalAlpha = a * p.dirt; drawArt(c, p.art, p.w, d); } }
  }
  c.restore();
}

function star(c: C, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath();
}
function heart(c: C, r: number) {
  c.beginPath();
  c.moveTo(0, r * 0.9);
  c.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.4);
  c.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9);
}
function drawParticle(c: C, p: Particle) {
  const k = p.t / p.life;
  c.save();
  c.translate(p.x, p.y);
  c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
  c.lineJoin = 'round';
  switch (p.kind) {
    case 'steam': c.globalAlpha = Math.sin(k * Math.PI) * 0.34; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, p.size * (0.6 + k), 0, 7); c.fill(); break;
    case 'ring': c.globalAlpha = 1 - k; c.strokeStyle = '#eefbff'; c.lineWidth = 8 * (1 - k) + 1; c.beginPath(); c.ellipse(0, 0, p.size * (0.3 + k), p.size * (0.3 + k) * 0.7, 0, 0, 7); c.stroke(); break;
    case 'bubble': c.strokeStyle = '#ffffff'; c.fillStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, p.size * (0.7 + k * 0.4), 0, 7); c.fill(); c.stroke(); break;
    case 'star': case 'heart':
      c.rotate(p.kind === 'heart' ? Math.sin(p.rot) * 0.4 : p.rot); { const z = p.size * (k < 0.2 ? k * 5 : 1); if (p.kind === 'star') star(c, z); else heart(c, z); }
      c.fillStyle = p.color; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fill(); break;
    case 'drop': c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.size, 0, 7); c.fill(); break;
    case 'grain': c.rotate(p.rot); c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); break;
    default: c.rotate(p.rot); c.fillStyle = p.color; c.beginPath(); c.roundRect(-p.size * 0.6, -p.size * 0.45, p.size * 1.2, p.size * 0.9, p.size * 0.3); c.fill();
  }
  c.restore();
}

function drawClock(c: C, at: V, p: number, t: number) {
  c.save();
  c.translate(at.x, at.y + Math.sin(t * 3) * 4);
  c.lineJoin = 'round';
  c.fillStyle = INK; c.beginPath(); c.arc(0, 6, 60, 0, 7); c.fill();
  c.fillStyle = '#ef7d72'; c.beginPath(); c.arc(0, 0, 54, 0, 7); c.fill();
  c.fillStyle = CREAM; c.beginPath(); c.arc(0, 0, 41, 0, 7); c.fill();
  c.fillStyle = '#8fd08a'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 41, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); c.fill();
  c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round';
  const a = -Math.PI / 2 + p * Math.PI * 2;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill();
  c.restore();
}

function drawStream(c: C, s: Scene) {
  const h = s.held;
  if (!h?.over) return;
  const task = s.tasks.find((t) => t.item === h.prop.id && t.stream && s.available(t) && (!t.armed || t.armed()));
  if (!task) return;
  const tip = s.tipOf(h.prop), z = s.zoneOf(task.targets()[0]);
  const y1 = Math.max(tip.y + 60, Math.min(z.y + z.ry * 0.3, tip.y + 190)), w = task.stream!.w;
  c.save();
  c.lineCap = 'round';
  for (const [col, lw] of [[INK, w + 9], [task.stream!.color, w]] as const) {
    c.strokeStyle = col; c.lineWidth = lw * (0.92 + Math.sin(s.time * 30) * 0.08);
    c.beginPath(); c.moveTo(tip.x, tip.y); c.bezierCurveTo(tip.x - 8, tip.y + 40, tip.x + Math.sin(s.time * 18) * 6, y1 - 40, tip.x, y1); c.stroke();
  }
  c.fillStyle = task.stream!.color;
  c.beginPath(); c.ellipse(tip.x, y1, w * 1.5, w * 0.8, 0, 0, 7); c.fill();
  c.restore();
}

function drawTargets(c: C, s: Scene) {
  const h = s.held;
  if (!h || h.age < 0.12) return;
  c.save();
  c.strokeStyle = '#fffdf2';
  c.setLineDash([22, 20]);
  c.lineDashOffset = -s.time * 50;
  c.lineCap = 'round';
  const seen = new Set<string>();
  for (const t of s.tasks) {
    if (t.item !== h.prop.id || !s.available(t)) continue;
    for (const target of t.targets()) {
      const z = s.zoneOf(target), key = `${Math.round(z.x)},${Math.round(z.y)}`;
      if (seen.has(key) || seen.size > 5) continue;
      seen.add(key);
      const k = 1 + Math.sin(s.time * 6) * 0.03;
      c.globalAlpha = 0.9; c.lineWidth = 9;
      c.beginPath(); c.ellipse(z.x, z.y, z.rx * k + 8, z.ry * k + 8, 0, 0, 7); c.stroke();
    }
  }
  c.restore();
}

/** The white glove that shows the next move. */
function drawGuide(c: C, g: Gesture, t: number) {
  const pts = g.pts;
  let at = pts[0], press = 1, a = 1;
  if (g.type === 'tap') { press = 1 + Math.sin(t * 7) * 0.12; }
  else {
    const legs = pts.slice(1).map((p, i) => dist(p, pts[i]));
    const total = legs.reduce((x, y) => x + y, 0), travel = clamp(total / 700, 0.6, 1.9), extra = g.type === 'rub' ? 2.2 : g.type === 'hold' ? 0.9 : 0.35, cycle = 0.35 + travel + extra + 0.3;
    const q = t % cycle;
    let d = Ease.inOut(clamp((q - 0.35) / travel, 0, 1)) * total;
    at = pts[pts.length - 1];
    for (let i = 0; i < legs.length; i++) { if (d <= legs[i]) { at = { x: lerp(pts[i].x, pts[i + 1].x, d / (legs[i] || 1)), y: lerp(pts[i].y, pts[i + 1].y, d / (legs[i] || 1)) }; break; } d -= legs[i]; }
    if (g.type === 'rub' && q > 0.35 + travel) { const w = (q - 0.35 - travel) * 6; at = { x: at.x + Math.cos(w) * g.r!, y: at.y + Math.sin(w) * g.r! }; }
    press = q < 0.3 ? 1.18 - q * 0.6 : 1;
    a = q < 0.15 ? q / 0.15 : q > cycle - 0.25 ? (cycle - q) / 0.25 : 1;
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 9; c.lineCap = 'round'; c.setLineDash([2, 24]); c.lineDashOffset = -t * 40;
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke();
    c.restore();
  }
  if (g.type === 'tap') { const r = (t * 1.1) % 1; c.save(); c.globalAlpha = 1 - r; c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(at.x, at.y, 30 + r * 70, 0, 7); c.stroke(); c.restore(); }
  c.save();
  c.globalAlpha = clamp(a, 0, 1);
  c.translate(at.x, at.y);
  c.scale(press, press);
  c.drawImage(getImage('ui_hand'), -26, -22, 200, 200);
  c.restore();
}

/** Chef Capybara reacts right beside whatever just happened. */
function drawBubble(c: C, s: Scene) {
  const b = s.bubble;
  if (!b) return;
  const k = b.t < 0.3 ? Ease.back(b.t / 0.3) : b.t > 1.45 ? Math.max(0, 1 - (b.t - 1.45) / 0.25) : 1;
  const angry = b.mood === 'angry', side = b.at.x > 700 ? -1 : 1;
  c.save();
  c.translate(clamp(b.at.x + side * 120, 150, PLAY_W - 150), clamp(b.at.y - 130, 330, PLAY_H - 260));
  c.scale(k * 0.8, k * 0.8);
  c.rotate(Math.sin(b.t * (angry ? 26 : 9)) * 0.05);
  c.strokeStyle = INK; c.lineWidth = 10; c.lineJoin = 'round';
  if (angry) {
    for (const [r, col] of [[176, '#ef5a45'], [150, '#ffb347']] as const) {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, q = i % 2 ? r + Math.sin(b.t * 22 + i * 2) * 12 : r * 0.8; c.lineTo(Math.cos(a) * q, Math.sin(a) * q - (i % 2 ? 12 : 0)); }
      c.closePath(); if (r > 160) c.stroke(); c.fill();
    }
  }
  c.fillStyle = angry ? '#ffd98a' : b.mood === 'think' ? '#fff3b8' : '#bfe4f5';
  c.beginPath();
  if (angry) c.arc(0, 0, 122, 0, 7);
  else { c.save(); c.scale(side, 1); c.arc(0, 0, 128, 2.5, 2.5 + Math.PI * 1.84); c.lineTo(-122, 146); c.closePath(); c.restore(); }
  c.stroke(); c.fill();
  c.save();
  c.beginPath(); c.arc(0, 0, 122, 0, Math.PI); c.rect(-140, -190, 280, 191); c.clip();
  const img = getImage(b.mood === 'yum' ? 'capy_munch' : b.mood === 'love' ? 'capy_love' : angry ? 'capy_sad' : 'capy_happy');
  if (img.complete) c.drawImage(img, -118, -142, 236, 317);
  c.restore();
  if (b.mood === 'love' || b.mood === 'yum') for (const [i, [hx, hy, r]] of [[-112, -104, 28], [126, -84, 24], [-140, -14, 18]].entries()) { c.save(); c.translate(hx, hy + Math.sin(b.t * 7 + i) * 6); heart(c, r); c.fillStyle = '#ff8f9c'; c.lineWidth = 8; c.stroke(); c.fill(); c.restore(); }
  if (b.icon) {
    c.fillStyle = CREAM; c.beginPath(); c.arc(-side * 118, 84, 70, 0, 7); c.stroke(); c.fill();
    const [w, h] = ART[b.icon]; c.save(); c.translate(-side * 118, 84); drawArt(c, b.icon, (98 * w) / Math.max(w, h)); c.restore();
  }
  c.restore();
}

export function drawBackground(c: C, art: ArtName, v: View) {
  const bg = getImage(art);
  const k = Math.max(v.w / PLAY_W, v.h / BG_H, v.k);
  if (bg.complete && bg.naturalWidth) c.drawImage(bg, (v.w - PLAY_W * k) / 2, v.oy + (PLAY_H * v.k) / 2 - (BG_H * k) / 2, PLAY_W * k, BG_H * k);
}

export function render(c: C, run: Run, v: View, dpr: number) {
  const s = run.scene;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = CREAM;
  c.fillRect(0, 0, v.w, v.h);
  drawBackground(c, s.bg, v);
  const sx = s.shake > 0 ? Math.sin(s.shake * 40) * s.shake * 12 : 0;
  c.translate(v.ox + sx * v.k, v.oy);
  c.scale(v.k, v.k);
  const order = [...s.props].sort((a, b) => a.z - b.z || a.seq - b.seq);
  let ringed = false;
  for (const p of order) {
    if (!ringed && p.z >= 100) { drawTargets(c, s); drawStream(c, s); ringed = true; }
    drawProp(c, s, p);
  }
  for (const p of s.fx.list) drawParticle(c, p);
  for (const t of s.tasks) if (t.kind === 'wait' && t.clock && t.p > 0 && !t.done) drawClock(c, t.clock, t.p, s.time);
  drawBubble(c, s);
  if (run.guide) drawGuide(c, run.guide, run.guideT);
  if (run.wipe < 1) {
    const r = Ease.inOut(run.wipe) * Math.hypot(PLAY_W, BG_H) * 0.56;
    c.fillStyle = '#ffe9bd';
    c.beginPath(); c.rect(-600, -600, PLAY_W + 1200, PLAY_H + 1200); c.arc(PLAY_W / 2, PLAY_H / 2, r, 0, Math.PI * 2, true); c.fill();
    if (r > 4) { c.strokeStyle = INK; c.lineWidth = 12; c.beginPath(); c.arc(PLAY_W / 2, PLAY_H / 2, r, 0, 7); c.stroke(); }
  }
}
