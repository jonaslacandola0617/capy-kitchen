import { useSyncExternalStore } from 'react';
import { LEVELS } from './levels';

export const MAX_HEARTS = 5, HEART_MS = 15 * 60_000, LEVEL_COINS = 20;
export type Booster = 'hints' | 'freezes';
export interface Settings { music: boolean; sfx: boolean; vibrate: boolean; timer: boolean;
  /** The recorded voice. Older saves have a `voice` key for the robot voice it replaced; that one is ignored. */
  talk: boolean;
  /** The glove shows every move, in every recipe. */
  helper: boolean }
export interface Save {
  v: 1; stars: Record<number, number>; coins: number; hearts: number;
  /** When the current missing heart started growing back. */
  heartAt: number;
  hints: number; freezes: number;
  daily: { last: string; day: number };
  settings: Settings;
}
export const fresh = (): Save => ({ v: 1, stars: {}, coins: 60, hearts: MAX_HEARTS, heartAt: 0, hints: 3, freezes: 3, daily: { last: '', day: 0 }, settings: { music: true, sfx: true, talk: true, vibrate: true, timer: true, helper: true } });

/* Pure rules, all unit tested. */
export const unlocked = (s: Save, id: number) => id === 1 || !!s.stars[id - 1] || !!s.stars[id];
export const nextLevel = (s: Save) => LEVELS.find((l) => !s.stars[l.id]) ?? LEVELS[LEVELS.length - 1];
export const totalStars = (s: Save) => Object.values(s.stars).reduce((a, b) => a + b, 0);

export function growHearts(s: Save, now: number): Save {
  if (s.hearts >= MAX_HEARTS) return s;
  const since = now - s.heartAt;
  // A clock that was set back must not lock the player out for days.
  if (since < 0) return { ...s, heartAt: now };
  const n = Math.floor(since / HEART_MS);
  if (n <= 0) return s;
  const hearts = Math.min(MAX_HEARTS, s.hearts + n);
  return { ...s, hearts, heartAt: hearts >= MAX_HEARTS ? 0 : s.heartAt + n * HEART_MS };
}
export const heartWait = (s: Save, now: number) => (s.hearts >= MAX_HEARTS ? 0 : Math.max(0, HEART_MS - (now - s.heartAt)));
export const loseHeart = (s: Save, now: number): Save => (s.hearts <= 0 ? s : { ...s, hearts: s.hearts - 1, heartAt: s.hearts >= MAX_HEARTS ? now : s.heartAt });
export const winLevel = (s: Save, id: number, stars: number): Save => ({ ...s, coins: s.coins + LEVEL_COINS, stars: { ...s.stars, [id]: Math.max(s.stars[id] ?? 0, stars) } });

export interface Offer { id: string; label: string; give: Partial<Pick<Save, 'hints' | 'freezes' | 'hearts'>>; price: number }
export const OFFERS: Offer[] = [
  { id: 'hints', label: '3 hints', give: { hints: 3 }, price: 40 },
  { id: 'freezes', label: '3 time freezes', give: { freezes: 3 }, price: 40 },
  { id: 'hearts', label: 'Full hearts', give: { hearts: MAX_HEARTS }, price: 30 },
];
export function buy(s: Save, o: Offer): Save | null {
  if (s.coins < o.price || (o.give.hearts && s.hearts >= MAX_HEARTS)) return null;
  return { ...s, coins: s.coins - o.price, hints: s.hints + (o.give.hints ?? 0), freezes: s.freezes + (o.give.freezes ?? 0), ...(o.give.hearts ? { hearts: MAX_HEARTS, heartAt: 0 } : {}) };
}

export interface Gift { coins?: number; freezes?: number }
export const GIFTS: Gift[] = [{ coins: 10 }, { freezes: 1 }, { coins: 20 }, { freezes: 1 }, { coins: 30 }, { freezes: 2 }, { coins: 60, freezes: 2 }];
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const giftReady = (s: Save, d: Date) => s.daily.last !== dayKey(d);
export function claimGift(s: Save, d: Date): Save {
  if (!giftReady(s, d)) return s;
  const g = GIFTS[s.daily.day % GIFTS.length];
  return { ...s, coins: s.coins + (g.coins ?? 0), freezes: s.freezes + (g.freezes ?? 0), daily: { last: dayKey(d), day: s.daily.day + 1 } };
}

/** Accept anything that was in storage and return something playable. */
export function parseSave(raw: string | null): Save {
  const base = fresh();
  if (!raw) return base;
  try {
    const o = JSON.parse(raw) as Partial<Save> | null;
    if (!o || typeof o !== 'object') return base;
    const int = (v: unknown, d: number, max = 1e6) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : d);
    const stars: Record<number, number> = {};
    for (const l of LEVELS) { const n = int(o.stars?.[l.id], 0, 3); if (n) stars[l.id] = n; }
    const settings = { ...base.settings };
    for (const k of Object.keys(settings) as (keyof Settings)[]) if (typeof o.settings?.[k] === 'boolean') settings[k] = o.settings[k];
    return {
      v: 1, stars, coins: int(o.coins, base.coins), hearts: int(o.hearts, base.hearts, MAX_HEARTS), heartAt: int(o.heartAt, 0, 1e14), hints: int(o.hints, base.hints), freezes: int(o.freezes, base.freezes),
      daily: { last: typeof o.daily?.last === 'string' ? o.daily.last : '', day: int(o.daily?.day, 0) }, settings,
    };
  } catch {
    return base;
  }
}

/* Store */
const KEY = 'capy-kitchen-save-v2';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let state = growHearts(parseSave(typeof localStorage === 'undefined' ? null : read()), Date.now());
const subs = new Set<() => void>();
export const getSave = () => state;
export function update(f: (s: Save) => Save | null) {
  const n = f(state);
  if (!n || n === state) return false;
  state = n;
  try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* private mode: play on without saving */ }
  subs.forEach((q) => q());
  return true;
}
export const useSave = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, getSave);
