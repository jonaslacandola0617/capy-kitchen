import React from 'react';
import { UI_ASSETS } from '../game/assets';
import { PaintedTag } from './PaintedUI';

/**
 * Clean matte white-gloved helper hand sticker (transparent PNG, zero pink
 * fingernails, zero SVG shapes).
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
      <PaintedTag className="mb-0.5 text-xs leading-none">
        {label}
      </PaintedTag>
    )}
    <img
      src={UI_ASSETS.helperGlove}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      style={{ width: 54, height: 66 }}
      className="object-contain drop-shadow-[0_4px_3px_rgba(82,30,26,0.22)] select-none"
    />
  </div>
);
