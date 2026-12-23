/**
 * Paper cut-outs standing in the scene: trees, plants, stones, houses. They are put into a few meshes by distance and
 * drawn from the back to the front, so their soft edges blend properly. Plants bend in the wind and in the current,
 * leaves take the colours of the season, and in winter snow lies on everything that faces up.
 */
import * as THREE from 'three';
import { cutOf, sheetSize, sheetTexture, type Sheet } from './atlas';
import { GLSL, uniforms } from './wash';

export interface Put {
  s: string;
  /** root: middle of the lower edge of the picture */
  x: number;
  y: number;
  z: number;
  /** height of the whole picture in units */
  h: number;
  flip?: boolean;
  /** how much it bends; 0 = stiff */
  sway?: number;
  /** leaf = colour of the season, ever = evergreen, plain = as painted */
  tint?: 'leaf' | 'ever' | 'plain';
  /** stretch of the width */
  wide?: number;
  /** turn around the root, radians */
  lean?: number;
  /** 0 … 1 towards the colour of the air or of the water */
  dim?: number;
  /** no snow stays on it */
  bare?: boolean;
  /** lies flat on the water: y is ignored, the picture is a view from above */
  flat?: boolean;
}

/** Colours of leaves: two kinds of trees side by side, each from shade to light. */
export const L = {
  uLeaf1a: { value: new THREE.Vector3() }, uLeaf1b: { value: new THREE.Vector3() }, uLeaf2a: { value: new THREE.Vector3() }, uLeaf2b: { value: new THREE.Vector3() },
  uSnow: { value: 0 },
};

const VERT = /* glsl */ `
  attribute vec4 how;    // sway, phase, height above the root 0…1, tint
  attribute vec3 root;
  attribute vec2 more;   // dim, snow
  uniform float uTime, uWind, uFlow;
  varying vec2 vUv;
  varying vec3 vPos;
  varying vec4 vHow;
  varying vec2 vMore;
  void main() {
    vUv = uv;
    vHow = how;
    vMore = more;
    vec4 w = modelMatrix * vec4(position, 1.0);
    float t = how.z;
    float wet = step(root.y, -0.2);
    float slow = sin(uTime * 0.62 + how.y + t * 2.6) * 0.62 + sin(uTime * 1.13 + how.y * 1.7 + t * 4.1) * 0.24;
    float gust = (sin(uTime * 1.15 + how.y + root.x * 0.4) * 0.6 + sin(uTime * 2.7 + how.y * 1.7) * 0.22) * (0.35 + uWind * 1.1) + uWind * 0.35;
    float bend = how.x * mix(t * t * gust * 0.5, pow(t, 1.5) * (slow * 0.55 + uFlow * 1.1), wet);
    w.x += bend;
    w.y -= abs(bend) * t * 0.22;
    vPos = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const FRAG = /* glsl */ `
  ${GLSL}
  uniform sampler2D uSheet;
  uniform vec2 uUp;
  uniform vec3 uLeaf1a, uLeaf1b, uLeaf2a, uLeaf2b;
  uniform float uSnow;
  varying vec2 vUv;
  varying vec3 vPos;
  varying vec4 vHow;
  varying vec2 vMore;
  void main() {
    vec4 t = texture2D(uSheet, vUv);
    if (t.a < 0.02) discard;
    vec3 c = t.rgb / t.a;
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    if (vHow.w > 0.5) {
      float kind = smoothstep(0.35, 0.65, fract(vHow.y * 0.731));
      vec3 a = mix(uLeaf1a, uLeaf2a, kind);
      vec3 b = mix(uLeaf1b, uLeaf2b, kind);
      float k = clamp((l - 0.2) * 2.05, 0.0, 1.25);
      vec3 leaf = mix(a, b, k) * (0.93 + 0.14 * texture2D(uPaint, vPos.xy * 0.13).b);
      c = mix(c, leaf, smoothstep(0.13, 0.26, l));
    }
    if (uSnow > 0.0 && vMore.y > 0.0) {
      float above = texture2D(uSheet, vUv + uUp).a * 0.6 + texture2D(uSheet, vUv + uUp * 0.45).a * 0.4;
      float lump = texture2D(uPaint, vPos.xy * 0.55).g;
      float white = smoothstep(0.62, 0.3, above + (lump - 0.5) * 0.5) * uSnow;
      c = mix(c, vec3(0.97, 0.98, 1.0) * (0.92 + lump * 0.14), white);
    }
    c *= mix(uShade, uSun, 0.78 + 0.22 * vHow.z);
    c += lamps(vPos, 1.0) * c * 1.5;
    c = place(c, vPos);
    vec3 far = vPos.y < 0.0 ? waterAt(vPos) : uAir;
    c = mix(c, far, vMore.x);
    gl_FragColor = vec4(onPaper(c) * t.a, t.a);
  }`;

export const drawOrder = (z: number): number => 200 + z * 10;

export function sheetMaterial(sheet: Sheet): THREE.ShaderMaterial {
  const s = sheetSize(sheet);
  const m = new THREE.ShaderMaterial({
    uniforms: uniforms({ ...L, uVeil: { value: 3.4 }, uSheet: { value: sheetTexture(sheet) }, uUp: { value: new THREE.Vector2(0, 11 / s.h) } }),
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  return m;
}

interface Group {
  z: number;
  pos: number[];
  uv: number[];
  how: number[];
  root: number[];
  more: number[];
  idx: number[];
}

export function quads(g: Group, p: Put, phase: number): void {
  const c = cutOf(p.s);
  const s = sheetSize(c.sheet);
  const k = p.h / c.H;
  const kx = k * (p.wide ?? 1) * (p.flip ? -1 : 1);
  const rows = p.sway ? (p.h > 1.6 ? 10 : 5) : 1;
  const x0 = (c.ox - c.W / 2) * kx;
  const x1 = (c.ox + c.w - c.W / 2) * kx;
  const cos = Math.cos(p.lean ?? 0);
  const sin = Math.sin(p.lean ?? 0);
  const tint = p.tint === 'leaf' ? 1 : 0;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const py = c.oy + c.h * (1 - t);
    const up = (c.H - py) * k;
    const v = 1 - (c.y + c.h * (1 - t)) / s.h;
    const base = g.pos.length / 3;
    for (const [x, u] of [[x0, c.x / s.w], [x1, (c.x + c.w) / s.w]] as const) {
      if (p.flat) g.pos.push(p.x + x, 0.012 + (p.z + 12) * 0.0006, p.z - (up - p.h / 2) * 2.6);
      else g.pos.push(p.x + x * cos - up * sin, p.y + up * cos + x * sin, p.z);
      g.uv.push(u, v);
      g.how.push(p.sway ?? 0, phase, p.flat ? 1 : (c.H - py) / c.H, tint);
      g.root.push(p.x, p.y, p.z);
      g.more.push(p.dim ?? 0, p.bare || p.flat || p.y < -0.2 ? 0 : 1);
    }
    if (i < rows) g.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
}

function build(g: Group, m: THREE.ShaderMaterial): THREE.Mesh {
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  b.setAttribute('how', new THREE.Float32BufferAttribute(g.how, 4));
  b.setAttribute('root', new THREE.Float32BufferAttribute(g.root, 3));
  b.setAttribute('more', new THREE.Float32BufferAttribute(g.more, 2));
  b.setIndex(g.idx);
  const mesh = new THREE.Mesh(b, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = drawOrder(g.z);
  return mesh;
}

/** Everything that stands still. */
export function cutouts(list: Put[], step = 0.9): THREE.Group {
  const out = new THREE.Group();
  const mats = new Map<Sheet, THREE.ShaderMaterial>();
  const groups = new Map<string, Group>();
  const sorted = list.slice().sort((a, b) => a.z - b.z);
  sorted.forEach((p, i) => {
    const sheet = cutOf(p.s).sheet;
    const band = Math.round(p.z / step) * step;
    const key = `${sheet} ${band}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { z: band, pos: [], uv: [], how: [], root: [], more: [], idx: [] }));
    quads(g, p, (i * 2.399 + p.x * 3.1) % 6.283);
  });
  for (const [key, g] of groups) {
    const sheet = key.split(' ')[0] as Sheet;
    let m = mats.get(sheet);
    if (!m) mats.set(sheet, (m = sheetMaterial(sheet)));
    out.add(build(g, m));
  }
  return out;
}

/** One picture that moves on its own. Its origin is `pivot`, given in pixels of the whole picture. */
export function piece(name: string, unit: number, pivot: [number, number]): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const c = cutOf(name);
  const s = sheetSize(c.sheet);
  const x0 = (c.ox - pivot[0]) * unit;
  const x1 = (c.ox + c.w - pivot[0]) * unit;
  const y1 = (pivot[1] - c.oy) * unit;
  const y0 = (pivot[1] - c.oy - c.h) * unit;
  const u0 = c.x / s.w;
  const u1 = (c.x + c.w) / s.w;
  const v1 = 1 - c.y / s.h;
  const v0 = 1 - (c.y + c.h) / s.h;
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0], 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u0, v1, u1, v1], 2));
  b.setAttribute('how', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], 4));
  b.setAttribute('root', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
  b.setAttribute('more', new THREE.Float32BufferAttribute(new Array(8).fill(0), 2));
  b.setIndex([0, 1, 2, 2, 1, 3]);
  const m = new THREE.Mesh(b, sharedMaterial(c.sheet));
  m.frustumCulled = false;
  return m;
}

const shared = new Map<Sheet, THREE.ShaderMaterial>();
function sharedMaterial(sheet: Sheet): THREE.ShaderMaterial {
  let m = shared.get(sheet);
  if (!m) {
    m = sheetMaterial(sheet);
    m.userData.shared = true;
    shared.set(sheet, m);
  }
  return m;
}
