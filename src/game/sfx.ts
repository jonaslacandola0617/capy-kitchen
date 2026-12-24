import { audio } from './audio';
import type { Sfx } from './engine/types';

let last: Partial<Record<Sfx, number>> = {};
/** Some sounds are requested every frame while a tool is held; this spaces them out. */
const every = (n: Sfx, ms: number, f: () => void) => { const t = performance.now(); if (t - (last[n] ?? -1e9) >= ms) { last[n] = t; f(); } };

const MAP: Record<Sfx, () => void> = {
  pick: () => audio.playPick(), place: () => audio.playSlotSnap(), tap: () => audio.playPop(), pop: () => audio.playPop(),
  pour: () => every('pour', 260, () => audio.playWater()), glug: () => audio.playOilGlug(), shake: () => audio.playShakeSeasoning(), stir: () => audio.playWhiskSwoosh(1),
  scoop: () => audio.playPanClink(), chop: () => audio.playChop(), knife: () => audio.playPanClink(), slide: () => every('slide', 70, () => audio.playScrubSwish(0.8)),
  ding: () => audio.playReadyChime(), hmm: () => audio.capyChirp('curious'), wrong: () => audio.capyChirp('gentle'), splash: () => audio.playWater(), clean: () => audio.playWashClean(),
  trash: () => audio.playTrash(), crack: () => audio.playEggCrack(), knob: () => audio.playStoveClick(), sizzle: () => audio.playSizzle(), pluck: () => audio.playPeelScrape(),
  squeeze: () => audio.playSauceSqueeze(), clear: () => audio.playStepClear(), win: () => audio.playFanfare(), flip: () => audio.playPageFlip(), munch: () => audio.playPeelScrape(),
  sizzleOn: () => audio.startSizzleLoop(), sizzleOff: () => audio.stopSizzleLoop(), waterOn: () => audio.startWaterLoop(), waterOff: () => audio.stopWaterLoop(), blendOn: () => audio.startBlender(), blendOff: () => audio.stopBlender(),
};
export const playSfx = (n: Sfx) => MAP[n]();
