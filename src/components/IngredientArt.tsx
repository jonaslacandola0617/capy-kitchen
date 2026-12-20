import React from 'react';
import { ASSETS, INGREDIENT_ASSETS } from '../game/assets';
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

interface SheetCell {
  sheet: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
}

// Phase 5: 17 standalone matte pastel gouache transparent PNGs (replaces ALL flat inline-SVG food fallbacks!)
const PNG_RAW_ASSETS: Partial<Record<IngredientId, string>> = {
  onion: INGREDIENT_ASSETS.onion,
  garlic: INGREDIENT_ASSETS.garlic,
  radish: INGREDIENT_ASSETS.radish,
  lettuce: INGREDIENT_ASSETS.lettuce,
  cucumber: INGREDIENT_ASSETS.cucumber,
  bokchoy: INGREDIENT_ASSETS.bokchoy,
  cabbage: INGREDIENT_ASSETS.cabbage,
  peas: INGREDIENT_ASSETS.peas,
  noodle: INGREDIENT_ASSETS.noodle,
  tofu: INGREDIENT_ASSETS.tofu,
  peach: INGREDIENT_ASSETS.peach,
  blueberry: INGREDIENT_ASSETS.blueberry,
  mango: INGREDIENT_ASSETS.mango,
  avocado: INGREDIENT_ASSETS.avocado,
  lemon: INGREDIENT_ASSETS.lemon,
  cocoa: INGREDIENT_ASSETS.cocoa,
  oats: INGREDIENT_ASSETS.oats,
  nori: INGREDIENT_ASSETS.nori,
};

// Phase 5: distinct clean starfruit retaining the 5-seed inner star pattern
const CLEAN_PNG_ASSETS: Partial<Record<IngredientId, string>> = {
  starfruit: INGREDIENT_ASSETS.starfruitClean,
};

// Phase 5: distinct scrap PNGs so broccoli, potato, and onion no longer share cutStatesSheet 3,1
const SCRAP_PNG_ASSETS: Partial<Record<IngredientId, string>> = {
  broccoli: INGREDIENT_ASSETS.scrapBroccoli,
  potato: INGREDIENT_ASSETS.scrapPotato,
  onion: INGREDIENT_ASSETS.scrapOnion,
};

// Cohesive Stef Scribbles painted whole/raw sprites from existing sheets
const RAW_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  starfruit: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 0, row: 0 },

  // ingredients_sheet_a (4x2)
  salmon: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 1, row: 0 },
  sausage: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 2, row: 0 },
  carrot: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 0, row: 1 },
  broccoli: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 1, row: 1 },
  tomato: { sheet: ASSETS.ingredientsSheetA, cols: 4, rows: 2, col: 2, row: 1 },

  // egg_states_sheet (2x2)
  egg: { sheet: ASSETS.eggStatesSheet, cols: 2, rows: 2, col: 0, row: 0 },

  // painted_veggies_states_a (4x2)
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

// Dedicated painted dirty & freshly washed clean sprites
const DIRTY_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  carrot: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 0, row: 0 },
  starfruit: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 2, row: 0 },
  tomato: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 0, row: 1 },
  broccoli: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 2, row: 1 },
};

const CLEAN_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  carrot: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 1, row: 0 },
  tomato: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 1, row: 1 },
  broccoli: { sheet: ASSETS.cleanDirtyHeroSheet, cols: 4, rows: 2, col: 3, row: 1 },
};

// Dedicated painted midway-cut states
const MIDCUT_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  starfruit: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 1, row: 0 },
  salmon: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 2, row: 0 },
  sausage: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 3, row: 0 },
  carrot: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 0, row: 1 },
  broccoli: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 1, row: 1 },
  tomato: { sheet: ASSETS.cutStatesSheet, cols: 4, rows: 2, col: 2, row: 1 },
};

// Dedicated painted chopped/cut pieces
const CHOPPED_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  carrot: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 0, row: 0 },
  broccoli: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 1, row: 0 },
  tomato: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 2, row: 0 },
  salmon: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 3, row: 0 },
  sausage: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 1, row: 1 },
  starfruit: { sheet: ASSETS.paintedVeggiesStatesA, cols: 4, rows: 2, col: 2, row: 1 },
};

// Dedicated painted scrap sprites (distinct PNG overrides above handle broccoli, potato, onion)
const SCRAP_SPRITES: Partial<Record<IngredientId, SheetCell>> = {
  egg: { sheet: ASSETS.eggStatesSheet, cols: 2, rows: 2, col: 1, row: 0 },
  carrot: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 2, row: 1 },
  radish: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 2, row: 1 },
  tomato: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 1 },
  pepper: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 1 },
  strawberry: { sheet: ASSETS.paintedScrapsPantryC, cols: 4, rows: 2, col: 3, row: 1 },
};

// Pass C replaced egg_states_sheet (0,1) baby-blue bowl with warm cream raw egg PNG

const EGG_COOKED_SUNNY: SheetCell = {
  sheet: ASSETS.eggStatesSheet,
  cols: 2,
  rows: 2,
  col: 1,
  row: 1,
};

function renderCell(
  cell: SheetCell,
  alt: string,
  className = '',
  style?: React.CSSProperties,
  insetPct = 0.04
) {
  return (
    <SpriteCrop
      src={cell.sheet}
      cols={cell.cols}
      rows={cell.rows}
      col={cell.col}
      row={cell.row}
      insetPct={insetPct}
      alt={alt}
      className={`w-full h-full object-contain ${className}`}
      style={style}
    />
  );
}

function renderPng(
  src: string,
  alt: string,
  className = '',
  style?: React.CSSProperties
) {
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      style={style}
      className={`w-full h-full object-contain select-none ${className}`}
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
        <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label="Raw cracked egg in warm cream bowl">
          {renderPng(INGREDIENT_ASSETS.eggRawBowl, 'Raw cracked egg in warm cream bowl')}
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

  // === Phase 5 distinct painted scrap PNGs (broccoli, potato, onion) ===
  if (state === 'scrap' && SCRAP_PNG_ASSETS[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={def.scrapName}>
        {renderPng(SCRAP_PNG_ASSETS[id]!, def.scrapName)}
      </div>
    );
  }

  // === Painted compost scraps from existing sheets ===
  if (state === 'scrap' && SCRAP_SPRITES[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={def.scrapName}>
        {renderCell(SCRAP_SPRITES[id]!, def.scrapName)}
      </div>
    );
  }

  // === Phase 5 clean starfruit override (preserves 5-seed inner star pattern) ===
  if (state === 'clean' && CLEAN_PNG_ASSETS[id]) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={`Clean ${def.name}`}>
        {renderPng(CLEAN_PNG_ASSETS[id]!, `Clean ${def.name}`)}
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

  // === Phase 5 standalone transparent PNGs for all 17 secondary ingredients ===
  const pngSrc = PNG_RAW_ASSETS[id];
  if (pngSrc) {
    if (state === 'scrap') {
      return (
        <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={def.scrapName}>
          {renderPng(INGREDIENT_ASSETS.scrapOnion, def.scrapName, '', {
            filter: 'sepia(0.18) saturate(0.88)',
          })}
        </div>
      );
    }

    if ((state === 'midcut' || state === 'chopped' || state === 'cooked') && def.prepAction === 'chop') {
      return (
        <div
          className={`relative shrink-0 ${className}`}
          style={{ width: size, height: size }}
          aria-label={state === 'midcut' ? `Half-cut ${def.name}` : `Sliced ${def.name}`}
          role="img"
        >
          {renderPng(pngSrc, `Sliced ${def.name}`, '', {
            transform:
              state === 'midcut'
                ? 'scale(1.05, 0.92)'
                : 'scale(0.94, 0.88) rotate(-4deg)',
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter:
              state === 'cooked'
                ? 'sepia(0.22) saturate(1.12) brightness(0.96)'
                : undefined,
          })}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[16%] h-[68%] -translate-x-1/2 rounded-full border-r-[4px] border-dashed border-[#521E1A]/65"
            style={{ transform: 'rotate(-8deg)' }}
          />
          {state !== 'midcut' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[34%] top-[20%] h-[60%] rounded-full border-r-[3.5px] border-dashed border-[#521E1A]/55"
              style={{ transform: 'rotate(-8deg)' }}
            />
          )}
        </div>
      );
    }

    return (
      <div
        className={`relative shrink-0 ${className}`}
        style={{ width: size, height: size }}
        aria-label={state === 'dirty' ? `Muddy ${def.name}` : def.name}
        role="img"
      >
        {renderPng(
          pngSrc,
          def.name,
          '',
          state === 'dirty'
            ? { filter: 'sepia(0.32) brightness(0.84) saturate(0.78)' }
            : state === 'cooked'
            ? { filter: 'sepia(0.2) saturate(1.14) brightness(0.96)' }
            : undefined
        )}
      </div>
    );
  }

  // === Painted raw / pantry sprites from existing sheets ===
  const rawCell = RAW_SPRITES[id];
  if (rawCell) {
    if ((state === 'midcut' || state === 'chopped' || state === 'cooked') && def.prepAction === 'chop') {
      return (
        <div
          className={`relative shrink-0 ${className}`}
          style={{ width: size, height: size }}
          aria-label={`Sliced ${def.name}`}
          role="img"
        >
          {renderCell(
            rawCell,
            `Sliced ${def.name}`,
            '',
            {
              transform:
                state === 'midcut'
                  ? 'scale(1.06, 0.92)'
                  : 'scale(0.94, 0.88) rotate(-4deg)',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            },
            0.04
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[16%] h-[68%] -translate-x-1/2 rounded-full border-r-[4px] border-dashed border-[#521E1A]/65"
            style={{ transform: 'rotate(-8deg)' }}
          />
          {state !== 'midcut' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[34%] top-[20%] h-[60%] rounded-full border-r-[3.5px] border-dashed border-[#521E1A]/55"
              style={{ transform: 'rotate(-8deg)' }}
            />
          )}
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
            : state === 'scrap'
            ? { filter: 'sepia(0.22) saturate(0.82) brightness(0.9)' }
            : undefined
        )}
      </div>
    );
  }

  // Fallback uses painted generic scrap sticker so zero inline-SVG foods exist
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-label={def.name}
      role="img"
    >
      {renderPng(INGREDIENT_ASSETS.scrapOnion, def.name)}
    </div>
  );
};
