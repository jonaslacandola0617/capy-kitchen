import { sprite, shape, fill, line, g, glint, grad, E, R, S, P, INK, use, rng } from '../lib.mjs';

/** All backgrounds are 1080x2400; the 1080x1920 play area is the middle (y 240..2160). */
const W = 1080, H = 2400;
const BG = { opaque: true, texture: 0.7, wobble: 2 };

const vignette = (a = 0.2) => { const [d, u] = grad([[0.55, '#7a3a20', 0], [1, '#7a3a20', a]], { radial: true, r: 0.75 }); return d + `<rect width="${W}" height="${H}" fill="${u}"/>`; };
const tiles = (base, gap, alt, size = 120, seed = 1) => { const r = rng(seed); let s = `<rect width="${W}" height="${H}" fill="${gap}"/>`; for (let y = 0; y < H; y += size) for (let x = 0; x < W; x += size) { const k = r(); s += fill(R(x + 5, y + 5, size - 10, size - 10, 16), k > 0.8 ? alt[0] : k < 0.16 ? alt[1] : base) + line(`M${x + 18} ${y + 14}H${x + size - 30}`, '#fff', 5, 0.3); } return s; };
const gingham = (base, c, size = 90) => { let s = `<rect width="${W}" height="${H}" fill="${base}"/>`; for (let x = 0; x < W; x += size * 2) s += `<rect x="${x}" width="${size}" height="${H}" fill="${c}" opacity=".42"/>`; for (let y = 0; y < H; y += size * 2) s += `<rect y="${y}" width="${W}" height="${size}" fill="${c}" opacity=".42"/>`; const r = rng(2); for (let i = 0; i < 240; i++) s += line(`M${r() * W} ${r() * H}h${10 + r() * 26}`, '#fff', 3, 0.22); return s; };
const planks = (cols, dark, ph = 200, seed = 4) => { const r = rng(seed); let s = ''; for (let y = 0, i = 0; y < H; y += ph, i++) { s += `<rect y="${y}" width="${W}" height="${ph}" fill="${cols[i % cols.length]}"/>`; for (let j = 0; j < 7; j++) { const x = r() * W, yy = y + 22 + r() * (ph - 44); s += line(`M${x} ${yy}q${70 + r() * 90} ${-14 + r() * 28} ${180 + r() * 200} ${r() * 10}`, dark, 4 + r() * 3, 0.32); } if (r() > 0.4) { const x = 100 + r() * 880, yy = y + ph / 2; s += line(E(x, yy, 26, 13), dark, 5, 0.45) + line(E(x, yy, 11, 5), dark, 5, 0.45); } s += line(`M0 ${y}H${W}`, dark, 7, 0.75) + line(`M0 ${y + 9}H${W}`, '#fff', 4, 0.22); } return s; };

sprite('bg_tile', W, H, tiles('#f6ddb2', '#fbecd0', ['#f3d2a0', '#f9e5c2']) + vignette(0.16), BG);
sprite('bg_mint', W, H, tiles('#c7e3cb', '#e4f2e2', ['#b7d8bd', '#d5ebd6']) + vignette(0.12), BG);
sprite('bg_gingham', W, H, gingham('#fdeee2', '#f3a79c') + vignette(0.14), BG);
sprite('bg_gingham_blue', W, H, gingham('#f8f5ea', '#9cc7da') + vignette(0.12), BG);
sprite('bg_wood', W, H, planks(['#e6ab6a', '#dfa05e', '#ebb579'], '#a9683a') + vignette(0.22), BG);

/** The kitchen worktop used for washing + chopping: counter on top, dining cloth ledge below. */
sprite('bg_counter', W, H, (() => {
  const r = rng(12); let s = `<rect width="${W}" height="${H}" fill="#f6e3c5"/>`;
  for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * 1700; s += fill(P(x, y, () => 9 + r() * 22, 8, 0.6), ['#eccfa4', '#fff4df', '#e2bf98', '#f3b9a8'][i % 4], 0.65); }
  s += `<rect y="1690" width="${W}" height="70" fill="#d9a878"/><rect y="1690" width="${W}" height="16" fill="#fff" opacity=".35"/>` + line('M0 1690H1080M0 1760H1080', INK, 8);
  s += `<rect y="1764" width="${W}" height="700" fill="#8fb99a"/>`;
  for (let i = 0; i < 4; i++) s += shape(R(20 + i * 268, 1800, 236, 700, 26), '#a9cfb1', { sh: '#86b392', hi: '#d5ebd6', ink: '#5f8f6f', sw: 6 });
  s += `<rect y="1764" width="${W}" height="34" fill="${INK}" opacity=".18"/>`;
  return s + vignette(0.12);
})(), BG);

/* ───────── garden ───────── */
const cloud = (x, y, k) => g(`translate(${x} ${y}) scale(${k})`, fill('M-150 40Q-190 0 -130 -20Q-120 -80 -50 -66Q-10 -120 50 -76Q120 -90 126 -26Q190 -10 150 40z', '#fff') + fill('M-150 40Q-60 10 20 26Q90 6 150 40z', '#dff0f7'));
const bush = (y, c, d, seed) => { const r = rng(seed); const pts = []; for (let x = -60; x <= W + 60; x += 74) pts.push([x, y - 40 - r() * 60], [x + 37, y - 4 - r() * 16]); return shape(S([[-80, H], ...pts, [W + 80, H]], true, 5), c, { sh: d, off: [-4, -20], sw: 6, ink: '#4f7a3c' }); };
const garden = (soilY) => {
  const up = soilY - 1610;
  const [d, sky] = grad([[0, '#8fd6ef'], [0.45, '#d8f3f4'], [0.6, '#fff3d6']]);
  let s = `<g transform="translate(0 ${up})">` + d + `<rect y="${-up}" width="${W}" height="${H}" fill="${sky}"/>` + cloud(220, 560, 1.1) + cloud(850, 420, 1.3) + cloud(620, 760, 0.8);
  s += shape(S([[-60, 1240], [160, 960], [380, 1060], [600, 880], [860, 1060], [1140, 920], [1140, 1700], [-60, 1700]]), '#a5d3b9', { sh: '#8cc2a5', ink: '#6da78a', sw: 5 });
  s += bush(1180, '#8cc26a', '#6ba552', 3) + `<rect y="1240" width="${W}" height="700" fill="#b8dd84"/>`;
  for (let i = 0; i < 6; i++) s += shape(`M${i * 200 - 70} 1600V1330L${i * 200} 1240L${i * 200 + 70} 1330V1600z`, i % 2 ? '#eab06b' : '#e3a45e', { sh: '#c98a4c', hi: '#f9d59c' });
  s += [1380, 1510].map((y) => shape(R(-30, y, 1140, 42, 12), '#d8954f', { sh: '#b9763c' })).join('') + Array.from({ length: 6 }, (_, i) => fill(E(i * 200, 1401, 8), INK) + fill(E(i * 200, 1531, 8), INK)).join('');
  s += '</g>';
  const r = rng(9); let grass = ''; for (let x = -20; x < 1100; x += 26) grass += `L${x} ${soilY - 30 - r() * 34}L${x + 13} ${soilY - 4}`;
  s += shape(`M-20 ${soilY + 30}${grass}L1110 ${soilY + 30}z`, '#86c157', { sh: '#69a647', ink: '#4f7a3c', sw: 5 });
  s += `<rect y="${soilY + 10}" width="${W}" height="1800" fill="#a56a45"/>`;
  for (let i = 0; i < 8; i++) s += fill(S([[-40, soilY + 70 + i * 170], [260, soilY + 40 + i * 170], [620, soilY + 74 + i * 170], [1120, soilY + 44 + i * 170], [1120, soilY + 120 + i * 170], [500, soilY + 146 + i * 170], [-40, soilY + 124 + i * 170]]), '#8d5638', 0.55);
  for (let i = 0; i < 34; i++) s += shape(P(r() * W, soilY + 60 + r() * (H - soilY), () => 8 + r() * 12, 8, 0.6), '#c68f68', { sw: 4, ink: '#6e432e' });
  for (const [x, y, c] of [[70, soilY - 20, '#f7a9a0'], [980, soilY - 26, '#fff'], [540, soilY - 16, '#ffd34f']]) s += line(`M${x} ${y + 24}V${y - 20}`, '#4f7a3c', 7) + Array.from({ length: 6 }, (_, i) => fill(E(x + Math.cos(i * 1.047) * 17, y - 34 + Math.sin(i * 1.047) * 17, 12), c)).join('') + fill(E(x, y - 34, 10), '#f0a52c');
  return s;
};
sprite('bg_garden', W, H, garden(1610) + vignette(0.08), BG);
/** Lower horizon: room for rows of vegetables. */
sprite('bg_field', W, H, garden(1160) + vignette(0.08), BG);
sprite('mound', 260, 90, shape(S([[8, 76], [60, 34], [130, 16], [200, 34], [252, 76], [130, 86]]), '#8d5638', { sh: '#6e432e', hi: '#b97a52', ink: '#5b3322' }));
sprite('hole', 220, 70, fill(E(110, 36, 100, 28), '#6e432e') + fill(E(110, 42, 78, 19), '#5b3322'));

const stem = (d, w = 17) => line(d, '#3f6a34', w + 9) + line(d, '#7cb054', w);
const vleaf = (x, y, r, k = 1, c = '#8cc26a') => g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, shape(S([[0, 0], [22, -44], [58, -34], [74, -62], [112, -30], [150, 0], [112, 30], [74, 62], [58, 34], [22, 44]], true, 7), c, { sh: '#5d9a4a', hi: '#c9ecab', sw: 6, ink: '#3f6a34', in: line('M8 0H132M50 0L76 -34M50 0L76 34M90 0L110 -18M90 0L110 18', '#5d9a4a', 5, 0.8) }));
sprite('plant_tomato', 560, 1080, g('translate(0 40)', stem('M250 1030C270 800 240 560 262 300C266 200 250 120 256 40', 26) + stem('M262 330Q360 300 420 360') + stem('M258 500Q150 470 96 540') + stem('M256 640Q370 620 430 700') + stem('M256 800Q150 780 110 850') +
  [[250, 60, -110, 1], [262, 150, -20, 1], [250, 170, 200, 1], [264, 380, -34, 1.1], [240, 420, 190, 1.15], [262, 560, 14, 1.2], [246, 640, 168, 1.1], [262, 760, 24, 1.25], [246, 880, 160, 1.1], [262, 900, 10, 0.9]].map(([x, y, r, k], i) => vleaf(x, y, r, k, i % 2 ? '#8cc26a' : '#a3d27c')).join('')));
sprite('trellis', 640, 1100,
  [[70, 40], [510, 40]].map(([x, y]) => shape(R(x, y, 60, 1050, 14), '#eab06b', { sh: '#c98a4c', hi: '#f9d59c' })).join('') + [150, 470, 790].map((y) => shape(R(10, y, 620, 52, 14), '#e3a45e', { sh: '#c07f42', hi: '#f9d59c' })).join('') +
  stem('M560 1090C420 900 640 760 470 600C330 470 560 330 420 180C360 110 220 120 150 60') + stem('M470 600C330 640 220 560 140 660C80 740 130 850 90 940') + stem('M420 180C500 150 560 190 610 130') +
  line('M150 60C110 20 60 60 90 90C110 108 130 84 112 72', '#7cb054', 9) + line('M610 130C640 90 600 60 584 88', '#7cb054', 9) +
  [[420, 190, -60, 1.1], [360, 130, 60, 1], [540, 420, -10, 0.9], [470, 610, 40, 1.2], [300, 590, 200, 1.1], [120, 700, 180, 0.9], [100, 880, 10, 1.1], [540, 850, 160, 1.2], [600, 960, -150, 0.9], [220, 100, 150, 0.9]].map(([x, y, r, k], i) => vleaf(x, y, r, k, i % 2 ? '#8cc26a' : '#a3d27c')).join(''));
sprite('berry_bush', 960, 620, shape(S([[40, 540], [20, 360], [110, 220], [230, 150], [330, 70], [480, 50], [630, 70], [740, 150], [850, 220], [940, 360], [920, 540], [700, 600], [480, 610], [260, 600]]), '#6ba552', { sh: '#4f8a3f', hi: '#a3d27c', ink: '#3f6a34' }) + (() => { const r = rng(21); let s = ''; for (let i = 0; i < 28; i++) { const c = i % 7, q = Math.floor(i / 7); s += vleaf(120 + c * 112 + (q % 2) * 40 + r() * 40, 190 + q * 104 + r() * 40 + Math.abs(c - 3) * (q === 0 ? 26 : 0), -140 + r() * 280, 0.6 + r() * 0.22, i % 3 ? '#8cc26a' : '#7ab84f'); } return s; })());

/* ───────── rooms ───────── */
const pendant = (x, y) => line(`M${x} -10V${y}`, INK, 8) + shape(`M${x - 86} ${y + 76}Q${x - 80} ${y} ${x} ${y}Q${x + 80} ${y} ${x + 86} ${y + 76}z`, '#ef7d72', { sh: '#c95a55', hi: '#ffb4a6' }) + shape(E(x, y + 84, 28, 20), '#fff3b8', { sw: 5 });
const jar = (x, y, w, h, c, lid = '#cf8a4a') => shape(R(x, y, w, h, 16), '#eef7f8', { sh: '#cfe3ea', in: fill(R(x, y + h * 0.34, w, h, 0), c) + line(`M${x + 14} ${y + 16}V${y + h - 22}`, '#fff', 7, 0.7), sw: 6 }) + shape(R(x - 4, y - 20, w + 8, 28, 9), lid, { sh: '#a9683a', sw: 6 });
const pottedHerb = (x, y, k = 1) => g(`translate(${x} ${y}) scale(${k})`, [-60, -120, -84, -42, -140].map((r, i) => vleaf(0, 0, r, 0.72, i % 2 ? '#8cc26a' : '#a3d27c')).join('') + shape('M-58 -6H58L44 92H-44z', '#e08a62', { sh: '#bd6a46', hi: '#f7b795' }) + shape(R(-66, -24, 132, 34, 10), '#e99a74', { sh: '#c97752' }));
const windowPane = (x, y, w, h) => { const [d, u] = grad([[0, '#a9e0f2'], [1, '#fff3d6']]); return d + shape(R(x, y, w, h, 40), '#eab06b', { sh: '#c98a4c', hi: '#f9d59c' }) + shape(R(x + 28, y + 28, w - 56, h - 56, 22), '#cbeef4', { sw: 6, in: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${u}"/>` + cloud(x + w * 0.3, y + h * 0.32, 0.6) + cloud(x + w * 0.78, y + h * 0.24, 0.5) + shape(S([[x - 20, y + h * 0.74], [x + w * 0.24, y + h * 0.6], [x + w * 0.5, y + h * 0.7], [x + w * 0.8, y + h * 0.56], [x + w + 20, y + h * 0.7], [x + w + 20, y + h + 20], [x - 20, y + h + 20]]), '#9ccf7c', { sh: '#7cb85d', sw: 5, ink: '#5d9a4a' }) }) + line(`M${x + w / 2} ${y + 28}V${y + h - 28}M${x + 28} ${y + h * 0.5}H${x + w - 28}`, INK, 26) + line(`M${x + w / 2} ${y + 28}V${y + h - 28}M${x + 28} ${y + h * 0.5}H${x + w - 28}`, '#eab06b', 13); };

/** Home screen: the actual kitchen. The capybara stands behind the counter (drawn by the UI). */
sprite('bg_kitchen', W, H, (() => {
  let s = `<rect width="${W}" height="${H}" fill="#fbe3c2"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${i * 120}" width="60" height="1500" fill="#f8d9b0" opacity=".7"/>`;
  s += `<rect width="${W}" height="46" y="0" fill="#c98a4c"/>` + line('M0 46H1080', INK, 8);
  s += windowPane(330, 500, 420, 560);
  s += shape('M300 470H780V560Q750 610 720 560Q690 610 660 560Q630 610 600 560Q570 610 540 560Q510 610 480 560Q450 610 420 560Q390 610 360 560Q330 610 300 560z', '#f7a9a0', { sh: '#e48b83', hi: '#ffd6cf', in: [340, 420, 500, 580, 660, 740].map((x) => `<rect x="${x - 40}" y="460" width="40" height="170" fill="#fff3e6" opacity=".75"/>`).join('') });
  s += pottedHerb(430, 976, 0.72) + pottedHerb(650, 976, 0.66);
  for (const y of [760, 1010]) { s += shape(R(20, y, 280, 34, 10), '#dc9c58', { sh: '#b9763c', hi: '#f3c98d' }) + shape(R(780, y, 280, 34, 10), '#dc9c58', { sh: '#b9763c', hi: '#f3c98d' }); }
  s += jar(44, 650, 72, 108, '#f2b8b5') + jar(136, 624, 72, 134, '#f6d98a') + jar(224, 662, 62, 96, '#8cc26a') + jar(40, 894, 84, 114, '#eab06b') + pottedHerb(214, 916, 0.8);
  s += pottedHerb(860, 666, 0.8) + jar(960, 650, 72, 108, '#ef7d72') + jar(800, 886, 74, 122, '#a7d3e3') + jar(890, 906, 66, 102, '#fff6e0') + jar(974, 880, 72, 128, '#c98a62');
  s += line('M40 1120H300M780 1120H1040', INK, 20) + line('M40 1120H300M780 1120H1040', '#c9c9dc', 10);
  s += use('spatula', 84, 1262, 92) + use('ladle', 170, 1280, 88) + use('whisk', 254, 1268, 84) + use('pan', 856, 1282, 190) + use('masher', 990, 1262, 90);
  s += `<rect y="1400" width="${W}" height="170" fill="#c7e3cb"/>`; for (let x = 0; x < W; x += 90) for (const y of [1400, 1485]) s += fill(R(x + 5, y + 5, 80, 75, 10), (x / 90 + y) % 2 ? '#d9eeda' : '#b7d8bd');
  s += line('M0 1400H1080', INK, 7) + pendant(190, 260) + pendant(890, 260);
  return s + vignette(0.12);
})(), BG);
/** Counter in front of the capybara. */
sprite('kitchen_front', W, 860, (() => {
  let s = shape(R(-30, 40, 1140, 110, 20), '#f8e6c8', { sh: '#e2c299', hi: '#fff', sw: 8 }) + `<rect y="150" width="${W}" height="720" fill="#8fb99a"/><rect y="150" width="${W}" height="30" fill="${INK}" opacity=".2"/>`;
  for (let i = 0; i < 3; i++) s += shape(R(24 + i * 352, 196, 328, 640, 26), '#a9cfb1', { sh: '#86b392', hi: '#d5ebd6' }) + shape(R(60 + i * 352, 236, 256, 560, 20), '#b9dac0', { sh: '#97c2a2', sw: 5, ink: '#6da07b' }) + shape(R(160 + i * 352, 210, 56, 22, 11), '#f6c04d', { sh: '#d9962f', sw: 5 });
  return s;
})(), { texture: 0.7 });

/** Dining room behind the serving table. */
sprite('bg_dining', W, H, (() => {
  let s = `<rect width="${W}" height="${H}" fill="#f7cfa0"/><rect width="${W}" height="200" fill="#b9763c"/>`;
  for (let i = 0; i < 5; i++) s += shape(R(i * 260 - 60, -20, 70, 240, 0), '#c98a4c', { sh: '#a9683a' });
  s += shape(R(-20, 196, 1120, 60, 0), '#dc9c58', { sh: '#b9763c' });
  s += windowPane(60, 480, 340, 640) + windowPane(680, 480, 340, 640);
  s += [[60, 1], [400, -1], [680, 1], [1020, -1]].map(([x, d]) => shape(`M${x - 40 * d} 440H${x + 96 * d}Q${x + 80 * d} 700 ${x + 6 * d} 860Q${x + 40 * d} 1000 ${x + 30 * d} 1160H${x - 40 * d}z`, '#ef9d92', { sh: '#d47d74', hi: '#ffcfc6' })).join('');
  s += pendant(270, 330) + pendant(810, 330) + shape(R(464, 560, 152, 190, 14), '#dc9c58', { sh: '#b9763c' }) + shape(R(486, 582, 108, 146, 8), '#fff6e0', { sw: 5 }) + use('ui_heart', 540, 652, 78);
  s += `<rect y="1200" width="${W}" height="520" fill="#c98a4c"/>`; for (let i = 0; i < 7; i++) s += shape(R(i * 160 - 10, 1220, 146, 500, 10), '#d8995a', { sh: '#b9763c', sw: 5, ink: '#8d5b3f' });
  return `<g opacity=".94">${s}</g>` + `<rect width="${W}" height="${H}" fill="#ffe7bd" opacity=".34"/>` + vignette(0.3);
})(), BG);
sprite('table_front', W, 1240, (() => {
  let s = `<rect y="560" width="${W}" height="700" fill="#8a5a3c"/>`; for (let i = 0; i < 6; i++) s += line(`M${i * 216} 560L${i * 236 - 60} 1240`, '#6e432e', 7, 0.7);
  s += shape(R(40, 540, 130, 720, 10), '#b9763c', { sh: '#8d5b3f' }) + shape(R(910, 540, 130, 720, 10), '#b9763c', { sh: '#8d5b3f' }) + shape(R(-20, 20, 1120, 500, 6), '#e2a868', { sh: '#c88a4a', off: [0, -16], sw: 8, in: Array.from({ length: 5 }, (_, i) => line(`M${-40 + i * 60} ${90 + i * 88}Q${380 + i * 40} ${60 + i * 92} ${700 + i * 90} ${96 + i * 86}`, '#c88a4a', 6, 0.7)).join('') }) + shape(R(-20, 500, 1120, 80, 10), '#dc9c58', { sh: '#b9763c', sw: 8 });
  return s;
})(), { texture: 0.6 });
sprite('cloth', W, 560, (() => {
  let c = ''; for (let i = 0; i < 12; i += 2) c += `<rect x="${i * 96}" y="0" width="96" height="560" fill="#f3a79c" opacity=".5"/>`; for (let i = 0; i < 6; i += 2) c += `<rect y="${30 + i * 96}" width="1100" height="96" fill="#f3a79c" opacity=".5"/>`;
  return shape('M-20 20H1100V500Q1060 552 1010 500Q960 552 910 500Q860 552 810 500Q760 552 710 500Q660 552 610 500Q560 552 510 500Q460 552 410 500Q360 552 310 500Q260 552 210 500Q160 552 110 500Q60 552 10 500L-20 500z', '#fdeee2', { sw: 8, in: c });
})(), { texture: 0.6 });
sprite('cloth_roll', 130, 600, shape(R(12, 14, 106, 560, 40), '#fdeee2', { sh: '#e8c8b8', hi: '#fff', off: [-16, 0], in: [0, 2, 4].map((i) => fill(`M0 ${40 + i * 100}H130V${140 + i * 100}H0z`, '#f3a79c', 0.6)).join('') + fill('M52 0H86V600H52z', '#f3a79c', 0.35) }) + shape(E(65, 548, 50, 26), '#fdeee2', { sh: '#e8c8b8', sw: 6 }) + line('M40 548Q50 530 72 536Q92 546 76 558Q60 562 60 550', '#d98f8d', 6));

/* ───────── recipe book ───────── */
sprite('book', 1040, 1360, (() => {
  let s = shape(R(8, 20, 1024, 1330, 50), '#d9625c', { sh: '#b64a4a', hi: '#ff9a8f', sw: 9 });
  for (const x of [30, 526]) { s += shape(R(x, 60, 484, 1270, 34), '#d9b98a', { sw: 7 }) + shape(R(x, 50, 484, 1262, 34), '#e9cd9f', { sw: 6 }) + shape(R(x, 34, 484, 1262, 34), '#fff6e0', { sh: '#f3dfb8', hi: '#fff', sw: 7 }); }
  const [d, u] = grad([[0, '#c98a4c', 0], [0.5, '#c98a4c', 0.5], [1, '#c98a4c', 0]], { x2: 1, y2: 0 });
  s += d + `<rect x="440" y="40" width="160" height="1250" fill="${u}"/>` + line('M520 34V1300', INK, 7);
  for (let i = 0; i < 8; i++) { const y = 130 + i * 152; s += fill(E(478, y, 15), INK) + fill(E(562, y, 15), INK) + line(`M478 ${y}Q520 ${y - 48} 562 ${y}`, INK, 26) + line(`M478 ${y}Q520 ${y - 48} 562 ${y}`, '#dfe0ec', 13); }
  return s;
})(), { texture: 0.7 });
const flower = (x, y, r, c, sh) => Array.from({ length: 6 }, (_, i) => g(`translate(${x} ${y}) rotate(${i * 60})`, shape(E(r * 0.62, 0, r * 0.5, r * 0.34), c, { sh, sw: 5 }))).join('') + shape(E(x, y, r * 0.3), '#ffd34f', { sh: '#f0a52c', sw: 5 });
sprite('flowers', 560, 262, g('translate(20 0)', [[90, 150, -100], [180, 110, -140], [300, 120, -60], [400, 140, -90], [460, 170, -20], [40, 180, 190]].map(([x, y, r], i) => vleaf(x, y, r, 0.8, i % 2 ? '#8cc26a' : '#a3d27c')).join('') + flower(110, 160, 76, '#ffc2c4', '#f29da4') + flower(250, 150, 86, '#ef8d8d', '#d66f73') + flower(390, 168, 72, '#fff', '#f3cbd0')));
sprite('mitt', 380, 420, shape(S([[110, 400], [96, 270], [40, 220], [30, 150], [80, 130], [120, 170], [130, 80], [200, 24], [290, 50], [330, 150], [310, 280], [296, 400]]), '#7db2c8', { sh: '#5a93ab', hi: '#bfe4f1', in: line('M60 60L340 340M160 0L400 240M0 160L260 420M340 60L60 340M400 180L160 420M240 0L0 240', '#a7d3e3', 6, 0.8) }) + shape(R(84, 350, 226, 62, 22), '#fff3e6', { sh: '#ead3b7' }));
sprite('clipboard', 780, 1000, shape(R(12, 80, 756, 904, 54), '#dc9c58', { sh: '#b9763c', hi: '#f7cf93', sw: 9 }) + g('rotate(1.4 390 500)', shape(R(62, 150, 660, 780, 22), '#f3dfb8', { sw: 6 })) + shape(R(60, 140, 660, 784, 22), '#fff6e0', { sh: '#f3dfb8', hi: '#fff', sw: 7 }) + shape(R(240, 60, 300, 100, 26), '#c9c9dc', { sh: '#8f8fa6', hi: '#fff' }) + shape(S([[330, 76], [330, 30], [390, 8], [450, 30], [450, 76]]), '#c9c9dc', { sh: '#8f8fa6', hi: '#fff' }) + shape(E(390, 46, 20), '#8d5b3f', { sw: 6 }), { texture: 0.7 });
sprite('logo_plank', 860, 330, line('M180 -10V60M680 -10V60', INK, 20) + line('M180 -10V60M680 -10V60', '#dc9c58', 9) + shape(S([[30, 60], [220, 40], [430, 34], [640, 40], [830, 60], [842, 180], [828, 294], [640, 310], [430, 316], [220, 310], [32, 294], [18, 180]]), '#eab06b', { sh: '#c98a4c', hi: '#f9d59c', sw: 9, in: line('M60 130Q300 104 560 128T820 120M40 230Q240 250 460 226T820 244', '#c98a4c', 6, 0.5) }));
