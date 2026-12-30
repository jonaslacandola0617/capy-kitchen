import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Scene } from '../src/game/engine/scene';
import { LEVELS } from '../src/game/levels';
import type { SceneDef } from '../src/game/scenes';
import { CLIPS, nameOf, Narrator, type Clip } from '../src/game/voice';
import { playScene } from './bot';

const file = (c: string) => new URL(`../public/voice/${c}.mp3`, import.meta.url);
/** Everything the game asks the voice to say while a scene is played by the book. */
const heard = (def: SceneDef) => {
  const s = new Scene(), said: Clip[] = [];
  s.onSay = (c) => said.push(c);
  def.build(s);
  for (const dt of playScene(s)) s.update(dt);
  return said;
};
const scene = (level: number, name: string) => LEVELS[level - 1].scenes.find((s) => s.name === name)!;
const inOrder = (said: Clip[], want: Clip[]) => { let i = 0; for (const c of said) if (c === want[i]) i += 1; return want.slice(i); };

describe('recordings', () => {
  it('has a recording for every line, and no leftovers', () => {
    for (const c of CLIPS) expect(existsSync(file(c)) && statSync(file(c)).size, c).toBeGreaterThan(3000);
    expect(readdirSync(new URL('../public/voice', import.meta.url)).sort()).toEqual(CLIPS.map((c) => `${c}.mp3`).sort());
  });
});

describe.each(LEVELS)('voice in $name', (level) => {
  it('only says recorded lines, and names every ingredient', () => {
    for (const def of level.scenes) {
      for (const c of heard(def)) expect(CLIPS, def.name).toContain(c);
      const s = new Scene();
      def.build(s);
      for (const p of s.props) if (p.food && p.drag && p.art && !/^(kimbap|salad|straw$)/.test(p.art)) expect(nameOf(p.art), `${def.name}: ${p.art}`).toBeTruthy();
    }
  });
  it('says what the player is doing', () => {
    const said = level.scenes.flatMap(heard), names = level.scenes.map((s) => s.name);
    expect(said.at(-1)).toBe('all_done');
    if (names.includes('prep')) expect(said.some((c) => c.startsWith('wash_'))).toBe(true);
    if (names.some((n) => n === 'pan' || n === 'pot' || n === 'griddle')) expect(said).toContain('cooking');
    if (names.includes('toaster')) expect(said).toContain('toasting');
    if (names.includes('blend')) expect(said).toContain('blending');
    if (names.includes('roll')) expect(said).toContain('rolling');
  });
});

describe('what is said when', () => {
  it('names a vegetable, then washes it, then cuts it', () => {
    expect(inOrder(heard(scene(2, 'prep')), ['tomato', 'wash_tomato', 'cut_tomato', 'cucumber', 'wash_cucumber', 'cut_cucumber', 'lettuce', 'wash_lettuce', 'cut_lettuce'])).toEqual([]);
    expect(inOrder(heard(scene(8, 'prep')), ['bell_pepper', 'wash_bell_pepper', 'cut_bell_pepper', 'cucumber', 'wash_cucumber', 'cut_cucumber', 'tomato', 'wash_tomato', 'cut_tomato', 'onion', 'wash_onion', 'cut_onion'])).toEqual([]);
  });
  it('washes blueberries without cutting them', () => {
    const said = heard(scene(5, 'prep'));
    expect(said).toContain('wash_blueberries');
    expect(said).not.toContain('cut_blueberries');
  });
  it('covers the pan, the pot, the bowl and the board', () => {
    expect(inOrder(heard(scene(1, 'pan')), ['oil', 'egg', 'cooking'])).toEqual([]);
    expect(inOrder(heard(scene(4, 'pot')), ['water', 'carrot', 'mushroom', 'broccoli', 'stirring', 'cooking'])).toEqual([]);
    expect(inOrder(heard(scene(5, 'mix')), ['flour', 'egg', 'milk', 'mixing'])).toEqual([]);
    expect(inOrder(heard(scene(8, 'toss')), ['bell_pepper', 'cucumber', 'tomato', 'onion', 'corn', 'salt', 'lemon', 'mixing'])).toEqual([]);
    expect(heard(scene(6, 'slice'))).toContain('cut_kimbap');
    expect(heard(scene(10, 'slice'))).toContain('cut_steak');
  });
  it('says a sentence once, not on every slice or stir', () => {
    const said = heard(scene(4, 'prep'));
    expect(said.filter((c) => c === 'cut_carrot')).toHaveLength(1);
    expect(heard(scene(4, 'pot')).filter((c) => c === 'stirring')).toHaveLength(1);
  });
  it('names food that is only touched, without counting it as a mistake', () => {
    const s = new Scene(), said: Clip[] = [];
    s.onSay = (c) => said.push(c);
    scene(3, 'season').build(s);
    s.update(1 / 60);
    s.down(s.get('meat'));
    s.up();
    expect(said).toEqual(['salmon']);
    expect(s.mistakes).toBe(0);
  });
});

describe('narrator', () => {
  const make = () => {
    const played: Clip[] = [];
    let t = 0, end: (() => void) | null = null, cuts = 0;
    const n = new Narrator((c, done) => { played.push(c); end = done; return () => { cuts += 1; }; }, () => t);
    return { n, played, end: () => { const f = end!; end = null; f(); }, wait: (ms: number) => { t += ms; }, cuts: () => cuts };
  };
  it('lets a line finish and then says the newest one', () => {
    const { n, played, end } = make();
    n.say('egg'); n.say('butter'); n.say('garlic');
    expect(played).toEqual(['egg']);
    end();
    expect(played).toEqual(['egg', 'garlic']);
  });
  it('never drops a sentence for a name', () => {
    const { n, played, end } = make();
    n.say('egg'); n.say('cooking'); n.say('butter');
    end();
    expect(played).toEqual(['egg', 'cooking']);
  });
  it('does not repeat itself', () => {
    const { n, played, end, wait } = make();
    n.say('wash_tomato'); n.say('tomato');
    end();
    expect(played).toEqual(['wash_tomato']);
    n.say('tomato'); n.say('tomato');
    end();
    n.say('tomato');
    expect(played).toEqual(['wash_tomato', 'tomato']);
    wait(800);
    n.say('tomato');
    expect(played).toEqual(['wash_tomato', 'tomato', 'tomato']);
  });
  it('says pepino after cucumber, unless something else is waiting', () => {
    const a = make();
    a.n.say('cucumber'); a.end(); a.end();
    expect(a.played).toEqual(['cucumber', 'pepino']);
    const b = make();
    b.n.say('cucumber'); b.n.say('wash_cucumber'); b.end();
    expect(b.played).toEqual(['cucumber', 'wash_cucumber']);
  });
  it('goes quiet when stopped and can talk again', () => {
    const { n, played, end, cuts } = make();
    n.say('egg'); n.say('butter');
    n.stop();
    expect(cuts()).toBe(1);
    end();
    expect(n.talking).toBe(false);
    n.say('milk');
    expect(played).toEqual(['egg', 'milk']);
  });
});
