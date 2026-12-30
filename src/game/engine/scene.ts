import { ART, type ArtName } from '../artManifest';
import { nameOf, type Clip } from '../voice';
import { clamp, dist, Ease, len, lerp, rotate, type V } from './math';
import { Particles } from './particles';
import type { CutOpts, DipOpts, DragOpts, Gesture, Mood, Place, Prop, PropOpts, ScoopOpts, Sfx, StageOpts, SwipeOpts, TapOpts, Target, Task, TaskBase, UseOpts, WaitOpts, Zone } from './types';

/** Fingers hide things: a held item floats this far above the pointer. */
export const LIFT = 46;
/** How far next to its target a thing may be dropped. */
const PAD = 64;
/** Nothing is harder to hit than a circle of this radius, and a touch reaches this far for something that is needed now. */
const FINGER = 75, REACH = 130;
/** Scores above this are things that are needed now, right under the finger. */
const NEEDED = 2500;

interface Tween { t: number; delay: number; dur: number; o: Record<string, number>; from: Record<string, number> | null; to: Record<string, number>; ease: (k: number) => number; done?: () => void }
interface Held { prop: Prop; pt: V; off: V; restore: Place & { z: number }; age: number; moved: number; tilt: number; over: boolean }
interface Swiping { task: Task; from: V }
/** Seconds a finished dish needs to leave the table before the next one appears. */
const CLEAR = 0.55;

/**
 * One kitchen table: a flat list of props plus a graph of small tasks (drag, use, tap, cut …).
 * It has no idea about canvas or React, so whole levels can be played headlessly in unit tests.
 */
export class Scene {
  props: Prop[] = [];
  tasks: Task[] = [];
  fx = new Particles();
  time = 0;
  mistakes = 0;
  bg: ArtName = 'bg_tile';
  held: Held | null = null;
  bubble: { mood: Mood; icon: ArtName | null; t: number; at: V } | null = null;
  /** Where the player last did something; reactions appear next to it. */
  focus: V = { x: 540, y: 700 };
  shake = 0;
  finished = false;
  onSfx: (name: Sfx, k?: number) => void = () => {};
  onMistake: () => void = () => {};
  onSay: (c: Clip) => void = () => {};
  private map = new Map<string, Prop>();
  private byId = new Map<string, Task>();
  private tweens: Tween[] = [];
  private stages: (StageOpts & { at: 'soon' | 'out' | 'gone' })[] = [];
  private clearing = 0;
  private swiping: Swiping | null = null;
  private slicing: { task: Task; last: V; t: number } | null = null;
  /** Pressed on something that a tap just freed: keep the finger down and it can be dragged away. */
  private lifting: { p: Prop; from: V } | null = null;
  private endT = 0;
  private order = 0;

  /* ───────── props ───────── */
  add(id: string, art: ArtName | null, x: number, y: number, w: number, o: PropOpts = {}): Prop {
    if (this.map.has(id)) throw new Error(`duplicate prop ${id}`);
    const p: Prop = {
      id, art, x, y, w, rot: 0, z: 10, a: 1, s: 1, sy: 1, drag: false, food: false, hidden: false, dirt: 0, cut: null, mix: null,
      clipY: null, clipX: null, bob: 0, wob: 0, ghost: false, flat: false, tip: { x: 0, y: 0 }, zone: null, holdRot: null, parent: null, draw: null, onPick: null, seq: (this.order += 1),
      home: { x, y, rot: o.rot ?? 0, w, z: o.z ?? 10 }, ...o,
    };
    this.map.set(id, p);
    this.props.push(p);
    return p;
  }
  get(id: string): Prop {
    const p = this.map.get(id);
    if (!p) throw new Error(`unknown prop ${id}`);
    return p;
  }
  remove(id: string) {
    this.map.delete(id);
    this.props = this.props.filter((p) => p.id !== id);
  }
  height(p: Prop) {
    return p.art ? (p.w * ART[p.art][1]) / ART[p.art][0] : p.w;
  }
  settle(p: Prop, home: Partial<Prop['home']> = {}) {
    p.home = { x: p.x, y: p.y, rot: p.rot, w: p.w, z: p.z, ...home };
  }
  attach(child: string, parent: string) {
    const c = this.get(child), p = this.get(parent);
    const d = rotate({ x: c.x - p.x, y: c.y - p.y }, -p.rot);
    c.parent = { id: parent, dx: d.x, dy: d.y, rot: c.rot - p.rot };
  }
  tipOf(p: Prop): V {
    const t = rotate({ x: p.tip.x * p.w, y: p.tip.y * this.height(p) }, p.rot);
    return { x: p.x + t.x, y: p.y + t.y };
  }
  zoneOf(t: Target): Zone {
    if (typeof t !== 'string') return t;
    const p = this.get(t);
    const z = p.zone ?? { dx: 0, dy: 0, rx: 0.46, ry: 0.46 };
    return { x: p.x + z.dx * p.w, y: p.y + z.dy * this.height(p), rx: z.rx * p.w, ry: z.ry * this.height(p) };
  }
  inside(t: Target, v: V, pad = PAD) {
    const z = this.zoneOf(t);
    return ((v.x - z.x) / (z.rx + pad)) ** 2 + ((v.y - z.y) / (z.ry + pad)) ** 2 <= 1;
  }

  /* ───────── voice ───────── */
  say(c?: Clip) {
    if (c) this.onSay(c);
  }
  /** Say what this is. A plate of food is called after the food on it. */
  private name(p: Prop) {
    this.say(nameOf(p.art) ?? nameOf(this.tasks.find((t) => t.item === p.id && this.available(t))?.icon));
  }

  /* ───────── time ───────── */
  tween(o: object, to: Record<string, number>, sec: number, opt: { ease?: (k: number) => number; delay?: number; done?: () => void } = {}) {
    // The newest tween wins for any property it shares with a running one.
    for (const w of this.tweens) if (w.o === o && !opt.delay) for (const k of Object.keys(to)) delete w.to[k];
    this.tweens.push({ t: 0, delay: opt.delay ?? 0, dur: Math.max(0.001, sec), o: o as Record<string, number>, from: null, to: { ...to }, ease: opt.ease ?? Ease.out, done: opt.done });
  }
  after(sec: number, fn: () => void) {
    this.tween({}, {}, 0.001, { delay: sec, done: fn });
  }
  moveTo(p: Prop, to: Partial<Place>, sec = 0.28, done?: () => void, ease = Ease.out) {
    this.tween(p, { ...(to as Record<string, number>) }, sec, { ease, done });
  }
  pop(p: Prop, k = 0.14) {
    p.s = 1 + k;
    this.tween(p, { s: 1 }, 0.42, { ease: Ease.elastic });
  }
  goHome(p: Prop, done?: () => void) {
    const { x, y, rot, w, z } = p.home;
    this.moveTo(p, { x, y, rot, w }, clamp(dist(p, p.home) / 2600, 0.16, 0.4), () => { p.z = z; done?.(); }, Ease.inOut);
  }
  react(mood: Mood, icon: ArtName | null = null, at: V = this.focus) {
    this.bubble = { mood, icon, t: 0, at: { x: at.x, y: at.y } };
  }

  /**
   * One thing at a time: `show` stays off the table until every task in `after` is done.
   * When every task in `until` is done, `clear` slides away and makes room for what comes next.
   */
  stage(o: StageOpts) {
    for (const id of o.show) this.get(id).hidden = true;
    this.stages.push({ ...o, at: 'soon' });
    this.runStages(0);
  }
  private runStages(dt: number) {
    const done = (ids: string[]) => ids.every((id) => this.isDone(id));
    for (const g of this.stages) {
      if (g.at !== 'out' || !g.until || !done(g.until)) continue;
      g.at = 'gone';
      const away = g.clear ?? g.show;
      if (!away.length) continue;
      this.clearing = CLEAR;
      for (const id of away) {
        const p = this.get(id);
        p.drag = false;
        this.after(0.25, () => this.tween(p, { x: p.x + 1200 }, 0.3, { ease: Ease.in, done: () => { p.hidden = true; } }));
      }
    }
    if (this.clearing > 0) { this.clearing -= dt; return; }
    for (const g of this.stages) {
      if (g.at !== 'soon' || !done(g.after)) continue;
      g.at = 'out';
      if (this.time > 0) this.onSfx('pop');
      for (const id of g.show) {
        const p = this.get(id);
        p.hidden = false;
        if (this.time > 0) { p.s = 0.3; this.tween(p, { s: 1 }, 0.32, { ease: Ease.back }); }
      }
    }
  }

  /* ───────── tasks ───────── */
  /** Everything the task needs is on the table. */
  private onTable(t: Task) {
    const here = (id?: string) => !id || !this.map.get(id)?.hidden;
    return here(t.item) && here(t.on) && t.targets().every((z) => typeof z !== 'string' || here(z));
  }
  isDone(id: string) {
    return !!this.byId.get(id)?.done;
  }
  available(t: Task) {
    return !t.done && t.needs.every((n) => this.isDone(n)) && (!t.when || t.when()) && this.onTable(t);
  }
  complete(t: Task) {
    if (t.done) return;
    t.done = true;
    t.p = 1;
  }
  private register(id: string, base: TaskBase, rest: Omit<Task, 'id' | 'needs' | 'done' | 'p' | 'when' | 'icon'>): Task {
    if (this.byId.has(id)) throw new Error(`duplicate task ${id}`);
    const t: Task = { id, needs: base.needs ?? [], when: base.when, icon: base.icon ?? null, done: false, p: 0, ...rest };
    this.byId.set(id, t);
    this.tasks.push(t);
    return t;
  }

  /** Pick up `item`, drop it on `to`. With `slots` the nearest free slot is used. */
  drag(id: string, o: DragOpts) {
    const item = () => this.get(o.item);
    const at = (v?: V): Partial<Place> & { taken?: boolean } => {
      if (o.slots) {
        const free = o.slots.filter((s) => !s.taken);
        return free.reduce((a, b) => (dist(b, v ?? item()) < dist(a, v ?? item()) ? b : a));
      }
      return typeof o.at === 'function' ? o.at() : o.at ?? {};
    };
    const targets = (): Target[] => (o.slots ? o.slots.filter((s) => !s.taken).map((s) => ({ x: s.x!, y: s.y!, rx: s.rx ?? 120, ry: s.ry ?? 120 })) : [o.to!]);
    return this.register(id, o, {
      kind: 'drag', item: o.item, strict: o.strict ?? true, targets,
      gesture: () => {
        const z = this.zoneOf(targets()[0]);
        return { type: 'drag', pts: [this.grip(item()), { x: z.x, y: z.y + LIFT }] };
      },
      drop: (p, v, t) => {
        const place = at(v);
        if (o.slots) place.taken = true;
        this.complete(t);
        p.drag = o.keep ?? false;
        const { x, y, w, rot } = place;
        const to: Partial<Place> = {};
        if (x != null) to.x = x;
        if (y != null) to.y = y;
        if (w != null) to.w = w;
        if (rot != null) to.rot = rot;
        this.onSfx(o.sfx ?? 'place');
        this.moveTo(p, to, o.dur ?? 0.2, () => {
          p.z = place.z ?? p.home.z;
          this.settle(p);
          if (o.pop !== false) this.pop(p, 0.1);
          o.done?.(p);
        });
      },
    });
  }

  /** Hold a tool over something: pour, shake, stir, scrub, flip. */
  use(id: string, o: UseOpts) {
    const tool = () => this.get(o.tool);
    return this.register(id, o, {
      kind: 'use', item: o.tool, strict: false, targets: () => [o.over], tilt: o.tilt ?? 0, mode: o.mode ?? 'pour', stream: o.stream,
      gesture: () => {
        const z = this.zoneOf(o.over);
        return { type: o.mode === 'stir' ? 'rub' : 'hold', pts: [this.grip(tool()), { x: z.x, y: z.y + LIFT }], r: Math.min(z.rx, z.ry) * 0.55 };
      },
      held: (h, dt, t) => {
        if (!h.over) return;
        const fresh = !t.p;
        t.p = clamp(t.p + (o.mode === 'stir' ? h.moved / (o.travel ?? 2600) : dt / (o.time ?? 1.1)), 0, 1);
        if (fresh && t.p) this.say(o.say);
        if (o.mode !== 'stir' || h.moved > 1) this.onSfx(o.sfx ?? (o.mode === 'stir' ? 'stir' : 'pour'));
        o.onP?.(t.p, this.tipOf(h.prop), dt, h.moved);
        if (t.p >= 1) {
          this.complete(t);
          this.release(true);
          if (o.away) this.vanish(h.prop);
          o.done?.();
        }
      },
    });
  }

  /** Lift `item` with a tool (spatula, tongs) and carry it to `to`. */
  scoop(id: string, o: ScoopOpts) {
    const tool = () => this.get(o.tool), item = () => this.get(o.item);
    let carrying = false;
    return this.register(id, o, {
      kind: 'scoop', item: o.tool, strict: false, targets: () => [carrying ? o.to : o.item],
      gesture: () => {
        const a = this.zoneOf(o.item), b = this.zoneOf(o.to);
        return { type: 'drag', pts: [this.grip(tool()), { x: a.x, y: a.y + LIFT }, { x: b.x, y: b.y + LIFT }] };
      },
      held: (h, _dt, t) => {
        const it = item();
        if (!carrying) {
          if (h.age > 0.08 && this.inside(o.item, this.tipOf(h.prop), 8)) {
            const other = this.tasks.some((q) => q !== t && q.carrying);
            if (other) return;
            carrying = t.carrying = true;
            it.home = { x: it.x, y: it.y, rot: it.rot, w: it.w, z: it.z };
            it.z = 98;
            this.onSfx('scoop');
            this.name(it);
            this.pop(it, 0.08);
          }
          return;
        }
        const tip = this.tipOf(h.prop);
        it.x = lerp(it.x, tip.x, 0.5);
        it.y = lerp(it.y, tip.y, 0.5);
      },
      drop: (_p, v, t) => {
        if (!carrying || !this.inside(o.to, v)) return false;
        carrying = t.carrying = false;
        this.complete(t);
        const it = item();
        const place: Partial<Place> & V = o.at ?? this.zoneOf(o.to);
        this.onSfx('place');
        this.moveTo(it, { x: place.x, y: place.y, ...(place.w ? { w: place.w } : {}), ...(place.rot != null ? { rot: place.rot } : {}) } as Place, 0.2, () => {
          it.z = o.at?.z ?? 20;
          this.settle(it);
          this.pop(it, 0.1);
          o.done?.(it);
        });
        return true;
      },
      cancel: (t) => {
        if (carrying) this.goHome(item());
        carrying = t.carrying = false;
      },
    });
  }

  /** Load a spoon from a jar, then sprinkle it somewhere. */
  dip(id: string, o: DipOpts) {
    const tool = () => this.get(o.tool);
    let loaded = false;
    const empty = tool().art;
    return this.register(id, o, {
      kind: 'dip', item: o.tool, goal: o.over, strict: false, targets: () => [loaded ? o.over : o.from], tilt: o.tilt ?? 0, mode: o.mode ?? 'pour', stream: o.stream, armed: () => loaded,
      gesture: () => {
        const a = this.zoneOf(o.from), b = this.zoneOf(o.over);
        const pts = [this.grip(tool()), { x: a.x, y: a.y + LIFT }, { x: b.x, y: b.y + LIFT }];
        return { type: 'hold', pts: loaded ? [pts[0], pts[2]] : pts };
      },
      held: (h, dt, t) => {
        const tip = this.tipOf(h.prop);
        if (!loaded) {
          if (this.inside(o.from, tip, 24)) {
            loaded = true;
            h.prop.art = o.loaded;
            this.onSfx(o.loadSfx ?? 'scoop');
            this.name(h.prop);
            this.say(o.say);
            this.pop(h.prop);
          }
          return;
        }
        if (!h.over) return;
        t.p = clamp(t.p + dt / (o.time ?? 0.9), 0, 1);
        this.onSfx(o.sfx ?? 'shake');
        o.onP?.(t.p, tip, dt, h.moved);
        if (t.p >= 1) {
          this.complete(t);
          h.prop.art = empty;
          loaded = false;
          this.release(true);
          o.done?.();
        }
      },
    });
  }

  tap(id: string, o: TapOpts) {
    const n = o.n ?? 1;
    let i = 0;
    return this.register(id, o, {
      kind: 'tap', on: o.on, strict: false, targets: () => [o.on],
      gesture: () => ({ type: 'tap', pts: [this.zoneOf(o.on)], n: n - i }),
      tap: (t) => {
        i += 1;
        t.p = i / n;
        const p = this.get(o.on);
        this.pop(p, o.squash ?? 0.1);
        this.onSfx(o.sfx ?? 'tap');
        o.onTap?.(i);
        if (i >= n) {
          this.complete(t);
          o.done?.();
        }
      },
    });
  }

  /** The knife is dropped on the food; after that every tap on the board is one slice. Holding or swiping keeps chopping. */
  cut(id: string, o: CutOpts) {
    const veg = () => this.get(o.veg);
    const knife = () => this.get(o.knife ?? 'knife');
    const edge = `${id}:edge`;
    const x0 = o.x0 ?? 0.1, x1 = o.x1 ?? 0.92;
    const edgeX = (k: number) => veg().x + veg().w * (lerp(x0, x1, k) - 0.5);
    let i = 0;
    this.register(`${id}:knife`, o, {
      kind: 'drag', item: o.knife ?? 'knife', strict: false, targets: () => [o.veg],
      gesture: () => ({ type: 'drag', pts: [this.grip(knife()), { x: veg().x, y: veg().y + LIFT }] }),
      drop: (k, _v, t) => {
        this.complete(t);
        k.hidden = true;
        k.drag = false;
        const v = veg();
        v.cut = { art: o.art, p: x0 };
        this.add(edge, 'knife_edge', edgeX(0), v.y + 30, 84, { z: v.z + 2, tip: { x: 0, y: -0.2 } });
        this.pop(this.get(edge));
        this.onSfx('knife');
        this.say(o.say);
      },
    });
    return this.register(id, { needs: [`${id}:knife`], icon: o.icon }, {
      kind: 'cut', on: o.veg, strict: false, targets: () => [o.veg],
      gesture: () => ({ type: 'tap', pts: [{ x: edgeX(i / o.n), y: veg().y }], n: o.n - i }),
      tap: (t) => {
        i += 1;
        t.p = i / o.n;
        const v = veg(), e = this.get(edge);
        this.tween(v.cut!, { p: lerp(x0, x1, i / o.n) }, 0.09);
        this.tween(e, { x: edgeX(i / o.n) }, 0.09);
        e.y = v.y + 62;
        this.tween(e, { y: v.y + 30 }, 0.16, { ease: Ease.back });
        this.pop(v, 0.03);
        this.onSfx('chop');
        this.fx.burst('crumb', { x: edgeX(i / o.n), y: v.y }, 4, o.juice ?? '#cfe8a4');
        o.onSlice?.(i);
        if (i >= o.n) {
          this.complete(t);
          this.after(0.16, () => {
            this.remove(edge);
            const k = knife();
            k.hidden = false;
            k.drag = true;
            k.x = v.x + v.w * 0.4;
            k.y = v.y;
            this.goHome(k);
            v.art = o.art;
            v.cut = null;
            this.pop(v, 0.1);
            o.done?.();
          });
        }
      },
    });
  }

  wait(id: string, o: WaitOpts) {
    return this.register(id, o, {
      kind: 'wait', strict: false, targets: () => [], clock: o.at, gesture: () => null,
      tick: (dt, t) => {
        if (t.p === 0) { o.start?.(); this.say(o.say); }
        t.p = clamp(t.p + dt / o.time, 0, 1);
        o.onP?.(t.p, dt);
        if (t.p >= 1) {
          this.complete(t);
          if (o.at) this.onSfx('ding');
          o.done?.();
        }
      },
    });
  }

  swipe(id: string, o: SwipeOpts) {
    const L = len(o.by);
    return this.register(id, o, {
      kind: 'swipe', on: o.on, strict: false, targets: () => [o.on],
      gesture: () => { const a = this.zoneOf(o.on); return { type: 'swipe', pts: [a, { x: a.x + o.by.x * 1.12, y: a.y + o.by.y * 1.12 }] }; },
      swipe: (d, t) => {
        const k = clamp((d.x * o.by.x + d.y * o.by.y) / (L * L), 0, 1);
        if (k <= t.p && !o.back) return;
        if (!t.p && k) this.say(o.say);
        if (Math.abs(k - t.p) > 0.01) this.onSfx(o.sfx ?? 'slide');
        t.p = k;
        o.onP?.(k);
        if (k >= 0.97) {
          this.swiping = null;
          o.onP?.(1);
          this.complete(t);
          o.done?.();
        }
      },
      cancel: (t) => {
        if (o.back && !t.done) { t.p = 0; o.onP?.(0); }
      },
    });
  }

  /** A little animation that plays by itself once its needs are met. */
  auto(id: string, o: TaskBase & { run: (done: () => void) => void }) {
    let started = false;
    return this.register(id, o, {
      kind: 'auto', strict: false, targets: () => [], gesture: () => null,
      tick: (_dt, t) => {
        if (started) return;
        started = true;
        o.run(() => this.complete(t));
      },
    });
  }

  /* ───────── input ───────── */
  /** Where a finger should grab a prop. */
  grip(p: Prop): V {
    return { x: p.x, y: p.y };
  }
  private hit(p: Prop, v: V) {
    if (p.hidden || p.ghost || p.a < 0.3) return false;
    const h = this.height(p) * p.sy;
    const d = rotate({ x: v.x - p.x, y: v.y - p.y }, -p.rot);
    const px = Math.max(p.w / 2 + 10, FINGER), py = Math.max(h / 2 + 10, FINGER);
    return Math.abs(d.x) <= px && Math.abs(d.y) <= py && (d.x / px) ** 4 + (d.y / py) ** 4 <= 1.25;
  }
  /** Distance from a touch to the edge of a prop, 0 on the prop itself. */
  private gap(p: Prop, v: V) {
    const d = rotate({ x: v.x - p.x, y: v.y - p.y }, -p.rot);
    return Math.hypot(Math.max(0, Math.abs(d.x) - p.w / 2), Math.max(0, Math.abs(d.y) - (this.height(p) * p.sy) / 2));
  }
  /** The player is holding, chopping or swiping something. */
  get busy() {
    return !!(this.held || this.swiping || this.slicing || this.lifting);
  }
  /** What a touch here takes hold of or presses. */
  pick(v: V, open = this.tasks.filter((t) => this.available(t))) {
    let best: { p: Prop; score: number; t: Task | null } | null = null;
    for (const p of this.props) {
      if (p.hidden || p.ghost || p.a < 0.3) continue;
      const press = open.find((t) => t.on === p.id && (t.tap || t.swipe)) ?? null;
      if (!press && !p.drag) continue;
      // What is needed now wins, even if the finger lands a little beside it or on a tool next to it.
      const wanted = press || open.some((t) => t.item === p.id), gap = this.gap(p, v), hit = this.hit(p, v);
      if (!hit && !(wanted && gap < REACH)) continue;
      const tier = wanted ? (hit || gap < FINGER ? 3 : 1) : gap ? 0 : 2;
      const score = tier * 1000 + (gap ? -gap : 300 + p.z + p.seq / 1000 - dist(p, v) / 4000);
      if (!best || score > best.score) best = { p, score, t: press };
    }
    return best;
  }
  /** A finger that came down on nothing useful: too early, or beside it. It still gets what it needs by waiting or sliding there. */
  private reaching: V | null = null;
  down(v: V) {
    this.reaching = null;
    if (this.held || this.finished) return;
    const open = this.tasks.filter((t) => this.available(t));
    let best = this.pick(v, open);
    if (!best) {
      const chop = open.find((t) => t.kind === 'cut' && this.inside({ ...this.zoneOf(t.on!), rx: 330, ry: 230 }, v, 0));
      if (!chop) {
        this.reaching = v;
        // Nothing to do with it right now, but it still has a name.
        const p = this.props.filter((q) => nameOf(q.art) && this.hit(q, v)).sort((a, b) => b.z - a.z)[0];
        if (p) { this.name(p); this.pop(p, 0.06); }
        return;
      }
      best = { p: this.get(chop.on!), score: 0, t: chop };
    }
    const { p, t } = best;
    if (t?.tap) {
      if (t.kind === 'tap') this.name(p);
      t.tap(t);
      this.focus = { x: p.x, y: p.y };
      if (t.kind === 'cut') this.slicing = { task: t, last: v, t: -0.22 };
      else if (p.drag && t.done) this.lifting = { p, from: v };
      return;
    }
    if (t?.swipe) {
      this.swiping = { task: t, from: v };
      return;
    }
    this.grab(p, v);
  }
  private grab(p: Prop, v: V) {
    this.held = { prop: p, pt: v, off: { x: p.x - v.x, y: p.y - v.y }, restore: { ...p.home }, age: 0, moved: 0, tilt: 0, over: false };
    for (const w of this.tweens) if (w.o === (p as unknown)) for (const k of ['x', 'y', 'rot', 'w']) delete w.to[k];
    p.z = 100;
    this.pop(p, 0.1);
    this.onSfx('pick');
    this.name(p);
    if (p.onPick) { const f = p.onPick; p.onPick = null; f(); }
  }
  move(v: V) {
    if (this.reaching) this.reaching = v;
    if (this.lifting) {
      const { p, from } = this.lifting;
      if (dist(v, from) < 24) return;
      this.lifting = null;
      this.grab(p, v);
    }
    if (this.slicing) {
      if (dist(v, this.slicing.last) > 130) {
        this.slicing.last = v;
        this.slicing.t = -0.1;
        const t = this.slicing.task;
        if (!t.done) t.tap!(t);
      }
      return;
    }
    if (this.swiping) {
      const { task, from } = this.swiping;
      task.swipe!({ x: v.x - from.x, y: v.y - from.y }, task);
      return;
    }
    if (!this.held) return;
    this.held.moved += dist(v, this.held.pt);
    this.held.pt = v;
  }
  up() {
    this.reaching = null;
    this.slicing = null;
    this.lifting = null;
    if (this.swiping) {
      const { task } = this.swiping;
      this.swiping = null;
      task.cancel?.(task);
      return;
    }
    if (this.held) this.release(false);
  }
  private vanish(p: Prop) {
    p.drag = false;
    this.tween(p, { a: 0 }, 0.35, { delay: 0.25, done: () => { p.hidden = true; } });
  }
  private release(auto: boolean) {
    const h = this.held;
    if (!h) return;
    this.held = null;
    const p = h.prop;
    const v = { x: h.pt.x, y: h.pt.y - LIFT };
    this.focus = v;
    const mine = this.tasks.filter((t) => !t.done && t.item === p.id);
    if (!auto) {
      for (const t of mine) {
        if (!t.drop || !this.available(t)) continue;
        if (t.kind === 'scoop') { if (t.drop(p, v, t) !== false) break; else continue; }
        const near = t.targets().some((z) => this.inside(z, v));
        if (near) { t.drop(p, v, t); p.s = 1; return; }
      }
      const blocked = mine.some((t) => this.available(t)) ? undefined : mine.find((t) => t.kind !== 'scoop' && this.onTable(t) && (t.goal ? [t.goal] : t.targets()).some((z) => this.inside(z, v, 0)));
      if (blocked) {
        const first = this.next(), icon = first?.icon ?? this.iconFor(first);
        if (this.waiting(blocked)) { this.react('think', icon); this.onSfx('hmm'); }
        else this.mistake(p, icon);
      } else if (p.food && dist(v, h.restore) > 160) {
        const wrong = this.tasks.some((t) => t.strict && !t.done && t.item !== p.id && this.onTable(t) && t.targets().some((z) => this.inside(z, v, -6)));
        if (wrong) this.mistake(p);
      }
    }
    for (const t of mine) t.cancel?.(t);
    this.goHome(p);
  }
  /** Blocked only by something that finishes by itself, or by a board that is in use: nobody's fault. */
  private waiting(t: Task): boolean {
    return t.needs.every((n) => {
      const q = this.byId.get(n);
      return !q || q.done || ((q.kind === 'wait' || q.kind === 'auto') && (this.available(q) || this.waiting(q)));
    });
  }
  mistake(p: Prop | null, icon: ArtName | null = null) {
    this.mistakes += 1;
    this.shake = 1;
    if (p) p.wob = 1;
    this.react('angry', icon);
    this.onSfx('wrong');
    this.onMistake();
  }

  /* ───────── hints ───────── */
  next(): Task | null {
    return this.tasks.find((t) => this.available(t) && t.kind !== 'wait' && t.kind !== 'auto') ?? null;
  }
  gesture(): Gesture | null {
    return this.finished ? null : this.next()?.gesture() ?? null;
  }
  private iconFor(t: Task | null): ArtName | null {
    const id = t?.item ?? t?.on;
    return id ? this.map.get(id)?.art ?? null : null;
  }
  /** Fraction of the scene that is complete, for the progress bar. */
  get progress() {
    return this.tasks.length ? this.tasks.reduce((a, t) => a + (t.done ? 1 : 0), 0) / this.tasks.length : 1;
  }

  /* ───────── loop ───────── */
  update(dt: number): void {
    this.time += dt;
    if (this.reaching) {
      const got = this.pick(this.reaching);
      if (got && got.score > NEEDED) this.down(this.reaching);
    }
    const live = this.tweens;
    this.tweens = [];
    for (const w of live) {
      if (w.delay > 0) { w.delay -= dt; this.tweens.push(w); continue; }
      if (!w.from) { w.from = {}; for (const k of Object.keys(w.to)) w.from[k] = w.o[k]; }
      w.t += dt;
      const k = Math.min(1, w.t / w.dur), e = w.ease(k);
      for (const key of Object.keys(w.to)) w.o[key] = lerp(w.from[key], w.to[key], e);
      if (k < 1) this.tweens.push(w);
      else w.done?.();
    }
    const h = this.held;
    if (h) {
      h.age += dt;
      const p = h.prop;
      const tool = this.tasks.find((t) => t.item === p.id && this.available(t) && (t.kind === 'use' || t.kind === 'dip'));
      const armed = tool && (!tool.armed || tool.armed());
      const point = { x: h.pt.x, y: h.pt.y - LIFT };
      h.over = !!armed && tool!.targets().some((z) => this.inside(z, point, 36));
      const want = h.over ? tool!.tilt ?? 0 : p.holdRot ?? p.home.rot * 0.3;
      p.rot = lerp(p.rot, want + (h.over && tool!.mode === 'shake' ? Math.sin(this.time * 34) * 9 : 0), 1 - Math.exp(-dt * 16));
      // Slide from "where it was grabbed" to "tip under the finger".
      const k = 1 - Math.exp(-dt * 18);
      h.off.x = lerp(h.off.x, 0, k);
      h.off.y = lerp(h.off.y, -LIFT, k);
      const tip = rotate({ x: p.tip.x * p.w, y: p.tip.y * this.height(p) }, p.rot);
      const grow = clamp(h.age * 9, 0, 1);
      p.x = h.pt.x + h.off.x - tip.x * grow;
      p.y = h.pt.y + h.off.y - tip.y * grow;
      for (const t of this.tasks) if (this.held === h && t.item === p.id && t.held && this.available(t)) t.held(h, dt, t);
      h.moved = 0;
    }
    const c = this.slicing;
    if (c && (c.t += dt) > 0.12) { c.t = 0; if (c.task.done) this.slicing = null; else c.task.tap!(c.task); }
    for (const t of this.tasks) if (t.tick && this.available(t)) t.tick(dt, t);
    this.runStages(dt);
    for (const p of this.props) {
      if (p.wob > 0) p.wob = Math.max(0, p.wob - dt * 2.2);
      if (p.parent) {
        const q = this.map.get(p.parent.id);
        if (q) {
          const d = rotate({ x: p.parent.dx, y: p.parent.dy }, q.rot);
          p.x = q.x + d.x; p.y = q.y + d.y; p.rot = q.rot + p.parent.rot;
          if (this.held?.prop === q) p.z = 100 + (p.home.z - q.home.z) * 0.01; else p.z = p.home.z;
        }
      }
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.6);
    if (this.bubble && (this.bubble.t += dt) > 1.7) this.bubble = null;
    this.fx.update(dt);
    if (!this.finished && this.tasks.length && this.tasks.every((t) => t.done)) {
      this.endT += dt;
      if (this.endT > 0.55) this.finished = true;
    }
  }
}
