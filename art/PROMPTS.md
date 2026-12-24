# Painting the game with Gemini

37 pictures repaint the whole game. Each one goes like this:

1. Start a **new** Gemini chat with image generation.
2. Attach `art/style.jpg` first, then the guide picture `art/guides/<sheet>.jpg`.
3. Paste the prompt for that sheet from below.
4. Save the result as `art/gemini/<sheet>.png` (the name must match) and run `npm run art:import`.

The importer removes the magenta, cuts the sheet up and fits every object to the place of the old drawing. To undo one object, delete `art/custom/<name>.webp` and run `npm run art`.

With a paid Gemini API key in `GEMINI_API_KEY`, `npm run art:gemini -- <sheet> [<sheet>…]` does steps 1 to 3.

If a sheet comes back with something missing or moved, ask for it again in a new chat.

## bg_kitchen

Attach `art/style.jpg` and `art/guides/bg_kitchen.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a cozy cottage kitchen: striped cream wall, sunny window with a scalloped coral awning, wooden shelves crowded with jars, herb pots, cups and copper pans, two glowing pendant lamps, a mint tile strip. Keep the lower third plain, a counter covers it. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_dining

Attach `art/style.jpg` and `art/guides/bg_dining.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a warm little restaurant corner: windows with coral curtains and sunlight falling in, pendant lamps, plants on the sill, wood panelling. Keep the lower half plain, a table covers it. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_garden

Attach `art/style.jpg` and `art/guides/bg_garden.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a storybook vegetable garden: blue sky with soft clouds, layered misty hills, hedge, picket fence with little flowers, rich brown soil at the bottom. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_field

Attach `art/style.jpg` and `art/guides/bg_field.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows the same garden seen closer: picket fence high up, a big bed of rich brown furrowed soil below. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_counter

Attach `art/style.jpg` and `art/guides/bg_counter.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a speckled cream stone worktop seen from above, with a wooden edge and mint cabinet doors below it. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_wood

Attach `art/style.jpg` and `art/guides/bg_wood.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows warm honey wooden planks seen from above, soft grain, very low contrast. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_mint

Attach `art/style.jpg` and `art/guides/bg_mint.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows mint glazed kitchen tiles seen from above, very low contrast. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_tile

Attach `art/style.jpg` and `art/guides/bg_tile.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows cream glazed kitchen tiles seen from above, very low contrast. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_gingham

Attach `art/style.jpg` and `art/guides/bg_gingham.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a coral and cream gingham tablecloth seen from above, soft linen weave, flat. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## bg_gingham_blue

Attach `art/style.jpg` and `art/guides/bg_gingham_blue.jpg`. Shape: 9:16.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for a game background. Repaint image 2 as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a pale blue and cream gingham tablecloth seen from above, soft linen weave, flat. Keep the layout and the height of every horizontal line of image 2 exactly, but make it far richer and more atmospheric. Portrait 9:16, full bleed. Colours a little softer and paler than the objects in image 1, so things placed on top stand out. No people, no animals, no text, no frame.
```

## kitchen_front

Attach `art/style.jpg` and `art/guides/kitchen_front.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for one game picture. Repaint it as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows the kitchen counter in front of the room, cut out: wooden top, mint cabinet doors with round knobs. Keep the outline, position and size of image 2. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## table_front

Attach `art/style.jpg` and `art/guides/table_front.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for one game picture. Repaint it as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows a bare wooden dining table seen from the front, cut out: honey wooden top, darker panel and legs below. Keep the outline, position and size of image 2. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## capy_love

Attach `art/style.jpg` and `art/guides/capy_love.jpg`. Shape: 3:4.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for one game picture. Repaint it as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows the chef capybara from the style picture with big red heart eyes and a delighted open smile. Same bust pose, same hat with the tangerine, same crop. Keep the outline, position and size of image 2. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## capy_sad

Attach `art/style.jpg` and `art/guides/capy_sad.jpg`. Shape: 3:4.

```text
Image 1 shows the painting style. Image 2 is a flat placeholder for one game picture. Repaint it as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. It shows the chef capybara from the style picture, comically angry: slanted eyebrows, puffed cheeks, small pout. Same bust pose, same hat with the tangerine, same crop. Keep the outline, position and size of image 2. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## stove

Attach `art/style.jpg` and `art/guides/stove.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 4 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 4 separate objects, 2 per row, not touching each other. Row 1: an induction hob, one round plate, one knob; an empty cast-iron frying pan from above, handle pointing down. Row 2: an empty steel pot from above with two handles; a mint two-slot toaster. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## garden

Attach `art/style.jpg` and `art/guides/garden.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 4 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 4 separate objects, 2 per row, not touching each other. Row 1: a climbing tomato plant with leaves and no fruit; a wooden trellis with a climbing vine and no fruit. Row 2: a low strawberry bush with leaves and no fruit; a small bunch of flowers. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## paper

Attach `art/style.jpg` and `art/guides/paper.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 4 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 4 separate objects, 2 per row, not touching each other. Row 1: a tall open recipe book with empty paper, filling its whole cell; a wooden clipboard with an empty sheet of paper. Row 2: an empty wooden sign; an oven mitt. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## blender

Attach `art/style.jpg` and `art/guides/blender.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 4 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 4 separate objects, 2 per row, not touching each other. Row 1: the inside back of an open burlap sack; the front of the same burlap sack. Row 2: only the motor base of a blender, in the lower part; a rolled-up pink gingham tablecloth standing upright. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## sink

Attach `art/style.jpg` and `art/guides/sink.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: an empty blue-grey enamel kitchen sink from above; an empty wire basket from above; a curved chrome tap. Row 2: a sink drain; a pink rubber plug; a red round tap knob. Row 3: the open flap of a built-in bin; a small mound of soil; a small hole in soil. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## dishes

Attach `art/style.jpg` and `art/guides/dishes.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: an empty plate with a pink rim, from above; a small empty plate, tilted view; a small empty round dish. Row 2: an empty rectangular dish; an empty oval platter; an empty yellow mixing bowl from above. Row 3: an empty pink bowl from above; a tiny empty sauce bowl; a folded napkin. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## wood

Attach `art/style.jpg` and `art/guides/wood.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a wooden chopping board; an empty coral bento box: one large and two small compartments; an empty wooden serving tray. Row 2: an empty woven basket; a flat bamboo sushi mat; the same bamboo mat rolled up. Row 3: a coral square napkin turned like a diamond; an egg carton with two empty cups, no lid; one sheet of nori. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## tools

Attach `art/style.jpg` and `art/guides/tools.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a chef knife, blade up; a slotted spatula, head up; a ladle, bowl up. Row 2: a whisk, wires up; a potato masher, head up; a wooden spoon, bowl up. Row 3: kitchen tongs, tips on the left; an empty spoon, bowl on the left; the same spoon full of salt. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## cutlery

Attach `art/style.jpg` and `art/guides/cutlery.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a fork; a table knife; a table spoon. Row 2: a pair of chopsticks; a white squeeze bottle, tip up; a red squeeze bottle, tip up. Row 3: a cream squeeze bottle, tip up; a glass oil bottle, opaque; a pepper shaker. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## pantry

Attach `art/style.jpg` and `art/guides/pantry.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: an open salt jar; an open flour bag; a honey jar. Row 2: a milk bottle; a closed can of sweetcorn with a pull tab; the same can, open and full of corn. Row 3: the same can, open and empty; a block of butter; a small heap of finely chopped garlic. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## tomato

Attach `art/style.jpg` and `art/guides/tomato.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a ripe tomato; the same tomato, green and unripe; the same tomato, sliced and still in shape. Row 2: a cut-off tomato top; one round tomato slice; a heap of tomato cubes. Row 3: a cucumber; the same cucumber, sliced and still in shape; a cut-off cucumber end. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## greens

Attach `art/style.jpg` and `art/guides/greens.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: one round cucumber slice; a heap of cucumber cubes; a romaine lettuce lying sideways. Row 2: the same lettuce, chopped and still in shape; a cut-off lettuce root; one frilly lettuce leaf. Row 3: a yellow bell pepper; a cut-off pepper stem; a heap of yellow pepper cubes. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## roots

Attach `art/style.jpg` and `art/guides/roots.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a carrot; the same carrot, sliced and still in shape; cut-off carrot leaves. Row 2: one carrot slice; an onion; the same onion, peeled and sliced. Row 3: a cut-off onion root; a potato; the same potato, sliced. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## forest

Attach `art/style.jpg` and `art/guides/forest.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a mushroom; the same mushroom, sliced and still in shape; one mushroom slice. Row 2: a broccoli head; the same broccoli, cut into florets; one broccoli floret. Row 3: a bunch of scallions; the same scallions, chopped and still in shape; loose chopped scallion rings. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## fruit

Attach `art/style.jpg` and `art/guides/fruit.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a strawberry; the same strawberry, sliced and still in shape; one strawberry slice. Row 2: a cut-off strawberry top; a banana; the same banana, peeled and sliced. Row 3: one banana slice; a few blueberries; one blueberry. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## bright

Attach `art/style.jpg` and `art/guides/bright.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a starfruit; the same starfruit, sliced and still in shape; one star-shaped starfruit slice. Row 2: half a lemon, cut side up; one lemon slice; a fan of avocado slices. Row 3: a heap of sweetcorn kernels; a round heap of mixed diced salad; a sprig of mint. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## eggs

Attach `art/style.jpg` and `art/guides/eggs.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a brown egg; the left half of a cracked egg shell; the right half of a cracked egg shell. Row 2: a few empty egg shells; a raw egg just cracked into a pan: pale glossy white, round yolk; the same egg fried: opaque white, golden crisp edge. Row 3: egg yolks; half a boiled egg; a sprig of rosemary. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## mains

Attach `art/style.jpg` and `art/guides/mains.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a slice of white bread; the same slice, golden toasted; a small pat of butter. Row 2: a raw salmon fillet; the same fillet, seared golden with grill marks; a little octopus sausage, raw and pale. Row 3: a raw marbled steak; the same steak, seared brown with grill marks; the same steak, partly cut into pink slices. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## rice

Attach `art/style.jpg` and `art/guides/rice.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a little octopus sausage, fried; tofu cubes; a scoop of rice. Row 2: a round bed of rice from above; rice shaped like a capybara head, without a face; a small piece of nori. Row 3: a nest of dry noodles; a swirl of ramen noodles; a block of curry roux. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## rolls

Attach `art/style.jpg` and `art/guides/rolls.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 4 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 4 separate objects, 2 per row, not touching each other. Row 1: rice spread flat in a rectangle; a whole kimbap roll. Row 2: the same kimbap roll, sliced and still in shape; one kimbap piece, cut side up. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## batter

Attach `art/style.jpg` and `art/guides/batter.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a round puddle of pancake batter; the same puddle with bubbles; one fluffy golden pancake, the same outline. Row 2: a round pool of batter from above; a round pool of tomato soup from above; a round pool of curry from above. Row 3: a round pool of golden broth from above; a ladle of curry spread out; a heap of flour. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## glass

Attach `art/style.jpg` and `art/guides/glass.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 9 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 9 separate objects, 3 per row, not touching each other. Row 1: a glass jug of water; the same jug, full of orange juice; a pink ceramic jug of pancake batter. Row 2: an empty drinking glass; the same glass, full of orange juice with an orange slice on the rim; a tall empty glass. Row 3: a pink blender lid; one ice cube; a round power button with a green light. Paint the glass as pale, milky and fully opaque, so nothing shows through it. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```

## icons

Attach `art/style.jpg` and `art/guides/icons.jpg`. Shape: 1:1.

```text
Image 1 shows the painting style. Image 2 is a sheet of 16 flat placeholder drawings for a cooking game. Repaint every one as a finished illustration in the style of image 1: cozy hand-painted storybook game art: slightly wobbly dark maroon ink outlines (#4b1d1b) of even weight, rich gouache and coloured-pencil texture, warm pastel colours, real volume with soft light from the top left and warm shading at the lower right, small charming details. Do not just trace them: add believable texture, volume and appetising detail inside each outline. Keep each object's position, size, viewing angle, direction and silhouette, because the game relies on them. Exactly 16 separate objects, 4 per row, not touching each other. Row 1: pause button; clock; light bulb; frozen clock. Row 2: heart; coin; gold star; empty grey star, same outline. Row 3: padlock; shopping cart; gear; calendar. Row 4: little house; round arrow; book; close button. Background: one flat pure magenta (#ff00ff), also inside holes and gaps. No cast shadows, no glow, no grid lines, no text, no labels.
```
