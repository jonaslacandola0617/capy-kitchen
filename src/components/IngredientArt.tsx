import React from 'react';
import { ASSETS } from '../game/assets';
import { INGREDIENTS } from '../game/ingredients';
import type { IngredientId } from '../game/types';
import { SpriteCrop } from './SpriteCrop';

export type IngredientVisualState =
  | 'raw'
  | 'dirty'
  | 'clean'
  | 'cracked'
  | 'midcut'
  | 'chopped'
  | 'cooked'
  | 'scrap';

interface IngredientArtProps {
  id: IngredientId;
  size?: number;
  state?: IngredientVisualState;
  className?: string;
}

const INK = '#521E1A';

interface SheetCell {
  sheet: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
}

// Cohesive Stef Scribbles painted whole/raw sprites
const RAW_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  // Real whole uncut starfruit from cut_states_sheet!
  starfruit: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 0, row: 0 },

  // ingredients_sheet_a (4x2)
  salmon: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 1, row: 0 },
  sausage: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 2, row: 0 },
  carrot: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 0, row: 1 },
  broccoli: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 1, row: 1 },
  tomato: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 2, row: 1 },

  // egg_states_sheet (2x2) -> FRESH WHOLE SPECKLED EGG for raw!
  egg: { sheet: ASSETS.eggStatesSheet, cols: 2, rows: 2, col: 0, row: 0 },

  // painted_veggies_states_a (4x2) -> rice mound (NO pink bowl!) + whole golden potato
  rice: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 0, row: 1 },
  potato: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 3, row: 1 },

  // painted_veggies_garden_b (4x2)
  strawberry: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 0, row: 0 },
  banana: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 1, row: 0 },
  apple: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 2, row: 0 },
  corn: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 3, row: 0 },
  mushroom: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 0, row: 1 },
  pumpkin: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 1, row: 1 },
  pepper: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 2, row: 1 },
  bread: { sheet: ASSETS.paintedVeggiesGardenB, cols: 4, rows: 2, col: 3, row: 1 },

  // painted_scraps_pantry_c (4x2)
  milk: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 2, row: 0 },
  honey: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 0 },
  cheese: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 0, row: 1 },
  butter: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 1, row: 1 },
};

// Dedicated REAL painted dirty & freshly washed clean sprites (ZERO SVG mud blobs!)
const DIRTY_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  carrot: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 0, row: 0 },
  starfruit: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 2, row: 0 },
  tomato: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 0, row: 1 },
  broccoli: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 2, row: 1 },
};

const CLEAN_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  carrot: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 1, row: 0 },
  starfruit: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 3, row: 0 },
  tomato: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 1, row: 1 },
  broccoli: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 3, row: 1 },
};

// Dedicated REAL painted midway-cut states (NO fake white line overlay!)
const MIDCUT_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  starfruit: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 1, row: 0 },
  salmon: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 2, row: 0 },
  sausage: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 3, row: 0 },
  carrot: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 0, row: 1 },
  broccoli: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 1, row: 1 },
  tomato: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 2, row: 1 },
};

// Dedicated REAL painted chopped/cut pieces
const CHOPPED_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  carrot: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 0, row: 0 },
  broccoli: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 1, row: 0 },
  tomato: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 2, row: 0 },
  salmon: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 3, row: 0 },
  sausage: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 1, row: 1 },
  starfruit: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 2, row: 1 },
};

// Dedicated REAL painted scrap sprites (eggshell halves, carrot tops, tomato stems, trimmed peels)
const SCRAP_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  egg: { sheet: ASSETS.eggStatesSheet, cols: 2, rows: 2, col: 1, row: 0 },
  carrot: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 2, row: 1 },
  radish: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 2, row: 1 },
  tomato: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 1 },
  pepper: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 1 },
  strawberry: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 1 },
  broccoli: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 3, row: 1 },
  potato: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 3, row: 1 },
  onion: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 3, row: 1 },
};

const EGG_RAW_BOWL: SheetCell = {
  sheet: ASSETS.eggStatesSheet,
  cols: 2,
  rows: 2,
  col: 0,
  row: 1,
};

const EGG_COOKED_SUNNY: SheetCell = {
  sheet: ASSETS.eggStatesSheet,
  cols: 2,
  rows: 2,
  col: 1,
  row: 1,
};

function renderCell(cell: SheetCell, alt: string, className = '', style?: React.CSSProperties) {
  return (
    <SpriteCrop
      src={cell.sheet}
      cols={cell.cols}
      rows={cell.rows}
      col={cell.col}
      row={cell.row}
      insetPct={0.035}
      alt={alt}
      className={`w-full h-full object-contain ${className}`}
      style={style}
    />
  );
}

export const IngredientArt: React.FC<IngredientArtProps> = ({
  id,
  size = 86,
  state = 'raw',
  className = '',
}) => {
  const def = INGREDIENTS[id];

  // === Special 4-state real-world EGG lifecycle ===
  if (id === 'egg') {
    if (state === 'cracked') {
      return (
        <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label="Raw cracked egg in bowl">
          {renderCell(EGG_RAW_BOWL, 'Raw cracked egg in bowl')}
        </div>
      );
    }
    if (state === 'cooked') {
      return (
        <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label="Cooked sunny-side-up egg">
          {renderCell(EGG_COOKED_SUNNY, 'Cooked sunny-side-up egg')}
        </div>
      );
    }
    if (state === 'scrap') {
      return (
        <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label="Cracked eggshells">
          {renderCell(SCRAP_SPRITES.egg!, 'Cracked eggshells')}
        </div>
      );
    }
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label="Fresh whole egg">
        {renderCell(RAW_SPRITES.egg!, 'Fresh whole egg')}
      </div>
    );
  }

  // === Painted compost scraps ===
  if (state === 'scrap' && SCRAP_SPRITES[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={def.scrapName}>
        {renderCell(SCRAP_SPRITES[id]!, def.scrapName)}
      </div>
    );
  }

  // === Real painted dirty / clean sprites ===
  if (state === 'dirty' && DIRTY_SPRITES[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={`Muddy ${def.name}`}>
        {renderCell(DIRTY_SPRITES[id]!, `Muddy ${def.name}`)}
      </div>
    );
  }
  if (state === 'clean' && CLEAN_SPRITES[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={`Clean ${def.name}`}>
        {renderCell(CLEAN_SPRITES[id]!, `Clean ${def.name}`)}
      </div>
    );
  }

  // === Real painted midway-cut sprites ===
  if (state === 'midcut' && MIDCUT_SPRITES[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={`Half-cut ${def.name}`}>
        {renderCell(MIDCUT_SPRITES[id]!, `Half-cut ${def.name}`)}
      </div>
    );
  }

  // === Real painted chopped/cooked sprites ===
  if ((state === 'chopped' || state === 'cooked') && CHOPPED_SPRITES[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={`Sliced ${def.name}`}>
        {renderCell(CHOPPED_SPRITES[id]!, `Sliced ${def.name}`)}
      </div>
    );
  }

  // === Painted raw / pantry sprites ===
  const rawCell = RAW_SPRITES[id];
  if (rawCell && state !== 'scrap') {
    if ((state === 'midcut' || state === 'chopped' || state === 'cooked') && def.prepAction === 'chop') {
      return (
        <div
          className={`relative shrink-0 ${className}`}
          style={{ width: size, height: size }}
          aria-label={`Sliced ${def.name}`}
          role="img"
        >
          <SpriteCrop
            src={rawCell.sheet}
            cols={rawCell.cols}
            rows={rawCell.rows}
            col={rawCell.col}
            row={rawCell.row}
            insetPct={0.04}
            alt=""
            className="absolute inset-0 w-full h-full object-contain"
            style={{
              clipPath: 'polygon(0 0, 56% 0, 46% 100%, 0 100%)',
              transform: 'translate(-7%, 3%) rotate(-9deg)',
            }}
          />
          <SpriteCrop
            src={rawCell.sheet}
            cols={rawCell.cols}
            rows={rawCell.rows}
            col={rawCell.col}
            row={rawCell.row}
            insetPct={0.04}
            alt={`Sliced ${def.name}`}
            className="absolute inset-0 w-full h-full object-contain"
            style={{
              clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 42% 100%)',
              transform: 'translate(7%, -2%) rotate(9deg)',
            }}
          />
        </div>
      );
    }

    return (
      <div
        className={`relative shrink-0 ${className}`}
        style={{ width: size, height: size }}
        aria-label={def.name}
        role="img"
      >
        {renderCell(
          rawCell,
          def.name,
          '',
          state === 'dirty'
            ? { filter: 'sepia(0.28) brightness(0.86) saturate(0.8)' }
            : undefined
        )}
      </div>
    );
  }

  // === Fallback matching chunky maroon-outlined SVG art for secondary ingredients ===
  if (state === 'scrap') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className} aria-label={def.scrapName}>
        <path
          d="M28 60 Q22 36 46 32 Q62 18 76 38 Q86 56 64 68 Q46 78 28 60 Z"
          fill={def.scrapColor}
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M40 48 Q54 44 64 56" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.65" />
        <ellipse cx="42" cy="40" rx="6" ry="3.5" fill="#FFFDF6" fillOpacity="0.55" transform="rotate(-18 42 40)" />
      </svg>
    );
  }

  if (state === 'chopped' || (state === 'cooked' && def.prepAction === 'chop')) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className} aria-label={`Chopped ${def.name}`}>
        <g transform="rotate(-10 34 56)">
          <rect x="16" y="42" width="36" height="28" rx="11" fill={def.primaryColor} stroke={INK} strokeWidth="5" />
          <rect x="23" y="48" width="22" height="16" rx="7" fill={def.accentColor} fillOpacity="0.85" />
        </g>
        <g transform="rotate(14 66 50)">
          <rect x="46" y="34" width="36" height="28" rx="11" fill={def.primaryColor} stroke={INK} strokeWidth="5" />
          <rect x="53" y="40" width="22" height="16" rx="7" fill={def.accentColor} fillOpacity="0.85" />
        </g>
        <g transform="rotate(-4 52 72)">
          <ellipse cx="52" cy="70" rx="18" ry="12" fill={def.primaryColor} stroke={INK} strokeWidth="5" />
          <ellipse cx="52" cy="68" rx="10" ry="6" fill={def.accentColor} fillOpacity="0.8" />
        </g>
      </svg>
    );
  }

  const renderShape = () => {
    switch (id) {
      case 'lettuce':
      case 'cabbage':
        return (
          <>
            <path d="M22 58 C14 36 32 22 44 26 C52 14 76 20 76 38 C88 48 80 74 62 76 C48 86 24 80 22 58 Z" fill={def.primaryColor} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M50 76 V42 M50 56 L36 46 M50 52 L64 43" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeOpacity="0.6" />
            <ellipse cx="36" cy="38" rx="7" ry="4" fill="#E9F9DA" transform="rotate(-25 36 38)" />
          </>
        );
      case 'bokchoy':
        return (
          <>
            <path d="M36 42 C24 26 38 14 50 22 C62 14 76 26 64 42 Z" fill="#77BF57" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M34 40 C26 56 32 82 50 84 C68 82 74 56 66 40 Q50 48 34 40 Z" fill="#F2F7EB" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M50 44 V78 M42 52 L45 72 M58 52 L55 72" stroke="#C7D9B8" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'onion':
        return (
          <>
            <path d="M50 18 L44 30 C24 38 22 66 34 78 Q50 88 66 78 C78 66 76 38 56 30 Z" fill="#F2C57C" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M50 32 C38 44 38 66 46 78 M50 32 C62 44 62 66 54 78" stroke="#C99242" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="38" cy="50" rx="5" ry="9" fill="#FFF2D6" transform="rotate(14 38 50)" />
          </>
        );
      case 'cucumber':
        return (
          <>
            <rect x="20" y="34" width="60" height="32" rx="16" transform="rotate(-24 50 50)" fill="#67B868" stroke={INK} strokeWidth="5" />
            <circle cx="40" cy="52" r="2.8" fill="#468A47" />
            <circle cx="54" cy="45" r="2.8" fill="#468A47" />
            <ellipse cx="36" cy="44" rx="7" ry="3.5" fill="#B6E6A3" transform="rotate(-24 36 44)" />
          </>
        );
      case 'peas':
        return (
          <>
            <path d="M18 62 C26 24 62 18 82 36 C74 72 38 82 18 62 Z" fill="#77BE52" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <circle cx="38" cy="55" r="8.5" fill="#BCEB99" stroke={INK} strokeWidth="4" />
            <circle cx="52" cy="46" r="8.5" fill="#BCEB99" stroke={INK} strokeWidth="4" />
            <circle cx="66" cy="39" r="7.5" fill="#BCEB99" stroke={INK} strokeWidth="4" />
          </>
        );
      case 'garlic':
        return (
          <>
            <path d="M50 18 C46 30 24 38 26 62 C28 80 72 80 74 62 C76 38 54 30 50 18 Z" fill="#F8EFE0" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M44 34 Q38 56 44 75 M56 34 Q62 56 56 75" stroke="#DEC9AC" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'radish':
        return (
          <>
            <path d="M50 28 C40 12 28 16 36 30 M50 28 C60 12 72 16 64 30" fill="#75B852" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <circle cx="50" cy="56" r="24" fill="#ED6F82" stroke={INK} strokeWidth="5" />
            <path d="M32 62 Q50 86 68 62 Q50 72 32 62 Z" fill="#FFF5F6" stroke={INK} strokeWidth="3.5" />
          </>
        );
      case 'noodle':
        return (
          <>
            <path d="M22 50 Q36 28 50 50 T78 50" stroke="#F4D372" strokeWidth="14" strokeLinecap="round" />
            <path d="M22 50 Q36 28 50 50 T78 50" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M26 62 Q40 42 54 62 T76 62" stroke="#FFE8A3" strokeWidth="11" strokeLinecap="round" />
            <path d="M26 62 Q40 42 54 62 T76 62" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'tofu':
        return (
          <>
            <rect x="22" y="30" width="56" height="44" rx="10" fill="#FFF9ED" stroke={INK} strokeWidth="5" />
            <path d="M26 36 H74" stroke="#F0DEC2" strokeWidth="5" strokeLinecap="round" />
          </>
        );
      case 'peach':
        return (
          <>
            <path d="M50 26 C56 14 68 16 64 26 Z" fill="#78BE54" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M50 30 C30 22 18 40 24 62 C30 80 46 84 50 82 C54 84 70 80 76 62 C82 40 70 22 50 30 Z" fill="#FFB08E" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M50 32 C42 46 42 66 50 80" stroke="#F08074" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'blueberry':
        return (
          <>
            <circle cx="38" cy="58" r="19" fill="#6E85D6" stroke={INK} strokeWidth="5" />
            <circle cx="62" cy="54" r="20" fill="#7F96E6" stroke={INK} strokeWidth="5" />
            <circle cx="52" cy="42" r="4" fill={INK} />
          </>
        );
      case 'mango':
        return (
          <>
            <path d="M30 42 C24 22 54 18 70 36 C82 52 72 80 50 82 C28 84 26 62 30 42 Z" fill="#FFB83F" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <ellipse cx="42" cy="42" rx="6" ry="11" fill="#FFE38A" transform="rotate(-14 42 42)" />
          </>
        );
      case 'avocado':
        return (
          <>
            <path d="M50 18 C32 22 22 46 26 66 C30 82 70 82 74 66 C78 46 68 22 50 18 Z" fill="#88C057" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M50 26 C38 30 30 48 34 64 C36 74 64 74 66 64 C70 48 62 30 50 26 Z" fill="#D0ED9A" />
            <circle cx="50" cy="58" r="13" fill="#9E6B43" stroke={INK} strokeWidth="4.5" />
          </>
        );
      case 'lemon':
        return (
          <>
            <circle cx="50" cy="50" r="30" fill="#FFE863" stroke={INK} strokeWidth="5" />
            <circle cx="50" cy="50" r="23" fill="#FFF7C2" />
            <path d="M50 28 V72 M28 50 H72 M35 35 L65 65 M65 35 L35 65" stroke="#FFE159" strokeWidth="4.5" strokeLinecap="round" />
          </>
        );
      case 'cocoa':
        return (
          <>
            <rect x="24" y="28" width="52" height="52" rx="12" fill="#A66D4E" stroke={INK} strokeWidth="5" />
            <rect x="20" y="20" width="60" height="14" rx="6" fill="#EBD5C1" stroke={INK} strokeWidth="4.5" />
          </>
        );
      case 'oats':
        return (
          <>
            <ellipse cx="50" cy="54" rx="30" ry="20" fill="#F2DFBE" stroke={INK} strokeWidth="5" />
            <ellipse cx="40" cy="50" rx="5" ry="3" fill="#C9A26B" />
            <ellipse cx="56" cy="54" rx="5" ry="3" fill="#C9A26B" />
            <ellipse cx="48" cy="44" rx="4" ry="2.5" fill="#C9A26B" />
          </>
        );
      default:
        return <circle cx="50" cy="50" r="28" fill={def.primaryColor} stroke={INK} strokeWidth="5" />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={def.name}
      role="img"
    >
      {renderShape()}
      {state === 'dirty' && (
        <g opacity="0.72">
          <ellipse cx="38" cy="60" rx="8" ry="5.5" fill="#7D5031" />
          <ellipse cx="62" cy="52" rx="7" ry="4.5" fill="#6E4428" />
          <circle cx="52" cy="68" r="5" fill="#7D5031" />
        </g>
      )}
    </svg>
  );
};
