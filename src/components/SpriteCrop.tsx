import React, { useEffect, useState } from 'react';

const cropCache = new Map<string, string>();
const cropInFlight = new Map<string, Promise<string>>();

export interface CropRectPct {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CropOptions {
  src: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
  insetPct?: number;
  threshold?: number;
  clearEnclosedWhite?: boolean;
  enclosedThreshold?: number;
  rectPct?: CropRectPct;
}

/**
 * Slices a single cell (or exact normalized `rectPct`) out of a sprite sheet,
 * then BFS flood-fills outer near-white background pixels starting from all 4
 * edges of the cell so interior whites (rice, egg white, highlights) remain
 * completely solid and opaque. When `clearEnclosedWhite` is explicitly enabled
 * (for props with openings like baskets, dashed guide rings, or spoked knobs),
 * enclosed near-white holes are also cleared.
 */
function cropAndCutout(opts: CropOptions): Promise<string> {
  const {
    src,
    cols,
    rows,
    col,
    row,
    insetPct = 0.035,
    threshold = 236,
    clearEnclosedWhite = false,
    enclosedThreshold,
    rectPct,
  } = opts;
  const rectKey = rectPct
    ? `r:${rectPct.x},${rectPct.y},${rectPct.w},${rectPct.h}`
    : `${cols}x${rows}|${col},${row}|${insetPct}`;
  const key = `${src}|${rectKey}|${threshold}|${clearEnclosedWhite ? enclosedThreshold ?? threshold : 0}`;
  const cached = cropCache.get(key);
  if (cached) return Promise.resolve(cached);
  const existing = cropInFlight.get(key);
  if (existing) return existing;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;

        let sx: number;
        let sy: number;
        let sw: number;
        let sh: number;
        if (rectPct) {
          sx = Math.max(0, Math.round(rectPct.x * iw));
          sy = Math.max(0, Math.round(rectPct.y * ih));
          sw = Math.max(1, Math.min(iw - sx, Math.round(rectPct.w * iw)));
          sh = Math.max(1, Math.min(ih - sy, Math.round(rectPct.h * ih)));
        } else {
          const cellW = iw / cols;
          const cellH = ih / rows;
          const insetX = cellW * insetPct;
          const insetY = cellH * insetPct;
          sx = Math.round(col * cellW + insetX);
          sy = Math.round(row * cellH + insetY);
          sw = Math.max(1, Math.round(cellW - insetX * 2));
          sh = Math.max(1, Math.round(cellH - insetY * 2));
        }

        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

        const imageData = ctx.getImageData(0, 0, sw, sh);
        const data = imageData.data;
        const visited = new Uint8Array(sw * sh);
        const queue: number[] = [];

        const isNearWhite = (idx: number): boolean => {
          const p = idx * 4;
          if (data[p + 3] < 20) return true;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC - minC;
          return (r >= threshold && g >= threshold && b >= threshold) || (maxC >= 230 && sat <= 8);
        };

        const pushIfCandidate = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= sw || y >= sh) return;
          const idx = y * sw + x;
          if (visited[idx]) return;
          if (isNearWhite(idx)) {
            visited[idx] = 1;
            queue.push(idx);
          }
        };

        for (let x = 0; x < sw; x++) {
          pushIfCandidate(x, 0);
          pushIfCandidate(x, sh - 1);
        }
        for (let y = 0; y < sh; y++) {
          pushIfCandidate(0, y);
          pushIfCandidate(sw - 1, y);
        }

        let head = 0;
        while (head < queue.length) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % sw;
          const y = (idx - x) / sw;
          if (x > 0) pushIfCandidate(x - 1, y);
          if (x < sw - 1) pushIfCandidate(x + 1, y);
          if (y > 0) pushIfCandidate(x, y - 1);
          if (y < sh - 1) pushIfCandidate(x, y + 1);
        }

        // Only clear strictly un-saturated pure-white holes so cream/coral speculars stay solid
        if (clearEnclosedWhite) {
          const enc = Math.max(246, enclosedThreshold ?? 248);
          for (let i = 0; i < sw * sh; i++) {
            if (visited[i]) continue;
            const p = i * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (data[p + 3] < 20 || (r >= enc && g >= enc && b >= enc && sat <= 6)) {
              visited[i] = 1;
              data[p + 3] = 0;
            }
          }
        }

        // Feather & warm 1px neutral bright edge halos touching transparency
        for (let y = 1; y < sh - 1; y++) {
          for (let x = 1; x < sw - 1; x++) {
            const idx = y * sw + x;
            if (visited[idx]) continue;
            if (
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - sw] ||
              visited[idx + sw]
            ) {
              const p = idx * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const lum = (r + g + b) / 3;
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              if (lum > 205 && sat < 22) {
                data[p + 3] = Math.round(data[p + 3] * 0.35);
                data[p] = Math.round(r * 0.7 + 82 * 0.3);
                data[p + 1] = Math.round(g * 0.7 + 30 * 0.3);
                data[p + 2] = Math.round(b * 0.7 + 26 * 0.3);
              }
            }
          }
        }

        // Trim tightly around remaining opaque pixels so props scale uniformly
        let minX = sw;
        let minY = sh;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            if (data[(y * sw + x) * 4 + 3] > 24) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        let outUrl: string;
        if (maxX > minX && maxY > minY) {
          const pad = 6;
          const tx = Math.max(0, minX - pad);
          const ty = Math.max(0, minY - pad);
          const tw = Math.min(sw - tx, maxX - minX + 1 + pad * 2);
          const th = Math.min(sh - ty, maxY - minY + 1 + pad * 2);
          const trimmed = document.createElement('canvas');
          trimmed.width = tw;
          trimmed.height = th;
          const tctx = trimmed.getContext('2d');
          if (tctx) {
            tctx.drawImage(canvas, tx, ty, tw, th, 0, 0, tw, th);
            outUrl = trimmed.toDataURL('image/png');
          } else {
            outUrl = canvas.toDataURL('image/png');
          }
        } else {
          outUrl = canvas.toDataURL('image/png');
        }

        cropCache.set(key, outUrl);
        resolve(outUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  cropInFlight.set(key, job);
  return job;
}

interface SpriteCropProps {
  src: string;
  cols?: number;
  rows?: number;
  col?: number;
  row?: number;
  insetPct?: number;
  threshold?: number;
  clearEnclosedWhite?: boolean;
  enclosedThreshold?: number;
  rectPct?: CropRectPct;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

export const SpriteCrop: React.FC<SpriteCropProps> = ({
  src,
  cols = 1,
  rows = 1,
  col = 0,
  row = 0,
  insetPct = 0.035,
  threshold = 236,
  clearEnclosedWhite = false,
  enclosedThreshold,
  rectPct,
  alt,
  className = '',
  style,
}) => {
  const rectKey = rectPct
    ? `r:${rectPct.x},${rectPct.y},${rectPct.w},${rectPct.h}`
    : `${cols}x${rows}|${col},${row}|${insetPct}`;
  const key = `${src}|${rectKey}|${threshold}|${clearEnclosedWhite ? enclosedThreshold ?? threshold : 0}`;
  const [url, setUrl] = useState<string>(() => cropCache.get(key) ?? '');

  useEffect(() => {
    let active = true;
    const cached = cropCache.get(key);
    if (cached) {
      setUrl(cached);
      return;
    }
    cropAndCutout({
      src,
      cols,
      rows,
      col,
      row,
      insetPct,
      threshold,
      clearEnclosedWhite,
      enclosedThreshold,
      rectPct,
    }).then((res) => {
      if (active) setUrl(res);
    });
    return () => {
      active = false;
    };
  }, [key, src, cols, rows, col, row, insetPct, threshold, clearEnclosedWhite, enclosedThreshold, rectPct]);

  return (
    <img
      src={url || undefined}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      style={style}
      className={`${url ? 'opacity-100' : 'opacity-0'} transition-opacity duration-75 select-none ${className}`}
    />
  );
};
