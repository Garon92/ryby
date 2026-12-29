/** The flow of the game: what is behind the glass, which page lies over it and what gets written down. */
import * as THREE from 'three';
import { Sound } from './audio/sound';
import { Input } from './core/input';
import { Rng } from './core/rng';
import { Save } from './core/storage';
import type { Deed } from './data/missions';
import { SPECIES, SPECIES_BY_ID, type LocationId, type Species } from './data/species';
import { baitOf, PEOPLE, rodOf, type FloatId } from './data/tackle';
import { clockOf, WATERS, waterOf, type Hour } from './data/waters';
import { Fishing } from './game/fishing';
import { count, dayKey, fishOfDay, isChristmas, known, report, TOTAL, weatherAt } from './game/progress';
import type { RaceId } from './game/races';
import { isNight } from './game/rules';
import { recordActivity } from './kit/activity';
import { GameUi } from './kit/game/ui';
import { Stage } from './kit/game/three/stage';
import { getPlayerName, prefersReducedMotion, subscribeSettings } from './kit/settings';
import { renewWhen } from './kit/game/renew';
import { Outing, type Kind } from './outing';
import { loadSheets } from './scene/atlas';
import { seasonOf, type Season, type Weather } from './scene/mood';
import { paintTexture } from './scene/wash';
import { World, type Person, type Scenery } from './scene/world';
import { DiaryScreen } from './ui/diary';
import { Hud } from './ui/hud';
import { helpSheet, letterSheet, pauseSheet } from './ui/leaflets';
import { paperGrain, picture, scalesWord } from './ui/parts';
import { RacesScreen } from './ui/races';
import { ShopScreen } from './ui/shop';
import { TankScreen } from './ui/tank';
import { Title } from './ui/title';
import { Veil } from './ui/veil';
import { WhereScreen } from './ui/where';

/** title = somebody fishes behind the name, wait = the chosen water behind a panel, tank = nobody, only fish */
type Role = 'title' | 'wait' | 'game' | 'tank';
interface Plan {
  place: LocationId;
  /** nothing = what the clock on the wall says */
  hour?: Hour;
  two?: boolean;
  tank?: boolean;
}

export class App {
  readonly save = new Save();
  readonly input = new Input();
  readonly audio = new Sound();
  readonly ui: GameUi;
  readonly world = new World();
  readonly stage: Stage;
  readonly hud: Hud;
  outing: Outing | null = null;
  private game: Fishing | null = null;
  private role: Role = 'title';
  private plan: Plan = { place: 'rybnik' };
  private race: RaceId | null = null;
  private veil = new Veil();
  private title: Title;
  private where: WhereScreen;
  private shop: ShopScreen;
  private diary: DiaryScreen;
  private races: RacesScreen;
  private tank: TankScreen;
  private bot = new Demo();
  private job = 0;
  private t = 0;
  /** frames still to draw while the game stands */
  private dirty = 0;
  /** what is only being tried on in the shed */
  private trying: { kind: string; id: string } | null = null;
  private tapped = { x: 0.5, y: 0.45 };

  constructor(root: HTMLElement) {
    const canvas = root.querySelector('canvas')!;
    canvas.after(this.veil.el);
    paperGrain();
    this.stage = new Stage({ canvas, shadows: false, resize: (w, hgt) => this.fit(w, hgt), frame: (dt) => this.frame(dt) });
    this.stage.renderer.toneMapping = THREE.NoToneMapping;
    this.ui = new GameUi({ app: 'ryby', root, sound: (n) => this.audio.ui(n), outMs: 320 });
    this.hud = new Hud(this.save, this.world, {
      pause: () => this.pause(),
      bait: (id) => this.outing?.bait(id),
      feed: () => this.outing?.feed(),
      strip: (i) => this.outing?.dismiss(i as 0 | 1),
      sound: (n) => this.audio.ui(n),
    });
    const back = () => void this.ui.back();
    const locked = (place: LocationId, needs: number) => {
      const left = needs - count(this.save.data.diary);
      this.ui.toast({ text: waterOf(place).name, sub: `Ještě ${left} ${left === 1 ? 'nový druh' : left < 5 ? 'nové druhy' : 'nových druhů'} v deníku`, icon: picture('icon.denik', 38), ms: 2200 });
    };
    this.title = new Title(this.ui, this.save, { open: (c) => (c === 'kam' ? this.setOut() : this.ui.go(c)), settings: () => this.settings(), help: () => void helpSheet(this.ui) });
    this.where = new WhereScreen(this.save, { look: () => void this.look(), dress: () => this.redress(), play: () => void this.play(this.where.two ? 'duo' : 'volno'), back, locked, weather: (p) => this.weather(p), favour: () => this.favour });
    this.races = new RacesScreen(this.save, { look: () => void this.look(), play: () => void this.play('zavod'), back, locked, toast: (text, sub) => this.ui.toast({ text, sub, icon: picture('icon.pohar', 38), ms: 2600 }) });
    this.shop = new ShopScreen(this.save, {
      wear: () => {
        this.trying = null;
        this.redress();
      },
      try: (kind, id) => {
        this.trying = { kind, id };
        this.redress();
        this.audio.ui('wear');
      },
      back,
      bought: () => this.audio.ui('buy'),
      poor: (n) => {
        this.audio.ui('no');
        this.ui.toast({ text: `Chybí ${n} ${scalesWord(n)}`, sub: 'Dostaneš je za ryby, úkoly a závody.', icon: picture('scale', 34), ms: 2200 });
      },
    });
    this.diary = new DiaryScreen(this.save, { back: () => this.ui.go(this.diaryFrom), sound: (n) => this.audio.ui(n) });
    this.tank = new TankScreen(this.save, {
      look: () => void this.look(),
      back,
      page: (id) => this.ui.go('denik', { species: id }),
      locked,
      fishing: () => this.setOut(),
    });
    // papers are stamped and painted by CSS; the sound follows the picture
    root.addEventListener('animationstart', (e) => {
      const name = ({ stamp: 'stamp', ink: 'paint', medal: 'medal' } as Record<string, string>)[e.animationName];
      if (name) this.audio.ui(name);
    });
    this.world.onNoise = (n, x) => this.role !== 'wait' && this.audio.noise(n, Math.max(-1, Math.min(1, x / 8)));
    this.screens();
    this.pointer(canvas);
    this.watch();
  }

  async boot(): Promise<void> {
    renewWhen(() => this.ui.current === 'title' && !this.ui.covered);
    this.veil.cover(null);
    this.motion();
    await loadSheets(this.season === 'zima');
    paintTexture();
    const at = this.straight();
    await this.put(at ? this.planOf(at) : { place: this.save.data.last.place }, at ? 'wait' : 'title');
    this.stage.start();
    recordActivity('ryby', this.activity());
    if (at) await this.play(at);
    else if (!this.hash()) this.ui.go('title');
    document.querySelector('.boot')?.classList.add('is-gone');
    await this.veil.open(prefersReducedMotion(), 0.5, 0.42, 1300);
    document.querySelector('.boot')?.remove();
    this.audio.load();
  }

  // ---------------------------------------------------------------- today

  get season(): Season {
    const s = this.save.data.prefs.season;
    return s === 'auto' ? seasonOf(new Date()) : s;
  }

  weather(p: LocationId): Weather {
    return weatherAt(p, this.season);
  }

  get favour(): Species {
    return fishOfDay(dayKey(), this.save.data.diary);
  }

  /** what the anglers are called: the family name if there is one, otherwise the figure */
  name(i: 0 | 1): string {
    const who = PEOPLE.find((p) => p.id === (i ? this.save.mate.who : this.save.data.outfit.who))!.name;
    return i ? who : getPlayerName('ryby').trim() || who;
  }

  // ---------------------------------------------------------------- behind the glass

  private person(i: 0 | 1): Person {
    const { mate } = this.save;
    const { outfit } = this.save.data;
    const t = i === 0 ? this.trying : null;
    const pick = (k: 'rod' | 'bait' | 'float' | 'hat') => (t?.kind === k ? t.id : outfit[k]);
    return {
      who: i ? mate.who : (outfit.who as Person['who']),
      hat: i ? mate.hat : pick('hat'),
      rod: rodOf(pick('rod')),
      bait: baitOf(pick('bait')),
      float: (i ? 'korek' : pick('float')) as FloatId,
      side: i ? -1 : 1,
    };
  }

  private scenery(p: Plan, role: Role): Scenery {
    const now = new Date();
    const clock = p.hour ? clockOf(p.hour) : (now.getHours() + now.getMinutes() / 60) / 24;
    const dark = isNight(clock);
    return {
      place: p.place,
      mood: { clock, weather: p.tank ? 'jasno' : this.weather(p.place), season: this.season },
      people: p.tank ? [] : p.two ? [this.person(0), this.person(1)] : [this.person(0)],
      cat: !p.tank,
      xmas: isChristmas(now) && this.season === 'zima' && !p.tank,
      airy: role === 'title',
      vodnik: dark && !p.tank && !p.two && (!this.save.has('hat', 'vodnik') || Math.random() < 0.3),
    };
  }

  private async put(p: Plan, role: Role): Promise<void> {
    const { world, save } = this;
    const s = this.scenery(p, role);
    if (s.mood.season === 'zima') await loadSheets(true);
    this.outing = null;
    world.clear();
    world.known = known(save.data.diary);
    world.open(s);
    this.plan = p;
    this.role = role;
    this.game = new Fishing({
      pool: world.pool(),
      env: { place: s.place, clock: s.mood.clock, weather: s.mood.weather, season: s.mood.season },
      rng: new Rng(),
      level: role === 'title' ? 'lehka' : save.data.prefs.level,
      rigs: s.people.map((x) => ({ side: x.side, rod: x.rod, bait: x.bait })),
      known: world.known,
      favour: this.favour.id,
      crowd: p.tank ? 0 : undefined,
      junk: save.data.finds,
      clean: role === 'title',
    });
    world.game = this.game;
    if (p.tank) this.stock(this.game, p.place);
    this.bot.reset();
    world.view.whole();
    this.frameTank();
    world.calm = prefersReducedMotion();
    world.update(0, this.t);
    await this.stage.warm(world.scene, world.view.camera);
    this.audio.place({ place: s.place, mood: s.mood, tank: !!p.tank, far: role === 'title' || role === 'wait' });
    this.dirty = 3;
  }

  /** everybody from the diary who lives in this water */
  private stock(g: Fishing, place: LocationId): void {
    const { diary } = this.save.data;
    const most = this.world.view.frame.upright ? 20 : 30;
    const here = SPECIES.filter((s) => s.locations.includes(place) && diary[s.id]).sort((a, b) => b.rarity - a.rarity);
    for (const s of here.slice(0, most)) {
      const best = diary[s.id]!.best || (s.sizeMin + s.sizeMax) / 2;
      const n = s.sizeMax <= 26 ? 3 : 1;
      for (let i = 0; i < n && g.fish.length < most + 6; i++) g.spawn(true, s, { cm: i ? best * (0.65 + Math.random() * 0.25) : best }).stay = 1e9;
    }
  }

  /** The aquarium looks under the surface. */
  private frameTank(): void {
    if (this.role !== 'tank') return;
    const { frame } = this.world.view;
    this.world.view.closer(0, -frame.depth / 2 - 0.2, frame.upright ? 1.22 : 1.3);
  }

  /** A new picture; the old one dissolves over it. When several are asked for at once, the last one wins. */
  private async change(p: Plan, role: Role): Promise<boolean> {
    const job = ++this.job;
    const calm = prefersReducedMotion();
    if (!calm) {
      this.draw();
      this.veil.cover(this.stage.renderer.domElement);
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (job !== this.job) return false;
    await this.put(p, role);
    if (job !== this.job) return false;
    this.draw();
    void this.veil.open(calm, this.tapped.x, this.tapped.y);
    return true;
  }

  /** what stands behind the panel that is open now */
  private async look(): Promise<void> {
    const { current } = this.ui;
    if (current === 'kam') await this.change({ place: this.where.place, hour: this.where.hour, two: this.where.two }, 'wait');
    else if (current === 'zavody') await this.change({ place: this.races.race.place, hour: 'den' }, 'wait');
    else if (current === 'akvarium') await this.change({ place: this.tank.place, hour: 'den', tank: true }, 'tank');
  }

  /** new clothes and tackle on the one who sits by the water */
  redress(): void {
    const n = this.world.scenery.people.length;
    for (let i = 0; i < n; i++) this.world.dress(i, this.person(i as 0 | 1));
    const r = this.game?.rigs[0];
    if (r) [r.rod, r.bait] = [this.person(0).rod, this.person(0).bait];
    this.dirty = 3;
  }

  private fit(w: number, hgt: number): void {
    this.world.resize(w, hgt);
    if (this.game && this.world.scenery) this.game.refit(this.world.pool());
    this.frameTank();
    this.dirty = 3;
  }

  // ---------------------------------------------------------------- pages

  private screens(): void {
    const { ui, audio } = this;
    const scene = (plan: () => Plan, role: Role) => {
      if (this.role !== role || JSON.stringify(plan()) !== JSON.stringify(this.plan)) void this.change(plan(), role);
    };
    ui.screen('title', {
      el: this.title.el,
      back: 'exit',
      enter: () => {
        this.title.refresh();
        audio.music('menu');
        scene(() => ({ place: this.save.data.last.place }), 'title');
      },
    });
    ui.screen('kam', {
      el: this.where.el,
      back: 'title',
      enter: () => {
        this.where.show();
        audio.music('menu');
        scene(() => ({ place: this.where.place, hour: this.where.hour, two: this.where.two }), 'wait');
      },
    });
    ui.screen('zavody', {
      el: this.races.el,
      back: 'title',
      enter: () => {
        this.races.show();
        audio.music('menu');
        scene(() => ({ place: this.races.race.place, hour: 'den' }), 'wait');
      },
    });
    ui.screen('vybava', {
      el: this.shop.el,
      back: 'title',
      enter: () => {
        this.shop.show();
        audio.music('menu');
        scene(() => ({ place: this.save.data.last.place, hour: 'den' }), 'wait');
      },
      leave: () => {
        this.trying = null;
        this.redress();
      },
    });
    ui.screen('denik', {
      el: this.diary.el,
      back: () => this.diary.back(),
      enter: (p, from) => {
        this.diaryFrom = from === 'akvarium' ? 'akvarium' : 'title';
        this.diary.show((p as Parameters<DiaryScreen['show']>[0]) ?? {});
        audio.music('menu');
      },
    });
    ui.screen('akvarium', {
      el: this.tank.el,
      back: 'title',
      enter: () => {
        this.tank.show();
        audio.music('tank');
        scene(() => ({ place: this.tank.place, hour: 'den', tank: true }), 'tank');
      },
    });
    ui.screen('voda', { el: this.hud.el, back: () => this.pause() });
    ui.onChange(() => {
      const playing = ui.current === 'voda' && !ui.covered;
      this.input.playing = playing;
      if (!playing) {
        this.input.reset();
        this.outing?.drop();
        audio.pull({ on: false, tension: 0, reel: false, run: false });
      }
      audio.muffle(ui.current === 'voda' && ui.covered);
      ui.keepAwake(ui.current === 'voda');
      this.dirty = 3;
    });
  }
  private diaryFrom: 'title' | 'akvarium' = 'title';

  private watch(): void {
    const { input, ui } = this;
    ui.guard(() => ui.current === 'voda' && !!this.outing && !this.outing.over && this.outing.kind === 'zavod');
    input.onHold = (hand, on) => {
      if (on ? !ui.covered && ui.current === 'voda' : true) this.outing?.hold(hand, on);
    };
    input.onKey = (k) => {
      if (ui.covered || ui.current !== 'voda') return;
      if (k === 'pause') this.pause();
      else if (k === 'feed') this.outing?.feed();
      else this.hud.pickBait(Number(k.slice(4)) - 1);
    };
    input.onMenu = (a) => {
      const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const;
      if (a === 'press') ui.press();
      else if (a === 'back') ui.back();
      else ui.move(way[a]);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause(true);
      this.audio.sleep(document.hidden);
    });
    subscribeSettings(() => this.motion());
    window.addEventListener('hashchange', () => ui.current !== 'voda' && this.hash());
  }

  private motion(): void {
    this.world.calm = prefersReducedMotion();
  }

  private get asked(): string {
    return decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  }

  /** garon.cz/ryby/#rybnik (or another open water) starts fishing at once, #dva a duel, #zavod a race. */
  private straight(): Kind | null {
    const id = this.asked;
    const { diary } = this.save.data;
    if (id === 'zavod') {
      this.races.show();
      return 'zavod';
    }
    const water = WATERS.find((w) => w.id === id && w.needs <= count(diary));
    if (id !== 'dva' && !water) return null;
    this.where.show();
    if (water) this.where.place = water.id;
    this.where.hour = 'den';
    return water ? 'volno' : 'duo';
  }

  /** garon.cz/ryby/#denik, #zavody, #akvarium, #vybava, #kapr_obecny */
  private hash(): boolean {
    const id = this.asked;
    if (!id) return false;
    const at = this.straight();
    if (at) {
      void this.play(at);
      return true;
    }
    if (['denik', 'zavody', 'akvarium', 'vybava', 'kam'].includes(id)) {
      this.ui.go('title');
      this.ui.go(id);
      return true;
    }
    if (!SPECIES_BY_ID.has(id)) return false;
    this.ui.go('title');
    this.ui.go('denik', { species: id });
    return true;
  }

  // ---------------------------------------------------------------- fingers on the glass

  private pointer(canvas: HTMLCanvasElement): void {
    const at = (e: PointerEvent) => ({ u: e.clientX / this.stage.width, v: e.clientY / this.stage.height });
    window.addEventListener('pointerdown', (e) => (this.tapped = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }), { capture: true, passive: true });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const { u, v } = at(e);
      if (this.ui.current === 'voda' && this.outing) {
        canvas.setPointerCapture(e.pointerId);
        this.outing.down(e.pointerId, u, v, e.pointerType);
      } else if (this.role === 'tank') this.touchTank(u, v);
      else this.touchTitle(u, v);
    });
    canvas.addEventListener('pointermove', (e) => {
      const { u, v } = at(e);
      if (this.outing && this.ui.current === 'voda') this.outing.move(e.pointerId, u, v);
      else if (e.pointerType === 'mouse') this.world.view.lookX = u * 2 - 1;
    });
    canvas.addEventListener('pointerup', (e) => this.outing?.up(e.pointerId));
    canvas.addEventListener('pointercancel', (e) => this.outing?.up(e.pointerId, true));
  }

  private touchTitle(u: number, v: number): void {
    const p = this.world.under(u, v);
    if (p.y > 0.12) {
      const what = this.world.poke(u, v);
      if (what) this.poked(what);
    } else {
      this.world.specks.ring(p.x, -0.6, 1, 0.8);
      this.audio.ui('drip');
    }
  }

  private touchTank(u: number, v: number): void {
    const { world, game } = this;
    if (!game) return;
    const near = this.nearest(u, v);
    if (near) {
      this.tank.pick(near.sp);
      this.picked = near.id;
      this.audio.ui('bubble');
      return;
    }
    const p = world.under(u, v);
    world.crumbs(0, p.x, 14);
    game.food = { x: p.x, left: 11 };
    for (const f of game.fish) if (Math.abs(f.x - p.x) < 6) f.wait = Math.random() * 0.8;
    this.audio.ui('feed');
    this.tank.pick(null);
  }
  private picked = 0;

  private nearest(u: number, v: number) {
    const { world, game } = this;
    const aspect = this.stage.width / this.stage.height;
    let best = null;
    let top = 1;
    for (const f of game!.fish) {
      const s = world.spot(f.x, f.y, f.z);
      const e = world.spot(f.x + f.len * 0.5, f.y, f.z);
      const r = Math.max(0.035, Math.abs(e.u - s.u) * aspect);
      const d = Math.hypot((s.u - u) * aspect, (s.v - v) * 1.6) / r;
      if (d < top) {
        top = d;
        best = f;
      }
    }
    return best;
  }

  /** a duck, the cat, a bell … */
  poked(what: string): void {
    if (what === 'cat' || what === 'bell') this.audio.noise(what, 0);
    this.deed({ k: 'poke', what });
  }

  /** counts for grandfather's notes */
  deed(d: Deed): void {
    const { save } = this;
    const list = report(save.data.missions, count(save.data.diary), d);
    if (!list.length) {
      save.commit('missions');
      return;
    }
    for (const m of list) {
      save.add(m.reward);
      if (this.outing) this.outing.scales += m.reward;
      const tell = () => this.ui.toast({ text: 'Splněno!', sub: `${m.text} +${m.reward} ${scalesWord(m.reward)}`, icon: picture('scale', 34), ms: 4200 });
      // nobody reads notes in the middle of a race
      if (this.outing?.timed) this.outing.later(tell);
      else tell();
    }
    if (!this.outing?.timed) this.audio.jingle('mission');
    save.commit('missions');
    this.hud.money();
    if (this.ui.current === 'title') this.title.refresh();
  }

  // ---------------------------------------------------------------- by the water

  /** The big button. The very first time grandfather's letter comes before the water. */
  private setOut(): void {
    const { save, ui } = this;
    if (count(save.data.diary) || save.data.seen.includes('dopis')) {
      ui.go('kam');
      return;
    }
    void letterSheet(ui).closed.then(() => {
      save.firstTime('dopis');
      this.where.place = 'rybnik';
      this.where.hour = 'den';
      void this.play('volno');
    });
  }

  private planOf(kind: Kind): Plan {
    const { races, where } = this;
    return kind === 'zavod' ? { place: races.race.place, hour: 'den' } : { place: where.place, hour: where.hour, two: kind === 'duo' };
  }

  async play(kind: Kind): Promise<void> {
    const { save, ui } = this;
    this.race = kind === 'zavod' ? { ...this.races.race } : null;
    const p = this.planOf(kind);
    this.trying = null;
    // the water already waits behind the panel
    const same = this.role === 'wait' && JSON.stringify(p) === JSON.stringify(this.plan);
    if (!same && !(await this.change(p, 'wait'))) return;
    this.role = 'game';
    save.update('stats', (s) => s.outings++);
    const g = this.game!;
    g.o.level = save.data.prefs.level;
    this.outing = new Outing(this, kind, g, this.race);
    this.input.two = kind === 'duo';
    this.audio.near();
    this.audio.music(kind === 'volno' ? p.place : 'race');
    ui.go('voda');
  }

  /** the same once more, or another race */
  async again(race?: RaceId): Promise<void> {
    const kind = this.outing?.kind ?? 'volno';
    if (race) this.races.race = race;
    this.role = 'title';
    await this.play(kind);
  }

  /** straight to another water */
  go(place: LocationId): void {
    this.where.place = place;
    this.save.update('last', (l) => (l.place = place));
    void this.play('volno');
  }

  home(): void {
    const kind = this.outing?.kind;
    this.outing = null;
    this.ui.go(kind === 'zavod' ? 'zavody' : 'title');
  }

  outingDone(o: Outing): void {
    recordActivity('ryby', this.activity());
    void o;
  }

  pause(quiet = false): void {
    const { ui, outing } = this;
    if (ui.current !== 'voda' || ui.covered || !outing || outing.over) return;
    if (this.hud.trayOpen && !quiet) return this.hud.openTray(false);
    const race = outing.kind !== 'volno';
    void pauseSheet(ui, race ? 'Pauza' : `Přestávka ${waterOf(this.plan.place).at}`, race).closed.then((c) => {
      if (this.outing !== outing) return;
      if (c === 'quit') void (race ? this.home() : outing.finish());
      else if (c === 'again') void this.again();
      else if (c === 'settings') this.settings();
      else if (c === 'help') helpSheet(ui);
    });
  }

  private settings(): void {
    const { save } = this;
    const { prefs } = save.data;
    this.ui.openSettings({
      rows: [
        {
          kind: 'choice',
          label: 'Obtížnost',
          options: [
            { value: 'lehka', label: 'Lehká' },
            { value: 'normalni', label: 'Normální' },
            { value: 'tezka', label: 'Těžká' },
          ],
          get: () => prefs.level,
          set: (v) => {
            save.update('prefs', (p) => (p.level = v as typeof p.level));
            if (this.game && this.role === 'game') this.game.o.level = save.data.prefs.level;
          },
        },
        {
          kind: 'choice',
          label: 'Roční období',
          options: [
            { value: 'auto', label: 'Teď' },
            { value: 'jaro', label: 'Jaro' },
            { value: 'leto', label: 'Léto' },
            { value: 'podzim', label: 'Podzim' },
            { value: 'zima', label: 'Zima' },
          ],
          get: () => prefs.season,
          set: (v) => {
            save.update('prefs', (p) => (p.season = v as typeof p.season));
            // not under the hands of somebody who fishes
            if (this.role !== 'game') void this.change(this.plan, this.role);
          },
        },
        { kind: 'switch', label: 'Rady u vody', get: () => prefs.hints, set: (v) => save.update('prefs', (p) => (p.hints = v)) },
      ],
      reset: {
        text: 'Zmizí deník, šupiny, výbava i poháry.',
        run: () => {
          save.resetAll();
          location.hash = '';
          location.reload();
        },
      },
    });
  }

  private activity() {
    const n = count(this.save.data.diary);
    return { metric: { value: n, of: TOTAL, unit: ['druh', 'druhy', 'druhů'] as const }, progress: n / TOTAL };
  }

  // ---------------------------------------------------------------- every frame

  private draw(): void {
    this.stage.render(this.world.scene, this.world.view.camera);
  }

  private frame(dt: number): void {
    const { world, ui, game, outing } = this;
    this.input.tick();
    if (!world.scenery || !game) return;
    // the diary covers nearly everything; a sheet over a running game stops the time
    const still = ui.current === 'denik' || (ui.covered && this.role === 'game' && !!outing && !outing.over && ui.root.querySelector('.gk-sheet--small, .gk-sheet--settings, .gk-sheet--help') !== null);
    if (still) {
      if (this.dirty-- <= 0) return;
      world.update(0, this.t);
      this.draw();
      return;
    }
    this.t += dt;
    if (outing && this.role === 'game') {
      if (!ui.covered && !outing.over) outing.frame(dt);
    } else {
      if (this.role === 'title') this.bot.play(game, world, dt);
      game.step(dt);
      for (const e of game.events) world.play(e);
      game.events.length = 0;
      if (this.role === 'tank') this.follow(dt);
    }
    world.update(dt, this.t);
    this.draw();
  }

  private follow(dt: number): void {
    const f = this.tank.picked ? this.game!.fish.find((x) => x.id === this.picked) : null;
    if (!f) return;
    const s = this.world.spot(f.x, f.y - f.len * 0.28, f.z);
    this.tank.follow(Math.max(90, Math.min(this.stage.width - 90, s.u * this.stage.width)), Math.min(this.stage.height - 150, s.v * this.stage.height), dt);
  }
}

/** Fishes behind the title, slowly and with all the time in the world. */
class Demo {
  private wait = 2;

  reset(): void {
    this.wait = 1.6;
  }

  play(g: Fishing, w: World, dt: number): void {
    const r = g.rigs[0];
    if (!r) return;
    this.wait -= dt;
    if (r.state === 'idle' && this.wait <= 0) {
      const [a, b] = g.limits(0);
      const x = a + (b - a) * (0.35 + Math.random() * 0.5);
      g.cast(0, x, g.o.pool.bed(x) * (0.4 + Math.random() * 0.4));
      r.hold = false;
    } else if (r.state === 'fight') r.hold = r.mode === 'rest' || r.tension < 0.5;
    else if (r.state === 'show') {
      r.hold = false;
      if (r.t < 3) return;
      w.letGo(0);
      g.done(0);
      this.wait = 5;
    }
  }
}
