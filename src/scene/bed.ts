/** The bottom, and the cut through the ground under it, where the painting runs out into the paper of the diary. */
import * as THREE from 'three';
import { FAR } from './water';
import { GLSL, rgb, uniforms, type Rgb } from './wash';

export type Ground = 'mud' | 'sand' | 'gravel' | 'rock';

export interface BedShape {
  /** half of the width at the glass */
  half: number;
  depth: number;
  /** how far the banks reach in from the sides, in units; 0 = open water */
  left: number;
  right: number;
  seed: number;
  rough: number;
  /** a bank with grass on it at the left: height above the water */
  bank?: number;
}

const wobble = (x: number, z: number, s: number): number =>
  Math.sin(x * 0.62 + s) * 0.5 + Math.sin(x * 1.31 - z * 0.7 + s * 2.1) * 0.27 + Math.sin(z * 0.9 + x * 0.33 + s * 3.7) * 0.35 + Math.sin(x * 2.7 + z * 1.9 + s) * 0.1;

const step = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Height of the bottom at a place. */
export function bedAt(b: BedShape, x: number, z: number): number {
  const back = step(-7.2, FAR + 0.3, z) ** 1.3;
  const spread = 1 + -z / 18;
  const l = b.left > 0 ? step(-b.half * spread + b.left, -b.half * spread - 0.6, x) : 0;
  const r = b.right > 0 ? step(b.half * spread - b.right, b.half * spread + 0.6, x) : 0;
  const rise = 1 - (1 - back) * (1 - l * 0.96) * (1 - r * 0.96);
  const y = -b.depth + (b.depth + 0.07) * rise + wobble(x, z, b.seed) * b.rough * (1 - rise * 0.7);
  if (!b.bank || z < -5) return y;
  // the bank is steep and flat on the top
  const on = step(-b.half + b.left * 0.72, -b.half + b.left * 0.46, x) * step(-5, -3.6, z);
  return y + (b.bank + wobble(x, z, 4) * 0.05 - y) * on;
}

const SHADES: Record<Ground, { a: string; b: string; soil: [string, string, string] }> = {
  mud: { a: '#8d7a53', b: '#5d5c3c', soil: ['#6d5638', '#a37f51', '#c9a978'] },
  sand: { a: '#d3b782', b: '#a68a5b', soil: ['#a98553', '#cda568', '#dcc08d'] },
  gravel: { a: '#a7a08c', b: '#72766c', soil: ['#77705f', '#a3967c', '#c3b493'] },
  rock: { a: '#8c8f93', b: '#575f6b', soil: ['#5e6068', '#8a8582', '#b3a797'] },
};

export class Bed {
  readonly group = new THREE.Group();
  shape: BedShape = { half: 9, depth: 6, left: 0, right: 2, seed: 1, rough: 0.2 };
  private floor: THREE.Mesh;
  private soil: THREE.Mesh;
  private u = { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uSand: { value: 0 }, uMoss: { value: new THREE.Vector4(0.35, 0.45, 0.2, 0) } };
  /** grass on the bank */
  private g = { uG1: { value: new THREE.Vector3(...rgb('#7c9a50')) }, uG2: { value: new THREE.Vector3(...rgb('#bcc87e')) } };
  private s = { uS1: { value: new THREE.Vector3() }, uS2: { value: new THREE.Vector3() }, uS3: { value: new THREE.Vector3() }, uPage: { value: new THREE.Vector3(...rgb('#f3e8cf')) }, uFoot: { value: -7 }, uInkColor: { value: new THREE.Vector3(...rgb('#3a2f2a')) } };

  constructor() {
    const floor = new THREE.ShaderMaterial({
      uniforms: uniforms({ ...this.u, ...this.g }),
      vertexShader: `varying vec3 vPos, vNor; void main(){ vPos = position; vNor = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `${GLSL}
        uniform vec3 uA, uB, uG1, uG2; uniform float uSand; uniform vec4 uMoss;
        varying vec3 vPos, vNor;
        void main() {
          vec3 n = normalize(vNor);
          float steep = smoothstep(0.75, 0.45, n.y);
          vec4 big = mix(texture2D(uPaint, vPos.xz * vec2(0.055, 0.08)), texture2D(uPaint, vPos.zy * vec2(0.08, 0.07)), steep);
          vec4 mid = mix(texture2D(uPaint, vPos.xz * vec2(0.23, 0.31)), texture2D(uPaint, vPos.zy * vec2(0.3, 0.26)), steep);
          float blot = big.b * 0.65 + mid.g * 0.35;
          vec3 c = mix(uB, uA, smoothstep(0.3, 0.68, blot));
          // ripples combed into sand
          float comb = sin(vPos.x * 7.0 + sin(vPos.z * 1.7) * 1.6 + big.b * 9.0);
          c *= 1.0 + uSand * 0.1 * comb * smoothstep(0.3, 0.6, mid.b);
          c = mix(c, uMoss.rgb, uMoss.a * smoothstep(0.5, 0.72, big.g * 0.5 + mid.b * 0.55));
          float up = smoothstep(0.55, 1.0, n.y + (mid.g - 0.5) * 0.2);
          float dry = smoothstep(0.1, 0.26, vPos.y + (mid.b - 0.5) * 0.2);
          vec3 grass = mix(uG1, uG2, smoothstep(0.35, 0.65, texture2D(uPaint, vPos.xz * vec2(0.9, 0.16)).g));
          c = mix(c, grass, dry * smoothstep(0.5, 0.8, n.y));
          c *= mix(uShade, uSun, up * 0.85 + 0.15);
          c += lamps(vPos, 1.0) * c * 1.4;
          gl_FragColor = vec4(onPaper(place(c, vPos)), 1.0);
        }`,
    });
    this.floor = new THREE.Mesh(new THREE.BufferGeometry(), floor);
    this.floor.renderOrder = -40;
    const soil = new THREE.ShaderMaterial({
      uniforms: uniforms({ ...this.s, ...this.g }),
      vertexShader: `attribute float under; varying float vUnder; varying vec3 vPos; void main(){ vPos = position; vUnder = under; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `${GLSL}
        uniform vec3 uS1, uS2, uS3, uPage, uInkColor, uG1, uG2; uniform float uFoot;
        varying vec3 vPos; varying float vUnder;
        float stone(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
        void main() {
          vec4 a = texture2D(uPaint, vPos.xy * 0.07);
          vec4 b = texture2D(uPaint, vPos.xy * 0.27);
          vec4 f = texture2D(uPaint, vPos.xy * 1.1);
          float d = vUnder + (a.b - 0.5) * 0.35;
          vec3 c = mix(uS1, uS2, smoothstep(0.1, 0.34, d + (b.g - 0.5) * 0.12));
          c = mix(c, uS3, smoothstep(0.5, 0.86, d + (b.g - 0.5) * 0.2));
          c *= 0.86 + b.b * 0.3;
          // pebbles between the layers
          vec2 cell = vec2(0.42, 0.24);
          vec2 q = vPos.xy / cell;
          vec2 id = floor(q);
          vec4 r = texture2D(uPaint, (id + 0.5) * 0.137);
          vec2 o = (fract(q) - 0.5 - (r.rg - 0.5) * 0.36) * cell;
          float s = length(o / (vec2(0.115, 0.066) * (0.6 + clamp(r.b, 0.0, 1.0) * 0.55)));
          float has = step(0.54, r.g);
          c = mix(c, mix(uS3 * 1.12, uS1 * 1.2, r.r), has * smoothstep(1.0, 0.86, s));
          c = mix(c, uInkColor, has * smoothstep(0.2, 0.0, abs(s - 0.95)) * 0.55);
          // short strokes of the pen along the layers
          float h = sin(vPos.y * 58.0 + a.b * 24.0) * 0.5 + 0.5;
          c = mix(c, uInkColor, smoothstep(0.93, 1.0, h) * smoothstep(0.5, 0.66, texture2D(uPaint, vec2(vPos.x * 0.45, vPos.y * 1.9)).b) * 0.35);
          // turf on the bank
          float blade = texture2D(uPaint, vec2(vPos.x * 1.3, 0.21)).g * 0.26 + texture2D(uPaint, vec2(vPos.x * 0.3, 0.6)).b * 0.12;
          float turf = smoothstep(0.03, 0.12, vPos.y) * smoothstep(blade + 0.03, blade, vUnder);
          c = mix(c, uS1 * 0.7, smoothstep(0.03, 0.12, vPos.y) * smoothstep(blade + 0.16, blade, vUnder) * 0.6);
          c = mix(c, mix(uG1, uG2, smoothstep(0.35, 0.65, f.g)), turf);
          c *= mix(uShade, uSun, 0.8);
          // the bottom line in ink
          c = mix(c, uInkColor, smoothstep(0.055 + f.g * 0.03, 0.02, vUnder) * 0.75);
          // ragged edge of the painting
          float edge = vPos.y - uFoot - (texture2D(uPaint, vec2(vPos.x * 0.021, 0.37)).b - 0.5) * 1.1 - (texture2D(uPaint, vec2(vPos.x * 0.11, 0.83)).b - 0.5) * 0.34 - (f.g - 0.5) * 0.07;
          float on = smoothstep(-0.02, 0.1, edge);
          float wetrim = on * smoothstep(0.3, 0.0, edge);
          c = mix(uPage, c * (1.0 - wetrim * 0.22), on);
          gl_FragColor = vec4(onPaper(c), 1.0);
        }`,
    });
    this.soil = new THREE.Mesh(new THREE.BufferGeometry(), soil);
    this.soil.renderOrder = -30;
    this.group.add(this.floor, this.soil);
  }

  build(shape: BedShape, ground: Ground, foot: number, moss: number, bottom: number): void {
    this.shape = shape;
    const s = SHADES[ground];
    this.u.uA.value.set(...rgb(s.a));
    this.u.uB.value.set(...rgb(s.b));
    this.u.uSand.value = ground === 'sand' ? 1 : ground === 'mud' ? 0.25 : 0;
    this.u.uMoss.value.w = moss;
    this.s.uS1.value.set(...rgb(s.soil[0]));
    this.s.uS2.value.set(...rgb(s.soil[1]));
    this.s.uS3.value.set(...rgb(s.soil[2]));
    this.s.uFoot.value = foot;
    const nx = 120;
    const nz = 34;
    const wide = shape.half * 2 * 1.75 + 3;
    const g = new THREE.PlaneGeometry(wide, 1, nx, nz);
    const p = g.attributes.position!;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i;
        const t = 1 - j / nz;
        const z = FAR * 1.02 * t ** 1.25;
        const x = p.getX(k);
        p.setXYZ(k, x, bedAt(shape, x, z), z);
      }
    g.computeVertexNormals();
    this.floor.geometry.dispose();
    this.floor.geometry = g;
    const pos: number[] = [];
    const under: number[] = [];
    const idx: number[] = [];
    const n = 160;
    const w = shape.half * 2 + 2;
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (w * i) / n;
      const y = bedAt(shape, x, 0);
      pos.push(x, y, 0.005, x, bottom - 1, 0.005);
      under.push(0, y - bottom + 1);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    q.setAttribute('under', new THREE.Float32BufferAttribute(under, 1));
    q.setIndex(idx);
    this.soil.geometry.dispose();
    this.soil.geometry = q;
  }

  grass(a: Rgb, b: Rgb): void {
    this.g.uG1.value.set(...a);
    this.g.uG2.value.set(...b);
  }

  page(c: Rgb): void {
    this.s.uPage.value.set(...c);
  }
}
