export type CookingStepId =
  | 'pick'
  | 'wash'
  | 'crack'
  | 'trash'
  | 'chop'
  | 'stove'
  | 'oil'
  | 'saute'
  | 'plate';

export type ScreenMode = 'title' | 'book' | 'playing' | 'complete';

export type ChapterId =
  | 'bento'
  | 'soups'
  | 'veggies'
  | 'breakfast'
  | 'sweets'
  | 'drinks';

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  shortTitle: string;
  bgColor: string;
  accentColor: string;
  tabColor: string;
  description: string;
}

export type IngredientSource =
  | 'garden_root'
  | 'garden_plant'
  | 'farm_egg'
  | 'pantry';

export type IngredientPrepAction = 'chop' | 'crack' | 'none';

export type IngredientId =
  | 'carrot'
  | 'tomato'
  | 'broccoli'
  | 'lettuce'
  | 'potato'
  | 'onion'
  | 'mushroom'
  | 'corn'
  | 'pumpkin'
  | 'cucumber'
  | 'pepper'
  | 'bokchoy'
  | 'cabbage'
  | 'peas'
  | 'garlic'
  | 'radish'
  | 'rice'
  | 'noodle'
  | 'egg'
  | 'salmon'
  | 'sausage'
  | 'tofu'
  | 'bread'
  | 'cheese'
  | 'butter'
  | 'milk'
  | 'honey'
  | 'strawberry'
  | 'banana'
  | 'apple'
  | 'peach'
  | 'blueberry'
  | 'mango'
  | 'avocado'
  | 'lemon'
  | 'starfruit'
  | 'cocoa'
  | 'oats'
  | 'nori';

export interface IngredientDef {
  id: IngredientId;
  name: string;
  plural: string;
  colorWord: string;
  primaryColor: string;
  accentColor: string;
  source: IngredientSource;
  needsWash: boolean;
  prepAction: IngredientPrepAction;
  hasScrap: boolean;
  scrapName: string;
  scrapColor: string;
  chopsNeeded: number;
  learnLine: string;
  chopLine: string;
  washLine: string;
  trashLine: string;
}

export interface Recipe {
  id: number; // 1..100
  slug: string;
  name: string;
  chapter: ChapterId;
  ingredients: IngredientId[];
  plateStyle: 'bento' | 'bowl' | 'plate' | 'pan' | 'mug' | 'glass';
  plateColor: string;
  bgTint: string;
  customImage?: string;
  finishLine: string;
  wordFocus: string;
  cookingStyle: 'saute' | 'simmer' | 'bake' | 'blend';
}

export interface StepItemState {
  instanceId: string;
  id: IngredientId;
  picked: boolean;
  washed: boolean;
  washProgress: number; // 0..1 continuous scrubbing under running water
  washPlaced?: boolean; // freshly washed item placed into clean holding bowl
  boardPlaced?: boolean; // veggie dragged onto the wooden chopping board
  peelProgress?: number; // 0..1 incremental peeling for peelable produce
  peeled?: boolean;
  crackProgress: number; // 0..2 for eggs (0 = whole, 1 = tapped/tapped rim, 2 = cracked!)
  cracked: boolean;
  trashed: boolean;
  chopsDone: number;
  chopsNeeded: number;
  prepPlaced: boolean; // sliced food dragged into prep bowl/plate on the cutting screen
  scrapCleared: boolean; // real scrap (if any) binned inside the same cutting screen
  addedToPan: boolean;
  cooked: boolean;
  cookProgress?: number; // 0..1 gentle browning toward ♡ readiness
  flipped?: boolean;
  seasoned?: boolean;
  scooped?: boolean;
  plated: boolean;
}

export interface CookingSessionState {
  recipe: Recipe;
  steps: CookingStepId[];
  step: CookingStepId;
  stepIndex: number;
  items: StepItemState[];
  henMoved: boolean;
  waterOn: boolean;
  knifeReady: boolean;
  panPlaced?: boolean;
  stoveOn: boolean;
  oilAdded: boolean;
  oilProgress?: number; // 0..1 progressive oil bottle pour
  panSeasoned?: boolean;
  stirCount: number;
  stirTarget: number;
  garnished: boolean;
  mistakesInStep: number;
  idleSeconds: number;
  helperActive: boolean;
  helperMessage: string;
  helperTarget: string;
  lastWordSpoken: string;
  lastPhraseSpoken: string;
  completed: boolean;
}

export interface SavedProgress {
  completedIds: number[];
  unlockedUpTo: number;
  muted: boolean;
  musicOn: boolean;
  voiceOn: boolean;
  totalStars: number;
}

export interface DrizzlePoint {
  x: number;
  y: number;
  w: number;
}

export interface DrizzleStroke {
  color: string;
  points: DrizzlePoint[];
}

export interface SeasoningSpeck {
  x: number;
  y: number;
  r: number;
  color: string;
}

export interface PlatePlacedItem {
  instanceId: string;
  id: IngredientId;
  xPct: number;
  yPct: number;
  z: number;
  state: 'cooked' | 'chopped' | 'raw';
}

export interface FinishedPlateSnapshot {
  items: PlatePlacedItem[];
  drizzleStrokes: DrizzleStroke[];
  seasoningSpecks: SeasoningSpeck[];
}

