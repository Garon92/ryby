/** The water: a wash behind everything, beams of light, the surface seen from above and the line where the glass cuts it. */
import * as THREE from 'three';
import { GLSL, GLSL_WAVE, rgb, uniforms, type Rgb } from './wash';

/** z of the far bank */
export const FAR = -11;

const flat = /* glsl */ `
  varying vec3 vPos;
  varying vec2 vUv;
  void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const RAYS = /* glsl */ `
  float beams(vec2 g) {
    float lean = -uSunDir.x / max(0.35, uSunDir.y);
    float s = g.x + g.y * (0.18 + lean * 0.5) * 0.8;
    float a = texture2D(uPaint, vec2(s * 0.019 + uTime * 0.0016, 0.31)).b;
    float b = texture2D(uPaint, vec2(s * 0.047 - uTime * 0.0029, 0.71)).b;
    float c = texture2D(uPaint, vec2(s * 0.13 + uTime * 0.004, 0.13)).b;
    float r = smoothstep(0.4, 0.78, a * 0.5 + b * 0.38 + c * 0.2);
    return r * exp(g.y * (1.9 / uDepth)) * smoothstep(0.0, 0.25, -g.y);
  }
  vec2 onGlass(vec3 p) { float k = uEye.z / (uEye.z - p.z); return uEye.xy + (p.xy - uEye.xy) * k; }`;

export class Water {
  readonly group = new THREE.Group();
  private u = { uLow: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() }, uBank: { value: new THREE.Vector3() }, uGlint: { value: new THREE.Vector4(0, 0, 0, 0) }, uGlintColor: { value: new THREE.Vector3(1, 1, 1) }, uLine: { value: new THREE.Vector3() } };
  private back: THREE.Mesh;
  private beams: THREE.Mesh[] = [];
  private top: THREE.Mesh;
  private edge: THREE.Mesh;

  constructor() {
    const back = new THREE.ShaderMaterial({
      uniforms: uniforms(),
      vertexShader: flat,
      fragmentShader: `${GLSL}${RAYS}
        varying vec3 vPos;
        void main() {
          vec2 g = onGlass(vPos);
          vec3 c = waterAt(vPos);
          float r = beams(g);
          c = mix(c, min(vec3(1.0), uTop * 1.16 + 0.03), r * uRays * 0.62);
          // strokes of a wide brush
          float stroke = texture2D(uPaint, vec2(g.x * 0.02 + 0.4, g.y * 0.11)).g - 0.5;
          c *= 1.0 + stroke * 0.09;
          gl_FragColor = vec4(onPaper(c), 1.0);
        }`,
    });
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), back);
    this.back.renderOrder = -50;
    for (const [z, k] of [[-5.2, 0.34], [-0.4, 0.2]] as const) {
      const m = new THREE.ShaderMaterial({
        uniforms: uniforms({ uK: { value: k }, uShift: { value: z * 3.7 } }),
        vertexShader: flat,
        fragmentShader: `${GLSL}${RAYS}
          uniform float uK, uShift;
          varying vec3 vPos;
          void main() {
            vec2 g = onGlass(vPos);
            float r = beams(g + vec2(uShift, 0.0));
            gl_FragColor = vec4(min(vec3(1.0), uTop * 1.1 + 0.08), r * uRays * uK);
          }`,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
      mesh.position.z = z;
      this.beams.push(mesh);
    }
    const top = new THREE.ShaderMaterial({
      uniforms: uniforms(this.u),
      vertexShader: `${GLSL_WAVE}
        varying vec3 vPos;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y += wave(w.xz); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${GLSL}
        uniform vec3 uLow, uSky, uBank, uGlintColor;
        uniform vec4 uGlint;
        varying vec3 vPos;
        void main() {
          float far = clamp(vPos.z / ${FAR.toFixed(1)}, 0.0, 1.0);
          float s1 = texture2D(uPaint, vec2(vPos.x * 0.028 + uTime * 0.0035, vPos.z * 0.19 + uTime * 0.006)).g;
          float s2 = texture2D(uPaint, vec2(vPos.x * 0.071 - uTime * 0.005, vPos.z * 0.43)).g;
          float ruffle = (s1 + s2 - 1.0);
          // the far bank and the sky stand on their heads in it
          vec3 mirror = mix(uSky, uLow, smoothstep(0.0, 0.75, far + ruffle * 0.3));
          mirror = mix(mirror, uBank, smoothstep(0.62, 0.95, far + ruffle * 0.35) * 0.62);
          vec3 c = mix(uTop * 0.94, mirror, 0.42 + 0.4 * far);
          // brush strokes along the water
          c *= 1.0 + ruffle * (0.2 + uWind * 0.15);
          c = mix(c, min(vec3(1.0), uLow * 1.25 + 0.06), smoothstep(0.16, 0.3, ruffle) * 0.55);
          // road of light under the sun or the moon
          float road = exp(-pow((vPos.x - uGlint.x - (1.0 - far) * uGlint.y) / (0.5 + far * 1.6), 2.0));
          float spark = smoothstep(0.52 - uGlint.w * 0.1, 0.72, s2 * 0.6 + s1 * 0.5 + road * 0.16);
          c = mix(c, uGlintColor, road * spark * uGlint.z);
          c = c + lamps(vPos, 1.0) * 0.5 * (0.5 + s2);
          gl_FragColor = vec4(onPaper(c), mix(0.86, 1.0, far));
        }`,
      transparent: true,
    });
    this.top = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), top);
    this.top.renderOrder = 5;
    const edge = new THREE.ShaderMaterial({
      uniforms: uniforms(this.u),
      vertexShader: `${GLSL_WAVE}
        varying vec2 vUv; varying vec3 vPos;
        void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); w.y += wave(vec2(w.x, 0.0)); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${GLSL}
        uniform vec3 uLine, uLow;
        varying vec2 vUv; varying vec3 vPos;
        void main() {
          float n = texture2D(uPaint, vec2(vPos.x * 0.11, 0.2)).b;
          float m = texture2D(uPaint, vec2(vPos.x * 0.6, 0.6)).g;
          float y = (vUv.y - 0.5) * 2.0;                      // -1 … 1 over the strip
          float ink = smoothstep(0.13 + n * 0.16, 0.0, abs(y + 0.12)) * smoothstep(0.25, 0.45, n + (m - 0.5) * 0.4);
          float shine = smoothstep(0.34, 0.0, abs(y - 0.28)) * 0.75;
          float under = smoothstep(-1.0, -0.1, y) * step(y, -0.1) * 0.28;
          vec3 c = mix(min(vec3(1.0), uTop * 1.2 + 0.05), uLine, ink);
          float a = max(max(shine, ink * 0.85), under);
          gl_FragColor = vec4(onPaper(c), a);
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.edge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), edge);
    this.edge.renderOrder = 60;
    this.edge.position.z = 0.03;
    this.group.add(this.back, ...this.beams, this.top, this.edge);
    this.u.uLine.value.set(...rgb('#24505c'));
  }

  /** Fits the water behind a glass `w` wide and `depth` deep. */
  resize(w: number, depth: number, eyeZ: number): void {
    const wide = (w * (eyeZ - FAR)) / eyeZ + 4;
    const plane = (m: THREE.Mesh, ww: number, hh: number, nx = 1, ny = 1) => {
      m.geometry.dispose();
      m.geometry = new THREE.PlaneGeometry(ww, hh, nx, ny);
    };
    const tall = depth * 2 + 6;
    plane(this.back, wide, tall);
    this.back.position.set(0, -tall / 2 - 0.04, FAR - 0.35);
    for (const b of this.beams) {
      plane(b, wide, tall);
      b.position.y = -tall / 2;
    }
    plane(this.top, wide, -FAR, 90, 26);
    this.top.geometry.rotateX(-Math.PI / 2);
    this.top.position.z = FAR / 2;
    plane(this.edge, w + 1, 0.2, Math.round(w * 9), 1);
  }

  /** Colours the water mirrors: sky overhead and at the horizon, the far bank; and the road of light. */
  look(o: { sky: Rgb; low: Rgb; bank: Rgb; line: Rgb; glint: { x: number; lean: number; strength: number; color: Rgb } }): void {
    this.u.uSky.value.set(...o.sky);
    this.u.uLow.value.set(...o.low);
    this.u.uBank.value.set(...o.bank);
    this.u.uLine.value.set(...o.line);
    this.u.uGlint.value.set(o.glint.x, o.glint.lean, o.glint.strength, 0);
    this.u.uGlintColor.value.set(...o.glint.color);
  }
}
