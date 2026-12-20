import { INGREDIENTS } from './ingredients';
import type {
  CookingSessionState,
  CookingStepId,
  IngredientId,
  Recipe,
  SavedProgress,
  StepItemState,
} from './types';

export const PEELABLE_IDS: ReadonlySet<IngredientId> = new Set<IngredientId>([
  'carrot',
  'potato',
  'onion',
  'garlic',
  'cucumber',
  'apple',
  'peach',
  'mango',
  'radish',
]);

export function needsPeel(id: IngredientId): boolean {
  return PEELABLE_IDS.has(id);
}

export const ALL_STEP_ORDER: CookingStepId[] = [
  'pick',
  'wash',
  'crack',
  'chop',
  'stove',
  'oil',
  'saute',
  'plate',
];

export const STEP_META: Record<
  CookingStepId,
  { label: string; shortLabel: string; verb: string; helperLine: string }
> = {
  pick: {
    label: 'Pick Fresh',
    shortLabel: 'Pick',
    verb: 'Pick fresh food from the garden!',
    helperLine: 'Pull the veggies from the dirt into the basket!',
  },
  wash: {
    label: 'Wash Clean',
    shortLabel: 'Wash',
    verb: 'Turn the faucet knob to wash!',
    helperLine: 'Tap the red knob, then drag each muddy food under the water!',
  },
  crack: {
    label: 'Crack Egg',
    shortLabel: 'Crack',
    verb: 'Crack the fresh egg into the bowl!',
    helperLine: 'Tap the egg to crack it, then toss the shells in the bin!',
  },
  trash: {
    label: 'Toss Scraps',
    shortLabel: 'Toss',
    verb: 'Toss scraps in the green bin!',
    helperLine: 'Drag each scrap into the smiling green bin!',
  },
  chop: {
    label: 'Chop & Prep',
    shortLabel: 'Chop',
    verb: 'Chop one item at a time!',
    helperLine: 'Drag the knife, chop twice, then put pieces in the dish!',
  },
  stove: {
    label: 'Heat Stove',
    shortLabel: 'Stove',
    verb: 'Turn on the warm cozy stove!',
    helperLine: 'Tap the round coral stove knob to warm the pan!',
  },
  oil: {
    label: 'Pour Oil',
    shortLabel: 'Oil',
    verb: 'Pour golden oil into the pan!',
    helperLine: 'Drag the golden oil bottle over the skillet!',
  },
  saute: {
    label: 'Cook & Mix',
    shortLabel: 'Mix',
    verb: 'Add the dish and swirl to mix!',
    helperLine: 'Drag each dish into the pan, then drag the spatula in circles!',
  },
  plate: {
    label: 'Serve Dish',
    shortLabel: 'Serve',
    verb: 'Put your yummy meal together!',
    helperLine: 'Drag the cooked food to finish the dish, then serve!',
  },
};

export const MISTAKES_BEFORE_HELPER = 3;
export const IDLE_SECONDS_BEFORE_HELPER = 10;
export const STORAGE_KEY = 'capy-kitchen-progress-v1';

/**
 * Pure real-world cooking pipeline builder!
 * - NO separate trash scene: eggshell disposal happens right on the Crack screen,
 *   and veggie scraps appear and get binned right on the Chop screen while cutting!
 * - Never visits the garden for pure pantry recipes.
 * - Never washes eggs, bread, milk, butter, cheese, honey, rice, salmon, or sausage.
 * - Never chops rice, milk, honey, oats, butter, or cocoa.
 */
export function buildRecipeSteps(recipe: Recipe): CookingStepId[] {
  const defs = recipe.ingredients.map((id) => INGREDIENTS[id]);
  const steps: CookingStepId[] = [];

  if (defs.some((d) => d.source !== 'pantry')) steps.push('pick');
  if (defs.some((d) => d.needsWash)) steps.push('wash');
  if (defs.some((d) => d.prepAction === 'crack')) steps.push('crack');
  if (defs.some((d) => d.prepAction === 'chop')) steps.push('chop');
  if (recipe.cookingStyle !== 'blend') {
    steps.push('stove');
    if (recipe.cookingStyle === 'saute' || recipe.cookingStyle === 'bake') {
      steps.push('oil');
    }
  }
  steps.push('saute');
  steps.push('plate');
  return steps;
}

/**
 * Builds physical draggable item instances for the recipe.
 * When a recipe only has ONE washable garden vegetable (e.g. Cozy Bento Box's
 * starfruit or Sunny Egg Rice's carrot), lays out 3 actual individual items!
 */
export function buildRecipeItems(recipe: Recipe): StepItemState[] {
  const washableIds = recipe.ingredients.filter((id) => INGREDIENTS[id].needsWash);
  const expandSingleWashable = washableIds.length === 1;
  const out: StepItemState[] = [];

  for (const id of recipe.ingredients) {
    const def = INGREDIENTS[id];
    const count = expandSingleWashable && def.needsWash ? 3 : 1;
    for (let i = 0; i < count; i++) {
      out.push({
        instanceId: `${id}-${i}`,
        id,
        picked: def.source === 'pantry',
        washed: !def.needsWash,
        washProgress: def.needsWash ? 0 : 1,
        washPlaced: !def.needsWash,
        boardPlaced: false,
        peelProgress: needsPeel(id) ? 0 : 1,
        peeled: !needsPeel(id),
        crackProgress: def.prepAction === 'crack' ? 0 : 2,
        cracked: def.prepAction !== 'crack',
        trashed: !def.hasScrap,
        chopsDone: def.prepAction === 'chop' ? 0 : def.chopsNeeded,
        chopsNeeded: def.chopsNeeded,
        prepPlaced: def.prepAction !== 'chop',
        scrapCleared: !def.hasScrap,
        addedToPan: false,
        cooked: false,
        cookProgress: 0,
        flipped: false,
        seasoned: false,
        scooped: false,
        plated: false,
      });
    }
  }

  return out;
}

export function getActiveChopItem(state: CookingSessionState): StepItemState | undefined {
  return state.items.find(
    (i) =>
      INGREDIENTS[i.id].prepAction === 'chop' &&
      (!i.prepPlaced || (INGREDIENTS[i.id].hasScrap && !i.scrapCleared))
  );
}

export function createInitialProgress(): SavedProgress {
  return {
    completedIds: [],
    unlockedUpTo: 1,
    muted: false,
    musicOn: true,
    voiceOn: true,
    totalStars: 0,
  };
}

export function loadProgress(storage?: Pick<Storage, 'getItem'>): SavedProgress {
  const store =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return createInitialProgress();
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const completedIds = Array.isArray(parsed.completedIds)
      ? Array.from(
          new Set(
            parsed.completedIds.filter(
              (n): n is number => typeof n === 'number' && n >= 1 && n <= 100
            )
          )
        ).sort((a, b) => a - b)
      : [];
    const maxCompleted =
      completedIds.length > 0 ? Math.max(...completedIds) : 0;
    const unlockedUpTo = Math.min(
      100,
      Math.max(1, parsed.unlockedUpTo ?? 1, maxCompleted + 1)
    );
    return {
      completedIds,
      unlockedUpTo,
      muted: Boolean(parsed.muted),
      musicOn: parsed.musicOn !== false,
      voiceOn: parsed.voiceOn !== false,
      totalStars:
        typeof parsed.totalStars === 'number'
          ? parsed.totalStars
          : completedIds.length,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(
  progress: SavedProgress,
  storage?: Pick<Storage, 'setItem'>
): void {
  const store =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function markRecipeCompleted(
  progress: SavedProgress,
  recipeId: number
): { progress: SavedProgress; isNewlyUnlocked: boolean } {
  const alreadyDone = progress.completedIds.includes(recipeId);
  const completedIds = alreadyDone
    ? progress.completedIds
    : [...progress.completedIds, recipeId].sort((a, b) => a - b);
  const nextUnlocked = Math.min(
    100,
    Math.max(progress.unlockedUpTo, recipeId + 1)
  );
  return {
    isNewlyUnlocked: !alreadyDone,
    progress: {
      ...progress,
      completedIds,
      unlockedUpTo: nextUnlocked,
      totalStars: progress.totalStars + 1,
    },
  };
}

function getNextHelperTarget(state: CookingSessionState): {
  target: string;
  message: string;
} {
  switch (state.step) {
    case 'pick': {
      const hasEggPending = state.items.some(
        (i) => INGREDIENTS[i.id].source === 'farm_egg' && !i.picked
      );
      const nextVeggie = state.items.find(
        (i) =>
          INGREDIENTS[i.id].source !== 'farm_egg' &&
          INGREDIENTS[i.id].source !== 'pantry' &&
          !i.picked
      );
      if (nextVeggie) {
        const def = INGREDIENTS[nextVeggie.id];
        return {
          target: nextVeggie.instanceId,
          message: `Pull the ${def.colorWord} ${def.name.toLowerCase()} into the basket!`,
        };
      }
      if (hasEggPending && !state.henMoved) {
        return {
          target: 'hen',
          message: 'Tap the cozy hen to find the fresh egg!',
        };
      }
      const nextEgg = state.items.find(
        (i) => INGREDIENTS[i.id].source === 'farm_egg' && !i.picked
      );
      if (nextEgg) {
        return {
          target: nextEgg.instanceId,
          message: 'Drag the fresh egg into the basket!',
        };
      }
      return { target: 'basket', message: 'Basket is full!' };
    }
    case 'wash': {
      if (!state.waterOn) {
        return {
          target: 'knob',
          message: 'Turn the red knob to turn the water on!',
        };
      }
      const nextDirty = state.items.find(
        (i) => INGREDIENTS[i.id].needsWash && !i.washed
      );
      if (nextDirty) {
        const def = INGREDIENTS[nextDirty.id];
        return {
          target: nextDirty.instanceId,
          message: `Scrub the ${def.name.toLowerCase()} under the water!`,
        };
      }
      const nextClean = state.items.find(
        (i) => INGREDIENTS[i.id].needsWash && i.washed && !i.washPlaced
      );
      if (nextClean) {
        const def = INGREDIENTS[nextClean.id];
        return {
          target: `${nextClean.instanceId}-clean`,
          message: `Place the clean ${def.name.toLowerCase()} in the bowl!`,
        };
      }
      return { target: 'sink', message: 'Sparkly clean!' };
    }
    case 'crack': {
      const uncracked = state.items.find(
        (i) => INGREDIENTS[i.id].prepAction === 'crack' && !i.cracked
      );
      if (uncracked) {
        return {
          target: uncracked.instanceId,
          message: 'Tap the fresh egg to crack it into the bowl!',
        };
      }
      const shell = state.items.find(
        (i) => INGREDIENTS[i.id].prepAction === 'crack' && !i.scrapCleared
      );
      if (shell) {
        return {
          target: `${shell.instanceId}-scrap`,
          message: 'Toss the cracked eggshells into the green bin!',
        };
      }
      return { target: 'bowl', message: 'Nice cracking!' };
    }
    case 'trash': {
      const next = state.items.find(
        (i) => INGREDIENTS[i.id].hasScrap && !i.trashed
      );
      if (next) {
        const def = INGREDIENTS[next.id];
        return {
          target: next.instanceId,
          message: `Toss the ${def.scrapName} into the green bin!`,
        };
      }
      return { target: 'bin', message: 'All tidy!' };
    }
    case 'chop': {
      const active = getActiveChopItem(state);
      if (!active) return { target: 'board', message: 'All chopped!' };
      const def = INGREDIENTS[active.id];
      if (!active.boardPlaced) {
        return {
          target: `${active.instanceId}-board`,
          message: `Drag the ${def.name.toLowerCase()} onto the wooden board!`,
        };
      }
      if (needsPeel(active.id) && !active.peeled) {
        return {
          target: 'peeler',
          message: `Drag the peeler over the ${def.name.toLowerCase()}!`,
        };
      }
      if (active.chopsDone < active.chopsNeeded) {
        return {
          target: active.instanceId,
          message: `Slide the knife across the dashed line!`,
        };
      }
      if (def.hasScrap && !active.scrapCleared) {
        return {
          target: `${active.instanceId}-scrap`,
          message: `Toss the ${def.scrapName} in the green bin!`,
        };
      }
      if (!active.prepPlaced) {
        return {
          target: `${active.instanceId}-prep`,
          message: `Put the cut ${def.name.toLowerCase()} in the bowl!`,
        };
      }
      return { target: 'board', message: 'Nice slicing!' };
    }
    case 'stove':
      return {
        target: 'stove-knob',
        message: 'Tap the round coral knob to turn on the stove!',
      };
    case 'oil':
      return {
        target: 'oil',
        message: 'Drag the golden oil bottle over the warm skillet!',
      };
    case 'saute': {
      const next = state.items.find((i) => !i.addedToPan);
      if (next) {
        const def = INGREDIENTS[next.id];
        return {
          target: next.instanceId,
          message: `Drag the ${def.name.toLowerCase()} dish into the pan!`,
        };
      }
      return {
        target: 'spatula',
        message: 'Drag the spatula back and forth inside the pan!',
      };
    }
    case 'plate': {
      const next = state.items.find((i) => !i.plated);
      if (next) {
        const def = INGREDIENTS[next.id];
        return {
          target: next.instanceId,
          message: `Put the ${def.name.toLowerCase()} on the plate!`,
        };
      }
      return {
        target: 'serve',
        message: 'Tap Serve to bring dinner to Chef Capybara!',
      };
    }
  }
}

export function createCookingSession(recipe: Recipe): CookingSessionState {
  const steps = buildRecipeSteps(recipe);
  const firstStep = steps[0];
  const items = buildRecipeItems(recipe);
  const hasEggs = items.some((i) => INGREDIENTS[i.id].source === 'farm_egg');

  const initial: CookingSessionState = {
    recipe,
    steps,
    step: firstStep,
    stepIndex: 0,
    items,
    henMoved: !hasEggs,
    waterOn: false,
    knifeReady: false,
    stoveOn: false,
    oilAdded: false,
    stirCount: 0,
    stirTarget: 3,
    garnished: false,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    helperMessage: STEP_META[firstStep].helperLine,
    helperTarget: '',
    lastWordSpoken: recipe.name,
    lastPhraseSpoken:
      firstStep === 'pick'
        ? hasEggs
          ? 'Pick the veggies and tap the cozy hen!'
          : 'Pull the fresh food into the basket!'
        : STEP_META[firstStep].verb,
    completed: false,
  };
  const helper = getNextHelperTarget(initial);
  initial.helperTarget = helper.target;
  initial.helperMessage = helper.message;
  return initial;
}

export function advanceStep(state: CookingSessionState): CookingSessionState {
  const nextIndex = state.stepIndex + 1;
  if (nextIndex >= state.steps.length) {
    return {
      ...state,
      completed: true,
      helperActive: false,
      mistakesInStep: 0,
      idleSeconds: 0,
      lastWordSpoken: state.recipe.name,
      lastPhraseSpoken: state.recipe.finishLine,
    };
  }
  const nextStep = state.steps[nextIndex];
  const nextState: CookingSessionState = {
    ...state,
    step: nextStep,
    stepIndex: nextIndex,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: STEP_META[nextStep].shortLabel,
    lastPhraseSpoken: STEP_META[nextStep].verb,
  };
  const helper = getNextHelperTarget(nextState);
  nextState.helperTarget = helper.target;
  nextState.helperMessage = helper.message;
  return nextState;
}

export function recordMistake(state: CookingSessionState): CookingSessionState {
  if (state.completed) return state;
  const mistakes = state.mistakesInStep + 1;
  const helper = getNextHelperTarget(state);
  const activate = mistakes >= MISTAKES_BEFORE_HELPER || state.helperActive;
  return {
    ...state,
    mistakesInStep: mistakes,
    helperActive: activate,
    helperTarget: helper.target,
    helperMessage: helper.message,
    lastPhraseSpoken: activate ? helper.message : `Try again! ${helper.message}`,
  };
}

export function tickIdleTimer(
  state: CookingSessionState,
  deltaSeconds: number
): CookingSessionState {
  if (state.completed || deltaSeconds <= 0) return state;
  const idle = state.idleSeconds + deltaSeconds;
  if (idle >= IDLE_SECONDS_BEFORE_HELPER && !state.helperActive) {
    const helper = getNextHelperTarget(state);
    return {
      ...state,
      idleSeconds: idle,
      helperActive: true,
      helperTarget: helper.target,
      helperMessage: helper.message,
      lastPhraseSpoken: helper.message,
    };
  }
  return { ...state, idleSeconds: idle };
}

export function triggerManualHelper(
  state: CookingSessionState
): CookingSessionState {
  const helper = getNextHelperTarget(state);
  return {
    ...state,
    helperActive: true,
    helperTarget: helper.target,
    helperMessage: helper.message,
    lastPhraseSpoken: helper.message,
  };
}

export function nudgeHen(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
} {
  if (state.step !== 'pick' || state.henMoved) {
    return { state, changed: false };
  }
  const updated: CookingSessionState = {
    ...state,
    henMoved: true,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: 'Fresh Egg',
    lastPhraseSpoken: 'Bawk bawk! A warm fresh egg in the nest!',
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true };
}

export function pickIngredient(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean; stepCleared: boolean } {
  if (state.step !== 'pick') return { state, changed: false, stepCleared: false };
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.picked) {
    return { state, changed: false, stepCleared: false };
  }
  if (INGREDIENTS[target.id].source === 'farm_egg' && !state.henMoved) {
    return { state: recordMistake(state), changed: false, stepCleared: false };
  }
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, picked: true } : i
  );
  const def = INGREDIENTS[target.id];
  const allPicked = items.every((i) => i.picked);
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken: def.learnLine,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true, stepCleared: allPicked };
}

export function toggleWater(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
} {
  if (state.step !== 'wash') return { state, changed: false };
  const nextWater = !state.waterOn;
  const updated: CookingSessionState = {
    ...state,
    waterOn: nextWater,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: nextWater ? 'Water On' : 'Water Off',
    lastPhraseSpoken: nextWater
      ? 'Splash! Scrub each muddy food under the running water!'
      : 'Turn the faucet knob back on to rinse!',
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true };
}

export function washIngredient(
  state: CookingSessionState,
  instanceId: string,
  amount = 1
): { state: CookingSessionState; changed: boolean; stepCleared: boolean; cleanedNow: boolean } {
  if (state.step !== 'wash') {
    return { state, changed: false, stepCleared: false, cleanedNow: false };
  }
  if (!state.waterOn) {
    return { state: recordMistake(state), changed: false, stepCleared: false, cleanedNow: false };
  }
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.washed || !INGREDIENTS[target.id].needsWash) {
    return { state, changed: false, stepCleared: false, cleanedNow: false };
  }
  const nextProgress = Math.min(1, Math.max(0, target.washProgress + Math.max(0, amount)));
  const cleanedNow = nextProgress >= 1;
  const items = state.items.map((i) =>
    i.instanceId === instanceId
      ? { ...i, washProgress: nextProgress, washed: cleanedNow }
      : i
  );
  const def = INGREDIENTS[target.id];
  const allWashed = items.every((i) => i.washed);
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: cleanedNow ? def.name : 'Scrub, Scrub!',
    lastPhraseSpoken: cleanedNow
      ? `Sparkly clean ${def.name.toLowerCase()}! Place it in the clean bowl!`
      : `Keep scrubbing the ${def.name.toLowerCase()}!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true, stepCleared: allWashed, cleanedNow };
}

export function placeCleanItem(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean; stepCleared: boolean } {
  if (state.step !== 'wash') {
    return { state, changed: false, stepCleared: false };
  }
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || !target.washed || target.washPlaced) {
    return { state, changed: false, stepCleared: false };
  }
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, washPlaced: true } : i
  );
  const def = INGREDIENTS[target.id];
  const allPlaced = items
    .filter((i) => INGREDIENTS[i.id].needsWash)
    .every((i) => i.washed && i.washPlaced);
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken: allPlaced
      ? 'Every single food is sparkly clean and sorted!'
      : `Nice! Clean ${def.name.toLowerCase()} is resting in the bowl!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true, stepCleared: allPlaced };
}

export function placeItemOnBoard(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean } {
  if (state.step !== 'chop') return { state, changed: false };
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.boardPlaced) return { state, changed: false };
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, boardPlaced: true } : i
  );
  const def = INGREDIENTS[target.id];
  const shouldPeel = needsPeel(target.id) && !target.peeled;
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken: shouldPeel
      ? `Drag the peeler across the ${def.name.toLowerCase()}!`
      : `Slide the knife across the dashed line!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true };
}

export function peelIngredient(
  state: CookingSessionState,
  instanceId: string,
  amount = 1
): { state: CookingSessionState; changed: boolean; peeledNow: boolean } {
  if (state.step !== 'chop') {
    return { state, changed: false, peeledNow: false };
  }
  const active = getActiveChopItem(state);
  if (!active || active.instanceId !== instanceId) {
    return { state, changed: false, peeledNow: false };
  }
  if (!needsPeel(active.id) || active.peeled) {
    return { state, changed: false, peeledNow: false };
  }
  const cur = active.peelProgress ?? 0;
  const next = Math.min(1, cur + Math.max(0, amount));
  const peeledNow = next >= 1;
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, peelProgress: next, peeled: peeledNow } : i
  );
  const def = INGREDIENTS[active.id];
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: peeledNow ? 'Peeled!' : 'Peel, Peel!',
    lastPhraseSpoken: peeledNow
      ? `Smooth ${def.name.toLowerCase()}! Now slide the knife along the cut lines!`
      : `Keep gliding the peeler on the ${def.name.toLowerCase()}!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true, peeledNow };
}

export function crackEgg(
  state: CookingSessionState,
  instanceId: string
): {
  state: CookingSessionState;
  changed: boolean;
  stepCleared: boolean;
  crackedNow: boolean;
} {
  if (state.step !== 'crack') {
    return { state, changed: false, stepCleared: false, crackedNow: false };
  }
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.cracked || INGREDIENTS[target.id].prepAction !== 'crack') {
    return { state, changed: false, stepCleared: false, crackedNow: false };
  }
  const nextProg = Math.min(2, target.crackProgress + 1);
  const finished = nextProg >= 2;
  const items = state.items.map((i) =>
    i.instanceId === instanceId
      ? { ...i, crackProgress: nextProg, cracked: finished }
      : i
  );
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: finished ? 'Raw Egg' : 'Tap, Tap!',
    lastPhraseSpoken: finished
      ? 'Crack! Toss the eggshells in the green bin!'
      : 'One more gentle tap to crack the egg!',
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return {
    state: updated,
    changed: true,
    stepCleared: false, // wait until eggshell is tossed into the bin right here!
    crackedNow: finished,
  };
}

export function clearScrapInPlace(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean; stepCleared: boolean } {
  if (state.step !== 'crack' && state.step !== 'chop') {
    return { state, changed: false, stepCleared: false };
  }
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.scrapCleared || !INGREDIENTS[target.id].hasScrap) {
    return { state, changed: false, stepCleared: false };
  }
  const items = state.items.map((i) =>
    i.instanceId === instanceId
      ? { ...i, trashed: true, scrapCleared: true }
      : i
  );
  const def = INGREDIENTS[target.id];
  const stepCleared =
    state.step === 'crack'
      ? items
          .filter((i) => INGREDIENTS[i.id].prepAction === 'crack')
          .every((i) => i.cracked && i.scrapCleared)
      : items
          .filter((i) => INGREDIENTS[i.id].prepAction === 'chop')
          .every(
            (i) =>
              i.prepPlaced &&
              (!INGREDIENTS[i.id].hasScrap || i.scrapCleared)
          );
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: 'Tidy Board',
    lastPhraseSpoken: `Bye-bye ${def.scrapName}!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true, stepCleared };
}

export function placeKnifeOnBoard(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
} {
  if (state.step !== 'chop' || state.knifeReady) {
    return { state, changed: false };
  }
  const updated: CookingSessionState = {
    ...state,
    knifeReady: true,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: 'Knife Ready',
    lastPhraseSpoken: 'Now chop the food right on the board!',
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true };
}

export function chopIngredient(
  state: CookingSessionState,
  instanceId: string
): {
  state: CookingSessionState;
  changed: boolean;
  stepCleared: boolean;
  itemFinished: boolean;
} {
  if (state.step !== 'chop') {
    return { state, changed: false, stepCleared: false, itemFinished: false };
  }
  if (!state.knifeReady) {
    return {
      state: recordMistake(state),
      changed: false,
      stepCleared: false,
      itemFinished: false,
    };
  }
  const active = getActiveChopItem(state);
  if (!active || active.instanceId !== instanceId) {
    return { state, changed: false, stepCleared: false, itemFinished: false };
  }
  if (active.chopsDone >= active.chopsNeeded) {
    return { state, changed: false, stepCleared: false, itemFinished: false };
  }
  const nextChops = Math.min(active.chopsNeeded, active.chopsDone + 1);
  const finished = nextChops >= active.chopsNeeded;
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, chopsDone: nextChops } : i
  );
  const def = INGREDIENTS[active.id];
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken: finished
      ? def.hasScrap
        ? `Toss the ${def.scrapName} and put the slices in the dish!`
        : `Drag the sliced ${def.name.toLowerCase()} into the cream dish!`
      : `Chop! One more cut on the ${def.name.toLowerCase()}!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return {
    state: updated,
    changed: true,
    stepCleared: false, // wait until toddler drags cut pieces into prep dish (+ scrap if any)
    itemFinished: finished,
  };
}

export function placePrepItem(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean; stepCleared: boolean } {
  if (state.step !== 'chop') {
    return { state, changed: false, stepCleared: false };
  }
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.prepPlaced || target.chopsDone < target.chopsNeeded) {
    return { state, changed: false, stepCleared: false };
  }
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, prepPlaced: true } : i
  );
  const def = INGREDIENTS[target.id];
  const allCleared = items
    .filter((i) => INGREDIENTS[i.id].prepAction === 'chop')
    .every(
      (i) => i.prepPlaced && (!INGREDIENTS[i.id].hasScrap || i.scrapCleared)
    );
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken: allCleared
      ? 'Everything is prepped in the dish!'
      : `Nice! ${def.name} is ready in the dish!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true, stepCleared: allCleared };
}

export function trashScrap(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean; stepCleared: boolean } {
  return clearScrapInPlace(state, instanceId);
}

export function placePanOnBurner(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
} {
  if (state.step !== 'stove' && state.step !== 'oil') return { state, changed: false };
  if (state.panPlaced) return { state, changed: false };
  return {
    changed: true,
    state: {
      ...state,
      panPlaced: true,
      mistakesInStep: 0,
      idleSeconds: 0,
      helperActive: false,
      lastWordSpoken: 'Skillet Ready',
      lastPhraseSpoken: 'Turn the coral dial to warm up the pan!',
    },
  };
}

export function toggleStoveHeat(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
} {
  if (state.step !== 'stove' && state.step !== 'oil' && state.step !== 'saute') {
    return { state, changed: false };
  }
  const next = !state.stoveOn;
  return {
    changed: true,
    state: {
      ...state,
      stoveOn: next,
      mistakesInStep: 0,
      idleSeconds: 0,
      helperActive: false,
      lastWordSpoken: next ? 'Warm Stove' : 'Heat Off',
      lastPhraseSpoken: next
        ? 'Warm cozy heat is glowing!'
        : 'Dial turned off — twist it back on when ready!',
    },
  };
}

export function advanceOilPour(
  state: CookingSessionState,
  amount = 1
): { state: CookingSessionState; changed: boolean; pouredNow: boolean } {
  if ((state.step !== 'stove' && state.step !== 'oil') || state.oilAdded) {
    return { state, changed: false, pouredNow: false };
  }
  const cur = state.oilProgress ?? 0;
  const next = Math.min(1, cur + Math.max(0, amount));
  const done = next >= 1;
  return {
    changed: true,
    pouredNow: done,
    state: {
      ...state,
      oilProgress: next,
      oilAdded: done,
      mistakesInStep: 0,
      idleSeconds: 0,
      helperActive: false,
      lastWordSpoken: done ? 'Golden Oil' : 'Pouring...',
      lastPhraseSpoken: done
        ? 'Shimmering golden oil is ready in the pan!'
        : 'Keep holding the oil bottle over the skillet!',
    },
  };
}

export function turnOnStove(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
  stepCleared: boolean;
} {
  if (state.step !== 'stove' || state.stoveOn) {
    return { state, changed: false, stepCleared: false };
  }
  const updated: CookingSessionState = {
    ...state,
    panPlaced: true,
    stoveOn: true,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: 'Warm Stove',
    lastPhraseSpoken: 'Click! Warm cozy heat is on!',
  };
  return { state: updated, changed: true, stepCleared: true };
}

export function pourOil(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
  stepCleared: boolean;
} {
  if (state.step !== 'oil' || state.oilAdded) {
    return { state, changed: false, stepCleared: false };
  }
  const updated: CookingSessionState = {
    ...state,
    oilAdded: true,
    oilProgress: 1,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: 'Golden Oil',
    lastPhraseSpoken: 'Splash! Golden oil shimmering in the pan!',
  };
  return { state: updated, changed: true, stepCleared: true };
}

export function flipPanItem(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean } {
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || !target.addedToPan) return { state, changed: false };
  const nextProg = Math.min(1, (target.cookProgress ?? 0) + 0.35);
  const items = state.items.map((i) =>
    i.instanceId === instanceId
      ? { ...i, flipped: true, cookProgress: nextProg, cooked: i.cooked || nextProg >= 1 }
      : i
  );
  const def = INGREDIENTS[target.id];
  return {
    changed: true,
    state: {
      ...state,
      items,
      idleSeconds: 0,
      helperActive: false,
      lastWordSpoken: 'Flip!',
      lastPhraseSpoken: `Whoa, nice flip on the ${def.name.toLowerCase()}!`,
    },
  };
}

export function seasonPan(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
} {
  if (state.step !== 'saute') return { state, changed: false };
  const items = state.items.map((i) => (i.addedToPan ? { ...i, seasoned: true } : i));
  return {
    changed: true,
    state: {
      ...state,
      items,
      panSeasoned: true,
      idleSeconds: 0,
      helperActive: false,
      lastWordSpoken: 'Yum!',
      lastPhraseSpoken: 'Pinch of herbs & cozy seasoning!',
    },
  };
}

export function advanceCookProgress(
  state: CookingSessionState,
  delta: number
): { state: CookingSessionState; newlyReady: boolean } {
  if (state.step !== 'saute' || !state.stoveOn) {
    return { state, newlyReady: false };
  }
  let newlyReady = false;
  let changed = false;
  const items = state.items.map((i) => {
    if (!i.addedToPan || i.cooked) return i;
    const prev = i.cookProgress ?? 0;
    const next = Math.min(1, prev + Math.max(0, delta));
    if (next !== prev) changed = true;
    if (next >= 1 && !i.cooked) {
      newlyReady = true;
      return { ...i, cookProgress: 1, cooked: true };
    }
    return { ...i, cookProgress: next };
  });
  if (!changed) return { state, newlyReady: false };
  return {
    newlyReady,
    state: {
      ...state,
      items,
      ...(newlyReady
        ? {
            lastWordSpoken: 'Ready!',
            lastPhraseSpoken: 'Look at that heart — scoop the yummy food onto the plate!',
          }
        : {}),
    },
  };
}

export function scoopItemFromPan(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean; allScooped: boolean } {
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || !target.addedToPan || target.scooped) {
    return { state, changed: false, allScooped: false };
  }
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, scooped: true, cooked: true, cookProgress: 1 } : i
  );
  const allScooped = items.every((i) => i.scooped);
  return {
    changed: true,
    allScooped,
    state: {
      ...state,
      items,
      idleSeconds: 0,
      helperActive: false,
      lastWordSpoken: INGREDIENTS[target.id].name,
      lastPhraseSpoken: allScooped
        ? 'All scooped out and ready to plate!'
        : `Scooped the ${INGREDIENTS[target.id].name.toLowerCase()} onto the dish!`,
    },
  };
}

export function addIngredientToPan(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean } {
  if (state.step !== 'saute') return { state, changed: false };
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.addedToPan) return { state, changed: false };
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, addedToPan: true } : i
  );
  const def = INGREDIENTS[target.id];
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken:
      target.id === 'egg'
        ? 'Sizzle! The raw egg is frying!'
        : `Cooking the ${def.name.toLowerCase()}!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true };
}

export function stirPan(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
  stepCleared: boolean;
} {
  if (state.step !== 'saute') {
    return { state, changed: false, stepCleared: false };
  }
  if (!state.items.every((i) => i.addedToPan)) {
    return {
      state: recordMistake(state),
      changed: false,
      stepCleared: false,
    };
  }
  const nextStir = Math.min(state.stirTarget, state.stirCount + 1);
  const finished = nextStir >= state.stirTarget;
  const items = finished
    ? state.items.map((i) => ({ ...i, cooked: true }))
    : state.items;
  const updated: CookingSessionState = {
    ...state,
    items,
    stirCount: nextStir,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: finished ? 'All Cooked!' : 'Swirl & Mix',
    lastPhraseSpoken: finished
      ? 'Mmmm! It smells so warm and yummy!'
      : 'Keep swirling the spatula in the pan!',
  };
  return { state: updated, changed: true, stepCleared: finished };
}

export function plateIngredient(
  state: CookingSessionState,
  instanceId: string
): { state: CookingSessionState; changed: boolean } {
  if (state.step !== 'plate') return { state, changed: false };
  const target = state.items.find((i) => i.instanceId === instanceId);
  if (!target || target.plated) return { state, changed: false };
  const items = state.items.map((i) =>
    i.instanceId === instanceId ? { ...i, plated: true } : i
  );
  const def = INGREDIENTS[target.id];
  const updated: CookingSessionState = {
    ...state,
    items,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: def.name,
    lastPhraseSpoken: `Pretty ${def.name.toLowerCase()} on the plate!`,
  };
  const helper = getNextHelperTarget(updated);
  updated.helperTarget = helper.target;
  updated.helperMessage = helper.message;
  return { state: updated, changed: true };
}

export function sprinkleGarnish(state: CookingSessionState): {
  state: CookingSessionState;
  changed: boolean;
  stepCleared: boolean;
} {
  if (state.step !== 'plate') {
    return { state, changed: false, stepCleared: false };
  }
  if (!state.items.every((i) => i.plated)) {
    return {
      state: recordMistake(state),
      changed: false,
      stepCleared: false,
    };
  }
  const updated: CookingSessionState = {
    ...state,
    garnished: true,
    mistakesInStep: 0,
    idleSeconds: 0,
    helperActive: false,
    lastWordSpoken: state.recipe.name,
    lastPhraseSpoken: state.recipe.finishLine,
  };
  return { state: updated, changed: true, stepCleared: true };
}
