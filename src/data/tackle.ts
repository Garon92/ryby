/** Everything that can be carried to the water. Prices are in scales (šupiny). */
import type { RodLook } from '../scene/puppet';

export type BaitId = 'zizala' | 'kukurice' | 'rohlik' | 'trpytka' | 'muska';
export type RodId = 'liskovy' | 'bambus' | 'teleskop' | 'zavodni' | 'sumcar';
export type FloatId = 'klasik' | 'brk' | 'korek' | 'beruska' | 'kacenka' | 'lodicka' | 'muchomurka' | 'lucerna';
export type HatId = 'zadna' | 'slamak' | 'ksiltovka' | 'klobouk' | 'kulich' | 'kapitan' | 'zabak' | 'vodnik' | 'santa';
export type WhoId = 'kluk' | 'holka' | 'deda' | 'babicka';

interface Item<T> {
  id: T;
  name: string;
  price: number;
  text: string;
}

export interface Rod extends Item<RodId> {
  /** how far it casts, share of the water */
  reach: number;
  /** pull when reeling and what the line holds, 1 = the hazel stick */
  power: number;
  look: RodLook;
}

export const RODS: Rod[] = [
  { id: 'liskovy', name: 'Lískový prut', price: 0, text: 'Uříznutý u potoka. Na malé ryby stačí.', reach: 0.62, power: 1, look: { butt: '#7a4f2c', tip: '#b98a52', wrap: '#e9dcc0', length: 2.45, thick: 1.05, soft: 1.5 } },
  { id: 'bambus', name: 'Bambusák', price: 40, text: 'Lehký a pružný. Dohodí za půlku vody.', reach: 0.76, power: 1.25, look: { butt: '#c9a24a', tip: '#ecd592', wrap: '#7a4f2c', length: 2.6, thick: 1, soft: 1.35 } },
  { id: 'teleskop', name: 'Dědův teleskop', price: 110, text: 'Děda s ním vytáhl kapra, co se nevešel do vany.', reach: 0.88, power: 1.55, look: { butt: '#2f4d3f', tip: '#8fb39a', wrap: '#d9b252', length: 2.65, thick: 1, soft: 1.1 } },
  { id: 'zavodni', name: 'Závodní prut', price: 240, text: 'Dohodí až k druhému břehu a navíjí jako vítr.', reach: 1, power: 1.95, look: { butt: '#a8332c', tip: '#f0c9a8', wrap: '#f6efdf', length: 2.7, thick: 0.95, soft: 0.95 } },
  { id: 'sumcar', name: 'Sumcař', price: 420, text: 'Tlustý jako násada. Udrží i sumce, co má metr a půl.', reach: 1, power: 2.6, look: { butt: '#2b3446', tip: '#6d82a8', wrap: '#e8b23f', length: 2.6, thick: 1.35, soft: 0.72 } },
];

export interface Bait extends Item<BaitId> {
  /** how it is fished: under a float, on the surface, or pulled through the water */
  way: 'splavek' | 'hladina' | 'privlac';
}

export const BAITS: Bait[] = [
  { id: 'zizala', name: 'Žížala', price: 0, way: 'splavek', text: 'Bere na ni skoro všechno.' },
  { id: 'kukurice', name: 'Kukuřice', price: 20, way: 'splavek', text: 'Pochoutka kaprů, línů, cejnů a amurů.' },
  { id: 'rohlik', name: 'Rohlík', price: 30, way: 'hladina', text: 'Plave na hladině. Pozor na kachny!' },
  { id: 'trpytka', name: 'Třpytka', price: 60, way: 'privlac', text: 'Drž a táhni ji vodou. Jdou po ní dravci.' },
  { id: 'muska', name: 'Muška', price: 60, way: 'hladina', text: 'Sedne na hladinu a nese ji proud. Pro pstruhy a lipany.' },
];

export const FLOATS: Item<FloatId>[] = [
  { id: 'klasik', name: 'Klasik', price: 0, text: 'Červenobílý, jak má být.' },
  { id: 'brk', name: 'Husí brk', price: 10, text: 'S takovým začínal děda.' },
  { id: 'korek', name: 'Korek', price: 10, text: 'Ze zátky od limonády.' },
  { id: 'beruska', name: 'Beruška', price: 20, text: 'Sedm teček pro štěstí.' },
  { id: 'lodicka', name: 'Papírová lodička', price: 20, text: 'Nerozmočí se. Nikdo neví proč.' },
  { id: 'kacenka', name: 'Kačenka', price: 30, text: 'Ostatní kachny ji berou jako svoji.' },
  { id: 'muchomurka', name: 'Muchomůrka', price: 30, text: 'Jen na koukání.' },
  { id: 'lucerna', name: 'Lucernička', price: 45, text: 'V noci svítí na všechny strany.' },
];

export interface Hat extends Item<HatId> {
  /** cannot be bought, it has to be earned */
  gift?: string;
}

export const HATS: Hat[] = [
  { id: 'zadna', name: 'Bez čepice', price: 0, text: 'Ať vlaje vlas.' },
  { id: 'slamak', name: 'Slamák', price: 0, text: 'Na sluníčko.' },
  { id: 'ksiltovka', name: 'Kšiltovka', price: 15, text: 'Ryba vepředu nosí štěstí.' },
  { id: 'kulich', name: 'Kulich', price: 15, text: 'Babička ho pletla celou zimu.' },
  { id: 'klobouk', name: 'Muškařský klobouk', price: 30, text: 'Mušky má vždycky po ruce.' },
  { id: 'zabak', name: 'Žabák', price: 40, text: 'Kvá.' },
  { id: 'kapitan', name: 'Kapitánská', price: 60, text: 'Pro velitele loďky.' },
  { id: 'vodnik', name: 'Vodníkův klobouk', price: 0, text: 'Pořád z něj kape.', gift: 'Dostaneš ho v noci od někoho, kdo sedí na pařezu.' },
  { id: 'santa', name: 'Vánoční čepice', price: 0, text: 'Na štědrovečerní rybaření.', gift: 'Pusť o Vánocích kapra zpátky do vody.' },
];

/** `hat` = what they wear when they come along */
export const PEOPLE: { id: WhoId; name: string; hat: HatId }[] = [
  { id: 'kluk', name: 'Vojta', hat: 'slamak' },
  { id: 'holka', name: 'Anička', hat: 'ksiltovka' },
  { id: 'deda', name: 'Děda', hat: 'klobouk' },
  { id: 'babicka', name: 'Babička', hat: 'slamak' },
];

const by = <T extends { id: string }>(l: T[]) => new Map(l.map((i) => [i.id, i]));
const maps = { rod: by(RODS), bait: by(BAITS), float: by(FLOATS), hat: by(HATS) };
export const rodOf = (id: string): Rod => maps.rod.get(id) ?? RODS[0]!;
export const baitOf = (id: string): Bait => maps.bait.get(id) ?? BAITS[0]!;
export const floatOf = (id: string) => maps.float.get(id) ?? FLOATS[0]!;
export const hatOf = (id: string): Hat => maps.hat.get(id) ?? HATS[0]!;
