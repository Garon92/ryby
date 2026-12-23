/** Night at any water: the waltz as a lullaby. Celesta for the stars, a guitar by the fire. */
import { arp, bass, hold, mel, part, progression, section, type Chord, type Song } from '../../kit/game/audio/score.ts';
import { band, inThree } from './fight.ts';

const M = { meter: 3 };
const chordsA = 'Gmaj7 | Em7 | Am7 | D7 | Am7 | D7 | Gmaj7 | G6 | Gmaj7 | G7 | Cmaj7 | Cm6 | G/D | D7 | G | G';
const theme = 'b4:1.5 c5 d5:1 | g5:2 d5:1 | c5:1.5 b4 c5:1 | f#5:2 e5:1 | a4:1.5 b4 c5:1 | f#5:1.5 e5 d5:1 | b4:1.5 c5 d5:1 | b4:3 | b4:1.5 c5 d5:1 | g5:1.5 a5 g5:1 | e5:1.5 f#5 g5:1 | c6:3 | b5:1.5 a5 g5:1 | a5:1 f#5:1 d5:1 | g5:3 | .:3';
/** the pad keeps to plain chords, their colour belongs to the guitar */
const haze = (text: string, vel: number) => part('pad', hold(progression(text, 3), { center: 60, voices: 3, vel }));
const low = (c: Chord[], p = '1 . .') => part('bass', bass(c, p, { low: 31, gate: 1, vel: 0.62 }));
const pick = (c: Chord[], p = '0 1 2 3 2 1', vel = 0.44) => part('guitar', arp(c, p, { center: 59, voices: 4, vel, hold: 1.5 }));

export const NOC: Song = {
  id: 'noc', bpm: 80, gain: 1.22,
  channels: {
    star: { inst: 'celesta', gain: 0.42, pan: 0.2, send: 0.6 },
    reed: { inst: 'harmonica', gain: 0.25, pan: -0.2, send: 0.6 },
    guitar: { inst: 'guitar', gain: 0.52, pan: -0.1, send: 0.3 },
    pad: { inst: 'pad', gain: 0.19, send: 0.4 },
    bass: { inst: 'bass', gain: 0.8, send: 0.1 },
    ...band('mandolin'),
  },
  sections: {
    ticho: section(3, 'Gmaj7 | Gmaj7 | Cmaj7 | Cmaj7 | Gmaj7 | Gmaj7 | Am7 | D7', (c) => [
      pick(c, '0 . 2 . 3 .'), haze('G | G | C | C | G | G | Am | D', 0.5), low(c, '1 . . . . .'), ...inThree(c, 66),
      part('star', mel('.:3 | .:3 | .:2 g5 b5 | .:3 | .:3 | .:1 d6:1 b5:1 | .:3 | .:3', { ...M, vel: 0.5 })),
    ]),
    A: section(3, chordsA, (c) => [
      part('star', mel(theme, { ...M, vel: 0.62 })), pick(c), haze('G | Em | Am | D | Am | D | G | G | G | G | C | Cm | G | D | G | G', 0.46), low(c), ...inThree(c, 66),
    ]),
    B: section(3, 'Em7 | Em7 | Cmaj7 | Cmaj7 | Am7 | Am7 | D7sus4 | D7 | Em7 | Em7 | Cmaj7 | Cm6 | G | D7sus4 | G | G', (c) => [
      part('reed', mel('g5:2 f#5:1 | e5:3 | e5:2 d5:1 | b4:3 | c5:1 d5:1 e5:1 | g5:3 | a5:2 g5:1 | f#5:3 | g5:2 a5:1 | b5:3 | g5:1 e5:1 d5:1 | eb5:3 | d5:2 b4:1 | c5:1 a4:1 d5:1 | g4:3 | .:3', { ...M, vel: 0.66 })),
      pick(c, '0 2 1 3 2 1'), haze('Em | Em | C | C | Am | Am | D | D | Em | Em | C | Cm | G | D | G | G', 0.5), low(c), ...inThree(c, 66),
      part('star', mel('.:3 | .:1 b5 d6 g6:1 | .:3 | .:1 g5 b5 e6:1 | .:3 | .:1 e6 c6 a5:1 | .:3 | .:1 a5 c6 f#6:1 | .:3 | .:1 b5 d6 g6:1 | .:3 | .:1 eb6 c6 a5:1 | .:3 | .:3 | .:1 b5 d6 g6:1 | .:3', { ...M, vel: 0.42 })),
    ]),
  },
  form: ['ticho', 'A', 'B'], loop: 0,
};
