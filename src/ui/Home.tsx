import { useEffect, useState } from 'react';
import { giftReady, nextLevel, totalStars, unlocked, useSave } from '../game/save';
import { LEVELS, type Level } from '../game/levels';
import { playSfx } from '../game/sfx';
import { Art, Btn, Stars, u } from './kit';
import { TopBar, type Popup } from './Popups';

export function Home({ onCook, onBook, open }: { onCook: (l: Level) => void; onBook: () => void; open: (p: Popup) => void }) {
  const s = useSave();
  const next = nextLevel(s);
  const gift = giftReady(s, new Date());
  const [face, setFace] = useState<'capy_happy' | 'capy_blink' | 'capy_munch'>('capy_happy');
  useEffect(() => {
    let t = 0;
    const loop = () => { setFace('capy_blink'); t = window.setTimeout(() => { setFace('capy_happy'); t = window.setTimeout(loop, 2400 + Math.random() * 2600); }, 150); };
    t = window.setTimeout(loop, 1800);
    return () => clearTimeout(t);
  }, []);
  return (
    <main className="screen home">
      <TopBar open={open} />
      <div className="logo">
        <Art n="logo_plank" w={800} />
        <h1><span>Capy</span> Kitchen</h1>
      </div>
      <button type="button" className="capy" aria-label="Pet the capybara" onClick={() => { setFace('capy_munch'); playSfx('munch'); window.setTimeout(() => setFace('capy_happy'), 500); }}>
        <Art n={face} w={600} />
      </button>
      <Art n="kitchen_front" w={1080} className="counter" />
      <div className="on-counter">
        <Btn className="round tall" label="Recipe book" onClick={onBook}><Art n="ui_book" w={120} /><small>Recipes</small></Btn>
        <button type="button" className="today-dish" aria-label={`Cook ${next.name}`} onClick={() => { playSfx('tap'); onCook(next); }}><Art n={next.dish} w={next.dish === 'dish_smoothie' ? 210 : 330} className="float" /></button>
        <Btn className="round tall" label={gift ? 'Daily gift, ready' : 'Daily gift'} onClick={() => open('daily')}><Art n="ui_calendar" w={116} /><small>Gift</small>{gift && <i className="dot" />}</Btn>
      </div>
      <Btn className="big green cook" onClick={() => onCook(next)}><span><small>Level {next.id}</small>{next.name}</span></Btn>
      <p className="tally"><Art n="ui_star" w={52} /> {totalStars(s)} / {LEVELS.length * 3}</p>
    </main>
  );
}

const PER = 6;
export function Book({ onPick, onHome, open, page, setPage }: { onPick: (l: Level) => void; onHome: () => void; open: (p: Popup) => void; page: number; setPage: (n: number) => void }) {
  const s = useSave();
  const [bump, setBump] = useState(0);
  const pages = Math.ceil(LEVELS.length / PER);
  const flip = (d: number) => { playSfx('flip'); setPage(page + d); };
  const list = LEVELS.slice(page * PER, page * PER + PER);
  return (
    <main className="screen book-screen">
      <TopBar open={open} />
      <Art n="mitt" w={330} className="deco mitt" />
      <Art n="spatula" w={150} className="deco spat" />
      <Art n="flowers" w={560} className="deco flow" />
      <div className="book">
        <Art n="book" w={1040} />
        <div className="cards" key={page} style={{ animationName: 'page-in' }}>
          {list.map((l, i) => {
            const open_ = unlocked(s, l.id);
            return (
              <button key={l.id} type="button" className={`card ${open_ ? '' : 'locked'} ${bump === l.id ? 'nope' : ''}`} style={{ gridColumn: i < 3 ? 1 : 2, gridRow: (i % 3) + 1, paddingLeft: i < 3 ? 0 : u(10) }}
                aria-label={open_ ? `Level ${l.id}, ${l.name}, ${s.stars[l.id] ?? 0} stars` : `Level ${l.id}, locked`}
                onClick={() => { if (open_) { playSfx('flip'); onPick(l); } else { playSfx('hmm'); setBump(l.id); window.setTimeout(() => setBump(0), 450); } }}>
                <b className="num">{l.id}</b>
                <span className="pic"><Art n={l.dish} w={l.dish === 'dish_smoothie' ? 170 : l.dish === 'dish_bento' ? 300 : 232} />{!open_ && <Art n="ui_lock" w={104} className="lock" />}</span>
                <strong>{l.name}</strong>
                {open_ ? <Stars n={s.stars[l.id] ?? 0} size={46} /> : <span style={{ height: u(46) }} />}
              </button>
            );
          })}
        </div>
      </div>
      <nav className="book-nav">
        <Btn className="round" label="Previous page" disabled={page === 0} onClick={() => flip(-1)}><span className="chev">‹</span></Btn>
        <Btn className="round tall" label="Kitchen" onClick={onHome}><Art n="ui_home" w={96} /><small>Kitchen</small></Btn>
        <Btn className="round" label="Next page" disabled={page >= pages - 1} onClick={() => flip(1)}><span className="chev">›</span></Btn>
      </nav>
    </main>
  );
}
