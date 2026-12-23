/** Everything that is heard. */
import type { Ev } from '../game/fishing';
import type { Noise } from '../scene/life';
import type { Scenery } from '../scene/world';

export class Sound {
  load(): void {}
  ui(_name: string): void {}
  music(_name: string): void {}
  jingle(_name: string): void {}
  place(_s: Scenery | null): void {}
  event(_e: Ev, _pan: number): void {}
  noise(_n: Noise | 'cat' | 'bell', _pan: number): void {}
  pull(_v: { on: boolean; tension: number; reel: boolean; run: boolean }): void {}
  muffle(_on: boolean): void {}
  sleep(_hidden: boolean): void {}
}
