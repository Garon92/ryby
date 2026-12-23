/** Angler and cat: paper puppets on joints. */
import * as THREE from 'three';
import { discard } from '../kit/game/three/stage';
import { drawOrder, piece } from './cutouts';
import { Strand } from './strand';

export type Who = 'kluk' | 'holka' | 'deda' | 'babicka';
export type Mood = 'calm' | 'happy' | 'wow';

/** units per pixel of the drawings */
const U = 1 / 205;
const ARM = [64 * U, 68 * U] as const;

export interface RodLook {
  butt: string;
  tip: string;
  wrap: string;
  length: number;
  /** thickness and how easily it bends */
  thick: number;
  soft: number;
}

export interface Pose {
  /** angle of the rod above the horizon */
  rod: number;
  /** pull on the tip: direction and strength 0 … 1 */
  pullX: number;
  pullY: number;
  pull: number;
  lean: number;
  /** turning of the reel, radians */
  reel: number;
  mood: Mood;
  /** where the eyes go, −1 down … 1 up */
  look: number;
  /** arms up */
  joy: number;
}

const spring = (now: number, to: number, dt: number, k: number): number => now + (to - now) * (1 - Math.exp(-dt * k));

export class Angler {
  readonly group = new THREE.Group();
  /** end of the rod in the world */
  readonly tip = new THREE.Vector2();
  readonly hand = new THREE.Vector2();
  readonly pose: Pose = { rod: 0.6, pullX: 0, pullY: -1, pull: 0, lean: 0, reel: 0, mood: 'calm', look: 0, joy: 0 };
  private now = { rod: 0.6, pull: 0, px: 0, py: -1, lean: 0, look: 0, joy: 0 };
  private torso = new THREE.Group();
  private skull = new THREE.Group();
  private arms: { up: THREE.Object3D; low: THREE.Object3D; hand: THREE.Vector2 }[] = [];
  private faces: Record<string, THREE.Object3D> = {};
  private hatMesh: THREE.Object3D | null = null;
  private blink = 2;
  private rodInk = new Strand(16, '#2b2420', { raw: false });
  private rodBody = new Strand(16, '#8a5a30');
  private wraps: Strand[] = [];
  private reelMesh: THREE.Object3D;
  private pts = new Float32Array(32);
  private rodLook!: RodLook;
  private order: number;

  /** z of the figure; mirrored people look to the left */
  constructor(readonly who: Who, readonly z: number, readonly flip = false) {
    this.order = drawOrder(z) + 1;
    const g = this.group;
    const add = (parent: THREE.Object3D, name: string, pivot: [number, number], o: number, x = 0, y = 0): THREE.Object3D => {
      const m = piece(name, U, pivot);
      m.position.set(x, y, 0);
      m.renderOrder = this.order + o * 0.1;
      parent.add(m);
      return m;
    };
    // the far arm goes behind the body
    for (const far of [true, false]) {
      const up = add(this.torso, `${who}.arm1`, [24, 18], far ? 0 : 6);
      const low = add(this.torso, `${who}.arm2`, [24, 16], far ? 0.5 : 6.5);
      this.arms.push({ up, low, hand: new THREE.Vector2() });
    }
    add(this.torso, `${who}.torso`, [62, 158], 2);
    add(g, `${who}.legs`, [36, 34], 3, -0.02, 0.02);
    for (const m of ['calm', 'blink', 'happy', 'wow']) {
      const f = add(this.skull, `${who}.${m}`, [74, 146], 4);
      f.visible = m === 'calm';
      this.faces[m] = f;
    }
    this.skull.position.set(8 * U, 134 * U, 0);
    this.torso.add(this.skull);
    g.add(this.torso);
    if (flip) g.scale.x = -1;
    this.reelMesh = piece('scale', 0.0016, [55, 58]);
    this.reelMesh.renderOrder = this.order + 0.9;
    for (const [s, o] of [[this.rodInk, 0.55], [this.rodBody, 0.56]] as const) s.mesh.renderOrder = this.order + o;
    for (let i = 0; i < 4; i++) {
      const w = new Strand(2, '#c9503f');
      w.mesh.renderOrder = this.order + 0.57;
      this.wraps.push(w);
    }
  }

  /** everything that has to be in the scene */
  get parts(): THREE.Object3D[] {
    return [this.group, this.rodInk.mesh, this.rodBody.mesh, ...this.wraps.map((w) => w.mesh)];
  }

  hat(name: string | null): void {
    if (this.hatMesh) discard(this.hatMesh);
    this.hatMesh = null;
    if (!name || name === 'zadna') return;
    const m = piece(`hat.${name}`, U, [95, 92]);
    m.position.set(name === 'zabak' ? -2 * U : 0, 98 * U, 0);
    m.renderOrder = this.order + 0.48;
    this.skull.add(m);
    this.hatMesh = m;
  }

  rod(r: RodLook): void {
    this.rodLook = r;
    this.rodBody.color(r.butt, r.tip);
    for (const w of this.wraps) w.color(r.wrap);
  }

  /** x, y: where he sits, in the world */
  update(dt: number, t: number, x: number, y: number, tilt = 0): void {
    const p = this.pose;
    const n = this.now;
    n.rod = spring(n.rod, p.rod, dt, 13);
    n.pull = spring(n.pull, p.pull, dt, 16);
    n.px = spring(n.px, p.pullX, dt, 12);
    n.py = spring(n.py, p.pullY, dt, 12);
    n.lean = spring(n.lean, p.lean, dt, 7);
    n.look = spring(n.look, p.look, dt, 5);
    n.joy = spring(n.joy, p.joy, dt, 9);
    const dir = this.flip ? -1 : 1;
    const g = this.group;
    g.position.set(x, y, this.z);
    g.rotation.z = tilt;
    const breath = Math.sin(t * 1.7 + x) * 0.012;
    this.torso.rotation.z = -n.lean * 0.5 + breath;
    this.torso.position.y = Math.abs(Math.sin(t * 7)) * 0.05 * n.joy;
    this.skull.rotation.z = n.look * 0.3 + n.lean * 0.3 + Math.sin(t * 0.7 + x) * 0.03 + Math.sin(t * 7) * 0.06 * n.joy;
    // blinking and face
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.8 + ((Math.sin(t * 91.7) + 1) / 2) * 3.4;
    const face = p.mood === 'calm' ? (this.blink < 0 ? 'blink' : 'calm') : p.mood;
    for (const [k, f] of Object.entries(this.faces)) f.visible = k === face;
    // the rod goes through the front hand
    const cos = Math.cos(this.torso.rotation.z);
    const sin = Math.sin(this.torso.rotation.z);
    const sh = { x: -0.012, y: 106 * U };
    const shoulder = { x: sh.x * cos - sh.y * sin, y: sh.x * sin + sh.y * cos + this.torso.position.y };
    const a = n.rod;
    const back = Math.max(0, a - 1.2);
    const grip = { x: 0.43 - back * 0.3 - n.joy * 0.1, y: 0.4 + Math.max(0, a - 0.5) * 0.22 + back * 0.12 + n.joy * 0.34 };
    const reel = p.reel;
    const second = { x: grip.x - Math.cos(a) * 0.17 + Math.cos(reel) * 0.045, y: grip.y - Math.sin(a) * 0.17 + Math.sin(reel) * 0.045 };
    this.reach(this.arms[0]!, shoulder, grip);
    this.reach(this.arms[1]!, shoulder, second);
    // in the world
    const gc = Math.cos(tilt);
    const gs = Math.sin(tilt);
    const world = (q: { x: number; y: number }) => ({ x: x + (q.x * gc - q.y * gs * dir) * dir, y: y + q.x * gs * dir + q.y * gc });
    const h = world(grip);
    this.hand.set(h.x, h.y);
    this.bendRod(h.x, h.y, a + tilt, dir);
  }

  private reach(arm: { up: THREE.Object3D; low: THREE.Object3D }, from: { x: number; y: number }, to: { x: number; y: number }): void {
    // arms hang on the torso, so work in its frame
    const r = this.torso.rotation.z;
    const c = Math.cos(-r);
    const s = Math.sin(-r);
    const loc = (q: { x: number; y: number }) => {
      const px = q.x;
      const py = q.y - this.torso.position.y;
      return { x: px * c - py * s, y: px * s + py * c };
    };
    const f = loc(from);
    const t = loc(to);
    const dx = t.x - f.x;
    const dy = t.y - f.y;
    const [l1, l2] = ARM;
    const d = Math.min(l1 + l2 - 0.002, Math.max(0.08, Math.hypot(dx, dy)));
    const base = Math.atan2(dy, dx);
    const k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const a1 = base - k;
    const ex = f.x + Math.cos(a1) * l1;
    const ey = f.y + Math.sin(a1) * l1;
    arm.up.position.set(f.x, f.y, 0);
    arm.up.rotation.z = a1 + Math.PI / 2;
    arm.low.position.set(ex, ey, 0);
    arm.low.rotation.z = Math.atan2(t.y - ey, t.x - ex) + Math.PI / 2;
  }

  private bendRod(hx: number, hy: number, a: number, dir: number): void {
    const r = this.rodLook;
    const n = 16;
    const n0 = this.now;
    const len = r.length;
    const back = 0.34;
    let px = hx - Math.cos(a) * back * dir;
    let py = hy - Math.sin(a) * back;
    const seg = (len + back) / (n - 1);
    // the pull turns every further piece more towards the line
    const la = Math.atan2(n0.py, n0.px * dir || 1e-4);
    let diff = la - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-1.9, Math.min(1.9, diff)) * Math.min(1, n0.pull * r.soft);
    const p = this.pts;
    for (let i = 0; i < n; i++) {
      p[i * 2] = px;
      p[i * 2 + 1] = py;
      const t = i / (n - 1);
      const an = a + turn * t ** 1.7;
      px += Math.cos(an) * seg * dir;
      py += Math.sin(an) * seg;
    }
    this.tip.set(p[(n - 1) * 2]!, p[(n - 1) * 2 + 1]!);
    const z = this.z + 0.02;
    this.rodInk.set(p, z, 0.078 * r.thick, 0.026);
    this.rodBody.set(p, z, 0.05 * r.thick, 0.012);
    for (const [i, w] of this.wraps.entries()) {
      const k = [2, 5, 9, 13][i]!;
      const x0 = p[k * 2]!;
      const y0 = p[k * 2 + 1]!;
      const dx = p[k * 2 + 2]! - x0;
      const dy = p[k * 2 + 3]! - y0;
      const wd = 0.05 * r.thick * (1 - k / 16) + 0.02;
      w.set([x0, y0, x0 + dx * 0.4, y0 + dy * 0.4], z, wd, wd);
    }
  }

  dispose(): void {
    discard(this.group);
    this.rodInk.dispose();
    this.rodBody.dispose();
    for (const w of this.wraps) w.dispose();
  }
}

export type CatMood = 'calm' | 'alert' | 'sleep';

/** Mourek. He knows about rare fish before anybody else. */
export class Cat {
  readonly group = new THREE.Group();
  mood: CatMood = 'calm';
  /** 0 … 1 on the stage: what he watches, −1 left/down … 1 right/up */
  gaze = 0;
  private g = 0;
  private tail: THREE.Object3D;
  private skull = new THREE.Group();
  private faces: Record<CatMood, THREE.Object3D>;
  private hop = 0;

  constructor(readonly z: number, scale = 1) {
    const u = U * 0.92 * scale;
    const o = drawOrder(z) + 1.2;
    const add = (p: THREE.Object3D, name: string, pivot: [number, number], k: number, x = 0, y = 0) => {
      const m = piece(name, u, pivot);
      m.position.set(x * u, y * u, 0);
      m.renderOrder = o + k * 0.1;
      p.add(m);
      return m;
    };
    this.tail = add(this.group, 'cat.tail', [98, 106], 0, -38, 14);
    add(this.group, 'cat.body', [62, 142], 1);
    const h = (n: CatMood) => add(this.skull, `cat.${n}`, [52, 88], 2);
    this.faces = { calm: h('calm'), alert: h('alert'), sleep: h('sleep') };
    this.skull.position.set(30 * u, 88 * u, 0);
    this.group.add(this.skull);
  }

  jump(): void {
    this.hop = 1;
  }

  update(dt: number, t: number, x: number, y: number, tilt = 0): void {
    this.g = spring(this.g, this.mood === 'sleep' ? -0.5 : this.gaze, dt, 4);
    this.hop = Math.max(0, this.hop - dt * 2.4);
    const up = Math.sin(this.hop * Math.PI) * 0.34;
    this.group.position.set(x, y + up, this.z);
    this.group.rotation.z = tilt;
    this.group.scale.y = 1 + Math.sin(t * 1.4) * 0.012 + up * 0.15;
    const quick = this.mood === 'alert' ? 5.5 : 1.3;
    this.tail.rotation.z = Math.sin(t * quick) * (this.mood === 'alert' ? 0.3 : 0.14) + Math.sin(t * 0.61) * 0.08;
    this.skull.rotation.z = this.g * 0.36 + Math.sin(t * 0.8) * 0.03;
    for (const [k, f] of Object.entries(this.faces)) f.visible = k === this.mood;
  }
}
