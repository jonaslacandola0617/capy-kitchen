import { useEffect, useState } from 'react';
import { buy, claimGift, getSave, GIFTS, giftReady, growHearts, heartWait, MAX_HEARTS, OFFERS, update, useSave, type Gift, type Settings } from '../game/save';
import type { Level } from '../game/levels';
import { playSfx } from '../game/sfx';
import { Art, Btn, CloseBtn, Dialog, Stars } from './kit';

export type Popup = 'settings' | 'shop' | 'daily' | null;

export function useHearts() {
  const s = useSave();
  const [, tick] = useState(0);
  useEffect(() => {
    if (s.hearts >= MAX_HEARTS) return;
    const t = setInterval(() => { update((q) => growHearts(q, Date.now())); tick((n) => n + 1); }, 1000);
    return () => clearInterval(t);
  }, [s.hearts]);
  const ms = heartWait(s, Date.now()), sec = Math.ceil(ms / 1000);
  return { hearts: s.hearts, wait: ms ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'Full' };
}

export function TopBar({ open }: { open: (p: Popup) => void }) {
  const s = useSave();
  const h = useHearts();
  return (
    <header className="topbar">
      <Btn className="pill" label={`${h.hearts} hearts, ${h.wait}`} onClick={() => open('shop')}><Art n="ui_heart" w={72} /><b>{h.hearts}</b><small>{h.wait}</small></Btn>
      <Btn className="pill" label={`${s.coins} coins, open shop`} onClick={() => open('shop')}><Art n="ui_coin" w={68} /><b>{s.coins}</b></Btn>
      <span className="grow" />
      <Btn className="round" label="Shop" onClick={() => open('shop')}><Art n="ui_cart" w={76} /></Btn>
      <Btn className="round" label="Settings" onClick={() => open('settings')}><Art n="ui_gear" w={76} /></Btn>
    </header>
  );
}

const TOGGLES: { k: keyof Settings; t: string; d: string }[] = [
  { k: 'music', t: 'Music', d: 'A sleepy music box' },
  { k: 'sfx', t: 'Kitchen sounds', d: 'Chop, sizzle, pop' },
  { k: 'vibrate', t: 'Vibration', d: 'A small buzz on mistakes' },
  { k: 'voice', t: 'Read aloud', d: 'Says what each scene is about' },
  { k: 'timer', t: 'Timer', d: 'Off: cook as slowly as you like, with free hints' },
];
export function SettingsPopup({ onClose }: { onClose: () => void }) {
  const { settings } = useSave();
  return (
    <Dialog label="Settings" className="paper" onClose={onClose}>
      <CloseBtn onClick={onClose} />
      <h2>Settings</h2>
      {TOGGLES.map(({ k, t, d }) => (
        <button key={k} type="button" role="switch" aria-checked={settings[k]} className="toggle" onClick={() => { update((s) => ({ ...s, settings: { ...s.settings, [k]: !s.settings[k] } })); playSfx('tap'); }}>
          <span><b>{t}</b><small>{d}</small></span>
          <i className={settings[k] ? 'on' : ''} />
        </button>
      ))}
    </Dialog>
  );
}

export function ShopPopup({ onClose }: { onClose: () => void }) {
  const s = useSave();
  const h = useHearts();
  const icon = { hints: 'ui_bulb', freezes: 'ui_freeze', hearts: 'ui_heart' } as const;
  const have = { hints: `You have ${s.hints}`, freezes: `You have ${s.freezes}`, hearts: s.hearts >= MAX_HEARTS ? 'Already full' : `${s.hearts} left, next in ${h.wait}` } as const;
  return (
    <Dialog label="Shop" className="paper" onClose={onClose}>
      <CloseBtn onClick={onClose} />
      <h2>Little Shop</h2>
      <p className="purse"><Art n="ui_coin" w={56} /> {s.coins} coins</p>
      {OFFERS.map((o) => {
        const id = o.id as keyof typeof icon;
        return (
          <div className="offer" key={o.id}>
            <Art n={icon[id]} w={104} />
            <span><b>{o.label}</b><small>{have[id]}</small></span>
            <Btn className="price" label={`Buy ${o.label} for ${o.price} coins`} disabled={!buy(s, o)} sound={false} onClick={() => { if (update((q) => buy(q, o))) playSfx('clean'); }}><Art n="ui_coin" w={48} />{o.price}</Btn>
          </div>
        );
      })}
      <p className="note">Every finished dish pays 20 coins.</p>
    </Dialog>
  );
}

const GiftArt = ({ g, w }: { g: Gift; w: number }) => (
  <span className="gift-art">
    {g.coins && <span><Art n="ui_coin" w={w} />{g.coins}</span>}
    {g.hints && <span><Art n="ui_bulb" w={w} />{g.hints}</span>}
    {g.freezes && <span><Art n="ui_freeze" w={w} />{g.freezes}</span>}
  </span>
);
export function DailyPopup({ onClose }: { onClose: () => void }) {
  const s = useSave();
  const ready = giftReady(s, new Date());
  const today = (ready ? s.daily.day : s.daily.day - 1) % GIFTS.length;
  return (
    <Dialog label="Daily gift" className="paper" onClose={onClose}>
      <CloseBtn onClick={onClose} />
      <h2>Daily Gift</h2>
      <div className="days">
        {GIFTS.map((g, i) => (
          <div key={i} className={`day ${i === today ? 'today' : ''} ${i < today || (i === today && !ready) ? 'got' : ''}`}>
            <small>Day {i + 1}</small>
            <GiftArt g={g} w={i === 6 ? 72 : 78} />
          </div>
        ))}
      </div>
      <Btn className="big green" disabled={!ready} sound={false} onClick={() => { if (update((q) => claimGift(q, new Date()))) playSfx('win'); }}>{ready ? 'Open gift' : 'See you tomorrow!'}</Btn>
    </Dialog>
  );
}

export function RecipePopup({ level, onClose, onStart, onShop }: { level: Level; onClose: () => void; onStart: () => void; onShop: () => void }) {
  const s = useSave();
  const h = useHearts();
  const ok = s.hearts > 0 || !s.settings.timer;
  return (
    <Dialog label={level.name} className="clip" onClose={onClose}>
      <Art n="clipboard" w={900} className="clip-bg" />
      <CloseBtn onClick={onClose} />
      <div className="clip-in">
        <Stars n={s.stars[level.id] ?? 0} size={104} />
        <Art n={level.dish} w={level.dish === 'dish_smoothie' ? 262 : level.dish === 'dish_bento' ? 500 : 366} className="float" />
        <h2>{level.name}</h2>
        <p>{level.blurb}</p>
        {ok
          ? <Btn className="big green" onClick={onStart}>Start</Btn>
          : <Btn className="big" onClick={onShop}><Art n="ui_heart" w={56} /> Next heart {h.wait}</Btn>}
      </div>
    </Dialog>
  );
}
/** Reads the latest value outside React. */
export const canPlay = () => getSave().hearts > 0 || !getSave().settings.timer;
