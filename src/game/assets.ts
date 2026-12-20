export const ASSETS = {
  // Full-bleed Stef Scribbles painted scenes
  titleKitchenBg: '/src/assets/images/title_kitchen_bg_1797778635886.jpg',
  kitchenCounterBg: '/src/assets/images/kitchen_counter_bg_1797777450477.jpg',
  gardenFarmBg: '/src/assets/images/garden_farm_bg_1797779636264.jpg',
  sinkDryKnoblessBg: '/src/assets/images/sink_dry_knobless_1797788015593.jpg',
  diningCapyBg: '/src/assets/images/dining_capy_bg_1797778637654.jpg',
  recipeBookBg: '/src/assets/images/recipe_book_bg_1797777452595.jpg',

  // Individual painted props (true RGBA transparent PNGs)
  woodenBoard: '/assets/props/wooden_board.png',
  servingPlate: '/assets/props/serving_plate.png',
  bentoBox: '/assets/props/bento_box.png',

  // Painted sprite sheets (sliced & alpha-cut via SpriteCrop)
  kitchenToolsGrid: '/src/assets/images/kitchen_tools_grid_1797778637929.jpg',
  ingredientsSheetA: '/src/assets/images/ingredients_sheet_a_1797778638049.jpg',
  eggStatesSheet: '/src/assets/images/egg_states_sheet_1797779639559.jpg',
  paintedVeggiesStatesA: '/src/assets/images/painted_veggies_states_a_1797779639905.jpg',
  paintedVeggiesGardenB: '/src/assets/images/painted_veggies_garden_b_1797779639546.jpg',
  paintedScrapsPantryC: '/src/assets/images/painted_scraps_pantry_c_1797779641790.jpg',

  // Step icons, prop states, mid-cut states, clean/dirty & finished dishes
  stepIconsSheet: '/src/assets/images/step_icons_sheet_1797782219216.jpg',
  propsStatesSheet: '/src/assets/images/props_states_sheet_1797782222532.jpg',
  cutStatesSheet: '/src/assets/images/cut_states_sheet_1797782221710.jpg',
  finishedDishesSheet: '/src/assets/images/finished_dishes_sheet_1797782224778.jpg',
  cleanDirtyHeroSheet: '/src/assets/images/clean_dirty_hero_sheet_1797782221833.jpg',
} as const;

export const UI_ASSETS = {
  // Matte sticker plaques & frames (transparent PNGs)
  btnButter: '/assets/ui/btn_butter.png',
  btnPink: '/assets/ui/btn_pink.png',
  btnSage: '/assets/ui/btn_sage.png',
  btnCream: '/assets/ui/btn_cream.png',
  circleCream: '/assets/ui/circle_cream.png',
  bannerScallop: '/assets/ui/banner_scallop.png',
  bannerRibbon: '/assets/ui/banner_ribbon.png',
  noteFrame: '/assets/ui/note_frame.png',
  tagButter: '/assets/ui/tag_butter.png',

  // Standalone matte icons (transparent PNGs)
  iconHome: '/assets/ui/icon_home.png',
  iconBook: '/assets/ui/icon_book.png',
  iconSoundOn: '/assets/ui/icon_sound_on.png',
  iconSoundOff: '/assets/ui/icon_sound_off.png',
  iconMusic: '/assets/ui/icon_music.png',
  iconHint: '/assets/ui/icon_hint.png',
  iconFullscreen: '/assets/ui/icon_fullscreen.png',
  iconExitFullscreen: '/assets/ui/icon_exit_fullscreen.png',
  iconPrev: '/assets/ui/icon_prev.png',
  iconNext: '/assets/ui/icon_next.png',
  iconPlay: '/assets/ui/icon_play.png',
  iconStar: '/assets/ui/icon_star.png',
  iconCheck: '/assets/ui/icon_check.png',
  iconLock: '/assets/ui/icon_lock.png',
  iconSparkles: '/assets/ui/icon_sparkles.png',
  iconHeart: '/assets/ui/icon_heart.png',

  // Chrome: progress bar, white gloved helper hand, guide ring, watercolor strips
  progTrough: '/assets/ui/prog_trough.png',
  progButter: '/assets/ui/prog_butter.png',
  progSage: '/assets/ui/prog_sage.png',
  helperGlove: '/assets/ui/helper_glove.png',
  guideRing: '/assets/ui/guide_ring.png',
  stripButter: '/assets/ui/strip_butter.png',
  stripSage: '/assets/ui/strip_sage.png',

  // Bookmark & folded chapter ribbon tabs
  tabBlush: '/assets/ui/tab_blush.png',
  tabButter: '/assets/ui/tab_butter.png',
  tabSage: '/assets/ui/tab_sage.png',
  tabSky: '/assets/ui/tab_sky.png',
  tabLavender: '/assets/ui/tab_lavender.png',
  tabPeach: '/assets/ui/tab_peach.png',
  tabFoldButter: '/assets/ui/tab_fold_butter.png',
  tabFoldBlush: '/assets/ui/tab_fold_blush.png',

  // Round matte badge plaques
  badgeAvatar: '/assets/ui/badge_avatar.png',
  badgeButter: '/assets/ui/badge_butter.png',
  badgeScallop: '/assets/ui/badge_scallop.png',
  badgeStitched: '/assets/ui/badge_stitched.png',
} as const;

export const PROPS_ASSETS = {
  peeler: '/assets/props/peeler.png',
  bowlSage: '/assets/props/bowl_sage.png',
  bowlBlush: '/assets/props/bowl_blush.png',
  bowlButter: '/assets/props/bowl_butter.png',
  bowlSky: '/assets/props/bowl_sky.png',
  fxFoam: '/assets/props/fx_foam.png',
  fxDroplet: '/assets/props/fx_droplet.png',
  fxPeelSliver: '/assets/props/fx_peel_sliver.png',
  fxCrumbs: '/assets/props/fx_crumbs.png',
  // Phase 4: split induction burner, dial, skillet, tools & effect stickers
  burnerBase: '/assets/props/burner_base.png',
  burnerCoil: '/assets/props/burner_coil.png',
  stoveDial: '/assets/props/stove_dial.png',
  skilletEmpty: '/assets/props/skillet_empty.png',
  mixingBowl: '/assets/props/mixing_bowl.png',
  toolWhisk: '/assets/props/tool_whisk.png',
  toolShaker: '/assets/props/tool_shaker.png',
  toolSauceBottle: '/assets/props/tool_sauce_bottle.png',
  toolSkimmer: '/assets/props/tool_skimmer.png',
  fxOilStream: '/assets/props/fx_oil_stream.png',
  fxOilPuddle: '/assets/props/fx_oil_puddle.png',
  fxSteamCurl: '/assets/props/fx_steam_curl.png',
  fxSeasoning: '/assets/props/fx_seasoning.png',
  // Pass C cohesive face-free matte props & garden shrub
  scrapBin: '/assets/props/scrap_bin.png',
  oilCruet: '/assets/props/oil_cruet.png',
  fruitShrub: '/assets/props/fruit_shrub.png',
} as const;

export const CHARACTER_ASSETS = {
  capyHappy: '/assets/characters/capy_happy.png',
  capyBlink: '/assets/characters/capy_blink.png',
  capyMunch: '/assets/characters/capy_munch.png',
} as const;

export const INGREDIENT_ASSETS = {
  onion: '/assets/ingredients/onion.png',
  garlic: '/assets/ingredients/garlic.png',
  radish: '/assets/ingredients/radish.png',
  lettuce: '/assets/ingredients/lettuce.png',
  cucumber: '/assets/ingredients/cucumber.png',
  bokchoy: '/assets/ingredients/bokchoy.png',
  cabbage: '/assets/ingredients/cabbage.png',
  peas: '/assets/ingredients/peas.png',
  noodle: '/assets/ingredients/noodle.png',
  tofu: '/assets/ingredients/tofu.png',
  peach: '/assets/ingredients/peach.png',
  blueberry: '/assets/ingredients/blueberry.png',
  mango: '/assets/ingredients/mango.png',
  avocado: '/assets/ingredients/avocado.png',
  lemon: '/assets/ingredients/lemon.png',
  cocoa: '/assets/ingredients/cocoa.png',
  oats: '/assets/ingredients/oats.png',
  scrapBroccoli: '/assets/ingredients/scrap_broccoli.png',
  scrapPotato: '/assets/ingredients/scrap_potato.png',
  scrapOnion: '/assets/ingredients/scrap_onion.png',
  starfruitClean: '/assets/ingredients/starfruit_clean.png',
  // Pass C raw cracked egg in warm cream bowl + nori seaweed sheet
  eggRawBowl: '/assets/ingredients/egg_raw_bowl.png',
  nori: '/assets/ingredients/nori.png',
} as const;

