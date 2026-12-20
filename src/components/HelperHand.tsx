import React from 'react';
import { UI_ASSETS } from '../game/assets';
import { PaintedTag } from './PaintedUI';

export type HelperHandMode = 'tap' | 'drag' | 'scrub' | 'slice' | 'circle';

interface HelperHandProps {
  className?: string;
  label?: string;
  mode?: HelperHandMode;
  /** Travel offset in px for drag / slice / scrub path animations. */
  pathX?: number;
  pathY?: number;
}

/**
 * Clean matte white-gloved helper hand sticker (transparent PNG, zero pink
 * fingernails, zero SVG shapes) that animates smoothly along real gesture paths:
 * tap, drag (start -> end), scrub (back-and-forth), slice (across cut line),
 * or circle (stirring).
 */
export const HelperHand: React.FC<HelperHandProps> = ({
  className = '',
  label,
  mode = 'tap',
  pathX = 72,
  pathY = 0,
}) => {
  const animClass =
    mode === 'drag'
      ? 'anim-helper-drag'
      : mode === 'scrub'
      ? 'anim-helper-scrub'
      : mode === 'slice'
      ? 'anim-helper-slice'
      : mode === 'circle'
      ? 'anim-helper-circle'
      : 'anim-helper-bounce';

  const cssVars = {
    '--hx': `${pathX}px`,
    '--hy': `${pathY}px`,
  } as React.CSSProperties;

  return (
    <div
      className={`pointer-events-none flex flex-col items-center z-30 ${className}`}
      aria-hidden="true"
    >
      {/* Subtle dotted guide trail for drag / slice gestures */}
      {(mode === 'drag' || mode === 'slice') && (
        <div
          className="absolute left-1/2 top-1/2 flex items-center gap-2 -z-10"
          style={{
            transform: `translate(-10%, -50%) rotate(${Math.atan2(pathY, pathX)}rad)`,
            transformOrigin: 'left center',
            width: Math.max(36, Math.hypot(pathX, pathY) * 0.85),
          }}
        >
          <span className="h-1.5 w-full rounded-full border-b-[3.5px] border-dotted border-[#521E1A]/45" />
        </div>
      )}

      <div className={`flex flex-col items-center ${animClass}`} style={cssVars}>
        {label && (
          <PaintedTag className="mb-0.5 text-xs leading-none">
            {label}
          </PaintedTag>
        )}
        <img
          src={UI_ASSETS.helperGlove}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          style={{ width: 52, height: 64 }}
          className="object-contain drop-shadow-[0_4px_3px_rgba(82,30,26,0.22)] select-none"
        />
      </div>
    </div>
  );
};
