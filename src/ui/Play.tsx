import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { audio } from '../game/audio';
import type { ArtName } from '../game/artManifest';
import { loadArt } from '../game/engine/images';
import { fitView, render, type View } from '../game/engine/render';
import { Scene } from '../game/engine/scene';
import { LEVELS, type Level } from '../game/levels';
import { FREEZE_SECONDS, Run } from '../game/run';
import { getSave, LEVEL_COINS, loseHeart, update, useSave, winLevel } from '../game/save';
import { playSfx } from '../game/sfx';
import { Art, Btn, Dialog, dishW, Stars } from './kit';
import { SettingsPopup } from './Popups';

const mmss = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const MORE_TIME = 40;
/** /?e2e=3 exposes the run to the browser test and plays at triple speed. */
const E2E = Math.min(8, Number(new URLSearchParams(location.search).get('e2e')) || 0);

export function Play({ level, onQuit, onHome, onNext, onReplay }: { level: Level; onQuit: () => void; onHome: () => void; onNext: () => void; onReplay: () => void }) {
  const save = useSave();
  const canvas = useRef<HTMLCanvasElement>(null), hud = useRef<HTMLDivElement>(null);
  // Changing the timer or helper setting mid-level applies from the next level.
  const run = useMemo(() => new Run(level, { timed: getSave().settings.timer, helper: getSave().settings.helper, startAt: import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('scene') ?? 0) || 0 : 0 }), [level]);
  const v = useSyncExternalStore(run.subscribe, run.getView);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [settings, setSettings] = useState(false);
  const [won, setWon] = useState(false);
  const paid = useRef(false);

  useEffect(() => {
    let alive = true;
    const bgs = new Set<ArtName>();
    for (const d of level.scenes) { const s = new Scene(); d.build(s); bgs.add(s.bg); }
    void loadArt([...bgs]).then(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [level]);

  useEffect(() => {
    run.onSfx = playSfx;
    run.onBuzz = () => { if (getSave().settings.vibrate) navigator.vibrate?.(40); };
    run.onSay = (c) => audio.say(c);
    audio.loadVoice();
    if (import.meta.env.DEV || E2E) (window as unknown as { __capy?: unknown }).__capy = run;
    return () => audio.stopAllLoops();
  }, [run]);

  run.paused = paused || !ready;

  useEffect(() => {
    const cv = canvas.current!;
    const c = cv.getContext('2d', { alpha: false })!;
    let view: View = fitView(1, 1), dpr = 1, raf = 0, last = performance.now(), shown = -1;
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      // The buttons sit above the table on tablets and beside it on wide screens.
      const b = hud.current!.getBoundingClientRect(), above = b.right > r.left + 1 && b.left < r.right - 1;
      shown = run.index;
      view = fitView(r.width, r.height, run.level.scenes[shown].box, above ? b.bottom - r.top : 0);
      if (import.meta.env.DEV || E2E) (window as unknown as { __view?: unknown }).__view = view;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      for (let i = 0; i < (E2E || 1); i++) run.update(dt);
      if (run.index !== shown) size();
      render(c, run, view, dpr);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    let active: number | null = null;
    const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - view.ox) / view.k, y: (e.clientY - r.top - view.oy) / view.k }; };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // A resting palm or a second finger only counts while it is really holding something.
      if (active !== null && run.scene.busy) return;
      active = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      run.touch();
      if (run.phase === 'play' && !run.paused) run.scene.down(at(e));
    };
    const move = (e: PointerEvent) => { if (e.pointerId === active && !run.paused) { run.touch(); run.scene.move(at(e)); } };
    const up = (e: PointerEvent) => { if (e.pointerId !== active) return; active = null; run.scene.up(); };
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('lostpointercapture', up);
    // Safari: no magnifier, text selection or double-tap zoom when small fingers press for long.
    const still = (e: TouchEvent) => e.preventDefault();
    cv.addEventListener('touchstart', still, { passive: false });
    const hide = () => { if (document.hidden) { run.scene.up(); active = null; if (run.phase === 'play') setPaused(true); } last = performance.now(); };
    document.addEventListener('visibilitychange', hide);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', hide); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('lostpointercapture', up); cv.removeEventListener('touchstart', still); };
  }, [run]);

  useEffect(() => { if (paused || v.phase === 'timeup') audio.stopAllLoops(); }, [paused, v.phase]);
  useEffect(() => {
    if (v.phase !== 'won' || paid.current) return;
    paid.current = true;
    update((s) => winLevel(s, level.id, v.stars));
    setWon(true);
    playSfx('clear');
  }, [v.phase, v.stars, level.id]);

  const pause = useCallback(() => { run.scene.up(); setPaused(true); }, [run]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !paused && v.phase === 'play') pause(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [paused, pause, v.phase]);

  const giveUp = (then: () => void) => { if (run.opts.timed) update((s) => loseHeart(s, Date.now())); then(); };
  const low = run.opts.timed && v.time <= 30;
  return (
    <main className="screen play">
      <canvas ref={canvas} className="table" aria-label={`Cooking ${level.name}, scene ${v.index + 1} of ${v.count}`} />
      {!ready && <div className="veil soft"><p className="wait">Setting the table…</p></div>}
      <div className="hud-top" ref={hud}>
        <Btn className="round gold" label="Pause" onClick={pause}><Art n="ui_pause" w={84} /></Btn>
        <div className="clock">
          {run.opts.timed
            ? <div className={`time ${low ? 'low' : ''} ${v.frozen ? 'frozen' : ''}`} role="timer"><Art n={v.frozen ? 'ui_freeze' : 'ui_clock'} w={64} />{mmss(v.time)}{v.frozen > 0 && <em>{v.frozen}</em>}</div>
            : <div className="time"><Art n={level.dish} w={dishW(level.dish, 60)} />{level.name}</div>}
          <div className="bar" role="progressbar" aria-label="Scenes finished" aria-valuemin={0} aria-valuemax={v.count} aria-valuenow={v.index}>
            {Array.from({ length: v.count }, (_, i) => <i key={i}><b style={{ width: `${i < v.index || v.phase === 'won' ? 100 : i === v.index ? v.progress * 100 : 0}%` }} /></i>)}
          </div>
        </div>
        <span className="mirror" />
      </div>
      <div className="hud-bottom">
        {run.opts.helper === false && <Btn className={`round boost ${v.hinting ? 'on' : ''}`} label={`Hint, ${save.hints} left`} disabled={!save.hints || v.hinting || v.phase !== 'play'} onClick={() => { if (run.hint()) update((s) => ({ ...s, hints: s.hints - 1 })); }}><Art n="ui_bulb" w={92} /><i className="count">{save.hints}</i></Btn>}
        {run.opts.timed && <Btn className={`round boost ${v.frozen ? 'on' : ''}`} label={`Freeze the clock for ${FREEZE_SECONDS} seconds, ${save.freezes} left`} disabled={!save.freezes || v.frozen > 0 || v.phase !== 'play'} onClick={() => { if (run.freeze()) { update((s) => ({ ...s, freezes: s.freezes - 1 })); playSfx('ding'); } }}><Art n="ui_freeze" w={92} /><i className="count">{save.freezes}</i></Btn>}
      </div>

      {paused && !settings && (
        <Dialog label="Paused" className="paper" onClose={() => setPaused(false)}>
          <h2>Tea break</h2>
          <Art n="capy_blink" w={300} />
          <Btn className="big green" onClick={() => setPaused(false)}>Keep cooking</Btn>
          <div className="row">
            <Btn className="round" label="Start over" onClick={() => giveUp(onReplay)}><Art n="ui_replay" w={84} /></Btn>
            <Btn className="round" label="Settings" onClick={() => setSettings(true)}><Art n="ui_gear" w={84} /></Btn>
            <Btn className="round" label="Recipe book" onClick={() => giveUp(onQuit)}><Art n="ui_book" w={88} /></Btn>
          </div>
          {run.opts.timed && <p className="note">Leaving or starting over uses one heart.</p>}
        </Dialog>
      )}
      {settings && <SettingsPopup onClose={() => setSettings(false)} />}
      {v.phase === 'timeup' && (
        <Dialog label="Time is up" className="paper">
          <h2>Time's up!</h2>
          <Art n="capy_blink" w={300} />
          <p>The kitchen got a little too busy. Keep going?</p>
          <Btn className="big green" disabled={save.coins < MORE_TIME} onClick={() => { if (update((s) => (s.coins >= MORE_TIME ? { ...s, coins: s.coins - MORE_TIME } : null))) run.extend(60); }}>+1 minute <Art n="ui_coin" w={56} /> {MORE_TIME}</Btn>
          <div className="row">
            <Btn className="round" label="Try again" onClick={() => giveUp(onReplay)}><Art n="ui_replay" w={84} /></Btn>
            <Btn className="round" label="Recipe book" onClick={() => giveUp(onQuit)}><Art n="ui_book" w={88} /></Btn>
          </div>
          <p className="note">You have {save.coins} coins. Trying again or leaving uses one heart. The timer can be turned off in Settings.</p>
        </Dialog>
      )}
      {won && (
        <Dialog label="Level completed" className="done">
          <div className="rays" />
          <h2>Delicious!</h2>
          <div className="plate-card">
            <Stars n={v.stars} size={150} pop />
            <Art n={level.dish} w={dishW(level.dish, 450)} className="float" />
            <strong>{level.name}</strong>
            <span className="coins"><Art n="ui_coin" w={72} /> +{LEVEL_COINS}</span>
          </div>
          {level.id < LEVELS.length ? <Btn className="big green" onClick={onNext}>Next level</Btn> : <Btn className="big green" onClick={onQuit}>Back to the book</Btn>}
          <div className="row">
            <Btn className="round" label="Cook it again" onClick={onReplay}><Art n="ui_replay" w={84} /></Btn>
            <Btn className="round" label="Kitchen" onClick={onHome}><Art n="ui_home" w={84} /></Btn>
          </div>
        </Dialog>
      )}
    </main>
  );
}
