import React, { useEffect, useRef } from 'react';
import { ASSETS } from '../game/assets';
import type {
  DrizzlePoint,
  DrizzleStroke,
  FinishedPlateSnapshot,
  PlatePlacedItem,
  Recipe,
  SeasoningSpeck,
} from '../game/types';
import { IngredientArt } from './IngredientArt';

/** Normalized plate inner ellipse inside the serving_plate.png (889x888 square). */
export const PLATE_CLIP_ELLIPSE = {
  cx: 0.5,
  cy: 0.5,
  rx: 0.365,
  ry: 0.335,
} as const;

export function isInsidePlateEllipse(xNorm: number, yNorm: number, pad = 0): boolean {
  const dx = (xNorm - PLATE_CLIP_ELLIPSE.cx) / (PLATE_CLIP_ELLIPSE.rx + pad);
  const dy = (yNorm - PLATE_CLIP_ELLIPSE.cy) / (PLATE_CLIP_ELLIPSE.ry + pad);
  return dx * dx + dy * dy <= 1;
}

/**
 * Clamp a normalized point (0..100) gently inside the inner plate ellipse so
 * seasoning specks and drizzle stay strictly on the food/plate surface.
 */
export function clampToPlateEllipse(xPct: number, yPct: number, scale = 0.96): {
  xPct: number;
  yPct: number;
} {
  const nx = xPct / 100;
  const ny = yPct / 100;
  const dx = (nx - PLATE_CLIP_ELLIPSE.cx) / (PLATE_CLIP_ELLIPSE.rx * scale);
  const dy = (ny - PLATE_CLIP_ELLIPSE.cy) / (PLATE_CLIP_ELLIPSE.ry * scale);
  const dist = Math.hypot(dx, dy);
  if (dist <= 1) return { xPct, yPct };
  return {
    xPct: (PLATE_CLIP_ELLIPSE.cx + (dx / dist) * PLATE_CLIP_ELLIPSE.rx * scale) * 100,
    yPct: (PLATE_CLIP_ELLIPSE.cy + (dy / dist) * PLATE_CLIP_ELLIPSE.ry * scale) * 100,
  };
}

/** Normalized inner clip rectangle matching `/assets/props/bento_box.png`. */
export const BENTO_CLIP_RECT = {
  left: 0.145,
  top: 0.18,
  right: 0.855,
  bottom: 0.77,
} as const;

export function isInsidePlateBounds(
  xNorm: number,
  yNorm: number,
  plateStyle?: Recipe['plateStyle'],
  pad = 0
): boolean {
  if (plateStyle === 'bento') {
    return (
      xNorm >= BENTO_CLIP_RECT.left - pad &&
      xNorm <= BENTO_CLIP_RECT.right + pad &&
      yNorm >= BENTO_CLIP_RECT.top - pad &&
      yNorm <= BENTO_CLIP_RECT.bottom + pad
    );
  }
  return isInsidePlateEllipse(xNorm, yNorm, pad);
}

export function clampToPlateBounds(
  xPct: number,
  yPct: number,
  plateStyle?: Recipe['plateStyle']
): { xPct: number; yPct: number } {
  if (plateStyle === 'bento') {
    return {
      xPct: Math.max((BENTO_CLIP_RECT.left + 0.015) * 100, Math.min((BENTO_CLIP_RECT.right - 0.015) * 100, xPct)),
      yPct: Math.max((BENTO_CLIP_RECT.top + 0.015) * 100, Math.min((BENTO_CLIP_RECT.bottom - 0.015) * 100, yPct)),
    };
  }
  return clampToPlateEllipse(xPct, yPct, 0.96);
}

/**
 * Draws glossy smoothed quadratic Bezier sauce strokes and clipped seasoning
 * specks onto a HiDPI `<canvas>`, strictly masked to the inner plate ellipse
 * or wooden bento box interior.
 */
function renderPlateOverlay(
  canvas: HTMLCanvasElement,
  drizzleStrokes: DrizzleStroke[],
  seasoningSpecks: SeasoningSpeck[],
  plateStyle?: Recipe['plateStyle']
) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 300));
  const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 300));
  const dpr = Math.min(2.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (drizzleStrokes.length === 0 && seasoningSpecks.length === 0) return;

  ctx.save();
  ctx.beginPath();
  if (plateStyle === 'bento') {
    const bx = w * BENTO_CLIP_RECT.left;
    const by = h * BENTO_CLIP_RECT.top;
    const bw = w * (BENTO_CLIP_RECT.right - BENTO_CLIP_RECT.left);
    const bh = h * (BENTO_CLIP_RECT.bottom - BENTO_CLIP_RECT.top);
    ctx.roundRect(bx, by, bw, bh, Math.min(w, h) * 0.045);
  } else {
    ctx.ellipse(
      w * PLATE_CLIP_ELLIPSE.cx,
      h * PLATE_CLIP_ELLIPSE.cy,
      w * PLATE_CLIP_ELLIPSE.rx,
      h * PLATE_CLIP_ELLIPSE.ry,
      0,
      0,
      Math.PI * 2
    );
  }
  ctx.clip();

  // 1) Glossy smoothed quadratic Bezier sauce drizzle ribbons
  for (const stroke of drizzleStrokes) {
    const pts = stroke.points;
    if (pts.length === 0) continue;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawSegmentedRibbon = (
      offsetX: number,
      offsetY: number,
      widthMult: number,
      color: string,
      alpha: number
    ) => {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;

      if (pts.length === 1) {
        const p = pts[0];
        const px = (p.x / 100) * w + offsetX;
        const py = (p.y / 100) * h + offsetY;
        const r = Math.max(1.2, (p.w * (w / 320) * widthMult) / 2);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const next = pts[i + 1];

        const p0x =
          i === 1
            ? (prev.x / 100) * w + offsetX
            : (((pts[i - 2].x + prev.x) * 0.5) / 100) * w + offsetX;
        const p0y =
          i === 1
            ? (prev.y / 100) * h + offsetY
            : (((pts[i - 2].y + prev.y) * 0.5) / 100) * h + offsetY;

        const cpx = (prev.x / 100) * w + offsetX;
        const cpy = (prev.y / 100) * h + offsetY;

        const p1x = next
          ? (((prev.x + curr.x) * 0.5) / 100) * w + offsetX
          : (curr.x / 100) * w + offsetX;
        const p1y = next
          ? (((prev.y + curr.y) * 0.5) / 100) * h + offsetY
          : (curr.y / 100) * h + offsetY;

        const avgW = (prev.w + curr.w) * 0.5 * (w / 320) * widthMult;
        ctx.lineWidth = Math.max(1.2, avgW);
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.quadraticCurveTo(cpx, cpy, p1x, p1y);
        ctx.stroke();
      }
    };

    // Soft darker under-shadow stroke
    drawSegmentedRibbon(1.2, 2.2, 1.16, '#8F3120', 0.34);
    // Main creamy sauce stroke
    drawSegmentedRibbon(0, 0, 1.0, stroke.color, 0.94);
    // Thin translucent off-white glossy highlight ribbon along top edge
    drawSegmentedRibbon(-0.6, -1.2, 0.3, '#FFF8EE', 0.62);
  }

  // 2) Crisp herb & pepper seasoning specks strictly inside the plate ellipse
  ctx.globalAlpha = 1;
  for (const s of seasoningSpecks) {
    const sx = (s.x / 100) * w;
    const sy = (s.y / 100) * h;
    const sr = Math.max(1.2, s.r * (w / 320));
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function buildDrizzlePoint(xPct: number, yPct: number, speedPx: number): DrizzlePoint {
  // Faster movement tapers slightly thinner; slow squeeze pools slightly thicker
  const w = Math.max(4.6, Math.min(11.5, 10.6 - speedPx * 0.14));
  return { x: xPct, y: yPct, w };
}

interface FinishedPlateCanvasProps {
  snapshot: FinishedPlateSnapshot;
  plateStyle?: Recipe['plateStyle'];
  ghostSlots?: PlatePlacedItem[];
  activeGhostId?: string | null;
  itemSize?: number;
  className?: string;
  alt?: string;
  /** Render the sauce/seasoning canvas above items (default true). */
  showOverlay?: boolean;
}

/**
 * Shared plated dish renderer used live inside PlateServeStation AND inside
 * CelebrationModal so the player's actual plated creation, glossy clipped sauce
 * drizzle, and seasoning specks appear right on Chef Capybara's table!
 * Switches seamlessly to the real wooden bento box for `plateStyle === 'bento'`.
 */
export const FinishedPlateCanvas: React.FC<FinishedPlateCanvasProps> = ({
  snapshot,
  plateStyle,
  ghostSlots,
  activeGhostId,
  itemSize = 86,
  className = '',
  alt = 'Scalloped serving plate',
  showOverlay = true,
}) => {
  const isBento = plateStyle === 'bento';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !showOverlay) return;
    renderPlateOverlay(canvas, snapshot.drizzleStrokes, snapshot.seasoningSpecks, plateStyle);
  }, [snapshot.drizzleStrokes, snapshot.seasoningSpecks, showOverlay, plateStyle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !showOverlay || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      renderPlateOverlay(canvas, snapshot.drizzleStrokes, snapshot.seasoningSpecks, plateStyle);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [snapshot.drizzleStrokes, snapshot.seasoningSpecks, showOverlay, plateStyle]);

  const clipPath = isBento
    ? `inset(${BENTO_CLIP_RECT.top * 100}% ${(1 - BENTO_CLIP_RECT.right) * 100}% ${(1 - BENTO_CLIP_RECT.bottom) * 100}% ${BENTO_CLIP_RECT.left * 100}% round 14px)`
    : `ellipse(${PLATE_CLIP_ELLIPSE.rx * 100}% ${PLATE_CLIP_ELLIPSE.ry * 100}% at ${PLATE_CLIP_ELLIPSE.cx * 100}% ${PLATE_CLIP_ELLIPSE.cy * 100}%)`;

  return (
    <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
      <img
        src={isBento ? ASSETS.bentoBox : ASSETS.servingPlate}
        alt={isBento ? 'Wooden bento box' : alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-contain drop-shadow-[0_12px_10px_rgba(82,30,26,0.24)]"
      />

      {/* Faint translucent ghost silhouettes + plated ingredients strictly inside the rim */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ clipPath }}
      >
        {ghostSlots &&
          ghostSlots.map((slot) => {
            const isHighlighted = activeGhostId === slot.instanceId;
            return (
              <div
                key={`ghost-${slot.instanceId}`}
                aria-hidden="true"
                className="pointer-events-none absolute flex items-center justify-center rounded-full"
                style={{
                  left: `${slot.xPct}%`,
                  top: `${slot.yPct}%`,
                  zIndex: Math.max(1, slot.z - 5),
                  width: itemSize * 1.04,
                  height: itemSize * 1.04,
                  transform: 'translate(-50%, -50%)',
                  border: isHighlighted
                    ? '2.5px dashed rgba(238,125,92,0.72)'
                    : '1.8px dashed rgba(82,30,26,0.2)',
                  backgroundColor: isHighlighted
                    ? 'rgba(255,227,118,0.22)'
                    : 'rgba(82,30,26,0.035)',
                  transition: 'border-color 180ms ease, background-color 180ms ease',
                }}
              >
                <div
                  className="w-[88%] h-[88%] flex items-center justify-center"
                  style={{
                    filter: 'brightness(0) sepia(0.6) hue-rotate(330deg)',
                    opacity: isHighlighted ? 0.24 : 0.12,
                  }}
                >
                  <IngredientArt
                    id={slot.id}
                    state={slot.state}
                    size={Math.round(itemSize * 0.88)}
                    className="!w-full !h-full"
                  />
                </div>
              </div>
            );
          })}

        {snapshot.items.map((item) => (
          <div
            key={item.instanceId}
            className="pointer-events-none absolute anim-slice drop-shadow-[0_5px_4px_rgba(82,30,26,0.22)]"
            style={{
              left: `${item.xPct}%`,
              top: `${item.yPct}%`,
              zIndex: item.z,
              width: itemSize,
              height: itemSize,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <IngredientArt
              id={item.id}
              state={item.state}
              size={itemSize}
              className="!w-full !h-full"
            />
          </div>
        ))}
      </div>

      {/* HiDPI sauce drizzle + seasoning canvas strictly clipped inside inner ellipse */}
      {showOverlay && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-40"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
