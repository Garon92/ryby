/** Title and diary: grandfather's waltz. Its first notes (3 4 5 8) come back at every water. G major. */
import { arp, bass, comp, drums, hold, mel, part, section, tremolo, type Chord, type Song } from '../../kit/game/audio/score.ts';

export const THEME =
  'b4:1.5 c5 d5:1 | g5:2 d5:1 | c5:1.5 b4 c5:1 | f#5:2 e5:1 | a4:1.5 b4 c5:1 | f#5:1.5 e5 d5:1 | b4:1.5 c5 d5:1 | b4:3 | ' +
  'b4:1.5 c5 d5:1 | g5:1.5 a5 g5:1 | e5:1.5 f#5 g5:1 | c6:3 | b5:1.5 a5 g5:1 | a5:1 f#5:1 d5:1 | g5:3 | .:3';
export const THIRDS =
  'g4:1.5 a4 b4:1 | b4:2 b4:1 | a4:1.5 g4 a4:1 | c5:2 c5:1 | f#4:1.5 g4 a4:1 | a4:1.5 c5 a4:1 | g4:1.5 a4 b4:1 | g4:3 | ' +
  'g4:1.5 a4 b4:1 | b4:1.5 c5 b4:1 | c5:1.5 d5 e5:1 | eb5:3 | d5:1.5 c5 b4:1 | c5:1 c5:1 a4:1 | b4:3 | .:3';
export const CHORDS = 'G | G | D7 | D7 | D7 | D7 | G | G | G | G7 | C | Cm | G/D | D7 | G | G D7';
const LOW = 'g4:3 | b4:3 | a4:3 | c5:2 a4:1 | f#4:3 | a4:2 c5:1 | b4:3 | g4:1 a4:1 b4:1 | d5:3 | b4:2 d5:1 | c5:3 | eb5:2 c5:1 | d5:3 | c5:2 a4:1 | b4:1 a4:1 g4:1 | b4:1 .:2';

const M = { meter: 3 };
const low = (c: Chord[], p = '1 . . 5 . .') => part('bass', bass(c, p, { low: 31, gate: 0.8, vel: 0.78 }));
const pah = (c: Chord[], vel = 0.5) => part('guitar', comp(c, '. x o', { center: 60, voices: 4, step: 1, vel, strum: 11, hold: 0.7 }));
const brush = (c: Chord[], fill = 'x...x...x.x.') => drums(c, { brush: 'o...x...x...' }, { meter: 3, last: { brush: fill } });

export const VALCIK: Song = {
  id: 'menu', bpm: 126, gain: 1.05,
  channels: {
    lead: { inst: 'accordion', gain: 0.42, pan: -0.12, send: 0.28 },
    second: { inst: 'clarinet', gain: 0.4, pan: 0.24, send: 0.28 },
    whistle: { inst: 'whistle', gain: 0.36, pan: 0.3, send: 0.45 },
    mando: { inst: 'mandolin', gain: 0.4, pan: -0.3, send: 0.3 },
    guitar: { inst: 'guitar', gain: 0.5, pan: 0.12, send: 0.2 },
    reeds: { inst: 'accordion', gain: 0.17, pan: -0.2, send: 0.25 },
    bass: { inst: 'bass', gain: 0.92, send: 0.08 },
    glock: { inst: 'glock', gain: 0.18, pan: 0.38, send: 0.45 },
    brush: { inst: 'brush', gain: 0.26, pan: 0.1, send: 0.2, drum: true },
  },
  sections: {
    intro: section(3, 'G | Em | Am7 | D7', (c) => [
      part('guitar', arp(c, '0 1 2 3 2 1', { center: 60, voices: 4, vel: 0.52 })), low(c, '1 . .'),
      part('whistle', mel('.:3 | .:3 | .:1 e5 g5 a5:1 | f#5:2 d5:1', { ...M, vel: 0.5 })),
    ]),
    A: section(3, CHORDS, (c) => [
      part('lead', mel(THEME, { ...M, vel: 0.8 })), part('second', mel(LOW, { ...M, vel: 0.5 })), low(c), pah(c), ...brush(c),
    ]),
    B: section(3, 'C | C | G | G | D7 | D7 | G | G7 | C | C | G | E7 | A7 | D7 | G | D7', (c) => [
      part('second', mel('e5:1.5 f5 g5:1 | c6:2 g5:1 | b5:1.5 a5 g5:1 | d5:3 | c5:1.5 d5 e5:1 | f#5:1.5 g5 a5:1 | b5:1 a5:1 g5:1 | f5:3 | e5:1.5 f5 g5:1 | c6:1.5 b5 c6:1 | d6:2 b5:1 | g#5:1.5 a5 b5:1 | c#6:1 b5:1 a5:1 | c6:1 a5:1 f#5:1 | g5:3 | .:1 d5:1 c5:1', { ...M, vel: 0.76 })),
      part('guitar', arp(c, '0 2 1 3 2 1', { center: 60, voices: 4, vel: 0.48 })), low(c, '1 . . 1 . 5'),
      part('reeds', hold(c, { center: 62, voices: 3, vel: 0.55 }), (n) => n > 0),
      part('glock', mel('.:3 | .:1 g6 e6 c6:1 | .:3 | .:1 d6 b5 g5:1 | .:3 | .:1 a5 c6 f#6:1 | .:3 | .:1 d6 b5 g5:1 | .:3 | .:1 g6 e6 c6:1 | .:3 | .:3 | .:3 | .:3 | .:1 d6 g6 b6:1 | .:3', { ...M, vel: 0.55 })),
      ...brush(c, 'o...x...xxx.'),
    ]),
    A2: section(3, CHORDS, (c) => [
      part('lead', mel(THIRDS, { ...M, vel: 0.68 })), part('whistle', mel(THEME, { ...M, vel: 0.78, up: 12 })),
      part('second', mel(LOW, { ...M, vel: 0.55 })), low(c), pah(c, 0.56), ...brush(c, 'x...x.x.x...'),
      part('mando', arp(c, '. . 2 3 2 1', { center: 67, voices: 4, vel: 0.36 })),
    ]),
    // a cloud goes over the pond
    C: section(3, 'Em | Em | B7 | B7 | B7 | B7 | Em | Em | Am | Am | Em | Em | F#7 | B7 | Em | D7', (c) => [
      part('mando', tremolo(mel('g4:1.5 a4 b4:1 | e5:2 b4:1 | a4:1.5 g4 a4:1 | d#5:3 | f#4:1.5 g4 a4:1 | d#5:2 c5:1 | b4:1.5 a4 g4:1 | e4:3 | c5:1.5 d5 e5:1 | a5:2 e5:1 | g5:1.5 f#5 e5:1 | b4:3 | a#4:1.5 c#5 e5:1 | d#5:1 c5:1 a4:1 | g4:1.5 f#4 e4:1 | .:1 d5:1 c5:1', { ...M, vel: 0.72 }), 0.125, 1.6)),
      part('guitar', arp(c, '0 1 2 3 2 1', { center: 57, voices: 4, vel: 0.46 })), low(c, '1 . .'),
      part('reeds', hold(c, { center: 59, voices: 3, vel: 0.5 })),
      part('second', mel('.:3 | .:1 g5:1 f#5:1 | .:3 | .:1 f#5:1 a5:1 | .:3 | .:3 | .:3 | .:1 g5 f#5 e5:1 | .:3 | .:1 c6:1 b5:1 | .:3 | .:1 g5:1 e5:1 | .:3 | .:3 | .:3 | .:3', { ...M, vel: 0.46 })),
      ...drums(c, { brush: '....o...o...' }, { meter: 3 }),
    ]),
    // everybody together
    A3: section(3, CHORDS, (c) => [
      part('lead', mel(THEME, { ...M, vel: 0.84 })), part('second', mel(THIRDS, { ...M, vel: 0.62 })), low(c), pah(c, 0.58), ...brush(c, 'x.x.x.x.x...'),
      part('mando', arp(c, '3 2 1 2 3 2', { center: 67, voices: 4, vel: 0.36 })),
      part('glock', mel('.:3 | .:2 d6 g6 | .:3 | .:2 a5 f#6 | .:3 | .:2 c6 a5 | .:3 | .:1 g5 b5 d6:1 | .:3 | .:2 d6 f6 | .:3 | .:1 eb6 c6 g5:1 | .:3 | .:3 | .:1 g6 d6 b5:1 | .:3', { ...M, vel: 0.5 })),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A3'], loop: 0,
};
