/** Birds, frogs and other neighbours. */
import { Art, blend, spline, type P } from './brush';

const shape = (p: P[], closed = true) => spline(p, closed, 6);
function paint(a: Art, p: P[], color: string, w = 2.6, to = blend(color, '#4a4060', 0.35)): void {
  a.body(p, blend(color, '#fff4da', 0.14), { to: color, blot: 22, rim: 0.14, grain: 0.14 });
  const xs = p.map((v) => v[0]);
  const ys = p.map((v) => v[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  a.glaze([[x0, y0 + (y1 - y0) * 0.72], [x1, y0 + (y1 - y0) * 0.55], [x1, y1 + 3], [x0, y1 + 3]], blend(to, '#ffffff', 0.35), { alpha: 0.6, soft: (y1 - y0) * 0.08 });
  c.restore();
  a.contour(p, w, { gaps: 0.03 });
}
function eye(a: Art, x: number, y: number, r = 3.6): void {
  a.body(a.blob(x, y, r, r, 0.03, 8), '#231d1a', { rim: 0 });
  a.light(a.blob(x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.4, 0.03, 6), '#ffffff', { alpha: 1, soft: 0.2 });
}

/** water line at 92 */
export function duck(seed: number, male: boolean): Art {
  const a = new Art(200, 116, seed);
  const body = shape([[14, 52], [30, 44], [58, 52], [100, 48], [140, 56], [152, 76], [140, 96], [96, 104], [44, 100], [22, 78]]);
  paint(a, body, male ? '#c9c2b4' : '#b3895c');
  if (male) {
    paint(a, shape([[12, 52], [32, 44], [44, 56], [38, 78], [24, 74]]), '#3d3a3c');
    a.pen(spline([[24, 48], [18, 38], [27, 34]], false, 5), 4, { from: 1, to: 0.4 });
    paint(a, shape([[122, 52], [146, 60], [153, 78], [142, 95], [118, 94], [112, 70]]), '#8a5038');
  }
  const wing = shape([[36, 58], [74, 52], [114, 60], [120, 76], [92, 86], [52, 82]]);
  paint(a, wing, male ? '#a89c8a' : '#9c7348');
  a.pen(spline([[48, 72], [74, 78], [102, 76]], false, 5), 9, { from: 0.8, to: 0.8, color: '#4a6db0' });
  a.pen(spline([[48, 66], [74, 72], [102, 70]], false, 5), 3, { from: 0.8, to: 0.8, color: '#f6f0e2' });
  a.marks(male ? wing : body, male ? 18 : 60, 9, 0.2, 2, { alpha: 0.5, curve: 0.3 });
  const neck = shape([[128, 66], [132, 40], [140, 24], [160, 18], [176, 28], [176, 42], [162, 52], [156, 72], [142, 80]]);
  paint(a, neck, male ? '#3f8060' : '#a67c50');
  if (male) a.pen(spline([[131, 62], [144, 68], [158, 64]], false, 5), 6, { from: 1, to: 1, color: '#fbf6ea' });
  const bill = shape([[173, 32], [190, 36], [198, 42], [184, 46], [171, 43]]);
  paint(a, bill, male ? '#e0b43f' : '#d08a45', 2.4);
  eye(a, 164, 32);
  return a;
}

export function duckling(seed: number): Art {
  const a = new Art(90, 64, seed);
  paint(a, shape([[8, 36], [22, 30], [48, 32], [62, 42], [54, 54], [26, 56], [12, 48]]), '#e5c052');
  paint(a, a.blob(26, 42, 13, 7, 0.08), '#a5803a', 2.2);
  paint(a, a.blob(60, 24, 14, 13, 0.04), '#ecca62');
  paint(a, shape([[71, 22], [84, 26], [71, 31]]), '#d9803f', 2);
  eye(a, 64, 21, 2.8);
  return a;
}

export function heron(seed: number): Art {
  const a = new Art(170, 330, seed);
  for (const [x, k] of [[78, 0], [90, -6]] as const) {
    a.pen(spline([[x, 176], [x + 3 + k, 236], [x + 2, 322]], false, 6), 6, { from: 1, to: 1, color: '#b59a5a' });
    a.pen(spline([[x + 3, 176], [x + 6 + k, 236], [x + 5, 322]], false, 6), 2, { from: 1, to: 1 });
    for (const d of [-13, 3, 17]) a.pen([[x + 2, 321], [x + 2 + d, 327]], 3.4, { color: '#a08648', from: 1, to: 0.4 });
  }
  a.pen(spline([[106, 128], [128, 104], [112, 78], [104, 56], [118, 38]], false, 9), 22, { from: 1, to: 0.8, color: '#dcdcd8', alpha: 1 });
  a.pen(spline([[96, 124], [116, 102], [101, 78], [93, 54], [108, 32]], false, 9), 2.6, { from: 0.6, to: 0.6 });
  a.pen(spline([[118, 134], [139, 104], [123, 78], [115, 58], [124, 46]], false, 9), 3, { from: 0.6, to: 0.6 });
  for (let i = 0; i < 6; i++) a.pen([[126 - i * 3, 104 - i * 9], [123 - i * 3, 97 - i * 9]], 3.4, { color: '#4a5260' });
  paint(a, shape([[20, 196], [34, 158], [66, 126], [102, 120], [124, 136], [116, 164], [84, 184], [46, 192]]), '#98a6b4');
  paint(a, shape([[14, 206], [38, 168], [76, 150], [98, 156], [72, 182], [40, 196]]), '#6d7c8f');
  a.marks(shape([[14, 206], [38, 168], [76, 150], [98, 156], [72, 182], [40, 196]]), 16, 26, 2.6, 2.2, { alpha: 0.5, spread: 0.15 });
  paint(a, shape([[98, 36], [112, 24], [130, 28], [136, 38], [122, 48], [104, 47]]), '#eceae2');
  a.pen(spline([[126, 30], [104, 28], [74, 40]], false, 6), 6, { color: '#3f4754', from: 0.8, to: 0.1 });
  paint(a, shape([[133, 32], [168, 42], [133, 44]]), '#d9a24a', 2.4);
  eye(a, 123, 35, 3);
  return a;
}

export function kingfisher(seed: number, flying: boolean): Art {
  const a = new Art(130, 100, seed);
  if (flying) {
    paint(a, shape([[42, 54], [26, 14], [52, 8], [72, 42], [68, 58]]), '#2f86b4');
    a.marks(shape([[42, 54], [26, 14], [52, 8], [72, 42], [68, 58]]), 12, 16, -1.9, 2, { alpha: 0.5, spread: 0.2 });
  }
  paint(a, shape([[8, 62], [26, 54], [48, 46], [80, 44], [88, 58], [72, 74], [44, 72], [24, 68]]), '#3f9fc4');
  a.body(shape([[42, 66], [64, 58], [86, 56], [82, 70], [62, 76]]), '#e08a3f', { rim: 0.08 });
  a.contour(shape([[42, 66], [64, 58], [86, 56], [82, 70], [62, 76]]), 1.6, { gaps: 0.3 });
  paint(a, shape([[74, 48], [80, 34], [96, 30], [108, 40], [104, 54], [88, 60]]), '#3f9fc4');
  a.body(a.blob(90, 52, 8, 4), '#e08a3f', { rim: 0 });
  a.body(a.blob(82, 53, 5, 4), '#fbf6ea', { rim: 0 });
  paint(a, shape([[105, 40], [128, 48], [104, 50]]), '#37322f', 2);
  eye(a, 97, 41, 3.4);
  return a;
}

/** body only; wings are separate, root at the left edge */
export function dragonfly(seed: number, color: string): Art {
  const a = new Art(140, 40, seed);
  for (let i = 0; i < 8; i++) paint(a, shape([[8 + i * 10, 17 - i * 0.4], [18 + i * 10, 16 - i * 0.4], [19 + i * 10, 25 - i * 0.2], [8 + i * 10, 25 - i * 0.2]]), i % 2 ? blend(color, '#2a3040', 0.35) : color, 1.8);
  paint(a, a.blob(100, 20, 14, 9.5, 0.05), color, 2.2);
  paint(a, a.blob(120, 20, 9, 9, 0.04), blend(color, '#a8472f', 0.5), 2.2);
  return a;
}

export function dragonwing(seed: number): Art {
  const a = new Art(110, 36, seed);
  const p = shape([[2, 20], [34, 8], [80, 6], [106, 16], [92, 28], [44, 29]]);
  a.body(p, '#e6f1f2', { to: '#c8dfe4', rim: 0.1, alpha: 0.62 });
  for (let i = 0; i < 4; i++) a.pen(spline([[4, 20], [46, 11 + i * 5], [98, 13 + i * 4]], false, 5), 1.3, { alpha: 0.6 });
  for (let i = 0; i < 11; i++) a.pen([[20 + i * 7, 10], [22 + i * 7, 27]], 0.9, { alpha: 0.45, atop: true });
  a.contour(p, 2, { gaps: 0.03 });
  a.body(a.blob(92, 11, 5, 2.4), '#5a4a44', { rim: 0 });
  return a;
}

export function frog(seed: number): Art {
  const a = new Art(120, 90, seed);
  paint(a, shape([[14, 62], [30, 40], [52, 46], [56, 70], [40, 82], [18, 80]]), '#86a94c');
  paint(a, shape([[26, 70], [38, 40], [66, 26], [92, 28], [104, 44], [96, 62], [76, 76], [44, 80]]), '#96b858');
  a.body(shape([[62, 66], [84, 56], [100, 48], [94, 64], [76, 76]]), '#eef0c0', { rim: 0 });
  paint(a, a.blob(80, 25, 12, 12, 0.04), '#96b858');
  const w = a.blob(82, 24, 7.6, 7.6, 0.03);
  a.body(w, '#f3d468', { rim: 0 });
  a.contour(w, 1.8, { gaps: 0 });
  a.body(a.blob(83.5, 24.5, 4.6, 3, 0.03), '#231d1a', { rim: 0 });
  a.pen(spline([[78, 50], [94, 51], [105, 43]], false, 5), 2.6);
  paint(a, shape([[70, 66], [82, 66], [84, 80], [96, 84], [90, 88], [68, 87]]), '#86a94c', 2.4);
  paint(a, shape([[16, 78], [40, 74], [54, 82], [48, 88], [14, 88]]), '#86a94c', 2.4);
  for (const [x, y, r] of [[48, 44, 4], [58, 36, 3.4], [42, 56, 3], [64, 50, 3]] as const) a.body(a.blob(x, y, r, r * 0.8), '#5f7f36', { rim: 0 });
  return a;
}

export function swallow(seed: number): Art {
  const a = new Art(120, 70, seed);
  paint(a, shape([[20, 44], [46, 36], [78, 34], [94, 40], [80, 50], [50, 52]]), '#35506e', 2.2);
  paint(a, shape([[50, 40], [40, 8], [60, 2], [74, 36]]), '#2c4058', 2.2);
  paint(a, shape([[62, 42], [76, 66], [92, 66], [80, 40]]), '#2c4058', 2.2);
  a.pen([[24, 43], [4, 34]], 5, { from: 1, to: 0.1, color: '#2c4058' }).pen([[24, 46], [3, 50]], 5, { from: 1, to: 0.1, color: '#2c4058' });
  a.body(a.blob(84, 45, 7, 4), '#c9603f', { rim: 0 });
  a.body(a.blob(62, 49, 14, 3), '#f6efdf', { rim: 0 });
  a.pen([[93, 40], [100, 42]], 3);
  return a;
}

export function bat(seed: number): Art {
  const a = new Art(130, 70, seed);
  for (const s of [-1, 1]) paint(a, [[65 + s * 5, 30], [65 + s * 26, 12], [65 + s * 60, 16], [65 + s * 50, 26], [65 + s * 46, 40], [65 + s * 34, 34], [65 + s * 26, 48], [65 + s * 16, 40], [65 + s * 4, 50]], '#4a4458', 2.2);
  paint(a, a.blob(65, 36, 9, 14, 0.05), '#5a5068', 2.2);
  a.pen([[59, 24], [57, 12]], 6, { from: 1, to: 0.1, color: '#5a5068' }).pen([[71, 24], [73, 12]], 6, { from: 1, to: 0.1, color: '#5a5068' });
  return a;
}

/** one wing, root at the left edge; the other one is its mirror */
export function butterfly(seed: number, color: string): Art {
  const a = new Art(56, 70, seed);
  paint(a, shape([[2, 32], [14, 8], [40, 4], [52, 18], [42, 32], [18, 38]]), color, 2.2);
  paint(a, shape([[2, 38], [20, 40], [38, 44], [36, 60], [20, 66], [8, 54]]), blend(color, '#b5552f', 0.3), 2.2);
  a.body(a.blob(40, 15, 4, 4), '#3a2f2a', { rim: 0 });
  a.body(a.blob(26, 53, 3.6, 3.6), '#3a2f2a', { rim: 0 });
  return a;
}

/** small fry swimming in shoals: only shapes */
export function fry(seed: number): Art {
  const a = new Art(70, 26, seed);
  const p = shape([[4, 13], [16, 6], [38, 5], [52, 11], [66, 4], [62, 13], [67, 22], [52, 15], [36, 20], [16, 19]]);
  a.body(p, '#c9d3cf', { to: '#7f949a', blot: 14, rim: 0.1 });
  a.contour(p, 1.6, { gaps: 0.1, alpha: 0.7 });
  eye(a, 13, 11, 2);
  return a;
}
