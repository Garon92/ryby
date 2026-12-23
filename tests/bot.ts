/** A patient fisherman made of code: casts, waits, strikes and reels with human reactions. */
import { Rng } from '../src/core/rng';
import { SPECIES, type LocationId } from '../src/data/species';
import { baitOf, rodOf, type BaitId, type RodId } from '../src/data/tackle';
import { Fishing, type Catch, type Ev, type Pool } from '../src/game/fishing';
import type { Level } from '../src/game/rules';
import type { Season, Weather } from '../src/scene/mood';

export function pool(place: LocationId, wide = true): Pool {
  const shore = place === 'potok' || place === 'reka' ? (wide ? 2.9 : 2) : wide ? 3.8 : 2.6;
  const depth = wide ? 6.2 : 8.2;
  return { half: wide ? 8.3 : 3.8, depth, flow: place === 'reka' ? 0.5 : place === 'potok' ? 0.85 : 0, bed: () => -depth, shore, tip: [shore + 1.4, 2.4] };
}

export interface BotOptions {
  place?: LocationId;
  level?: Level;
  rod?: RodId;
  bait?: BaitId;
  seed?: number;
  seconds?: number;
  clock?: number;
  season?: Season;
  weather?: Weather;
  wide?: boolean;
  /** seconds to react */
  react?: number;
  /** where the tension makes it let go */
  careful?: number;
  feed?: boolean;
  /** depth as a share */
  depth?: number;
  known?: ReadonlySet<string>;
}

export interface Report {
  got: Catch[];
  events: Ev[];
  bites: number;
  /** seconds from the plop to the bite */
  waits: number[];
  fights: number[];
  lost: { snap: number; slip: number; miss: number; early: number };
  game: Fishing;
}

export function play(o: BotOptions = {}): Report {
  const place = o.place ?? 'rybnik';
  const p = pool(place, o.wide ?? true);
  const rng = new Rng(o.seed ?? 1);
  const g = new Fishing({
    pool: p, env: { place, clock: o.clock ?? 0.45, weather: o.weather ?? 'jasno', season: o.season ?? 'leto' }, rng, level: o.level ?? 'normalni',
    rigs: [{ side: 1, rod: rodOf(o.rod ?? 'liskovy'), bait: baitOf(o.bait ?? 'zizala') }], known: o.known ?? new Set(),
  });
  const out: Report = { got: [], events: [], bites: 0, waits: [], fights: [], lost: { snap: 0, slip: 0, miss: 0, early: 0 }, game: g };
  const r = g.rigs[0]!;
  const dt = 1 / 60;
  let idle = 0;
  let since = 0;
  let react = -1;
  const limit = o.careful ?? 0.8;
  let hold = false;
  let delay = 0;
  for (let t = 0; t < (o.seconds ?? 300); t += dt) {
    if (r.state === 'idle') {
      idle += dt;
      if (idle > 0.8) {
        idle = 0;
        const [a, b] = g.limits(0);
        if (o.feed && g.feeds > 0 && !g.food && rng.chance(0.4)) g.feed(0, (a + b) / 2);
        g.cast(0, rng.range(a, b), -p.depth * (o.depth ?? rng.range(0.15, 1)));
        since = t;
      }
    }
    if (r.state === 'show' && r.t > 0.5) g.done(0);
    if (r.state === 'bite' && react < 0) react = (o.react ?? 0.55) * rng.range(0.6, 1.5);
    if (react >= 0 && (react -= dt) <= 0) {
      react = -1;
      if (r.state === 'bite') {
        g.press(0);
        hold = true;
      }
    }
    if (r.state === 'fight') {
      delay -= dt;
      if (delay <= 0) {
        const want: boolean = r.tension < limit * (hold ? 1 : 0.62);
        if (want !== hold) {
          hold = want;
          if (hold) g.press(0);
          else g.release(0);
          delay = 0.18;
        }
      }
    } else if (r.bait.way === 'privlac' && r.state === 'wait') {
      // up and down through the water
      const w = Math.sin(t * 2.1) > 0.1;
      if (w !== hold) {
        hold = w;
        if (w) g.press(0);
        else g.release(0);
      }
    } else if (hold && r.state !== 'bite') {
      hold = false;
      g.release(0);
    }
    g.step(dt);
    for (const e of g.events) {
      if (e.k === 'bite') {
        out.bites++;
        out.waits.push(t - since);
      } else if (e.k === 'land') out.got.push(e.catch);
      else if (e.k === 'lift') out.fights.push(r.fight);
      else if (e.k === 'snap' || e.k === 'slip' || e.k === 'miss' || e.k === 'early') out.lost[e.k]++;
      if (e.k === 'end') g.letGo(0);
      if (e.k === 'plop') since = t;
      if (e.k === 'land' || e.k === 'miss' || e.k === 'snap') since = t;
    }
    out.events.push(...g.events);
    g.events.length = 0;
  }
  return out;
}

/** One fish of a given size on the hook, nothing else in the water. */
export function fightOnce(o: { rod: RodId; id: string; cm: number; seed: number; level?: Level; careful?: number; lag?: number }): { end: 'land' | 'snap' | 'slip'; time: number } {
  const p = pool('reka');
  const g = new Fishing({ pool: { ...p, flow: 0 }, env: { place: 'reka', clock: 0.45, weather: 'jasno', season: 'leto' }, rng: new Rng(o.seed), level: o.level ?? 'normalni', rigs: [{ side: 1, rod: rodOf(o.rod), bait: baitOf('zizala') }], known: new Set(), crowd: 0, clean: true });
  const r = g.rigs[0]!;
  const f = g.spawn(true, SPECIES.find((s) => s.id === o.id)!, { cm: o.cm });
  g.hookNow(0, f, 3, -3);
  const limit = o.careful ?? 0.8;
  let hold = false;
  let delay = 0.3;
  const dt = 1 / 60;
  for (let t = 0; t < 240; t += dt) {
    delay -= dt;
    if (delay <= 0) {
      const want: boolean = r.tension < limit * (hold ? 1 : 0.62);
      if (want !== hold) {
        hold = want;
        if (hold) g.press(0);
        else g.release(0);
        delay = o.lag ?? 0.18;
      }
    }
    g.step(dt);
    for (const e of g.events) if (e.k === 'lift' || e.k === 'snap' || e.k === 'slip') return { end: e.k === 'lift' ? 'land' : e.k, time: t };
    g.events.length = 0;
  }
  return { end: 'slip', time: 240 };
}
