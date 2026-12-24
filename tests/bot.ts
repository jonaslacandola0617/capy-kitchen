import { dist, lerp, type V } from '../src/game/engine/math';
import type { Scene } from '../src/game/engine/scene';

/** Plays a scene the way a player following the glove would, in simulated time. */
export function* playScene(s: Scene): Generator<number> {
  const DT = 1 / 60;
  let guard = 0;
  while (!s.finished) {
    if ((guard += 1) > 400) throw new Error(`stuck: ${s.tasks.filter((t) => !t.done).map((t) => `${t.id}(${t.kind}${s.available(t) ? '*' : ''})`).join(', ')}`);
    const g = s.gesture();
    if (!g) { for (let i = 0; i < 12 && !s.finished; i++) yield DT; continue; }
    if (g.type === 'tap') { s.down(g.pts[0]); yield DT; s.up(); for (let i = 0; i < 9; i++) yield DT; continue; }
    let p: V = g.pts[0];
    s.down(p);
    yield DT;
    for (const q of g.pts.slice(1)) {
      const from = p, n = Math.max(6, Math.round(dist(from, q) / 60));
      for (let i = 1; i <= n; i++) { p = { x: lerp(from.x, q.x, i / n), y: lerp(from.y, q.y, i / n) }; s.move(p); yield DT; }
      for (let i = 0; i < 14; i++) yield DT;
    }
    if (g.type === 'hold') for (let i = 0; i < 260 && s.held; i++) yield DT;
    if (g.type === 'rub') for (let i = 0; i < 900 && s.held; i++) { s.move({ x: p.x + Math.cos(i * 0.3) * g.r!, y: p.y + Math.sin(i * 0.3) * g.r! }); yield DT; }
    s.up();
    for (let i = 0; i < 30; i++) yield DT;
  }
}
