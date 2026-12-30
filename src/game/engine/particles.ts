import type { ArtName } from '../artManifest';
import type { V } from './math';

export type FxKind = 'crumb' | 'grain' | 'drop' | 'bubble' | 'steam' | 'star' | 'heart' | 'ring' | 'art';
export interface Particle { kind: FxKind; x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; size: number; rot: number; vr: number; color: string; art?: ArtName }

export class Particles {
  list: Particle[] = [];
  spawn(kind: FxKind, at: V, o: Partial<Particle> = {}) {
    if (this.list.length > 260) this.list.shift();
    this.list.push({ kind, x: at.x, y: at.y, vx: 0, vy: 0, g: 0, t: 0, life: 0.7, size: 12, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 6, color: '#fff', ...o });
  }
  burst(kind: FxKind, at: V, n: number, color = '#fff', power = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 260) * power;
      this.spawn(kind, at, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * power, g: kind === 'star' || kind === 'heart' ? 180 : 900, life: 0.5 + Math.random() * 0.4, size: kind === 'star' || kind === 'heart' ? 20 + Math.random() * 20 : 7 + Math.random() * 9, color });
    }
  }
  /** Falling grains from a shaker or bag. */
  sprinkle(at: V, color: string, spread = 60, size = 7) {
    for (let i = 0; i < 2; i++) this.spawn('grain', { x: at.x + (Math.random() - 0.5) * spread, y: at.y + Math.random() * 20 }, { vy: 160 + Math.random() * 140, g: 500, life: 0.32, size: size * (0.6 + Math.random() * 0.7), color });
  }
  steam(at: V, spread = 120) {
    this.spawn('steam', { x: at.x + (Math.random() - 0.5) * spread, y: at.y + (Math.random() - 0.5) * spread * 0.5 }, { vy: -90 - Math.random() * 60, vx: (Math.random() - 0.5) * 30, life: 1.5, size: 44 + Math.random() * 40, vr: 0.4 });
  }
  update(dt: number) {
    for (const p of this.list) {
      p.t += dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    if (this.list.length) this.list = this.list.filter((p) => p.t < p.life);
  }
}
