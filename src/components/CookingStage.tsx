import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ASSETS, PROPS_ASSETS, UI_ASSETS } from '../game/assets';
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
import type {
  CookingSessionState,
  CookingStepId,
  FinishedPlateSnapshot,
  IngredientId,
  PlatePlacedItem,
  SavedProgress,
} from '../game/types';
import { DraggableProp } from './DraggableProp';
import { HelperHand } from './HelperHand';
import { IngredientArt } from './IngredientArt';
import {
  CompostBinArt,
  HarvestBasketArt,
  PrepBowlArt,
} from './KitchenProps';
import {
  PaintedBadge,
  PaintedCircleButton,
  PaintedIcon,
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
  onComplete: (finalState: CookingSessionState, snapshot?: FinishedPlateSnapshot) => void;
  onGoHome: () => void;
  onOpenBook: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleVoice: () => void;
}

// Image-space coordinates locked to the 16:9 garden_farm_bg artwork (plowed dirt rows)
const GARDEN_SLOTS = [
  { left: '22%', top: '36%' },
  { left: '38%', top: '52%' },
  { left: '51%', top: '36%' },
  { left: '26%', top: '71%' },
  { left: '47%', top: '71%' },
];

// Branch/tree fruits hang cleanly off the leafy potted shrub beside the coop — NEVER in dirt rows!
const SHRUB_FRUIT_IDS: ReadonlySet<IngredientId> = new Set<IngredientId>([
  'starfruit',
  'apple',
  'peach',
  'lemon',
  'mango',
  'banana',
  'blueberry',
]);

const SHRUB_CANOPY_SLOTS = [
  { left: '44%', top: '28%' },
  { left: '62%', top: '42%' },
  { left: '32%', top: '48%' },
  { left: '55%', top: '22%' },
];

const SCENE_LOCK_STYLE: React.CSSProperties = {
  width: 'max(100vw, calc(100dvh * 16 / 9))',
  height: 'max(100dvh, calc(100vw * 9 / 16))',
};

const PRELOAD_URLS = [
  ASSETS.gardenFarmBg,
  ASSETS.sinkDryKnoblessBg,
  ASSETS.kitchenCounterBg,
  ASSETS.woodenBoard,
  ASSETS.servingPlate,
  ASSETS.bentoBox,
  ASSETS.diningCapyBg,
  PROPS_ASSETS.burnerBase,
  PROPS_ASSETS.skilletEmpty,
  PROPS_ASSETS.bowlSage,
  PROPS_ASSETS.scrapBin,
  PROPS_ASSETS.oilCruet,
  PROPS_ASSETS.fruitShrub,
];

interface StageGroup {
  id: 'gather' | 'prep' | 'cook' | 'plate';
  iconStep: CookingStepId;
  label: string;
  members: CookingStepId[];
}

const STAGE_GROUPS: StageGroup[] = [
  { id: 'gather', iconStep: 'wash', label: 'Gather & Wash', members: ['pick', 'wash'] },
  { id: 'prep', iconStep: 'chop', label: 'Prep', members: ['crack', 'trash', 'chop'] },
  { id: 'cook', iconStep: 'saute', label: 'Cook', members: ['stove', 'oil', 'saute'] },
  { id: 'plate', iconStep: 'plate', label: 'Plate & Serve', members: ['plate'] },
];

export const CookingStage: React.FC<CookingStageProps> = ({
  session,
  progress,
  onUpdateSession,
  onComplete,
  onGoHome,
  onOpenBook,
  onToggleMute,
  onToggleMusic,
  onToggleVoice,
}) => {
  const [crackAnimId, setCrackAnimId] = useState<string | null>(null);
  const [binHappy, setBinHappy] = useState(false);
  const [dropGlow, setDropGlow] = useState(false);
  const [binGlow, setBinGlow] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scoopedPlateItems, setScoopedPlateItems] = useState<PlatePlacedItem[] | undefined>(
    undefined
  );

  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const binZoneRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const advanceTimerRef = useRef<number | null>(null);

  // Preload all scene backgrounds & key props once on mount to prevent any flash
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
    return () => {
      audio.stopAllLoops();
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  // Reset handed-over plate items whenever a brand new recipe starts
  useEffect(() => {
    setScoopedPlateItems(undefined);
  }, [session.recipe.id]);

  // Opt-in debounced narration strictly ONCE per stage entry (OFF by default!)
  useEffect(() => {
    audio.speakStageIntro(`${session.recipe.id}:${session.step}`, STEP_META[session.step].verb);
  }, [session.recipe.id, session.step]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = sessionRef.current;
      if (current.completed) return;
      const next = tickIdleTimer(current, 1);
      if (next !== current) {
        onUpdateSession(next);
        if (!current.helperActive && next.helperActive) {
          audio.capyChirp('gentle');
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [onUpdateSession]);

  const scheduleStepAdvance = (
    updated: CookingSessionState,
    delayMs = 700,
    snapshot?: FinishedPlateSnapshot
  ) => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    audio.playStepClear();
    advanceTimerRef.current = window.setTimeout(() => {
      const next = advanceStep(updated);
      onUpdateSession(next);
      if (next.completed) {
        audio.stopAllLoops();
        audio.playFanfare();
        onComplete(next, snapshot);
      }
    }, delayMs);
  };

  const handleStageMistake = (e: React.MouseEvent<HTMLDivElement>) => {
    if (settingsOpen) setSettingsOpen(false);
    if (e.target !== e.currentTarget) return;
    audio.capyChirp('gentle');
    const next = recordMistake(session);
    onUpdateSession(next);
  };

  const handleHint = () => {
    audio.unlock();
    audio.capyChirp('curious');
    const next = triggerManualHelper(session);
    onUpdateSession(next);
  };

  const handleNudgeHen = () => {
    audio.unlock();
    const res = nudgeHen(session);
    if (!res.changed) return;
    audio.playPop();
    onUpdateSession(res.state);
  };

  const handlePick = (instanceId: string) => {
    audio.unlock();
    const res = pickIngredient(session, instanceId);
    if (!res.changed) {
      if (res.state !== session) {
        onUpdateSession(res.state);
        audio.capyChirp('gentle');
      }
      return;
    }
    audio.playSlotSnap();
    setDropGlow(false);
    onUpdateSession(res.state);
    if (res.stepCleared) scheduleStepAdvance(res.state, 840);
  };

  const handleCrackEgg = (instanceId: string) => {
    audio.unlock();
    const res = crackEgg(session, instanceId);
    if (!res.changed) return;
    setCrackAnimId(instanceId);
    window.setTimeout(() => setCrackAnimId(null), 380);
    if (res.crackedNow) audio.playEggCrack();
    else audio.playChop();
    setDropGlow(false);
    onUpdateSession(res.state);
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
    if (res.stepCleared) scheduleStepAdvance(res.state, 760);
  };

  const activeGroupIndex = useMemo(() => {
    const idx = STAGE_GROUPS.findIndex((g) => g.members.includes(session.step));
    return idx >= 0 ? idx : 0;
  }, [session.step]);

  const activeBgKey =
    session.step === 'pick' ? 'garden' : session.step === 'wash' ? 'sink' : 'counter';

  const handleLeaveToHome = () => {
    audio.stopAllLoops();
    audio.playPop();
    setSettingsOpen(false);
    onGoHome();
  };

  const handleLeaveToBook = () => {
    audio.stopAllLoops();
    audio.playPageFlip();
    setSettingsOpen(false);
    onOpenBook();
  };

  const renderScene = () => {
    switch (session.step) {
      case 'pick': {
        const allGarden = session.items.filter(
          (i) =>
            INGREDIENTS[i.id].source === 'garden_root' ||
            INGREDIENTS[i.id].source === 'garden_plant'
        );
        const dirtVeggies = allGarden.filter((i) => !SHRUB_FRUIT_IDS.has(i.id));
        const shrubFruits = allGarden.filter((i) => SHRUB_FRUIT_IDS.has(i.id));
        const farmEggs = session.items.filter(
          (i) => INGREDIENTS[i.id].source === 'farm_egg'
        );
        const pickedIds = session.items
          .filter((i) => INGREDIENTS[i.id].source !== 'pantry' && i.picked)
          .map((i) => i.id);

        return (
          <div className="relative w-full h-full" onClick={handleStageMistake}>
            {/* Harvest basket sits neatly inside foreground BELOW drag layer (z-10) */}
            <div
              ref={dropZoneRef}
              className={`pointer-events-none fixed right-[2.5%] bottom-[2.5%] z-10 w-[min(24vh,172px)] h-[min(24vh,172px)] flex items-center justify-center transition-transform ${
                dropGlow ? 'scale-108' : ''
              }`}
              aria-label="Woven Harvest Basket"
            >
              <HarvestBasketArt
                size={168}
                pickedIds={pickedIds}
                className="w-full h-full drop-shadow-[0_10px_8px_rgba(82,30,26,0.24)]"
              />
            </div>

            {/* Image-locked 16:9 garden coordinate layer */}
            <div
              className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
              style={SCENE_LOCK_STYLE}
            >
              {/* Ground veggies stay cleanly inside plowed dirt rows */}
              {dirtVeggies.map((item, idx) => {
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
                          <div className="relative drop-shadow-[0_8px_5px_rgba(62,32,20,0.28)] w-[clamp(64px,15.5vh,104px)] h-[clamp(64px,15.5vh,104px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
                            <IngredientArt
                              id={item.id}
                              size={102}
                              state={def.needsWash ? 'dirty' : 'raw'}
                            />
                          </div>
                        </DraggableProp>
                        <span
                          className="pointer-events-none -mt-4 w-20 h-5 rounded-full"
                          style={{
                            background:
                              'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.44) 0%, rgba(56,28,16,0) 100%)',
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
                        className="w-14 h-5 rounded-full"
                        style={{
                          background:
                            'radial-gradient(ellipse closest-side at 50% 50%, rgba(62,32,18,0.34) 0%, rgba(62,32,18,0) 100%)',
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}

              {/* Leafy potted fruit shrub beside the coop & veggie bed for starfruit & orchard fruits */}
              {shrubFruits.length > 0 && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[clamp(148px,32vh,252px)] aspect-square"
                  style={{ left: '61%', top: '53%' }}
                  aria-label="Leafy fruit shrub"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[3%] left-[18%] right-[18%] h-[12%] rounded-full"
                    style={{
                      background:
                        'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.42) 0%, rgba(56,28,16,0) 100%)',
                    }}
                  />
                  <img
                    src={PROPS_ASSETS.fruitShrub}
                    alt="Potted leafy fruit shrub"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_10px_8px_rgba(62,32,20,0.22)]"
                  />
                  {shrubFruits.map((item, idx) => {
                    const def = INGREDIENTS[item.id];
                    const pos = SHRUB_CANOPY_SLOTS[idx % SHRUB_CANOPY_SLOTS.length];
                    const showHelper =
                      session.helperActive && session.helperTarget === item.instanceId;
                    if (item.picked) return null;
                    return (
                      <div
                        key={item.instanceId}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                        style={{ left: pos.left, top: pos.top }}
                      >
                        <DraggableProp
                          dropZoneRef={dropZoneRef}
                          onDropInZone={() => handlePick(item.instanceId)}
                          onTap={() => handlePick(item.instanceId)}
                          onDragMoveInZone={(inside) => setDropGlow(inside)}
                          ariaLabel={`Pick ${def.name} from the leafy shrub`}
                          className="rotate-6"
                        >
                          <div className="relative drop-shadow-[0_6px_4px_rgba(62,32,20,0.3)] w-[clamp(56px,12.5vh,84px)] h-[clamp(56px,12.5vh,84px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
                            <IngredientArt
                              id={item.id}
                              size={82}
                              state={def.needsWash ? 'dirty' : 'raw'}
                            />
                          </div>
                        </DraggableProp>
                        {showHelper && (
                          <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                            <HelperHand label="Pick!" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Sitting hen nest box on the right */}
              {farmEggs.length > 0 && (
                <>
                  {!session.henMoved ? (
                    <button
                      type="button"
                      onClick={handleNudgeHen}
                      className={`pointer-events-auto absolute left-[78%] top-[27%] w-[20%] h-[28%] rounded-full cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
                        session.helperActive && session.helperTarget === 'hen'
                          ? 'anim-target-pulse'
                          : ''
                      }`}
                      aria-label="Tap cozy hen to check for fresh eggs"
                    >
                      <span className="sr-only">Tap the hen to find the egg</span>
                      <PaintedIcon
                        name="sparkles"
                        size={30}
                        className="absolute -top-1 right-2 drop-shadow anim-hen-bob"
                      />
                      {session.helperActive && session.helperTarget === 'hen' && (
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                          <HelperHand label="Hen!" />
                        </div>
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
                              <div className="drop-shadow-[0_8px_5px_rgba(82,30,26,0.32)] anim-slice w-[clamp(52px,14vh,78px)] h-[clamp(52px,14vh,78px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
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

      case 'wash':
        return (
          <WashStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 840)}
            onStageMistake={handleStageMistake}
          />
        );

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
                    className={`relative drop-shadow-[0_10px_6px_rgba(82,30,26,0.26)] ${
                      crackAnimId === targetEgg.instanceId ? 'anim-egg-wiggle' : ''
                    }`}
                  >
                    <IngredientArt id="egg" state="raw" size={98} />
                  </div>
                </DraggableProp>
                {targetEgg.crackProgress >= 1 && (
                  <div className="pointer-events-none absolute -top-2 -right-2">
                    <PaintedIcon name="sparkles" size={30} className="drop-shadow" />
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
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[6%] left-[12%] right-[12%] h-[16%] rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
                }}
              />
              {targetEgg && targetEgg.cracked ? (
                <div className="drop-shadow-[0_10px_8px_rgba(82,30,26,0.22)] anim-slice">
                  <IngredientArt id="egg" state="cracked" size={202} />
                </div>
              ) : (
                <PrepBowlArt
                  size={214}
                  className="pointer-events-none drop-shadow-[0_12px_8px_rgba(82,30,26,0.22)]"
                />
              )}
            </div>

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
                  className={`relative p-1 transition-transform ${
                    binGlow ? 'scale-110' : 'anim-target-pulse'
                  }`}
                  aria-label="Compost Scrap Bin"
                >
                  <CompostBinArt
                    size={156}
                    happy={binHappy || binGlow}
                    lidOpen={binGlow}
                    lidSnap={binHappy}
                  />
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'chop':
        return (
          <ChopStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 800)}
            onStageMistake={handleStageMistake}
          />
        );

      case 'stove':
      case 'oil':
        return (
          <StoveStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 760)}
            onStageMistake={handleStageMistake}
          />
        );

      case 'saute':
        return session.recipe.cookingStyle === 'blend' ? (
          <MixStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState) => scheduleStepAdvance(finalState, 780)}
            onStageMistake={handleStageMistake}
          />
        ) : (
          <StoveStation
            session={session}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState, scoopedLayout) => {
              if (scoopedLayout && scoopedLayout.length > 0) {
                setScoopedPlateItems(scoopedLayout);
              }
              scheduleStepAdvance(finalState, 700);
            }}
            onStageMistake={handleStageMistake}
          />
        );

      case 'plate':
        return (
          <PlateServeStation
            session={session}
            initialPlacedItems={scoopedPlateItems}
            onUpdateSession={onUpdateSession}
            onStepCleared={(finalState, snapshot) =>
              scheduleStepAdvance(finalState, 460, snapshot)
            }
            onStageMistake={handleStageMistake}
          />
        );
    }
  };

  return (
    <div className="relative w-full h-dvh flex flex-col overflow-hidden bg-[#F3DFC4]">
      {/* Pre-mounted cross-fading backgrounds — ZERO white strip flash or blank tile decode! */}
      <img
        src={ASSETS.gardenFarmBg}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
          activeBgKey === 'garden' ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <img
        src={ASSETS.sinkDryKnoblessBg}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
          activeBgKey === 'sink' ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <img
        src={ASSETS.kitchenCounterBg}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
          activeBgKey === 'counter' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Minimal Cookingo-style top bar: Home + 4 chunky stage icons | Mute + Settings + Hint */}
      <header className="pointer-events-none relative z-30 shrink-0 flex items-center justify-between gap-2 safe-stage-pad">
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <PaintedCircleButton
            onClick={handleLeaveToHome}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label="Home"
          >
            <PaintedIcon name="home" size={21} />
          </PaintedCircleButton>

          {/* Compact 4-stage chunky icon track (replaces 8 cramped tiny circles) */}
          <nav
            aria-label="Cooking progress"
            className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#FFF7EA]/88 border-[2.5px] border-[#521E1A] shadow-[0_3px_0_#521E1A]"
          >
            {STAGE_GROUPS.map((group, idx) => {
              const done = idx < activeGroupIndex;
              const active = idx === activeGroupIndex;
              return (
                <div
                  key={group.id}
                  title={group.label}
                  className={`relative flex items-center justify-center rounded-full transition-transform ${
                    active
                      ? 'w-9 h-9 scale-105 bg-[#FFE376] border-2 border-[#521E1A]'
                      : done
                      ? 'w-8 h-8 bg-[#CFE3B6] border-2 border-[#521E1A]/80'
                      : 'w-8 h-8 opacity-45'
                  }`}
                >
                  <StepIcon step={group.iconStep} size={active ? 22 : 17} />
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
        </div>

        <div className="pointer-events-auto relative flex items-center gap-1.5 shrink-0">
          <PaintedCircleButton
            onClick={onToggleMute}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label={progress.muted ? 'Turn sound on' : 'Mute sound'}
          >
            <PaintedIcon name={progress.muted ? 'soundOff' : 'soundOn'} size={21} />
          </PaintedCircleButton>

          <PaintedCircleButton
            onClick={() => {
              audio.unlock();
              audio.playPop();
              setSettingsOpen((o) => !o);
            }}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label="Open kitchen settings"
            aria-expanded={settingsOpen}
          >
            <img
              src={UI_ASSETS.iconMusic}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-5 h-5 object-contain pointer-events-none"
            />
          </PaintedCircleButton>

          <PaintedCircleButton
            onClick={handleHint}
            className="w-10 h-10 sm:w-11 sm:h-11"
            aria-label="Show gentle helper hint"
          >
            <PaintedIcon name="hint" size={21} />
          </PaintedCircleButton>

          {/* Compact cozy settings popover — Read Aloud strictly opt-in (OFF by default) */}
          {settingsOpen && (
            <div className="cozy-card absolute right-0 top-12 z-50 w-56 p-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleMusic}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFF7EA] border-2 border-[#521E1A]/25 font-[var(--font-display)] text-sm font-bold text-[#521E1A] hover:bg-[#FFEEC0]"
              >
                <span>Music</span>
                <span>{progress.musicOn ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleVoice}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFF7EA] border-2 border-[#521E1A]/25 font-[var(--font-display)] text-sm font-bold text-[#521E1A] hover:bg-[#FFEEC0]"
              >
                <span>Read Aloud</span>
                <span>{progress.voiceOn ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={handleLeaveToBook}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFDCE5] border-2 border-[#521E1A]/25 font-[var(--font-display)] text-sm font-bold text-[#521E1A] hover:bg-[#F9C0D0]"
              >
                <span>Recipe Book</span>
                <PaintedIcon name="book" size={16} />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main full-bleed 16:9 horizontal cooking stage — NO bottom narration box! */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 relative">{renderScene()}</div>
      </main>
    </div>
  );
};
