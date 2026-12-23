/**
 * Pen and watercolour in a canvas. Everything painted in the game that is not a fish comes out of this: bodies are
 * washes with pigment that settles at the edges, shadows are glazes over them, contours are drawn with a nib that
 * presses harder on the shaded side. Light always comes from the upper left.
 */
export type P = [number, number];

/** drawn this many times larger, then scaled down */
export const S = 2;

export function random(seed: number): () => number {
  let s = (seed * 7919 + 13) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// one big table of noise for all pictures
const N = 256;
const lat = Float32Array.from({ length: N * N }, random(77));
function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const g = (a: number, b: number) => lat[((b & 255) << 8) | (a & 255)]!;
  const a = g(xi, yi) + (g(xi + 1, yi) - g(xi, yi)) * sx;
  const b = g(xi, yi + 1) + (g(xi + 1, yi + 1) - g(xi, yi + 1)) * sx;
  return a + (b - a) * sy;
}
const fbm = (x: number, y: number) => noise(x, y) * 0.5 + noise(x * 2.03 + 17, y * 2.03 + 5) * 0.28 + noise(x * 4.1 + 3, y * 4.1 + 41) * 0.22;

type Rgb = [number, number, number];
export const hex = (h: string): Rgb => {
  const n = Number.parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const blend = (a: string, b: string, t: number): string => {
  const x = hex(a);
  const y = hex(b);
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
};

export const INK = '#2f2823';

/** smooth curve through points */
export function spline(p: P[], closed = false, step = 8): P[] {
  const n = p.length;
  if (n < 3) return p.length === 2 ? Array.from({ length: step + 1 }, (_, i) => [p[0]![0] + ((p[1]![0] - p[0]![0]) * i) / step, p[0]![1] + ((p[1]![1] - p[0]![1]) * i) / step] as P) : p;
  const at = (i: number): P => (closed ? p[((i % n) + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!);
  const out: P[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < step; k++) {
      const t = k / step;
      const q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  if (!closed) out.push(p[n - 1]!);
  return out;
}

export interface WashOptions {
  /** second pigment that shows in blots */
  to?: string;
  /** how uneven: size of blots in pixels and strength of grain */
  blot?: number;
  grain?: number;
  /** pigment that settled at the edge */
  rim?: number;
  /** soft edge in pixels */
  soft?: number;
  alpha?: number;
  /** ragged edge in pixels */
  rough?: number;
}

export class Art {
  readonly el: HTMLCanvasElement;
  readonly c: CanvasRenderingContext2D;
  readonly r: () => number;
  private ox: number;

  constructor(readonly w: number, readonly h: number, seed: number) {
    this.el = document.createElement('canvas');
    this.el.width = w * S;
    this.el.height = h * S;
    this.c = this.el.getContext('2d', { willReadFrequently: true })!;
    this.c.scale(S, S);
    this.r = random(seed);
    this.ox = seed * 31.7;
  }

  /** random between a and b */
  n(a: number, b: number): number {
    return a + (b - a) * this.r();
  }

  pick<T>(l: readonly T[]): T {
    return l[Math.floor(this.r() * l.length)]!;
  }

  /** irregular rounded shape */
  blob(x: number, y: number, rx: number, ry: number, rough = 0.12, n = 9): P[] {
    const a0 = this.r() * 6.28;
    return spline(
      Array.from({ length: n }, (_, i) => {
        const a = a0 + (i / n) * Math.PI * 2;
        const k = 1 + (this.r() - 0.5) * 2 * rough;
        return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] as P;
      }),
      true,
      6,
    );
  }

  /** crown or bush: the edge is made of little leafy bumps */
  leafy(x: number, y: number, rx: number, ry: number, bump: number, rough = 0.1): P[] {
    const base = this.blob(x, y, rx, ry, rough, 8);
    const out: P[] = [];
    let run = 0;
    let next = bump * this.n(0.7, 1.3);
    let from = base[0]!;
    for (let i = 1; i <= base.length; i++) {
      const p = base[i % base.length]!;
      const q = base[i - 1]!;
      run += Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (run >= next) {
        const dx = p[0] - from[0];
        const dy = p[1] - from[1];
        const l = Math.hypot(dx, dy) || 1;
        const k = this.n(0.3, 0.62);
        for (let j = 0; j < 5; j++) {
          const t = j / 5;
          const up = Math.sin(t * Math.PI) ** 0.8 * l * k;
          out.push([from[0] + dx * t + (dy / l) * up, from[1] + dy * t - (dx / l) * up]);
        }
        from = p;
        run = 0;
        next = bump * this.n(0.6, 1.4);
      }
    }
    return out;
  }

  trace(p: P[], close = true): void {
    const c = this.c;
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    if (close) c.closePath();
  }

  /** paint poured into any shape drawn by hand (letters) */
  pour(draw: (m: CanvasRenderingContext2D) => void, color: string, o: WashOptions = {}, op: GlobalCompositeOperation = 'source-over'): this {
    this.layer(null, color, o, op, draw);
    return this;
  }

  private layer(p: P[] | null, color: string, o: WashOptions, op: GlobalCompositeOperation, draw?: (m: CanvasRenderingContext2D) => void): void {
    let x0 = 0;
    let y0 = 0;
    let x1 = this.w;
    let y1 = this.h;
    if (p) {
      const pad = 4 + (o.soft ?? 0) * 2.5;
      x0 = Math.max(0, Math.floor(Math.min(...p.map((q) => q[0])) - pad));
      y0 = Math.max(-this.c.getTransform().f / S, Math.floor(Math.min(...p.map((q) => q[1])) - pad));
      x1 = Math.min(this.w, Math.ceil(Math.max(...p.map((q) => q[0])) + pad));
      y1 = Math.min(this.h, Math.ceil(Math.max(...p.map((q) => q[1])) + pad));
    }
    const w = (x1 - x0) * S;
    const h = (y1 - y0) * S;
    if (w < 1 || h < 1) return;
    const make = () => {
      const e = document.createElement('canvas');
      e.width = w;
      e.height = h;
      return e;
    };
    const mask = make();
    const m = mask.getContext('2d', { willReadFrequently: true })!;
    m.setTransform(S, 0, 0, S, -x0 * S, -y0 * S);
    m.fillStyle = '#000';
    if (o.soft) m.filter = `blur(${o.soft * S}px)`;
    if (draw) draw(m);
    else if (p) {
      const rough = o.rough ?? 0.7;
      m.beginPath();
      p.forEach((q, i) => {
        const a = this.ox + q[0] * 0.09;
        const b = q[1] * 0.09;
        const xx = q[0] + (noise(a, b) - 0.5) * 2 * rough;
        const yy = q[1] + (noise(a + 50, b + 9) - 0.5) * 2 * rough;
        if (i) m.lineTo(xx, yy);
        else m.moveTo(xx, yy);
      });
      m.closePath();
      m.fill();
    } else m.fillRect(x0, y0, x1 - x0, y1 - y0);
    m.filter = 'none';
    const rimW = 5 * S;
    const blur = make();
    const b = blur.getContext('2d', { willReadFrequently: true })!;
    const rim = o.rim ?? 0.22;
    if (rim > 0) {
      b.filter = `blur(${rimW}px)`;
      b.drawImage(mask, 0, 0);
    }
    const A = m.getImageData(0, 0, w, h);
    const B = rim > 0 ? b.getImageData(0, 0, w, h).data : null;
    const c1 = hex(color);
    const c2 = hex(o.to ?? color);
    const f = 1 / (o.blot ?? 46);
    const grain = o.grain ?? 0.16;
    const al = o.alpha ?? 1;
    const d = A.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const a = d[i + 3]!;
        if (!a) continue;
        const px = x0 + x / S + this.ox;
        const py = y0 + y / S;
        const t = Math.max(0, Math.min(1, (fbm(px * f, py * f) - 0.32) * 2.6));
        const g = 1 + (fbm(px * 0.36, py * 0.36) - 0.5) * grain * 2 - (B ? Math.max(0, 1 - B[i + 3]! / 255) * rim * 2 : 0);
        d[i] = Math.min(255, (c1[0] + (c2[0] - c1[0]) * t) * g);
        d[i + 1] = Math.min(255, (c1[1] + (c2[1] - c1[1]) * t) * g);
        d[i + 2] = Math.min(255, (c1[2] + (c2[2] - c1[2]) * t) * g);
        d[i + 3] = a * al * (op === 'multiply' ? 0.72 + t * 0.42 : 1);
      }
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.putImageData(A, 0, 0);
    const c = this.c;
    const o0 = c.getTransform();
    const [sx, sy] = [x0 * S + (o0.e || 0), y0 * S + (o0.f || 0)];
    if (op === 'multiply') {
      // a glaze stays on what is painted already
      m.globalCompositeOperation = 'destination-in';
      m.drawImage(this.el, sx, sy, w, h, 0, 0, w, h);
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = op;
    c.drawImage(mask, sx, sy);
    c.restore();
  }

  /** opaque shape */
  body(p: P[], color: string, o: WashOptions = {}): this {
    this.layer(p, color, o, 'source-over');
    return this;
  }

  /** transparent darker layer over what is painted already; without a path over everything */
  glaze(p: P[] | null, color: string, o: WashOptions = {}): this {
    this.layer(p, color, { rim: 0.05, soft: 3, alpha: 0.6, ...o }, 'multiply');
    return this;
  }

  /** lighter paint, stays inside */
  light(p: P[], color: string, o: WashOptions = {}): this {
    this.layer(p, color, { rim: 0, soft: 2.5, alpha: 0.5, ...o }, 'source-atop');
    return this;
  }

  /** stroke of a nib: presses in the middle, thins out at the ends */
  pen(p: P[], width = 1.4, o: { color?: string; alpha?: number; from?: number; to?: number; wobble?: number; atop?: boolean } = {}): this {
    if (p.length < 2) return this;
    const c = this.c;
    const wob = o.wobble ?? 0.5;
    const n = p.length;
    const L: P[] = [];
    const R: P[] = [];
    const k = this.r() * 90;
    for (let i = 0; i < n; i++) {
      const q = p[i]!;
      const a = p[Math.max(0, i - 1)]!;
      const b = p[Math.min(n - 1, i + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      const t = i / (n - 1);
      const press = (o.from ?? 0.25) * (1 - t) ** 3 + (o.to ?? 0.15) * t ** 3 + (1 - (1 - t) ** 3 - t ** 3) * (0.8 + noise(k + t * 5, 3) * 0.45);
      const off = (noise(k + q[0] * 0.05, q[1] * 0.05) - 0.5) * 2 * wob;
      const hw = Math.max(0.16, (width * press) / 2);
      L.push([q[0] + nx * (hw + off), q[1] + ny * (hw + off)]);
      R.push([q[0] - nx * (hw - off), q[1] - ny * (hw - off)]);
    }
    c.save();
    if (o.atop) c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = o.alpha ?? 0.92;
    c.fillStyle = o.color ?? INK;
    this.trace([...L, ...R.reverse()]);
    c.fill();
    c.restore();
    return this;
  }

  /** contour with gaps; heavier where the shadow is */
  contour(p: P[], width = 1.4, o: { gaps?: number; color?: string; alpha?: number; close?: boolean; light?: number } = {}): this {
    const n = p.length;
    const gaps = o.gaps ?? 0.16;
    let i = 0;
    const end = o.close === false ? n - 1 : n;
    while (i < end) {
      const len = Math.max(3, Math.round(this.n(0.1, 0.34) * n));
      const seg: P[] = [];
      for (let j = 0; j <= len && i + j <= end; j++) seg.push(p[(i + j) % n]!);
      if (seg.length > 2) {
        const a = seg[0]!;
        const b = seg[seg.length - 1]!;
        // clockwise paths: the outside is to the left; lower right edges are in shade
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        const dark = (dy / l) * 0.5 - (dx / l) * 0.5;
        const k = 1 + dark * (o.light ?? 0.55);
        this.pen(seg, width * Math.max(0.45, k), { color: o.color, alpha: o.alpha, from: 0.45, to: 0.35, wobble: 0.35 });
      }
      i += len;
      if (this.r() < gaps) i += Math.round(this.n(0.01, 0.05) * n) + 1;
    }
    return this;
  }

  /** parallel strokes inside a shape, only over what is painted */
  hatch(p: P[], angle: number, gap: number, width = 0.8, o: { alpha?: number; color?: string; jitter?: number } = {}): this {
    const c = this.c;
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const rad = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy);
    c.save();
    this.trace(p);
    c.clip();
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let d = -rad; d < rad; d += gap * this.n(0.75, 1.3)) {
      const j = o.jitter ?? 0.25;
      const a = -rad * this.n(1 - j, 1);
      const b = rad * this.n(1 - j, 1);
      const line: P[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = a + ((b - a) * k) / 8;
        line.push([cx + ca * t - sa * d, cy + sa * t + ca * d]);
      }
      this.pen(line, width, { alpha: o.alpha ?? 0.55, color: o.color, atop: true, wobble: 0.7 });
    }
    c.restore();
    return this;
  }

  /** short marks thrown over an area: grass, bark, scales */
  marks(p: P[], count: number, len: number, angle: number, width = 0.8, o: { alpha?: number; color?: string; spread?: number; curve?: number } = {}): this {
    const c = this.c;
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    c.save();
    this.trace(p);
    c.clip();
    for (let i = 0; i < count; i++) {
      const x = this.n(x0, x1);
      const y = this.n(y0, y1);
      const a = angle + this.n(-1, 1) * (o.spread ?? 0.3);
      const l = len * this.n(0.6, 1.3);
      const k = (o.curve ?? 0.15) * l * this.n(-1, 1);
      this.pen([[x, y], [x + (Math.cos(a) * l) / 2 - Math.sin(a) * k, y + (Math.sin(a) * l) / 2 + Math.cos(a) * k], [x + Math.cos(a) * l, y + Math.sin(a) * l]], width, { alpha: o.alpha ?? 0.6, color: o.color, atop: true });
    }
    c.restore();
    return this;
  }

  /** put another picture into this one */
  put(a: Art, x: number, y: number, k = 1, flip = false): this {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.scale(flip ? -k : k, k);
    c.drawImage(a.el, 0, 0, a.w, a.h);
    c.restore();
    return this;
  }

  rub(p: P[], soft = 2, alpha = 1): this {
    const c = this.c;
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = alpha;
    c.filter = `blur(${soft * S}px)`;
    this.trace(p);
    c.fill();
    c.restore();
    return this;
  }

  /** at its real size */
  done(): HTMLCanvasElement {
    const e = document.createElement('canvas');
    e.width = this.w;
    e.height = this.h;
    const c = e.getContext('2d', { willReadFrequently: true })!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.el, 0, 0, this.w, this.h);
    return e;
  }
}
