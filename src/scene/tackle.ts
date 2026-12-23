/** What is between the rod and the fish: line, float, bait, and the arrow that shows where it will land. */
import * as THREE from 'three';
import type { Bait, FloatId } from '../data/tackle';
import type { Rig } from '../game/fishing';
import { drawOrder, piece } from './cutouts';
import { hang, Strand } from './strand';
import { GLSL, uniforms, U, waveAt } from './wash';

const EYE: Record<string, [number, number]> = { zizala: [78, 14], kukurice: [79, 12], rohlik: [84, 40], trpytka: [70, 8], muska: [66, 88] };
const N = 22;
/** where the hook hangs */
export const LINE_Z = -0.9;

export class Tackle {
  readonly parts: THREE.Object3D[] = [];
  private air = new Strand(N, '#2e3a40', { alpha: 0.8 });
  private wet = new Strand(6, '#eef4ea', { alpha: 0.75 });
  private float: THREE.Mesh;
  private bait: THREE.Mesh;
  private pts = new Float32Array(N * 2);
  private y = 0;
  private lean = 0;
  private swing = 0;
  private swingV = 0;
  private shown = new THREE.Vector2();
  private red = 0;

  constructor(readonly floatId: FloatId, readonly baitDef: Bait) {
    const o = drawOrder(LINE_Z);
    this.float = piece(`float.${floatId}`, 0.62 / 140, [38, 74]);
    this.bait = piece(`bait.${baitDef.id}`, (baitDef.id === 'trpytka' ? 0.44 : baitDef.id === 'zizala' || baitDef.id === 'kukurice' ? 0.34 : 0.42) / 130, EYE[baitDef.id]!);
    this.air.mesh.renderOrder = drawOrder(-0.4) + 4;
    this.wet.mesh.renderOrder = o + 1;
    this.float.renderOrder = drawOrder(-0.4) + 5;
    this.bait.renderOrder = o + 2;
    this.parts.push(this.air.mesh, this.wet.mesh, this.float, this.bait);
  }

  /** float on the water, for a dragonfly that wants to sit */
  get perch(): { x: number; y: number } | null {
    return this.float.visible ? { x: this.shown.x, y: this.shown.y + 0.3 } : null;
  }

  update(dt: number, t: number, r: Rig, tip: THREE.Vector2, show: { mouth: THREE.Vector2 | null; line: number }): void {
    const splavek = this.baitDef.way === 'splavek';
    const p = this.pts;
    const idle = r.state === 'idle';
    const out = r.state === 'fly' || r.state === 'sink' || r.state === 'wait' || r.state === 'bite';
    const over = r.tension;
    this.red += (over - this.red) * Math.min(1, dt * 10);
    const heat = Math.max(0, (this.red - 0.55) / 0.45);
    const c = (this.air.mesh.material.uniforms.uColor!.value as THREE.Vector3).set(0.18 + heat * 0.66, 0.23 - heat * 0.05, 0.25 - heat * 0.08);
    (this.air.mesh.material.uniforms.uColor2!.value as THREE.Vector3).copy(c);
    if (heat < 0.01 && r.state === 'fight') (this.air.mesh.material.uniforms.uColor2!.value as THREE.Vector3).set(0.92, 0.95, 0.9);
    this.wet.mesh.visible = false;
    this.float.visible = false;
    this.bait.visible = false;
    const wind = U.uWind.value;
    if (idle || r.state === 'land' || r.state === 'show') {
      // the line hangs from the tip
      const len = r.state === 'idle' ? 0.75 : show.line;
      this.swingV += (-this.swing * 22 - this.swingV * 1.6) * dt;
      this.swing += this.swingV * dt;
      if (show.mouth) {
        hang(p, N, tip.x, tip.y, show.mouth.x, show.mouth.y, 0.02);
      } else {
        const bx = tip.x + Math.sin(this.swing + Math.sin(t * 1.6) * 0.05) * len;
        const by = tip.y - len;
        hang(p, N, tip.x, tip.y, bx, by, 0);
        this.bait.visible = true;
        this.bait.position.set(bx, by, LINE_Z + 0.02);
        this.bait.rotation.z = this.swing + Math.sin(t * 1.6) * 0.12;
        this.shown.set(bx, by);
      }
      this.air.set(p, LINE_Z, 0.02, 0.016);
      return;
    }
    if (r.state === 'fight') {
      const slack = Math.max(0, 0.3 - r.tension) * 1.6;
      const hum = r.tension > 0.7 ? Math.sin(t * 90) * 0.02 * r.tension : 0;
      hang(p, N, tip.x, tip.y, r.hx, r.hy, slack, hum);
      this.air.set(p, LINE_Z + 0.05, 0.022, 0.018);
      this.shown.set(r.hx, r.hy);
      return;
    }
    if (out) {
      const top = waveAt(r.fx, LINE_Z, t, wind);
      const fly = r.state === 'fly';
      const target = fly ? r.fy : top - Math.max(0, r.dip) * (0.42 / 0.75) + Math.min(0, r.dip) * -0.25;
      this.y = fly ? target : this.y + (target - this.y) * Math.min(1, dt * 16);
      const x = r.fx;
      const surface = this.baitDef.way === 'hladina';
      if (splavek) {
        const want = r.state === 'bite' ? 0.35 * r.side : r.state === 'sink' ? -0.9 * r.side * Math.max(0, 1 - r.t * 1.8) : Math.sin(t * 1.3 + x) * 0.07 - r.side * 0.1;
        this.lean += (want - this.lean) * Math.min(1, dt * 8);
        this.float.visible = true;
        this.float.position.set(x, this.y, LINE_Z + 0.35);
        this.float.rotation.z = fly ? t * 6 : this.lean;
        this.bait.visible = !fly;
        this.bait.position.set(r.hx, r.hy, LINE_Z);
        this.bait.rotation.z = Math.sin(t * 1.7) * 0.18;
        if (!fly) {
          this.wet.mesh.visible = true;
          const w = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
          for (let i = 0; i < 6; i++) {
            const k = i / 5;
            w[i * 2] = x + (r.hx - x) * k + Math.sin(k * 3.1) * Math.sin(t * 0.8) * 0.05;
            w[i * 2 + 1] = this.y - 0.12 + (r.hy - this.y + 0.12) * k;
          }
          this.wet.set(w, LINE_Z, 0.014);
        }
        hang(p, N, tip.x, tip.y, x, this.y + (fly ? 0 : 0.06), fly ? 0.12 : r.state === 'bite' ? 0.08 : 0.5);
      } else if (surface) {
        this.bait.visible = true;
        const y = fly ? r.fy : this.y + (this.baitDef.id === 'muska' ? 0.02 : 0.0);
        this.bait.position.set(x, r.state === 'bite' ? y - Math.min(0.4, r.t) : y, LINE_Z + 0.3);
        this.bait.rotation.z = fly ? t * 5 : Math.sin(t * 1.8 + x) * 0.1;
        hang(p, N, tip.x, tip.y, x, y + 0.02, fly ? 0.12 : 0.42);
      } else {
        this.bait.visible = true;
        this.bait.position.set(r.hx, fly ? r.fy : r.hy, LINE_Z);
        this.bait.rotation.z = fly ? t * 7 : r.side * (r.hold ? 1.35 : 0.5) + Math.sin(t * (r.hold ? 24 : 7)) * 0.5;
        // it turns and flashes, but never thins to nothing
        this.bait.scale.x = 0.7 + 0.3 * Math.sin(t * (r.hold ? 19 : 6));
        hang(p, N, tip.x, tip.y, r.hx, fly ? r.fy : r.hy, r.hold ? 0.02 : 0.25);
      }
      this.shown.set(x, this.y);
      this.air.set(p, LINE_Z + 0.04, 0.02, 0.015);
    }
  }

  /** the bait swings when the rod moves */
  nudge(v: number): void {
    this.swingV += v;
  }

  dispose(): void {
    this.air.dispose();
    this.wet.dispose();
    this.float.removeFromParent();
    this.float.geometry.dispose();
    this.bait.removeFromParent();
    this.bait.geometry.dispose();
  }
}

/** Where the cast will go: a dotted curve, a ring on the water and a hook in its depth. */
export class Aim {
  readonly group = new THREE.Group();
  private arc: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private pos: Float32Array;
  private k = 0;
  private ring: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private stem: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private dots = 26;

  constructor() {
    const dot = /* glsl */ `
      ${GLSL}
      uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv;
      void main() { float d = length(vUv); float a = smoothstep(1.0, 0.72, d); vec3 c = mix(uColor, vec3(0.16, 0.2, 0.24), smoothstep(0.62, 0.86, d)); gl_FragColor = vec4(c, a * uAlpha); }`;
    const own = () => ({ uAlpha: { value: 0 }, uColor: { value: new THREE.Vector3(1, 0.97, 0.88) } });
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.dots * 12);
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < this.dots; i++) {
      uv.push(-1, -1, 1, -1, -1, 1, 1, 1);
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const mat = (frag: string) => new THREE.ShaderMaterial({ uniforms: uniforms(own()), vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: false });
    this.arc = new THREE.Mesh(g, mat(dot));
    this.arc.frustumCulled = false;
    this.ring = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 0.42),
      mat(/* glsl */ `${GLSL}
        uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv;
        void main() { vec2 q = vUv * 2.0 - 1.0; float d = length(q); float a = smoothstep(0.16, 0.06, abs(d - 0.78)); float dash = smoothstep(-0.2, 0.1, sin(atan(q.y, q.x) * 8.0 + uTime * 3.0)); gl_FragColor = vec4(uColor, a * dash * uAlpha); }`),
    );
    this.stem = new THREE.Mesh(
      new THREE.PlaneGeometry(0.05, 1),
      mat(/* glsl */ `${GLSL}
        uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv;
        uniform float uLen;
        void main() { float a = smoothstep(0.3, 0.5, abs(fract(vUv.y * uLen * 3.2) - 0.5) * 2.0) * smoothstep(1.0, 0.6, abs(vUv.x * 2.0 - 1.0)); gl_FragColor = vec4(uColor, a * uAlpha); }`),
    );
    this.stem.material.uniforms.uLen = { value: 1 };
    for (const m of [this.arc, this.ring, this.stem]) {
      m.renderOrder = 420;
      this.group.add(m);
    }
    this.group.visible = false;
  }

  update(dt: number, on: { x: number; y: number; far: boolean; deep: boolean } | null, tip: THREE.Vector2): void {
    this.k += ((on ? 1 : 0) - this.k) * Math.min(1, dt * 14);
    this.group.visible = this.k > 0.02;
    if (!this.group.visible) return;
    if (on) {
      const z = LINE_Z + 0.5;
      const lift = 0.25 + Math.abs(on.x - tip.x) * 0.06;
      for (let i = 0; i < this.dots; i++) {
        const t = (i + 0.5) / this.dots;
        const x = tip.x + (on.x - tip.x) * t;
        const y = tip.y + (0 - tip.y) * t + Math.sin(t * Math.PI) * lift;
        const s = 0.035 + 0.02 * t;
        const o = i * 12;
        this.pos.set([x - s, y - s, z, x + s, y - s, z, x - s, y + s, z, x + s, y + s, z], o);
      }
      this.arc.geometry.attributes.position!.needsUpdate = true;
      this.ring.position.set(on.x, 0.02, z);
      this.stem.visible = on.deep;
      this.stem.scale.y = Math.max(0.01, -on.y);
      this.stem.position.set(on.x, on.y / 2, z);
      this.stem.material.uniforms.uLen!.value = -on.y;
      const c = on.far ? [0.95, 0.62, 0.45] : [1, 0.97, 0.88];
      for (const m of [this.arc, this.ring, this.stem]) (m.material.uniforms.uColor!.value as THREE.Vector3).set(c[0]!, c[1]!, c[2]!);
    }
    for (const m of [this.arc, this.ring, this.stem]) m.material.uniforms.uAlpha!.value = this.k * 0.9;
  }
}
