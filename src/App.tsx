import { useCallback, useEffect, useState } from 'react';
import { audio } from './game/audio';
import { loadArt, SPRITE_NAMES } from './game/engine/images';
import { LEVELS, type Level } from './game/levels';
import { useSave } from './game/save';
import { Book, Home } from './ui/Home';
import { canPlay, DailyPopup, RecipePopup, SettingsPopup, ShopPopup, type Popup } from './ui/Popups';
import { Play } from './ui/Play';

type Screen = { at: 'home' | 'book' } | { at: 'play'; level: Level; run: number };

/** Development shortcut: /?level=3&scene=2 opens that table directly. */
const jump = import.meta.env.DEV ? LEVELS.find((l) => l.id === Number(new URLSearchParams(location.search).get('level'))) : undefined;

export default function App() {
  const { settings } = useSave();
  const [load, setLoad] = useState(0);
  const [screen, setScreen] = useState<Screen>(jump ? { at: 'play', level: jump, run: 1 } : { at: 'home' });
  const [popup, setPopup] = useState<Popup>(null);
  const [recipe, setRecipe] = useState<Level | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    void Promise.all([loadArt([...SPRITE_NAMES, 'bg_kitchen', 'bg_wood'], (k) => setLoad(Math.min(0.99, k))), document.fonts?.ready]).then(() => setLoad(1));
  }, []);
  useEffect(() => { audio.setMusicOn(settings.music); audio.setSfxOn(settings.sfx); audio.setVoiceOn(settings.talk); }, [settings.music, settings.sfx, settings.talk]);
  useEffect(() => {
    // Browsers only allow sound after the first touch.
    const go = () => audio.unlock();
    const vis = () => audio.setActive(!document.hidden);
    // Safari does not count pressing down as a touch, only letting go.
    for (const n of ['pointerdown', 'pointerup']) window.addEventListener(n, go);
    document.addEventListener('visibilitychange', vis);
    return () => { for (const n of ['pointerdown', 'pointerup']) window.removeEventListener(n, go); document.removeEventListener('visibilitychange', vis); };
  }, []);

  const start = useCallback((level: Level) => { setRecipe(null); setPopup(null); setScreen((s) => ({ at: 'play', level, run: s.at === 'play' ? s.run + 1 : 1 })); }, []);
  const toBook = (level?: Level) => { if (level) setPage(Math.floor((level.id - 1) / 6)); setScreen({ at: 'book' }); };
  const again = (level: Level) => { if (canPlay()) start(level); else { toBook(level); setRecipe(level); } };

  if (load < 1) {
    return (
      <div className="stage loading" role="status">
        <h1><span>Capy</span> Kitchen</h1>
        <div className="load"><i style={{ width: `${load * 100}%` }} /></div>
        <p>Preheating the oven…</p>
      </div>
    );
  }
  return (
    <div className={`stage ${screen.at === 'play' ? 'cooking' : ''}`}>
      {screen.at === 'home' && <Home onCook={setRecipe} onBook={() => toBook()} open={setPopup} />}
      {screen.at === 'book' && <Book page={page} setPage={setPage} onPick={setRecipe} onHome={() => setScreen({ at: 'home' })} open={setPopup} />}
      {screen.at === 'play' && (
        <Play key={`${screen.level.id}-${screen.run}`} level={screen.level} onQuit={() => toBook(screen.level)} onHome={() => setScreen({ at: 'home' })}
          onReplay={() => again(screen.level)}
          onNext={() => { const n = LEVELS.find((l) => l.id === screen.level.id + 1)!; toBook(n); setRecipe(n); }} />
      )}
      {recipe && <RecipePopup level={recipe} onClose={() => setRecipe(null)} onStart={() => start(recipe)} onShop={() => { setRecipe(null); setPopup('shop'); }} />}
      {popup === 'settings' && <SettingsPopup onClose={() => setPopup(null)} />}
      {popup === 'shop' && <ShopPopup onClose={() => setPopup(null)} />}
      {popup === 'daily' && <DailyPopup onClose={() => setPopup(null)} />}
    </div>
  );
}
