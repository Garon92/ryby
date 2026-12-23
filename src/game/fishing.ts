/**
 * The water with everything that moves in it: fish, hooks and people pulling them out. No drawing, no sound: what
 * happens is written into `events`. One or two rigs share the same fish.
 */
import type { Rng } from '../core/rng';
import { SPECIES, type Species } from '../data/species';
import type { Bait, Rod } from '../data/tackle';
import { band, depthFit, hourFit, isTrophy, leaps, lengthOf, LEVELS, rollSize, rollSpecies, strength, taste, type Env, type Level } from './rules';

export interface Pool {
  /** half of the width of the window at the distance of the hook */
  half: number;
  depth: number;
  flow: number;
  bed(x: number): number;
  /** where open water begins, distance from the side */
  shore: number;
  /** end of the rod above the shore when it is held normally: distance from the side, height */
  tip: [number, number];
}

export type FishState = 'swim' | 'come' | 'look' | 'nibble' | 'bite' | 'hooked' | 'flee' | 'leave';

export interface Fish {
  id: number;
  sp: Species;
  cm: number;
  len: number;
  /** middle of the body; while it hangs on a hook, its mouth */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  state: FishState;
  tx: number;
  ty: number;
  tz: number;
  wait: number;
  cruise: number;
  rig: number;
  t: number;
  n: number;
  shy: number;
  stay: number;
  school: number;
  gold: boolean;
  seen: boolean;
  /** came from the deep instead of from the side; the drawing fades it in */
  deep: boolean;
}

export type RigState = 'idle' | 'fly' | 'sink' | 'wait' | 'bite' | 'fight' | 'land' | 'show';

export interface Catch {
  sp: Species;
  cm: number;
  trophy: boolean;
  gold: boolean;
  junk?: string;
}

export interface Rig {
  i: number;
  side: 1 | -1;
  rod: Rod;
  bait: Bait;
  state: RigState;
  t: number;
  hold: boolean;
  /** float (or the thing on the surface) and hook */
  fx: number;
  fy: number;
  hx: number;
  hy: number;
  depth: number;
  from: [number, number];
  to: [number, number];
  fly: number;
  fish: Fish | null;
  junk: string | null;
  tension: number;
  stamina: number;
  force: number;
  /** running, resting or in the air */
  mode: 'run' | 'rest' | 'air';
  modeT: number;
  head: [number, number];
  over: number;
  slack: number;
  dip: number;
  duck: number;
  /** seconds until the hook catches on something lying at the bottom */
  find: number;
  fight: number;
  got: Catch | null;
}

export type Ev =
  | { k: 'cast'; rig: number; x: number; y: number; time: number }
  | { k: 'plop'; rig: number; x: number; way: Bait['way'] }
  | { k: 'nibble' | 'bite' | 'early' | 'miss' | 'twitch' | 'bottom' | 'end'; rig: number; x: number; y: number }
  | { k: 'hook'; rig: number; fish: Fish | null; force: number }
  | { k: 'run'; rig: number; force: number }
  | { k: 'jump' | 'fall'; rig: number; x: number; len: number }
  | { k: 'snap' | 'slip'; rig: number; fish: Fish | null }
  | { k: 'lift'; rig: number; catch: Catch; fish: Fish | null }
  | { k: 'land'; rig: number; catch: Catch }
  | { k: 'duck'; rig: number; x: number; time: number }
  | { k: 'eaten'; rig: number; x: number }
  | { k: 'rare'; fish: Fish }
  | { k: 'feed'; rig: number; x: number }
  | { k: 'rise'; x: number; len: number };

export interface FishingOptions {
  pool: Pool;
  env: Env;
  rng: Rng;
  level: Level;
  rigs: { side: 1 | -1; rod: Rod; bait: Bait }[];
  known: ReadonlySet<string>;
  favour?: string;
  /** how many swim around */
  crowd?: number;
  /** nothing lies on the bottom */
  clean?: boolean;
  /** things already found, the rest comes first */
  junk?: readonly string[];
  /** the first lesson: the fish waits for the strike and the line holds whatever happens */
  lesson?: boolean;
}

const LESSON = { ...LEVELS.lehka, auto: false, window: 9, slip: 1e9 };

export const JUNK = ['bota', 'konvice', 'budik', 'lahev', 'klic', 'kolo', 'housle', 'truhla'];
export const HOOK_Z = -0.9;
/** ducks do not live on a mountain brook */
const DUCKS = new Set(['rybnik', 'reka', 'prehrada']);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
let ids = 1;

export class Fishing {
  readonly fish: Fish[] = [];
  readonly rigs: Rig[];
  events: Ev[] = [];
  time = 0;
  /** groundbait: place and seconds left */
  food: { x: number; left: number } | null = null;
  feeds = 3;
  /** a wish of the golden fish: everything bites better */
  luck = 1;
  private spawnIn = 0;

  constructor(readonly o: FishingOptions) {
    // fish must know what hangs on the hooks before the first of them swims in
    this.rigs = o.rigs.map((r, i) => ({
      i, side: r.side, rod: r.rod, bait: r.bait, state: 'idle', t: 0, hold: false, fx: 0, fy: 0, hx: 0, hy: 0, depth: 0, from: [0, 0], to: [0, 0], fly: 1,
      fish: null, junk: null, tension: 0, stamina: 1, force: 1, mode: 'rest', modeT: 0, head: [1, 0], over: 0, slack: 0, dip: 0, duck: 0, find: 0, fight: 0, got: null,
    }));
    const n = this.crowd;
    while (this.fish.length < n) this.spawn(true);
  }

  private get rules(): (typeof LEVELS)[Level] {
    return this.o.lesson ? LESSON : LEVELS[this.o.level];
  }

  get crowd(): number {
    return (this.o.crowd ?? Math.round(clamp(this.o.pool.half * 1.15, 6, 11))) + (this.luck > 1 ? 3 : 0);
  }

  /** The window changed its shape: everything keeps its place in the new water. */
  refit(pool: Pool): void {
    const k = pool.half / this.o.pool.half;
    const d = pool.depth / this.o.pool.depth;
    this.o.pool = pool;
    this.room = null;
    const put = (x: number, y: number): [number, number] => {
      const nx = x * k;
      return [nx, y > 0 ? y : Math.max(pool.bed(clamp(nx, -pool.half, pool.half)) + 0.12, y * d)];
    };
    for (const f of this.fish) {
      [f.x, f.y] = put(f.x, f.y);
      [f.tx, f.ty] = put(f.tx, f.ty);
    }
    if (this.food) this.food.x *= k;
    for (const r of this.rigs) {
      [r.fx, r.fy] = put(r.fx, r.fy);
      [r.hx, r.hy] = put(r.hx, r.hy);
      r.from = put(...r.from);
      r.to = put(...r.to);
      r.depth = put(r.hx / k, r.depth)[1];
      if (r.fish) [r.fish.x, r.fish.y] = [r.hx, r.hy];
    }
  }

  // ---------------------------------------------------------------- fish come and go

  spawn(inside = false, only?: Species, o: { gold?: boolean; cm?: number } = {}): Fish {
    const { rng, env, known, favour, pool } = this.o;
    const sp = only ?? rollSpecies(rng, env, known, favour, rng.pick(this.rigs)?.bait.id, this.food !== null);
    const small = sp.sizeMax <= 26 && sp.rarity <= 2 && !o.gold;
    const n = small && !only ? rng.int(1, 3) : 1;
    const school = ids;
    let first: Fish | null = null;
    const open = ([1, -1] as const).filter((d) => pool.bed(d * pool.half) < -2);
    const side = open.length ? rng.pick(open) : rng.chance(0.5) ? 1 : -1;
    const deep = !inside && open.length === 0;
    const y0 = this.homeY(sp, 0);
    const [from, to] = this.span();
    for (let i = 0; i < n; i++) {
      const cm = o.cm ?? rollSize(rng, sp);
      const len = lengthOf(cm);
      const x = inside || deep ? rng.range(from + 0.4, to - 0.4) : side * (pool.half + len * 0.6 + 0.3 + i * len * 1.1);
      const f: Fish = {
        id: ids++, sp, cm, len, x, y: clamp(y0 + rng.range(-0.4, 0.4) * i, pool.bed(x) + len * 0.2, -0.3), z: deep ? -6 : rng.range(-4.6, -1.1), vx: 0, vy: 0, dir: side > 0 ? -1 : 1, state: 'swim',
        tx: 0, ty: 0, tz: 0, wait: 0, cruise: rng.range(0.34, 0.6) * (0.75 + 0.2 * len), rig: -1, t: 0, n: 0, shy: rng.range(0.5, 3), stay: rng.range(45, 110), school, gold: o.gold ?? false, seen: false, deep,
      };
      this.aim(f);
      this.fish.push(f);
      first ??= f;
    }
    return first!;
  }

  /** the part of the water where it is deep enough to swim */
  private room: [number, number] | null = null;
  private span(): [number, number] {
    if (this.room) return this.room;
    const p = this.o.pool;
    let a = -p.half * 0.94;
    let b = p.half * 0.96;
    while (a < 0 && p.bed(a) > -1.9) a += 0.1;
    while (b > 0 && p.bed(b) > -1.9) b -= 0.1;
    return (this.room = [a, b]);
  }

  private homeY(sp: Species, x: number): number {
    const [a, b] = band(sp);
    const d = -this.o.pool.bed(x);
    return -d * this.o.rng.range(a, b);
  }

  /** a new place to go to */
  private aim(f: Fish): void {
    const { rng } = this.o;
    const lead = this.fish.find((g) => g.school === f.school && g !== f && g.state === 'swim');
    if (lead && lead.id < f.id) {
      f.tx = lead.tx + rng.range(-0.9, 0.9);
      f.ty = lead.ty + rng.range(-0.45, 0.45);
      f.tz = lead.tz + rng.range(-0.7, 0.7);
    } else {
      const food = this.food && this.food.left > 0;
      const [a, b] = this.span();
      f.tx = clamp(food && rng.chance(0.75) ? this.food!.x + rng.range(-1.6, 1.6) : rng.range(a, b), a, b);
      f.ty = this.homeY(f.sp, f.tx);
      f.tz = rng.range(-4.8, -1);
    }
    f.tz = clamp(f.tz, -5, -0.9);
    f.wait = rng.range(3.5, 9);
  }

  // ---------------------------------------------------------------- what the player does

  /** farthest place the rod reaches */
  limits(i: number): [number, number] {
    const r = this.rigs[i]!;
    const p = this.o.pool;
    const a = p.shore + 0.35;
    const wide = 2 * p.half - a - 0.5;
    const two = this.rigs.length > 1;
    const far = two ? Math.min(p.half - a - 0.35, wide * r.rod.reach) : wide * r.rod.reach;
    return r.side > 0 ? [-p.half + a, -p.half + a + far] : [p.half - a - far, p.half - a];
  }

  cast(i: number, x: number, y: number): boolean {
    const r = this.rigs[i]!;
    if (r.state === 'fight' || r.state === 'land' || r.state === 'show' || r.state === 'fly') return false;
    const [a, b] = this.limits(i);
    const tx = clamp(x, a, b);
    this.letGo(i, false);
    const p = this.o.pool;
    const tipX = -r.side * (p.half - p.tip[0]);
    r.from = [tipX, p.tip[1]];
    r.to = [tx, 0];
    r.fly = 0.42 + Math.abs(tx - tipX) * 0.045;
    r.t = 0;
    r.state = 'fly';
    r.dip = 0;
    const floor = p.bed(tx) + 0.13;
    r.depth = r.bait.way === 'hladina' ? -0.05 : clamp(y, floor, -0.35);
    this.events.push({ k: 'cast', rig: i, x: tx, y: r.depth, time: r.fly });
    return true;
  }

  /** finger down: strike, reel or a little twitch */
  press(i: number): void {
    const r = this.rigs[i]!;
    r.hold = true;
    if (r.state === 'bite') this.strike(r);
    else if (r.state === 'wait' || r.state === 'sink') {
      const f = r.fish;
      if (f && f.state === 'nibble') {
        this.events.push({ k: 'early', rig: i, x: r.hx, y: r.hy });
        this.scare(f, 9);
        r.fish = null;
        r.dip = 0;
      } else if (r.bait.way !== 'privlac') this.twitch(i);
    }
  }

  release(i: number): void {
    this.rigs[i]!.hold = false;
  }

  twitch(i: number): void {
    const r = this.rigs[i]!;
    if (r.state !== 'wait') return;
    r.dip = -0.35;
    this.events.push({ k: 'twitch', rig: i, x: r.hx, y: r.hy });
    for (const f of this.fish) {
      if (f.state !== 'swim' || Math.hypot(f.x - r.hx, f.y - r.hy) > 3.4) continue;
      // movement wakes predators up and frightens the careful ones
      if (f.sp.diet === 'dravec') f.shy = Math.min(f.shy, 0.2);
      else if (this.o.rng.chance(0.25)) f.shy = Math.min(f.shy, 0.6);
    }
  }

  /** a handful of groundbait */
  feed(i: number, x: number): boolean {
    if (this.feeds <= 0) return false;
    this.feeds--;
    const [a, b] = this.limits(i);
    const at = clamp(x, a, b);
    this.food = { x: at, left: 32 };
    this.events.push({ k: 'feed', rig: i, x: at });
    for (let k = 0; k < 3; k++) this.spawn();
    for (const f of this.fish) if (f.state === 'swim') {
      f.wait = this.o.rng.range(0.3, 2.5);
      f.shy = Math.min(f.shy, 1.5);
      f.stay = Math.max(f.stay, 40);
    }
    return true;
  }

  /** reel in without a fish; fish that were looking go away */
  letGo(i: number, idle = true): void {
    const r = this.rigs[i]!;
    for (const f of this.fish) if (f.rig === i && f.state !== 'hooked') this.free(f, this.o.rng.range(1, 3));
    if (r.fish && r.fish.state === 'hooked') this.scare(r.fish, 20);
    r.fish = null;
    r.junk = null;
    r.tension = 0;
    if (idle) r.state = 'idle';
  }

  /** the fish was looked at and goes back to the water */
  done(i: number): void {
    const r = this.rigs[i]!;
    if (r.state !== 'show') return;
    r.got = null;
    r.state = 'idle';
  }

  private free(f: Fish, shy: number): void {
    f.state = 'swim';
    f.rig = -1;
    f.shy = shy;
    this.aim(f);
  }

  private scare(f: Fish, shy: number): void {
    f.state = 'flee';
    f.rig = -1;
    f.t = 0;
    f.shy = shy;
    const away = f.x < (this.rigs[0]?.hx ?? 0) ? -1 : 1;
    f.dir = away;
    f.tx = f.x + away * 4;
    f.ty = f.y - 0.8;
  }

  /** put a fish straight on the hook (tests, the first lesson) */
  hookNow(i: number, f: Fish, x: number, y: number): void {
    const r = this.rigs[i]!;
    r.hx = r.fx = x;
    r.hy = y;
    r.fish = f;
    f.rig = i;
    this.strike(r);
  }

  private strike(r: Rig): void {
    const f = r.fish;
    r.state = 'fight';
    r.t = 0;
    r.fight = 0;
    r.tension = 0.3;
    r.over = r.slack = 0;
    r.dip = 0;
    if (r.junk) {
      r.force = 0.5;
      r.stamina = 0;
      r.mode = 'rest';
      r.modeT = 99;
      this.events.push({ k: 'hook', rig: r.i, fish: null, force: 0.4 });
      return;
    }
    if (!f) return;
    f.state = 'hooked';
    f.x = r.hx;
    f.y = r.hy;
    f.z = HOOK_Z;
    r.force = strength(f.sp, f.cm) * this.rules.pull;
    r.stamina = 1;
    r.mode = 'run';
    r.modeT = 0.5 + Math.min(1.3, r.force * 0.6);
    r.head = [r.side * 0.8, -0.5];
    this.events.push({ k: 'hook', rig: r.i, fish: f, force: r.force });
    // its friends run away
    for (const g of this.fish) if (g !== f && g.rig === r.i) this.scare(g, 8);
  }

  // ---------------------------------------------------------------- time

  step(dt: number): void {
    this.time += dt;
    const { rng, pool } = this.o;
    if (this.food && (this.food.left -= dt) <= 0) this.food = null;
    this.spawnIn -= dt;
    if (this.fish.length < this.crowd && this.spawnIn <= 0) {
      this.spawn();
      this.spawnIn = rng.range(1.4, 5);
    }
    for (const r of this.rigs) this.stepRig(r, dt);
    for (const f of this.fish) this.stepFish(f, dt);
    for (let i = this.fish.length - 1; i >= 0; i--) {
      const f = this.fish[i]!;
      if (f.state === 'leave' && (f.deep ? f.t > 3 : Math.abs(f.x) > pool.half + f.len + 0.6)) this.fish.splice(i, 1);
      else if (!f.seen && Math.abs(f.x) < pool.half - f.len * 0.4) {
        f.seen = true;
        if (f.gold || f.sp.rarity >= 4 || f.sp.id === this.o.favour) this.events.push({ k: 'rare', fish: f });
      }
    }
  }

  private stepRig(r: Rig, dt: number): void {
    const { pool, rng, env } = this.o;
    const L = this.rules;
    r.t += dt;
    if (r.state === 'fly') {
      const k = Math.min(1, r.t / r.fly);
      r.fx = r.hx = r.from[0] + (r.to[0] - r.from[0]) * k;
      r.fy = r.hy = r.from[1] + (r.to[1] - r.from[1]) * k + Math.sin(k * Math.PI) * 0.75;
      if (k >= 1) {
        r.state = 'sink';
        r.t = 0;
        r.fy = 0;
        r.hy = -0.05;
        r.duck = r.bait.id === 'rohlik' && DUCKS.has(env.place) ? rng.range(9, 24) : 0;
        this.events.push({ k: 'plop', rig: r.i, x: r.fx, way: r.bait.way });
        // a splash frightens those right under it
        for (const f of this.fish) if (f.state === 'swim' && Math.hypot(f.x - r.fx, f.y) < 1) this.scare(f, 3);
      }
      return;
    }
    if (r.state === 'sink' || r.state === 'wait') {
      const way = r.bait.way;
      const [a, b] = this.limits(r.i);
      if (way === 'privlac') {
        // pulled through the water: hold = faster and up, let go = it sinks
        const v = r.hold ? 1.75 : 0.5;
        r.hx -= r.side * v * dt;
        r.hy = clamp(r.hy + (r.hold ? 0.42 : -0.85) * dt, pool.bed(r.hx) + 0.14, -0.22);
        r.fx = r.hx;
        r.fy = 0;
        if (r.state === 'sink' && (r.t > 0.5 || r.hy <= r.depth)) r.state = 'wait';
        if (r.side > 0 ? r.hx < a + 0.1 : r.hx > b - 0.1) {
          this.letGo(r.i);
          return;
        }
      } else {
        const drift = pool.flow * (way === 'hladina' ? 0.38 : 0.28) * dt;
        const x = clamp(r.fx + drift, a, b);
        if (drift > 0 && x === r.fx && r.t > 1 && r.slack === 0) {
          r.slack = 1;
          this.events.push({ k: 'end', rig: r.i, x, y: r.hy });
        }
        if (drift > 0 && x !== r.fx) r.slack = 0;
        r.fx = x;
        r.hx = x;
        const floor = pool.bed(x) + 0.13;
        const goal = Math.max(floor, r.depth) - (r.dip < 0 ? r.dip : 0);
        if (r.state === 'sink') {
          r.hy -= 2.6 * dt;
          if (r.hy <= goal) {
            r.hy = goal;
            r.state = 'wait';
            r.t = 0;
            r.find = 0;
            if (goal <= floor + 0.02 && way === 'splavek') {
              this.events.push({ k: 'bottom', rig: r.i, x, y: floor });
              if (!this.o.clean && rng.chance(0.08)) r.find = rng.range(2, 6);
            }
          }
        } else r.hy += (goal - r.hy) * Math.min(1, dt * 5);
        r.dip += (0 - r.dip) * Math.min(1, dt * (r.dip < 0 ? 3 : 6));
      }
      if (r.state === 'wait' && !r.fish) {
        const floor = pool.bed(r.hx) + 0.3;
        if (r.find > 0 && r.hy < floor && (r.find -= dt) <= 0) {
          // something heavy hangs on the hook
          const have = this.o.junk ?? [];
          const left = JUNK.filter((j) => !have.includes(j));
          r.junk = left.length ? rng.pick(left) : rng.pick(JUNK);
          this.bite(r);
          return;
        }
        if (r.duck > 0) {
          r.duck -= dt;
          if (r.duck <= 0) {
            r.duck = -4.2;
            this.events.push({ k: 'duck', rig: r.i, x: r.hx, time: 4.2 });
          }
        } else if (r.duck < 0) {
          r.duck += dt;
          if (r.duck >= 0) {
            r.duck = 0;
            this.events.push({ k: 'eaten', rig: r.i, x: r.hx });
            this.letGo(r.i);
          }
        }
      }
      return;
    }
    if (r.state === 'bite') {
      const f = r.fish;
      r.dip += (0.75 - r.dip) * Math.min(1, dt * 9);
      // it carries the hook away
      if (f) {
        r.hx = clamp(r.hx + f.dir * 0.32 * dt, -pool.half + pool.shore, pool.half - 0.4);
        r.hy = Math.max(pool.bed(r.hx) + 0.1, r.hy - 0.28 * dt);
        r.fx = r.hx;
      }
      if (L.auto && r.t > 0.45) this.strike(r);
      else if (r.t > L.window * (r.junk ? 3 : 1)) {
        this.events.push({ k: 'miss', rig: r.i, x: r.hx, y: r.hy });
        if (f) this.scare(f, 12);
        r.fish = null;
        r.junk = null;
        r.state = 'wait';
        r.t = 0;
        r.dip = 0;
      }
      return;
    }
    if (r.state === 'fight') this.stepFight(r, dt);
    else if (r.state === 'land' && r.t > 0.95) {
      r.state = 'show';
      r.t = 0;
      this.events.push({ k: 'land', rig: r.i, catch: r.got! });
    }
  }

  private bite(r: Rig): void {
    r.state = 'bite';
    r.t = 0;
    this.events.push({ k: 'bite', rig: r.i, x: r.hx, y: r.hy });
  }

  /** the shore point where everything ends */
  private goal(r: Rig): [number, number] {
    const p = this.o.pool;
    return [-r.side * (p.half - p.shore - 0.15), -0.25];
  }

  private stepFight(r: Rig, dt: number): void {
    const { pool, rng } = this.o;
    const L = this.rules;
    r.fight += dt;
    const f = r.fish;
    const [gx, gy] = this.goal(r);
    const dx = r.hx - gx;
    const dy = r.hy - gy;
    const dist = Math.hypot(dx, dy) || 0.001;
    const ox = dx / dist;
    const oy = dy / dist;
    const ratio = r.force / r.rod.power;
    r.modeT -= dt;
    let vx = 0;
    let vy = 0;
    let want: number;
    const tired = r.stamina <= 0;
    if (r.mode === 'air' && f) {
      f.vy -= 8.6 * dt;
      r.hx += f.vx * dt;
      r.hy += f.vy * dt;
      want = r.hold ? 0.62 + ratio * 0.5 : 0.12;
      if (r.hy < -0.15 && f.vy < 0) {
        this.events.push({ k: 'fall', rig: r.i, x: r.hx, len: f.len });
        r.mode = 'rest';
        r.modeT = rng.range(0.8, 1.5);
        r.stamina -= 0.12;
      }
    } else {
      if (r.modeT <= 0 && f) {
        if (r.mode === 'run' || tired) {
          r.mode = 'rest';
          r.modeT = tired ? 4 : rng.range(0.9, 1.9);
        } else {
          r.mode = 'run';
          r.modeT = 0.55 + Math.min(1.7, r.force * 0.62) * rng.range(0.75, 1.25);
          // away from the shore, down into the deep or along the surface
          const up = rng.range(-0.95, 0.35);
          r.head = [r.side * (dist > 6.5 ? rng.range(0.1, 0.7) : rng.range(0.55, 1)), up];
          this.events.push({ k: 'run', rig: r.i, force: r.force });
        }
      }
      const running = r.mode === 'run' && !tired;
      if (running) {
        const v = (1.15 + r.force * 0.62) * (r.hold ? 0.42 : 1);
        vx += r.head[0] * v;
        vy += r.head[1] * v;
        r.stamina -= (dt * (r.hold ? 1.35 : 0.85)) / (1.1 + r.force * 2.9);
      } else if (f) {
        vx += Math.sin(this.time * 3 + f.id) * 0.3;
        vy += Math.cos(this.time * 2.2 + f.id) * 0.2 - 0.06;
        r.stamina += r.hold ? (-dt * 0.5) / (1.1 + r.force * 2.9) : (dt * 0.12) / (1.1 + r.force);
        r.stamina = Math.min(1, r.stamina);
      } else vy -= 0.5;
      if (r.hold) {
        const v = (running ? 0.5 : 1.75) * clamp(1 / ratio, 0.55, 1.45) * (tired ? 1.25 : 1);
        vx -= ox * v;
        vy -= oy * v;
      }
      want = running ? (r.hold ? 0.5 + ratio * 0.62 : 0.24 + ratio * 0.12) : r.hold ? 0.26 + ratio * 0.26 : f && !tired ? 0.07 : 0.16;
      if (f) {
        const e = Math.min(1, dt * 6);
        f.vx += (vx - f.vx) * e;
        f.vy += (vy - f.vy) * e;
        vx = f.vx;
        vy = f.vy;
        // some of them jump
        if (running && leaps(f.sp) && r.hy > -1.15 && r.head[1] > -0.4 && rng.chance(dt * 1.1)) {
          r.mode = 'air';
          f.vy = 3.4 + Math.min(1.4, f.len * 0.4);
          f.vx = r.head[0] * 1.5;
          this.events.push({ k: 'jump', rig: r.i, x: r.hx, len: f.len });
        }
      }
      r.hx += vx * dt;
      r.hy += vy * dt;
      r.hx = r.side > 0 ? clamp(r.hx, gx - 0.4, pool.half + 0.6) : clamp(r.hx, -pool.half - 0.6, gx + 0.4);
      r.hy = clamp(r.hy, pool.bed(r.hx) + 0.12, r.mode === 'air' ? 9 : -0.08);
    }
    r.tension += (want - r.tension) * Math.min(1, dt * (want > r.tension ? 3.2 : 5.5));
    if (f) {
      f.x = r.hx;
      f.y = r.hy;
      f.z += (HOOK_Z - f.z) * Math.min(1, dt * 4);
      if (Math.abs(vx) > 0.25) f.dir = vx > 0 ? 1 : -1;
    }
    if (r.tension >= 1) {
      if (!L.snap) r.tension = 0.99;
      else if ((r.over += dt) > L.grace) {
        this.events.push({ k: 'snap', rig: r.i, fish: f });
        this.lose(r);
        return;
      }
    } else r.over = Math.max(0, r.over - dt * 1.5);
    // a line that hangs loose lets the hook fall out; the runs in between do not help
    if (r.hold) r.slack = 0;
    else if (f && r.tension < 0.13 && (r.slack += dt) > L.slip) {
      this.events.push({ k: 'slip', rig: r.i, fish: f });
      this.lose(r);
      return;
    }
    // out of the water
    if (Math.abs(r.hx - gx) < 0.55 && r.hy > -1.5 && r.mode !== 'air' && (tired || r.stamina < 0.35 || r.force < 0.7) && r.hold) {
      r.state = 'land';
      r.t = 0;
      r.got = f ? { sp: f.sp, cm: f.cm, trophy: isTrophy(f.sp, f.cm), gold: f.gold } : { sp: SPECIES[0]!, cm: 0, trophy: false, gold: false, junk: r.junk! };
      this.events.push({ k: 'lift', rig: r.i, catch: r.got, fish: f });
      if (f) this.fish.splice(this.fish.indexOf(f), 1);
      r.fish = null;
      r.junk = null;
      r.tension = 0;
    }
  }

  private lose(r: Rig): void {
    if (r.fish) this.scare(r.fish, 25);
    r.fish = null;
    r.junk = null;
    r.tension = 0;
    r.state = 'idle';
    r.hold = false;
  }

  private stepFish(f: Fish, dt: number): void {
    if (f.state === 'hooked') return;
    const { pool, rng } = this.o;
    f.t += dt;
    f.shy -= dt;
    f.stay -= dt;
    let speed = f.cruise;
    let ease = 1.5;
    if (f.state === 'swim') {
      f.wait -= dt;
      if (f.wait <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 0.3) {
        if (f.stay < 0 && !this.food) {
          f.state = 'leave';
          f.t = 0;
          const open = ([1, -1] as const).filter((d) => pool.bed(d * pool.half) < -2);
          f.deep = open.length === 0;
          f.tx = f.deep ? f.x + (rng.chance(0.5) ? 1.5 : -1.5) : rng.pick(open) * (pool.half + f.len + 1.5);
          f.ty = f.y;
          if (f.deep) f.tz = -6.5;
        } else this.aim(f);
      }
      if (f.shy <= 0) {
        f.shy = rng.range(0.35, 0.8);
        this.notice(f);
      }
    } else if (f.state === 'come' || f.state === 'look' || f.state === 'nibble') {
      const r = this.rigs[f.rig]!;
      if ((r.state !== 'wait' && r.state !== 'sink') || (r.fish && r.fish !== f)) {
        this.free(f, rng.range(1.5, 5));
        return;
      }
      const chase = r.bait.way === 'privlac';
      // the mouth goes to the hook
      if (Math.abs(r.hx - f.x) > f.len * 0.3) f.dir = r.hx > f.x ? 1 : -1;
      const gap = f.state === 'come' ? 0.3 : f.state === 'look' ? 0.24 + Math.sin(f.t * 2.4) * 0.07 : f.n % 2 ? 0.03 : 0.2;
      f.tx = r.hx - f.dir * (f.len * 0.5 + gap);
      f.ty = r.hy - 0.02;
      f.tz = HOOK_Z;
      const d = Math.hypot(f.tx - f.x, f.ty - f.y);
      if (f.state === 'come') {
        speed = chase ? 2.1 + f.len * 0.25 : 0.75 + f.cruise;
        ease = chase ? 4 : 2.2;
        if (d < 0.22) {
          if (chase) {
            // it takes a moving bait at once
            r.fish = f;
            f.state = 'bite';
            this.bite(r);
            if (r.hold) this.strike(r);
            return;
          }
          f.state = 'look';
          f.t = 0;
          f.wait = rng.range(0.5, 1.9) * (r.bait.id === 'muska' ? 0.3 : f.sp.diet === 'dravec' ? 0.6 : 1);
        } else if (f.t > (chase ? 4 : 9)) this.free(f, rng.range(3, 7));
      } else if (f.state === 'look') {
        speed = 0.7;
        ease = 3;
        if (f.t > f.wait) {
          const p = clamp(0.3 + this.pull(f, r) * 0.42, 0.1, 0.95);
          if (!r.fish && r.state === 'wait' && rng.chance(p)) {
            f.state = 'nibble';
            f.t = 0;
            // a fly is gone in one gulp, a worm gets tasted first
            f.n = r.bait.id === 'muska' ? 0 : rng.int(0, f.sp.diet === 'dravec' ? 1 : 3) * 2;
            f.wait = rng.range(0.25, 0.6);
            r.fish = f;
          } else this.free(f, rng.range(5, 11));
        }
      } else {
        speed = 1.2;
        ease = 8;
        f.wait -= dt;
        if (f.wait <= 0) {
          if (f.n <= 0) {
            f.state = 'bite';
            this.bite(r);
          } else {
            f.n--;
            f.wait = f.n % 2 ? 0.16 : rng.range(0.35, 0.85);
            if (f.n % 2) {
              r.dip = 0.22;
              this.events.push({ k: 'nibble', rig: r.i, x: r.hx, y: r.hy });
            }
          }
        }
      }
    } else if (f.state === 'bite') {
      const r = this.rigs[f.rig];
      if (!r || r.fish !== f) return this.free(f, 6);
      f.x = r.hx - f.dir * f.len * 0.5;
      f.y = r.hy;
      f.vx = f.dir * 0.32;
      return;
    } else if (f.state === 'flee') {
      speed = 3.2;
      ease = 5;
      if (f.t > 1.3) {
        f.state = 'swim';
        this.aim(f);
      }
    } else speed = f.cruise * 1.3;
    const dx = f.tx - f.x;
    const dy = f.ty - f.y;
    const d = Math.hypot(dx, dy) || 1;
    const slow = Math.min(1, d / 0.7);
    const e = Math.min(1, dt * ease);
    f.vx += ((dx / d) * speed * slow - f.vx) * e;
    f.vy += ((dy / d) * speed * slow * 0.75 - f.vy) * e;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.z += clamp(f.tz - f.z, -1, 1) * Math.min(1, dt * (f.state === 'swim' || f.state === 'leave' ? 0.5 : 1.6));
    if (f.state !== 'come' && f.state !== 'look' && f.state !== 'nibble' && Math.abs(f.vx) > 0.09) f.dir = f.vx > 0 ? 1 : -1;
    const floor = pool.bed(clamp(f.x, -pool.half, pool.half)) + f.len * (f.sp.zone === 'dno' ? 0.13 : 0.2);
    const roof = -0.12 - f.len * 0.13;
    if (f.y < floor) f.y = Math.min(floor, roof);
    if (f.y > roof) f.y = roof;
    if (f.state === 'swim' && f.sp.zone === 'hladina' && f.y > -0.7 && rng.chance(dt * 0.035)) this.events.push({ k: 'rise', x: f.x + f.dir * f.len * 0.5, len: f.len });
  }

  /** how much this bait at this place attracts this fish */
  pull(f: Fish, r: Rig): number {
    const { pool, env } = this.o;
    if (f.gold) return 1.6;
    const drifting = r.bait.id === 'muska' && pool.flow > 0 ? 1.35 : 1;
    const share = clamp(r.hy / Math.min(-0.5, pool.bed(r.hx)), 0, 1);
    const wet = env.weather === 'dest' ? 1.2 : env.weather === 'mlha' ? 1.1 : 1;
    return taste(f.sp, r.bait.id) * depthFit(f.sp, share, r.bait.way === 'hladina') * hourFit(f.sp, env.clock) * wet * drifting;
  }

  private notice(f: Fish): void {
    const { rng } = this.o;
    let best: Rig | null = null;
    let top = 0;
    for (const r of this.rigs) {
      if ((r.state !== 'wait' && r.state !== 'sink') || r.fish) continue;
      if (this.fish.filter((g) => g.rig === r.i).length >= 3) continue;
      const p = this.pull(f, r);
      const food = this.food && Math.abs(this.food.x - r.hx) < 2 ? 1.6 : 1;
      const reach = (2 + Math.min(1.7, p) * 2) * food;
      const d = Math.hypot((f.x - r.hx) * 0.85, f.y - r.hy);
      if (d > reach) continue;
      const k = p * food * (1 - (d / reach) * 0.6);
      if (k > top) {
        top = k;
        best = r;
      }
    }
    if (best && rng.chance(clamp(top * this.luck * (best.bait.way === 'privlac' ? 0.7 : 0.36), 0, 0.88))) {
      f.state = 'come';
      f.rig = best.i;
      f.t = 0;
    }
  }
}
