/** Stones, wood and small life of the bottom. */
import { Art, blend, spline, type P } from './brush';
import { blade } from './plants';
import { branch } from './trees';

export function stone(seed: number, w: number, h: number, color: string, o: { moss?: boolean; round?: number } = {}): Art {
  const a = new Art(w, h, seed);
  const cx = w / 2;
  const cy = h * 0.56;
  const rx = w * 0.46;
  const ry = h * 0.42;
  const n = 11;
  const p = spline(
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2 - Math.PI / 2;
      const k = 1 + a.n(-1, 1) * (o.round ?? 0.09);
      const flat = Math.sin(t) > 0.35 ? 0.86 : 1;
      return [cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k * flat] as P;
    }),
    true,
    5,
  );
  a.body(p, blend(color, '#f3ead4', 0.42), { to: color, blot: w * 0.22, rim: 0.2, grain: 0.26 });
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  a.glaze(a.blob(cx + rx * 0.35, cy + ry * 0.5, rx * 0.95, ry * 0.7, 0.2), '#747a94', { alpha: 0.75, soft: w * 0.045 });
  a.glaze(a.blob(cx + rx * 0.5, cy + ry * 0.8, rx * 0.8, ry * 0.42, 0.2), '#585c78', { alpha: 0.6, soft: w * 0.03 });
  a.light(a.blob(cx - rx * 0.34, cy - ry * 0.46, rx * 0.42, ry * 0.26, 0.25), '#fbf4e2', { alpha: 0.6, soft: w * 0.03 });
  a.hatch(a.blob(cx + rx * 0.5, cy + ry * 0.45, rx * 0.55, ry * 0.6), 0.7, Math.max(5, w * 0.028), 1.5, { alpha: 0.42 });
  if (o.moss) {
    const m = a.leafy(cx - rx * 0.1, cy - ry * 0.86, rx * 0.78, ry * 0.42, 8, 0.2);
    a.body(m, '#93a34f', { to: '#617a3d', blot: 16, rim: 0.12, grain: 0.3 });
    a.contour(m, 1.4, { gaps: 0.3, alpha: 0.6 });
    a.marks(m, 40, 6, -Math.PI / 2, 1.3, { alpha: 0.5, spread: 0.7 });
  }
  c.restore();
  a.contour(p, 3, { gaps: 0.07 });
  // cracks
  for (let i = 0; i < 2; i++) {
    const x = cx + a.n(-0.5, 0.4) * rx;
    const y = cy + a.n(-0.4, 0.1) * ry;
    a.pen(spline([[x, y], [x + a.n(6, 18), y + a.n(6, 16)], [x + a.n(4, 26), y + a.n(18, 36)]], false, 4), 1.7, { alpha: 0.6, atop: true });
  }
  return a;
}

export function pebbles(seed: number, w = 300, h = 80): Art {
  const a = new Art(w, h, seed);
  const spots = Array.from({ length: 15 }, () => [w * a.n(0.08, 0.92), h * a.n(0.45, 0.8), a.n(11, 24)] as const).sort((p, q) => p[1] - q[1]);
  for (const [x, y, r] of spots) {
    const s = stone(Math.floor(a.r() * 900), Math.round(r * 2.4), Math.round(r * 1.7), a.pick(['#a39a86', '#8f949c', '#b59f7c', '#9a8576', '#c2b49a']));
    a.put(s, x - r * 1.2, y - r * 0.85);
  }
  return a;
}

export function log(seed: number, w = 560, h = 190): Art {
  const a = new Art(w, h, seed);
  const y = h * 0.62;
  branch(a, [w * 0.3, y - 14], [w * 0.2, h * 0.1], 17, 6, { bend: 0.1, bark: '#6d5a48' });
  branch(a, [w * 0.62, y - 16], [w * 0.74, h * 0.16], 13, 3, { bend: -0.12, bark: '#6d5a48' });
  const m = branch(a, [w * 0.94, y + 8], [w * 0.08, y - 4], 58, 46, { bend: 0.015, bark: '#6f5b45', lit: '#b19a76' });
  const e = m[m.length - 1]!;
  const cut = a.blob(e[0] + 2, e[1], 13, 25, 0.06);
  a.body(cut, '#d8bd8b', { to: '#a98857', blot: 14 });
  for (const k of [0.75, 0.48, 0.22]) a.pen(a.blob(e[0] + 2, e[1], 13 * k, 25 * k, 0.05), 1.5, { alpha: 0.6 });
  a.contour(cut, 2.8, { gaps: 0.02 });
  for (const [x, s] of [[0.4, 38], [0.7, 46], [0.55, 26]] as const) {
    const q = a.leafy(w * x, y - 24, s, 9, 7, 0.2);
    a.body(q, '#8f9f4f', { to: '#5d7540', blot: 12, grain: 0.3 });
    a.contour(q, 1.6, { gaps: 0.3, alpha: 0.65 });
  }
  return a;
}

export function stump(seed: number, w = 400, h = 300): Art {
  const a = new Art(w, h, seed);
  const cx = w * 0.5;
  for (let i = 0; i < 9; i++) {
    const k = (i / 8) * 2 - 1;
    branch(a, [cx + k * 40, h * 0.62], [cx + k * w * 0.46 + a.n(-10, 10), h * a.n(0.9, 0.99)], 24 * (1 - Math.abs(k) * 0.3), 4, { bend: k * 0.25, bark: '#66543f' });
  }
  const body: P[] = [...spline([[cx - 62, h * 0.8], [cx - 50, h * 0.5], [cx - 47, h * 0.24]], false, 8), ...spline([[cx + 45, h * 0.22], [cx + 52, h * 0.5], [cx + 66, h * 0.8]], false, 8)];
  a.body(body, '#a58d69', { to: '#6e5843', blot: 26 });
  a.glaze([[cx + 8, h * 0.2], [cx + 70, h * 0.2], [cx + 72, h * 0.84], [cx, h * 0.84]], '#7d7488', { alpha: 0.85, soft: 9 });
  a.marks(body, 60, 30, Math.PI / 2, 1.7, { alpha: 0.55, spread: 0.15 });
  a.pen(body.slice(0, body.length / 2), 3.4, { from: 0.8, to: 0.7 }).pen(body.slice(body.length / 2), 4, { from: 0.7, to: 0.8 });
  const top = a.blob(cx - 1, h * 0.23, 47, 17, 0.07);
  a.body(top, '#dcc393', { to: '#b08e5c' });
  for (const k of [0.72, 0.45, 0.2]) a.pen(a.blob(cx - 1, h * 0.23, 47 * k, 17 * k, 0.06), 1.6, { alpha: 0.6 });
  a.contour(top, 2.8, { gaps: 0.02 });
  return a;
}

export function snag(seed: number, w = 420, h = 260): Art {
  const a = new Art(w, h, seed);
  const m = branch(a, [w * 0.05, h * 0.96], [w * 0.95, h * 0.24], 19, 4, { bend: -0.12, bark: '#6a5a4a' });
  for (let i = 0; i < 9; i++) {
    const p = m[Math.floor((0.18 + i * 0.085) * (m.length - 1))]!;
    const q: P = [p[0] + a.n(-10, 60), p[1] - a.n(40, 105) * (1 - i * 0.06)];
    const s = branch(a, p, q, 8, 2, { bark: '#6a5a4a', bend: a.n(-0.2, 0.2) });
    const t = s[Math.floor(s.length * 0.6)]!;
    branch(a, t, [t[0] + a.n(-34, 40), t[1] - a.n(10, 42)], 4, 1, { bark: '#6a5a4a' });
  }
  return a;
}

export function mussel(seed: number, w = 110, h = 74): Art {
  const a = new Art(w, h, seed);
  const p = spline([[w * 0.07, h * 0.62], [w * 0.2, h * 0.26], [w * 0.52, h * 0.12], [w * 0.86, h * 0.36], [w * 0.95, h * 0.64], [w * 0.7, h * 0.88], [w * 0.3, h * 0.88]], true, 7);
  a.body(p, '#7c6a4e', { to: '#4f4a43', blot: 18, rim: 0.2 });
  for (let i = 1; i < 6; i++) a.pen(p.slice(0, Math.floor(p.length * 0.62)).map(([x, y]) => [w * 0.24 + (x - w * 0.24) * (1 - i * 0.14), h * 0.62 + (y - h * 0.62) * (1 - i * 0.14)] as P), 1.8, { alpha: 0.55, color: i % 2 ? undefined : '#c9b487' });
  a.contour(p, 2.8, { gaps: 0.04 });
  return a;
}

export function crayfish(seed: number, w = 210, h = 120): Art {
  const a = new Art(w, h, seed);
  const y = h * 0.62;
  const red = '#a5573a';
  for (let i = 0; i < 4; i++) {
    const x = w * (0.42 + i * 0.075);
    a.pen(spline([[x, y + 6], [x - 5, y + 24], [x - 14, y + 41]], false, 5), 6, { color: '#8d4c35', from: 0.9, to: 0.3 });
    a.pen(spline([[x, y + 6], [x - 5, y + 24], [x - 14, y + 41]], false, 5), 1.8, { alpha: 0.7 });
  }
  for (const s of [-13, 7]) a.pen(spline([[w * 0.32, y - 6], [w * 0.17, y - 30 + s], [w * 0.02, y - 26 + s * 1.6]], false, 6), 1.8, { alpha: 0.85 });
  for (let i = 5; i >= 0; i--) {
    const x = w * (0.58 + i * 0.058);
    const p = a.blob(x, y + i * 1.5, 17 - i * 0.7, 20 - i * 2, 0.05);
    a.body(p, blend(red, '#e0a070', 0.25), { to: red, blot: 12, rim: 0.25 });
    a.contour(p, 2.3, { gaps: 0.05 });
  }
  for (const d of [-0.5, 0, 0.5]) {
    const p = blade(a, [w * 0.88, y + 8], [w * 0.985, y + 8 + d * 34], 15, 0, red, { base: 0.4 });
    void p;
  }
  const body = spline([[w * 0.25, y - 2], [w * 0.34, y - 20], [w * 0.52, y - 23], [w * 0.62, y - 13], [w * 0.62, y + 16], [w * 0.42, y + 19], [w * 0.29, y + 11]], true, 7);
  a.body(body, blend(red, '#e0a070', 0.3), { to: red, blot: 18, rim: 0.2 });
  a.glaze(a.blob(w * 0.48, y + 15, w * 0.18, 13), '#8a7484', { soft: 4 });
  a.contour(body, 2.8, { gaps: 0.03 });
  a.pen(spline([[w * 0.45, y - 22], [w * 0.41, y - 4], [w * 0.45, y + 17]], false, 5), 1.9, { alpha: 0.7 });
  // claws
  for (const [dx, dy, k] of [[0, -4, 1], [10, 12, 0.92]] as const) {
    const m: P = [w * 0.14 + dx, y - 8 + dy];
    a.pen(spline([[w * 0.32, y + 4], [w * 0.24 + dx * 0.4, y + 9 + dy * 0.4], m], false, 5), 10, { color: red, from: 0.8, to: 0.7 });
    const c = spline([[m[0] + 14, m[1] + 4], [m[0] + 2, m[1] - 15 * k], [m[0] - 24 * k, m[1] - 15 * k], [m[0] - 8, m[1] - 3], [m[0] - 24 * k, m[1] + 7], [m[0], m[1] + 13]], true, 6);
    a.body(c, blend(red, '#e0a070', 0.35), { to: red, blot: 12, rim: 0.2 });
    a.contour(c, 2.6, { gaps: 0.03 });
  }
  a.body(a.blob(w * 0.285, y - 15, 5, 5, 0.05), '#2a2320', { rim: 0 });
  a.light(a.blob(w * 0.28, y - 17, 1.8, 1.8, 0.05), '#ffffff', { alpha: 1, soft: 0.3 });
  return a;
}
