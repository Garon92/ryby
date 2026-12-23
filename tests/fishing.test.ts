import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { getSpecies, SPECIES } from '../src/data/species';
import { baitOf, rodOf } from '../src/data/tackle';
import { Fishing, type Ev, type Pool } from '../src/game/fishing';
import { depthFit, favourite, hourFit, isTrophy, livingAt, reward, rollSize, rollSpecies, strength, weightOf, type Env, type Level } from '../src/game/rules';

const env: Env = { place: 'rybnik', clock: 0.45, weather: 'jasno', season: 'leto' };
const pool: Pool = { half: 9, depth: 6.2, flow: 0, bed: () => -6, shore: 2.4, tip: [4, 2] };
const make = (o: { level?: Level; bait?: string; rod?: string; seed?: number; crowd?: number; pool?: Partial<Pool>; two?: boolean } = {}) =>
  new Fishing({
    pool: { ...pool, ...o.pool }, env, rng: new Rng(o.seed ?? 4), level: o.level ?? 'normalni', known: new Set(), crowd: o.crowd ?? 0, clean: true,
    rigs: [{ side: 1, rod: rodOf(o.rod ?? 'liskovy'), bait: baitOf(o.bait ?? 'zizala') }, ...(o.two ? [{ side: -1 as const, rod: rodOf('liskovy'), bait: baitOf('zizala') }] : [])],
  });
const run = (g: Fishing, s: number, each?: () => boolean | void): Ev[] => {
  const all: Ev[] = [];
  for (let i = 0; i < s * 60; i++) {
    g.step(1 / 60);
    all.push(...g.events.splice(0));
    if (each?.()) break;
  }
  return all;
};
const hooked = (id: string, cm: number, o: Parameters<typeof make>[0] = {}) => {
  const g = make(o);
  const f = g.spawn(true, getSpecies(id), { cm });
  g.hookNow(0, f, 0, -3);
  return { g, r: g.rigs[0]!, f };
};

describe('casting', () => {
  it('lands within the reach of the rod and sinks to the depth', () => {
    const g = make();
    const [a, b] = g.limits(0);
    expect(g.cast(0, 99, -3)).toBe(true);
    const ev = run(g, 4);
    expect(ev.map((e) => e.k)).toContain('plop');
    expect(g.rigs[0]!.state).toBe('wait');
    expect(g.rigs[0]!.hx).toBeCloseTo(b, 1);
    expect(g.rigs[0]!.hy).toBeCloseTo(-3, 1);
    expect(a).toBeLessThan(b);
    expect(make({ rod: 'zavodni' }).limits(0)[1]).toBeGreaterThan(b + 3);
  });

  it('never goes under the bottom, and the roll stays on top', () => {
    const g = make({ pool: { bed: () => -2 } });
    g.cast(0, 0, -9);
    run(g, 4);
    expect(g.rigs[0]!.hy).toBeGreaterThan(-2);
    const s = make({ bait: 'rohlik' });
    s.cast(0, 0, -5);
    run(s, 4);
    expect(s.rigs[0]!.hy).toBeGreaterThan(-0.3);
  });

  it('two anglers do not reach over each other', () => {
    const g = make({ two: true });
    expect(g.limits(0)[1]).toBeLessThan(g.limits(1)[0]);
  });
});

describe('a bite', () => {
  const bite = (level: Level) => {
    const g = make({ level, seed: 9 });
    g.cast(0, 0, -3);
    run(g, 3);
    const f = g.spawn(true, getSpecies('plotice_obecna'), { cm: 20 });
    Object.assign(f, { x: 1.4, y: -3, z: -1, shy: 0 });
    return g;
  };

  it('comes when a fish that likes the bait swims by', () => {
    let n = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = make({ seed, crowd: 8, bait: 'kukurice' });
      g.cast(0, 1, -3);
      if (run(g, 40, () => g.rigs[0]!.state === 'bite').some((e) => e.k === 'bite')) n++;
    }
    expect(n).toBeGreaterThanOrEqual(10);
  });

  it('is missed when nobody strikes, but hooks itself on the easy level', () => {
    const g = bite('normalni');
    const ev = run(g, 60, () => g.events.some((e) => e.k === 'miss'));
    expect(ev.some((e) => e.k === 'hook')).toBe(false);
    const e = bite('lehka');
    const seen = run(e, 60, () => e.rigs[0]!.state === 'fight');
    if (seen.some((x) => x.k === 'bite')) expect(e.rigs[0]!.state).toBe('fight');
  });
});

describe('the fight', () => {
  it('a small fish just needs reeling in', () => {
    const { g, r } = hooked('okoun_ricni', 18);
    g.press(0);
    const ev = run(g, 20, () => r.state === 'show');
    expect(ev.map((e) => e.k)).toContain('land');
    expect(r.got).toMatchObject({ cm: 18 });
    g.done(0);
    expect(r.state).toBe('idle');
  });

  it('holding all the time snaps the line on a big one, but never on the easy level', () => {
    const { g } = hooked('sumec_velky', 150);
    g.press(0);
    expect(run(g, 40).map((e) => e.k)).toContain('snap');
    const easy = hooked('sumec_velky', 150, { level: 'lehka' });
    easy.g.press(0);
    expect(run(easy.g, 90, () => easy.r.state === 'show').map((e) => e.k)).toContain('land');
  });

  it('letting go when it runs brings home even a catfish', () => {
    const { g, r } = hooked('sumec_velky', 150, { rod: 'sumcar' });
    const ev = run(g, 90, () => {
      if (r.mode === 'run' && r.tension > 0.8) g.release(0);
      else if (r.tension < 0.6) g.press(0);
      return r.state === 'show';
    });
    expect(ev.map((e) => e.k)).toContain('land');
  });

  it('a slack line lets a fish slip off', () => {
    const { g } = hooked('kapr_obecny', 50);
    expect(run(g, 40).map((e) => e.k)).toContain('slip');
  });

  it('a better rod pulls faster', () => {
    const time = (rod: string) => {
      const { g, r } = hooked('kapr_obecny', 50, { rod });
      run(g, 90, () => {
        if (r.mode === 'run' && r.tension > 0.8) g.release(0);
        else if (r.tension < 0.6) g.press(0);
        return r.state === 'show';
      });
      return g.time;
    };
    expect(time('sumcar')).toBeLessThan(time('liskovy'));
  });
});

describe('the water', () => {
  it('stays full and nobody swims into the ground', () => {
    const slope = (x: number) => (x > 7 ? -6 + (x - 7) * 3 : x < -7 ? -6 + (-7 - x) * 3 : -6);
    const g = make({ crowd: 9, pool: { bed: slope } });
    let worst = 0;
    run(g, 240, () => {
      for (const f of g.fish) if (f.state === 'swim') worst = Math.max(worst, slope(f.x) - f.y);
    });
    expect(g.fish.length).toBeGreaterThanOrEqual(6);
    expect(worst).toBeLessThan(0.15);
  });

  it('groundbait can be thrown three times', () => {
    const g = make({ crowd: 6 });
    expect([1, 2, 3, 4].map(() => g.feed(0, 1))).toEqual([true, true, true, false]);
  });
});

describe('rules', () => {
  it('everyone lives where the diary says and eats something', () => {
    for (const s of SPECIES) expect(depthFit(s, s.zone === 'dno' ? 0.95 : s.zone === 'stred' ? 0.5 : 0.1)).toBe(1);
    expect(favourite(getSpecies('stika_obecna'))).toBe('trpytka');
    expect(hourFit(getSpecies('uhor_ricni'), 0)).toBeGreaterThan(hourFit(getSpecies('uhor_ricni'), 0.5));
  });

  it('sizes stay within what is known', () => {
    const rng = new Rng(8);
    for (const s of SPECIES)
      for (let i = 0; i < 60; i++) {
        const cm = rollSize(rng, s);
        expect(cm).toBeGreaterThanOrEqual(s.sizeMin);
        expect(cm).toBeLessThanOrEqual(s.sizeRecord);
        if (cm <= s.sizeMax) expect(isTrophy(s, cm)).toBe(false);
      }
  });

  it('rare fish are rarer, missing and favoured ones come more often', () => {
    const river = { ...env, place: 'reka' } as const;
    const all = new Set(livingAt('reka').map((s) => s.id));
    const [roach, salmon] = [getSpecies('plotice_obecna'), getSpecies('losos_obecny')];
    expect(weightOf(roach, river, all)).toBeGreaterThan(weightOf(salmon, river, all) * 5);
    expect(weightOf(salmon, river, new Set())).toBeGreaterThan(weightOf(salmon, river, all));
    expect(weightOf(salmon, river, all, salmon.id)).toBeGreaterThan(weightOf(salmon, river, all) * 2);
    expect(weightOf(salmon, env, all)).toBe(0);
    const rng = new Rng(2);
    for (let i = 0; i < 500; i++) expect(rollSpecies(rng, river, all).locations).toContain('reka');
  });

  it('bigger is stronger and rarer pays more', () => {
    const carp = getSpecies('kapr_obecny');
    expect(strength(carp, 80)).toBeGreaterThan(strength(carp, 40));
    const o = { first: false, trophy: false };
    expect(reward(getSpecies('losos_obecny'), o)).toBeGreaterThan(reward(carp, o));
    expect(reward(carp, { ...o, first: true })).toBeGreaterThan(reward(carp, { ...o, trophy: true }));
  });
});
