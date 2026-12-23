/** Where people sit: pier, bank, rock or boat. */
import * as THREE from 'three';
import { bedAt, type BedShape } from './bed';
import { cutouts, drawOrder, piece, type Put } from './cutouts';
import { U, waveAt } from './wash';

export type Spot = 'pier' | 'bank' | 'rock' | 'boat';

export const STAND_Z = -1.7;

export class Stand {
  readonly group = new THREE.Group();
  /** height of the seat (hips) above the water and its distance from the edge of the window */
  readonly seatY: number;
  readonly seatX: number;
  readonly catX: number;
  readonly catY: number;
  readonly lampX: number;
  readonly lampY: number;
  /** from here on is open water */
  readonly shore: number;
  readonly tilt = { x: 0, y: 0, r: 0 };
  private lamps: [THREE.Object3D, THREE.Object3D];
  private floating: THREE.Group | null = null;

  constructor(readonly spot: Spot, bed: BedShape, upright: boolean, readonly side: 1 | -1, night: boolean) {
    const g = this.group;
    const half = bed.half;
    // everything is laid out for the left side; the right one is its mirror
    const X = (x: number) => (side > 0 ? x : -x);
    const puts: Put[] = [];
    const z = STAND_Z;
    let end: number;
    let y: number;
    if (spot === 'pier') {
      const reach = upright ? 2.15 : 3.35;
      end = -half + reach;
      y = 0.62;
      const h = 0.54;
      const wide = 5.4;
      const m = piece('deck', wide / 760, [756, 30]);
      m.position.set(X(end), y, z + 0.02);
      m.scale.x = side;
      m.renderOrder = drawOrder(z) + 0.2;
      g.add(m);
      void h;
      const deep = bed.depth + 0.9;
      for (const [i, d] of [0.42, 1.95, 3.4].entries()) if (d < reach + 0.6) puts.push({ s: 'post', x: X(end - d), y: bedAt(bed, X(end - d), z) - 0.35, z: z - 0.04 - i * 0.01, h: deep, wide: 0.075 * (900 / 66) * (6.5 / deep) * 0.6, bare: true, flip: side < 0 });
      this.seatX = end - 0.3;
      this.seatY = y + 0.1;
      this.catX = this.seatX - (upright ? 0.78 : 1.0);
      this.lampX = this.seatX - (upright ? 1.4 : 2.0);
    } else if (spot === 'boat') {
      const reach = upright ? 2.5 : 4.3;
      end = -half + reach;
      y = 0.36;
      const f = new THREE.Group();
      const m = piece('boat', (upright ? 3.6 : 4.4) / 560, [545, 110]);
      m.position.set(0, 0, 0.12);
      m.scale.x = 1;
      m.renderOrder = drawOrder(z) + 3.4;
      f.add(m);
      f.position.set(X(end), 0, z);
      f.scale.x = side;
      g.add(f);
      this.floating = f;
      this.seatX = end - (upright ? 1.15 : 1.5);
      this.seatY = y + 0.16;
      this.catX = this.seatX - (upright ? 0.8 : 1.05);
      this.lampX = this.seatX + (upright ? 0.8 : 1.12);
    } else {
      const reach = bed.left;
      end = -half + reach * 0.6;
      y = bed.bank ?? 0.5;
      if (spot === 'bank') puts.push({ s: 'stool', x: X(end - 0.62), y: y - 0.06, z: z - 0.02, h: 0.58, bare: true });
      else puts.push({ s: 'stone3', x: X(end - 0.6), y: y - 0.3, z: z - 0.02, h: 1.02 }, { s: 'stone1', x: X(end - 1.75), y: y - 0.22, z: z - 0.4, h: 0.55 });
      for (let i = 0; i < (upright ? 3 : 6); i++) puts.push({ s: i % 2 ? 'grass1' : 'grass2', x: X(end - 0.05 - i * 0.62), y: y - 0.1, z: -0.12 - (i % 3) * 1.4, h: 0.42 + (i % 3) * 0.1, tint: 'leaf', sway: 0.07, flip: i % 2 === 0 });
      this.seatX = end - 0.62;
      this.seatY = y + 0.52;
      this.catX = this.seatX - (upright ? 0.72 : 1.0);
      this.lampX = this.seatX - (upright ? 1.25 : 1.75);
    }
    this.shore = end + 0.5;
    this.catY = y;
    this.lampY = y;
    const prop = (s: string, x: number, h: number, k = 0) => puts.push({ s, x: X(x), y: y - 0.02, z: z - 0.1 - k, h, flip: side < 0, bare: true });
    if (!upright && spot !== 'boat') {
      prop('box', this.seatX - 1.72, 0.42, 0.1);
      prop('bucket', this.seatX - 2.35, 0.5);
    }
    const lamp = (name: string) => {
      const m = piece(name, 0.62 / 150, [42, 146]);
      m.renderOrder = drawOrder(z) + 1.1;
      (this.floating ?? g).add(m);
      if (this.floating) m.position.set((this.lampX - end) as number, this.lampY, 0.02);
      else m.position.set(X(this.lampX), this.lampY, z + 0.01);
      return m;
    };
    this.lamps = [lamp('lantern1'), lamp('lantern2')];
    this.night(night);
    if (puts.length) g.add(cutouts(puts));
  }

  night(on: boolean): void {
    this.lamps[0].visible = !on;
    this.lamps[1].visible = on;
  }

  /** place of hips in the world */
  seat(): { x: number; y: number } {
    return this.at(this.seatX, this.seatY);
  }
  cat(): { x: number; y: number } {
    return this.at(this.catX, this.catY);
  }
  lamp(): { x: number; y: number } {
    return this.at(this.lampX, this.lampY + 0.26);
  }

  private at(x: number, y: number): { x: number; y: number } {
    const wx = this.side > 0 ? x : -x;
    if (!this.floating) return { x: wx, y };
    const f = this.floating.position;
    const c = Math.cos(this.tilt.r);
    const s = Math.sin(this.tilt.r);
    const dx = wx - f.x;
    return { x: f.x + dx * c - y * s, y: f.y + dx * s + y * c };
  }

  update(t: number): void {
    const f = this.floating;
    if (!f) return;
    const mid = f.position.x - this.side * 2;
    this.tilt.y = waveAt(mid, STAND_Z, t, U.uWind.value) * 1.2 + Math.sin(t * 0.8) * 0.015;
    this.tilt.r = Math.sin(t * 0.63) * 0.012 + (waveAt(mid + 1.5, STAND_Z, t, U.uWind.value) - waveAt(mid - 1.5, STAND_Z, t, U.uWind.value)) * 0.25;
    f.position.y = this.tilt.y;
    f.rotation.z = this.tilt.r;
  }
}
