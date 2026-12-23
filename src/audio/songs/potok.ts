/** Potok: up in the hills. A whistle with a raised fourth, a mandolin that jumps from stone to stone. D. */
import { arp, bass, comp, drums, hold, mel, part, section, shift, tremolo, type Chord, type Song } from '../../kit/game/audio/score.ts';
import { band, inFour } from './fight.ts';

const chordsA = 'D | E | D | A | D | E | A | D';
const tune = 'f#5 g#5 a5:1 d6:1 a5:1 | g#5 a5 b5:1 g#5:1 e5:1 | f#5 g#5 a5:1 d6 c#6 a5:1 | e5:1 c#5:1 a4:2 | f#5 g#5 a5:1 d6:1 f#6:1 | e6 d6 b5:1 g#5:1 b5:1 | c#6 b5 a5:1 e5 f#5 g#5:1 | f#5 e5 d5:3';

const low = (c: Chord[], p = '1 . 5 .') => {
  const line = bass(c, p, { low: 33, gate: 0.6, vel: 0.74 });
  return [part('bass', line), part('pluck', shift(line, 12))];
};
const chop = (c: Chord[], vel = 0.42) => part('chop', comp(c, '.x.x.xox', { center: 64, voices: 3, vel, strum: 8, hold: 0.3 }));
const hop = (c: Chord[]) => drums(c, { block: 'x.....o...x.....' }, { last: { block: 'x.....o.x.x.xx..' } });

export const POTOK: Song = {
  id: 'potok', bpm: 104, gain: 1.05,
  channels: {
    lead: { inst: 'whistle', gain: 0.4, pan: 0.16, send: 0.42 },
    mando: { inst: 'mandolin', gain: 0.42, pan: -0.22, send: 0.25 },
    chop: { inst: 'guitar', gain: 0.42, pan: 0.26, send: 0.15 },
    pipe: { inst: 'ocarina', gain: 0.46, pan: -0.05, send: 0.55 },
    drone: { inst: 'strings', gain: 0.14, send: 0.4 },
    bass: { inst: 'bass', gain: 0.86, send: 0.08 },
    pluck: { inst: 'pizz', gain: 0.46, pan: -0.08, send: 0.2 },
    block: { inst: 'woodblock', gain: 0.16, pan: 0.42, send: 0.35, drum: true },
    ...band('mandolin'),
  },
  sections: {
    A: section(4, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.74 })), part('mando', arp(c, '0 2 1 2 3 2 1 2', { center: 64, voices: 4, vel: 0.46 })), chop(c), low(c), ...hop(c), ...inFour(c, 67),
    ]),
    // the shepherd's song
    B: section(4, 'Bm | A | G | D | Bm | A | Em A7 | D', (c) => [
      part('mando', tremolo(mel('b4:1.5 c#5 d5:1 f#5:1 | e5:1.5 d5 c#5:2 | d5:1.5 e5 g5:1 b5:1 | a5:3 .:1 | b5:1 a5 f#5 d5:1 f#5:1 | e5:1 c#5 e5 a5:2 | g5:1 e5:1 c#5:1 e5:1 | d5:3 .:1', { vel: 0.74 }), 0.125, 1.4)),
      part('chop', comp(c, 'x.ox.ox.', { center: 60, voices: 4, vel: 0.44, strum: 12, hold: 0.8 })), low(c, '1 . . 5'), ...inFour(c, 67),
      part('lead', mel('.:4 | .:3 e6 c#6 | .:4 | .:3 a5 d6 | .:4 | .:4 | .:4 | .:1 a5 d6 f#6:1 .:1', { vel: 0.42 })),
    ]),
    // a pipe up on the ridge, and its echo
    C: section(4, 'D5 | D5 | C | D5 | D5 | D5 | C | A', (c) => [
      part('pipe', mel('a5:3 d6 a5 | f#5:1 a5 f#5 d5:2 | g5:1.5 e5 c5:2 | d5:4 | a5:2 d6:1 f#6:1 | e6 d6 a5:3 | g5 a5 g5 e5 c5:2 | e5:4', { vel: 0.72 })),
      part('drone', hold(c, { center: 57, voices: 3, vel: 0.5 })), low(c, '1 . . . . . . .'),
      part('mando', arp(c, '. . . . . . 2 3', { center: 72, voices: 3, vel: 0.36 })), ...inFour(c, 67),
    ]),
    A2: section(4, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.76 })), part('pipe', mel('a4:2 d5:2 | b4:2 e5:2 | a4:2 f#5:2 | e5:2 c#5:2 | a4:2 d5:2 | b4:2 d5:2 | c#5:2 b4:2 | a4:3 .:1', { vel: 0.46 })),
      part('mando', arp(c, '3 2 1 2 0 1 2 3', { center: 67, voices: 4, vel: 0.44 })), chop(c, 0.46), low(c, '1 5 1 5'), ...hop(c), ...inFour(c, 67),
    ]),
  },
  form: ['C', 'A', 'B', 'A2', 'C', 'B', 'A'], loop: 0,
};
