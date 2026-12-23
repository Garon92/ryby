/** Řeka: it flows in six, a harp under a flute. In the middle it remembers which river it wants to be (Smetana did too). */
import { arp, bass, hold, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';
import { band, inThree } from './fight.ts';

const M = { meter: 3 };
const low = (c: Chord[], p = '1 . . 5 . .') => part('bass', bass(c, p, { low: 31, gate: 0.95, vel: 0.7 }));
const flow = (c: Chord[], p = '0 1 2 3 4 3', vel = 0.5) => part('harp', arp(c, p, { center: 60, voices: 4, vel, hold: 1.4 }));
const bed = (c: Chord[], vel = 0.45) => part('strings', hold(c, { center: 61, voices: 3, vel }));

export const REKA: Song = {
  id: 'reka', bpm: 106, gain: 1.05,
  channels: {
    lead: { inst: 'flute', gain: 0.46, pan: 0.14, send: 0.42 },
    harp: { inst: 'harp', gain: 0.52, pan: -0.2, send: 0.35 },
    strings: { inst: 'strings', gain: 0.2, send: 0.4 },
    song: { inst: 'strings', gain: 0.34, pan: 0.05, send: 0.42 },
    bass: { inst: 'bass', gain: 0.95, send: 0.1 },
    ...band('mandolin'),
  },
  sections: {
    pramen: section(3, 'G | G | Em | Em | C | C | D7sus4 | D7', (c) => [
      flow(c, '0 1 2 3 4 5'), low(c, '1 . . . . .'), ...inThree(c),
      part('lead', mel('.:3 | .:3 | .:3 | .:3 | .:3 | .:1 g5:1 a5:1 | d6:3 | c6:2 a5:1', { ...M, vel: 0.5 })),
    ]),
    A: section(3, 'G | D/F# | Em | C | G/B | C | D7sus4 | D7 | G | D/F# | Em | C | Am7 | D7 | G | G', (c) => [
      part('lead', mel('b4:1 c5:1 d5:1 | a5:3 | g5:1 f#5:1 e5:1 | g5:2 e5:1 | d5:1 e5:1 d5:1 | c5:2 e5:1 | d5:3 | .:3 | b4:1 c5:1 d5:1 | a5:2 b5:1 | b5:1 g5:1 e5:1 | c6:3 | b5:1 a5:1 g5:1 | f#5:1 a5:1 c6:1 | b5:3 | .:2.5 b4', { ...M, vel: 0.74 })),
      flow(c), bed(c), low(c), ...inThree(c),
    ]),
    vltava: section(3, 'Em | Em | Am | Em | D | G | B7 | Em | Em | Em | C | G | Am7 | D7 | G | D7', (c) => [
      part('song', mel('e5:1 f#5 g5:1 a5 | b5:1.5 b5:1.5 | c6:1.5 c6:1.5 | b5:2.5 b5 | a5:1.5 a5:1 b5 | g5:1.5 g5:1.5 | f#5:1.5 f#5:1 g5 | e5:2.5 b4 | e5:1 f#5 g5:1 a5 | b5:1.5 b5:1.5 | c6:1.5 c6:1.5 | b5:2.5 b5 | a5:1.5 a5:1 b5 | c6:1.5 a5:1.5 | g5:3 | .:3', { ...M, vel: 0.72 })),
      flow(c, '0 2 1 3 2 1', 0.52), low(c, '1 . . 1 . 5'), ...inThree(c),
      part('lead', mel('.:3 | .:3 | .:3 | .:1.5 e6 d6 b5 | .:3 | .:1.5 b5 d6 g6 | .:3 | .:3 | .:3 | .:3 | .:3 | .:1.5 d6 b5 g5 | .:3 | .:3 | .:1 b5 d6 g6:1 | f#6:1 d6:1 a5:1', { ...M, vel: 0.46 })),
    ]),
    tun: section(3, 'Em | Em | C | C | G | G | D7sus4 | D7', (c) => [
      part('lead', mel('b5:3 | .:3 | g5:3 | e5:3 | d5:3 | .:3 | g5:3 | f#5:3', { ...M, vel: 0.6 })),
      flow(c, '0 . 2 . 3 .', 0.5), bed(c, 0.5), low(c, '1 . . . . .'), ...inThree(c),
    ]),
  },
  form: ['pramen', 'A', 'vltava', 'pramen', 'tun', 'A'], loop: 0,
};
