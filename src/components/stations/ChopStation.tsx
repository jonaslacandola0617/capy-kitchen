import React, { useEffect, useRef, useState } from 'react';
import { ASSETS, PROPS_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import {
  chopIngredient,
  clearScrapInPlace,
  getActiveChopItem,
  needsPeel,
  peelIngredient,
  placeItemOnBoard,
  placeKnifeOnBoard,
  placePrepItem,
} from '../../game/cookingEngine';
import { INGREDIENTS } from '../../game/ingredients';
import type { CookingSessionState, IngredientId } from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import { CompostBinArt, KnifeArt } from '../KitchenProps';
import { PaintedIcon } from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

interface ChopStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

const BOWL_RIM_CYCLE = [
  PROPS_ASSETS.bowlSage,
  PROPS_ASSETS.bowlBlush,
  PROPS_ASSETS.bowlButter,
  PROPS_ASSETS.bowlSky,
] as const;

function segmentsCross(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

/**
 * Keeps the INTACT whole food sprite on the cutting board and physically splits
 * it into slice-by-slice clip-path segments so octopus sausage keeps its eyes &
 * legs, salmon keeps its grain, and starfruit keeps its full body from whole -> sliced!
 */
const SlicedFoodSprite: React.FC<{
  id: IngredientId;
  size: number;
  chopsDone: number;
  chopsNeeded: number;
  peelFilter?: string;
}> = ({ id, size, chopsDone, chopsNeeded, peelFilter }) => {
  const sliceCount = Math.max(2, chopsNeeded + 1);
  // First cut starts at right boundary (sliceCount - 1), working left cleanly
  const cutsMade = Math.min(chopsDone, sliceCount - 1);

  return (
    <div
      className="relative select-none pointer-events-none"
      style={{
        width: size,
        height: size,
        filter: peelFilter,
      }}
    >
      {Array.from({ length: sliceCount }).map((_, idx) => {
        const leftPct = (idx / sliceCount) * 100;
        const rightPct = ((sliceCount - 1 - idx) / sliceCount) * 100;
        // Calculate how many completed cuts sit to the left of this slice
        const firstCutBoundary = sliceCount - cutsMade;
        const isDetachedRight = idx >= firstCutBoundary;
        const separationRank = isDetachedRight ? idx - firstCutBoundary + 1 : 0;
        const tx = isDetachedRight ? separationRank * 13 : cutsMade > 0 ? -cutsMade * 3 : 0;
        const ty = isDetachedRight ? (idx % 2 === 0 ? -3 : 3) : 0;
        const rot = isDetachedRight ? separationRank * 3.8 : 0;

        return (
          <div
            key={idx}
            className="absolute inset-0 flex items-center justify-center drop-shadow-[0_7px_4px_rgba(82,30,26,0.22)]"
            style={{
              clipPath: `inset(0% ${rightPct.toFixed(2)}% 0% ${leftPct.toFixed(2)}%)`,
              transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`,
              transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <IngredientArt id={id} size={size} state="raw" />
          </div>
        );
      })}
    </div>
  );
};

/**
 * Fix Pass B tactile Chop & Prep Station:
 * - True slice-by-slice physical separation on the intact whole sprite (never
 *   morphs octopus sausage into a plain cylinder, salmon into cubes, or loses half
 *   a starfruit!). Only swaps to the neat prepped pile inside the holding bowl.
 * - Soft matte rounded juice drops, tiny translucent leaf flecks, and smooth
 *   curling peel ribbons (ZERO blocky square pixel confetti!).
 * - Scrap bin lid flaps open on drag-over and snaps shut with a cute bounce + thud.
 */
export const ChopStation: React.FC<ChopStationProps> = ({
  session,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [boardGlow, setBoardGlow] = useState(false);
  const [binGlow, setBinGlow] = useState(false);
  const [bowlGlow, setBowlGlow] = useState(false);
  const [binSnap, setBinSnap] = useState(false);
  const [hopId, setHopId] = useState<string | null>(null);
  const [showIdleHint, setShowIdleHint] = useState(false);

  const boardZoneRef = useRef<HTMLDivElement | null>(null);
  const foodBoxRef = useRef<HTMLDivElement | null>(null);
  const binZoneRef = useRef<HTMLDivElement | null>(null);
  const prepBowlRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const peelAccumRef = useRef(0);
  const peelFxAccumRef = useRef(0);
  const cutCooldownRef = useRef(0);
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

  const activeItem = getActiveChopItem(session);
  const activeDef = activeItem ? INGREDIENTS[activeItem.id] : null;
  const choppableItems = session.items.filter((i) => INGREDIENTS[i.id].prepAction === 'chop');
  const activeIndex = activeItem
    ? Math.max(0, choppableItems.findIndex((i) => i.instanceId === activeItem.instanceId))
    : 0;
  const targetBowlSrc = BOWL_RIM_CYCLE[activeIndex % BOWL_RIM_CYCLE.length];
  const preppedItems = choppableItems.filter((i) => i.prepPlaced);

  const isOnBoard = Boolean(activeItem?.boardPlaced);
  const isPeelable = Boolean(activeItem && needsPeel(activeItem.id));
  const isPeeled = Boolean(activeItem && (!isPeelable || activeItem.peeled));
  const peelProgress = activeItem?.peelProgress ?? 0;
  const isCutFinished = activeItem
    ? activeItem.chopsDone >= activeItem.chopsNeeded
    : false;
  const showActiveScrap = Boolean(
    activeItem && activeDef?.hasScrap && isCutFinished && !activeItem.scrapCleared
  );
  const cutsRemaining = activeItem
    ? Math.max(0, activeItem.chopsNeeded - activeItem.chopsDone)
    : 0;

  const sliceCount = activeItem ? Math.max(2, activeItem.chopsNeeded + 1) : 3;
  // Next dashed vertical cut line moves right -> left matching the physical slice bands
  const nextCutIdx = activeItem ? Math.max(1, sliceCount - 1 - activeItem.chopsDone) : 1;
  const nextLinePct = nextCutIdx / sliceCount;

  const ensureKnifeReady = (cur: CookingSessionState) => {
    if (cur.knifeReady) return cur;
    return placeKnifeOnBoard(cur).state;
  };

  // Draggable Y-Peeler emitting smooth curling peel ribbons
  const peelerDrag = usePointerDrag<HTMLDivElement>({
    disabled: !isOnBoard || isPeeled,
    liftScale: 1.12,
    baseRotate: -12,
    touchOffsetY: -44,
    dropZoneRef: foodBoxRef,
    hitPad: 38,
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside) return;
      const cur = sessionRef.current;
      const act = getActiveChopItem(cur);
      if (!act || !act.boardPlaced || act.peeled || !needsPeel(act.id)) return;
      resetIdleTimer();
      const def = INGREDIENTS[act.id];

      peelFxAccumRef.current += pt.dist;
      if (peelFxAccumRef.current >= 24) {
        peelFxAccumRef.current = 0;
        particlesRef.current?.burst('peel', pt.x, pt.y, 1, def.primaryColor);
        audio.playPeelScrape();
      }

      peelAccumRef.current += pt.dist;
      if (peelAccumRef.current >= 24) {
        const consumed = peelAccumRef.current;
        peelAccumRef.current = 0;
        const res = peelIngredient(cur, act.instanceId, consumed / 230);
        if (res.changed) {
          sessionRef.current = res.state;
          onUpdateSession(res.state);
          if (res.peeledNow) {
            audio.playWashClean();
            particlesRef.current?.burst('sparkle', pt.x, pt.y, 5);
            particlesRef.current?.burst('peel', pt.x, pt.y, 3, def.primaryColor);
          }
        }
      }
    },
  });

  // Draggable Knife checking real 2D segment crossing along the active slice guide
  const knifeDrag = usePointerDrag<HTMLDivElement>({
    disabled: !isOnBoard || !isPeeled || isCutFinished,
    liftScale: 1.1,
    baseRotate: -18,
    touchOffsetY: -50,
    dropZoneRef: foodBoxRef,
    hitPad: 44,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint) => {
      const now = performance.now();
      if (now < cutCooldownRef.current) return;
      const box = foodBoxRef.current?.getBoundingClientRect();
      if (!box) return;
      const cur = sessionRef.current;
      const act = getActiveChopItem(cur);
      if (!act || !act.boardPlaced || act.chopsDone >= act.chopsNeeded) return;
      if (needsPeel(act.id) && !act.peeled) return;

      const total = Math.max(2, act.chopsNeeded + 1);
      const cutIdx = Math.max(1, total - 1 - act.chopsDone);
      const lx = box.left + box.width * (cutIdx / total);
      const lyTop = box.top + box.height * 0.1;
      const lyBot = box.top + box.height * 0.9;

      const crossed = segmentsCross(
        pt.prevX,
        pt.prevY,
        pt.x,
        pt.y,
        lx,
        lyTop,
        lx,
        lyBot
      );
      const slashedThrough =
        pt.dist > 12 &&
        pt.x >= box.left - 8 &&
        pt.x <= box.right + 8 &&
        pt.y >= box.top &&
        pt.y <= box.bottom &&
        ((pt.prevY < box.top + box.height * 0.45 && pt.y >= box.top + box.height * 0.55) ||
          (pt.prevY > box.top + box.height * 0.55 && pt.y <= box.top + box.height * 0.45));

      if (!crossed && !slashedThrough) return;

      cutCooldownRef.current = now + 260;
      resetIdleTimer();
      const ready = ensureKnifeReady(cur);
      const res = chopIngredient(ready, act.instanceId);
      if (!res.changed) return;

      const def = INGREDIENTS[act.id];
      audio.playChop();
      setHopId(act.instanceId);
      window.setTimeout(() => setHopId(null), 280);

      // Soft matte rounded juice drops + tiny translucent leaf flecks (NO square confetti!)
      const midY = box.top + box.height * 0.52;
      particlesRef.current?.burst('juice', lx, midY, 4, def.primaryColor);
      if (def.accentColor && def.accentColor !== def.primaryColor) {
        particlesRef.current?.burst('leaf', lx, midY - 6, 2, def.accentColor);
      }
      if (res.itemFinished) {
        particlesRef.current?.burst('sparkle', lx, midY, 4);
      }

      sessionRef.current = res.state;
      onUpdateSession(res.state);
    },
  });

  const handlePlaceOnBoard = () => {
    if (!activeItem) return;
    audio.unlock();
    resetIdleTimer();
    const res = placeItemOnBoard(sessionRef.current, activeItem.instanceId);
    if (!res.changed) return;
    audio.playSlotSnap();
    setBoardGlow(false);
    sessionRef.current = res.state;
    onUpdateSession(res.state);
  };

  const handleClearScrap = () => {
    if (!activeItem) return;
    audio.unlock();
    resetIdleTimer();
    const res = clearScrapInPlace(sessionRef.current, activeItem.instanceId);
    if (!res.changed) return;
    audio.playTrash();
    setBinGlow(false);
    setBinSnap(true);
    window.setTimeout(() => setBinSnap(false), 450);
    const binBox = binZoneRef.current?.getBoundingClientRect();
    if (binBox) {
      particlesRef.current?.burst('sparkle', binBox.left + binBox.width / 2, binBox.top + 32, 4);
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    if (res.stepCleared) onStepCleared(res.state);
  };

  const handlePlacePrepItem = () => {
    if (!activeItem) return;
    audio.unlock();
    resetIdleTimer();
    const res = placePrepItem(sessionRef.current, activeItem.instanceId);
    if (!res.changed) return;
    audio.playSlotSnap();
    setBowlGlow(false);
    const bowlBox = prepBowlRef.current?.getBoundingClientRect();
    if (bowlBox) {
      particlesRef.current?.burst(
        'sparkle',
        bowlBox.left + bowlBox.width / 2,
        bowlBox.top + bowlBox.height / 2,
        5
      );
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    if (res.stepCleared) onStepCleared(res.state);
  };

  const helperOn = showIdleHint || session.helperActive;
  const peelFilter =
    isPeelable && !isPeeled
      ? `sepia(${(0.28 * (1 - peelProgress)).toFixed(2)}) saturate(${(0.9 + peelProgress * 0.16).toFixed(2)})`
      : undefined;

  return (
    <div
      className="w-full h-full flex items-center justify-center gap-3 sm:gap-7 px-3 sm:px-7"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* LEFT SIDE: Waiting veggie bowl OR face-free compost scrap bin with animated lid */}
      <div className="relative shrink-0 flex flex-col items-center justify-center w-[min(22vh,152px)]">
        {activeItem && activeDef && !isOnBoard ? (
          <div className="relative flex flex-col items-center">
            <img
              src={PROPS_ASSETS.bowlSky}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute -bottom-3 w-[124px] h-[94px] object-contain drop-shadow-[0_10px_6px_rgba(82,30,26,0.22)]"
            />
            <div className="relative z-10 -mt-2">
              <DraggableProp
                dropZoneRef={boardZoneRef}
                hitPad={42}
                onDropInZone={handlePlaceOnBoard}
                onDragMoveInZone={(inside) => setBoardGlow(inside)}
                ariaLabel={`Drag ${activeDef.name} onto the wooden board`}
              >
                <div className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.28)]">
                  <IngredientArt id={activeItem.id} size={108} state="raw" />
                </div>
              </DraggableProp>
              {helperOn && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                  <HelperHand mode="drag" pathX={120} pathY={0} label="Board!" />
                </div>
              )}
            </div>
          </div>
        ) : activeDef?.hasScrap ? (
          <div
            ref={binZoneRef}
            className={`relative shrink-0 flex items-center justify-center transition-transform ${
              binGlow ? 'scale-108' : showActiveScrap ? 'anim-target-pulse' : ''
            }`}
            aria-label="Compost Scrap Bin"
          >
            <CompostBinArt
              size={136}
              happy={binSnap || binGlow}
              lidOpen={binGlow}
              lidSnap={binSnap}
            />
          </div>
        ) : (
          <div className="w-[120px] h-[120px]" aria-hidden="true" />
        )}
      </div>

      {/* CENTER: Wooden Cutting Board holding ONE intact food sprite sliced physically */}
      <div
        ref={boardZoneRef}
        className={`relative flex items-center justify-center h-[min(56vh,390px)] max-w-[50vw] aspect-[4/3] transition-transform ${
          boardGlow && !isOnBoard ? 'scale-[1.04]' : ''
        }`}
        aria-label="Chopping Board"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[6%] left-[12%] right-[12%] h-[12%] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
          }}
        />
        <img
          src={ASSETS.woodenBoard}
          alt="Wooden cutting board"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.18)]"
        />

        {activeItem && activeDef && isOnBoard && (
          <div className="relative z-10 flex items-center justify-center gap-3 pl-[18%] pr-[8%]">
            {!activeItem.prepPlaced && (
              <div className="relative flex flex-col items-center">
                {!isCutFinished ? (
                  <div
                    ref={foodBoxRef}
                    className={`relative flex items-center justify-center ${
                      hopId === activeItem.instanceId ? 'anim-food-hop' : ''
                    }`}
                    aria-label={`${activeDef.name} on board`}
                  >
                    <SlicedFoodSprite
                      id={activeItem.id}
                      size={162}
                      chopsDone={activeItem.chopsDone}
                      chopsNeeded={activeItem.chopsNeeded}
                      peelFilter={peelFilter}
                    />

                    {/* Crisp dashed cut guide lines matching the physical slice bands */}
                    {isPeeled && cutsRemaining > 0 && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        aria-hidden="true"
                      >
                        <span
                          className="absolute top-[10%] h-[80%] rounded-full border-r-[4.5px] border-dashed border-[#FFF7EA] drop-shadow-[0_0_2px_rgba(82,30,26,0.88)]"
                          style={{ left: `${nextLinePct * 100}%` }}
                        />
                        {cutsRemaining > 1 && nextCutIdx > 1 && (
                          <span
                            className="absolute top-[16%] h-[68%] rounded-full border-r-[3.5px] border-dashed border-[#FFF7EA]/65 drop-shadow-[0_0_2px_rgba(82,30,26,0.65)]"
                            style={{ left: `${((nextCutIdx - 1) / sliceCount) * 100}%` }}
                          />
                        )}
                      </div>
                    )}

                    {/* Slim peel progress bar */}
                    {isPeelable && !isPeeled && peelProgress > 0.02 && (
                      <div
                        className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 w-[92px] h-[10px] rounded-full bg-[#FFF7EA]/92 border-[2px] border-[#521E1A]/80 overflow-hidden"
                        role="progressbar"
                        aria-valuenow={Math.round(peelProgress * 100)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Peel progress for ${activeDef.name}`}
                      >
                        <div
                          className="h-full rounded-full transition-[width] duration-100 ease-out"
                          style={{
                            width: `${peelProgress * 100}%`,
                            background: 'linear-gradient(90deg, #FFE066 0%, #F5A842 100%)',
                          }}
                        />
                      </div>
                    )}

                    {helperOn && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        {isPeelable && !isPeeled ? (
                          <HelperHand mode="scrub" label="Peel!" />
                        ) : (
                          <HelperHand mode="slice" pathX={0} pathY={80} label="Slice!" />
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <DraggableProp
                    dropZoneRef={prepBowlRef}
                    hitPad={44}
                    onDropInZone={handlePlacePrepItem}
                    onDragMoveInZone={(inside) => setBowlGlow(inside)}
                    ariaLabel={`Drag sliced ${activeDef.name} to holding bowl`}
                  >
                    <div className="anim-slice">
                      <SlicedFoodSprite
                        id={activeItem.id}
                        size={146}
                        chopsDone={activeItem.chopsDone}
                        chopsNeeded={activeItem.chopsNeeded}
                      />
                    </div>
                  </DraggableProp>
                )}

                {isCutFinished && !activeItem.prepPlaced && helperOn && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                    <HelperHand mode="drag" pathX={120} pathY={0} label="Bowl!" />
                  </div>
                )}
              </div>
            )}

            {/* Real painted scrap waits on board corner after cutting finishes */}
            {showActiveScrap && (
              <div className="relative anim-slice ml-3">
                <DraggableProp
                  dropZoneRef={binZoneRef}
                  hitPad={44}
                  onDropInZone={handleClearScrap}
                  onDragMoveInZone={(inside) => setBinGlow(inside)}
                  ariaLabel={`Drag ${activeDef.scrapName} to compost bin`}
                >
                  <div className="drop-shadow-[0_8px_5px_rgba(82,30,26,0.24)]">
                    <IngredientArt id={activeItem.id} state="scrap" size={88} />
                  </div>
                </DraggableProp>
                {helperOn && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                    <HelperHand mode="drag" pathX={-120} pathY={0} label="Bin!" />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Peeler OR Knife OR color-trimmed Holding Bowl */}
      <div className="relative shrink-0 flex flex-col items-center justify-center w-[min(28vh,188px)] gap-3">
        {isOnBoard && isPeelable && !isPeeled && (
          <div className="relative flex flex-col items-center">
            <div
              ref={peelerDrag.ref}
              {...peelerDrag.handlers}
              style={{
                transform: 'translate3d(0, 0, 0) rotate(-12deg)',
                touchAction: 'none',
                willChange: peelerDrag.dragging ? 'transform, filter' : undefined,
              }}
              className={`select-none flex items-center justify-center ${
                peelerDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'
              }`}
              role="img"
              aria-label="Drag vegetable peeler across the food"
            >
              <img
                src={PROPS_ASSETS.peeler}
                alt="Sage vegetable peeler"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-[126px] h-[126px] object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.24)] pointer-events-none"
              />
            </div>
            {helperOn && !peelerDrag.dragging && (
              <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={-130} pathY={0} label="Peel!" />
              </div>
            )}
          </div>
        )}

        {isOnBoard && isPeeled && !isCutFinished && (
          <div className="relative flex flex-col items-center">
            <div
              ref={knifeDrag.ref}
              {...knifeDrag.handlers}
              style={{
                transform: 'translate3d(0, 0, 0) rotate(-18deg)',
                touchAction: 'none',
                willChange: knifeDrag.dragging ? 'transform, filter' : undefined,
              }}
              className={`select-none flex items-center justify-center ${
                knifeDrag.dragging ? 'cursor-grabbing z-[60]' : 'cursor-grab'
              }`}
              role="img"
              aria-label="Drag knife across the dashed cut line"
            >
              <KnifeArt
                size={146}
                className="drop-shadow-[0_12px_8px_rgba(82,30,26,0.24)] pointer-events-none"
              />
            </div>
            {helperOn && !knifeDrag.dragging && (
              <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={-130} pathY={10} label="Cut!" />
              </div>
            )}
          </div>
        )}

        {/* Color-trimmed ceramic holding bowl(s) — splits into 2 neat bowls when >2 items so nothing overflows! */}
        {preppedItems.length > 2 ? (
          <div
            ref={prepBowlRef}
            data-prep-dish="true"
            className={`relative shrink-0 flex items-center justify-center gap-2 transition-transform ${
              bowlGlow && isCutFinished
                ? 'scale-108'
                : isCutFinished && activeItem && !activeItem.prepPlaced
                ? 'anim-target-pulse'
                : ''
            }`}
            aria-label="Color-trimmed Holding Bowls"
          >
            {[
              { items: preppedItems.slice(0, 2), src: BOWL_RIM_CYCLE[0] },
              { items: preppedItems.slice(2), src: BOWL_RIM_CYCLE[1] },
            ].map((bowl, bIdx) => (
              <div
                key={bIdx}
                className="relative w-[min(17vh,106px)] h-[min(15vh,92px)] flex items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-[14%] right-[14%] h-[20%] rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.3) 0%, rgba(56,28,16,0) 100%)',
                  }}
                />
                <img
                  src={bowl.src}
                  alt="Prep holding bowl"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_6px_5px_rgba(82,30,26,0.18)]"
                />
                <div
                  className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center content-center px-3 -mt-2"
                  style={{ clipPath: 'ellipse(38% 34% at 50% 44%)' }}
                >
                  {bowl.items.map((p) => (
                    <div key={p.instanceId} className="relative anim-slice -m-2 drop-shadow">
                      <IngredientArt id={p.id} state="chopped" size={38} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            ref={prepBowlRef}
            data-prep-dish="true"
            className={`relative shrink-0 w-[min(25vh,160px)] h-[min(21vh,134px)] flex items-center justify-center transition-transform ${
              bowlGlow && isCutFinished
                ? 'scale-110'
                : isCutFinished && activeItem && !activeItem.prepPlaced
                ? 'anim-target-pulse'
                : ''
            }`}
            aria-label="Color-trimmed Holding Bowl"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-[14%] right-[14%] h-[22%] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.32) 0%, rgba(56,28,16,0) 100%)',
              }}
            />
            <img
              src={targetBowlSrc}
              alt="Prep holding bowl"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-contain drop-shadow-[0_8px_6px_rgba(82,30,26,0.18)]"
            />
            <div
              className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center content-center -mt-2 px-5"
              style={{ clipPath: 'ellipse(39% 34% at 50% 45%)' }}
            >
              {preppedItems.map((p) => (
                <div key={p.instanceId} className="relative anim-slice -m-2 drop-shadow">
                  <IngredientArt id={p.id} state="chopped" size={48} />
                  <PaintedIcon
                    name="sparkles"
                    size={13}
                    className="absolute -top-0.5 -right-0.5"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
