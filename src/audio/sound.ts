/** What is heard when. The sounds themselves are made in bank.ts, the tunes in songs/. */
import type { LocationId } from '../data/species';
import type { Ev } from '../game/fishing';
import { isNight } from '../game/rules';
import { AudioEngine, MusicPlayer, type LoopHandle, type PlayOptions } from '../kit/game/audio';
import type { Noise } from '../scene/life';
import type { Mood } from '../scene/mood';
import type { PackId } from './bank';
import type { SongId } from './songs/index';

type Songs = typeof import('./songs/index');
type Timer = ReturnType<typeof setTimeout>;
type Said = [id: string, o?: PlayOptions];

/** Sounds of buttons and papers: name → what to play. Several parts make one sound. */
const UI: Record<string, Said[]> = {
  tap: [['tap', { gain: 0.5, vary: 0.05 }]],
  back: [['tap', { gain: 0.45, rate: 0.8 }]],
  close: [['tap', { gain: 0.45, rate: 0.8 }]],
  move: [['tooth', { gain: 0.3, vary: 0.04 }]],
  slide: [['tooth', { gain: 0.3, vary: 0.04 }]],
  open: [['sheet', { gain: 0.7, vary: 0.06 }]],
  page: [['page', { gain: 0.62, vary: 0.06 }]],
  go: [['cork', { gain: 0.55 }], ['drip', { gain: 0.4, delay: 0.07 }]],
  no: [['knock', { gain: 0.4, rate: 0.62 }], ['knock', { gain: 0.34, rate: 0.55, delay: 0.1 }]],
  wear: [['cloth', { gain: 0.6, vary: 0.08 }], ['cork', { gain: 0.3, delay: 0.16, rate: 1.2 }]],
  buy: [['scales', { gain: 0.5 }], ['till', { gain: 0.42, delay: 0.16 }]],
  coin: [['scale', { gain: 0.34, vary: 0.05 }]],
  free: [['splashS', { gain: 0.4, vary: 0.06 }], ['bubbles', { gain: 0.36, delay: 0.16 }]],
  wish: [['sparkle', { gain: 0.5 }], ['splashS', { gain: 0.34, delay: 0.3 }]],
  stamp: [['stamp', { gain: 0.6, vary: 0.04, delay: 0.1 }]],
  paint: [['brushes', { gain: 0.5, vary: 0.05 }]],
  medal: [['till', { gain: 0.3, rate: 0.75, delay: 0.24 }]],
  count: [['knock', { gain: 0.6 }]],
  start: [['referee', { gain: 0.4, rate: 1.04 }]],
  whistle: [['referee', { gain: 0.5 }]],
  drip: [['drip', { gain: 0.5, vary: 0.12 }]],
  feed: [['crumbs', { gain: 0.5, vary: 0.06 }]],
  bubble: [['bubbles', { gain: 0.45, vary: 0.1 }]],
};

interface Air {
  /** loops: id, loudness, speed, side */
  loops: [string, number, number?, number?][];
  /** who calls from the bank */
  warm: [string, number][];
  /** those who stay for autumn and winter */
  cold: [string, number][];
  night: [string, number][];
}

const AIR: Record<LocationId, Air> = {
  rybnik: { loops: [['lapping', 0.34], ['reeds', 0.14, 1, 0.35]], warm: [['blackbird', 0.2], ['warbler', 0.15], ['cuckoo', 0.2], ['tit', 0.14], ['frog', 0.1]], cold: [['tit', 0.12], ['crow', 0.16]], night: [['owl', 0.24], ['frog', 0.18], ['frog', 0.13]] },
  reka: { loops: [['stream', 0.42, 0.92], ['mill', 0.22, 1, 0.5]], warm: [['swallow', 0.12], ['warbler', 0.16], ['tit', 0.14]], cold: [['tit', 0.12], ['crow', 0.16]], night: [['owl', 0.24], ['frog', 0.12]] },
  potok: { loops: [['stream', 0.42, 1.06]], warm: [['finch', 0.18], ['tit', 0.14], ['woodpecker', 0.16]], cold: [['tit', 0.12], ['woodpecker', 0.14], ['crow', 0.12]], night: [['owl', 0.26]] },
  prehrada: { loops: [['lapping', 0.4, 0.8], ['wind', 0.16, 0.8]], warm: [['gull', 0.13], ['lark', 0.1]], cold: [['gull', 0.12], ['crow', 0.14]], night: [['owl', 0.2]] },
};

const WATERS = new Set<string>(Object.keys(AIR));
const worker = (): Worker => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

export interface Surroundings {
  place: LocationId;
  mood: Mood;
  /** under the surface */
  tank?: boolean;
  /** behind a panel everything is quieter */
  far?: boolean;
}

export class Sound {
  readonly engine = new AudioEngine();
  readonly player = new MusicPlayer(this.engine);
  private songs: Songs | null = null;
  private base: Promise<void> | null = null;
  private packs = new Set<PackId>();
  /** what the game asked for; at night a water plays the lullaby instead of its own song */
  private wanted: SongId | null = null;
  private playing: SongId | null = null;
  private around: Surroundings | null = null;
  private airOf = '';
  /** was it night when the air was last mixed */
  private dark = false;
  private air: { loop: LoopHandle; gain: number }[] = [];
  private callers: [string, number][] = [];
  private calls: Timer | undefined;
  private later: Timer | undefined;
  private work: { reel?: LoopHandle; drag?: LoopHandle; strain?: LoopHandle } = {};
  private quietly = false;
  private last = { cat: 0, quack: 0 };

  /** Starts making the sounds; called once the first picture stands. */
  load(): void {
    void import('./songs/index').then((m) => {
      this.songs = m;
      this.tune();
    });
    this.base = this.engine.load(worker, () => import('./bank').then((m) => m.BASE), 'base');
    void this.base.then(() => {
      this.breathe();
      this.tune();
    });
  }

  // ---------------------------------------------------------------- players come and go

  /** Bring these packs; everything else may leave once they are here. */
  private async bring(list: PackId[]): Promise<void> {
    await this.base;
    await Promise.all(list.map((p) => {
      this.packs.add(p);
      return this.engine.pack(p, worker, () => import('./bank').then((m) => m.PACKS[p]));
    }));
  }

  private tidy(): void {
    const keep = new Set<string>([...this.playersOf(this.playing), ...this.playersOf(this.song()), ...this.airPacks()]);
    for (const p of this.packs) {
      if (keep.has(p)) continue;
      this.packs.delete(p);
      this.engine.drop(p);
    }
  }

  private playersOf(song: SongId | null): PackId[] {
    return song && song !== 'menu' ? [song] : [];
  }

  private get night(): boolean {
    return !!this.around && !this.around.tank && isNight(this.around.mood.clock);
  }

  private airPacks(): PackId[] {
    const a = this.around;
    if (!a) return [];
    return a.tank ? ['tank'] : this.night ? [a.place, 'noc'] : [a.place];
  }

  // ---------------------------------------------------------------- music

  /** 'menu', 'race', 'tank' or the name of a water. */
  music(name: SongId): void {
    clearTimeout(this.later);
    this.wanted = name;
    this.tune();
  }

  private song(): SongId | null {
    const w = this.wanted;
    return w && WATERS.has(w) && this.night ? 'noc' : w;
  }

  private tune(fade = 1.4): void {
    const name = this.song();
    if (!name || !this.songs || !this.base || name === this.playing) return;
    const { songs, player } = this;
    const start = () => {
      if (this.song() !== name || this.playing === name) return;
      this.playing = name;
      player.intensity = this.calmly;
      player.tempo = 1;
      player.play(songs.SONGS[name], fade);
      this.tidy();
    };
    void (name === 'menu' ? this.band() : this.bring(this.playersOf(name))).then(start);
  }

  /** The base arrives in the order of the bank. Once the first piece of tackle is here, the waltz has all its players. */
  private async band(): Promise<void> {
    while (!this.engine.has('spool')) await new Promise((r) => setTimeout(r, 100));
  }

  private get calmly(): number {
    return this.playing === 'race' || this.playing === 'menu' ? 0.55 : 0.12;
  }

  /** The last minute of a race: seconds left. */
  hurry(left: number): void {
    if (this.playing === 'race') this.player.tempo = left < 30 ? 1.1 : left < 60 ? 1.05 : 1;
  }

  /** Hands on the reel; called every frame by the water. */
  pull(v: { on: boolean; tension: number; reel: boolean; run: boolean }): void {
    const { player, engine, work } = this;
    const want = v.on ? Math.min(1, 0.56 + 0.5 * v.tension) : this.calmly;
    const now = player.intensity;
    if (Math.abs(want - now) > 0.01) player.intensity = now + (want - now) * (want > now ? 0.12 : 0.012);
    const turn = (key: 'reel' | 'drag' | 'strain', on: boolean, gain: number, rate: number) => {
      const l = work[key];
      if (on && !l) work[key] = engine.loop(key, { gain, rate, bus: 'sfx', fade: 0.06 });
      else if (on && l) {
        l.gain(gain, 0.08);
        l.rate(rate, 0.1);
      } else if (!on && l) {
        l.stop(0.12);
        delete work[key];
      }
    };
    turn('reel', v.reel && !v.run, v.on ? 0.42 : 0.26, v.on ? 1.15 - 0.4 * v.tension : 0.95);
    turn('drag', v.on && v.run, 0.5, 0.85 + 0.45 * v.tension);
    const hot = Math.max(0, (v.tension - 0.58) / 0.42);
    turn('strain', v.on && hot > 0, 0.1 + 0.62 * hot ** 1.4, 0.86 + 0.42 * hot);
  }

  /** Under a pause or a paper the world steps back. */
  muffle(on: boolean): void {
    if (on === this.quietly) return;
    this.quietly = on;
    this.engine.duck(on ? 0.42 : 1, on ? 1e6 : 0.3);
    for (const a of this.air) a.loop.cutoff(on ? 700 : 20000, 0.3);
  }

  sleep(hidden: boolean): void {
    if (hidden) this.pull({ on: false, tension: 0, reel: false, run: false });
  }

  // ---------------------------------------------------------------- the air of a place

  /** New surroundings; null = none. */
  place(s: Surroundings | null): void {
    this.around = s;
    this.breathe();
    this.tune();
  }

  /** The panel is gone and we stand right at the water. */
  near(): void {
    if (this.around) this.around.far = false;
    for (const a of this.air) a.loop.gain(a.gain, 1.2);
  }

  /** The day goes on: birds go to sleep, crickets wake up, the lullaby takes over. Never in the middle of a fight. */
  hour(): void {
    if (this.night === this.dark || this.player.intensity > 0.3) return;
    this.breathe();
    this.tune(4);
  }

  /** behind a panel the world is quieter */
  private get closeness(): number {
    return this.around?.far ? 0.6 : 1;
  }

  private key(): string {
    const a = this.around;
    return a ? [a.place, this.night, a.mood.weather, a.mood.season, a.tank].join() : '';
  }

  private breathe(): void {
    const key = this.key();
    if (key === this.airOf || !this.base) {
      for (const a of this.air) a.loop.gain(a.gain * this.closeness, 1.2);
      return;
    }
    this.airOf = key;
    this.dark = this.night;
    for (const a of this.air) a.loop.stop(0.9);
    this.air = [];
    clearTimeout(this.calls);
    const s = this.around;
    if (!s) return;
    const { weather, season } = s.mood;
    const { night } = this;
    void this.bring(this.airPacks()).then(() => {
      if (this.airOf !== key) return;
      const loops: Air['loops'] = s.tank ? [['deep', 0.5]] : [...AIR[s.place].loops];
      const cold = season === 'zima' || season === 'podzim';
      if (!s.tank) {
        if (night && !cold) loops.push(['crickets', 0.2, 1, -0.3]);
        if (weather === 'dest') loops.push(['rain', 0.42]);
        if (cold || weather !== 'jasno') loops.push(['wind', season === 'zima' ? 0.2 : 0.13, season === 'zima' ? 1.1 : 0.9]);
      }
      // the same loop twice only makes it louder
      const seen = new Set<string>();
      this.air = loops.filter(([id]) => !seen.has(id) && seen.add(id)).map(([id, gain, rate = 1, pan = 0]) => ({ gain, loop: this.engine.loop(id, { gain: gain * this.closeness, rate, pan, fade: 2, cutoff: this.quietly ? 700 : 20000 }) }));
      const a = AIR[s.place];
      this.callers = s.tank ? [] : night ? a.night.filter(([id]) => !(cold && id === 'frog')) : cold ? a.cold : a.warm;
      if (weather === 'dest') this.callers = this.callers.filter(([id]) => id === 'frog' || id === 'owl');
      if (this.callers.length) this.call(weather === 'jasno' ? 1 : 1.8);
    });
  }

  /** Somebody lives here. */
  private call(patience: number): void {
    this.calls = setTimeout(() => {
      const [id, gain] = this.callers[Math.floor(Math.random() * this.callers.length)]!;
      if (!this.quietly) this.engine.play(id, { gain: gain * this.closeness, pan: Math.random() * 1.5 - 0.75, vary: 0.05, bus: 'ambience', send: 0.5 });
      this.call(patience);
    }, (3500 + Math.random() * 8500) * patience);
  }

  // ---------------------------------------------------------------- short tunes

  private note(inst: string, midi: number, delay: number, dur: number, gain: number, send = 0.3): void {
    this.engine.play(inst, { midi, delay, dur, gain, vel: 0.85, bus: 'music', send });
  }

  /** The first notes of the waltz, in the key of whatever is playing. */
  private motif(inst: string, home: number, at: number, beat: number, gain: number, up = 0): number {
    const t = [[4, 0], [5, 1.5], [7, 2], [12, 3]] as const;
    t.forEach(([n, b], i) => this.note(inst, home + n + up, at + b * beat, (i === 3 ? 4 : i === 0 ? 1.4 : 0.9) * beat, gain));
    return at + 3 * beat;
  }

  jingle(name: 'rank' | 'new' | 'trophy' | 'catch' | 'junk' | 'mission' | 'golden' | 'win' | 'lose' | 'home'): void {
    const { engine, player } = this;
    const tonic = this.songs?.TONIC[this.playing ?? 'menu'] ?? 7;
    // the octave that suits an accordion
    const home = 60 + (tonic > 7 ? tonic - 12 : tonic);
    const chord = (inst: string, at: number, dur: number, gain: number, root = home) => [0, 4, 7].forEach((n) => this.note(inst, root + n, at, dur, gain));
    switch (name) {
      case 'catch':
        player.sting([[0, 1, 2], [0, 2, 1], [1, 2, 3], [2, 1, 3]][Math.floor(Math.random() * 4)]!, { inst: 'glock', step: 0.14, vel: 0.5 });
        break;
      case 'mission':
        player.sting([0, 1, 2, 3, 4], { inst: 'glock', step: 0.17, vel: 0.62 });
        engine.play('scales', { gain: 0.4, delay: 0.25 });
        break;
      case 'new': {
        engine.duck(0.4, 2.4);
        const end = this.motif('mandolin', home, 0.05, 0.15, 0.55);
        this.motif('glock', home, 0.05, 0.15, 0.24, 24);
        chord('accordion', end, 0.9, 0.2);
        this.note('bass', home - 24, end, 0.9, 0.6);
        break;
      }
      case 'trophy': {
        engine.duck(0.3, 3.2);
        const mid = this.motif('accordion', home, 0.05, 0.15, 0.4);
        this.motif('mandolin', home, 0.05, 0.15, 0.5);
        [9, 11, 12, 16].forEach((n, i) => {
          this.note('accordion', home + n, mid + 0.22 + i * 0.15, i === 3 ? 1 : 0.13, 0.4);
          this.note('glock', home + n + 12, mid + 0.22 + i * 0.15, 0.6, 0.26);
        });
        chord('mandolin', mid + 0.67, 1, 0.4);
        this.note('bass', home - 24, mid + 0.67, 1, 0.7);
        engine.play('tambourine', { gain: 0.3, delay: mid + 0.67, bus: 'music' });
        break;
      }
      case 'rank': {
        engine.duck(0.22, 4);
        const beat = 0.16;
        const one = this.motif('accordion', home, 0.05, beat, 0.42);
        this.note('bass', home - 24, 0.05, 0.4, 0.7);
        const two = this.motif('accordion', home + 5, one + 3 * beat, beat, 0.42);
        this.motif('clarinet', home, one + 3 * beat, beat, 0.4, 5);
        this.note('bass', home - 19, one + 3 * beat, 0.4, 0.7);
        const end = two + 3 * beat;
        chord('accordion', end, 1.3, 0.3);
        chord('mandolin', end, 1.3, 0.4, home + 12);
        this.note('bass', home - 24, end, 1.2, 0.8);
        [12, 16, 19, 24].forEach((n, i) => this.note('glock', home + n + 12, end + i * 0.07, 0.9, 0.26));
        engine.play('tambourine', { gain: 0.36, delay: end, bus: 'music' });
        break;
      }
      case 'junk':
        // well, that is not a fish
        engine.duck(0.35, 1.8);
        [[7, 0], [6, 0.17], [5, 0.34], [0, 0.6]].forEach(([n, at], i) => this.note('bassoon', home - 12 + n!, 0.1 + at!, i === 3 ? 0.5 : 0.12, 0.72));
        engine.play('knock', { gain: 0.5, delay: 0.98, rate: 0.9 });
        engine.play('dripping', { gain: 0.4, delay: 0.1 });
        break;
      case 'golden':
        engine.duck(0.2, 5);
        engine.play('sparkle', { gain: 0.6, send: 0.5 });
        [0, 4, 7, 11, 14, 16, 19, 23].forEach((n, i) => this.note('glock', home + 12 + n + (i > 3 ? 12 : 0), 0.15 + i * 0.12, 1.2, 0.26, 0.7));
        chord('accordion', 0.2, 2.4, 0.16);
        engine.play('sparkle', { gain: 0.36, delay: 1.3, rate: 1.12, send: 0.5 });
        break;
      case 'win':
      case 'lose': {
        // silence, the tune, the people, and then the waltz
        player.stop(0.3);
        this.playing = null;
        this.wanted = null;
        clearTimeout(this.later);
        this.later = setTimeout(() => this.music('menu'), name === 'win' ? 4200 : 3400);
        if (name === 'win') {
          const t = [[7, 0], [7, 0.13], [9, 0.26], [11, 0.39], [12, 0.52], [16, 0.78], [14, 0.91], [12, 1.04], [11, 1.17], [12, 1.43]] as const;
          for (const [n, at] of t) {
            this.note('accordion', 60 + n, at, at > 1.4 ? 1.2 : 0.12, 0.42);
            this.note('clarinet', 60 + n + 4, at, at > 1.4 ? 1.1 : 0.12, 0.34);
            this.note('glock', 84 + n, at, 0.6, 0.2);
          }
          for (const [n, at] of [[0, 0], [7, 0.52], [7, 0.91], [0, 1.43]] as const) this.note('bass', 36 + n, at, 0.4, 0.8);
          chord('mandolin', 1.43, 1.2, 0.42, 72);
          for (const at of [0, 0.26, 0.52, 0.78, 1.04, 1.43]) engine.play('cajonslap', { gain: 0.4, delay: at, bus: 'music' });
          engine.play('tambourine', { gain: 0.4, delay: 1.43, bus: 'music' });
          engine.play('applause', { gain: 0.6, delay: 0.9 });
        } else {
          for (const [n, at, d] of [[7, 0, 0.3], [5, 0.36, 0.3], [3, 0.72, 0.3], [2, 1.08, 0.3], [0, 1.44, 1]] as const) {
            this.note('accordion', 60 + n, at, d, 0.36);
            this.note('bassoon', 48 + n, at, d, 0.5);
          }
          // and one consoling major chord
          chord('guitar', 2.05, 1.4, 0.5);
          engine.play('applause', { gain: 0.26, delay: 1.7, rate: 0.95 });
        }
        break;
      }
      case 'home': {
        engine.duck(0.3, 3);
        const end = this.motif('guitar', home, 0.05, 0.22, 0.7);
        [-12, -5, 0, 4, 7].forEach((n, i) => this.note('guitar', home + n, end + i * 0.03, 2, 0.5));
        this.note('whistle', home + 24, end, 0.9, 0.18, 0.6);
        break;
      }
    }
  }

  // ---------------------------------------------------------------- hands

  ui(name: string): void {
    if (name === 'none') return;
    for (const [id, o] of UI[name] ?? UI.tap!) this.engine.play(id, o);
  }

  event(e: Ev, pan: number): void {
    const { engine } = this;
    const p = pan * 0.7;
    /** splash that fits the fish: 0 a bleak, 0.4 a carp, 1 a catfish as long as the angler */
    const splash = (size: number, gain: number, delay = 0) => engine.play(size > 0.62 ? 'splashL' : size > 0.26 ? 'splashM' : 'splashS', { gain, pan: p, delay, vary: 0.08, send: 0.15 });
    const big = (len: number) => Math.min(1, Math.max(0, (len - 0.45) / 3));
    switch (e.k) {
      case 'cast':
        engine.play('swish', { gain: 0.8, vary: 0.06, pan: p * 0.3 });
        engine.play('spool', { gain: 0.5, delay: 0.12, rate: Math.min(1.5, Math.max(0.8, 0.85 / e.time)), pan: p * 0.5 });
        break;
      case 'plop':
        engine.play(e.way === 'splavek' ? 'plop' : 'plip', { gain: 0.62, pan: p, vary: 0.06, send: 0.15 });
        break;
      case 'nibble':
        engine.play('nibble', { gain: 0.5, pan: p, vary: 0.06 });
        break;
      case 'bite':
        engine.play('bite', { gain: 0.95, pan: p, vary: 0.04 });
        this.player.sting([3, 3], { inst: 'glock', step: 0.17, now: true, vel: 0.6 });
        break;
      case 'hook':
        engine.play('strike', { gain: 0.8, pan: p, vary: 0.05 });
        if (e.fish) splash(big(e.fish.len), 0.4, 0.14);
        break;
      case 'early':
      case 'miss':
        engine.play('empty', { gain: 0.6, pan: p, vary: 0.05 });
        engine.play('drip', { gain: 0.4, pan: p, delay: 0.2, rate: 0.8 });
        break;
      case 'twitch':
        engine.play('plip', { gain: 0.4, pan: p, rate: 0.86, vary: 0.08 });
        break;
      case 'bottom':
        engine.play('knock', { gain: 0.24, pan: p, rate: 0.4, cutoff: 700 });
        break;
      case 'run':
        engine.play('splashS', { gain: 0.3, pan: p, rate: 0.9, vary: 0.1 });
        break;
      case 'jump':
        splash(big(e.len) * 0.8, 0.7);
        engine.play('flap', { gain: 0.5, pan: p, delay: 0.12, vary: 0.08 });
        break;
      case 'fall':
        splash(big(e.len), 0.9);
        break;
      case 'snap':
        engine.play('snapped', { gain: 0.85, pan: p });
        engine.duck(0.3, 1.2);
        break;
      case 'slip':
        engine.play('slipped', { gain: 0.75, pan: p, vary: 0.05 });
        break;
      case 'lift':
        splash(e.fish ? big(e.fish.len) : 0.3, 0.6);
        engine.play('dripping', { gain: 0.5, pan: p, delay: 0.16, vary: 0.05 });
        if (e.fish) engine.play('flap', { gain: 0.5, pan: p * 0.5, delay: 0.42, rate: 1.15 - 0.35 * big(e.fish.len) });
        break;
      case 'land':
        if (!e.catch.junk) engine.play('flap', { gain: 0.34, rate: 1.1, vary: 0.08 });
        break;
      case 'duck':
        this.noise('quack', pan);
        break;
      case 'eaten':
        engine.play('gulp', { gain: 0.6, pan: p });
        engine.play('quack', { gain: 0.5, pan: p, delay: 0.75, vary: 0.05 });
        break;
      case 'rare':
        engine.play('meow', { gain: 0.32, pan: -0.4, rate: 1.08 });
        engine.play('sparkle', { gain: e.fish.gold ? 0.32 : 0.14, delay: 0.3, send: 0.4 });
        break;
      case 'feed':
        engine.play('crumbs', { gain: 0.6, pan: p, vary: 0.05 });
        break;
      case 'rise':
        engine.play('rise', { gain: 0.3 + 0.3 * big(e.len), pan: p, rate: 1.15 - 0.4 * big(e.len), vary: 0.08, send: 0.2 });
        break;
      case 'end':
        engine.play('drip', { gain: 0.3, pan: p });
        break;
    }
  }

  // ---------------------------------------------------------------- those who live here

  noise(n: Noise | 'cat' | 'bell', pan: number): void {
    const { engine, last } = this;
    const p = pan * 0.75;
    const now = performance.now();
    switch (n) {
      case 'cat':
        // he is scratched often; mostly he purrs
        engine.play(now - last.cat < 2600 || Math.random() < 0.45 ? 'purr' : 'meow', { gain: 0.6, pan: -0.45, vary: 0.05 });
        last.cat = now;
        break;
      case 'quack':
        if (now - last.quack < 700) return;
        last.quack = now;
        engine.play('quack', { gain: 0.42, pan: p, vary: 0.06, send: 0.2 });
        break;
      case 'croak':
        engine.play('frog', { gain: 0.5, pan: p, vary: 0.06, send: 0.2 });
        break;
      case 'flutter':
        engine.play('wings', { gain: 0.42, pan: p, vary: 0.08 });
        break;
      case 'plop':
        engine.play('rise', { gain: 0.5, pan: p, rate: 0.85, vary: 0.08, send: 0.2 });
        break;
      case 'kingfisher':
        engine.play('kingfisher', { gain: 0.5, pan: p, send: 0.4 });
        break;
      case 'heron':
        engine.play('heron', { gain: 0.46, pan: p, vary: 0.05, send: 0.4 });
        break;
      case 'bubble':
        engine.play('bubbles', { gain: 0.36, pan: p, vary: 0.1 });
        break;
      case 'vodnik':
        engine.play('vodnik', { gain: 0.7, pan: p, send: 0.3 });
        break;
      case 'bat':
        engine.play('bat', { gain: 0.5, pan: p, vary: 0.1 });
        break;
      case 'bell':
        engine.duck(0.35, 5);
        engine.play('chapel', { gain: 0.8, send: 0.6 });
        break;
    }
  }
}
