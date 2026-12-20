import React, { useRef, useState } from 'react';

interface DraggablePropProps {
  children: React.ReactNode;
  dropZoneRef?: React.RefObject<HTMLElement | null>;
  dropZoneSelector?: string;
  onDropInZone: () => void;
  onTap?: () => void;
  onDragMoveInZone?: (inside: boolean, x: number, y: number) => void;
  disabled?: boolean;
  className?: string;
  ariaLabel: string;
}

/**
 * Silky-smooth Pointer Events drag component built for toddlers on
 * touchscreens (iPad/phone) and desktop mice.
 * Supports true physical dragging across the kitchen countertop AND
 * gentle fallback taps so a 2-year-old never gets stuck.
 */
export const DraggableProp: React.FC<DraggablePropProps> = ({
  children,
  dropZoneRef,
  dropZoneSelector,
  onDropInZone,
  onTap,
  onDragMoveInZone,
  disabled = false,
  className = '',
  ariaLabel,
}) => {
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ px: number; py: number; moved: boolean } | null>(null);
  const selfRef = useRef<HTMLButtonElement | null>(null);

  const checkHit = (clientX: number, clientY: number): boolean => {
    const el =
      dropZoneRef?.current ??
      (dropZoneSelector ? (document.querySelector(dropZoneSelector) as HTMLElement | null) : null);
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    // Generous toddler hitbox margin (+28px all around!)
    const pad = 28;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = { px: e.clientX, py: e.clientY, moved: false };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || !startRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - startRef.current.px;
    const dy = e.clientY - startRef.current.py;
    if (Math.hypot(dx, dy) > 8) {
      startRef.current.moved = true;
    }
    setOffset({ x: dx, y: dy });
    if (onDragMoveInZone) {
      onDragMoveInZone(checkHit(e.clientX, e.clientY), e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || !startRef.current) return;
    e.stopPropagation();
    const wasMoved = startRef.current.moved;
    const hit = checkHit(e.clientX, e.clientY);
    startRef.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }

    if (hit) {
      onDropInZone();
    } else if (!wasMoved && onTap) {
      onTap();
    }
  };

  const handlePointerCancel = () => {
    startRef.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <button
      ref={selfRef}
      type="button"
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClick={(e) => {
        // Keyboard accessibility (Enter / Space) triggers action
        if (e.detail === 0 && !disabled) {
          e.stopPropagation();
          if (onTap) onTap();
          else onDropInZone();
        }
      }}
      style={{
        transform: dragging
          ? `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1.12) rotate(-5deg)`
          : 'translate3d(0, 0, 0)',
        transition: dragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        zIndex: dragging ? 60 : undefined,
        touchAction: 'none',
      }}
      className={`select-none border-0 bg-transparent p-0 focus-visible:outline-4 focus-visible:outline-amber-400 rounded-full ${
        disabled ? 'cursor-default opacity-35' : dragging ? 'cursor-grabbing drop-shadow-[0_14px_12px_rgba(82,30,26,0.3)]' : 'cursor-grab hover:scale-105'
      } ${className}`}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
};
