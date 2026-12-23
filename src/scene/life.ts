/** Those who live by the water and do not care about fishing. Most of them mind being poked. */
import * as THREE from 'three';
import { Rng } from '../core/rng';
import type { LocationId } from '../data/species';
import { discard } from '../kit/game/three/stage';
import { drawOrder, piece, quads, sheetMaterial, type Put } from './cutouts';
import type { Mood } from './mood';
import { isNight } from '../game/rules';
import { Kind, type Specks } from './specks';
import { U, waveAt } from './wash';

export type Creature = 'duck' | 'dragonfly' | 'butterfly' | 'swallow' | 'bat' | 'heron' | 'kingfisher' | 'frog' | 'crayfish' | 'vodnik' | 'fry';
export type Noise = 'quack' | 'croak' | 'flutter' | 'plop' | 'kingfisher' | 'heron' | 'bubble' | 'vodnik' | 'bat';

export interface Ground {
  place: LocationId;
  mood: Mood;
  upright: boolean;
  /** half of the window at a distance */
  half(z: number): number;
  bed(x: number, z: number): number;
  /** which side people sit at; the other one is quiet */
  side: 1 | -1;
  top: number;
  specks: Specks;
  hear(n: Noise, x: number, y: number): void;
}

interface Being {
  kind: Creature;
  parts: THREE.Object3D[];
  /** middle and size for poking */
  x: number;
  y: number;
  z: number;
  r: number;
  update(dt: number, t: number): void;
  poke?(): void;
  gone?: boolean;
}

const ease = (now: number, to: number, dt: number, k: number): number => now + (to - now) * (1 - Math.exp(-dt * k));

function single(name: string, unit: number, pivot: [number, number], z: number, lift = 0): THREE.Mesh {
  const m = piece(name, unit, pivot);
  m.position.z = z;
  m.renderOrder = drawOrder(z) + lift;
  return m;
}

class Duck implements Being {
  readonly kind = 'duck';
  parts: THREE.Object3D[];
  x: number;
  y = 0;
  z: number;
  r: number;
  gone = false;
  /** it goes for something on the surface */
  hunt: { x: number; left: number } | null = null;
  private v: number;
  private dive = 0;
  private wait: number;
  private hurry = 0;
  private m: THREE.Mesh;

  constructor(private g: Ground, private rng: Rng, name: 'duck1' | 'duck2' | 'duckling', x: number, z: number, public dir: 1 | -1, private lead: Duck | null, private gap: number) {
    const small = name === 'duckling';
    const unit = small ? 0.5 / 90 : 1.12 / 200;
    this.m = single(name, unit, small ? [45, 47] : [100, 90], z, 0.3);
    this.parts = [this.m];
    this.x = x;
    this.z = z;
    this.r = small ? 0.3 : 0.6;
    this.v = 0.36 * dir;
    this.wait = rng.range(4, 14);
  }

  poke(): void {
    if (this.hunt) return;
    this.hurry = 2.2;
    this.g.hear('quack', this.x, 0.3);
    for (let i = 0; i < 6; i++) this.g.specks.add(Kind.Drop, this.x, 0.1, this.z, { vx: (Math.random() - 0.5) * 1.6, vy: 1 + Math.random(), gravity: -6, size: 0.04, life: 0.8, color: '#cfe8ec' });
  }

  update(dt: number, t: number): void {
    let want = 0.36 * this.dir;
    if (this.hunt) {
      this.hunt.left -= dt;
      const d = this.hunt.x - this.x;
      want = this.hunt.left > 0.7 ? d / Math.max(0.3, this.hunt.left - 0.7) : d * 3;
      if (Math.abs(d) > 0.15) this.dir = d > 0 ? 1 : -1;
      if (this.hunt.left < 0.55 && this.dive === 0) this.dive = 0.9;
      if (this.hunt.left < -0.4) {
        this.hunt = null;
        this.hurry = 3;
      }
    } else if (this.lead) {
      const d = this.lead.x - this.lead.dir * this.gap - this.x;
      this.dir = Math.abs(d) < 0.12 ? this.lead.dir : d > 0 ? 1 : -1;
      want = d * 1.5;
    } else {
      if (this.hurry > 0) want *= 4.2;
      const edge = this.g.half(this.z);
      if (this.x * this.dir > edge + 1.4) this.dir = this.dir > 0 ? -1 : 1;
      this.wait -= dt;
      if (this.wait < 0 && Math.abs(this.x) < edge) {
        this.wait = this.rng.range(6, 18);
        this.dive = 2.4;
        if (this.rng.chance(0.4)) this.g.hear('quack', this.x, 0.3);
      }
    }
    this.hurry = Math.max(0, this.hurry - dt);
    this.dive = Math.max(0, this.dive - dt);
    if (this.dive > 0 && !this.hunt) want = 0;
    this.v = ease(this.v, want, dt, 2.5);
    this.x += this.v * dt;
    // wake
    if (Math.abs(this.v) > 0.22 && this.rng.chance(dt * (1.2 + Math.abs(this.v)))) this.g.specks.ring(this.x - this.dir * 0.4, this.z, 0.4, 0.45);
    const down = this.dive > 0 ? Math.sin(Math.min(1, this.dive * 1.6) * Math.PI * 0.5) : 0;
    const y = waveAt(this.x, this.z, t, U.uWind.value);
    this.m.position.x = this.x;
    this.m.position.y = y - down * 0.12;
    this.m.scale.x = this.dir;
    this.m.rotation.z = -this.dir * down * 1.15 + Math.sin(t * 2.1 + this.gap) * 0.03 + (this.hurry > 0 ? Math.sin(t * 22) * 0.05 : 0);
    this.y = 0.25;
  }
}

class Dragonfly implements Being {
  readonly kind = 'dragonfly';
  parts: THREE.Object3D[];
  x: number;
  y: number;
  z: number;
  r = 0.3;
  /** a nice place to sit: rod tip or float */
  seat: (() => { x: number; y: number } | null) | null = null;
  private tx: number;
  private ty: number;
  private wait = 1;
  private sit = 0;
  private body = new THREE.Group();
  private wings: THREE.Mesh[] = [];
  private dir = 1;

  constructor(private g: Ground, private rng: Rng, n: 1 | 2, z: number) {
    this.z = z;
    const w = g.half(z);
    this.x = this.tx = rng.range(-w * 0.2, w * 0.9);
    this.y = this.ty = rng.range(0.7, 1.7);
    const u = 0.62 / 140;
    const b = single(`dragonfly${n}`, u, [96, 20], 0, 0);
    b.renderOrder = drawOrder(z) + 6;
    this.body.add(b);
    for (const [i, a] of [0.5, 0.85, -0.5, -0.85].entries()) {
      const s = single('dragonwing', u * 0.95, [6, 18], 0, 0);
      s.renderOrder = drawOrder(z) + (i < 2 ? 5.9 : 6.1);
      s.rotation.z = Math.PI / 2 + a * 0.6;
      s.position.x = i % 2 ? -0.03 : 0.02;
      this.wings.push(s);
      this.body.add(s);
    }
    this.body.position.z = z;
    this.parts = [this.body];
  }

  poke(): void {
    this.sit = 0;
    this.wait = 0;
    this.g.hear('flutter', this.x, this.y);
  }

  update(dt: number, t: number): void {
    const { rng, g } = this;
    this.wait -= dt;
    const seat = this.sit > 0 ? this.seat?.() : null;
    if (this.sit > 0 && (this.sit -= dt) > 0 && seat) {
      this.x = ease(this.x, seat.x, dt, 9);
      this.y = ease(this.y, seat.y + 0.07, dt, 9);
    } else {
      if (this.wait < 0) {
        this.wait = rng.range(0.7, 3.4);
        const s = this.seat?.();
        if (s && rng.chance(0.16)) {
          this.sit = rng.range(3, 8);
        } else {
          const w = g.half(this.z);
          this.tx = Math.max(-w * 0.95, Math.min(w * 0.95, this.x + rng.range(-3.2, 3.2)));
          this.ty = rng.range(0.4, Math.min(2.6, g.top * 0.8));
        }
      }
      const k = 5.5;
      this.dir = this.tx > this.x + 0.05 ? 1 : this.tx < this.x - 0.05 ? -1 : this.dir;
      this.x = ease(this.x, this.tx, dt, k) + Math.sin(t * 9) * 0.004;
      this.y = ease(this.y, this.ty, dt, k) + Math.sin(t * 7.3) * 0.005;
    }
    const resting = this.sit > 0 && seat;
    this.body.position.set(this.x, this.y, this.z);
    this.body.scale.x = this.dir;
    this.body.rotation.z = resting ? 0.25 * this.dir : Math.sin(t * 2) * 0.08;
    for (const [i, w] of this.wings.entries()) {
      const f = resting ? 0.92 + Math.sin(t * 3 + i) * 0.06 : 0.25 + 0.75 * Math.abs(Math.sin(t * 46 + i * 1.4));
      w.scale.y = 1;
      w.scale.x = i < 2 ? f : -f * 0.8;
    }
  }
}

class Butterfly implements Being {
  readonly kind = 'butterfly';
  parts: THREE.Object3D[];
  x: number;
  y: number;
  z: number;
  r = 0.25;
  private g0: THREE.Group;
  private wings: THREE.Mesh[] = [];
  private a: number;
  private boost = 0;

  constructor(private g: Ground, rng: Rng, n: 1 | 2 | 3, private hx: number, private hy: number, z: number) {
    this.z = z;
    this.a = rng.range(0, 9);
    this.x = hx;
    this.y = hy;
    const o = new THREE.Group();
    for (const s of [1, -1]) {
      const w = single(`butterfly${n}`, 0.3 / 70, [1, 34], 0);
      w.renderOrder = drawOrder(z) + 6;
      w.scale.x = s;
      this.wings.push(w);
      o.add(w);
    }
    o.position.z = z;
    this.g0 = o;
    this.parts = [o];
  }

  poke(): void {
    this.boost = 1;
    this.g.hear('flutter', this.x, this.y);
  }

  update(dt: number, t: number): void {
    this.boost = Math.max(0, this.boost - dt * 0.4);
    this.a += dt * (0.5 + this.boost * 2);
    const a = this.a;
    this.x = this.hx + Math.sin(a * 0.9) * 1.3 + Math.sin(a * 2.3) * 0.4;
    this.y = this.hy + Math.sin(a * 1.4) * 0.35 + Math.abs(Math.sin(t * 5)) * 0.09 + this.boost * 0.8;
    this.g0.position.set(this.x, this.y, this.z);
    this.g0.rotation.z = Math.sin(a * 1.9) * 0.4;
    const f = 0.25 + 0.75 * Math.abs(Math.sin(t * 9 + a));
    this.wings[0]!.scale.x = f;
    this.wings[1]!.scale.x = -f;
  }
}

/** swallow by day, bat by night */
class Flyer implements Being {
  parts: THREE.Object3D[];
  x: number;
  y: number;
  z: number;
  r = 0.4;
  private m: THREE.Mesh;
  private dir: 1 | -1;
  private wait: number;
  private a = 0;
  private base = 0;

  constructor(readonly kind: 'swallow' | 'bat', private g: Ground, private rng: Rng, z: number) {
    this.z = z;
    this.m = single(kind, (kind === 'bat' ? 0.62 : 0.7) / 125, kind === 'bat' ? [65, 32] : [62, 40], z, 5);
    this.parts = [this.m];
    this.dir = rng.chance(0.5) ? 1 : -1;
    this.x = 999;
    this.y = 0;
    this.wait = rng.range(1, 12);
  }

  poke(): void {
    if (this.kind === 'bat') this.g.hear('bat', this.x, this.y);
  }

  update(dt: number, t: number): void {
    const w = this.g.half(this.z) + 1;
    if (this.wait > 0) {
      this.wait -= dt;
      this.m.visible = false;
      if (this.wait <= 0) {
        this.dir = this.rng.chance(0.5) ? 1 : -1;
        this.x = -this.dir * w;
        this.base = this.rng.range(1.4, this.g.top * 0.9);
        this.a = this.rng.range(0, 6);
        this.m.visible = true;
      }
      return;
    }
    const bat = this.kind === 'bat';
    this.a += dt;
    this.x += this.dir * (bat ? 2.1 + Math.sin(this.a * 3) : 4.4) * dt;
    const y0 = this.y;
    this.y = Math.max(0.25, this.base + Math.sin(this.a * (bat ? 3.1 : 1.5)) * (bat ? 0.7 : 0.9) + Math.sin(this.a * 5.3) * (bat ? 0.25 : 0));
    this.m.position.set(this.x, this.y, this.z);
    const slope = dt > 0 ? (this.y - y0) / dt / 5 : 0;
    this.m.rotation.z = this.dir * Math.max(-0.7, Math.min(0.7, slope));
    this.m.scale.set(bat ? 1 : this.dir, bat ? 0.55 + 0.45 * Math.sin(t * 17) : 0.8 + 0.2 * Math.sin(t * (Math.sin(this.a * 2) > 0 ? 20 : 2)), 1);
    if (this.x * this.dir > w) this.wait = this.rng.range(3, 15);
  }
}

class Heron implements Being {
  readonly kind = 'heron';
  parts: THREE.Object3D[];
  y: number;
  r = 0.8;
  gone = false;
  private m: THREE.Mesh;
  private off = 0;
  private peck = 0;
  private wait = 5;

  constructor(private g: Ground, private rng: Rng, public x: number, public z: number) {
    this.m = single('heron', 1.95 / 330, [86, 322], z, 1);
    this.y = 0.9;
    this.m.position.set(x, -0.12, z);
    this.m.scale.x = x > 0 ? -1 : 1;
    this.parts = [this.m];
  }

  poke(): void {
    if (this.off) return;
    this.off = 0.01;
    this.g.hear('heron', this.x, 1);
  }

  update(dt: number, t: number): void {
    const s = this.m.scale.x;
    if (this.off > 0) {
      this.off += dt;
      const k = this.off;
      this.m.position.x = this.x + s * k * k * 0.9;
      this.m.position.y = -0.12 + k * k * 0.75;
      this.m.rotation.z = -s * Math.min(0.9, k * 1.2) + Math.sin(k * 9) * 0.08;
      if (k > 4.5) this.gone = true;
      return;
    }
    this.wait -= dt;
    if (this.wait < 0) {
      this.wait = this.rng.range(7, 20);
      this.peck = 1;
      this.g.specks.ring(this.x + s * 0.5, this.z, 0.4, 0.6);
    }
    this.peck = Math.max(0, this.peck - dt * 1.3);
    this.m.rotation.z = Math.sin(t * 0.5) * 0.015 - s * Math.sin(this.peck * Math.PI) * 0.3;
  }
}

class Kingfisher implements Being {
  readonly kind = 'kingfisher';
  parts: THREE.Object3D[];
  x: number;
  y: number;
  r = 0.4;
  private still: THREE.Mesh;
  private fly: THREE.Mesh;
  private go = 0;
  private wait: number;
  private to = { x: 0, y: 0 };
  private wet = false;

  constructor(private g: Ground, private rng: Rng, private hx: number, private hy: number, public z: number) {
    const u = 0.56 / 130;
    this.still = single('kingfisher1', u, [70, 72], z, 2);
    this.fly = single('kingfisher2', u, [70, 72], z, 6);
    this.parts = [this.still, this.fly];
    this.x = hx;
    this.y = hy;
    this.wait = rng.range(6, 16);
  }

  poke(): void {
    if (!this.go) this.wait = 0;
  }

  update(dt: number, t: number): void {
    const { rng, g } = this;
    if (!this.go) {
      this.wait -= dt;
      this.x = this.hx + Math.sin(t * 0.7) * 0.03;
      this.y = this.hy;
      if (this.wait < 0) {
        this.go = 0.001;
        this.wet = false;
        this.to = { x: this.hx + (this.hx > 0 ? -1 : 1) * rng.range(1.4, 3.4), y: 0 };
        g.hear('kingfisher', this.x, this.y);
      }
    } else {
      this.go += dt / 2.3;
      const k = Math.min(1, this.go);
      // down like a stone, back in a loop
      const a = k < 0.38 ? k / 0.38 : 1 - (k - 0.38) / 0.62;
      const e = a * a * (3 - 2 * a);
      this.x = this.hx + (this.to.x - this.hx) * e;
      this.y = this.hy + (this.to.y - this.hy) * (k < 0.38 ? a * a : e) + (k > 0.38 ? Math.sin(((k - 0.38) / 0.62) * Math.PI) * 0.7 : 0);
      if (k >= 0.37 && !this.wet) {
        this.wet = true;
        g.specks.splash(this.x, this.z, 0.18);
        g.hear('plop', this.x, 0);
      }
      if (k >= 1) {
        this.go = 0;
        this.wait = rng.range(9, 26);
      }
    }
    const flying = this.go > 0;
    this.still.visible = !flying;
    this.fly.visible = flying;
    const m = flying ? this.fly : this.still;
    m.position.set(this.x, this.y, this.z);
    const right = flying ? (this.go < 0.38 ? this.to.x > this.hx : this.hx > this.to.x) : this.hx < 0;
    m.scale.x = right ? 1 : -1;
    m.scale.y = flying ? 0.8 + 0.2 * Math.sin(t * 40) : 1;
    m.rotation.z = flying && this.go < 0.38 ? (right ? -0.9 : 0.9) : 0;
  }
}

class Frog implements Being {
  readonly kind = 'frog';
  parts: THREE.Object3D[];
  x: number;
  y: number;
  r = 0.34;
  gone = false;
  private m: THREE.Mesh;
  private croak = 0;
  private wait: number;
  private jump = 0;
  private from = { x: 0, y: 0 };
  private back = 0;

  constructor(private g: Ground, private rng: Rng, private hx: number, private hy: number, public z: number, private dir: 1 | -1) {
    this.m = single('frog', 0.5 / 120, [60, 84], z, 1.5);
    this.parts = [this.m];
    this.x = hx;
    this.y = hy;
    this.wait = rng.range(3, 12);
  }

  poke(): void {
    if (this.jump || this.back) return;
    this.jump = 0.001;
    this.from = { x: this.x, y: this.y };
    this.g.hear('croak', this.x, this.y);
  }

  update(dt: number, t: number): void {
    if (this.back > 0) {
      this.back -= dt;
      this.m.visible = false;
      if (this.back <= 0) {
        this.m.visible = true;
        this.x = this.hx;
        this.y = this.hy;
      }
      return;
    }
    if (this.jump) {
      this.jump += dt / 0.75;
      const k = this.jump;
      this.x = this.from.x + this.dir * k * 1.5;
      this.y = this.from.y + (0 - this.from.y - 0.1) * k * k + Math.sin(Math.min(1, k) * Math.PI) * 0.8;
      this.m.rotation.z = this.dir * (0.6 - k * 1.5);
      if (this.y < 0 && k > 0.4) {
        this.g.specks.splash(this.x, this.z, 0.25);
        this.g.hear('plop', this.x, 0);
        this.jump = 0;
        this.back = this.rng.range(14, 30);
        this.m.rotation.z = 0;
        return;
      }
    }
    this.wait -= dt;
    if (this.wait < 0) {
      this.wait = this.rng.range(5, 18);
      this.croak = 1;
      this.g.hear('croak', this.x, this.y);
    }
    this.croak = Math.max(0, this.croak - dt * 0.9);
    const puff = Math.abs(Math.sin(this.croak * Math.PI * 3)) * 0.09;
    this.m.position.set(this.x, this.y + (this.hy < 0.12 ? waveAt(this.x, this.z, t, U.uWind.value) : 0), this.z);
    this.m.scale.set(this.dir * (1 + puff), 1 + puff * 0.6 + Math.sin(t * 2.4) * 0.012, 1);
  }
}

class Crayfish implements Being {
  readonly kind = 'crayfish';
  parts: THREE.Object3D[];
  y = -5;
  r = 0.4;
  private m: THREE.Mesh;
  private to: number;
  private wait = 3;
  private dash = 0;

  constructor(private g: Ground, private rng: Rng, public x: number, public z: number) {
    this.m = single('crayfish', 0.44 / 120, [105, 102], z, 1);
    this.parts = [this.m];
    this.to = x;
  }

  poke(): void {
    // crayfish flee backwards
    this.dash = 1;
    this.to = this.x + (this.m.scale.x > 0 ? 1 : -1) * 2.2;
    this.g.specks.puff(this.x, this.y, this.z, 5, '#8d7a53', 0.22);
    this.g.hear('bubble', this.x, this.y);
  }

  update(dt: number, t: number): void {
    this.wait -= dt;
    this.dash = Math.max(0, this.dash - dt * 0.8);
    if (this.wait < 0) {
      this.wait = this.rng.range(3, 9);
      const w = this.g.half(this.z) * 0.6;
      this.to = Math.max(-w * 0.4, Math.min(w, this.x + this.rng.range(-1.6, 1.6)));
    }
    const d = this.to - this.x;
    const v = Math.sign(d) * Math.min(Math.abs(d) * 2, this.dash > 0 ? 2.6 : 0.16);
    if (Math.abs(d) > 0.05 && this.dash === 0) this.m.scale.x = d > 0 ? -1 : 1;
    this.x += v * dt;
    this.y = this.g.bed(this.x, this.z) + 0.02;
    this.m.position.set(this.x, this.y + (Math.abs(v) > 0.03 ? Math.abs(Math.sin(t * 9)) * 0.02 : 0), this.z);
    this.m.rotation.z = Math.sin(t * 1.1) * 0.03;
  }
}

/** A cloud of tiny fish that move as one. */
class Shoal implements Being {
  readonly kind = 'fry';
  parts: THREE.Object3D[];
  x = 0;
  y = -1;
  r = 0.7;
  private list: { x: number; y: number; vx: number; vy: number; o: number }[] = [];
  private tx: number;
  private ty: number;
  private wait = 0;
  private fear = 0;
  private pos: Float32Array;
  private mesh: THREE.Mesh;
  private n: number;

  constructor(private g: Ground, private rng: Rng, n: number, public z: number) {
    this.n = n;
    const h = { z, pos: [] as number[], uv: [] as number[], how: [] as number[], root: [] as number[], more: [] as number[], idx: [] as number[] };
    for (let i = 0; i < n; i++) quads(h, { s: 'fry', x: 0, y: 0, z, h: 0.1, bare: true } as Put, 0);
    const b = new THREE.BufferGeometry();
    this.pos = new Float32Array(h.pos);
    b.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(h.uv, 2));
    b.setAttribute('how', new THREE.Float32BufferAttribute(h.how, 4));
    b.setAttribute('root', new THREE.Float32BufferAttribute(h.root, 3));
    b.setAttribute('more', new THREE.Float32BufferAttribute(h.more, 2));
    b.setIndex(h.idx);
    this.mesh = new THREE.Mesh(b, sheetMaterial('deep'));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = drawOrder(z);
    this.parts = [this.mesh];
    const w = g.half(z);
    this.tx = rng.range(-w * 0.3, w * 0.8);
    this.ty = -1;
    for (let i = 0; i < n; i++) this.list.push({ x: this.tx + rng.range(-0.7, 0.7), y: this.ty + rng.range(-0.3, 0.3), vx: 0, vy: 0, o: rng.range(0, 6.28) });
  }

  poke(): void {
    this.fear = 1;
    this.wait = 0;
    this.g.hear('bubble', this.x, this.y);
  }

  update(dt: number, t: number): void {
    const { rng, g } = this;
    this.wait -= dt;
    this.fear = Math.max(0, this.fear - dt * 0.7);
    if (this.wait < 0) {
      this.wait = rng.range(3, 8);
      const w = g.half(this.z) * 0.85;
      this.tx = rng.range(-w * 0.6, w);
      this.ty = -rng.range(0.5, 2.6);
    }
    let mx = 0;
    let my = 0;
    this.list.forEach((f, i) => {
      const ax = this.tx + Math.sin(f.o + t * 0.6) * (0.55 + this.fear) - f.x;
      const ay = this.ty + Math.cos(f.o * 1.7 + t * 0.5) * (0.26 + this.fear * 0.6) - f.y;
      const sp = 0.7 + this.fear * 2.6;
      f.vx += (Math.max(-1, Math.min(1, ax)) * sp - f.vx) * Math.min(1, dt * 1.6);
      f.vy += (Math.max(-1, Math.min(1, ay)) * sp * 0.6 - f.vy) * Math.min(1, dt * 1.6);
      f.x += f.vx * dt;
      f.y = Math.min(-0.16, f.y + f.vy * dt);
      mx += f.x / this.n;
      my += f.y / this.n;
      const l = 0.24;
      const h = 0.09;
      const d = f.vx > 0 ? -1 : 1;
      const tilt = Math.max(-0.5, Math.min(0.5, f.vy * 0.8)) * -d + Math.sin(t * 14 + f.o) * 0.05;
      const c = Math.cos(tilt);
      const s = Math.sin(tilt);
      const o = i * 12;
      for (const [k, px, py] of [[0, -l / 2, -h / 2], [1, l / 2, -h / 2], [2, -l / 2, h / 2], [3, l / 2, h / 2]] as const) {
        const xx = px * d;
        this.pos[o + k * 3] = f.x + xx * c - py * s;
        this.pos[o + k * 3 + 1] = f.y + xx * s + py * c;
        this.pos[o + k * 3 + 2] = this.z;
      }
    });
    this.x = mx;
    this.y = my;
    this.mesh.geometry.attributes.position!.needsUpdate = true;
  }
}

/** Once in a while he sits there at night. */
class Vodnik implements Being {
  readonly kind = 'vodnik';
  parts: THREE.Object3D[];
  y = 0.8;
  r = 0.95;
  gone = false;
  private m: THREE.Mesh;
  private puff = 0;
  private off = 0;
  private nod = 0;

  constructor(private g: Ground, public x: number, public z: number) {
    this.m = single('vodnik', 2 / 320, [124, 312], z, 1);
    this.m.position.set(x, 0, z);
    this.m.scale.x = x > 0 ? -1 : 1;
    this.parts = [this.m];
  }

  poke(): void {
    if (this.off) return;
    this.nod = 1;
    this.g.hear('vodnik', this.x, 0.8);
  }

  leave(): void {
    this.off ||= 0.01;
  }

  update(dt: number, t: number): void {
    const s = this.m.scale.x;
    this.puff -= dt;
    if (this.puff < 0 && !this.off) {
      this.puff = 0.5;
      this.g.specks.add(Kind.Puff, this.x + s * 0.3, 1.05, this.z + 0.05, { vx: 0.1 * s, vy: 0.35, size: 0.07, grow: 0.12, life: 2.6, alpha: 0.7, color: '#dfe6ea', sway: 0.15 });
    }
    if (this.off) {
      this.off += dt;
      // bows and slides under the surface
      const k = Math.max(0, this.off - 1.1);
      this.m.position.y = -k * k * 1.5 + (this.off < 1.1 ? Math.abs(Math.sin(this.off * 8)) * 0.08 : 0);
      if (k > 0.2 && Math.random() < dt * 9) this.g.specks.ring(this.x, this.z, 0.9);
      if (k > 1.5) this.gone = true;
    } else {
      this.nod = Math.max(0, this.nod - dt * 0.9);
      this.m.position.y = Math.abs(Math.sin(this.nod * 9)) * 0.1 * this.nod;
      this.m.rotation.z = Math.sin(t * 0.7) * 0.015;
    }
    this.y = this.m.position.y + 0.8;
  }
}

export class Life {
  readonly beings: Being[] = [];
  readonly group = new THREE.Group();
  private ducks: Duck[] = [];
  private flies: Dragonfly[] = [];
  private vodnik: Vodnik | null = null;
  private rng = new Rng();
  private timers = { fly: 0, leaf: 0, mote: 0, bubble: 2, rain: 0 };

  constructor(private g: Ground, o: { vodnik?: boolean } = {}) {
    const { rng } = this;
    const { place, mood, upright, side } = g;
    const night = isNight(mood.clock);
    const winter = mood.season === 'zima';
    const wet = mood.weather === 'dest';
    const add = (b: Being) => {
      this.beings.push(b);
      this.group.add(...b.parts);
      return b;
    };
    const far = (z: number, u: number) => g.half(z) * u * side;
    if (!night && place !== 'potok') {
      const z = -6.2;
      const dir = rng.chance(0.5) ? 1 : -1;
      const x = rng.range(-0.4, 0.8) * g.half(z);
      const lead = new Duck(g, rng, 'duck2', x, z, dir, null, 0);
      this.ducks.push(lead);
      add(lead);
      const kids = mood.season === 'jaro' || mood.season === 'leto' ? (upright ? 2 : 3) : 0;
      let before = lead;
      for (let i = 0; i < kids; i++) {
        const d = new Duck(g, rng, 'duckling', x - dir * (0.9 + i * 0.5), z + 0.05 * i, dir, before, i ? 0.46 : 0.82);
        this.ducks.push(d);
        add(d);
        before = d;
      }
      const drake = new Duck(g, rng, 'duck1', -x * 0.7, -4.4, dir > 0 ? -1 : 1, null, 0);
      this.ducks.push(drake);
      add(drake);
    }
    if (!winter && !night && !wet) {
      for (let i = 0; i < (upright ? 1 : 2); i++) {
        const d = new Dragonfly(g, rng, i ? 2 : 1, i ? -2.6 : -0.7);
        this.flies.push(d);
        add(d);
      }
      if (mood.season !== 'podzim') for (let i = 0; i < (upright ? 1 : 3); i++) add(new Butterfly(g, rng, ((i % 3) + 1) as 1 | 2 | 3, far(-10.8, [0.7, -0.3, 0.2][i]!), 1.1, -10.8));
      if (mood.season !== 'podzim') for (let i = 0; i < 3; i++) add(new Flyer('swallow', g, rng, -7 - i * 1.5));
    }
    if (night && !winter) for (let i = 0; i < 2; i++) add(new Flyer('bat', g, rng, -4 - i * 2));
    if ((place === 'rybnik' || place === 'reka') && !night) add(new Heron(g, rng, far(-9.8, place === 'rybnik' ? 0.17 : upright ? 0.24 : 0.02), -9.8));
    if ((place === 'reka' || place === 'potok') && !night) add(new Kingfisher(g, rng, far(-9.4, 0.88), place === 'potok' ? 0.9 : 1.4, -9.4));
    if (!winter && place !== 'prehrada') {
      const spot = place === 'rybnik' ? { x: far(-6.2, 0.47), y: 0.02, z: -6.2 } : place === 'reka' ? { x: far(-10.4, 0.55), y: 0.12, z: -10.4 } : { x: far(-9.1, 0.31), y: 0.62, z: -9.1 };
      add(new Frog(g, rng, spot.x, spot.y, spot.z, -side as 1 | -1));
    }
    if (place !== 'prehrada') add(new Crayfish(g, rng, far(-0.9, 0.2), -0.9));
    add(new Shoal(g, rng, upright ? 8 : 12, -3.4));
    if (o.vodnik) add((this.vodnik = new Vodnik(g, far(-7.4, 0.62), -7.4)));
  }

  /** he takes off his hat and goes home */
  goodbye(): void {
    this.vodnik?.leave();
  }

  /** where a dragonfly may sit down */
  seats(f: () => { x: number; y: number } | null): void {
    if (this.flies[0]) this.flies[0].seat = f;
  }

  /** a duck comes for the roll */
  steal(x: number, time: number): boolean {
    const d = this.ducks.find((k) => !k.hunt && k.r > 0.5) ?? null;
    if (!d) return false;
    d.hunt = { x, left: time };
    this.g.hear('quack', d.x, 0.3);
    return true;
  }

  get hasDucks(): boolean {
    return this.ducks.length > 0;
  }

  /** the nearest creature under the finger; spot() turns a place in the world into 0 … 1 of the canvas */
  poke(u: number, v: number, aspect: number, spot: (x: number, y: number, z: number) => { u: number; v: number }, unit: number): Creature | null {
    let best: Being | null = null;
    let top = 1;
    for (const b of this.beings) {
      if (!b.poke) continue;
      const s = spot(b.x, b.y, b.z);
      const d = Math.hypot((s.u - u) * aspect, s.v - v) / Math.max(0.03, b.r * unit);
      if (d < top) {
        top = d;
        best = b;
      }
    }
    best?.poke?.();
    return best?.kind ?? null;
  }

  update(dt: number, t: number): void {
    const { g, rng } = this;
    const { season, weather, clock } = g.mood;
    const s = g.specks;
    for (let i = this.beings.length - 1; i >= 0; i--) {
      const b = this.beings[i]!;
      b.update(dt, t);
      if (b.gone) {
        for (const p of b.parts) discard(p);
        this.beings.splice(i, 1);
      }
    }
    const k = this.timers;
    const every = (n: keyof typeof k, sec: number): boolean => {
      k[n] -= dt * s.budget;
      if (k[n] > 0) return false;
      k[n] = sec * (0.6 + Math.random() * 0.8);
      return true;
    };
    const night = isNight(clock);
    // specks drifting in the water
    if (every('mote', 0.28)) {
      const z = -rng.range(0.3, 4);
      const w = g.half(z);
      s.add(Kind.Mote, rng.range(-w, w), -rng.range(0.4, 6), z, { vx: 0.05 + U.uFlow.value * 0.4, vy: 0.02, size: rng.range(0.012, 0.03), life: 6, alpha: 0.5, sway: 0.08, color: '#f2f4dc' });
    }
    if (every('bubble', 5)) {
      const z = -rng.range(1, 5);
      const x = rng.range(-1, 1) * g.half(z) * 0.8;
      s.bubbles(x, g.bed(x, z) + 0.1, z, rng.int(2, 5), { size: 0.03 });
    }
    if (weather === 'dest') {
      const n = 3.4 * s.budget;
      for (let i = 0; i < n; i++) {
        const z = -rng.range(0.2, 10.5);
        const w = g.half(z);
        s.add(Kind.Streak, rng.range(-w, w * 1.1), g.top + 0.6, z, { vx: -1.3, vy: -13, size: rng.range(0.3, 0.55) * (1 + z * 0.04), turn: -0.1, life: (g.top + 0.6) / 13, alpha: 0.72, color: night ? '#a9b8dc' : '#f6fbfd' });
      }
      if (every('rain', 0.05)) {
        const z = -rng.range(0.4, 10);
        const w = g.half(z);
        s.add(Kind.Ring, rng.range(-w, w), s.surface(0, z) * 0.5, z, { size: 0.03, grow: 0.55, life: 0.55, alpha: 0.75, color: '#ffffff' });
      }
    } else if (weather === 'snih') {
      if (every('rain', 0.036)) {
        const z = -rng.range(0.2, 9);
        const w = g.half(z);
        s.add(Kind.Flake, rng.range(-w, w * 1.15), g.top + 0.3, z, { vx: -0.25, vy: -rng.range(0.6, 1.1), size: rng.range(0.05, 0.12) * (1 + z * 0.05), spin: rng.range(-1.4, 1.4), sway: 0.5, life: (g.top + 0.3) / 0.85, alpha: 0.95, color: '#ffffff' });
      }
    }
    if (season === 'podzim' && every('leaf', 0.75)) {
      const z = -rng.range(0.6, 9.5);
      const w = g.half(z);
      s.add(Kind.Leaf, rng.range(-w, w * 1.1), g.top * rng.range(0.5, 1.1), z, { vx: -0.4, vy: -rng.range(0.4, 0.75), size: rng.range(0.08, 0.13), spin: rng.range(-2.4, 2.4), sway: 0.9, life: 6, color: ['#e0a13a', '#c7622f', '#d9c04e', '#a8452f'][rng.int(0, 3)]! });
    }
    if (night && season !== 'zima' && weather !== 'dest' && every('fly', 0.4)) {
      const z = -rng.range(1, 10);
      const w = g.half(z);
      s.add(Kind.Glow, rng.range(-w, w), rng.range(0.3, 1.9), z, { vx: rng.range(-0.25, 0.25), vy: rng.range(-0.05, 0.15), size: rng.range(0.1, 0.17), life: rng.range(3, 6), sway: 0.4, color: '#e6f28a' });
    }
  }
}
