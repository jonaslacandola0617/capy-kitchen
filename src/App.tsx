import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Music, Play, Star, Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from './game/assets';
import { audio } from './game/audio';
import {
  createCookingSession,
  loadProgress,
  markRecipeCompleted,
  saveProgress,
} from './game/cookingEngine';
import { getRecipeById, RECIPES } from './game/recipes';
import type { CookingSessionState, Recipe, SavedProgress, ScreenMode } from './game/types';
import { CelebrationModal } from './components/CelebrationModal';
import { CookingStage } from './components/CookingStage';
import { FullscreenButton } from './components/FullscreenButton';
import {
  PaintedBanner,
  PaintedButton,
  PaintedCircleButton,
} from './components/PaintedUI';
import { RecipeBook } from './components/RecipeBook';
import { TitleEmblem } from './components/TitleEmblem';

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [session, setSession] = useState<CookingSessionState>(() =>
    createCookingSession(RECIPES[0])
  );
  const [newlyUnlocked, setNewlyUnlocked] = useState(false);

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
    const fresh = createCookingSession(recipe);
    setSession(fresh);
    setNewlyUnlocked(false);
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    audio.speak(fresh.lastPhraseSpoken, { chirp: 'happy' });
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

  const handleComplete = useCallback((finalState: CookingSessionState) => {
    setProgress((prev) => {
      const res = markRecipeCompleted(prev, finalState.recipe.id);
      setNewlyUnlocked(res.isNewlyUnlocked);
      saveProgress(res.progress);
      return res.progress;
    });
    setScreen('complete');
  }, []);

  const handleNextRecipe = () => {
    const nextId = Math.min(100, session.recipe.id + 1);
    startRecipe(getRecipeById(nextId));
  };

  const recommendedRecipe = getRecipeById(progress.unlockedUpTo || 1);

  return (
    <div className="w-full h-full overflow-hidden">
      {screen === 'title' && (
        <div className="relative w-full h-full flex flex-col items-center justify-between overflow-hidden px-4 py-3 sm:py-5">
          <img
            src={ASSETS.titleKitchenBg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover"
          />

          <header className="relative z-10 w-full max-w-[1280px] flex items-center justify-between">
            <PaintedBanner className="px-8 py-2.5 font-[var(--font-display)] text-sm sm:text-base font-bold text-[#521E1A] tabular-nums">
              <Star className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 fill-[#FFE066] text-[#521E1A]" />
              <span>{progress.completedIds.length} / 100</span>
            </PaintedBanner>

            <div className="flex items-center gap-2">
              <PaintedButton
                variant={progress.musicOn ? 'butter' : 'pink'}
                onClick={handleToggleMusic}
                className="w-28 h-11 text-sm"
                aria-label={progress.musicOn ? 'Pause music' : 'Play cozy music'}
              >
                <Music className="w-4 h-4" />
                <span>{progress.musicOn ? 'Music' : 'Muted'}</span>
              </PaintedButton>
              <PaintedCircleButton
                onClick={handleToggleMute}
                className="w-11 h-11"
                aria-label={progress.muted ? 'Turn sound on' : 'Mute sound'}
              >
                {progress.muted ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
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
                className="w-52 sm:w-60 h-16 sm:h-[72px] text-xl sm:text-2xl"
              >
                <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-[#521E1A]" />
                <span>Play</span>
              </PaintedButton>

              <PaintedButton
                variant="pink"
                onClick={() => {
                  audio.unlock();
                  audio.playPageFlip();
                  setScreen('book');
                  audio.speak('Open the recipe book!', { chirp: 'happy' });
                }}
                className="w-56 sm:w-64 h-16 sm:h-[72px] text-xl sm:text-2xl"
              >
                <BookOpen className="w-6 h-6 stroke-[2.5]" />
                <span>Recipe Book</span>
              </PaintedButton>
            </div>
          </main>

          <div className="relative z-10 h-6" aria-hidden="true" />
        </div>
      )}

      {screen === 'book' && (
        <RecipeBook
          progress={progress}
          onSelectRecipe={startRecipe}
          onBackTitle={() => setScreen('title')}
          onToggleMute={handleToggleMute}
        />
      )}

      {(screen === 'playing' || screen === 'complete') && (
        <CookingStage
          session={session}
          progress={progress}
          onUpdateSession={setSession}
          onComplete={handleComplete}
          onOpenBook={() => setScreen('book')}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'complete' && (
        <CelebrationModal
          recipe={session.recipe}
          isNewlyUnlocked={newlyUnlocked}
          completedCount={progress.completedIds.length}
          hasNextRecipe={session.recipe.id < 100}
          onNextRecipe={handleNextRecipe}
          onOpenBook={() => setScreen('book')}
          onReplay={() => startRecipe(session.recipe)}
        />
      )}
    </div>
  );
}
