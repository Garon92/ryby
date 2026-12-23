/** Races and duels: a polka that cannot sit still. C, with a trio in F. */
import { arp, bass, comp, drums, mel, part, section, shift, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'C | G7 | G7 | C | C C7 | F Fm | C/G G7 | C';
const tune =
  'e5:.75 f5:.25 g5 c6 b5 a5 g5:1 | f5:.75 g5:.25 a5 g5 f5 d5 b4:1 | d5:.75 e5:.25 f5 g5 a5 g5 f5:1 | e5 g5 c6 g5 e5:1 .:1 | ' +
  'e5:.75 f5:.25 g5 c6 bb5 a5 g5:1 | a5:.75 g5:.25 a5 c6 ab5 c6 f6:1 | e6 c6 g5 e5 f5 g5 a5 b5 | c6:1 g5:1 c6:1 .:1';
const under =
  'c5:.75 d5:.25 e5 e5 d5 c5 e5:1 | d5:.75 e5:.25 f5 d5 d5 b4 g4:1 | b4:.75 c5:.25 d5 e5 f5 d5 d5:1 | c5 e5 e5 e5 c5:1 .:1 | ' +
  'c5:.75 d5:.25 e5 g5 g5 e5 e5:1 | c5:.75 c5:.25 f5 a5 f5 ab5 c6:1 | c6 g5 e5 c5 d5 d5 f5 f5 | e5:1 f5:1 e5:1 .:1';

const oom = (c: Chord[]) => part('tuba', bass(c, '1 1 5 5', { low: 31, gate: 0.4, vel: 0.84 }));
const pah = (c: Chord[], vel = 0.56) => part('pah', comp(c, '.x.x.x.x', { center: 64, voices: 3, vel, hold: 0.3 }));
const beat = (c: Chord[], fill = 'xxx.xxx.x.x.X...') => drums(c, { drum: 'x...x...x...x...', snare: '..x...x...x...xo', tamb: '..o...o...o...o.' }, { last: { drum: 'x...x...x...x...', snare: fill, tamb: '..o...o...o.....' } });

export const POLKA: Song = {
  id: 'race', bpm: 122, gain: 1.02,
  channels: {
    lead: { inst: 'accordion', gain: 0.45, pan: -0.1, send: 0.22 },
    second: { inst: 'clarinet', gain: 0.4, pan: 0.25, send: 0.22 },
    banjo: { inst: 'banjo', gain: 0.44, pan: 0.34, send: 0.15 },
    pah: { inst: 'accordion', gain: 0.24, pan: 0.16, send: 0.15 },
    tuba: { inst: 'tuba', gain: 0.46, send: 0.12 },
    glock: { inst: 'glock', gain: 0.22, pan: 0.36, send: 0.3, from: 0.6 },
    drum: { inst: 'cajon', gain: 0.6, send: 0.14, drum: true },
    snare: { inst: 'brush', gain: 0.42, pan: -0.06, send: 0.18, drum: true },
    tamb: { inst: 'tambourine', gain: 0.14, pan: 0.2, send: 0.18, drum: true, from: 0.6 },
    fiddle: { inst: 'spiccato', gain: 0.28, pan: -0.3, send: 0.24, from: 0.85 },
  },
  sections: {
    intro: section(4, 'G7 | G7', (c) => [oom(c), pah(c), ...beat(c), part('lead', mel('b5 a5 g5 f5 e5 d5 c5 b4 | g4:1 b4:1 d5:1 g5:1', { vel: 0.8, gate: 0.6 }))]),
    A: section(4, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.84, gate: 0.8 })), part('second', mel(under, { vel: 0.6, gate: 0.8 }), (n) => n % 2 === 0), oom(c), pah(c), ...beat(c),
      part('fiddle', comp(c, 'xxxxxxxx', { center: 60, voices: 3, vel: 0.5, hold: 0.3 })),
    ]),
    // the banjo tells how big it was
    B: section(4, 'Am | E7 | E7 | Am | Dm | Am | B7 | E7 G7', (c) => [
      part('second', mel('a4:.75 b4:.25 c5 e5 a5 e5 c5:1 | b4:.75 c5:.25 d5 e5 g#5 e5 d5:1 | e5:.75 f5:.25 e5 d5 b4 g#4 e4:1 | a4 c5 e5 c5 a4:1 .:1 | d5:.75 e5:.25 f5 a5 d6 a5 f5:1 | e5:.75 d#5:.25 e5 a5 c6 a5 e5:1 | d#5 f#5 a5 f#5 d#5 b4 a4 f#4 | g#4:1 b4:1 g5:1 f5:1', { vel: 0.8, gate: 0.75 })),
      part('banjo', arp(c, '0 2 1 3 2 1 3 2 0 2 1 3 2 1 2 1', { center: 64, voices: 4, step: 0.25, vel: 0.46 })), oom(c), ...beat(c, 'x...x...xxx.xxx.'),
      part('fiddle', comp(c, 'x.x.x.x.', { center: 60, voices: 3, vel: 0.5, hold: 0.3 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.86, gate: 0.8 })), part('second', mel(under, { vel: 0.64, gate: 0.8 })), oom(c), pah(c), ...beat(c, 'xoxoxoxoX.X.X...'),
      part('glock', shift(mel(tune, { vel: 0.5 }), 12)), part('banjo', arp(c, '3 . 2 . 1 . 2 .', { center: 67, voices: 4, vel: 0.42 })),
      part('fiddle', comp(c, 'xxxxxxxx', { center: 60, voices: 3, vel: 0.5, hold: 0.3 })),
    ]),
    trio: section(4, 'F | C7 | C7 | F | F F7 | Bb Bbm | F/C C7 | F G7', (c) => [
      part('lead', mel('a5:2 c6:1 a5:1 | g5:3 .:1 | bb5:2 g5:1 e5:1 | f5:3 .:1 | a5:2 c6:1 eb6:1 | d6:2 db6:1 bb5:1 | c6:1 a5:1 g5:1 e5:1 | f5:2 b4:1 d5:1', { vel: 0.76 })),
      part('second', mel('.:4 | .:1 e5 g5 bb5 g5 e5:1 | .:4 | .:1 c5 f5 a5 f5 c5:1 | .:4 | .:4 | .:4 | .:4', { vel: 0.56, gate: 0.6 })),
      part('banjo', arp(c, '0 1 2 3 2 1 2 1', { center: 64, voices: 4, vel: 0.44 })), oom(c), ...beat(c),
      part('glock', mel('.:3 f6 c6 | .:3 e6 c6 | .:3 g6 e6 | .:3 c6 a5 | .:4 | .:4 | .:4 | .:4', { vel: 0.5 })),
      part('fiddle', comp(c, 'x.xxx.xx', { center: 60, voices: 3, vel: 0.5, hold: 0.3 })),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'trio', 'A2', 'B'], loop: 1,
};
