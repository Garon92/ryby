/** Lines drawn with a pen in space: fishing line, rod, wire. A strip that always keeps its width on the glass. */
import * as THREE from 'three';
import { GLSL, rgb, uniforms } from './wash';

export class Strand {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private pos: Float32Array;
  readonly n: number;

  /** n points; `own` lights it by itself */
  constructor(n: number, color: string | THREE.Vector3, o: { alpha?: number; raw?: boolean } = {}) {
    this.n = n;
    this.pos = new Float32Array(n * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    const t = new Float32Array(n * 2);
    const idx: number[] = [];
    for (let i = 0; i < n; i++) {
      t[i * 2] = t[i * 2 + 1] = i / (n - 1);
      if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    g.setAttribute('t', new THREE.BufferAttribute(t, 1));
    g.setIndex(idx);
    const c = typeof color === 'string' ? new THREE.Vector3(...rgb(color)) : color;
    const m = new THREE.ShaderMaterial({
      uniforms: uniforms({ uColor: { value: c }, uColor2: { value: c.clone() }, uAlpha: { value: o.alpha ?? 1 }, uLift: { value: 0 } }),
      vertexShader: 'attribute float t; varying vec3 vPos; varying float vT; void main(){ vPos = position; vT = t; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${GLSL}
        uniform vec3 uColor, uColor2; uniform float uAlpha, uLift; varying vec3 vPos; varying float vT;
        void main() {
          vec3 c = mix(uColor, uColor2, vT);
          ${o.raw ? '' : 'c *= mix(uShade, uSun, 0.85); c += lamps(vPos, 1.0) * c * 1.3;'}
          c = mix(place(c, vPos), c, uLift);
          gl_FragColor = vec4(c, uAlpha);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
  }

  color(a: string, b = a): void {
    (this.mesh.material.uniforms.uColor!.value as THREE.Vector3).set(...rgb(a));
    (this.mesh.material.uniforms.uColor2!.value as THREE.Vector3).set(...rgb(b));
  }

  /** points as x, y pairs in one distance; width at the beginning and at the end */
  set(p: ArrayLike<number>, z: number, w0: number, w1 = w0): void {
    const n = this.n;
    const a = this.pos;
    for (let i = 0; i < n; i++) {
      const x = p[i * 2]!;
      const y = p[i * 2 + 1]!;
      const j = Math.max(0, i - 1) * 2;
      const k = Math.min(n - 1, i + 1) * 2;
      let dx = p[k]! - p[j]!;
      let dy = p[k + 1]! - p[j + 1]!;
      const l = Math.hypot(dx, dy) || 1;
      const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
      dx = (dx / l) * w;
      dy = (dy / l) * w;
      a[i * 6] = x - dy;
      a[i * 6 + 1] = y + dx;
      a[i * 6 + 2] = z;
      a[i * 6 + 3] = x + dy;
      a[i * 6 + 4] = y - dx;
      a[i * 6 + 5] = z;
    }
    this.mesh.geometry.attributes.position!.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Hanging line between two points: slack 0 = straight. */
export function hang(out: Float32Array, n: number, x0: number, y0: number, x1: number, y1: number, slack: number, sway = 0): void {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const s = 4 * t * (1 - t);
    out[i * 2] = x0 + (x1 - x0) * t + s * sway;
    out[i * 2 + 1] = y0 + (y1 - y0) * t - s * slack;
  }
}
