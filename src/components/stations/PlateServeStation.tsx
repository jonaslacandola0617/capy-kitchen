import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTER_ASSETS, PROPS_ASSETS, UI_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import { plateIngredient, sprinkleGarnish } from '../../game/cookingEngine';
import {
  buildCuratedPlateItems,
  clampInsideSafePlate,
  getPlateLayerZ,
} from '../../game/plateLayout';
import type {
  CookingSessionState,
  DrizzleStroke,
  FinishedPlateSnapshot,
  PlatePlacedItem,
  SeasoningSpeck,
} from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import {
  buildDrizzlePoint,
  clampToPlateBounds,
  FinishedPlateCanvas,
  isInsidePlateBounds,
} from '../FinishedPlateCanvas';
import { HelperHand } from '../HelperHand';
import { PaintedBadge, PaintedIcon } from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

const SEASONING_COLORS = ['#567E3F', '#3F5E2B', '#C95E36', '#521E1A', '#F4D89D'] as const;

interface PlateServeStationProps {
  session: CookingSessionState;
  initialPlacedItems?: PlatePlacedItem[];
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState, snapshot: FinishedPlateSnapshot) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Fix Pass B Finish, Drizzle, Garnish & Serve station:
 * - Faint translucent ghost silhouettes mark every target slot inside the plate
 *   (rice/base beneath Sunny Egg yolk, zero overlapping piles, zero rim overflow).
 * - Clamps every placed item inside the safe inner plate ellipse with proper
 *   z-order (`rice/base` < `protein` < `veggies` < `egg`).
 * - Single-plating flow from Pass A stays untouched: cooked items arrive ready
 *   to drizzle, garnish, and slide straight to Chef Capybara!
 */
export const PlateServeStation: React.FC<PlateServeStationProps> = ({
  session,
  initialPlacedItems,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [capyGlow, setCapyGlow] = useState(false);
  const [drizzleStrokes, setDrizzleStrokes] = useState<DrizzleStroke[]>([]);
  const [seasoningSpecks, setSeasoningSpecks] = useState<SeasoningSpeck[]>([]);
  const [showIdleHint, setShowIdleHint] = useState(false);

  const plateStyle = session.recipe.plateStyle;
  const isBento = plateStyle === 'bento';

  // Curated non-overlapping target ghost slots (deterministic per recipe)
  const ghostSlots = useMemo<PlatePlacedItem[]>(
    () => buildCuratedPlateItems(session.items, plateStyle),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session.recipe.id]
  );

  // Enforce safe inner plate/bento clamping & proper layer z-order on any handed-in items
  const seededItems = useMemo<PlatePlacedItem[]>(() => {
    const source =
      initialPlacedItems && initialPlacedItems.length > 0
        ? initialPlacedItems
        : ghostSlots;
    return source
      .map((it, idx) => {
        const clamped = clampInsideSafePlate(it.xPct, it.yPct, plateStyle);
        return {
          ...it,
          xPct: Math.round(clamped.xPct),
          yPct: Math.round(clamped.yPct),
          z: getPlateLayerZ(it.id, idx),
        };
      })
      .sort((a, b) => a.z - b.z);
    // Seed once when entering the plate step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [placedItems] = useState<PlatePlacedItem[]>(seededItems);
  const plateZoneRef = useRef<HTMLDivElement | null>(null);
  const capyZoneRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const activeStrokeIdxRef = useRef<number | null>(null);
  const shakeAccumRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);

  const resetIdleTimer = () => {
    setShowIdleHint(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => setShowIdleHint(true), 2800);
  };

  useEffect(() => {
    let cur = sessionRef.current;
    let changed = false;
    for (const item of cur.items) {
      if (!item.plated) {
        const res = plateIngredient(cur, item.instanceId);
        if (res.changed) {
          cur = res.state;
          changed = true;
        }
      }
    }
    if (changed) {
      sessionRef.current = cur;
      onUpdateSession(cur);
    }
    resetIdleTimer();
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sauceColor =
    session.recipe.chapter === 'sweets' || session.recipe.chapter === 'drinks'
      ? '#E991A8'
      : session.recipe.chapter === 'breakfast'
      ? '#E89B42'
      : '#D96548';

  const sauceDrag = usePointerDrag<HTMLDivElement>({
    liftScale: 1.08,
    baseRotate: 148,
    touchOffsetY: -36,
    dropZoneRef: plateZoneRef,
    hitPad: 18,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
      activeStrokeIdxRef.current = null;
    },
    onDragMove: (pt: DragPoint) => {
      const box = plateZoneRef.current?.getBoundingClientRect();
      if (!box) return;
      const nx = (pt.x - box.left) / box.width;
      const ny = (pt.y - box.top) / box.height;
      if (!isInsidePlateBounds(nx, ny, plateStyle, 0.015)) {
        activeStrokeIdxRef.current = null;
        return;
      }

      const clamped = clampToPlateBounds(nx * 100, ny * 100, plateStyle);
      const newPt = buildDrizzlePoint(clamped.xPct, clamped.yPct, pt.dist);

      setDrizzleStrokes((prev) => {
        const activeIdx = activeStrokeIdxRef.current;
        if (activeIdx === null || !prev[activeIdx]) {
          activeStrokeIdxRef.current = prev.length;
          return [...prev, { color: sauceColor, points: [newPt] }];
        }
        const stroke = prev[activeIdx];
        const last = stroke.points[stroke.points.length - 1];
        if (last && Math.hypot(newPt.x - last.x, newPt.y - last.y) < 1.2) {
          return prev;
        }
        const next = prev.slice();
        next[activeIdx] = {
          ...stroke,
          points: [...stroke.points, newPt],
        };
        return next;
      });
      audio.playSauceSqueeze();
    },
    onDragEnd: () => {
      activeStrokeIdxRef.current = null;
    },
  });

  const garnishDrag = usePointerDrag<HTMLDivElement>({
    liftScale: 1.1,
    baseRotate: -12,
    touchOffsetY: -40,
    dropZoneRef: plateZoneRef,
    hitPad: 24,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside || pt.dist < 5) return;
      const box = plateZoneRef.current?.getBoundingClientRect();
      if (!box) return;
      shakeAccumRef.current += pt.dist;
      if (shakeAccumRef.current >= 22) {
        shakeAccumRef.current = 0;
        particlesRef.current?.burst('seasoning', pt.x, pt.y + 18, 2);
        audio.playShakeSeasoning();
        const cxPct = ((pt.x - box.left) / box.width) * 100;
        const cyPct = ((pt.y - box.top) / box.height) * 100;
        const batch: SeasoningSpeck[] = [];
        for (let i = 0; i < 4; i++) {
          const sx = cxPct + (Math.random() - 0.5) * 20;
          const sy = cyPct + (Math.random() - 0.5) * 16;
          if (isInsidePlateBounds(sx / 100, sy / 100, plateStyle, -0.02)) {
            batch.push({
              x: sx,
              y: sy,
              r: 1.4 + Math.random() * 1.4,
              color: SEASONING_COLORS[Math.floor(Math.random() * SEASONING_COLORS.length)],
            });
          }
        }
        if (batch.length > 0) {
          setSeasoningSpecks((prev) => [...prev.slice(-160), ...batch]);
        }
      }
    },
  });

  const servePlateDrag = usePointerDrag<HTMLDivElement>({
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
      if (!inside || !moved) return false;
      const res = sprinkleGarnish(sessionRef.current);
      const finalState = res.state;
      audio.playReadyChime();
      const box = capyZoneRef.current?.getBoundingClientRect();
      if (box) {
        particlesRef.current?.burst(
          'heart',
          box.left + box.width / 2,
          box.top + box.height / 2,
          5
        );
        particlesRef.current?.burst(
          'sparkle',
          box.left + box.width / 2,
          box.top + box.height / 2,
          5
        );
      }
      sessionRef.current = finalState;
      onUpdateSession(finalState);
      onStepCleared(finalState, {
        items: placedItems,
        drizzleStrokes,
        seasoningSpecks,
      });
      return true;
    },
  });

  const helperOn = showIdleHint || session.helperActive;
  const snapshot: FinishedPlateSnapshot = {
    items: placedItems,
    drizzleStrokes,
    seasoningSpecks,
  };

  return (
    <div
      className="w-full h-full flex items-center justify-around gap-3 sm:gap-8 px-3 sm:px-10"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* LEFT SIDE: Sauce Squeeze Bottle & Garnish Shaker */}
      <div className="relative shrink-0 flex flex-col items-center justify-center min-w-[132px] sm:min-w-[196px]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-3">
            <div
              ref={sauceDrag.ref}
              {...sauceDrag.handlers}
              style={{ transform: 'translate3d(0,0,0) rotate(148deg)', touchAction: 'none' }}
              className={`relative select-none ${
                sauceDrag.dragging
                  ? 'cursor-grabbing !z-[80]'
                  : 'cursor-grab anim-target-pulse'
              }`}
              role="img"
              aria-label="Drag sauce squeeze bottle across plate to drizzle"
            >
              <img
                src={PROPS_ASSETS.toolSauceBottle}
                alt="Sauce squeeze bottle"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-[74px] h-[104px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.24)]"
              />
            </div>

            <div
              ref={garnishDrag.ref}
              {...garnishDrag.handlers}
              style={{ transform: 'translate3d(0,0,0) rotate(-12deg)', touchAction: 'none' }}
              className={`relative select-none ${
                garnishDrag.dragging ? 'cursor-grabbing !z-[80]' : 'cursor-grab'
              }`}
              role="img"
              aria-label="Shake herb garnish over the plate"
            >
              <img
                src={PROPS_ASSETS.toolShaker}
                alt="Garnish shaker"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-[68px] h-[92px] object-contain pointer-events-none drop-shadow-[0_8px_6px_rgba(82,30,26,0.22)]"
              />
            </div>
          </div>
          {helperOn && drizzleStrokes.length === 0 && !sauceDrag.dragging && (
            <HelperHand mode="drag" pathX={130} pathY={0} label="Drizzle!" />
          )}
        </div>
      </div>

      {/* CENTER: Finished Plate Canvas with faint ghost silhouettes + non-overlapping z-order */}
      <div
        ref={servePlateDrag.ref}
        {...servePlateDrag.handlers}
        style={{ touchAction: 'none' }}
        className={`relative flex items-center justify-center ${
          servePlateDrag.dragging ? 'cursor-grabbing z-[70]' : 'cursor-grab'
        }`}
        aria-label="Slide finished plate to Chef Capybara"
      >
        <div
          ref={plateZoneRef}
          className="relative flex items-center justify-center w-[min(56vh,340px)] h-[min(56vh,340px)] min-w-[190px] min-h-[190px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6%] left-[12%] right-[12%] h-[14%] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
            }}
          />
          <FinishedPlateCanvas
            snapshot={snapshot}
            plateStyle={plateStyle}
            ghostSlots={ghostSlots}
            itemSize={isBento ? 58 : 74}
          />
        </div>

        {helperOn && drizzleStrokes.length > 0 && !servePlateDrag.dragging && (
          <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
            <HelperHand mode="drag" pathX={160} pathY={0} label="Serve!" />
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Chef Capybara Serve Slide Target */}
      <div
        ref={capyZoneRef}
        className={`relative shrink-0 flex flex-col items-center justify-center transition-transform ${
          capyGlow ? 'scale-110' : 'anim-target-pulse'
        }`}
        aria-label="Slide plate here to serve Chef Capybara"
      >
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
        <img
          src={UI_ASSETS.iconHeart}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute -top-2 -right-1 w-8 h-8 object-contain drop-shadow"
        />
        <div className="mt-1 flex items-center gap-1">
          <PaintedIcon name="sparkles" size={18} />
          <span className="font-[var(--font-display)] text-sm sm:text-base font-bold text-[#521E1A]">
            Serve!
          </span>
        </div>
      </div>
    </div>
  );
};
