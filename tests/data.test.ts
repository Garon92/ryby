import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FINDS } from '../src/data/finds';
import { MISSIONS } from '../src/data/missions';
import { NOTES } from '../src/data/notes';
import { SPECIES } from '../src/data/species';
import SHAPES from '../src/data/shapes.json';
import ATLAS from '../src/data/atlas.json';
import { BAITS, FLOATS, HATS, PEOPLE, RODS } from '../src/data/tackle';
import { WATERS } from '../src/data/waters';
import { JUNK } from '../src/game/fishing';
import { count, openWaters, TOTAL } from '../src/game/progress';
import { favourite, livingAt } from '../src/game/rules';

const pictures = new Set(Object.values(ATLAS as Record<string, { r: Record<string, unknown> }>).flatMap((s) => Object.keys(s.r)));

describe('fish', () => {
  it('there are 59 of them, each with a picture, a shape and grandfather\'s note', () => {
    expect(SPECIES).toHaveLength(59);
    for (const s of SPECIES) {
      expect(existsSync(`public/fish/${s.id}.webp`), s.id).toBe(true);
      expect(existsSync(`public/fish/thumb/${s.id}.webp`), s.id).toBe(true);
      expect((SHAPES as Record<string, unknown>)[s.id], s.id).toBeTruthy();
      expect(NOTES[s.id], s.id).toBeTruthy();
    }
    expect(Object.keys(NOTES)).toHaveLength(59);
  });

  it('every hint names a water where the fish really lives, and says when it is a night one', () => {
    const word = { rybnik: /rybní/i, reka: /řek|řec/i, potok: /poto/i, prehrada: /přehra/i };
    for (const s of SPECIES) {
      const h = NOTES[s.id]!.hint;
      const named = (Object.keys(word) as (keyof typeof word)[]).filter((w) => word[w].test(h));
      for (const w of named) expect(s.locations, `${s.id}: ${h}`).toContain(w);
      if (/\b(noc|noci|tm[ayě]|setmění)\b/i.test(h)) expect(s.night, s.id).toBe(true);
    }
  });

  it('hints and notes fit on the page', () => {
    for (const [id, n] of Object.entries(NOTES)) {
      expect(n.hint.length, id).toBeLessThanOrEqual(112);
      expect(n.note.length, id).toBeLessThanOrEqual(112);
    }
  });

  it('the bait in a hint is one the fish takes', () => {
    const word = { zizala: /žížal/i, kukurice: /kukuřic/i, rohlik: /rohlík/i, trpytka: /třpyt[kc]/i, muska: /muš[kc]/i } as const;
    for (const s of SPECIES) {
      const h = NOTES[s.id]!.hint.replace('Žížalou pohrdá', '');
      expect(word[favourite(s)].test(h), `${s.id} má nejradši ${favourite(s)}: ${h}`).toBe(true);
    }
  });
});

describe('things', () => {
  it('every float, hat, bait, person and find is painted', () => {
    for (const f of FLOATS) expect(pictures.has(`float.${f.id}`), f.id).toBe(true);
    for (const b of BAITS) expect(pictures.has(`bait.${b.id}`), b.id).toBe(true);
    for (const h of HATS) if (h.id !== 'zadna') expect(pictures.has(`hat.${h.id}`), h.id).toBe(true);
    for (const p of PEOPLE) for (const m of ['calm', 'happy', 'wow', 'blink']) expect(pictures.has(`${p.id}.${m}`)).toBe(true);
    for (const f of FINDS) expect(pictures.has(`junk.${f.id}`), f.id).toBe(true);
    expect(FINDS.map((f) => f.id).sort()).toEqual([...JUNK].sort());
  });

  it('one thing of each kind is free and prices rise', () => {
    for (const l of [RODS, BAITS, FLOATS, HATS]) expect(l[0]!.price).toBe(0);
    for (let i = 1; i < RODS.length; i++) {
      expect(RODS[i]!.price).toBeGreaterThan(RODS[i - 1]!.price);
      expect(RODS[i]!.power).toBeGreaterThan(RODS[i - 1]!.power);
    }
  });
});

describe('waters', () => {
  it('open one after another and always with enough fish before the next one', () => {
    for (let i = 1; i < WATERS.length; i++) {
      const need = WATERS[i]!.needs;
      expect(need).toBeGreaterThan(WATERS[i - 1]!.needs);
      const open = openWaters(need - 1).map((w) => w.id);
      const can = SPECIES.filter((s) => s.locations.some((l) => open.includes(l)));
      expect(can.length).toBeGreaterThan(need * 1.4);
    }
    for (const w of WATERS) expect(livingAt(w.id).length).toBeGreaterThanOrEqual(15);
    expect(TOTAL).toBe(59);
    expect(count({})).toBe(0);
  });
});

describe('missions', () => {
  it('have unique names and are ordered by what they need', () => {
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
    for (let i = 1; i < MISSIONS.length; i++) expect(MISSIONS[i]!.from ?? 0, MISSIONS[i]!.id).toBeGreaterThanOrEqual(i < 15 ? 0 : (MISSIONS[i - 1]!.from ?? 0));
  });
});
