import React, { useEffect, useRef, useState } from 'react';
import { PROPS_ASSETS } from '../../game/assets';
import { audio } from '../../game/audio';
import { addIngredientToPan, stirPan } from '../../game/cookingEngine';
import { INGREDIENTS } from '../../game/ingredients';
import type { CookingSessionState, StepItemState } from '../../game/types';
import { type DragPoint, usePointerDrag } from '../../hooks/usePointerDrag';
import { DraggableProp } from '../DraggableProp';
import { HelperHand } from '../HelperHand';
import { IngredientArt } from '../IngredientArt';
import { PaintedProgressBar } from '../PaintedUI';
import { ParticleLayer, type ParticleLayerHandle } from '../ParticleLayer';

const BOWL_CYCLE = [
  PROPS_ASSETS.bowlSage,
  PROPS_ASSETS.bowlBlush,
  PROPS_ASSETS.bowlButter,
  PROPS_ASSETS.bowlSky,
] as const;

interface MixStationProps {
  session: CookingSessionState;
  onUpdateSession: (next: CookingSessionState) => void;
  onStepCleared: (finalState: CookingSessionState) => void;
  onStageMistake: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Phase 4 tactile Mix & Whisk station (for blend recipes):
 * - ZERO tap or single-drop shortcuts! Mixing ONLY progresses from real circular
 *   pointer distance while dragging the wooden whisk inside the ceramic bowl.
 * - Tilt-pour ingredients from color-trimmed holding bowls into the butter-rimmed mixing bowl.
 */
export const MixStation: React.FC<MixStationProps> = ({
  session,
  onUpdateSession,
  onStepCleared,
  onStageMistake,
}) => {
  const [bowlGlow, setBowlGlow] = useState(false);
  const [swirlAngle, setSwirlAngle] = useState(0);
  const [showIdleHint, setShowIdleHint] = useState(false);

  const mixBowlRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticleLayerHandle | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const stirDistRef = useRef(0);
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

  const waitingItems = session.items.filter((i) => !i.addedToPan);
  const inBowlItems = session.items.filter((i) => i.addedToPan);
  const allAdded = waitingItems.length === 0;

  const handlePourBowl = (item: StepItemState) => {
    audio.unlock();
    resetIdleTimer();
    const res = addIngredientToPan(sessionRef.current, item.instanceId);
    if (!res.changed) return;
    audio.playOilPour();
    setBowlGlow(false);
    const box = mixBowlRef.current?.getBoundingClientRect();
    if (box) {
      particlesRef.current?.burst('droplet', box.left + box.width / 2, box.top + box.height * 0.4, 3);
    }
    sessionRef.current = res.state;
    onUpdateSession(res.state);
    audio.speak(res.state.lastPhraseSpoken, { chirp: 'happy' });
  };

  // Real circular pointer-driven whisking — ZERO tap/drop shortcut!
  const whiskDrag = usePointerDrag<HTMLDivElement>({
    disabled: !allAdded,
    liftScale: 1.08,
    baseRotate: -16,
    touchOffsetY: -42,
    dropZoneRef: mixBowlRef,
    hitPad: 38,
    onDragStart: () => {
      audio.unlock();
      resetIdleTimer();
    },
    onDragMove: (pt: DragPoint, inside: boolean) => {
      setBowlGlow(inside);
      if (!inside || !allAdded) return;
      resetIdleTimer();
      const box = mixBowlRef.current?.getBoundingClientRect();
      if (box) {
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        const ang = Math.atan2(pt.y - cy, pt.x - cx) * (180 / Math.PI);
        setSwirlAngle(ang);
      }
      if (pt.dist < 3) return;
      audio.playWhiskSwoosh(pt.dist / 10);
      stirDistRef.current += pt.dist;
      if (stirDistRef.current >= 68) {
        stirDistRef.current = 0;
        const res = stirPan(sessionRef.current);
        if (res.changed) {
          sessionRef.current = res.state;
          onUpdateSession(res.state);
          particlesRef.current?.burst('sparkle', pt.x, pt.y, 2);
          if (res.stepCleared) {
            audio.playReadyChime();
            onStepCleared(res.state);
          }
        }
      }
    },
    onDragEnd: () => {
      setBowlGlow(false);
    },
  });

  const helperOn = showIdleHint || session.helperActive;

  return (
    <div
      className="w-full h-full flex items-center justify-center gap-4 sm:gap-10 px-4 sm:px-8"
      onClick={onStageMistake}
    >
      <ParticleLayer ref={particlesRef} />

      {/* Holding bowls waiting to tilt-pour into the ceramic mixing bowl */}
      {!allAdded && (
        <div className="grid grid-cols-2 gap-2 max-w-[210px]">
          {waitingItems.map((item, idx) => {
            const def = INGREDIENTS[item.id];
            const bowlSrc = BOWL_CYCLE[idx % BOWL_CYCLE.length];
            return (
              <div key={item.instanceId} className="relative">
                <DraggableProp
                  dropZoneRef={mixBowlRef}
                  hitPad={42}
                  onDropInZone={() => handlePourBowl(item)}
                  onDragMoveInZone={(inside) => setBowlGlow(inside)}
                  ariaLabel={`Tilt-pour ${def.name} bowl into mixing bowl`}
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
                        state={def.prepAction === 'chop' ? 'chopped' : 'raw'}
                        size={52}
                      />
                    </div>
                  </div>
                </DraggableProp>
                {helperOn && idx === 0 && (
                  <div className="absolute -top-11 left-1/2 -translate-x-1/2">
                    <HelperHand mode="drag" pathX={120} pathY={0} label="Pour!" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Large cream ceramic mixing bowl with butter-yellow dotted rim */}
      <div
        ref={mixBowlRef}
        className={`relative w-[min(52vh,320px)] h-[min(44vh,268px)] flex items-center justify-center transition-transform ${
          bowlGlow ? 'scale-[1.04]' : ''
        }`}
        aria-label="Ceramic Mixing Bowl"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[3%] left-[14%] right-[14%] h-[18%] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse closest-side at 50% 50%, rgba(56,28,16,0.34) 0%, rgba(56,28,16,0) 100%)',
          }}
        />
        <img
          src={PROPS_ASSETS.mixingBowl}
          alt="Ceramic mixing bowl"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_10px_8px_rgba(82,30,26,0.2)]"
        />
        <div
          className="pointer-events-none relative z-10 -mt-6 w-[62%] h-[46%] flex flex-wrap items-center justify-center content-center"
          style={{
            transform: `rotate(${(swirlAngle * 0.18).toFixed(1)}deg)`,
            transition: 'transform 140ms ease-out',
          }}
        >
          {inBowlItems.map((it) => (
            <div key={it.instanceId} className="-m-3 anim-slice">
              <IngredientArt
                id={it.id}
                state={INGREDIENTS[it.id].prepAction === 'chop' ? 'chopped' : 'raw'}
                size={62}
              />
            </div>
          ))}
        </div>
        {helperOn && allAdded && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <HelperHand mode="circle" label="Swirl!" />
          </div>
        )}
      </div>

      {/* Real draggable Wooden Whisk + PaintedProgressBar */}
      <div className="relative flex flex-col items-center gap-3">
        <div
          ref={whiskDrag.ref}
          {...whiskDrag.handlers}
          style={{ transform: 'translate3d(0,0,0) rotate(-16deg)', touchAction: 'none' }}
          className={`select-none ${
            !allAdded
              ? 'opacity-45 cursor-default'
              : whiskDrag.dragging
              ? 'cursor-grabbing z-[60]'
              : 'cursor-grab'
          }`}
          role="img"
          aria-label="Drag wooden whisk in circles inside the mixing bowl"
        >
          <img
            src={PROPS_ASSETS.toolWhisk}
            alt="Wooden whisk"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-[116px] sm:w-[138px] h-auto object-contain pointer-events-none drop-shadow-[0_12px_8px_rgba(82,30,26,0.26)]"
          />
        </div>
        <PaintedProgressBar
          value={session.stirTarget > 0 ? session.stirCount / session.stirTarget : 0}
          variant={session.stirCount >= session.stirTarget ? 'sage' : 'butter'}
          className="w-32 h-7"
          ariaLabel="Whisk progress"
        />
      </div>
    </div>
  );
};
