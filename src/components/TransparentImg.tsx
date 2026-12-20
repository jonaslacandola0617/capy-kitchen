import React, { useEffect, useState } from 'react';

const alphaCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

/**
 * Flood-fills contiguous near-white background pixels starting from all 4 edges
 * of an image using an offscreen Canvas, producing a crisp transparent cutout PNG
 * while preserving all interior whites (chef hat, white chef coat, rice, highlights).
 */
function removeOuterWhiteBackground(
  src: string,
  threshold = 240,
  clearEnclosedWhite = false
): Promise<string> {
  const key = `${src}|${threshold}|${clearEnclosedWhite ? 1 : 0}`;
  const cached = alphaCache.get(key);
  if (cached) return Promise.resolve(cached);
  const existing = inFlight.get(key);
  if (existing) return existing;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const visited = new Uint8Array(w * h);
        const queue: number[] = [];

        const isNearWhite = (idx: number): boolean => {
          const p = idx * 4;
          const a = data[p + 3];
          if (a < 20) return true;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC - minC;
          return (r >= threshold && g >= threshold && b >= threshold) || (maxC >= 230 && sat <= 8);
        };

        const pushIfCandidate = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          if (isNearWhite(idx)) {
            visited[idx] = 1;
            queue.push(idx);
          }
        };

        // Seed floodfill from all border pixels
        for (let x = 0; x < w; x++) {
          pushIfCandidate(x, 0);
          pushIfCandidate(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfCandidate(0, y);
          pushIfCandidate(w - 1, y);
        }

        // BFS floodfill
        let head = 0;
        while (head < queue.length) {
          const idx = queue[head++];
          const p = idx * 4;
          data[p + 3] = 0; // transparent alpha!

          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) pushIfCandidate(x - 1, y);
          if (x < w - 1) pushIfCandidate(x + 1, y);
          if (y > 0) pushIfCandidate(x, y - 1);
          if (y < h - 1) pushIfCandidate(x, y + 1);
        }

        // Only clear strictly pure un-saturated enclosed white cutouts (preserves cream/highlights)
        if (clearEnclosedWhite) {
          const enc = Math.max(246, threshold);
          for (let i = 0; i < w * h; i++) {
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

        // Soft 1px warm defringe along neutral bright edge pixels touching transparent area
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const touchesBg =
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - w] ||
              visited[idx + w];
            if (touchesBg) {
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

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        alphaCache.set(key, outUrl);
        resolve(outUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  inFlight.set(key, job);
  return job;
}

interface TransparentImgProps {
  src: string;
  alt: string;
  className?: string;
  threshold?: number;
  clearEnclosedWhite?: boolean;
  draggable?: boolean;
}

export const TransparentImg: React.FC<TransparentImgProps> = ({
  src,
  alt,
  className = '',
  threshold = 238,
  clearEnclosedWhite = false,
  draggable = false,
}) => {
  const key = `${src}|${threshold}|${clearEnclosedWhite ? 1 : 0}`;
  const [cutout, setCutout] = useState<string>(() => alphaCache.get(key) ?? '');

  useEffect(() => {
    let active = true;
    const cached = alphaCache.get(key);
    if (cached) {
      setCutout(cached);
      return;
    }
    removeOuterWhiteBackground(src, threshold, clearEnclosedWhite).then((url) => {
      if (active) setCutout(url);
    });
    return () => {
      active = false;
    };
  }, [key, src, threshold, clearEnclosedWhite]);

  return (
    <img
      src={cutout || src}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={draggable}
      className={`${cutout ? 'opacity-100' : 'opacity-0'} transition-opacity duration-150 ${className}`}
    />
  );
};
