import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { audio } from '../game/audio';
import { PaintedCircleButton } from './PaintedUI';

export const FullscreenButton: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = async () => {
    audio.unlock();
    audio.playPop();
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        const orientation = (
          screen as unknown as { orientation?: { lock?: (o: string) => Promise<void> } }
        ).orientation;
        if (orientation?.lock) {
          orientation.lock('landscape').catch(() => {});
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen restrictions in embedded sandboxes
    }
  };

  return (
    <PaintedCircleButton
      onClick={toggleFullscreen}
      className={`w-10 h-10 sm:w-11 sm:h-11 shrink-0 ${className}`}
      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
    >
      {isFullscreen ? (
        <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8]" />
      ) : (
        <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8]" />
      )}
    </PaintedCircleButton>
  );
};
