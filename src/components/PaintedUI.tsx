import React from 'react';
import { ASSETS, UI_ASSETS } from '../game/assets';
import type { ChapterId, Recipe } from '../game/types';
import { SpriteCrop, type CropRectPct } from './SpriteCrop';

/**
 * Legacy prop crop rects retained for `propsStatesSheet` until Phase 3 splits
 * stove, skillet, and sink props into standalone transparent PNGs.
 */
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

export type PaintedIconName =
  | 'home'
  | 'book'
  | 'soundOn'
  | 'soundOff'
  | 'music'
  | 'hint'
  | 'fullscreen'
  | 'exitFullscreen'
  | 'prev'
  | 'next'
  | 'play'
  | 'star'
  | 'check'
  | 'lock'
  | 'sparkles'
  | 'heart';

const ICON_SRCS: Record<PaintedIconName, string> = {
  home: UI_ASSETS.iconHome,
  book: UI_ASSETS.iconBook,
  soundOn: UI_ASSETS.iconSoundOn,
  soundOff: UI_ASSETS.iconSoundOff,
  music: UI_ASSETS.iconMusic,
  hint: UI_ASSETS.iconHint,
  fullscreen: UI_ASSETS.iconFullscreen,
  exitFullscreen: UI_ASSETS.iconExitFullscreen,
  prev: UI_ASSETS.iconPrev,
  next: UI_ASSETS.iconNext,
  play: UI_ASSETS.iconPlay,
  star: UI_ASSETS.iconStar,
  check: UI_ASSETS.iconCheck,
  lock: UI_ASSETS.iconLock,
  sparkles: UI_ASSETS.iconSparkles,
  heart: UI_ASSETS.iconHeart,
};

/**
 * Crisp standalone matte sticker-book icon (transparent PNG, zero Lucide/SVG).
 */
export const PaintedIcon: React.FC<{
  name: PaintedIconName;
  size?: number;
  className?: string;
  alt?: string;
}> = ({ name, size = 24, className = '', alt = '' }) => (
  <img
    src={ICON_SRCS[name]}
    alt={alt}
    referrerPolicy="no-referrer"
    draggable={false}
    style={{ width: size, height: size }}
    className={`pointer-events-none shrink-0 object-contain select-none ${className}`}
  />
);

/**
 * Reusable 9-slice border-image frame style so thick cocoa-espresso (#521E1A)
 * outlines and rounded/scalloped corners NEVER warp or stretch at any width.
 */
function nineSliceStyle(
  src: string,
  slice: string,
  borderWidth: string
): React.CSSProperties {
  return {
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderWidth,
    borderImageSource: `url("${src}")`,
    borderImageSlice: `${slice} fill`,
    borderImageRepeat: 'stretch',
    backgroundColor: 'transparent',
  };
}

interface PaintedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'pink' | 'butter' | 'sage' | 'cream';
  children: React.ReactNode;
}

const BUTTON_SRCS = {
  butter: UI_ASSETS.btnButter,
  pink: UI_ASSETS.btnPink,
  sage: UI_ASSETS.btnSage,
  cream: UI_ASSETS.btnCream,
} as const;

/**
 * Matte pastel gouache pill button rendered via CSS 9-slice border-image so
 * thick #521E1A outlines and rounded caps stay uniform at every width (zero
 * `object-fill` stretching and zero glossy specular sheen!).
 */
export const PaintedButton: React.FC<PaintedButtonProps> = ({
  variant = 'butter',
  children,
  className = '',
  disabled,
  style,
  ...rest
}) => (
  <button
    type="button"
    disabled={disabled}
    style={{
      ...nineSliceStyle(BUTTON_SRCS[variant], '56 86 56 86', '11px 22px'),
      ...style,
    }}
    className={`relative inline-flex items-center justify-center p-0 font-[var(--font-display)] font-bold text-[#521E1A] cursor-pointer transition-transform duration-150 hover:scale-[1.04] active:scale-[0.95] active:translate-y-[2px] disabled:opacity-55 disabled:cursor-default disabled:hover:scale-100 select-none ${className}`}
    {...rest}
  >
    <span className="relative z-10 inline-flex items-center justify-center gap-1.5 -translate-y-[1px] whitespace-nowrap">
      {children}
    </span>
  </button>
);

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
    <img
      src={UI_ASSETS.circleCream}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      className="pointer-events-none absolute inset-0 w-full h-full object-contain"
    />
    <span className="relative z-10 inline-flex items-center justify-center">
      {children}
    </span>
  </button>
);

/**
 * Wide matte cream banner rendered via 9-slice `noteFrame` OR crisp fixed
 * aspect-ratio `bannerScallop` so scalloped borders never distort!
 */
export const PaintedBanner: React.FC<{
  children: React.ReactNode;
  className?: string;
  variant?: 'scallop' | 'note' | 'ribbon';
}> = ({ children, className = '', variant = 'note' }) => {
  const sliceStyle =
    variant === 'ribbon'
      ? nineSliceStyle(UI_ASSETS.bannerRibbon, '44 190 52 190', '7px 38px')
      : variant === 'scallop'
      ? nineSliceStyle(UI_ASSETS.bannerScallop, '62 84 62 84', '14px 22px')
      : nineSliceStyle(UI_ASSETS.noteFrame, '54 70 54 70', '8px 16px');

  return (
    <div
      style={sliceStyle}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      <div className="relative z-10 inline-flex items-center justify-center">
        {children}
      </div>
    </div>
  );
};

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
    style={nineSliceStyle(UI_ASSETS.noteFrame, '52 68 52 68', '12px 20px')}
    className={`relative inline-flex items-center cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99] text-left select-none ${className}`}
  >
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
    style={nineSliceStyle(UI_ASSETS.tagButter, '48 64 48 64', '8px 16px')}
    className={`relative inline-flex items-center justify-center font-[var(--font-display)] font-bold text-[#521E1A] whitespace-nowrap select-none ${className}`}
  >
    <span className="relative z-10 -translate-y-[0.5px] leading-none">{children}</span>
  </span>
);

/**
 * Subtle warm-cocoa focus cue (no harsh flat yellow glow halo).
 */
export const PaintedGuideRing: React.FC<{
  className?: string;
  size?: number;
}> = ({ className = '', size }) => (
  <span
    aria-hidden="true"
    style={size ? { width: size, height: size } : undefined}
    className={`pointer-events-none rounded-full border-2 border-dashed border-[#FFF7EA]/75 shadow-[0_0_0_2px_rgba(82,30,26,0.18)] opacity-60 anim-target-pulse select-none ${className}`}
  />
);

/**
 * Cozy matte pill progress bar using pre-cut trough + butter/sage fill PNGs.
 */
export const PaintedProgressBar: React.FC<{
  value: number; // 0 to 1
  variant?: 'butter' | 'sage';
  className?: string;
  ariaLabel?: string;
}> = ({ value, variant = 'butter', className = 'w-32 h-7', ariaLabel }) => {
  const clamped = Math.max(0, Math.min(1, value));
  const fillSrc = variant === 'sage' ? UI_ASSETS.progSage : UI_ASSETS.progButter;
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={`relative flex items-center select-none ${className}`}
    >
      <img
        src={UI_ASSETS.progTrough}
        alt=""
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-contain"
      />
      <div className="relative z-10 w-full h-full px-[10%] py-[20%] overflow-hidden">
        <div
          className="h-full overflow-hidden rounded-full transition-[width] duration-200 ease-out"
          style={{ width: `${clamped * 100}%` }}
        >
          <img
            src={fillSrc}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none w-full h-full object-cover object-left"
          />
        </div>
      </div>
    </div>
  );
};

const CHAPTER_TAB_ASSETS: Record<ChapterId, string> = {
  bento: UI_ASSETS.tabPeach,
  soups: UI_ASSETS.tabFoldButter,
  veggies: UI_ASSETS.tabSage,
  breakfast: UI_ASSETS.tabFoldBlush,
  sweets: UI_ASSETS.tabLavender,
  drinks: UI_ASSETS.tabSky,
};

export const PaintedChapterTab: React.FC<{
  chapterId: ChapterId;
  active: boolean;
  label: string;
  onClick: () => void;
}> = ({ chapterId, active, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative inline-flex items-center justify-center w-[84px] sm:w-[96px] aspect-[284/149] border-0 bg-transparent p-0 font-[var(--font-display)] text-[11px] sm:text-xs font-bold text-[#521E1A] cursor-pointer shrink-0 select-none transition-transform duration-150 ${
      active ? 'scale-105 -translate-y-0.5' : 'opacity-85 hover:opacity-100 hover:-translate-y-0.5'
    }`}
  >
    <img
      src={CHAPTER_TAB_ASSETS[chapterId]}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      className="pointer-events-none absolute inset-0 w-full h-full object-contain"
    />
    <span className="relative z-10 translate-y-[4px] whitespace-nowrap">{label}</span>
  </button>
);

export const PaintedBadge: React.FC<{
  variant: 'avatar' | 'butter' | 'scallop' | 'stitched';
  children: React.ReactNode;
  className?: string;
}> = ({ variant, children, className = '' }) => {
  const src =
    variant === 'avatar'
      ? UI_ASSETS.badgeAvatar
      : variant === 'butter'
      ? UI_ASSETS.badgeButter
      : variant === 'scallop'
      ? UI_ASSETS.badgeScallop
      : UI_ASSETS.badgeStitched;
  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-contain"
      />
      <span className="relative z-10 inline-flex items-center justify-center w-full h-full">
        {children}
      </span>
    </span>
  );
};

/**
 * Hand-painted pouring pastel aqua water stream & frothy splash cushion
 * from `propsStatesSheet`.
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
    className={`pointer-events-none object-contain anim-water-stream ${className}`}
  />
);

/**
 * Hand-painted coral rotary faucet knob handle from `propsStatesSheet`,
 * smoothly rotating from 0° (off) to 110° (on) when toggled!
 * Uses outer-edge alpha cut (NO aggressive clearEnclosedWhite hole punching!).
 */
export const PaintedFaucetKnob: React.FC<{
  turnedOn: boolean;
  className?: string;
}> = ({ turnedOn, className = '' }) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.faucetKnob}
    clearEnclosedWhite
    enclosedThreshold={250}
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
