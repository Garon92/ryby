/** Small things that fly about: drops, bubbles, rings on the water, rain, snow, leaves, fireflies, crumbs of bait. */
import * as THREE from 'three';
import { GLSL, rgb, uniforms, type Rgb } from './wash';

export const enum Kind {
  Drop, Bubble, Ring, Streak, Flake, Leaf, Glow, Mote, Puff, Crumb, Spark,
}

interface Speck {
  kind: Kind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  /** growth per second */
  grow: number;
  turn: number;
  spin: number;
  life: number;
  age: number;
  color: Rgb;
  gravity: number;
  drag: number;
  alpha: number;
  seed: number;
  /** sideways wandering */
  sway: number;
}

const VERT = /* glsl */ `
  attribute vec4 place;   // x, y, z, size
  attribute vec4 look;    // kind, turn, alpha, seed
  attribute vec3 tone;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec3 vTone, vPos;
  void main() {
    vUv = position.xy;
    vLook = look;
    vTone = tone;
    float c = cos(look.y), s = sin(look.y);
    vec2 q = position.xy * place.w;
    vec3 p = place.xyz;
    if (look.x > 1.5 && look.x < 2.5) p += vec3(q.x, 0.02, -q.y);
    else if (look.x > 2.5 && look.x < 3.5) p.xy += vec2(q.x * 0.05 * c - q.y * s, q.x * 0.05 * s + q.y * c);
    else p.xy += vec2(q.x * c - q.y * s, q.x * s + q.y * c);
    vPos = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;

const FRAG = /* glsl */ `
  ${GLSL}
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec3 vTone, vPos;
  void main() {
    float d = length(vUv);
    float a = 0.0;
    vec3 c = vTone;
    vec3 ink = uShade * 0.36;
    float k = vLook.x;
    bool lit = true;
    if (k < 0.5) {
      // drop with a tail and a dark edge
      vec2 q = vUv * vec2(1.0, 0.82);
      float r = length(vec2(q.x, max(q.y, 0.0) * 0.66 + min(q.y, 0.0))) ;
      a = smoothstep(0.92, 0.8, r);
      c = mix(c, vec3(1.0), smoothstep(0.36, 0.1, distance(vUv, vec2(-0.26, -0.24))) * 0.85);
      c = mix(c, ink, smoothstep(0.6, 0.86, r) * 0.7);
    } else if (k < 1.5) {
      float ring = smoothstep(0.13, 0.03, abs(d - 0.84));
      float shine = smoothstep(0.26, 0.1, distance(vUv, vec2(-0.36, 0.36)));
      a = max(ring * 0.75, max(shine, smoothstep(0.9, 0.8, d) * 0.16));
      c = mix(c, vec3(1.0), shine);
    } else if (k < 2.5) {
      float w = 0.05 + 0.03 * texture2D(uPaint, vUv * 0.3 + vLook.w).g;
      float brk = smoothstep(0.36, 0.5, texture2D(uPaint, vec2(atan(vUv.y, vUv.x) * 0.16 + vLook.w, 0.4)).b);
      a = smoothstep(w, 0.0, abs(d - 0.9)) * brk + 0.4 * smoothstep(w, 0.0, abs(d - 0.62)) * (1.0 - brk * 0.4);
    } else if (k < 3.5) {
      a = smoothstep(1.0, 0.3, abs(vUv.y)) * smoothstep(1.0, 0.5, abs(vUv.x));
      c = mix(c, ink, smoothstep(0.15, 0.5, vUv.x) * 0.45);
      lit = false;
    } else if (k < 4.5) {
      float an = atan(vUv.y, vUv.x);
      float star = 0.5 + 0.42 * abs(cos(an * 3.0));
      float edge = vLook.w > 0.7 ? star : 0.84;
      a = smoothstep(edge, edge - 0.12, d);
      c = mix(c, uShade * 0.86, smoothstep(edge - 0.4, edge - 0.12, d) * 0.6);
      c *= mix(vec3(1.0), uSun, 0.7);
      lit = false;
    } else if (k < 5.5) {
      vec2 q = vec2(vUv.x, vUv.y);
      float w = (1.0 - q.x * q.x) * 0.44;
      float e = abs(q.y - 0.12 * q.x * q.x) / max(w, 0.02);
      a = smoothstep(1.0, 0.9, e) * smoothstep(1.0, 0.97, abs(q.x));
      c *= 0.86 + 0.3 * texture2D(uPaint, vUv * 0.2 + vLook.w).b;
      c = mix(c, ink, max(smoothstep(0.76, 0.95, e), smoothstep(0.1, 0.02, abs(q.y - 0.12 * q.x * q.x))) * 0.7);
    } else if (k < 6.5) {
      a = exp(-d * d * 5.0) * 0.75 + smoothstep(0.17, 0.08, d);
      a *= smoothstep(1.0, 0.7, d);
      c = mix(c, vec3(1.0, 1.0, 0.9), smoothstep(0.2, 0.05, d));
      lit = false;
    } else if (k < 7.5) {
      a = smoothstep(0.9, 0.3, d);
    } else if (k < 8.5) {
      float n = texture2D(uPaint, vUv * 0.16 + vLook.w).b;
      a = smoothstep(0.95, 0.2, d + (n - 0.5) * 0.9) * 0.62;
    } else if (k < 9.5) {
      float r = d + (texture2D(uPaint, vUv * 0.2 + vLook.w).b - 0.5) * 0.4;
      a = smoothstep(0.86, 0.74, r);
      c = mix(c, ink, smoothstep(0.5, 0.78, r) * 0.6);
    } else {
      float p = abs(vUv.x) * abs(vUv.y) * 9.0 + d * 0.5;
      a = smoothstep(0.42, 0.12, p);
      lit = false;
    }
    a *= vLook.z;
    if (a < 0.01) discard;
    if (lit) c = place(c * mix(uShade, uSun, 0.88), vPos);
    gl_FragColor = vec4(c, a);
  }`;

const MAX = 900;

export class Specks {
  readonly mesh: THREE.InstancedMesh;
  private list: Speck[] = [];
  private place = new Float32Array(MAX * 4);
  private look = new Float32Array(MAX * 4);
  private tone = new Float32Array(MAX * 3);
  private geo: THREE.InstancedBufferGeometry;
  /** fewer of them on weak machines */
  budget = 1;
  /** level of the surface at a place, set by the world */
  surface: (x: number, z: number) => number = () => 0;

  constructor(order: number) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('place', new THREE.InstancedBufferAttribute(this.place, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('look', new THREE.InstancedBufferAttribute(this.look, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tone', new THREE.InstancedBufferAttribute(this.tone, 3).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    this.geo = g;
    const m = new THREE.ShaderMaterial({ uniforms: uniforms({ uVeil: { value: 0 } }), vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
    this.mesh = new THREE.Mesh(g, m) as unknown as THREE.InstancedMesh;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }

  add(kind: Kind, x: number, y: number, z: number, o: Partial<Omit<Speck, 'kind' | 'x' | 'y' | 'z' | 'age' | 'color'>> & { color?: string | Rgb } = {}): void {
    if (this.list.length >= MAX) this.list.shift();
    const c = o.color ?? '#ffffff';
    this.list.push({ vx: 0, vy: 0, size: 0.1, grow: 0, turn: 0, spin: 0, life: 1, gravity: 0, drag: 0, alpha: 1, seed: Math.random(), sway: 0, ...o, color: typeof c === 'string' ? rgb(c) : c, kind, x, y, z, age: 0 });
  }

  // ---------------------------------------------------------------- ready mixtures

  splash(x: number, z: number, power: number): void {
    const n = Math.round((6 + power * 20) * this.budget);
    const y = this.surface(x, z);
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const v = (1.4 + Math.random() * 2.8) * (0.55 + power * 0.75);
      this.add(Kind.Drop, x + (Math.random() - 0.5) * 0.3 * power, y + 0.02, z + 0.05, { vx: Math.cos(a) * v * 0.75, vy: Math.sin(a) * v, gravity: -7.5, size: 0.03 + Math.random() * 0.055 * (0.6 + power * 0.7), life: 1.4, color: '#bfe2e8' });
    }
    this.ring(x, z, 0.5 + power * 0.9);
    if (power > 0.4) setTimeout(() => this.ring(x, z, 0.4 + power * 0.7), 160);
    for (let i = 0; i < n * 0.6; i++) this.add(Kind.Bubble, x + (Math.random() - 0.5) * 0.4, y - 0.1 - Math.random() * 0.4 * (1 + power), z, { vy: 0.3 + Math.random() * 0.7, vx: (Math.random() - 0.5) * 0.4, size: 0.02 + Math.random() * 0.04, life: 1.2, sway: 0.3, color: '#e6f6f6' });
  }

  ring(x: number, z: number, r: number, alpha = 0.85): void {
    this.add(Kind.Ring, x, this.surface(x, z), z, { size: r * 0.22, grow: r * 1.15, life: 1.25, alpha, color: '#ffffff' });
  }

  bubbles(x: number, y: number, z: number, n: number, o: { size?: number; spread?: number } = {}): void {
    for (let i = 0; i < n * this.budget; i++) this.add(Kind.Bubble, x + (Math.random() - 0.5) * (o.spread ?? 0.2), y, z, { vy: 0.55 + Math.random() * 0.6, size: (o.size ?? 0.035) * (0.5 + Math.random()), life: 6, sway: 0.35, color: '#e6f6f6' });
  }

  puff(x: number, y: number, z: number, n: number, color: string, size = 0.3): void {
    for (let i = 0; i < n * this.budget; i++) this.add(Kind.Puff, x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.15, z, { vx: (Math.random() - 0.5) * 0.7, vy: Math.random() * 0.45, drag: 1.7, size: size * (0.5 + Math.random() * 0.7), grow: size * 0.5, life: 1.8 + Math.random(), alpha: 0.6, color, spin: (Math.random() - 0.5) * 0.8 });
  }

  sparks(x: number, y: number, z: number, n: number, color = '#ffe08a', size = 0.13): void {
    for (let i = 0; i < n * this.budget; i++) {
      const a = Math.random() * 6.28;
      const v = 0.6 + Math.random() * 1.7;
      this.add(Kind.Spark, x, y, z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.8, size: size * (0.5 + Math.random()), life: 0.7 + Math.random() * 0.7, turn: Math.random(), spin: 2, color });
    }
  }

  clear(): void {
    this.list.length = 0;
  }

  update(dt: number, t: number): void {
    const keep: Speck[] = [];
    const { place, look, tone } = this;
    let i = 0;
    for (const s of this.list) {
      s.age += dt;
      if (s.age >= s.life) continue;
      s.vy += s.gravity * dt;
      if (s.drag) {
        const k = Math.exp(-s.drag * dt);
        s.vx *= k;
        s.vy *= k;
      }
      const wander = s.sway ? Math.sin(t * 2.3 + s.seed * 40) * s.sway : 0;
      s.x += (s.vx + wander) * dt;
      s.y += s.vy * dt;
      s.turn += s.spin * dt;
      s.size += s.grow * dt;
      const top = s.kind === Kind.Bubble || s.kind === Kind.Drop ? this.surface(s.x, s.z) : 0;
      if (s.kind === Kind.Bubble && s.y > top - 0.03) {
        if (s.size > 0.03 && Math.random() < 0.3) this.ringLater.push([s.x, s.z, s.size * 5]);
        continue;
      }
      if (s.kind === Kind.Drop && s.vy < 0 && s.y < top) {
        if (Math.random() < 0.25) this.ringLater.push([s.x, s.z, 0.14]);
        continue;
      }
      keep.push(s);
      const f = s.age / s.life;
      const fade = s.kind === Kind.Glow ? Math.sin(f * Math.PI) * (0.55 + 0.45 * Math.sin(t * 3 + s.seed * 50)) : s.kind === Kind.Mote ? Math.sin(f * Math.PI) : Math.min(1, s.age * 12) * (f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4);
      place.set([s.x, s.y, s.z, s.size], i * 4);
      look.set([s.kind, s.kind === Kind.Drop ? Math.atan2(s.vy, s.vx) + Math.PI / 2 : s.turn, s.alpha * Math.max(0, fade), s.seed], i * 4);
      tone.set(s.color, i * 3);
      i++;
    }
    this.list = keep;
    for (const [x, z, r] of this.ringLater) this.ring(x, z, r, 0.6);
    this.ringLater.length = 0;
    this.geo.instanceCount = i;
    if (i) for (const n of ['place', 'look', 'tone']) this.geo.attributes[n]!.needsUpdate = true;
  }

  private ringLater: [number, number, number][] = [];
}
