/** Tackle, treasures from the bottom, the pier, the boat and pictures for buttons. */
import { Art, blend, spline, type P } from './brush';
import { blade } from './plants';

const shape = (p: P[], closed = true) => spline(p, closed, 6);
const straight = (p: P[]): P[] => p.flatMap((v, i) => spline([v, p[(i + 1) % p.length]!], false, 6));

export function paint(a: Art, p: P[], color: string, w = 2.8, o: { to?: string; shade?: number } = {}): void {
  a.body(p, blend(color, '#fff4da', 0.16), { to: o.to ?? color, blot: 26, rim: 0.16, grain: 0.16 });
  const xs = p.map((v) => v[0]);
  const ys = p.map((v) => v[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  a.glaze([[x0 + (x1 - x0) * 0.66, y0 - 3], [x1 + 3, y0 - 3], [x1 + 3, y1 + 3], [x0, y1 + 3], [x0, y1 - (y1 - y0) * 0.16], [x0 + (x1 - x0) * 0.55, y1 - (y1 - y0) * 0.24]], '#a096b4', { alpha: o.shade ?? 0.55, soft: Math.min(x1 - x0, y1 - y0) * 0.08 });
  c.restore();
  a.contour(p, w, { gaps: 0.03, light: 0.35 });
}
const shine = (a: Art, x: number, y: number, rx: number, ry: number) => a.light(a.blob(x, y, rx, ry, 0.05), '#ffffff', { alpha: 0.75, soft: Math.min(rx, ry) * 0.5 });
const line = (a: Art, p: P[], w: number, color?: string, alpha?: number) => a.pen(p.length > 2 ? spline(p, false, 6) : p, w, { from: 1, to: 1, color, alpha, wobble: 0.3 });

/** a hook with its barb; the eye is at x, y */
export function hook(a: Art, x: number, y: number, k = 1): void {
  const p: P[] = [[x, y], [x, y + 34 * k], [x - 4 * k, y + 50 * k], [x - 17 * k, y + 56 * k], [x - 28 * k, y + 46 * k], [x - 28 * k, y + 32 * k]];
  a.pen(spline(p, false, 7), 7 * k, { from: 1, to: 0.6, color: '#2f2823' });
  a.pen(spline(p, false, 7), 3.6 * k, { from: 1, to: 0.6, color: '#c3ccd2' });
  a.pen([[x - 28 * k, y + 32 * k], [x - 21 * k, y + 41 * k]], 4 * k, { from: 0.4, to: 1 });
  a.contour(a.blob(x, y - 4 * k, 5 * k, 5.5 * k, 0.03), 3.2 * k, { gaps: 0 });
}

export function bait(seed: number, kind: string): Art {
  const a = new Art(130, 130, seed);
  if (kind === 'zizala') {
    hook(a, 78, 22, 1.25);
    const m = spline([[92, 26], [70, 34], [64, 52], [84, 62], [82, 80], [58, 84], [44, 100], [22, 96]], false, 9);
    a.pen(m, 17, { from: 0.8, to: 0.5, color: '#2f2823' });
    a.pen(m, 12.5, { from: 0.8, to: 0.45, color: '#c9756a' });
    a.pen(m.map(([x, y]) => [x - 2, y - 2.4] as P), 4, { from: 0.6, to: 0.3, color: '#efb0a0' });
    for (let i = 3; i < m.length - 2; i += 3) {
      const p = m[i]!;
      const q = m[i + 1]!;
      const an = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
      a.pen([[p[0] - Math.cos(an) * 5, p[1] - Math.sin(an) * 5], [p[0] + Math.cos(an) * 5, p[1] + Math.sin(an) * 5]], 1.5, { alpha: 0.45 });
    }
  } else if (kind === 'kukurice') {
    hook(a, 78, 18, 1.25);
    for (const [x, y, r] of [[80, 52, -0.2], [66, 78, 0.5], [44, 84, 1.2]] as const) {
      const p = shape([[-13, -15], [0, -20], [13, -15], [16, 6], [6, 18], [-7, 18], [-16, 6]].map(([u, v]) => [x + u! * Math.cos(r) - v! * Math.sin(r), y + u! * Math.sin(r) + v! * Math.cos(r)] as P));
      paint(a, p, '#efbf3a');
      shine(a, x - 5, y - 7, 4, 6);
    }
  } else if (kind === 'rohlik') {
    hook(a, 86, 14, 1.2);
    const p = shape([[20, 74], [30, 52], [56, 38], [88, 42], [110, 60], [114, 84], [96, 86], [84, 74], [62, 70], [44, 84], [28, 90]]);
    paint(a, p, '#d99a52', 3, { to: '#b8712f' });
    for (const x of [44, 64, 84]) line(a, [[x - 6, 48], [x + 2, 60], [x + 2, 74]], 2.2, undefined, 0.6);
    for (let i = 0; i < 9; i++) a.pen([[a.n(34, 100), a.n(48, 66)], [a.n(34, 100), a.n(48, 66)]].slice(0, 1).concat([[a.n(34, 100), a.n(50, 66)]]).slice(0, 1).flatMap((q) => [q, [q[0]! + 5, q[1]! + 1]] as P[]), 3, { color: '#fdf6e4' });
  } else if (kind === 'trpytka') {
    line(a, [[70, 8], [70, 112]], 3.2);
    const p = shape([[70, 22], [90, 38], [94, 66], [78, 88], [62, 84], [52, 60], [56, 34]]);
    paint(a, p, '#e6c25a', 3, { to: '#c08d2e' });
    shine(a, 66, 48, 6, 15);
    line(a, [[62, 78], [78, 70], [90, 72]], 2, undefined, 0.4);
    for (const [y, c] of [[92, '#c9503f'], [102, '#e9e2d0']] as const) paint(a, a.blob(70, y, 7, 6, 0.03), c, 2.2);
    for (const [dx, k] of [[-17, 1], [17, -1], [0, 0.4]] as const) a.pen(spline([[70, 108], [70 + dx * 0.5, 120], [70 + dx, 118], [70 + dx + k * 2, 110]], false, 5), 4.4, { from: 1, to: 0.5 });
    a.contour(a.blob(70, 10, 5, 5, 0.03), 3, { gaps: 0 });
  } else {
    hook(a, 96, 34, 1.15);
    for (let i = 0; i < 24; i++) {
      const t = i / 24;
      a.pen([[92, 46 + t * 16], [92 + a.n(-34, -6), 30 + t * 46 + a.n(-14, 14)]], 2.4, { color: a.pick(['#8a5a35', '#b98a52', '#5f4630']), from: 0.8, to: 0.1 });
    }
    const w1 = shape([[90, 44], [62, 14], [40, 12], [48, 32], [84, 52]]);
    paint(a, w1, '#dfe6e6', 2.4);
    paint(a, shape([[86, 50], [52, 34], [30, 44], [44, 56], [82, 60]]), '#c5d2d4', 2.4);
    a.pen(spline([[96, 42], [96, 66], [90, 84]], false, 6), 12, { from: 0.9, to: 0.7, color: '#7d9a45' });
    for (let y = 48; y < 82; y += 7) line(a, [[89, y], [101, y + 2]], 2.6, '#e8c457');
    paint(a, a.blob(97, 36, 8, 7, 0.04), '#5a4030', 2.4);
    for (const d of [-14, -20, -8]) a.pen([[90, 84], [84 + d * 0.4, 100], [76 + d, 112]], 2.2, { from: 0.8, to: 0.1, color: '#5a4030' });
  }
  return a;
}

/** water line at y = 74 */
export function float(seed: number, kind: string): Art {
  const a = new Art(76, 140, seed);
  const stick = (y0: number, y1: number, c: string, w = 6) => {
    line(a, [[38, y0], [38, y1]], w + 3);
    line(a, [[38, y0], [38, y1]], w, c);
  };
  if (kind === 'brk') {
    const p = shape([[38, 6], [43, 24], [44, 70], [41, 118], [38, 134], [35, 118], [32, 70], [33, 24]]);
    paint(a, p, '#f4ecd8', 2.6);
    paint(a, shape([[38, 6], [43, 24], [44, 48], [32, 48], [33, 24]]), '#d8503c', 2.6);
    line(a, [[32, 54], [44, 54]], 3, '#2f2823');
    line(a, [[33, 96], [43, 96]], 3, '#2f2823');
  } else if (kind === 'klasik') {
    stick(4, 134, '#c9a35f');
    paint(a, a.blob(38, 72, 25, 25, 0.015, 12), '#f6efdf');
    const top = Array.from({ length: 21 }, (_, i) => [38 + Math.cos(Math.PI + (i / 20) * Math.PI) * 25, 71 + Math.sin(Math.PI + (i / 20) * Math.PI) * 25] as P);
    paint(a, [...top, [50, 75], [38, 76], [26, 75]], '#d8503c');
    shine(a, 29, 58, 5, 7);
  } else if (kind === 'korek') {
    a.pen([[38, 4], [38, 134]], 7, { from: 0.6, to: 1, color: '#2f2823' });
    a.pen([[38, 5], [38, 133]], 4.6, { from: 0.6, to: 1, color: '#f4ecd8' });
    line(a, [[38, 6], [38, 24]], 6, '#d8503c');
    paint(a, shape([[24, 46], [38, 42], [52, 46], [54, 92], [38, 98], [22, 92]]), '#d3a56a', 2.8, { to: '#a87a42' });
    for (let i = 0; i < 16; i++) a.body(a.blob(a.n(27, 49), a.n(50, 90), 2, 1.4, 0.2, 6), '#8a6234', { rim: 0 });
  } else if (kind === 'beruska') {
    stick(20, 134, '#c9a35f', 4);
    paint(a, a.blob(38, 72, 24, 26, 0.015, 12), '#d8473a');
    line(a, [[38, 48], [38, 98]], 2.8);
    for (const [x, y] of [[26, 62], [50, 62], [24, 80], [52, 80], [32, 91], [45, 91]] as const) a.body(a.blob(x, y, 4.4, 4.6, 0.04), '#2a2320', { rim: 0 });
    paint(a, a.blob(38, 44, 13, 10, 0.03), '#3a302c', 2.4);
    for (const s of [-1, 1]) {
      a.pen(spline([[38 + s * 5, 36], [38 + s * 11, 28], [38 + s * 15, 28]], false, 4), 2.6);
      a.body(a.blob(38 + s * 5, 43, 2.4, 2.6), '#fffdf4', { rim: 0 });
    }
  } else if (kind === 'kacenka') {
    stick(84, 134, '#c9a35f', 4);
    paint(a, shape([[8, 62], [22, 68], [38, 62], [60, 64], [68, 76], [58, 92], [26, 92], [12, 82]]), '#f2c83c');
    paint(a, a.blob(47, 46, 16, 16, 0.02), '#f2c83c');
    paint(a, shape([[60, 42], [74, 47], [60, 53]]), '#e07f36', 2.4);
    paint(a, shape([[20, 74], [36, 72], [46, 78], [34, 86], [22, 82]]), '#e2ae2c', 2.2);
    a.body(a.blob(51, 42, 2.8, 3.4), '#2a2320', { rim: 0 });
  } else if (kind === 'lodicka') {
    stick(88, 134, '#c9a35f', 4);
    paint(a, straight([[38, 22], [54, 66], [22, 66]]), '#fbf6ea');
    line(a, [[38, 22], [38, 66]], 2, undefined, 0.5);
    paint(a, straight([[4, 62], [38, 74], [72, 62], [56, 92], [20, 92]]), '#f3ead6');
    paint(a, straight([[38, 22], [38, 8], [52, 12], [38, 18]]), '#c9503f', 2.2);
  } else if (kind === 'muchomurka') {
    stick(94, 134, '#c9a35f', 4);
    paint(a, shape([[30, 60], [46, 60], [49, 94], [38, 99], [27, 94]]), '#f7efdd');
    paint(a, shape([[8, 66], [14, 42], [38, 28], [62, 42], [68, 66], [38, 73]]), '#d8473a');
    for (const [x, y, r] of [[24, 50, 5], [42, 42, 5.5], [54, 57, 4.6], [34, 63, 4]] as const) a.body(a.blob(x, y, r, r * 0.85), '#fdf8ea', { rim: 0 });
  } else {
    stick(96, 134, '#7d6a4a', 4);
    a.contour(shape([[28, 26], [38, 12], [48, 26]]), 3, { gaps: 0 });
    paint(a, straight([[26, 28], [50, 28], [54, 40], [22, 40]]), '#5a6a72', 2.6);
    a.body(straight([[25, 40], [51, 40], [53, 84], [23, 84]]), '#ffe9a0', { to: '#ffc95a', rim: 0.05 });
    const fl = shape([[38, 48], [45, 64], [38, 78], [31, 64]]);
    a.body(fl, '#ff9a3c', { rim: 0 });
    a.body(shape([[38, 58], [42, 67], [38, 76], [34, 67]]), '#fff3c0', { rim: 0 });
    a.contour(straight([[25, 40], [51, 40], [53, 84], [23, 84]]), 2.8, { gaps: 0 });
    paint(a, straight([[21, 84], [55, 84], [52, 98], [24, 98]]), '#5a6a72', 2.6);
  }
  return a;
}

/** what lies at the bottom since the old days */
export function junk(seed: number, kind: string): Art {
  const a = new Art(180, 180, seed);
  const moss = (x: number, y: number, r: number) => {
    const p = a.leafy(x, y, r, r * 0.4, 7, 0.25);
    a.body(p, '#8c9c52', { to: '#5a7244', blot: 12, grain: 0.3 });
    a.contour(p, 1.6, { gaps: 0.3, alpha: 0.6 });
  };
  if (kind === 'bota') {
    paint(a, shape([[56, 22], [106, 18], [112, 58], [112, 96], [140, 108], [164, 122], [166, 146], [58, 150], [52, 120], [58, 70]]), '#8a5f3e', 3.4);
    line(a, [[54, 138], [110, 142], [166, 136]], 3);
    paint(a, shape([[54, 146], [168, 141], [166, 158], [54, 162]]), '#4d3c30', 3);
    for (const y of [42, 60, 78, 94]) line(a, [[88, y + 5], [100, y - 1], [113, y + 4]], 3.4, '#e9dcc0');
    paint(a, a.blob(82, 118, 12, 9, 0.12), '#33272a', 2.6);
    line(a, [[56, 30], [80, 37], [107, 27]], 2.6);
    moss(150, 122, 18);
  } else if (kind === 'konvice') {
    paint(a, shape([[56, 66], [90, 58], [126, 66], [140, 104], [130, 146], [90, 154], [50, 146], [42, 104]]), '#5f86a4', 3.4);
    a.pen(spline([[134, 90], [152, 82], [164, 60]], false, 6), 17, { from: 1, to: 0.7, color: '#2f2823' });
    a.pen(spline([[134, 90], [151, 82], [162, 62]], false, 6), 11, { from: 1, to: 0.7, color: '#6d94b0' });
    a.pen(spline([[52, 78], [20, 72], [16, 108], [46, 128]], false, 7), 12, { from: 1, to: 1, color: '#2f2823' });
    a.pen(spline([[52, 78], [21, 73], [17, 108], [46, 127]], false, 7), 6.5, { from: 1, to: 1, color: '#6d94b0' });
    paint(a, shape([[58, 64], [90, 46], [124, 64], [90, 72]]), '#6d94b0', 3);
    paint(a, a.blob(90, 41, 9, 8, 0.03), '#2f3f4c', 2.6);
    for (const [x, y] of [[70, 100], [92, 112], [112, 98], [88, 88]] as const) paint(a, a.blob(x, y, 7, 7, 0.2), '#f3ead6', 1.6, { shade: 0 });
    for (const [x, y, r] of [[60, 134, 10], [122, 128, 8]] as const) a.body(a.blob(x, y, r, r * 0.7, 0.3), '#a8623a', { to: '#7d4426' });
    moss(58, 150, 24);
  } else if (kind === 'budik') {
    for (const s of [-1, 1]) {
      line(a, [[90 + s * 34, 140], [90 + s * 46, 162]], 9);
      paint(a, a.blob(90 + s * 32, 34, 23, 17, 0.03).map(([x, y]) => [x + (y - 34) * 0.3 * s, y] as P), '#c9a24a', 3);
    }
    line(a, [[90, 40], [90, 14]], 7);
    paint(a, a.blob(90, 96, 58, 58, 0.01, 14), '#c0563f', 3.4);
    const f = a.blob(90, 96, 45, 45, 0.01, 14);
    a.body(f, '#f7efdb', { to: '#e4d4b0', blot: 30, rim: 0.12 });
    a.contour(f, 2.8, { gaps: 0 });
    for (let i = 0; i < 12; i++) line(a, [[90 + Math.sin(i * 0.5236) * 38, 96 - Math.cos(i * 0.5236) * 38], [90 + Math.sin(i * 0.5236) * 32, 96 - Math.cos(i * 0.5236) * 32]], i % 3 ? 2.6 : 4.4);
    line(a, [[90, 96], [90, 68]], 4.6);
    line(a, [[90, 96], [110, 104]], 4.6);
    line(a, [[74, 72], [88, 92], [82, 112], [96, 128]], 2, undefined, 0.5);
    moss(50, 142, 22);
  } else if (kind === 'lahev') {
    const p = shape([[76, 14], [104, 14], [104, 48], [128, 72], [132, 150], [90, 160], [48, 150], [52, 72], [76, 48]]);
    a.body(p, '#a9d0b8', { to: '#7fb09a', alpha: 0.8, rim: 0.3 });
    const s = shape([[70, 84], [106, 74], [114, 126], [78, 136]]);
    paint(a, s, '#f3e2b8', 2.8);
    for (let i = 0; i < 4; i++) line(a, [[78 + i, 92 + i * 9], [104 + i, 86 + i * 9]], 2, undefined, 0.6);
    line(a, [[68, 110], [92, 106], [118, 98]], 4, '#c9503f');
    a.contour(p, 3.6, { gaps: 0.02 });
    shine(a, 62, 100, 4, 26);
    paint(a, shape([[78, 6], [102, 6], [100, 24], [80, 24]]), '#c89a5f', 2.8);
    moss(110, 156, 22);
  } else if (kind === 'klic') {
    for (const [w, c] of [[25, '#2f2823'], [18, '#c49a3f']] as const) a.pen(a.blob(48, 90, 28, 28, 0.02, 12).concat([a.blob(48, 90, 28, 28, 0.02, 12)[0]!]).slice(0, -1), w, { from: 1, to: 1, color: c, wobble: 0 });
    for (const [w, c] of [[20, '#2f2823'], [13, '#c49a3f']] as const) {
      line(a, [[78, 90], [162, 90]], w, c);
      line(a, [[134, 92], [134, 122]], w, c);
      line(a, [[156, 92], [156, 116]], w, c);
    }
    line(a, [[80, 86], [158, 86]], 3, '#f3dc96', 0.8);
    line(a, [[90, 82], [90, 99]], 3);
    line(a, [[99, 82], [99, 99]], 3);
    for (const [x, y] of [[30, 108], [120, 95]] as const) a.body(a.blob(x, y, 7, 5, 0.3), '#a8623a');
  } else if (kind === 'kolo') {
    for (const r of [66, 58]) {
      const c = Array.from({ length: 60 }, (_, i) => [90 + Math.cos(i * 0.1047) * r, 90 + Math.sin(i * 0.1047) * r * (1 + Math.sin(i * 0.31) * 0.02)] as P);
      a.pen([...c, c[0]!], r === 66 ? 12 : 5, { from: 1, to: 1, color: r === 66 ? '#3d3836' : '#a8a49a', wobble: 0.4 });
      a.contour(c, 2, { gaps: 0.02 });
    }
    for (let i = 0; i < 14; i++) if (i !== 4 && i !== 9) line(a, [[90, 90], [90 + Math.cos(i * 0.449) * 58, 90 + Math.sin(i * 0.449) * 58]], 2);
    line(a, [[90, 90], [118, 120], [104, 134]], 2.2);
    paint(a, a.blob(90, 90, 11, 11, 0.03), '#a8a49a', 2.8);
    moss(56, 142, 26);
    moss(134, 46, 16);
  } else if (kind === 'housle') {
    line(a, [[132, 48], [160, 20]], 15);
    line(a, [[132, 48], [159, 21]], 9, '#5a3a28');
    paint(a, shape([[124, 40], [140, 56], [128, 76], [120, 92], [108, 124], [78, 152], [44, 148], [30, 130], [32, 100], [58, 72], [88, 62], [106, 54]]), '#b8703a', 3.4, { to: '#8a4a24' });
    a.glaze(a.blob(98, 86, 13, 11), '#7a4a3a', { soft: 4, alpha: 0.6 });
    line(a, [[72, 124], [152, 28]], 2, undefined, 0.8);
    line(a, [[66, 118], [146, 24]], 2, undefined, 0.8);
    line(a, [[56, 104], [86, 134]], 5, '#e9d9b0');
    for (const [x, y] of [[56, 122], [88, 100]] as const) line(a, [[x, y], [x + 4, y + 8], [x - 3, y + 12], [x + 2, y + 20]], 3);
    paint(a, a.blob(163, 17, 9, 9, 0.05), '#5a3a28', 2.6);
    moss(42, 150, 20);
  } else {
    paint(a, straight([[24, 82], [156, 82], [150, 152], [30, 152]]), '#8f6438', 3.4);
    paint(a, shape([[22, 84], [28, 52], [56, 38], [124, 38], [152, 52], [158, 84], [90, 88]]), '#a5763f', 3.4);
    for (const x of [48, 132]) line(a, [[x, 40], [x - (x > 90 ? -4 : 4), 84], [x, 152]], 11, '#c9a24a');
    for (const x of [42, 54, 126, 138]) line(a, [[x, 42], [x, 150]], 2, undefined, 0.7);
    line(a, [[22, 86], [90, 90], [158, 86]], 3.4);
    paint(a, shape([[76, 78], [104, 78], [104, 104], [90, 112], [76, 104]]), '#d9b252', 3);
    a.body(a.blob(90, 90, 4.5, 5), '#2a2320', { rim: 0 });
    line(a, [[90, 92], [90, 102]], 4);
    moss(132, 40, 20);
    moss(46, 152, 24);
  }
  return a;
}

/** top of the boards at y = 30; the shore is on the left */
export function deck(seed: number, w = 760, h = 76): Art {
  const a = new Art(w, h, seed);
  const y = 30;
  const top = straight([[0, y - 16], [w - 16, y - 16], [w - 4, y], [0, y]]);
  a.body(top, '#d9c09a', { to: '#b8996c', blot: 50, rim: 0.05 });
  const face = straight([[0, y], [w - 4, y], [w - 5, y + 26], [0, y + 26]]);
  a.body(face, '#a98a62', { to: '#84684a', blot: 40, rim: 0.08 });
  for (let x = 12; x < w - 20; x += a.n(30, 40)) {
    line(a, [[x, y - 16], [x + 3, y]], 2.4, undefined, 0.75);
    line(a, [[x + 3, y], [x + 3, y + 25]], 2.8, undefined, 0.75);
    a.body(a.blob(x + 16, y + 13, 1.8, 1.8), '#2f2823', { rim: 0 });
  }
  a.marks(face, 60, 26, Math.PI / 2, 1.6, { alpha: 0.35, spread: 0.08 });
  line(a, [[0, y - 16], [w / 2, y - 17], [w - 16, y - 16]], 3);
  line(a, [[0, y], [w / 2, y], [w - 4, y]], 3);
  line(a, [[0, y + 26], [w / 2, y + 27], [w - 5, y + 26]], 4);
  line(a, [[w - 16, y - 16], [w - 4, y]], 3.4);
  line(a, [[w - 4, y], [w - 5, y + 26]], 3.4);
  return a;
}

export function post(seed: number, w = 66, h = 900): Art {
  const a = new Art(w, h, seed);
  for (const [dx, k] of [[23, 0.4], [0, 0]] as const) {
    const p = straight([[6 + dx, 0], [34 + dx, 0], [32 + dx, h - 2], [9 + dx, h - 2]]);
    a.body(p, blend('#a58763', '#5a5068', k), { to: blend('#73593e', '#4a4458', k), blot: 30, rim: 0.12 });
    a.glaze([[21 + dx, 0], [38 + dx, 0], [38 + dx, h], [21 + dx, h]], '#8f88a6', { alpha: 0.7, soft: 4 });
    a.marks(p, 46, 40, Math.PI / 2, 2, { alpha: 0.5, spread: 0.05 });
    a.pen([[6 + dx, 0], [8 + dx, h / 2], [9 + dx, h - 2]], 3, { from: 1, to: 0.8 });
    a.pen([[34 + dx, 0], [33 + dx, h / 2], [32 + dx, h - 2]], 3.8, { from: 1, to: 0.8 });
  }
  for (const [y, r] of [[96, 26], [150, 15], [820, 24]] as const) {
    const m = a.leafy(20, y, 15, r, 7, 0.2);
    a.body(m, '#7f9350', { to: '#55703f', blot: 14, grain: 0.3 });
    a.contour(m, 1.5, { gaps: 0.35, alpha: 0.5 });
  }
  return a;
}

export function boat(seed: number, w = 560, h = 200): Art {
  const a = new Art(w, h, seed);
  const rim = spline([[14, 54], [120, 78], [280, 88], [440, 78], [548, 44]], false, 8);
  const inner = [...rim, ...spline([[548, 44], [440, 66], [280, 74], [120, 66], [14, 54]], false, 8)];
  a.body(inner, '#7d5f43', { to: '#5a432f' });
  const hull = [...rim, ...spline([[548, 44], [516, 120], [450, 162], [280, 174], [96, 160], [38, 116], [14, 54]], false, 8)];
  paint(a, hull, '#5f8a94', 4);
  const c = a.c;
  c.save();
  a.trace(hull);
  c.clip();
  for (const k of [26, 54]) {
    line(a, rim.map(([x, y]) => [x, y + k] as P).filter((_, i) => i % 5 === 0), 2.6, undefined, 0.6);
  }
  a.body(spline([[0, 146], [150, 160], [280, 166], [460, 156], [560, 124], [560, 200], [0, 200]], true, 6), '#b8573f', { to: '#93442f' });
  a.glaze([[300, 120], [560, 90], [560, 200], [60, 200], [90, 150]], '#9a93b0', { alpha: 0.6, soft: 14 });
  c.restore();
  a.contour(hull, 4, { gaps: 0.02 });
  a.pen(rim, 12, { from: 1, to: 1, color: '#e5d2a8' });
  a.pen(rim.map(([x, y]) => [x, y - 6] as P), 2.8, { from: 1, to: 1 });
  a.pen(rim.map(([x, y]) => [x, y + 6] as P), 2.8, { from: 1, to: 1 });
  for (const x of [170, 380]) {
    const s = straight([[x, 70], [x + 66, 72], [x + 66, 82], [x, 80]]);
    a.body(s, '#d9c09a', { to: '#b8996c' });
    a.contour(s, 2.4, { gaps: 0 });
  }
  a.body(a.blob(516, 66, 6, 6, 0.03), '#4a4a52');
  a.contour(a.blob(516, 66, 6, 6, 0.03), 2.4);
  return a;
}

export function bucket(seed: number): Art {
  const a = new Art(110, 130, seed);
  a.pen(spline([[16, 46], [30, 12], [58, 4], [86, 14], [96, 46]], false, 7), 4, { from: 1, to: 1 });
  paint(a, shape([[14, 44], [98, 44], [90, 100], [86, 122], [56, 127], [26, 122], [22, 100]]), '#8fa6ac', 3.2);
  a.body(a.blob(56, 45, 41, 10, 0.01, 12), '#4f6f78', { to: '#6d939c' });
  a.contour(a.blob(56, 45, 41, 10, 0.01, 12), 3, { gaps: 0 });
  line(a, [[17, 66], [56, 75], [94, 65]], 2.4, undefined, 0.7);
  line(a, [[22, 100], [56, 108], [90, 99]], 2.4, undefined, 0.7);
  shine(a, 34, 86, 4, 14);
  return a;
}

export function lantern(seed: number, lit: boolean): Art {
  const a = new Art(84, 150, seed);
  a.contour(shape([[24, 34], [26, 14], [42, 5], [58, 14], [60, 34]]), 3.6, { gaps: 0 });
  paint(a, shape([[24, 36], [34, 24], [50, 24], [60, 36]]), '#4d6a5a', 3);
  paint(a, straight([[18, 36], [66, 36], [70, 48], [14, 48]]), '#5f8069', 3);
  const g = shape([[20, 50], [64, 50], [70, 82], [62, 112], [22, 112], [14, 82]]);
  a.body(g, lit ? '#ffe9a0' : '#cfe0dc', { to: lit ? '#ffc453' : '#a9c4c0', rim: 0.08, alpha: lit ? 1 : 0.85 });
  if (lit) {
    a.body(shape([[42, 62], [52, 84], [42, 104], [32, 84]]), '#ff9a3c', { rim: 0 });
    a.body(shape([[42, 78], [47, 90], [42, 102], [37, 90]]), '#fff6cf', { rim: 0 });
  } else line(a, [[42, 92], [42, 108]], 4);
  a.contour(g, 3, { gaps: 0 });
  for (const x of [26, 58]) a.pen(spline([[x, 48], [x + (x > 42 ? 8 : -8), 82], [x, 114]], false, 6), 2.8, { from: 1, to: 1 });
  paint(a, straight([[14, 112], [70, 112], [66, 142], [18, 142]]), '#5f8069', 3);
  return a;
}

export function stool(seed: number): Art {
  const a = new Art(130, 110, seed);
  for (const [x0, x1, c] of [[26, 104, '#7d6148'], [104, 26, '#a5835c']] as const) {
    line(a, [[x0, 22], [x1, 106]], 12);
    line(a, [[x0, 22], [x1, 106]], 7, c);
  }
  paint(a, shape([[10, 14], [64, 22], [120, 14], [121, 30], [64, 40], [10, 30]]), '#c9674f', 3);
  return a;
}

export function box(seed: number): Art {
  const a = new Art(150, 110, seed);
  a.contour(shape([[52, 30], [54, 12], [96, 12], [98, 30]]), 5, { gaps: 0 });
  paint(a, straight([[10, 32], [140, 32], [144, 54], [6, 54]]), '#6d9a62', 3);
  paint(a, straight([[8, 54], [142, 54], [138, 104], [12, 104]]), '#5a8455', 3);
  for (const x of [36, 104]) paint(a, straight([[x, 46], [x + 12, 46], [x + 12, 66], [x, 66]]), '#d9b252', 2.4);
  return a;
}

/** a scale of a fish: this is what is paid with */
export function scale(seed: number): Art {
  const a = new Art(110, 116, seed);
  const p = shape([[55, 6], [88, 18], [104, 50], [92, 88], [55, 110], [18, 88], [6, 50], [22, 18]]);
  a.body(p, '#f4d27a', { to: '#d99a3c', blot: 40, rim: 0.2 });
  a.glaze([[66, 0], [110, 20], [110, 116], [20, 116], [60, 80]], '#c98a72', { alpha: 0.45, soft: 9 });
  for (const k of [0.8, 0.6, 0.4]) line(a, p.filter((_, i) => i % 4 === 0 && i > 5 && i < 43).map(([x, y]) => [55 + (x - 55) * k, 8 + (y - 8) * k] as P), 2.6, '#a8692a', 0.7);
  shine(a, 38, 36, 9, 13);
  a.contour(p, 4, { gaps: 0.02 });
  return a;
}

export function icon(seed: number, kind: string): Art {
  const a = new Art(150, 150, seed);
  if (kind === 'denik') {
    paint(a, shape([[30, 20], [116, 14], [130, 22], [132, 124], [122, 134], [34, 138], [24, 128], [22, 30]]), '#4f7a63', 4);
    a.body(straight([[32, 126], [124, 122], [124, 130], [36, 134]]), '#f3e8cf', { rim: 0 });
    line(a, [[38, 22], [38, 136]], 3);
    paint(a, straight([[54, 44], [114, 40], [115, 84], [56, 88]]), '#f3e8cf', 3);
    const f = shape([[64, 65], [78, 54], [96, 56], [104, 63], [96, 72], [78, 75]]);
    paint(a, f, '#d08a4a', 2.4);
    a.pen([[103, 63], [111, 55], [110, 73], [103, 64]], 3, { from: 1, to: 1 });
    a.body(a.blob(73, 64, 1.8, 1.8), '#2a2320', { rim: 0 });
    paint(a, straight([[96, 14], [108, 13], [108, 34], [102, 28], [96, 35]]), '#c9503f', 2.4);
  } else if (kind === 'pohar') {
    for (const s of [-1, 1]) {
      a.pen(spline([[75 + s * 34, 36], [75 + s * 62, 34], [75 + s * 56, 66], [75 + s * 28, 74]], false, 7), 10, { from: 1, to: 1 });
      a.pen(spline([[75 + s * 34, 36], [75 + s * 61, 35], [75 + s * 55, 65], [75 + s * 28, 73]], false, 7), 5, { from: 1, to: 1, color: '#e2b340' });
    }
    paint(a, shape([[36, 20], [75, 25], [114, 20], [110, 60], [92, 84], [75, 90], [58, 84], [40, 60]]), '#ecbf49', 4);
    paint(a, shape([[68, 88], [82, 88], [84, 108], [66, 108]]), '#d9a736', 3);
    paint(a, straight([[46, 108], [104, 108], [110, 134], [40, 134]]), '#8a5f3e', 3.6);
    shine(a, 54, 44, 6, 15);
    a.pen(spline([[62, 48], [72, 40], [90, 46], [72, 56], [62, 48]], false, 5), 3.4, { from: 1, to: 1 });
    a.pen([[88, 46], [98, 39], [97, 54], [88, 47]], 3, { from: 1, to: 1 });
  } else if (kind === 'akvarium') {
    const g = shape([[40, 26], [110, 26], [134, 64], [130, 106], [102, 134], [48, 134], [20, 106], [16, 64]]);
    a.body(g, '#d9eef0', { to: '#bcdfe4', alpha: 0.85 });
    const c = a.c;
    c.save();
    a.trace(g);
    c.clip();
    a.body(shape([[6, 58], [40, 52], [75, 58], [110, 51], [146, 58], [146, 146], [6, 146]]), '#7fbfc4', { to: '#4f9aa6', blot: 40 });
    a.body(shape([[10, 122], [50, 114], [100, 118], [146, 112], [146, 150], [6, 150]]), '#d9bd82', { to: '#b8935a' });
    for (const [x, t, s] of [[42, 78, -6], [50, 66, 4], [58, 84, 8]] as const) blade(a, [x, 124], [x + s, t], 8, s, '#7f9f58');
    c.restore();
    const f = shape([[60, 88], [74, 76], [94, 78], [102, 87], [94, 97], [74, 100]]);
    paint(a, f, '#e8843f', 3);
    paint(a, shape([[100, 87], [116, 75], [113, 88], [117, 101]]), '#e8843f', 2.6);
    a.body(a.blob(70, 86, 2.4, 2.6), '#2a2320', { rim: 0 });
    for (const [x, y, r] of [[48, 70, 4], [56, 60, 3]] as const) a.contour(a.blob(x, y, r, r, 0.03), 2, { gaps: 0, color: '#ffffff' });
    shine(a, 32, 76, 4, 16);
    a.contour(g, 4, { gaps: 0.02 });
    a.contour(a.blob(75, 26, 36, 8, 0.01, 12), 3.4, { gaps: 0 });
  } else if (kind === 'vybava') {
    a.contour(shape([[52, 44], [54, 18], [96, 18], [98, 44]]), 7, { gaps: 0 });
    paint(a, shape([[20, 46], [130, 46], [138, 122], [126, 136], [24, 136], [12, 122]]), '#b98a55', 4);
    paint(a, shape([[16, 44], [134, 44], [128, 86], [96, 96], [54, 96], [22, 86]]), '#a5723f', 3.6);
    for (const x of [44, 106]) {
      line(a, [[x, 46], [x, 108]], 12);
      line(a, [[x, 46], [x, 107]], 7.5, '#6d4a30');
      paint(a, straight([[x - 9, 92], [x + 9, 92], [x + 9, 108], [x - 9, 108]]), '#d9b252', 2.6);
    }
    line(a, [[20, 60], [32, 60]], 2, undefined, 0);
    a.contour(shape([[58, 106], [92, 106], [92, 128], [58, 128]]), 2.8, { gaps: 0 });
  } else if (kind === 'zavody') {
    for (const [s, c] of [[-1, '#c9503f'], [1, '#4f80ad']] as const) {
      line(a, [[75 - s * 26, 136], [75 + s * 30, 16]], 7);
      line(a, [[75 - s * 26, 136], [75 + s * 30, 16]], 3.4, '#c9a35f');
      paint(a, shape([[75 + s * 30, 16], [75 + s * 58, 26], [75 + s * 66, 40], [75 + s * 46, 46], [75 + s * 18, 42]]), c, 3.2);
    }
  } else if (kind === 'dva') {
    for (const [x, c, h] of [[46, '#c9503f', '#7a4a2a'], [102, '#eebc45', '#c9682f']] as const) {
      paint(a, shape([[x - 24, 136], [x - 22, 98], [x, 82], [x + 22, 98], [x + 24, 136]]), c, 3.6);
      paint(a, a.blob(x, 56, 21, 23, 0.02), '#f3c9a2', 3.4);
      paint(a, shape([[x - 23, 56], [x - 20, 34], [x, 28], [x + 20, 34], [x + 23, 54], [x + 10, 43], [x - 8, 46]]), h, 3.2);
      for (const d of [-7, 8]) a.body(a.blob(x + d, 60, 2.6, 3.4), '#2a2320', { rim: 0 });
      a.pen(spline([[x - 6, 70], [x + 1, 74], [x + 8, 70]], false, 4), 2.8);
    }
  } else if (kind === 'krmeni') {
    paint(a, shape([[24, 66], [126, 66], [118, 118], [96, 134], [54, 134], [32, 118]]), '#8fa6ac', 4);
    a.body(shape([[24, 66], [44, 50], [75, 42], [108, 50], [126, 66], [75, 76]]), '#c9a05f', { to: '#9a7238', grain: 0.3 });
    a.contour(shape([[24, 66], [44, 50], [75, 42], [108, 50], [126, 66], [75, 76]]), 3.4, { gaps: 0.03 });
    for (let i = 0; i < 26; i++) a.body(a.blob(a.n(40, 110), a.n(50, 68), 3.4, 2.6, 0.2, 6), a.pick(['#efbf3a', '#e8d9b0', '#a86a3a']), { rim: 0 });
    for (const [x, y] of [[40, 30], [62, 18], [92, 24], [112, 38]] as const) paint(a, a.blob(x, y, 5, 4.4, 0.1), '#efbf3a', 2.2);
  } else {
    // the rod crossed with a landing net
    line(a, [[20, 136], [128, 18]], 8);
    line(a, [[20, 136], [128, 18]], 4, '#c98f4a');
    line(a, [[22, 134], [44, 110]], 11, '#5a3a28');
    a.pen(spline([[128, 18], [136, 52], [130, 88]], false, 6), 2, { from: 1, to: 1 });
    paint(a, a.blob(50, 112, 11, 11, 0.03), '#a8b4b8', 3);
    hook(a, 130, 88, 0.72);
  }
  return a;
}

export const BAITS = ['zizala', 'kukurice', 'rohlik', 'trpytka', 'muska'];
export const FLOATS = ['klasik', 'brk', 'korek', 'beruska', 'kacenka', 'lodicka', 'muchomurka', 'lucerna'];
export const JUNK = ['bota', 'konvice', 'budik', 'lahev', 'klic', 'kolo', 'housle', 'truhla'];
export const ICONS = ['denik', 'pohar', 'akvarium', 'vybava', 'zavody', 'dva', 'krmeni', 'prut'];
