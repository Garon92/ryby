/**
 * Music of Ryby, written as text (see kit/game/audio/score.ts). Everything grows from grandfather's waltz.
 * `from` on a channel says how hard the fight must be to hear it.
 */
import type { LocationId } from '../../data/species.ts';
import type { Song } from '../../kit/game/audio/score.ts';
import { AKVARIUM } from './akvarium.ts';
import { NOC } from './noc.ts';
import { POLKA } from './polka.ts';
import { POTOK } from './potok.ts';
import { PREHRADA } from './prehrada.ts';
import { REKA } from './reka.ts';
import { RYBNIK } from './rybnik.ts';
import { VALCIK } from './valcik.ts';

export type SongId = LocationId | 'menu' | 'noc' | 'race' | 'tank';
export const SONGS: Record<SongId, Song> = { menu: VALCIK, rybnik: RYBNIK, reka: REKA, potok: POTOK, prehrada: PREHRADA, noc: NOC, race: POLKA, tank: AKVARIUM };
/** pitch class of the home note, for jingles that fit in */
export const TONIC: Record<SongId, number> = { menu: 7, rybnik: 2, reka: 7, potok: 2, prehrada: 0, noc: 7, race: 0, tank: 0 };
