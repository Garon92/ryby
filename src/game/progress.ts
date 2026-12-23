/** What the diary, the box with scales and grandfather's notes do after a catch. No page, no storage. */
import { Rng } from '../core/rng';
import { CHEST } from '../data/finds';
import { MISSIONS, missionOf, type Deed, type Mission } from '../data/missions';
import { SPECIES, type LocationId, type Species } from '../data/species';
import { WATERS, type Water } from '../data/waters';
import type { BaitId } from '../data/tackle';
import type { Season, Weather } from '../scene/mood';
import { reward } from './rules';

export interface Entry {
  n: number;
  best: number;
  /** when, where and on what it was caught for the first time */
  day: string;
  place: LocationId | '';
  bait: BaitId | '';
}
export type Diary = Record<string, Entry>;

/** Species written in the diary. */
export const count = (d: Diary): number => SPECIES.reduce((n, s) => n + (d[s.id] ? 1 : 0), 0);
export const known = (d: Diary): Set<string> => new Set(Object.keys(d));
export const TOTAL = SPECIES.length;

export interface Rank {
  from: number;
  name: string;
}
export const RANKS: Rank[] = [
  { from: 0, name: 'Nováček' },
  { from: 3, name: 'Pozorovatel splávků' },
  { from: 8, name: 'Rybářský učeň' },
  { from: 15, name: 'Rybář' },
  { from: 24, name: 'Zkušený rybář' },
  { from: 34, name: 'Znalec vod' },
  { from: 45, name: 'Rybářský mistr' },
  { from: 59, name: 'Rybářská legenda' },
];
export const rankOf = (n: number): Rank => RANKS.filter((r) => r.from <= n).pop()!;
export const nextRank = (n: number): Rank | null => RANKS.find((r) => r.from > n) ?? null;

export const openWaters = (n: number): Water[] => WATERS.filter((w) => w.needs <= n);
export const waterAt = (w: Water, d: Diary): [have: number, all: number] => {
  const here = SPECIES.filter((s) => s.locations.includes(w.id));
  return [here.filter((s) => d[s.id]).length, here.length];
};

// ---------------------------------------------------------------- today

export const dayKey = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today's fish: something that can be caught at an open water, rather one that is still missing. */
export function fishOfDay(day: string, diary: Diary): Species {
  const rng = Rng.fromString(`ryba ${day}`);
  const open = new Set(openWaters(count(diary)).map((w) => w.id));
  const all = SPECIES.filter((s) => s.rarity <= 4 && s.locations.some((l) => open.has(l)));
  const missing = all.filter((s) => !diary[s.id]);
  return rng.pick(missing.length && rng.chance(0.75) ? missing : all);
}

/** Every water has its own weather; it holds for three hours of the real day. */
export function weatherAt(place: LocationId, season: Season, now = new Date()): Weather {
  const rng = Rng.fromString(`pocasi ${place} ${dayKey(now)} ${Math.floor(now.getHours() / 3)}`);
  const r = rng.next();
  if (season === 'zima') return r < 0.4 ? 'snih' : r < 0.6 ? 'mraky' : r < 0.7 ? 'mlha' : 'jasno';
  if (season === 'podzim') return r < 0.28 ? 'dest' : r < 0.46 ? 'mlha' : r < 0.66 ? 'mraky' : 'jasno';
  if (season === 'jaro') return r < 0.22 ? 'dest' : r < 0.42 ? 'mraky' : r < 0.5 ? 'mlha' : 'jasno';
  return r < 0.14 ? 'dest' : r < 0.3 ? 'mraky' : r < 0.36 ? 'mlha' : 'jasno';
}

/** The days when a lit tree stands by the water. */
export const isChristmas = (d = new Date()): boolean => (d.getMonth() === 11 && d.getDate() >= 6) || (d.getMonth() === 0 && d.getDate() <= 6);
/** When releasing a carp is rewarded with a hat. */
export const isCarpTime = (d = new Date()): boolean => d.getMonth() === 11 && d.getDate() >= 18 && d.getDate() <= 31;

// ---------------------------------------------------------------- catches

export interface Written {
  first: boolean;
  record: boolean;
  before: number;
  scales: number;
  /** newly reached */
  rank: Rank | null;
  water: Water | null;
}

/** Writes a fish into the diary and says what is new about it. */
export function write(diary: Diary, sp: Species, cm: number, o: { day: string; place: LocationId; bait: BaitId; trophy: boolean; favour: boolean }): Written {
  const old = diary[sp.id];
  const n = count(diary);
  const first = !old;
  const record = !!old && cm > old.best;
  diary[sp.id] = old ? { ...old, n: old.n + 1, best: Math.max(old.best, cm) } : { n: 1, best: cm, day: o.day, place: o.place, bait: o.bait };
  const now = count(diary);
  return {
    first,
    record,
    before: old?.best ?? 0,
    scales: reward(sp, { first, trophy: o.trophy, favour: o.favour }) + (record && !o.trophy ? 1 : 0),
    rank: rankOf(now) !== rankOf(n) ? rankOf(now) : null,
    water: WATERS.find((w) => w.needs > n && w.needs <= now) ?? null,
  };
}

// ---------------------------------------------------------------- missions

export interface MissionState {
  done: string[];
  /** counted so far: a number, or the different ones seen */
  count: Record<string, number | string[]>;
}

/** The notes that hang on the board now. */
export function active(s: MissionState, species: number, n = 3): Mission[] {
  return MISSIONS.filter((m) => !s.done.includes(m.id) && (m.from ?? 0) <= species).slice(0, n);
}

export const progressOf = (s: MissionState, m: Mission): number => {
  const c = s.count[m.id];
  return Array.isArray(c) ? c.length : (c ?? 0);
};

/** Something happened: returns the notes that have just been fulfilled. */
export function report(s: MissionState, species: number, d: Deed): Mission[] {
  const out: Mission[] = [];
  for (const m of active(s, species)) {
    const r = m.test(d);
    if (!r) continue;
    if (typeof r === 'string') {
      const seen = (Array.isArray(s.count[m.id]) ? s.count[m.id] : []) as string[];
      if (seen.includes(r)) continue;
      s.count[m.id] = [...seen, r];
    } else s.count[m.id] = progressOf(s, m) + 1;
    if (progressOf(s, m) >= (m.need ?? 1)) {
      s.done.push(m.id);
      delete s.count[m.id];
      out.push(missionOf(m.id));
    }
  }
  return out;
}

/** The key and the chest are both at home. */
export const chestOpens = (finds: readonly string[]): boolean => CHEST.needs.every((id) => finds.includes(id));

// ---------------------------------------------------------------- golden fish

export type Wish = 'supiny' | 'nova' | 'stesti';
export const WISHES: { id: Wish; label: string; text: string }[] = [
  { id: 'nova', label: 'Rybu, kterou ještě nemám', text: 'Hned připluje.' },
  { id: 'supiny', label: 'Plnou kapsu šupin', text: '+60 šupin' },
  { id: 'stesti', label: 'Ať dneska berou!', text: 'Do konce výpravy se jen pohrnou.' },
];

/** The golden one comes now and then to those who already know the water. */
export const goldenChance = (species: number, caughtBefore: number): number => (species < 6 ? 0 : caughtBefore === 0 ? 0.045 : 0.012);

/** A species that lives here and is not in the diary yet; rarer ones are not left out. */
export function missingAt(place: LocationId, diary: Diary, rng: Rng): Species | null {
  const list = SPECIES.filter((s) => s.locations.includes(place) && !diary[s.id]);
  return list.length ? rng.pick(list) : null;
}
