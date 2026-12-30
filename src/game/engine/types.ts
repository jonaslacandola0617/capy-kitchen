import type { ArtName } from '../artManifest';
import type { Clip } from '../voice';
import type { V } from './math';

export type Mood = 'love' | 'yum' | 'angry' | 'think';
export type Sfx =
  | 'pick' | 'place' | 'tap' | 'pop' | 'pour' | 'glug' | 'shake' | 'stir' | 'scoop' | 'chop' | 'knife' | 'slide' | 'ding' | 'hmm' | 'wrong' | 'splash'
  | 'clean' | 'trash' | 'crack' | 'knob' | 'sizzle' | 'pluck' | 'squeeze' | 'clear' | 'win' | 'flip' | 'munch' | 'sizzleOn' | 'sizzleOff' | 'waterOn' | 'waterOff' | 'blendOn' | 'blendOff';

export interface Zone { x: number; y: number; rx: number; ry: number }
export type Target = string | Zone;
export interface Place { x: number; y: number; w: number; rot: number; z?: number }

export interface Prop {
  id: string; art: ArtName | null; x: number; y: number; w: number; rot: number; z: number; a: number; s: number; sy: number;
  drag: boolean;
  /** Food dropped on the wrong plate, sack or pan counts as a mistake; tools never do. */
  food: boolean;
  hidden: boolean;
  dirt: number;
  cut: { art: ArtName; p: number } | null;
  mix: { art: ArtName; p: number } | null;
  /** Only the part above this stage y is visible (bread in a toaster, mat being rolled). */
  clipY: number | null;
  /** Only the part left of this stage x is visible (tablecloth being unrolled). */
  clipX: number | null;
  bob: number; wob: number; ghost: boolean; flat: boolean;
  /** Working end of a tool, as a fraction of its size from the centre. */
  tip: V;
  zone: { dx: number; dy: number; rx: number; ry: number } | null;
  holdRot: number | null;
  parent: { id: string; dx: number; dy: number; rot: number } | null;
  draw: ((c: CanvasRenderingContext2D, p: Prop, time: number) => void) | null;
  /** Runs once, the first time the prop is picked up. */
  onPick: (() => void) | null;
  seq: number;
  home: { x: number; y: number; rot: number; w: number; z: number };
}
export type PropOpts = Partial<Omit<Prop, 'id' | 'art' | 'x' | 'y' | 'w' | 'seq'>>;

export interface Gesture { type: 'drag' | 'hold' | 'rub' | 'tap' | 'swipe'; pts: V[]; n?: number; r?: number }

export interface HeldInfo { prop: Prop; age: number; moved: number; over: boolean }
export interface TaskBase { needs?: string[]; when?: () => boolean; icon?: ArtName;
  /** What the voice says when this starts (pour, shake, stir, chop, wait, swipe). */
  say?: Clip }
export interface Task {
  id: string; kind: 'drag' | 'use' | 'scoop' | 'dip' | 'tap' | 'cut' | 'wait' | 'swipe' | 'auto';
  needs: string[]; when?: () => boolean; icon: ArtName | null; done: boolean; p: number;
  item?: string; on?: string; strict: boolean; carrying?: boolean; tilt?: number; mode?: 'pour' | 'shake' | 'stir';
  stream?: { color: string; w: number }; clock?: V;
  targets: () => Target[];
  /** Where the tool ends up, if that differs from its first stop (a spoon goes to the jar, then the bowl). */
  goal?: Target;
  gesture: () => Gesture | null;
  armed?: () => boolean;
  drop?: (p: Prop, v: V, t: Task) => void | boolean;
  held?: (h: HeldInfo, dt: number, t: Task) => void;
  tap?: (t: Task) => void;
  swipe?: (d: V, t: Task) => void;
  tick?: (dt: number, t: Task) => void;
  cancel?: (t: Task) => void;
}

export type Slot = Partial<Place> & { x: number; y: number; rx?: number; ry?: number; taken?: boolean };
export interface StageOpts { show: string[]; after: string[]; until?: string[]; clear?: string[] }
export interface DragOpts extends TaskBase { item: string; to?: Target; slots?: Slot[]; at?: Partial<Place> | (() => Partial<Place>); keep?: boolean; strict?: boolean; pop?: boolean; dur?: number; sfx?: Sfx; done?: (p: Prop) => void }
export interface UseOpts extends TaskBase { tool: string; over: Target; mode?: 'pour' | 'shake' | 'stir'; tilt?: number; time?: number; travel?: number; stream?: { color: string; w: number }; sfx?: Sfx; away?: boolean; onP?: (p: number, tip: V, dt: number, moved: number) => void; done?: () => void }
export interface ScoopOpts extends TaskBase { tool: string; item: string; to: Target; at?: Partial<Place> & { x: number; y: number }; done?: (p: Prop) => void }
export interface DipOpts extends Omit<UseOpts, 'travel'> { from: Target; loaded: ArtName; loadSfx?: Sfx }
export interface TapOpts extends TaskBase { on: string; n?: number; squash?: number; sfx?: Sfx; onTap?: (i: number) => void; done?: () => void }
export interface CutOpts extends TaskBase { veg: string; art: ArtName; n: number; knife?: string; x0?: number; x1?: number; juice?: string; onSlice?: (i: number) => void; done?: () => void }
export interface WaitOpts extends TaskBase { at?: V; time: number; start?: () => void; onP?: (p: number, dt: number) => void; done?: () => void }
export interface SwipeOpts extends TaskBase { on: string; by: V; back?: boolean; sfx?: Sfx; onP?: (p: number) => void; done?: () => void }
