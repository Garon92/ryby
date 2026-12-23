/** Things that are there only when it snows. */
import { Art, blend, spline, type P } from './brush';

const SNOW = '#f7f9fd';
const COLD = '#b9c8e2';

function ball(a: Art, x: number, y: number, r: number): void {
  const p = a.blob(x, y, r, r * 0.94, 0.035, 12);
  a.body(p, SNOW, { to: '#e6edf8', blot: 30, rim: 0.05 });
  a.glaze(a.blob(x + r * 0.34, y + r * 0.34, r * 0.82, r * 0.74, 0.08), COLD, { soft: 7, alpha: 0.75 });
  a.light(a.blob(x - r * 0.35, y - r * 0.4, r * 0.4, r * 0.3, 0.1), '#ffffff', { soft: 5, alpha: 0.9 });
  a.contour(p, 3, { gaps: 0.1, color: '#4a5270', light: 0.7 });
}

export function snowman(seed: number, w = 190, h = 280): Art {
  const a = new Art(w, h, seed);
  const x = 92;
  // broom behind
  a.pen([[150, 60], [147, 160], [143, 262]], 6, { color: '#7a5a3a', from: 1, to: 1 });
  a.pen([[150, 60], [147, 160], [143, 262]], 1.6, { from: 0.6, to: 0.6 });
  for (let i = 0; i < 17; i++) {
    const k = (i / 16) * 2 - 1;
    a.pen(spline([[150, 64], [150 + k * 9, 40], [150 + k * 19 + a.n(-2, 2), 10 + Math.abs(k) * 7]], false, 5), 3.2, { color: i % 3 ? '#b58a4c' : '#7d5c33', from: 1, to: 0.5 });
  }
  a.pen([[139, 60], [150, 64], [161, 59]], 4, { color: '#a8443a' });
  ball(a, x, 222, 52);
  ball(a, x - 1, 148, 38);
  ball(a, x - 2, 90, 27);
  // arm
  a.pen(spline([[126, 142], [140, 134], [152, 140]], false, 6), 5, { color: '#5e4630', from: 1, to: 0.6 });
  a.pen(spline([[57, 144], [40, 134], [24, 118]], false, 6), 4.6, { color: '#5e4630', from: 1, to: 0.5 });
  a.pen([[34, 128], [24, 130]], 3, { color: '#5e4630' });
  a.pen([[32, 126], [30, 113]], 3, { color: '#5e4630' });
  // scarf
  const s = spline([[66, 112], [90, 121], [116, 111], [118, 122], [92, 133], [64, 123]], true, 5);
  a.body(s, '#c8483c', { to: '#a8332f', blot: 12, rim: 0.12 });
  a.contour(s, 2.6);
  const e = spline([[106, 120], [120, 124], [126, 160], [111, 164]], true, 5);
  a.body(e, '#c8483c', { to: '#a8332f', blot: 12, rim: 0.12 });
  for (const y of [134, 146]) a.pen([[108, y], [123, y - 1]], 3.4, { color: '#f2e6cc', atop: true, from: 1, to: 1 });
  a.contour(e, 2.6);
  // face
  for (const [ex, ey] of [[80, 84], [98, 84]] as const) a.body(a.blob(ex, ey, 3.6, 4, 0.1), '#2a2a33', { rim: 0 });
  const n = spline([[88, 90], [120, 97], [89, 100]], true, 4);
  a.body(n, '#ee8f3c', { to: '#d06a28', blot: 9 });
  a.contour(n, 2.3);
  for (let i = 0; i < 5; i++) a.body(a.blob(77 + i * 6, 104 + Math.sin((i / 4) * Math.PI) * 5, 2, 2, 0.15), '#2a2a33', { rim: 0 });
  for (const y of [140, 158, 206, 228]) a.body(a.blob(90, y, 4, 4, 0.15), '#2e2c38', { rim: 0 });
  // old pot instead of a hat
  const pot = spline([[64, 64], [68, 34], [112, 32], [117, 63], [92, 70]], true, 5);
  a.body(pot, '#5f7f9f', { to: '#3f5a7c', blot: 18, rim: 0.12 });
  a.glaze(spline([[92, 33], [113, 32], [118, 63], [94, 70]], true, 4), '#3c4a6c', { soft: 5, alpha: 0.7 });
  a.contour(pot, 3);
  a.pen(spline([[66, 40], [90, 45], [113, 39]], false, 5), 2.4);
  a.pen(spline([[116, 50], [132, 50], [131, 38], [117, 40]], false, 6), 3.4);
  a.light(spline([[66, 34], [90, 26], [113, 32], [92, 39]], true, 5), '#ffffff', { soft: 1, alpha: 1 });
  const cap = spline([[66, 36], [78, 24], [104, 24], [114, 33], [92, 41]], true, 6);
  a.body(cap, SNOW, { to: '#dfe8f6', blot: 16, rim: 0.05 });
  a.contour(cap, 2.4, { color: '#4a5270' });
  // snow at the foot
  const f = spline([[22, 276], [40, 260], [92, 266], [146, 258], [172, 277]], true, 6);
  a.body(f, SNOW, { to: '#dbe5f5', blot: 24, rim: 0.05 });
  a.contour(f, 2.2, { color: '#6a7390', gaps: 0.4 });
  return a;
}

/** a little spruce with candles, balls and a star */
export function xmas(seed: number, w = 260, h = 420): Art {
  const a = new Art(w, h, seed);
  const m = w / 2;
  a.body([[m - 11, h - 48], [m + 11, h - 48], [m + 13, h - 4], [m - 13, h - 4]], '#8a6a48', { to: '#5f4630', blot: 12 });
  a.contour([[m - 11, h - 48], [m + 11, h - 48], [m + 13, h - 4], [m - 13, h - 4]], 2.6);
  const tiers: [number, number, number][] = [[h - 116, h - 30, 112], [h - 196, h - 98, 92], [h - 268, h - 174, 72], [h - 330, h - 246, 52], [54, h - 306, 32]];
  for (const [top, low, half] of tiers) {
    const p: P[] = [[m, top]];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const k = 1 - (i / n) * 2;
      p.push([m + k * half + a.n(-3, 3), low - Math.abs(k) * 5 + (i % 2 ? -13 : 3)]);
    }
    const s = spline(p, true, 4);
    a.body(s, '#5f8a5c', { to: '#35594a', blot: 26, rim: 0.15, rough: 1.2 });
    a.glaze(spline([[m + 4, top + 6], [m + half * 0.95, low], [m + half * 0.2, low]], true, 4), '#3b4a6a', { soft: 9, alpha: 0.65 });
    a.hatch(s, 1.1, 8, 1.3, { alpha: 0.4 });
    a.contour(s, 2.7);
    // snow on the boughs
    for (let i = 0; i < 3; i++) {
      const k = [-0.72, 0.05, 0.66][i]! + a.n(-0.06, 0.06);
      const y = low - 14 - Math.abs(k) * 4;
      clumpSnow(a, m + k * half, y, half * 0.24, 7);
    }
  }
  const colors = ['#d8473c', '#e9b53c', '#4f8fc4', '#c85a9a', '#f0ead8'];
  let c = 0;
  for (const [top, low, half] of tiers)
    for (let i = 0; i < 4; i++) {
      const t = a.n(0.35, 0.9);
      const x = m + a.n(-0.8, 0.8) * half * t;
      const y = top + (low - top) * t;
      const r = a.n(6.4, 8.8);
      const b = a.blob(x, y, r, r, 0.04, 9);
      const col = colors[c++ % colors.length]!;
      a.body(b, blend(col, '#ffffff', 0.15), { to: col, blot: 8, rim: 0.15 });
      a.body(a.blob(x - r * 0.3, y - r * 0.35, r * 0.24, r * 0.2, 0.1), '#ffffff', { rim: 0 });
      a.contour(b, 1.9, { gaps: 0 });
    }
  // garland
  for (const [i, [, low, half]] of tiers.entries()) if (i < 4) a.pen(spline([[m - half * 0.78, low - 28], [m - half * 0.2, low - 12], [m + half * 0.72, low - 34]], false, 8), 3, { color: '#f2d680', from: 1, to: 1, alpha: 0.95 });
  // candles
  for (const [, low, half] of tiers)
    for (const k of [-0.86, 0.84]) {
      const x = m + k * half;
      const y = low - 12;
      a.body([[x - 2.6, y - 13], [x + 2.6, y - 13], [x + 2.6, y], [x - 2.6, y]], '#fbf3dc', { to: '#e6d5b0', blot: 6, rim: 0 });
      a.pen([[x + 2.6, y - 13], [x + 2.6, y]], 1.4);
      a.body(a.blob(x, y - 19, 3.4, 5.6, 0.06), '#ffd35a', { to: '#ff9a3c', blot: 5, rim: 0 });
    }
  const star: P[] = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 10 : 24;
    const an = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    return [m + Math.cos(an) * r, 34 + Math.sin(an) * r];
  });
  a.body(star, '#ffe28a', { to: '#f0b23c', blot: 10, rim: 0.12 });
  a.contour(star, 2.8, { gaps: 0 });
  return a;
}

function clumpSnow(a: Art, x: number, y: number, rx: number, ry: number): void {
  const p = spline([[x - rx, y + 3], [x - rx * 0.5, y - ry * 0.8], [x + rx * 0.35, y - ry], [x + rx, y + 2], [x + rx * 0.4, y + ry * 0.6], [x - rx * 0.4, y + ry * 0.7]], true, 5);
  a.body(p, SNOW, { to: '#dbe6f6', blot: 12, rim: 0.04 });
  a.contour(p, 1.8, { color: '#5a6582', gaps: 0.35 });
}

export function sled(seed: number, w = 220, h = 110): Art {
  const a = new Art(w, h, seed);
  for (const [dy, k] of [[-9, 0.45], [0, 0]] as const) {
    const run = spline([[14, 96 + dy], [120, 99 + dy], [186, 96 + dy], [208, 74 + dy], [203, 52 + dy]], false, 8);
    a.pen(run, 9, { color: blend('#a87a4a', '#5c5470', k), from: 0.9, to: 0.8 });
    a.pen(run.map(([x, y]) => [x, y + 4] as P), 2.4, { from: 0.9, to: 0.8 });
    for (const x of [44, 104, 160]) a.pen([[x, 92 + dy], [x + 3, 58 + dy]], 7, { color: blend('#a87a4a', '#5c5470', k), from: 1, to: 1 });
    for (const x of [44, 104, 160]) a.pen([[x + 3.5, 92 + dy], [x + 6.5, 58 + dy]], 1.8, { from: 1, to: 1 });
  }
  for (let i = 0; i < 4; i++) {
    const y = 40 + i * 7;
    const p: P[] = [[22 - i * 2, y], [188 - i * 2, y - 2], [189 - i * 2, y + 5], [22 - i * 2, y + 7]];
    a.body(p, '#d98a5a', { to: '#b8623c', blot: 16, rim: 0.1 });
    a.contour(p, 2.2, { gaps: 0.05 });
  }
  a.pen(spline([[203, 46], [216, 60], [206, 84], [217, 101]], false, 8), 2.6, { color: '#e8d9b8', from: 1, to: 1 });
  return a;
}

/** a sheet of ice lying on the water, seen from the side of a hill */
export function ice(seed: number, w = 300, h = 90): Art {
  const a = new Art(w, h, seed);
  const n = 9;
  const p: P[] = Array.from({ length: n }, (_, i) => {
    const an = (i / n) * Math.PI * 2;
    const k = a.n(0.78, 1);
    return [w / 2 + Math.cos(an) * (w / 2 - 8) * k, h * 0.44 + Math.sin(an) * (h * 0.38) * k];
  });
  const low = p.map(([x, y]) => [x, y + 9] as P);
  a.body(low, '#8fb6cf', { to: '#6f9abb', blot: 26, rim: 0.05 });
  a.contour(low, 2.6, { color: '#3f5f7c' });
  a.body(p, '#eef6fb', { to: '#d3e6f2', blot: 34, rim: 0.05 });
  a.contour(p, 2.3, { color: '#5f7f9c' });
  for (let i = 0; i < 5; i++) {
    const x = w * a.n(0.24, 0.76);
    const y = h * a.n(0.28, 0.6);
    a.pen(spline([[x, y], [x + a.n(12, 26), y + a.n(-6, 6)], [x + a.n(34, 56), y + a.n(-9, 9)]], false, 4), 1.5, { color: '#8fb0c8', atop: true });
  }
  return a;
}
