import React from 'react';
import { UI_ASSETS } from '../game/assets';

/**
 * Cozy portrait-only orientation prompt so the 16:9 horizontal kitchen never
 * shrinks into a tiny letterboxed strip when a phone is held vertically.
 */
export const RotateOverlay: React.FC = () => (
  <div
    className="portrait-rotate-overlay fixed inset-0 z-[200] items-center justify-center bg-[#FFF5E4]/98 p-6 text-center"
    role="status"
    aria-live="polite"
  >
    <div className="cozy-card flex flex-col items-center gap-4 px-7 py-8 max-w-[300px]">
      <div className="relative flex items-center justify-center w-24 h-24">
        <div
          className="w-16 h-10 rounded-xl border-[3.5px] border-[#521E1A] bg-[#FFE376] shadow-[0_4px_0_#521E1A] flex items-center justify-center"
          style={{ animation: 'rotatePhoneHint 2.2s ease-in-out infinite' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#521E1A] mr-auto ml-1.5" />
          <img
            src={UI_ASSETS.iconSparkles}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-5 h-5 object-contain mr-2"
          />
        </div>
      </div>
      <h2 className="font-[var(--font-display)] text-2xl font-bold text-[#521E1A] leading-tight">
        Rotate to landscape
      </h2>
      <p className="text-sm font-bold text-[#783C32] leading-snug">
        Turn your phone sideways to play Capy Kitchen in full 16:9 view.
      </p>
    </div>
  </div>
);
