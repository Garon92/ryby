/** Aquarium: kalimba and rubbed glasses, everything floats. C, leaning on F. */
import { arp, bass, hold, mel, part, progression, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const low = (c: Chord[]) => part('bass', bass(c, '1 . . .', { low: 33, gate: 1, vel: 0.6 }));
const glow = (text: string, vel = 0.5) => part('glass', hold(progression(text), { center: 69, voices: 3, vel }));

export const AKVARIUM: Song = {
  id: 'tank', bpm: 74, gain: 1.28,
  channels: {
    lead: { inst: 'kalimba', gain: 0.66, pan: 0.08, send: 0.5 },
    run: { inst: 'kalimba', gain: 0.34, pan: -0.32, send: 0.45 },
    harp: { inst: 'harp', gain: 0.4, pan: 0.3, send: 0.5 },
    glass: { inst: 'glass', gain: 0.2, send: 0.5 },
    bass: { inst: 'bass', gain: 0.74, send: 0.14 },
  },
  sections: {
    A: section(4, 'Fmaj7 | G | Em7 | Am7 | Fmaj7 | G | C | C', (c) => [
      part('lead', mel('e5:1.5 f5 g5:1 c6:1 | b5:2 g5:1 d5:1 | e5:1.5 g5 b5:1 d6:1 | c6:3 .:1 | a5:1 g5 e5 c5:2 | d5:1 g5:1 b5:2 | g5:1.5 e5 c5:2 | .:4', { vel: 0.72 })),
      part('run', arp(c, '0 . 2 1 . 2 . 1', { center: 62, voices: 4, vel: 0.44 })), glow('F | G | Em | Am | F | G | C | C'), low(c),
    ]),
    B: section(4, 'Am7 | Em7 | Fmaj7 | C | Dm7 | Am7 | Bbmaj7 | G7sus4', (c) => [
      part('harp', mel('.:1 c5 e5 a5:2 | .:1 b4 e5 g5:2 | .:1 a4 c5 e5:2 | .:1 g4 c5 e5:2 | .:1 d5 f5 a5:2 | .:1 c5 e5 g5:2 | .:1 bb4 d5 f5:2 | .:1 c5 d5 g5:2', { vel: 0.7 })),
      part('run', arp(c, '. 3 . 2 . 3 1 .', { center: 65, voices: 4, vel: 0.4 })), glow('Am | Em | F | C | Dm | Am | Bb | Gsus4', 0.55), low(c),
    ]),
    A2: section(4, 'Fmaj7 | G | Em7 | Am7 | Dm7 | G7sus4 | C | C', (c) => [
      part('lead', mel('e5:1.5 f5 g5:1 c6:1 | d6:2 b5:1 g5:1 | b5:1.5 a5 g5:1 e5:1 | c5:3 .:1 | f5:1 a5:1 c6:1 a5:1 | g5:1 d5:1 f5:2 | e5:3 .:1 | .:4', { vel: 0.72 })),
      part('harp', arp(c, '0 1 2 3 . . 2 .', { center: 67, voices: 4, vel: 0.44, hold: 1.6 })), glow('F | G | Em | Am | Dm | Gsus4 | C | C'), low(c),
    ]),
  },
  form: ['A', 'B', 'A2'], loop: 0,
};
