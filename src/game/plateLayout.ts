import { INGREDIENTS } from './ingredients';
import type { IngredientId, PlatePlacedItem, Recipe, StepItemState } from './types';

const BASE_IDS = new Set<IngredientId>(['rice', 'noodle', 'bread', 'oats', 'cabbage', 'lettuce']);
const TOPPING_EGG_IDS = new Set<IngredientId>(['egg']);
const PROTEIN_IDS = new Set<IngredientId>(['salmon', 'sausage', 'tofu', 'cheese']);

/**
 * Deterministic z-order so base layers (rice/noodle/bread) NEVER bury toppings
 * like the Sunny Egg yolk!
 */
export function getPlateLayerZ(id: IngredientId, index = 0): number {
  if (BASE_IDS.has(id)) return 10 + index;
  if (PROTEIN_IDS.has(id)) return 20 + index;
  if (TOPPING_EGG_IDS.has(id)) return 36 + index;
  return 26 + index;
}

export function getDisplayStateForPlate(id: IngredientId): PlatePlacedItem['state'] {
  if (id === 'egg') return 'cooked';
  return INGREDIENTS[id].prepAction === 'chop' ? 'chopped' : 'cooked';
}

/**
 * Safe inner bounding ellipse strictly inside the serving plate scalloped rim
 * so sausage discs, starfruit slices, salmon, rice, and eggs NEVER overflow.
 */
export const SAFE_PLATE_SLOTS = {
  cx: 50,
  cy: 49,
  rx: 21,
  ry: 17,
} as const;

/**
 * Safe inner compartment centers matching `/assets/props/bento_box.png`
 * (1 large left compartment + 3 stacked right compartments).
 */
export const BENTO_COMPARTMENTS = [
  { xPct: 33, yPct: 48 }, // Left large main compartment (rice/base)
  { xPct: 68, yPct: 28 }, // Right top compartment
  { xPct: 68, yPct: 48 }, // Right middle compartment
  { xPct: 68, yPct: 67 }, // Right bottom compartment
] as const;

export function clampInsideSafePlate(
  xPct: number,
  yPct: number,
  plateStyle?: Recipe['plateStyle']
): { xPct: number; yPct: number } {
  if (plateStyle === 'bento') {
    return {
      xPct: Math.max(21, Math.min(79, xPct)),
      yPct: Math.max(22, Math.min(72, yPct)),
    };
  }
  const dx = (xPct - SAFE_PLATE_SLOTS.cx) / SAFE_PLATE_SLOTS.rx;
  const dy = (yPct - SAFE_PLATE_SLOTS.cy) / SAFE_PLATE_SLOTS.ry;
  const d = Math.hypot(dx, dy);
  if (d <= 1) return { xPct, yPct };
  return {
    xPct: SAFE_PLATE_SLOTS.cx + (dx / d) * SAFE_PLATE_SLOTS.rx,
    yPct: SAFE_PLATE_SLOTS.cy + (dy / d) * SAFE_PLATE_SLOTS.ry,
  };
}

/**
 * Computes well-spaced, appetizing, non-overlapping plate slot coordinates.
 * - For `plateStyle === 'bento'`, snaps base/rice to the large left wooden
 *   compartment and places sides/proteins/fruit inside the 3 right compartments.
 * - For round plates/bowls, keeps base layers underneath, egg yolk clearly
 *   visible on top, and every item comfortably inside the scalloped rim.
 */
export function buildCuratedPlateItems(
  items: Array<Pick<StepItemState, 'instanceId' | 'id'>>,
  plateStyle?: Recipe['plateStyle']
): PlatePlacedItem[] {
  if (plateStyle === 'bento') {
    // Base item always gets the large left compartment (slot 0)
    const sorted = [...items].sort((a, b) => getPlateLayerZ(a.id) - getPlateLayerZ(b.id));
    return sorted.map((it, idx) => {
      const slot = BENTO_COMPARTMENTS[idx % BENTO_COMPARTMENTS.length];
      return {
        instanceId: it.instanceId,
        id: it.id,
        xPct: slot.xPct,
        yPct: slot.yPct,
        z: getPlateLayerZ(it.id, idx),
        state: getDisplayStateForPlate(it.id),
      };
    });
  }

  const hasBase = items.some((i) => BASE_IDS.has(i.id));
  const hasEgg = items.some((i) => TOPPING_EGG_IDS.has(i.id));
  const others = items.filter((i) => !BASE_IDS.has(i.id) && !TOPPING_EGG_IDS.has(i.id));
  const bases = items.filter((i) => BASE_IDS.has(i.id));
  const eggs = items.filter((i) => TOPPING_EGG_IDS.has(i.id));

  const out: PlatePlacedItem[] = [];

  // Special appetizing layout when both rice/base and egg exist (e.g. Sunny Egg Rice!)
  if (hasBase && hasEgg) {
    bases.forEach((it, idx) => {
      out.push({
        instanceId: it.instanceId,
        id: it.id,
        xPct: 50 + (idx - (bases.length - 1) / 2) * 8,
        yPct: 55,
        z: getPlateLayerZ(it.id, idx),
        state: getDisplayStateForPlate(it.id),
      });
    });
    eggs.forEach((it, idx) => {
      out.push({
        instanceId: it.instanceId,
        id: it.id,
        xPct: 50 + (idx - (eggs.length - 1) / 2) * 8,
        yPct: 44,
        z: getPlateLayerZ(it.id, idx),
        state: getDisplayStateForPlate(it.id),
      });
    });
    others.forEach((it, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const row = Math.floor(idx / 2);
      const clamped = clampInsideSafePlate(50 + side * 19, 44 + row * 12);
      out.push({
        instanceId: it.instanceId,
        id: it.id,
        xPct: Math.round(clamped.xPct),
        yPct: Math.round(clamped.yPct),
        z: getPlateLayerZ(it.id, idx),
        state: getDisplayStateForPlate(it.id),
      });
    });
    return out;
  }

  // General non-overlapping radial layout strictly inside safe bounds
  const total = items.length;
  const presets: Record<number, Array<{ x: number; y: number }>> = {
    1: [{ x: 50, y: 49 }],
    2: [
      { x: 40, y: 49 },
      { x: 60, y: 49 },
    ],
    3: [
      { x: 50, y: 37 },
      { x: 37, y: 56 },
      { x: 63, y: 56 },
    ],
    4: [
      { x: 38, y: 39 },
      { x: 62, y: 39 },
      { x: 38, y: 59 },
      { x: 62, y: 59 },
    ],
  };

  // Sort placement order so base sits in upper/left anchor and toppings sit cleanly apart
  const sorted = [...items].sort((a, b) => getPlateLayerZ(a.id) - getPlateLayerZ(b.id));
  sorted.forEach((it, idx) => {
    let rawX = 50;
    let rawY = 49;
    const preset = presets[total];
    if (preset && preset[idx]) {
      rawX = preset[idx].x;
      rawY = preset[idx].y;
    } else {
      const ang = (idx / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
      rawX = 50 + Math.cos(ang) * 18;
      rawY = 49 + Math.sin(ang) * 14;
    }
    const clamped = clampInsideSafePlate(rawX, rawY);
    out.push({
      instanceId: it.instanceId,
      id: it.id,
      xPct: Math.round(clamped.xPct),
      yPct: Math.round(clamped.yPct),
      z: getPlateLayerZ(it.id, idx),
      state: getDisplayStateForPlate(it.id),
    });
  });

  return out;
}
