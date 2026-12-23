/** The four waters of the diary and what opens them. */
import type { LocationId } from './species';

export interface Water {
  id: LocationId;
  name: string;
  /** where to: "na rybníku" */
  at: string;
  to: string;
  text: string;
  /** species in the diary needed to go there */
  needs: number;
}

export const WATERS: Water[] = [
  { id: 'rybnik', name: 'Rybník', at: 'na rybníku', to: 'na rybník', text: 'Klidná voda pod vsí. Tady začínal i děda.', needs: 0 },
  { id: 'reka', name: 'Řeka', at: 'na řece', to: 'na řeku', text: 'Proud, starý mlýn a nejvíc druhů ze všech.', needs: 5 },
  { id: 'potok', name: 'Potok', at: 'na potoce', to: 'na potok', text: 'Ledová voda v horách. Doma tu jsou pstruzi.', needs: 12 },
  { id: 'prehrada', name: 'Přehrada', at: 'na přehradě', to: 'na přehradu', text: 'Loďka, hloubka a na dně zatopená ves.', needs: 20 },
];
const map = new Map(WATERS.map((w) => [w.id, w]));
export const waterOf = (id: string): Water => map.get(id as LocationId) ?? WATERS[0]!;

export type Hour = 'rano' | 'den' | 'vecer' | 'noc';
export const HOURS: { id: Hour; name: string; clock: number }[] = [
  { id: 'rano', name: 'Ráno', clock: 0.265 },
  { id: 'den', name: 'Den', clock: 0.45 },
  { id: 'vecer', name: 'Večer', clock: 0.735 },
  { id: 'noc', name: 'Noc', clock: 0.9 },
];
export const clockOf = (h: string): number => HOURS.find((x) => x.id === h)?.clock ?? 0.45;
/** the whole day passes in a quarter of an hour */
export const DAY = 900;
