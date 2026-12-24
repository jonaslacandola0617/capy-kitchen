/** dish_<id>: finished plates, composed from the very same layers the player assembles in game. */
import fs from 'node:fs';
import { sprite, use, SPRITES } from '../lib.mjs';

const dishes = JSON.parse(fs.readFileSync(new URL('../../src/game/dishes.json', import.meta.url), 'utf8'));
const PAD = 20;
for (const [name, { base, layers }] of Object.entries(dishes)) {
  const b = SPRITES[base];
  const tall = name === 'smoothie';
  const w = (tall ? 480 : b.w) + PAD * 2, h = (tall ? 700 : b.h) + PAD * 2;
  const cx = w / 2, cy = h / 2 + (tall ? 50 : 0);
  sprite(`dish_${name}`, w, h, (tall ? use(base, cx, cy + 110, 380) : use(base, cx, cy, b.w)) + layers.map((l) => use(l.art, cx + l.x, cy + l.y, l.w, l.rot ?? 0)).join(''));
}

/** The painted capybara lives in art/custom (it was the style reference for every other drawing). */
for (const mood of ['happy', 'blink', 'munch']) sprite(`capy_${mood}`, 670, 900, '');
/** Optional extra poses; until art/custom has them they fall back to a pose that exists. */
sprite('capy_love', 670, 900, '', { alias: 'capy_happy' });
sprite('capy_sad', 670, 900, '', { alias: 'capy_blink' });
