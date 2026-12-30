import { sprite, shape, fill, line, g, glint, E, R, S, P, INK, use, rng } from '../lib.mjs';

const row = (n, x0, x1, draw) => Array.from({ length: n }, (_, i) => draw(x0 + ((x1 - x0) * i) / (n - 1), i)).join('');
const TAU = Math.PI * 2;

/* ───────── single slices (also used when assembling dishes) ───────── */
const cukeSlice = (cx, cy, rx, ry, face = true) =>
  shape(E(cx, cy, rx, ry), '#4f8a3f', { sh: '#3a6e33', sw: 6 }) + fill(E(cx, cy, rx * 0.84, ry * 0.87), '#dcefb4') + fill(E(cx, cy, rx * 0.6, ry * 0.62), '#edf7d0') +
  (face ? Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return `<ellipse cx="${cx + Math.cos(a) * rx * 0.36}" cy="${cy + Math.sin(a) * ry * 0.36}" rx="${rx * 0.13}" ry="${rx * 0.06}" fill="#b9d684" transform="rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * rx * 0.36} ${cy + Math.sin(a) * ry * 0.36})"/>`; }).join('') : '');
const tomSlice = (cx, cy, rx, ry, face = true) =>
  shape(E(cx, cy, rx, ry), '#e8503f', { sh: '#c4382f', hi: '#ff9a83', hiOff: [5, 6], sw: 6 }) + fill(E(cx, cy, rx * 0.82, ry * 0.84), '#f58268') +
  (face ? Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + 0.3; const x = cx + Math.cos(a) * rx * 0.48, y = cy + Math.sin(a) * ry * 0.48; return `<g transform="rotate(${(a * 180) / Math.PI} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${rx * 0.25}" ry="${ry * 0.19}" fill="#d63f33"/><ellipse cx="${x - 4}" cy="${y - 4}" rx="5" ry="3" fill="#ffe1a8"/><ellipse cx="${x + 5}" cy="${y + 4}" rx="5" ry="3" fill="#ffe1a8"/></g>`; }).join('') : '');
const carrotSlice = (cx, cy, rx, ry, face = true) =>
  shape(E(cx, cy, rx, ry), '#f2893a', { sh: '#d26a22', hi: '#ffc08a', hiOff: [5, 6], sw: 6 }) + (face ? fill(P(cx, cy, (t) => rx * (0.5 + 0.1 * Math.cos(6 * t)), 36, ry / rx), '#ffb469') + fill(E(cx, cy, rx * 0.2, ry * 0.2), '#ffd29b') : '');
sprite('cucumber_slice', 130, 130, cukeSlice(65, 65, 56, 56));
sprite('tomato_slice', 170, 170, tomSlice(85, 85, 74, 74));
sprite('carrot_slice', 120, 120, carrotSlice(60, 60, 50, 50));

/* ───────── vegetables: X (whole) and X_cut (same size, sliced) ───────── */
const cuke = S([[30, 92], [70, 46], [170, 34], [270, 44], [326, 84], [300, 132], [200, 148], [90, 142]]);
sprite('cucumber', 370, 180, shape(S([[318, 82], [350, 70], [362, 82], [352, 96], [322, 98]]), '#8cc26a', { sh: '#5d9a4a' }) +
  shape(cuke, '#5a9a47', { sh: '#3f7a38', hi: '#a3d27c', hiOff: [10, 16], in: line('M70 86Q180 66 300 88', '#7cb85d', 7, 0.8) + line('M80 116Q190 108 280 116', '#7cb85d', 6, 0.6) + [[110, 70], [160, 98], [210, 62], [250, 106], [140, 126], [290, 76]].map(([x, y]) => fill(E(x, y, 5), '#c5e6a0')).join('') }));
sprite('cucumber_cut', 370, 180, row(8, 74, 286, (x, i) => cukeSlice(x, 92, 46, 56, i === 7)));
sprite('cucumber_end', 100, 90, shape(S([[16, 44], [48, 14], [84, 40], [76, 74], [28, 76]]), '#5a9a47', { sh: '#3f7a38', hi: '#a3d27c' }) + shape(S([[42, 14], [46, 2], [58, 4], [56, 18]]), '#8cc26a', { sw: 5 }));

const calyx = (cx, cy, r, n = 5) => { let s = ''; for (let i = 0; i < n; i++) { const a = (i / n) * 360 - 90; s += g(`translate(${cx} ${cy}) rotate(${a})`, shape(S([[0, -7], [r * 0.6, -10], [r, 0], [r * 0.6, 9], [0, 7]]), '#6f9b55', { sh: '#4f7a3c', sw: 5 })); } return s + shape(E(cx, cy, 9), '#8cc26a', { sw: 5 }); };
const tomBody = P(120, 128, (t) => 97 - 4 * Math.cos(4 * t), 40, 0.94);
sprite('tomato', 240, 240, shape(tomBody, '#ef5a45', { sh: '#c93d33', hi: '#ff9a83' }) + glint(74, 96, 24, 12, -40, 0.7) + calyx(120, 58, 48));
sprite('tomato_green', 240, 240, shape(tomBody, '#a9cf6f', { sh: '#7fae4e', hi: '#dff0b0' }) + glint(74, 96, 24, 12, -40, 0.7) + calyx(120, 58, 48));
sprite('tomato_cut', 240, 240, row(5, 66, 168, (x, i) => tomSlice(x, 124, 62, 88, i === 4)));
sprite('tomato_end', 100, 100, shape(E(50, 54, 36), '#ef5a45', { sh: '#c93d33' }) + calyx(50, 50, 32));

const leafTuft = (x, y, k = 1) => g(`translate(${x} ${y}) scale(${k})`, [[-38, 10], [0, 0], [38, -10]].map(([a, b]) => shape(S([[0, 0], [30, -26 + a * 0.6], [74, -34 + a], [92, a * 0.9], [70, 18 + a], [28, 10 + a * 0.4]]), b ? '#8cc26a' : '#a3d27c', { sh: '#5d9a4a', sw: 6 })).join(''));
const carrotD = S([[18, 96], [70, 74], [170, 50], [262, 38], [296, 60], [300, 116], [268, 142], [170, 134], [70, 114]]);
sprite('carrot', 400, 190, leafTuft(290, 88) + shape(carrotD, '#f2893a', { sh: '#d26a22', hi: '#ffc08a', in: [[110, 72, 14], [170, 116, 20], [224, 60, 16], [250, 112, 14]].map(([x, y, h]) => line(`M${x} ${y - h}Q${x + 7} ${y} ${x} ${y + h * 0.4}`, '#c65f1c', 5, 0.8)).join('') }));
sprite('carrot_cut', 400, 190, row(8, 60, 262, (x, i) => carrotSlice(x, 92, 24 + i * 2.6, 26 + i * 3.8, i === 7)));
sprite('carrot_end', 144, 100, g('translate(8 0)', leafTuft(34, 50, 0.8)) + shape(E(30, 52, 20, 30), '#f2893a', { sh: '#d26a22', sw: 6 }));

const ruffle = (cx, cy, rx, ry, n, amp, rot = 0) => S(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU; const q = i % 2 ? 1 : 1 - amp; const x = Math.cos(a) * rx * q, y = Math.sin(a) * ry * q; const c = Math.cos(rot), s = Math.sin(rot); return [cx + x * c - y * s, cy + x * s + y * c]; }));
const leaf = (cx, cy, rx, ry, rot, base, sh, hi, n = 11) => shape(ruffle(cx, cy, rx, ry, n, 0.13, rot), base, { sh, hi, sw: 6, in: g(`rotate(${(rot * 180) / Math.PI} ${cx} ${cy})`, line(`M${cx - rx * 0.95} ${cy}Q${cx} ${cy - 8} ${cx + rx * 0.7} ${cy}`, '#eaf6c4', 11, 0.9) + [[-0.4, 0.6], [-0.05, 0.75], [0.3, 0.6]].map(([a, b]) => line(`M${cx + rx * a} ${cy}Q${cx + rx * (a + 0.16)} ${cy - ry * 0.4} ${cx + rx * (a + 0.34)} ${cy - ry * b}M${cx + rx * a} ${cy}Q${cx + rx * (a + 0.16)} ${cy + ry * 0.4} ${cx + rx * (a + 0.34)} ${cy + ry * b}`, '#eaf6c4', 5, 0.6)).join('')) });
const lettuceBody = leaf(214, 96, 128, 66, -0.42, '#86c157', '#5d9a4a', '#c2e58e') + leaf(222, 224, 126, 62, 0.4, '#7ab84f', '#558f43', '#b3dc80') + leaf(196, 160, 158, 80, 0, '#a5d66c', '#76b04c', '#dcf3ab', 13);
sprite('lettuce', 380, 320, lettuceBody + shape(S([[30, 160], [48, 130], [92, 136], [104, 160], [92, 186], [48, 190]]), '#f3f7da', { sh: '#d3e2a4' }));
sprite('lettuce_cut', 380, 320, g('translate(16 0)', leaf(214, 96, 122, 62, -0.42, '#86c157', '#5d9a4a', '#c2e58e')) + g('translate(16 0)', leaf(222, 224, 120, 58, 0.4, '#7ab84f', '#558f43', '#b3dc80')) + g('translate(10 0)', leaf(206, 160, 146, 78, 0, '#a5d66c', '#76b04c', '#dcf3ab', 13)));
sprite('lettuce_end', 100, 100, shape(S([[16, 50], [40, 18], [80, 26], [84, 74], [40, 84]]), '#f3f7da', { sh: '#d3e2a4', in: line('M30 50H76M36 34L72 40M36 66L72 62', '#c5dc92', 5) }));
sprite('lettuce_leaf', 330, 290, g('rotate(-32 165 145)', leaf(165, 145, 150, 104, 0, '#93cb5e', '#69a647', '#cdeb98', 13)));

const mush = (cx, cy, k = 1) => g(`translate(${cx} ${cy}) scale(${k})`, shape(S([[-34, 14], [34, 14], [40, 78], [22, 94], [-22, 94], [-40, 78]]), '#fbf0dc', { sh: '#e2cda9' }) + shape(S([[-92, 14], [-78, -44], [-30, -82], [30, -82], [78, -44], [92, 14], [60, 34], [-60, 34]]), '#cf9465', { sh: '#ab6f45', hi: '#ecc39a' }) + glint(-42, -40, 20, 10, -35, 0.6) + fill(E(30, -44, 10, 7), '#ecc39a', 0.9) + fill(E(52, -12, 7, 5), '#ecc39a', 0.9));
sprite('mushroom', 230, 220, mush(115, 110));
const mushSlice = (cx, cy, k = 1) => g(`translate(${cx} ${cy}) scale(${k})`, shape(S([[-70, 6], [-58, -46], [0, -70], [58, -46], [70, 6], [40, 18], [24, 24], [26, 74], [0, 84], [-26, 74], [-24, 24], [-40, 18]]), '#fbf0dc', { sh: '#e2cda9', sw: 7 }) + line('M-52 4Q0 -14 52 4', '#b98a61', 7, 0.8) + line('M-58 -24Q-40 -56 0 -60Q40 -56 58 -24', '#cf9465', 9));
sprite('mushroom_slice', 160, 180, mushSlice(80, 88));
sprite('mushroom_cut', 230, 220, row(4, 74, 156, (x) => mushSlice(x, 108, 0.94)));

const potD = S([[24, 100], [66, 40], [160, 26], [238, 56], [262, 112], [214, 164], [110, 174], [42, 150]]);
sprite('potato', 290, 200, shape(potD, '#d9a566', { sh: '#b98246', hi: '#f0cd98', in: [[90, 80], [150, 126], [206, 84], [120, 150], [180, 54]].map(([x, y]) => line(`M${x - 9} ${y}Q${x} ${y + 8} ${x + 9} ${y}`, '#8f5f30', 5, 0.8)).join('') }));
const potSlice = (x, cy, rx, ry) => shape(E(x, cy, rx, ry), '#c8924f', { sw: 6 }) + fill(E(x, cy, rx * 0.86, ry * 0.9), '#f8e6a9') + glint(x - rx * 0.3, cy - ry * 0.4, 8, 16, 10, 0.6);
sprite('potato_cut', 290, 200, row(6, 70, 218, (x) => potSlice(x, 100, 46, 68)));

const berry = (cx, cy, k = 1) => g(`translate(${cx} ${cy}) scale(${k})`, shape(S([[0, 92], [-58, 34], [-72, -24], [-40, -60], [0, -52], [40, -60], [72, -24], [58, 34]]), '#ef5a5c', { sh: '#c93b46', hi: '#ff9d97', in: [[-34, -18], [0, -12], [34, -18], [-22, 18], [18, 20], [0, 52], [-46, 8], [46, 8]].map(([x, y]) => fill(E(x, y, 4.5, 7), '#ffe1a8')).join('') }) + g('translate(0 -52)', calyx(0, 0, 44)));
sprite('strawberry', 190, 220, berry(95, 122));
const berrySlice = (cx, cy, k = 1) => g(`translate(${cx} ${cy}) scale(${k})`, shape(S([[0, 84], [-52, 28], [-62, -26], [-30, -54], [0, -46], [30, -54], [62, -26], [52, 28]]), '#ef5a5c', { sh: '#c93b46', sw: 7 }) + fill(S([[0, 60], [-32, 20], [-38, -20], [0, -30], [38, -20], [32, 20]]), '#ff9d97') + fill(S([[0, 40], [-14, 8], [0, -16], [14, 8]]), '#fff0ea'));
sprite('strawberry_slice', 150, 170, berrySlice(75, 74));
sprite('strawberry_cut', 190, 220, row(3, 66, 126, (x) => berrySlice(x, 112, 0.94)));
sprite('strawberry_end', 100, 90, shape(E(50, 52, 30, 20), '#ef5a5c', { sh: '#c93b46' }) + calyx(50, 42, 34));

const banD = S([[20, 66], [48, 50], [110, 104], [200, 116], [290, 74], [330, 34], [350, 46], [330, 116], [262, 176], [160, 190], [72, 150]]);
sprite('banana', 370, 210, shape(banD, '#fbd65a', { sh: '#e5ad31', hi: '#fff0ab', in: line('M44 74Q120 156 220 152Q300 138 336 66', '#d99a24', 5, 0.7) + fill(E(24, 60, 18, 16), '#7a5030') + fill(E(344, 36, 14, 14), '#7a5030') }));
const banSlice = (x, y, r) => shape(E(x, y, r), '#fff1bd', { sh: '#f5d987', sw: 6 }) + line(E(x, y, r * 0.55), '#f5d987', 4) + [0, 1, 2].map((i) => fill(E(x + Math.cos(i * 2.1) * r * 0.22, y + Math.sin(i * 2.1) * r * 0.22, 4), '#a9763f')).join('');
sprite('banana_slice', 110, 110, banSlice(55, 55, 45));
sprite('banana_cut', 370, 210, row(8, 60, 310, (x, i) => banSlice(x, 100 + Math.sin((i / 7) * Math.PI) * 44, 44)));

const starP = (cx, cy, r, q = 0.52) => S(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? r * q : r; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; }), true, 9);
const starSlice = (cx, cy, r) => shape(starP(cx, cy, r), '#ffd94f', { sh: '#eeb02e', hi: '#fff2a6', sw: 6 }) + fill(starP(cx, cy, r * 0.62), '#ffeb95') + Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 360 - 90; return g(`translate(${cx} ${cy}) rotate(${a})`, fill(E(r * 0.26, 0, r * 0.12, r * 0.05), '#a9763f')); }).join('');
sprite('starfruit_slice', 180, 176, starSlice(90, 92, 78));
sprite('starfruit', 320, 200, shape(S([[22, 100], [70, 44], [170, 24], [270, 50], [302, 100], [266, 152], [160, 176], [66, 152]]), '#f5c33b', { sh: '#d9962a', hi: '#ffeb95', in: line('M26 100Q150 60 300 100', '#fff2a6', 13, 0.9) + line('M40 124Q160 128 292 120', '#c98a24', 7, 0.6) + line('M52 66Q160 36 282 66', '#d9962a', 6, 0.5) }) + shape(E(24, 100, 11), '#8b6a35', { sw: 5 }));
sprite('starfruit_cut', 320, 200, row(5, 82, 226, (x) => starSlice(x, 104, 78)));

const flor = (cx, cy, k = 1, st = true) => g(`translate(${cx} ${cy}) scale(${k})`, (st ? shape(S([[-30, 20], [30, 20], [24, 84], [32, 104], [-32, 104], [-24, 84]]), '#b7d98a', { sh: '#8fbb60' }) + line('M-22 40L-50 18M22 40L50 18', INK, 22) + line('M-22 40L-50 18M22 40L50 18', '#b7d98a', 10) : '') + shape(P(0, -24, (t) => 66 + 18 * Math.abs(Math.sin(4.5 * t + 0.4)), 72, 0.86), '#5fa049', { sh: '#437d39', hi: '#9ed076', in: (() => { const r = rng(6); let s = ''; for (let i = 0; i < 22; i++) s += fill(E((r() - 0.5) * 130, -24 + (r() - 0.5) * 100, 7), i % 2 ? '#7dbb5e' : '#4a8840'); return s; })() }));
sprite('broccoli', 230, 262, flor(115, 118, 1.22));
sprite('broccoli_cut', 230, 262, flor(66, 90, 0.66) + flor(164, 84, 0.66) + flor(112, 158, 0.72));
sprite('floret', 150, 160, flor(75, 80, 0.86));
const onionD = P(110, 124, (t) => 88 + 8 * Math.max(0, -Math.sin(t)) ** 6 * 3, 48);
sprite('onion', 220, 240, line('M110 40Q104 20 116 6M110 40Q120 24 130 14', INK, 13) + line('M110 40Q104 20 116 6M110 40Q120 24 130 14', '#d9a566', 5) + shape(onionD, '#e9a35c', { sh: '#c27a3a', hi: '#ffd7a1', in: line('M110 30Q50 120 104 212M110 30Q170 120 116 212M110 30V212', '#b56c30', 5, 0.6) }));
const ring = (x, y, rx, ry) => shape(E(x, y, rx, ry), '#fdf1e6', { sh: '#ecd0d4', sw: 6 }) + line(E(x, y, rx * 0.66, ry * 0.68), '#d9a9b6', 5) + line(E(x, y, rx * 0.32, ry * 0.34), '#d9a9b6', 5);
sprite('onion_cut', 220, 240, row(5, 62, 156, (x) => ring(x, 124, 54, 82)));
sprite('onion_end', 100, 100, shape(E(50, 56, 34, 28), '#e9a35c', { sh: '#c27a3a' }) + line('M50 34Q46 18 56 8', INK, 11) + line('M50 34Q46 18 56 8', '#d9a566', 4));
const scallTop = (x, y) => shape(E(x, y, 24, 24), '#8cc26a', { sh: '#5d9a4a', sw: 5 }) + shape(E(x, y, 11, 11), '#e6f4c0', { sw: 4 });
sprite('scallion', 400, 130, shape(S([[40, 48], [220, 44], [380, 14], [388, 30], [230, 74], [380, 74], [384, 92], [220, 96], [40, 84], [18, 66]]), '#7dbb5e', { sh: '#5d9a4a', hi: '#b5e08e' }) + shape(S([[14, 66], [40, 44], [120, 46], [120, 88], [40, 88]]), '#f8f8e6', { sh: '#d9e6b0' }) + line('M16 60L2 50M14 68H0M16 76L4 88', '#c9b58a', 6));
sprite('scallion_cut', 400, 130, row(8, 60, 340, (x, i) => scallTop(x, 64 + (i % 2 ? 14 : -10))));
sprite('scallion_bits', 220, 170, [[60, 50], [120, 36], [170, 66], [84, 100], [146, 116], [42, 116], [112, 78]].map(([x, y]) => scallTop(x, y)).join(''));

/* ───────── bakery & egg ───────── */
const breadD = S([[36, 84], [70, 30], [160, 16], [252, 30], [286, 84], [270, 130], [272, 262], [250, 292], [160, 296], [72, 292], [50, 262], [52, 130]]);
const bread = (face, sh, crust, crustD, specks) => shape(breadD, crust, { sh: crustD, hi: '#ffd59b' }) + g('translate(14 20) scale(.912)', fill(breadD, face) + shape(breadD, face, { sh, off: [-8, -10], sw: 0 })) + [[100, 110], [150, 80], [210, 120], [120, 180], [190, 200], [230, 240], [100, 250], [160, 150], [80, 160], [220, 170]].map(([x, y]) => fill(E(x, y, 6, 3.5), specks, 0.8)).join('');
sprite('bread', 322, 312, bread('#fdeac4', '#f3d79e', '#e39a4c', '#c0722c', '#e0b877'));
sprite('toast', 322, 312, bread('#efbf6c', '#dd9c43', '#c9762f', '#9c5320', '#a96526') + fill(E(160, 250, 90, 26), '#c98232', 0.45));
sprite('egg', 140, 180, shape(S([[70, 10], [104, 34], [126, 84], [126, 124], [104, 158], [70, 170], [36, 158], [14, 124], [14, 84], [36, 34]]), '#f6bd92', { sh: '#dd9567', hi: '#ffe2c8' }) + glint(48, 62, 12, 22, 20, 0.7) + [[80, 120], [96, 90], [62, 140], [50, 110]].map(([x, y]) => fill(E(x, y, 4), '#cf8556', 0.7)).join(''));
sprite('shell_l', 130, 140, shape('M108 20L88 34L98 52L78 66L92 84L76 100L86 122Q30 134 14 82Q4 30 60 12Q88 6 108 20z', '#f6bd92', { sh: '#dd9567', hi: '#ffe2c8' }));
sprite('shell_r', 130, 140, shape('M22 20L42 34L32 52L52 66L38 84L54 100L44 122Q100 134 116 82Q126 30 70 12Q42 6 22 20z', '#f6bd92', { sh: '#dd9567', hi: '#ffe2c8' }));
sprite('shells', 210, 170, g('rotate(-38 70 80) translate(6 14)', shape('M108 20L88 34L98 52L78 66L92 84L76 100L86 122Q30 134 14 82Q4 30 60 12Q88 6 108 20z', '#f6bd92', { sh: '#dd9567', hi: '#ffe2c8' })) + g('translate(82 30) rotate(24 60 70)', shape('M22 20L42 34L32 52L52 66L38 84L54 100L44 122Q100 134 116 82Q126 30 70 12Q42 6 22 20z', '#f0ae80', { sh: '#d1875a', hi: '#ffe2c8' })));
const yolk = (x, y, r) => shape(E(x, y, r), '#ffb52e', { sh: '#ee8f1a', hi: '#ffe08a', sw: 6 }) + glint(x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.15, -35, 0.9);
const eggD = P(150, 146, (t) => 118 + 13 * Math.sin(3 * t + 0.6) + 8 * Math.sin(7 * t), 60, 0.94);
sprite('egg_raw', 300, 290, `<g opacity=".62">${shape(eggD, '#fdf6df', { sh: '#efdca8', sw: 5, ink: '#b98a61' })}</g>` + yolk(150, 142, 48));
sprite('egg_fried', 300, 290, shape(eggD, '#fffaf0', { sh: '#e9d3ac', hi: '#fff', off: [-10, -13] }) + line(P(150, 146, (t) => 106 + 13 * Math.sin(3 * t + 0.6) + 8 * Math.sin(7 * t), 60, 0.94), '#e0a45a', 9, 0.55) + yolk(150, 142, 50));
sprite('egg_yolks', 200, 180, `<g opacity=".7">${shape(P(100, 92, (t) => 80 + 9 * Math.sin(3 * t), 40, 0.86), '#fdf6df', { sh: '#efdca8', sw: 5, ink: '#b98a61' })}</g>` + yolk(98, 88, 42));
sprite('egg_boiled', 190, 220, shape(S([[95, 12], [138, 38], [168, 98], [170, 146], [144, 190], [95, 208], [46, 190], [20, 146], [22, 98], [52, 38]]), '#fffaf0', { sh: '#ecdcc0', hi: '#fff' }) + yolk(95, 128, 48));
const strip = (c, sh, hi) => shape(S([[14, 40], [60, 20], [580, 18], [630, 40], [582, 64], [60, 66]]), c, { sh, hi });
sprite('strip_egg', 644, 84, strip('#ffd65c', '#eeb02e', '#fff0a6'));
sprite('strip_carrot', 644, 84, strip('#f2893a', '#d26a22', '#ffc08a') + line('M70 42H570', '#ffb469', 6, 0.7));
sprite('strip_cucumber', 644, 84, strip('#5a9a47', '#3f7a38', '#a3d27c') + line('M70 46H570', '#dcefb4', 12, 0.9));

/* ───────── protein ───────── */
const salD = S([[30, 150], [50, 70], [130, 28], [260, 24], [360, 50], [410, 110], [388, 176], [290, 210], [160, 222], [66, 206]]);
const salmon = (c, sh, hi, ln, skin) => shape(salD, c, { sh, hi, in: [70, 130, 190, 250, 310, 370].map((x) => line(`M${x} 10Q${x + 44} 110 ${x - 10} 240`, ln, 9, 0.85)).join('') + line('M30 156Q80 236 290 216Q400 190 412 116', skin, 24) });
sprite('salmon_raw', 440, 250, salmon('#ff9a78', '#ec7352', '#ffc7af', '#ffd9c6', '#8f98a8'));
sprite('salmon_cooked', 440, 250, salmon('#f3a467', '#d67c3f', '#ffd3a0', '#ffe0b8', '#7c6a66') + [[110, 60], [190, 52], [270, 50]].map(([x, y]) => line(`M${x} ${y}L${x + 70} ${y + 128}`, '#a9562a', 13, 0.65)).join(''));
const stkD = S([[36, 210], [28, 140], [90, 80], [180, 36], [290, 20], [366, 60], [380, 140], [330, 218], [230, 276], [110, 286]]);
sprite('steak_raw', 410, 310, shape(stkD, '#ea6a62', { sh: '#c1454a', off: [-8, -22], hi: '#ffb1a4', in: line('M70 200Q120 150 200 150M140 90Q190 130 280 100M250 230Q270 170 350 160M110 250Q160 220 210 230M220 60Q250 70 260 50', '#ffd6cc', 9, 0.9) }) + line('M52 130Q120 60 290 38', '#ffe6dc', 13, 0.9));
sprite('steak_cooked', 410, 310, shape(stkD, '#b0603a', { sh: '#7f3d26', off: [-8, -22], hi: '#d98f5e', in: line('M60 120L250 290M130 70L330 236M210 40L380 180', '#7a3820', 14, 0.75) + line('M150 280L270 20M250 270L350 50M60 230L170 50', '#7a3820', 11, 0.45) }) + glint(150, 96, 34, 9, -25, 0.5));
sprite('steak_sliced', 460, 330, g('translate(48 -2) scale(.94)', shape(stkD, '#b0603a', { sh: '#7f3d26', off: [-8, -22], hi: '#d98f5e', in: line('M60 120L250 290M130 70L330 236M210 40L380 180', '#7a3820', 14, 0.75) })) + [0, 1].map((i) => g(`translate(${-10 - i * 14} ${150 + i * 58}) rotate(-8)`, shape(S([[30, 40], [80, 14], [220, 16], [250, 42], [220, 76], [70, 82]]), '#8f4a2c', { sh: '#6e3420' }) + shape(S([[42, 36], [84, 18], [214, 20], [238, 38], [208, 54], [76, 58]]), '#f0807a', { sh: '#d85d5c', sw: 5, in: glint(120, 34, 40, 5, 0, 0.5) }))).join(''));
const octo = (c, sh, hi) => shape(S([[100, 12], [158, 48], [160, 112], [184, 176], [160, 196], [138, 162], [128, 204], [104, 204], [100, 164], [92, 204], [68, 204], [60, 162], [38, 196], [14, 176], [40, 112], [42, 48]]), c, { sh, hi }) + fill(E(78, 84, 8, 10), INK) + fill(E(122, 84, 8, 10), INK) + shape(E(100, 106, 11, 9), '#ffd3c4', { sw: 5 }) + fill(E(58, 104, 12, 7), '#ffb3a4', 0.9) + fill(E(142, 104, 12, 7), '#ffb3a4', 0.9);
sprite('octo_raw', 200, 220, octo('#f29a8c', '#d8776c', '#ffcabd'));
sprite('octo_cooked', 200, 220, octo('#e0604d', '#b9432f', '#ff9d85'));
sprite('tofu', 200, 160, shape(S([[20, 44], [110, 14], [186, 40], [184, 112], [96, 148], [18, 116]], true, 14), '#fff6e3', { sh: '#ead3b0' }) + line('M22 48L98 78L184 44M98 78V142', '#dcc29a', 6));

/* ───────── herbs, dairy, fruit ───────── */
sprite('rosemary', 330, 180, (() => { let s = ''; for (const [ox, oy, rot] of [[0, 34, -4], [10, -22, -14]]) { let q = line('M10 100Q150 80 310 60', '#8d6a3c', 9); for (let i = 0; i < 17; i++) { const x = 24 + i * 16, y = 98 - i * 2.3; q += g(`translate(${x} ${y}) rotate(${-48})`, shape(E(20, 0, 24, 6), '#6f9b55', { sw: 4 })) + g(`translate(${x} ${y}) rotate(${44})`, shape(E(20, 0, 24, 6), '#5a8748', { sw: 4 })); } s += g(`translate(${ox} ${oy}) rotate(${rot} 160 90)`, q); } return s; })());
sprite('garlic', 200, 160, (() => { const r = rng(8); let s = ''; for (let i = 0; i < 26; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 62; s += g(`translate(${100 + Math.cos(a) * q * 1.15} ${80 + Math.sin(a) * q * 0.85}) rotate(${r() * 90})`, shape(R(-11, -10, 23, 20, 6), i % 3 ? '#fff3d2' : '#ffe6ac', { sh: '#ecc887', sw: 4 })); } return s; })());
sprite('butter', 190, 170, shape(S([[18, 66], [96, 22], [174, 54], [172, 114], [92, 154], [20, 124]], true, 14), '#ffe07a', { sh: '#f0be48' }) + fill('M22 68L96 26L170 56L94 96z', '#fff0b0') + line('M22 70L94 98L172 58M94 98V150', '#dba53a', 6));
sprite('butter_pat', 120, 100, shape(R(14, 14, 92, 72, 16), '#ffe07a', { sh: '#f0be48', hi: '#fff6c9' }));
sprite('lemon_slice', 160, 160, shape(E(80, 80, 70), '#ffd84f', { sh: '#eeb02e', hi: '#fff2a6' }) + fill(E(80, 80, 58), '#fffbe0') + Array.from({ length: 8 }, (_, i) => g(`translate(80 80) rotate(${i * 45})`, fill(S([[8, 0], [44, -16], [52, 0], [44, 16]]), '#ffe884'))).join(''));
sprite('blueberries', 190, 170, [[62, 62], [128, 58], [94, 112]].map(([x, y]) => shape(E(x, y, 42), '#6f7fc4', { sh: '#4e5a9c', hi: '#a9b8ee' }) + shape(P(x, y - 6, (t) => 13 + 5 * Math.cos(5 * t)), '#434d88', { sw: 0 })).join(''));
sprite('blueberry', 100, 100, shape(E(50, 50, 40), '#6f7fc4', { sh: '#4e5a9c', hi: '#a9b8ee' }) + fill(P(50, 44, (t) => 13 + 5 * Math.cos(5 * t)), '#434d88'));
sprite('mint', 130, 110, [[-32, 44, 66], [26, 62, 52]].map(([r, x, y]) => g(`translate(${x} ${y}) rotate(${r})`, shape(S([[-46, 0], [-12, -24], [30, -16], [48, 0], [28, 18], [-12, 22]]), '#8cc26a', { sh: '#5d9a4a', hi: '#c9ecab', sw: 6 }) + line('M-40 0H40', '#5d9a4a', 5))).join(''));
sprite('avocado_slices', 260, 190, row(4, 70, 180, (x) => g(`translate(${x} 95) rotate(16)`, shape(S([[-6, -80], [34, -34], [44, 30], [10, 78], [-30, 58], [-34, -10]]), '#5d8a3f', { sw: 6 }) + fill(S([[-4, -66], [26, -28], [34, 28], [8, 62], [-22, 46], [-26, -8]]), '#dfeb95') + fill(S([[-14, -20], [6, -18], [10, 20], [-6, 34], [-20, 18]]), '#c3d873'))));

/* ───────── grains, seaweed, noodles ───────── */
const riceTex = (cx, cy, rx, ry, n, seed = 2) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()); const x = cx + Math.cos(a) * q * rx, y = cy + Math.sin(a) * q * ry; s += g(`translate(${x} ${y}) rotate(${r() * 180})`, line('M-7 0H7', i % 3 ? '#dccfb8' : '#fff', 7, 0.9)); } return s; };
sprite('rice_ball', 300, 240, shape(P(150, 124, (t) => 112 + 5 * Math.cos(11 * t), 60, 0.84), '#fffaf0', { sh: '#e8dcc6', hi: '#fff', in: riceTex(150, 120, 100, 80, 70) }));
sprite('rice_flat', 700, 470, shape(S([[20, 40], [180, 16], [360, 24], [540, 14], [680, 40], [688, 236], [676, 430], [520, 456], [350, 448], [170, 458], [22, 432], [12, 230]]), '#fffaf0', { sh: '#e8dcc6', hi: '#fff', in: riceTex(350, 235, 330, 215, 260, 5) }));
sprite('rice_bowl', 330, 330, shape(E(165, 168, 150), '#c79a78') + shape(E(165, 160, 150), '#a9cbb0', { sh: '#7fa98a', hi: '#dff0df' }) + shape(P(165, 160, (t) => 118 + 4 * Math.cos(13 * t), 60), '#fffaf0', { sh: '#e8dcc6', in: riceTex(165, 156, 104, 100, 90) }));
/** Capybara shaped rice for the curry. */
sprite('rice_capy', 420, 360, shape(E(116, 72, 34, 30), '#fffaf0', { sh: '#e8dcc6' }) + shape(E(304, 72, 34, 30), '#fffaf0', { sh: '#e8dcc6' }) + shape(S([[70, 130], [120, 60], [210, 44], [300, 60], [350, 130], [392, 230], [350, 318], [210, 342], [70, 318], [28, 230]]), '#fffaf0', { sh: '#e8dcc6', hi: '#fff', in: riceTex(210, 200, 160, 130, 130, 7) }));
sprite('nori_face', 260, 190, fill(E(36, 36, 15, 18), '#33413a') + fill(E(224, 36, 15, 18), '#33413a') + shape(S([[74, 70], [130, 54], [186, 70], [196, 120], [130, 142], [64, 120]]), '#caa27c', { sh: '#ab8260', sw: 6 }) + fill(E(108, 82, 9, 11), '#33413a') + fill(E(152, 82, 9, 11), '#33413a') + line('M130 98V120M130 120Q110 136 96 122M130 120Q150 136 164 122', '#33413a', 7) + fill(E(30, 92, 24, 13), '#f7a9a0', 0.85) + fill(E(230, 92, 24, 13), '#f7a9a0', 0.85));
sprite('nori', 740, 560, shape(R(10, 10, 720, 540, 10), '#4d6a55', { sh: '#33493d', hi: '#7a987f', in: (() => { const r = rng(4); let s = ''; for (let i = 0; i < 70; i++) s += line(`M${r() * 740} ${r() * 560}l${r() * 60 - 30} ${r() * 24 - 12}`, i % 2 ? '#3a5144' : '#64836b', 6, 0.7); return s; })() }));
sprite('nori_sheet', 170, 210, shape(R(10, 10, 150, 190, 8), '#4d6a55', { sh: '#33493d', hi: '#7a987f', in: line('M30 50L90 44M60 100L140 92M26 150L80 156M100 170L140 150', '#64836b', 6, 0.7) }));
sprite('kimbap_roll', 720, 170, shape(R(12, 14, 696, 142, 66), '#4d6a55', { sh: '#33493d', off: [0, -26], hi: '#8aa88e', hiOff: [0, 16], in: line('M60 60H300M380 74H640M120 100H260M420 116H600', '#64836b', 7, 0.6) }) + fill(E(180, 44, 90, 8), '#fff', 0.25));
const kim = (cx, cy, r) => shape(E(cx, cy, r), '#4d6a55', { sh: '#33493d', sw: 7 }) + fill(P(cx, cy, (t) => r * (0.83 + 0.02 * Math.cos(12 * t)), 48), '#fffaf0') + shape(R(cx - r * 0.42, cy - r * 0.42, r * 0.4, r * 0.4, 8), '#f2893a', { sw: 5 }) + shape(R(cx + r * 0.04, cy - r * 0.42, r * 0.4, r * 0.4, 8), '#ffd65c', { sw: 5 }) + shape(R(cx - r * 0.42, cy + r * 0.04, r * 0.4, r * 0.4, 8), '#5a9a47', { sw: 5 }) + shape(R(cx + r * 0.04, cy + r * 0.04, r * 0.4, r * 0.4, 8), '#ef7d72', { sw: 5 });
sprite('kimbap_piece', 170, 170, kim(85, 85, 74));
sprite('kimbap_cut', 720, 170, row(6, 86, 634, (x) => kim(x, 85, 70)));
const noodles = (cx, cy, rx, ry, seed = 3, c = '#fbdc8c', d = '#e0ab47') => { const r = rng(seed); let s = shape(P(cx, cy, (t) => rx + 7 * Math.cos(9 * t), 60, ry / rx), c, { sh: '#eec063' }); for (let i = 0; i < 12; i++) { const a = rx * (0.86 - i * 0.065), b = ry * (0.86 - i * 0.065), o = r() * 360; s += `<g transform="rotate(${o} ${cx} ${cy})">${line(`M${cx - a} ${cy}A${a} ${b} 0 0 1 ${cx + a * 0.7} ${cy - b * 0.68}`, d, 6, 0.8)}${line(`M${cx - a + 6} ${cy + 8}A${a} ${b} 0 0 1 ${cx + a * 0.6} ${cy - b * 0.7}`, '#fff0bd', 5, 0.8)}</g>`; } return s; };
sprite('noodle_nest', 260, 220, noodles(130, 110, 112, 92));
sprite('noodles', 340, 320, noodles(170, 160, 150, 140, 8));

/* ───────── batter, pancake, soup, curry ───────── */
sprite('batter', 330, 320, shape(P(165, 160, (t) => 142 + 6 * Math.sin(3 * t) + 4 * Math.cos(5 * t), 50, 0.96), '#fdeab8', { sh: '#f2cf86', hi: '#fffae0' }));
sprite('batter_bubbles', 330, 320, [[100, 100, 13], [160, 80, 10], [220, 110, 14], [120, 170, 11], [180, 150, 15], [240, 180, 10], [150, 230, 13], [210, 232, 10], [90, 220, 9]].map(([x, y, r]) => shape(E(x, y, r), '#f6d998', { sw: 4, ink: '#c99648' })).join(''));
sprite('pancake', 330, 320, shape(P(165, 160, (t) => 142 + 6 * Math.sin(3 * t) + 4 * Math.cos(5 * t), 50, 0.96), '#d98f45', { sh: '#b46a28', hi: '#f7c98a', in: fill(P(160, 152, (t) => 116 + 7 * Math.sin(4 * t), 40, 0.95), '#c97b34', 0.75) + glint(110, 90, 34, 12, -35, 0.4) }) + line(P(165, 160, (t) => 128 + 6 * Math.sin(3 * t) + 4 * Math.cos(5 * t), 50, 0.96), '#ffe1a8', 8, 0.75));
sprite('honey_drip', 280, 240, shape(S([[40, 90], [90, 40], [170, 34], [236, 70], [246, 130], [232, 190], [212, 206], [204, 160], [170, 150], [158, 208], [136, 214], [128, 164], [84, 152], [72, 184], [52, 180]]), '#f9b93e', { sh: '#dc8f22', hi: '#ffe79a', sw: 6 }) + glint(110, 74, 36, 10, -15, 0.7));
const disc = (n, c, sh, hi, extra = '') => sprite(n, 440, 440, shape(E(220, 220, 208), c, { sh, hi, off: [8, 14], hiOff: [6, 8], sw: 5 }) + extra + line('M90 150A150 150 0 0 1 180 82', '#fff', 11, 0.4));
disc('liquid_water', '#a5dcf0', '#8accE6', '#dff5fc');
disc('liquid_soup', '#f3a24e', '#e58a36', '#ffd08f', [[130, 180, 20], [300, 150, 14], [280, 300, 22], [160, 310, 12]].map(([x, y, r]) => line(E(x, y, r), '#ffd694', 5, 0.8)).join(''));
disc('liquid_curry', '#b9692d', '#9a5120', '#dc9552', [[130, 180, 20], [300, 150, 14], [280, 300, 22]].map(([x, y, r]) => line(E(x, y, r), '#dc9552', 5, 0.8)).join(''));
disc('liquid_broth', '#efc178', '#dfa552', '#ffe2ab', [[130, 180, 24], [300, 150, 16], [290, 300, 26], [160, 310, 14], [220, 220, 12]].map(([x, y, r]) => line(E(x, y, r), '#fff0c4', 5, 0.9)).join(''));
disc('batter_mix', '#fdeab8', '#f2cf86', '#fffae0', line('M130 220C130 130 310 130 310 220C310 300 180 300 180 226C180 180 256 180 256 222', '#e9c276', 10, 0.8));
sprite('flour_pile', 300, 240, shape(P(150, 124, (t) => 104 + 9 * Math.cos(7 * t), 40, 0.8), '#fff', { sh: '#ebe1d3' }) + line('M100 100Q150 70 200 104', '#ebe1d3', 7));
sprite('milk_pool', 340, 300, shape(P(170, 150, (t) => 138 + 10 * Math.sin(4 * t), 50, 0.88), '#fff', { sh: '#e7eef4' }));
sprite('curry_roux', 190, 130, shape(S([[14, 50], [100, 14], [178, 44], [176, 84], [90, 120], [14, 88]], true, 14), '#a9602c', { sh: '#7f421b' }) + fill('M18 52L100 18L174 46L92 80z', '#c57a3e') + line('M58 36L132 62M96 80V116M20 54L92 82L176 48', '#7f421b', 5));
sprite('curry_pour', 380, 330, shape(S([[30, 170], [60, 70], [180, 24], [310, 50], [356, 150], [330, 262], [210, 306], [80, 280]]), '#b9692d', { sh: '#954d1e', hi: '#dc9552' }));
const smoothie = (c, sh, hi) => shape('M18 24Q170 -6 322 24L300 372Q298 392 276 392H64Q42 392 40 372z', c, { sh, hi, off: [-14, -4] });
sprite('smoothie_blend', 340, 400, smoothie('#f7a3b4', '#e27f96', '#ffd6de') + [[90, 120], [210, 90], [250, 220], [120, 260], [180, 330]].map(([x, y], i) => line(E(x, y, 12 + (i % 3) * 5), '#ffd6de', 6, 0.9)).join(''));
sprite('smoothie_glass', 200, 280, shape('M8 20Q100 2 192 20L172 250Q170 268 152 268H48Q30 268 28 250z', '#f7a3b4', { sh: '#e27f96', hi: '#ffd6de', off: [-12, -3] }));

/* ───────── confetti salad ───────── */
/** A heap of little cubes, back row first. */
const dice = (w, h, n, cols, seed, size = 30) => {
  const r = rng(seed);
  const at = Array.from({ length: n }, (_, i) => { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n) * 0.41; return [w / 2 + Math.cos(a) * q * w, h / 2 + Math.sin(a) * q * h, r()]; }).sort((a, b) => a[1] - b[1]);
  return at.map(([x, y, t], i) => { const [c, d, l] = cols[i % cols.length], z = size * (0.85 + t * 0.4); return g(`translate(${x} ${y}) rotate(${t * 70 - 35})`, shape(R(-z / 2, -z / 2, z, z, 7), c, { sh: d, hi: l, off: [-4, -6], hiOff: [4, 5], sw: 4.5 })); }).join('');
};
const DICE = { cucumber: [['#b9dc82', '#7fb456', '#e4f4bd'], ['#6fae52', '#4a8a3c', '#a5d580'], ['#d6ecac', '#9ec873', '#f3fad9']], tomato: [['#ef5a45', '#c93d33', '#ff9a83'], ['#f58268', '#d6543f', '#ffb9a3']], pepper: [['#f9b233', '#db8a1d', '#ffdb86'], ['#ffc94f', '#e59f2a', '#ffe9a6']], onion: [['#e9c6e6', '#c493c6', '#fbeafa'], ['#d59ad2', '#b06fb3', '#f0cdee']], corn: [['#ffd95c', '#eab032', '#fff0ae']] };
sprite('cucumber_dice', 370, 180, dice(370, 180, 40, DICE.cucumber, 5, 34));
sprite('tomato_dice', 240, 240, dice(240, 210, 30, DICE.tomato, 6));
sprite('pepper_dice', 240, 270, dice(240, 250, 32, DICE.pepper, 7));
sprite('corn_heap', 260, 200, dice(260, 200, 44, DICE.corn, 8, 24));
sprite('salad_mix', 440, 400, dice(440, 400, 150, [...DICE.cucumber, ...DICE.tomato, ...DICE.pepper, ...DICE.onion, ...DICE.corn], 11, 32));
sprite('bell_pepper', 240, 270, shape(S([[120, 70], [160, 52], [206, 70], [226, 130], [206, 210], [160, 254], [120, 240], [80, 254], [34, 210], [14, 130], [34, 70], [80, 52]]), '#f9b233', { sh: '#db8a1d', hi: '#ffdb86', in: line('M88 74Q66 150 92 240M152 74Q174 150 148 240', '#db8a1d', 8, 0.6) }) + glint(56, 116, 12, 28, 12, 0.7) + shape('M96 74Q120 56 146 74Q132 92 120 82Q108 92 96 74z', '#6fae52', { sh: '#4a8a3c', sw: 6 }) + line('M120 72Q118 40 138 18', INK, 24) + line('M120 72Q118 40 138 18', '#6fae52', 11));
sprite('pepper_end', 110, 110, shape(P(55, 62, (t) => 38 + 5 * Math.cos(5 * t), 30, 0.8), '#f9b233', { sh: '#db8a1d', hi: '#ffdb86' }) + shape(E(55, 56, 18, 12), '#6fae52', { sh: '#4a8a3c', sw: 5 }) + line('M55 52Q54 30 66 16', INK, 17) + line('M55 52Q54 30 66 16', '#6fae52', 7));
sprite('lemon_half', 210, 210, shape(E(105, 105, 92), '#ffd84d', { sh: '#e3ae25', hi: '#fff0a4' }) + fill(E(105, 105, 74), '#fffbe0') + Array.from({ length: 8 }, (_, i) => g(`translate(105 105) rotate(${i * 45})`, fill('M0 -8Q-24 -38 -16 -62Q0 -72 16 -62Q24 -38 0 -8z', i % 2 ? '#ffe168' : '#ffe98c'))).join('') + glint(72, 66, 16, 7, -40, 0.8));
sprite('sauce_zigzag', 420, 300, line('M50 96Q70 40 104 60Q130 90 110 180Q104 240 140 230Q180 200 178 90Q186 40 218 58Q246 90 228 190Q226 250 260 232Q300 196 294 100Q300 52 334 72Q368 110 352 220', INK, 34) + line('M50 96Q70 40 104 60Q130 90 110 180Q104 240 140 230Q180 200 178 90Q186 40 218 58Q246 90 228 190Q226 250 260 232Q300 196 294 100Q300 52 334 72Q368 110 352 220', '#fff6e0', 21) + line('M54 86Q72 46 100 60', '#fff', 7, 0.9));
