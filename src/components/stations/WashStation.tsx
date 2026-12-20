import React, { useEffect, useRef, useState } from 'react';
import { PROPS_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import { placeCleanItem, toggleWater, washIngredient } from '../../game/cookingEngine';
import { INGREDIENTS } from '../../game/ingredients';
import type { CookingSessionState, IngredientId, StepItemState } from '../../game/types';
import type { DragPoint } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import {
  PaintedFaucetKnob,
  PaintedIcon,
  PaintedWaterStream,
} from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

const SCENE_LOCK_STYLE: React.CSSProperties = {
  width: 'max(100vw, calc(100dvh * 16 / 9))',
  height: 'max(100dvh, calc(100vw * 9 / 16))',
};

interface FlyingCleanItem {
  key: number;
  id: IngredientId;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

interface WashStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Fix Pass B tactile Wash Station:
 * - Zero thick yellow donut rings hiding the ingredient or stream!
 * - Subtle slim progress bar only while scrubbing, plus gentle sparkle aura when clean.
 * - Scrubbing inside the stream gently bobs the food, spawns translucent blue
 *   water ripples + tiny soft matte foam rings, and smoothly fades mud opacity 1 -> 0.
 * - No busywork rack return: the instant an item is sparkling clean, it glides
 *   straight into the clean holding bowl!
 */
export const WashStation: React.FC<WashStationProps> = ({
  session,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [streamGlow, setStreamGlow] = useState(false);
  const [bowlPulse, setBowlPulse] = useState(false);
  const [scrubbingId, setScrubbingId] = useState<string | null>(null);
  const [showIdleHint, setShowIdleHint] = useState(false);
  const [flyingClean, setFlyingClean] = useState<FlyingCleanItem[]>([]);

  const streamZoneRef = useRef<HTMLDivElement | null>(null);
  const cleanBowlRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const scrubAccumRef = useRef<Record<string, number>>({});
  const fxAccumRef = useRef<Record<string, number>>({});
  const flySeqRef = useRef(1);
  const idleTimerRef = useRef<number | null>(null);

  const resetIdleTimer = () => {
    setShowIdleHint(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setShowIdleHint(true);
    }, 3000);
  };

  useEffect(() => {
    if (session.waterOn) {
      audio.startWaterLoop();
    } else {
      audio.stopWaterLoop();
    }
  }, [session.waterOn]);

  useEffect(() => {
    resetIdleTimer();
    return () => {
      audio.stopWaterLoop();
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  // Automatically tuck any washed-but-unplaced item straight into the clean bowl
  const launchIntoCleanBowl = (
    afterWashState: CookingSessionState,
    item: StepItemState,
    originX: number,
    originY: number
  ) => {
    const bowlBox = cleanBowlRef.current?.getBoundingClientRect();
    const targetX = bowlBox ? bowlBox.left + bowlBox.width * 0.5 : window.innerWidth * 0.86;
    const targetY = bowlBox ? bowlBox.top + bowlBox.height * 0.42 : window.innerHeight * 0.72;
    const flyKey = flySeqRef.current++;

    setFlyingClean((prev) => [
      ...prev,
      {
        key: flyKey,
        id: item.id,
        startX: originX,
        startY: originY,
        dx: targetX - originX,
        dy: targetY - originY,
      },
    ]);

    window.setTimeout(() => {
      setFlyingClean((prev) => prev.filter((f) => f.key !== flyKey));
      setBowlPulse(true);
      window.setTimeout(() => setBowlPulse(false), 320);

      const placed = placeCleanItem(sessionRef.current, item.instanceId);
      const nextState = placed.changed ? placed.state : afterWashState;
      sessionRef.current = nextState;
      onUpdateSession(nextState);
      audio.playSlotSnap();
      particlesRef.current?.burst('sparkle', targetX, targetY, 5);

      if (placed.stepCleared) {
        audio.stopWaterLoop();
        onStepCleared(nextState);
      }
    }, 390);
  };

  useEffect(() => {
    const strayClean = session.items.find(
      (i) => INGREDIENTS[i.id].needsWash && i.washed && !i.washPlaced
    );
    if (!strayClean || flyingClean.some((f) => f.id === strayClean.id)) return;
    const sBox = streamZoneRef.current?.getBoundingClientRect();
    launchIntoCleanBowl(
      session,
      strayClean,
      sBox ? sBox.left + sBox.width * 0.5 : window.innerWidth * 0.62,
      sBox ? sBox.top + sBox.height * 0.48 : window.innerHeight * 0.5
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.items]);

  const handleToggleWater = () => {
    audio.unlock();
    resetIdleTimer();
    const res = toggleWater(sessionRef.current);
    if (!res.changed) return;
    if (res.state.waterOn) {
      audio.playWater();
      audio.startWaterLoop();
    } else {
      audio.playPop();
      audio.stopWaterLoop();
    }
    onUpdateSession(res.state);
  };

  const handleScrubMove = (
    item: StepItemState,
    inside: boolean,
    x: number,
    y: number,
    pt: DragPoint
  ) => {
    setStreamGlow(inside);
    if (!inside) {
      if (scrubbingId === item.instanceId) setScrubbingId(null);
      return;
    }
    resetIdleTimer();
    const current = sessionRef.current;
    if (!current.waterOn) return;
    const latest = current.items.find((i) => i.instanceId === item.instanceId);
    if (!latest || latest.washed) return;

    if (scrubbingId !== item.instanceId) setScrubbingId(item.instanceId);

    // Emit translucent blue water ripples + tiny soft matte foam rings proportionally
    fxAccumRef.current[item.instanceId] = (fxAccumRef.current[item.instanceId] ?? 0) + pt.dist;
    if (fxAccumRef.current[item.instanceId] >= 22) {
      fxAccumRef.current[item.instanceId] = 0;
      particlesRef.current?.burst('foamRing', x, y, 2);
      if (Math.random() > 0.3) {
        particlesRef.current?.burst('ripple', x, y + 6, 1);
      }
      if (Math.random() > 0.45) {
        particlesRef.current?.burst('droplet', x, y, 1);
      }
      audio.playScrubSwish(pt.dist / 10);
    }

    // Smooth continuous scrub distance (~310px total to reach 100%)
    scrubAccumRef.current[item.instanceId] =
      (scrubAccumRef.current[item.instanceId] ?? 0) + pt.dist;
    if (scrubAccumRef.current[item.instanceId] >= 20) {
      const consumed = scrubAccumRef.current[item.instanceId];
      scrubAccumRef.current[item.instanceId] = 0;
      const delta = consumed / 310;
      const res = washIngredient(current, item.instanceId, delta);
      if (res.changed) {
        sessionRef.current = res.state;
        onUpdateSession(res.state);
        if (res.cleanedNow) {
          audio.playWashClean();
          particlesRef.current?.burst('sparkle', x, y, 5);
          particlesRef.current?.burst('foamRing', x, y, 3);
          setScrubbingId(null);
          setStreamGlow(false);
          launchIntoCleanBowl(res.state, item, x, y);
        }
      }
    }
  };

  const washableItems = session.items.filter((i) => INGREDIENTS[i.id].needsWash);
  const dirtyItems = washableItems.filter((i) => !i.washed);
  const sortedItems = washableItems.filter((i) => i.washed && i.washPlaced);
  const helperOn = showIdleHint || session.helperActive;

  return (
    <div className="relative w-full h-full" onClick={onStageMistake}>
      <ParticleLayer ref={particlesRef} />

      {/* Flying clean food smoothly gliding straight from stream -> clean holding bowl */}
      {flyingClean.map((f) => (
        <div
          key={f.key}
          className="pointer-events-none fixed z-[65] w-[84px] h-[84px] flex items-center justify-center"
          style={{
            left: f.startX - 42,
            top: f.startY - 42,
            transform: `translate3d(${f.dx}px, ${f.dy}px, 0) scale(0.76)`,
            transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div className="relative drop-shadow-[0_10px_8px_rgba(82,30,26,0.22)]">
            <IngredientArt id={f.id} size={82} state="clean" />
            <PaintedIcon
              name="sparkles"
              size={22}
              className="absolute -top-2 -right-1 drop-shadow"
            />
          </div>
        </div>
      ))}

      <div
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
        style={SCENE_LOCK_STYLE}
      >
        {/* LEFT slatted cream drying tray holds ONLY muddy items waiting to be washed */}
        <div
          className="pointer-events-none absolute left-[8.5%] top-[33%] w-[28.5%] h-[46%] flex flex-col items-center justify-center gap-3"
          aria-label="Sink Left Tray"
        >
          {dirtyItems.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
              {dirtyItems.map((item, idx) => {
                const def = INGREDIENTS[item.id];
                const prog = Math.max(0, Math.min(1, item.washProgress));
                const isScrubbing = scrubbingId === item.instanceId;
                const showHelper =
                  helperOn && session.waterOn && idx === 0 && !scrubbingId;
                return (
                  <div
                    key={item.instanceId}
                    className="relative flex flex-col items-center"
                  >
                    <DraggableProp
                      dropZoneRef={streamZoneRef}
                      hitPad={44}
                      liftScale={1.08}
                      onDragMoveInZone={(inside, x, y, pt) =>
                        handleScrubMove(item, inside, x, y, pt)
                      }
                      onDragEnd={() => {
                        setStreamGlow(false);
                        setScrubbingId(null);
                      }}
                      onDropInZone={() => {
                        if (!sessionRef.current.waterOn) {
                          audio.capyChirp('gentle');
                        } else if (prog < 1) {
                          audio.capyChirp('curious');
                        }
                      }}
                      ariaLabel={`Scrub muddy ${def.name} back and forth under the water`}
                    >
                      <div
                        className={`relative drop-shadow-[0_10px_6px_rgba(82,30,26,0.24)] w-[clamp(66px,15.5vh,100px)] h-[clamp(66px,15.5vh,100px)] flex items-center justify-center ${
                          isScrubbing ? 'anim-wash-bob' : ''
                        }`}
                      >
                        {/* Smooth continuous fade: clean layer underneath, muddy layer fades 1 -> 0 */}
                        <div
                          className="absolute inset-0 flex items-center justify-center [&>img]:!w-full [&>img]:!h-full"
                          style={{
                            opacity: Math.min(1, 0.15 + prog * 0.85),
                            transition: 'opacity 100ms linear',
                          }}
                        >
                          <IngredientArt id={item.id} size={96} state="clean" />
                        </div>
                        <div
                          className="absolute inset-0 flex items-center justify-center [&>img]:!w-full [&>img]:!h-full"
                          style={{
                            opacity: Math.max(0, 1 - prog),
                            transition: 'opacity 100ms linear',
                          }}
                        >
                          <IngredientArt id={item.id} size={96} state="dirty" />
                        </div>
                      </div>
                    </DraggableProp>

                    {/* Sleek subtle progress bar (NO giant thick yellow donut ring!) */}
                    {prog > 0.02 && prog < 1 && (
                      <div
                        className="mt-1.5 pointer-events-none w-[74px] h-[10px] rounded-full bg-[#FFF7EA]/92 border-[2px] border-[#521E1A]/80 overflow-hidden shadow-[0_2px_0_rgba(82,30,26,0.18)]"
                        role="progressbar"
                        aria-valuenow={Math.round(prog * 100)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Wash progress for ${def.name}`}
                      >
                        <div
                          className="h-full rounded-full transition-[width] duration-100 ease-out"
                          style={{
                            width: `${prog * 100}%`,
                            background: 'linear-gradient(90deg, #6CB8DF 0%, #86CC74 100%)',
                          }}
                        />
                      </div>
                    )}

                    {showHelper && (
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                        <HelperHand mode="drag" pathX={120} pathY={12} label="Scrub!" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Running hand-painted aqua water stream directly from chrome spout mouth */}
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
                  'radial-gradient(ellipse closest-side at 52% 52%, rgba(168,232,255,0.55) 0%, rgba(114,204,244,0.28) 58%, rgba(114,204,244,0) 100%)',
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

        {/* Sink basin scrub zone beneath faucet stream (clean, zero yellow ring!) */}
        <div
          ref={streamZoneRef}
          className={`pointer-events-none absolute left-[46%] top-[33%] w-[36%] h-[42%] flex items-center justify-center transition-transform ${
            streamGlow ? 'scale-[1.03]' : ''
          }`}
          aria-label="Sink Water Stream"
        >
          {scrubbingId && (
            <div className="pointer-events-none -mt-10">
              <HelperHand mode="scrub" />
            </div>
          )}
          {dirtyItems.length === 0 && flyingClean.length === 0 && (
            <PaintedIcon name="sparkles" size={46} className="drop-shadow anim-slice" />
          )}
        </div>

        {/* Sage-rimmed ceramic clean holding bowl (lower-right of sink counter) */}
        <div
          ref={cleanBowlRef}
          className={`pointer-events-none absolute right-[4.5%] bottom-[13%] w-[16%] h-[23%] flex items-center justify-center transition-transform duration-200 ${
            bowlPulse ? 'scale-110' : ''
          }`}
          aria-label="Clean Holding Bowl"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-[14%] right-[14%] h-[22%] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
            }}
          />
          <img
            src={PROPS_ASSETS.bowlSage}
            alt="Clean holding bowl"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_8px_6px_rgba(82,30,26,0.2)]"
          />
          <div
            className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center content-center pt-1 px-6"
            style={{
              clipPath: 'ellipse(38% 34% at 50% 44%)',
            }}
          >
            {sortedItems.map((item) => (
              <div
                key={item.instanceId}
                className="relative anim-slice -m-2 w-[42%] h-[42%] flex items-center justify-center"
              >
                <IngredientArt id={item.id} size={46} state="clean" />
                <PaintedIcon
                  name="sparkles"
                  size={13}
                  className="absolute -top-0.5 -right-0.5"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Rotatable coral-red rotary faucet KNOB seated cleanly on knobless deck plate */}
        <button
          type="button"
          onClick={handleToggleWater}
          className={`pointer-events-auto absolute left-[79.6%] top-[13.2%] w-[10.8%] h-[19.4%] min-w-[48px] min-h-[48px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
            !session.waterOn ? 'anim-target-pulse' : ''
          }`}
          aria-label={session.waterOn ? 'Turn coral faucet knob off' : 'Turn coral faucet knob on'}
        >
          <PaintedFaucetKnob turnedOn={session.waterOn} />
        </button>
        {!session.waterOn && (
          <div className="pointer-events-none absolute left-[82.6%] top-[31.5%]">
            <HelperHand mode="tap" label="Turn!" />
          </div>
        )}
      </div>
    </div>
  );
};
