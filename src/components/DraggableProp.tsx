import React from 'react';
import { type DragPoint, usePointerDrag } from '../hooks/usePointerDrag';

interface DraggablePropProps {
  children: React.ReactNode;
  dropZoneRef?: React.RefObject<HTMLElement | null>;
  dropZoneSelector?: string;
  onDropInZone: () => void;
  /** Optional keyboard-only fallback (no accidental pointer tap-to-complete!). */
  onTap?: () => void;
  onDragStart?: (pt: DragPoint) => void;
  onDragMoveInZone?: (inside: boolean, x: number, y: number, pt: DragPoint) => void;
  onDragEnd?: (pt: DragPoint, inside: boolean, moved: boolean) => void;
  disabled?: boolean;
  liftScale?: number;
  baseRotate?: number;
  touchOffsetY?: number;
  hitPad?: number;
  className?: string;
  ariaLabel: string;
}

/**
 * 60fps tactile Pointer Events drag component built for kids on touch & mouse.
 * - Driven directly via DOM ref + requestAnimationFrame (zero setState on pointermove).
 * - Touch upward offset keeps the food/tool visible above a child's finger.
 * - Smooth spring-glide back to rest on missed drops; soft squash settle on valid drops.
 * - Deliberate dragging ONLY (no accidental <= 8px tap-to-complete shortcut!).
 */
export const DraggableProp: React.FC<DraggablePropProps> = ({
  children,
  dropZoneRef,
  dropZoneSelector,
  onDropInZone,
  onTap,
  onDragStart,
  onDragMoveInZone,
  onDragEnd,
  disabled = false,
  liftScale = 1.1,
  baseRotate = 0,
  touchOffsetY = -46,
  hitPad = 28,
  className = '',
  ariaLabel,
}) => {
  const { ref, dragging, handlers } = usePointerDrag<HTMLButtonElement>({
    disabled,
    liftScale,
    baseRotate,
    touchOffsetY,
    hitPad,
    dropZoneRef,
    dropZoneSelector,
    onDragStart,
    onDragMove: (pt, inside) => {
      onDragMoveInZone?.(inside, pt.x, pt.y, pt);
    },
    onDragEnd: (pt, inside, moved) => {
      onDragEnd?.(pt, inside, moved);
      // Only fire drop completion when deliberately dragged into the target zone!
      if (inside && moved) {
        onDropInZone();
        return true;
      }
      return false;
    },
  });

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      {...handlers}
      onClick={(e) => {
        // Deliberate keyboard activation (Enter / Space) only — never pointer tap-to-complete
        if (e.detail === 0 && !disabled) {
          e.stopPropagation();
          if (onTap) onTap();
          else onDropInZone();
        }
      }}
      style={{
        transform: baseRotate ? `translate3d(0, 0, 0) rotate(${baseRotate}deg)` : 'translate3d(0, 0, 0)',
        touchAction: 'none',
        willChange: dragging ? 'transform, filter' : undefined,
      }}
      className={`select-none border-0 bg-transparent p-0 focus-visible:outline-4 focus-visible:outline-amber-400 rounded-full ${
        disabled ? 'cursor-default opacity-35' : dragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
};
