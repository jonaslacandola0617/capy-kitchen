import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../game/assets';
import {
  STEP_META,
  advanceStep,
  clearScrapInPlace,
  crackEgg,
  nudgeHen,
  pickIngredient,
  recordMistake,
  tickIdleTimer,
  triggerManualHelper,
} from '../game/cookingEngine';
import { INGREDIENTS } from '../game/ingredients';
import { audio } from '../game/audio';
import type { CookingSessionState, SavedProgress } from '../game/types';
import { ChefCapybara } from './ChefCapybara';
import { DraggableProp } from './DraggableProp';
import { FullscreenButton } from './FullscreenButton';
import { HelperHand } from './HelperHand';
import { IngredientArt } from './IngredientArt';
import {
  CompostBinArt,
  HarvestBasketArt,
  PrepBowlArt,
} from './KitchenProps';
import {
  PaintedBadge,
  PaintedBanner,
  PaintedButton,
  PaintedCircleButton,
  PaintedGuideRing,
  PaintedIcon,
  PaintedNoteFrame,
} from './PaintedUI';
import { ChopStation } from './stations/ChopStation';
import { MixStation } from './stations/MixStation';
import { PlateServeStation } from './stations/PlateServeStation';
import { StoveStation } from './stations/StoveStation';
import { WashStation } from './stations/WashStation';
import { StepIcon } from './StepIcon';

interface CookingStageProps {
  session: CookingSessionState;
  progress: SavedProgress;
  onUpdateSession: (next: CookingSessionState) => void;
  onComplete: (finalState: CookingSessionState) => void;
  onOpenBook: () => void;
  onToggleMute: () => void;
}

// Image-space coordinates locked to the 16:9 garden_farm_bg artwork
const GARDEN_SLOTS = [
  { left: '22%', top: '31%' },
  { left: '39%', top: '50%' },
  { left: '53%', top: '31%' },
  { left: '26%', top: '71%' },
  { left: '49%', top: '71%' },
  { left: '56%', top: '50%' },
];

const SCENE_LOCK_STYLE: React.CSSProperties = {
  width: 'max(100vw, calc(100dvh * 16 / 9))',
  height: 'max(100dvh, calc(100vw * 9 / 16))',
};

export const CookingStage: React.FC<CookingStageProps> = ({
  session,
  progress,
  onUpdateSession,
  onComplete,
  onOpenBook,
  onToggleMute,
}) => {
  const [crackAnimId, setCrackAnimId] = useState<string | null>(null);
  const [binHappy, setBinHappy] = useState(false);
  const [dropGlow, setDropGlow] = useState(false);
  const [binGlow, setBinGlow] = useState(false);

  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const binZoneRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = sessionRef.current;
      if (current.completed) return;
      const next = tickIdleTimer(current, 1);
      if (next !== current) {
        onUpdateSession(next);
        if (!current.helperActive && next.helperActive) {
          audio.speak(next.helperMessage, { chirp: 'gentle' });
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [onUpdateSession]);

  const scheduleStepAdvance = (updated: CookingSessionState, delayMs = 760) => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    audio.playStepClear();
    advanceTimerRef.current = window.setTimeout(() => {
      const next = advanceStep(updated);
      onUpdateSession(next);
      if (next.completed) {
        audio.playFanfare();
        audio.speak(next.recipe.finishLine, { chirp: 'happy' });
        onComplete(next);
      } else {
        audio.speak(STEP_META[next.step].verb, { chirp: 'happy' });
      }
    }, delayMs);
  };

  const handleStageMistake = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    audio.capyChirp('gentle');
    const next = recordMistake(session);
    onUpdateSession(next);
    if (!session.helperActive && next.helperActive) {
      audio.speak(next.helperMessage, { chirp: 'gentle' });
    }
  };

  const handleHint = () => {
    audio.unlock();
    const next = triggerManualHelper(session);
    onUpdateSession(next);
    audio.speak(next.helperMessage, { chirp: 'curious' });
  };

  const handleRepeatWord = () => {
    audio.unlock();
    audio.speak(session.lastPhraseSpoken, { chirp: 'happy' });
  };

  const handleNudgeHen = () => {
    audio.unlock();
    const res = nudgeHen(session);
    if (!res.changed) return;
    audio.playPop();
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const handlePick = (instanceId: string) => {
    audio.unlock();
    const res = pickIngredient(session, instanceId);
    if (!res.changed) {
      if (res.state !== session) {
        onUpdateSession(res.state);
        audio.speak(res.state.lastPhraseSpoken, { chirp: 'gentle' });
      }
      return;
    }
    audio.playPick();
    setDropGlow(false);
    onUpdateSession(res.state);
    const picked = res.state.items.find((i) => i.instanceId === instanceId);
    if (picked) audio.speak(INGREDIENTS[picked.id].learnLine, { chirp: 'happy' });
    if (res.stepCleared) scheduleStepAdvance(res.state, 920);
  };

  const handleCrackEgg = (instanceId: string) => {
    audio.unlock();
    const res = crackEgg(session, instanceId);
    if (!res.changed) return;
    setCrackAnimId(instanceId);
    window.setTimeout(() => setCrackAnimId(null), 380);
    if (res.crackedNow) audio.playPop();
    else audio.playChop();
    setDropGlow(false);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: res.crackedNow ? 'happy' : 'curious' });
  };

  const handleClearScrap = (instanceId: string) => {
    audio.unlock();
    const res = clearScrapInPlace(session, instanceId);
    if (!res.changed) return;
    audio.playTrash();
    setBinHappy(true);
    setBinGlow(false);
    window.setTimeout(() => setBinHappy(false), 550);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) scheduleStepAdvance(res.state, 820);
  };

  const currentStepMeta = STEP_META[session.step];

  const sceneBg =
    session.step === 'pick'
      ? ASSETS.gardenFarmBg
      : session.step === 'wash'
      ? ASSETS.sinkDryKnoblessBg
      : ASSETS.kitchenCounterBg;

  const renderScene = () => {
    switch (session.step) {
      // ======================================================================
      // STEP 1: GARDEN SOIL BED & COZY HEN NEST
      // Dragged items fly ON TOP of the woven harvest basket (z-20 vs z-10)!
      // Basket transforms into real painted full-basket states!
      // ======================================================================
      case 'pick': {
        const gardenVeggies = session.items.filter(
          (i) =>
            INGREDIENTS[i.id].source === 'garden_root' ||
            INGREDIENTS[i.id].source === 'garden_plant'
        );
        const farmEggs = session.items.filter(
          (i) => INGREDIENTS[i.id].source === 'farm_egg'
        );
        const pickedIds = session.items
          .filter((i) => INGREDIENTS[i.id].source !== 'pantry' && i.picked)
          .map((i) => i.id);

        return (
          <div className="relative w-full h-full" onClick={handleStageMistake}>
            {/* Harvest basket sits BELOW the drag layer (z-10) so dragged foods ALWAYS stay on top! */}
            <div
              ref={dropZoneRef}
              className={`pointer-events-none fixed right-[3%] bottom-[1%] z-10 w-[min(28vh,204px)] h-[min(28vh,204px)] flex items-center justify-center transition-transform ${
                dropGlow ? 'scale-110' : ''
              }`}
              aria-label="Woven Harvest Basket"
            >
              <HarvestBasketArt
                size={200}
                pickedIds={pickedIds}
                className="w-full h-full drop-shadow-[0_14px_10px_rgba(82,30,26,0.28)]"
              />
              {dropGlow && (
                <PaintedGuideRing className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]" />
              )}
            </div>

            {/* Image-locked 16:9 garden coordinate layer (z-20 > basket z-10!) */}
            <div
              className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
              style={SCENE_LOCK_STYLE}
            >
              {gardenVeggies.map((item, idx) => {
                const def = INGREDIENTS[item.id];
                const slot = GARDEN_SLOTS[idx % GARDEN_SLOTS.length];
                const showHelper =
                  session.helperActive && session.helperTarget === item.instanceId;
                const isRoot = def.source === 'garden_root';

                return (
                  <div
                    key={item.instanceId}
                    className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                    style={{ left: slot.left, top: slot.top }}
                  >
                    {!item.picked ? (
                      <div className="relative flex flex-col items-center">
                        <DraggableProp
                          dropZoneRef={dropZoneRef}
                          onDropInZone={() => handlePick(item.instanceId)}
                          onTap={() => handlePick(item.instanceId)}
                          onDragMoveInZone={(inside) => setDropGlow(inside)}
                          ariaLabel={`Pull ${def.name} from the garden`}
                          className={isRoot ? '-rotate-6' : 'rotate-3'}
                        >
                          <div className="relative drop-shadow-[0_10px_6px_rgba(62,32,20,0.34)] w-[clamp(66px,18vh,120px)] h-[clamp(66px,18vh,120px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
                            <IngredientArt
                              id={item.id}
                              size={118}
                              state={def.needsWash ? 'dirty' : 'raw'}
                            />
                          </div>
                        </DraggableProp>
                        <span
                          className="pointer-events-none -mt-5 w-24 h-6 rounded-full"
                          style={{
                            background:
                              'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.52) 0%, rgba(56,28,16,0) 100%)',
                          }}
                          aria-hidden="true"
                        />
                        {showHelper && (
                          <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                            <HelperHand label="Pull!" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <span
                        className="w-16 h-6 rounded-full"
                        style={{
                          background:
                            'radial-gradient(ellipse closest-side at 50% 50%, rgba(62,32,18,0.42) 0%, rgba(62,32,18,0) 100%)',
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}

              {/* Sitting hen nest box on the right */}
              {farmEggs.length > 0 && (
                <>
                  {!session.henMoved ? (
                    <button
                      type="button"
                      onClick={handleNudgeHen}
                      className="pointer-events-auto absolute left-[78%] top-[27%] w-[20%] h-[28%] rounded-full cursor-pointer transition-transform hover:scale-105 active:scale-95"
                      aria-label="Tap cozy hen to check for fresh eggs"
                    >
                      <span className="sr-only">Tap the hen to find the egg</span>
                      <PaintedIcon
                        name="sparkles"
                        size={30}
                        className="absolute -top-1 right-2 drop-shadow anim-hen-bob"
                      />
                      {session.helperActive && session.helperTarget === 'hen' && (
                        <>
                          <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
                          <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                            <HelperHand label="Hen!" />
                          </div>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="pointer-events-auto absolute z-30 left-[79%] top-[32%] w-[18%] h-[20%] flex items-center justify-center gap-1">
                      {farmEggs.map((egg) =>
                        !egg.picked ? (
                          <div key={egg.instanceId} className="relative">
                            <DraggableProp
                              dropZoneRef={dropZoneRef}
                              onDropInZone={() => handlePick(egg.instanceId)}
                              onTap={() => handlePick(egg.instanceId)}
                              onDragMoveInZone={(inside) => setDropGlow(inside)}
                              ariaLabel="Drag fresh egg into basket"
                            >
                              <div className="drop-shadow-[0_8px_5px_rgba(82,30,26,0.34)] anim-slice w-[clamp(52px,14vh,78px)] h-[clamp(52px,14vh,78px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
                                <IngredientArt id="egg" state="raw" size={76} />
                              </div>
                            </DraggableProp>
                            {session.helperActive &&
                              session.helperTarget === egg.instanceId && (
                                <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                                  <HelperHand label="Egg!" />
                                </div>
                              )}
                          </div>
                        ) : null
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      }

      // ======================================================================
      // STEP 2: DRY SINK — Extracted tactile WashStation (Phase 3)
      // ======================================================================
      case 'wash':
        return (
          <WashStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 900)}
            onStageMistake={handleStageMistake}
          />
        );

      // ======================================================================
      // STEP 3: CRACK FRESH FARM EGG & TOSS SHELLS RIGHT HERE!
      // ======================================================================
      case 'crack': {
        const eggs = session.items.filter(
          (i) => INGREDIENTS[i.id].prepAction === 'crack'
        );
        const targetEgg = eggs.find((e) => !e.cracked) ?? eggs[0];
        const showShell = targetEgg && targetEgg.cracked && !targetEgg.scrapCleared;

        return (
          <div
            className="w-full h-full flex items-center justify-center gap-8 sm:gap-12 px-6"
            onClick={handleStageMistake}
          >
            {targetEgg && !targetEgg.cracked && (
              <div className="relative flex flex-col items-center">
                <DraggableProp
                  dropZoneRef={dropZoneRef}
                  onDropInZone={() => handleCrackEgg(targetEgg.instanceId)}
                  onTap={() => handleCrackEgg(targetEgg.instanceId)}
                  onDragMoveInZone={(inside) => setDropGlow(inside)}
                  ariaLabel="Crack the fresh egg into the bowl"
                >
                  <div
                    className={`relative drop-shadow-[0_12px_8px_rgba(82,30,26,0.28)] ${
                      crackAnimId === targetEgg.instanceId ? 'anim-egg-wiggle' : ''
                    }`}
                  >
                    <IngredientArt id="egg" state="raw" size={146} />
                  </div>
                </DraggableProp>
                {targetEgg.crackProgress >= 1 && (
                  <div className="pointer-events-none absolute -top-2 -right-2">
                    <PaintedIcon name="sparkles" size={34} className="drop-shadow" />
                  </div>
                )}
                {session.helperActive && (
                  <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                    <HelperHand label="Crack!" />
                  </div>
                )}
              </div>
            )}

            <div
              ref={dropZoneRef}
              className={`relative flex items-center justify-center w-[min(44vh,250px)] h-[min(44vh,250px)] transition-transform ${
                dropGlow ? 'scale-108' : ''
              }`}
              aria-label="Mixing Bowl"
            >
              {dropGlow && (
                <PaintedGuideRing className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]" />
              )}
              {targetEgg && targetEgg.cracked ? (
                <div className="drop-shadow-[0_12px_8px_rgba(82,30,26,0.24)] anim-slice">
                  <IngredientArt id="egg" state="cracked" size={196} />
                </div>
              ) : (
                <PrepBowlArt
                  size={220}
                  className="pointer-events-none drop-shadow-[0_14px_10px_rgba(82,30,26,0.24)]"
                />
              )}
            </div>

            {/* Cracked eggshell halves + smiling green compost bin RIGHT ON THE SAME SCREEN! */}
            {showShell && (
              <div className="flex items-center gap-6 anim-slice">
                <div className="relative">
                  <DraggableProp
                    dropZoneRef={binZoneRef}
                    onDropInZone={() => handleClearScrap(targetEgg.instanceId)}
                    onTap={() => handleClearScrap(targetEgg.instanceId)}
                    onDragMoveInZone={(inside) => setBinGlow(inside)}
                    ariaLabel="Toss cracked eggshells into compost bin"
                  >
                    <div className="drop-shadow-[0_8px_6px_rgba(82,30,26,0.24)]">
                      <IngredientArt id="egg" state="scrap" size={116} />
                    </div>
                  </DraggableProp>
                  {session.helperActive && (
                    <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                      <HelperHand label="Bin!" />
                    </div>
                  )}
                </div>

                <div
                  ref={binZoneRef}
                  className={`relative p-1 transition-transform ${binGlow ? 'scale-110' : ''}`}
                  aria-label="Smiling Green Compost Bin"
                >
                  {binGlow && (
                    <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
                  )}
                  <CompostBinArt size={156} happy={binHappy || binGlow} />
                </div>
              </div>
            )}
          </div>
        );
      }

      // ======================================================================
      // STEP 4: CHOP & PREP — Extracted tactile ChopStation (Phase 3)
      // ======================================================================
      case 'chop':
        return (
          <ChopStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 880)}
            onStageMistake={handleStageMistake}
          />
        );

      // ======================================================================
      // STEPS 5 & 6: SPLIT BURNER, SKILLET, DIAL & HELD OIL POUR (Phase 4)
      // ======================================================================
      case 'stove':
      case 'oil':
        return (
          <StoveStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 880)}
            onStageMistake={handleStageMistake}
          />
        );

      // ======================================================================
      // STEP 7: COOK / FLIP / SEASON / SCOOP OR BLEND / WHISK (Phase 4)
      // ======================================================================
      case 'saute':
        return session.recipe.cookingStyle === 'blend' ? (
          <MixStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 880)}
            onStageMistake={handleStageMistake}
          />
        ) : (
          <StoveStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 880)}
            onStageMistake={handleStageMistake}
          />
        );

      // ======================================================================
      // STEP 8: FREE PLATE, DRIZZLE, GARNISH & SLIDE TO CAPYBARA (Phase 4)
      // ======================================================================
      case 'plate':
        return (
          <PlateServeStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 520)}
            onStageMistake={handleStageMistake}
          />
        );
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden">
      <img
        src={sceneBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      />

      {/* Matte sticker-book HUD header — step icons + compact title plaque kept cleanly clear of the garden rail */}
      <header className="pointer-events-none relative z-30 shrink-0 flex items-start justify-between gap-2 px-3 sm:px-5 pt-1.5 pb-0.5">
        <PaintedButton
          variant="pink"
          onClick={() => {
            audio.playPop();
            onOpenBook();
          }}
          className="pointer-events-auto min-w-[92px] sm:min-w-[116px] h-10 sm:h-11 text-sm shrink-0 mt-0.5"
          aria-label="Open recipe book"
        >
          <PaintedIcon name="book" size={20} />
          <span className="hidden sm:inline">Book</span>
        </PaintedButton>

        <div className="flex flex-col items-center gap-1 min-w-0">
          <PaintedBanner className="pointer-events-auto">
            <nav aria-label="Cooking steps" className="flex items-center gap-1.5 sm:gap-2">
              {session.steps.map((stepId, idx) => {
                const done = idx < session.stepIndex;
                const active = idx === session.stepIndex;
                return (
                  <div
                    key={stepId}
                    title={STEP_META[stepId].label}
                    className={`relative flex items-center justify-center transition-transform ${
                      active
                        ? 'w-9 h-9 sm:w-10 sm:h-10 scale-110'
                        : done
                        ? 'w-7 h-7 sm:w-8 sm:h-8'
                        : 'w-7 h-7 sm:w-8 sm:h-8 opacity-55'
                    }`}
                  >
                    {active ? (
                      <PaintedGuideRing className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)]" />
                    ) : (
                      <PaintedBadge
                        variant="scallop"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      >
                        <span />
                      </PaintedBadge>
                    )}
                    <StepIcon step={stepId} size={active ? 26 : 19} />
                    {done && (
                      <PaintedBadge
                        variant="butter"
                        className="absolute -bottom-1 -right-1 w-4 h-4"
                      >
                        <PaintedIcon name="check" size={9} />
                      </PaintedBadge>
                    )}
                  </div>
                );
              })}
            </nav>
          </PaintedBanner>

          <PaintedBanner
            variant="ribbon"
            className="pointer-events-none [@media(max-height:500px)]:hidden"
          >
            <h1 className="font-[var(--font-display)] text-xs sm:text-sm font-bold text-[#521E1A] leading-none whitespace-nowrap">
              {currentStepMeta.label} · {session.recipe.name}
            </h1>
          </PaintedBanner>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0 mt-0.5">
          <PaintedButton
            variant="butter"
            onClick={handleHint}
            className="min-w-[68px] sm:min-w-[106px] h-10 sm:h-11 text-sm"
            aria-label="Show gentle helper hint"
          >
            <PaintedIcon name="hint" size={20} />
            <span className="hidden md:inline">Hint</span>
          </PaintedButton>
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

      {/* Main full-bleed horizontal cooking stage */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 relative">{renderScene()}</div>
      </main>

      {/* Matte watercolor cream companion note footer */}
      <footer className="relative z-30 shrink-0 px-3 sm:px-6 pb-1.5 flex items-center justify-center pointer-events-none">
        <PaintedNoteFrame
          onClick={handleRepeatWord}
          ariaLabel={`Hear Chef Capybara say ${session.lastWordSpoken}`}
          className="pointer-events-auto min-w-[300px] sm:min-w-[440px] max-w-[660px]"
          innerClassName="gap-2.5 sm:gap-3"
        >
          <PaintedBadge variant="avatar" className="w-11 h-11 sm:w-12 sm:h-12 p-1">
            <span className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
              <ChefCapybara mood={session.helperActive ? 'helper' : 'idle'} size={42} />
            </span>
          </PaintedBadge>
          <div className="min-w-0 flex-1">
            <span className="font-[var(--font-display)] text-sm sm:text-base font-bold text-[#C95E36] leading-none">
              {session.lastWordSpoken}
            </span>
            <p className="text-xs sm:text-sm font-extrabold text-[#521E1A] leading-snug">
              {session.helperActive ? session.helperMessage : session.lastPhraseSpoken}
            </p>
          </div>
          <PaintedBadge variant="butter" className="ml-2 w-9 h-9">
            <PaintedIcon name="soundOn" size={18} />
          </PaintedBadge>
        </PaintedNoteFrame>
      </footer>
    </div>
  );
};
