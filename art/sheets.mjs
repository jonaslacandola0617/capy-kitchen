/**
 * node art/sheets.mjs
 *
 * Gemini repaints the game sheet by sheet. For every sheet this writes art/guides/<sheet>.jpg (the
 * current pictures on magenta) and lists the prompt to send with it in art/PROMPTS.md.
 * art/import.mjs cuts the repainted sheet up again.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { SPRITES, painted } from './lib.mjs';
for (const f of ['props', 'food', 'scenes', 'dishes']) await import(`./sprites/${f}.mjs`);

const here = import.meta.dirname, at = (...p) => path.join(here, ...p);
export const KEY = [255, 0, 255];

/** cols: the grid. items: sprite name -> what it is, left to right, top to bottom. */
const grid = (cols, items) => ({ cols, items });
/** One picture on its own. Backgrounds are cropped back to the middle after painting. */
const one = (name, what) => ({ cols: 1, items: { [name]: what } });

export const SHEETS = {
  bg_kitchen: one('bg_kitchen', 'a cozy cottage kitchen: striped cream wall, sunny window with a scalloped coral awning, wooden shelves crowded with jars, herb pots, cups and copper pans, two glowing pendant lamps, a mint tile strip. Keep the lower third plain, a counter covers it'),
  bg_dining: one('bg_dining', 'a warm little restaurant corner: windows with coral curtains and sunlight falling in, pendant lamps, plants on the sill, wood panelling. Keep the lower half plain, a table covers it'),
  bg_garden: one('bg_garden', 'a storybook vegetable garden: blue sky with soft clouds, layered misty hills, hedge, picket fence with little flowers, rich brown soil at the bottom'),
  bg_field: one('bg_field', 'the same garden seen closer: picket fence high up, a big bed of rich brown furrowed soil below'),
  bg_counter: one('bg_counter', 'a speckled cream stone worktop seen from above, with a wooden edge and mint cabinet doors below it'),
  bg_wood: one('bg_wood', 'warm honey wooden planks seen from above, soft grain, very low contrast'),
  bg_mint: one('bg_mint', 'mint glazed kitchen tiles seen from above, very low contrast'),
  bg_tile: one('bg_tile', 'cream glazed kitchen tiles seen from above, very low contrast'),
  bg_gingham: one('bg_gingham', 'a coral and cream gingham tablecloth seen from above, soft linen weave, flat'),
  bg_gingham_blue: one('bg_gingham_blue', 'a pale blue and cream gingham tablecloth seen from above, soft linen weave, flat'),
  kitchen_front: one('kitchen_front', 'the kitchen counter in front of the room, cut out: wooden top, mint cabinet doors with round knobs'),
  table_front: one('table_front', 'a bare wooden dining table seen from the front, cut out: honey wooden top, darker panel and legs below'),
  capy_love: one('capy_love', 'the chef capybara from the style picture with big red heart eyes and a delighted open smile. Same bust pose, same hat with the tangerine, same crop'),
  capy_sad: one('capy_sad', 'the chef capybara from the style picture, comically angry: slanted eyebrows, puffed cheeks, small pout. Same bust pose, same hat with the tangerine, same crop'),

  stove: grid(2, { stove: 'an induction hob, one round plate, one knob', pan: 'an empty cast-iron frying pan from above, handle pointing down', pot: 'an empty steel pot from above with two handles', toaster: 'a mint two-slot toaster' }),
  garden: grid(2, { plant_tomato: 'a climbing tomato plant with leaves and no fruit', trellis: 'a wooden trellis with a climbing vine and no fruit', berry_bush: 'a low strawberry bush with leaves and no fruit', flowers: 'a small bunch of flowers' }),
  paper: grid(2, { book: 'a tall open recipe book with empty paper, filling its whole cell', clipboard: 'a wooden clipboard with an empty sheet of paper', logo_plank: 'an empty wooden sign', mitt: 'an oven mitt' }),
  blender: grid(2, { sack_back: 'the inside back of an open burlap sack', sack_front: 'the front of the same burlap sack', blender_base: 'only the motor base of a blender, in the lower part', cloth_roll: 'a rolled-up pink gingham tablecloth standing upright' }),
  sink: grid(3, { sink: 'an empty blue-grey enamel kitchen sink from above', basket: 'an empty wire basket from above', faucet: 'a curved chrome tap', drain: 'a sink drain', plug: 'a pink rubber plug', tap_knob: 'a red round tap knob', bin: 'the open flap of a built-in bin', mound: 'a small mound of soil', hole: 'a small hole in soil' }),
  dishes: grid(3, { plate: 'an empty plate with a pink rim, from above', plate_side: 'a small empty plate, tilted view', dish_round: 'a small empty round dish', tray_rect: 'an empty rectangular dish', tray_oval: 'an empty oval platter', bowl_mix: 'an empty yellow mixing bowl from above', bowl_serve: 'an empty pink bowl from above', sauce_bowl: 'a tiny empty sauce bowl', napkin: 'a folded napkin' }),
  wood: grid(3, { board: 'a wooden chopping board', bento: 'an empty coral bento box: one large and two small compartments', serve_tray: 'an empty wooden serving tray', straw_basket: 'an empty woven basket', mat: 'a flat bamboo sushi mat', mat_rolled: 'the same bamboo mat rolled up', napkin_big: 'a coral square napkin turned like a diamond', carton: 'an egg carton with two empty cups, no lid', nori: 'one sheet of nori' }),
  tools: grid(3, { knife: 'a chef knife, blade up', spatula: 'a slotted spatula, head up', ladle: 'a ladle, bowl up', whisk: 'a whisk, wires up', masher: 'a potato masher, head up', wood_spoon: 'a wooden spoon, bowl up', tongs: 'kitchen tongs, tips on the left', spoon: 'an empty spoon, bowl on the left', spoon_salt: 'the same spoon full of salt' }),
  cutlery: grid(3, { fork: 'a fork', table_knife: 'a table knife', table_spoon: 'a table spoon', chopsticks: 'a pair of chopsticks', mayo: 'a white squeeze bottle, tip up', sauce: 'a red squeeze bottle, tip up', dressing: 'a cream squeeze bottle, tip up', oil: 'a glass oil bottle, opaque', pepper: 'a pepper shaker' }),
  pantry: grid(3, { salt: 'an open salt jar', flour: 'an open flour bag', honey: 'a honey jar', milk: 'a milk bottle', corn_can: 'a closed can of sweetcorn with a pull tab', corn_can_open: 'the same can, open and full of corn', corn_can_empty: 'the same can, open and empty', butter: 'a block of butter', garlic: 'a small heap of finely chopped garlic' }),

  tomato: grid(3, { tomato: 'a ripe tomato', tomato_green: 'the same tomato, green and unripe', tomato_cut: 'the same tomato, sliced and still in shape', tomato_end: 'a cut-off tomato top', tomato_slice: 'one round tomato slice', tomato_dice: 'a heap of tomato cubes', cucumber: 'a cucumber', cucumber_cut: 'the same cucumber, sliced and still in shape', cucumber_end: 'a cut-off cucumber end' }),
  greens: grid(3, { cucumber_slice: 'one round cucumber slice', cucumber_dice: 'a heap of cucumber cubes', lettuce: 'a romaine lettuce lying sideways', lettuce_cut: 'the same lettuce, chopped and still in shape', lettuce_end: 'a cut-off lettuce root', lettuce_leaf: 'one frilly lettuce leaf', bell_pepper: 'a yellow bell pepper', pepper_end: 'a cut-off pepper stem', pepper_dice: 'a heap of yellow pepper cubes' }),
  roots: grid(3, { carrot: 'a carrot', carrot_cut: 'the same carrot, sliced and still in shape', carrot_end: 'cut-off carrot leaves', carrot_slice: 'one carrot slice', onion: 'an onion', onion_cut: 'the same onion, peeled and sliced', onion_end: 'a cut-off onion root', potato: 'a potato', potato_cut: 'the same potato, sliced' }),
  forest: grid(3, { mushroom: 'a mushroom', mushroom_cut: 'the same mushroom, sliced and still in shape', mushroom_slice: 'one mushroom slice', broccoli: 'a broccoli head', broccoli_cut: 'the same broccoli, cut into florets', floret: 'one broccoli floret', scallion: 'a bunch of scallions', scallion_cut: 'the same scallions, chopped and still in shape', scallion_bits: 'loose chopped scallion rings' }),
  fruit: grid(3, { strawberry: 'a strawberry', strawberry_cut: 'the same strawberry, sliced and still in shape', strawberry_slice: 'one strawberry slice', strawberry_end: 'a cut-off strawberry top', banana: 'a banana', banana_cut: 'the same banana, peeled and sliced', banana_slice: 'one banana slice', blueberries: 'a few blueberries', blueberry: 'one blueberry' }),
  bright: grid(3, { starfruit: 'a starfruit', starfruit_cut: 'the same starfruit, sliced and still in shape', starfruit_slice: 'one star-shaped starfruit slice', lemon_half: 'half a lemon, cut side up', lemon_slice: 'one lemon slice', avocado_slices: 'a fan of avocado slices', corn_heap: 'a heap of sweetcorn kernels', salad_mix: 'a round heap of mixed diced salad', mint: 'a sprig of mint' }),
  eggs: grid(3, { egg: 'a brown egg', shell_l: 'the left half of a cracked egg shell', shell_r: 'the right half of a cracked egg shell', shells: 'a few empty egg shells', egg_raw: 'a raw egg just cracked into a pan: pale glossy white, round yolk', egg_fried: 'the same egg fried: opaque white, golden crisp edge', egg_yolks: 'egg yolks', egg_boiled: 'half a boiled egg', rosemary: 'a sprig of rosemary' }),
  mains: grid(3, { bread: 'a slice of white bread', toast: 'the same slice, golden toasted', butter_pat: 'a small pat of butter', salmon_raw: 'a raw salmon fillet', salmon_cooked: 'the same fillet, seared golden with grill marks', octo_raw: 'a little octopus sausage, raw and pale', steak_raw: 'a raw marbled steak', steak_cooked: 'the same steak, seared brown with grill marks', steak_sliced: 'the same steak, partly cut into pink slices' }),
  rice: grid(3, { octo_cooked: 'a little octopus sausage, fried', tofu: 'tofu cubes', rice_ball: 'a scoop of rice', rice_bowl: 'a round bed of rice from above', rice_capy: 'rice shaped like a capybara head, without a face', nori_sheet: 'a small piece of nori', noodle_nest: 'a nest of dry noodles', noodles: 'a swirl of ramen noodles', curry_roux: 'a block of curry roux' }),
  rolls: grid(2, { rice_flat: 'rice spread flat in a rectangle', kimbap_roll: 'a whole kimbap roll', kimbap_cut: 'the same kimbap roll, sliced and still in shape', kimbap_piece: 'one kimbap piece, cut side up' }),
  batter: grid(3, { batter: 'a round puddle of pancake batter', batter_bubbles: 'the same puddle with bubbles', pancake: 'one fluffy golden pancake, the same outline', batter_mix: 'a round pool of batter from above', liquid_soup: 'a round pool of tomato soup from above', liquid_curry: 'a round pool of curry from above', liquid_broth: 'a round pool of golden broth from above', curry_pour: 'a ladle of curry spread out', flour_pile: 'a heap of flour' }),
  glass: grid(3, { jug_water: 'a glass jug of water', jug_juice: 'the same jug, full of orange juice', jug_batter: 'a pink ceramic jug of pancake batter', juice_empty: 'an empty drinking glass', glass_juice: 'the same glass, full of orange juice with an orange slice on the rim', glass_empty: 'a tall empty glass', blender_lid: 'a pink blender lid', ice: 'one ice cube', knob_on: 'a round power button with a green light' }),
  icons: grid(4, { ui_pause: 'pause button', ui_clock: 'clock', ui_bulb: 'light bulb', ui_freeze: 'frozen clock', ui_heart: 'heart', ui_coin: 'coin', ui_star: 'gold star', ui_star_off: 'empty grey star, same outline', ui_lock: 'padlock', ui_cart: 'shopping cart', ui_gear: 'gear', ui_calendar: 'calendar', ui_home: 'little house', ui_replay: 'round arrow', ui_book: 'book', ui_close: 'close button' }),
};

const isBg = (s) => s.cols === 1 && SPRITES[Object.keys(s.items)[0]].opaque;
/** Canvas and cells of a sheet, in guide pixels. */
export function layout(id) {
  const sheet = SHEETS[id], names = Object.keys(sheet.items), first = SPRITES[names[0]];
  if (isBg(sheet)) return { w: 1350, h: 2400, ratio: '9:16', bg: true, cells: [{ name: names[0] }] };
  const single = sheet.cols === 1, tall = single && first.h / first.w > 1.2;
  const w = tall ? 1536 : 2048, h = 2048, cw = w / sheet.cols, ch = h / Math.ceil(names.length / sheet.cols);
  return {
    w, h, ratio: tall ? '3:4' : '1:1', bg: false,
    cells: names.map((name, i) => {
      const s = SPRITES[name], k = Math.min((cw * 0.8) / s.w, (ch * 0.8) / s.h);
      return { name, cx: ((i % sheet.cols) + 0.5) * cw, cy: (Math.floor(i / sheet.cols) + 0.5) * ch, w: Math.round(s.w * k), h: Math.round(s.h * k) };
    }),
  };
}
const current = (name) => at('../public/art', `${name}.webp`);
/** See-through glass gets a white backing, or the magenta would shine through it. */
async function solid(c) {
  const { data, info } = await sharp(current(c.name)).resize(c.w, c.h, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    if (a < 0.2) continue;
    for (let k = 0; k < 3; k++) data[i + k] = Math.round(data[i + k] * a + 255 * (1 - a));
    data[i + 3] = 255;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}
export async function guide(id) {
  const L = layout(id);
  if (L.bg) return sharp(await sharp(current(L.cells[0].name)).resize(1100, 2400, { fit: 'fill' }).extract({ left: 10, top: 0, width: 1080, height: 2400 }).toBuffer()).extend({ left: 135, right: 135, extendWith: 'mirror' }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' });
  return sharp({ create: { width: L.w, height: L.h, channels: 3, background: '#ff00ff' } }).composite(await Promise.all(L.cells.map(async (c) => ({ input: await solid(c), left: Math.round(c.cx - c.w / 2), top: Math.round(c.cy - c.h / 2) })))).jpeg({ quality: 92, chromaSubsampling: '4:4:4' });
}

const LOOK = 'cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details';
export function prompt(id) {
  const L = layout(id), sheet = SHEETS[id], items = Object.entries(sheet.items);
  if (L.bg) return `Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: ${LOOK}. It shows ${items[0][1]}. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.`;
  const rest = (id === 'glass' ? 'Paint the glass as pale, milky and fully opaque, so nothing shows through it. ' : '') + 'Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.';
  if (sheet.cols === 1) return `Image 1 shows the painting style. Image 2 is a flat placeholder for one game picture. Repaint it as a finished illustration in the style of image 1: ${LOOK}. It shows ${items[0][1]}. Keep the outline, position and size of image 2. ${rest}`;
  const rows = [];
  for (let i = 0; i < items.length; i += sheet.cols) rows.push(`Row ${i / sheet.cols + 1}: ${items.slice(i, i + sheet.cols).map(([, d]) => d).join('; ')}.`);
  return `Image 1 shows the painting style. Image 2 is a sheet of ${items.length} flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: ${LOOK}. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly ${items.length} separate objects, ${sheet.cols} per row, not touching each other. ${rows.join(' ')} ${rest}`;
}

async function styleBoard() {
  const L = 'legacy/public-assets', pick = ['ingredients/avocado', 'ingredients/lemon', 'ingredients/onion', 'ingredients/radish', 'props/mixing_bowl', 'props/tool_whisk', 'props/bento_box', 'ingredients/mango'];
  const parts = [{ input: await sharp(painted('capy_happy')).resize(620, 820, { fit: 'contain', background: '#0000' }).toBuffer(), left: 20, top: 30 }];
  for (const [i, p] of pick.entries()) parts.push({ input: await sharp(at(L, `${p}.png`)).trim().resize(290, 290, { fit: 'contain', background: '#0000' }).toBuffer(), left: 680 + (i % 4) * 330, top: 70 + Math.floor(i / 4) * 400 });
  const room = at('legacy/src-assets/images/dining_capy_bg_1797778637654.jpg');
  parts.push({ input: await sharp(room).resize(2048, 1148, { fit: 'cover' }).toBuffer(), left: 0, top: 900 });
  await sharp({ create: { width: 2048, height: 2048, channels: 3, background: '#fbf4e6' } }).composite(parts).jpeg({ quality: 90 }).toFile(at('style.jpg'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.mkdirSync(at('guides'), { recursive: true });
  await styleBoard();
  let md = `# Painting the game with Gemini\n\n${Object.keys(SHEETS).length} pictures repaint the whole game. Each one goes like this:\n\n1. Start a **new** Gemini chat with image generation.\n2. Attach \`art/style.jpg\` first, then the guide picture \`art/guides/<sheet>.jpg\`.\n3. Paste the prompt for that sheet from below.\n4. Save the result as \`art/gemini/<sheet>.png\` (the name must match) and run \`npm run art:import\`.\n\nThe importer removes the magenta, cuts the sheet up and fits every object to the place of the old drawing. To undo one object, delete \`art/custom/<name>.webp\` and run \`npm run art\`.\n\nWith a paid Gemini API key in \`GEMINI_API_KEY\`, \`npm run art:gemini -- <sheet> [<sheet>…]\` does steps 1 to 3.\n\nIf a sheet comes back with something missing or moved, ask for it again in a new chat.\n`;
  for (const id of Object.keys(SHEETS)) {
    await (await guide(id)).toFile(at('guides', `${id}.jpg`));
    md += `\n## ${id}\n\nAttach \`art/style.jpg\` and \`art/guides/${id}.jpg\`. Shape: ${layout(id).ratio}.\n\n\`\`\`text\n${prompt(id)}\n\`\`\`\n`;
  }
  fs.writeFileSync(at('PROMPTS.md'), md);
  console.log(`${Object.keys(SHEETS).length} guides written`);
}
