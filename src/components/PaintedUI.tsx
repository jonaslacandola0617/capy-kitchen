import React from 'react';
import { ASSETS } from '../game/assets';
import type { Recipe } from '../game/types';
import { SpriteCrop, type CropRectPct } from './SpriteCrop';

/**
 * Exact normalized bounding boxes measured directly from the 1376×768 sprite
 * sheets so off-grid hand-painted elements never clip or pull in neighbor art!
 */
export const UI_RECTS: Record<
  | 'pinkButton'
  | 'butterButton'
  | 'creamCircle'
  | 'scallopedBanner'
  | 'helperMitten'
  | 'guideRing'
  | 'noteFrame'
  | 'ovalTag',
  CropRectPct
> = {
  pinkButton: { x: 0.0123, y: 0.1482, w: 0.2282, h: 0.2243 },
  butterButton: { x: 0.2623, y: 0.1482, w: 0.2282, h: 0.2243 },
  creamCircle: { x: 0.5211, y: 0.117, w: 0.1613, h: 0.2816 },
  scallopedBanner: { x: 0.6955, y: 0.1482, w: 0.2951, h: 0.2348 },
  helperMitten: { x: 0.0472, y: 0.5493, w: 0.1613, h: 0.3858 },
  guideRing: { x: 0.2594, y: 0.5441, w: 0.2311, h: 0.3962 },
  noteFrame: { x: 0.5094, y: 0.5753, w: 0.3096, h: 0.3337 },
  ovalTag: { x: 0.8408, y: 0.6691, w: 0.1265, h: 0.141 },
};

export const PROPS_RECTS: Record<
  | 'basketCarrots'
  | 'basketStarfruit'
  | 'basketMixed'
  | 'prepDish'
  | 'oiledSkillet'
  | 'cookedSkillet'
  | 'waterStream'
  | 'faucetKnob',
  CropRectPct
> = {
  basketCarrots: { x: 0.0153, y: 0.0545, w: 0.2398, h: 0.4066 },
  basketStarfruit: { x: 0.274, y: 0.0597, w: 0.2137, h: 0.4014 },
  basketMixed: { x: 0.5036, y: 0.0493, w: 0.2282, h: 0.4118 },
  prepDish: { x: 0.7536, y: 0.1222, w: 0.2282, h: 0.2973 },
  oiledSkillet: { x: 0.0327, y: 0.5389, w: 0.2253, h: 0.4223 },
  cookedSkillet: { x: 0.275, y: 0.495, w: 0.235, h: 0.47 },
  waterStream: { x: 0.5356, y: 0.5128, w: 0.1788, h: 0.4327 },
  faucetKnob: { x: 0.7653, y: 0.5701, w: 0.205, h: 0.3493 },
};

interface PaintedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'pink' | 'butter';
  children: React.ReactNode;
}

/**
 * Hand-painted puffy Stef Scribbles pill button using real gouache artwork
 * cropped from `uiHanddrawnSheet` (zero CSS box-shadow pill fakes!).
 */
export const PaintedButton: React.FC<PaintedButtonProps> = ({
  variant = 'butter',
  children,
  className = '',
  disabled,
  ...rest
}) => {
  const rect = variant === 'pink' ? UI_RECTS.pinkButton : UI_RECTS.butterButton;
  return (
    <button
      type="button"
      disabled={disabled}
      className={`relative inline-flex items-center justify-center border-0 bg-transparent p-0 font-[var(--font-display)] font-bold text-[#521E1A] cursor-pointer transition-transform duration-150 hover:scale-[1.04] active:scale-[0.95] active:translate-y-[2px] disabled:opacity-55 disabled:cursor-default disabled:hover:scale-100 select-none ${className}`}
      {...rest}
    >
      <SpriteCrop
        src={ASSETS.uiHanddrawnSheet}
        rectPct={rect}
        alt=""
        className="pointer-events-none absolute inset-0 w-full h-full object-fill"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5 -translate-y-[1px] whitespace-nowrap">
        {children}
      </span>
    </button>
  );
};

interface PaintedCircleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const PaintedCircleButton: React.FC<PaintedCircleButtonProps> = ({
  children,
  className = '',
  ...rest
}) => (
  <button
    type="button"
    className={`relative inline-flex items-center justify-center border-0 bg-transparent p-0 text-[#521E1A] cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 select-none ${className}`}
    {...rest}
  >
    <SpriteCrop
      src={ASSETS.uiHanddrawnSheet}
      rectPct={UI_RECTS.creamCircle}
      alt=""
      className="pointer-events-none absolute inset-0 w-full h-full object-contain"
    />
    <span className="relative z-10 inline-flex items-center justify-center">
      {children}
    </span>
  </button>
);

export const PaintedBanner: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`relative inline-flex items-center justify-center ${className}`}>
    <SpriteCrop
      src={ASSETS.uiHanddrawnSheet}
      rectPct={UI_RECTS.scallopedBanner}
      alt=""
      className="pointer-events-none absolute inset-0 w-full h-full object-fill"
    />
    <div className="relative z-10 inline-flex items-center justify-center">
      {children}
    </div>
  </div>
);

export const PaintedNoteFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  onClick?: () => void;
  ariaLabel?: string;
}> = ({ children, className = '', innerClassName = '', onClick, ariaLabel }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    className={`relative inline-flex items-center border-0 bg-transparent cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99] text-left select-none ${className}`}
  >
    <SpriteCrop
      src={ASSETS.uiHanddrawnSheet}
      rectPct={UI_RECTS.noteFrame}
      alt=""
      className="pointer-events-none absolute inset-0 w-full h-full object-fill"
    />
    <div className={`relative z-10 flex items-center w-full ${innerClassName}`}>
      {children}
    </div>
  </button>
);

export const PaintedTag: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <span
    className={`relative inline-flex items-center justify-center font-[var(--font-display)] font-bold text-[#521E1A] whitespace-nowrap select-none ${className}`}
  >
    <SpriteCrop
      src={ASSETS.uiHanddrawnSheet}
      rectPct={UI_RECTS.ovalTag}
      alt=""
      className="pointer-events-none absolute inset-0 w-full h-full object-fill"
    />
    <span className="relative z-10 -translate-y-[0.5px]">{children}</span>
  </span>
);

/**
 * Hand-drawn wobbly golden-yellow dashed crayon guide ring — transparent center!
 */
export const PaintedGuideRing: React.FC<{
  className?: string;
  size?: number;
}> = ({ className = '', size }) => (
  <SpriteCrop
    src={ASSETS.uiHanddrawnSheet}
    rectPct={UI_RECTS.guideRing}
    clearEnclosedWhite
    enclosedThreshold={240}
    alt=""
    style={size ? { width: size, height: size } : undefined}
    className={`pointer-events-none object-contain anim-helper-pulse ${className}`}
  />
);

/**
 * Hand-painted pouring pastel aqua water stream & frothy splash cushion
 * from `propsStatesSheet` (replaces SVG gradient tubes!).
 */
export const PaintedWaterStream: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className = '', style }) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.waterStream}
    alt=""
    style={style}
    className={`pointer-events-none object-fill anim-water-stream ${className}`}
  />
);

/**
 * Hand-painted coral rotary faucet knob handle from `propsStatesSheet`,
 * smoothly rotating from 0° (off) to 110° (on) when toggled!
 */
export const PaintedFaucetKnob: React.FC<{
  turnedOn: boolean;
  className?: string;
}> = ({ turnedOn, className = '' }) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.faucetKnob}
    clearEnclosedWhite
    enclosedThreshold={244}
    alt=""
    style={{
      transform: turnedOn ? 'rotate(110deg)' : 'rotate(0deg)',
      transition: 'transform 520ms cubic-bezier(0.34, 1.56, 0.64, 1)',
    }}
    className={`pointer-events-none w-full h-full object-contain ${className}`}
  />
);

export const PaintedOiledSkillet: React.FC<{
  className?: string;
}> = ({ className = '' }) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.oiledSkillet}
    clearEnclosedWhite
    alt="Warm skillet coated with shimmering golden oil"
    className={`pointer-events-none w-full h-full object-contain ${className}`}
  />
);

export const PaintedCookedSkillet: React.FC<{
  className?: string;
}> = ({ className = '' }) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.cookedSkillet}
    clearEnclosedWhite
    enclosedThreshold={250}
    alt="Sizzling cooked stir-fry skillet"
    className={`pointer-events-none w-full h-full object-contain ${className}`}
  />
);

export const PaintedPrepDish: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 128, className = '' }) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.prepDish}
    alt="Scalloped cream prep dish"
    style={{ width: size, height: size }}
    className={`pointer-events-none object-contain ${className}`}
  />
);

/**
 * Returns the real painted finished dish cell from `finishedDishesSheet`
 * when the recipe has a bespoke painted final presentation!
 */
export function getFinishedDishCell(recipe: Recipe): {
  col: number;
  row: number;
} | null {
  const n = recipe.name.toLowerCase();
  if (recipe.id === 1 || n.includes('bento')) return { col: 0, row: 0 };
  if (n.includes('sunny egg rice') || n.includes('egg rice')) return { col: 1, row: 0 };
  if (n.includes('butter carrot') || n.includes('glazed carrot') || n.includes('honey carrot'))
    return { col: 0, row: 1 };
  if (n.includes('garden soup') || n.includes('veggie soup') || recipe.plateStyle === 'bowl')
    return { col: 1, row: 1 };
  return null;
}

export const PaintedFinishedDish: React.FC<{
  recipe: Recipe;
  size?: number;
  className?: string;
}> = ({ recipe, size = 180, className = '' }) => {
  const cell = getFinishedDishCell(recipe);
  if (!cell) return null;
  return (
    <SpriteCrop
      src={ASSETS.finishedDishesSheet}
      cols={2}
      rows={2}
      col={cell.col}
      row={cell.row}
      insetPct={0.03}
      alt={recipe.name}
      style={{ width: size, height: size }}
      className={`pointer-events-none object-contain ${className}`}
    />
  );
};
