import type { Gesture, Sfx } from './engine/types';
import { Scene } from './engine/scene';
import type { Level } from './levels';

export type Phase = 'enter' | 'play' | 'leave' | 'timeup' | 'won';
export interface RunView { phase: Phase; index: number; count: number; progress: number; time: number; frozen: number; hinting: boolean; stars: number; mistakes: number }
export const FREEZE_SECONDS = 30;
const WIPE = 0.42;

export const starsFor = (mistakes: number, left: number, total: number, timed: boolean) => {
  const slow = timed && left < total * 0.12;
  return Math.max(1, 3 - (mistakes > 7 ? 2 : mistakes > 3 ? 1 : 0) - (slow ? 1 : 0));
};

/** One attempt at a level: walks through its scenes, keeps the clock, decides when to show the glove. */
export class Run {
  index = 0;
  scene!: Scene;
  phase: Phase = 'enter';
  /** 0 = curtain closed, 1 = open. */
  wipe = 0;
  time: number;
  frozen = 0;
  mistakes = 0;
  extended = 0;
  private hintTask: string | null = null;
  private idle = 0;
  guide: Gesture | null = null;
  guideT = 0;
  paused = false;
  private subs = new Set<() => void>();
  private snap: RunView;
  onSfx: (n: Sfx) => void = () => {};
  onScene: (say: string, i: number) => void = () => {};
  onBuzz: () => void = () => {};

  constructor(readonly level: Level, readonly opts: { timed: boolean; helper?: boolean; startAt?: number }) {
    this.time = level.time;
    this.index = opts.startAt ?? 0;
    this.load();
    this.snap = this.view();
  }
  private load() {
    const s = new Scene();
    s.onSfx = (n) => this.onSfx(n);
    s.onMistake = () => { this.mistakes += 1; this.onBuzz(); };
    this.level.scenes[this.index].build(s);
    this.scene = s;
    this.hintTask = null;
    this.idle = 0;
    this.guide = null;
  }
  private view(): RunView {
    return { phase: this.phase, index: this.index, count: this.level.scenes.length, progress: Math.round(this.scene.progress * 50) / 50, time: Math.ceil(this.time), frozen: Math.ceil(this.frozen), hinting: !!this.hintTask, stars: starsFor(this.mistakes, this.time, this.level.time, this.opts.timed), mistakes: this.mistakes };
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getView = () => this.snap;
  private publish() {
    const v = this.view();
    if ((Object.keys(v) as (keyof RunView)[]).some((k) => v[k] !== this.snap[k])) { this.snap = v; this.subs.forEach((f) => f()); }
  }
  /** Light-bulb booster, for players who turned the helping hand off: show the next move until it has been done. Returns false if there is nothing to show. */
  hint() {
    const t = this.scene.next();
    if (this.phase !== 'play' || this.hintTask || !t) return false;
    this.hintTask = t.id;
    this.guideT = 0;
    this.publish();
    return true;
  }
  freeze() {
    if (this.phase !== 'play' || this.frozen > 0) return false;
    this.frozen = FREEZE_SECONDS;
    this.publish();
    return true;
  }
  extend(sec = 60) {
    this.time += sec;
    this.extended += 1;
    this.phase = 'play';
    this.publish();
  }
  touch() { this.idle = 0; }

  update(dt: number) {
    if (this.paused || this.phase === 'timeup' || this.phase === 'won') return;
    const s = this.scene;
    if (this.phase === 'enter') {
      this.wipe = Math.min(1, this.wipe + dt / WIPE);
      if (this.wipe >= 1) { this.phase = 'play'; this.onScene(this.level.scenes[this.index].say, this.index); }
    } else if (this.phase === 'leave') {
      this.wipe = Math.max(0, this.wipe - dt / WIPE);
      if (this.wipe <= 0) { this.index += 1; this.load(); this.phase = 'enter'; }
    } else if (this.opts.timed && s.next()) {
      if (this.frozen > 0) this.frozen = Math.max(0, this.frozen - dt);
      else this.time = Math.max(0, this.time - dt);
      if (this.time <= 0) { s.up(); this.phase = 'timeup'; this.onSfx('wrong'); this.publish(); return; }
    }
    this.scene.update(dt);
    if (this.phase === 'play') {
      if (this.scene.finished) {
        if (this.index === this.level.scenes.length - 1) this.phase = 'won';
        else { this.phase = 'leave'; this.onSfx('clear'); }
      }
      const next = this.scene.next();
      if (this.hintTask && next?.id !== this.hintTask) this.hintTask = null;
      const busy = !!this.scene.held;
      this.idle = busy ? 0 : this.idle + dt;
      const calm = this.opts.helper !== false ? 0.7 : this.opts.timed ? Infinity : 9;
      const show = !!next && (!!this.hintTask || this.idle > calm);
      this.guide = show ? next!.gesture() : null;
      this.guideT = this.guide ? this.guideT + dt : 0;
    } else this.guide = null;
    this.publish();
  }
}
