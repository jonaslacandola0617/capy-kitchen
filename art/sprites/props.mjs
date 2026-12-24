import { sprite, shape, fill, line, g, text, glint, grad, E, R, S, P, INK, use, rng } from '../lib.mjs';

/* ───────────────────────── cookware ───────────────────────── */
const STEEL = '#8f8fa6', STEEL_D = '#6c6a86', STEEL_L = '#c9c9dc';
const IRON = '#56525f', IRON_D = '#3b3642', IRON_L = '#8a8597';
const WOOD = '#eab06b', WOOD_D = '#cf8a4a', WOOD_L = '#f7cf93';

const grain = (x, y, w, h, n, c = WOOD_D, seed = 3) => {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const yy = y + (h * (i + 0.5)) / n + r() * 8;
    const a = x + r() * w * 0.3, b = x + w - r() * w * 0.3;
    s += line(`M${a} ${yy}C${a + w * 0.2} ${yy - 10 * r()} ${b - w * 0.3} ${yy + 14 * r()} ${b} ${yy + 3}`, c, 3 + r() * 3, 0.4);
  }
  return s;
};

sprite('pan', 520, 720,
  shape(S([[228, 480], [292, 480], [284, 560], [300, 650], [286, 700], [260, 710], [234, 700], [220, 650], [236, 560]]), IRON, { sh: IRON_D, hi: IRON_L, hiOff: [8, 4], in: '' }) +
  shape(E(260, 662, 14, 26), '#e9c79a', { sw: 6 }) +
  shape(P(260, 262, (t) => 246 + 16 * (Math.exp(-(((t - 0.05) / 0.12) ** 2)) + Math.exp(-(((t - Math.PI) / 0.12) ** 2)))), IRON_L, { sh: '#6d6879', off: [-6, -8] }) +
  shape(E(260, 262, 222), IRON_D, { sw: 0, in: fill(E(260, 276, 218), '#474251') }) +
  shape(E(260, 268, 178), '#625d6d', { sw: 5, ink: '#8a8597', sh: '#504b5b', off: [-14, -18] }) +
  line('M128 200A150 150 0 0 1 216 128', '#a9a4b6', 10, 0.55) + line('M118 236A150 150 0 0 1 121 222', '#a9a4b6', 10, 0.55));

sprite('pot', 660, 540,
  shape(S([[40, 220], [90, 206], [90, 316], [40, 304], [22, 262]]), STEEL, { sh: STEEL_D, hi: STEEL_L }) + shape(E(66, 262, 14, 26), '#e9c79a', { sw: 5 }) +
  shape(S([[620, 220], [570, 206], [570, 316], [620, 304], [638, 262]]), STEEL, { sh: STEEL_D }) + shape(E(594, 262, 14, 26), '#e9c79a', { sw: 5 }) +
  shape(E(330, 268, 250), '#d7d6e6', { sh: '#a5a3bd', hi: '#fff', hiOff: [5, 7] }) +
  shape(E(330, 270, 218), '#8886a0', { sh: '#7a7893', sw: 6, in: fill(E(330, 296, 208), '#a3a1ba') + fill(E(330, 306, 176), '#b7b5cb') + line('M206 206A150 150 0 0 1 292 140', '#fff', 9, 0.35) }));

sprite('stove', 600, 720,
  shape(R(14, 14, 572, 692, 54), '#4d4959', { sh: '#38343f' }) +
  shape(R(14, 14, 572, 652, 54), '#f3e6d2', { sh: '#d9c3a6', off: [-6, -10], hi: '#fffaf0', hiOff: [6, 8] }) +
  shape(R(44, 44, 512, 482, 40), '#635d70', { sh: '#524c5e', in: fill('M44 240L300 44H380L44 330z', '#fff', 0.09) + fill('M330 526L556 330V400L430 526z', '#fff', 0.08) }) +
  line(E(300, 285, 186), '#8b8498', 8, 0.8) + line(E(300, 285, 138), '#8b8498', 7, 0.7) + line(E(300, 285, 92), '#8b8498', 7, 0.6) +
  shape(R(70, 560, 270, 72, 24), '#5a5466', { sh: '#48434f' }));
{
  const [d, u] = grad([[0, '#ff5a36', 1], [0.55, '#f0472f', 0.8], [1, '#f0472f', 0]], { radial: true });
  sprite('stove_glow', 520, 520, d + fill(E(260, 260, 250), u) + line(E(260, 260, 186), '#ffd2b8', 10) + line(E(260, 260, 138), '#ff8c6b', 9) + line(E(260, 260, 92), '#ff8c6b', 9), { texture: 0.4 });
}
for (const [n, c, l] of [['knob_off', '#6b6478', '#f08a72'], ['knob_on', '#6b6478', '#9be86b']])
  sprite(n, 110, 110, shape(E(55, 60, 44), '#3a3543', { sw: 0 }) + shape(E(55, 52, 44), c, { sh: '#504a5c', hi: '#8f889c' }) + line('M42 40A18 18 0 1 0 68 40', l, 7) + line('M55 32V50', l, 7));

sprite('board', 640, 440,
  shape(R(10, 10, 620, 420, 36), WOOD_D, { sh: '#a9683a' }) +
  shape(R(10, 10, 620, 396, 36), WOOD, { sh: '#dc9c58', hi: WOOD_L, in: grain(30, 24, 580, 370, 9) }) +
  line(R(34, 32, 512, 350, 22), '#cf8a4a', 5, 0.55) +
  shape(R(566, 130, 32, 156, 16), '#8d5b3f', { sw: 6 }));

sprite('knife', 130, 560,
  shape(S([[44, 380], [90, 380], [92, 450], [100, 520], [84, 548], [56, 548], [42, 520], [46, 450]]), '#c86c3c', { sh: '#9d4c2a', hi: '#e8975f', hiOff: [8, 4] }) +
  fill(E(68, 430, 6), '#ffe4c2') + fill(E(70, 500, 6), '#ffe4c2') +
  shape(R(46, 346, 46, 42, 8), '#b7b6c8', { sh: '#8f8fa6' }) +
  shape('M50 352C40 240 40 90 66 14C100 90 118 220 112 352z', '#eef0f7', { sh: '#c3c5d6', off: [-22, 0], in: fill('M50 352C48 230 52 120 66 30L58 352z', '#fff', 0.9) }));
/** Knife seen edge-on while slicing. */
sprite('knife_edge', 90, 560,
  shape(S([[26, 370], [64, 370], [62, 440], [70, 520], [60, 548], [30, 548], [20, 520], [28, 440]]), '#c86c3c', { sh: '#9d4c2a', hi: '#e8975f', hiOff: [8, 4] }) +
  shape('M30 330H60L64 372H26z', '#b7b6c8', { sh: '#8f8fa6' }) +
  shape('M45 10C56 110 60 230 58 334H32C30 230 34 110 45 10z', '#eef0f7', { sh: '#b9bccf', off: [-13, 0] }));

/* ───────────────────────── sink ───────────────────────── */
sprite('sink', 1010, 500,
  shape(R(10, 10, 990, 480, 76), '#7a88a8', { sh: '#64708f' }) +
  shape(R(10, 10, 990, 462, 76), '#a9b8d4', { sh: '#8c9bbd', hi: '#d3def0' }) +
  shape(R(40, 40, 840, 402, 56), '#8290b0', { in: fill(R(40, 96, 860, 380, 40), '#dbe4f4') + fill(R(60, 116, 806, 330, 34), '#e7eef9') }) +
  shape(R(896, 60, 84, 260, 20), '#93a2c2', { sh: '#7a88a8' }));
sprite('drain', 110, 110, shape(E(55, 55, 46), '#b9c5dd', { sh: '#93a2c2' }) + shape(E(55, 58, 34), '#46506b', { sw: 0 }) + line('M34 50H76M34 62H76M48 40V76M62 40V76', '#6f7a98', 5));
sprite('plug', 120, 120, shape(E(60, 62, 52), '#f3cbd0', { sh: '#d79aa5', hi: '#fff' }) + line(E(60, 60, 34), '#d79aa5', 5) + shape(E(60, 54, 17), '#fbe3e4', { sh: '#d79aa5', off: [-3, -5] }));
sprite('basket', 380, 420, (() => {
  let s = '';
  for (let i = 0; i < 8; i++) s += line(`M${62 + i * 36} 40V380`, '#6f7a98', 13);
  for (let i = 0; i < 9; i++) s += line(`M36 ${52 + i * 39}H344`, '#808cab', 13);
  return s + line(R(20, 20, 340, 380, 40), INK, 30) + line(R(20, 20, 340, 380, 40), '#8f9cbb', 18) + line('M34 330V60Q36 36 60 34H220', '#c9d5ea', 5);
})());
sprite('faucet', 250, 440,
  line('M206 400V130C206 20 50 20 50 130V152', INK, 72) + line('M206 400V130C206 20 50 20 50 130V152', '#a9b8d4', 58) +
  line('M196 390V130C196 46 62 40 44 128', '#e7eef9', 14, 0.9) + line('M228 400V130C224 80 200 56 180 46', '#8290b0', 12) +
  shape(R(16, 140, 68, 30, 12), '#c3cfe4', { sh: '#93a2c2' }) + shape(R(162, 386, 88, 44, 16), '#c3cfe4', { sh: '#93a2c2' }));
sprite('tap_knob', 110, 110, shape(E(55, 60, 46), '#b84d4a', { sw: 7 }) + shape(E(55, 52, 46), '#ef7d72', { sh: '#d15f58', hi: '#ffb4a6' }) + shape(R(46, 14, 18, 60, 9), '#fff1e2', { sh: '#f0c5ae', sw: 5 }));
sprite('bin', 380, 150,
  shape(R(8, 10, 364, 130, 34), '#8290b0', { sw: 7 }) + shape(R(8, 10, 364, 116, 34), '#b9c5dd', { sh: '#9dacc9', hi: '#e7eef9' }) +
  shape(R(30, 30, 216, 78, 22), '#46506b', { in: fill(R(30, 50, 216, 78, 20), '#333b52') }) +
  g('translate(276 32)', line('M6 14H66M28 4H44', '#46506b', 9) + shape('M12 24H60L55 74Q54 78 50 78H22Q18 78 17 74z', '#5a6685', { sw: 0 }) + line('M27 36L29 66M36 36V66M45 36L43 66', '#b9c5dd', 5)));
/** Front lip of the bin: scraps drop behind it. */
sprite('bin_front', 380, 150, fill('M8 104H372V110Q372 140 340 140H40Q8 140 8 110z', '#8290b0') + fill('M8 104H372Q372 126 340 126H40Q8 126 8 104z', '#9dacc9') + line('M8 100V108Q8 140 42 140H338Q372 140 372 108V100', INK, 7));

/* ───────────────────────── crockery ───────────────────────── */
const plate = (cx, cy, r, sy, rim, body, shade) =>
  shape(E(cx, cy + 5, r, r * sy), shade, { sw: 8 }) + shape(E(cx, cy, r, r * sy), body, { sh: shade, off: [-6, -9], sw: 8, in: line(E(cx, cy, r * 0.93, r * 0.93 * sy), rim, r * 0.07, 0.9) }) +
  fill(E(cx, cy + 3, r * 0.76, r * 0.76 * sy), shade, 0.65) + fill(E(cx + 3, cy + 9, r * 0.73, r * 0.73 * sy), '#fffaf0') +
  line(`M${cx - r * 0.56} ${cy - r * 0.18 * sy}Q${cx - r * 0.46} ${cy - r * 0.5 * sy} ${cx - r * 0.16} ${cy - r * 0.6 * sy}`, '#fff', 12, 0.95);
sprite('plate', 480, 480, plate(240, 236, 226, 1, '#f2b8b5', '#fdf3e2', '#ead3b7'));
sprite('plate_side', 310, 260, plate(155, 126, 146, 0.8, '#f2b8b5', '#fdf3e2', '#ead3b7'));
sprite('dish_round', 220, 220, plate(110, 107, 100, 1, '#a9cbb0', '#fdf3e2', '#e0d2b4'));
sprite('tray_rect', 400, 260, shape(R(8, 8, 384, 244, 26), '#fdf3e2', { sh: '#d9c3a6', hi: '#fff' }) + shape(R(40, 36, 320, 180, 16), '#f3e2c6', { sh: '#fbf1de', off: [6, 12], sw: 4, ink: '#d9c3a6' }) + line('M12 60Q14 14 60 14H340', '#a9cbb0', 8, 0.9));
sprite('tray_oval', 700, 390, shape(R(8, 12, 684, 372, 150), '#d9c3a6', {}) + shape(R(8, 8, 684, 360, 150), '#fdf3e2', { sh: '#ead3b7', hi: '#fff' }) + fill(R(64, 52, 572, 268, 104), '#ead3b7') + fill(R(68, 60, 568, 262, 104), '#fbf1de') + line(R(26, 24, 648, 328, 138), '#f2b8b5', 8, 0.8));
const bowl = (n, rim, inside, sz = 520) => sprite(n, sz, sz, shape(E(sz / 2, sz / 2 + 6, sz / 2 - 12), '#c79a78', {}) + shape(E(sz / 2, sz / 2 - 2, sz / 2 - 12), rim, { sh: '#d9a48c', hi: '#fff3e6', hiOff: [7, 9] }) +
  shape(E(sz / 2, sz / 2, sz / 2 - 46), '#e2cdb0', { sw: 6, in: fill(E(sz / 2 + 4, sz / 2 + 26, sz / 2 - 58), inside) + fill(E(sz / 2 + 4, sz / 2 + 34, sz / 2 - 96), '#fffaf0', 0.7) }));
bowl('bowl_mix', '#f6d98a', '#f3e6d2');
bowl('bowl_serve', '#f4b3ae', '#f7ead6', 480);
sprite('sauce_bowl', 170, 170, shape(E(85, 85, 76), '#a9cbb0', { sh: '#7fa98a', hi: '#dff0df' }) + shape(E(85, 87, 56), '#5b2f22', { sw: 5, sh: '#44211a', in: glint(66, 66, 18, 8, -30, 0.35) }));

/* ───────────────────────── bottles & tools ───────────────────────── */
sprite('oil', 160, 430,
  shape('M56 34H104V120Q146 140 146 196V396Q146 420 120 420H40Q14 420 14 396V196Q14 140 56 120z', '#e9f3e6', { sh: '#c4dcca', in: fill('M26 220Q80 200 134 220V400Q132 410 118 410H42Q28 410 26 400z', '#f6c13f') + fill('M26 220Q80 200 134 220L134 250Q80 234 26 252z', '#ffdf7d') + fill('M108 226L134 220V400Q132 410 118 410H104z', '#de9c25', 0.7) + line('M34 190Q36 160 58 146', '#fff', 9, 0.9) }) +
  shape(R(40, 280, 80, 74, 14), '#fff6e0', { sh: '#ecd6ae', sw: 5 }) + text(80, 330, 'OIL', 38, '#c0702b') +
  shape(R(48, 10, 64, 42, 14), '#cf8a4a', { sh: '#a9683a', hi: '#eab06b' }));
const shaker = (n, body, sh, dust) => sprite(n, 130, 230,
  shape('M22 86H108L118 200Q118 222 96 222H34Q12 222 12 200z', '#e9f3e6', { sh: '#c4dcca', in: fill('M10 124Q64 108 120 124V230H10z', body) + fill('M84 120L120 124V230H92z', sh, 0.7) + line('M28 104L24 180', '#fff', 7, 0.8) }) +
  shape('M18 78Q18 10 65 10Q112 10 112 78Q112 92 98 92H32Q18 92 18 78z', '#8ab596', { sh: '#689377', hi: '#bfe0c6' }) + [[46, 40], [65, 34], [84, 40], [54, 58], [76, 58]].map(([x, y]) => fill(E(x, y, 5), dust)).join(''));
shaker('pepper', '#5b4038', '#3d2823', INK);
sprite('salt', 190, 230, shape('M14 60V192Q14 220 95 220Q176 220 176 192V60z', '#a7d3e3', { sh: '#7db2c8', hi: '#d8eff6', hiOff: [9, 0] }) + shape(E(95, 58, 82, 44), '#c9e6ef', { sh: '#9ccbdc' }) + shape(E(95, 62, 62, 29), '#fff', { sh: '#dfe9f2', sw: 5, off: [-4, -8] }) + text(95, 172, 'SALT', 44, '#3f7c96'));
sprite('spoon', 320, 100, shape('M112 42L296 38Q312 48 296 60L112 58z', STEEL_L, { sh: STEEL }) + shape(E(66, 50, 56, 38), '#e3e3ef', { sh: STEEL_L, in: fill(E(70, 56, 42, 26), STEEL_L) }) + glint(48, 36, 18, 6, -15));
sprite('spoon_salt', 320, 100, use('spoon', 160, 50, 320) + shape(S([[24, 52], [44, 26], [72, 18], [96, 34], [106, 54], [66, 66]]), '#fff', { sh: '#dfe9f2', sw: 5 }));
sprite('spatula', 170, 460,
  shape(S([[70, 200], [100, 200], [98, 300], [106, 420], [92, 450], [78, 450], [64, 420], [72, 300]]), '#c86c3c', { sh: '#9d4c2a', hi: '#e8975f', hiOff: [7, 3] }) +
  shape('M66 176H104V262H66z', STEEL_L, { sh: STEEL }) +
  shape('M22 34Q22 12 44 12H126Q148 12 148 34V140Q146 164 108 186H62Q24 164 22 140z', '#e3e3ef', { sh: STEEL_L, hi: '#fff' }) + [48, 72, 98, 122].map((x) => shape(R(x - 6, 40, 12, 92, 6), '#8d7a80', { sw: 4 })).join(''));
sprite('tongs', 430, 130,
  shape(S([[14, 40], [50, 18], [120, 26], [400, 44], [412, 66], [396, 74], [120, 58], [50, 70], [18, 62]]), STEEL_L, { sh: STEEL }) +
  shape(S([[14, 90], [50, 66], [120, 74], [400, 58], [414, 70], [398, 86], [120, 104], [50, 118], [18, 112]]), '#e3e3ef', { sh: STEEL_L }) + shape(E(398, 65, 20, 20), '#ef7d72', { sh: '#d15f58' }) + line('M150 88L340 76', '#fff', 6, 0.9));
sprite('ladle', 190, 520, shape(S([[82, 170], [108, 170], [106, 360], [114, 490], [96, 510], [78, 490], [84, 360]]), '#c86c3c', { sh: '#9d4c2a', hi: '#e8975f', hiOff: [6, 3] }) + shape(E(95, 96, 84, 82), '#e3e3ef', { sh: STEEL_L, hi: '#fff' }) + shape(E(95, 98, 62, 60), STEEL, { sw: 5, in: fill(E(98, 110, 58, 54), STEEL_L) }));
sprite('whisk', 180, 500, shape(R(72, 280, 38, 206, 19), '#c86c3c', { sh: '#9d4c2a', hi: '#e8975f', hiOff: [8, 3] }) + shape(R(68, 256, 46, 40, 10), STEEL_L, { sh: STEEL }) +
  ['M91 260C-20 190 10 14 91 14C172 14 202 190 91 260', 'M91 260C34 190 50 14 91 14C132 14 148 190 91 260', 'M91 260V14'].map((d) => line(d, INK, 15) + line(d, '#dadae8', 7)).join(''));
sprite('masher', 200, 460, shape(R(80, 180, 40, 266, 20), '#c86c3c', { sh: '#9d4c2a', hi: '#e8975f', hiOff: [8, 3] }) + shape(R(20, 40, 160, 150, 40), WOOD, { sh: WOOD_D, hi: WOOD_L }));
sprite('fork', 100, 390, shape('M20 14V96Q20 130 42 136L38 360Q50 380 62 360L58 136Q80 130 80 96V14Q74 8 68 14V84H62V14Q56 8 50 14V84H44V14' + 'Q38 8 32 14V84H30V14Q25 8 20 14z', '#e3e3ef', { sh: STEEL_L, hi: '#fff', hiOff: [6, 2] }));
sprite('table_knife', 90, 410, shape('M34 14C62 40 66 150 58 210H56L60 380Q46 398 32 380L36 210H30C22 150 22 60 34 14z', '#e3e3ef', { sh: STEEL_L, hi: '#fff', hiOff: [6, 2] }) + line('M34 212H58', INK, 5));
sprite('table_spoon', 110, 390, shape('M46 150H64L70 360Q55 382 40 360z', '#e3e3ef', { sh: STEEL_L }) + shape(E(55, 84, 42, 72), '#e3e3ef', { sh: STEEL_L, hi: '#fff', in: fill(E(58, 90, 30, 54), STEEL_L) }));
sprite('chopsticks', 110, 430, shape('M24 16H42L52 410Q44 422 36 410z', '#ef7d72', { sh: '#c95a55' }) + shape('M66 16H84L76 410Q68 422 60 410z', '#ef7d72', { sh: '#c95a55' }) + line('M26 60H43M66 60H83M27 78H44M66 78H82', '#ffe1a8', 7));
sprite('glass_juice', 200, 350, g('translate(0 28)', shape('M20 20H170L150 296Q148 310 132 310H58Q42 310 40 296z', '#e9f3f6', { sh: '#c6dde6', in: fill('M28 100Q95 84 164 100L150 310H40z', '#ffb74d') + fill('M28 100Q95 84 164 100L162 122Q95 106 30 122z', '#ffd68a') + fill('M128 96L164 100L150 310H118z', '#ec9434', 0.6) + line('M42 50L56 250', '#fff', 10, 0.7) }) + g('translate(128 26) rotate(12)', shape(E(0, 0, 46), '#ffb74d', { sh: '#ec9434' }) + fill(E(0, 0, 36), '#ffe1a8') + line('M0 -32V32M-32 0H32M-22 -22L22 22M22 -22L-22 22', '#ffb74d', 5))));
sprite('glass_empty', 240, 330, shape('M20 20H220L194 300Q192 318 172 318H68Q48 318 46 300z', '#eef7f8', { sh: '#cfe3ea', in: line('M52 54L72 260', '#fff', 14, 0.9) + fill('M46 280H194L190 318H50z', '#bcd6df', 0.7) }) + line('M24 24H216', '#fff', 7));
sprite('straw', 60, 340, shape('M16 330V60L48 14L58 22L36 68V330z', '#fff3e6', { sh: '#ead3b7', in: [0, 1, 2, 3, 4, 5].map((i) => fill(`M0 ${60 + i * 50}L60 ${30 + i * 50}V${54 + i * 50}L0 ${84 + i * 50}z`, '#ef7d72')).join('') }));

/* ───────────────────────── toaster / carton / sack ───────────────────────── */
sprite('toaster', 440, 610,
  shape(R(14, 170, 412, 430, 80), '#5f7f72', { sh: '#48635a' }) + shape(R(24, 12, 392, 540, 88), '#a9d9b4', { sh: '#83bb92', hi: '#d8f3dc' }) +
  [90, 212].map((y) => shape(R(58, y, 324, 78, 24), '#83bb92', { sw: 0 }) + shape(R(66, y + 6, 308, 64, 18), '#3f5a50', { sw: 5, in: fill(R(66, y + 30, 308, 60, 10), '#56776b') })).join('') +
  shape('M30 470Q40 356 120 356H320Q400 356 410 470V500Q410 552 340 552H100Q30 552 30 500z', '#8fc79d', { sw: 0 }) + line('M30 470Q40 356 120 356H320Q400 356 410 470', '#6ea680', 6) +
  shape(R(208, 412, 24, 118, 10), '#3f5a50', { sw: 5 }) + shape(E(110, 512, 22), '#d8f3dc', { sh: '#83bb92', sw: 5 }) + fill(E(330, 512, 12), '#ef7d72') + fill(E(366, 512, 12), '#f6d98a'));
/** Front wall of each slot, drawn over the bread. */
sprite('toaster_lip', 330, 60, fill('M4 6H326V52H4z', '#a9d9b4') + line('M4 6H326', '#5f8f6f', 7));
sprite('lever', 140, 80, shape(R(8, 14, 124, 58, 24), '#6d9c80', { sw: 6 }) + shape(R(8, 8, 124, 46, 22), '#b5dcc0', { sh: '#93c4a4', hi: '#e2f5e4', sw: 6 }));
sprite('carton', 340, 200, shape(R(10, 40, 320, 150, 60), '#cbb68c', { sh: '#ae976d' }) + shape(R(10, 14, 320, 140, 64), '#efe0b8', { sh: '#dbc794', hi: '#fff6dc' }) + [96, 244].map((x) => shape(E(x, 84, 60, 52), '#cbb68c', { sw: 5, in: fill(E(x, 98, 54, 44), '#dbc794') })).join(''));
const SACK = '#e3b77f', SACK_D = '#c08c55', SACK_L = '#f6d9a8';
sprite('sack_back', 480, 480, shape(S([[40, 80], [120, 28], [240, 14], [370, 28], [444, 78], [400, 150], [240, 170], [84, 150]]), '#8a5a3c', { in: fill(S([[70, 90], [240, 50], [420, 92], [400, 200], [80, 200]]), '#6e432e') }));
sprite('sack_front', 480, 480,
  shape('M52 130Q30 260 40 340Q40 400 14 446Q100 478 240 470Q380 478 466 446Q440 400 442 340Q450 260 428 130z', SACK, { sh: SACK_D, off: [-20, -10], hi: SACK_L, hiOff: [14, 0], in: line('M92 240Q100 320 84 420M388 230Q376 330 400 430', SACK_D, 6, 0.6) }) +
  shape('M28 72Q20 80 32 150Q130 208 240 206Q350 208 448 150Q460 90 452 72Q440 96 400 116Q330 142 240 142Q150 142 80 116Q40 96 28 72z', SACK_L, { sh: SACK_D, off: [-6, -14] }));

/* ───────────────────────── packets & jars ───────────────────────── */
sprite('milk', 180, 330, shape('M58 30H122V90Q164 110 164 160V296Q164 320 140 320H40Q16 320 16 296V160Q16 110 58 90z', '#eef7f8', { sh: '#cfe3ea', in: fill('M20 170Q90 154 160 170V320H20z', '#fffdf6') + line('M34 160Q36 128 60 112', '#fff', 9) }) + shape(R(46, 190, 88, 74, 14), '#a7d3e3', { sh: '#7db2c8', sw: 5 }) + text(90, 238, 'MILK', 32, '#fff') + shape(R(50, 10, 80, 38, 12), '#7db2c8', { sh: '#5a93ab', hi: '#a7d3e3' }));
sprite('honey', 200, 260, shape('M24 70H176Q192 90 188 130V210Q186 250 150 250H50Q14 250 12 210V130Q8 90 24 70z', '#f6b73f', { sh: '#d98f24', hi: '#ffe08a', in: line('M34 110V190', '#fff', 9, 0.6) }) + shape(R(22, 18, 156, 58, 18), '#f3cbd0', { sh: '#d79aa5', hi: '#fff' }) + shape(R(44, 124, 112, 76, 16), '#fff6e0', { sh: '#ecd6ae', sw: 5 }) + text(100, 174, 'HONEY', 32, '#c0702b'));
sprite('flour', 230, 290, shape('M24 60L44 40H186L206 60L214 270Q214 282 200 282H30Q16 282 16 270z', '#fdf3e2', { sh: '#ead3b7' }) + shape('M20 58Q115 86 210 58L200 26Q115 10 30 26z', '#fff', { sh: '#ead3b7', in: fill(E(115, 44, 78, 18), '#fffdf6') }) + shape(R(52, 128, 126, 88, 20), '#f2b8b5', { sh: '#d98f8d', sw: 5 }) + text(115, 184, 'FLOUR', 36, '#fff'));
sprite('jug_water', 266, 320, line('M196 100Q250 100 240 170Q232 220 186 220', INK, 34) + line('M196 100Q250 100 240 170Q232 220 186 220', '#cfe3ea', 20) + shape('M20 30Q60 14 100 30H186L198 270Q198 310 160 310H60Q24 310 26 270z', '#eef7f8', { sh: '#cfe3ea', in: fill('M24 110Q110 90 196 110V310H20z', '#8fd3ee') + fill('M24 110Q110 90 196 110V134Q110 114 24 134z', '#c6ecf8') + line('M48 80L54 240', '#fff', 10, 0.8) }));
sprite('jug_batter', 266, 320, line('M196 100Q250 100 240 170Q232 220 186 220', INK, 34) + line('M196 100Q250 100 240 170Q232 220 186 220', '#f4b3ae', 20) + shape('M20 30Q60 14 100 30H186L198 270Q198 310 160 310H60Q24 310 26 270z', '#f4b3ae', { sh: '#d98f8d', hi: '#ffe0da' }) + shape('M34 36Q70 26 104 38H178Q150 66 100 64Q50 62 34 36z', '#fbe6ae', { sh: '#efd083', sw: 5 }));
sprite('sauce', 150, 340, shape('M60 90L68 14H82L90 90z', '#fff3e6', { sh: '#ead3b7' }) + shape('M30 88H120Q138 120 138 160V300Q138 330 110 330H40Q12 330 12 300V160Q12 120 30 88z', '#ef7d72', { sh: '#c95a55', hi: '#ffb4a6' }) + shape(E(75, 220, 42), '#fff6e0', { sh: '#ecd6ae', sw: 5 }) + shape(P(75, 222, (t) => 24 + 2 * Math.cos(3 * t)), '#ef7d72', { sw: 4 }) + line('M75 196V184', '#6f9b55', 7));
sprite('dressing', 150, 340, shape('M60 90L68 14H82L90 90z', '#fff3e6', { sh: '#ead3b7' }) + shape('M30 88H120Q138 120 138 160V300Q138 330 110 330H40Q12 330 12 300V160Q12 120 30 88z', '#fbe6ae', { sh: '#e5c477', hi: '#fff6dc' }) + shape(E(75, 220, 42), '#fff6e0', { sh: '#ecd6ae', sw: 5 }) + shape(S([[50, 226], [74, 196], [100, 220], [76, 246]]), '#9fcf73', { sh: '#7cb054', sw: 4 }));

/* ───────────────────────── blender, mat, bento, trays ───────────────────────── */
sprite('blender_base', 470, 760,
  shape('M70 560H370L400 720Q400 748 370 748H70Q40 748 40 720z', '#f4b3ae', { sh: '#d98f8d', hi: '#ffe0da' }) + shape(R(96, 548, 248, 34, 14), '#d98f8d', { sh: '#b96c6b', sw: 6 }));
sprite('blender_jar', 470, 760,
  line('M378 130Q452 130 440 270Q428 400 352 410', INK, 40) + line('M378 130Q452 130 440 270Q428 400 352 410', '#cfe3ea', 26) +
  shape('M60 60H380L344 540Q342 566 316 566H124Q98 566 96 540z', '#eef7f8', { sh: '#cfe3ea', in: fill('M104 500H336L332 566H108z', '#bcd6df') + line('M92 100L122 480', '#fff', 16, 0.85) + line('M318 200H350M312 280H342M306 360H336M300 440H330', '#9dbcc7', 7) }) +
  shape(S([[160, 520], [220, 494], [280, 520], [220, 534]]), STEEL_L, { sh: STEEL, sw: 5 }));
sprite('blender_front', 470, 760, line('M92 100L122 480', '#fff', 16, 0.55) + line('M318 200H350M312 280H342M306 360H336M300 440H330', '#fff', 7, 0.7));
sprite('blender_lid', 360, 120, shape(R(130, 8, 100, 60, 22), '#d98f8d', { sh: '#b96c6b' }) + shape(R(10, 44, 340, 66, 28), '#f4b3ae', { sh: '#d98f8d', hi: '#ffe0da' }));
for (const [n, c, s2] of [['btn_blend', '#f6d98a', '#e0b257'], ['btn_blend_on', '#9be0a0', '#6cbf78']])
  sprite(n, 130, 130, shape(E(65, 72, 54), '#a86a63', {}) + shape(E(65, 62, 54), c, { sh: s2, hi: '#fff' }) + line('M44 72C44 44 86 44 84 66C82 84 58 82 62 68', INK, 7));
sprite('mat', 800, 700, (() => {
  let s = shape(R(10, 10, 780, 680, 22), '#dcc07e', { sh: '#b8975a' });
  for (let i = 0; i < 27; i++) s += fill(R(16, 18 + i * 25, 768, 19, 8), i % 2 ? '#edd79c' : '#e6cb8a');
  return s + [140, 400, 660].map((x) => line(`M${x} 16V684`, '#c95a55', 7, 0.75)).join('') + line(R(10, 10, 780, 680, 22), INK, 8);
})());
sprite('mat_rolled', 800, 170, (() => {
  let s = shape(R(10, 10, 780, 150, 60), '#dcc07e', { sh: '#b8975a' });
  for (let i = 0; i < 5; i++) s += fill(R(18, 22 + i * 25, 764, 19, 8), i % 2 ? '#edd79c' : '#e6cb8a');
  return s + [140, 400, 660].map((x) => line(`M${x} 14V156`, '#c95a55', 7, 0.75)).join('') + line(R(10, 10, 780, 150, 60), INK, 8);
})());
sprite('bento', 860, 620,
  shape(R(10, 16, 840, 594, 70), '#8d4a3c', { sh: '#6e372d' }) + shape(R(10, 10, 840, 570, 70), '#cf6f5a', { sh: '#b05746', hi: '#f0a08a' }) +
  shape(R(46, 44, 440, 500, 40), '#5b2f2a', { sw: 6, in: fill(R(46, 66, 460, 500, 34), '#73403a') }) +
  shape(R(514, 44, 300, 236, 40), '#5b2f2a', { sw: 6, in: fill(R(514, 66, 320, 236, 34), '#73403a') }) + shape(R(514, 308, 300, 236, 40), '#5b2f2a', { sw: 6, in: fill(R(514, 330, 320, 236, 34), '#73403a') }));
sprite('serve_tray', 760, 420, shape('M70 14H690Q716 14 724 40L750 350Q752 406 700 406H60Q8 406 10 350L36 40Q44 14 70 14z', '#a9683a', {}) + shape('M70 10H690Q716 10 724 36L748 336Q750 386 700 386H60Q10 386 12 336L36 36Q44 10 70 10z', '#dc9c58', { sh: '#c07f42', hi: '#f3c98d' }) + shape('M86 38H674Q690 38 694 54L716 330Q716 356 690 356H70Q44 356 44 330L66 54Q70 38 86 38z', '#cf8a4a', { sw: 5, ink: '#a9683a', in: grain(60, 50, 640, 300, 8, '#a9683a', 8) }));
sprite('napkin', 210, 210, shape('M18 40L180 14L196 176L36 196z', '#f7c9c6', { sh: '#e59f9d', hi: '#fff', in: line('M10 90L200 62M16 140L200 112M70 20L86 200M130 10L146 200', '#fff', 10, 0.55) }));
sprite('straw_basket', 420, 320, shape('M30 110H390L352 290Q348 310 326 310H94Q72 310 68 290z', '#dc9c58', { sh: '#b9763c', in: (() => { let s = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 11; c++) s += fill(R(20 + c * 38 + (r % 2) * 19, 118 + r * 32, 32, 25, 9), (r + c) % 2 ? '#eab06b' : '#f3c98d'); return s; })() }) + shape(R(14, 84, 392, 48, 24), '#eab06b', { sh: '#cf8a4a', hi: '#f7cf93' }));
sprite('ice_tray', 260, 170, shape(R(8, 12, 244, 150, 30), '#a7d3e3', { sh: '#7db2c8', hi: '#d8eff6' }) + shape(R(26, 28, 208, 104, 18), '#7db2c8', { sw: 4 }));
sprite('ice', 110, 110, shape(R(12, 12, 86, 86, 22), '#d6f1fa', { sh: '#a9dcee', hi: '#fff', sw: 6, in: line('M34 60Q36 36 58 32', '#fff', 8) }));

/* ───────────────────────── fx overlays ───────────────────────── */
{
  const dots = (seed, cols, n, rad) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()); s += fill(E(150 + Math.cos(a) * q * 140, 150 + Math.sin(a) * q * 140, rad * (0.6 + r()), rad * (0.5 + r() * 0.7)), cols[i % cols.length], 0.95); } return s; };
  sprite('fx_pepper', 300, 300, dots(5, ['#3d2823', '#5b4038', '#2f1c18'], 130, 3.4), { texture: 0 });
  sprite('fx_salt', 300, 300, dots(11, ['#fff', '#f3f7ff'], 170, 2.9), { texture: 0 });
  sprite('fx_herbs', 300, 300, (() => { const r = rng(3); let s = ''; for (let i = 0; i < 34; i++) s += g(`translate(${150 + (r() - 0.5) * 240} ${150 + (r() - 0.5) * 240}) rotate(${r() * 360})`, fill(E(0, 0, 10, 4.5), i % 2 ? '#5d9a4a' : '#8cc26a')); return s; })(), { texture: 0.4 });
}
sprite('fx_oil', 360, 360, (() => { const [d, u] = grad([[0, '#ffe08a', 0.5], [0.8, '#e8b13f', 0.55], [1, '#d3952b', 0.7]], { radial: true });
  return d + fill(P(180, 180, (t) => 160 + 9 * Math.sin(3 * t) + 6 * Math.cos(5 * t)), u) + [[110, 110, 34, 14], [250, 90, 22, 9], [260, 250, 30, 12], [90, 240, 16, 7]].map(([x, y, a, b]) => glint(x, y, a, b, -35, 0.45)).join('') + line('M60 150A130 130 0 0 1 130 68', '#fff3c4', 7, 0.6); })());
sprite('fx_butter_melt', 300, 240, shape(P(150, 120, (t) => 100 + 18 * Math.sin(3 * t + 1) + 10 * Math.cos(5 * t), 40, 0.8), '#ffe28a', { sh: '#f5c95a', hi: '#fff6c9', sw: 0 }) + glint(110, 80, 30, 10, -25, 0.7), { texture: 0.5 });
sprite('steam', 160, 260, `<g opacity=".72">${fill('M70 250C20 210 40 180 74 160C110 138 100 110 66 96C24 76 40 26 96 10C76 40 82 58 106 74C150 104 140 146 108 168C78 190 80 216 96 236C92 250 80 256 70 250z', '#fff')}</g>`, { texture: 0 });
sprite('splash', 240, 130, line(E(120, 70, 96, 40), '#fff', 9, 0.8) + line(E(120, 70, 62, 24), '#d6f4ff', 8, 0.9) + [[40, 30], [78, 14], [120, 8], [164, 14], [204, 32]].map(([x, y], i) => fill(E(x, y + 8, i % 2 ? 9 : 7, i % 2 ? 12 : 9), '#e6f9ff')).join(''), { texture: 0 });

/* ───────────────────────── ui icons ───────────────────────── */
const face = (cx, cy, r) => shape(E(cx, cy, r), '#f6c04d', { sh: '#d9962f', hi: '#ffe9a6' });
sprite('ui_pause', 120, 120, face(60, 60, 52) + [38, 66].map((x) => shape(R(x, 34, 17, 52, 8), '#fff6e0', { sh: '#ecd6ae', sw: 5 })).join(''));
sprite('ui_clock', 120, 120, face(60, 60, 52) + shape(E(60, 60, 36), '#fff6e0', { sw: 5 }) + line('M60 38V60L74 70', INK, 8) + fill(E(60, 60, 6), INK));
sprite('ui_bulb', 130, 140, shape(P(65, 56, (t) => 46 - 6 * Math.max(0, Math.sin(t))), '#ffd34f', { sh: '#f0a52c', hi: '#fff3b8' }) + shape(R(44, 92, 42, 36, 10), '#b9b7cc', { sh: '#8f8da6', in: line('M40 104H90M40 116H90', '#6c6a86', 5) }) + line('M52 90L48 62L58 70L65 58L72 70L82 62L78 90', '#d98f24', 5));
sprite('ui_freeze', 130, 140, shape(P(65, 70, (t, i) => (i % 2 ? 56 : 50), 16), '#bfe9f7', { sh: '#86c9e4', hi: '#fff' }) + shape(E(65, 70, 36), '#fff', { sh: '#e4f4fa', sw: 5 }) + line('M65 48V70L78 80', '#4b7fa0', 8) + glint(44, 40, 14, 5, -40));
sprite('ui_heart', 130, 120, shape('M65 110C20 78 8 54 14 34C22 8 54 8 65 32C76 8 108 8 116 34C122 54 110 78 65 110z', '#ef5f5c', { sh: '#c83f46', hi: '#ffaca2' }) + glint(38, 36, 12, 7, -35));
sprite('ui_coin', 120, 120, face(60, 60, 52) + shape(E(60, 60, 38), '#ffd772', { sh: '#eab043', sw: 4, ink: '#c0702b' }) + fill(E(60, 66, 17, 14), '#c0702b') + [[40, 50], [52, 40], [68, 40], [80, 50]].map(([x, y]) => fill(E(x, y, 7, 8), '#c0702b')).join(''));
const starD = (cx, cy, R1, r2) => S(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r2 : R1; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), true, 11);
sprite('ui_star', 150, 146, shape(starD(75, 78, 66, 38), '#ffd34f', { sh: '#f0a52c', hi: '#fff3b8' }) + glint(56, 56, 12, 6, -35));
sprite('ui_star_off', 150, 146, shape(starD(75, 78, 66, 38), '#d8c6b3', { sh: '#bda893', hi: '#efe3d5' }));
sprite('ui_lock', 130, 150, line('M38 70V46C38 8 92 8 92 46V70', INK, 28) + line('M38 70V46C38 8 92 8 92 46V70', '#cfc7d6', 14) + shape(R(16, 62, 98, 78, 24), '#fff6e0', { sh: '#ecd6ae', hi: '#fff' }) + fill(E(65, 94, 11), INK) + line('M65 96V116', INK, 9));
sprite('ui_cart', 150, 140, line('M10 24H32L48 92H122', INK, 18) + line('M10 24H32L48 92H122', '#7db2c8', 8) + shape('M36 38H138L122 88H48z', '#a7d3e3', { sh: '#7db2c8', hi: '#d8eff6' }) + line('M66 44L70 82M92 44V82M116 44L110 82', '#fff', 6) + [62, 110].map((x) => shape(E(x, 116, 13), '#f6c04d', { sh: '#d9962f' })).join(''));
sprite('ui_gear', 140, 140, shape(P(70, 70, (t) => 50 + 10 * Math.tanh(3 * Math.sin(8 * t)), 96), '#fff6e0', { sh: '#ecd6ae', hi: '#fff' }) + shape(E(70, 70, 20), '#c98a62', { sw: 6 }));
sprite('ui_calendar', 140, 140, shape(R(14, 22, 112, 108, 20), '#fff6e0', { sh: '#ecd6ae', in: fill(R(10, 18, 120, 36, 0), '#ef7d72') }) + [42, 98].map((x) => shape(R(x - 7, 10, 14, 30, 7), '#cfc7d6', { sw: 5 })).join('') + [[40, 74], [70, 74], [100, 74], [40, 104], [70, 104]].map(([x, y], i) => fill(R(x - 10, y - 9, 20, 18, 5), i ? '#eab06b' : '#8cc26a')).join(''));
sprite('ui_home', 140, 140, shape('M70 14L130 66Q126 78 114 74V120Q114 130 104 130H36Q26 130 26 120V74Q14 78 10 66z', '#fff6e0', { sh: '#ecd6ae' }) + shape(R(56, 82, 28, 48, 12), '#c98a62', { sw: 6 }));
sprite('ui_replay', 140, 140, line('M108 48A46 46 0 1 0 114 84', INK, 32) + line('M108 48A46 46 0 1 0 114 84', '#fff6e0', 18) + shape('M122 14V66H70z', '#fff6e0', { sh: '#ecd6ae' }));
sprite('ui_book', 150, 130, shape('M75 26Q46 6 12 18V108Q46 98 75 116Q104 98 138 108V18Q104 6 75 26z', '#ef7d72', { sh: '#c95a55' }) + shape('M75 26Q50 10 24 18V98Q52 92 75 108Q98 92 126 98V18Q100 10 75 26z', '#fff6e0', { sh: '#ecd6ae', sw: 5 }) + line('M75 28V106', INK, 5) + line('M38 40L60 44M38 58L60 62M90 44L112 40M90 62L112 58', '#cf8a4a', 5));
sprite('ui_close', 110, 110, line('M26 26L84 84M84 26L26 84', INK, 40) + line('M26 26L84 84M84 26L26 84', '#ef5f5c', 26) + line('M26 24L50 48', '#ffaca2', 7));
sprite('ui_hand', 230, 230, shape('M30 26C44 8 64 16 74 32L104 78C118 62 138 66 144 80C160 70 178 80 180 96C200 92 212 108 208 128C204 160 200 170 188 190L196 214L130 222L118 204C92 200 74 186 62 166C44 148 50 128 70 130L88 138L38 58C30 46 24 36 30 26z', '#fff', { sh: '#cfe0f3', off: [-10, -12] }) + line('M144 82L150 112M180 98L178 122', '#8fb0d6', 6));

/* ───────── confetti salad and dinner table ───────── */
sprite('jug_juice', 266, 320, line('M196 100Q250 100 240 170Q232 220 186 220', INK, 34) + line('M196 100Q250 100 240 170Q232 220 186 220', '#cfe3ea', 20) + shape('M20 30Q60 14 100 30H186L198 270Q198 310 160 310H60Q24 310 26 270z', '#eef7f8', { sh: '#cfe3ea', in: fill('M24 110Q110 90 196 110V310H20z', '#ffb74d') + fill('M24 110Q110 90 196 110V134Q110 114 24 134z', '#ffd68a') + line('M48 80L54 240', '#fff', 10, 0.8) }));
const canBody = shape('M20 56V250Q20 290 110 290Q200 290 200 250V56z', '#dfe5ee', { sh: '#a9b4c6', in: fill('M10 92H210V244Q110 268 10 244z', '#6fae52') + fill('M150 92H210V244Q180 256 150 258z', '#4a8a3c', 0.6) + fill('M10 92H210V106H10zM10 232Q110 256 210 232V244Q110 268 10 244z', '#ffd95c') }) + shape(E(110, 172, 58, 40), '#fff6e0', { sh: '#ecd6ae', sw: 5 }) + text(110, 186, 'CORN', 34, '#db8a1d');
const canTop = (inner) => shape(E(110, 56, 92, 40), '#eef2f7', { sh: '#c3ccda' }) + inner;
sprite('corn_can', 220, 300, canBody + canTop(shape(E(110, 56, 70, 28), '#dfe5ee', { sh: '#b8c2d2', sw: 5 }) + shape(E(110, 50, 30, 15), '#eef2f7', { sh: '#a9b4c6', sw: 5 }) + fill(E(110, 52, 15, 6), '#8793a8')));
sprite('corn_can_open', 220, 300, canBody + canTop(shape(E(110, 58, 72, 29), '#ffd95c', { sh: '#eab032', sw: 5, in: Array.from({ length: 22 }, (_, i) => line(E(50 + (i * 37) % 124, 38 + (i * 23) % 42, 9, 8), '#db8a1d', 3.5, 0.8)).join('') })));
sprite('corn_can_empty', 220, 300, canBody + canTop(shape(E(110, 58, 72, 29), '#6d7890', { sh: '#4f5a72', sw: 5, off: [0, 10] })));
sprite('wood_spoon', 130, 420, shape('M54 170H78L84 392Q66 412 48 392z', '#d9935a', { sh: '#b36c38', hi: '#f0bd87', hiOff: [6, 0] }) + shape(E(66, 96, 54, 84), '#d9935a', { sh: '#b36c38', hi: '#f0bd87' }) + shape(E(66, 100, 34, 60), '#c57e45', { sh: '#a4602f', sw: 4, off: [6, 8] }));
sprite('mayo', 150, 370, shape('M58 100L70 14H80L92 100z', '#fff', { sh: '#dcd5ca' }) + shape(R(38, 92, 74, 34, 10), '#ef7d72', { sh: '#c95b56', hi: '#ffb0a4' }) + shape(R(18, 122, 114, 236, 30), '#fffaf0', { sh: '#e6dccb', hi: '#fff' }) + shape(E(75, 242, 40, 46), '#ef7d72', { sh: '#c95b56', sw: 5 }) + shape('M75 268C40 244 52 216 66 220Q74 222 75 230Q76 222 84 220C98 216 110 244 75 268z', '#fff6e0', { sw: 4 }));
sprite('napkin_big', 820, 820, g('translate(410 410) rotate(45)', shape(R(-272, -272, 544, 544, 14), '#ef7d72', { sh: '#d2625b', in: Array.from({ length: 6 }, (_, i) => fill(`M${-272 + i * 100} -272H${-222 + i * 100}V272H${-272 + i * 100}z`, '#ffb0a4', 0.35) + fill(`M-272 ${-272 + i * 100}V${-222 + i * 100}H272V${-272 + i * 100}z`, '#ffb0a4', 0.35)).join('') }) + line(R(-250, -250, 500, 500, 10), '#fff0d8', 11)));
sprite('juice_empty', 200, 350, g('translate(0 28)', shape('M20 20H170L150 296Q148 310 132 310H58Q42 310 40 296z', '#e9f3f6', { sh: '#c6dde6', in: fill('M128 40L168 40L150 310H118z', '#c6dde6', 0.6) + line('M42 50L56 250', '#fff', 10, 0.9) })));
