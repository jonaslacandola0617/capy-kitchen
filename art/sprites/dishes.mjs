/** dish_<id>: finished plates, composed from the very same layers the player assembles in game. */
import fs from 'node:fs';
import { sprite, use, SPRITES, shape, fill, line, g, E, INK } from '../lib.mjs';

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
/** Extra poses: a drawn face over the happy capybara, until art/custom has a painted one. */
const heartAt = (x, y, k) => g(`translate(${x} ${y}) scale(${k})`, shape('M0 34C-60 -4 -40 -46 -14 -42Q-2 -40 0 -26Q2 -40 14 -42C40 -46 60 -4 0 34z', '#ef5a55', { sh: '#c93d43', hi: '#ff9c94', hiOff: [6, 8], sw: 6 }));
const smileOff = (y) => fill(E(200, y, 84, 34), '#9d6248');
sprite('capy_love', 670, 900, heartAt(112, 354, 1.15) + heartAt(410, 362, 1.45), { alias: 'capy_happy' });
sprite('capy_sad', 670, 900, smileOff(522) + line('M190 470V500', INK, 9) + line('M146 540Q196 492 250 536', INK, 11) + line('M66 296L146 334', INK, 17) + line('M364 338L464 290', INK, 17), { alias: 'capy_happy' });
