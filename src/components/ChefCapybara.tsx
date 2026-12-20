import React from 'react';
import { ASSETS } from '../game/assets';
import { PaintedIcon } from './PaintedUI';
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
        <PaintedIcon
          name="heart"
          size={36}
          className="absolute -top-2 right-0 drop-shadow-sm"
        />
      )}
      {mood === 'helper' && (
        <PaintedIcon
          name="star"
          size={36}
          className="absolute -top-3 right-0 drop-shadow-sm"
        />
      )}
    </div>
  );
};
