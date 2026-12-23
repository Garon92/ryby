/**
 * What joins in when a fish is on the hook: the same four players at every water, so a fight always feels like a fight.
 * They sit in every section and wait for the music's intensity.
 */
import { arp, comp, drums, type ChannelDef, type Chord, type Part } from '../../kit/game/audio/score.ts';

type Roll = 'banjo' | 'mandolin' | 'ukulele';

/** Channels of the fight; `roll` is the instrument that runs in sixteenths. */
export const band = (roll: Roll): Record<string, ChannelDef> => ({
  shake: { inst: 'shaker', gain: 0.22, pan: -0.3, send: 0.12, drum: true, from: 0.3 },
  box: { inst: 'cajon', gain: 0.6, send: 0.14, drum: true, from: 0.36 },
  slap: { inst: 'cajonslap', gain: 0.4, pan: 0.06, send: 0.2, drum: true, from: 0.36 },
  roll: { inst: roll, gain: 0.34, pan: 0.32, send: 0.18, from: 0.5 },
  bows: { inst: 'spiccato', gain: 0.3, pan: -0.14, send: 0.26, from: 0.66 },
  tamb: { inst: 'tambourine', gain: 0.16, pan: 0.24, send: 0.2, drum: true, from: 0.8 },
});

/** Four beats to the bar. */
export const inFour = (c: Chord[], center = 64): Part[] => [
  { ch: 'roll', notes: arp(c, '0 1 2 3 1 2 3 2 0 1 2 3 2 1 2 1', { center, voices: 4, step: 0.25, vel: 0.44 }) },
  { ch: 'bows', notes: comp(c, 'X.xx.xX. X.xx.xxx', { center: center - 4, voices: 3, vel: 0.6, hold: 0.4 }) },
  ...drums(c, { shake: 'x.o.x.o.x.o.x.oo', box: 'x..x..x.x..x....', slap: '....x..o....x..o', tamb: '....x.......x...' }, { last: { shake: 'x.o.x.o.x.o.x.oo', box: 'x..x..x.x...x...', slap: '....x..o..x.x.xx', tamb: '....x.......x.x.' } }),
];

/** Three beats to the bar. */
export const inThree = (c: Chord[], center = 64): Part[] => [
  { ch: 'roll', notes: arp(c, '0 1 2 3 2 1 2 3 1 2 3 2', { center, voices: 4, step: 0.25, vel: 0.42 }) },
  { ch: 'bows', notes: comp(c, 'X.xxxx', { center: center - 4, voices: 3, vel: 0.58, hold: 0.4 }) },
  ...drums(c, { shake: 'x.o.x.o.x.o.', box: 'x.....x..x..', slap: '....x...x...', tamb: '........x...' }, { meter: 3, last: { shake: 'x.o.x.o.x.oo', box: 'x...x...x...', slap: '....x.x.x.xx', tamb: '....x...x.x.' } }),
];
