import React, { useMemo, useState } from 'react';
import { ASSETS, UI_ASSETS } from '../game/assets';
import { CHAPTERS } from '../game/ingredients';
import { getRecipesByChapter } from '../game/recipes';
import type { ChapterId, Recipe, SavedProgress } from '../game/types';
import { audio } from '../game/audio';
import { FullscreenButton } from './FullscreenButton';
import { RecipeCardPreview } from './KitchenProps';
import {
  PaintedBadge,
  PaintedBanner,
  PaintedButton,
  PaintedChapterTab,
  PaintedCircleButton,
  PaintedIcon,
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
        className="group relative w-full text-left flex items-center gap-3 p-2 transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        aria-label={`Cook ${recipe.name}${isCompleted ? ', completed' : isNext ? ', cook next' : ''}`}
      >
        {(isCompleted || isNext) && (
          <span
            aria-hidden="true"
            style={{
              borderStyle: 'solid',
              borderColor: 'transparent',
              borderWidth: '10px 28px',
              borderImageSource: `url("${isCompleted ? UI_ASSETS.stripSage : UI_ASSETS.stripButter}")`,
              borderImageSlice: '24 72 24 72 fill',
              borderImageRepeat: 'stretch',
            }}
            className="pointer-events-none absolute inset-0 opacity-90"
          />
        )}
        <div className="relative z-10 shrink-0">
          <RecipeCardPreview recipe={recipe} size={74} locked={!isUnlocked} />
          {isCompleted && (
            <PaintedBadge
              variant="butter"
              className="absolute -top-1.5 -right-1.5 w-7 h-7"
            >
              <PaintedIcon name="check" size={14} />
            </PaintedBadge>
          )}
          {!isUnlocked && (
            <PaintedBadge
              variant="stitched"
              className="absolute -bottom-1 -right-1 w-6 h-6"
            >
              <PaintedIcon name="lock" size={13} />
            </PaintedBadge>
          )}
        </div>

        <div className="relative z-10 min-w-0 flex-1 cozy-stitch pb-2">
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
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-6 pt-2 pb-1">
        <PaintedButton
          variant="pink"
          onClick={() => {
            audio.playPop();
            onBackTitle();
          }}
          className="min-w-[116px] h-11 text-sm sm:text-base shrink-0"
          aria-label="Back to title"
        >
          <PaintedIcon name="home" size={20} />
          <span>Home</span>
        </PaintedButton>

        {/* Matte folded pastel chapter ribbon tabs floating cleanly above the book */}
        <nav
          aria-label="Recipe chapters"
          className="flex items-center gap-1 overflow-x-auto max-w-[60vw] py-0.5"
        >
          {CHAPTERS.map((ch) => (
            <PaintedChapterTab
              key={ch.id}
              chapterId={ch.id}
              active={ch.id === activeChapter}
              label={ch.shortTitle}
              onClick={() => handleChapterChange(ch.id)}
            />
          ))}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <PaintedBanner className="hidden md:inline-flex text-sm font-extrabold text-[#521E1A] tabular-nums">
            <PaintedIcon name="star" size={18} className="mr-1.5" />
            {progress.completedIds.length}/100
          </PaintedBanner>
          <PaintedCircleButton
            onClick={onToggleMute}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label={progress.muted ? 'Turn sound on' : 'Mute sound'}
          >
            <PaintedIcon name={progress.muted ? 'soundOff' : 'soundOn'} size={22} />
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
                  <PaintedIcon name="star" size={34} className="mb-2" />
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
          className="min-w-[104px] h-11 sm:h-12 text-sm"
          aria-label="Previous page"
        >
          <PaintedIcon name="prev" size={18} />
          <span className="hidden sm:inline">Prev</span>
        </PaintedButton>
      </div>

      <div className="fixed right-3 sm:right-6 bottom-3 sm:bottom-5 z-20">
        <PaintedButton
          variant="butter"
          onClick={handleNext}
          disabled={safeSpread >= totalSpreads - 1}
          className="min-w-[104px] h-11 sm:h-12 text-sm"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <PaintedIcon name="next" size={18} />
        </PaintedButton>
      </div>
    </div>
  );
};
