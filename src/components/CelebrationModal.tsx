import React, { useEffect, useState } from 'react';
import { ASSETS, UI_ASSETS } from '../game/assets';
import { buildCuratedPlateItems } from '../game/plateLayout';
import type { FinishedPlateSnapshot, Recipe } from '../game/types';
import { ChefCapybara } from './ChefCapybara';
import { FinishedPlateCanvas } from './FinishedPlateCanvas';
import {
  PaintedBadge,
  PaintedBanner,
  PaintedButton,
  PaintedIcon,
  type PaintedIconName,
} from './PaintedUI';

interface CelebrationModalProps {
  recipe: Recipe;
  finishedPlate?: FinishedPlateSnapshot | null;
  isNewlyUnlocked: boolean;
  completedCount: number;
  hasNextRecipe: boolean;
  onNextRecipe: () => void;
  onOpenBook: () => void;
  onReplay: () => void;
}

const CONFETTI_STICKERS: PaintedIconName[] = ['heart', 'star', 'sparkles'];

function buildFallbackSnapshot(recipe: Recipe): FinishedPlateSnapshot {
  const items = buildCuratedPlateItems(
    recipe.ingredients.map((id, idx) => ({ instanceId: `${id}-${idx}`, id })),
    recipe.plateStyle
  );
  return { items, drizzleStrokes: [], seasoningSpecks: [] };
}

/**
 * Fix Pass A Celebration Modal:
 * Displays the ACTUAL finished dish (exact placed positions + ellipse-clipped
 * glossy sauce drizzle + clipped seasoning specks) pinned squarely on the pink
 * gingham tablecloth inside the locked 16:9 dining_capy_bg container, paired
 * with a pastel starburst pop behind animated happy/munching Chef Capybara,
 * 3-star sparkle badge, and smooth card slide-in.
 */
export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  recipe,
  finishedPlate,
  isNewlyUnlocked,
  completedCount,
  hasNextRecipe,
  onNextRecipe,
  onOpenBook,
  onReplay,
}) => {
  const [munchToggle, setMunchToggle] = useState(true);
  useEffect(() => {
    const id = window.setInterval(() => setMunchToggle((v) => !v), 950);
    return () => clearInterval(id);
  }, []);

  const dishSnapshot =
    finishedPlate && finishedPlate.items.length > 0
      ? finishedPlate
      : buildFallbackSnapshot(recipe);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#2E1812] safe-stage-pad"
      role="dialog"
      aria-modal="true"
      aria-label={`Finished cooking ${recipe.name}`}
    >
      {/* Locked 16:9 aspect-ratio stage matching dining_capy_bg natural dimensions */}
      <div
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
        style={{
          width: 'max(100vw, calc(100dvh * 16 / 9))',
          height: 'max(100dvh, calc(100vw * 9 / 16))',
        }}
      >
        <img
          src={ASSETS.diningCapyBg}
          alt="Happy Chef Capybara seated at the cozy bistro table waiting for the meal"
          className="w-full h-full object-cover select-none"
          draggable={false}
        />

        {/* Soft pastel starburst pop radiating behind Chef Capybara */}
        <svg
          viewBox="0 0 240 240"
          className="pointer-events-none absolute left-[46.5%] top-[44%] w-[min(36vw,44vh,340px)] h-[min(36vw,44vh,340px)] -translate-x-1/2 -translate-y-1/2 opacity-80 anim-starburst"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="120,120 108,8 132,8"
              fill={i % 2 === 0 ? '#FFE994' : '#FFD1DF'}
              opacity={0.48}
              transform={`rotate(${i * 30} 120 120)`}
            />
          ))}
        </svg>

        {/* Floating heart & sparkle stickers gently bouncing near Chef Capybara */}
        <img
          src={UI_ASSETS.iconHeart}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute left-[58%] top-[28%] w-[clamp(30px,5vh,52px)] h-[clamp(30px,5vh,52px)] object-contain anim-float drop-shadow"
        />
        <img
          src={UI_ASSETS.iconSparkles}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute left-[74%] top-[34%] w-[clamp(28px,4.5vh,48px)] h-[clamp(28px,4.5vh,48px)] object-contain anim-float drop-shadow"
          style={{ animationDelay: '0.6s' }}
        />

        {/* REAL finished dish pinned squarely on the pink gingham tablecloth */}
        <div
          className="pointer-events-none absolute anim-sticker"
          style={{
            left: '46.5%',
            top: '83.5%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="relative flex items-center justify-center w-[min(23vw,29vh,240px)] aspect-square">
            <FinishedPlateCanvas
              snapshot={dishSnapshot}
              plateStyle={recipe.plateStyle}
              itemSize={recipe.plateStyle === 'bento' ? 44 : 52}
              alt={recipe.name}
            />
            <PaintedIcon
              name="sparkles"
              size={32}
              className="absolute -top-2 -left-1 drop-shadow anim-float z-50"
            />
          </div>
        </div>
      </div>

      {/* Matte painted sticker confetti */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="absolute anim-confetti"
            style={{
              left: `${6 + i * 7.5}%`,
              top: `${-4 + (i % 3) * 5}%`,
              animationDelay: `${i * 0.11}s`,
            }}
          >
            <PaintedIcon
              name={CONFETTI_STICKERS[i % CONFETTI_STICKERS.length]}
              size={22 + (i % 3) * 4}
            />
          </div>
        ))}
      </div>

      {/* Smooth slide-in celebration banner with 3-star sparkle badge & happy/munching Capybara */}
      <div className="relative z-20 flex items-center justify-center gap-2 sm:gap-4 anim-card-slide">
        <PaintedBanner
          variant="ribbon"
          className="px-4 sm:px-6 [@media(max-height:460px)]:px-3"
        >
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-0.5">
              <PaintedIcon name="star" size={20} />
              <PaintedIcon name="star" size={25} />
              <PaintedIcon name="star" size={20} />
            </div>
            <p className="font-[var(--font-display)] text-[11px] sm:text-xs font-bold text-[#C95E36]">
              {isNewlyUnlocked ? 'New Recipe Unlocked' : 'Yummy Again'} · {completedCount}/100 Cooked
            </p>
            <h2 className="font-[var(--font-display)] text-lg sm:text-3xl [@media(max-height:460px)]:text-lg font-bold text-[#521E1A] leading-tight">
              {recipe.name}!
            </h2>
          </div>
        </PaintedBanner>
        <PaintedBadge variant="avatar" className="hidden sm:flex shrink-0 w-24 h-24 p-2">
          <ChefCapybara mood={munchToggle ? 'munch' : 'happy'} size={76} />
        </PaintedBadge>
      </div>

      {/* Matte gouache action buttons */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-3 sm:gap-4 pb-1">
        {hasNextRecipe ? (
          <PaintedButton
            variant="butter"
            data-start="true"
            onClick={onNextRecipe}
            className="min-w-[180px] sm:min-w-[208px] h-12 sm:h-14 text-base sm:text-xl"
          >
            <PaintedIcon name="play" size={20} />
            <span>Next Recipe</span>
          </PaintedButton>
        ) : (
          <PaintedButton
            variant="butter"
            data-start="true"
            onClick={onReplay}
            className="min-w-[180px] sm:min-w-[208px] h-12 sm:h-14 text-base sm:text-xl"
          >
            <PaintedIcon name="play" size={20} />
            <span>Cook Again</span>
          </PaintedButton>
        )}

        <PaintedButton
          variant="pink"
          onClick={onOpenBook}
          className="min-w-[180px] sm:min-w-[208px] h-12 sm:h-14 text-base sm:text-xl"
        >
          <PaintedIcon name="book" size={22} />
          <span>Recipe Book</span>
        </PaintedButton>
      </div>
    </div>
  );
};
