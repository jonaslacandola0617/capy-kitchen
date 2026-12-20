import React from 'react';
import { BookOpen, Play, Sparkles, Star } from 'lucide-react';
import { ASSETS } from '../game/assets';
import type { Recipe } from '../game/types';
import { IngredientArt } from './IngredientArt';
import {
  getFinishedDishCell,
  PaintedBanner,
  PaintedButton,
  PaintedFinishedDish,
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

const CONFETTI_COLORS = ['#F9B5C4', '#FFE376', '#A9DB7F', '#9AD3F5', '#F7A47A'];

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

      {/* Confetti dots */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10" aria-hidden="true">
        {Array.from({ length: 16 }).map((_, i) => (
          <span
            key={i}
            className="absolute w-3.5 h-3.5 rounded-full border-2 border-[#521E1A] anim-confetti"
            style={{
              left: `${6 + i * 5.6}%`,
              top: `${-4 + (i % 3) * 5}%`,
              backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              animationDelay: `${i * 0.08}s`,
            }}
          />
        ))}
      </div>

      {/* Painted celebration ribbon header */}
      <PaintedBanner className="relative z-20 px-8 sm:px-14 py-2 sm:py-4 [@media(max-height:460px)]:py-1.5 [@media(max-height:460px)]:px-8 anim-sticker">
        <div className="text-center">
          <p className="font-[var(--font-display)] text-[11px] sm:text-sm font-bold text-[#C96B28]">
            {isNewlyUnlocked ? 'New Recipe Unlocked' : 'Yummy Again'} · {completedCount}/100 Cooked
          </p>
          <h2 className="font-[var(--font-display)] text-xl sm:text-4xl [@media(max-height:460px)]:text-xl font-bold text-[#521E1A] leading-tight flex items-center justify-center gap-2">
            <Star className="w-5 h-5 sm:w-8 sm:h-8 fill-[#FFE066] text-[#521E1A]" />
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
                className="pointer-events-none absolute inset-0 w-full h-full object-fill"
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
          <Sparkles className="absolute -top-3 -left-1 w-7 h-7 text-[#FFE376] drop-shadow" />
        </div>
      </div>

      {/* Hand-painted gouache action buttons */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-3 sm:gap-4 pb-1">
        {hasNextRecipe ? (
          <PaintedButton
            variant="butter"
            data-start="true"
            onClick={onNextRecipe}
            className="w-44 sm:w-52 h-11 sm:h-14 text-base sm:text-xl"
          >
            <Play className="w-5 h-5 fill-[#521E1A]" />
            <span>Next Recipe</span>
          </PaintedButton>
        ) : (
          <PaintedButton
            variant="butter"
            data-start="true"
            onClick={onReplay}
            className="w-44 sm:w-52 h-11 sm:h-14 text-base sm:text-xl"
          >
            <Play className="w-5 h-5 fill-[#521E1A]" />
            <span>Cook Again</span>
          </PaintedButton>
        )}

        <PaintedButton
          variant="pink"
          onClick={onOpenBook}
          className="w-44 sm:w-52 h-11 sm:h-14 text-base sm:text-xl"
        >
          <BookOpen className="w-5 h-5 stroke-[2.5]" />
          <span>Recipe Book</span>
        </PaintedButton>
      </div>
    </div>
  );
};
