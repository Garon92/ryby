/** Sky and the far bank: ridges cut out of paper one behind the other. */
import * as THREE from 'three';
import { drawOrder } from './cutouts';
import type { Ambient } from './mood';
import { GLSL, rgb, uniforms, type Rgb } from './wash';

export class SkyPaper {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private u = {
    uSkyTop: { value: new THREE.Vector3() }, uSkyMid: { value: new THREE.Vector3() }, uSkyLow: { value: new THREE.Vector3() },
    uDisc: { value: new THREE.Vector4() }, uDiscColor: { value: new THREE.Vector3() }, uGlowC: { value: new THREE.Vector3() },
    uStars: { value: 0 }, uClouds: { value: 0.3 }, uMoon: { value: 0 }, uBox: { value: new THREE.Vector4(0, 2.2, 10, 3) }, uPower: { value: 1 },
  };

  constructor() {
    const m = new THREE.ShaderMaterial({
      uniforms: uniforms(this.u),
      vertexShader: `varying vec3 vPos; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${GLSL}
        uniform vec3 uSkyTop, uSkyMid, uSkyLow, uDiscColor, uGlowC;
        uniform vec4 uDisc, uBox;      // disc: x, y, radius, –; box: middle x, horizon y, half width, height
        uniform float uStars, uClouds, uMoon, uPower;
        varying vec3 vPos;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          vec2 p = vec2(vPos.x, vPos.y - uBox.y);
          float k = clamp(p.y / uBox.w, 0.0, 1.0);
          float blot = texture2D(uPaint, p * vec2(0.021, 0.034)).b - 0.5;
          float k2 = clamp(k + blot * 0.22, 0.0, 1.0);
          vec3 c = k2 < 0.45 ? mix(uSkyLow, uSkyMid, smoothstep(0.0, 0.45, k2)) : mix(uSkyMid, uSkyTop, smoothstep(0.45, 1.0, k2));
          c *= 1.0 + blot * 0.12;
          float d = distance(p, uDisc.xy);
          c = mix(c, uGlowC, (0.5 * exp(-d * 0.55) + 0.34 * exp(-d * 1.9)) * uPower * (uMoon > 0.5 ? 0.55 : 0.8));
          // stars: little gaps left in the dark wash
          vec2 q = p * 1.5;
          vec2 id = floor(q);
          float r = hash(id);
          vec2 o = fract(q) - 0.5 - (vec2(hash(id + 3.7), hash(id + 9.1)) - 0.5) * 0.7;
          float tw = 0.7 + 0.3 * sin(uTime * (0.8 + r * 2.0) + r * 40.0);
          float cross = max(smoothstep(0.075, 0.0, abs(o.x) + abs(o.y) * 5.0), smoothstep(0.075, 0.0, abs(o.y) + abs(o.x) * 5.0));
          c = mix(c, vec3(1.0, 0.97, 0.86), max(smoothstep(0.045, 0.02, length(o)), cross * step(0.9, r)) * step(0.62, r) * uStars * tw * smoothstep(0.1, 0.4, k));
          // disc with an ink edge
          float w = uDisc.z;
          float in1 = smoothstep(w, w - 0.05, d);
          vec3 face = uDiscColor;
          if (uMoon > 0.5) face *= 0.93 + 0.12 * texture2D(uPaint, p * 0.22 + 0.3).b;
          c = mix(c, face, in1 * uPower);
          c = mix(c, uShade * 0.6, smoothstep(0.045, 0.0, abs(d - w)) * 0.4 * uPower);
          // clouds: unpainted paper with a cool shadow underneath
          vec2 cp = p * vec2(0.026, 0.066) + vec2(uTime * 0.0011, 0.0);
          float a = texture2D(uPaint, cp).b * 0.62 + texture2D(uPaint, cp * 2.7 + 0.31).b * 0.26 + texture2D(uPaint, cp * 6.1).g * 0.16;
          float a2 = texture2D(uPaint, cp + vec2(0.0, 0.018)).b * 0.62 + texture2D(uPaint, cp * 2.7 + 0.31 + vec2(0.0, 0.05)).b * 0.26 + texture2D(uPaint, cp * 6.1).g * 0.16;
          float lim = mix(0.68, 0.4, uClouds);
          float cl = smoothstep(lim, lim + 0.085, a) * smoothstep(0.02, 0.2, k);
          float under = smoothstep(-0.03, 0.05, a - a2);
          vec3 white = mix(vec3(1.0), uAir, 0.35) * mix(uShade, vec3(1.0), 0.86) * mix(vec3(1.0), uSun, 0.7);
          vec3 cloud = mix(white, mix(uAir, uShade, 0.42), (0.35 + uClouds * 0.5) * (1.0 - under * 0.7));
          c = mix(c, cloud, cl * (0.88 - uStars * 0.45));
          float ink = smoothstep(0.012, 0.0, abs(a - lim - 0.03)) * smoothstep(0.5, 0.62, texture2D(uPaint, cp * 3.3 + 0.7).b);
          c = mix(c, uShade * 0.7, ink * 0.16);
          gl_FragColor = vec4(onPaper(c), 1.0);
        }`,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    this.mesh.renderOrder = -100;
    this.mesh.frustumCulled = false;
  }

  /** the sky is a sheet at z; w = width of the glass, top = its upper edge */
  resize(w: number, top: number, eyeY: number, eyeZ: number): void {
    const z = -46;
    const k = (eyeZ - z) / eyeZ;
    const wide = w * k + 8;
    const high = (top - eyeY) * k + 3;
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.PlaneGeometry(wide, high + 8);
    this.mesh.position.set(0, eyeY + (high - 8) / 2, z);
    this.u.uBox.value.set(0, eyeY, wide / 2, (top - eyeY) * k);
  }

  look(a: Ambient): void {
    const b = this.u.uBox.value;
    this.u.uSkyTop.value.set(...a.skyTop);
    this.u.uSkyMid.value.set(...a.skyMid);
    this.u.uSkyLow.value.set(...a.skyLow);
    this.u.uDisc.value.set((a.disc.x - 0.5) * 2 * b.z * 0.82, -0.5 + a.disc.y * (b.w * 0.74 + 0.5), a.disc.moon ? 0.6 : 0.68, 0);
    this.u.uDiscColor.value.set(...a.disc.color);
    this.u.uGlowC.value.set(...a.disc.glow);
    this.u.uStars.value = a.stars;
    this.u.uClouds.value = a.clouds;
    this.u.uMoon.value = a.disc.moon ? 1 : 0;
    this.u.uPower.value = a.disc.strength;
  }

  /** x of the disc on the sheet, for the road of light on the water */
  get discX(): number {
    return this.u.uDisc.value.x;
  }
}

export interface Ridge {
  z: number;
  /** height of its foot and how high it goes */
  y: number;
  h: number;
  /** waves over the width and where they start */
  waves: number;
  seed: number;
  /** meadow, forest, field or rock */
  cover: 'louka' | 'les' | 'pole' | 'skala';
  /** higher at the left (−1) or the right (1) */
  slope?: number;
}

const COVER: Record<Ridge['cover'], [string, string, number]> = {
  louka: ['#7c9a50', '#bcc87e', 1],
  les: ['#4d6e4c', '#86a06a', 0.45],
  pole: ['#c2a457', '#ecd592', 0.55],
  skala: ['#85868c', '#bcb6a8', 0.35],
};

export function ridgeAt(r: Ridge, x: number): number {
  const w = Math.sin(x * 0.11 * r.waves + r.seed) * 0.5 + Math.sin(x * 0.27 * r.waves + r.seed * 2.3) * 0.28 + Math.sin(x * 0.61 * r.waves + r.seed * 4.1) * 0.12;
  const rock = r.cover === 'skala' ? Math.abs(Math.sin(x * 0.9 + r.seed)) * 0.28 + Math.abs(Math.sin(x * 2.3 + r.seed * 3)) * 0.12 : 0;
  return r.y + r.h * (0.5 + w * 0.5 + rock + (r.slope ?? 0) * x * 0.018);
}

/** All ridges of a place; grass colours come with the season. */
export class Ridges {
  readonly group = new THREE.Group();
  private mats: { m: THREE.ShaderMaterial; r: Ridge }[] = [];

  constructor(list: Ridge[], half: number, eyeZ: number) {
    for (const r of list) {
      const wide = ((half + 1.5) * (eyeZ - r.z)) / eyeZ;
      const n = 120;
      const pos: number[] = [];
      const under: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= n; i++) {
        const x = -wide + (2 * wide * i) / n;
        const y = ridgeAt(r, x);
        const foot = Math.min(r.y - 1.2, -0.6);
        pos.push(x, y, r.z, x, foot, r.z);
        under.push(0, y - foot);
        if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('under', new THREE.Float32BufferAttribute(under, 1));
      g.setIndex(idx);
      const m = new THREE.ShaderMaterial({
        uniforms: uniforms({ uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uKind: { value: ['louka', 'les', 'pole', 'skala'].indexOf(r.cover) }, uSeed: { value: r.seed }, uSnowy: { value: 0 } }),
        vertexShader: `attribute float under; varying vec3 vPos; varying float vUnder; void main(){ vPos = position; vUnder = under; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `${GLSL}
          uniform vec3 uA, uB; uniform float uKind, uSeed, uSnowy;
          varying vec3 vPos; varying float vUnder;
          void main() {
            vec2 p = vec2(vPos.x + uSeed * 7.0, vPos.y);
            vec4 big = texture2D(uPaint, p * vec2(0.031, 0.06));
            vec4 mid = texture2D(uPaint, p * vec2(0.12, 0.22));
            vec3 c = mix(uB, uA, clamp(vUnder * 0.42 + (big.b - 0.5) * 1.5, 0.0, 1.0));
            if (uKind > 0.5 && uKind < 1.5) {
              // tops of trees: little scallops in rows
              float und = vUnder + (big.g - 0.5) * 0.5;
              float row = floor(und / 0.42);
              float q = fract(und / 0.42);
              float hump = abs(fract(p.x * 1.5 + row * 0.37 + mid.g * 1.6) - 0.5);
              c *= 1.0 - 0.2 * smoothstep(0.24, 0.02, abs(q - hump * 0.9)) * smoothstep(0.46, 0.62, mid.b);
              c *= 0.92 + 0.2 * smoothstep(0.9, 0.2, q + hump);
            } else if (uKind > 1.5 && uKind < 2.5) {
              float f = abs(fract(p.x * 0.9 - vUnder * 0.85) - 0.5);
              c *= 1.0 - 0.16 * smoothstep(0.12, 0.02, f);
            } else if (uKind > 2.5) {
              float f = abs(fract(p.x * 0.7 + vUnder * 0.55 + big.b * 1.4) - 0.5);
              c *= 1.0 - 0.26 * smoothstep(0.1, 0.0, f) - 0.14 * step(0.52, mid.b);
            } else {
              // short strokes of grass
              float f = texture2D(uPaint, vec2(p.x * 1.6, p.y * 0.35)).g;
              c *= 1.0 - 0.2 * smoothstep(0.56, 0.7, f) * smoothstep(0.35, 0.6, mid.b);
            }
            c = mix(c, vec3(0.96, 0.97, 1.0) * (0.86 + big.b * 0.2), uSnowy * smoothstep(0.9, 0.2, vUnder * 0.3 + (mid.b - 0.5) * 1.4));
            c *= mix(uShade, uSun, clamp(1.0 - vUnder * 0.18, 0.55, 1.0));
            // contour
            float brk = texture2D(uPaint, vec2(p.x * 0.09, uSeed)).b;
            float ink = smoothstep(0.055 + mid.r * 0.03, 0.015, vUnder) * smoothstep(0.34, 0.44, brk);
            c = mix(c, uShade * 0.36, ink * 0.8);
            gl_FragColor = vec4(onPaper(place(c, vPos)), 1.0);
          }`,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.renderOrder = drawOrder(r.z) - 300;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.mats.push({ m, r });
    }
  }

  look(a: Ambient): void {
    for (const { m, r } of this.mats) {
      const [c1, c2, k] = COVER[r.cover];
      const w = (own: string, season: Rgb): [number, number, number] => {
        const o = rgb(own);
        return [o[0] + (season[0] - o[0]) * k, o[1] + (season[1] - o[1]) * k, o[2] + (season[2] - o[2]) * k];
      };
      (m.uniforms.uA!.value as THREE.Vector3).set(...w(c1, a.grass[0]));
      (m.uniforms.uB!.value as THREE.Vector3).set(...w(c2, a.grass[1]));
      m.uniforms.uSnowy!.value = r.cover === 'louka' || r.cover === 'pole' ? a.snow * 0.5 : a.snow * 0.8;
    }
  }
}
