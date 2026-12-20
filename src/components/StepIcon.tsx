import React from 'react';
import { ASSETS } from '../game/assets';
import type { CookingStepId } from '../game/types';
import { SpriteCrop } from './SpriteCrop';

const STEP_ICON_CELLS: Record<CookingStepId, { col: number; row: number }> = {
  pick: { col: 0, row: 0 },
  wash: { col: 1, row: 0 },
  crack: { col: 2, row: 0 },
  trash: { col: 3, row: 0 }, // fallback only; trash step is integrated into chop
  chop: { col: 3, row: 0 },
  stove: { col: 0, row: 1 },
  oil: { col: 1, row: 1 },
  saute: { col: 2, row: 1 },
  plate: { col: 3, row: 1 },
};

/**
 * Hand-painted Stef Scribbles pictorial icons cropped from `stepIconsSheet`
 * so every single step icon on the progress ribbon matches the painted world!
 */
export const StepIcon: React.FC<{ step: CookingStepId; size?: number }> = ({
  step,
  size = 24,
}) => {
  const cell = STEP_ICON_CELLS[step];
  return (
    <SpriteCrop
      src={ASSETS.stepIconsSheet}
      cols={4}
      rows={2}
      col={cell.col}
      row={cell.row}
      insetPct={0.03}
      alt=""
      style={{ width: size, height: size }}
      className="pointer-events-none object-contain"
    />
  );
};
