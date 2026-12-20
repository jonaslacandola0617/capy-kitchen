import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MISTAKES_BEFORE_HELPER,
  addIngredientToPan,
  advanceStep,
  buildRecipeSteps,
  chopIngredient,
  clearScrapInPlace,
  crackEgg,
  createCookingSession,
  createInitialProgress,
  getActiveChopItem,
  loadProgress,
  markRecipeCompleted,
  nudgeHen,
  pickIngredient,
  placeKnifeOnBoard,
  placePrepItem,
  plateIngredient,
  pourOil,
  recordMistake,
  saveProgress,
  sprinkleGarnish,
  stirPan,
  tickIdleTimer,
  toggleWater,
  turnOnStove,
  washIngredient,
} from './cookingEngine';
import { INGREDIENTS } from './ingredients';
import { RECIPES } from './recipes';

test('Sunny Egg Rice builds unified real-world steps (no separate trash step) and runs end-to-end', () => {
  const recipe = RECIPES.find((r) => r.name === 'Sunny Egg Rice')!;
  const steps = buildRecipeSteps(recipe);
  assert.deepEqual(steps, [
    'pick',
    'wash',
    'crack',
    'chop',
    'stove',
    'oil',
    'saute',
    'plate',
  ]);

  let s = createCookingSession(recipe);
  assert.equal(INGREDIENTS.egg.needsWash, false);
  assert.equal(INGREDIENTS.egg.prepAction, 'crack');
  assert.equal(INGREDIENTS.rice.needsWash, false);
  assert.equal(INGREDIENTS.rice.prepAction, 'none');

  const carrots = s.items.filter((i) => i.id === 'carrot');
  assert.equal(carrots.length, 3);

  for (const c of carrots) {
    const r = pickIngredient(s, c.instanceId);
    assert.equal(r.changed, true);
    s = r.state;
  }
  const egg = s.items.find((i) => i.id === 'egg')!;
  assert.equal(pickIngredient(s, egg.instanceId).changed, false);

  s = nudgeHen(s).state;
  const eggRes = pickIngredient(s, egg.instanceId);
  assert.equal(eggRes.stepCleared, true);
  s = advanceStep(eggRes.state);
  assert.equal(s.step, 'wash');

  assert.equal(washIngredient(s, carrots[0].instanceId).changed, false);
  s = toggleWater(s).state;
  for (let i = 0; i < carrots.length; i++) {
    const w = washIngredient(s, carrots[i].instanceId);
    assert.equal(w.stepCleared, i === carrots.length - 1);
    s = w.state;
  }
  s = advanceStep(s);
  assert.equal(s.step, 'crack');

  // Crack the fresh egg, then toss eggshell halves right on the Crack screen!
  let cRes = crackEgg(s, egg.instanceId);
  assert.equal(cRes.crackedNow, false);
  s = cRes.state;
  cRes = crackEgg(s, egg.instanceId);
  assert.equal(cRes.crackedNow, true);
  assert.equal(cRes.stepCleared, false);
  s = cRes.state;
  const shellRes = clearScrapInPlace(s, egg.instanceId);
  assert.equal(shellRes.stepCleared, true);
  s = advanceStep(shellRes.state);
  assert.equal(s.step, 'chop');

  // Cut ONE carrot at a time: whole -> midcut -> chopped -> scrap binned -> prep dish!
  s = placeKnifeOnBoard(s).state;
  for (let i = 0; i < carrots.length; i++) {
    const active = getActiveChopItem(s)!;
    assert.equal(active.instanceId, carrots[i].instanceId);

    // Chopping a non-active carrot is blocked
    if (i === 0) {
      assert.equal(chopIngredient(s, carrots[1].instanceId).changed, false);
    }

    s = chopIngredient(s, active.instanceId).state; // midcut
    const fin = chopIngredient(s, active.instanceId); // chopped
    assert.equal(fin.itemFinished, true);
    assert.equal(fin.stepCleared, false);
    s = fin.state;

    // Bin carrot top scrap in same chop scene
    const sc = clearScrapInPlace(s, active.instanceId);
    assert.equal(sc.changed, true);
    assert.equal(sc.stepCleared, false);
    s = sc.state;

    // Move cut pieces into prep dish
    const pr = placePrepItem(s, active.instanceId);
    assert.equal(pr.changed, true);
    assert.equal(pr.stepCleared, i === carrots.length - 1);
    s = pr.state;
  }

  s = advanceStep(s);
  assert.equal(s.step, 'stove');
  s = advanceStep(turnOnStove(s).state);
  assert.equal(s.step, 'oil');
  s = advanceStep(pourOil(s).state);
  assert.equal(s.step, 'saute');

  for (const item of s.items) {
    s = addIngredientToPan(s, item.instanceId).state;
  }
  for (let i = 0; i < s.stirTarget; i++) {
    const st = stirPan(s);
    s = st.state;
    if (i === s.stirTarget - 1) assert.equal(st.stepCleared, true);
  }
  assert.equal(s.items.every((i) => i.cooked), true);

  s = advanceStep(s);
  assert.equal(s.step, 'plate');
  for (const item of s.items) {
    s = plateIngredient(s, item.instanceId).state;
  }
  s = advanceStep(sprinkleGarnish(s).state);
  assert.equal(s.completed, true);
});

test('Cozy Bento Box only washes starfruit and creates zero fake starfruit scraps', () => {
  const recipe = RECIPES[0];
  const steps = buildRecipeSteps(recipe);
  assert.equal(steps.includes('trash'), false);
  assert.equal(INGREDIENTS.starfruit.hasScrap, false);
  const s = createCookingSession(recipe);
  const toWash = s.items.filter((i) => !i.washed);
  assert.ok(toWash.every((i) => i.id === 'starfruit'));
  assert.equal(toWash.length, 3);
  assert.equal(s.items.filter((i) => i.id === 'rice')[0].picked, true);
  assert.equal(s.items.filter((i) => i.id === 'salmon')[0].picked, true);
  assert.equal(s.items.filter((i) => i.id === 'sausage')[0].picked, true);
});

test('gentle helper activates after 3 mistakes or 10 seconds idle', () => {
  let s = createCookingSession(RECIPES[0]);
  assert.equal(s.helperActive, false);
  for (let i = 0; i < MISTAKES_BEFORE_HELPER - 1; i++) {
    s = recordMistake(s);
    assert.equal(s.helperActive, false);
  }
  s = recordMistake(s);
  assert.equal(s.helperActive, true);

  let idleSession = createCookingSession(RECIPES[0]);
  idleSession = tickIdleTimer(idleSession, 9.5);
  assert.equal(idleSession.helperActive, false);
  idleSession = tickIdleTimer(idleSession, 0.5);
  assert.equal(idleSession.helperActive, true);
});

test('progress persists unlocks and completion stamps', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
  let p = createInitialProgress();
  const res = markRecipeCompleted(p, 1);
  assert.equal(res.isNewlyUnlocked, true);
  p = res.progress;
  saveProgress(p, mockStorage);
  const loaded = loadProgress(mockStorage);
  assert.deepEqual(loaded.completedIds, [1]);
  assert.equal(loaded.unlockedUpTo, 2);
});
