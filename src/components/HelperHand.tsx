import React from 'react';
import { ASSETS } from '../game/assets';
import { PaintedTag, UI_RECTS } from './PaintedUI';
import { SpriteCrop } from './SpriteCrop';

/**
 * Hand-drawn Stef Scribbles pointing mitten helper hand cropped from
 * `uiHanddrawnSheet` (zero SVG shapes!).
 */
export const HelperHand: React.FC<{ className?: string; label?: string }> = ({
  className = '',
  label,
}) => (
  <div
    className={`pointer-events-none flex flex-col items-center anim-helper-bounce z-30 ${className}`}
    aria-hidden="true"
  >
    {label && (
      <PaintedTag className="mb-0.5 px-4 py-1.5 text-xs leading-none">
        {label}
      </PaintedTag>
    )}
    <SpriteCrop
      src={ASSETS.uiHanddrawnSheet}
      rectPct={UI_RECTS.helperMitten}
      alt=""
      style={{ width: 58, height: 64 }}
      className="object-contain drop-shadow-[0_4px_3px_rgba(82,30,26,0.22)]"
    />
  </div>
);
