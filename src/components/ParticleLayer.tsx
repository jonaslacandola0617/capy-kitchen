import React, { useCallback, useImperativeHandle, useRef, useState } from 'react';
import { PROPS_ASSETS, UI_ASSETS } from '../game/assets';

export type ParticleKind =
  | 'foam'
  | 'foamRing'
  | 'ripple'
  | 'droplet'
  | 'peel'
  | 'juice'
  | 'leaf'
  | 'crumb'
  | 'sparkle'
  | 'heart'
  | 'steam'
  | 'oil'
  | 'oilBubble'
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
  tint?: string;
}

export interface ParticleLayerHandle {
  burst: (
    kind: ParticleKind,
    clientX: number,
    clientY: number,
    count?: number,
    tint?: string
  ) => void;
}

const IMAGE_SRC: Partial<Record<ParticleKind, string>> = {
  foam: PROPS_ASSETS.fxFoam,
  droplet: PROPS_ASSETS.fxDroplet,
  sparkle: UI_ASSETS.iconSparkles,
  heart: UI_ASSETS.iconHeart,
  oil: PROPS_ASSETS.fxOilPuddle,
  seasoning: PROPS_ASSETS.fxSeasoning,
};

/**
 * Fix Pass B tactile particle overlay:
 * - Zero blocky square pixel-confetti crumbs!
 * - Soft matte rounded juice drops, translucent leaf flecks, curling peel
 *   ribbons, expanding blue water ripples, soft matte foam rings, delicate
 *   low-opacity wispy steam curls, and tiny sizzling oil bubbles.
 */
export const ParticleLayer = React.forwardRef<
  ParticleLayerHandle,
  { className?: string }
>(({ className = '' }, ref) => {
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);

  const burst = useCallback(
    (kind: ParticleKind, clientX: number, clientY: number, count = 4, tint?: string) => {
      const box = containerRef.current?.getBoundingClientRect();
      const ox = box ? clientX - box.left : clientX;
      const oy = box ? clientY - box.top : clientY;

      const added: ParticleItem[] = [];
      for (let i = 0; i < count; i++) {
        const id = nextIdRef.current++;
        const angle = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.9;
        const speed =
          kind === 'peel'
            ? 44 + Math.random() * 56
            : kind === 'foam' || kind === 'foamRing'
            ? 20 + Math.random() * 34
            : kind === 'juice' || kind === 'crumb'
            ? 26 + Math.random() * 44
            : kind === 'leaf'
            ? 30 + Math.random() * 48
            : kind === 'oilBubble'
            ? 10 + Math.random() * 24
            : 28 + Math.random() * 48;

        const dx = Math.cos(angle) * speed;
        const dy =
          kind === 'peel'
            ? 32 + Math.random() * 48
            : kind === 'steam'
            ? -52 - Math.random() * 42
            : kind === 'seasoning'
            ? 20 + Math.random() * 32
            : kind === 'foam' || kind === 'foamRing'
            ? -20 - Math.random() * 32
            : kind === 'ripple'
            ? 0
            : kind === 'oilBubble'
            ? -8 - Math.random() * 14
            : Math.sin(angle) * speed - 22;

        const size =
          kind === 'ripple'
            ? 42 + Math.random() * 26
            : kind === 'steam'
            ? 34 + Math.random() * 18
            : kind === 'peel'
            ? 30 + Math.random() * 14
            : kind === 'foamRing'
            ? 18 + Math.random() * 14
            : kind === 'juice' || kind === 'crumb'
            ? 11 + Math.random() * 7
            : kind === 'leaf'
            ? 13 + Math.random() * 7
            : kind === 'oilBubble'
            ? 10 + Math.random() * 7
            : kind === 'seasoning'
            ? 24 + Math.random() * 12
            : kind === 'foam'
            ? 24 + Math.random() * 14
            : kind === 'droplet'
            ? 20 + Math.random() * 10
            : 22 + Math.random() * 12;

        const duration =
          kind === 'ripple'
            ? 640 + Math.random() * 180
            : kind === 'steam'
            ? 1150 + Math.random() * 350
            : kind === 'peel'
            ? 740 + Math.random() * 200
            : kind === 'oilBubble'
            ? 460 + Math.random() * 180
            : 520 + Math.random() * 200;

        added.push({
          id,
          kind,
          x: ox + (Math.random() - 0.5) * (kind === 'ripple' ? 14 : 22),
          y: oy + (Math.random() - 0.5) * (kind === 'ripple' ? 10 : 16),
          dx,
          dy,
          rot: (Math.random() - 0.5) * (kind === 'peel' ? 210 : kind === 'leaf' ? 160 : 50),
          size,
          duration,
          tint,
        });
      }

      setParticles((prev) => [...prev.slice(-28), ...added]);
      const ids = new Set(added.map((p) => p.id));
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1600);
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
      {particles.map((p) => {
        const animStyle = {
          left: p.x - p.size / 2,
          top: p.y - p.size / 2,
          width: p.size,
          height: p.size,
          '--p-dx': `${p.dx.toFixed(1)}px`,
          '--p-dy': `${p.dy.toFixed(1)}px`,
          '--p-rot': `${p.rot.toFixed(1)}deg`,
        } as React.CSSProperties;

        if (p.kind === 'ripple') {
          return (
            <span
              key={p.id}
              className="absolute rounded-full border-2 border-[#76CCF2]/70 will-change-transform"
              style={{
                ...animStyle,
                background: 'radial-gradient(circle, rgba(168,232,255,0.16) 0%, rgba(168,232,255,0) 70%)',
                animation: `rippleRing ${p.duration}ms ease-out forwards`,
              }}
            />
          );
        }

        if (p.kind === 'foamRing') {
          return (
            <span
              key={p.id}
              className="absolute rounded-full border-[2px] border-[#FFFDF8]/88 bg-[#EAF8FF]/45 will-change-transform"
              style={{
                ...animStyle,
                animation: `cozyParticle ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            />
          );
        }

        if (p.kind === 'oilBubble') {
          return (
            <span
              key={p.id}
              className="absolute rounded-full border border-[#FFE59B]/85 bg-[#FFF4C4]/50 will-change-transform"
              style={{
                ...animStyle,
                animation: `oilBubblePop ${p.duration}ms ease-out forwards`,
              }}
            />
          );
        }

        if (p.kind === 'juice' || p.kind === 'crumb') {
          const dropColor = p.tint ?? '#F3B478';
          return (
            <svg
              key={p.id}
              viewBox="0 0 16 16"
              className="absolute overflow-visible will-change-transform"
              style={{
                ...animStyle,
                animation: `cozyParticle ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <path
                d="M8 1.5 C5 6.2 3.2 8.4 3.2 10.6 C3.2 13.1 5.3 14.8 8 14.8 C10.7 14.8 12.8 13.1 12.8 10.6 C12.8 8.4 11 6.2 8 1.5 Z"
                fill={dropColor}
                opacity="0.82"
              />
              <circle cx="6.2" cy="9.6" r="1.4" fill="#FFFDF8" opacity="0.65" />
            </svg>
          );
        }

        if (p.kind === 'leaf') {
          const leafColor = p.tint ?? '#8BBF68';
          return (
            <svg
              key={p.id}
              viewBox="0 0 18 18"
              className="absolute overflow-visible will-change-transform"
              style={{
                ...animStyle,
                animation: `cozyParticle ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <path
                d="M2.5 14 C2.5 7 8 2.5 15.5 3 C15 10.5 10.5 15 2.5 14 Z"
                fill={leafColor}
                opacity="0.78"
              />
            </svg>
          );
        }

        if (p.kind === 'peel') {
          const peelColor = p.tint ?? '#E69F52';
          return (
            <svg
              key={p.id}
              viewBox="0 0 36 20"
              className="absolute overflow-visible will-change-transform"
              style={{
                ...animStyle,
                animation: `peelCurl ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <path
                d="M3 13 C9 2 19 18 26 6 C29 2 33 4 33 8"
                fill="none"
                stroke="#521E1A"
                strokeWidth="5.2"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M3 13 C9 2 19 18 26 6 C29 2 33 4 33 8"
                fill="none"
                stroke={peelColor}
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </svg>
          );
        }

        if (p.kind === 'steam') {
          return (
            <svg
              key={p.id}
              viewBox="0 0 32 48"
              className="absolute overflow-visible will-change-transform"
              style={{
                ...animStyle,
                animation: `wispySteam ${p.duration}ms ease-out forwards`,
              }}
            >
              <path
                d="M16 44 C7 35 24 27 15 18 C8 11 19 6 16 2"
                fill="none"
                stroke="#FFFBF4"
                strokeWidth="3.4"
                strokeLinecap="round"
                opacity="0.62"
              />
            </svg>
          );
        }

        const src = IMAGE_SRC[p.kind];
        if (!src) return null;
        return (
          <img
            key={p.id}
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute object-contain select-none will-change-transform"
            style={{
              ...animStyle,
              animation: `cozyParticle ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
            }}
          />
        );
      })}
    </div>
  );
});

ParticleLayer.displayName = 'ParticleLayer';
