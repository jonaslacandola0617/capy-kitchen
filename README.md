# Capy Kitchen

A cozy, hands-on cooking game for phones and desktop. Pick vegetables, wash them, chop, fry, blend, roll and plate twelve dishes for Chef Capybara.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Game at http://localhost:3000. `/?level=3&scene=2` opens one table (scenes count from 0) |
| `npm run build` | Type check and production build in `dist/` |
| `npm test` | Plays every scene of every level headlessly, plus the rules for stars, hearts, coins and gifts |
| `npm run e2e` | Plays every level in a real browser. Run `npm run build` first; needs Playwright with Chromium |
| `npm run art` | Rebuilds changed drawings into `public/art` |
| `npm run art:guides` | Writes the guide sheets to send to Gemini, and [art/PROMPTS.md](art/PROMPTS.md) |
| `npm run art:gemini -- <sheet>` | Paints sheets through the Gemini API (needs a paid `GEMINI_API_KEY`) |
| `npm run art:import` | Cuts up the painted sheets in `art/gemini` and uses them in place of the drawings. See [art/PROMPTS.md](art/PROMPTS.md) |

## How it is put together

- `src/game/engine/scene.ts`: a table is a list of props and a graph of tasks: `drag`, `use` (pour, shake, stir), `scoop`, `dip`, `cut`, `tap`, `swipe`, `wait`. Each task knows the gesture that completes it; the glove, the hint booster and both test bots use that.
- `src/game/scenes.ts`: the kitchen tables (garden, sink and board, toaster, pan, pot, salad bowl, blender, bamboo mat, plating, serving).
- Rules: a wrong ingredient, or using something before its turn, is a mistake. More than 3 mistakes cost one star, more than 7 cost two; finishing with under 12% of the time left costs one more. Being early while something is still cooking is never a mistake.
- `src/game/levels.ts`: the menu. A level is a name, a time and a list of tables.
- `src/game/dishes.json`: where each ingredient sits on the plate. The game and the finished dish pictures both read it.
- `src/game/run.ts`: one attempt at a level: clock, stars, hints. `src/game/save.ts`: progress, hearts, shop, gifts.
- `src/ui`: menus and the on-screen controls.
- `art/legacy`: the artwork of the first version. Not used and not shipped.

### Add a level

```ts
{ id: 13, name: 'Banana Toast', blurb: 'Sweet and quick.', dish: 'dish_banana', time: 300,
  scenes: [prep('banana'), toaster(), assemble('banana'), serve('banana')] }
```

Add `banana` to `dishes.json`, run `npm run art`, and `npm test` tells you whether it can be finished.
