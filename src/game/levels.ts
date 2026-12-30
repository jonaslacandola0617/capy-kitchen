import type { ArtName } from './artManifest';
import { assemble, blend, fry, garden, griddle, mix, pot, prep, roll, season, serve, slice, toaster, toss, type SceneDef } from './scenes';

export interface Level {
  id: number;
  name: string;
  blurb: string;
  dish: ArtName;
  /** Seconds on the clock. */
  time: number;
  scenes: SceneDef[];
}

const OCTO = { raw: 'octo_raw', cooked: 'octo_cooked', w: 150, n: 2 } as const;
const SALMON = { raw: 'salmon_raw', cooked: 'salmon_cooked', w: 330, flip: true } as const;
const STEAK = { raw: 'steak_raw', cooked: 'steak_cooked', w: 320, flip: true } as const;
const EGG = { raw: 'egg', cooked: 'egg_fried', w: 250 } as const;

/** Hand-written menu. Add a level by listing its scenes; the book, HUD and tests pick it up. */
export const LEVELS: Level[] = [
  { id: 1, name: 'Sunny Toast', blurb: 'Crunchy toast with a smiling egg on top.', dish: 'dish_toast', time: 300,
    scenes: [toaster(), fry([EGG]), assemble('toast'), serve('toast')] },
  { id: 2, name: 'Garden Sandwich', blurb: 'Picked, washed, sliced and stacked by you.', dish: 'dish_sandwich', time: 480,
    scenes: [garden({ crop: 'lettuce', n: 3 }), garden({ crop: 'tomato', n: 3 }, { crop: 'cucumber', n: 3 }), prep('tomato', 'cucumber', 'lettuce'), fry([{ ...EGG, w: 230, n: 2 }]), toaster(2), assemble('sandwich', { plates: 2 }), serve('sandwich', 'none')] },
  { id: 3, name: 'Butter Salmon', blurb: 'Crispy skin, melting butter, a squeeze of lemon.', dish: 'dish_salmon', time: 360,
    scenes: [season('salmon_raw'), prep('broccoli'), fry([SALMON], ['butter', 'rosemary'], 'tongs'), assemble('salmon'), serve('salmon')] },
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
    scenes: [season('steak_raw', 520), prep('potato'), fry([STEAK], ['butter', 'garlic', 'rosemary'], 'tongs'), slice({ art: 'steak_cooked', cut: 'steak_sliced', w: 600, n: 5 }), assemble('steak'), serve('steak')] },
  { id: 11, name: 'Capy Curry', blurb: 'A rice capybara taking a curry bath.', dish: 'dish_curry', time: 540,
    scenes: [garden({ crop: 'carrot', n: 2 }, { crop: 'potato', n: 2 }), prep('carrot', 'potato', 'onion', 'broccoli'), pot({ liquid: 'liquid_curry', flavour: 'curry_roux', items: [{ art: 'carrot_cut', piece: 'carrot_slice' }, { art: 'potato_cut', piece: 'tofu', n: 4, w: 84 }, { art: 'onion_cut', piece: 'onion_cut', n: 2, w: 96 }] }), assemble('curry'), serve('curry', 'spoon')] },
  { id: 12, name: 'Starry Bento', blurb: 'A lunchbox packed with everything you learned.', dish: 'dish_bento', time: 540,
    scenes: [garden({ crop: 'broccoli', n: 3 }), prep('starfruit', 'broccoli', 'lettuce'), fry([OCTO, SALMON]), assemble('bento'), serve('bento', 'chopsticks')] },
  { id: 13, name: 'Banana Toast', blurb: 'Sweet, sticky and ready in a blink.', dish: 'dish_bananatoast', time: 360,
    scenes: [toaster(), prep('banana', 'blueberries'), assemble('bananatoast'), serve('bananatoast')] },
  { id: 14, name: 'Avocado Toast', blurb: 'Creamy, crunchy and very photogenic.', dish: 'dish_avotoast', time: 420,
    scenes: [garden({ crop: 'tomato', n: 3 }), prep('tomato', 'broccoli'), toaster(), assemble('avotoast'), serve('avotoast')] },
  { id: 15, name: 'Rainbow Fruit Bowl', blurb: 'Every colour in one bowl, with a leaf of mint.', dish: 'dish_fruit', time: 480,
    scenes: [garden({ crop: 'strawberry', n: 5 }), prep('starfruit', 'banana', 'strawberry', 'blueberries'), assemble('fruit'), serve('fruit', 'spoon')] },
  { id: 16, name: 'Corn Chowder', blurb: 'Golden, thick and good for cold toes.', dish: 'dish_chowder', time: 540,
    scenes: [garden({ crop: 'potato', n: 3 }), prep('potato', 'carrot', 'scallion'), pot({ liquid: 'liquid_soup', items: [{ art: 'potato_cut', piece: 'potato_cut', n: 3, w: 130 }, { art: 'corn_heap', piece: 'corn_heap', n: 3, w: 110 }, { art: 'carrot_cut', piece: 'carrot_slice' }] }), assemble('chowder'), serve('chowder', 'spoon')] },
  { id: 17, name: 'Capy Onigiri', blurb: 'Three little rice friends sharing a plate.', dish: 'dish_onigiri', time: 360,
    scenes: [garden({ crop: 'cucumber', n: 3 }), prep('cucumber'), assemble('onigiri'), serve('onigiri', 'chopsticks')] },
  { id: 18, name: 'Capy Pancakes', blurb: 'Banana ears, berry cheeks, fluffy face.', dish: 'dish_capycakes', time: 480,
    scenes: [mix(), griddle(2), prep('banana', 'strawberry'), assemble('capycakes'), serve('capycakes')] },
  { id: 19, name: 'Big Breakfast', blurb: 'Eggs, toast and two tiny octopuses.', dish: 'dish_breakfast', time: 540,
    scenes: [toaster(), prep('tomato', 'mushroom'), fry([OCTO, { ...EGG, w: 220, n: 2 }]), assemble('breakfast'), serve('breakfast')] },
  { id: 20, name: 'Garden Noodles', blurb: 'Twirly noodles with everything green and orange.', dish: 'dish_noodles', time: 540,
    scenes: [garden({ crop: 'broccoli', n: 3 }), prep('broccoli', 'carrot', 'mushroom'), pot({ liquid: 'liquid_broth', noodles: true, items: [{ art: 'broccoli_cut', piece: 'floret', n: 3, w: 100 }, { art: 'carrot_cut', piece: 'carrot_slice' }] }), assemble('noodles'), serve('noodles', 'chopsticks')] },
  { id: 21, name: 'Salmon Rice Bowl', blurb: 'Warm rice under a crispy, buttery blanket.', dish: 'dish_salmonbowl', time: 540,
    scenes: [prep('cucumber', 'scallion'), season('salmon_raw'), fry([SALMON], ['butter'], 'tongs'), assemble('salmonbowl'), serve('salmonbowl', 'chopsticks')] },
  { id: 22, name: 'Salmon Salad', blurb: 'Crisp leaves, warm salmon, a slice of sunshine.', dish: 'dish_greens', time: 600,
    scenes: [garden({ crop: 'lettuce', n: 3 }), prep('lettuce', 'tomato', 'cucumber'), fry([SALMON], ['rosemary'], 'tongs'), assemble('greens'), serve('greens')] },
  { id: 23, name: 'Steak Egg Bowl', blurb: 'A big bowl for a big appetite.', dish: 'dish_steakbowl', time: 600,
    scenes: [season('steak_raw', 520), prep('onion', 'scallion'), fry([STEAK, { ...EGG, w: 230 }], ['garlic']), slice({ art: 'steak_cooked', cut: 'steak_sliced', w: 600, n: 5 }), assemble('steakbowl'), serve('steakbowl', 'chopsticks')] },
  { id: 24, name: 'Picnic Box', blurb: 'Pack it all up, we are going outside!', dish: 'dish_picnic', time: 660,
    scenes: [garden({ crop: 'strawberry', n: 5 }), prep('strawberry', 'banana', 'lettuce'), roll(), slice({ art: 'kimbap_roll', cut: 'kimbap_cut', w: 780, n: 6 }), fry([OCTO]), assemble('picnic'), serve('picnic', 'chopsticks')] },
];
