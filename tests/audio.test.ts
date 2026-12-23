import { afterEach, describe, expect, it, vi } from 'vitest';
import { BASE, PACKS, type PackId } from '../src/audio/bank';
import { Sound, type Surroundings } from '../src/audio/sound';
import { SONGS, TONIC, type SongId } from '../src/audio/songs/index';
import type { LocationId } from '../src/data/species';
import type { Ev } from '../src/game/fishing';
import { peakOf, Rng } from '../src/kit/game/audio/dsp';
import { proofread } from '../src/kit/game/audio/score';

const PLACES: LocationId[] = ['rybnik', 'reka', 'potok', 'prehrada'];
const bankOf = (...packs: PackId[]) => [...BASE, ...packs.flatMap((p) => PACKS[p])];
const ids = (...packs: PackId[]) => new Set(bankOf(...packs).map((d) => d.id));

/** Everything that can happen on the line, with a small and a huge fish. */
function* everything(): Generator<Ev> {
  const at = { rig: 0, x: 1, y: -2 };
  for (const way of ['splavek', 'hladina', 'privlac'] as const) yield { k: 'plop', way, ...at } as never;
  for (const k of ['nibble', 'bite', 'early', 'miss', 'twitch', 'bottom', 'end', 'duck', 'eaten', 'feed'] as const) yield { k, time: 1, ...at } as never;
  yield { k: 'cast', time: 0.6, ...at };
  for (const len of [0.4, 1.2, 3]) {
    const fish = { len, gold: len > 2 } as never;
    yield { k: 'hook', rig: 0, fish, force: 1 };
    yield { k: 'run', rig: 0, force: 1 };
    yield { k: 'jump', rig: 0, x: 1, len };
    yield { k: 'fall', rig: 0, x: 1, len };
    yield { k: 'snap', rig: 0, fish };
    yield { k: 'slip', rig: 0, fish };
    yield { k: 'lift', rig: 0, catch: {} as never, fish };
    yield { k: 'land', rig: 0, catch: {} as never };
    yield { k: 'rare', fish };
    yield { k: 'rise', x: 1, len };
  }
}

function listen() {
  const s = new Sound();
  const heard = new Set<string>();
  const loop = { gain() {}, rate() {}, pan() {}, cutoff() {}, stop() {}, playing: true };
  vi.spyOn(s.engine, 'play').mockImplementation((id) => void heard.add(id));
  vi.spyOn(s.engine, 'loop').mockImplementation((id) => (heard.add(id), loop));
  vi.spyOn(s.engine, 'pack').mockResolvedValue();
  vi.spyOn(s.engine, 'load').mockResolvedValue();
  vi.spyOn(s.engine, 'has').mockReturnValue(true);
  vi.spyOn(s.player, 'sting').mockImplementation((_n, o) => void heard.add(o?.inst ?? 'glock'));
  const played: string[] = [];
  vi.spyOn(s.player, 'play').mockImplementation((song) => void played.push(song.id));
  return { s, heard, played };
}
const around = (place: LocationId, o: Partial<Surroundings['mood']> = {}): Surroundings => ({ place, mood: { clock: 0.5, weather: 'jasno', season: 'leto', ...o } });

describe('zvuky', () => {
  afterEach(() => void vi.useRealTimers());

  it('u každé vody je ve dne, v noci i v zimě slyšet všechno, co se tam může stát', async () => {
    for (const place of PLACES)
      for (const mood of [{}, { clock: 0.95 }, { season: 'zima', weather: 'snih' }, { weather: 'dest', clock: 0.1 }, { season: 'podzim', weather: 'mlha' }] as const) {
        vi.useFakeTimers();
        const { s, heard } = listen();
        s.load();
        s.place(around(place, mood));
        s.music(place);
        await vi.advanceTimersByTimeAsync(300_000);
        for (const e of everything()) s.event(e, 0.3);
        s.pull({ on: true, tension: 0.9, reel: true, run: false });
        s.pull({ on: true, tension: 0.9, reel: false, run: true });
        const night = 'clock' in mood;
        for (const n of ['quack', 'croak', 'flutter', 'plop', 'kingfisher', 'heron', 'bubble', 'cat'] as const) for (let i = 0; i < 6; i++) s.noise(n, 0);
        if (night) for (const n of ['vodnik', 'bat'] as const) s.noise(n, 0);
        if (place === 'prehrada') s.noise('bell', 0);
        vi.useRealTimers();
        const have = ids(place, ...(night ? (['noc'] as const) : []));
        expect(heard.size).toBeGreaterThan(35);
        expect([...heard].filter((id) => !have.has(id)), `${place} ${JSON.stringify(mood)}`).toEqual([]);
      }
  });

  it('tlačítka a fanfáry vystačí se základem', () => {
    vi.useFakeTimers();
    const { s, heard } = listen();
    for (const n of ['tap', 'back', 'close', 'move', 'slide', 'open', 'page', 'go', 'no', 'wear', 'buy', 'coin', 'free', 'wish', 'stamp', 'paint', 'medal', 'count', 'start', 'whistle', 'drip', 'feed', 'bubble', 'cokoliv']) s.ui(n);
    for (const j of ['rank', 'new', 'trophy', 'catch', 'junk', 'mission', 'golden', 'win', 'lose', 'home'] as const) s.jingle(j);
    const have = ids();
    expect([...heard].filter((id) => !have.has(id))).toEqual([]);
  });

  it('když se setmí, přejde hudba do ukolébavky a ráno zase zpátky, ale nikdy uprostřed souboje', async () => {
    vi.useFakeTimers();
    const { s, played } = listen();
    const a = around('reka', { clock: 0.79 });
    s.load();
    s.place(a);
    s.music('reka');
    await vi.advanceTimersByTimeAsync(10);
    await vi.waitFor(() => expect(played).toEqual(['reka']));
    a.mood.clock = 0.82;
    s.player.intensity = 0.9;
    s.hour();
    await vi.advanceTimersByTimeAsync(10);
    expect(played).toEqual(['reka']);
    s.player.intensity = 0.1;
    s.hour();
    await vi.advanceTimersByTimeAsync(10);
    expect(played).toEqual(['reka', 'noc']);
    a.mood.clock = 0.3;
    s.hour();
    await vi.advanceTimersByTimeAsync(10);
    expect(played).toEqual(['reka', 'noc', 'reka']);
  });

  it('žádný zvuk není němý, přebuzený ani dvakrát', () => {
    for (const bank of [BASE, ...Object.values(PACKS)]) expect(new Set(bank.map((d) => d.id)).size).toBe(bank.length);
    const seen = new Set<string>();
    for (const d of [...BASE, ...Object.values(PACKS).flat()]) {
      if (d.kind !== 'hit' || seen.has(d.id)) continue;
      seen.add(d.id);
      for (const ch of d.render(0, new Rng(7)).ch) expect(ch.every(Number.isFinite), d.id).toBe(true);
      const peak = peakOf(d.render(0, new Rng(7)).ch);
      expect(peak, d.id).toBeGreaterThan(0.03);
      expect(peak, d.id).toBeLessThan(1);
    }
  }, 30_000);
});

describe('hudba', () => {
  const packs = (id: SongId): PackId[] => (id === 'menu' ? [] : [id]);

  it('nástroje jsou v balíku a hrají ve svém rozsahu', () => {
    for (const [id, song] of Object.entries(SONGS) as [SongId, (typeof SONGS)[SongId]][]) {
      const bank = bankOf(...packs(id));
      const have = new Set(bank.map((d) => d.id));
      expect(Object.values(song.channels).map((c) => c.inst).filter((i) => !have.has(i)), id).toEqual([]);
      const ranges: Record<string, [number, number]> = {};
      for (const d of bank) if (d.kind === 'pitched') ranges[d.id] = [Math.min(...d.roots), Math.max(...d.roots)];
      expect(proofread(song, ranges).filter((i) => i.text.includes('outside') || i.text.includes('not defined')), id).toEqual([]);
    }
  });

  it('každá skladba končí doma a nehraje pořád to samé', () => {
    for (const [id, song] of Object.entries(SONGS) as [SongId, (typeof SONGS)[SongId]][]) {
      const all = song.form.map((f) => song.sections[f]!);
      expect(new Set(song.form).size, id).toBeGreaterThanOrEqual(3);
      expect(all.some((s) => s.chords.some((c) => c.root === TONIC[id])), id).toBe(true);
      const beats = all.reduce((n, s) => n + s.beats, 0);
      expect((beats / song.bpm) * 60, id).toBeGreaterThan(70);
    }
  });
});
