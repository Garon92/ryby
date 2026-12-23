/** Rybník: an afternoon with nothing to do. A guitar picks, a clarinet hums the waltz in D. */
import { arp, bass, comp, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';
import { band, inFour } from './fight.ts';

const chordsA = 'D | G | D/F# | A7 | Bm | G | Em7 A7 | D';
const tune = 'f#4:1.5 g4 a4:1 d5:1 | c#5 b4:2.5 .:1 | a4:1.5 b4 a4:1 f#4:1 | e4:3 .:1 | f#4:1 g4 a4 d5:1 f#5:1 | e5:1 d5:1 b4:2 | g4:1 b4:1 c#5:1 e5:1 | d5:3 .:1';

const low = (c: Chord[], p = '1 . 5 .') => part('bass', bass(c, p, { low: 31, gate: 0.95, vel: 0.72 }));
const pick = (c: Chord[], vel = 0.5) => part('guitar', arp(c, '0 2 1 3 0 2 1 2', { center: 57, voices: 4, vel }));

export const RYBNIK: Song = {
  id: 'rybnik', bpm: 86, swing: 0.54, gain: 1.26,
  channels: {
    lead: { inst: 'clarinet', gain: 0.4, pan: 0.12, send: 0.38 },
    solo: { inst: 'guitar', gain: 0.5, pan: 0.18, send: 0.34 },
    harp: { inst: 'harmonica', gain: 0.32, pan: -0.15, send: 0.45 },
    guitar: { inst: 'guitar', gain: 0.6, pan: -0.24, send: 0.22 },
    far: { inst: 'whistle', gain: 0.15, pan: 0.6, send: 0.85 },
    bass: { inst: 'bass', gain: 0.86, send: 0.08 },
    ...band('banjo'),
  },
  sections: {
    A: section(4, chordsA, (c) => [part('lead', mel(tune, { vel: 0.72 })), pick(c), low(c), ...inFour(c)]),
    B: section(4, 'G | D/F# | Em7 | A7 | G | D/F# | E7 | A7', (c) => [
      part('solo', mel('b4 d5 g5:1 f#5 d5 b4:1 | a4 d5 f#5:1 e5 d5 a4:1 | g4 b4 e5:1 d5 b4 g4:1 | c#5:1 e5:1 a5:2 | b4 d5 g5:1 a5 g5 d5:1 | f#5:1.5 e5 d5:2 | g#4 b4 e5:1 d5 b4 g#4:1 | a4:1 c#5:1 e5:1 g5:1', { vel: 0.74, gate: 1.3 })),
      part('guitar', comp(c, 'x..o..o.', { center: 57, voices: 4, vel: 0.42, strum: 16 })), low(c, '1 . . 5'), ...inFour(c),
      part('lead', mel('.:4 | .:4 | .:4 | .:2 e4:1 g4:1 | b4:4 | a4:4 | g#4:4 | g4:2 e4:2', { vel: 0.42 }), (n) => n > 0),
    ]),
    // the pond itself has the word
    klid: section(4, 'D | D | G | G | D | D | A7 | A7', (c) => [
      part('guitar', arp(c, '0 . 2 . 1 . 3 . 0 . 2 3 . 2 1 .', { center: 57, voices: 4, vel: 0.44 })), low(c, '1 . . . . . . .'), ...inFour(c),
      part('far', mel('.:4 | .:4 | .:4 | .:1 f#5:1.5 g5 a5:1 | d6:3 .:1 | .:4 | .:1 c#6:1 b5:1 a5:1 | .:4', { vel: 0.7 })),
    ]),
    C: section(4, 'Bm | F#m | G | D | Bm | F#m | Em7 | A7sus4 A7', (c) => [
      part('harp', mel('d5:3 c#5 b4 | c#5:3 .:1 | b4:2 a4:1 g4:1 | f#4:1 a4:3 | b4 c#5 d5:2 f#5:1 | e5:1 c#5:3 | b4:1.5 d5 g5:2 | e5:2 c#5:2', { vel: 0.7 })),
      pick(c, 0.46), low(c, '1 . . 5'), ...inFour(c),
    ]),
    A2: section(4, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.74 })), part('harp', mel('.:4 | .:2 d5:1 g5:1 | f#5:3 .:1 | .:2 c#5:1 e5:1 | d5:3 .:1 | .:4 | e5:2 g5:2 | f#5:3 .:1', { vel: 0.5 })),
      part('guitar', comp(c, 'x.ox.oxo', { center: 57, voices: 4, vel: 0.46, strum: 13, hold: 0.9 })), low(c, '1 . 5 a'), ...inFour(c),
    ]),
  },
  form: ['klid', 'A', 'B', 'klid', 'C', 'A2', 'B'], loop: 0,
};
