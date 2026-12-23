import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { board, keyOf, plan, RACE_TIME, raceOpen, totalAt } from '../src/game/races';

describe('races', () => {
  it('rivals catch fish that live there, in time, and harder races are harder', () => {
    const best = [0, 1, 2].map((level) => {
      let sum = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const p = plan(new Rng(seed), { place: 'reka', level });
        expect(p).toHaveLength(4);
        for (const r of p)
          for (const c of r.catches) {
            expect(c.at).toBeGreaterThan(5);
            expect(c.at).toBeLessThan(RACE_TIME);
            expect(c.sp.locations).toContain('reka');
          }
        sum += Math.max(...p.map((r) => totalAt(r, RACE_TIME)));
      }
      return sum / 40;
    });
    expect(best[0]).toBeGreaterThan(75);
    expect(best[1]!).toBeGreaterThan(best[0]! * 1.4);
    expect(best[2]!).toBeGreaterThan(best[1]! * 1.25);
  });

  it('the board is sorted and a tie goes to the player', () => {
    const p = plan(new Rng(5), { place: 'rybnik', level: 0 });
    expect(board(p, 0, { name: 'Ty', cm: 0 })[0]!.me).toBe(true);
    const end = board(p, RACE_TIME, { name: 'Ty', cm: 1 });
    expect(end[end.length - 1]!.me).toBe(true);
    for (let i = 1; i < end.length; i++) expect(end[i - 1]!.cm).toBeGreaterThanOrEqual(end[i]!.cm);
  });

  it('open one after another', () => {
    expect(raceOpen({ place: 'rybnik', level: 0 }, {}, 0)).toBe(true);
    expect(raceOpen({ place: 'reka', level: 0 }, {}, 4)).toBe(false);
    expect(raceOpen({ place: 'rybnik', level: 1 }, {}, 59)).toBe(false);
    expect(raceOpen({ place: 'rybnik', level: 1 }, { [keyOf({ place: 'rybnik', level: 0 })]: 4 }, 59)).toBe(false);
    expect(raceOpen({ place: 'rybnik', level: 1 }, { 'rybnik:0': 3 }, 1)).toBe(true);
  });
});
