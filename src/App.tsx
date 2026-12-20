import React, { useCallback, useEffect, useState } from 'react';
import { ASSETS } from './game/assets';
import { audio } from './game/audio';
import {
  createCookingSession,
  loadProgress,
  markRecipeCompleted,
  saveProgress,
} from './game/cookingEngine';
import { getRecipeById, RECIPES } from './game/recipes';
import { cookedToday, loadStreak, recordCook, type StreakState } from './game/streak';
import type {
  CookingSessionState,
  FinishedPlateSnapshot,
  Recipe,
  SavedProgress,
  ScreenMode,
} from './game/types';
import { CelebrationModal } from './components/CelebrationModal';
import { CookingStage } from './components/CookingStage';
import { FullscreenButton } from './components/FullscreenButton';
import {
  PaintedBanner,
  PaintedButton,
  PaintedCircleButton,
  PaintedIcon,
} from './components/PaintedUI';
import { RecipeBook } from './components/RecipeBook';
import { RotateOverlay } from './components/RotateOverlay';
import { TitleEmblem } from './components/TitleEmblem';

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [session, setSession] = useState<CookingSessionState>(() =>
    createCookingSession(RECIPES[0])
  );
  const [finishedPlate, setFinishedPlate] = useState<FinishedPlateSnapshot | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState(false);
  const [streak, setStreak] = useState<StreakState>(() => loadStreak());

  useEffect(() => {
    audio.setMuted(progress.muted);
    audio.setMusicOn(progress.musicOn);
    audio.setVoiceOn(progress.voiceOn);
  }, [progress.muted, progress.musicOn, progress.voiceOn]);

  useEffect(() => {
    document.body.dataset.state =
      screen === 'complete' ? 'gameover' : screen === 'book' ? 'paused' : screen;
  }, [screen]);

  const startRecipe = useCallback((recipe: Recipe) => {
    audio.unlock();
    audio.stopAllLoops();
    const fresh = createCookingSession(recipe);
    setSession(fresh);
    setFinishedPlate(null);
    setNewlyUnlocked(false);
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    audio.capyChirp('happy');
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const first = getRecipeById(progress.unlockedUpTo || 1);
      setSession(createCookingSession(first));
      setScreen('playing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (screen !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startRecipe(getRecipeById(progress.unlockedUpTo || 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, progress.unlockedUpTo, startRecipe]);

  const handleToggleMute = () => {
    audio.unlock();
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveProgress(next);
      return next;
    });
  };

  const handleToggleMusic = () => {
    audio.unlock();
    setProgress((prev) => {
      const next = { ...prev, musicOn: !prev.musicOn };
      saveProgress(next);
      return next;
    });
  };

  const handleToggleVoice = () => {
    audio.unlock();
    setProgress((prev) => {
      const next = { ...prev, voiceOn: !prev.voiceOn };
      saveProgress(next);
      return next;
    });
  };

  const handleGoHome = useCallback(() => {
    audio.stopAllLoops();
    setScreen('title');
  }, []);

  const handleOpenBook = useCallback(() => {
    audio.stopAllLoops();
    setScreen('book');
  }, []);

  const handleComplete = useCallback(
    (finalState: CookingSessionState, snapshot?: FinishedPlateSnapshot) => {
      if (snapshot) setFinishedPlate(snapshot);
      const res = markRecipeCompleted(progress, finalState.recipe.id);
      setNewlyUnlocked(res.isNewlyUnlocked);
      saveProgress(res.progress);
      setProgress(res.progress);
      setStreak(recordCook());
      setScreen('complete');
    },
    [progress]
  );

  const handleNextRecipe = () => {
    const nextId = Math.min(100, session.recipe.id + 1);
    startRecipe(getRecipeById(nextId));
  };

  const recommendedRecipe = getRecipeById(progress.unlockedUpTo || 1);
  const isReturningPlayer = progress.completedIds.length > 0;
  const doneToday = cookedToday(streak);

  return (
    <div className="w-full h-dvh overflow-hidden touch-none select-none">
      <RotateOverlay />

      {screen === 'title' && (
        <div className="relative w-full h-dvh flex flex-col items-center justify-between overflow-hidden safe-stage-pad">
          <img
            src={ASSETS.titleKitchenBg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover"
          />

          <header className="relative z-10 w-full max-w-[1280px] flex items-center justify-between">
            <div className="flex items-center">
              <PaintedBanner className="font-[var(--font-display)] text-sm sm:text-base font-bold text-[#521E1A] tabular-nums">
                <PaintedIcon name="star" size={20} className="mr-1.5" />
                <span>{progress.completedIds.length} / 100</span>
              </PaintedBanner>
              {streak.streak > 0 && (
                <PaintedBanner
                  className="ml-2 font-[var(--font-display)] text-sm sm:text-base font-bold text-[#521E1A] tabular-nums"
                  aria-label={`${streak.streak} day cooking streak`}
                >
                  <PaintedIcon name="heart" size={20} className="mr-1.5" />
                  <span>{streak.streak} {streak.streak === 1 ? 'day' : 'days'}</span>
                </PaintedBanner>
              )}
            </div>

            <div className="flex items-center gap-2">
              <PaintedButton
                variant={progress.musicOn ? 'butter' : 'cream'}
                onClick={handleToggleMusic}
                className="min-w-[118px] h-11 text-sm"
                aria-label={progress.musicOn ? 'Pause music' : 'Play cozy music'}
              >
                <PaintedIcon name="music" size={18} />
                <span>{progress.musicOn ? 'Music' : 'Muted'}</span>
              </PaintedButton>
              <PaintedButton
                variant={progress.voiceOn ? 'butter' : 'cream'}
                onClick={handleToggleVoice}
                className="min-w-[104px] h-11 text-sm"
                aria-label={progress.voiceOn ? 'Turn word voice off' : 'Turn word voice on'}
              >
                <PaintedIcon name="sparkles" size={18} />
                <span>{progress.voiceOn ? 'Words' : 'Quiet'}</span>
              </PaintedButton>
              <PaintedCircleButton
                onClick={handleToggleMute}
                className="w-11 h-11"
                aria-label={progress.muted ? 'Turn sound on' : 'Mute sound'}
              >
                <PaintedIcon name={progress.muted ? 'soundOff' : 'soundOn'} size={22} />
              </PaintedCircleButton>
              <FullscreenButton />
            </div>
          </header>

          <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center gap-6 sm:gap-8 px-4">
            <TitleEmblem />

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <PaintedButton
                variant="butter"
                data-start="true"
                onClick={() => startRecipe(recommendedRecipe)}
                className="min-w-[208px] sm:min-w-[236px] h-16 sm:h-[72px] text-xl sm:text-2xl"
              >
                <PaintedIcon name="play" size={26} />
                <span>{isReturningPlayer ? 'Continue' : 'Play'}</span>
              </PaintedButton>

              <PaintedButton
                variant="pink"
                onClick={() => {
                  audio.unlock();
                  audio.playPageFlip();
                  handleOpenBook();
                }}
                className="min-w-[228px] sm:min-w-[260px] h-16 sm:h-[72px] text-xl sm:text-2xl"
              >
                <PaintedIcon name="book" size={28} />
                <span>Recipe Book</span>
              </PaintedButton>
            </div>
          </main>

          <div className="relative z-10 min-h-6 pb-2 text-center">
            <PaintedBanner className="font-[var(--font-display)] text-sm sm:text-base font-bold text-[#521E1A]">
              <PaintedIcon name={doneToday ? 'star' : 'book'} size={18} className="mr-1.5" />
              <span>
                {doneToday
                  ? 'Yummy! You cooked today. Come back tomorrow!'
                  : `Next up: ${recommendedRecipe.name}`}
              </span>
            </PaintedBanner>
          </div>
        </div>
      )}

      {screen === 'book' && (
        <RecipeBook
          progress={progress}
          onSelectRecipe={startRecipe}
          onBackTitle={handleGoHome}
          onToggleMute={handleToggleMute}
        />
      )}

      {(screen === 'playing' || screen === 'complete') && (
        <CookingStage
          session={session}
          progress={progress}
          onUpdateSession={setSession}
          onComplete={handleComplete}
          onGoHome={handleGoHome}
          onOpenBook={handleOpenBook}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleVoice={handleToggleVoice}
        />
      )}

      {screen === 'complete' && (
        <CelebrationModal
          recipe={session.recipe}
          finishedPlate={finishedPlate}
          isNewlyUnlocked={newlyUnlocked}
          completedCount={progress.completedIds.length}
          hasNextRecipe={session.recipe.id < 100}
          onNextRecipe={handleNextRecipe}
          onOpenBook={handleOpenBook}
          onReplay={() => startRecipe(session.recipe)}
        />
      )}
    </div>
  );
}
