/**
 * The eye in front of the glass. The picture is a window: its edges stay where they are while the eye drifts a little,
 * so near and far things slide over each other and a finger always means the same place on the glass.
 */
import * as THREE from 'three';
import { U } from './wash';

export interface Frame {
  /** size of the glass in units */
  w: number;
  h: number;
  /** what is above the water and where the picture ends below */
  top: number;
  bottom: number;
  depth: number;
  /** ground under the bottom that still shows */
  soil: number;
  upright: boolean;
}

/**
 * How much of the world fits: never smaller than a finger needs, never so wide that fish become dots.
 * With `airy` an upright picture gets a big sky, so the name of the game has where to hang.
 */
export function frameFor(width: number, height: number, airy = false): Frame {
  const aspect = width / Math.max(1, height);
  const upright = aspect < 0.92;
  let h: number;
  if (upright) h = Math.max(13.2, 7.4 / aspect);
  else h = height < 480 ? 8.9 : 10.4;
  if (aspect > 2.35) h = Math.max(h, 0);
  const w = h * aspect;
  const top = upright ? h * (airy ? 0.42 : 0.285) : h * 0.33;
  const soil = upright ? 1.15 : h < 9.5 ? 0.55 : 0.8;
  return { w, h, top, bottom: top - h, depth: h - top - soil, soil, upright };
}

export class View {
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  frame: Frame = frameFor(16, 9);
  /** distance of the eye from the glass */
  dist = 16;
  /** where the eye wants to be, −1 … 1 */
  lookX = 0;
  lookY = 0;
  private x = 0;
  private y = 0;
  private shake = 0;
  /** closer look: middle on the glass and how much */
  private zoomTo = { x: 0, y: 0, k: 1 };
  private zoom = { x: 0, y: 0, k: 1 };

  constructor() {
    this.camera.matrixAutoUpdate = true;
  }

  /** see frameFor() */
  airy = false;
  private size: [number, number] = [16, 9];

  resize(width: number, height: number): Frame {
    this.size = [width, height];
    this.frame = frameFor(width, height, this.airy);
    this.dist = Math.max(14, this.frame.h * 1.55);
    this.apply();
    return this.frame;
  }

  /** Big sky or the usual one; takes effect when the world is opened next. */
  sky(airy: boolean): void {
    if (airy === this.airy) return;
    this.airy = airy;
    this.resize(...this.size);
  }

  /** Lean closer to a place on the glass; k = 1 is the whole picture. */
  closer(x: number, y: number, k: number): void {
    const f = this.frame;
    const w = f.w / k;
    const h = f.h / k;
    this.zoomTo.x = Math.max(-f.w / 2 + w / 2, Math.min(f.w / 2 - w / 2, x));
    this.zoomTo.y = Math.max(f.bottom + h / 2, Math.min(f.top - h / 2, y));
    this.zoomTo.k = k;
  }

  whole(): void {
    this.zoomTo = { x: 0, y: this.frame.top - this.frame.h / 2, k: 1 };
  }

  bump(power: number): void {
    this.shake = Math.max(this.shake, power);
  }

  update(dt: number, t: number, calm: boolean): void {
    const e = 1 - Math.exp(-dt * 2.2);
    this.x += (this.lookX - this.x) * e;
    this.y += (this.lookY - this.y) * e;
    const z = 1 - Math.exp(-dt * 3.4);
    this.zoom.x += (this.zoomTo.x - this.zoom.x) * z;
    this.zoom.y += (this.zoomTo.y - this.zoom.y) * z;
    this.zoom.k += (this.zoomTo.k - this.zoom.k) * z;
    this.shake *= Math.exp(-dt * 7);
    if (this.shake < 0.002 || calm) this.shake = 0;
    this.drift = calm ? 0 : Math.sin(t * 0.11) * 0.35;
    this.wob = [Math.sin(t * 47) * this.shake, Math.cos(t * 53) * this.shake];
    this.apply();
  }

  private drift = 0;
  private wob: [number, number] = [0, 0];

  private apply(): void {
    const f = this.frame;
    const d = this.dist;
    const ex = (this.x + this.drift) * Math.min(1.5, f.w * 0.09) + this.wob[0] * 0.6;
    const ey = 2.25 + this.y * 0.5 + this.wob[1] * 0.4;
    const cam = this.camera;
    cam.position.set(ex, ey, d);
    const n = 0.5;
    const far = 120;
    const { x, y, k } = this.zoom;
    const cy = k === 1 && y === 0 ? f.top - f.h / 2 : y;
    const w = f.w / k / 2;
    const h = f.h / k / 2;
    const s = n / d;
    cam.projectionMatrix.makePerspective((x - w - ex + this.wob[0]) * s, (x + w - ex + this.wob[0]) * s, (cy + h - ey + this.wob[1]) * s, (cy - h - ey + this.wob[1]) * s, n, far, cam.coordinateSystem);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uEye.value.set(ex, ey, d);
    this.left = x - w;
    this.high = cy + h;
    this.spanW = w * 2;
    this.spanH = h * 2;
  }

  private left = 0;
  private high = 0;
  private spanW = 1;
  private spanH = 1;

  /** Place on the glass under a point of the canvas given in 0 … 1. */
  at(u: number, v: number): { x: number; y: number } {
    return { x: this.left + u * this.spanW, y: this.high - v * this.spanH };
  }

  /** Where on the canvas (0 … 1) a point of the world shows. */
  spot(p: THREE.Vector3): { u: number; v: number } {
    const e = this.camera.position;
    const k = e.z / (e.z - p.z);
    const gx = e.x + (p.x - e.x) * k;
    const gy = e.y + (p.y - e.y) * k;
    return { u: (gx - this.left) / this.spanW, v: (this.high - gy) / this.spanH };
  }
}
