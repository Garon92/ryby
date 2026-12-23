/** Everything the game remembers (`g92:ryby:*`). Loaded data are laid over the defaults, so a broken piece never hurts. */
import { PEOPLE, type HatId, type WhoId } from '../data/tackle';
import { createStore, type Store } from '../kit/store';
import { SPECIES_BY_ID, type LocationId } from '../data/species';
import type { Diary, MissionState } from '../game/progress';
import type { Level } from '../game/rules';
import type { Season } from '../scene/mood';

export interface Outfit {
  who: string;
  hat: string;
  rod: string;
  bait: string;
  float: string;
}

export interface SaveData {
  diary: Diary;
  scales: number;
  /** bought or earned things as `druh:id` */
  owned: string[];
  outfit: Outfit;
  /** the second angler */
  mate: { who: string; hat: string };
  last: { place: LocationId; hour: string; two: boolean };
  missions: MissionState;
  /** best place in every race, `voda:stupeň` */
  cups: Record<string, number>;
  finds: string[];
  golden: number;
  stats: { fish: number; cm: number; outings: number };
  prefs: { level: Level; season: 'auto' | Season; hints: boolean };
  /** tips and news already shown */
  seen: string[];
}

export const defaultSave = (): SaveData => ({
  diary: {},
  scales: 0,
  owned: [],
  outfit: { who: 'kluk', hat: 'slamak', rod: 'liskovy', bait: 'zizala', float: 'klasik' },
  mate: { who: 'holka', hat: 'ksiltovka' },
  last: { place: 'rybnik', hour: 'den', two: false },
  missions: { done: [], count: {} },
  cups: {},
  finds: [],
  golden: 0,
  stats: { fish: 0, cm: 0, outings: 0 },
  prefs: { level: 'normalni', season: 'auto', hints: true },
  seen: [],
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** objects with free keys: taken as they are */
const FREE = new Set(['diary', 'cups', 'count']);

export function mergeDefaults<T>(base: T, src: unknown, key = ''): T {
  if (Array.isArray(base)) return (Array.isArray(src) ? src : base) as T;
  if (isObj(base)) {
    if (!isObj(src)) return base;
    if (FREE.has(key)) return src as T;
    const out: Record<string, unknown> = { ...base };
    for (const k of Object.keys(base)) if (k in src) out[k] = mergeDefaults((base as Record<string, unknown>)[k], src[k], k);
    return out as T;
  }
  return (typeof src === typeof base && src !== null && src !== undefined ? src : base) as T;
}

/** The album of the previous version becomes the first pages of the diary, coins become scales. */
export function fromAlbum(old: unknown): Pick<SaveData, 'diary' | 'scales'> {
  const diary: Diary = {};
  if (!isObj(old)) return { diary, scales: 0 };
  if (isObj(old.album))
    for (const [id, e] of Object.entries(old.album)) {
      if (!SPECIES_BY_ID.has(id) || !isObj(e)) continue;
      const n = Math.max(1, Math.round(Number(e.count) || 1));
      diary[id] = { n, best: Math.max(0, Number(e.best) || 0), day: typeof e.first === 'string' ? e.first.slice(0, 10) : '', place: '', bait: '' };
    }
  return { diary, scales: Math.min(120, Math.max(0, Math.round((Number(old.coins) || 0) / 10))) };
}

type Keys = keyof SaveData;

export class Save {
  data: SaveData;
  private store: Store<SaveData & Record<string, unknown>>;

  constructor() {
    const defaults = defaultSave();
    this.store = createStore<SaveData & Record<string, unknown>>('ryby', {
      version: 3,
      defaults: defaults as SaveData & Record<string, unknown>,
      migrate: (from, api) => {
        if (from >= 3) return;
        const old = api.legacyJSON('g92:ryby:save');
        const { diary, scales } = fromAlbum(old);
        api.set('diary', diary as never);
        api.set('scales', scales as never);
        api.removeLegacy('g92:ryby:save');
      },
    });
    const d = defaultSave();
    for (const k of Object.keys(d) as Keys[]) (d as unknown as Record<string, unknown>)[k] = mergeDefaults(d[k], this.store.get(k), k);
    for (const id of Object.keys(d.diary)) if (!SPECIES_BY_ID.has(id)) delete d.diary[id];
    this.data = d;
  }

  commit(...keys: Keys[]): void {
    const list = keys.length ? keys : (Object.keys(this.data) as Keys[]);
    for (const k of list) this.store.set(k, this.data[k] as never);
  }

  update<K extends Keys>(key: K, fn: (v: SaveData[K]) => void): void {
    fn(this.data[key]);
    this.commit(key);
  }

  add(scales: number): void {
    this.data.scales = Math.max(0, this.data.scales + scales);
    this.commit('scales');
  }

  /** True the first time it is asked about `id`. */
  firstTime(id: string): boolean {
    if (this.data.seen.includes(id)) return false;
    this.update('seen', (v) => v.push(id));
    return true;
  }

  /** who comes along; the same figure never sits on both sides */
  get mate(): { who: WhoId; hat: HatId } {
    const { mate, outfit } = this.data;
    const p = PEOPLE.find((x) => x.id === mate.who && x.id !== outfit.who);
    if (p) return { who: p.id, hat: mate.hat as HatId };
    const other = PEOPLE.find((x) => x.id !== outfit.who)!;
    return { who: other.id, hat: other.hat };
  }

  has(kind: string, id: string): boolean {
    return this.data.owned.includes(`${kind}:${id}`);
  }

  resetAll(): void {
    this.data = defaultSave();
    this.commit();
  }
}
