/**
 * A drawing from the atlas turned into a body: the trunk is blown up to a round cross-section, fins stay flat, and the
 * vertex shader sends a wave from head to tail. A species the player has not caught yet is only a pencil sketch.
 */
import * as THREE from 'three';
import SHAPES from '../data/shapes.json';
import { GLSL, uniforms } from './wash';

interface Shape {
  /** height : width of the picture for reading, and of the straightened one for swimming */
  a: number;
  s: number;
  m: number[];
  h: number[];
  e: number;
}
export const shapeOf = (id: string): Shape => (SHAPES as Record<string, Shape>)[id]!;

/** Drawn curled up in the atlas; these have a second, straight picture for the water. */
const CURLED = new Set(['amur_bily', 'piskor_pruhovany', 'mnik_jednovousy', 'sumec_velky', 'uhor_ricni', 'mihule_potocni']);

/** How round the body is from above: a bream is a plate, an eel is a pipe. */
const GIRTH: Record<string, number> = {
  cejn_velky: 0.3, cejn_siny: 0.3, cejn_perletovy: 0.32, cejnek_maly: 0.32, horavka_duhova: 0.36, slunecnice_pestra: 0.34, karas_obecny: 0.4, karas_stribrity: 0.42, plotice_obecna: 0.42, perlin_ostrobrichy: 0.4,
  uhor_ricni: 0.95, mihule_potocni: 0.95, piskor_pruhovany: 0.9, sumec_velky: 0.95, sumecek_americky: 0.9, mnik_jednovousy: 0.92, vranka_obecna: 0.95, hlavacka_mramorovana: 0.85, sekavec_podunajsky: 0.8, sekavcik_horsky: 0.8, mrenka_mramorovana: 0.85,
  jeseter_maly: 0.9, stika_obecna: 0.75, kapr_obecny: 0.55, amur_bily: 0.66, pstruh_obecny_potocni: 0.6, pstruh_duhovy_americky: 0.6, siven_americky: 0.6, losos_obecny: 0.62, hlavatka_obecna_podunajska: 0.68,
};

/** Waves along the body and how much of it takes part. */
const SWIM: Record<string, [waves: number, front: number]> = {
  uhor_ricni: [1.7, 0.45], mihule_potocni: [1.7, 0.4], piskor_pruhovany: [1.4, 0.35], sekavec_podunajsky: [1.25, 0.28], sekavcik_horsky: [1.25, 0.28], mrenka_mramorovana: [1.15, 0.22], mnik_jednovousy: [1.2, 0.22], sumec_velky: [1.2, 0.2], jeseter_maly: [1.05, 0.16],
};

const NX = 44;
const NY = 14;
const bodies = new Map<string, THREE.BufferGeometry>();

/** One unit long, head at −x, lying in the plane z = 0. */
export function bodyOf(id: string): THREE.BufferGeometry {
  const hit = bodies.get(id);
  if (hit) return hit;
  const s = shapeOf(id);
  const high = s.s;
  const girth = GIRTH[id] ?? 0.5;
  const n = s.m.length - 1;
  const at = (list: number[], u: number) => {
    const f = u * n;
    const i = Math.min(n - 1, Math.floor(f));
    const k = f - i;
    return (list[i]! * (1 - k) + list[i + 1]! * k) / 1000;
  };
  const thick = (u: number, v: number): number => {
    const end = s.e / n;
    // the tail fin is flat: thickness runs out where the body ends
    const fade = u > end - 0.06 ? Math.max(0, 1 - (u - end + 0.06) / 0.12) : 1;
    const half = at(s.h, u);
    if (half < 0.004 || fade <= 0) return 0;
    const y = (v - at(s.m, u)) / (half * 0.98);
    return y * y >= 1 ? 0 : Math.sqrt(1 - y * y) * half * high * girth * fade;
  };
  const pos: number[] = [];
  const uv: number[] = [];
  const nor: number[] = [];
  const fin: number[] = [];
  const idx: number[] = [];
  const row = NX + 1;
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const u = i / NX;
        const v = j / NY;
        const z = thick(u, v);
        const e = 0.012;
        const dx = (thick(Math.min(1, u + e), v) - thick(Math.max(0, u - e), v)) / (2 * e);
        const dy = (thick(u, Math.min(1, v + e)) - thick(u, Math.max(0, v - e))) / (2 * e * high);
        const l = Math.hypot(dx, dy, 1);
        pos.push(u - 0.5, (0.5 - v) * high, side * (z + 0.0012));
        uv.push(u, 1 - v);
        nor.push(-dx / l, dy / l, side / l);
        fin.push(z > 0.002 ? 0 : 1);
      }
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const a = base + j * row + i;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        if (side > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('fin', new THREE.Float32BufferAttribute(fin, 1));
  g.setIndex(idx);
  g.userData.shared = true;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.62);
  bodies.set(id, g);
  return g;
}

const loader = new THREE.TextureLoader();
const skins = new Map<string, THREE.Texture>();
const BASE = import.meta.env.BASE_URL;

export const pictureOf = (id: string): string => `${BASE}fish/${id}.webp`;
export const thumbOf = (id: string): string => `${BASE}fish/thumb/${id}.webp`;

export function skinOf(id: string): THREE.Texture {
  let t = skins.get(id);
  if (!t) {
    t = loader.load(`${BASE}fish/${id}${CURLED.has(id) ? '.swim' : ''}.webp`, (x) => (x.userData.ready = true));
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    t.userData.shared = true;
    skins.set(id, t);
  }
  return t;
}

const VERT = /* glsl */ `
  attribute float fin;
  uniform float uPhase, uAmp, uBend, uWaves, uFront, uSize;
  varying vec2 vUv;
  varying vec3 vPos, vNor;
  varying float vFin;
  void main() {
    vUv = uv;
    vFin = fin;
    vec3 p = position;
    vec3 n = normal;
    float s = p.x + 0.5;
    float a = uFront + (1.0 - uFront) * s * s;
    float k = uWaves * 6.2832;
    float w = sin(k * s - uPhase);
    float bend = uAmp * a * w + uBend * (s * s * 1.1 - 0.22);
    float slope = uAmp * (a * k * cos(k * s - uPhase) + 2.0 * (1.0 - uFront) * s * w) + uBend * 2.2 * s;
    // soft fins flutter by themselves
    p.z += bend + fin * 0.006 * sin(uPhase * 1.7 + p.y * 34.0 + s * 9.0);
    // the body turns with the wave
    float c = 1.0 / sqrt(1.0 + slope * slope);
    p.x += -n.z * abs(position.z) * slope * c;
    n = normalize(vec3(n.x - n.z * slope, n.y, n.z + n.x * slope));
    vec4 world = modelMatrix * vec4(p, 1.0);
    vPos = world.xyz;
    vNor = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const FRAG = /* glsl */ `
  ${GLSL}
  uniform sampler2D uSkin;
  uniform float uSketch, uInk, uFlash, uDim, uAlpha, uLit;
  uniform vec3 uCoat;
  varying vec2 vUv;
  varying vec3 vPos, vNor;
  varying float vFin;
  void main() {
    vec4 t = texture2D(uSkin, vUv);
    if (t.a < 0.03) discard;
    vec3 c = t.rgb;
    vec3 n = normalize(vNor);
    // pencil on paper: what is darker than its surroundings is a line
    float l = dot(t.rgb, vec3(0.3, 0.59, 0.11));
    float around = dot(texture2D(uSkin, vUv, 3.2).rgb, vec3(0.3, 0.59, 0.11));
    float line = clamp((around - l) * 2.6, -0.12, 0.75);
    vec3 sketch = mix(vec3(0.86, 0.86, 0.78), vec3(0.62, 0.67, 0.66), clamp(0.9 - around * 1.25, 0.0, 1.0));
    sketch = mix(sketch, vec3(0.2, 0.24, 0.3), clamp(line + smoothstep(0.3, 0.06, l) * 0.55, 0.0, 1.0));
    float wet = texture2D(uPaint, vUv * vec2(1.1, 0.6)).b * 0.6 + texture2D(uPaint, vUv * vec2(3.0, 1.6)).g * 0.25;
    float front = uInk * 1.75 - 0.2;
    float done = smoothstep(0.0, 0.1, front - vUv.x * 0.75 - wet * 0.55);
    float rim = done * (1.0 - smoothstep(0.1, 0.24, front - vUv.x * 0.75 - wet * 0.55));
    c = mix(mix(c, sketch, uSketch), c * (1.0 - rim * 0.3), done);
    c = mix(c, uCoat * (0.45 + l * 0.95), step(0.001, uCoat.r + uCoat.g + uCoat.b) * 0.82);
    // light falls from above, bellies stay cool
    float up = n.y * 0.5 + 0.5;
    vec3 lit = mix(uShade, uSun, smoothstep(0.12, 0.72, up));
    c *= mix(lit, vec3(1.0), 0.24 + 0.2 * vFin) * (1.0 + uLit);
    c = mix(c, vec3(l), -0.12 * uLit);
    vec3 eye = normalize(uEye - vPos);
    float gloss = pow(max(dot(reflect(-eye, n), normalize(vec3(-0.25, 0.9, 0.35))), 0.0), 9.0) * (1.0 - vFin);
    c += uSun * gloss * 0.26;
    c += lamps(vPos, 1.0) * c * 1.6;
    c = mix(c, vec3(1.0, 0.97, 0.88), uFlash);
    c = place(c, vPos);
    c = mix(c, waterAt(vPos), uDim);
    gl_FragColor = vec4(onPaper(c), t.a * uAlpha);
  }`;

export interface FishLook {
  phase: number;
  /** size of the wave, 0.02 cruising … 0.09 fighting */
  amp: number;
  /** C-shape of a turning body, −1 … 1 */
  bend: number;
}

export class FishBody {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly u: Record<string, THREE.IUniform>;

  constructor(readonly id: string) {
    const [waves, front] = SWIM[id] ?? [0.95, 0.08];
    this.u = {
      uSkin: { value: skinOf(id) }, uPhase: { value: 0 }, uAmp: { value: 0.03 }, uBend: { value: 0 }, uWaves: { value: waves }, uFront: { value: front }, uSize: { value: 1 },
      uSketch: { value: 0 }, uInk: { value: 0 }, uFlash: { value: 0 }, uDim: { value: 0 }, uLit: { value: 0 }, uAlpha: { value: 1 }, uCoat: { value: new THREE.Vector3() },
    };
    const m = new THREE.ShaderMaterial({ uniforms: uniforms(this.u), vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.FrontSide });
    this.mesh = new THREE.Mesh(bodyOf(id), m);
    this.mesh.frustumCulled = false;
  }

  look(o: FishLook): void {
    this.u.uPhase!.value = o.phase;
    this.u.uAmp!.value = o.amp;
    this.u.uBend!.value = o.bend;
  }

  dispose(): void {
    // the shape itself stays: another fish of the same kind will want it
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
  }
}
