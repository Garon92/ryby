/** Who lives where, what they eat and how strong they are. Pure numbers, no state. */
import type { Rng } from '../core/rng';
import { SPECIES, type Diet, type LocationId, type Species } from '../data/species';
import type { BaitId } from '../data/tackle';
import type { Season, Weather } from '../scene/mood';

export type Level = 'lehka' | 'normalni' | 'tezka';

export interface Env {
  place: LocationId;
  /** 0 = midnight, 0.5 = noon */
  clock: number;
  weather: Weather;
  season: Season;
}

export const isNight = (clock: number): boolean => clock < 0.23 || clock > 0.8;
export const isDusk = (clock: number): boolean => (clock > 0.2 && clock < 0.3) || (clock > 0.74 && clock < 0.84);

/** Length in units of the scene. Small fish are drawn larger than life, or nobody would see them. */
export const lengthOf = (cm: number): number => 0.155 * cm ** 0.63;

const TASTE: Record<Diet, Record<BaitId, number>> = {
  rostliny: { zizala: 0.45, kukurice: 2.2, rohlik: 1.7, trpytka: 0, muska: 0.2 },
  plankton: { zizala: 0.7, kukurice: 0.9, rohlik: 0.8, trpytka: 0.05, muska: 0.55 },
  drobotina: { zizala: 2, kukurice: 0.45, rohlik: 0.3, trpytka: 0.15, muska: 1 },
  vsezravec: { zizala: 1.5, kukurice: 1.8, rohlik: 1.3, trpytka: 0.12, muska: 0.55 },
  dravec: { zizala: 1, kukurice: 0.05, rohlik: 0.05, trpytka: 2.4, muska: 0.7 },
  rasy: { zizala: 0.9, kukurice: 0.8, rohlik: 0.6, trpytka: 0, muska: 0.4 },
  bahno: { zizala: 1.1, kukurice: 0.2, rohlik: 0, trpytka: 0, muska: 0 },
};

const OWN: Record<string, Partial<Record<BaitId, number>>> = {
  jelec_tloust: { rohlik: 2.2, muska: 1.4, trpytka: 0.6 },
  jelec_proudnik: { muska: 2, kukurice: 1.3 },
  ouklej_obecna: { muska: 1.6, rohlik: 1.2 },
  slunka_obecna_stribrita: { muska: 1.4, rohlik: 1 },
  ostrucha_krivocara: { muska: 1.7, trpytka: 0.8 },
  perlin_ostrobrichy: { rohlik: 1.9, muska: 1.2 },
  bolen_dravy: { trpytka: 2.6, muska: 1.3, zizala: 0.4 },
  sumec_velky: { zizala: 1.7, trpytka: 1.6 },
  stika_obecna: { trpytka: 2.7, zizala: 0.35 },
  mnik_jednovousy: { zizala: 2, trpytka: 0.8 },
  jeseter_maly: { zizala: 2 },
  sih_marena_severni: { muska: 1.6, zizala: 1.1 },
  sih_peled: { muska: 1.6, zizala: 1.1 },
  tolstolobik_bily: { rohlik: 1.4, kukurice: 1 },
  tolstolobec_pestry: { rohlik: 1.3, kukurice: 1.1 },
  karas_stribrity: { rohlik: 1.6 },
};

/** how much the species likes the bait, 0 … about 2.7 */
export function taste(sp: Species, bait: BaitId): number {
  const own = OWN[sp.id]?.[bait];
  if (own !== undefined) return own;
  if (sp.family === 'lososovití' && bait === 'muska') return 2.4;
  if (sp.family === 'lososovití' && bait === 'trpytka') return 1.9;
  return TASTE[sp.diet][bait];
}

/** the bait a species likes best */
export function favourite(sp: Species): BaitId {
  const all: BaitId[] = ['zizala', 'kukurice', 'rohlik', 'trpytka', 'muska'];
  return all.reduce((a, b) => (taste(sp, b) > taste(sp, a) + 0.01 ? b : a));
}

/** where the species swims, as shares of the depth (0 = surface, 1 = bottom) */
export function band(sp: Species): [number, number] {
  return sp.zone === 'hladina' ? [0.05, 0.3] : sp.zone === 'stred' ? [0.28, 0.72] : [0.74, 0.98];
}

/** Does the hook hang where the fish looks for food? 1 = right in front of it. They rise for what floats on top. */
export function depthFit(sp: Species, share: number, top = false): number {
  const [a, b] = band(sp);
  const off = share < a ? a - share : share > b ? share - b : 0;
  // fish come up more willingly than they go down
  return Math.max(0.06, 1 - off * (share < a ? (top ? 0.8 : 1.5) : 2.1));
}

export function hourFit(sp: Species, clock: number): number {
  const night = isNight(clock);
  if (sp.night) return night ? 1.5 : isDusk(clock) ? 1.1 : 0.45;
  return night ? 0.6 : isDusk(clock) ? 1.15 : 1;
}

const RARE = [0, 10, 6.4, 3.4, 1.7, 0.8] as const;

export function weightOf(sp: Species, env: Env, known: ReadonlySet<string>, favour?: string): number {
  if (!sp.locations.includes(env.place)) return 0;
  let w: number = RARE[sp.rarity];
  w *= sp.night ? (isNight(env.clock) ? 3 : isDusk(env.clock) ? 1.5 : 0.35) : isNight(env.clock) ? 0.55 : 1;
  if (sp.id === 'mnik_jednovousy' && env.season === 'zima') w *= 3;
  if (sp.id === 'losos_obecny' && env.season === 'podzim') w *= 2.2;
  if (sp.id === 'kapr_obecny' && env.season === 'zima') w *= 1.5;
  // what is still missing in the diary shows up a little more often
  if (!known.has(sp.id)) w *= 1.45;
  if (sp.id === favour) w *= 3;
  return w;
}

export const livingAt = (place: LocationId): Species[] => SPECIES.filter((s) => s.locations.includes(place));

export function rollSpecies(rng: Rng, env: Env, known: ReadonlySet<string>, favour?: string, bait?: BaitId, food = false): Species {
  const list = livingAt(env.place);
  // whoever likes what hangs on the hook comes more often; groundbait makes it stronger
  const w = list.map((s) => weightOf(s, env, known, favour) * (bait ? (food ? 0.25 + taste(s, bait) : 0.7 + taste(s, bait) * 0.4) : 1));
  let r = rng.next() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= w[i]!) <= 0) return list[i]!;
  return list[list.length - 1]!;
}

export function rollSize(rng: Rng, sp: Species, luck = 0): number {
  if (rng.chance(0.05 + luck)) return Math.round(rng.range(sp.sizeMax, sp.sizeMax + (sp.sizeRecord - sp.sizeMax) * 0.9) * 10) / 10;
  const t = (rng.next() + rng.next()) / 2;
  return Math.round((sp.sizeMin + (sp.sizeMax - sp.sizeMin) * t) * 10) / 10;
}

export const isTrophy = (sp: Species, cm: number): boolean => cm > sp.sizeMax;

/** strength in a fight; a carp of 50 cm is about 1.2 */
export function strength(sp: Species, cm: number): number {
  return Math.max(0.28, Math.min(3, (0.22 + (cm / 60) ** 0.85 * 0.88) * (sp.fight ?? 1)));
}

const LEAPS = new Set(['pstruh_obecny_potocni', 'pstruh_duhovy_americky', 'siven_americky', 'losos_obecny', 'hlavatka_obecna_podunajska', 'lipan_podhorni', 'stika_obecna', 'okounek_pstruhovy', 'bolen_dravy', 'tolstolobik_bily']);
export const leaps = (sp: Species): boolean => LEAPS.has(sp.id);

/** scales for a catch */
export function reward(sp: Species, o: { first: boolean; trophy: boolean; favour?: boolean; gold?: boolean }): number {
  if (o.gold) return 0;
  let n = [0, 1, 2, 4, 7, 12][sp.rarity]!;
  if (o.trophy) n = n * 2 + 1;
  if (o.first) n += 5 + sp.rarity * 2;
  if (o.favour) n += 6;
  return n;
}

export const LEVELS: Record<Level, { window: number; auto: boolean; snap: boolean; grace: number; slip: number; pull: number }> = {
  lehka: { window: 6, auto: true, snap: false, grace: 9, slip: Infinity, pull: 0.72 },
  normalni: { window: 1.7, auto: false, snap: true, grace: 0.75, slip: 6, pull: 1 },
  tezka: { window: 1.0, auto: false, snap: true, grace: 0.42, slip: 3.2, pull: 1.2 },
};
