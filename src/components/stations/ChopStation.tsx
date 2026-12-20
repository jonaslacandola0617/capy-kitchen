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
import type { CookingSessionState } from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import { CompostBinArt, KnifeArt } from '../KitchenProps';
import {
  PaintedGuideRing,
  PaintedIcon,
  PaintedProgressBar,
} from '../PaintedUI';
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
 * Phase 3 tactile Chop & Prep Station:
 * 1. Drag active veggie from the left sky-rimmed bowl onto the wooden cutting board.
 * 2. If peelable, hold & glide the real draggable sage Y-peeler across it to shave peel slivers.
 * 3. Slide the real draggable knife across dashed hand-drawn cut lines to slice (zero tap-to-chop!).
 * 4. Drag any real scrap to the smiling green compost bin.
 * 5. Drag finished slices into the matching color-trimmed ceramic holding bowl.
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
  const [binHappy, setBinHappy] = useState(false);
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

  const activeVisualState = !activeItem
    ? 'raw'
    : activeItem.chopsDone === 0
    ? 'raw'
    : activeItem.chopsDone < activeItem.chopsNeeded
    ? 'midcut'
    : 'chopped';

  // Ensure knifeReady is unlocked automatically once player starts cutting with the real knife
  const ensureKnifeReady = (cur: CookingSessionState) => {
    if (cur.knifeReady) return cur;
    return placeKnifeOnBoard(cur).state;
  };

  // Real draggable PEELER (60fps DOM ref drag)
  const peelerDrag = usePointerDrag<HTMLDivElement>({
    disabled: !isOnBoard || isPeeled,
    liftScale: 1.12,
    baseRotate: -12,
    touchOffsetY: -44,
    dropZoneRef: foodBoxRef,
    hitPad: 36,
    onDragMove: (pt: DragPoint, inside: boolean) => {
      if (!inside) return;
      const cur = sessionRef.current;
      const act = getActiveChopItem(cur);
      if (!act || !act.boardPlaced || act.peeled || !needsPeel(act.id)) return;
      resetIdleTimer();

      peelFxAccumRef.current += pt.dist;
      if (peelFxAccumRef.current >= 28) {
        peelFxAccumRef.current = 0;
        particlesRef.current?.burst('peel', pt.x, pt.y, 1);
        audio.playPeelScrape();
      }

      peelAccumRef.current += pt.dist;
      if (peelAccumRef.current >= 26) {
        const consumed = peelAccumRef.current;
        peelAccumRef.current = 0;
        const res = peelIngredient(cur, act.instanceId, consumed / 240);
        if (res.changed) {
          sessionRef.current = res.state;
          onUpdateSession(res.state);
          if (res.peeledNow) {
            audio.playWashClean();
            particlesRef.current?.burst('sparkle', pt.x, pt.y, 5);
            particlesRef.current?.burst('peel', pt.x, pt.y, 3);
            audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
          }
        }
      }
    },
  });

  // Real draggable KNIFE — checks real 2D segment crossing against dashed cut guide line!
  const knifeDrag = usePointerDrag<HTMLDivElement>({
    disabled: !isOnBoard || !isPeeled || isCutFinished,
    liftScale: 1.1,
    baseRotate: -18,
    touchOffsetY: -50,
    dropZoneRef: foodBoxRef,
    hitPad: 42,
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

      // Guide line segment sits vertically across the center of the food box
      const linePct = act.chopsDone === 0 ? 0.5 : 0.36;
      const lx = box.left + box.width * linePct;
      const lyTop = box.top + box.height * 0.14;
      const lyBot = box.top + box.height * 0.86;

      // Accept either crossing the dashed vertical guide line OR a decisive downward slash across the veggie center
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
        pt.dist > 14 &&
        pt.x >= box.left &&
        pt.x <= box.right &&
        pt.y >= box.top &&
        pt.y <= box.bottom &&
        ((pt.prevY < box.top + box.height * 0.45 && pt.y >= box.top + box.height * 0.55) ||
          (pt.prevY > box.top + box.height * 0.55 && pt.y <= box.top + box.height * 0.45));

      if (!crossed && !slashedThrough) return;

      cutCooldownRef.current = now + 280;
      resetIdleTimer();
      const ready = ensureKnifeReady(cur);
      const res = chopIngredient(ready, act.instanceId);
      if (!res.changed) return;

      audio.playChop();
      setHopId(act.instanceId);
      window.setTimeout(() => setHopId(null), 280);
      particlesRef.current?.burst('crumb', lx, box.top + box.height * 0.5, 4);
      if (res.itemFinished) {
        particlesRef.current?.burst('sparkle', lx, box.top + box.height * 0.5, 4);
      }
      sessionRef.current = res.state;
      onUpdateSession(res.state);
      audio.speak(res.state.lastPhraseSpoken, {
        chirp: res.itemFinished ? 'happy' : 'curious',
      });
    },
  });

  const handlePlaceOnBoard = () => {
    if (!activeItem) return;
    audio.unlock();
    resetIdleTimer();
    const res = placeItemOnBoard(sessionRef.current, activeItem.instanceId);
    if (!res.changed) return;
    audio.playPick();
    setBoardGlow(false);
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  const handleClearScrap = () => {
    if (!activeItem) return;
    audio.unlock();
    resetIdleTimer();
    const res = clearScrapInPlace(sessionRef.current, activeItem.instanceId);
    if (!res.changed) return;
    audio.playTrash();
    setBinGlow(false);
    setBinHappy(true);
    window.setTimeout(() => setBinHappy(false), 550);
    const binBox = binZoneRef.current?.getBoundingClientRect();
    if (binBox) {
      particlesRef.current?.burst('sparkle', binBox.left + binBox.width / 2, binBox.top + 32, 4);
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) onStepCleared(res.state);
  };

  const handlePlacePrepItem = () => {
    if (!activeItem) return;
    audio.unlock();
    resetIdleTimer();
    const res = placePrepItem(sessionRef.current, activeItem.instanceId);
    if (!res.changed) return;
    audio.playPick();
    setBowlGlow(false);
    const bowlBox = prepBowlRef.current?.getBoundingClientRect();
    if (bowlBox) {
      particlesRef.current?.burst('sparkle', bowlBox.left + bowlBox.width / 2, bowlBox.top + bowlBox.height / 2, 5);
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
    if (res.stepCleared) onStepCleared(res.state);
  };

  const helperOn = showIdleHint || session.helperActive;

  return (
    <div
      className="w-full h-full flex items-center justify-center gap-3 sm:gap-7 px-3 sm:px-7"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* LEFT SIDE: Waiting veggie bowl OR smiling green compost bin when scraps exist */}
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
              binGlow ? 'scale-110' : ''
            }`}
            aria-label="Smiling Green Compost Bin"
          >
            {binGlow && (
              <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
            )}
            <CompostBinArt size={136} happy={binHappy || binGlow} />
          </div>
        ) : (
          <div className="w-[120px] h-[120px]" aria-hidden="true" />
        )}
      </div>

      {/* CENTER: Wooden Cutting Board holding ONE active item */}
      <div
        ref={boardZoneRef}
        className={`relative flex items-center justify-center h-[min(56vh,390px)] max-w-[50vw] aspect-[4/3] transition-transform ${
          boardGlow && !isOnBoard ? 'scale-[1.03]' : ''
        }`}
        aria-label="Chopping Board"
      >
        <img
          src={ASSETS.woodenBoard}
          alt="Wooden cutting board"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_14px_10px_rgba(82,30,26,0.24)]"
        />
        {boardGlow && !isOnBoard && (
          <PaintedGuideRing className="absolute inset-8 w-[calc(100%-64px)] h-[calc(100%-64px)]" />
        )}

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
                    <div
                      className="drop-shadow-[0_10px_6px_rgba(82,30,26,0.28)]"
                      style={{
                        filter:
                          isPeelable && !isPeeled
                            ? `sepia(${(0.3 * (1 - peelProgress)).toFixed(2)}) saturate(${(0.88 + peelProgress * 0.2).toFixed(2)})`
                            : undefined,
                      }}
                    >
                      <IngredientArt
                        id={activeItem.id}
                        size={162}
                        state={activeVisualState}
                      />
                    </div>

                    {/* Hand-drawn dashed cut guide lines (shown after peeling!) */}
                    {isPeeled && cutsRemaining > 0 && (
                      <div
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <span
                          className="absolute top-[12%] h-[76%] rounded-full border-r-[5px] border-dashed border-[#FFF7EA] drop-shadow-[0_0_2px_rgba(82,30,26,0.85)]"
                          style={{
                            left: activeItem.chopsDone === 0 ? '50%' : '36%',
                          }}
                        />
                        {cutsRemaining > 1 && (
                          <span
                            className="absolute top-[16%] h-[68%] rounded-full border-r-[4px] border-dashed border-[#FFF7EA]/70 drop-shadow-[0_0_2px_rgba(82,30,26,0.7)]"
                            style={{ left: '36%' }}
                          />
                        )}
                      </div>
                    )}

                    {/* Peeling progress bar */}
                    {isPeelable && !isPeeled && peelProgress > 0.02 && (
                      <div className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2">
                        <PaintedProgressBar
                          value={peelProgress}
                          variant="butter"
                          className="w-[100px] h-[20px]"
                          ariaLabel={`Peel progress for ${activeDef.name}`}
                        />
                      </div>
                    )}

                    {/* Animated helper hand showing peel scrub OR knife slice path */}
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
                    hitPad={42}
                    onDropInZone={handlePlacePrepItem}
                    onDragMoveInZone={(inside) => setBowlGlow(inside)}
                    ariaLabel={`Drag sliced ${activeDef.name} to holding bowl`}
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

                {isCutFinished && !activeItem.prepPlaced && helperOn && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                    <HelperHand mode="drag" pathX={120} pathY={0} label="Bowl!" />
                  </div>
                )}
              </div>
            )}

            {/* Real painted scrap waits on board corner after cutting finishes */}
            {showActiveScrap && (
              <div className="relative anim-slice">
                <DraggableProp
                  dropZoneRef={binZoneRef}
                  hitPad={42}
                  onDropInZone={handleClearScrap}
                  onDragMoveInZone={(inside) => setBinGlow(inside)}
                  ariaLabel={`Drag ${activeDef.scrapName} to compost bin`}
                >
                  <div className="drop-shadow-[0_8px_5px_rgba(82,30,26,0.24)]">
                    <IngredientArt id={activeItem.id} state="scrap" size={92} />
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

      {/* RIGHT SIDE: Real draggable Peeler OR real draggable Knife OR color-trimmed Holding Bowl */}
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
                className="w-[128px] h-[128px] object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.26)] pointer-events-none"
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
                size={150}
                className="drop-shadow-[0_12px_8px_rgba(82,30,26,0.26)] pointer-events-none"
              />
            </div>
            {helperOn && !knifeDrag.dragging && (
              <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2">
                <HelperHand mode="drag" pathX={-130} pathY={10} label="Cut!" />
              </div>
            )}
          </div>
        )}

        {/* Color-trimmed ceramic holding bowl ALWAYS visible when collecting or placing */}
        <div
          ref={prepBowlRef}
          data-prep-dish="true"
          className={`relative shrink-0 w-[min(26vh,166px)] h-[min(22vh,140px)] flex items-center justify-center transition-transform ${
            bowlGlow && isCutFinished ? 'scale-110' : ''
          }`}
          aria-label="Color-trimmed Holding Bowl"
        >
          {isCutFinished && activeItem && !activeItem.prepPlaced && (
            <PaintedGuideRing className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]" />
          )}
          <img
            src={targetBowlSrc}
            alt="Prep holding bowl"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_12px_8px_rgba(82,30,26,0.24)]"
          />
          <div className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center -mt-3 px-4">
            {preppedItems.map((p) => (
              <div key={p.instanceId} className="relative anim-slice -m-4 drop-shadow">
                <IngredientArt id={p.id} state="chopped" size={62} />
                <PaintedIcon
                  name="sparkles"
                  size={15}
                  className="absolute -top-0.5 -right-0.5"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
