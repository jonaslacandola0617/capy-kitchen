import { useCallback, useEffect, useRef, useState } from 'react';

export interface DragPoint {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  dist: number;
  pointerType: string;
}

export interface UsePointerDragOptions {
  disabled?: boolean;
  /** Touch upward offset so a child's finger never hides the food or tool. */
  touchOffsetY?: number;
  /** Scale while lifted. Default 1.1. */
  liftScale?: number;
  /** Resting transform rotation in degrees (used for tools like knife/peeler). */
  baseRotate?: number;
  /** Max velocity-driven sway angle in degrees. */
  maxTilt?: number;
  /** Padding around target dropZone rect for generous toddler hitboxes. */
  hitPad?: number;
  /** Target drop zone ref (optional). */
  dropZoneRef?: React.RefObject<HTMLElement | null>;
  /** Target drop zone CSS selector (optional). */
  dropZoneSelector?: string;
  /** Return true from onDrop if drop succeeded (plays squash-and-stretch settle). */
  onDragStart?: (pt: DragPoint) => void;
  onDragMove?: (pt: DragPoint, insideZone: boolean) => void;
  onDragEnd?: (pt: DragPoint, insideZone: boolean, moved: boolean) => boolean | void;
  onCancel?: () => void;
}

const DEFAULT_REST_SHADOW = 'none';
const LIFTED_SHADOW = 'drop-shadow(10px 18px 10px rgba(82, 30, 26, 0.28))';

/**
 * 60fps tactile pointer drag hook.
 * - Zero React setState on pointermove! Drives DOM transform/shadow directly via rAF.
 * - Smooth spring-glide back to origin on missed/cancelled drop.
 * - Soft squash-and-stretch settle on valid drop.
 * - Touch upward offset so fingers never cover held ingredients or tools.
 */
export function usePointerDrag<T extends HTMLElement = HTMLButtonElement>(
  options: UsePointerDragOptions
) {
  const {
    disabled = false,
    touchOffsetY = -46,
    liftScale = 1.1,
    baseRotate = 0,
    maxTilt = 13,
    hitPad = 28,
    dropZoneRef,
    dropZoneSelector,
    onDragStart,
    onDragMove,
    onDragEnd,
    onCancel,
  } = options;

  const ref = useRef<T | null>(null);
  const [dragging, setDragging] = useState(false);

  // Latest callbacks kept in ref so handlers stay stable and never rebind mid-drag
  const cbRef = useRef({ onDragStart, onDragMove, onDragEnd, onCancel, dropZoneRef, dropZoneSelector });
  cbRef.current = { onDragStart, onDragMove, onDragEnd, onCancel, dropZoneRef, dropZoneSelector };

  const stateRef = useRef({
    active: false,
    pointerId: -1,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    targetX: 0,
    targetY: 0,
    curX: 0,
    curY: 0,
    vx: 0,
    vy: 0,
    moved: false,
    rafId: 0,
    springActive: false,
  });

  const checkHit = useCallback(
    (clientX: number, clientY: number): boolean => {
      const el =
        cbRef.current.dropZoneRef?.current ??
        (cbRef.current.dropZoneSelector
          ? (document.querySelector(cbRef.current.dropZoneSelector) as HTMLElement | null)
          : null);
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return (
        clientX >= rect.left - hitPad &&
        clientX <= rect.right + hitPad &&
        clientY >= rect.top - hitPad &&
        clientY <= rect.bottom + hitPad
      );
    },
    [hitPad]
  );

  const stopRaf = useCallback(() => {
    if (stateRef.current.rafId) {
      cancelAnimationFrame(stateRef.current.rafId);
      stateRef.current.rafId = 0;
    }
  }, []);

  const applyTransform = useCallback(
    (x: number, y: number, sx: number, sy: number, rot: number, lifted: boolean) => {
      const el = ref.current;
      if (!el) return;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
      el.style.filter = lifted ? LIFTED_SHADOW : DEFAULT_REST_SHADOW;
    },
    []
  );

  const startDragLoop = useCallback(() => {
    stopRaf();
    const tick = () => {
      const s = stateRef.current;
      const el = ref.current;
      if (!el) return;

      if (s.active) {
        // Snappy follow interpolation with gentle tilt from horizontal velocity
        const lerp = 0.42;
        s.curX += (s.targetX - s.curX) * lerp;
        s.curY += (s.targetY - s.curY) * lerp;
        s.vx *= 0.78;
        s.vy *= 0.78;
        const tilt = Math.max(-maxTilt, Math.min(maxTilt, s.vx * 0.45));
        applyTransform(s.curX, s.curY, liftScale, liftScale, baseRotate + tilt, true);
        s.rafId = requestAnimationFrame(tick);
        return;
      }

      if (s.springActive) {
        // Smooth spring-glide back to rest (0, 0)
        const stiffness = 0.2;
        const damping = 0.72;
        const ax = -s.curX * stiffness;
        const ay = -s.curY * stiffness;
        s.vx = (s.vx + ax) * damping;
        s.vy = (s.vy + ay) * damping;
        s.curX += s.vx;
        s.curY += s.vy;
        const tilt = Math.max(-maxTilt, Math.min(maxTilt, s.vx * 0.25));
        const speed = Math.hypot(s.vx, s.vy);
        const dist = Math.hypot(s.curX, s.curY);
        if (dist < 0.6 && speed < 0.6) {
          s.curX = 0;
          s.curY = 0;
          s.vx = 0;
          s.vy = 0;
          s.springActive = false;
          el.style.transform = baseRotate
            ? `translate3d(0px, 0px, 0) rotate(${baseRotate}deg)`
            : 'translate3d(0px, 0px, 0)';
          el.style.filter = DEFAULT_REST_SHADOW;
          el.style.zIndex = '';
          s.rafId = 0;
          return;
        }
        applyTransform(s.curX, s.curY, 1, 1, baseRotate + tilt, false);
        s.rafId = requestAnimationFrame(tick);
      }
    };
    stateRef.current.rafId = requestAnimationFrame(tick);
  }, [applyTransform, baseRotate, liftScale, maxTilt, stopRaf]);

  const playSettleSquash = useCallback(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') return;
    el.animate(
      [
        { transform: `translate3d(0px, 0px, 0) scale(1.16, 0.84) rotate(${baseRotate}deg)` },
        { transform: `translate3d(0px, -4px, 0) scale(0.92, 1.1) rotate(${baseRotate}deg)` },
        { transform: `translate3d(0px, 0px, 0) scale(1.04, 0.96) rotate(${baseRotate}deg)` },
        { transform: `translate3d(0px, 0px, 0) scale(1, 1) rotate(${baseRotate}deg)` },
      ],
      { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }, [baseRotate]);

  useEffect(() => {
    return () => stopRaf();
  }, [stopRaf]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<T>) => {
      if (disabled || e.button > 0) return;
      e.stopPropagation();
      const s = stateRef.current;
      s.active = true;
      s.springActive = false;
      s.pointerId = e.pointerId;
      s.pointerType = e.pointerType || 'mouse';
      const offsetY = s.pointerType === 'touch' ? touchOffsetY : 0;
      s.startX = e.clientX;
      s.startY = e.clientY - offsetY;
      s.lastX = e.clientX;
      s.lastY = e.clientY + offsetY;
      s.lastTime = performance.now();
      s.targetX = 0;
      s.targetY = offsetY;
      s.vx = 0;
      s.vy = 0;
      s.moved = false;

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
      if (ref.current) {
        ref.current.style.zIndex = '60';
        ref.current.style.transition = 'none';
      }
      setDragging(true);
      startDragLoop();

      cbRef.current.onDragStart?.({
        x: e.clientX,
        y: e.clientY + offsetY,
        prevX: e.clientX,
        prevY: e.clientY + offsetY,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        dist: 0,
        pointerType: s.pointerType,
      });
    },
    [disabled, startDragLoop, touchOffsetY]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      const s = stateRef.current;
      if (!s.active || e.pointerId !== s.pointerId) return;
      e.stopPropagation();

      const offsetY = s.pointerType === 'touch' ? touchOffsetY : 0;
      const visualX = e.clientX;
      const visualY = e.clientY + offsetY;

      const now = performance.now();
      const dt = Math.max(8, now - s.lastTime);
      const stepDx = visualX - s.lastX;
      const stepDy = visualY - s.lastY;
      const instVx = (stepDx / dt) * 16;
      const instVy = (stepDy / dt) * 16;

      s.vx = s.vx * 0.45 + instVx * 0.55;
      s.vy = s.vy * 0.45 + instVy * 0.55;

      const totalDx = e.clientX - s.startX;
      const totalDy = visualY - (s.startY + offsetY);
      if (Math.hypot(totalDx, totalDy - offsetY) > 6) {
        s.moved = true;
      }

      s.targetX = totalDx;
      s.targetY = totalDy;

      const pt: DragPoint = {
        x: visualX,
        y: visualY,
        prevX: s.lastX,
        prevY: s.lastY,
        dx: stepDx,
        dy: stepDy,
        vx: s.vx,
        vy: s.vy,
        dist: Math.hypot(stepDx, stepDy),
        pointerType: s.pointerType,
      };
      s.lastX = visualX;
      s.lastY = visualY;
      s.lastTime = now;

      if (cbRef.current.onDragMove) {
        cbRef.current.onDragMove(pt, checkHit(visualX, visualY));
      }
    },
    [checkHit, touchOffsetY]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<T>, cancelled: boolean) => {
      const s = stateRef.current;
      if (!s.active || e.pointerId !== s.pointerId) return;
      e.stopPropagation();

      const offsetY = s.pointerType === 'touch' ? touchOffsetY : 0;
      const visualX = e.clientX;
      const visualY = e.clientY + offsetY;
      const inside = !cancelled && checkHit(visualX, visualY);
      const wasMoved = s.moved;

      const pt: DragPoint = {
        x: visualX,
        y: visualY,
        prevX: s.lastX,
        prevY: s.lastY,
        dx: visualX - s.lastX,
        dy: visualY - s.lastY,
        vx: s.vx,
        vy: s.vy,
        dist: Math.hypot(visualX - s.lastX, visualY - s.lastY),
        pointerType: s.pointerType,
      };

      s.active = false;
      s.pointerId = -1;
      setDragging(false);

      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }

      if (cancelled) {
        s.springActive = true;
        startDragLoop();
        cbRef.current.onCancel?.();
        return;
      }

      const accepted = cbRef.current.onDragEnd?.(pt, inside, wasMoved);
      if (accepted || inside) {
        stopRaf();
        s.curX = 0;
        s.curY = 0;
        s.vx = 0;
        s.vy = 0;
        s.springActive = false;
        if (ref.current) {
          ref.current.style.transform = baseRotate
            ? `translate3d(0px, 0px, 0) rotate(${baseRotate}deg)`
            : 'translate3d(0px, 0px, 0)';
          ref.current.style.filter = DEFAULT_REST_SHADOW;
          ref.current.style.zIndex = '';
        }
        playSettleSquash();
      } else {
        // Smooth spring-glide back to rest
        s.springActive = true;
        startDragLoop();
      }
    },
    [baseRotate, checkHit, playSettleSquash, startDragLoop, stopRaf, touchOffsetY]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<T>) => finishDrag(e, false),
    [finishDrag]
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<T>) => finishDrag(e, true),
    [finishDrag]
  );

  return {
    ref,
    dragging,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
    },
  };
}
