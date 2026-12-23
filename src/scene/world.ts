/** Puts the painted world together and draws what the simulation says. */
import * as THREE from 'three';
import type { LocationId } from '../data/species';
import type { Bait, FloatId, Rod } from '../data/tackle';
import type { Ev, Fish, Pool, Rig } from '../game/fishing';
import { isNight, lengthOf } from '../game/rules';
import { discard } from '../kit/game/three/stage';
import { Bed, bedAt, type BedShape } from './bed';
import { cutouts, drawOrder, piece, shadows } from './cutouts';
import { FishBody } from './fishmesh';
import { Ridges, SkyPaper } from './land';
import { Life, type Creature, type Noise } from './life';
import { LANTERN, setMood, type Mood } from './mood';
import { Kit, PLACES } from './places';
import { Angler, Cat, type Who } from './puppet';
import { Kind, Specks } from './specks';
import { Stand, STAND_Z } from './stand';
import { Aim, LINE_Z, Tackle } from './tackle';
import { View } from './view';
import { Water } from './water';
import { rgb, U, waveAt } from './wash';

export interface Person {
  who: Who;
  hat: string;
  rod: Rod;
  bait: Bait;
  float: FloatId;
  side: 1 | -1;
}

export interface Scenery {
  place: LocationId;
  mood: Mood;
  people: Person[];
  cat: boolean;
  xmas?: boolean;
  vodnik?: boolean;
  /** more sky on an upright screen */
  airy?: boolean;
}

/** where a player is pointing */
export interface Pointing {
  x: number;
  y: number;
  /** out of reach of the rod */
  far: boolean;
  /** the hook goes under, not on the surface */
  deep: boolean;
}

/** what the picture needs from the simulation; the aquarium has fish and no rods */
export interface Living {
  readonly fish: readonly Fish[];
  readonly rigs: readonly Rig[];
}

/** a fish as it is drawn */
interface Swimmer {
  body: FishBody;
  phase: number;
  yaw: number;
  pitch: number;
  amp: number;
  bend: number;
}

/** what hangs on the line after the fight */
interface Hung {
  swimmer: Swimmer | null;
  thing: THREE.Mesh | null;
  len: number;
  t: number;
  from: THREE.Vector2;
  mouth: THREE.Vector2;
  yaw: number;
  fresh: boolean;
}

interface Falling {
  swimmer: Swimmer | null;
  thing: THREE.Mesh | null;
  len: number;
  x: number;
  y: number;
  vy: number;
  z: number;
  wet: boolean;
  t: number;
  dir: 1 | -1;
}

interface Seat {
  person: Person;
  stand: Stand;
  angler: Angler;
  tackle: Tackle;
  hung: Hung | null;
  /** seconds since the last cast began */
  cast: number;
  joy: number;
  shock: number;
  reel: number;
}

const ease = (now: number, to: number, dt: number, k: number): number => now + (to - now) * (1 - Math.exp(-dt * k));
const turn = (a: number, b: number): number => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export class World {
  readonly scene = new THREE.Scene();
  readonly view = new View();
  readonly specks = new Specks(400);
  scenery!: Scenery;
  shape!: BedShape;
  life!: Life;
  game: Living | null = null;
  /** species that already have colours */
  known: ReadonlySet<string> = new Set();
  /** where the players are pointing */
  readonly aiming: [Pointing | null, Pointing | null] = [null, null];
  calm = false;
  onNoise: (n: Noise, x: number, y: number) => void = () => {};
  readonly seats: Seat[] = [];
  cat: Cat | null = null;
  private water = new Water();
  private bed = new Bed();
  private sky = new SkyPaper();
  private ridges: Ridges | null = null;
  private built: THREE.Object3D[] = [];
  private swimmers = new Map<Fish, Swimmer>();
  private falling: Falling[] = [];
  private aims = [new Aim(), new Aim()];
  private wheel: THREE.Object3D | null = null;
  private bell: THREE.Object3D | null = null;
  private ringing = 0;
  private tree: { x: number; y: number; z: number; h: number } | null = null;
  private treeT = 0;
  private lit = -1;
  private alarm = 0;
  private bored = 0;
  private watch = 0;
  private treat = 0;

  constructor() {
    this.scene.add(this.sky.mesh, this.water.group, this.bed.group, this.specks.mesh, ...this.aims.map((a) => a.group));
    this.specks.surface = (x, z) => waveAt(x, z, U.uTime.value, U.uWind.value);
  }

  // ---------------------------------------------------------------- building

  resize(width: number, height: number): void {
    const before = this.view.frame;
    const f = this.view.resize(width, height);
    if (this.scenery && (Math.abs(f.w - before.w) > 0.01 || Math.abs(f.h - before.h) > 0.01)) this.rebuild();
    this.view.whole();
  }

  open(s: Scenery): void {
    this.view.sky(s.airy ?? false);
    this.scenery = s;
    this.rebuild();
  }

  private rebuild(): void {
    const s = this.scenery;
    const f = this.view.frame;
    const look = PLACES[s.place];
    const eyeZ = this.view.dist;
    U.uDepth.value = f.depth;
    U.uFlow.value = look.flow;
    this.water.resize(f.w, f.depth, eyeZ);
    const shape: BedShape = { half: f.w / 2, depth: f.depth, ...look.bed(f) };
    this.shape = shape;
    this.bed.build(shape, look.ground, f.bottom + (f.upright ? 0.32 : 0.25), look.moss, f.bottom);
    this.sky.resize(f.w, f.top, 2.25, eyeZ);
    for (const b of this.built) discard(b);
    this.built = [];
    for (const seat of this.seats) this.unseat(seat);
    this.seats.length = 0;
    const kit = new Kit(f, eyeZ, look.ridges, shape, s.mood.season, 7);
    look.build(kit);
    this.tree = null;
    if (s.xmas) {
      kit.on(3, 'xmas', f.upright ? 0.1 : s.place === 'prehrada' ? -0.24 : s.place === 'reka' ? 0.2 : 0.06, 2.15);
      const p = kit.out[kit.out.length - 1]!;
      this.tree = { x: p.x, y: p.y, z: p.z, h: p.h };
    }
    this.ridges = new Ridges(look.ridges, f.w / 2, eyeZ);
    const add = (o: THREE.Object3D) => {
      this.built.push(o);
      this.scene.add(o);
    };
    add(this.ridges.group);
    add(cutouts(kit.out));
    add(shadows(kit.out, (x, z) => bedAt(shape, x, z)));
    this.wheel = this.bell = null;
    const at = (name: string) => kit.out.find((p) => p.s === name);
    const mill = at('mill');
    if (mill) {
      const u = mill.h / 280;
      const w = piece('wheel', u * 1.02, [95, 95]);
      w.position.set(mill.x + 0.46 * 330 * u * (mill.flip ? 1 : -1), mill.y + 62 * u, mill.z + 0.05);
      w.renderOrder = drawOrder(mill.z) + 2;
      this.wheel = w;
      add(w);
    }
    const chapel = at('chapel');
    if (chapel) {
      const u = chapel.h / 560;
      const b = piece('bell', u * 0.9, [30, 4]);
      b.position.set(chapel.x + (145 - 165) * u * (chapel.flip ? -1 : 1), chapel.y + (560 - 166) * u, chapel.z + 0.02);
      b.renderOrder = drawOrder(chapel.z) + 2;
      this.bell = b;
      add(b);
    }
    const night = isNight(s.mood.clock);
    for (const p of s.people) this.seat(p, night);
    const first = this.seats[0];
    this.cat = null;
    if (s.cat && first) {
      this.cat = new Cat(STAND_Z + 0.03, f.upright ? 0.95 : 1);
      this.scene.add(this.cat.group);
      this.built.push(this.cat.group);
    }
    this.life = new Life(
      {
        place: s.place, mood: s.mood, upright: f.upright, side: first?.person.side ?? 1, top: f.top, specks: this.specks,
        half: (z) => (f.w / 2) * ((eyeZ - z) / eyeZ),
        bed: (x, z) => bedAt(shape, x, z),
        hear: (n, x, y) => this.onNoise(n, x, y),
      },
      { vodnik: s.vodnik },
    );
    this.life.seats(() => {
      const seat = this.seats[0];
      if (!seat || seat.hung) return null;
      return seat.tackle.perch ?? null;
    });
    this.built.push(this.life.group);
    this.scene.add(this.life.group);
    this.specks.clear();
    this.lit = -1;
    this.light();
  }

  private seat(p: Person, night: boolean): void {
    const look = PLACES[this.scenery.place];
    const f = this.view.frame;
    const two = this.scenery.people.length > 1;
    // the second one sits on a pier of their own
    const spot = p.side < 0 && (look.spot === 'bank' || look.spot === 'rock') ? 'pier' : look.spot;
    const stand = new Stand(spot, this.shape, f.upright || two, p.side, night);
    const angler = new Angler(p.who, STAND_Z + 0.02, p.side < 0);
    angler.hat(p.hat);
    angler.rod(p.rod.look);
    const tackle = new Tackle(p.float, p.bait);
    this.scene.add(stand.group, ...angler.parts, ...tackle.parts);
    this.seats.push({ person: p, stand, angler, tackle, hung: null, cast: 9, joy: 0, shock: 0, reel: 0 });
  }

  private unseat(s: Seat): void {
    discard(s.stand.group);
    s.angler.dispose();
    s.tackle.dispose();
    if (s.hung) this.drop(s, true);
  }

  /** new hat, rod, bait or float without building the whole world again */
  dress(i: number, p: Person): void {
    const s = this.seats[i];
    if (!s) return;
    const old = s.person;
    s.person = p;
    this.scenery.people[i] = p;
    if (old.who !== p.who) {
      s.angler.dispose();
      s.angler = new Angler(p.who, STAND_Z + 0.02, p.side < 0);
      this.scene.add(...s.angler.parts);
      s.angler.hat(p.hat);
      s.angler.rod(p.rod.look);
    } else {
      if (old.hat !== p.hat) s.angler.hat(p.hat);
      if (old.rod !== p.rod) s.angler.rod(p.rod.look);
    }
    if (old.bait !== p.bait || old.float !== p.float) {
      s.tackle.dispose();
      s.tackle = new Tackle(p.float, p.bait);
      this.scene.add(...s.tackle.parts);
    }
  }

  // ---------------------------------------------------------------- light

  /** colours follow the clock; cheap, but not needed every frame */
  light(force = false): void {
    const m = this.scenery.mood;
    if (!force && Math.abs(m.clock - this.lit) < 0.0006) return;
    this.lit = m.clock;
    const look = PLACES[this.scenery.place];
    const a = setMood(m, look.palette);
    this.sky.look(a);
    this.ridges?.look(a);
    this.bed.grass(a.grass[0], a.grass[1]);
    this.water.look({ sky: a.skyMid, low: a.skyLow, bank: a.bank, line: rgb('#24505c'), glint: { x: 0, lean: this.sky.discX * 0.3, strength: a.disc.strength, color: a.disc.glow } });
    U.uWind.value = m.weather === 'dest' ? 0.75 : m.weather === 'mraky' ? 0.45 : m.weather === 'snih' ? 0.35 : m.weather === 'mlha' ? 0.08 : 0.25;
    const night = a.night;
    for (const s of this.seats) s.stand.night(a.lamp > 0.3);
    this.dark = night;
    const l = a.lamp;
    U.uLampColor.value.set(LANTERN.x * l * 1.25, LANTERN.y * l * 1.25, LANTERN.z * l * 1.25);
  }

  /** 0 day … 1 night */
  dark = 0;

  // ---------------------------------------------------------------- what the simulation needs to know

  pool(): Pool {
    const f = this.view.frame;
    const k = (this.view.dist - LINE_Z) / this.view.dist;
    const s = this.seats[0];
    return {
      half: (f.w / 2) * k, depth: f.depth, flow: PLACES[this.scenery.place].flow, bed: (x) => bedAt(this.shape, x, LINE_Z), shore: s ? Math.max(...this.seats.map((q) => q.stand.shore)) + f.w / 2 : 0,
      tip: s ? [s.stand.seatX + f.w / 2 + 2.2, s.stand.seatY + 1.9] : [0, 2],
    };
  }

  /** place of the finger on the canvas (0 … 1) → place in the water where the hook hangs */
  under(u: number, v: number): { x: number; y: number } {
    const g = this.view.at(u, v);
    const e = this.view.camera.position;
    const k = (e.z - LINE_Z) / e.z;
    return { x: e.x + (g.x - e.x) * k, y: e.y + (g.y - e.y) * k };
  }

  private v3 = new THREE.Vector3();
  /** place in the world → 0 … 1 of the canvas */
  spot(x: number, y: number, z: number): { u: number; v: number } {
    return this.view.spot(this.v3.set(x, y, z));
  }

  // ---------------------------------------------------------------- events

  play(e: Ev): void {
    const s = this.specks;
    const seat = 'rig' in e ? this.seats[e.rig] : undefined;
    switch (e.k) {
      case 'cast':
        if (seat) {
          seat.cast = 0;
          seat.joy = 0;
        }
        break;
      case 'plop':
        s.splash(e.x, LINE_Z + 0.3, e.way === 'hladina' ? 0.12 : 0.24);
        break;
      case 'nibble':
        s.ring(e.x, LINE_Z + 0.3, 0.55);
        this.alarm = Math.max(this.alarm, 0.8);
        break;
      case 'twitch':
        s.ring(e.x, LINE_Z + 0.3, 0.6);
        break;
      case 'bite':
        s.splash(e.x, LINE_Z + 0.3, 0.22);
        if (seat) seat.shock = 0.7;
        this.alarm = 2;
        break;
      case 'bottom':
        s.puff(e.x, e.y, LINE_Z, 3, '#9a865c', 0.16);
        break;
      case 'hook':
        s.splash(this.game!.rigs[e.rig]!.hx, LINE_Z + 0.3, 0.3);
        this.view.bump(0.035 + e.force * 0.02);
        if (seat) seat.shock = 0.6;
        break;
      case 'run': {
        const r = this.game!.rigs[e.rig]!;
        s.bubbles(r.hx, r.hy, LINE_Z, 5 + e.force * 4, { spread: 0.5 });
        break;
      }
      case 'jump':
        s.splash(e.x, LINE_Z, 0.35 + Math.min(0.6, e.len * 0.2));
        if (seat) seat.shock = 1;
        break;
      case 'fall':
        s.splash(e.x, LINE_Z, 0.5 + Math.min(0.9, e.len * 0.3));
        this.view.bump(0.03 + e.len * 0.015);
        break;
      case 'snap':
        this.view.bump(0.07);
        if (seat) {
          seat.shock = 1.4;
          seat.tackle.nudge(6);
        }
        break;
      case 'slip':
      case 'miss':
      case 'early':
        if (seat) seat.shock = 0.8;
        if ('x' in e) s.ring(e.x, LINE_Z + 0.3, 0.7);
        break;
      case 'lift':
        this.lift(e.rig, e.fish, e.catch.junk);
        break;
      case 'land':
        if (seat) seat.joy = e.catch.trophy || e.catch.gold ? 2.6 : 1.1;
        this.treat = e.catch.junk || e.catch.cm > 22 ? 0 : 1;
        break;
      case 'duck':
        if (!this.life.steal(e.x, e.time)) this.specks.ring(e.x, LINE_Z, 1);
        break;
      case 'eaten':
        s.splash(e.x, LINE_Z + 0.2, 0.4);
        this.onNoise('quack', e.x, 0);
        break;
      case 'rare':
        this.alarm = 4;
        this.watch = 5;
        break;
      case 'feed':
        this.crumbs(e.rig, e.x);
        break;
      case 'rise':
        s.ring(e.x, -1.2, 0.35 + e.len * 0.2, 0.7);
        break;
      default:
    }
  }

  /** a handful of food thrown on the water; without an angler it falls from above */
  crumbs(i: number, x: number, amount = 26): void {
    const seat = this.seats[i];
    const h = seat ? seat.angler.hand : { x: x + 0.4, y: 1.6 };
    for (let n = 0; n < amount; n++) {
      const tx = x + (Math.random() - 0.5) * 1.7;
      const time = 0.75 + Math.random() * 0.2;
      const g = -8;
      this.specks.add(Kind.Crumb, h.x, h.y + 0.2, LINE_Z, { vx: (tx - h.x) / time, vy: (-h.y - 0.2 - 0.5 * g * time * time) / time, gravity: g, size: 0.03 + Math.random() * 0.03, life: time, color: ['#e0b04a', '#c98a3a', '#efd9a0'][n % 3]! });
      setTimeout(() => {
        if (n % 6 === 0) this.specks.ring(tx, LINE_Z, 0.35);
        this.specks.add(Kind.Crumb, tx, -0.08, LINE_Z - Math.random() * 0.5, { vx: U.uFlow.value * 0.25, vy: -0.55 - Math.random() * 0.4, size: 0.03, life: 7 + Math.random() * 6, sway: 0.18, color: ['#e0b04a', '#c98a3a', '#efd9a0'][n % 3]! });
      }, time * 1000);
    }
  }

  private lift(i: number, fish: Fish | null, junk?: string): void {
    const seat = this.seats[i];
    const r = this.game!.rigs[i]!;
    if (!seat) return;
    if (seat.hung) this.drop(seat, true);
    this.specks.splash(r.hx, LINE_Z, fish ? 0.4 + Math.min(0.6, fish.len * 0.25) : 0.6);
    let swimmer: Swimmer | null = null;
    let thing: THREE.Mesh | null = null;
    if (fish) {
      swimmer = this.swimmers.get(fish) ?? this.dressFish(fish);
      this.swimmers.delete(fish);
      swimmer.body.mesh.renderOrder = drawOrder(-0.2) + 5;
    } else {
      thing = piece(`junk.${junk ?? 'bota'}`, 0.92 / 180, [90, 24]);
      thing.renderOrder = drawOrder(-0.2) + 5;
      this.scene.add(thing);
    }
    seat.hung = { swimmer, thing, len: fish?.len ?? 0.9, t: 0, from: new THREE.Vector2(r.hx, r.hy), mouth: new THREE.Vector2(r.hx, r.hy), yaw: swimmer?.yaw ?? 0, fresh: fish ? !this.known.has(fish.sp.id) : false };
  }

  /** back to the water */
  letGo(i: number): void {
    const seat = this.seats[i];
    if (seat?.hung) this.drop(seat, false);
  }

  private drop(seat: Seat, at: boolean): void {
    const h = seat.hung!;
    seat.hung = null;
    if (at) {
      h.swimmer?.body.dispose();
      if (h.thing) discard(h.thing);
      return;
    }
    this.falling.push({ swimmer: h.swimmer, thing: h.thing, len: h.len, x: h.mouth.x, y: h.mouth.y - h.len * 0.4, vy: 0, z: LINE_Z, wet: false, t: 0, dir: seat.person.side });
  }

  /** a finger on something that is not water */
  poke(u: number, v: number): Creature | 'cat' | 'bell' | null {
    const f = this.view.frame;
    const unit = 1 / f.h;
    const aspect = f.w / f.h;
    if (this.cat) {
      const c = this.cat.group.position;
      const s = this.spot(c.x, c.y + 0.4, STAND_Z);
      if (Math.hypot((s.u - u) * aspect, s.v - v) < 0.5 * unit) {
        this.cat.jump();
        this.treat = 0;
        this.bored = 0;
        return 'cat';
      }
    }
    if (this.bell) {
      const b = this.bell.position;
      const s = this.spot(b.x, b.y - 0.2, b.z);
      if (Math.hypot((s.u - u) * aspect, s.v - v) < 0.6 * unit) {
        this.ringing = 1;
        return 'bell';
      }
    }
    return this.life.poke(u, v, aspect, (x, y, z) => this.spot(x, y, z), unit);
  }

  // ---------------------------------------------------------------- every frame

  private dressFish(f: Fish): Swimmer {
    const body = new FishBody(f.sp.id);
    const s: Swimmer = { body, phase: Math.random() * 9, yaw: f.dir > 0 ? Math.PI : 0, pitch: 0, amp: 0.03, bend: 0 };
    body.mesh.scale.setScalar(f.len);
    body.u.uSketch!.value = f.gold || this.known.has(f.sp.id) ? 0 : 1;
    if (f.deep) body.u.uAlpha!.value = 0;
    if (f.gold) (body.u.uCoat!.value as THREE.Vector3).set(1, 0.76, 0.2);
    this.scene.add(body.mesh);
    return s;
  }

  /** a fish that has just been written into the diary gets its colours everywhere */
  recolor(): void {
    for (const [f, s] of this.swimmers) if (this.known.has(f.sp.id) && s.body.u.uSketch!.value > 0 && s.body.u.uInk!.value === 0) s.body.u.uInk!.value = 0.001;
  }

  update(dt: number, t: number): void {
    U.uTime.value = t;
    const g = this.game;
    this.view.update(dt, t, this.calm);
    this.light();
    if (this.wheel) this.wheel.rotation.z = -t * 0.5;
    if (this.bell) {
      this.ringing = Math.max(0, this.ringing - dt * 0.22);
      this.bell.rotation.z = Math.sin(t * 3.4) * (0.06 + this.ringing * 0.7);
    }
    if (this.tree) this.christmas(dt);
    // fish
    if (g) {
      for (const f of g.fish) this.drawFish(f, this.swimmers.get(f) ?? this.greet(f), dt);
      if (this.swimmers.size > g.fish.length) {
        const live = new Set(g.fish);
        for (const [f, s] of this.swimmers) if (!live.has(f)) {
          s.body.dispose();
          this.swimmers.delete(f);
        }
      }
    }
    this.seats.forEach((s, i) => this.drawSeat(s, g?.rigs[i] ?? null, dt, t, i));
    this.fall(dt, t);
    this.watchCat(dt, t);
    this.life.update(dt, t);
    this.specks.update(dt, t);
  }

  private greet(f: Fish): Swimmer {
    const s = this.dressFish(f);
    this.swimmers.set(f, s);
    return s;
  }

  private drawFish(f: Fish, s: Swimmer, dt: number): void {
    const r = f.state === 'hooked' ? this.game!.rigs[f.rig]! : null;
    const speed = Math.hypot(f.vx, f.vy);
    const fight = r !== null;
    const wild = fight ? (r.mode === 'run' ? 1 : r.mode === 'air' ? 1.2 : 0.55) : 0;
    s.amp = ease(s.amp, fight ? 0.045 + wild * 0.035 : 0.02 + Math.min(0.04, speed * 0.02), dt, 5);
    s.phase += dt * (2.6 + (speed * 4.4) / Math.max(0.5, f.len) + wild * 13);
    const goal = f.dir > 0 ? Math.PI : 0;
    const before = s.yaw;
    s.yaw += (goal - s.yaw) * (1 - Math.exp(-dt * (fight ? 11 : 6)));
    const spin = dt > 0 ? (s.yaw - before) / dt : 0;
    s.bend = ease(s.bend, Math.max(-0.35, Math.min(0.35, spin * 0.07)), dt, 9);
    const max = r?.mode === 'air' ? 1.35 : fight ? 0.95 : 0.55;
    const want = Math.max(-max, Math.min(max, Math.atan2(f.vy, Math.abs(f.vx) + (fight ? 0.15 : 0.5))));
    s.pitch = ease(s.pitch, want, dt, fight ? 9 : 3.5);
    const m = s.body.mesh;
    let x = f.x;
    let y = f.y;
    if (fight) {
      x += 0.5 * f.len * Math.cos(s.pitch) * Math.cos(s.yaw);
      y -= 0.5 * f.len * Math.sin(s.pitch);
    }
    m.position.set(x, y, f.z);
    m.rotation.set(0, s.yaw, -s.pitch);
    m.renderOrder = drawOrder(f.z);
    this.paint(s, dt);
    const alpha = s.body.u.uAlpha!;
    alpha.value = f.deep ? (f.state === 'leave' ? Math.max(0, 1 - f.t / 2.4) : Math.min(1, (alpha.value as number) + dt * 0.7)) : 1;
    s.body.look({ phase: s.phase, amp: s.amp, bend: s.bend });
    if (f.gold && Math.random() < dt * 5) this.specks.sparks(x + (Math.random() - 0.5) * f.len, y + (Math.random() - 0.5) * 0.4, f.z + 0.1, 1, '#ffe49a', 0.1);
    if (Math.random() < dt * 0.05) this.specks.bubbles(x + f.dir * f.len * 0.45, y, f.z, 2, { size: 0.025, spread: 0.05 });
    if (f.sp.zone === 'dno' && f.state === 'swim' && speed < 0.3 && Math.random() < dt * 0.08) this.specks.puff(x + f.dir * f.len * 0.4, y - 0.1, f.z, 3, '#9a865c', 0.13);
  }

  private paint(s: Swimmer, dt: number): void {
    const u = s.body.u;
    if (u.uInk!.value > 0 && u.uSketch!.value > 0) {
      u.uInk!.value = Math.min(1, (u.uInk!.value as number) + dt * 0.55);
      if (u.uInk!.value >= 1) {
        u.uSketch!.value = 0;
        u.uInk!.value = 0;
      }
    }
  }

  private drawSeat(s: Seat, r: Rig | null, dt: number, t: number, i: number): void {
    const { angler, stand, tackle } = s;
    const p = angler.pose;
    stand.update(t);
    s.cast += dt;
    s.joy = Math.max(0, s.joy - dt);
    s.shock = Math.max(0, s.shock - dt);
    const aim = this.aiming[i as 0 | 1] ?? null;
    const side = s.person.side;
    const at = r ? { x: r.fx, y: r.fy } : { x: angler.tip.x, y: 0 };
    p.pull = 0;
    p.pullX = 0;
    p.pullY = -1;
    p.joy = 0;
    p.mood = s.shock > 0 ? 'wow' : 'calm';
    p.lean = 0;
    let look = -0.1;
    if (!r || r.state === 'idle') {
      p.rod = 0.95 + Math.sin(t * 0.8 + i) * 0.03;
      look = 0.05;
      if (aim) {
        p.rod = 1.85;
        p.lean = -0.16;
      }
    } else if (r.state === 'fly') {
      p.rod = s.cast < 0.1 ? 2.15 : 0.42;
      p.lean = s.cast < 0.1 ? -0.2 : 0.28;
      p.pull = s.cast < 0.25 ? 0.5 : 0;
      p.pullX = -side;
      look = 0.1;
    } else if (r.state === 'sink' || r.state === 'wait' || r.state === 'bite') {
      p.rod = aim ? 1.7 : r.bait.way === 'privlac' ? 0.7 + (r.hold ? 0.22 + Math.sin(t * 9) * 0.05 : 0) : 0.62 + (r.dip < 0 ? 0.35 : 0);
      p.pull = r.state === 'bite' ? 0.24 : r.bait.way === 'privlac' && r.hold ? 0.16 : 0.03;
      const dx = at.x - angler.tip.x;
      const dy = at.y - angler.tip.y;
      const l = Math.hypot(dx, dy) || 1;
      p.pullX = dx / l;
      p.pullY = dy / l;
      look = -0.45;
      if (r.hold && r.bait.way === 'privlac') s.reel += dt * 14;
    } else if (r.state === 'fight') {
      const dx = r.hx - angler.tip.x;
      const dy = r.hy - angler.tip.y;
      const l = Math.hypot(dx, dy) || 1;
      p.pullX = dx / l;
      p.pullY = dy / l;
      p.pull = 0.16 + r.tension * 0.8;
      p.rod = 0.95 + (r.hold ? 0.25 : 0) + r.tension * 0.2 + (r.tension > 0.75 ? Math.sin(t * 40) * 0.03 : 0);
      p.lean = -0.08 - r.tension * 0.3;
      p.mood = r.tension > 0.72 || r.mode === 'air' ? 'wow' : s.shock > 0 ? 'wow' : 'calm';
      look = -0.4;
      if (r.hold) s.reel += dt * (r.mode === 'run' ? 8 : 15);
    } else {
      p.rod = 1.04 + Math.sin(t * 2) * 0.02;
      p.pull = 0.2 + Math.min(0.25, (s.hung?.len ?? 0.5) * 0.08);
      p.mood = 'happy';
      p.joy = s.joy > 0 ? 1 : 0;
      p.lean = -0.1;
      look = 0.25;
    }
    p.reel = s.reel;
    p.look = look * 1;
    const seat = stand.seat();
    angler.update(dt, t, seat.x, seat.y, stand.tilt.r * side);
    if (s.hung) this.hang(s, dt, t);
    tackle.update(dt, t, r ?? IDLE, angler.tip, { mouth: s.hung?.mouth ?? null, line: 0.5 });
    // lamps
    if (i === 0) {
      const lamp = stand.lamp();
      U.uLamp.value.set(lamp.x, lamp.y, STAND_Z + 0.5, 6.2 + Math.sin(t * 7) * 0.12 + Math.sin(t * 11.3) * 0.08);
      const on = r && (r.state === 'wait' || r.state === 'bite' || r.state === 'fight' || r.state === 'sink') ? this.dark : 0;
      U.uGlow.value.set(r?.hx ?? 0, r?.hy ?? 0, LINE_Z + 0.3, s.person.float === 'lucerna' ? 3.4 : 2.4);
      if (s.person.float === 'lucerna') U.uGlowColor.value.set(0.95 * on, 0.72 * on, 0.4 * on);
      else U.uGlowColor.value.set(0.35 * on, 0.75 * on, 0.5 * on);
    }
    this.aims[i]?.update(dt, aim, angler.tip);
  }

  /** the fish comes up out of the water and hangs from the rod */
  private hang(s: Seat, dt: number, t: number): void {
    const h = s.hung!;
    h.t += dt;
    const k = Math.min(1, h.t / 0.85);
    const e = k * k * (3 - 2 * k);
    const tip = s.angler.tip;
    const line = 0.5;
    const sway = Math.sin(t * 2.6) * 0.07 * Math.exp(-h.t * 0.3) + Math.sin(t * 1.1) * 0.02;
    const gx = tip.x + Math.sin(sway) * line;
    const gy = tip.y - line;
    h.mouth.set(h.from.x + (gx - h.from.x) * e, h.from.y + (gy - h.from.y) * e + Math.sin(k * Math.PI) * 0.35);
    if (h.swimmer) {
      const w = h.swimmer;
      const u = w.body.u;
      if (h.fresh && k >= 1 && u.uInk!.value === 0 && u.uSketch!.value > 0) u.uInk!.value = 0.001;
      this.paint(w, dt);
      u.uLit!.value = ease(u.uLit!.value as number, 0.42, dt, 4);
      const beat = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7)) ** 3;
      w.amp = ease(w.amp, 0.018 + beat * 0.05, dt, 6);
      w.phase += dt * (3 + beat * 15);
      // facing us with the side that is drawn, head up
      w.yaw = ease(w.yaw, 0, dt, 7);
      const up = -Math.PI / 2 + sway * 1.6 + Math.sin(t * 6) * 0.03 * beat;
      const a = -w.pitch + turn(-w.pitch, up) * e;
      const m = w.body.mesh;
      const c = Math.cos(a);
      const n = Math.sin(a);
      const flat = Math.cos(w.yaw);
      m.position.set(h.mouth.x + 0.47 * h.len * c * flat, h.mouth.y + 0.47 * h.len * n, LINE_Z + 0.25);
      m.rotation.set(0, w.yaw, a);
      w.body.look({ phase: w.phase, amp: w.amp, bend: Math.sin(t * 2.2) * 0.05 * beat });
    } else if (h.thing) {
      h.thing.position.set(h.mouth.x, h.mouth.y, LINE_Z + 0.25);
      h.thing.rotation.z = sway * 2.4;
    }
    if (Math.random() < dt * (h.t < 2 ? 14 : 3)) this.specks.add(Kind.Drop, h.mouth.x + (Math.random() - 0.5) * 0.25, h.mouth.y - h.len * (0.3 + Math.random() * 0.6), LINE_Z + 0.3, { vy: -0.4, gravity: -7, size: 0.035, life: 1.2, color: '#bfe2e8' });
  }

  private fall(dt: number, t: number): void {
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i]!;
      f.t += dt;
      const m = f.swimmer?.body.mesh ?? f.thing!;
      if (!f.wet) {
        f.vy -= 9 * dt;
        f.y += f.vy * dt;
        f.x += f.dir * 0.7 * dt;
        const a = ease(m.rotation.z, f.swimmer ? 0.9 : 0.4, dt, 5);
        m.position.set(f.x, f.y, f.z);
        m.rotation.z = a;
        if (f.y < 0) {
          f.wet = true;
          f.t = 0;
          this.specks.splash(f.x, f.z, 0.35 + Math.min(0.6, f.len * 0.25));
          this.onNoise('plop', f.x, 0);
        }
      } else if (f.swimmer) {
        // away and down
        const s = f.swimmer;
        const go = Math.PI * (f.dir > 0 ? 1 : 0);
        s.yaw = ease(s.yaw, go, dt, 6);
        s.phase += dt * 15;
        f.x += f.dir * (0.6 + f.t * 2.4) * dt;
        f.y += (-1.5 * Math.exp(-f.t * 1.2) - 0.1) * dt;
        const a = ease(m.rotation.z, 0.25, dt, 4);
        m.position.set(f.x, Math.max(f.y, bedAt(this.shape, f.x, f.z) + f.len * 0.2), f.z - f.t * 0.5);
        m.rotation.set(0, s.yaw, a);
        m.renderOrder = drawOrder(f.z - f.t * 0.5);
        s.body.look({ phase: s.phase, amp: 0.05, bend: 0 });
        s.body.u.uAlpha!.value = Math.max(0, 1 - Math.max(0, f.t - 1.4) / 1.2);
        if (f.t > 2.6) {
          s.body.dispose();
          this.falling.splice(i, 1);
        }
      } else {
        // things are not thrown back, they just fade on the way to the box
        m.visible = false;
        discard(m);
        this.falling.splice(i, 1);
      }
    }
    void t;
  }

  private watchCat(dt: number, t: number): void {
    const cat = this.cat;
    const s = this.seats[0];
    if (!cat || !s) return;
    this.alarm = Math.max(0, this.alarm - dt);
    this.watch = Math.max(0, this.watch - dt);
    const r = this.game?.rigs[0];
    const busy = r && (r.state === 'fight' || r.state === 'bite' || r.state === 'land' || r.state === 'show');
    this.bored = busy || this.alarm > 0 ? 0 : this.bored + dt;
    cat.mood = this.alarm > 0 || busy ? 'alert' : this.bored > 24 ? 'sleep' : 'calm';
    cat.gaze = r?.state === 'show' || r?.state === 'land' ? 0.9 : -0.55 + Math.sin(t * 0.4) * 0.15;
    if (this.treat > 0 && s.hung && (this.treat -= dt) <= 0) cat.jump();
    const c = s.stand.cat();
    cat.update(dt, t, c.x, c.y, s.stand.tilt.r);
  }

  private christmas(dt: number): void {
    const o = this.tree!;
    this.treeT -= dt;
    if (this.treeT > 0) return;
    this.treeT = 0.16;
    const k = Math.random();
    const w = (1 - k) * 0.27 * o.h;
    const c = ['#ffd66a', '#ff8a6a', '#8fd0ff', '#b8f08a'][Math.floor(Math.random() * 4)]!;
    this.specks.add(Kind.Glow, o.x + (Math.random() * 2 - 1) * w, o.y + o.h * (0.14 + k * 0.72), o.z + 0.1, { size: 0.1, life: 1.6, color: c });
    if (Math.random() < 0.3) this.specks.add(Kind.Glow, o.x, o.y + o.h * 0.99, o.z + 0.1, { size: 0.2, life: 1.2, color: '#ffe9a0' });
  }

  /** forget fish drawings of a simulation that ended */
  clear(): void {
    for (const s of this.swimmers.values()) s.body.dispose();
    this.swimmers.clear();
    for (const f of this.falling) {
      f.swimmer?.body.dispose();
      if (f.thing) discard(f.thing);
    }
    this.falling.length = 0;
    for (const s of this.seats) if (s.hung) this.drop(s, true);
    this.game = null;
    this.aiming[0] = this.aiming[1] = null;
  }
}

const IDLE = { state: 'idle', tension: 0, dip: 0, hold: false, fx: 0, fy: 0, hx: 0, hy: 0, t: 0, side: 1 } as unknown as Rig;
export { lengthOf };
