import React from 'react';
import { ASSETS } from '../game/assets';
import type { Recipe } from '../game/types';
import { IngredientArt } from './IngredientArt';
import {
  getFinishedDishCell,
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Finished cooking ${recipe.name}`}
    >
      {/* Full-bleed painted bistro scene with Chef Capybara seated at the pink gingham table */}
      <img
        src={ASSETS.diningCapyBg}
        alt="Happy Chef Capybara seated at the cozy bistro table waiting for the meal"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      />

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

      {/* Painted celebration ribbon header */}
      <PaintedBanner
        variant="ribbon"
        className="relative z-20 px-4 sm:px-6 [@media(max-height:460px)]:px-3 anim-sticker"
      >
        <div className="text-center">
          <p className="font-[var(--font-display)] text-[11px] sm:text-xs font-bold text-[#C96B28]">
            {isNewlyUnlocked ? 'New Recipe Unlocked' : 'Yummy Again'} · {completedCount}/100 Cooked
          </p>
          <h2 className="font-[var(--font-display)] text-lg sm:text-3xl [@media(max-height:460px)]:text-lg font-bold text-[#521E1A] leading-tight flex items-center justify-center gap-2">
            <PaintedIcon name="star" size={26} />
            <span>{recipe.name}!</span>
          </h2>
        </div>
      </PaintedBanner>

      {/* REAL painted finished meal resting on the pink gingham tablecloth in front of Chef Capybara! */}
      <div
        className="pointer-events-none fixed z-20 anim-sticker"
        style={{
          left: '41%',
          bottom: '13%',
          transform: 'translateX(-50%)',
        }}
      >
        <div className="relative flex items-center justify-center w-[min(36vh,236px)] h-[min(32vh,210px)] drop-shadow-[0_12px_10px_rgba(82,30,26,0.28)] [&>img]:!w-full [&>img]:!h-full">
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
                    <IngredientArt id={ingId} size={66} state="cooked" />
                  </div>
                ))}
              </div>
            </div>
          )}
          <PaintedIcon
            name="sparkles"
            size={36}
            className="absolute -top-3 -left-1 drop-shadow"
          />
        </div>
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
