/** One trip to the water: fingers and keys, what bites, what gets written down, advice, and the clock of a race. */
import type { App } from './app';
import { Rng } from './core/rng';
import { CHEST, findOf } from './data/finds';
import type { Deed } from './data/missions';
import { SPECIES_BY_ID, type Species } from './data/species';
import { baitOf, type BaitId, type HatId } from './data/tackle';
import { DAY, waterOf } from './data/waters';
import type { Catch, Ev, Fishing, Rig } from './game/fishing';
import { chestOpens, count, dayKey, goldenChance, isCarpTime, known, missingAt, write, type Wish } from './game/progress';
import { board, keyOf, plan, PRIZES, RACE_TIME, raceOpen, type RaceId, type RivalPlan } from './game/races';
import { isNight } from './game/rules';
import { prefersReducedMotion } from './kit/settings';
import { speak } from './kit/speech';
import { picture } from './scene/atlas';
import { chestSheet, duoSheet, findSheet, hatSheet, haulSheet, pageSheet, raceSheet, rankSheet, vodnikSheet, waterSheet, wishSheet, type Haul } from './ui/leaflets';
import { lessonLine, OOPS, type Hands } from './ui/lesson';
import { spoken } from './ui/page';

export type Kind = 'volno' | 'duo' | 'zavod';
type Side = 0 | 1;

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** how long a fish hangs on the rod before it goes back by itself */
const HANG = { volno: 3.2, duo: 1.25, zavod: 1.25 } as const;

export class Outing {
  readonly haul: [Haul[], Haul[]] = [[], []];
  scales = 0;
  hands: Hands;
  /** time of a race or a duel */
  clock = 0;
  private ready: number;
  /** what the countdown shows */
  private beat = 9;
  private ending = false;
  private gone = false;
  private hang = [0, 0];
  private strips: (HTMLElement | null)[] = [null, null];
  private earned = [0, 0];
  private news: (() => Promise<unknown>)[] = [];
  private telling = false;
  private fingers = new Map<number, { rig: Side; aim: boolean }>();
  /** where the keys point, one for each hand */
  private cursor: { x: number; y: number }[] = [];
  private keyAim = [false, false];
  private rivals: RivalPlan[] = [];
  private heard = new Set<object>();
  private lesson: boolean;
  private lured = false;
  private idle = 0;
  private wait = 0;
  private slow = 0;
  private tips = new Map<string, number>();
  private deal: number | null = null;
  private rng = new Rng();
  private goldIn = 25;
  private mouse = 0;

  constructor(private app: App, readonly kind: Kind, readonly game: Fishing, readonly race: RaceId | null) {
    const { save, ui, hud } = app;
    this.hands = ui.root.hasAttribute('data-touch') ? 'touch' : ui.input === 'keys' && !matchMedia('(pointer: fine)').matches ? 'keys' : 'mouse';
    this.lesson = kind === 'volno' && !save.data.seen.includes('lekce');
    game.o.lesson = this.lesson;
    this.ready = kind === 'volno' ? 0 : 3.6;
    if (race) this.rivals = plan(this.rng, race);
    game.rigs.forEach((_, i) => {
      const [a, b] = game.limits(i);
      const x = a + (b - a) * (game.rigs[i]!.side > 0 ? 0.6 : 0.4);
      this.cursor[i] = { x, y: game.o.pool.bed(x) * 0.55 };
    });
    hud.open(kind);
    if (kind !== 'duo') hud.setBait(game.rigs[0]!.bait.id);
    hud.setFeeds(game.feeds, false);
    if (kind !== 'volno') {
      hud.time(RACE_TIME);
      this.scores();
    }
    if (kind === 'duo' && !ui.root.hasAttribute('data-touch')) hud.hint('Vlevo <kbd>A</kbd><kbd>D</kbd><kbd>W</kbd><kbd>S</kbd> a <kbd>mezerník</kbd>, vpravo šipky a <kbd>Enter</kbd>.', 9);
    else if (kind === 'duo') hud.hint('Každý chytá na své půlce obrazovky.', 6);
    // somebody who came straight to the race and has never cast a line
    else if (kind === 'zavod' && !save.data.seen.includes('lekce')) hud.hint(lessonLine(game.rigs[0]!, this.hands), 9);
  }

  private get world() {
    return this.app.world;
  }
  private get env() {
    return this.game.o.env;
  }
  get timed(): boolean {
    return this.kind !== 'volno';
  }
  /** said after the finish */
  later(tell: () => void): void {
    this.news.push(async () => tell());
  }

  // ---------------------------------------------------------------- fingers, keys, gamepads

  private rigAt(u: number): Side {
    return this.kind === 'duo' && u > 0.5 ? 1 : 0;
  }

  down(id: number, u: number, v: number, type: string): void {
    const { app, game, world } = this;
    this.hands = type === 'mouse' ? 'mouse' : 'touch';
    if (app.hud.trayOpen) return app.hud.openTray(false);
    const i = this.rigAt(u);
    const r = game.rigs[i]!;
    const p = world.under(u, v);
    if (r.state === 'show' || r.state === 'land') return this.dismiss(i);
    if (r.state === 'fight' || r.state === 'bite') return this.grab(id, i);
    if (p.y > 0.12) {
      const what = world.poke(u, v);
      if (what) this.poked(what);
      return;
    }
    if (this.ready > 0 || this.ending || r.state === 'fly') return;
    if (r.state !== 'idle') {
      // near the hook or its line: a twitch; anywhere else: a new cast
      const near = r.bait.way === 'privlac' || (Math.abs(p.x - r.hx) < 1 && p.y > r.hy - 0.9) || r.fish !== null;
      if (near) return this.grab(id, i);
    }
    this.fingers.set(id, { rig: i, aim: true });
    this.point(i, p.x, p.y);
  }

  private grab(id: number, i: Side): void {
    this.fingers.set(id, { rig: i, aim: false });
    this.press(i);
  }

  move(id: number, u: number, v: number): void {
    this.mouse = u * 2 - 1;
    const f = this.fingers.get(id);
    if (!f?.aim) return;
    const p = this.world.under(u, v);
    this.point(f.rig, p.x, p.y);
  }

  up(id: number, cancelled = false): void {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (!f.aim) return this.game.release(f.rig);
    const aim = this.world.aiming[f.rig];
    this.world.aiming[f.rig] = null;
    if (aim && !cancelled) this.cast(f.rig, aim.x, aim.y);
  }

  /** nothing is held any more (pause, lost focus) */
  drop(): void {
    this.fingers.clear();
    this.world.aiming[0] = this.world.aiming[1] = null;
    this.keyAim = [false, false];
    this.game.rigs.forEach((_, i) => this.game.release(i));
  }

  private point(i: Side, x: number, y: number): void {
    const { game } = this;
    const r = game.rigs[i]!;
    const [a, b] = game.limits(i);
    const far = r.side > 0 ? x > b + 0.7 : x < a - 0.7;
    if (far) this.advise('dosah', 'Dál tenhle prut nedohodí. V kůlně mají delší.', 4);
    const cx = clamp(x, a, b);
    const top = r.bait.way === 'hladina';
    this.world.aiming[i] = { x: cx, y: top ? 0 : clamp(y, game.o.pool.bed(cx) + 0.13, -0.35), far, deep: !top };
  }

  private cast(i: Side, x: number, y: number): void {
    if (this.ready > 0 || this.ending) return;
    if (!this.game.cast(i, x, y)) return;
    this.idle = this.wait = 0;
    this.cursor[i] = { x, y };
  }

  private press(i: Side): void {
    this.game.press(i);
  }

  /** the one button of a keyboard or a gamepad */
  hold(hand: Side, on: boolean): void {
    this.hands = 'keys';
    const i: Side = this.kind === 'duo' ? hand : 0;
    const r = this.game.rigs[i]!;
    if (!on) return this.game.release(i);
    if (r.state === 'show' || r.state === 'land') return this.dismiss(i);
    const aim = this.world.aiming[i];
    if (r.state === 'idle' || (aim && this.keyAim[i])) {
      const c = aim ?? this.cursor[i]!;
      this.world.aiming[i] = null;
      this.keyAim[i] = false;
      this.cast(i, c.x, c.y);
    } else this.press(i);
  }

  private keys(dt: number): void {
    this.game.rigs.forEach((r, n) => {
      const i = n as Side;
      const h = this.app.input.hands[i];
      const can = (r.state === 'idle' || ((r.state === 'wait' || r.state === 'sink') && r.bait.way !== 'privlac' && !r.fish)) && !this.ending;
      if (!can) {
        if (this.keyAim[i]) this.world.aiming[i] = null;
        this.keyAim[i] = false;
        return;
      }
      if (!h.x && !h.y) return;
      this.hands = 'keys';
      this.keyAim[i] = true;
      const [a, b] = this.game.limits(i);
      const c = this.cursor[i]!;
      c.x = clamp(c.x + h.x * dt * 4.6, a, b);
      c.y = clamp(c.y - h.y * dt * 3.6, this.game.o.pool.bed(c.x) + 0.13, -0.35);
      this.point(i, c.x, c.y);
    });
  }

  // ---------------------------------------------------------------- things in the box

  bait(id: BaitId): void {
    const { app, game } = this;
    const r = game.rigs[0]!;
    if (r.state === 'fight' || r.state === 'land' || r.state === 'show') return;
    app.save.update('outfit', (o) => (o.bait = id));
    game.letGo(0);
    r.bait = baitOf(id);
    app.redress();
    app.hud.setBait(id);
    if (id === 'trpytka') this.advise('trpytka', 'Nahoď a pak drž: třpytka plave k tobě. Když pustíš, klesá.', 7);
    else if (id === 'muska') this.advise('muska', 'Muška plave na hladině. Čekej, až ji něco slízne.', 6);
    else if (id === 'rohlik') this.advise('rohlik', 'Rohlík plave na hladině. A kachny ho milují.', 6);
  }

  feed(): void {
    const { game } = this;
    const r = game.rigs[0]!;
    if (game.food || r.state === 'land' || r.state === 'show') return;
    const [a, b] = game.limits(0);
    const x = r.state === 'idle' || r.state === 'fly' ? this.cursor[0]!.x : r.hx;
    if (game.feed(0, clamp(x, a, b))) this.app.hud.setFeeds(game.feeds, true);
  }

  // ---------------------------------------------------------------- advice

  /** a tip that is shown only a few times in life */
  private advise(id: string, text: string, seconds = 5, times = 2): void {
    const { save, hud } = this.app;
    if (this.lesson || this.kind === 'duo' || !save.data.prefs.hints) return;
    const last = this.tips.get(id);
    if (last !== undefined && this.game.time - last < 30) return;
    const n = save.data.seen.filter((s) => s.startsWith(`rada:${id}:`)).length;
    if (n >= times) return;
    save.firstTime(`rada:${id}:${n}`);
    this.tips.set(id, this.game.time);
    hud.hint(text, seconds);
  }

  private teach(dt: number): void {
    const { app, game } = this;
    const r = game.rigs[0]!;
    if (this.lesson) {
      app.hud.hint(lessonLine(r, this.hands));
      return;
    }
    if (this.timed) return;
    if (r.state === 'idle') {
      // one message at a time
      if (!app.ui.toasting) this.idle += dt;
      if (this.idle > 1.5 && this.idle < 2) this.advise('hloubka', 'Čím níž do vody ťukneš, tím hlouběji bude návnada viset.', 6, 1);
      if (this.idle > 22 && !app.hud.hinting) app.hud.hint(this.hands === 'keys' ? 'Šipkami namiř, <kbd>mezerníkem</kbd> nahoď.' : 'Ťukni do vody a nahoď.', 6);
    } else this.idle = 0;
    if (r.state === 'wait' && !r.fish) {
      this.wait += dt;
      if (this.wait > 16 && this.wait < 16.5) this.advise('skubni', r.bait.way === 'privlac' ? 'Drž, ať třpytka plave.' : 'Ťukni na splávek a návnada se pohne. Dravce to vzbudí.', 6);
      if (this.wait > 34 && this.wait < 34.5 && game.feeds > 0) this.advise('krmeni', 'Neberou? Zkus krmení, ryby se k němu stáhnou.', 6);
      if (this.wait > 55 && this.wait < 55.5) this.advise('misto', 'Zkus jiné místo, hloubku nebo návnadu.', 6);
    } else if (r.state !== 'sink') this.wait = 0;
  }

  // ---------------------------------------------------------------- every frame

  frame(dt: number): void {
    const { app, game, world } = this;
    const { hud } = app;
    if (this.ready > 0) {
      this.ready -= dt;
      const now = Math.max(0, Math.ceil(this.ready - 0.6));
      if (now !== this.beat) {
        this.beat = now;
        hud.count(now ? String(now) : 'Teď!');
        app.audio.ui(now ? 'count' : 'start');
      }
    } else if (this.timed && !this.ending) {
      this.clock += dt;
      hud.time(RACE_TIME - this.clock);
      app.audio.hurry(RACE_TIME - this.clock);
      if (this.clock >= RACE_TIME) this.whistle();
    }
    this.keys(dt);
    this.slow = Math.max(0, this.slow - dt);
    game.step(dt * (this.slow > 0 ? 0.42 : 1));
    for (const e of game.events) this.happen(e);
    game.events.length = 0;
    // the fish on the rod goes back after a while
    game.rigs.forEach((r, i) => {
      if (r.state === 'show' && this.hang[i]! > 0 && (this.hang[i]! -= dt) <= 0) this.putBack(i as Side);
    });
    if (this.rivals.length && this.ready <= 0) this.listen();
    if (this.ending && !this.gone && game.rigs.every((r) => r.state !== 'fight' && r.state !== 'land' && r.state !== 'show')) this.close();
    if (!game.food) hud.setFeeds(game.feeds, false);
    this.tickPage(dt);
    this.lure();
    this.teach(dt);
    this.golden(dt);
    if (this.kind === 'volno') this.time(dt);
    this.look(world.view);
    hud.update(dt, game.rigs, app.stage.width, app.stage.height);
    const r = game.rigs[0]!;
    const q = game.rigs[1];
    const f = q && q.state === 'fight' && (r.state !== 'fight' || q.tension > r.tension) ? q : r;
    app.audio.pull({ on: f.state === 'fight', tension: f.tension, reel: f.hold && f.state !== 'idle', run: f.mode === 'run' });
  }

  /** the day goes on */
  private time(dt: number): void {
    const { mood } = this.world.scenery;
    const night = isNight(mood.clock);
    mood.clock = (mood.clock + dt / DAY) % 1;
    this.env.clock = mood.clock;
    this.app.audio.hour();
    if (night && !isNight(mood.clock) && this.deal !== null) {
      this.deal = null;
      this.world.life.goodbye();
      this.app.hud.hint('Rozednilo se a vodník je pryč. Třeba zase zítra v noci.', 6);
    }
  }

  /** leans towards what matters */
  private look(view: App['world']['view']): void {
    const r = this.game.rigs[0]!;
    const { upright } = view.frame;
    if (this.kind === 'duo' || prefersReducedMotion()) {
      view.whole();
      view.lookX = 0;
      return;
    }
    const tip = this.world.seats[0]!.angler.tip;
    if (r.state === 'fight') view.closer(tip.x + (r.hx - tip.x) * 0.55, -view.frame.depth * 0.24, upright ? 1.08 : 1.14);
    else if (r.state === 'land' || r.state === 'show') view.closer(tip.x + 0.6, 0.5, upright ? 1.16 : 1.3);
    else view.whole();
    view.lookX = r.state === 'idle' || this.hands === 'mouse' ? this.mouse * 0.7 : clamp(r.hx / this.game.o.pool.half, -1, 1) * 0.8;
  }

  private pan(x: number): number {
    return clamp(x / this.game.o.pool.half, -1, 1);
  }

  private happen(e: Ev): void {
    const { app, world, game } = this;
    const { hud, audio } = app;
    world.play(e);
    audio.event(e, 'x' in e ? this.pan(e.x) : 'rig' in e ? this.pan(game.rigs[e.rig]!.hx) : 0);
    switch (e.k) {
      case 'plop':
        // the first fish of a life comes by itself
        if (this.lesson && !this.lured) {
          this.lured = true;
          const r = game.rigs[0]!;
          const f = game.spawn(true, SPECIES_BY_ID.get('okoun_ricni')!, { cm: 17 });
          f.x = clamp(r.fx + (r.fx > 0 ? -3.4 : 3.4), -game.o.pool.half * 0.8, game.o.pool.half * 0.8);
          f.y = Math.max(game.o.pool.bed(f.x) + 0.4, r.depth);
          f.z = -1.4;
          f.shy = 1.1;
        }
        break;
      case 'bite':
        hud.bite(e.rig, true);
        buzz(35);
        break;
      case 'hook':
        hud.bite(e.rig, false);
        if (!this.lesson && this.kind === 'volno') this.advise('tah', 'Drž a navíjej. Když ručička leze do červené, na chvilku pusť.', 5);
        break;
      case 'early':
      case 'miss':
        hud.bite(e.rig, false);
        if (!this.lesson) this.advise(e.k, OOPS[e.k], 4.5, 4);
        break;
      case 'snap':
      case 'slip':
        this.advise(e.k, OOPS[e.k], 5, 4);
        if (e.k === 'snap') buzz([40, 50, 90]);
        this.game.release(e.rig);
        break;
      case 'jump':
        if (this.kind === 'volno' && e.len > 0.9 && !prefersReducedMotion()) this.slow = 0.5;
        break;
      case 'land':
        hud.hint(null);
        this.landed(e.rig as Side, e.catch);
        break;
      case 'eaten':
        this.deed({ k: 'duck' });
        if (this.kind === 'volno') hud.hint('Kachna byla rychlejší. Dobrou chuť!', 4);
        break;
      case 'end':
        this.advise('proud', 'Proud odnesl návnadu až na konec. Nahoď znovu.', 5, 3);
        break;
      case 'rare':
        if (this.kind === 'volno' && !this.lesson) hud.hint(e.fish.gold ? 'Mourek poskočil. Něco se tam zlatě zablesklo!' : 'Mourek zpozorněl. Poblíž plave něco vzácného.', 4.5);
        break;
      default:
    }
  }

  // ---------------------------------------------------------------- catches

  private landed(i: Side, c: Catch): void {
    const { app, game } = this;
    const { save, hud } = app;
    if (c.junk) return this.junk(i, c.junk);
    if (c.gold) return void this.wish(i);
    const r = game.rigs[i]!;
    const { data } = save;
    const today = dayKey();
    const { sp } = c;
    const w = write(data.diary, sp, c.cm, { day: today, place: this.env.place, bait: r.bait.id, trophy: c.trophy, favour: this.kind === 'volno' && app.favour.id === sp.id });
    this.world.known = known(data.diary);
    this.world.recolor();
    this.haul[i].push({ sp, cm: c.cm, first: w.first });
    this.scales += w.scales;
    save.add(w.scales);
    save.update('stats', (s) => {
      s.fish++;
      s.cm = Math.round((s.cm + c.cm) * 10) / 10;
    });
    save.commit('diary');
    if (this.lesson) {
      this.lesson = game.o.lesson = false;
      save.firstTime('lekce');
      hud.hint(null);
    }
    this.earned[i] = w.scales;
    const nth = this.haul[i].length;
    const fed = !!game.food && Math.abs(game.food.x - r.hx) < 3;
    const next = () => {
      if (w.water && this.timed) app.ui.toast({ text: `Nová voda: ${w.water.name}`, sub: 'Najdeš ji na mapě výprav.', icon: picture('icon.prut', 40) });
      else if (w.water) this.news.push(async () => (await waterSheet(app.ui, w.water!).closed) === 'go' && this.finish(w.water!.id));
      if (w.rank) {
        const rank = w.rank;
        this.news.unshift(async () => {
          app.audio.jingle('rank');
          await rankSheet(app.ui, rank, { name: app.name(0), who: data.outfit.who, hat: data.outfit.hat, species: count(data.diary) }).closed;
        });
      }
      this.deed({ k: 'fish', sp, cm: c.cm, env: { ...this.env }, bait: r.bait.id, first: w.first, trophy: c.trophy, fed, nth });
      this.vow();
      if (isCarpTime() && this.kind === 'volno' && sp.id.startsWith('kapr_')) this.carp();
    };
    app.audio.jingle(w.first ? 'new' : c.trophy ? 'trophy' : 'catch');
    if (w.first && this.kind === 'volno') {
      // colours first, the page after them
      this.hang[i] = 0;
      const entry = data.diary[sp.id]!;
      const open = () => {
        if (this.gone || game.rigs[i]!.state !== 'show') return;
        this.opening = null;
        const page = pageSheet(app.ui, sp, entry, { cm: c.cm, first: true, record: false, trophy: c.trophy, before: 0 }, w.scales);
        app.audio.ui('page');
        speak(spoken(sp, entry), { auto: true });
        const from = page.el.querySelector('.reward');
        void page.closed.then(() => {
          const box = from?.getBoundingClientRect() ?? null;
          this.putBack(i, box);
          next();
          void this.tell();
        });
      };
      this.opening = { left: prefersReducedMotion() ? 0.5 : 1.9, open };
      return;
    }
    this.strips[i] = hud.catch(c, sp, { record: w.record, first: w.first, scales: w.scales, rig: i });
    this.hang[i] = HANG[this.kind];
    next();
    if (this.timed) this.scores();
  }

  private opening: { left: number; open: () => void } | null = null;

  /** a page waits for the colours */
  private tickPage(dt: number): void {
    const o = this.opening;
    if (o && (o.left -= dt) <= 0) o.open();
  }

  /** a tap while something hangs on the rod */
  dismiss(i: Side): void {
    if (this.opening) this.opening.left = Math.min(this.opening.left, 0.05);
    else if (this.game.rigs[i]!.state === 'show' && this.hang[i]! < HANG[this.kind] - 0.35) this.putBack(i);
  }

  private putBack(i: Side, box: DOMRect | null = null): void {
    const { app, game, world } = this;
    if (game.rigs[i]!.state !== 'show') return;
    this.hang[i] = 0;
    const strip = this.strips[i];
    const from = box ?? strip?.getBoundingClientRect() ?? null;
    if (this.earned[i]) app.hud.earn(this.earned[i]!, from);
    this.earned[i] = 0;
    this.strips[i] = null;
    if (strip) app.hud.fold(strip);
    world.letGo(i);
    game.done(i);
    void this.tell();
  }

  /** what waited for the end of a race */
  private async rest(): Promise<void> {
    while (this.news.length) await this.news.shift()!();
  }

  /** licences, new waters and presents, one after another, never over a fight */
  private async tell(): Promise<void> {
    if (this.telling || this.timed) return;
    this.telling = true;
    while (this.news.length && !this.gone) {
      await new Promise((r) => setTimeout(r, 450));
      if (this.gone) break;
      await this.news.shift()!();
    }
    this.telling = false;
  }

  private junk(i: Side, id: string): void {
    const { app } = this;
    const { save } = app;
    const f = findOf(id);
    const fresh = !save.data.finds.includes(id);
    if (fresh) save.update('finds', (l) => l.push(id));
    save.add(2);
    this.scales += 2;
    this.earned[i] = 2;
    app.audio.jingle('junk');
    if (this.kind === 'volno' && fresh) {
      this.hang[i] = 0;
      this.opening = {
        left: 1.1,
        open: () => {
          this.opening = null;
          void findSheet(app.ui, f).closed.then(() => {
            this.putBack(i);
            if (chestOpens(save.data.finds) && save.firstTime('truhla'))
              this.news.push(async () => {
                app.audio.jingle('rank');
                await chestSheet(app.ui).closed;
                save.add(CHEST.scales);
                this.scales += CHEST.scales;
                app.hud.earn(CHEST.scales, null);
              });
            this.deed({ k: 'find', id });
            void this.tell();
          });
        },
      };
    } else {
      this.strips[i] = app.hud.note(picture(`junk.${id}`, 54), f.name, 'To už máme. Co ta voda všechno schová!', i);
      this.hang[i] = HANG[this.kind];
      this.deed({ k: 'find', id });
    }
  }

  /** something that counts for grandfather's notes */
  private deed(d: Deed): void {
    this.app.deed(d);
  }

  // ---------------------------------------------------------------- creatures and wonders

  poked(what: string): void {
    this.app.poked(what);
    if (what === 'vodnik') void this.vodnik();
  }

  private async vodnik(): Promise<void> {
    const { app } = this;
    const { save, ui } = app;
    if (this.kind !== 'volno' || this.game.rigs[0]!.state === 'fight') return;
    if (save.has('hat', 'vodnik')) {
      await vodnikSheet(ui, save.data.outfit.hat === 'vodnik' ? '„Brekeke! Ten klobouk ti sluší víc než mně.“' : '„Brekeke! A kdepak máš můj klobouk?“', false).closed;
      return;
    }
    if (this.deal !== null) {
      app.hud.hint(`Vodník: „Ještě ${this.deal === 1 ? 'jednu rybku' : `${this.deal} rybky`}!“`, 4);
      return;
    }
    const r = await vodnikSheet(ui, '„Brekeke! Mokrej jsem pořád a rybu ani jednu. Chyť mi tři, než se rozední, a dám ti svůj klobouk.“', true).closed;
    if (r !== 'ok') return;
    this.deal = 3;
    app.hud.hint('Tři ryby, než se rozední. Vodník se dívá.', 5);
  }

  /** another fish for the vodník */
  private vow(): void {
    if (this.deal === null) return;
    this.deal--;
    const { app } = this;
    if (this.deal > 0) {
      app.hud.hint(`Vodník si ji pohladil a pustil. Ještě ${this.deal === 1 ? 'jednu' : this.deal}.`, 4);
      return;
    }
    this.deal = null;
    this.gift('vodnik', 'Vodník drží slovo', 'Smeknul, uklonil se a klobouk ti nechal na břehu. Pořád z něj kape.');
    this.news.push(async () => this.world.life.goodbye());
  }

  private gift(hat: HatId, title: string, text: string): void {
    const { app } = this;
    if (app.save.has('hat', hat)) return;
    app.save.update('owned', (l) => l.push(`hat:${hat}`));
    this.news.push(async () => {
      app.audio.jingle('rank');
      if ((await hatSheet(app.ui, hat, title, text).closed) !== 'on') return;
      app.save.update('outfit', (o) => (o.hat = hat));
      app.redress();
    });
  }

  private carp(): void {
    this.gift('santa', 'Veselé Vánoce, kapře!', 'Místo do vany plave zpátky do vody. Za to si zasloužíš vánoční čepici.');
  }

  /** The golden fish swims by when one hardly thinks of it. */
  private golden(dt: number): void {
    if (this.kind !== 'volno' || this.lesson) return;
    this.goldIn -= dt;
    if (this.goldIn > 0) return;
    this.goldIn = 25;
    const { save } = this.app;
    if (this.game.fish.some((f) => f.gold) || !this.rng.chance(goldenChance(count(save.data.diary), save.data.golden))) return;
    const f = this.game.spawn(false, SPECIES_BY_ID.get('karas_stribrity')!, { gold: true, cm: 24 });
    f.stay = 70;
  }

  private async wish(i: Side): Promise<void> {
    const { app, game } = this;
    const { save, ui, hud } = app;
    this.hang[i] = 0;
    app.audio.jingle('golden');
    await new Promise((r) => setTimeout(r, 1200));
    if (this.gone) return;
    const missing = missingAt(this.env.place, save.data.diary, this.rng);
    const w: Wish = await wishSheet(ui, !missing).closed;
    save.update('stats', (s) => s.fish++);
    save.data.golden++;
    save.commit('golden');
    this.putBack(i);
    if (w === 'supiny') {
      save.add(60);
      this.scales += 60;
      hud.earn(60, null);
    } else if (w === 'stesti') {
      game.luck = 2.4;
      hud.hint('Ryby se jen hrnou!', 5);
    } else if (missing) this.promise(missing);
  }

  /** a wished fish swims in and wants whatever hangs on the hook */
  private promise(sp: Species): void {
    const f = this.game.spawn(false, sp);
    f.stay = 1e9;
    this.wished = f.id;
    this.app.hud.hint(`Už sem míří ${sp.name.toLowerCase()}. Nahoď!`, 6);
  }
  private wished = 0;

  private lure(): void {
    if (!this.wished) return;
    const f = this.game.fish.find((x) => x.id === this.wished);
    const r = this.game.rigs[0]!;
    if (!f) this.wished = 0;
    else if (f.state === 'swim' && r.state === 'wait' && !r.fish && r.t > 1.2) {
      f.state = 'come';
      f.rig = 0;
      f.t = 0;
      f.shy = 0;
      f.x = clamp(f.x, r.hx - 5, r.hx + 5);
    }
  }

  // ---------------------------------------------------------------- races and duels

  private sum(i: Side): number {
    return Math.round(this.haul[i].reduce((s, f) => s + f.cm, 0) * 10) / 10;
  }

  private rows() {
    return board(this.rivals, this.clock, { name: this.app.name(0), cm: this.sum(0) });
  }

  private scores(): void {
    const { hud } = this.app;
    if (this.kind === 'zavod') hud.board(this.rows());
    else hud.scores({ name: this.app.name(0), cm: this.sum(0), n: this.haul[0].length }, { name: this.app.name(1), cm: this.sum(1), n: this.haul[1].length });
  }

  /** the rivals pull theirs out */
  private listen(): void {
    let news = false;
    for (const p of this.rivals)
      for (const c of p.catches)
        if (c.at <= this.clock && !this.heard.has(c)) {
          this.heard.add(c);
          news = true;
          if (c.cm > 34) this.app.hud.shout(p.rival.name, p.rival.shout);
        }
    if (news) this.scores();
  }

  /** time is up; who has a fish on the hook may finish */
  private whistle(): void {
    this.ending = true;
    this.app.audio.ui('whistle');
    this.world.aiming[0] = this.world.aiming[1] = null;
    this.fingers.forEach((f, id) => f.aim && this.fingers.delete(id));
    let fight = false;
    this.game.rigs.forEach((r, i) => {
      if (r.state === 'fight') fight = true;
      else if (r.state !== 'land' && r.state !== 'show') this.game.letGo(i);
    });
    this.app.hud.hint(fight ? 'Konec! Kdo ještě tahá, může dotáhnout.' : 'Konec!', 4);
  }

  private close(): void {
    this.gone = true;
    const { app } = this;
    setTimeout(() => void (this.kind === 'duo' ? this.closeDuo() : this.closeRace()), 700);
    app.outingDone(this);
  }

  private async closeDuo(): Promise<void> {
    const { app } = this;
    const { mate } = app.save;
    const { outfit } = app.save.data;
    this.deed({ k: 'duo' });
    app.audio.jingle('win');
    const c = await duoSheet(app.ui, { who: outfit.who, hat: outfit.hat, name: app.name(0), list: this.haul[0] }, { who: mate.who, hat: mate.hat, name: app.name(1), list: this.haul[1] }).closed;
    await this.rest();
    if (c === 'again') void app.again();
    else app.home();
  }

  private async closeRace(): Promise<void> {
    const { app } = this;
    const { save } = app;
    const race = this.race!;
    this.clock = RACE_TIME;
    const rows = this.rows();
    const rank = rows.findIndex((r) => r.me) + 1;
    const key = keyOf(race);
    const before = save.data.cups[key] ?? 9;
    const better = rank < before && rank <= 3;
    const full = PRIZES[race.level]![rank - 1] ?? 0;
    const prize = better ? full : rank <= 3 ? Math.ceil(full / 3) : 2;
    if (rank < before) save.update('cups', (c) => (c[key] = rank));
    save.add(prize);
    this.deed({ k: 'race', level: race.level, rank });
    app.audio.jingle(rank <= 3 ? 'win' : 'lose');
    const up = { place: race.place, level: race.level + 1 };
    const c = await raceSheet(app.ui, race, rows, save.data.outfit, { rank, scales: prize, better, news: this.haul[0].filter((f) => f.first), next: race.level < 2 && raceOpen(up, save.data.cups, count(save.data.diary)) }).closed;
    await this.rest();
    if (c === 'again') void app.again();
    else if (c === 'next') void app.again(up);
    else app.home();
  }

  // ---------------------------------------------------------------- home

  /** packing up; `to` = straight to another water */
  async finish(to?: Parameters<App['go']>[0]): Promise<void> {
    if (this.gone) return;
    this.gone = true;
    const { app } = this;
    this.drop();
    app.outingDone(this);
    if (to) return app.go(to);
    if (!this.haul[0].length || this.timed) return app.home();
    app.audio.jingle('home');
    const c = await haulSheet(app.ui, this.haul[0], this.scales, waterOf(this.env.place).at).closed;
    if (c === 'again') void app.again();
    else if (c === 'diary') app.ui.go('denik');
    else app.home();
  }

  get over(): boolean {
    return this.gone;
  }
}

function buzz(p: number | number[]): void {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not here */
  }
}
export type { Rig };
