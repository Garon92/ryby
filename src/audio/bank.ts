/** Everything that is heard. BASE is made behind the title, the players of a water when somebody goes there. */
import type { LocationId } from '../data/species.ts';
import type { Bank } from '../kit/game/audio/bank.ts';
import { bird, bubble, crickets, frog, lapping, owl, paper, pop, rain, sparkle, splash, stream, tick, whoosh, wind, woodpecker } from '../kit/game/audio/fx.ts';
import { accordion, banjo, bassoon, celesta, clarinet, flute, glassPad, glockenspiel, harmonica, harp, kalimba, mandolin, nylonGuitar, ocarina, piano, pizzicato, space, strings, tuba, uprightBass, warmPad, whistle } from '../kit/game/audio/instruments.ts';
import { brushTap, cajon, shaker, tambourine, woodblock } from '../kit/game/audio/percussion.ts';
import * as fx from './fx.ts';

export type PackId = LocationId | 'noc' | 'race' | 'tank';

export const BASE: Bank = [
  // the diary: heard first
  fx.pencil(), fx.page(), paper('sheet'), tick('tooth', { hz: 1500, t60: 0.02, variants: 4, target: 0.08 }), fx.cloth(), pop('cork', { hz: 380 }), fx.scale1(), fx.stamp(), fx.brushes(), bubble('drip', { hz: 780, variants: 4 }), woodblock('knock', 760),
  // the waltz
  space('meadow'), accordion({ from: 54, to: 88 }), nylonGuitar({ from: 49, to: 81 }), uprightBass({ from: 30, to: 48 }), clarinet({ from: 64, to: 87 }), whistle({ from: 69, to: 96 }), mandolin({ from: 54, to: 83 }), glockenspiel({ from: 78, to: 102 }), brushTap(),
  // tackle and fish; the first of them also says that the whole band above is here
  fx.spool(), whoosh('swish', { dur: 0.36, from: 420, to: 2300, q: 1.2, peak: 0.62 }), fx.plop(), fx.plip(), fx.nibble(), fx.bite(), fx.strike(), fx.empty(), fx.reel(), fx.drag(), fx.strain(), fx.snapped(), fx.slipped(), fx.crumbs(),
  splash('splashS', { size: 0.5 }), splash('splashM', { size: 1 }), splash('splashL', { size: 1.9, target: 0.22 }), fx.flap(), fx.dripping(), fx.rise(), bubble('bubbles', { count: 6, dur: 0.5 }),
  // the fight
  shaker(), cajon(false), cajon(true), strings({ legato: false, from: 48, to: 69 }), tambourine(),
  // who lives here
  fx.quack(), fx.wings(), fx.gulp(), frog(), fx.meow(), fx.purr(), fx.kingfisher(), fx.heron(),
  // money, judges, wonders
  fx.scales(), fx.till(), fx.referee(), bassoon({ from: 41, to: 60 }), sparkle('sparkle', { dur: 1.1, count: 18 }), fx.applause(),
  // weather
  wind('wind', { low: 200, high: 800 }), rain('rain', { heavy: 0.4, on: 'water' }), fx.crow(),
];

export const PACKS: Record<PackId, Bank> = {
  rybnik: [banjo({ from: 54, to: 72 }), harmonica({ from: 66, to: 79 }), lapping(), fx.reeds(), bird('blackbird', 'blackbird'), bird('warbler', 'warbler'), bird('cuckoo', 'cuckoo'), bird('tit', 'tit')],
  reka: [harp({ from: 54, to: 72 }), flute({ from: 71, to: 91 }), strings({ from: 54, to: 84 }), stream('stream', { depth: 0.85 }), fx.mill(), bird('swallow', 'swallow'), bird('warbler', 'warbler'), bird('tit', 'tit')],
  potok: [pizzicato({ from: 45, to: 59 }), ocarina({ from: 69, to: 90 }), woodblock(), strings({ from: 48, to: 64 }), stream('stream', { depth: 0.12 }), bird('finch', 'finch'), bird('tit', 'tit'), woodpecker()],
  prehrada: [space('hall'), piano({ from: 50, to: 84 }), harp({ from: 52, to: 73 }), strings({ from: 48, to: 66 }), harmonica({ from: 68, to: 84 }), lapping(), bird('gull', 'gull'), bird('lark', 'lark'), fx.chapel()],
  noc: [celesta({ from: 69, to: 92 }), warmPad({ from: 54, to: 68 }), harmonica({ from: 67, to: 83 }), crickets(), owl(), fx.bat(), fx.vodnik()],
  race: [tuba({ from: 31, to: 48 }), banjo({ from: 57, to: 73 })],
  tank: [space('cave'), kalimba({ from: 53, to: 87 }), harp({ from: 60, to: 82 }), glassPad({ from: 64, to: 77 }), fx.deep()],
};
