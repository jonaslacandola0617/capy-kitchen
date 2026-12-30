import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ART, type ArtName } from '../game/artManifest';
import { artUrl } from '../game/engine/images';
import { playSfx } from '../game/sfx';

/** Lengths in play-area pixels (1080 wide), so menus scale exactly like the canvas. */
export const u = (n: number) => `calc(var(--u) * ${n})`;

/** Glasses are tall and lunchboxes wide: give every finished dish about the same visual weight. */
export const dishW = (n: ArtName, w: number) => { const k = ART[n][0] / ART[n][1]; return Math.round(w * (k < 0.85 ? 0.72 : k > 1.2 ? 1.33 : 1)); };

export function Art({ n, w, className, style, alt = '' }: { n: ArtName; w: number; className?: string; style?: CSSProperties; alt?: string }) {
  return <img src={artUrl(n)} alt={alt} draggable={false} className={className} style={{ width: u(w), height: u((w * ART[n][1]) / ART[n][0]), ...style }} />;
}

export function Btn({ children, onClick, label, className = '', disabled, style, sound = true }: { children: ReactNode; onClick: () => void; label?: string; className?: string; disabled?: boolean; style?: CSSProperties; sound?: boolean }) {
  return (
    <button type="button" aria-label={label} className={`btn ${className}`} disabled={disabled} style={style} onClick={() => { if (sound) playSfx('tap'); onClick(); }}>
      {children}
    </button>
  );
}

export function Stars({ n, size = 60, pop }: { n: number; size?: number; pop?: boolean }) {
  return (
    <span className="stars" role="img" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={pop && i <= n ? 'star-pop' : ''} style={{ animationDelay: `${0.25 + i * 0.22}s`, marginTop: i === 2 ? u(-size * 0.22) : 0 }}>
          <Art n={i <= n ? 'ui_star' : 'ui_star_off'} w={size} />
        </span>
      ))}
    </span>
  );
}

export function Dialog({ children, onClose, label, className = '' }: { children: ReactNode; onClose?: () => void; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current?.();
      if (e.key !== 'Tab') return;
      const all = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])];
      if (!all.length) return;
      const first = all[0], last = all[all.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return (
    <div className="veil" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`dialog ${className}`}>
        {children}
      </div>
    </div>
  );
}
export const CloseBtn = ({ onClick }: { onClick: () => void }) => <Btn className="close" label="Close" onClick={onClick}><Art n="ui_close" w={92} /></Btn>;
