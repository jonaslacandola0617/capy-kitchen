import React, { useEffect, useRef, useState } from 'react';
import { ASSETS, CHARACTER_ASSETS, PROPS_ASSETS, UI_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import { plateIngredient, sprinkleGarnish } from '../../game/cookingEngine';
import { INGREDIENTS } from '../../game/ingredients';
import type { CookingSessionState, StepItemState } from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import {
  PaintedBadge,
  PaintedGuideRing,
  PaintedIcon,
} from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';
import { TransparentImg } from '../TransparentImg';

interface PlacedSpot {
  xPct: number;
  yPct: number;
  z: number;
}

interface PlateServeStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Phase 4 tactile Free Plate & Serve station:
 * - Free open plate canvas: drag and stack finished ingredients ANYWHERE on the plate.
 * - Squeeze sauce bottle paints a smooth soft-edged matte drizzle path directly across the dish.
 * - Herb/sesame shaker scatters painted seasoning/garnish stickers.
 * - Slide the finished plate toward Chef Capybara to serve (zero button shortcut!).
 */
export const PlateServeStation: React.FC<PlateServeStationProps> = ({
  session,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [plateGlow, setPlateGlow] = useState(false);
  const [capyGlow, setCapyGlow] = useState(false);
  const [placedSpots, setPlacedSpots] = useState<Record<string, PlacedSpot>>({});
  const [drizzlePaths, setDrizzlePaths] = useState<string[]>([]);
  const [garnished, setGarnished] = useState(false);
  const [showIdleHint, setShowIdleHint] = useState(false);

  const plateZoneRef = useRef<HTMLDivElement | null>(null);
  const capyZoneRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const activePathRef = useRef<string[]>([]);
  const zCounterRef = useRef(10);
  const shakeAccumRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);

  const resetIdleTimer = () => {
    setShowIdleHint(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => setShowIdleHint(true), 3000);
  };

  useEffect(() => {
    resetIdleTimer();
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  const unplated = session.items.filter((i) => !i.plated);
  const plated = session.items.filter((i) => i.plated);
  const allPlated = unplated.length === 0;

  const handleDropIngredientOnPlate = (item: StepItemState, clientX?: number, clientY?: number) => {
    audio.unlock();
    resetIdleTimer();
    const box = plateZoneRef.current?.getBoundingClientRect();
    let xPct = 50 + (Math.random() - 0.5) * 26;
    let yPct = 48 + (Math.random() - 0.5) * 24;
    if (box && typeof clientX === 'number' && typeof clientY === 'number') {
      const rx = ((clientX - box.left) / box.width) * 100;
      const ry = ((clientY - box.top) / box.height) * 100;
      // Keep gently inside the scalloped rim, with soft magnet near dead-center
      const clampedX = Math.max(20, Math.min(80, rx));
      const clampedY = Math.max(20, Math.min(78, ry));
      xPct = Math.abs(clampedX - 50) < 6 ? 50 : clampedX;
      yPct = Math.abs(clampedY - 50) < 6 ? 50 : clampedY;
    }
    zCounterRef.current += 1;
    setPlacedSpots((prev) => ({
      ...prev,
      [item.instanceId]: { xPct, yPct, z: zCounterRef.current },
    }));

    const res = plateIngredient(sessionRef.current, item.instanceId);
    if (res.changed) {
      sessionRef.current = res.state;
      onUpdateSession(res.state);
      audio.playPick();
      if (box) {
        particlesRef.current?.burst('sparkle', clientX ?? box.left + box.width / 2, clientY ?? box.top + box.height / 2, 3);
      }
      audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    }
    setPlateGlow(false);
  };

  // Pointer-drawn squeeze sauce drizzle stream strictly across the plate
  const sauceDrag = usePointerDrag<HTMLDivElement>({
    disabled: !allPlated,
    liftScale: 1.08,
    baseRotate: 148,
    touchOffsetY: -36,
    dropZoneRef: plateZoneRef,
    hitPad: 32,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
      activePathRef.current = [];
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside || !allPlated) return;
      const box = plateZoneRef.current?.getBoundingClientRect();
      if (!box) return;
      const nx = ((pt.x - box.left) / box.width) * 100;
      const ny = ((pt.y - box.top) / box.height) * 100;
      const prev = activePathRef.current;
      if (prev.length === 0) {
        prev.push(`M ${nx.toFixed(1)} ${ny.toFixed(1)}`);
      } else {
        prev.push(`L ${nx.toFixed(1)} ${ny.toFixed(1)}`);
      }
      const dStr = prev.join(' ');
      setDrizzlePaths((paths) => {
        if (prev.length === 1) return [...paths, dStr];
        const copy = [...paths];
        copy[copy.length - 1] = dStr;
        return copy;
      });
      audio.playOilGlug();
    },
    onDragEnd: () => {
      activePathRef.current = [];
    },
  });

  // Herb / sesame garnish shaker
  const garnishDrag = usePointerDrag<HTMLDivElement>({
    disabled: !allPlated,
    liftScale: 1.1,
    baseRotate: -12,
    touchOffsetY: -40,
    dropZoneRef: plateZoneRef,
    hitPad: 36,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside || !allPlated || pt.dist < 5) return;
      shakeAccumRef.current += pt.dist;
      if (shakeAccumRef.current >= 26) {
        shakeAccumRef.current = 0;
        particlesRef.current?.burst('seasoning', pt.x, pt.y + 18, 2);
        audio.playShakeSeasoning();
        setGarnished(true);
      }
    },
  });

  // Slide finished plate toward Chef Capybara target to serve!
  const servePlateDrag = usePointerDrag<HTMLDivElement>({
    disabled: !allPlated,
    liftScale: 1.05,
    baseRotate: 0,
    touchOffsetY: -20,
    dropZoneRef: capyZoneRef,
    hitPad: 50,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (_pt, inside) => setCapyGlow(inside),
    onDragEnd: (_pt, inside, moved) => {
      setCapyGlow(false);
      if (!inside || !moved || !allPlated) return false;
      const res = sprinkleGarnish(sessionRef.current);
      const finalState = res.state;
      audio.playReadyChime();
      const box = capyZoneRef.current?.getBoundingClientRect();
      if (box) {
        particlesRef.current?.burst('heart', box.left + box.width / 2, box.top + box.height / 2, 5);
        particlesRef.current?.burst('sparkle', box.left + box.width / 2, box.top + box.height / 2, 5);
      }
      sessionRef.current = finalState;
      onUpdateSession(finalState);
      onStepCleared(finalState);
      return true;
    },
  });

  const helperOn = showIdleHint || session.helperActive;

  return (
    <div
      className="w-full h-full flex items-center justify-around gap-3 sm:gap-8 px-3 sm:px-10"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* LEFT SIDE: Free ingredients to drag onto plate, OR sauce bottle & garnish shaker once plated */}
      <div className="relative shrink-0 flex flex-col items-center justify-center min-w-[132px] sm:min-w-[200px]">
        {!allPlated ? (
          <div className="flex flex-wrap items-center justify-center gap-3 max-w-[240px]">
            {unplated.map((item, idx) => {
              const def = INGREDIENTS[item.id];
              return (
                <div key={item.instanceId} className="relative flex flex-col items-center">
                  <DraggableProp
                    dropZoneRef={plateZoneRef}
                    hitPad={38}
                    onDropInZone={() => undefined}
                    onTap={() => handleDropIngredientOnPlate(item)}
                    onDragEnd={(pt, inside, moved) => {
                      if (inside && moved) {
                        handleDropIngredientOnPlate(item, pt.x, pt.y);
                      }
                    }}
                    onDragMoveInZone={(inside) => setPlateGlow(inside)}
                    ariaLabel={`Drag cooked ${def.name} onto the serving plate`}
                  >
                    <div className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.26)]">
                      <IngredientArt
                        id={item.id}
                        state={item.id === 'egg' ? 'cooked' : def.prepAction === 'chop' ? 'chopped' : 'cooked'}
                        size={86}
                      />
                    </div>
                  </DraggableProp>
                  {helperOn && idx === 0 && (
                    <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                      <HelperHand mode="drag" pathX={120} pathY={0} label="Place!" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-3">
              <div
                ref={sauceDrag.ref}
                {...sauceDrag.handlers}
                style={{ transform: 'translate3d(0,0,0) rotate(148deg)', touchAction: 'none' }}
                className={`select-none ${sauceDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'}`}
                role="img"
                aria-label="Drag sauce squeeze bottle across plate to drizzle"
              >
                <img
                  src={PROPS_ASSETS.toolSauceBottle}
                  alt="Sauce squeeze bottle"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-[74px] h-[106px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.26)]"
                />
              </div>

              <div
                ref={garnishDrag.ref}
                {...garnishDrag.handlers}
                style={{ transform: 'translate3d(0,0,0) rotate(-12deg)', touchAction: 'none' }}
                className={`select-none ${garnishDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'}`}
                role="img"
                aria-label="Shake herb garnish over the plate"
              >
                <img
                  src={PROPS_ASSETS.toolShaker}
                  alt="Garnish shaker"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-[70px] h-[94px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.24)]"
                />
              </div>
            </div>
            {helperOn && drizzlePaths.length === 0 && (
              <HelperHand mode="drag" pathX={130} pathY={0} label="Drizzle!" />
            )}
          </div>
        )}
      </div>

      {/* CENTER: Free Open Serving Plate Canvas (NO wrapped flex-box grid!) */}
      <div
        ref={servePlateDrag.ref}
        {...(allPlated ? servePlateDrag.handlers : {})}
        style={{ touchAction: allPlated ? 'none' : undefined }}
        className={`relative flex items-center justify-center ${
          allPlated
            ? servePlateDrag.dragging
              ? 'cursor-grabbing z-[60]'
              : 'cursor-grab'
            : ''
        }`}
        aria-label={allPlated ? 'Slide finished plate to Chef Capybara' : 'Serving plate'}
      >
        <div
          ref={plateZoneRef}
          className={`relative flex items-center justify-center w-[min(56vh,340px)] h-[min(56vh,340px)] min-w-[180px] min-h-[180px] transition-transform ${
            plateGlow ? 'scale-[1.04]' : ''
          }`}
        >
          {plateGlow && (
            <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
          )}
          <TransparentImg
            src={ASSETS.servingPlate}
            alt="Scalloped serving plate"
            className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_10px_rgba(82,30,26,0.26)]"
          />

          {/* Freely stacked plated ingredients at their exact dropped coordinates */}
          {plated.map((item) => {
            const spot = placedSpots[item.instanceId] ?? { xPct: 50, yPct: 50, z: 10 };
            return (
              <div
                key={item.instanceId}
                className="pointer-events-none absolute anim-slice drop-shadow-[0_6px_4px_rgba(82,30,26,0.24)]"
                style={{
                  left: `${spot.xPct}%`,
                  top: `${spot.yPct}%`,
                  zIndex: spot.z,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <IngredientArt
                  id={item.id}
                  state={item.id === 'egg' ? 'cooked' : INGREDIENTS[item.id].prepAction === 'chop' ? 'chopped' : 'cooked'}
                  size={86}
                />
              </div>
            );
          })}

          {/* Soft-edged matte garnish cluster when shaker was used */}
          {garnished && (
            <img
              src={PROPS_ASSETS.fxSeasoning}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute left-[28%] top-[28%] w-[44%] h-[44%] object-contain z-40 opacity-90"
            />
          )}

          {/* Lightweight SVG stroke overlay strictly for user-squeezed matte sauce drizzle */}
          {drizzlePaths.length > 0 && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 w-full h-full z-50"
              aria-hidden="true"
            >
              {drizzlePaths.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke="#D96548"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                />
              ))}
            </svg>
          )}
        </div>

        {allPlated && helperOn && !servePlateDrag.dragging && (
          <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
            <HelperHand mode="drag" pathX={160} pathY={0} label="Serve!" />
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Chef Capybara Serve Slide Target */}
      <div
        ref={capyZoneRef}
        className={`relative shrink-0 flex flex-col items-center justify-center transition-transform ${
          capyGlow ? 'scale-112' : allPlated ? 'anim-float' : 'opacity-65'
        }`}
        aria-label="Slide plate here to serve Chef Capybara"
      >
        {(capyGlow || allPlated) && (
          <PaintedGuideRing className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]" />
        )}
        <PaintedBadge variant="avatar" className="w-28 h-28 sm:w-36 sm:h-36 p-2">
          <span className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
            <img
              src={capyGlow ? CHARACTER_ASSETS.capyMunch : CHARACTER_ASSETS.capyHappy}
              alt="Chef Capybara waiting for the finished dish"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-contain scale-110 translate-y-1 select-none pointer-events-none"
            />
          </span>
        </PaintedBadge>
        {allPlated && (
          <img
            src={UI_ASSETS.iconHeart}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute -top-2 -right-1 w-9 h-9 object-contain drop-shadow"
          />
        )}
        <div className="mt-1 flex items-center gap-1">
          <PaintedIcon name="sparkles" size={18} />
          <span className="font-[var(--font-display)] text-sm sm:text-base font-bold text-[#521E1A]">
            Slide to Capy!
          </span>
        </div>
      </div>
    </div>
  );
};
