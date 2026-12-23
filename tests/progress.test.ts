import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { fromAlbum, mergeDefaults, defaultSave } from '../src/core/storage';
import { getSpecies, SPECIES } from '../src/data/species';
import { MISSIONS, type Deed } from '../src/data/missions';
import * as P from '../src/game/progress';

const at = { day: '2026-07-01', place: 'rybnik', bait: 'zizala', trophy: false, favour: false } as const;
const deed = (id: string, more: Partial<Extract<Deed, { k: 'fish' }>> = {}): Deed => ({
  k: 'fish', sp: getSpecies(id), cm: 20, env: { place: 'rybnik', clock: 0.45, weather: 'jasno', season: 'leto' }, bait: 'zizala', first: true, trophy: false, fed: false, nth: 1, ...more,
});

describe('diary', () => {
  it('writes the first catch, then only better sizes', () => {
    const d: P.Diary = {};
    const sp = getSpecies('okoun_ricni');
    const a = P.write(d, sp, 20, at);
    expect(a.first).toBe(true);
    expect(a.scales).toBeGreaterThan(5);
    const b = P.write(d, sp, 18, at);
    expect([b.first, b.record]).toEqual([false, false]);
    expect(d[sp.id]).toMatchObject({ n: 2, best: 20 });
    const c = P.write(d, sp, 24.5, { ...at, place: 'reka' });
    expect(c.record).toBe(true);
    expect(c.before).toBe(20);
    expect(d[sp.id]).toMatchObject({ n: 3, best: 24.5, place: 'rybnik' });
  });

  it('tells about a new rank and a new water exactly once', () => {
    const d: P.Diary = {};
    const news: string[] = [];
    for (const sp of SPECIES) {
      const w = P.write(d, sp, sp.sizeMin, at);
      if (w.rank) news.push(w.rank.name);
      if (w.water) news.push(w.water.id);
    }
    expect(news).toEqual(['Pozorovatel splávků', 'reka', 'Rybářský učeň', 'potok', 'Rybář', 'prehrada', 'Zkušený rybář', 'Znalec vod', 'Rybářský mistr', 'Rybářská legenda']);
    expect(P.count(d)).toBe(P.TOTAL);
    expect(P.nextRank(P.TOTAL)).toBeNull();
  });
});

describe('today', () => {
  it('has one fish for the whole day, from a water that is open', () => {
    const f = P.fishOfDay('2026-12-24', {});
    expect(P.fishOfDay('2026-12-24', {})).toBe(f);
    for (let i = 1; i < 60; i++) expect(P.fishOfDay(`2026-01-${i}`, {}).locations).toContain('rybnik');
  });

  it('it snows only in winter and rains only outside of it', () => {
    for (const s of ['jaro', 'leto', 'podzim', 'zima'] as const) {
      const seen = new Set<string>();
      for (let i = 0; i < 300; i++) seen.add(P.weatherAt('reka', s, new Date(2026, 0, 1 + i, 12)));
      expect(seen.has('snih')).toBe(s === 'zima');
      expect(seen.has('dest')).toBe(s !== 'zima');
      expect(seen.size).toBe(4);
    }
  });

  it('knows Christmas', () => {
    expect(P.isChristmas(new Date(2026, 11, 24))).toBe(true);
    expect(P.isChristmas(new Date(2026, 6, 24))).toBe(false);
    expect(P.isCarpTime(new Date(2026, 11, 23))).toBe(true);
  });
});

describe('missions', () => {
  it('three are open, a finished one makes room for the next', () => {
    const s: P.MissionState = { done: [], count: {} };
    expect(P.active(s, 0).map((m) => m.id)).toEqual(['prvni', 'mourek', 'tri']);
    const done = P.report(s, 0, deed('okoun_ricni'));
    expect(done.map((m) => m.id)).toEqual(['prvni']);
    expect(P.active(s, 1).map((m) => m.id)).toEqual(['mourek', 'tri', 'dno']);
    // the same species does not count twice
    P.report(s, 1, deed('okoun_ricni'));
    expect(P.progressOf(s, MISSIONS.find((m) => m.id === 'tri')!)).toBe(1);
    P.report(s, 1, deed('plotice_obecna'));
    expect(P.report(s, 1, deed('kapr_obecny')).map((m) => m.id).sort()).toEqual(['dno', 'tri']);
  });

  it('every one of them can be fulfilled', () => {
    const night = { place: 'rybnik', clock: 0.95, weather: 'dest', season: 'leto' } as const;
    const pool: Deed[] = [
      ...SPECIES.flatMap((sp) =>
        (['zizala', 'kukurice', 'rohlik', 'trpytka', 'muska'] as const).flatMap((bait) =>
          sp.locations.map((place) => ({ k: 'fish', sp, cm: sp.sizeMax, env: { ...night, place }, bait, first: true, trophy: true, fed: true, nth: 5 }) as Deed),
        ),
      ),
      deed('okoun_ricni', { env: { ...night, clock: 0.25 } }),
      { k: 'find', id: 'bota' }, { k: 'poke', what: 'cat' }, { k: 'poke', what: 'bell' }, { k: 'duck' }, { k: 'duo' }, { k: 'race', level: 2, rank: 1 },
    ];
    const s: P.MissionState = { done: [], count: {} };
    for (let i = 0; i < 40 && P.active(s, 59).length; i++) for (const d of pool) P.report(s, 59, d);
    expect(P.active(s, 59)).toEqual([]);
    expect(s.done).toHaveLength(MISSIONS.length);
    expect(s.count).toEqual({});
  });
});

describe('extras', () => {
  it('the chest needs its key', () => {
    expect(P.chestOpens(['truhla'])).toBe(false);
    expect(P.chestOpens(['truhla', 'bota', 'klic'])).toBe(true);
  });

  it('the wish brings a missing fish that lives here', () => {
    const d: P.Diary = {};
    const rng = new Rng(3);
    for (const sp of SPECIES) if (sp.id !== 'lin_obecny') P.write(d, sp, sp.sizeMin, at);
    expect(P.missingAt('rybnik', d, rng)?.id).toBe('lin_obecny');
    expect(P.missingAt('potok', d, rng)).toBeNull();
  });
});

describe('saved data', () => {
  it('survive nonsense', () => {
    const d = mergeDefaults(defaultSave(), { scales: 'x', outfit: { hat: 5, rod: 'bambus' }, diary: null, owned: {}, prefs: { level: 'tezka' } });
    expect(d.scales).toBe(0);
    expect(d.outfit).toEqual({ ...defaultSave().outfit, rod: 'bambus' });
    expect(d.diary).toEqual({});
    expect(d.owned).toEqual([]);
    expect(d.prefs.level).toBe('tezka');
  });

  it('the old album becomes the diary', () => {
    const { diary, scales } = fromAlbum({ coins: 450, album: { kapr_obecny: { count: 3, best: 51, first: '2026-05-01T10:00:00Z' }, nesmysl: { count: 1 } } });
    expect(diary).toEqual({ kapr_obecny: { n: 3, best: 51, day: '2026-05-01', place: '', bait: '' } });
    expect(scales).toBe(45);
    expect(fromAlbum(null)).toEqual({ diary: {}, scales: 0 });
  });
});
