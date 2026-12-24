import type { ArtName } from './artManifest';
import { assemble, blend, fry, garden, griddle, mix, pot, prep, roll, season, serve, slice, toaster, toss, type SceneDef } from './scenes';

export interface Level {
  id: number;
  name: string;
  blurb: string;
  dish: ArtName;
  /** Seconds on the clock. */
  time: number;
  /** The glove shows every move in the first level. */
  tutorial?: boolean;
  scenes: SceneDef[];
}

const EGG = { raw: 'egg', cooked: 'egg_fried', w: 250 } as const;

/** Hand-written menu. Add a level by listing its scenes; the book, HUD and tests pick it up. */
export const LEVELS: Level[] = [
  { id: 1, name: 'Sunny Toast', blurb: 'Crunchy toast with a smiling egg on top.', dish: 'dish_toast', time: 300, tutorial: true,
    scenes: [toaster(), fry([EGG]), assemble('toast'), serve('toast')] },
  { id: 2, name: 'Garden Sandwich', blurb: 'Picked, washed, sliced and stacked by you.', dish: 'dish_sandwich', time: 480,
    scenes: [garden({ crop: 'lettuce', n: 3 }), garden({ crop: 'tomato', n: 3 }, { crop: 'cucumber', n: 3 }), prep('tomato', 'cucumber', 'lettuce'), fry([{ ...EGG, w: 230, n: 2 }]), toaster(2), assemble('sandwich', { plates: 2 }), serve('sandwich', 'none')] },
  { id: 3, name: 'Butter Salmon', blurb: 'Crispy skin, melting butter, a squeeze of lemon.', dish: 'dish_salmon', time: 360,
    scenes: [season('salmon_raw'), prep('broccoli'), fry([{ raw: 'salmon_raw', cooked: 'salmon_cooked', w: 330, flip: true }], ['butter', 'rosemary'], 'tongs'), assemble('salmon'), serve('salmon')] },
  { id: 4, name: 'Cozy Veggie Soup', blurb: 'A warm bowl for a rainy afternoon.', dish: 'dish_soup', time: 480,
    scenes: [garden({ crop: 'carrot', n: 3 }), prep('carrot', 'mushroom', 'broccoli', 'scallion'), pot({ liquid: 'liquid_soup', items: [{ art: 'carrot_cut', piece: 'carrot_slice' }, { art: 'mushroom_cut', piece: 'mushroom_slice', n: 3, w: 100 }, { art: 'broccoli_cut', piece: 'floret', n: 3, w: 100 }] }), assemble('soup'), serve('soup', 'spoon')] },
  { id: 5, name: 'Berry Pancakes', blurb: 'Three fluffy clouds under a honey waterfall.', dish: 'dish_pancakes', time: 420,
    scenes: [mix(), griddle(), prep('strawberry', 'blueberries'), assemble('pancakes'), serve('pancakes')] },
  { id: 6, name: 'Rainbow Kimbap', blurb: 'Roll it up tight and see the colours inside.', dish: 'dish_kimbap', time: 420,
    scenes: [garden({ crop: 'cucumber', n: 3 }), prep('carrot', 'cucumber'), roll(), slice({ art: 'kimbap_roll', cut: 'kimbap_cut', w: 780, n: 6 }), assemble('kimbap'), serve('kimbap', 'chopsticks')] },
  { id: 7, name: 'Berry Smoothie', blurb: 'Cold, pink and very loud to make.', dish: 'dish_smoothie', time: 360,
    scenes: [garden({ crop: 'strawberry', n: 5 }), prep('strawberry', 'banana', 'blueberries'), blend(['strawberry_cut', 'banana_cut', 'blueberries', 'ice']), assemble('smoothie'), serve('smoothie', 'none')] },
  { id: 8, name: 'Confetti Salad', blurb: 'Tiny cubes, sweet corn and a squeeze of lemon.', dish: 'dish_salad', time: 480,
    scenes: [garden({ crop: 'cucumber', n: 3 }, { crop: 'tomato', n: 3 }), prep('bell_pepper', 'cucumber_diced', 'tomato_diced', 'onion'), toss({ art: 'pepper_dice', w: 150 }, { art: 'cucumber_dice', w: 200 }, { art: 'tomato_dice', w: 150 }, { art: 'onion_cut', w: 140 }), assemble('salad'), serve('salad')] },
  { id: 9, name: 'Moonlight Ramen', blurb: 'Springy noodles in a golden broth.', dish: 'dish_ramen', time: 480,
    scenes: [garden({ crop: 'scallion', n: 3 }), prep('scallion', 'mushroom'), pot({ liquid: 'liquid_broth', noodles: true, items: [{ art: 'scallion_cut', piece: 'scallion_bits', n: 3, w: 110 }, { art: 'mushroom_cut', piece: 'mushroom_slice', n: 3, w: 96 }] }), assemble('ramen'), serve('ramen', 'chopsticks')] },
  { id: 10, name: 'Herb Steak', blurb: 'Butter, garlic, rosemary and a loud sizzle.', dish: 'dish_steak', time: 480,
    scenes: [season('steak_raw', 520), prep('potato'), fry([{ raw: 'steak_raw', cooked: 'steak_cooked', w: 320, flip: true }], ['butter', 'garlic', 'rosemary'], 'tongs'), slice({ art: 'steak_cooked', cut: 'steak_sliced', w: 600, n: 5 }), assemble('steak'), serve('steak')] },
  { id: 11, name: 'Capy Curry', blurb: 'A rice capybara taking a curry bath.', dish: 'dish_curry', time: 540,
    scenes: [garden({ crop: 'carrot', n: 2 }, { crop: 'potato', n: 2 }), prep('carrot', 'potato', 'onion', 'broccoli'), pot({ liquid: 'liquid_curry', flavour: 'curry_roux', items: [{ art: 'carrot_cut', piece: 'carrot_slice' }, { art: 'potato_cut', piece: 'tofu', n: 4, w: 84 }, { art: 'onion_cut', piece: 'onion_cut', n: 2, w: 96 }] }), assemble('curry'), serve('curry', 'spoon')] },
  { id: 12, name: 'Starry Bento', blurb: 'A lunchbox packed with everything you learned.', dish: 'dish_bento', time: 540,
    scenes: [garden({ crop: 'broccoli', n: 3 }), prep('starfruit', 'broccoli', 'lettuce'), fry([{ raw: 'octo_raw', cooked: 'octo_cooked', w: 150, n: 2 }, { raw: 'salmon_raw', cooked: 'salmon_cooked', w: 250, flip: true }]), assemble('bento'), serve('bento', 'chopsticks')] },
];
