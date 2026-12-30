import type { ArtName } from './artManifest';

/** Recorded lines in public/voice. All of them are whole recordings: nothing is glued together from parts. */
export const FOODS = [
  'tomato', 'cucumber', 'carrot', 'lettuce', 'mushroom', 'potato', 'strawberry', 'banana', 'star_fruit', 'broccoli', 'onion', 'scallion', 'bell_pepper', 'blueberries',
  'egg', 'bread', 'toast', 'salmon', 'steak', 'sausage', 'butter', 'garlic', 'rosemary', 'lemon', 'corn', 'rice', 'noodles', 'seaweed', 'avocado', 'milk', 'flour', 'honey',
  'salt', 'pepper', 'water', 'mint', 'tofu', 'pancake', 'oil', 'curry', 'ice', 'sauce', 'pepino',
] as const;
export const WASHED = ['tomato', 'cucumber', 'carrot', 'lettuce', 'mushroom', 'potato', 'strawberry', 'banana', 'star_fruit', 'broccoli', 'onion', 'scallion', 'bell_pepper', 'blueberries'] as const;
export const CUT = ['tomato', 'cucumber', 'carrot', 'lettuce', 'mushroom', 'potato', 'strawberry', 'banana', 'star_fruit', 'broccoli', 'onion', 'scallion', 'bell_pepper', 'steak', 'kimbap'] as const;
export const DOING = ['cooking', 'toasting', 'stirring', 'mixing', 'blending', 'rolling', 'all_done'] as const;

export type Food = (typeof FOODS)[number];
export type Clip = Food | `wash_${(typeof WASHED)[number]}` | `cut_${(typeof CUT)[number]}` | (typeof DOING)[number];
export const CLIPS: Clip[] = [...FOODS, ...WASHED.map((f) => `wash_${f}` as const), ...CUT.map((f) => `cut_${f}` as const), ...DOING];

/** What to call each picture. A picture that is not listed stays silent when it is touched. */
const PICTURES: Partial<Record<Food, ArtName[]>> = {
  tomato: ['tomato', 'tomato_green', 'tomato_cut', 'tomato_slice', 'tomato_dice'],
  cucumber: ['cucumber', 'cucumber_cut', 'cucumber_slice', 'cucumber_dice', 'strip_cucumber'],
  carrot: ['carrot', 'carrot_cut', 'carrot_slice', 'strip_carrot'],
  lettuce: ['lettuce', 'lettuce_cut', 'lettuce_leaf'],
  mushroom: ['mushroom', 'mushroom_cut', 'mushroom_slice'],
  potato: ['potato', 'potato_cut'],
  strawberry: ['strawberry', 'strawberry_cut', 'strawberry_slice'],
  banana: ['banana', 'banana_cut', 'banana_slice'],
  star_fruit: ['starfruit', 'starfruit_cut', 'starfruit_slice'],
  broccoli: ['broccoli', 'broccoli_cut', 'floret'],
  onion: ['onion', 'onion_cut'],
  scallion: ['scallion', 'scallion_cut', 'scallion_bits'],
  bell_pepper: ['bell_pepper', 'pepper_dice'],
  blueberries: ['blueberries', 'blueberry'],
  egg: ['egg', 'egg_raw', 'egg_fried', 'egg_yolks', 'egg_boiled', 'strip_egg'],
  bread: ['bread'], toast: ['toast'],
  salmon: ['salmon_raw', 'salmon_cooked'], steak: ['steak_raw', 'steak_cooked', 'steak_sliced'], sausage: ['octo_raw', 'octo_cooked'],
  butter: ['butter', 'butter_pat'], garlic: ['garlic'], rosemary: ['rosemary'], lemon: ['lemon_half', 'lemon_slice'], mint: ['mint'],
  corn: ['corn_can', 'corn_can_open', 'corn_heap'], rice: ['rice_ball', 'rice_flat', 'rice_bowl', 'rice_capy'], noodles: ['noodle_nest', 'noodles'],
  seaweed: ['nori', 'nori_face', 'nori_sheet'], avocado: ['avocado_slices'], tofu: ['tofu'], pancake: ['pancake'],
  milk: ['milk'], flour: ['flour'], honey: ['honey'], salt: ['salt', 'spoon_salt'], pepper: ['pepper'], water: ['jug_water'], oil: ['oil'],
  curry: ['curry_roux', 'curry_pour'], ice: ['ice'], sauce: ['sauce_bowl', 'mayo'],
};
const NAMES = new Map<ArtName, Food>(Object.entries(PICTURES).flatMap(([food, arts]) => arts.map((a) => [a, food as Food] as const)));
export const nameOf = (art: ArtName | null | undefined) => (art ? NAMES.get(art) : undefined);
export const washing = (art: ArtName) => `wash_${nameOf(art)}` as Clip;
export const cutting = (art: ArtName) => (art === 'kimbap_roll' ? 'cut_kimbap' : `cut_${nameOf(art)}` as Clip);

/** Said straight after a name: the Filipino word for it. */
const ALSO: Partial<Record<Clip, Clip>> = { cucumber: 'pepino' };
const isName = (c: Clip) => (FOODS as readonly string[]).includes(c);
/** "I'm washing the tomato" already contains "tomato". */
const contains = (now: Clip, c: Clip) => now === c || now === `wash_${c}` || now === `cut_${c}` || ALSO[c] === now;
/** The same words are not repeated within this many milliseconds. */
const AGAIN = 700;

/**
 * Decides what is said when. One line at a time, always to the end; the newest line waits for its turn,
 * and a sentence about what the player is doing is never pushed out by a name.
 */
export class Narrator {
  private now: Clip | null = null;
  private next: Clip | null = null;
  private last: Clip | null = null;
  private lastAt = -Infinity;
  private cut: () => void = () => {};
  /** `play` starts a clip, calls `done` once when it is over, and returns a function that silences it. */
  constructor(private play: (c: Clip, done: () => void) => () => void, private clock: () => number = () => performance.now()) {}

  get talking() { return this.now !== null; }

  say(c: Clip) {
    if (this.now) {
      if (contains(this.now, c)) return;
      if (this.next && !isName(this.next) && isName(c)) return;
      this.next = c;
      return;
    }
    if (c === this.last && this.clock() - this.lastAt < AGAIN) return;
    this.start(c);
  }
  stop() {
    this.next = this.now = null;
    this.cut();
    this.cut = () => {};
  }
  private start(c: Clip) {
    this.now = c;
    let over = false;
    const stop = this.play(c, () => {
      if (over) return;
      over = true;
      if (c !== 'pepino') { this.last = c; this.lastAt = this.clock(); }
      this.now = null;
      const next = this.next ?? ALSO[c] ?? null;
      this.next = null;
      if (next) this.start(next);
    });
    if (!over) this.cut = () => { over = true; stop(); };
  }
}
