import React, { useEffect, useRef, useState } from 'react';
import { ASSETS, PROPS_ASSETS, UI_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import {
  addIngredientToPan,
  advanceCookProgress,
  advanceOilPour,
  flipPanItem,
  placePanOnBurner,
  scoopItemFromPan,
  seasonPan,
  stirPan,
  toggleStoveHeat,
} from '../../game/cookingEngine';
import { INGREDIENTS } from '../../game/ingredients';
import { buildCuratedPlateItems, getDisplayStateForPlate } from '../../game/plateLayout';
import type {
  CookingSessionState,
  PlatePlacedItem,
  StepItemState,
} from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import { OilBottleArt, SpatulaArt } from '../KitchenProps';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

const BOWL_CYCLE = [
  PROPS_ASSETS.bowlSage,
  PROPS_ASSETS.bowlBlush,
  PROPS_ASSETS.bowlButter,
  PROPS_ASSETS.bowlSky,
] as const;

type StovePhase =
  | 'PLACE_PAN'
  | 'TURN_ON'
  | 'POUR_OIL'
  | 'ADD_FOOD'
  | 'COOK'
  | 'STIR_FLIP'
  | 'SEASON'
  | 'SCOOP_OUT';

/** Interpolate circular ring stroke color smoothly from sky blue -> warm gold -> coral. */
function getDonenessRingColor(progress: number): string {
  const p = Math.max(0, Math.min(1, progress));
  if (p < 0.55) return '#6CB8DF';
  if (p < 0.92) return '#F2B83C';
  return '#EE7D5C';
}

const DonenessRing: React.FC<{ progress: number; popReady: boolean }> = ({
  progress,
  popReady,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = 24;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped);
  const strokeColor = getDonenessRingColor(clamped);

  return (
    <div
      className={`relative flex items-center justify-center w-[62px] h-[62px] rounded-full bg-[#FFF7EA]/92 border-[2.5px] border-[#521E1A] shadow-[0_3px_0_rgba(82,30,26,0.22)] ${
        popReady ? 'anim-doneness-pop' : ''
      }`}
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Pan cooking progress"
    >
      <svg viewBox="0 0 60 60" className="w-[56px] h-[56px] -rotate-90">
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="#EAD8BE"
          strokeWidth="7"
        />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 220ms ease-out, stroke 260ms ease' }}
        />
      </svg>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-[var(--font-display)] text-[11px] font-bold text-[#521E1A] tabular-nums">
        {clamped >= 1 ? (
          <img
            src={UI_ASSETS.iconHeart}
            alt="Ready!"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-5 h-5 object-contain"
          />
        ) : (
          `${Math.round(clamped * 100)}%`
        )}
      </span>
    </div>
  );
};

interface StoveStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState, scoopedLayout?: PlatePlacedItem[]) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Fix Pass B tactile Stove, Oil & Cook station:
 * - Clean circular blue -> warm gold/coral doneness progress ring right next to
 *   the pan (forward-only 0% -> 100%, zero burn/fail state!).
 * - Progressive cooked sear tint, darker edge shading, subtle oil-glaze sheen,
 *   and tiny sizzling oil bubbles popping around the base of EVERY ingredient.
 * - Delicate translucent wispy rising steam curls (NO dense gray puff clouds!).
 * - Small crisp ready heart floats cleanly ABOVE the skillet rim, never covering food.
 */
export const StoveStation: React.FC<StoveStationProps> = ({
  session,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [burnerGlow, setBurnerGlow] = useState(false);
  const [panGlow, setPanGlow] = useState(false);
  const [pouringNow, setPouringNow] = useState(false);
  const [panWiggle, setPanWiggle] = useState(false);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [showIdleHint, setShowIdleHint] = useState(false);
  const [readyPlateGlow, setReadyPlateGlow] = useState(false);
  const [carriedItem, setCarriedItem] = useState<StepItemState | null>(null);
  const [donenessPop, setDonenessPop] = useState(false);

  const burnerZoneRef = useRef<HTMLDivElement | null>(null);
  const panZoneRef = useRef<HTMLDivElement | null>(null);
  const readyPlateRef = useRef<HTMLDivElement | null>(null);
  const carriedFoodRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const oilAccumRef = useRef(0);
  const shakeAccumRef = useRef(0);
  const flipCooldownRef = useRef(0);
  const stirAccumRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);

  const resetIdleTimer = () => {
    setShowIdleHint(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => setShowIdleHint(true), 2800);
  };

  const waitingItems = session.items.filter((i) => !i.addedToPan);
  const inPanItems = session.items.filter((i) => i.addedToPan && !i.scooped);
  const scoopedItems = session.items.filter((i) => i.scooped);
  const hasFoodInPan = inPanItems.length > 0;
  const allAddedToPan = waitingItems.length === 0;
  const allCooked = session.items.length > 0 && session.items.every((i) => i.cooked);
  const anyFlipped = session.items.some((i) => i.flipped);
  const anySeasoned = session.items.some((i) => i.seasoned) || Boolean(session.panSeasoned);
  const panIsPlaced = Boolean(session.panPlaced) || session.step !== 'stove';
  const oilProgress = session.oilAdded ? 1 : (session.oilProgress ?? 0);

  const avgCookProgress =
    inPanItems.length > 0
      ? inPanItems.reduce((acc, i) => acc + (i.cooked ? 1 : (i.cookProgress ?? 0)), 0) /
        inPanItems.length
      : scoopedItems.length > 0
      ? 1
      : 0;

  const plateStyle = session.recipe.plateStyle;
  const isBento = plateStyle === 'bento';
  const curatedPlateLayout = buildCuratedPlateItems(session.items, plateStyle);
  const curatedById = new Map(curatedPlateLayout.map((p) => [p.instanceId, p]));

  const stovePhase: StovePhase = !panIsPlaced
    ? 'PLACE_PAN'
    : !session.stoveOn
    ? 'TURN_ON'
    : !session.oilAdded
    ? 'POUR_OIL'
    : !allAddedToPan
    ? 'ADD_FOOD'
    : allCooked
    ? 'SCOOP_OUT'
    : !anyFlipped && session.stirCount < Math.max(1, session.stirTarget)
    ? 'STIR_FLIP'
    : !anySeasoned
    ? 'SEASON'
    : 'COOK';

  const remainingRatio =
    session.items.length > 0 ? Math.max(0, inPanItems.length / session.items.length) : 0;
  const oilFadeFactor =
    allAddedToPan && scoopedItems.length > 0 ? remainingRatio * 0.65 : 1;
  const effectiveOilOpacity =
    oilProgress > 0.03 ? Math.min(0.86, (0.3 + oilProgress * 0.56) * oilFadeFactor) : 0;

  useEffect(() => {
    resetIdleTimer();
    return () => {
      audio.stopSizzleLoop();
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (session.stoveOn && (hasFoodInPan || (session.oilAdded && scoopedItems.length === 0))) {
      audio.startSizzleLoop(hasFoodInPan ? 0.95 : 0.42);
    } else {
      audio.stopSizzleLoop();
    }
  }, [session.stoveOn, hasFoodInPan, session.oilAdded, scoopedItems.length]);

  // Progressive browning, sizzling oil bubbles, and delicate wispy steam curls
  useEffect(() => {
    if (session.step !== 'saute' || !session.stoveOn || !hasFoodInPan) return;
    const id = window.setInterval(() => {
      const cur = sessionRef.current;
      const box = panZoneRef.current?.getBoundingClientRect();
      if (box) {
        if (Math.random() > 0.45) {
          particlesRef.current?.burst(
            'steam',
            box.left + box.width * (0.28 + Math.random() * 0.28),
            box.top + box.height * 0.3,
            1
          );
        }
        particlesRef.current?.burst(
          'oilBubble',
          box.left + box.width * (0.22 + Math.random() * 0.36),
          box.top + box.height * (0.36 + Math.random() * 0.26),
          1
        );
      }
      const res = advanceCookProgress(cur, 0.09);
      if (res.state !== cur) {
        sessionRef.current = res.state;
        onUpdateSession(res.state);
        if (res.newlyReady) {
          audio.playReadyChime();
          setDonenessPop(true);
          window.setTimeout(() => setDonenessPop(false), 520);
          if (box) {
            particlesRef.current?.burst(
              'sparkle',
              box.left + box.width * 0.38,
              box.top + box.height * 0.16,
              4
            );
          }
        }
      }
    }, 620);
    return () => clearInterval(id);
  }, [session.step, session.stoveOn, hasFoodInPan, onUpdateSession]);

  const oilTimerRef = useRef<number | null>(null);
  const stopOilHold = () => {
    setPouringNow(false);
    if (oilTimerRef.current !== null) {
      window.clearInterval(oilTimerRef.current);
      oilTimerRef.current = null;
    }
  };
  useEffect(() => stopOilHold, []);

  const oilDrag = usePointerDrag<HTMLDivElement>({
    disabled: stovePhase !== 'POUR_OIL',
    liftScale: 1.08,
    baseRotate: 0,
    touchOffsetY: -40,
    dropZoneRef: panZoneRef,
    hitPad: 48,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      setPanGlow(inside);
      if (!inside || sessionRef.current.oilAdded) {
        stopOilHold();
        return;
      }
      resetIdleTimer();
      setPouringNow(true);
      audio.playOilGlug();
      if (oilTimerRef.current === null) {
        oilTimerRef.current = window.setInterval(() => {
          const cur = sessionRef.current;
          if (cur.oilAdded) {
            stopOilHold();
            return;
          }
          const next = advanceOilPour(cur, 0.085);
          if (next.changed) {
            sessionRef.current = next.state;
            onUpdateSession(next.state);
            const box = panZoneRef.current?.getBoundingClientRect();
            if (box && Math.random() > 0.35) {
              particlesRef.current?.burst(
                'oilBubble',
                box.left + box.width * 0.42,
                box.top + box.height * 0.46,
                1
              );
            }
            if (next.pouredNow) {
              stopOilHold();
              audio.playOilPour();
              onStepCleared(next.state);
            }
          }
        }, 85);
      }
      oilAccumRef.current += pt.dist;
    },
    onDragEnd: () => {
      stopOilHold();
      setPanGlow(false);
    },
  });

  const shakerDrag = usePointerDrag<HTMLDivElement>({
    disabled: session.step !== 'saute' || !hasFoodInPan,
    liftScale: 1.1,
    baseRotate: -10,
    touchOffsetY: -40,
    dropZoneRef: panZoneRef,
    hitPad: 44,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside || pt.dist < 5) return;
      resetIdleTimer();
      shakeAccumRef.current += pt.dist;
      if (shakeAccumRef.current >= 26) {
        shakeAccumRef.current = 0;
        particlesRef.current?.burst('seasoning', pt.x, pt.y + 18, 2);
        audio.playShakeSeasoning();
        const res = seasonPan(sessionRef.current);
        if (res.changed) {
          sessionRef.current = res.state;
          onUpdateSession(res.state);
        }
      }
    },
  });

  const spatulaDrag = usePointerDrag<HTMLDivElement>({
    disabled: session.step !== 'saute' || !hasFoodInPan,
    liftScale: 1.08,
    baseRotate: -12,
    touchOffsetY: -40,
    dropZoneRef: panZoneRef,
    hitPad: 46,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      setPanGlow(inside);
      if (!inside) return;
      resetIdleTimer();
      stirAccumRef.current += pt.dist;
      const now = performance.now();
      if (stirAccumRef.current >= 54 && now >= flipCooldownRef.current) {
        stirAccumRef.current = 0;
        flipCooldownRef.current = now + 240;
        const cur = sessionRef.current;
        const inPan = cur.items.filter((i) => i.addedToPan && !i.scooped);
        if (inPan.length > 0) {
          const target = inPan[Math.floor(Math.random() * inPan.length)];
          const f = flipPanItem(cur, target.instanceId);
          const s = stirPan(f.state);
          const updated = s.changed ? s.state : f.state;
          sessionRef.current = updated;
          onUpdateSession(updated);
          setFlippedId(target.instanceId);
          setPanWiggle(true);
          window.setTimeout(() => setFlippedId(null), 320);
          window.setTimeout(() => setPanWiggle(false), 260);
          audio.updateSizzleIntensity(1.25);
          window.setTimeout(() => audio.updateSizzleIntensity(0.88), 260);
          audio.playPop();
          particlesRef.current?.burst('steam', pt.x, pt.y - 16, 1);
          particlesRef.current?.burst('oilBubble', pt.x, pt.y + 8, 2);
        }
      }
    },
    onDragEnd: () => setPanGlow(false),
  });

  const skimmerDrag = usePointerDrag<HTMLDivElement>({
    disabled: stovePhase !== 'SCOOP_OUT',
    liftScale: 1.1,
    baseRotate: -10,
    touchOffsetY: -44,
    dropZoneRef: readyPlateRef,
    hitPad: 50,
    onDragStart: (pt: DragPoint) => {
      audio.unlock();
      resetIdleTimer();
      const nextItem =
        sessionRef.current.items.find((i) => i.addedToPan && !i.scooped) ?? null;
      setCarriedItem(nextItem);
      if (carriedFoodRef.current) {
        carriedFoodRef.current.style.transform = `translate3d(${pt.x - 28}px, ${pt.y - 26}px, 0)`;
      }
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      setReadyPlateGlow(inside);
      if (carriedFoodRef.current) {
        carriedFoodRef.current.style.transform = `translate3d(${pt.x - 28}px, ${pt.y - 26}px, 0)`;
      }
    },
    onDragEnd: (_pt, inside, moved) => {
      setReadyPlateGlow(false);
      const picked = carriedItem;
      setCarriedItem(null);
      if (!inside || !moved) return false;
      const cur = sessionRef.current;
      const nextItem =
        (picked && cur.items.find((i) => i.instanceId === picked.instanceId && !i.scooped)) ??
        cur.items.find((i) => i.addedToPan && !i.scooped);
      if (!nextItem) return false;
      const res = scoopItemFromPan(cur, nextItem.instanceId);
      if (!res.changed) return false;
      audio.playSlotSnap();
      const pBox = readyPlateRef.current?.getBoundingClientRect();
      if (pBox) {
        particlesRef.current?.burst(
          'sparkle',
          pBox.left + pBox.width / 2,
          pBox.top + pBox.height / 2,
          5
        );
      }
      sessionRef.current = res.state;
      onUpdateSession(res.state);
      if (res.allScooped) {
        audio.stopSizzleLoop();
        onStepCleared(res.state, buildCuratedPlateItems(res.state.items, plateStyle));
      }
      return true;
    },
  });

  const handlePlacePan = () => {
    audio.unlock();
    resetIdleTimer();
    const res = placePanOnBurner(sessionRef.current);
    if (!res.changed) return;
    audio.playPanClink();
    setBurnerGlow(false);
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    if (res.state.step === 'stove' && res.state.stoveOn) {
      onStepCleared(res.state);
    }
  };

  const handleToggleHeat = () => {
    audio.unlock();
    resetIdleTimer();
    const res = toggleStoveHeat(sessionRef.current);
    if (!res.changed) return;
    if (res.state.stoveOn) audio.playStoveClick();
    else audio.playPop();
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    if (res.state.step === 'stove' && res.state.stoveOn && panIsPlaced) {
      onStepCleared(res.state);
    }
  };

  const handleAddToPan = (item: StepItemState) => {
    audio.unlock();
    resetIdleTimer();
    const res = addIngredientToPan(sessionRef.current, item.instanceId);
    if (!res.changed) return;
    audio.playSizzle();
    setPanGlow(false);
    const box = panZoneRef.current?.getBoundingClientRect();
    if (box) {
      particlesRef.current?.burst(
        'steam',
        box.left + box.width * 0.44,
        box.top + box.height * 0.32,
        2
      );
      particlesRef.current?.burst(
        'oilBubble',
        box.left + box.width * 0.4,
        box.top + box.height * 0.5,
        2
      );
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
  };

  const helperOn = showIdleHint || session.helperActive;
  const visiblePanItems = carriedItem
    ? inPanItems.filter((it) => it.instanceId !== carriedItem.instanceId)
    : inPanItems;

  return (
    <div
      className="w-full h-full flex items-center justify-center gap-3 sm:gap-7 px-3 sm:px-7"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* Live carried food sprite riding strictly inside dragged skimmer wire basket */}
      {skimmerDrag.dragging && carriedItem && (
        <div
          ref={carriedFoodRef}
          className="pointer-events-none fixed left-0 top-0 z-[58] w-[56px] h-[56px] flex items-center justify-center drop-shadow-[0_10px_8px_rgba(82,30,26,0.28)]"
          aria-hidden="true"
        >
          <IngredientArt
            id={carriedItem.id}
            state={getDisplayStateForPlate(carriedItem.id)}
            size={56}
          />
        </div>
      )}

      {/* LEFT SIDE */}
      <div className="relative shrink-0 flex flex-col items-center justify-center min-w-[120px] sm:min-w-[180px]">
        {stovePhase === 'PLACE_PAN' && (
          <div className="relative flex flex-col items-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-[14%] right-[14%] h-6 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
              }}
            />
            <DraggableProp
              dropZoneRef={burnerZoneRef}
              hitPad={44}
              onDropInZone={handlePlacePan}
              onDragMoveInZone={(inside) => setBurnerGlow(inside)}
              ariaLabel="Drag cast-iron skillet onto the induction burner"
            >
              <img
                src={PROPS_ASSETS.skilletEmpty}
                alt="Empty cast-iron skillet"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-[150px] sm:w-[192px] h-auto object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.22)]"
              />
            </DraggableProp>
            {helperOn && (
              <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={130} pathY={0} label="Pan!" />
              </div>
            )}
          </div>
        )}

        {stovePhase === 'ADD_FOOD' && (
          <div className="grid grid-cols-2 gap-2 max-w-[210px]">
            {waitingItems.map((item, idx) => {
              const def = INGREDIENTS[item.id];
              const bowlSrc = BOWL_CYCLE[idx % BOWL_CYCLE.length];
              return (
                <div key={item.instanceId} className="relative">
                  <DraggableProp
                    dropZoneRef={panZoneRef}
                    hitPad={46}
                    onDropInZone={() => handleAddToPan(item)}
                    onDragMoveInZone={(inside) => setPanGlow(inside)}
                    ariaLabel={`Drag ${def.name} bowl into skillet`}
                  >
                    {item.id === 'egg' ? (
                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center drop-shadow-[0_7px_5px_rgba(82,30,26,0.22)]">
                        <IngredientArt id="egg" state="cracked" size={86} />
                      </div>
                    ) : (
                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center drop-shadow-[0_7px_5px_rgba(82,30,26,0.22)]">
                        <img
                          src={bowlSrc}
                          alt=""
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="pointer-events-none absolute inset-0 w-full h-full object-contain"
                        />
                        <div className="relative z-10 -mt-2">
                          <IngredientArt
                            id={item.id}
                            state={def.prepAction === 'chop' ? 'chopped' : 'raw'}
                            size={44}
                          />
                        </div>
                      </div>
                    )}
                  </DraggableProp>
                  {helperOn && idx === 0 && (
                    <div className="absolute -top-11 left-1/2 -translate-x-1/2">
                      <HelperHand mode="drag" pathX={115} pathY={0} label="Add!" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {session.step === 'saute' && allAddedToPan && (
          <div
            ref={readyPlateRef}
            className={`relative w-[136px] sm:w-[168px] h-[136px] sm:h-[168px] flex items-center justify-center transition-transform ${
              readyPlateGlow
                ? 'scale-110'
                : stovePhase === 'SCOOP_OUT'
                ? 'anim-target-pulse'
                : ''
            }`}
            aria-label="Serving plate for cooked food"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-[14%] right-[14%] h-6 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
              }}
            />
            <img
              src={isBento ? ASSETS.bentoBox : ASSETS.servingPlate}
              alt={isBento ? 'Wooden bento box' : 'Serving plate'}
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_8px_6px_rgba(82,30,26,0.18)]"
            />
            <div className="relative z-10 w-full h-full">
              {scoopedItems.map((it) => {
                const slot = curatedById.get(it.instanceId) ?? {
                  xPct: 50,
                  yPct: 49,
                  z: 10,
                  state: getDisplayStateForPlate(it.id),
                };
                return (
                  <div
                    key={it.instanceId}
                    className="pointer-events-none absolute anim-slice drop-shadow-[0_4px_3px_rgba(82,30,26,0.22)]"
                    style={{
                      left: `${slot.xPct}%`,
                      top: `${slot.yPct}%`,
                      zIndex: slot.z,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <IngredientArt
                      id={it.id}
                      state={getDisplayStateForPlate(it.id)}
                      size={isBento ? 34 : 44}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* CENTER: Split Induction Burner + Doneness Ring + Cast-Iron Skillet */}
      <div className="relative flex flex-col items-center">
        {/* Clean circular blue -> warm gold/coral doneness ring beside the pan */}
        {session.step === 'saute' && hasFoodInPan && (
          <div className="pointer-events-none absolute -top-2 -left-4 sm:-left-8 z-30">
            <DonenessRing progress={avgCookProgress} popReady={donenessPop} />
          </div>
        )}

        <div
          ref={burnerZoneRef}
          className={`relative w-[min(52vh,336px)] aspect-square flex items-center justify-center transition-transform ${
            burnerGlow ? 'scale-[1.04]' : ''
          }`}
          aria-label="Induction Burner"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[4%] left-[10%] right-[10%] h-[14%] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.36) 0%, rgba(56,28,16,0) 100%)',
            }}
          />
          <img
            src={PROPS_ASSETS.burnerBase}
            alt="Induction cooktop base"
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.2)]"
          />

          <img
            src={PROPS_ASSETS.burnerCoil}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute top-[14%] left-[19%] w-[62%] h-[62%] object-contain transition-opacity duration-300"
            style={{ opacity: session.stoveOn ? 0.92 : 0 }}
          />

          {panIsPlaced && (
            <div
              ref={panZoneRef}
              className={`relative z-10 w-[112%] -mt-[4%] ml-[14%] flex items-center justify-center transition-transform anim-slice ${
                panWiggle ? 'rotate-2 scale-[1.03]' : ''
              } ${panGlow ? 'scale-[1.04]' : ''}`}
              aria-label="Cast-iron skillet"
            >
              <img
                src={PROPS_ASSETS.skilletEmpty}
                alt="Empty skillet on burner"
                referrerPolicy="no-referrer"
                draggable={false}
                className="pointer-events-none w-full h-auto object-contain drop-shadow-[0_10px_6px_rgba(82,30,26,0.24)]"
              />

              {/* Small crisp ready ♡ icon floats cleanly ABOVE the skillet rim (never burying food!) */}
              {allCooked && hasFoodInPan && (
                <div className="pointer-events-none absolute left-[36%] -top-[6%] z-30 flex items-center gap-1 anim-float">
                  <img
                    src={UI_ASSETS.iconHeart}
                    alt="Ready!"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-6 h-6 object-contain drop-shadow"
                  />
                  <img
                    src={UI_ASSETS.iconSparkles}
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-4 h-4 object-contain"
                  />
                </div>
              )}

              {/* Golden shimmering oil puddle fades & shrinks cleanly after scooping */}
              <img
                src={PROPS_ASSETS.fxOilPuddle}
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                className="pointer-events-none absolute left-[12%] top-[24%] w-[48%] h-[46%] object-contain transition-[opacity,transform] duration-300"
                style={{
                  opacity: effectiveOilOpacity,
                  transform: `scale(${(0.38 + oilProgress * 0.58) * Math.max(0.4, oilFadeFactor)})`,
                }}
              />

              {/* Curved translucent glossy SVG oil stream */}
              {pouringNow && (
                <svg
                  viewBox="0 0 120 150"
                  className="pointer-events-none absolute left-[24%] -top-[28%] w-[36%] h-[78%] z-20 overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="oilStreamGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFE98A" stopOpacity="0.92" />
                      <stop offset="55%" stopColor="#F5BA3A" stopOpacity="0.78" />
                      <stop offset="100%" stopColor="#E69E24" stopOpacity="0.62" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 96 6 Q 48 48 34 134"
                    fill="none"
                    stroke="url(#oilStreamGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 94 7 Q 49 48 35 130"
                    fill="none"
                    stroke="#FFFDF2"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity="0.68"
                  />
                </svg>
              )}

              {/* Progressive cooked sear, darker edge shading, and warm oil-glaze sheen */}
              {visiblePanItems.length > 0 && (
                <div className="pointer-events-none absolute left-[11%] top-[18%] w-[52%] h-[50%] flex flex-wrap items-center justify-center content-center">
                  {visiblePanItems.map((item) => {
                    const prog = item.cooked ? 1 : (item.cookProgress ?? 0);
                    const def = INGREDIENTS[item.id];
                    const ready = item.cooked || prog >= 1;
                    return (
                      <div
                        key={item.instanceId}
                        className={`relative -m-2.5 ${
                          flippedId === item.instanceId ? 'anim-food-hop' : ''
                        }`}
                        style={{
                          filter: `sepia(${(prog * 0.34).toFixed(2)}) saturate(${(1 + prog * 0.24).toFixed(2)}) contrast(${(1 + prog * 0.08).toFixed(2)}) brightness(${(1 - prog * 0.07).toFixed(2)})`,
                          transition: 'filter 260ms ease',
                        }}
                      >
                        <IngredientArt
                          id={item.id}
                          state={
                            item.id === 'egg'
                              ? prog > 0.35
                                ? 'cooked'
                                : 'cracked'
                              : def.prepAction === 'chop'
                              ? 'chopped'
                              : ready
                              ? 'cooked'
                              : 'raw'
                          }
                          size={58}
                        />
                        {/* Subtle golden-brown seared edge ring & oil glaze sheen */}
                        {prog > 0.08 && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-[10%] rounded-full"
                            style={{
                              background:
                                'radial-gradient(ellipse at 35% 28%, rgba(255,244,200,0.42) 0%, rgba(255,244,200,0) 42%, rgba(128,58,18,0.28) 100%)',
                              opacity: Math.min(0.85, prog * 0.9),
                            }}
                          />
                        )}
                        {item.seasoned && (
                          <img
                            src={PROPS_ASSETS.fxSeasoning}
                            alt=""
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="pointer-events-none absolute inset-0 w-full h-full object-contain opacity-85"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Rotatable Coral Dial Knob */}
          <button
            type="button"
            onClick={handleToggleHeat}
            className={`pointer-events-auto absolute -bottom-[4%] right-[8%] z-20 w-[64px] h-[64px] flex items-center justify-center cursor-pointer transition-transform hover:scale-108 active:scale-95 ${
              stovePhase === 'TURN_ON' ? 'anim-target-pulse' : ''
            }`}
            aria-label={session.stoveOn ? 'Turn stove dial off' : 'Turn stove dial on'}
          >
            <img
              src={PROPS_ASSETS.stoveDial}
              alt="Stove heat dial"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-contain drop-shadow-[0_6px_4px_rgba(82,30,26,0.28)] transition-transform duration-300"
              style={{ transform: session.stoveOn ? 'rotate(115deg)' : 'rotate(0deg)' }}
            />
          </button>

          {stovePhase === 'TURN_ON' && (
            <div className="pointer-events-none absolute -bottom-[14%] -right-[8%] z-30">
              <HelperHand mode="tap" label="On!" />
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="relative shrink-0 flex flex-col items-center justify-center gap-3 min-w-[116px] sm:min-w-[168px]">
        {stovePhase === 'POUR_OIL' && (
          <div className="relative flex flex-col items-center">
            <div
              ref={oilDrag.ref}
              {...oilDrag.handlers}
              style={{
                transform: pouringNow
                  ? 'translate3d(0,0,0) rotate(-42deg)'
                  : 'translate3d(0,0,0) rotate(0deg)',
                touchAction: 'none',
                willChange: oilDrag.dragging ? 'transform, filter' : undefined,
              }}
              className={`select-none ${
                oilDrag.dragging
                  ? 'cursor-grabbing z-[60]'
                  : 'cursor-grab anim-target-pulse'
              }`}
              role="img"
              aria-label="Hold golden oil bottle over the skillet to pour"
            >
              <OilBottleArt size={100} pouring={pouringNow} />
            </div>
            {helperOn && !oilDrag.dragging && (
              <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={-125} pathY={0} label="Pour!" />
              </div>
            )}
          </div>
        )}

        {session.step === 'saute' && hasFoodInPan && (
          <div className="flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-2.5">
              <div
                ref={spatulaDrag.ref}
                {...spatulaDrag.handlers}
                style={{ transform: 'translate3d(0,0,0) rotate(-12deg)', touchAction: 'none' }}
                className={`select-none ${
                  spatulaDrag.dragging
                    ? 'cursor-grabbing z-[60]'
                    : stovePhase === 'STIR_FLIP'
                    ? 'cursor-grab anim-target-pulse'
                    : 'cursor-grab opacity-85 hover:opacity-100'
                }`}
                role="img"
                aria-label="Drag spatula inside pan to flip and stir"
              >
                <SpatulaArt
                  size={88}
                  className="pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.22)]"
                />
              </div>

              <div
                ref={shakerDrag.ref}
                {...shakerDrag.handlers}
                style={{ transform: 'translate3d(0,0,0) rotate(-10deg)', touchAction: 'none' }}
                className={`select-none ${
                  shakerDrag.dragging
                    ? 'cursor-grabbing z-[60]'
                    : stovePhase === 'SEASON'
                    ? 'cursor-grab anim-target-pulse'
                    : 'cursor-grab opacity-85 hover:opacity-100'
                }`}
                role="img"
                aria-label="Shake seasoning over the pan"
              >
                <img
                  src={PROPS_ASSETS.toolShaker}
                  alt="Seasoning shaker"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-[68px] h-[88px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.22)]"
                />
              </div>
            </div>

            {stovePhase === 'SCOOP_OUT' && (
              <div className="relative flex flex-col items-center mt-1">
                <div
                  ref={skimmerDrag.ref}
                  {...skimmerDrag.handlers}
                  style={{ transform: 'translate3d(0,0,0) rotate(-10deg)', touchAction: 'none' }}
                  className={`select-none ${
                    skimmerDrag.dragging
                      ? 'cursor-grabbing z-[60]'
                      : 'cursor-grab anim-target-pulse'
                  }`}
                  role="img"
                  aria-label="Drag skimmer scoop to lift ready food onto the plate"
                >
                  <img
                    src={PROPS_ASSETS.toolSkimmer}
                    alt="Mesh skimmer scoop"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-[104px] h-[84px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.24)]"
                  />
                </div>
                {helperOn && !skimmerDrag.dragging && (
                  <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
                    <HelperHand mode="drag" pathX={-170} pathY={0} label="Scoop!" />
                  </div>
                )}
              </div>
            )}

            {helperOn && stovePhase === 'STIR_FLIP' && !spatulaDrag.dragging && (
              <div className="pointer-events-none mt-1">
                <HelperHand mode="circle" label="Flip!" />
              </div>
            )}
            {helperOn && stovePhase === 'SEASON' && !shakerDrag.dragging && (
              <div className="pointer-events-none mt-1">
                <HelperHand mode="drag" pathX={-120} pathY={0} label="Season!" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
