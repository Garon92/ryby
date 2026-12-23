/** Races: three minutes, centimetres are points. The rivals' catches are drawn before the start. */
import type { Rng } from '../core/rng';
import type { LocationId, Species } from '../data/species';
import type { HatId, WhoId } from '../data/tackle';
import { WATERS } from '../data/waters';
import { livingAt, rollSize, rollSpecies } from './rules';

export const RACE_TIME = 180;
export const RACE_LEVELS = ['Okresní závody', 'Krajské závody', 'Mistrovství'] as const;
/** scales for the first three places */
export const PRIZES: readonly (readonly number[])[] = [
  [20, 12, 6],
  [35, 22, 12],
  [60, 38, 20],
];
/** what the best rival catches in the three minutes, centimetres; the last one gets about a third */
const TARGET = [95, 175, 265] as const;

export interface Rival {
  id: string;
  name: string;
  who: WhoId;
  hat: HatId;
  /** said before the start and after a big one */
  boast: string;
  shout: string;
}

export const RIVALS: Rival[] = [
  { id: 'mnik', name: 'Kapitán Mník', who: 'deda', hat: 'kapitan', boast: 'Já chytal ryby, když tys byl ještě pulec!', shout: 'Kotvy vytáhnout, jede velká!' },
  { id: 'perlina', name: 'Paní Perlínová', who: 'babicka', hat: 'slamak', boast: 'Tichá voda, zlatíčko. Tichá voda.', shout: 'Pojď k tetě, ty můj malý!' },
  { id: 'sumec', name: 'Strejda Sumec', who: 'deda', hat: 'klobouk', boast: 'Loni jsem měl takovouhle! Ne, takovouhle!', shout: 'Tahle je skoro jako ta loňská!' },
  { id: 'stika', name: 'Bára Štiková', who: 'holka', hat: 'kulich', boast: 'Na startu jsem první. V cíli taky.', shout: 'Mám ji! A další!' },
];

export interface RaceId {
  place: LocationId;
  level: number;
}
export const keyOf = (r: RaceId): string => `${r.place}:${r.level}`;

export interface RivalPlan {
  rival: Rival;
  catches: { at: number; cm: number; sp: Species }[];
}

/** Who catches what and when. Their order changes from race to race. */
export function plan(rng: Rng, race: RaceId): RivalPlan[] {
  const env = { place: race.place, clock: 0.45, weather: 'jasno', season: 'leto' } as const;
  const none = new Set(livingAt(race.place).map((s) => s.id));
  const order = rng.shuffle([...RIVALS]);
  return order.map((rival, i) => {
    const target = TARGET[race.level]! * (1 - i * 0.2) * rng.range(0.9, 1.08);
    const catches: RivalPlan['catches'] = [];
    let sum = 0;
    let guard = 0;
    while (sum < target * 0.9 && guard++ < 60) {
      const sp = rollSpecies(rng, env, none, undefined, 'zizala');
      const cm = rollSize(rng, sp);
      if (sum + cm > target * 1.12) continue;
      sum += cm;
      catches.push({ at: 0, cm, sp });
    }
    // spread over the time, nobody has a fish in the first seconds
    const gap = (RACE_TIME - 22) / Math.max(1, catches.length);
    catches.forEach((c, k) => (c.at = 14 + gap * (k + rng.range(0.1, 0.9))));
    return { rival, catches };
  });
}

export const totalAt = (p: RivalPlan, t: number): number => Math.round(p.catches.reduce((s, c) => s + (c.at <= t ? c.cm : 0), 0) * 10) / 10;

export interface Row {
  id: string;
  name: string;
  cm: number;
  me: boolean;
}

/** Scoreboard, best first; a tie goes to the player. */
export function board(plans: RivalPlan[], t: number, me: { name: string; cm: number }): Row[] {
  const rows: Row[] = [{ id: 'me', name: me.name, cm: me.cm, me: true }, ...plans.map((p) => ({ id: p.rival.id, name: p.rival.name, cm: totalAt(p, t), me: false }))];
  return rows.sort((a, b) => b.cm - a.cm || Number(b.me) - Number(a.me));
}

/** Is the race open? First the district, then the region, then the championship. */
export function raceOpen(r: RaceId, cups: Record<string, number>, species: number): boolean {
  const w = WATERS.find((x) => x.id === r.place)!;
  if (species < w.needs) return false;
  if (r.level === 0) return true;
  const before = cups[keyOf({ place: r.place, level: r.level - 1 })];
  return before !== undefined && before <= 3;
}
