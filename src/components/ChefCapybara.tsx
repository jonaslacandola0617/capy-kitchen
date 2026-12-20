import React from 'react';
import { ASSETS } from '../game/assets';
import { TransparentImg } from './TransparentImg';

interface ChefCapybaraProps {
  mood?: 'idle' | 'happy' | 'helper' | 'proud' | 'cooking';
  className?: string;
  size?: number;
}

export const ChefCapybara: React.FC<ChefCapybaraProps> = ({
  mood = 'idle',
  className = '',
  size = 150,
}) => {
  const animClass =
    mood === 'happy' || mood === 'proud'
      ? 'anim-happy'
      : mood === 'helper'
      ? 'anim-helper-bounce'
      : 'anim-breathe';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${animClass} ${className}`}
      style={{ width: size, height: size }}
    >
      <TransparentImg
        src={ASSETS.chefCapybaraHappy}
        alt="Chef Capybara"
        className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_6px_6px_rgba(82,30,26,0.22)]"
      />
      {(mood === 'happy' || mood === 'proud') && (
        <svg
          viewBox="0 0 40 40"
          className="pointer-events-none absolute -top-2 right-0 w-9 h-9 drop-shadow-sm"
          aria-hidden="true"
        >
          <path
            d="M20 12 C15 4 4 7 4 16 C4 25 20 34 20 34 C20 34 36 25 36 16 C36 7 25 4 20 12 Z"
            fill="#F99EB1"
            stroke="#521E1A"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {mood === 'helper' && (
        <svg
          viewBox="0 0 40 40"
          className="pointer-events-none absolute -top-3 right-0 w-9 h-9"
          aria-hidden="true"
        >
          <path
            d="M20 3 L24.5 14 L36 15 L27 23 L29.5 35 L20 28.5 L10.5 35 L13 23 L4 15 L15.5 14 Z"
            fill="#FFE376"
            stroke="#521E1A"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
};
