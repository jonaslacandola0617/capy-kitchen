import { ART, type ArtName } from './artManifest';
import dishData from './dishes.json';
import { Ease, hash, lerp, type V } from './engine/math';
import { Scene } from './engine/scene';
import type { Prop, PropOpts, Slot } from './engine/types';
import { cutting, washing } from './voice';

/**
 * Every builder sets one table in a 1080 x 1920 play area. HUD covers y < 200 and, on short
 * screens, the bottom-left corner (x < 330, y > 1740), so nothing interactive lives there.
 */
export interface SceneDef { name: string; build: (s: Scene) => void;
  /** Top and bottom of the part of the table that is used. Wide screens zoom in on it. */
  box: readonly [number, number] }
const BOX = {
  garden: [430, 1760], prep: [178, 1480], toaster: [225, 1600], pan: [310, 1720], season: [370, 1610], pot: [310, 1670], mix: [300, 1670], toss: [320, 1700],
  griddle: [320, 1650], roll: [280, 1560], slice: [360, 1700], blend: [178, 1620], plate: [225, 1660], serve: [270, 1800],
} as const;
const def = (name: keyof typeof BOX, build: (s: Scene) => void): SceneDef => ({ name, build, box: BOX[name] });

/* ───────── tools ───────── */
const TOOLS = {
  oil: { tip: [0, -0.47], tilt: -128 }, pepper: { tip: [0, -0.42], tilt: -158 }, spoon: { tip: [-0.32, 0], tilt: -24 }, spatula: { tip: [0, -0.28], tilt: 0 },
  tongs: { tip: [-0.42, 0], tilt: 0 }, ladle: { tip: [0, -0.32], tilt: -18 }, whisk: { tip: [0, -0.34], tilt: 0 }, knife: { tip: [0, -0.1], tilt: 0 },
  jug_water: { tip: [-0.42, -0.4], tilt: -62 }, jug_batter: { tip: [-0.42, -0.4], tilt: -58 }, milk: { tip: [0, -0.46], tilt: -122 }, flour: { tip: [0, -0.42], tilt: -132 },
  honey: { tip: [0, -0.4], tilt: -128 }, mayo: { tip: [0, -0.46], tilt: -150 }, jug_juice: { tip: [-0.42, -0.4], tilt: -58 }, corn_can_open: { tip: [0, -0.36], tilt: -112 }, wood_spoon: { tip: [0, -0.3], tilt: 0 }, blender_jar: { tip: [-0.36, -0.42], tilt: -66 },
} as const satisfies Partial<Record<ArtName, { tip: readonly [number, number]; tilt: number }>>;
type ToolName = keyof typeof TOOLS;
function tool(s: Scene, art: ToolName, x: number, y: number, w: number, o: PropOpts = {}) {
  const [tx, ty] = TOOLS[art].tip;
  return s.add(art, art, x, y, w, { drag: true, z: 40, tip: { x: tx, y: ty }, ...o });
}
/** The one place in front of the player where the next ingredient always appears. */
const HERE: V = { x: 540, y: 1410 };
const tilt = (t: ToolName) => TOOLS[t].tilt;

const steamFrom = (s: Scene, at: V, spread = 160) => { let t = 0; return (dt: number) => { if ((t += dt) > 0.24) { t = 0; s.fx.steam(at, spread); } }; };

/* ───────── 1. garden ───────── */
type Crop = 'lettuce' | 'carrot' | 'onion' | 'potato' | 'broccoli' | 'scallion' | 'mushroom' | 'tomato' | 'cucumber' | 'strawberry';
const TALL: Partial<Record<Crop, true>> = { tomato: true, cucumber: true, strawberry: true };

export const garden = (...crops: { crop: Crop; n: number }[]) =>
  def('garden', (s) => {
    const field = !crops.some((c) => TALL[c.crop]);
    s.bg = field ? 'bg_field' : 'bg_garden';
    const picks = ({ crop, n }: { crop: Crop; n: number }) => Array.from({ length: n }, (_, i) => `${crop}${i}`);
    // One crop at a time: the next plant arrives when the sack of the first one is full.
    crops.forEach(({ crop, n }, c) => {
      const x = 540, sack = `sack_${crop}`, sackX = 540, sackY = 1590, from = s.props.length;
      s.add(`${sack}_back`, 'sack_back', sackX, sackY, 330, { z: 30, flat: true });
      s.add(sack, 'sack_front', sackX, sackY, 330, { z: 50, zone: { dx: 0, dy: -0.1, rx: 0.5, ry: 0.5 } });
      s.add(`${sack}_tag`, crop, sackX, sackY + 40, ART[crop][0] > 300 ? 170 : 128, { z: 51, flat: true, dirt: 0 });
      const spots: { x: number; y: number; w: number; rot?: number; soil?: boolean; art?: ArtName }[] = [];
      if (crop === 'tomato') {
        s.add('vine', 'plant_tomato', x, 900, 560, { z: 5 });
        spots.push({ x: x - 138, y: 670, w: 190 }, { x: x + 142, y: 820, w: 196 }, { x: x - 112, y: 1075, w: 200 });
        for (const [i, [dx, dy]] of [[156, 550], [140, 1145]].entries()) {
          const g = s.add(`green${i}`, 'tomato_green', x + dx, dy, 140, { drag: true, food: true, z: 21 });
          s.settle(g);
        }
      } else if (crop === 'cucumber') {
        s.add('trellis', 'trellis', x, 900, 620, { z: 5 });
        spots.push({ x: x - 120, y: 640, w: 310, rot: 78 }, { x: x + 110, y: 860, w: 320, rot: 96 }, { x: x - 100, y: 1130, w: 310, rot: 84 });
      } else if (crop === 'strawberry') {
        s.add('bush', 'berry_bush', x, 1070, 900, { z: 5 });
        for (const [dx, dy] of [[-290, 1080], [-120, 950], [60, 1110], [190, 940], [310, 1130]]) spots.push({ x: x + dx, y: dy, w: 140 });
      } else {
        // A zig-zag row on the field, or one short row beside a tall plant.
        const buried = crop === 'carrot' || crop === 'onion' || crop === 'potato' || crop === 'scallion';
        const w = { lettuce: 380, carrot: 380, scallion: 380, broccoli: 280, onion: 250, potato: 300, mushroom: 230 }[crop as string] ?? 240;
        for (let i = 0; i < n; i++) {
          const px = x + (i - (n - 1) / 2) * 325, py = 1010 + (i % 2) * 210;
          spots.push({ x: px, y: py, w, rot: ART[crop][0] > 300 && crop !== 'potato' ? -90 : 0, soil: buried });
        }
      }
      spots.slice(0, n).forEach((p, i) => {
        const id = `${crop}${i}`;
        const tall = p.rot ? p.w : (p.w * ART[crop][1]) / ART[crop][0], ground = p.y + tall * (p.soil ? 0.12 : 0.38);
        const planted = !TALL[crop];
        const it = s.add(id, crop, p.x, p.y, p.w, { drag: !planted, food: true, z: 20 + i, rot: p.rot ?? 0, holdRot: 0, dirt: TALL[crop] ? 0 : 0.5, clipY: p.soil ? ground : null });
        if (!TALL[crop]) {
          s.add(`hole${id}`, 'hole', p.x, ground + 8, 220, { z: 8, flat: true });
          const m = s.add(`mound${id}`, 'mound', p.x, ground + 8, 270, { z: 28, flat: true });
// First tug it out of the soil, then carry it to the sack.
          s.tap(`pull_${id}`, {
            on: id, sfx: 'pluck', done: () => {
              it.clipY = null;
              it.drag = true;
              s.fx.burst('crumb', { x: p.x, y: ground }, 14, '#8d5638');
              s.tween(m, { a: 0 }, 0.2);
              const y = p.y - tall * 0.16;
              it.home.y = y;
              s.moveTo(it, { y: p.y - tall * 0.62 }, 0.16, () => s.moveTo(it, { y }, 0.2, undefined, Ease.in));
            },
          });
        } else it.onPick = () => { s.onSfx('pluck'); s.fx.burst('crumb', p, 6, '#8cc26a'); };
        s.drag(id, {
          item: id, to: sack, needs: planted ? [`pull_${id}`] : [], sfx: 'place', at: () => ({ x: sackX + (i - (n - 1) / 2) * 62, y: sackY - 96, w: p.w * 0.62, rot: -20 + i * 18, z: 35 + i }),
          done: () => { s.pop(s.get(sack), 0.06); s.fx.burst('star', { x: sackX, y: sackY - 140 }, 3, '#ffe08a'); },
        });
      });
      s.stage({ show: s.props.slice(from).map((p) => p.id), after: c ? picks(crops[c - 1]) : [], until: c < crops.length - 1 ? picks(crops[c]) : undefined });
    });
    s.auto('cheer', { needs: crops.flatMap(picks), run: (done) => { s.react('love'); done(); } });
  });

/* ───────── 2. sink + chopping board ───────── */
interface Veg { art?: ArtName; w: number; cut?: ArtName; n?: number; end?: ArtName; ends?: number; icon: ArtName; juice?: string; rot?: number }
const VEG = {
  cucumber: { w: 380, cut: 'cucumber_cut', n: 5, end: 'cucumber_end', ends: 2, icon: 'cucumber_slice' },
  tomato: { w: 270, cut: 'tomato_cut', n: 4, end: 'tomato_end', ends: 1, icon: 'tomato_slice', juice: '#f58268' },
  carrot: { w: 400, cut: 'carrot_cut', n: 5, end: 'carrot_end', ends: 1, icon: 'carrot_slice', juice: '#ffb469' },
  lettuce: { w: 340, cut: 'lettuce_cut', n: 3, end: 'lettuce_end', ends: 1, icon: 'lettuce_leaf' },
  mushroom: { w: 250, cut: 'mushroom_cut', n: 4, icon: 'mushroom_slice', juice: '#f3e2c6' },
  potato: { w: 310, cut: 'potato_cut', n: 5, icon: 'potato_cut', juice: '#f6e3a0' },
  strawberry: { w: 220, cut: 'strawberry_cut', n: 3, end: 'strawberry_end', ends: 1, icon: 'strawberry_slice', juice: '#ff9aa0' },
  banana: { w: 360, cut: 'banana_cut', n: 5, icon: 'banana_slice', juice: '#fff0b8' },
  starfruit: { w: 320, cut: 'starfruit_cut', n: 4, icon: 'starfruit_slice', juice: '#ffe08a' },
  broccoli: { w: 260, cut: 'broccoli_cut', n: 3, icon: 'floret' },
  onion: { w: 250, cut: 'onion_cut', n: 4, end: 'onion_end', ends: 1, icon: 'onion_cut', juice: '#f2dff0' },
  scallion: { w: 400, cut: 'scallion_cut', n: 6, icon: 'scallion_bits' },
  blueberries: { w: 210, icon: 'blueberries' },
  bell_pepper: { w: 250, cut: 'pepper_dice', n: 5, end: 'pepper_end', ends: 1, icon: 'bell_pepper', juice: '#ffdb86' },
  cucumber_diced: { art: 'cucumber', w: 380, cut: 'cucumber_dice', n: 6, end: 'cucumber_end', ends: 2, icon: 'cucumber' },
  tomato_diced: { art: 'tomato', w: 270, cut: 'tomato_dice', n: 5, end: 'tomato_end', ends: 1, icon: 'tomato', juice: '#f58268' },
} satisfies Record<string, Veg>;
type VegName = keyof typeof VEG;

/** The ends that are cut off have to be picked up by small fingers. */
const SCRAP = 150;

const drawWater = (level: () => number) => (c: CanvasRenderingContext2D, p: Prop, t: number) => {
  const k = level();
  if (k <= 0.01) return;
  const w = p.w, h = 330;
  c.globalAlpha *= 0.72 * Math.min(1, k * 1.4);
  c.fillStyle = '#7fcdea';
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 40);
  c.fill();
  c.clip();
  c.strokeStyle = '#e8fbff';
  c.lineWidth = 7;
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = -w / 2 + ((hash(i) * w + t * (14 + i * 4)) % w), y = -h / 2 + 40 + hash(i + 9) * (h - 70);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 26, y - 14 + Math.sin(t * 2 + i) * 6, x + 58, y);
    c.stroke();
  }
};

export const prep = (...list: VegName[]) =>
  def('prep', (s) => {
    s.bg = 'bg_counter';
    let level = 0, flowing = false;
    s.add('sink', 'sink', 540, 500, 1010, { z: 1, flat: true });
    s.add('drain', 'drain', 640, 545, 92, { z: 2, flat: true });
    s.add('water', null, 493, 498, 722, { z: 6, flat: true, draw: drawWater(() => level) });
    s.add('basket', 'basket', 226, 500, 300, { z: 7 });
    s.add('flow', null, 592, 415, 10, {
      z: 8, flat: true, draw: (c, _p, t) => {
        if (!flowing) return;
        c.fillStyle = '#a9def2';
        c.beginPath();
        c.roundRect(-15 + Math.sin(t * 40) * 2, -132, 30, 262, 14);
        c.fill();
        c.fillStyle = '#e8fbff';
        c.fillRect(-7, -124, 6, 240);
      },
    });
    s.add('faucet', 'faucet', 640, 322, 160, { z: 9 });
    s.add('tap', 'tap_knob', 962, 332, 132, { z: 9 });
    s.add('plug', 'plug', 962, 482, 132, { drag: true, z: 9 });
    s.add('board', 'board', 352, 1005, 640, { z: 3 });
    s.add('bin', 'bin', 928, 900, 284, { z: 3, zone: { dx: 0, dy: 0, rx: 0.5, ry: 0.7 } });
    s.add('bin_front', 'bin_front', 935, 900, 262, { z: 36, flat: true });

    s.drag('plug', { item: 'plug', to: 'drain', at: () => ({ x: 640, y: 543 }), strict: false, sfx: 'tap', done: (p) => { p.z = 3; } });
    s.tap('faucet', { on: 'tap', needs: ['plug'], sfx: 'knob', done: () => { flowing = true; s.onSfx('waterOn'); s.tween(s.get('tap'), { rot: 90 }, 0.3); } });
    s.wait('fill', {
      needs: ['faucet'], time: 1.4, onP: (p) => { level = p; if (Math.random() < 0.3) s.fx.spawn('ring', { x: 592, y: 548 }, { size: 60, life: 0.6 }); },
      done: () => { flowing = false; s.onSfx('waterOff'); s.tween(s.get('tap'), { rot: 0 }, 0.3); },
    });

    const first = list.find((q) => (VEG[q] as Veg).cut);
    if (first) tool(s, 'knife', 738, 990, 134, { z: 30 });
    // Each vegetable goes all the way from the basket to its plate before the next one comes out.
    let prev = ['fill'];
    list.forEach((name, i) => {
      const v: Veg = VEG[name];
      const plate = `dish_${name}`, plateX = 884, plateY = 1300, plateW = 310;
      s.add(plate, 'plate_side', plateX, plateY, plateW, { z: 3, zone: { dx: 0, dy: -0.03, rx: 0.46, ry: 0.5 } });
      const ghost = s.add(`ghost_${name}`, v.icon, plateX, plateY - 14, plateW * 0.42, { z: 4, ghost: true, flat: true });
      const art: ArtName = v.art ?? (name as ArtName);
      const p = s.add(name, art, 226, 490, Math.min(v.w * 0.8, 260), { drag: true, food: true, z: 10 + i, dirt: 1, rot: ART[art][0] > 300 ? -50 : -8, holdRot: 0 });
      s.drag(`wash_${name}`, { item: name, to: { x: 640, y: 540, rx: 250, ry: 160 }, strict: false, needs: prev, keep: true, sfx: 'splash', at: { x: 620, y: 530, rot: -6, z: 10 }, done: () => { p.bob = 1; s.fx.burst('drop', p, 10, '#bfeaf8'); s.fx.spawn('ring', p, { size: 130, life: 0.7 }); } });
      s.wait(`soak_${name}`, {
        needs: [`wash_${name}`], time: 1.1, say: washing(art),
        onP: (k) => { p.dirt = 1 - k; if (Math.random() < 0.25) s.fx.spawn('bubble', { x: p.x + (Math.random() - 0.5) * 120, y: p.y + (Math.random() - 0.5) * 80 }, { vy: -50, size: 12 + Math.random() * 14, life: 0.8 }); },
        done: () => { s.onSfx('clean'); s.fx.burst('star', p, 5, '#fff6c9', 0.7); s.pop(p); },
      });
      let ready = [`soak_${name}`];
      const trash: string[] = [];
      if (v.cut) {
        s.drag(`board_${name}`, { item: name, to: 'board', strict: false, needs: ready, at: { x: 336, y: 990, w: v.w, rot: 0, z: 20 }, done: () => { p.bob = 0; p.drag = false; } });
        const ends = v.end ? v.ends ?? 1 : 0;
        s.cut(`cut_${name}`, {
          veg: name, art: v.cut, n: v.n! * 2, needs: [`board_${name}`], juice: v.juice, say: cutting(art),
          done: () => {
            p.drag = true;
            for (let e = 0; e < ends; e++) {
              const q = s.get(`scrap_${name}${e}`);
              q.hidden = false;
              q.x = p.x + (e ? -1 : 1) * p.w * 0.45;
              q.y = p.y;
              q.home = { x: e ? 112 : 590, y: 1172, rot: e ? -30 : 24, w: SCRAP, z: 32 };
              s.goHome(q);
            }
          },
        });
        for (let e = 0; e < ends; e++) {
          const q = s.add(`scrap_${name}${e}`, v.end!, 540, 1000, SCRAP, { drag: true, hidden: true, z: 32 });
          trash.push(`trash_${name}${e}`);
          s.drag(`trash_${name}${e}`, { item: q.id, to: 'bin', strict: false, needs: [`cut_${name}`], sfx: 'trash', at: { x: 900, y: 896, w: 90, z: 34 }, dur: 0.16, done: () => s.tween(q, { y: 940, a: 0 }, 0.3, { ease: Ease.in, done: () => { q.hidden = true; } }) });
        }
        ready = [`cut_${name}`];
      }
      s.drag(`plate_${name}`, { item: name, to: plate, needs: ready, at: () => ({ x: plateX, y: plateY - 18, w: Math.min(plateW * 0.68, p.w), rot: 0, z: 12 }), done: () => { ghost.hidden = true; s.react('love'); s.fx.burst('heart', { x: plateX, y: plateY - 30 }, 4, '#ff8f9c', 0.7); } });
      const finished = [`plate_${name}`, ...trash];
      s.stage({ show: [name], after: prev });
      s.stage({ show: [plate, ghost.id], after: ready, until: finished, clear: [plate, name] });
      prev = finished;
    });
    if (first) s.stage({ show: ['knife'], after: [`board_${first}`] });
    s.tap('unplug', {
      on: 'plug', needs: prev, sfx: 'glug', done: () => {
        const water = { k: 1 }, p = s.get('plug');
        s.tween(water, { k: 0 }, 0.9);
        s.moveTo(p, { x: 962, y: 482 }, 0.4, undefined, Ease.back);
        s.react('love');
        for (let i = 0; i < 6; i++) s.after(i * 0.13, () => { level = water.k; s.fx.spawn('ring', { x: 640, y: 545 }, { size: 150 - i * 20, life: 0.5 }); });
        s.after(0.95, () => { level = 0; });
      },
    });
  });

/* ───────── 3. toaster ───────── */
export const toaster = (rounds = 1) =>
  def('toaster', (s) => {
    s.bg = 'bg_gingham';
    const X = 540, Y = 720, W = 540, k = W / 440;
    s.add('toaster', 'toaster', X, Y, W, { z: 5 });
    const slotY = [128, 250].map((v) => Y + (v - 305) * k);
    s.add('lever', 'lever', X, Y + (424 - 305) * k, 150, { z: 30, zone: { dx: 0, dy: 0, rx: 0.6, ry: 0.8 } });
    s.add('bread_plate', 'plate', 270, 1420, 420, { z: 2 });
    s.add('tray', 'tray_rect', 780, 1420, 480, { z: 2 });
    const leverY = s.get('lever').y;
    const total = rounds * 2;
    for (let i = total - 1; i >= 0; i--) s.add(`bread${i}`, 'bread', 262 + (i % 2) * 24, 1430 - (total - 1 - i) * 26, 270, { drag: true, food: true, z: 20 + (total - i), rot: -6 + i * 5, holdRot: 0 });
    for (let r = 0; r < rounds; r++) {
      const mine = [r * 2, r * 2 + 1], prev = r ? [`out${r * 2 - 1}`, `out${r * 2 - 2}`] : [];
      const slots: Slot[] = slotY.map((y, j) => ({ x: X, y: y - 80, w: 330, rot: 0, z: 10 + j, rx: 210, ry: 120 }));
      for (const i of mine) {
        const b = s.get(`bread${i}`);
        s.drag(`in${i}`, { item: b.id, slots, strict: false, needs: prev, sfx: 'place', done: () => { b.clipY = b.y + 80; } });
      }
      const breads = () => mine.map((i) => s.get(`bread${i}`));
      const rest: number[] = [];
      s.swipe(`push${r}`, { on: 'lever', by: { x: 0, y: 118 }, back: true, needs: mine.map((i) => `in${i}`), onP: (p) => { s.get('lever').y = leverY + p * 116; breads().forEach((b, j) => { rest[j] ??= b.clipY! - 80; b.y = rest[j] + p * 190; }); }, done: () => s.onSfx('sizzleOn') });
      s.wait(`toast${r}`, {
        needs: [`push${r}`], time: 3.2, say: 'toasting', at: { x: 900, y: 420 }, onP: (() => { const st = steamFrom(s, { x: X, y: Y - 260 }, 260); return (_p: number, dt: number) => st(dt); })(),
        done: () => {
          s.onSfx('sizzleOff');
          s.tween(s.get('lever'), { y: leverY }, 0.18, { ease: Ease.back });
          breads().forEach((b, j) => { b.art = 'toast'; s.tween(b, { y: rest[j] - 34 }, 0.45, { ease: Ease.back }); b.drag = true; b.onPick = () => { b.clipY = null; }; b.home = { x: b.x, y: rest[j] - 34, rot: 0, w: b.w, z: b.z }; });
          s.react('love');
          s.fx.burst('star', { x: X, y: Y - 300 }, 6, '#ffe08a');
        },
      });
      for (const i of mine) s.drag(`out${i}`, { item: `bread${i}`, to: 'tray', needs: [`toast${r}`], at: { x: 700 + (i % 2) * 150, y: 1410 - r * 34, w: 220, rot: -8 + (i % 2) * 14, z: 40 + i } });
    }
  });

/* ───────── stove helpers ───────── */
const HOB = { x: 650, y: 670 };
function stove(s: Scene) {
  s.bg = 'bg_tile';
  s.add('stove', 'stove', 650, 760, 720, { z: 1 });
  s.add('glow', 'stove_glow', HOB.x, HOB.y, 624, { z: 2, a: 0, flat: true });
  s.add('knob', 'knob_off', 890, 1043, 146, { z: 4, flat: true });
}
const power = (s: Scene, id: string, on: boolean, needs: string[]) =>
  s.tap(id, { on: 'knob', needs, sfx: 'knob', done: () => { s.get('knob').art = on ? 'knob_on' : 'knob_off'; s.tween(s.get('glow'), { a: on ? 1 : 0 }, 0.5); } });

function panOnHob(s: Scene) {
  s.add('pan', 'pan', 165, 520, 320, { drag: true, z: 6, zone: { dx: 0, dy: -0.136, rx: 0.42, ry: 0.3 } });
  s.drag('pan', { item: 'pan', to: { ...HOB, rx: 220, ry: 220 }, strict: false, sfx: 'knife', at: { x: 650, y: 760, w: 480, z: 6 } });
}

/* ───────── 4. frying pan ───────── */
export interface FryItem { raw: ArtName; cooked: ArtName; w: number; n?: number; flip?: boolean; time?: number }
const crack = (s: Scene, egg: Prop, k: number, shellAt: V) => {
  s.onSfx('crack');
  s.fx.burst('crumb', egg, 8, '#fbe3cd');
  for (const [j, side] of (['shell_l', 'shell_r'] as const).entries()) {
    const sh = s.add(`${egg.id}_${side}`, side, egg.x + (j ? 40 : -40), egg.y - 40, 100, { z: 60 });
    s.tween(sh, { x: shellAt.x + (j ? 26 : -26) + k * 14, y: shellAt.y - k * 16, rot: j ? 40 : -34, w: 82 }, 0.55, { ease: Ease.inOut, done: () => { sh.z = 8 + k; } });
  }
};
export const fry = (items: FryItem[], extras: ArtName[] = [], toolArt: 'spatula' | 'tongs' = 'spatula') =>
  def('pan', (s) => {
    stove(s);
    panOnHob(s);
    const all = items.flatMap((it, a) => Array.from({ length: it.n ?? 1 }, (_, b) => ({ ...it, id: `food${a}_${b}`, a, b, of: it.n ?? 1 })));
    const SIDE: V = { x: 250, y: 1480 };
    tool(s, 'oil', 180, 1440, 190);
    tool(s, toolArt, toolArt === 'tongs' ? 530 : 555, toolArt === 'tongs' ? 1668 : 1430, toolArt === 'tongs' ? 330 : 150);
    s.add('out_tray', 'plate', 840, 1480, 420, { z: 3 });
    const film = s.add('film', 'fx_oil', HOB.x, HOB.y, 330, { z: 7, a: 0, flat: true });
    power(s, 'on', true, ['pan']);
    s.use('oil', { tool: 'oil', over: 'pan', tilt: tilt('oil'), needs: ['on'], stream: { color: '#f2b93a', w: 13 }, sfx: 'glug', time: 1, onP: (p) => { film.a = p; film.s = 0.5 + p * 0.5; }, done: () => s.onSfx('sizzle') });
    s.stage({ show: ['oil'], after: ['on'], until: ['oil'] });
    s.stage({ show: [toolArt, 'out_tray'], after: all.filter((q) => !q.a).map((q) => `add_${q.id}`) });
    let cooking = 0;
    const heat = (d: number) => { const was = cooking; cooking += d; if (!was && cooking) s.onSfx('sizzleOn'); if (was && !cooking) s.onSfx('sizzleOff'); };
    const lifts: string[] = [];
    // One kind of food at a time: it goes in, cooks and comes out before the next kind is on the table.
    let prev = ['oil'];
    items.forEach((kind, a) => {
      const group = all.filter((q) => q.a === a), adds = group.map((q) => `add_${q.id}`), needs = prev;
      const egg = kind.raw === 'egg', tray = `raw_tray${a}`, spots: V[] = group.length === 1 ? [{ x: 0, y: 0 }] : [{ x: -86, y: -26 }, { x: 84, y: 38 }];
      s.add(tray, egg ? 'carton' : 'tray_rect', SIDE.x, SIDE.y, egg ? 380 : 400, { z: 3 });
      if (egg) s.add('shell_dish', 'dish_round', 120, 1200, 180, { z: 3 });
      group.forEach((it) => {
        const b = it.b, i = all.indexOf(it), at = { x: HOB.x + spots[b].x, y: HOB.y + spots[b].y };
        const src = egg ? { x: SIDE.x + (b ? 82 : -82), y: SIDE.y - 20 } : { x: SIDE.x + (b - (it.of - 1) / 2) * 140, y: SIDE.y - 10 + (it.of > 1 ? (b ? 20 : -20) : 0) };
        const p = s.add(it.id, it.raw, src.x, src.y, egg ? 124 : Math.min(330, it.w * 0.9), { drag: true, food: true, z: 20 + i, holdRot: 0 });
        s.drag(`add_${it.id}`, { item: it.id, to: 'pan', needs, at: { ...at, w: egg ? 124 : it.w, rot: 0, z: 12 + i }, sfx: egg ? 'tap' : 'sizzle', done: () => { if (egg) { crack(s, p, b, { x: 120, y: 1192 }); p.art = 'egg_raw'; p.w = it.w; p.s = 0.3; s.tween(p, { s: 1 }, 0.35, { ease: Ease.back }); } s.onSfx('sizzle'); heat(1); p.mix = { art: it.cooked, p: 0 }; } });
        const st = steamFrom(s, at, 120), dial = { x: at.x + (it.of > 1 ? 0 : 170), y: at.y - 150 };
        let last = `add_${it.id}`;
        const cook = (id: string, side: 0 | 1) => { s.wait(id, { needs: [last], time: it.time ?? 3, at: dial, say: side ? undefined : 'cooking', onP: (k, dt) => { st(dt); p.mix = { art: it.cooked, p: it.flip ? k * 0.45 + side * 0.55 : k }; } }); last = id; };
        cook(`cook_${it.id}`, 0);
        const done: string[] = [];
        if (it.flip) {
          s.use(`flip_${it.id}`, { tool: toolArt, over: it.id, needs: [last], time: 0.22, tilt: toolArt === 'spatula' ? -20 : 12, sfx: 'flip', done: () => {
            s.tween(p, { sy: 0, s: 1.25 }, 0.14, { done: () => { p.mix = { art: it.cooked, p: 0.55 }; s.tween(p, { sy: 1, s: 1 }, 0.24, { ease: Ease.back, done: () => { s.onSfx('sizzle'); s.fx.burst('drop', p, 8, '#f7d98a', 0.6); } }); } });
          } });
          last = `flip_${it.id}`;
          if (!i) {
            let before = last;
            extras.forEach((e, j) => {
              const id = `extra_${e}`, q = s.add(id, e, SIDE.x, SIDE.y - 6, e === 'butter' ? 150 : 180, { drag: true, food: true, z: 24, holdRot: 0 });
              s.add(`dish_${e}`, 'dish_round', SIDE.x, SIDE.y, 250, { z: 3 });
              const spot = [{ x: -120, y: -110 }, { x: 120, y: 118 }, { x: 118, y: -118 }][j];
              s.drag(id, { item: id, to: 'pan', needs: [before], sfx: 'sizzle', at: { x: HOB.x + spot.x, y: HOB.y + spot.y, w: e === 'butter' ? 104 : 150, z: 30 }, done: () => { s.fx.burst('star', q, 5, '#ffe9a8', 0.6); if (e === 'butter') { const m = s.add('melt', 'fx_butter_melt', q.x, q.y + 6, 60, { z: 11, flat: true }); s.tween(m, { w: 230 }, 2.2); s.tween(q, { w: 62 }, 2.2); } } });
              s.stage({ show: [id, `dish_${e}`], after: [before], until: [id], clear: [`dish_${e}`] });
              done.push(id);
              before = id;
            });
          }
          cook(`cook2_${it.id}`, 1);
        }
        const n = all.length, lift = `lift_${it.id}`;
        s.scoop(lift, { tool: toolArt, item: it.id, to: 'out_tray', needs: [last, ...done], at: { x: 840 + (n > 1 ? (i - (n - 1) / 2) * (n > 2 ? 92 : 150) : 0), y: 1474 + (n > 2 ? (i % 2 ? 40 : -34) : 0), w: Math.min(it.w * (n > 1 ? 0.78 : 0.86), 330), z: 30 + i }, done: () => { heat(-1); p.mix = null; p.art = it.cooked; s.react('love'); s.fx.burst('star', p, 6, '#ffe08a'); } });
        lifts.push(lift);
      });
      s.stage({ show: [tray, ...group.map((q) => q.id), ...(egg ? ['shell_dish'] : [])], after: needs, until: adds, clear: [tray] });
      prev = group.map((q) => `lift_${q.id}`);
    });
    power(s, 'off', false, lifts);
  });

/* ───────── 5. seasoning ───────── */
export const season = (art: ArtName, w = 560) =>
  def('season', (s) => {
    s.bg = 'bg_wood';
    s.add('board', 'board', 540, 720, 940, { z: 1 });
    s.add('meat', art, 510, 700, w, { z: 5, zone: { dx: 0, dy: 0, rx: 0.42, ry: 0.42 } });
    const pep = s.add('fx_pepper', 'fx_pepper', 510, 700, w * 0.62, { z: 7, a: 0, flat: true, sy: 0.66 });
    const salt = s.add('fx_salt', 'fx_salt', 510, 700, w * 0.6, { z: 8, a: 0, flat: true, rot: 70, sy: 0.7 });
    tool(s, 'pepper', HERE.x, HERE.y - 20, 210);
    s.add('salt', 'salt', 330, 1410, 290, { z: 10, zone: { dx: 0, dy: -0.25, rx: 0.42, ry: 0.28 } });
    tool(s, 'spoon', 780, 1410, 370, { rot: 0, holdRot: 0 });
    s.use('pepper', { tool: 'pepper', over: 'meat', mode: 'shake', tilt: tilt('pepper'), time: 1.4, sfx: 'shake', onP: (p, tip) => { pep.a = p; s.fx.sprinkle(tip, '#4b2f27', 80, 8); } });
    s.dip('salt', { tool: 'spoon', from: 'salt', loaded: 'spoon_salt', over: 'meat', needs: ['pepper'], mode: 'shake', tilt: tilt('spoon'), time: 1.3, onP: (p, tip) => { salt.a = p; s.fx.sprinkle(tip, '#ffffff', 80, 8); } });
    s.stage({ show: ['pepper'], after: [], until: ['pepper'] });
    s.stage({ show: ['salt', 'spoon'], after: ['pepper'] });
    s.auto('yum', { needs: ['pepper', 'salt'], run: (done) => { s.react('love'); s.fx.burst('star', { x: 510, y: 700 }, 10, '#ffe08a'); done(); } });
  });

/* ───────── 6. pot ───────── */
export interface PotItem { art: ArtName; piece?: ArtName; n?: number; w?: number }
export const pot = (o: { items: PotItem[]; liquid: 'liquid_soup' | 'liquid_curry' | 'liquid_broth'; flavour?: ArtName; noodles?: boolean }) =>
  def('pot', (s) => {
    stove(s);
    s.add('pot', 'pot', HOB.x, HOB.y + 4, 640, { z: 6, zone: { dx: 0, dy: 0, rx: 0.36, ry: 0.44 } });
    const c = { x: HOB.x, y: HOB.y + 6 };
    const liq = s.add('liquid', 'liquid_water', c.x, c.y, 400, { z: 7, a: 0, flat: true });
    liq.mix = { art: o.liquid, p: 0 };
    tool(s, 'jug_water', HERE.x, HERE.y, 300);
    tool(s, 'ladle', HERE.x, HERE.y, 180);
    s.stage({ show: ['jug_water'], after: [], until: ['water'] });
    s.use('water', { tool: 'jug_water', over: 'pot', tilt: tilt('jug_water'), stream: { color: '#8fd3ee', w: 26 }, time: 1.4, onP: (p) => { liq.a = Math.min(1, p * 1.6); liq.s = 0.55 + p * 0.45; }, done: () => s.onSfx('splash') });
    power(s, 'on', true, ['water']);
    s.wait('heat', { needs: ['on'], time: 0.8 });
    const all: (PotItem & { sauce?: boolean })[] = [...o.items, ...(o.flavour ? [{ art: o.flavour, sauce: true }] : []), ...(o.noodles ? [{ art: 'noodle_nest' as ArtName }] : [])];
    const floats: Prop[] = [];
    const steam = steamFrom(s, { x: c.x, y: c.y - 60 }, 240);
    all.forEach((it, i) => {
      const { x, y } = HERE, needs = [i ? `add${i - 1}` : 'heat'];
      s.add(`dish${i}`, 'dish_round', x, y, 330, { z: 3 });
      const [aw, ah] = ART[it.art];
      const p = s.add(`item${i}`, it.art, x, y - 8, Math.min(250, (215 * aw) / ah), { drag: true, food: true, z: 20 + i, holdRot: 0 });
      s.stage({ show: [`dish${i}`, p.id], after: needs, until: [`add${i}`], clear: [`dish${i}`] });
      s.drag(`add${i}`, {
        item: p.id, to: 'pot', needs, sfx: 'splash', pop: false,
        at: { w: Math.min(180, (150 * aw) / ah), x: c.x + (hash(i + 3) - 0.5) * 150, y: c.y + (hash(i + 7) - 0.5) * 150, z: 12 },
        done: () => {
          s.fx.burst('drop', p, 12, '#d6f3fb');
          s.fx.spawn('ring', p, { size: 190, life: 0.7 });
          if (it.sauce) { s.tween(p, { a: 0, w: 60 }, 1, { done: () => { p.hidden = true; } }); s.tween(liq.mix!, { p: 0.45 }, 1.2); return; }
          if (it.art === 'noodle_nest') { p.art = 'noodles'; p.bob = 1; s.tween(p, { w: 300, x: c.x, y: c.y }, 0.6); floats.push(p); return; }
          p.hidden = true;
          const count = it.n ?? 4;
          for (let j = 0; j < count; j++) {
            const a = hash(i * 7 + j) * 6.28 + j * 2.1, r = 50 + hash(i * 13 + j * 5) * 95;
            const f = s.add(`float${i}_${j}`, it.piece ?? it.art, p.x, p.y, it.w ?? 84, { z: 13 + i + j * 0.1, rot: hash(i + j * 3) * 80 - 40, bob: 1, flat: true });
            f.s = 0.4;
            s.tween(f, { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, s: 1 }, 0.45, { ease: Ease.back });
            floats.push(f);
          }
        },
      });
    });
    const added = all.map((_, i) => `add${i}`);
    let spin = 0;
    s.stage({ show: ['ladle'], after: added, until: ['stir'] });
    s.use('stir', {
      tool: 'ladle', over: 'pot', mode: 'stir', travel: 3000, needs: added, say: 'stirring',
      onP: (p, _tip, dt, moved) => {
        steam(dt);
        spin += moved;
        liq.mix!.p = Math.max(liq.mix!.p, p);
        const da = Math.min(moved, 60) * 0.0035;
        for (const f of floats) { const x = f.x - c.x, y = f.y - c.y; f.x = c.x + x * Math.cos(da) - y * Math.sin(da); f.y = c.y + x * Math.sin(da) + y * Math.cos(da); f.rot += da * 40; }
      },
    });
    s.wait('simmer', { needs: ['stir'], time: 3.4, say: 'cooking', at: { x: 150, y: 330 }, start: () => s.onSfx('sizzleOn'), onP: (_p, dt) => { steam(dt); if (Math.random() < 0.2) s.fx.spawn('bubble', { x: c.x + (Math.random() - 0.5) * 260, y: c.y + (Math.random() - 0.5) * 260 }, { size: 14 + Math.random() * 16, life: 0.5, vy: -20 }); }, done: () => { s.onSfx('sizzleOff'); s.react('yum'); } });
    power(s, 'off', false, ['simmer']);
  });

/* ───────── 7. mixing bowl ───────── */
export const mix = () =>
  def('mix', (s) => {
    s.bg = 'bg_gingham_blue';
    s.add('bowl', 'bowl_mix', 540, 700, 780, { z: 1, zone: { dx: 0, dy: 0, rx: 0.36, ry: 0.36 } });
    const flour = s.add('pile', 'flour_pile', 540, 720, 400, { z: 4, a: 0, flat: true });
    const milk = s.add('pool', 'milk_pool', 540, 720, 520, { z: 3, a: 0, flat: true });
    const batter = s.add('batter', 'batter_mix', 540, 706, 590, { z: 9, a: 0, flat: true });
    tool(s, 'flour', HERE.x, HERE.y, 300);
    s.add('carton', 'carton', HERE.x, HERE.y, 420, { z: 3 });
    tool(s, 'milk', HERE.x, HERE.y, 220);
    tool(s, 'whisk', HERE.x, HERE.y, 180);
    s.add('shell_dish', 'dish_round', 160, 1330, 200, { z: 3 });
    s.use('flour', { tool: 'flour', over: 'bowl', mode: 'shake', tilt: tilt('flour'), time: 1.4, sfx: 'shake', onP: (p, tip) => { flour.a = Math.min(1, p * 2); flour.s = 0.35 + p * 0.65; s.fx.sprinkle(tip, '#fffaf0', 90, 12); } });
    for (const i of [0, 1]) {
      const e = s.add(`egg${i}`, 'egg', HERE.x - 90 + i * 180, HERE.y - 28, 138, { drag: true, food: true, z: 20 + i, holdRot: 0 });
      s.drag(`egg${i}`, { item: e.id, to: 'bowl', needs: ['flour'], sfx: 'tap', at: { x: 450 + i * 190, y: 690 + i * 60, z: 11 }, done: () => { crack(s, e, i, { x: 160, y: 1322 }); e.art = 'egg_yolks'; e.w = 170; e.z = 6; s.pop(e, 0.3); } });
    }
    s.use('milk', { tool: 'milk', over: 'bowl', tilt: tilt('milk'), needs: ['egg0', 'egg1'], stream: { color: '#ffffff', w: 22 }, time: 1.3, onP: (p) => { milk.a = Math.min(1, p * 1.5); milk.s = 0.5 + p * 0.5; } });
    s.stage({ show: ['flour'], after: [], until: ['flour'] });
    s.stage({ show: ['carton', 'egg0', 'egg1', 'shell_dish'], after: ['flour'], until: ['egg0', 'egg1'], clear: ['carton'] });
    s.stage({ show: ['milk'], after: ['egg0', 'egg1'], until: ['milk'] });
    s.stage({ show: ['whisk'], after: ['milk'] });
    s.use('whisk', { tool: 'whisk', over: 'bowl', mode: 'stir', travel: 4200, say: 'mixing', needs: ['egg0', 'egg1', 'milk'], onP: (p) => { batter.a = Math.min(1, p * 1.3); batter.rot = p * 200; }, done: () => { s.react('love'); s.fx.burst('star', { x: 540, y: 700 }, 10, '#ffe08a'); } });
  });

/* ───────── 7b. salad bowl ───────── */
/** Tip every dish into the bowl, open the corn, season, squeeze, toss. One thing at a time, always from the same spot. */
export const toss = (...veg: { art: ArtName; w: number }[]) =>
  def('toss', (s) => {
    s.bg = 'bg_wood';
    const B = { x: 540, y: 660 };
    s.add('bowl', 'bowl_mix', B.x, B.y, 660, { z: 1, zone: { dx: 0, dy: 0, rx: 0.36, ry: 0.36 } });
    const heaps: Prop[] = [], poured: string[] = [];
    const heap = (id: string, art: ArtName, i: number, w: number) => {
      const a = i * 1.257 + 0.6, h = s.add(`heap_${id}`, art, B.x + Math.cos(a) * 108, B.y + Math.sin(a) * 96, w, { z: 4 + i, a: 0, flat: true, rot: i * 40 });
      heaps.push(h);
      return h;
    };
    const fall = (h: Prop) => (p: number) => { h.a = Math.min(1, p * 2); h.s = 0.4 + p * 0.6; };
    veg.forEach((v, i) => {
      const { x, y } = HERE, plate = `plate${i}`, h = heap(v.art, v.art, i, v.w * 1.25);
      s.add(plate, 'dish_round', x, y, 330, { drag: true, z: 20 + i * 2, holdRot: 0 });
      const food = s.add(`veg${i}`, v.art, x, y - 6, v.w * 1.4, { z: 21 + i * 2, flat: true });
      s.attach(food.id, plate);
      s.stage({ show: [plate, food.id], after: poured.slice(-1), until: [`tip${i}`] });
      s.use(`tip${i}`, { tool: plate, over: 'bowl', needs: poured.slice(-1), tilt: -48, time: 0.45, sfx: 'shake', icon: v.art, onP: (p) => { fall(h)(p); food.a = 1 - p; }, done: () => { s.onSfx('place'); s.pop(s.get('bowl'), 0.03); food.hidden = true; s.get(plate).drag = false; } });
      poured.push(`tip${i}`);
    });
    const can = tool(s, 'corn_can_open', HERE.x, HERE.y, 260);
    can.art = 'corn_can';
    const corn = heap('corn', 'corn_heap', veg.length, 220);
    s.stage({ show: [can.id], after: poured.slice(-1), until: ['corn'] });
    s.tap('open', { on: can.id, needs: poured.slice(-1), sfx: 'pop', done: () => { can.art = 'corn_can_open'; s.fx.burst('star', { x: can.x, y: can.y - 110 }, 5, '#ffe08a', 0.7); } });
    s.use('corn', { tool: can.id, over: 'bowl', needs: ['open'], tilt: tilt('corn_can_open'), time: 0.9, sfx: 'shake', onP: (p, tip) => { fall(corn)(p); s.fx.sprinkle(tip, '#ffd95c', 60, 14); }, done: () => { can.art = 'corn_can_empty'; can.drag = false; } });
    s.add('salt', 'salt', 330, 1420, 280, { z: 10, zone: { dx: 0, dy: -0.25, rx: 0.42, ry: 0.28 } });
    tool(s, 'spoon', 780, 1420, 360, { holdRot: 0 });
    tool(s, 'wood_spoon', HERE.x, HERE.y, 170);
    s.stage({ show: ['salt', 'spoon'], after: ['corn'], until: ['salt'] });
    const salt = s.add('fx_salt', 'fx_salt', B.x, B.y, 340, { z: 14, a: 0, flat: true });
    s.dip('salt', { tool: 'spoon', from: 'salt', loaded: 'spoon_salt', over: 'bowl', needs: ['corn'], mode: 'shake', tilt: tilt('spoon'), time: 1, onP: (p, tip) => { salt.a = p; s.fx.sprinkle(tip, '#ffffff', 80, 8); }, done: () => s.react('love') });
    s.add('lemon_dish', 'dish_round', HERE.x, HERE.y, 300, { z: 2 });
    s.add('lemon', 'lemon_half', HERE.x, HERE.y - 8, 200, { drag: true, z: 30, holdRot: 0 });
    s.stage({ show: ['lemon', 'lemon_dish'], after: ['salt'], until: ['lemon'], clear: ['lemon_dish'] });
    s.stage({ show: ['wood_spoon'], after: ['lemon'] });
    let squeeze = 0;
    s.use('lemon', { tool: 'lemon', over: 'bowl', needs: ['salt'], mode: 'shake', time: 1.1, away: true, sfx: 'squeeze', onP: (_p, tip, dt) => { s.get('lemon').sy = 0.86 + Math.sin(s.time * 16) * 0.12; if ((squeeze += dt) > 0.05) { squeeze = 0; s.fx.spawn('drop', { x: tip.x + (Math.random() - 0.5) * 60, y: tip.y + 60 }, { vy: 260, g: 700, life: 0.35, size: 11, color: '#ffe168' }); } } });
    const mixed = s.add('mixed', 'salad_mix', B.x, B.y, 440, { z: 16, a: 0, flat: true });
    s.use('toss', {
      tool: 'wood_spoon', over: 'bowl', mode: 'stir', travel: 3600, needs: ['lemon'], say: 'mixing',
      onP: (p, _tip, _dt, moved) => { mixed.a = Math.min(1, p * 1.25); salt.a = 1 - p; const d = Math.min(moved, 60) * 0.0035; for (const h of heaps) { const x = h.x - B.x, y = h.y - B.y; h.x = B.x + x * Math.cos(d) - y * Math.sin(d); h.y = B.y + x * Math.sin(d) + y * Math.cos(d); } mixed.rot += d * 30; },
      done: () => { for (const h of heaps) h.hidden = true; s.react('love', null, B); s.fx.burst('star', B, 12, '#ffe08a'); },
    });
  });

/* ───────── 8. griddle ───────── */
export const griddle = (n = 3) =>
  def('griddle', (s) => {
    stove(s);
    panOnHob(s);
    tool(s, 'jug_batter', 210, 1430, 270);
    tool(s, 'spatula', 510, 1430, 160);
    s.add('butter', 'butter', 210, 1430, 230, { drag: true, z: 20, holdRot: 0 });
    s.add('out', 'plate', 820, 1450, 440, { z: 3 });
    const film = s.add('film', 'fx_oil', HOB.x, HOB.y, 320, { z: 7, a: 0, flat: true });
    power(s, 'on', true, ['pan']);
    s.drag('butter', { item: 'butter', to: 'pan', strict: false, needs: ['on'], sfx: 'sizzle', at: { ...HOB, w: 110, z: 9 }, done: (p) => { s.tween(p, { a: 0, w: 60 }, 1); s.tween(film, { a: 1 }, 1); } });
    s.stage({ show: ['butter'], after: ['on'] });
    s.stage({ show: ['jug_batter'], after: ['butter'], until: [`pour${n - 1}`] });
    s.stage({ show: ['spatula', 'out'], after: ['pour0'] });
    let prev = 'butter';
    for (let i = 0; i < n; i++) {
      const p = s.add(`cake${i}`, 'batter', HOB.x, HOB.y, 300, { z: 12 + i, a: 0, s: 0.2, rot: i * 50 });
      p.home.rot = p.rot;
      s.use(`pour${i}`, { tool: 'jug_batter', over: 'pan', tilt: tilt('jug_batter'), needs: [prev], stream: { color: '#fbe6ae', w: 24 }, time: 1.1, onP: (k) => { p.a = 1; p.s = 0.25 + k * 0.75; }, done: () => { s.onSfx('sizzle'); s.onSfx('sizzleOn'); } });
      const st = steamFrom(s, HOB, 160), dial = { x: HOB.x + 190, y: HOB.y - 190 };
      s.wait(`cook${i}`, { needs: [`pour${i}`], time: 2.4, at: dial, say: 'cooking', start: () => { p.mix = { art: 'batter_bubbles', p: 0 }; }, onP: (k, dt) => { st(dt); p.mix!.p = k; } });
      s.use(`flip${i}`, { tool: 'spatula', over: p.id, needs: [`cook${i}`], time: 0.22, tilt: -20, sfx: 'flip', done: () => s.tween(p, { sy: 0, s: 1.35 }, 0.16, { done: () => { p.mix = null; p.art = 'pancake'; s.tween(p, { sy: 1, s: 1 }, 0.28, { ease: Ease.back, done: () => s.onSfx('sizzle') }); } }) });
      s.wait(`cook2${i}`, { needs: [`flip${i}`], time: 1.6, at: dial, onP: (_k, dt) => st(dt) });
      s.scoop(`lift${i}`, { tool: 'spatula', item: p.id, to: 'out', needs: [`cook2${i}`], at: { x: 820, y: 1450 - i * 26, w: 290, z: 30 + i }, done: () => { s.onSfx('sizzleOff'); s.react('love'); s.fx.burst('star', p, 6, '#ffe08a'); } });
      prev = `lift${i}`;
    }
    power(s, 'off', false, [prev]);
  });

/* ───────── 9. bamboo mat ───────── */
export const roll = () =>
  def('roll', (s) => {
    s.bg = 'bg_wood';
    const X = 540, Y = 690, top = 330, bottom = 1050;
    s.add('mat', 'mat', X, Y, 860, { z: 2, zone: { dx: 0, dy: 0, rx: 0.46, ry: 0.46 } });
    s.add('nori', 'nori', HERE.x, HERE.y, 380, { drag: true, food: true, z: 20, holdRot: 0 });
    s.add('rice', 'rice_ball', HERE.x, HERE.y, 320, { drag: true, food: true, z: 20, holdRot: 0 });
    s.drag('nori', { item: 'nori', to: 'mat', at: { x: X, y: Y, w: 720, z: 5 } });
    s.drag('rice', { item: 'rice', to: 'mat', needs: ['nori'], at: { x: X, y: Y + 30, z: 7 }, done: (p) => { p.art = 'rice_flat'; p.w = 200; s.tween(p, { w: 660 }, 0.5, { ease: Ease.back }); s.fx.burst('crumb', p, 10, '#ffffff'); } });
    s.stage({ show: ['rice'], after: ['nori'] });
    const strips = ['strip_egg', 'strip_carrot', 'strip_cucumber'] as const;
    strips.forEach((a, i) => {
      const needs = [i ? strips[i - 1] : 'rice'];
      s.add(a, a, HERE.x, HERE.y, 520, { drag: true, food: true, z: 22 + i });
      s.stage({ show: [a], after: needs });
      s.drag(a, { item: a, to: 'mat', needs, at: { x: X, y: Y + 60 + i * 58, w: 620, z: 10 + i } });
    });
    const roller = s.add('roller', 'mat_rolled', X, bottom + 20, 860, { z: 40, a: 0, zone: { dx: 0, dy: 0, rx: 0.5, ry: 1 } });
    s.auto('ready', { needs: [...strips], run: (done) => { s.tween(roller, { a: 1 }, 0.25, { done }); } });
    const layers = ['mat', 'nori', 'rice', ...strips];
    s.swipe('roll', {
      on: 'roller', by: { x: 0, y: -620 }, needs: ['ready'], say: 'rolling',
      onP: (p) => { roller.y = lerp(bottom + 20, top + 60, p); for (const id of layers) s.get(id).clipY = roller.y; },
      done: () => {
        for (const id of layers) if (id !== 'mat') s.get(id).hidden = true;
        const mat = s.get('mat');
        s.after(0.25, () => {
          s.add('log', 'kimbap_roll', X, top + 60, 740, { z: 30 });
          mat.clipY = null;
          s.tween(roller, { a: 0, y: bottom }, 0.35);
          s.tween(s.get('log'), { y: Y }, 0.4, { ease: Ease.back });
          s.react('love');
          s.fx.burst('star', { x: X, y: Y }, 10, '#ffe08a');
        });
      },
    });
    s.wait('admire', { needs: ['roll'], time: 0.9 });
  });

/* ───────── 10. slice something cooked ───────── */
export const slice = (o: { art: ArtName; cut: ArtName; w: number; n: number; w2?: number }) =>
  def('slice', (s) => {
    s.bg = 'bg_wood';
    s.add('board', 'board', 500, 700, 960, { z: 1 });
    tool(s, 'knife', 200, 1360, 150);
    s.add('plate', 'plate', 740, 1400, 460, { z: 2 });
    const p = s.add('food', o.art, 470, 690, o.w, { z: 10, food: true });
    s.cut('cut', { veg: 'food', art: o.cut, n: o.n, x0: 0.06, x1: 0.95, juice: '#fff', say: cutting(o.art), done: () => { p.drag = true; if (o.w2) p.w = o.w2; } });
    s.drag('serve', { item: 'food', to: 'plate', needs: ['cut'], at: { x: 740, y: 1392, w: 380, z: 20 }, done: () => { s.react('love'); s.fx.burst('heart', p, 6, '#ff8f9c'); } });
  });

/* ───────── 11. blender ───────── */
export const blend = (items: ArtName[]) =>
  def('blend', (s) => {
    s.bg = 'bg_mint';
    const X = 620, Y = 620, W = 540;
    let fill = 0, pink = 0, whirl = 0;
    s.add('base', 'blender_base', X, Y, W, { z: 4, zone: { dx: -0.03, dy: 0.36, rx: 0.36, ry: 0.13 } });
    const jar = tool(s, 'blender_jar', X, Y, W, { z: 5, drag: false, zone: { dx: -0.03, dy: -0.08, rx: 0.34, ry: 0.36 } });
    const k = W / 470;
    s.add('juice', null, X, Y, W, {
      z: 6, flat: true, draw: (c, _p, t) => {
        if (fill <= 0) return;
        const yb = (560 - 380) * k, yt = lerp(yb, (190 - 380) * k, fill), half = (y: number) => lerp(108, 150, (yb - y) / (yb - (60 - 380) * k)) * k, cx = -15 * k;
        const r = Math.round(lerp(255, 246, pink)), g = Math.round(lerp(253, 140, pink)), b = Math.round(lerp(246, 176, pink));
        c.fillStyle = `rgb(${r},${g},${b})`;
        c.beginPath();
        c.moveTo(cx - half(yb), yb - 20);
        c.lineTo(cx - half(yt), yt);
        for (let i = 0; i <= 10; i++) c.lineTo(cx + lerp(-half(yt), half(yt), i / 10), yt + Math.sin(i * 1.2 + t * (whirl ? 26 : 2)) * (whirl ? 16 : 5));
        c.lineTo(cx + half(yb), yb - 20);
        c.quadraticCurveTo(cx + half(yb), yb, cx + half(yb) - 20, yb);
        c.lineTo(cx - half(yb) + 20, yb);
        c.quadraticCurveTo(cx - half(yb), yb, cx - half(yb), yb - 20);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,.55)';
        c.lineWidth = 9;
        c.lineCap = 'round';
        if (whirl) for (let i = 0; i < 4; i++) { const y = lerp(yb - 50, yt + 40, i / 3), h = half(y) * 0.7; c.beginPath(); c.ellipse(cx, y, h, 16, 0, t * 20 + i, t * 20 + i + 2.4); c.stroke(); }
      },
    });
    s.add('front', 'blender_front', X, Y, W, { z: 20, flat: true });
    for (const id of ['juice', 'front']) s.attach(id, 'blender_jar');
    s.add('btn', 'btn_blend', X - 20, Y + 312, 146, { z: 8, flat: true });
    s.add('lid', 'blender_lid', 160, 400, 290, { drag: true, z: 30, holdRot: 0 });
    s.add('glass', 'glass_empty', 170, 1090, 240, { z: 10, zone: { dx: 0, dy: -0.35, rx: 0.5, ry: 0.4 } });
    tool(s, 'milk', HERE.x, HERE.y, 210);
    items.forEach((a, i) => {
      const { x, y } = HERE, needs = i ? [`in${i - 1}`] : [];
      s.add(`dish${i}`, 'dish_round', x, y, 320, { z: 3 });
      const p = s.add(`in${i}`, a, x, y - 8, 230, { drag: true, food: true, z: 40 + i, holdRot: 0 });
      s.stage({ show: [`dish${i}`, p.id], after: needs, until: [`in${i}`], clear: [`dish${i}`] });
      s.drag(`in${i}`, { item: p.id, to: 'blender_jar', needs, sfx: 'tap', at: { x: X - 20 + (i % 2 ? 62 : -62), y: Y + 120 - Math.floor(i / 2) * 110, w: 150, rot: i * 40, z: 9 + i }, done: () => { p.home.z = 9 + i; s.attach(p.id, 'blender_jar'); } });
    });
    const ins = items.map((_, i) => `in${i}`);
    s.stage({ show: ['milk'], after: ins, until: ['milk'] });
    s.stage({ show: ['lid'], after: ['milk'] });
    s.stage({ show: ['glass'], after: ['lid_off'] });
    s.use('milk', { tool: 'milk', over: 'blender_jar', needs: ins, tilt: tilt('milk'), stream: { color: '#ffffff', w: 22 }, time: 1.3, onP: (p) => { fill = p * 0.62; } });
    const lidAt = { x: X - 18, y: Y - 356 };
    s.drag('lid', { item: 'lid', to: { ...lidAt, rx: 230, ry: 120 }, strict: false, needs: [...ins, 'milk'], sfx: 'knife', at: { ...lidAt, w: 390, z: 30 } });
    s.tap('button', { on: 'btn', needs: ['lid'], sfx: 'knob', done: () => { s.get('btn').art = 'btn_blend_on'; s.onSfx('blendOn'); whirl = 1; } });
    s.wait('blend', {
      needs: ['button'], time: 3.4, at: { x: 960, y: 420 }, say: 'blending',
      onP: (p) => { pink = Math.min(1, p * 1.4); fill = 0.62 + p * 0.22; jar.x = X + Math.sin(s.time * 60) * 3; s.get('lid').x = lidAt.x + Math.sin(s.time * 60) * 4; ins.forEach((id, i) => { const q = s.get(id); q.a = Math.max(0, 1 - p * 2.2); q.parent = { id: 'blender_jar', dx: -20 + Math.sin(s.time * 16 + i * 2) * 120, dy: 60 + Math.cos(s.time * 13 + i) * 120, rot: s.time * 500 }; }); },
      done: () => { whirl = 0; jar.x = X; s.onSfx('blendOff'); s.get('btn').art = 'btn_blend'; s.get('lid').drag = true; ins.forEach((id) => { s.get(id).hidden = true; }); s.react('yum'); },
    });
    s.drag('lid_off', { item: 'lid', to: { x: 170, y: 440, rx: 230, ry: 230 }, strict: false, needs: ['blend'], sfx: 'place', at: { x: 160, y: 400, w: 290, z: 30 }, done: () => { jar.drag = true; } });
    s.use('serve', { tool: 'blender_jar', over: 'glass', tilt: tilt('blender_jar'), needs: ['lid_off'], stream: { color: '#f48fb0', w: 34 }, time: 1.6, onP: (p) => { fill = 0.84 - p * 0.55; s.get('glass').mix = { art: 'smoothie_glass', p }; }, done: () => { s.react('love'); s.fx.burst('heart', s.get('glass'), 8, '#ff8f9c'); } });
  });

/* ───────── 12. plating ───────── */
export type DishName = keyof typeof dishData;
interface Layer { art: string; x: number; y: number; w: number; rot?: number; s: number }
export const DISHES = dishData as Record<DishName, { base: string; layers: Layer[] }>;
const ladled = (a: string) => a.startsWith('liquid_') || a === 'curry_pour';

const BACKDROP: Partial<Record<DishName, ArtName>> = {
  salad: 'bg_mint', smoothie: 'bg_mint', fruit: 'bg_mint', greens: 'bg_mint', onigiri: 'bg_mint', picnic: 'bg_mint', avotoast: 'bg_mint',
  bento: 'bg_gingham_blue', kimbap: 'bg_gingham_blue', ramen: 'bg_gingham_blue', chowder: 'bg_gingham_blue', capycakes: 'bg_gingham_blue', steakbowl: 'bg_gingham_blue',
};

/** Only the ingredient whose turn it is stands in front of the plate; the next one comes when it has been used up. */
export const assemble = (dish: DishName, o: { plates?: number } = {}) =>
  def('plate', (s) => {
    s.bg = BACKDROP[dish] ?? 'bg_gingham';
    const { base, layers } = DISHES[dish];
    const count = o.plates ?? 1, baseW = ART[base as ArtName][0];
    const K = count > 1 ? 1.06 : base === 'bento' ? 1.16 : dish === 'smoothie' ? 1.35 : 1.52;
    const centers: V[] = count > 1 ? [{ x: 278, y: 560 }, { x: 802, y: 560 }] : [{ x: 540, y: dish === 'smoothie' ? 740 : 620 }];
    if (dish === 'salad') s.add('napkin', 'napkin_big', centers[0].x, centers[0].y, 1000, { z: 0, flat: true });
    centers.forEach((c, i) => s.add(`base${i}`, base as ArtName, c.x, c.y + (dish === 'smoothie' ? 110 : 0), baseW * K * (dish === 'smoothie' ? 1.7 : 1), { z: 1 }));
    interface Group { art: ArtName; s: number; list: Layer[]; z: number[]; ids: string[] }
    const groups: Group[] = [];
    layers.forEach((l, i) => {
      if (l.s < 0) { centers.forEach((c, j) => s.add(`pre${i}_${j}`, l.art as ArtName, c.x + l.x * K, c.y + l.y * K, l.w * K, { z: 5 + i, rot: l.rot ?? 0 })); return; }
      const g = groups.find((q) => q.art === l.art && q.s === l.s);
      if (g) { g.list.push(l); g.z.push(5 + i); } else groups.push({ art: l.art as ArtName, s: l.s, list: [l], z: [5 + i], ids: [] });
    });
    groups.sort((a, b) => a.s - b.s);
    groups.forEach((g, gi) => { g.ids = Array.from({ length: g.list.length * count }, (_, i) => `g${gi}_${i}`); });
    const slotOf = (g: Group): Slot[] => centers.flatMap((c) => g.list.map((l, i) => ({ x: c.x + l.x * K, y: c.y + l.y * K, w: l.w * K, rot: l.rot ?? 0, z: g.z[i], rx: Math.max(90, l.w * K * 0.5), ry: Math.max(90, l.w * K * 0.45) })));
    const HAND: V = { x: HERE.x, y: HERE.y - 10 };
    groups.forEach((g, gi) => {
      const at = HAND, needs = gi ? groups[gi - 1].ids : [], slots = slotOf(g);
      const turn = (show: string[], clear?: string[]) => s.stage({ show, after: needs, until: g.ids, clear });
      if (ladled(g.art)) {
        s.add('stock', 'pot', at.x, at.y, 380, { z: 3, zone: { dx: 0, dy: 0, rx: 0.4, ry: 0.4 } });
        s.add('stock_in', g.art === 'curry_pour' ? 'liquid_curry' : g.art, at.x, at.y + 3, 240, { z: 4, flat: true });
        tool(s, 'ladle', at.x + 100, at.y + 30, 150, { z: 30, rot: 24 });
        turn(['stock', 'stock_in', 'ladle']);
        const sl = slots[0];
        const p = s.add(g.ids[0], g.art, sl.x, sl.y, sl.w!, { z: sl.z, a: 0, flat: g.art !== 'curry_pour', rot: sl.rot ?? 0 });
        s.dip(g.ids[0], { tool: 'ladle', from: 'stock', loaded: 'ladle', over: 'base0', needs, say: g.art === 'curry_pour' ? 'curry' : undefined, tilt: tilt('ladle'), time: 1.3, sfx: 'pour', loadSfx: 'splash', stream: { color: g.art === 'curry_pour' ? '#b8662a' : '#f2b45a', w: 26 }, onP: (k) => { p.a = Math.min(1, k * 2); p.s = 0.3 + k * 0.7; }, done: () => s.pop(p, 0.05) });
        return;
      }
      if (g.art === 'salad_mix') {
        // The whole mixing bowl is tipped over the plate.
        const sl = slots[0], p = s.add(g.ids[0], g.art, sl.x, sl.y, sl.w!, { z: sl.z, a: 0, flat: true });
        s.add('mix_bowl', 'bowl_mix', at.x, at.y, 390, { drag: true, z: 40, holdRot: 0 });
        const full = s.add('mix_in', g.art, at.x, at.y - 6, 258, { z: 41, flat: true });
        s.attach('mix_in', 'mix_bowl');
        turn(['mix_bowl', 'mix_in']);
        s.use(g.ids[0], { tool: 'mix_bowl', over: 'base0', needs, tilt: -44, time: 0.8, sfx: 'shake', icon: g.art, onP: (k) => { p.a = Math.min(1, k * 2); p.s = 0.4 + k * 0.6; full.a = 1 - k; }, done: () => { full.hidden = true; s.get('mix_bowl').drag = false; s.pop(p, 0.06); s.react('love'); } });
        return;
      }
      if (g.art === 'sauce_zigzag') {
        tool(s, 'mayo', at.x, at.y, 190);
        turn(['mayo']);
        const sl = slots[0], p = s.add(g.ids[0], g.art, sl.x, sl.y, sl.w!, { z: sl.z, a: 0, flat: true });
        s.use(g.ids[0], { tool: 'mayo', over: 'base0', needs, tilt: tilt('mayo'), time: 1.5, sfx: 'squeeze', stream: { color: '#fff6e0', w: 13 }, onP: (k) => { p.a = 1; p.clipX = sl.x + (k - 0.5) * sl.w!; }, done: () => { p.clipX = null; } });
        return;
      }
      if (g.art === 'honey_drip') {
        tool(s, 'honey', at.x, at.y, 215);
        turn(['honey']);
        const sl = slots[0], p = s.add(g.ids[0], g.art, sl.x, sl.y, sl.w!, { z: sl.z, a: 0, flat: true });
        s.use(g.ids[0], { tool: 'honey', over: 'base0', needs, tilt: tilt('honey'), time: 1.3, sfx: 'squeeze', stream: { color: '#f6b73f', w: 15 }, onP: (k) => { p.a = Math.min(1, k * 2); p.s = 0.3 + k * 0.7; } });
        return;
      }
      const src = `src${gi}`, [aw, ah] = ART[g.art], total = g.ids.length;
      s.add(src, 'dish_round', at.x, at.y, 330, { z: 2 });
      const w = Math.min(250, (225 * aw) / ah), spread = total > 1 ? Math.min(30, 84 / total) : 0;
      g.ids.forEach((id, j) => {
        s.add(id, g.art, at.x + (j - (total - 1) / 2) * spread, at.y - 10 - (j - (total - 1) / 2) * spread * 0.6, w, { drag: true, food: true, z: 40 - j, rot: total > 1 ? (j % 2 ? 7 : -7) : 0, holdRot: 0 });
        s.drag(id, { item: id, slots, needs, strict: false, icon: g.art, sfx: 'place', done: (p) => { s.fx.burst('star', p, 3, '#ffe9a8', 0.6); } });
      });
      turn([src, ...g.ids], [src]);
    });
    const all = groups.flatMap((g) => g.ids);
    s.auto('tada', { needs: all, run: (done) => { s.after(0.25, () => { s.react('love'); for (const c of centers) s.fx.burst('star', c, 10, '#ffe08a', 1.3); s.onSfx('clear'); done(); }); } });
  });

/* ───────── 13. dinner is served ───────── */
export const serve = (dish: DishName, utensils: 'fork' | 'chopsticks' | 'spoon' | 'none' = 'fork') =>
  def('serve', (s) => {
    s.bg = 'bg_dining';
    // Party stars that keep growing out from behind the capybara once the plate is ready.
    const party = s.add('party', null, 540, 640, 100, {
      z: 2, a: 0, flat: true, draw: (c, _p, t) => {
        const colors = ['#ffe08a', '#f7a3b4', '#a7d8c0', '#fff3cf', '#f9b98a'];
        for (let i = 4; i >= 0; i--) {
          const k = (t * 0.75 + (4 - i) * 0.2) % 5, R = 130 + ((i + (k % 1)) / 5) * 1050;
          c.fillStyle = colors[(i + 50 - Math.floor(k)) % 5];
          c.beginPath();
          for (let q = 0; q < 10; q++) { const a = (q / 10) * Math.PI * 2 - Math.PI / 2 + Math.sin(t) * 0.12, d = q % 2 ? R * 0.62 : R; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
          c.closePath();
          c.fill();
        }
      },
    });
    const capy = s.add('capy', 'capy_happy', 1560, 690, 640, { z: 3, flat: true });
    s.add('table', 'table_front', 540, 1660, 1080, { z: 5, flat: true });

    // 1. Unroll the tablecloth.
    const cloth = s.add('cloth', 'cloth', 540, 1320, 1080, { z: 6, flat: true, clipX: 96 });
    const rolled = s.add('cloth_roll', 'cloth_roll', 96, 1322, 132, { z: 7, zone: { dx: 0, dy: 0, rx: 0.8, ry: 0.5 } });
    s.swipe('cloth', { on: 'cloth_roll', by: { x: 860, y: 0 }, onP: (p) => { rolled.x = 96 + p * 940; cloth.clipX = rolled.x; }, done: () => { cloth.clipX = null; s.tween(rolled, { x: 1260 }, 0.25, { done: () => { rolled.hidden = true; } }); s.onSfx('place'); } });

    // 2. The guest, the plate and a tray with the rest slide in.
    const tallDish = dish === 'smoothie', art = `dish_${dish}` as ArtName;
    const dishW = (DISHES[dish].base === 'bento' ? 470 : tallDish ? 280 : 360) * 1.06;
    const enter: Prop[] = [], below: Prop[] = [];
    const later = (list: Prop[], p: Prop) => { p.hidden = true; list.push(p); return p; };
    later(enter, s.add('dish', art, 540, tallDish ? 1190 : 1250, dishW, { z: 21 }));
    const glass = tallDish ? null : later(enter, s.add('glass', 'juice_empty', 122, 1130, 138, { z: 22, zone: { dx: 0, dy: -0.1, rx: 0.6, ry: 0.5 } }));
    later(below, s.add('tray', 'serve_tray', 590, 1640, 760, { z: 8 }));
    const spots: { id: string; art: ArtName; w: number; from: V; to: V; toW: number }[] = [];
    if (utensils === 'fork') spots.push({ id: 'fork', art: 'fork', w: 84, from: { x: 590, y: 1620 }, to: { x: 262, y: 1250 }, toW: 74 }, { id: 'knife', art: 'table_knife', w: 74, from: { x: 590, y: 1620 }, to: { x: 812, y: 1290 }, toW: 70 });
    if (utensils === 'chopsticks') spots.push({ id: 'sticks', art: 'chopsticks', w: 88, from: { x: 590, y: 1620 }, to: { x: 842, y: 1290 }, toW: 84 });
    if (utensils === 'spoon') spots.push({ id: 'spoon', art: 'table_spoon', w: 90, from: { x: 590, y: 1620 }, to: { x: 822, y: 1290 }, toW: 84 });
    if (tallDish) spots.push({ id: 'berry', art: 'strawberry', w: 130, from: { x: 590, y: 1620 }, to: { x: 800, y: 1290 }, toW: 130 });
    // The drink first, then the cutlery, one piece at a time.
    const turnOf = (i: number) => [i ? spots[i - 1].id : glass ? 'drink' : 'enter'];
    if (glass) tool(s, 'jug_juice', 590, 1610, 210, { z: 24 });
    if (glass) s.stage({ show: ['jug_juice'], after: ['enter'], until: ['drink'] });
    spots.forEach((q, i) => {
      s.add(`ghost_${q.id}`, q.art, q.to.x, q.to.y, q.toW, { z: 9, ghost: true, flat: true });
      s.add(q.id, q.art, q.from.x, q.from.y, q.w, { z: 24, drag: true });
      s.stage({ show: [q.id, `ghost_${q.id}`], after: turnOf(i) });
    });
    s.auto('enter', {
      needs: ['cloth'], run: (done) => {
        s.tween(capy, { x: 548 }, 0.6, { ease: Ease.back });
        for (const p of enter) { p.hidden = false; p.x += 1000; s.tween(p, { x: p.home.x }, 0.55, { delay: 0.1 }); }
        for (const p of below) { p.hidden = false; p.y += 900; s.tween(p, { y: p.home.y }, 0.5, { delay: 0.25 }); }
        s.after(0.85, done);
      },
    });

    // 3. Pour the drink and lay the table.
    if (glass) s.use('drink', { tool: 'jug_juice', over: 'glass', needs: ['enter'], tilt: tilt('jug_juice'), time: 1.1, stream: { color: '#ffb74d', w: 17 }, onP: (p) => { glass.mix = { art: 'glass_juice', p }; }, done: () => { glass.mix = null; glass.art = 'glass_juice'; s.pop(glass); s.react('love'); } });
    spots.forEach((q, i) => s.drag(q.id, { item: q.id, needs: turnOf(i), to: { ...q.to, rx: 110, ry: 170 }, strict: false, at: { ...q.to, w: q.toW, z: 24 }, sfx: 'place', done: () => { s.get(`ghost_${q.id}`).hidden = true; } }));

    // 4. Eat, then celebrate.
    let eating = false;
    s.auto('eat', {
      needs: ['enter', ...(glass ? ['drink'] : []), ...spots.map((q) => q.id)], run: (done) => {
        eating = true;
        for (const p of below) s.tween(p, { y: p.home.y + 900 }, 0.45, { ease: Ease.in });
        for (let i = 0; i < 6; i++) s.after(0.2 + i * 0.3, () => { capy.art = i % 2 ? 'capy_happy' : 'capy_munch'; s.pop(capy, 0.025); s.onSfx('munch'); if (i % 2 === 0) s.fx.burst('crumb', { x: 480, y: 880 }, 5, '#f7cf93', 0.6); });
        s.after(2.1, () => { capy.art = 'capy_love'; s.tween(party, { a: 1 }, 0.3); s.tween(capy, { w: 760, y: 640 }, 0.5, { ease: Ease.back }); s.onSfx('win'); s.say('all_done'); s.fx.burst('heart', { x: 540, y: 520 }, 16, '#ff8f9c', 1.6); s.fx.burst('star', { x: 540, y: 520 }, 16, '#ffe08a', 1.8); });
        s.after(4, done);
      },
    });
    let blink = 0;
    const idle = () => { if (eating) return; blink += 1; capy.art = 'capy_blink'; s.after(0.14, () => { if (!eating) capy.art = 'capy_happy'; }); s.after(2.2 + (blink % 3), idle); };
    s.after(2.4, idle);
  });
