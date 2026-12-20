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
import type { CookingSessionState, StepItemState } from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import { OilBottleArt, SpatulaArt } from '../KitchenProps';
import {
  PaintedGuideRing,
  PaintedIcon,
  PaintedProgressBar,
} from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

const BOWL_CYCLE = [
  PROPS_ASSETS.bowlSage,
  PROPS_ASSETS.bowlBlush,
  PROPS_ASSETS.bowlButter,
  PROPS_ASSETS.bowlSky,
] as const;

interface StoveStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Phase 4 tactile Stove, Oil & Cook station:
 * - Split empty induction burner + glowing coral coil ring + separate rotatable dial knob
 *   + standalone cast-iron skillet (fully replaces fused stove_skillet_prop).
 * - Drag skillet onto burner -> twist dial ON -> hold & tilt oil bottle to pour golden puddle.
 * - Drag ingredients from color-trimmed holding bowls into pan -> continuous steam curls,
 *   sizzle loop, visible browning across ALL recipes, flip with spatula, shake seasoning,
 *   float ♡ readiness cue, and scoop cooked items out with the wire mesh skimmer!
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

  const burnerZoneRef = useRef<HTMLDivElement | null>(null);
  const panZoneRef = useRef<HTMLDivElement | null>(null);
  const readyPlateRef = useRef<HTMLDivElement | null>(null);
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
    idleTimerRef.current = window.setTimeout(() => setShowIdleHint(true), 3000);
  };

  // Start / stop pan sizzle loop cleanly based on heat + contents
  const hasFoodInPan = session.items.some((i) => i.addedToPan && !i.scooped);
  const allAddedToPan = session.items.every((i) => i.addedToPan);
  const allCooked = session.items.length > 0 && session.items.every((i) => i.cooked);
  const anyScooped = session.items.some((i) => i.scooped);
  const panIsPlaced = Boolean(session.panPlaced) || session.step !== 'stove';
  const oilProgress = session.oilAdded ? 1 : (session.oilProgress ?? 0);

  useEffect(() => {
    resetIdleTimer();
    return () => {
      audio.stopSizzleLoop();
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (session.stoveOn && (hasFoodInPan || session.oilAdded)) {
      audio.startSizzleLoop(hasFoodInPan ? 0.95 : 0.45);
    } else {
      audio.stopSizzleLoop();
    }
  }, [session.stoveOn, hasFoodInPan, session.oilAdded]);

  // Gentle progressive browning & rising painted steam curls when heat is ON and food is in pan
  useEffect(() => {
    if (session.step !== 'saute' || !session.stoveOn || !hasFoodInPan) return;
    const id = window.setInterval(() => {
      const cur = sessionRef.current;
      const box = panZoneRef.current?.getBoundingClientRect();
      if (box && Math.random() > 0.35) {
        particlesRef.current?.burst(
          'steam',
          box.left + box.width * (0.34 + Math.random() * 0.32),
          box.top + box.height * 0.36,
          1
        );
      }
      const res = advanceCookProgress(cur, 0.08);
      if (res.state !== cur) {
        sessionRef.current = res.state;
        onUpdateSession(res.state);
        if (res.newlyReady) {
          audio.playReadyChime();
          if (box) {
            particlesRef.current?.burst('heart', box.left + box.width * 0.5, box.top + box.height * 0.25, 3);
          }
          audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
        }
      }
    }, 650);
    return () => clearInterval(id);
  }, [session.step, session.stoveOn, hasFoodInPan, onUpdateSession]);

  // Continuous pointer-held oil bottle pouring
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
    disabled: session.oilAdded || session.step !== 'oil',
    liftScale: 1.08,
    baseRotate: 0,
    touchOffsetY: -42,
    dropZoneRef: panZoneRef,
    hitPad: 44,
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
          const next = advanceOilPour(cur, 0.08);
          if (next.changed) {
            sessionRef.current = next.state;
            onUpdateSession(next.state);
            const box = panZoneRef.current?.getBoundingClientRect();
            if (box && Math.random() > 0.4) {
              particlesRef.current?.burst('oil', box.left + box.width * 0.5, box.top + box.height * 0.46, 1);
            }
            if (next.pouredNow) {
              stopOilHold();
              audio.playOilPour();
              audio.speak(next.state.lastPhraseSpoken, { chirp: 'happy' });
              onStepCleared(next.state);
            }
          }
        }, 90);
      }
      oilAccumRef.current += pt.dist;
    },
    onDragEnd: () => {
      stopOilHold();
      setPanGlow(false);
    },
  });

  // Real draggable Seasoning Shaker over the pan
  const shakerDrag = usePointerDrag<HTMLDivElement>({
    disabled: session.step !== 'saute' || !hasFoodInPan,
    liftScale: 1.1,
    baseRotate: -10,
    touchOffsetY: -42,
    dropZoneRef: panZoneRef,
    hitPad: 42,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside || pt.dist < 5) return;
      resetIdleTimer();
      shakeAccumRef.current += pt.dist;
      if (shakeAccumRef.current >= 28) {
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

  // Real draggable Spatula — flips items with bouncy arc + advances stir progress
  const spatulaDrag = usePointerDrag<HTMLDivElement>({
    disabled: session.step !== 'saute' || !hasFoodInPan,
    liftScale: 1.08,
    baseRotate: -12,
    touchOffsetY: -42,
    dropZoneRef: panZoneRef,
    hitPad: 44,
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
      if (stirAccumRef.current >= 58 && now >= flipCooldownRef.current) {
        stirAccumRef.current = 0;
        flipCooldownRef.current = now + 260;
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
          audio.updateSizzleIntensity(1.3);
          window.setTimeout(() => audio.updateSizzleIntensity(0.9), 260);
          audio.playPop();
          particlesRef.current?.burst('steam', pt.x, pt.y - 16, 2);
        }
      }
    },
    onDragEnd: () => setPanGlow(false),
  });

  // Real draggable Wire Mesh Skimmer — scoops ♡-ready items out onto resting plate
  const skimmerDrag = usePointerDrag<HTMLDivElement>({
    disabled: session.step !== 'saute' || !allCooked,
    liftScale: 1.1,
    baseRotate: -10,
    touchOffsetY: -44,
    dropZoneRef: readyPlateRef,
    hitPad: 46,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (_pt, inside) => {
      setReadyPlateGlow(inside);
    },
    onDragEnd: (_pt, inside, moved) => {
      setReadyPlateGlow(false);
      if (!inside || !moved) return false;
      const cur = sessionRef.current;
      const nextItem = cur.items.find((i) => i.addedToPan && !i.scooped);
      if (!nextItem) return false;
      const res = scoopItemFromPan(cur, nextItem.instanceId);
      if (!res.changed) return false;
      audio.playPick();
      const pBox = readyPlateRef.current?.getBoundingClientRect();
      if (pBox) {
        particlesRef.current?.burst('sparkle', pBox.left + pBox.width / 2, pBox.top + pBox.height / 2, 5);
      }
      sessionRef.current = res.state;
      onUpdateSession(res.state);
      audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
      if (res.allScooped) {
        audio.stopSizzleLoop();
        onStepCleared(res.state);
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
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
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
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    // On 'stove' step, placing the pan AND turning heat ON clears the step!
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
      particlesRef.current?.burst('steam', box.left + box.width * 0.5, box.top + box.height * 0.35, 3);
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const waitingItems = session.items.filter((i) => !i.addedToPan);
  const inPanItems = session.items.filter((i) => i.addedToPan && !i.scooped);
  const scoopedItems = session.items.filter((i) => i.scooped);
  const helperOn = showIdleHint || session.helperActive;

  return (
    <div
      className="w-full h-full flex items-center justify-center gap-3 sm:gap-7 px-3 sm:px-7"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* LEFT SIDE: Standalone empty skillet (before placing) OR holding bowls (saute) */}
      <div className="relative shrink-0 flex flex-col items-center justify-center min-w-[120px] sm:min-w-[180px]">
        {session.step === 'stove' && !panIsPlaced && (
          <div className="relative">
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
                className="w-[150px] sm:w-[196px] h-auto object-contain drop-shadow-[0_12px_10px_rgba(82,30,26,0.28)]"
              />
            </DraggableProp>
            {helperOn && (
              <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={130} pathY={0} label="Pan!" />
              </div>
            )}
          </div>
        )}

        {session.step === 'saute' && !allAddedToPan && (
          <div className="grid grid-cols-2 gap-2 max-w-[210px]">
            {waitingItems.map((item, idx) => {
              const def = INGREDIENTS[item.id];
              const bowlSrc = BOWL_CYCLE[idx % BOWL_CYCLE.length];
              return (
                <div key={item.instanceId} className="relative">
                  <DraggableProp
                    dropZoneRef={panZoneRef}
                    hitPad={44}
                    onDropInZone={() => handleAddToPan(item)}
                    onDragMoveInZone={(inside) => setPanGlow(inside)}
                    ariaLabel={`Drag ${def.name} bowl into skillet`}
                  >
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center drop-shadow-[0_8px_5px_rgba(82,30,26,0.22)]">
                      <img
                        src={bowlSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 w-full h-full object-contain"
                      />
                      <div className="relative z-10 -mt-3">
                        <IngredientArt
                          id={item.id}
                          state={item.id === 'egg' ? 'cracked' : def.prepAction === 'chop' ? 'chopped' : 'raw'}
                          size={54}
                        />
                      </div>
                    </div>
                  </DraggableProp>
                  {helperOn && idx === 0 && (
                    <div className="absolute -top-11 left-1/2 -translate-x-1/2">
                      <HelperHand mode="drag" pathX={110} pathY={0} label="Add!" />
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
            className={`relative w-[132px] sm:w-[162px] h-[112px] sm:h-[136px] flex items-center justify-center transition-transform ${
              readyPlateGlow ? 'scale-110' : ''
            }`}
            aria-label="Resting plate for cooked food"
          >
            {(readyPlateGlow || allCooked) && (
              <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
            )}
            <img
              src={ASSETS.servingPlate}
              alt="Resting plate"
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.24)]"
            />
            <div className="relative z-10 flex flex-wrap items-center justify-center max-w-[74%]">
              {scoopedItems.map((it) => (
                <div key={it.instanceId} className="-m-3 anim-slice">
                  <IngredientArt
                    id={it.id}
                    state={it.id === 'egg' ? 'cooked' : INGREDIENTS[it.id].prepAction === 'chop' ? 'chopped' : 'cooked'}
                    size={54}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CENTER: Split Induction Burner + Glowing Coil + Separate Coral Dial + Cast-Iron Skillet */}
      <div className="relative flex flex-col items-center">
        <div
          ref={burnerZoneRef}
          className={`relative w-[min(52vh,340px)] aspect-square flex items-center justify-center transition-transform ${
            burnerGlow ? 'scale-[1.03]' : ''
          }`}
          aria-label="Induction Burner"
        >
          <img
            src={PROPS_ASSETS.burnerBase}
            alt="Induction cooktop base"
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_12px_rgba(82,30,26,0.26)]"
          />
          {burnerGlow && !panIsPlaced && (
            <PaintedGuideRing className="absolute inset-6 w-[calc(100%-48px)] h-[calc(100%-48px)]" />
          )}

          {/* Warm glowing coral coil ring fades in when heat is ON */}
          <img
            src={PROPS_ASSETS.burnerCoil}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute top-[14%] left-[19%] w-[62%] h-[62%] object-contain transition-opacity duration-300"
            style={{ opacity: session.stoveOn ? 0.92 : 0 }}
          />

          {/* Standalone Cast-Iron Skillet seated directly on the burner */}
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
                className="pointer-events-none w-full h-auto object-contain drop-shadow-[0_12px_8px_rgba(82,30,26,0.28)]"
              />

              {/* Expanding golden shimmering oil puddle decal */}
              {oilProgress > 0.03 && (
                <img
                  src={PROPS_ASSETS.fxOilPuddle}
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="pointer-events-none absolute left-[12%] top-[24%] w-[48%] h-[46%] object-contain transition-transform duration-150"
                  style={{
                    opacity: Math.min(0.9, 0.35 + oilProgress * 0.55),
                    transform: `scale(${0.45 + oilProgress * 0.55})`,
                  }}
                />
              )}

              {/* Pouring golden oil ribbon stream while bottle is held over skillet */}
              {pouringNow && (
                <img
                  src={PROPS_ASSETS.fxOilStream}
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="pointer-events-none absolute left-[30%] -top-[34%] w-[16%] h-[72%] object-contain anim-water-stream"
                />
              )}

              {/* Sizzling ingredients inside skillet with universal golden-browning transition! */}
              {inPanItems.length > 0 && (
                <div className="pointer-events-none absolute left-[11%] top-[18%] w-[52%] h-[50%] flex flex-wrap items-center justify-center content-center">
                  {inPanItems.map((item) => {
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
                          filter: `sepia(${(prog * 0.24).toFixed(2)}) saturate(${(1 + prog * 0.16).toFixed(2)}) brightness(${(1 - prog * 0.05).toFixed(2)})`,
                          transition: 'filter 250ms ease',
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
                        {item.seasoned && (
                          <img
                            src={PROPS_ASSETS.fxSeasoning}
                            alt=""
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="pointer-events-none absolute inset-0 w-full h-full object-contain opacity-85"
                          />
                        )}
                        {ready && (
                          <img
                            src={UI_ASSETS.iconHeart}
                            alt="Ready!"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 w-6 h-6 object-contain anim-float"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {panGlow && (
                <PaintedGuideRing className="absolute left-[4%] top-[4%] w-[64%] h-[78%]" />
              )}
            </div>
          )}

          {/* Separate Rotatable Coral Dial Knob seated cleanly at lower-right front edge */}
          <button
            type="button"
            onClick={handleToggleHeat}
            className="pointer-events-auto absolute -bottom-[4%] right-[8%] z-20 w-[64px] h-[64px] flex items-center justify-center cursor-pointer transition-transform hover:scale-108 active:scale-95"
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
            {session.step === 'stove' && panIsPlaced && !session.stoveOn && (
              <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
            )}
          </button>

          {session.step === 'stove' && panIsPlaced && !session.stoveOn && (
            <div className="pointer-events-none absolute -bottom-[14%] -right-[8%] z-30">
              <HelperHand mode="tap" label="On!" />
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDE: Oil Bottle (oil step) OR Spatula + Shaker + Skimmer (saute step) */}
      <div className="relative shrink-0 flex flex-col items-center justify-center gap-3 min-w-[120px] sm:min-w-[176px]">
        {session.step === 'oil' && (
          <div className="relative flex flex-col items-center gap-2">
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
              className={`select-none ${oilDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'}`}
              role="img"
              aria-label="Hold golden oil bottle over the skillet to pour"
            >
              <OilBottleArt size={142} pouring={pouringNow} />
            </div>
            <PaintedProgressBar
              value={oilProgress}
              variant="butter"
              className="w-28 h-6"
              ariaLabel="Oil pour progress"
            />
            {helperOn && !oilDrag.dragging && (
              <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={-130} pathY={0} label="Pour!" />
              </div>
            )}
          </div>
        )}

        {session.step === 'saute' && hasFoodInPan && (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              <div
                ref={spatulaDrag.ref}
                {...spatulaDrag.handlers}
                style={{ transform: 'translate3d(0,0,0) rotate(-12deg)', touchAction: 'none' }}
                className={`select-none ${spatulaDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'}`}
                role="img"
                aria-label="Drag spatula inside pan to flip and stir"
              >
                <SpatulaArt size={96} className="pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.24)]" />
              </div>

              <div
                ref={shakerDrag.ref}
                {...shakerDrag.handlers}
                style={{ transform: 'translate3d(0,0,0) rotate(-10deg)', touchAction: 'none' }}
                className={`select-none ${shakerDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'}`}
                role="img"
                aria-label="Shake seasoning over the pan"
              >
                <img
                  src={PROPS_ASSETS.toolShaker}
                  alt="Seasoning shaker"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-[74px] h-[94px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.24)]"
                />
              </div>
            </div>

            {allCooked && (
              <div className="relative flex flex-col items-center mt-1">
                <div
                  ref={skimmerDrag.ref}
                  {...skimmerDrag.handlers}
                  style={{ transform: 'translate3d(0,0,0) rotate(-10deg)', touchAction: 'none' }}
                  className={`select-none ${skimmerDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'}`}
                  role="img"
                  aria-label="Drag skimmer scoop to lift ready food onto the plate"
                >
                  <img
                    src={PROPS_ASSETS.toolSkimmer}
                    alt="Mesh skimmer scoop"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-[106px] h-[86px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.26)]"
                  />
                </div>
                {helperOn && !skimmerDrag.dragging && (
                  <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
                    <HelperHand mode="drag" pathX={-170} pathY={0} label="Scoop!" />
                  </div>
                )}
              </div>
            )}

            <PaintedProgressBar
              value={
                inPanItems.length > 0
                  ? inPanItems.reduce((acc, i) => acc + (i.cooked ? 1 : (i.cookProgress ?? 0)), 0) /
                    inPanItems.length
                  : anyScooped
                  ? 1
                  : 0
              }
              variant={allCooked ? 'sage' : 'butter'}
              className="w-32 h-7"
              ariaLabel="Cooking readiness"
            />

            {helperOn && !allCooked && !spatulaDrag.dragging && (
              <div className="pointer-events-none mt-1">
                <HelperHand mode="circle" label="Flip!" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
