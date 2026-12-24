import { describe, expect, it } from 'vitest';
import { ART } from '../src/game/artManifest';
import { Scene } from '../src/game/engine/scene';
import { LEVELS } from '../src/game/levels';
import { Run, starsFor } from '../src/game/run';
import { DISHES } from '../src/game/scenes';
import { playScene } from './bot';

describe.each(LEVELS)('level $name', (level) => {
  it.each(level.scenes.map((s, i) => [i + 1, s.name, s] as const))('scene %i (%s) can be finished by following the glove', (_i, _n, def) => {
    const s = new Scene();
    def.build(s);
    let t = 0;
    for (const dt of playScene(s)) { s.update(dt); t += dt; }
    expect(s.tasks.every((q) => q.done)).toBe(true);
    expect(s.mistakes).toBe(0);
    expect(t).toBeLessThan(180);
  });

  it.each(level.scenes.map((s, i) => [i + 1, s.name, s] as const))('scene %i (%s) survives a very messy player and can still be finished', (i, _n, def) => {
    let seed = level.id * 1000 + i;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const s = new Scene();
    def.build(s);
    const step = (n: number) => { for (let k = 0; k < n && !s.finished; k++) s.update(1 / 60); };
    for (let k = 0; k < 160 && !s.finished; k++) {
      const toys = s.props.filter((p) => !p.hidden && !p.ghost), from = r() < 0.75 ? toys[Math.floor(r() * toys.length)] : { x: r() * 1080, y: r() * 1920 };
      s.down({ x: from.x, y: from.y });
      step(Math.floor(r() * 6));
      for (let q = 0; q < 3; q++) { const to = r() < 0.7 ? toys[Math.floor(r() * toys.length)] : { x: r() * 1080, y: r() * 1920 }; s.move({ x: to.x, y: to.y + 46 }); step(Math.floor(r() * 26)); }
      s.up();
      step(Math.floor(r() * 30));
    }
    step(90);
    for (const dt of playScene(s)) s.update(dt);
    expect(s.finished).toBe(true);
  });

  it('keeps everything the player touches inside the safe area', () => {
    for (const def of level.scenes) {
      const s = new Scene();
      def.build(s);
      for (const p of s.props.filter((q) => q.drag && !q.hidden)) {
        expect(p.x, `${def.name}/${p.id} x`).toBeGreaterThan(20);
        expect(p.x, `${def.name}/${p.id} x`).toBeLessThan(1060);
        expect(p.y, `${def.name}/${p.id} y`).toBeGreaterThan(230);
        expect(p.y, `${def.name}/${p.id} y`).toBeLessThan(p.x < 340 ? 1700 : 1840);
      }
    }
  });

  it('leaves comfortable time on the clock', () => {
    const run = new Run(level, { timed: true });
    let bot: Generator<number> | null = null, scene: Scene | null = null, guard = 0;
    while (run.phase !== 'won' && run.phase !== 'timeup' && (guard += 1) < 200000) {
      if (run.phase === 'play') {
        if (scene !== run.scene) { scene = run.scene; bot = playScene(scene); }
        bot!.next();
      }
      run.update(1 / 60);
    }
    expect(run.phase).toBe('won');
    expect(run.getView().stars).toBe(3);
    // A real person is two to three times slower than the bot.
    expect(level.time - run.time).toBeLessThan(level.time / 2.2);
  });
});

describe('data', () => {
  it('every dish layer has a drawing', () => {
    for (const d of Object.values(DISHES)) for (const l of [{ art: d.base }, ...d.layers]) expect(ART).toHaveProperty(l.art);
  });
  it('level ids are sequential and dishes unique', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(LEVELS.map((_, i) => i + 1));
    expect(new Set(LEVELS.map((l) => l.dish)).size).toBe(LEVELS.length);
  });
});

describe('rules', () => {
  const build = (level: number, scene: number) => { const s = new Scene(); LEVELS[level].scenes[scene].build(s); return s; };
  const step = (s: Scene, sec: number) => { for (let t = 0; t < sec; t += 1 / 60) s.update(1 / 60); };
  const dragTo = (s: Scene, id: string, to: { x: number; y: number }) => {
    s.down(s.get(id)); step(s, 0.05); s.move({ x: to.x, y: to.y + 46 }); step(s, 0.3); s.up(); step(s, 0.6);
  };

  it('an unripe tomato in the sack is a mistake and goes back to the vine', () => {
    const s = build(1, 1), g = s.get('green0'), home = { x: g.x, y: g.y };
    dragTo(s, 'green0', s.get('sack_tomato'));
    expect(s.mistakes).toBe(1);
    expect(g.x).toBeCloseTo(home.x, 0);
    expect(g.y).toBeCloseTo(home.y, 0);
  });
  it('a tomato in the cucumber sack is a mistake, in its own sack it is not', () => {
    const s = build(1, 1);
    dragTo(s, 'tomato0', s.get('sack_cucumber'));
    expect(s.mistakes).toBe(1);
    dragTo(s, 'tomato0', s.get('sack_tomato'));
    expect(s.mistakes).toBe(1);
    expect(s.isDone('tomato0')).toBe(true);
  });
  it('dropping food on nothing just sends it home', () => {
    const s = build(1, 1);
    dragTo(s, 'tomato0', { x: 540, y: 300 });
    expect(s.mistakes).toBe(0);
  });
  it('doing things too early is explained, never punished', () => {
    const s = build(0, 1);
    dragTo(s, 'food0_0', { x: 650, y: 670 });
    expect(s.mistakes).toBe(0);
  });
  it('the clock stops while frozen and runs out into "time up"', () => {
    const run = new Run(LEVELS[0], { timed: true });
    for (let i = 0; i < 60; i++) run.update(1 / 60);
    run.freeze();
    const t = run.time;
    for (let i = 0; i < 60 * 10; i++) run.update(1 / 60);
    expect(run.time).toBe(t);
    for (let i = 0; i < 60 * 400; i++) run.update(1 / 60);
    expect(run.phase).toBe('timeup');
    run.extend(60);
    expect(run.phase).toBe('play');
  });
  it('without a timer the level never ends early', () => {
    const run = new Run(LEVELS[0], { timed: false });
    for (let i = 0; i < 60 * 700; i++) run.update(1 / 60);
    expect(run.phase).toBe('play');
    expect(run.guide).not.toBeNull();
  });
  it('stars come from mistakes and time', () => {
    expect(starsFor(0, 200, 300, true)).toBe(3);
    expect(starsFor(3, 200, 300, true)).toBe(2);
    expect(starsFor(9, 5, 300, true)).toBe(1);
    expect(starsFor(0, 0, 300, false)).toBe(3);
  });
});
