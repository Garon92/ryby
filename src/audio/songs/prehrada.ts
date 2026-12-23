/** Přehrada: wide, deep and a little afraid of what is down there. Piano, strings, a harmonica in the boat. A minor. */
import { arp, bass, hold, mel, part, progression, section, type Chord, type Song } from '../../kit/game/audio/score.ts';
import { band, inFour } from './fight.ts';

const chordsA = 'Am9 | Fmaj7 | C | G/B | Am7 | Fmaj7 | Dm7 | E7sus4 E7';
const low = (c: Chord[], p = '1 . . 5') => part('bass', bass(c, p, { low: 33, gate: 1, vel: 0.7 }));
/** plain chords under the coloured ones of the harp */
const bed = (text: string, vel = 0.5) => part('strings', hold(progression(text), { center: 59, voices: 3, vel }));
const bedA = 'Am | F | C | G/B | Am | F | Dm | E7sus4 E7';
const dropsA = 'Am9 | Fmaj7 | C | G/B | Am7 | Fmaj7 | Dm7 | E5';
const drops = (text: string, p = '0 1 2 3 . 2 . 1', vel = 0.46) => part('harp', arp(progression(text), p, { center: 64, voices: 4, vel, hold: 1.4 }));

export const PREHRADA: Song = {
  id: 'prehrada', bpm: 72, gain: 1.1,
  channels: {
    lead: { inst: 'piano', gain: 0.62, pan: 0.08, send: 0.42 },
    reed: { inst: 'harmonica', gain: 0.32, pan: -0.16, send: 0.5 },
    harp: { inst: 'harp', gain: 0.48, pan: 0.28, send: 0.45 },
    strings: { inst: 'strings', gain: 0.22, send: 0.45 },
    bass: { inst: 'bass', gain: 0.86, send: 0.12 },
    ...band('mandolin'),
  },
  sections: {
    A: section(4, chordsA, (c) => [
      part('lead', mel('c5:1.5 d5 e5:1 a5:1 | g5:1 e5:2 .:1 | d5:1.5 e5 g5:1 e5:1 | d5:3 .:1 | c5:1.5 d5 e5:1 c6:1 | b5:1 a5:2 .:1 | a5:1 f5:1 d5:1 c5:1 | b4:2 g#4:2', { vel: 0.68, gate: 1.1 })),
      bed(bedA), drops(dropsA), low(c), ...inFour(c, 62),
    ]),
    B: section(4, 'C | G | Am | Em | F | C | Dm7 | E7', (c) => [
      part('reed', mel('g5:2 e5:1 g5:1 | d5:3 .:1 | c5:1 e5:1 a5:2 | g5:3 .:1 | a5:1.5 g5 f5:1 c5:1 | e5:3 .:1 | d5:1 f5:1 a5:1 c6:1 | b5:2 g#5:2', { vel: 0.72 })),
      part('lead', arp(c, '0 2 1 3 2 1 2 1', { center: 60, voices: 4, vel: 0.4, hold: 1.2 })), bed('C | G | Am | Em | F | C | Dm | E7', 0.46), low(c, '1 . 5 .'), ...inFour(c, 62),
    ]),
    // down there lies a village, and its bell
    hlubina: section(4, 'Am | Am | Fmaj7 | Fmaj7 | Dm | Dm | E7sus4 | E7', (c) => [
      part('lead', mel('[a3 e4]:4 | .:4 | [f3 c4]:4 | .:3 e5:1 | [d3 a3]:4 | .:3 a5:1 | [e3 b3]:4 | .:4', { vel: 0.5 })),
      bed('Am | Am | F | F | Dm | Dm | E7sus4 | E7', 0.52), drops('Am | Am | F | F | Dm | Dm | E5 | E7', '. . 3 . . . . . . . 2 . . 1 . .', 0.5), low(c, '1 . . . . . . .'), ...inFour(c, 62),
    ]),
    A2: section(4, chordsA, (c) => [
      part('reed', mel('c5:1.5 d5 e5:1 a5:1 | g5:1 e5:2 .:1 | d5:1.5 e5 g5:1 e5:1 | d5:3 .:1 | c5:1.5 d5 e5:1 c6:1 | b5:1 a5:2 .:1 | a5:1 f5:1 d5:1 c5:1 | b4:2 g#4:2', { vel: 0.7 })),
      part('lead', mel('.:4 | .:2 c5 e5 g5:1 | .:4 | .:2 b4 d5 g5:1 | .:4 | .:2 c5 e5 a5:1 | .:4 | [d4 a4]:2 [d4 g#4]:2', { vel: 0.52 })),
      bed(bedA), drops(dropsA, '0 2 1 3 2 3 1 2', 0.44), low(c, '1 . 5 a'), ...inFour(c, 62),
    ]),
  },
  form: ['hlubina', 'A', 'B', 'hlubina', 'A2', 'B'], loop: 0,
};
