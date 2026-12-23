/** Sounds of an afternoon by the water: tackle, fish, a duck, a cat, somebody green. Built from the blocks in kit/game/audio. */
import { ad, biquad, brownNoise, cycle, glide, highpass1, lowpass1, mixInto, modal, noise, pinkNoise, pluck, points, Rng, sawLevels, scale, seconds, shape, smooth, sweep, TAU, tone } from '../kit/game/audio/dsp.ts';
import { burst, done, drop, endless, hit, narrow, wander, warm, wide } from '../kit/game/audio/fx.ts';
import { RATE, type HitDef } from '../kit/game/audio/percussion.ts';

const at = (t: number, rate = RATE): number => Math.round(t * rate);

/** Water thrown into the air, without the body of a plunge. */
function spray(rng: Rng, dur: number, hz: number): Float32Array {
  const x = noise(at(dur), rng);
  const g = wander(dur, 0.028, rng);
  biquad(x, 'band', hz, 0.6, RATE);
  return shape(x, RATE, (t) => (1 - Math.exp(-t * 500)) * Math.exp((-5 * t) / dur) * (0.35 + 0.9 * g(t)));
}

/** A handful of drops falling back. */
function drizzle(x: Float32Array, rng: Rng, from: number, to: number, count: number, hz: number, gain: number): void {
  for (let k = 0; k < count; k++) mixInto(x, drop(rng, hz * rng.range(0.6, 1.9), rng.range(0.05, 0.1)), at(from + (to - from) * rng.next() ** 1.5), gain * rng.range(0.25, 1));
}

/** Voice made of a buzzing cord and two or three moving resonances: cats, ducks, crows. */
function voice(dur: number, rng: Rng, o: { hz: (t: number) => number; amp: (t: number) => number; tubes: [(t: number) => number, number, number][]; rough?: number; breath?: number; dry?: number }): Float32Array {
  const base = 220;
  const cord = tone({
    hz: base, dur, rate: RATE, rng, tables: [cycle(sawLevels(48, 26, 1.05), base, RATE)], amp: (t) => o.amp(t) * (1 + (o.rough ?? 0) * Math.sin(TAU * 71 * t)),
    cents: (t) => 1200 * Math.log2(o.hz(t) / base), drift: 14,
  });
  if (o.breath) {
    const n = pinkNoise(cord.length, rng);
    shape(n, RATE, o.amp);
    mixInto(cord, n, 0, o.breath);
  }
  const out = seconds(dur, RATE);
  for (const [hz, q, gain] of o.tubes) mixInto(out, sweep(cord.slice(), 'band', hz, q, RATE), 0, gain);
  mixInto(out, cord, 0, o.dry ?? 0.05);
  return out;
}

// ---------------------------------------------------------------- paper, pencil, wood

/** A pencil taps the page. */
export const pencil = (): HitDef =>
  hit('tap', 4, (_v, rng) => {
    const x = seconds(0.12, RATE);
    mixInto(x, modal(1180 * rng.range(0.95, 1.06), 0.09, RATE, [[1, 1, 0.03], [2.31, 0.5, 0.02], [4.3, 0.25, 0.012], [0.42, 0.7, 0.036]], { soft: 0.3, rng }));
    mixInto(x, burst(0.03, rng, 'band', 3100, 0.8, 0.0004, 0.014, 0.4));
    return done(x, 0.1, RATE, 14);
  });

/** Page of a big old book. */
export const page = (): HitDef =>
  hit('page', 3, (_v, rng) => {
    const dur = 0.62 * rng.range(0.92, 1.08);
    const g = wander(dur, 0.014, rng);
    const ch = wide(() => {
      const x = noise(at(dur), rng);
      sweep(x, 'band', (t) => 1300 + 2700 * smooth(0, dur * 0.6, t) - 1500 * smooth(dur * 0.62, dur, t) + 700 * g(t), 0.6, RATE);
      return shape(x, RATE, (t) => (0.3 * Math.exp(-t * 30) + Math.sin((Math.PI * t) / dur) ** 1.7) * (0.22 + 0.9 * g(t) ** 2));
    });
    for (const c of ch) mixInto(c, burst(0.09, rng, 'low', 420, 0.7, 0.003, 0.05, 0.9), at(dur * 0.8));
    return done(narrow(ch, 0.7), 0.09, RATE, 30);
  });

/** Rubber stamp: down, squeeze, up. */
export const stamp = (): HitDef =>
  hit('stamp', 3, (_v, rng) => {
    const x = seconds(0.4, RATE);
    mixInto(x, glide(0.16, RATE, (t) => 92 + 90 * Math.exp(-t * 60), ad(0.0015, 0.11)), 0, 1.2);
    mixInto(x, modal(318, 0.16, RATE, [[1, 1, 0.05], [2.2, 0.5, 0.03], [3.7, 0.25, 0.02]], { soft: 0.6, rng }), 0, 0.7);
    mixInto(x, burst(0.05, rng, 'band', 1300, 0.7, 0.0006, 0.02, 0.8));
    mixInto(x, burst(0.03, rng, 'band', 2300, 0.9, 0.002, 0.018, 0.35), at(0.17));
    return done(x, 0.2, RATE, 20);
  });

/** A wet brush gives the fish its colours back: five strokes. */
export const brushes = (): HitDef =>
  hit('brushes', 2, (_v, rng) => {
    const ch = wide((k) => {
      const x = seconds(1.9, RATE);
      let t = 0;
      for (let i = 0; i < 5; i++) {
        const d = rng.range(0.24, 0.36);
        const s = pinkNoise(at(d), rng);
        sweep(s, 'band', (u) => (i % 2 ? 2600 - 1500 * (u / d) : 1100 + 1500 * (u / d)), 0.8, RATE);
        shape(s, RATE, (u) => Math.sin((Math.PI * u) / d) ** 1.4);
        mixInto(x, s, at(t + k * 0.004), 0.7 + 0.3 * rng.next());
        mixInto(x, drop(rng, rng.range(700, 1300), 0.05, 0.8), at(t + d * 0.9), 0.07);
        t += d * 0.95;
      }
      return x;
    });
    return done(narrow(ch, 0.7), 0.075, RATE, 60);
  });

/** Jacket, hat, canvas bag. */
export const cloth = (): HitDef =>
  hit('cloth', 3, (_v, rng) => {
    const dur = 0.36;
    const g = wander(dur, 0.03, rng);
    const x = pinkNoise(at(dur), rng);
    sweep(x, 'band', (t) => 700 + 1100 * g(t), 0.6, RATE);
    shape(x, RATE, (t) => Math.sin((Math.PI * t) / dur) * (0.2 + g(t) ** 1.5));
    return done(x, 0.08, RATE, 30);
  });

/** Fish scales in a tin cup: thinner and drier than coins. */
export const scales = (): HitDef =>
  hit('scales', 4, (_v, rng) => {
    const x = seconds(0.5, RATE);
    const n = 5 + rng.int(4);
    for (let k = 0; k < n; k++) mixInto(x, modal(rng.range(2600, 4700), 0.14, RATE, [[1, 1, 0.07], [1.47, 0.6, 0.05], [2.26, 0.35, 0.03]], { soft: 0.06, rng }), at(k === 0 ? 0 : rng.next() ** 1.2 * 0.24), rng.range(0.3, 0.9));
    mixInto(x, modal(640, 0.24, RATE, [[1, 0.5, 0.1], [2.7, 0.3, 0.06]], { soft: 0.4, rng }), 0, 0.5);
    return done(x, 0.1, RATE, 30);
  });

export const scale1 = (): HitDef =>
  hit('scale', 5, (_v, rng) => {
    const x = modal(rng.range(3100, 4100), 0.2, RATE, [[1, 1, 0.1], [1.47, 0.6, 0.07], [2.26, 0.3, 0.04]], { soft: 0.08, rng });
    return done(x, 0.08, RATE, 30);
  });

/** Lid of the shop's old till. */
export const till = (): HitDef =>
  hit('till', 1, (_v, rng) => {
    const x = seconds(1.1, RATE);
    mixInto(x, modal(2093, 1, RATE, [[1, 1, 0.8], [2.76, 0.5, 0.35], [5.4, 0.25, 0.12]], { soft: 0.06, rng }), at(0.06), 0.8);
    mixInto(x, modal(2637, 1, RATE, [[1, 1, 0.7], [2.76, 0.4, 0.3]], { soft: 0.06, rng }), at(0.15), 0.6);
    mixInto(x, burst(0.05, rng, 'band', 1500, 0.8, 0.0005, 0.02, 0.8));
    mixInto(x, modal(210, 0.2, RATE, [[1, 1, 0.08], [2.4, 0.5, 0.05]], { soft: 0.5, rng }), 0, 0.8);
    return done(x, 0.12, RATE, 60);
  });

/** Judge's whistle with a pea in it. */
export const referee = (): HitDef =>
  hit('referee', 1, (_v, rng) => {
    const x = seconds(1.5, RATE);
    const blow = (t0: number, d: number) => {
      const y = tone({ hz: 2350, dur: d, rate: RATE, rng, tables: [cycle([1, 0.12, 0.2, 0.05], 2350, RATE)], amp: (t) => smooth(0, 0.02, t) * (1 - smooth(d - 0.05, d, t)) * (0.62 + 0.38 * Math.sin(TAU * 36 * t)), cents: (t) => 70 * Math.sin(TAU * 36 * t) - 180 * Math.exp(-t * 40) - 90 * smooth(d - 0.12, d, t), drift: 10 });
      const n = noise(y.length, rng);
      biquad(n, 'band', 2700, 1.6, RATE);
      shape(n, RATE, (t) => smooth(0, 0.02, t) * (1 - smooth(d - 0.05, d, t)));
      mixInto(y, n, 0, 0.32);
      mixInto(x, y, at(t0));
    };
    blow(0, 0.24);
    blow(0.36, 0.82);
    return done(x, 0.1, RATE, 60);
  });

/** Thirty people on the bank clap. */
export const applause = (): HitDef =>
  hit('applause', 1, (_v, rng) => {
    const dur = 4.2;
    const loud = points([[0, 0.2], [0.35, 1], [2.2, 0.85], [dur, 0]]);
    const ch = wide(() => {
      const x = seconds(dur + 0.1, RATE);
      for (let p = 0; p < 15; p++) {
        const hz = rng.range(760, 1500);
        const every = rng.range(0.19, 0.29);
        const far = rng.range(0.25, 1);
        for (let t = rng.next() * 0.5; t < dur; t += every * rng.range(0.9, 1.12)) mixInto(x, burst(0.05, rng, 'band', hz * rng.range(0.94, 1.06), 1.1, 0.0007, 0.024, 1), at(t), far * loud(t) * rng.range(0.6, 1));
      }
      return x;
    });
    return done(narrow(ch, 0.8), 0.11, RATE, 200);
  });

// ---------------------------------------------------------------- tackle

/** Line runs off the reel while the float flies. */
export const spool = (): HitDef =>
  hit('spool', 3, (_v, rng) => {
    const dur = 0.95;
    const x = noise(at(dur), rng);
    sweep(x, 'band', (t) => 3900 - 1700 * (t / dur), 1.4, RATE);
    shape(x, RATE, (t) => smooth(0, 0.05, t) * Math.exp(-t * 2.4) * (0.6 + 0.4 * Math.sin(TAU * (58 * t - 16 * t * t))));
    scale(x, 0.55);
    let t = 0.02;
    while (t < dur - 0.05) {
      mixInto(x, modal(2250 * rng.range(0.96, 1.05), 0.03, RATE, [[1, 1, 0.012], [1.8, 0.5, 0.008]], { soft: 0.05, rng }), at(t), 0.42 * Math.exp(-t * 1.7));
      t += 0.0165 + 0.022 * (t / dur) ** 2;
    }
    return done(x, 0.085, RATE, 60);
  });

/** The float sits down on the water. */
export const plop = (): HitDef =>
  hit('plop', 4, (_v, rng) => {
    const x = seconds(0.6, RATE);
    mixInto(x, drop(rng, 300 * rng.range(0.92, 1.1), 0.13, 1.5), at(0.012), 1);
    mixInto(x, drop(rng, 520 * rng.range(0.9, 1.1), 0.08, 1.2), at(0.05), 0.5);
    mixInto(x, spray(rng, 0.16, 2600), 0, 0.42);
    drizzle(x, rng, 0.1, 0.42, 6, 1250, 0.2);
    return done(x, 0.16, RATE, 50);
  });

/** A spinner or a piece of bread is lighter. */
export const plip = (): HitDef =>
  hit('plip', 4, (_v, rng) => {
    const x = seconds(0.35, RATE);
    mixInto(x, drop(rng, 760 * rng.range(0.9, 1.1), 0.07, 1.3), at(0.006), 1);
    mixInto(x, spray(rng, 0.07, 4200), 0, 0.3);
    drizzle(x, rng, 0.06, 0.22, 3, 1900, 0.16);
    return done(x, 0.1, RATE, 40);
  });

/** The float nods: somebody is tasting. */
export const nibble = (): HitDef =>
  hit('nibble', 4, (_v, rng) => {
    const x = seconds(0.32, RATE);
    const tap = (t: number, g: number) => {
      mixInto(x, modal(980 * rng.range(0.95, 1.06), 0.06, RATE, [[1, 1, 0.03], [2.7, 0.4, 0.016]], { soft: 0.4, rng }), at(t), g);
      mixInto(x, drop(rng, 1300, 0.04, 0.6), at(t + 0.008), g * 0.6);
    };
    tap(0, 1);
    tap(rng.range(0.08, 0.13), 0.7);
    return done(x, 0.085, RATE, 30);
  });

/** …and it is gone under. The one sound a fisherman wakes up to. */
export const bite = (): HitDef =>
  hit('bite', 3, (_v, rng) => {
    const x = seconds(0.75, RATE);
    mixInto(x, glide(0.2, RATE, (t) => 640 * Math.exp(-t * 7.5) + 120, (t) => (1 - Math.exp(-t * 700)) * Math.exp(-t * 17)), 0, 1);
    mixInto(x, glide(0.14, RATE, (t) => 190 * (1 + 2.4 * (t / 0.14) ** 1.7), (t) => (1 - Math.exp(-t * 500)) * Math.exp(-t * 20)), at(0.13), 0.9);
    mixInto(x, spray(rng, 0.14, 1700), 0, 0.3);
    drizzle(x, rng, 0.24, 0.6, 6, 620, 0.32);
    return done(x, 0.2, RATE, 60);
  });

/** The rod jerks up: air, a plucked line, water. */
export const strike = (): HitDef =>
  hit('strike', 3, (_v, rng) => {
    const x = seconds(0.8, RATE);
    const air = noise(at(0.24), rng);
    sweep(air, 'band', (t) => 700 + 3600 * smooth(0, 0.15, t) - 1700 * smooth(0.15, 0.24, t), 1.1, RATE);
    shape(air, RATE, (t) => Math.sin((Math.PI * t) / 0.24) ** 1.4);
    mixInto(x, air, 0, 0.8);
    const line = pluck({ hz: 392 * rng.range(0.96, 1.05), dur: 0.5, rate: RATE, t60: 0.5, t60hi: 0.13, pick: 0.1, bright: 4200, grit: 0.3, spread: 3, rng });
    mixInto(x, line, at(0.12), 0.75);
    mixInto(x, spray(rng, 0.34, 2100), at(0.12), 0.75);
    mixInto(x, drop(rng, 240, 0.14, 1.2), at(0.13), 0.7);
    return done(x, 0.17, RATE, 50);
  });

/** Struck into nothing: air and a wet sinker. */
export const empty = (): HitDef =>
  hit('empty', 3, (_v, rng) => {
    const x = seconds(0.6, RATE);
    const air = pinkNoise(at(0.3), rng);
    sweep(air, 'band', (t) => 420 + 2300 * smooth(0, 0.2, t), 1.2, RATE);
    shape(air, RATE, (t) => Math.sin((Math.PI * t) / 0.3) ** 1.3);
    mixInto(x, air, 0, 1);
    drizzle(x, rng, 0.2, 0.5, 5, 1500, 0.34);
    return done(x, 0.12, RATE, 40);
  });

/** Samples between two ticks so that `count` of them fill the loop exactly; `endless` spends a fifth of the length on its seam. */
const period = (dur: number, count: number): number => (dur * 0.8 * 32000) / count;

/** The brake of the reel gives line (loop). Rate follows the fish. */
export const drag = (): HitDef =>
  endless('drag', 1.2, 32000, 0.09, (n, rng) => {
    const x = seconds(n / 32000, 32000);
    const every = period(1.2, 44);
    for (let i = 0; i < n; i += every) {
      const g = 0.75 + 0.25 * rng.next();
      mixInto(x, modal(1980 * rng.range(0.985, 1.015), 0.03, 32000, [[1, 1, 0.016], [1.63, 0.75, 0.011], [2.9, 0.4, 0.007], [0.41, 0.5, 0.02]], { soft: 0.04, rng }), Math.round(i), g);
    }
    const air = noise(n, rng);
    biquad(air, 'band', 3400, 1.2, 32000);
    mixInto(x, air, 0, 0.07);
    return [x];
  });

/** Winding (loop): a softer pawl and the gears behind it. */
export const reel = (): HitDef =>
  endless('reel', 1.6, 32000, 0.07, (n, rng) => {
    const x = seconds(n / 32000, 32000);
    const every = period(1.6, 24);
    for (let i = 0, k = 0; i < n; i += every, k++) {
      const g = k % 4 === 0 ? 1 : 0.62 + 0.14 * rng.next();
      mixInto(x, modal(1240 * rng.range(0.98, 1.02), 0.04, 32000, [[1, 1, 0.022], [2.1, 0.55, 0.014], [3.6, 0.3, 0.008], [0.36, 0.7, 0.028]], { soft: 0.12, rng }), Math.round(i), g);
    }
    const gears = pinkNoise(n, rng);
    biquad(gears, 'band', 720, 1.6, 32000);
    shape(gears, 32000, (t) => 0.7 + 0.3 * Math.sin((TAU * t * 32000) / (every * 4)));
    mixInto(x, gears, 0, 0.42);
    return [x];
  });

/** Line about to part (loop): it sings, and the rod groans under it. Loudness and rate are the needle on the dial. */
export const strain = (): HitDef =>
  endless('strain', 2.2, 32000, 0.08, (n, rng) => {
    const dur = n / 32000;
    const sway = wander(dur, 0.16, rng);
    const x = tone({ hz: 587, dur, rate: 32000, rng, tables: [cycle([1, 0.5, 0.34, 0.12, 0.2, 0.06, 0.1], 587, 32000)], amp: (t) => 0.5 + 0.5 * sway(t), vibrato: { hz: 6.6, cents: 26, delay: 0, tremolo: 0.3 }, drift: 26 });
    scale(x, 0.5);
    // stick and slip of the wood
    let t = 0.01;
    while (t < dur - 0.06) {
      mixInto(x, modal(176 * rng.range(0.9, 1.15), 0.05, 32000, [[1, 1, 0.03], [2.4, 0.7, 0.02], [4.9, 0.4, 0.012], [7.7, 0.25, 0.008]], { soft: 0.2, rng }), at(t, 32000), rng.range(0.25, 0.7));
      t += rng.range(0.012, 0.05);
    }
    return [x];
  });

/** The line parts. */
export const snapped = (): HitDef =>
  hit('snapped', 2, (_v, rng) => {
    const x = seconds(1.1, RATE);
    mixInto(x, burst(0.03, rng, 'high', 2600, 0.7, 0.0002, 0.012, 1.8));
    mixInto(x, burst(0.08, rng, 'band', 1200, 0.7, 0.0003, 0.03, 1.4));
    const whip = tone({ hz: 520, dur: 0.6, rate: RATE, rng, tables: [cycle([1, 0.6, 0.5, 0.3, 0.2, 0.12], 520, RATE)], amp: (t) => (1 - Math.exp(-t * 900)) * Math.exp(-t * 9), cents: (t) => -2300 * smooth(0, 0.5, t) + 500 * Math.exp(-t * 30), vibrato: { hz: 21, cents: 60, delay: 0 } });
    mixInto(x, whip, 0, 0.62);
    const air = noise(at(0.4), rng);
    sweep(air, 'band', (t) => 3600 - 2900 * smooth(0, 0.36, t), 1.6, RATE);
    shape(air, RATE, (t) => Math.sin((Math.PI * t) / 0.4) ** 1.2);
    mixInto(x, air, at(0.04), 0.7);
    mixInto(x, spray(rng, 0.4, 1800), at(0.3), 0.5);
    mixInto(x, drop(rng, 260, 0.13, 1.3), at(0.32), 0.7);
    return done(x, 0.2, RATE, 70);
  });

/** Too slack: the hook lets go with a small wet kiss. */
export const slipped = (): HitDef =>
  hit('slipped', 3, (_v, rng) => {
    const x = seconds(0.7, RATE);
    mixInto(x, glide(0.11, RATE, (t) => 360 + 900 * (t / 0.11) ** 2, ad(0.002, 0.08)), 0, 0.8);
    mixInto(x, burst(0.02, rng, 'band', 2100, 0.8, 0.0003, 0.009, 0.8), at(0.09));
    mixInto(x, spray(rng, 0.3, 1900), at(0.16), 0.7);
    mixInto(x, drop(rng, 210, 0.16, 1.6), at(0.17), 0.8);
    drizzle(x, rng, 0.25, 0.55, 5, 900, 0.3);
    return done(x, 0.16, RATE, 50);
  });

/** A handful of groundbait rains on the water. */
export const crumbs = (): HitDef =>
  hit('crumbs', 3, (_v, rng) => {
    const ch = wide(() => {
      const x = seconds(1.2, RATE);
      const air = pinkNoise(at(0.22), rng);
      sweep(air, 'band', (t) => 500 + 1900 * (t / 0.22), 0.9, RATE);
      shape(air, RATE, (t) => Math.sin((Math.PI * t) / 0.22) ** 1.5);
      mixInto(x, air, 0, 0.5);
      for (let k = 0; k < 34; k++) mixInto(x, drop(rng, rng.range(900, 3000), rng.range(0.02, 0.05), 0.7), at(0.24 + rng.next() ** 1.5 * 0.6), rng.range(0.15, 0.7));
      return x;
    });
    return done(ch, 0.11, RATE, 60);
  });

// ---------------------------------------------------------------- fish

/** Tail beating the air above the water. */
export const flap = (): HitDef =>
  hit('flap', 4, (_v, rng) => {
    const x = seconds(0.75, RATE);
    let t = 0;
    const n = 5 + rng.int(3);
    for (let k = 0; k < n; k++) {
      const g = (k === 0 ? 0.7 : 1) * (1 - (0.7 * k) / n);
      mixInto(x, burst(0.05, rng, 'band', rng.range(700, 1150), 0.8, 0.0008, 0.024, 1.3), at(t), g);
      mixInto(x, spray(rng, 0.06, 3600), at(t + 0.004), g * 0.4);
      mixInto(x, drop(rng, rng.range(420, 700), 0.05, 0.8), at(t + 0.01), g * 0.3);
      t += rng.range(0.055, 0.1);
    }
    return done(x, 0.14, RATE, 40);
  });

/** Water runs off something just pulled out. */
export const dripping = (): HitDef =>
  hit('dripping', 3, (_v, rng) => {
    const ch = wide(() => {
      const x = seconds(1.6, RATE);
      const run = spray(rng, 0.7, 2900);
      mixInto(x, run, 0, 0.5);
      drizzle(x, rng, 0.05, 1.35, 20, 1050, 0.7);
      return x;
    });
    return done(ch, 0.1, RATE, 80);
  });

/** Kiss on the surface: something small took a fly. */
export const rise = (): HitDef =>
  hit('rise', 4, (_v, rng) => {
    const x = seconds(0.4, RATE);
    mixInto(x, glide(0.05, RATE, (t) => 820 - 5200 * t, ad(0.002, 0.04)), 0, 0.7);
    mixInto(x, drop(rng, rng.range(430, 640), 0.09, 1.2), at(0.035), 1);
    drizzle(x, rng, 0.1, 0.26, 2, 1500, 0.2);
    return done(x, 0.09, RATE, 30);
  });

// ---------------------------------------------------------------- those who live here

/** Several "kvák", each one sulkier. */
export const quack = (): HitDef =>
  hit('quack', 4, (v, rng) => {
    const n = [1, 2, 4, 3][v]!;
    const x = seconds(0.2 + n * 0.2, RATE);
    const pitch = rng.range(0.94, 1.08);
    for (let k = 0; k < n; k++) {
      const d = 0.15 * rng.range(0.9, 1.15);
      const y = voice(d, rng, {
        hz: (t) => pitch * (232 - 26 * k) * (1 + 0.16 * Math.sin((Math.PI * t) / d) - 0.2 * smooth(d * 0.6, d, t)), amp: (t) => smooth(0, 0.012, t) * (1 - smooth(d - 0.05, d, t)),
        tubes: [[(t) => 1050 + 260 * Math.sin((Math.PI * t) / d), 4, 1], [() => 2350, 5, 0.7], [() => 3300, 6, 0.3]], rough: 0.28, breath: 0.5, dry: 0.1,
      });
      mixInto(x, y, at(k * rng.range(0.17, 0.2)), 1 - k * 0.17);
    }
    warm([x], 1.8);
    return done(x, 0.13, RATE, 30);
  });

/** Wings that lift off the water. */
export const wings = (): HitDef =>
  hit('wings', 3, (_v, rng) => {
    const x = seconds(1.1, RATE);
    let t = 0;
    for (let k = 0; k < 9; k++) {
      const f = pinkNoise(at(0.07), rng);
      sweep(f, 'band', (u) => 900 - 5200 * u, 0.7, RATE);
      shape(f, RATE, (u) => Math.sin((Math.PI * u) / 0.07));
      mixInto(x, f, at(t), Math.sin((Math.PI * (k + 1.2)) / 11));
      t += 0.082 + 0.004 * k;
    }
    return done(x, 0.085, RATE, 60);
  });

/** The duck enjoys your bread. */
export const gulp = (): HitDef =>
  hit('gulp', 2, (_v, rng) => {
    const x = seconds(0.75, RATE);
    for (const [t, hz, g] of [[0, 1500, 0.6], [0.09, 1650, 0.7], [0.17, 1420, 0.6]] as const) {
      mixInto(x, burst(0.04, rng, 'band', hz, 1.2, 0.0006, 0.018, 1.2), at(t), g);
      mixInto(x, drop(rng, hz * 0.5, 0.05, 0.6), at(t + 0.01), g * 0.6);
    }
    mixInto(x, glide(0.16, RATE, (t) => 330 - 620 * t + 2600 * t * t, ad(0.008, 0.11)), at(0.36), 1);
    mixInto(x, glide(0.12, RATE, (t) => 210 + 900 * t, ad(0.006, 0.08)), at(0.47), 0.7);
    return done(x, 0.13, RATE, 40);
  });

/** Blue arrow over the water: one thin note, and it is away. */
export const kingfisher = (): HitDef =>
  hit('kingfisher', 2, (_v, rng) => {
    const x = seconds(0.9, RATE);
    let t = 0;
    for (let k = 0; k < 4; k++) {
      const d = 0.11 * rng.range(0.85, 1.1);
      mixInto(x, glide(d, RATE, (u) => (6900 - k * 120) * (1 - 0.13 * (u / d) ** 2), (u) => Math.sin((Math.PI * u) / d) ** 0.6), at(t), 1 - k * 0.17);
      t += d + 0.055;
    }
    return done(x, 0.05, RATE, 30);
  });

/** Heron: a door of an old shed. */
export const heron = (): HitDef =>
  hit('heron', 2, (_v, rng) => {
    const d = 0.52;
    const x = voice(d, rng, {
      hz: (t) => 168 * (1 + 0.18 * Math.sin((Math.PI * t) / d)), amp: (t) => smooth(0, 0.03, t) * (1 - smooth(d - 0.16, d, t)) * (0.62 + 0.38 * Math.sin(TAU * 43 * t)),
      tubes: [[(t) => 780 + 260 * Math.sin((Math.PI * t) / d), 3, 1], [() => 1750, 4, 0.8], [() => 2900, 4, 0.4]], rough: 0.5, breath: 1.3, dry: 0.1,
    });
    warm([x], 2.2);
    return done(x, 0.12, RATE, 40);
  });

/** Bats only squeak for those who still hear it. */
export const bat = (): HitDef =>
  hit('bat', 3, (_v, rng) => {
    const x = seconds(0.6, RATE);
    let t = 0;
    for (let k = 0; k < 9; k++) {
      mixInto(x, glide(0.012, RATE, (u) => 9800 - 260000 * u, (u) => Math.sin((Math.PI * u) / 0.012)), at(t), 0.4 + 0.6 * rng.next());
      t += 0.075 - k * 0.0062;
    }
    return done(x, 0.035, RATE, 20);
  });

/** Winter's only singer. */
export const crow = (): HitDef =>
  hit('crow', 3, (v, rng) => {
    const n = 2 + (v % 2);
    const x = seconds(n * 0.46 + 0.1, RATE);
    const pitch = rng.range(0.93, 1.07);
    for (let k = 0; k < n; k++) {
      const d = 0.27 * rng.range(0.92, 1.1);
      const y = voice(d, rng, {
        hz: (t) => pitch * 395 * (1 - 0.14 * (t / d)), amp: (t) => smooth(0, 0.02, t) * (1 - smooth(d - 0.09, d, t)),
        tubes: [[(t) => 1150 + 300 * Math.sin((Math.PI * t) / d), 3, 1], [() => 1900, 4, 0.7], [() => 3100, 5, 0.3]], rough: 0.5, breath: 1.1, dry: 0.08,
      });
      mixInto(x, y, at(k * rng.range(0.4, 0.45)), 1 - 0.12 * k);
    }
    warm([x], 2);
    return done(x, 0.08, RATE, 40);
  });

/** Mourek says his opinion. */
export const meow = (): HitDef =>
  hit('meow', 3, (v, rng) => {
    const d = [0.62, 0.42, 0.78][v]!;
    const top = [690, 760, 610][v]! * rng.range(0.97, 1.04);
    const x = voice(d, rng, {
      hz: points([[0, top * 0.78], [d * 0.28, top], [d * 0.6, top * 0.93], [d, top * 0.62]]), amp: (t) => smooth(0, 0.05, t) * (1 - 0.3 * smooth(d * 0.4, d * 0.8, t)) * (1 - smooth(d - 0.14, d, t)),
      // m – i – a – u
      tubes: [[points([[0, 330], [d * 0.18, 480], [d * 0.45, 980], [d, 430]]), 4, 1], [points([[0, 900], [d * 0.18, 2350], [d * 0.45, 1650], [d, 900]]), 5, 0.75], [() => 3300, 6, 0.24]], breath: 0.07, dry: 0.05,
    });
    lowpass1(x, 5200, RATE);
    return done(x, 0.12, RATE, 60);
  });

/** …and this is the other one. */
export const purr = (): HitDef =>
  hit('purr', 1, (_v, rng) => {
    const dur = 2.6;
    const x = brownNoise(at(dur), rng);
    const breath = (t: number) => (t % 1.3 < 0.62 ? 1 : 0.72);
    biquad(x, 'band', 190, 0.7, RATE);
    const snore = pinkNoise(at(dur), rng);
    biquad(snore, 'band', 540, 1, RATE);
    mixInto(x, snore, 0, 0.35);
    let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / RATE;
      ph += (24 + 2.2 * (breath(t) - 0.7)) / RATE;
      const k = ph % 1;
      x[i] = x[i]! * (Math.exp(-k * 5) * 1.3 + 0.12) * breath(t);
    }
    shape(x, RATE, (t) => smooth(0, 0.25, t) * (1 - smooth(dur - 0.6, dur, t)));
    return done(x, 0.16, RATE, 60);
  });

/** Brekeke! */
export const vodnik = (): HitDef =>
  hit('vodnik', 2, (v, rng) => {
    const x = seconds(1.5, RATE);
    let t = 0;
    const croak = (len: number, hz: number, g: number) => {
      const pulses = Math.round(len / 0.026);
      for (let k = 0; k < pulses; k++) mixInto(x, modal(hz * (1 + 0.1 * Math.sin((Math.PI * k) / pulses)), 0.05, RATE, [[1, 1, 0.03], [1.94, 0.8, 0.022], [2.95, 0.55, 0.016], [4.2, 0.3, 0.01]], { soft: 0.35, rng }), at(t + k * 0.026), g * Math.sin((Math.PI * (k + 1)) / (pulses + 1)) ** 0.5);
      t += len;
    };
    croak(0.22, 330 + v * 24, 0.8);
    t += 0.07;
    croak(0.13, 420, 0.95);
    t += 0.06;
    croak(0.4, 372, 1);
    drizzle(x, rng, 0.9, 1.35, 5, 420, 0.5);
    warm([x], 1.7);
    return done(x, 0.13, RATE, 60);
  });

/** Bell of the drowned chapel, heard through ten metres of water. */
export const chapel = (): HitDef =>
  hit('chapel', 1, (_v, rng) => {
    const ch = wide((k) => {
      const x = modal(146.8 * (k ? 1.0015 : 1), 7, 22050, [[0.5, 0.8, 6.5], [1, 1, 5], [1.19, 0.7, 3.6], [1.5, 0.35, 2.6], [2, 0.6, 2.4], [2.52, 0.2, 1.1], [3.01, 0.14, 0.8]], { soft: 2.4, rng });
      const y = lowpass1(x, 900, 22050);
      for (let i = 0; i < 9; i++) {
        const t = rng.range(0.4, 4);
        const len = rng.range(0.05, 0.12);
        const hz = rng.range(260, 620);
        mixInto(y, glide(len, 22050, (u) => hz * (1 + 0.9 * (u / len)), (u) => Math.sin((Math.PI * u) / len)), at(t, 22050), 0.05);
      }
      return y;
    });
    return done(ch, 0.17, 22050, 900);
  });

// ---------------------------------------------------------------- air

/** Old mill (loop): four paddles a turn, wet wood, a groaning shaft. */
export const mill = (): HitDef =>
  endless('mill', 8, 22050, 0.06, (n, rng) =>
    wide(() => {
      const dur = n / 22050;
      const x = seconds(dur, 22050);
      const water = pinkNoise(n, rng);
      biquad(water, 'band', 620, 0.6, 22050);
      shape(water, 22050, (t) => 0.42 + 0.58 * Math.max(0, Math.sin(TAU * t)) ** 2);
      mixInto(x, water, 0, 0.5);
      for (let k = 0; k < Math.floor(dur); k++) {
        const t = k + 0.22 + rng.range(-0.03, 0.03);
        if (t > dur - 0.5) break;
        mixInto(x, modal(212 * rng.range(0.94, 1.06), 0.24, 22050, [[1, 1, 0.09], [2.3, 0.5, 0.05], [3.8, 0.25, 0.03]], { soft: 1.2, rng }), at(t, 22050), rng.range(0.3, 0.55));
        if (k % 3 !== 1) continue;
        const d = 0.42;
        const groan = tone({ hz: 236, dur: d, rate: 22050, rng, tables: [cycle(sawLevels(16, 9, 1), 236, 22050)], amp: (u) => Math.max(0, Math.sin((Math.PI * u) / d)) ** 1.4, cents: (u) => 340 * Math.sin((Math.PI * u) / d), vibrato: { hz: 19, cents: 40, delay: 0, tremolo: 0.5 } });
        biquad(groan, 'band', 820, 1.4, 22050);
        mixInto(x, groan, at(Math.min(t + 0.3, dur - d - 0.02), 22050), 0.4);
      }
      return x;
    }),
  );

/** Reeds rubbing against each other (loop). */
export const reeds = (): HitDef =>
  endless('reeds', 7, 32000, 0.05, (n, rng) =>
    wide(() => {
      const g = wander(n / 32000, 0.7, rng);
      const f = wander(n / 32000, 0.05, rng);
      const x = noise(n, rng);
      sweep(x, 'band', (t) => 2300 + 2100 * g(t), 0.6, 32000);
      shape(x, 32000, (t) => (0.12 + 0.88 * g(t) ** 2) * (0.6 + 0.4 * f(t)));
      return highpass1(x, 900, 32000);
    }),
  );

/** Under water (loop): the low hush of the pump and slow bubbles. */
export const deep = (): HitDef =>
  endless('deep', 8, 22050, 0.07, (n, rng) =>
    wide(() => {
      const x = brownNoise(n, rng);
      lowpass1(x, 420, 22050);
      const slow = wander(n / 22050, 1.1, rng);
      shape(x, 22050, (t) => 0.6 + 0.4 * slow(t));
      for (let t = 0.2; t < n / 22050 - 0.5; t += rng.range(0.25, 1.2)) {
        const m = 1 + rng.int(4);
        for (let k = 0; k < m; k++) {
          const len = rng.range(0.05, 0.12);
          const hz = rng.range(300, 900);
          mixInto(x, glide(len, 22050, (u) => hz * (1 + 0.8 * (u / len)), (u) => Math.sin((Math.PI * u) / len) ** 1.3), at(t + k * rng.range(0.03, 0.09), 22050), rng.range(0.05, 0.2));
        }
      }
      return x;
    }),
  );
