import React, { useEffect, useRef, useState } from 'react';
import { PROPS_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import { placeCleanItem, toggleWater, washIngredient } from '../../game/cookingEngine';
import { INGREDIENTS } from '../../game/ingredients';
import type { CookingSessionState, StepItemState } from '../../game/types';
import type { DragPoint } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import {
  PaintedFaucetKnob,
  PaintedGuideRing,
  PaintedIcon,
  PaintedProgressBar,
  PaintedWaterStream,
} from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

const SCENE_LOCK_STYLE: React.CSSProperties = {
  width: 'max(100vw, calc(100dvh * 16 / 9))',
  height: 'max(100dvh, calc(100vw * 9 / 16))',
};

interface WashStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Phase 3 tactile Wash Station:
 * - Clean knobless sink background + interactive rotatable coral faucet knob (ON/OFF).
 * - Continuous back-and-forth scrubbing under running water spawns foam & droplet stickers,
 *   fades dirt smoothly, fills PaintedProgressBar, and plays soft swish audio + water loop.
 * - Freshly washed items must be dragged to the sage-rimmed clean ceramic holding bowl.
 */
export const WashStation: React.FC<WashStationProps> = ({
  session,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [streamGlow, setStreamGlow] = useState(false);
  const [bowlGlow, setBowlGlow] = useState(false);
  const [scrubbingId, setScrubbingId] = useState<string | null>(null);
  const [showIdleHint, setShowIdleHint] = useState(false);

  const streamZoneRef = useRef<HTMLDivElement | null>(null);
  const cleanBowlRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Track continuous scrub distance per item inside the water stream without spamming React updates
  const scrubAccumRef = useRef<Record<string, number>>({});
  const fxAccumRef = useRef<Record<string, number>>({});
  const idleTimerRef = useRef<number | null>(null);

  const resetIdleTimer = () => {
    setShowIdleHint(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setShowIdleHint(true);
    }, 3000);
  };

  // Start / stop continuous filtered water noise loop cleanly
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
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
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

    // Emit matte foam & droplet stickers proportionally to pointer motion
    fxAccumRef.current[item.instanceId] = (fxAccumRef.current[item.instanceId] ?? 0) + pt.dist;
    if (fxAccumRef.current[item.instanceId] >= 26) {
      fxAccumRef.current[item.instanceId] = 0;
      particlesRef.current?.burst('foam', x, y, 2);
      if (Math.random() > 0.35) {
        particlesRef.current?.burst('droplet', x, y, 1);
      }
      audio.playScrubSwish(pt.dist / 10);
    }

    // Require genuine back-and-forth scrubbing distance (~360px total to reach 100%)
    scrubAccumRef.current[item.instanceId] =
      (scrubAccumRef.current[item.instanceId] ?? 0) + pt.dist;
    if (scrubAccumRef.current[item.instanceId] >= 28) {
      const consumed = scrubAccumRef.current[item.instanceId];
      scrubAccumRef.current[item.instanceId] = 0;
      const delta = consumed / 340;
      const res = washIngredient(current, item.instanceId, delta);
      if (res.changed) {
        sessionRef.current = res.state;
        onUpdateSession(res.state);
        if (res.cleanedNow) {
          audio.playWashClean();
          particlesRef.current?.burst('sparkle', x, y, 6);
          particlesRef.current?.burst('foam', x, y, 3);
          audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
          setScrubbingId(null);
          setStreamGlow(false);
        }
      }
    }
  };

  const handlePlaceClean = (item: StepItemState, x?: number, y?: number) => {
    audio.unlock();
    resetIdleTimer();
    const res = placeCleanItem(sessionRef.current, item.instanceId);
    if (!res.changed) return;
    audio.playPick();
    setBowlGlow(false);
    const bowlBox = cleanBowlRef.current?.getBoundingClientRect();
    const px = x ?? (bowlBox ? bowlBox.left + bowlBox.width / 2 : window.innerWidth * 0.8);
    const py = y ?? (bowlBox ? bowlBox.top + bowlBox.height / 2 : window.innerHeight * 0.6);
    particlesRef.current?.burst('sparkle', px, py, 4);
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) {
      audio.stopWaterLoop();
      onStepCleared(res.state);
    }
  };

  const washableItems = session.items.filter((i) => INGREDIENTS[i.id].needsWash);
  const dirtyItems = washableItems.filter((i) => !i.washed);
  const cleanWaitingItems = washableItems.filter((i) => i.washed && !i.washPlaced);
  const sortedItems = washableItems.filter((i) => i.washed && i.washPlaced);
  const helperOn = showIdleHint || session.helperActive;

  return (
    <div className="relative w-full h-full" onClick={onStageMistake}>
      <ParticleLayer ref={particlesRef} />

      <div
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
        style={SCENE_LOCK_STYLE}
      >
        {/* LEFT slatted cream drying tray holds muddy items + clean waiting items */}
        <div
          className="pointer-events-none absolute left-[8.5%] top-[33%] w-[28.5%] h-[46%] flex flex-col items-center justify-center gap-2 sm:gap-3"
          aria-label="Sink Left Tray"
        >
          {dirtyItems.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {dirtyItems.map((item, idx) => {
                const def = INGREDIENTS[item.id];
                const prog = Math.max(0, Math.min(1, item.washProgress));
                const showHelper =
                  helperOn &&
                  session.waterOn &&
                  idx === 0 &&
                  !scrubbingId;
                return (
                  <div
                    key={item.instanceId}
                    className="relative flex flex-col items-center"
                  >
                    <DraggableProp
                      dropZoneRef={streamZoneRef}
                      hitPad={42}
                      liftScale={1.08}
                      onDragMoveInZone={(inside, x, y, pt) =>
                        handleScrubMove(item, inside, x, y, pt)
                      }
                      onDragEnd={() => {
                        setStreamGlow(false);
                        setScrubbingId(null);
                      }}
                      onDropInZone={() => {
                        // Never auto-clean on a single drop! Just gentle chirp if still muddy.
                        if (!sessionRef.current.waterOn) {
                          audio.capyChirp('gentle');
                          audio.speak('Turn on the water knob first!', { chirp: 'gentle' });
                        } else if (prog < 1) {
                          audio.capyChirp('curious');
                          audio.speak('Scrub back and forth under the water!', { chirp: 'curious' });
                        }
                      }}
                      ariaLabel={`Scrub muddy ${def.name} back and forth under the water`}
                    >
                      <div className="relative drop-shadow-[0_10px_6px_rgba(82,30,26,0.28)] w-[clamp(64px,15vh,98px)] h-[clamp(64px,15vh,98px)] flex items-center justify-center">
                        {/* Smooth cross-fade from dirty -> clean sprite as scrub progresses */}
                        <div
                          className="absolute inset-0 flex items-center justify-center [&>img]:!w-full [&>img]:!h-full"
                          style={{ opacity: 1 - prog * 0.85 }}
                        >
                          <IngredientArt id={item.id} size={96} state="dirty" />
                        </div>
                        <div
                          className="absolute inset-0 flex items-center justify-center [&>img]:!w-full [&>img]:!h-full"
                          style={{ opacity: prog }}
                        >
                          <IngredientArt id={item.id} size={96} state="clean" />
                        </div>
                      </div>
                    </DraggableProp>

                    {/* Matte progress bar only visible once scrubbing starts */}
                    {prog > 0.02 && prog < 1 && (
                      <div className="mt-1 pointer-events-none">
                        <PaintedProgressBar
                          value={prog}
                          variant="sage"
                          className="w-[78px] h-[18px]"
                          ariaLabel={`Wash progress for ${def.name}`}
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

          {cleanWaitingItems.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {cleanWaitingItems.map((item, idx) => {
                const def = INGREDIENTS[item.id];
                const showCleanHelper = helperOn && dirtyItems.length === 0 && idx === 0;
                return (
                  <div key={item.instanceId} className="relative flex flex-col items-center">
                    <DraggableProp
                      dropZoneRef={cleanBowlRef}
                      hitPad={42}
                      liftScale={1.1}
                      onDragMoveInZone={(inside) => setBowlGlow(inside)}
                      onDropInZone={() => handlePlaceClean(item)}
                      onDragEnd={(_pt, inside) => {
                        setBowlGlow(false);
                        if (inside) return;
                      }}
                      ariaLabel={`Drag clean ${def.name} into the holding bowl`}
                    >
                      <div className="relative anim-slice drop-shadow-[0_8px_5px_rgba(82,30,26,0.24)] w-[clamp(58px,13vh,88px)] h-[clamp(58px,13vh,88px)] flex items-center justify-center [&>img]:!w-full [&>img]:!h-full">
                        <IngredientArt id={item.id} size={86} state="clean" />
                        <PaintedIcon
                          name="sparkles"
                          size={22}
                          className="absolute -top-1 -right-1 drop-shadow"
                        />
                      </div>
                    </DraggableProp>
                    {showCleanHelper && (
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                        <HelperHand mode="drag" pathX={160} pathY={14} label="Bowl!" />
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

        {/* Sink basin scrub zone beneath faucet stream */}
        <div
          ref={streamZoneRef}
          className="pointer-events-none absolute left-[46%] top-[33%] w-[36%] h-[42%] flex items-center justify-center"
          aria-label="Sink Water Stream"
        >
          {streamGlow && (
            <PaintedGuideRing className="absolute inset-0 w-full h-full" />
          )}
          {scrubbingId && (
            <div className="pointer-events-none -mt-8">
              <HelperHand mode="scrub" />
            </div>
          )}
          {dirtyItems.length === 0 && cleanWaitingItems.length === 0 && (
            <PaintedIcon name="sparkles" size={50} className="drop-shadow anim-slice" />
          )}
        </div>

        {/* Sage-rimmed ceramic clean holding bowl (lower-right of sink counter) */}
        <div
          ref={cleanBowlRef}
          className={`pointer-events-none absolute right-[4.5%] bottom-[13%] w-[16%] h-[23%] flex items-center justify-center transition-transform ${
            bowlGlow ? 'scale-108' : ''
          }`}
          aria-label="Clean Holding Bowl"
        >
          {(bowlGlow || (cleanWaitingItems.length > 0 && dirtyItems.length === 0)) && (
            <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
          )}
          <img
            src={PROPS_ASSETS.bowlSage}
            alt="Clean holding bowl"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.24)]"
          />
          <div className="absolute inset-0 flex flex-wrap items-center justify-center -mt-3 px-3">
            {sortedItems.map((item) => (
              <div
                key={item.instanceId}
                className="relative anim-slice -m-3 w-[44%] h-[44%] flex items-center justify-center"
              >
                <IngredientArt id={item.id} size={58} state="clean" />
                <PaintedIcon
                  name="sparkles"
                  size={16}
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
          className="pointer-events-auto absolute left-[79.6%] top-[13.2%] w-[10.8%] h-[19.4%] min-w-[48px] min-h-[48px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
          aria-label={session.waterOn ? 'Turn coral faucet knob off' : 'Turn coral faucet knob on'}
        >
          <PaintedFaucetKnob turnedOn={session.waterOn} />
          {!session.waterOn && (
            <PaintedGuideRing className="absolute -inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)]" />
          )}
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
