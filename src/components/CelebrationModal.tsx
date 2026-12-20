import React from 'react';
import { ASSETS, UI_ASSETS } from '../game/assets';
import type { Recipe } from '../game/types';
import { ChefCapybara } from './ChefCapybara';
import { IngredientArt } from './IngredientArt';
import {
  getFinishedDishCell,
  PaintedBadge,
  PaintedBanner,
  PaintedButton,
  PaintedFinishedDish,
  PaintedIcon,
  type PaintedIconName,
} from './PaintedUI';
import { TransparentImg } from './TransparentImg';

interface CelebrationModalProps {
  recipe: Recipe;
  isNewlyUnlocked: boolean;
  completedCount: number;
  hasNextRecipe: boolean;
  onNextRecipe: () => void;
  onOpenBook: () => void;
  onReplay: () => void;
}

const CONFETTI_STICKERS: PaintedIconName[] = ['heart', 'star', 'sparkles'];

/**
 * Phase 4 responsive Celebration Modal:
 * Locks `dining_capy_bg` in a true 16:9 image-matched stage box so the finished dish
 * plate stays pinned squarely on the pink gingham tablecloth across phone, tablet,
 * and desktop aspect ratios.
 */
export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  recipe,
  isNewlyUnlocked,
  completedCount,
  hasNextRecipe,
  onNextRecipe,
  onOpenBook,
  onReplay,
}) => {
  const hasPaintedDish = getFinishedDishCell(recipe) !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#2E1812] p-3 sm:p-5"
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

        {/* Finished meal pinned strictly relative to the 16:9 dining_capy_bg tablecloth! */}
        <div
          className="pointer-events-none absolute anim-sticker"
          style={{
            left: '46.5%',
            top: '83.5%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="relative flex items-center justify-center w-[min(22vw,28vh,236px)] aspect-[1.12/1] drop-shadow-[0_12px_10px_rgba(82,30,26,0.3)] [&>img]:!w-full [&>img]:!h-full">
            {hasPaintedDish ? (
              <PaintedFinishedDish recipe={recipe} size={236} />
            ) : (
              <div className="relative w-full h-full flex items-center justify-center">
                <TransparentImg
                  src={ASSETS.servingPlate}
                  alt=""
                  className="pointer-events-none absolute inset-0 w-full h-full object-contain"
                />
                <div className="relative z-10 flex flex-wrap items-center justify-center max-w-[74%] -mt-2">
                  {recipe.ingredients.map((ingId, idx) => (
                    <div key={ingId + idx} className="-m-2.5 drop-shadow">
                      <IngredientArt id={ingId} size={62} state="cooked" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            <PaintedIcon
              name="sparkles"
              size={34}
              className="absolute -top-3 -left-2 drop-shadow anim-float"
            />
          </div>
        </div>
      </div>

      {/* Matte painted sticker confetti (hearts, stars, sparkles) */}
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

      {/* Painted celebration ribbon header with animated munching Chef Capybara badge */}
      <div className="relative z-20 flex items-center justify-center gap-2 sm:gap-4">
        <PaintedBanner
          variant="ribbon"
          className="px-4 sm:px-6 [@media(max-height:460px)]:px-3 anim-sticker"
        >
          <div className="text-center">
            <p className="font-[var(--font-display)] text-[11px] sm:text-xs font-bold text-[#C95E36]">
              {isNewlyUnlocked ? 'New Recipe Unlocked' : 'Yummy Again'} · {completedCount}/100 Cooked
            </p>
            <h2 className="font-[var(--font-display)] text-lg sm:text-3xl [@media(max-height:460px)]:text-lg font-bold text-[#521E1A] leading-tight flex items-center justify-center gap-2">
              <PaintedIcon name="star" size={26} />
              <span>{recipe.name}!</span>
            </h2>
          </div>
        </PaintedBanner>
        <PaintedBadge variant="avatar" className="hidden sm:flex shrink-0 w-24 h-24 p-2">
          <ChefCapybara mood="munch" size={76} />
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
