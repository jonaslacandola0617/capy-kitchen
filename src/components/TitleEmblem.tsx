import React from 'react';

export const TitleEmblem: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`flex flex-col items-center text-center select-none ${className}`}
    role="img"
    aria-label="Capy Kitchen"
  >
    <span
      className="font-[var(--font-display)] font-bold tracking-tight leading-none text-[#FFF6DC]"
      style={{
        fontSize: 'clamp(3.2rem, 8.2vw, 6.2rem)',
        WebkitTextStroke: '10px #521E1A',
        paintOrder: 'stroke fill',
        filter: 'drop-shadow(0 8px 0 rgba(82, 30, 26, 0.35))',
      }}
    >
      Capy Kitchen
    </span>
    <p
      className="mt-2 font-[var(--font-display)] font-bold text-[#521E1A] tracking-wide"
      style={{
        fontSize: 'clamp(1.05rem, 2.2vw, 1.55rem)',
        textShadow: '0 2px 0 rgba(255, 249, 237, 0.85)',
      }}
    >
      Cozy Cooking &amp; First Words
    </p>
  </div>
);
