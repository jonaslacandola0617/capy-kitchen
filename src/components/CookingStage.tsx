import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  HelpCircle,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS } from '../game/assets';
import {
  STEP_META,
  addIngredientToPan,
  advanceStep,
  chopIngredient,
  clearScrapInPlace,
  crackEgg,
  getActiveChopItem,
  nudgeHen,
  pickIngredient,
  placeKnifeOnBoard,
  placePrepItem,
  plateIngredient,
  pourOil,
  recordMistake,
  sprinkleGarnish,
  stirPan,
  tickIdleTimer,
  toggleWater,
  triggerManualHelper,
  turnOnStove,
  washIngredient,
} from '../game/cookingEngine';
import { INGREDIENTS } from '../game/ingredients';
import { audio } from '../game/audio';
import type { CookingSessionState, SavedProgress, StepItemState } from '../game/types';
import { DraggableProp } from './DraggableProp';
import { FullscreenButton } from './FullscreenButton';
import { HelperHand } from './HelperHand';
import { IngredientArt } from './IngredientArt';
import {
  CompostBinArt,
  HarvestBasketArt,
  KnifeArt,
  OilBottleArt,
  PrepBowlArt,
  SpatulaArt,
} from './KitchenProps';
import {
  getFinishedDishCell,
  PaintedBanner,
  PaintedButton,
  PaintedCircleButton,
  PaintedCookedSkillet,
  PaintedFaucetKnob,
  PaintedFinishedDish,
  PaintedGuideRing,
  PaintedNoteFrame,
  PaintedOiledSkillet,
  PaintedPrepDish,
  PaintedWaterStream,
} from './PaintedUI';
import { StepIcon } from './StepIcon';
import { TransparentImg } from './TransparentImg';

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
  const [chopAnimId, setChopAnimId] = useState<string | null>(null);
  const [crackAnimId, setCrackAnimId] = useState<string | null>(null);
  const [knifeSwing, setKnifeSwing] = useState(false);
  const [binHappy, setBinHappy] = useState(false);
  const [pouringOil, setPouringOil] = useState(false);
  const [stirWiggle, setStirWiggle] = useState(false);
  const [bubbleBurstId, setBubbleBurstId] = useState<string | null>(null);
  const [dropGlow, setDropGlow] = useState(false);
  const [binGlow, setBinGlow] = useState(false);

  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const binZoneRef = useRef<HTMLDivElement | null>(null);
  const stirDistRef = useRef(0);
  const lastStirPosRef = useRef<{ x: number; y: number } | null>(null);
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
    if (session.step !== 'saute') {
      stirDistRef.current = 0;
      lastStirPosRef.current = null;
    }
  }, [session.step]);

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

  const handleToggleWater = () => {
    audio.unlock();
    const res = toggleWater(session);
    if (!res.changed) return;
    audio.playWater();
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const handleWash = (instanceId: string) => {
    audio.unlock();
    const res = washIngredient(session, instanceId);
    if (!res.changed) {
      onUpdateSession(res.state);
      audio.speak(res.state.lastPhraseSpoken, { chirp: 'gentle' });
      return;
    }
    setBubbleBurstId(instanceId);
    window.setTimeout(() => setBubbleBurstId(null), 650);
    audio.playWashClean();
    setDropGlow(false);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) scheduleStepAdvance(res.state, 950);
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

  const handlePlaceKnife = () => {
    audio.unlock();
    const res = placeKnifeOnBoard(session);
    if (!res.changed) return;
    audio.playPop();
    setDropGlow(false);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const handleChop = (instanceId: string) => {
    audio.unlock();
    const res = chopIngredient(session, instanceId);
    if (!res.changed) {
      onUpdateSession(res.state);
      audio.speak(res.state.lastPhraseSpoken, { chirp: 'gentle' });
      return;
    }
    audio.playChop();
    setChopAnimId(instanceId);
    setKnifeSwing(true);
    window.setTimeout(() => setChopAnimId(null), 260);
    window.setTimeout(() => setKnifeSwing(false), 230);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: res.itemFinished ? 'happy' : 'curious' });
  };

  const handlePlacePrepItem = (instanceId: string) => {
    audio.unlock();
    const res = placePrepItem(session, instanceId);
    if (!res.changed) return;
    audio.playPick();
    setDropGlow(false);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) scheduleStepAdvance(res.state, 880);
  };

  const handleStoveOn = () => {
    audio.unlock();
    const res = turnOnStove(session);
    if (!res.changed) return;
    audio.playStoveClick();
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) scheduleStepAdvance(res.state, 920);
  };

  const handlePourOil = () => {
    audio.unlock();
    const res = pourOil(session);
    if (!res.changed) return;
    setPouringOil(true);
    setDropGlow(false);
    audio.playOilPour();
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    window.setTimeout(() => setPouringOil(false), 750);
    if (res.stepCleared) scheduleStepAdvance(res.state, 1000);
  };

  const handleAddToPan = (instanceId: string) => {
    audio.unlock();
    const res = addIngredientToPan(session, instanceId);
    if (!res.changed) return;
    audio.playSizzle();
    setDropGlow(false);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const triggerStirPulse = () => {
    audio.unlock();
    const current = sessionRef.current;
    const res = stirPan(current);
    if (!res.changed) {
      if (res.state !== current) {
        onUpdateSession(res.state);
        audio.speak(res.state.lastPhraseSpoken, { chirp: 'gentle' });
      }
      return;
    }
    audio.playSizzle();
    setStirWiggle(true);
    window.setTimeout(() => setStirWiggle(false), 260);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) scheduleStepAdvance(res.state, 980);
  };

  // Continuous drag-mixing inside the skillet!
  const handleSpatulaDragMove = (inside: boolean, x: number, y: number) => {
    setDropGlow(inside);
    if (!inside) {
      lastStirPosRef.current = null;
      return;
    }
    if (!lastStirPosRef.current) {
      lastStirPosRef.current = { x, y };
      return;
    }
    const dist = Math.hypot(x - lastStirPosRef.current.x, y - lastStirPosRef.current.y);
    if (dist > 4) {
      stirDistRef.current += dist;
      lastStirPosRef.current = { x, y };
      if (stirDistRef.current >= 56) {
        stirDistRef.current = 0;
        triggerStirPulse();
      }
    }
  };

  const handlePlateItem = (instanceId: string) => {
    audio.unlock();
    const res = plateIngredient(session, instanceId);
    if (!res.changed) return;
    audio.playPick();
    setDropGlow(false);
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const handleGarnish = () => {
    audio.unlock();
    const res = sprinkleGarnish(session);
    if (!res.changed) {
      onUpdateSession(res.state);
      audio.speak(res.state.lastPhraseSpoken, { chirp: 'gentle' });
      return;
    }
    audio.playWashClean();
    onUpdateSession(res.state);
    if (res.stepCleared) scheduleStepAdvance(res.state, 550);
  };

  const currentStepMeta = STEP_META[session.step];
  const allAddedToPan = session.items.every((i) => i.addedToPan);
  const allPlated = session.items.every((i) => i.plated);
  const hasPaintedFinalDish = getFinishedDishCell(session.recipe) !== null;
  const isSunnyEggStirFry = session.recipe.name.toLowerCase().includes('sunny egg rice');

  const sceneBg =
    session.step === 'pick'
      ? ASSETS.gardenFarmBg
      : session.step === 'wash'
      ? ASSETS.sinkDryBg
      : ASSETS.kitchenCounterBg;

  const getVisualStateForPan = (item: StepItemState) => {
    if (item.id === 'egg') return item.addedToPan ? 'cooked' : 'cracked';
    if (INGREDIENTS[item.id].prepAction === 'chop') return 'chopped';
    return 'raw';
  };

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
                      <Sparkles
                        className="pointer-events-none absolute -top-1 right-2 w-7 h-7 text-[#FFE376] drop-shadow anim-hen-bob"
                        aria-hidden="true"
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
      // STEP 2: DRY SINK — DIRTY ITEMS ON LEFT TRAY, REAL TURNING KNOB,
      // REAL PAINTED WATER STREAM FROM FAUCET SPOUT TIP!
      // ======================================================================
      case 'wash': {
        const washableItems = session.items.filter((i) => INGREDIENTS[i.id].needsWash);
        const dirtyItems = washableItems.filter((i) => !i.washed);
        const cleanItems = washableItems.filter((i) => i.washed);

        return (
          <div className="relative w-full h-full" onClick={handleStageMistake}>
            <div
              className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
              style={SCENE_LOCK_STYLE}
            >
              {/* LEFT SIDE slatted cream dish tray holds waiting MUDDY items (+ clean sparkles!) */}
              <div
                className="pointer-events-none absolute left-[8.5%] top-[33%] w-[28.5%] h-[46%] flex flex-col items-center justify-center gap-2 sm:gap-3"
                aria-label="Sink Left Tray"
              >
                {dirtyItems.length > 0 && (
                  <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                    {dirtyItems.map((item) => {
                      const def = INGREDIENTS[item.id];
                      const showHelper =
                        session.helperActive && session.helperTarget === item.instanceId;
                      return (
                        <div key={item.instanceId} className="relative flex flex-col items-center">
                          <DraggableProp
                            dropZoneRef={dropZoneRef}
                            onDropInZone={() => handleWash(item.instanceId)}
                            onTap={() => handleWash(item.instanceId)}
                            onDragMoveInZone={(inside) => setDropGlow(inside)}
                            ariaLabel={`Drag muddy ${def.name} under the water`}
                          >
                            <div className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.28)] w-[clamp(62px,15vh,98px)] h-[clamp(62px,15vh,98px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
                              <IngredientArt id={item.id} size={96} state="dirty" />
                            </div>
                          </DraggableProp>
                          {showHelper && (
                            <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                              <HelperHand label="Wash!" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {cleanItems.length > 0 && (
                  <div className="pointer-events-none flex flex-wrap items-center justify-center gap-2">
                    {cleanItems.map((item) => (
                      <div
                        key={item.instanceId}
                        className="relative anim-slice drop-shadow-[0_6px_4px_rgba(82,30,26,0.2)] w-[clamp(52px,12vh,82px)] h-[clamp(52px,12vh,82px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full"
                      >
                        <IngredientArt id={item.id} size={80} state="clean" />
                        <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-[#FFE376] drop-shadow" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* REAL hand-painted aqua water stream pouring directly from the chrome faucet spout mouth */}
              {session.waterOn && (
                <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                  <div
                    className="absolute"
                    style={{
                      left: '44%',
                      top: '46%',
                      width: '44%',
                      height: '38%',
                      background:
                        'radial-gradient(ellipse closest-side at 52% 52%, rgba(168,232,255,0.62) 0%, rgba(114,204,244,0.34) 58%, rgba(114,204,244,0) 100%)',
                    }}
                  />
                  <PaintedWaterStream
                    className="absolute -translate-x-1/2"
                    style={{
                      left: '67.9%',
                      top: '30.5%',
                      width: '12.5%',
                      height: '42%',
                    }}
                  />
                </div>
              )}

              {/* Sink basin drop zone directly underneath the painted faucet stream */}
              <div
                ref={dropZoneRef}
                className="pointer-events-none absolute left-[46%] top-[33%] w-[38%] h-[44%] flex items-center justify-center"
                aria-label="Sink Water Stream"
              >
                {dropGlow && (
                  <PaintedGuideRing className="absolute inset-0 w-full h-full" />
                )}
                {bubbleBurstId && (
                  <div className="pointer-events-none flex gap-3" aria-hidden="true">
                    <Sparkles className="w-10 h-10 text-[#FFE376] drop-shadow anim-slice" />
                  </div>
                )}
                {dirtyItems.length === 0 && (
                  <Sparkles className="w-12 h-12 text-[#FFE376] drop-shadow anim-slice" />
                )}
              </div>

              {/* REAL animated rotating coral-red rotary faucet KNOB */}
              <button
                type="button"
                onClick={handleToggleWater}
                className="pointer-events-auto absolute left-[79.6%] top-[13.2%] w-[10.8%] h-[19.4%] min-w-[48px] min-h-[48px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                aria-label={session.waterOn ? 'Faucet knob is on' : 'Turn coral faucet knob on'}
              >
                <PaintedFaucetKnob turnedOn={session.waterOn} />
                {!session.waterOn && (
                  <PaintedGuideRing className="absolute -inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)]" />
                )}
              </button>
              {(!session.waterOn || (session.helperActive && session.helperTarget === 'knob')) && (
                <div className="pointer-events-none absolute left-[82.6%] top-[31.5%]">
                  <HelperHand label={session.waterOn ? undefined : 'Turn!'} />
                </div>
              )}
            </div>
          </div>
        );
      }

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
                    <Sparkles className="w-8 h-8 text-[#FFE376] drop-shadow" />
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
      // STEP 4: CHOP & PREP — ONE INGREDIENT AT A TIME!
      // Whole -> REAL mid-cut -> REAL cut pieces -> drag to cream prep dish!
      // Real scraps (only for foods that actually have them!) are tossed into
      // the green compost bin right beside the board on the SAME screen!
      // ======================================================================
      case 'chop': {
        const activeItem = getActiveChopItem(session);
        const preppedItems = session.items.filter(
          (i) => INGREDIENTS[i.id].prepAction === 'chop' && i.prepPlaced
        );
        const activeDef = activeItem ? INGREDIENTS[activeItem.id] : null;
        const isCutFinished = activeItem
          ? activeItem.chopsDone >= activeItem.chopsNeeded
          : false;
        const showActiveScrap = Boolean(
          activeItem && activeDef?.hasScrap && isCutFinished && !activeItem.scrapCleared
        );

        const activeVisualState = !activeItem
          ? 'raw'
          : activeItem.chopsDone === 0
          ? 'raw'
          : activeItem.chopsDone < activeItem.chopsNeeded
          ? 'midcut'
          : 'chopped';

        return (
          <div
            className="w-full h-full flex items-center justify-center gap-4 sm:gap-8 px-4 sm:px-8"
            onClick={handleStageMistake}
          >
            {/* Smiling green compost bin sits right beside the board whenever a veggie creates scraps */}
            {activeDef?.hasScrap && (
              <div
                ref={binZoneRef}
                className={`relative shrink-0 flex items-center justify-center transition-transform ${
                  binGlow ? 'scale-110' : ''
                }`}
                aria-label="Smiling Green Compost Bin"
              >
                {binGlow && (
                  <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
                )}
                <CompostBinArt size={140} happy={binHappy || binGlow} />
              </div>
            )}

            {/* Wooden chopping board holding ONLY ONE ingredient at a time! */}
            <div
              ref={dropZoneRef}
              className={`relative flex items-center justify-center h-[min(56vh,390px)] max-w-[54vw] aspect-[4/3] transition-transform ${
                !session.knifeReady && dropGlow ? 'scale-[1.03]' : ''
              }`}
              aria-label="Chopping Board"
            >
              <TransparentImg
                src={ASSETS.woodenBoard}
                alt="Wooden cutting board"
                clearEnclosedWhite
                className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_10px_rgba(82,30,26,0.24)]"
              />

              {activeItem && activeDef && (
                <div className="relative z-10 flex items-center justify-center gap-4 pl-[22%] pr-[8%]">
                  {/* Active item on the board: chop until finished, then DRAG cut pieces to the cream prep dish! */}
                  {!activeItem.prepPlaced && (
                    <div className="relative flex flex-col items-center">
                      {!isCutFinished ? (
                        <button
                          type="button"
                          onClick={() => handleChop(activeItem.instanceId)}
                          className={`relative transition-transform cursor-pointer hover:scale-105 active:scale-95 ${
                            chopAnimId === activeItem.instanceId ? 'anim-slice' : ''
                          }`}
                          aria-label={`Chop ${activeDef.name}`}
                        >
                          <div className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.28)]">
                            <IngredientArt
                              id={activeItem.id}
                              size={164}
                              state={activeVisualState}
                            />
                          </div>
                        </button>
                      ) : (
                        <DraggableProp
                          dropZoneSelector="[data-prep-dish='true']"
                          onDropInZone={() => handlePlacePrepItem(activeItem.instanceId)}
                          onTap={() => handlePlacePrepItem(activeItem.instanceId)}
                          onDragMoveInZone={(inside) => setDropGlow(inside)}
                          ariaLabel={`Drag sliced ${activeDef.name} to cream dish`}
                        >
                          <div className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.28)] anim-slice">
                            <IngredientArt
                              id={activeItem.id}
                              size={146}
                              state="chopped"
                            />
                          </div>
                        </DraggableProp>
                      )}
                      {session.helperActive &&
                        (session.helperTarget === activeItem.instanceId ||
                          session.helperTarget === `${activeItem.instanceId}-prep`) && (
                          <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                            <HelperHand label={isCutFinished ? 'Dish!' : 'Chop!'} />
                          </div>
                        )}
                    </div>
                  )}

                  {/* Real painted scrap appears right on the board corner ONLY AFTER cutting! */}
                  {showActiveScrap && (
                    <div className="relative anim-slice">
                      <DraggableProp
                        dropZoneRef={binZoneRef}
                        onDropInZone={() => handleClearScrap(activeItem.instanceId)}
                        onTap={() => handleClearScrap(activeItem.instanceId)}
                        onDragMoveInZone={(inside) => setBinGlow(inside)}
                        ariaLabel={`Drag ${activeDef.scrapName} to compost bin`}
                      >
                        <div className="drop-shadow-[0_8px_5px_rgba(82,30,26,0.24)]">
                          <IngredientArt id={activeItem.id} state="scrap" size={96} />
                        </div>
                      </DraggableProp>
                      {session.helperActive &&
                        session.helperTarget === `${activeItem.instanceId}-scrap` && (
                          <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                            <HelperHand label="Bin!" />
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}

              {session.knifeReady && (
                <div
                  className={`pointer-events-none absolute -top-6 right-4 z-20 drop-shadow-[0_10px_8px_rgba(82,30,26,0.28)] ${
                    knifeSwing ? 'anim-knife-chop' : '-rotate-12'
                  }`}
                >
                  <KnifeArt size={140} />
                </div>
              )}
            </div>

            {/* Right side: Knife to drag onto board, OR scalloped cream prep dish collecting finished slices! */}
            {!session.knifeReady ? (
              <div className="relative flex flex-col items-center">
                <DraggableProp
                  dropZoneRef={dropZoneRef}
                  onDropInZone={handlePlaceKnife}
                  onTap={handlePlaceKnife}
                  onDragMoveInZone={(inside) => setDropGlow(inside)}
                  ariaLabel="Drag knife to cutting board"
                >
                  <div className="drop-shadow-[0_12px_8px_rgba(82,30,26,0.28)]">
                    <KnifeArt size={156} />
                  </div>
                </DraggableProp>
                {session.helperActive && session.helperTarget === 'knife' && (
                  <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                    <HelperHand label="Board!" />
                  </div>
                )}
              </div>
            ) : (
              <div
                data-prep-dish="true"
                className={`relative shrink-0 w-[min(32vh,190px)] h-[min(32vh,190px)] flex items-center justify-center transition-transform ${
                  isCutFinished && dropGlow ? 'scale-110' : ''
                }`}
                aria-label="Cream Prep Dish"
              >
                <PaintedPrepDish
                  size={186}
                  className="drop-shadow-[0_12px_10px_rgba(82,30,26,0.24)]"
                />
                {isCutFinished && !activeItem?.prepPlaced && (
                  <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
                )}
                <div className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center -mt-3">
                  {preppedItems.map((p) => (
                    <div key={p.instanceId} className="anim-slice -m-4 drop-shadow">
                      <IngredientArt id={p.id} state="chopped" size={68} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }

      // ======================================================================
      // STEP 5: TURN ON STOVE
      // ======================================================================
      case 'stove':
        return (
          <div
            className="w-full h-full flex items-center justify-center px-4"
            onClick={handleStageMistake}
          >
            <div className="relative h-[min(58vh,370px)] max-w-[78vw] aspect-[4/3] flex items-center justify-center">
              <TransparentImg
                src={ASSETS.stoveSkillet}
                alt="Induction stove and skillet"
                clearEnclosedWhite
                className="pointer-events-none w-full h-full object-contain drop-shadow-[0_14px_12px_rgba(82,30,26,0.24)]"
              />
              {session.stoveOn && (
                <PaintedGuideRing className="absolute top-[19%] left-[29%] w-[42%] h-[46%]" />
              )}
              <button
                type="button"
                onClick={handleStoveOn}
                className="absolute bottom-[14%] right-[31%] w-[14%] h-[18%] min-w-[46px] min-h-[46px] rounded-full cursor-pointer transition-transform hover:scale-110 active:scale-95 flex items-center justify-center"
                aria-label={session.stoveOn ? 'Stove is warm' : 'Turn stove knob on'}
              >
                {!session.stoveOn && (
                  <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
                )}
              </button>
              {(!session.stoveOn || session.helperActive) && (
                <div className="absolute bottom-[28%] right-[23%]">
                  <HelperHand label={session.stoveOn ? undefined : 'On!'} />
                </div>
              )}
            </div>
          </div>
        );

      // ======================================================================
      // STEP 6: POUR OIL -> REAL PAINTED OILED SKILLET STATE!
      // ======================================================================
      case 'oil':
        return (
          <div
            className="w-full h-full flex items-center justify-center gap-8 sm:gap-14 px-6"
            onClick={handleStageMistake}
          >
            <div
              ref={dropZoneRef}
              className={`relative h-[min(56vh,360px)] max-w-[55vw] aspect-[4/3] flex items-center justify-center transition-transform ${
                dropGlow ? 'scale-105' : ''
              }`}
              aria-label="Warm Skillet"
            >
              {session.oilAdded ? (
                <PaintedOiledSkillet className="drop-shadow-[0_14px_12px_rgba(82,30,26,0.24)] anim-slice" />
              ) : (
                <TransparentImg
                  src={ASSETS.stoveSkillet}
                  alt="Warm skillet"
                  clearEnclosedWhite
                  className="pointer-events-none w-full h-full object-contain drop-shadow-[0_14px_12px_rgba(82,30,26,0.24)]"
                />
              )}
              {dropGlow && (
                <PaintedGuideRing className="absolute inset-0 w-full h-full" />
              )}
            </div>

            <div className="relative flex flex-col items-center">
              <DraggableProp
                dropZoneRef={dropZoneRef}
                onDropInZone={handlePourOil}
                onTap={handlePourOil}
                onDragMoveInZone={(inside) => setDropGlow(inside)}
                disabled={session.oilAdded}
                ariaLabel="Drag golden oil bottle over the skillet"
              >
                <div className="drop-shadow-[0_12px_8px_rgba(82,30,26,0.28)]">
                  <OilBottleArt size={152} pouring={pouringOil} />
                </div>
              </DraggableProp>
              {session.helperActive && (
                <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                  <HelperHand label="Oil!" />
                </div>
              )}
            </div>
          </div>
        );

      // ======================================================================
      // STEP 7: COOK & DRAG-TO-MIX!
      // Starts with REAL painted oiled skillet; prepped dishes neatly laid out;
      // dragging the wooden spatula back & forth inside the pan mixes it into
      // the cooked state!
      // ======================================================================
      case 'saute': {
        const waitingItems = session.items.filter((i) => !i.addedToPan);
        const showPaintedCookedPan =
          isSunnyEggStirFry && session.stirCount >= session.stirTarget;

        return (
          <div
            className="w-full h-full flex items-center justify-center gap-4 sm:gap-10 px-4 sm:px-10"
            onClick={handleStageMistake}
          >
            {!allAddedToPan && (
              <div className="grid grid-cols-2 gap-2 max-w-[220px]">
                {waitingItems.map((item) => {
                  const def = INGREDIENTS[item.id];
                  const showHelper =
                    session.helperActive && session.helperTarget === item.instanceId;
                  return (
                    <div key={item.instanceId} className="relative">
                      <DraggableProp
                        dropZoneRef={dropZoneRef}
                        onDropInZone={() => handleAddToPan(item.instanceId)}
                        onTap={() => handleAddToPan(item.instanceId)}
                        onDragMoveInZone={(inside) => setDropGlow(inside)}
                        ariaLabel={`Drag ${def.name} dish into skillet`}
                      >
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center drop-shadow-[0_6px_4px_rgba(82,30,26,0.22)]">
                          <PrepBowlArt
                            size={92}
                            className="pointer-events-none absolute inset-0 w-full h-full"
                          />
                          <div className="relative z-10 -mt-2">
                            <IngredientArt
                              id={item.id}
                              state={getVisualStateForPan(item)}
                              size={56}
                            />
                          </div>
                        </div>
                      </DraggableProp>
                      {showHelper && (
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                          <HelperHand label="Add!" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Painted Oiled Skillet -> sizzling ingredients -> Painted Cooked Stir-Fry Skillet */}
            <div
              ref={dropZoneRef}
              className={`relative h-[min(56vh,365px)] max-w-[55vw] aspect-[4/3] flex items-center justify-center transition-transform ${
                dropGlow ? 'scale-105' : ''
              } ${stirWiggle ? 'rotate-2 scale-[1.02]' : ''}`}
              aria-label="Hot Oiled Skillet"
            >
              {showPaintedCookedPan ? (
                <PaintedCookedSkillet className="drop-shadow-[0_14px_12px_rgba(82,30,26,0.26)] anim-slice" />
              ) : (
                <>
                  <PaintedOiledSkillet className="drop-shadow-[0_14px_12px_rgba(82,30,26,0.26)]" />
                  <div className="pointer-events-none absolute top-[20%] left-[29%] w-[38%] h-[42%] rounded-full flex flex-wrap items-center justify-center content-center overflow-hidden">
                    {session.items
                      .filter((i) => i.addedToPan)
                      .map((item) => (
                        <div
                          key={item.instanceId}
                          className={stirWiggle ? 'anim-slice -m-3' : '-m-3'}
                        >
                          <IngredientArt
                            id={item.id}
                            state={getVisualStateForPan(item)}
                            size={58}
                          />
                        </div>
                      ))}
                  </div>
                </>
              )}
              {dropGlow && allAddedToPan && (
                <PaintedGuideRing className="absolute top-[10%] left-[22%] w-[52%] h-[62%]" />
              )}
              {session.items.some((i) => i.addedToPan) && (
                <div className="pointer-events-none absolute top-[5%] left-[36%] flex gap-6">
                  <span className="w-7 h-7 rounded-full bg-white/85 anim-steam" />
                  <span
                    className="w-6 h-6 rounded-full bg-white/80 anim-steam"
                    style={{ animationDelay: '0.55s' }}
                  />
                </div>
              )}
            </div>

            {/* DRAG the wooden spatula across the skillet to actually MIX! */}
            <div className="relative flex flex-col items-center gap-2">
              <DraggableProp
                dropZoneRef={dropZoneRef}
                onDropInZone={triggerStirPulse}
                onDragMoveInZone={handleSpatulaDragMove}
                ariaLabel="Drag wooden spatula inside skillet to mix"
                className={stirWiggle ? 'rotate-12' : ''}
              >
                <div className="drop-shadow-[0_12px_8px_rgba(82,30,26,0.28)]">
                  <SpatulaArt size={146} />
                </div>
              </DraggableProp>
              <div className="flex items-center gap-2" aria-label="Mix progress">
                {Array.from({ length: session.stirTarget }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-4 h-4 rounded-full border-[2.5px] border-[#521E1A] transition-colors ${
                      i < session.stirCount ? 'bg-[#FFE066]' : 'bg-[#FFFDF6]/80'
                    }`}
                  />
                ))}
              </div>
              {session.helperActive && session.helperTarget === 'spatula' && (
                <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                  <HelperHand label="Mix!" />
                </div>
              )}
            </div>
          </div>
        );
      }

      // ======================================================================
      // STEP 8: FINAL PLATING — REAL PAINTED FINISHED DISH!
      // ======================================================================
      case 'plate': {
        const unplated = session.items.filter((i) => !i.plated);
        const platedCount = session.items.filter((i) => i.plated).length;
        const dishReveal = session.items.length > 0 ? platedCount / session.items.length : 0;

        return (
          <div
            className="w-full h-full flex items-center justify-around gap-5 px-6 sm:px-14"
            onClick={handleStageMistake}
          >
            {!allPlated && (
              <div className="flex flex-wrap items-center justify-center gap-3 max-w-[320px]">
                {unplated.map((item) => {
                  const def = INGREDIENTS[item.id];
                  const showHelper =
                    session.helperActive && session.helperTarget === item.instanceId;
                  return (
                    <div key={item.instanceId} className="relative flex flex-col items-center">
                      <DraggableProp
                        dropZoneRef={dropZoneRef}
                        onDropInZone={() => handlePlateItem(item.instanceId)}
                        onTap={() => handlePlateItem(item.instanceId)}
                        onDragMoveInZone={(inside) => setDropGlow(inside)}
                        ariaLabel={`Drag cooked ${def.name} to plate`}
                      >
                        <div className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.26)]">
                          <IngredientArt
                            id={item.id}
                            state={item.id === 'egg' ? 'cooked' : 'chopped'}
                            size={92}
                          />
                        </div>
                      </DraggableProp>
                      {showHelper && (
                        <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                          <HelperHand label="Plate!" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div
              ref={dropZoneRef}
              className={`relative flex items-center justify-center w-[min(56vh,340px)] h-[min(56vh,340px)] min-w-[176px] min-h-[176px] transition-transform ${
                dropGlow ? 'scale-105' : ''
              }`}
              aria-label="Serving Plate"
            >
              {dropGlow && (
                <PaintedGuideRing className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]" />
              )}
              {hasPaintedFinalDish ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* Empty scalloped base underneath until food is plated */}
                  <TransparentImg
                    src={ASSETS.servingPlate}
                    alt=""
                    className={`pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_10px_rgba(82,30,26,0.26)] transition-opacity duration-300 ${
                      allPlated ? 'opacity-0' : 'opacity-100'
                    }`}
                  />
                  {platedCount > 0 && (
                    <div
                      className="transition-all duration-300 drop-shadow-[0_14px_10px_rgba(82,30,26,0.26)]"
                      style={{
                        opacity: Math.max(0.45, dishReveal),
                        transform: `scale(${0.76 + dishReveal * 0.24})`,
                      }}
                    >
                      <PaintedFinishedDish recipe={session.recipe} size={290} />
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <TransparentImg
                    src={ASSETS.servingPlate}
                    alt=""
                    className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_10px_rgba(82,30,26,0.26)]"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-center max-w-[66%]">
                    {session.items
                      .filter((i) => i.plated)
                      .map((item) => (
                        <div key={item.instanceId} className="anim-slice -m-2 drop-shadow">
                          <IngredientArt
                            id={item.id}
                            state={item.id === 'egg' ? 'cooked' : 'chopped'}
                            size={86}
                          />
                        </div>
                      ))}
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <PaintedButton
                variant={allPlated ? 'butter' : 'pink'}
                onClick={handleGarnish}
                className={`w-36 sm:w-44 h-16 sm:h-[72px] text-lg sm:text-xl ${
                  allPlated ? '' : 'opacity-65'
                }`}
                aria-label="Serve dish to Chef Capybara"
              >
                <Sparkles className="w-6 h-6 text-[#521E1A]" />
                <span>Serve!</span>
              </PaintedButton>
              {session.helperActive && session.helperTarget === 'serve' && (
                <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                  <HelperHand label="Serve!" />
                </div>
              )}
            </div>
          </div>
        );
      }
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

      {/* Hand-drawn painted HUD header (zero CSS box-shadow pill buttons!) */}
      <header className="pointer-events-none relative z-30 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 pt-2 pb-1">
        <PaintedButton
          variant="pink"
          onClick={() => {
            audio.playPop();
            onOpenBook();
          }}
          className="pointer-events-auto w-24 sm:w-28 h-10 sm:h-11 text-sm shrink-0"
          aria-label="Open recipe book"
        >
          <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          <span className="hidden sm:inline">Book</span>
        </PaintedButton>

        {/* Hand-painted scalloped ribbon wrapping hand-painted step icons */}
        <PaintedBanner className="pointer-events-auto px-7 sm:px-9 py-2 sm:py-2.5">
          <nav aria-label="Cooking steps" className="flex items-center gap-1.5 sm:gap-2">
            {session.steps.map((stepId, idx) => {
              const done = idx < session.stepIndex;
              const active = idx === session.stepIndex;
              return (
                <div
                  key={stepId}
                  title={STEP_META[stepId].label}
                  className={`relative flex items-center justify-center rounded-full transition-transform ${
                    active
                      ? 'w-9 h-9 sm:w-10 sm:h-10 scale-110'
                      : done
                      ? 'w-7 h-7 sm:w-8 sm:h-8'
                      : 'w-7 h-7 sm:w-8 sm:h-8 opacity-40 grayscale-[0.25]'
                  }`}
                >
                  {active && (
                    <PaintedGuideRing className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)]" />
                  )}
                  <StepIcon step={stepId} size={active ? 28 : 22} />
                  {done && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FFE066] border-[1.5px] border-[#521E1A] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[4] text-[#521E1A]" />
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
        </PaintedBanner>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <PaintedButton
            variant="butter"
            onClick={handleHint}
            className="w-20 sm:w-28 h-10 sm:h-11 text-sm"
            aria-label="Show gentle helper hint"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
            <span className="hidden md:inline">Hint</span>
          </PaintedButton>
          <PaintedCircleButton
            onClick={onToggleMute}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label={progress.muted ? 'Turn sound on' : 'Mute sound'}
          >
            {progress.muted ? (
              <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </PaintedCircleButton>
          <FullscreenButton />
        </div>
      </header>

      {/* Main full-bleed horizontal cooking stage */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col">
        <div className="shrink-0 flex justify-center pt-1 pb-0.5 px-4 [@media(max-height:460px)]:hidden">
          <h1
            className="font-[var(--font-display)] text-lg sm:text-2xl font-bold text-[#FFF6DC] leading-none whitespace-nowrap"
            style={{
              WebkitTextStroke: '4.5px #521E1A',
              paintOrder: 'stroke fill',
              filter: 'drop-shadow(0 3px 0 rgba(82,30,26,0.28))',
            }}
          >
            {currentStepMeta.label} · {session.recipe.name}
          </h1>
        </div>

        <div className="flex-1 min-h-0 relative">{renderScene()}</div>
      </main>

      {/* Hand-painted watercolor cream companion note footer */}
      <footer className="relative z-30 shrink-0 px-3 sm:px-6 pb-1.5 flex items-center justify-center pointer-events-none">
        <PaintedNoteFrame
          onClick={handleRepeatWord}
          ariaLabel={`Hear Chef Capybara say ${session.lastWordSpoken}`}
          className="pointer-events-auto min-w-[300px] sm:min-w-[440px] max-w-[660px]"
          innerClassName="gap-2.5 sm:gap-3 px-6 sm:px-8 py-2.5 sm:py-3"
        >
          <span className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FFE9C7] border-[2.5px] border-[#521E1A] overflow-hidden flex items-center justify-center">
            <TransparentImg
              src={ASSETS.chefCapybaraHappy}
              alt="Chef Capybara"
              className="w-full h-full object-cover scale-125 translate-y-1"
            />
          </span>
          <div className="min-w-0 flex-1">
            <span className="font-[var(--font-display)] text-sm sm:text-base font-bold text-[#C95E36] leading-none">
              {session.lastWordSpoken}
            </span>
            <p className="text-xs sm:text-sm font-extrabold text-[#521E1A] leading-snug">
              {session.helperActive ? session.helperMessage : session.lastPhraseSpoken}
            </p>
          </div>
          <span className="shrink-0 ml-2 w-8 h-8 rounded-full bg-[#FFE066] border-2 border-[#521E1A] flex items-center justify-center">
            <Volume2 className="w-4 h-4 text-[#521E1A]" />
          </span>
        </PaintedNoteFrame>
      </footer>
    </div>
  );
};
