import { describe, expect, it } from 'vitest';
import { ART } from '../src/game/artManifest';
import { fitView } from '../src/game/engine/render';
import { Scene } from '../src/game/engine/scene';
import { LEVELS } from '../src/game/levels';
import { Run, starsFor } from '../src/game/run';
import { DISHES } from '../src/game/scenes';
import { playScene } from './bot';

describe('fitView', () => {
  it('shows the whole table on phones and zooms in on tablets', () => {
    expect(fitView(390, 844, [178, 1480], 60).k).toBeCloseTo(390 / 1080);
    for (const [w, h, hud] of [[820, 1180, 90], [810, 1010, 80], [768, 954, 80], [630, 750, 0]]) {
      const v = fitView(w, h, [178, 1480], hud);
      expect(v.k).toBeGreaterThan(Math.min(w / 1080, h / 1920) * 1.15);
      expect(v.k * 1080).toBeLessThanOrEqual(w + 0.01);
      expect(v.oy + 178 * v.k).toBeGreaterThanOrEqual(hud - 0.01);
      expect(v.oy + 1480 * v.k).toBeLessThanOrEqual(h);
    }
  });
});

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

  it('puts one ingredient at a time on the table', () => {
    for (const def of level.scenes) {
      const s = new Scene();
      def.build(s);
      const check = () => {
        const kinds = new Set(s.props.filter((p) => p.food && p.drag && !p.hidden && p.art !== 'tomato_green').map((p) => p.id.replace(/_?\d+$/, '')));
        expect(kinds.size, `${def.name}: ${[...kinds].join(', ')}`).toBeLessThan(2);
      };
      check();
      for (const dt of playScene(s)) { s.update(dt); check(); }
    }
  });

  it('the helping hand shows every move in every scene', () => {
    level.scenes.forEach((_, startAt) => {
      const run = new Run(level, { timed: true, startAt });
      for (let i = 0; i < 60 * 3; i++) run.update(1 / 60);
      expect(run.guide).toEqual(run.scene.gesture());
      expect(run.guide).not.toBeNull();
    });
  });

  it('keeps everything the player touches inside the safe area', () => {
    for (const def of level.scenes) {
      const s = new Scene();
      def.build(s);
      for (const p of s.props.filter((q) => q.drag)) {
        expect(p.x, `${def.name}/${p.id} x`).toBeGreaterThan(20);
        expect(p.x, `${def.name}/${p.id} x`).toBeLessThan(1060);
        expect(p.y, `${def.name}/${p.id} y`).toBeGreaterThan(230);
        expect(p.y, `${def.name}/${p.id} y`).toBeLessThan(p.x < 340 ? 1700 : 1840);
      }
    }
  });

  it('is easy to touch for small fingers on a tablet', () => {
    for (const def of level.scenes) {
      const s = new Scene(), [top, bottom] = def.box;
      def.build(s);
      const k = fitView(810, 1010, def.box, 90).k;
      let last = '', dead = 0;
      for (const dt of playScene(s)) {
        s.update(dt);
        const n = s.held ? null : s.next(), g = n && s.gesture();
        if (!n || !g || n.id === last) continue;
        const p = s.get(n.item ?? n.on!), at = g.pts[0], what = `${def.name}/${n.id}`;
        if (s.pick(at)?.p !== p) { expect(dead += dt, `${what} answers at once`).toBeLessThan(0.3); continue; }
        last = n.id;
        dead = 0;
        for (const q of g.pts) { expect(q.y, `${what} in view`).toBeGreaterThan(top); expect(q.y, `${what} in view`).toBeLessThan(bottom); }
        if (p.hidden) continue;
        // Long thin things (a fork, a strip of carrot) may be narrow, but never tiny. About 1.2 cm on an iPad.
        expect(Math.sqrt(p.w * s.height(p)) * k, `${what} size`).toBeGreaterThan(62);
        // A finger that lands about 1 cm off still gets something that is needed now.
        for (let a = 0; a < 8; a++) {
          const hit = s.pick({ x: at.x + Math.cos((a * Math.PI) / 4) * 80, y: at.y + Math.sin((a * Math.PI) / 4) * 80 });
          const useful = hit && (hit.t || s.tasks.some((q) => q.item === hit.p.id && s.available(q)));
          expect(useful, `${what} touched ${a * 45} degrees beside it`).toBeTruthy();
        }
      }
    }
  });

  it('gives a finger that comes down beside something, or too early, what it needs', () => {
    const s = new Scene();
    level.scenes[0].build(s);
    for (let i = 0; i < 300 && !s.gesture(); i++) s.update(1 / 60);
    const n = s.next()!, at = s.gesture()!.pts[0];
    if (!n.item) return;
    s.down({ x: 1070, y: 20 });
    s.update(1 / 60);
    expect(s.held).toBeNull();
    s.move(at);
    s.update(1 / 60);
    expect(s.held?.prop.id).toBe(n.item);
    s.up();
    expect(s.mistakes).toBe(0);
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
    const s = new Scene();
    for (const [i, crop] of (['tomato', 'cucumber'] as const).entries()) {
      s.add(`sack_${crop}`, 'sack_front', 300 + i * 480, 1500, 300);
      s.add(crop, crop, 300 + i * 480, 700, 200, { drag: true, food: true });
      s.drag(crop, { item: crop, to: `sack_${crop}` });
    }
    dragTo(s, 'tomato', s.get('sack_cucumber'));
    expect(s.mistakes).toBe(1);
    dragTo(s, 'tomato', s.get('sack_tomato'));
    expect(s.mistakes).toBe(1);
    expect(s.isDone('tomato')).toBe(true);
  });
  it('the cucumbers arrive when the tomatoes are in their sack', () => {
    const s = build(1, 1);
    expect(s.get('cucumber0').hidden).toBe(true);
    for (const id of ['tomato0', 'tomato1', 'tomato2']) dragTo(s, id, s.get('sack_tomato'));
    step(s, 1);
    expect(s.get('cucumber0').hidden).toBe(false);
    expect(s.get('vine').hidden).toBe(true);
    expect(s.mistakes).toBe(0);
  });
  it('the sandwich starts with bread only, then the lettuce', () => {
    const s = build(1, 5), out = () => [...new Set(s.props.filter((p) => p.food && p.drag && !p.hidden).map((p) => p.art))];
    expect(out()).toEqual(['toast']);
    const bot = playScene(s);
    const order = ['toast'];
    for (let i = 0; i < 60 * 120 && !s.finished; i++) { bot.next(); s.update(1 / 60); const [a] = out(); if (a && a !== order[order.length - 1]) order.push(a); }
    expect(order).toEqual(['toast', 'lettuce_leaf', 'cucumber_slice', 'tomato_slice', 'egg_fried', 'toast']);
  });
  it('dropping food on nothing just sends it home', () => {
    const s = build(1, 1);
    dragTo(s, 'tomato0', { x: 540, y: 300 });
    expect(s.mistakes).toBe(0);
  });
  it('using something before its turn is a mistake that shows what comes first', () => {
    const s = new Scene();
    s.add('pan', 'pan', 300, 600, 300, { drag: true });
    s.add('hob', 'stove_glow', 700, 600, 300);
    s.add('egg', 'egg', 300, 1400, 120, { drag: true, food: true });
    s.drag('pan', { item: 'pan', to: 'hob' });
    s.drag('egg', { item: 'egg', to: 'pan', needs: ['pan'] });
    dragTo(s, 'egg', s.get('pan'));
    expect(s.mistakes).toBe(1);
    expect(s.bubble?.mood).toBe('angry');
    expect(s.bubble?.icon).toBe('pan');
  });
  it('waiting for the pan is not a mistake', () => {
    const s = build(0, 1);
    const bot = playScene(s);
    for (let i = 0; i < 60 * 60 && !s.isDone('add_food0_0'); i++) { bot.next(); s.update(1 / 60); }
    step(s, 0.5);
    s.up();
    dragTo(s, 'spatula', { x: 650, y: 670 });
    expect(s.mistakes).toBe(0);
  });
  it('a planted lettuce is pulled first; one long press can pull and carry it', () => {
    const s = build(1, 0), l = s.get('lettuce0');
    s.down(l); step(s, 0.1); s.up(); step(s, 0.6);
    expect(s.isDone('pull_lettuce0')).toBe(true);
    expect(s.isDone('lettuce0')).toBe(false);
    dragTo(s, 'lettuce1', s.get('sack_lettuce'));
    expect(s.isDone('lettuce1')).toBe(true);
  });
  it('holding a finger on the board keeps the knife chopping', () => {
    const s = build(1, 2);
    const bot = playScene(s);
    for (let i = 0; i < 60 * 90 && !s.isDone('cut_tomato:knife'); i++) { bot.next(); s.update(1 / 60); }
    step(s, 0.3);
    s.up();
    s.down({ x: 500, y: 1120 });
    step(s, 3);
    expect(s.isDone('cut_tomato')).toBe(true);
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
  it('with the helping hand off the hand waits for the light bulb', () => {
    const run = new Run(LEVELS[1], { timed: true, helper: false });
    for (let i = 0; i < 60 * 20; i++) run.update(1 / 60);
    expect(run.guide).toBeNull();
    expect(run.hint()).toBe(true);
    run.update(1 / 60);
    expect(run.guide).not.toBeNull();
  });
  it('without a timer the level never ends early', () => {
    const run = new Run(LEVELS[0], { timed: false });
    for (let i = 0; i < 60 * 700; i++) run.update(1 / 60);
    expect(run.phase).toBe('play');
    expect(run.guide).not.toBeNull();
  });
  it('stars come from mistakes and time', () => {
    expect(starsFor(0, 200, 300, true)).toBe(3);
    expect(starsFor(3, 200, 300, true)).toBe(3);
    expect(starsFor(5, 200, 300, true)).toBe(2);
    expect(starsFor(9, 5, 300, true)).toBe(1);
    expect(starsFor(0, 0, 300, false)).toBe(3);
  });
});
