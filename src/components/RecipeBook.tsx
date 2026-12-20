import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Lock, Star, Volume2 } from 'lucide-react';
import { ASSETS } from '../game/assets';
import { CHAPTERS } from '../game/ingredients';
import { getRecipesByChapter } from '../game/recipes';
import type { ChapterId, Recipe, SavedProgress } from '../game/types';
import { audio } from '../game/audio';
import { FullscreenButton } from './FullscreenButton';
import { RecipeCardPreview } from './KitchenProps';
import {
  PaintedBanner,
  PaintedButton,
  PaintedCircleButton,
} from './PaintedUI';

interface RecipeBookProps {
  progress: SavedProgress;
  onSelectRecipe: (recipe: Recipe) => void;
  onBackTitle: () => void;
  onToggleMute: () => void;
}

const PER_SPREAD = 6;

export const RecipeBook: React.FC<RecipeBookProps> = ({
  progress,
  onSelectRecipe,
  onBackTitle,
  onToggleMute,
}) => {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('bento');
  const [spreadIndex, setSpreadIndex] = useState(0);

  const chapterMeta = CHAPTERS.find((c) => c.id === activeChapter) ?? CHAPTERS[0];
  const chapterRecipes = useMemo(() => getRecipesByChapter(activeChapter), [activeChapter]);
  const totalSpreads = Math.max(1, Math.ceil(chapterRecipes.length / PER_SPREAD));
  const safeSpread = Math.min(spreadIndex, totalSpreads - 1);

  const visibleRecipes = chapterRecipes.slice(
    safeSpread * PER_SPREAD,
    safeSpread * PER_SPREAD + PER_SPREAD
  );
  const leftPage = visibleRecipes.slice(0, 3);
  const rightPage = visibleRecipes.slice(3, 6);

  const handleChapterChange = (id: ChapterId) => {
    audio.unlock();
    audio.playPageFlip();
    setActiveChapter(id);
    setSpreadIndex(0);
    const ch = CHAPTERS.find((c) => c.id === id);
    if (ch) audio.speak(`${ch.title}!`, { chirp: 'curious' });
  };

  const handlePrev = () => {
    if (safeSpread <= 0) return;
    audio.playPageFlip();
    setSpreadIndex((p) => Math.max(0, p - 1));
  };

  const handleNext = () => {
    if (safeSpread >= totalSpreads - 1) return;
    audio.playPageFlip();
    setSpreadIndex((p) => Math.min(totalSpreads - 1, p + 1));
  };

  const renderEntry = (recipe: Recipe) => {
    const isCompleted = progress.completedIds.includes(recipe.id);
    const isNext = recipe.id === progress.unlockedUpTo;
    const isUnlocked = recipe.id <= progress.unlockedUpTo || isCompleted;

    return (
      <button
        key={recipe.id}
        type="button"
        onClick={() => {
          audio.unlock();
          audio.playPick();
          onSelectRecipe(recipe);
        }}
        className={`group relative w-full text-left flex items-center gap-3 p-2 rounded-2xl transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
          isNext && !isCompleted
            ? 'bg-[#FFEBA1]/65'
            : isCompleted
            ? 'bg-[#E9F5D8]/65'
            : 'hover:bg-[#F7EBD5]/60'
        }`}
        aria-label={`Cook ${recipe.name}${isCompleted ? ', completed' : isNext ? ', cook next' : ''}`}
      >
        <div className="relative shrink-0">
          <RecipeCardPreview recipe={recipe} size={74} locked={!isUnlocked} />
          {isCompleted && (
            <span
              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FFE376] border-[2.5px] border-[#521E1A] flex items-center justify-center"
              aria-hidden="true"
            >
              <Check className="w-3.5 h-3.5 text-[#521E1A] stroke-[3.5]" />
            </span>
          )}
          {!isUnlocked && (
            <span
              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#E8DCC8] border-2 border-[#521E1A] flex items-center justify-center"
              aria-hidden="true"
            >
              <Lock className="w-3 h-3 text-[#521E1A]" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 cozy-stitch pb-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-extrabold text-[#9A6047] tabular-nums">
              #{recipe.id}
            </span>
            {isNext && !isCompleted && (
              <span className="text-[11px] font-extrabold text-[#C96B28]">Cook Next</span>
            )}
            {isCompleted && (
              <span className="text-[11px] font-extrabold text-[#5E9938]">Stamped!</span>
            )}
          </div>
          <h3 className="font-[var(--font-display)] text-base lg:text-lg font-bold text-[#521E1A] leading-tight truncate">
            {recipe.name}
          </h3>
          <p className="text-[11px] lg:text-xs font-bold text-[#783C32] truncate">
            {recipe.wordFocus} · {recipe.ingredients.length} ingredients
          </p>
        </div>
      </button>
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col">
      {/* Full-bleed Stef Scribbles painted open hardcover book backdrop */}
      <img
        src={ASSETS.recipeBookBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      />

      {/* Floating minimal hand-drawn top controls */}
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-6 pt-2.5 pb-1">
        <PaintedButton
          variant="pink"
          onClick={() => {
            audio.playPop();
            onBackTitle();
          }}
          className="w-28 sm:w-32 h-11 text-sm sm:text-base shrink-0"
          aria-label="Back to title"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
          <span>Home</span>
        </PaintedButton>

        {/* Chapter tabs floating cleanly above the book */}
        <nav
          aria-label="Recipe chapters"
          className="flex items-center gap-1.5 overflow-x-auto max-w-[58vw] py-0.5"
        >
          {CHAPTERS.map((ch) => {
            const active = ch.id === activeChapter;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleChapterChange(ch.id)}
                style={{ backgroundColor: active ? ch.tabColor : '#FFF9ED' }}
                className={`cozy-btn px-3 py-1 text-xs sm:text-sm font-bold text-[#521E1A] whitespace-nowrap shrink-0 ${
                  active ? '-translate-y-0.5' : 'opacity-90'
                }`}
              >
                {ch.shortTitle}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <PaintedBanner className="hidden md:inline-flex px-7 py-2 text-sm font-extrabold text-[#521E1A] tabular-nums">
            <Star className="w-4 h-4 mr-1 fill-[#FFE066] text-[#521E1A]" />
            {progress.completedIds.length}/100
          </PaintedBanner>
          <PaintedCircleButton
            onClick={onToggleMute}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label={progress.muted ? 'Turn sound on' : 'Mute sound'}
          >
            <Volume2 className={`w-4 h-4 sm:w-5 sm:h-5 ${progress.muted ? 'opacity-35' : ''}`} />
          </PaintedCircleButton>
          <FullscreenButton />
        </div>
      </header>

      {/* Content mapped cleanly inside the two painted blank book pages */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-[9vw] sm:px-[14vw] lg:px-[16.5vw] pt-[10vh] pb-[11vh]">
        <div className="w-full h-full grid grid-cols-2 gap-[5.5vw] sm:gap-[7vw] items-stretch">
          {/* Left Paper Page */}
          <section className="flex flex-col justify-between py-2 sm:py-3 overflow-y-auto">
            <div className="flex items-baseline justify-between px-2 mb-1">
              <h2 className="font-[var(--font-display)] text-base sm:text-xl font-bold text-[#521E1A] truncate">
                {chapterMeta.title}
              </h2>
              <span className="text-[11px] font-extrabold text-[#783C32] tabular-nums shrink-0 ml-2">
                {chapterRecipes.length} dishes
              </span>
            </div>
            <div className="flex flex-col gap-1.5 sm:gap-2.5 flex-1 justify-center">
              {leftPage.map(renderEntry)}
            </div>
          </section>

          {/* Right Paper Page */}
          <section className="flex flex-col justify-between py-2 sm:py-3 overflow-y-auto">
            <div className="flex items-baseline justify-between px-2 mb-1">
              <p className="text-[11px] sm:text-xs font-extrabold text-[#783C32] truncate">
                {chapterMeta.description}
              </p>
              <span className="text-[11px] font-extrabold text-[#783C32] tabular-nums shrink-0 ml-2">
                {safeSpread + 1} / {totalSpreads}
              </span>
            </div>
            <div className="flex flex-col gap-1.5 sm:gap-2.5 flex-1 justify-center">
              {rightPage.length > 0 ? (
                rightPage.map(renderEntry)
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-[#783C32] px-4">
                  <Star className="w-8 h-8 fill-[#FFE376] text-[#521E1A] mb-2" />
                  <p className="font-[var(--font-display)] font-bold text-sm sm:text-base">
                    Pick another chapter ribbon!
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Hand-drawn corner page turn buttons */}
      <div className="fixed left-3 sm:left-6 bottom-3 sm:bottom-5 z-20">
        <PaintedButton
          variant="pink"
          onClick={handlePrev}
          disabled={safeSpread <= 0}
          className="w-24 sm:w-28 h-11 sm:h-12 text-sm"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-5 h-5 stroke-[3]" />
          <span className="hidden sm:inline">Prev</span>
        </PaintedButton>
      </div>

      <div className="fixed right-3 sm:right-6 bottom-3 sm:bottom-5 z-20">
        <PaintedButton
          variant="butter"
          onClick={handleNext}
          disabled={safeSpread >= totalSpreads - 1}
          className="w-24 sm:w-28 h-11 sm:h-12 text-sm"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-5 h-5 stroke-[3]" />
        </PaintedButton>
      </div>
    </div>
  );
};
