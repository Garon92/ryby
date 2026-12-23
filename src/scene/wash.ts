/**
 * The painter's box of the whole scene: ink and watercolour on paper. Colours are the ones seen on the screen, there is
 * no linear light here; every material shares one set of uniforms, so a cloud over the sun changes all of them at once.
 *
 * Space: x to the right, y up, z towards the viewer. The surface of the water is y = 0, the glass through which we look
 * into it is z = 0 and everything lives behind it (z < 0).
 */
import * as THREE from 'three';

export type Rgb = readonly [number, number, number];

export function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const v3 = (hex = '#000000') => ({ value: new THREE.Vector3(...rgb(hex)) });

/** Shared by every material of the scene. */
export const U = {
  uTime: { value: 0 },
  uPaint: { value: null as THREE.Texture | null },
  /** direction towards the sun or the moon */
  uSunDir: { value: new THREE.Vector3(-0.35, 0.8, 0.5).normalize() },
  /** multipliers of a colour in light and in shade */
  uSun: v3('#ffffff'),
  uShade: v3('#8f9ec4'),
  /** far things fade into this */
  uAir: v3('#cfe3ec'),
  uAirK: { value: 0.02 },
  uTop: v3(),
  uMid: v3(),
  uDeep: v3(),
  /** how fast things disappear in the water, per unit */
  uMurk: { value: 0.07 },
  uCaustic: { value: 0.5 },
  uRays: { value: 0.4 },
  /** depth of the water at the glass */
  uDepth: { value: 6 },
  /** distance of the eye from the glass and its height */
  uEye: { value: new THREE.Vector3(0, 2, 16) },
  /** lamp: place and reach; colour */
  uLamp: { value: new THREE.Vector4(0, 1, -1, 6) },
  uLampColor: v3('#000000'),
  /** light at the hook in the night */
  uGlow: { value: new THREE.Vector4(0, -2, -1, 2.2) },
  uGlowColor: v3('#000000'),
  uGrain: { value: 0.09 },
  /** everything in the water is a little hazy, even at the glass */
  uVeil: { value: 0.6 },
  /** current of the water, units per second */
  uFlow: { value: 0 },
  /** wind over the water, 0 … 1 */
  uWind: { value: 0.3 },
};

export const uniforms = (own: Record<string, THREE.IUniform> = {}): Record<string, THREE.IUniform> => ({ ...(U as unknown as Record<string, THREE.IUniform>), ...own });

/** Height of the surface, the same in shaders and in code (things float on it). */
export function waveAt(x: number, z: number, t: number, wind: number): number {
  const a = 0.022 + wind * 0.05;
  return a * (Math.sin(x * 1.35 + t * 1.25 + z * 0.7) + 0.6 * Math.sin(x * 2.9 - t * 1.75 + z * 1.6) + 0.35 * Math.sin(x * 5.3 + t * 2.4 - z * 2.2));
}

/** For vertex shaders. */
export const GLSL_WAVE = /* glsl */ `
  uniform float uTime, uWind;
  float wave(vec2 p) {
    float a = 0.022 + uWind * 0.05;
    return a * (sin(p.x * 1.35 + uTime * 1.25 + p.y * 0.7) + 0.6 * sin(p.x * 2.9 - uTime * 1.75 + p.y * 1.6) + 0.35 * sin(p.x * 5.3 + uTime * 2.4 - p.y * 2.2));
  }`;

/** For fragment shaders. */
export const GLSL = /* glsl */ `
  precision highp float;
  ${GLSL_WAVE}
  uniform float uAirK, uMurk, uCaustic, uRays, uDepth, uGrain, uFlow;
  uniform sampler2D uPaint;
  uniform vec3 uSunDir, uSun, uShade, uAir, uTop, uMid, uDeep, uEye, uLampColor, uGlowColor;
  uniform vec4 uLamp, uGlow;

  /** colour of the water itself, a wash laid on the glass */
  vec3 waterAt(vec3 p) {
    float y = uEye.y + (p.y - uEye.y) * uEye.z / (uEye.z - p.z);
    float x = uEye.x + (p.x - uEye.x) * uEye.z / (uEye.z - p.z);
    float blot = texture2D(uPaint, vec2(x, y) * 0.043).b - 0.5;
    float k = clamp(-y / uDepth + blot * 0.16, 0.0, 1.0);
    vec3 c = k < 0.42 ? mix(uTop, uMid, smoothstep(0.0, 0.42, k)) : mix(uMid, uDeep, smoothstep(0.42, 1.0, k));
    return c * (1.0 + blot * 0.1);
  }
  float caustics(vec3 p) {
    vec2 q = vec2(p.x + p.y * 0.42, p.z * 1.15 + p.y * 0.25);
    float a = texture2D(uPaint, q * 0.105 + uTime * vec2(0.011, 0.007)).a;
    float b = texture2D(uPaint, q.yx * vec2(0.081, -0.089) - uTime * vec2(0.008, -0.010)).a;
    return min(a, b) * 2.6;
  }
  /** light of the lantern and of the glow stick at the hook */
  vec3 lamps(vec3 p, float n) {
    float a = clamp(1.0 - distance(p, uLamp.xyz) / uLamp.w, 0.0, 1.0);
    float b = clamp(1.0 - distance(p, uGlow.xyz) / uGlow.w, 0.0, 1.0);
    return uLampColor * a * a * n + uGlowColor * b * b;
  }
  /** what water does to a colour behind it */
  uniform float uVeil;
  vec3 inWater(vec3 c, vec3 p) {
    float d = max(0.0, -p.y);
    float light = caustics(p) - 0.42;
    c *= 1.0 + uCaustic * light * exp(-d * 0.16) * smoothstep(0.0, 0.5, d);
    // red light is lost first
    c *= mix(vec3(1.0), clamp(uMid * 1.5 + 0.1, 0.0, 1.15), 1.0 - exp(-d * 0.075));
    float way = distance(p, uEye) * clamp(-p.z / (uEye.z - p.z), 0.0, 1.0);
    return mix(c, waterAt(p), 1.0 - exp(-(way + uVeil) * uMurk));
  }
  vec3 inAir(vec3 c, vec3 p) {
    return mix(c, uAir, 1.0 - exp(-max(0.0, -p.z - 6.0) * uAirK));
  }
  vec3 place(vec3 c, vec3 p) {
    return p.y < wave(p.xz) && p.z < 0.02 ? inWater(c, p) : inAir(c, p);
  }
  /** tooth of the paper, the same everywhere on the sheet */
  vec3 onPaper(vec3 c) {
    vec4 g = texture2D(uPaint, gl_FragCoord.xy / 512.0);
    return c * (1.0 + (g.r - 0.5) * uGrain * 2.0 + (g.g - 0.5) * uGrain);
  }
`;

// ---------------------------------------------------------------- the texture with everything irregular in it

function rand(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Noise that repeats without a seam. */
function clouds(n: number, cells: number, octaves: number, gain: number, seed: number): Float32Array {
  const out = new Float32Array(n * n);
  let amp = 1;
  let sum = 0;
  for (let o = 0; o < octaves; o++, cells *= 2, amp *= gain) {
    const r = rand(seed + o * 101);
    const lat = Float32Array.from({ length: cells * cells }, r);
    sum += amp;
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * cells;
      const y0 = Math.floor(fy) % cells;
      const y1 = (y0 + 1) % cells;
      const ty = fy - Math.floor(fy);
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * cells;
        const x0 = Math.floor(fx) % cells;
        const x1 = (x0 + 1) % cells;
        const tx = fx - Math.floor(fx);
        const sx = tx * tx * (3 - 2 * tx);
        const a = lat[y0 * cells + x0]! + (lat[y0 * cells + x1]! - lat[y0 * cells + x0]!) * sx;
        const b = lat[y1 * cells + x0]! + (lat[y1 * cells + x1]! - lat[y1 * cells + x0]!) * sx;
        out[y * n + x]! += (a + (b - a) * sy) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i]! /= sum;
  return out;
}

/** Bright web of light on the bottom: edges of bent cells. */
function web(n: number, cells: number, seed: number): Float32Array {
  const r = rand(seed);
  const px = Float32Array.from({ length: cells * cells }, () => 0.12 + r() * 0.76);
  const py = Float32Array.from({ length: cells * cells }, () => 0.12 + r() * 0.76);
  const wx = clouds(n, 4, 3, 0.5, seed + 7);
  const wy = clouds(n, 4, 3, 0.5, seed + 9);
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const fx = (x / n) * cells + (wx[i]! - 0.5) * 1.5 + cells;
      const fy = (y / n) * cells + (wy[i]! - 0.5) * 1.5 + cells;
      const cx = Math.floor(fx);
      const cy = Math.floor(fy);
      let f1 = 9;
      let f2 = 9;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const k = ((cy + dy) % cells) * cells + ((cx + dx) % cells);
          const d = Math.hypot(cx + dx + px[k]! - fx, cy + dy + py[k]! - fy);
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
      const e = f2 - f1;
      out[i] = Math.min(1, 0.95 * Math.exp(-e * e * 34) + 0.32 * Math.exp(-e * 3.4));
    }
  return out;
}

/** r = tooth of the paper, g = grain of the pigment, b = blots, a = web of light under water */
export function paintTexture(): THREE.DataTexture {
  const n = 256;
  const fine = clouds(n, 64, 2, 0.7, 3);
  const fibre = clouds(n, 32, 3, 0.8, 11);
  const grain = clouds(n, 16, 4, 0.75, 23);
  const blot = clouds(n, 3, 5, 0.52, 41);
  const light = web(n, 6, 57);
  const data = new Uint8Array(n * n * 4);
  const spread = (v: number, k: number) => Math.max(0, Math.min(255, Math.round((0.5 + (v - 0.5) * k) * 255)));
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = spread(fine[i]! * 0.6 + fibre[i]! * 0.4, 1.7);
    data[i * 4 + 1] = spread(grain[i]!, 1.9);
    data[i * 4 + 2] = spread(blot[i]!, 1.8);
    data[i * 4 + 3] = Math.round(light[i]! * 255);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  t.userData.shared = true;
  U.uPaint.value = t;
  return t;
}
