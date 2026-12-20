import React from 'react';
import { ASSETS, PROPS_ASSETS } from '../game/assets';
import type { IngredientId, Recipe } from '../game/types';
import { IngredientArt } from './IngredientArt';
import {
  getFinishedDishCell,
  PaintedFinishedDish,
  PROPS_RECTS,
} from './PaintedUI';
import { SpriteCrop } from './SpriteCrop';

export const KnifeArt: React.FC<{ size?: number; className?: string }> = ({
  size = 132,
  className = '',
}) => (
  <SpriteCrop
    src={ASSETS.kitchenToolsGrid}
    cols={2}
    rows={2}
    col={0}
    row={0}
    insetPct={0.04}
    alt="Chef Knife"
    style={{ width: size, height: size }}
    className={`object-contain ${className}`}
  />
);

export const OilBottleArt: React.FC<{ size?: number; pouring?: boolean; className?: string }> = ({
  size = 116,
  pouring = false,
  className = '',
}) => (
  <img
    src={PROPS_ASSETS.oilCruet}
    alt="Matte Cooking Oil Cruet"
    referrerPolicy="no-referrer"
    draggable={false}
    style={{
      width: size,
      height: size,
      transform: pouring ? 'rotate(-48deg)' : undefined,
      transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
    }}
    className={`object-contain select-none ${className}`}
  />
);

export const SpatulaArt: React.FC<{ size?: number; className?: string }> = ({
  size = 128,
  className = '',
}) => (
  <SpriteCrop
    src={ASSETS.kitchenToolsGrid}
    cols={2}
    rows={2}
    col={0}
    row={1}
    insetPct={0.04}
    alt="Wooden Spatula"
    style={{ width: size, height: size }}
    className={`object-contain ${className}`}
  />
);

export const CompostBinArt: React.FC<{
  size?: number;
  happy?: boolean;
  lidOpen?: boolean;
  lidSnap?: boolean;
  className?: string;
}> = ({ size = 152, happy = false, lidOpen = false, lidSnap = false, className = '' }) => (
  <div
    className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
    style={{
      width: size,
      height: size,
      transform: happy ? 'scale(1.06)' : undefined,
      transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
    }}
  >
    {/* Hinged pastel-sage matte lid seated cleanly over the face-free scrap bin rim */}
    <svg
      viewBox="0 0 120 40"
      aria-hidden="true"
      className={`pointer-events-none absolute left-[17%] top-[4%] w-[66%] h-auto z-20 origin-[16%_80%] transition-transform duration-200 ${
        lidSnap ? 'anim-bin-lid-snap' : ''
      }`}
      style={{
        transform: lidOpen
          ? 'rotate(-34deg) translateY(-10px)'
          : !lidSnap
          ? 'rotate(0deg) translateY(0)'
          : undefined,
      }}
    >
      <rect
        x="48"
        y="4"
        width="24"
        height="11"
        rx="5"
        fill="#CFE3B6"
        stroke="#521E1A"
        strokeWidth="4"
      />
      <rect
        x="8"
        y="12"
        width="104"
        height="18"
        rx="9"
        fill="#B5D49A"
        stroke="#521E1A"
        strokeWidth="4.2"
      />
      <path
        d="M18 17 L96 17"
        stroke="#EAF6DD"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>

    <img
      src={PROPS_ASSETS.scrapBin}
      alt="Countertop Scrap Bin"
      referrerPolicy="no-referrer"
      draggable={false}
      style={{ width: size, height: size }}
      className="object-contain select-none mt-2"
    />
  </div>
);

/**
 * Shows REAL painted woven harvest basket STATES:
 * - Empty basket when nothing has been picked yet
 * - Basket brimming with orange carrots when picking carrots
 * - Basket brimming with yellow starfruit when picking starfruit
 * - Basket brimming with mixed garden veggies & farm egg otherwise!
 */
export const HarvestBasketArt: React.FC<{
  size?: number;
  pickedIds?: IngredientId[];
  className?: string;
}> = ({ size = 160, pickedIds = [], className = '' }) => {
  if (pickedIds.length === 0) {
    return (
      <SpriteCrop
        src={ASSETS.paintedScrapsPantryC}
        cols={4}
        rows={2}
        col={0}
        row={0}
        insetPct={0.04}
        clearEnclosedWhite
        alt="Empty Woven Harvest Basket"
        style={{ width: size, height: size }}
        className={`object-contain ${className}`}
      />
    );
  }

  const unique = Array.from(new Set(pickedIds));
  let rect = PROPS_RECTS.basketMixed;
  if (unique.length === 1 && unique[0] === 'carrot') {
    rect = PROPS_RECTS.basketCarrots;
  } else if (unique.length === 1 && unique[0] === 'starfruit') {
    rect = PROPS_RECTS.basketStarfruit;
  }

  return (
    <SpriteCrop
      src={ASSETS.propsStatesSheet}
      rectPct={rect}
      clearEnclosedWhite
      enclosedThreshold={248}
      alt="Full Woven Harvest Basket"
      style={{ width: size, height: size }}
      className={`object-contain anim-slice ${className}`}
    />
  );
};

export const PrepBowlArt: React.FC<{ size?: number; className?: string }> = ({
  size = 110,
  className = '',
}) => (
  <SpriteCrop
    src={ASSETS.propsStatesSheet}
    rectPct={PROPS_RECTS.prepDish}
    alt="Scalloped Prep Dish"
    style={{ width: size, height: size }}
    className={`object-contain ${className}`}
  />
);

export const RecipeCardPreview: React.FC<{
  recipe: Recipe;
  size?: number;
  locked?: boolean;
}> = ({ recipe, size = 84, locked = false }) => {
  const hasPaintedDish = getFinishedDishCell(recipe) !== null;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        filter: locked ? 'sepia(0.24) saturate(0.72) opacity(0.84)' : undefined,
      }}
    >
      {hasPaintedDish ? (
        <PaintedFinishedDish recipe={recipe} size={size} />
      ) : (
        <>
          <img
            src={recipe.plateStyle === 'bento' ? ASSETS.bentoBox : ASSETS.servingPlate}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-contain"
          />
          <div className="relative z-10 flex items-center justify-center">
            {recipe.ingredients.slice(0, 3).map((ingId, idx) => (
              <div
                key={ingId + idx}
                style={{
                  marginLeft: idx === 0 ? 0 : -size * 0.24,
                  marginTop: idx === 1 ? -size * 0.14 : size * 0.04,
                  zIndex: idx === 1 ? 3 : 2,
                }}
              >
                <IngredientArt
                  id={ingId}
                  state={ingId === 'egg' ? 'cooked' : 'cooked'}
                  size={Math.round(size * 0.44)}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
