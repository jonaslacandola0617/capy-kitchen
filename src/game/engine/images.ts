import { ART_VERSION, ART, type ArtName } from '../artManifest';

const cache = new Map<ArtName, HTMLImageElement>();
export const artUrl = (name: ArtName) => `${import.meta.env.BASE_URL}art/${name}.webp?v=${ART_VERSION}`;

export function getImage(name: ArtName): HTMLImageElement {
  let i = cache.get(name);
  if (!i) {
    i = new Image();
    i.decoding = 'async';
    i.src = artUrl(name);
    cache.set(name, i);
  }
  return i;
}
const ready = (name: ArtName) =>
  new Promise<void>((res) => {
    const i = getImage(name);
    if (i.complete) return res();
    // A missing sprite must never block the kitchen from opening.
    i.addEventListener('load', () => res(), { once: true });
    i.addEventListener('error', () => { console.error(`art failed to load: ${name}`); cache.delete(name); res(); }, { once: true });
  });

/** Everything except the big backgrounds, which load with the level that needs them. */
export const SPRITE_NAMES = (Object.keys(ART) as ArtName[]).filter((n) => !n.startsWith('bg_'));
export async function loadArt(names: ArtName[], onProgress?: (k: number) => void) {
  let done = 0;
  const queue = [...names];
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (queue.length) { await ready(queue.shift()!); done += 1; onProgress?.(done / names.length); }
  }));
}

type Variant = 'shadow' | 'dirt';
const variants = new Map<string, HTMLCanvasElement>();
/** Half-size tinted copies: a silhouette for soft shadows and a muddy version for unwashed vegetables. */
export function getVariant(name: ArtName, kind: Variant): HTMLCanvasElement | null {
  const key = `${name}:${kind}`;
  const hit = variants.get(key);
  if (hit) return hit;
  const img = getImage(name);
  if (!img.complete || !img.naturalWidth) return null;
  const k = kind === 'shadow' ? 0.35 : 0.7;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(ART[name][0] * k));
  cv.height = Math.max(1, Math.round(ART[name][1] * k));
  const c = cv.getContext('2d')!;
  c.drawImage(img, 0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'source-atop';
  if (kind === 'shadow') {
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#5b2a1c';
    c.fillRect(0, 0, cv.width, cv.height);
  } else {
    c.fillStyle = 'rgba(126,80,48,.34)';
    c.fillRect(0, 0, cv.width, cv.height);
    let s = name.length * 97 + name.charCodeAt(0);
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 3 ? 'rgba(110,67,46,.8)' : 'rgba(77,44,31,.75)';
      const x = r() * cv.width, y = r() * cv.height, q = (0.05 + r() * 0.1) * Math.min(cv.width, cv.height) * 1.2;
      c.beginPath();
      for (let j = 0; j <= 7; j++) { const a = (j / 7) * 6.283, d = q * (0.75 + r() * 0.5); c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d); }
      c.fill();
    }
  }
  variants.set(key, cv);
  return cv;
}
