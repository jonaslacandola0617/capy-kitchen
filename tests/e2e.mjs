/**
 * Plays every level in a real browser with real mouse events, following the glove.
 *   npm run build && npm run e2e            all levels
 *   npm run e2e -- 2 7                      some levels
 * Needs Playwright with Chromium (npx playwright install chromium). Set SHOTS=dir to keep a picture of each scene.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 4179, URL_ = `http://localhost:${PORT}/?e2e=3`;
const ids = process.argv.slice(2).map(Number);
const levels = ids.length ? ids : Array.from({ length: 12 }, (_, i) => i + 1);
const SIZES = [[390, 844], [375, 667], [1280, 800], [820, 1180]];

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: ['ignore', 'ignore', 'inherit'] });
const stop = () => server.kill();
process.on('exit', stop);
let up = false;
for (let i = 0; i < 100 && !up; i++) { try { up = (await fetch(URL_)).ok; } catch { await new Promise((r) => setTimeout(r, 200)); } }
if (!up) { console.error(`The preview server did not start on port ${PORT} (exit code ${server.exitCode}). Run "npm run build" first.`); process.exit(1); }

const browser = await chromium.launch();
async function play(id, [width, height]) {
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width, height } });
  const stars = Object.fromEntries(Array.from({ length: id - 1 }, (_, i) => [i + 1, 3]));
  await ctx.addInitScript((s) => { if (!localStorage.getItem('capy-kitchen-save-v2')) localStorage.setItem('capy-kitchen-save-v2', JSON.stringify(s)); }, { stars, coins: 0 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL_);
  await page.getByRole('button', { name: /^Cook / }).click({ timeout: 30000 });
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForFunction(() => window.__capy?.phase === 'play', null, { timeout: 30000 });
  const state = () => page.evaluate(() => {
    const r = window.__capy, s = r.scene, g = r.phase === 'play' ? s.gesture() : null;
    const box = document.querySelector('canvas').getBoundingClientRect(), k = Math.min(box.width / 1080, box.height / 1920);
    const px = (p) => ({ x: box.x + (box.width - 1080 * k) / 2 + p.x * k, y: box.y + (box.height - 1920 * k) / 2 + p.y * k });
    return { phase: r.phase, index: r.index, mistakes: r.mistakes, held: !!s.held, next: s.next()?.id, g: g && { ...g, pts: g.pts.map(px), r: (g.r ?? 0) * k } };
  });
  const m = page.mouse, nap = (ms) => page.waitForTimeout(ms);
  let last = '', tries = 0, shot = -1;
  const began = Date.now();
  for (;;) {
    const s = await state();
    if (s.phase === 'won') break;
    if (s.phase === 'timeup') throw new Error(`level ${id}: ran out of time`);
    if (Date.now() - began > 150000) throw new Error(`level ${id}: too slow at scene ${s.index + 1}, ${s.next}`);
    if (!s.g) { await nap(40); continue; }
    if (process.env.SHOTS && shot !== s.index) { shot = s.index; await page.screenshot({ path: `${process.env.SHOTS}/${id}-${s.index + 1}.png` }); }
    const key = `${s.index}:${s.next}`;
    tries = key === last ? tries + 1 : 0;
    last = key;
    if (tries > 14) throw new Error(`level ${id}: stuck at scene ${s.index + 1}, ${s.next}`);
    const { g } = s, p0 = g.pts[0];
    await m.move(p0.x, p0.y);
    await m.down();
    if (g.type === 'tap') { await nap(16); await m.up(); await nap(50); continue; }
    for (const p of g.pts.slice(1)) { await m.move(p.x, p.y, { steps: 7 }); await nap(90); }
    const end = g.pts[g.pts.length - 1];
    if (g.type === 'hold') for (let i = 0; i < 40 && (await state()).held; i++) await nap(40);
    if (g.type === 'rub') for (let i = 0; i < 260; i++) { await m.move(end.x + Math.cos(i * 0.9) * g.r, end.y + Math.sin(i * 0.9) * g.r); if (i % 12 === 0 && !(await state()).held) break; }
    await m.up();
    await nap(120);
  }
  await page.getByRole('dialog', { name: 'Level completed' }).waitFor();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('capy-kitchen-save-v2')));
  const { mistakes } = await state();
  if (saved.stars[id] !== 3 || saved.coins !== 20) errors.push(`saved ${saved.stars[id]} stars, ${saved.coins} coins`);
  if (mistakes) errors.push(`${mistakes} mistakes while following the glove`);
  await ctx.close();
  if (errors.length) throw new Error(`level ${id}: ${errors.join('; ')}`);
  console.log(`level ${id} finished at ${width}x${height} in ${Math.round((Date.now() - began) / 1000)}s`);
}
const queue = [...levels];
const failed = [];
await Promise.all(Array.from({ length: Math.min(4, Math.max(2, os.cpus().length)) }, async () => {
  while (queue.length) { const id = queue.shift(); try { await play(id, SIZES[(id - 1) % SIZES.length]); } catch (e) { failed.push(e.message); console.error(e.message); } }
}));
await browser.close();
stop();
console.log(failed.length ? `${failed.length} level(s) failed` : `${levels.length} level(s) passed`);
process.exit(failed.length ? 1 : 0);
