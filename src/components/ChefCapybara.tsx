import React, { useEffect, useState } from 'react';
import { CHARACTER_ASSETS } from '../game/assets';
import { PaintedIcon } from './PaintedUI';

interface ChefCapybaraProps {
  mood?: 'idle' | 'happy' | 'helper' | 'proud' | 'cooking' | 'munch';
  className?: string;
  size?: number;
}

export const ChefCapybara: React.FC<ChefCapybaraProps> = ({
  mood = 'idle',
  className = '',
  size = 150,
}) => {
  const [frame, setFrame] = useState<'happy' | 'blink' | 'munch'>(
    mood === 'munch' ? 'munch' : 'happy'
  );

  // Periodic soft blink every ~3.2–4.8s during idle / cooking / helper moods,
  // and joyful happy ↔ munch bounce during celebration / proud moods.
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    let unblinkTimer: number | undefined;

    if (mood === 'munch' || mood === 'proud') {
      setFrame('munch');
      timer = window.setInterval(() => {
        if (!active) return;
        setFrame((prev) => (prev === 'munch' ? 'happy' : 'munch'));
      }, 520);
      return () => {
        active = false;
        if (timer !== undefined) window.clearInterval(timer);
      };
    }

    setFrame('happy');
    const scheduleBlink = () => {
      const delay = 3200 + Math.random() * 1600;
      timer = window.setTimeout(() => {
        if (!active) return;
        setFrame('blink');
        unblinkTimer = window.setTimeout(() => {
          if (!active) return;
          setFrame('happy');
          scheduleBlink();
        }, 165);
      }, delay);
    };
    scheduleBlink();

    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
      if (unblinkTimer !== undefined) window.clearTimeout(unblinkTimer);
    };
  }, [mood]);

  const animClass =
    mood === 'happy' || mood === 'proud' || mood === 'munch'
      ? 'anim-happy'
      : mood === 'helper'
      ? 'anim-helper-bounce'
      : 'anim-breathe';

  const imgSrc =
    frame === 'blink'
      ? CHARACTER_ASSETS.capyBlink
      : frame === 'munch'
      ? CHARACTER_ASSETS.capyMunch
      : CHARACTER_ASSETS.capyHappy;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${animClass} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={imgSrc}
        alt="Chef Capybara"
        referrerPolicy="no-referrer"
        draggable={false}
        className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_6px_6px_rgba(82,30,26,0.22)]"
      />
      {(mood === 'happy' || mood === 'proud' || mood === 'munch') && (
        <PaintedIcon
          name="heart"
          size={Math.max(20, Math.round(size * 0.24))}
          className="absolute -top-2 right-0 drop-shadow-sm"
        />
      )}
      {mood === 'helper' && (
        <PaintedIcon
          name="star"
          size={Math.max(20, Math.round(size * 0.24))}
          className="absolute -top-3 right-0 drop-shadow-sm"
        />
      )}
    </div>
  );
};
