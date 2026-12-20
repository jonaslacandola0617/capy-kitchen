import React, { useCallback, useImperativeHandle, useRef, useState } from 'react';
import { PROPS_ASSETS, UI_ASSETS } from '../game/assets';

export type ParticleKind =
  | 'foam'
  | 'droplet'
  | 'peel'
  | 'crumb'
  | 'sparkle'
  | 'heart'
  | 'steam'
  | 'oil'
  | 'seasoning';

interface ParticleItem {
  id: number;
  kind: ParticleKind;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  duration: number;
}

export interface ParticleLayerHandle {
  burst: (
    kind: ParticleKind,
    clientX: number,
    clientY: number,
    count?: number
  ) => void;
}

const KIND_SRC: Record<ParticleKind, string> = {
  foam: PROPS_ASSETS.fxFoam,
  droplet: PROPS_ASSETS.fxDroplet,
  peel: PROPS_ASSETS.fxPeelSliver,
  crumb: PROPS_ASSETS.fxCrumbs,
  sparkle: UI_ASSETS.iconSparkles,
  heart: UI_ASSETS.iconHeart,
  steam: PROPS_ASSETS.fxSteamCurl,
  oil: PROPS_ASSETS.fxOilPuddle,
  seasoning: PROPS_ASSETS.fxSeasoning,
};

/**
 * Lightweight DOM/CSS keyframe sticker particle overlay.
 * Renders matte transparent PNG sprites only (zero canvas loops, zero CSS blobs).
 */
export const ParticleLayer = React.forwardRef<
  ParticleLayerHandle,
  { className?: string }
>(({ className = '' }, ref) => {
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);

  const burst = useCallback(
    (kind: ParticleKind, clientX: number, clientY: number, count = 4) => {
      const box = containerRef.current?.getBoundingClientRect();
      const ox = box ? clientX - box.left : clientX;
      const oy = box ? clientY - box.top : clientY;

      const added: ParticleItem[] = [];
      for (let i = 0; i < count; i++) {
        const id = nextIdRef.current++;
        const angle = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.9;
        const speed =
          kind === 'peel'
            ? 42 + Math.random() * 52
            : kind === 'foam'
            ? 24 + Math.random() * 38
            : 32 + Math.random() * 54;
        const dx = Math.cos(angle) * speed;
        const dy =
          kind === 'peel'
            ? 28 + Math.random() * 44
            : kind === 'steam'
            ? -56 - Math.random() * 46
            : kind === 'seasoning'
            ? 20 + Math.random() * 34
            : kind === 'foam'
            ? -26 - Math.random() * 42
            : Math.sin(angle) * speed - 24;
        const size =
          kind === 'steam'
            ? 42 + Math.random() * 18
            : kind === 'peel'
            ? 34 + Math.random() * 14
            : kind === 'seasoning'
            ? 28 + Math.random() * 14
            : kind === 'foam'
            ? 28 + Math.random() * 18
            : kind === 'droplet'
            ? 24 + Math.random() * 14
            : 26 + Math.random() * 14;
        const duration =
          kind === 'steam'
            ? 820 + Math.random() * 180
            : kind === 'peel'
            ? 680 + Math.random() * 180
            : 540 + Math.random() * 200;

        added.push({
          id,
          kind,
          x: ox + (Math.random() - 0.5) * 20,
          y: oy + (Math.random() - 0.5) * 16,
          dx,
          dy,
          rot: (Math.random() - 0.5) * (kind === 'peel' ? 160 : 50),
          size,
          duration,
        });
      }

      setParticles((prev) => [...prev.slice(-24), ...added]);
      const ids = new Set(added.map((p) => p.id));
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 900);
    },
    []
  );

  useImperativeHandle(ref, () => ({ burst }), [burst]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none fixed inset-0 z-[70] overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {particles.map((p) => (
        <img
          key={p.id}
          src={KIND_SRC[p.kind]}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute object-contain select-none will-change-transform"
          style={
            {
              left: p.x - p.size / 2,
              top: p.y - p.size / 2,
              width: p.size,
              height: p.size,
              '--p-dx': `${p.dx.toFixed(1)}px`,
              '--p-dy': `${p.dy.toFixed(1)}px`,
              '--p-rot': `${p.rot.toFixed(1)}deg`,
              animation: `cozyParticle ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
});

ParticleLayer.displayName = 'ParticleLayer';
