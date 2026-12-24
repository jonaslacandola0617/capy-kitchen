# Making replacement art with Gemini

The game is complete without this. Every drawing in it is code (`art/sprites`), and any one of them can be swapped for a painted picture.

## How

1. Open a chat with Gemini image generation. **Attach two pictures**:
   - `art/custom/capy_happy.png`: the style.
   - `public/art/<name>.webp`: the current drawing. This keeps the angle and proportions, which the game relies on (the pan's centre must stay the pan's centre).
2. Paste the **style prompt**, then the line for the picture you want.
3. Save the result as `art/gemini/<name>.png`. The name must match exactly.
4. Run `npm run art:import`. It removes the background, trims, resizes and rebuilds. Check it in the game with `npm run dev`.
5. Not happy? Delete `art/custom/<name>.png` and run `npm run art`.

Do a few from one group in the same chat; the style stays closer. Pairs such as raw and cooked crossfade in the game, so make them in one chat and ask for the identical outline.

## Style prompt

> Redraw the object from image 2 in exactly the painting style of image 1. Keep image 2's viewing angle, outline, proportions and position. Style: cozy hand-painted storybook sticker, thick slightly uneven dark maroon ink outline (#4b1d1b) of even weight, soft gouache fill with faint dry-brush texture, warm pastel colours, one soft highlight at the top left and one soft shade at the lower right. One object only, filling the frame with a small margin. Flat plain magenta background (#ff00ff). No cast shadow, no gradient behind the object, no text, no watermark, no extra objects.

For **backgrounds** use this instead:

> Repaint image 2 in exactly the painting style of image 1. Keep its composition and the height of every horizontal line. Portrait 9:20, full bleed, soft low-contrast colours so that objects placed on top stand out. No characters, no text, no watermark.

## Pictures (83)

### Capybara poses (most valuable: today these two are the happy picture with drawn-on hearts or eyebrows)

| File name | Size | Add this line |
| --- | --- | --- |
| `capy_love` | 670 x 900 | The SAME chef capybara, eyes turned into red hearts, mouth open in delight, one paw giving a thumbs up at chest height, bust view, same crop. |
| `capy_sad` | 670 x 900 | The SAME chef capybara, comically angry: frowning eyebrows, puffed cheeks, small downturned mouth, bust view, same crop. The game adds the flames. |

### Backgrounds (full-bleed scenes, portrait 9:20, nothing important near the edges)

| File name | Size | Add this line |
| --- | --- | --- |
| `bg_kitchen` | 1080 x 2400 | A cozy cottage kitchen seen straight on: cream striped wall, window with a scalloped coral awning in the centre, wooden shelves with jars and herb pots left and right, hanging utensils, two coral pendant lamps, mint tile strip; the lower third is plain because a counter covers it. |
| `bg_dining` | 1080 x 2400 | A warm dining room seen straight on: two windows with coral curtains, small framed heart picture, two pendant lamps, wood panelling below; the lower half is plain because a table covers it. |
| `bg_garden` | 1080 x 2400 | A vegetable garden seen straight on: blue sky, soft clouds, layered mint hills, picket fence at 60% of the height, bare brown soil from 67% of the height down. |
| `bg_field` | 1080 x 2400 | The same garden with a lower horizon: fence at 36% of the height, bare brown furrowed soil from 48% of the height down. |
| `bg_counter` | 1080 x 2400 | A speckled cream stone worktop seen from above, filling the top 70%; below it a wooden edge and mint cabinet doors. |
| `bg_wood` | 1080 x 2400 | Warm honey wooden planks seen from above, horizontal boards, very low contrast. |
| `bg_tile` | 1080 x 2400 | Cream square kitchen tiles seen from above, very low contrast. |
| `bg_mint` | 1080 x 2400 | Mint square kitchen tiles seen from above, very low contrast. |
| `bg_gingham` | 1080 x 2400 | A coral and cream gingham tablecloth seen from above, flat, no folds. |
| `bg_gingham_blue` | 1080 x 2400 | A pale blue and cream gingham tablecloth seen from above, flat, no folds. |

### Finished dishes (book, clipboard and serving)

| File name | Size | Add this line |
| --- | --- | --- |
| `dish_toast` | 520 x 520 | The finished toast dish, seen from directly above, all toppings kept in the same places. |
| `dish_sandwich` | 520 x 520 | The finished sandwich dish, seen from directly above, all toppings kept in the same places. |
| `dish_salmon` | 520 x 520 | The finished salmon dish, seen from directly above, all toppings kept in the same places. |
| `dish_soup` | 520 x 520 | The finished soup dish, seen from directly above, all toppings kept in the same places. |
| `dish_pancakes` | 520 x 520 | The finished pancakes dish, seen from directly above, all toppings kept in the same places. |
| `dish_kimbap` | 520 x 520 | The finished kimbap dish, seen from directly above, all toppings kept in the same places. |
| `dish_smoothie` | 520 x 740 | The finished smoothie dish, seen from directly above, all toppings kept in the same places. |
| `dish_salad` | 520 x 520 | The finished salad dish, seen from directly above, all toppings kept in the same places. |
| `dish_ramen` | 520 x 520 | The finished ramen dish, seen from directly above, all toppings kept in the same places. |
| `dish_steak` | 520 x 520 | The finished steak dish, seen from directly above, all toppings kept in the same places. |
| `dish_curry` | 520 x 520 | The finished curry dish, seen from directly above, all toppings kept in the same places. |
| `dish_bento` | 900 x 660 | The finished bento dish, seen from directly above, all toppings kept in the same places. |

### Ingredients and cooked food

| File name | Size | Add this line |
| --- | --- | --- |
| `salmon_raw` | 440 x 250 | A raw salmon fillet. |
| `salmon_cooked` | 440 x 250 | The same fillet pan-seared with grill marks. |
| `steak_raw` | 410 x 310 | A raw marbled steak. |
| `steak_cooked` | 410 x 310 | The same steak seared dark brown with grill marks. |
| `steak_sliced` | 460 x 330 | The same steak with a few pink slices cut off. |
| `egg_raw` | 300 x 290 | A raw egg in a pan: clear glossy white, round yolk. |
| `egg_fried` | 300 x 290 | The same egg fried: opaque white, crisp edge. |
| `toast` | 322 x 312 | One slice of golden toast. |
| `bread` | 322 x 312 | The same slice, untoasted. |
| `lettuce` | 380 x 320 | A whole romaine lettuce lying sideways, root on the left. |
| `tomato` | 240 x 240 | A ripe tomato. |
| `tomato_green` | 240 x 240 | The same tomato, unripe. |
| `cucumber` | 370 x 180 | A cucumber lying sideways. |
| `bell_pepper` | 240 x 270 | A yellow bell pepper. |
| `cucumber_dice` | 370 x 180 | A compact heap of small diced cucumber cubes. |
| `tomato_dice` | 240 x 240 | A compact heap of small diced tomato cubes. |
| `pepper_dice` | 240 x 270 | A compact heap of small diced yellow pepper cubes. |
| `corn_heap` | 260 x 200 | A compact heap of sweetcorn kernels. |
| `salad_mix` | 440 x 400 | A round heap of mixed diced salad: cucumber, tomato, yellow pepper, onion, corn. |
| `lemon_half` | 210 x 210 | Half a lemon, cut side up. |
| `carrot` | 400 x 190 | A carrot lying sideways, leaves on the right. |
| `broccoli` | 230 x 262 | A broccoli head. |
| `mushroom` | 230 x 220 | A white mushroom. |
| `potato` | 290 x 200 | A potato. |
| `onion` | 220 x 240 | An onion. |
| `scallion` | 400 x 130 | A bunch of scallions lying sideways. |
| `strawberry` | 190 x 220 | A strawberry. |
| `banana` | 370 x 210 | A banana. |
| `starfruit` | 320 x 200 | A starfruit. |
| `pancake` | 330 x 320 | One fluffy pancake from above. |
| `rice_capy` | 420 x 360 | A mound of rice shaped like a capybara head, no face. |
| `noodles` | 340 x 320 | A swirl of ramen noodles from above. |

### Kitchenware

| File name | Size | Add this line |
| --- | --- | --- |
| `pan` | 520 x 720 | A cast-iron frying pan, handle pointing down. |
| `pot` | 660 x 540 | A steel pot with two handles, empty. |
| `stove` | 600 x 720 | A single induction hob. |
| `toaster` | 440 x 610 | A mint two-slot toaster. |
| `board` | 640 x 440 | A wooden chopping board. |
| `knife` | 130 x 560 | A chef knife, blade up. |
| `spatula` | 170 x 460 | A slotted spatula, head up. |
| `tongs` | 430 x 130 | Kitchen tongs, tips on the left. |
| `ladle` | 190 x 520 | A ladle, bowl up. |
| `whisk` | 180 x 500 | A whisk, wires up. |
| `corn_can` | 220 x 300 | A closed can of sweetcorn with a pull tab. |
| `corn_can_open` | 220 x 300 | The same can, open and full. |
| `corn_can_empty` | 220 x 300 | The same can, open and empty. |
| `wood_spoon` | 130 x 420 | A wooden cooking spoon, bowl up. |
| `mayo` | 150 x 370 | A white squeeze bottle with a pointed tip. |
| `cloth_roll` | 130 x 600 | A rolled-up pink and cream gingham tablecloth, standing upright. |
| `oil` | 160 x 430 | A glass oil bottle. |
| `pepper` | 130 x 230 | A pepper shaker. |
| `salt` | 190 x 230 | An open salt jar. |
| `milk` | 180 x 330 | A glass milk bottle. |
| `flour` | 230 x 290 | An open flour bag. |
| `honey` | 200 x 260 | A honey jar. |
| `plate` | 480 x 480 | An empty plate with a pink rim, from above. |
| `bowl_serve` | 480 x 480 | An empty pink bowl, from above. |
| `bowl_mix` | 520 x 520 | An empty yellow mixing bowl, from above. |
| `sack_front` | 480 x 480 | The front of a burlap sack with a folded rim, the opening cut away. |
| `bento` | 860 x 620 | An empty coral bento box with one large and two small compartments. |

For the two capybara poses, attach only `capy_happy.png` and replace "the object from image 2" with "this character".

Anything else in `public/art` can be replaced the same way: use its file name and describe what it shows.
