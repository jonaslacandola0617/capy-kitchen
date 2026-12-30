import { describe, expect, it } from 'vitest';
import { buy, claimGift, fresh, giftReady, growHearts, HEART_MS, heartWait, loseHeart, MAX_HEARTS, nextLevel, OFFERS, parseSave, unlocked, winLevel } from '../src/game/save';

describe('save', () => {
  it('unlocks one level at a time', () => {
    let s = fresh();
    expect([unlocked(s, 1), unlocked(s, 2)]).toEqual([true, false]);
    s = winLevel(s, 1, 2);
    expect([unlocked(s, 2), unlocked(s, 3)]).toEqual([true, false]);
    expect(nextLevel(s).id).toBe(2);
    expect(s.coins).toBe(80);
  });
  it('replaying never lowers stars', () => expect(winLevel(winLevel(fresh(), 1, 3), 1, 1).stars[1]).toBe(3));
  it('hearts grow back one by one and stop at the maximum', () => {
    const t = 1_000_000_000;
    let s = loseHeart(loseHeart(fresh(), t), t + 5000);
    expect(s.hearts).toBe(MAX_HEARTS - 2);
    expect(growHearts(s, t + HEART_MS - 1).hearts).toBe(3);
    s = growHearts(s, t + HEART_MS + 10);
    expect(s.hearts).toBe(4);
    expect(heartWait(s, t + HEART_MS + 10)).toBe(HEART_MS - 10);
    expect(growHearts(s, t + HEART_MS * 50)).toMatchObject({ hearts: MAX_HEARTS, heartAt: 0 });
  });
  it('a clock that jumps backwards does not freeze hearts', () => {
    const s = loseHeart(fresh(), 1_000_000);
    expect(growHearts(s, 500).heartAt).toBe(500);
  });
  it('shop refuses what you cannot afford or do not need', () => {
    const [hints, , hearts] = OFFERS;
    expect(buy({ ...fresh(), coins: 10 }, hints)).toBeNull();
    expect(buy(fresh(), hearts)).toBeNull();
    expect(buy(fresh(), hints)).toMatchObject({ hints: 6, coins: 20 });
  });
  it('one gift per day', () => {
    const d = new Date(2026, 0, 5), s = claimGift(fresh(), d);
    expect(s.coins).toBe(70);
    expect(claimGift(s, d)).toBe(s);
    expect(giftReady(s, new Date(2026, 0, 6))).toBe(true);
  });
  it('turns the recorded voice on for saves that had the old robot voice off', () => {
    expect(parseSave(JSON.stringify({ settings: { voice: false, music: false } })).settings).toMatchObject({ talk: true, music: false });
    expect(parseSave(JSON.stringify({ settings: { talk: false } })).settings.talk).toBe(false);
  });
  it('survives broken or hostile storage', () => {
    expect(parseSave('{oops')).toEqual(fresh());
    expect(parseSave('null')).toEqual(fresh());
    expect(parseSave(JSON.stringify({ coins: -5, hearts: 99, stars: { 1: 9, 77: 3 }, settings: { timer: 'no' } }))).toMatchObject({ coins: 0, hearts: 5, stars: { 1: 3 }, settings: { timer: true } });
  });
});
