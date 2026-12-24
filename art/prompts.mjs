/** node art/prompts.mjs: writes art/PROMPTS.md from the sprite registry, so names and sizes are never out of date. */
import fs from 'node:fs';
import { SPRITES } from './lib.mjs';
for (const f of ['props', 'food', 'scenes', 'dishes']) await import(`./sprites/${f}.mjs`);

const LIST = {
  'Capybara poses (most valuable: today these two are the happy picture with drawn-on hearts or eyebrows)': {
    capy_love: 'the SAME chef capybara, eyes turned into red hearts, mouth open in delight, one paw giving a thumbs up at chest height, bust view, same crop',
    capy_sad: 'the SAME chef capybara, comically angry: frowning eyebrows, puffed cheeks, small downturned mouth, bust view, same crop. The game adds the flames',
  },
  'Backgrounds (full-bleed scenes, portrait 9:20, nothing important near the edges)': {
    bg_kitchen: 'a cozy cottage kitchen seen straight on: cream striped wall, window with a scalloped coral awning in the centre, wooden shelves with jars and herb pots left and right, hanging utensils, two coral pendant lamps, mint tile strip; the lower third is plain because a counter covers it',
    bg_dining: 'a warm dining room seen straight on: two windows with coral curtains, small framed heart picture, two pendant lamps, wood panelling below; the lower half is plain because a table covers it',
    bg_garden: 'a vegetable garden seen straight on: blue sky, soft clouds, layered mint hills, picket fence at 60% of the height, bare brown soil from 67% of the height down',
    bg_field: 'the same garden with a lower horizon: fence at 36% of the height, bare brown furrowed soil from 48% of the height down',
    bg_counter: 'a speckled cream stone worktop seen from above, filling the top 70%; below it a wooden edge and mint cabinet doors',
    bg_wood: 'warm honey wooden planks seen from above, horizontal boards, very low contrast',
    bg_tile: 'cream square kitchen tiles seen from above, very low contrast',
    bg_mint: 'mint square kitchen tiles seen from above, very low contrast',
    bg_gingham: 'a coral and cream gingham tablecloth seen from above, flat, no folds',
    bg_gingham_blue: 'a pale blue and cream gingham tablecloth seen from above, flat, no folds',
  },
  'Finished dishes (book, clipboard and serving)': Object.fromEntries(Object.keys(SPRITES).filter((n) => /^dish_(?!round)/.test(n)).map((n) => [n, `the finished ${n.slice(5)} dish, seen from directly above, all toppings kept in the same places`])),
  'Ingredients and cooked food': {
    salmon_raw: 'a raw salmon fillet', salmon_cooked: 'the same fillet pan-seared with grill marks', steak_raw: 'a raw marbled steak', steak_cooked: 'the same steak seared dark brown with grill marks', steak_sliced: 'the same steak with a few pink slices cut off',
    egg_raw: 'a raw egg in a pan: clear glossy white, round yolk', egg_fried: 'the same egg fried: opaque white, crisp edge', toast: 'one slice of golden toast', bread: 'the same slice, untoasted',
    lettuce: 'a whole romaine lettuce lying sideways, root on the left', tomato: 'a ripe tomato', tomato_green: 'the same tomato, unripe', cucumber: 'a cucumber lying sideways', bell_pepper: 'a yellow bell pepper', cucumber_dice: 'a compact heap of small diced cucumber cubes', tomato_dice: 'a compact heap of small diced tomato cubes', pepper_dice: 'a compact heap of small diced yellow pepper cubes', corn_heap: 'a compact heap of sweetcorn kernels', salad_mix: 'a round heap of mixed diced salad: cucumber, tomato, yellow pepper, onion, corn', lemon_half: 'half a lemon, cut side up', carrot: 'a carrot lying sideways, leaves on the right', broccoli: 'a broccoli head',
    mushroom: 'a white mushroom', potato: 'a potato', onion: 'an onion', scallion: 'a bunch of scallions lying sideways', strawberry: 'a strawberry', banana: 'a banana', starfruit: 'a starfruit', pancake: 'one fluffy pancake from above', rice_capy: 'a mound of rice shaped like a capybara head, no face', noodles: 'a swirl of ramen noodles from above',
  },
  'Kitchenware': {
    pan: 'a cast-iron frying pan, handle pointing down', pot: 'a steel pot with two handles, empty', stove: 'a single induction hob', toaster: 'a mint two-slot toaster', board: 'a wooden chopping board', knife: 'a chef knife, blade up', spatula: 'a slotted spatula, head up', tongs: 'kitchen tongs, tips on the left', ladle: 'a ladle, bowl up', whisk: 'a whisk, wires up',
    corn_can: 'a closed can of sweetcorn with a pull tab', corn_can_open: 'the same can, open and full', corn_can_empty: 'the same can, open and empty', wood_spoon: 'a wooden cooking spoon, bowl up', mayo: 'a white squeeze bottle with a pointed tip', cloth_roll: 'a rolled-up pink and cream gingham tablecloth, standing upright', oil: 'a glass oil bottle', pepper: 'a pepper shaker', salt: 'an open salt jar', milk: 'a glass milk bottle', flour: 'an open flour bag', honey: 'a honey jar', plate: 'an empty plate with a pink rim, from above', bowl_serve: 'an empty pink bowl, from above', bowl_mix: 'an empty yellow mixing bowl, from above', sack_front: 'the front of a burlap sack with a folded rim, the opening cut away', bento: 'an empty coral bento box with one large and two small compartments',
  },
};
const total = Object.values(LIST).reduce((a, o) => a + Object.keys(o).length, 0);
let md = `# Making replacement art with Gemini

The game is complete without this. Every drawing in it is code (\`art/sprites\`), and any one of them can be swapped for a painted picture.

## How

1. Open a chat with Gemini image generation. **Attach two pictures**:
   - \`art/custom/capy_happy.png\`: the style.
   - \`public/art/<name>.webp\`: the current drawing. This keeps the angle and proportions, which the game relies on (the pan's centre must stay the pan's centre).
2. Paste the **style prompt**, then the line for the picture you want.
3. Save the result as \`art/gemini/<name>.png\`. The name must match exactly.
4. Run \`npm run art:import\`. It removes the background, trims, resizes and rebuilds. Check it in the game with \`npm run dev\`.
5. Not happy? Delete \`art/custom/<name>.png\` and run \`npm run art\`.

Do a few from one group in the same chat; the style stays closer. Pairs such as raw and cooked crossfade in the game, so make them in one chat and ask for the identical outline.

## Style prompt

> Redraw the object from image 2 in exactly the painting style of image 1. Keep image 2's viewing angle, outline, proportions and position. Style: cozy hand-painted storybook sticker, thick slightly uneven dark maroon ink outline (#4b1d1b) of even weight, soft gouache fill with faint dry-brush texture, warm pastel colours, one soft highlight at the top left and one soft shade at the lower right. One object only, filling the frame with a small margin. Flat plain magenta background (#ff00ff). No cast shadow, no gradient behind the object, no text, no watermark, no extra objects.

For **backgrounds** use this instead:

> Repaint image 2 in exactly the painting style of image 1. Keep its composition and the height of every horizontal line. Portrait 9:20, full bleed, soft low-contrast colours so that objects placed on top stand out. No characters, no text, no watermark.

## Pictures (${total})
`;
for (const [group, items] of Object.entries(LIST)) {
  md += `\n### ${group}\n\n| File name | Size | Add this line |\n| --- | --- | --- |\n`;
  for (const [n, d] of Object.entries(items)) {
    if (!SPRITES[n]) throw new Error(`no sprite ${n}`);
    md += `| \`${n}\` | ${SPRITES[n].w} x ${SPRITES[n].h} | ${d[0].toUpperCase()}${d.slice(1)}. |\n`;
  }
}
md += `\nFor the two capybara poses, attach only \`capy_happy.png\` and replace "the object from image 2" with "this character".\n\nAnything else in \`public/art\` can be replaced the same way: use its file name and describe what it shows.\n`;
fs.writeFileSync(new URL('./PROMPTS.md', import.meta.url), md);
console.log(`${total} prompts written`);
