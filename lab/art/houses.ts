/** Buildings on the far bank and what is left of the village under the dam. */
import { Art, blend, spline, type P } from './brush';
import { clump } from './trees';

const q4 = (x: number, y: number, w: number, h: number, lean = 0): P[] => [[x + lean, y], [x + w + lean, y], [x + w, y + h], [x, y + h]];

function wall(a: Art, p: P[], color: string, o: { shade?: number; ink?: number } = {}): void {
  a.body(p, color, { to: blend(color, '#c9a878', 0.4), blot: 30, rim: 0.1, rough: 0.5 });
  const xs = p.map((v) => v[0]);
  const ys = p.map((v) => v[1]);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const x0 = Math.min(...xs);
  a.glaze([[x0 + (x1 - x0) * 0.62, y0], [x1, y0], [x1, y1], [x0 + (x1 - x0) * 0.72, y1]], '#9aa0b8', { alpha: (o.shade ?? 0.5), soft: 3 });
  outline(a, p, o.ink);
}

function outline(a: Art, p: P[], w = 1): void {
  for (let i = 0; i < p.length; i++) a.pen(spline([p[i]!, p[(i + 1) % p.length]!], false, 5), 2.1 * w, { from: 0.8, to: 0.8, wobble: 0.5, alpha: 0.9 });
}

function roof(a: Art, p: P[], color: string, o: { rows?: number; ink?: number } = {}): void {
  a.body(p, color, { to: blend(color, '#7a3f36', 0.55), blot: 22, rim: 0.12, grain: 0.22, rough: 0.6 });
  const ys = p.map((v) => v[1]);
  const xs = p.map((v) => v[0]);
  const [y0, y1, x0, x1] = [Math.min(...ys), Math.max(...ys), Math.min(...xs), Math.max(...xs)];
  const rows = o.rows ?? Math.round((y1 - y0) / 9);
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  for (let i = 1; i < rows; i++) {
    const y = y0 + ((y1 - y0) * i) / rows;
    for (let x = x0 + (i % 2) * 5; x < x1; x += 10) if (a.r() < 0.72) a.pen([[x, y], [x + 4.5, y + 2.4], [x + 9, y]], 1.2, { alpha: 0.5, wobble: 0.2 });
  }
  c.restore();
  outline(a, p, o.ink);
}

function pane(a: Art, x: number, y: number, w: number, h: number, lit = false): void {
  const p = q4(x, y, w, h);
  a.body(p, lit ? '#f7cf6a' : '#5c6a78', { to: lit ? '#e8a83f' : '#3e4957', blot: 9, rim: 0 });
  outline(a, p, 0.75);
  a.pen([[x + w / 2, y], [x + w / 2, y + h]], 1.1, { from: 1, to: 1, color: '#f4ead2' });
  a.pen([[x, y + h * 0.42], [x + w, y + h * 0.42]], 1.1, { from: 1, to: 1, color: '#f4ead2' });
}

export function church(seed: number, w = 230, h = 370): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  wall(a, q4(84, g - 108, 134, 108), '#f3e6c8');
  roof(a, [[96, g - 172], [206, g - 172], [228, g - 104], [82, g - 104]], '#c4634a');
  for (const x of [112, 150, 188]) {
    const p = spline([[x - 9, g - 34], [x - 9, g - 66], [x, g - 80], [x + 9, g - 66], [x + 9, g - 34]], false, 4);
    a.body(p, '#54626f', { to: '#39434f', rim: 0 });
    a.contour(p, 1.8);
  }
  wall(a, q4(26, g - 218, 64, 218), '#f7ecd2');
  for (const y of [g - 150, g - 74]) a.pen([[25, y], [91, y]], 3.4, { from: 1, to: 1, color: '#c9ad7c' });
  const clock = a.blob(58, g - 176, 15, 15, 0.02);
  a.body(clock, '#fbf6e8', { rim: 0.1 });
  a.contour(clock, 2.2, { gaps: 0 });
  a.pen([[58, g - 176], [58, g - 187]], 2, { from: 1 });
  a.pen([[58, g - 176], [66, g - 172]], 2, { from: 1 });
  pane(a, 47, g - 128, 21, 34);
  const door = spline([[43, g], [43, g - 32], [58, g - 47], [73, g - 32], [73, g]], false, 4);
  a.body(door, '#8a5d3b', { to: '#6b4529' });
  a.contour(door, 2, { close: false });
  // onion dome
  const L = spline([[24, g - 218], [18, g - 238], [28, g - 258], [48, g - 272], [52, g - 290]], false, 7);
  const dome = [...L, ...L.slice().reverse().map(([x, y]) => [116 - x, y] as P)];
  a.body(dome, '#6d9a86', { to: '#49786c', blot: 20, rim: 0.18 });
  a.light(a.blob(38, g - 244, 8, 13), '#c3dcc4', { alpha: 0.6, soft: 3 });
  a.contour(dome, 2.6, { gaps: 0.03 });
  const lan = q4(50, g - 306, 16, 17);
  a.body(lan, '#f3e6c8');
  outline(a, lan, 0.8);
  const top = spline([[46, g - 306], [45, g - 316], [55, g - 325], [58, g - 342], [61, g - 325], [71, g - 316], [70, g - 306]], false, 5);
  a.body(top, '#6d9a86', { to: '#49786c' });
  a.contour(top, 2);
  a.pen([[58, g - 340], [58, g - 363]], 2.4, { from: 1, to: 1, color: '#b98a2e' });
  a.pen([[52, g - 355], [64, g - 355]], 2.2, { from: 1, to: 1, color: '#b98a2e' });
  return a;
}

export function house(seed: number, tone: string, tiles: string, w = 230, h = 190): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  // gable to the left, long side to the right
  const gable: P[] = [[14, g], [14, g - 72], [52, g - 134], [90, g - 72], [90, g]];
  wall(a, q4(88, g - 72, 126, 72), blend(tone, '#c7c2c8', 0.18), { shade: 0.35 });
  wall(a, gable, tone, { shade: 0.25 });
  roof(a, [[50, g - 142], [184, g - 142], [224, g - 66], [88, g - 66]], tiles);
  a.pen([[50, g - 143], [6, g - 66]], 5.5, { from: 1, to: 1, color: blend(tiles, '#5a3028', 0.4) });
  const ch = q4(150, g - 172, 19, 36);
  a.body(ch, '#b98266', { to: '#93604c' });
  outline(a, ch, 0.8);
  pane(a, 27, g - 54, 20, 25);
  pane(a, 58, g - 54, 20, 25);
  pane(a, 43, g - 100, 17, 21);
  pane(a, 108, g - 52, 21, 25);
  pane(a, 178, g - 52, 21, 25);
  const d = q4(142, g - 47, 24, 47);
  a.body(d, '#7d5a3e', { to: '#5d4029' });
  outline(a, d, 0.8);
  return a;
}

/** timbered cottage in the mountains */
export function cottage(seed: number, w = 250, h = 190): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  const wallP = q4(34, g - 62, 184, 62);
  a.body(wallP, '#8d6442', { to: '#694628', blot: 26 });
  for (let i = 0; i < 6; i++) a.pen([[34, g - 6 - i * 10], [126, g - 5 - i * 10], [218, g - 6 - i * 10]], 3.2, { from: 1, to: 1, color: '#e9d9b6', wobble: 0.4 });
  outline(a, wallP);
  a.body(q4(30, g - 12, 192, 12), '#a7a196', { to: '#7d7a78' });
  roof(a, [[62, g - 154], [190, g - 154], [238, g - 56], [14, g - 56]], '#7f7668', { rows: 9 });
  const dorm: P[] = [[104, g - 78], [104, g - 104], [126, g - 126], [148, g - 104], [148, g - 78]];
  a.body(dorm, '#9a7049', { to: '#6d4a2e' });
  outline(a, dorm, 0.8);
  pane(a, 117, g - 103, 18, 20, true);
  pane(a, 56, g - 48, 23, 25, true);
  pane(a, 174, g - 48, 23, 25);
  const d = q4(112, g - 50, 26, 50);
  a.body(d, '#5a7a5a', { to: '#3f5a44' });
  outline(a, d, 0.8);
  const ch = q4(160, g - 178, 18, 34);
  a.body(ch, '#b0a596', { to: '#857b72' });
  outline(a, ch, 0.8);
  return a;
}

export function mill(seed: number, w = 330, h = 280): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  wall(a, q4(70, g - 128, 210, 128), '#f1e2c0', { shade: 0.35 });
  a.body(q4(66, g - 36, 218, 36), '#a49c8c', { to: '#7b776f', blot: 16 });
  for (let i = 0; i < 26; i++) {
    const x = a.n(70, 276);
    const y = g - a.n(5, 32);
    a.contour(a.blob(x, y, a.n(6, 11), a.n(3.5, 6), 0.1), 1.3, { alpha: 0.6 });
  }
  roof(a, [[96, g - 214], [254, g - 214], [300, g - 118], [48, g - 118]], '#b8573f');
  const dorm: P[] = [[150, g - 142], [150, g - 170], [176, g - 194], [202, g - 170], [202, g - 142]];
  wall(a, dorm, '#f1e2c0', { shade: 0.2 });
  pane(a, 165, g - 168, 22, 22);
  for (const x of [98, 150, 214]) pane(a, x, g - 104, 23, 28, x === 150);
  const d = q4(152, g - 56, 32, 56);
  a.body(d, '#7d5a3e', { to: '#5d4029' });
  outline(a, d);
  const ch = q4(222, g - 246, 21, 40);
  a.body(ch, '#b98266', { to: '#93604c' });
  outline(a, ch, 0.8);
  a.pen([[8, g - 92], [70, g - 88]], 9, { from: 1, to: 1, color: '#8a6a48' });
  a.pen([[8, g - 96], [70, g - 92]], 1.9, { from: 1, to: 1 });
  a.pen([[8, g - 87], [70, g - 83]], 1.9, { from: 1, to: 1 });
  return a;
}

/** turns, so it is round and light comes from nowhere in particular */
export function wheel(seed: number, d = 190): Art {
  const a = new Art(d, d, seed);
  const c = d / 2;
  const R = d * 0.42;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const p = (r: number, o: number): P => [c + Math.cos(t + o) * r, c + Math.sin(t + o) * r];
    const box: P[] = [p(R * 0.86, 0), p(R * 1.12, 0.03), p(R * 1.1, 0.17), p(R * 0.86, 0.1)];
    a.body(box, '#8a6a48', { to: '#5f472f' });
    outline(a, box, 0.85);
  }
  for (const r of [R, R * 0.84]) {
    const ring = Array.from({ length: 61 }, (_, i) => [c + Math.cos((i / 60) * 6.2832) * r, c + Math.sin((i / 60) * 6.2832) * r] as P);
    a.pen(ring, 8, { from: 1, to: 1, color: '#9b7852', wobble: 0.2 });
    a.pen(ring.map(([x, y]) => [c + (x - c) * 1.04, c + (y - c) * 1.04] as P), 1.8, { from: 1, to: 1, wobble: 0.3 });
    a.pen(ring.map(([x, y]) => [c + (x - c) * 0.96, c + (y - c) * 0.96] as P), 1.8, { from: 1, to: 1, wobble: 0.3 });
  }
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * Math.PI;
    const e: P = [Math.cos(t) * R, Math.sin(t) * R];
    a.pen([[c - e[0], c - e[1]], [c + e[0], c + e[1]]], 9, { from: 1, to: 1, color: '#8a6a48', wobble: 0.2 });
    for (const s of [-4.5, 4.5]) a.pen([[c - e[0] - Math.sin(t) * s, c - e[1] + Math.cos(t) * s], [c + e[0] - Math.sin(t) * s, c + e[1] + Math.cos(t) * s]], 1.7, { from: 1, to: 1, wobble: 0.3 });
  }
  const hub = a.blob(c, c, 13, 13, 0.03);
  a.body(hub, '#6f5238');
  a.contour(hub, 2.4, { gaps: 0 });
  return a;
}

export function bridge(seed: number, w = 640, h = 190): Art {
  const a = new Art(w, h, seed);
  const top = (x: number) => h * 0.2 + ((x - w / 2) / w) ** 2 * h * 0.62;
  const deck: P[] = [];
  for (let x = 0; x <= w; x += 20) deck.push([x, top(x)]);
  const p: P[] = [...deck, [w, h], [0, h]];
  a.body(p, '#c5b596', { to: '#9a8b74', blot: 40, rim: 0.1, grain: 0.24 });
  const c = a.c;
  for (let i = 0; i < 90; i++) {
    const x = a.n(6, w - 26);
    const y = top(x) + a.n(18, h * 0.66);
    a.contour(a.blob(x + 10, y, a.n(8, 14), a.n(4, 7), 0.12, 6), 1.3, { alpha: 0.45 });
  }
  for (const x of [w * 0.2, w * 0.5, w * 0.8]) {
    const r = x === w * 0.5 ? w * 0.13 : w * 0.105;
    const y0 = h * 0.56 + (x === w * 0.5 ? -h * 0.08 : h * 0.06);
    const arch = spline([[x - r, h + 4], [x - r * 0.96, y0 + r * 0.35], [x - r * 0.6, y0 - r * 0.12], [x, y0 - r * 0.32], [x + r * 0.6, y0 - r * 0.12], [x + r * 0.96, y0 + r * 0.35], [x + r, h + 4]], false, 6);
    c.save();
    a.trace(arch);
    c.globalCompositeOperation = 'destination-out';
    c.fill();
    c.restore();
    // inside of the vault, in shade
    const deep = [...arch, ...arch.slice().reverse().map(([px, py]) => [px - 13, py + 5] as P)];
    c.save();
    a.trace(arch);
    c.clip();
    a.body(deep, '#8d8074', { to: '#6d6570', rim: 0 });
    c.restore();
    a.pen(arch, 3.2, { from: 0.8, to: 0.8 });
    for (let i = 3; i < arch.length - 3; i += 3) {
      const v = arch[i]!;
      const n = Math.hypot(v[0] - x, v[1] - y0 - r * 0.6);
      a.pen([v, [v[0] + ((v[0] - x) / n) * 15, v[1] + ((v[1] - y0 - r * 0.6) / n) * 15]], 1.7, { from: 1, to: 0.6, alpha: 0.7 });
    }
  }
  a.pen(deck, 9, { from: 1, to: 1, color: '#d9cba9' });
  a.pen(deck.map(([x, y]) => [x, y - 5] as P), 2.6, { from: 1, to: 1 });
  a.pen(deck.map(([x, y]) => [x, y + 6] as P), 2, { from: 1, to: 1 });
  return a;
}

export function dam(seed: number, w = 1000, h = 230): Art {
  const a = new Art(w, h, seed);
  const y = h * 0.34;
  a.body([[0, y], [w, y], [w, h], [0, h]], '#cfc6b2', { to: '#aba28f', blot: 60, rim: 0.04, grain: 0.22 });
  for (let i = 0; i < 26; i++) {
    const x = a.n(0, w);
    a.glaze([[x, y + 6], [x + a.n(8, 26), y + 6], [x + a.n(4, 16), h * a.n(0.6, 1)], [x + 2, h * a.n(0.6, 1)]], '#9aa79a', { alpha: 0.4, soft: 5 });
  }
  for (let i = 1; i < 6; i++) a.pen([[0, y + i * 25], [w / 2, y + i * 25 + 1], [w, y + i * 25]], 1.4, { from: 1, to: 1, alpha: 0.35 });
  for (let x = 40; x < w; x += 70) a.pen([[x, y + 4], [x, h]], 1.5, { from: 1, to: 1, alpha: 0.35 });
  a.body([[0, y - 8], [w, y - 8], [w, y + 6], [0, y + 6]], '#e3dac4', { to: '#c4b99f', blot: 50 });
  a.pen([[0, y - 8], [w / 2, y - 8], [w, y - 8]], 2.4, { from: 1, to: 1 });
  a.pen([[0, y + 7], [w / 2, y + 7], [w, y + 7]], 2.4, { from: 1, to: 1 });
  for (let x = 10; x < w; x += 24) a.pen([[x, y - 8], [x, y - 21]], 1.7, { from: 1, to: 1, alpha: 0.8 });
  a.pen([[0, y - 21], [w / 2, y - 21], [w, y - 21]], 1.8, { from: 1, to: 1, alpha: 0.8 });
  // two gate houses
  for (const x of [w * 0.32, w * 0.62]) {
    wall(a, q4(x, y - 52, 54, 58), '#f0e4c8', { shade: 0.4 });
    roof(a, [[x + 27, y - 84], [x + 27, y - 84], [x + 64, y - 48], [x - 10, y - 48]], '#b8573f');
    pane(a, x + 17, y - 38, 20, 24, true);
    const spill: P[] = [[x + 6, y + 8], [x + 48, y + 8], [x + 54, h], [x, h]];
    a.body(spill, '#7f99a0', { to: '#58727c', blot: 16 });
    a.marks(spill, 24, 50, Math.PI / 2, 2.6, { color: '#f4f8f4', alpha: 0.75, spread: 0.03 });
    outline(a, spill, 0.9);
  }
  return a;
}

export function haystack(seed: number, w = 120, h = 100): Art {
  const a = new Art(w, h, seed);
  a.pen([[w / 2, h * 0.24], [w / 2 + 1, 3]], 4, { from: 1, to: 1, color: '#7d5a3e' });
  const p = spline([[10, h - 4], [14, h * 0.6], [w * 0.36, h * 0.24], [w * 0.52, h * 0.14], [w * 0.68, h * 0.26], [w - 14, h * 0.6], [w - 9, h - 4]], false, 7);
  a.body(p, '#e3c57c', { to: '#bb9447', blot: 22 });
  a.glaze(a.blob(w * 0.72, h * 0.72, w * 0.26, h * 0.34), '#a08aa0', { soft: 5 });
  a.marks(p, 90, 13, Math.PI / 2, 1.5, { alpha: 0.45, spread: 0.7 });
  a.contour(p, 2.4, { gaps: 0.1 });
  return a;
}

export function fence(seed: number, w = 330, h = 80, drowned = false): Art {
  const a = new Art(w, h, seed);
  const col = drowned ? '#7f8068' : '#a88962';
  for (const y of [h * 0.36, h * 0.64]) {
    const p = q4(4, y, w - 8, 8);
    a.body(p, col, { to: blend(col, '#5d4c38', 0.5) });
    outline(a, p, 0.8);
  }
  for (let i = 0; i < 11; i++) {
    const x = 10 + i * ((w - 26) / 10.4);
    if (drowned && a.r() < 0.3) continue;
    const t = h * (drowned ? a.n(0.08, 0.4) : 0.1 + a.n(0, 0.04));
    const p: P[] = [[x, h - 2], [x + a.n(-2, 2), t + 8], [x + 6, t], [x + 12, t + 8], [x + 12, h - 2]];
    a.body(p, blend(col, '#efe0bd', 0.25), { to: blend(col, '#5d4c38', 0.4), blot: 14 });
    outline(a, p, 0.8);
  }
  return a;
}

function algae(a: Art, x: number, y: number, r: number): void {
  const p = a.leafy(x, y, r, r * 0.42, 8, 0.25);
  a.body(p, '#8c9c52', { to: '#5a7244', blot: 14, grain: 0.3 });
  a.contour(p, 1.6, { gaps: 0.3, alpha: 0.65 });
  for (let i = 0; i < r / 5; i++) a.pen([[x + a.n(-0.8, 0.8) * r, y + 3], [x + a.n(-0.8, 0.8) * r, y + a.n(10, 26)]], 3.4, { color: '#6d8448', to: 0.1 });
}

function crackedWall(a: Art, p: P[], color: string): void {
  a.body(p, blend(color, '#efe6cd', 0.3), { to: blend(color, '#74806a', 0.4), blot: 46, rim: 0.12, grain: 0.3, rough: 1.4 });
  const xs = p.map((v) => v[0]);
  const ys = p.map((v) => v[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  a.glaze([[x0 + (x1 - x0) * 0.6, y0], [x1, y0], [x1, y1], [x0 + (x1 - x0) * 0.7, y1]], '#8a90a8', { alpha: 0.6, soft: 7 });
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  // plaster has fallen off and stones look out
  for (let i = 0; i < 4; i++) {
    const cx = a.n(x0 + 10, x1 - 10);
    const cy = a.n(y0 + 20, y1);
    for (let j = 0; j < 9; j++) {
      const s = a.blob(cx + a.n(-34, 34), cy + a.n(-20, 20), a.n(9, 15), a.n(6, 9), 0.12, 6);
      a.body(s, a.pick(['#a59a86', '#8c8b88', '#b39f80']), { rim: 0.2 });
      a.contour(s, 1.5, { alpha: 0.75 });
    }
  }
  c.restore();
  a.contour(p, 3, { gaps: 0.06, light: 0.4 });
}

export function chapel(seed: number, w = 330, h = 560): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  const nave: P[] = [[60, g], [60, g - 190], [66, g - 196], [272, g - 194], [274, g]];
  crackedWall(a, nave.flatMap((v, i) => spline([v, nave[(i + 1) % nave.length]!], false, 10)), '#c9bda0');
  // roof with a hole and bare rafters
  const r: P[] = [[108, g - 322], [226, g - 322], [292, g - 186], [42, g - 186]];
  roof(a, r, '#9d6552');
  const c = a.c;
  const hole = a.blob(208, g - 252, 40, 34, 0.25, 8);
  a.body(hole, '#33424a', { to: '#22303a', rim: 0 });
  a.contour(hole, 2.6, { gaps: 0 });
  c.save();
  a.trace(hole);
  c.clip();
  for (const x of [184, 206, 230]) a.pen([[x - 12, g - 300], [x + 12, g - 204]], 7, { from: 1, to: 1, color: '#7c6247' });
  c.restore();
  // turret with an open belfry; the bell hangs separately
  const t: P[] = [[112, g - 318], [112, g - 420], [178, g - 420], [178, g - 318]];
  crackedWall(a, t.flatMap((v, i) => spline([v, t[(i + 1) % 4]!], false, 8)), '#c9bda0');
  const arch = spline([[124, g - 336], [124, g - 386], [145, g - 408], [166, g - 386], [166, g - 336]], false, 6);
  c.save();
  a.trace(arch);
  c.globalCompositeOperation = 'destination-out';
  c.fill();
  c.restore();
  a.pen(arch, 3, { from: 1, to: 1 });
  a.pen([[124, g - 336], [166, g - 336]], 3, { from: 1, to: 1 });
  const cap = spline([[102, g - 418], [108, g - 446], [132, g - 474], [145, g - 512], [158, g - 474], [182, g - 446], [188, g - 418]], false, 7);
  a.body(cap, '#6f9384', { to: '#4c6d66', blot: 18 });
  a.contour(cap, 3, { gaps: 0.03 });
  a.pen([[145, g - 512], [148, g - 550]], 3.6, { from: 1, to: 1, color: '#7d6a44' });
  a.pen([[136, g - 534], [159, g - 537]], 3.4, { from: 1, to: 1, color: '#7d6a44' });
  const door = spline([[142, g], [142, g - 72], [168, g - 104], [194, g - 72], [194, g]], false, 6);
  a.body(door, '#2c3b43', { to: '#1f2b34', rim: 0 });
  a.pen(door, 3.4, { from: 1, to: 1 });
  a.pen([[150, g - 4], [150, g - 78]], 15, { from: 1, to: 1, color: '#6f5a42' });
  a.pen([[158, g - 2], [158, g - 84]], 1.8, { from: 1, to: 1 });
  for (const x of [90, 234]) {
    const win = spline([[x - 12, g - 92], [x - 12, g - 136], [x, g - 152], [x + 12, g - 136], [x + 12, g - 92]], false, 5);
    a.body(win, '#2c3b43', { rim: 0 });
    a.contour(win, 2.8, { gaps: 0 });
    a.pen([[x, g - 150], [x, g - 92]], 2.4, { from: 1, to: 1 });
  }
  for (const [x, y, k] of [[70, g - 188, 26], [150, g - 324, 30], [262, g - 188, 30], [122, g - 6, 34], [246, g - 6, 34], [146, g - 420, 20]] as const) algae(a, x, y, k);
  return a;
}

export function bell(seed: number, w = 60, h = 66): Art {
  const a = new Art(w, h, seed);
  a.pen([[w / 2, 2], [w / 2, 12]], 4, { from: 1, to: 1, color: '#5d4a34' });
  const p = spline([[w * 0.5, 9], [w * 0.7, 15], [w * 0.75, 36], [w * 0.92, 53], [w * 0.5, 57], [w * 0.08, 53], [w * 0.25, 36], [w * 0.3, 15]], true, 6);
  a.body(p, '#cfa24a', { to: '#8c6a2c', blot: 14, rim: 0.2 });
  a.light(a.blob(w * 0.4, 30, 4, 13), '#f7e3a0', { alpha: 0.7, soft: 2 });
  a.contour(p, 2.6, { gaps: 0.02 });
  a.pen([[w * 0.14, 48], [w * 0.5, 51], [w * 0.86, 48]], 1.8, { from: 1, to: 1, alpha: 0.7 });
  const k = a.blob(w / 2, 59, 5, 5, 0.03);
  a.body(k, '#6b5030');
  a.contour(k, 2);
  return a;
}

export function ruin(seed: number, w = 460, h = 320): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  const p: P[] = [[24, g], [22, g - 170], [58, g - 186], [80, g - 236], [132, g - 288], [150, g - 254], [176, g - 262], [196, g - 206], [240, g - 186], [262, g - 150], [330, g - 158], [352, g - 110], [404, g - 98], [432, g - 40], [440, g]];
  crackedWall(a, p.flatMap((v, i) => spline([v, p[(i + 1) % p.length]!], false, 5)), '#bdae92');
  for (const [x, y, ww, hh] of [[66, g - 132, 40, 54], [152, g - 132, 40, 54], [96, g - 222, 30, 34]] as const) {
    const win = q4(x, y, ww, hh);
    a.body(win, '#2c3b43', { to: '#1f2b34', rim: 0 });
    outline(a, win, 1.3);
    a.pen([[x + ww / 2, y], [x + ww / 2, y + hh]], 3, { from: 1, to: 1, color: '#6f5a42' });
  }
  const d = q4(252, g - 92, 48, 92);
  a.body(d, '#2c3b43', { to: '#1f2b34', rim: 0 });
  outline(a, d, 1.3);
  for (const [x, y, k] of [[44, g - 176, 30], [168, g - 258, 22], [300, g - 154, 34], [390, g - 100, 30], [80, g - 4, 40], [350, g - 4, 46]] as const) algae(a, x, y, k);
  return a;
}

export function well(seed: number, w = 210, h = 240): Art {
  const a = new Art(w, h, seed);
  const g = h - 4;
  for (const x of [48, 156]) a.pen([[x, g - 60], [x, g - 178]], 11, { from: 1, to: 1, color: '#7c6247' }).pen([[x + 5, g - 60], [x + 5, g - 178]], 2.4, { from: 1, to: 1 });
  roof(a, [[102, g - 228], [104, g - 228], [186, g - 166], [18, g - 166]], '#8d6a56');
  a.pen([[44, g - 142], [160, g - 142]], 8, { from: 1, to: 1, color: '#8a6d4e' });
  a.pen([[104, g - 138], [104, g - 84]], 2.4, { from: 1, to: 1 });
  const p: P[] = [[30, g], [28, g - 76], [176, g - 76], [174, g]];
  a.body(p, '#a79f90', { to: '#7a7a78', blot: 24, grain: 0.28 });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) a.contour(a.blob(42 + i * 25 + (r % 2) * 11, g - 66 + r * 18, 12, 8, 0.1, 6), 1.7, { alpha: 0.7 });
  a.glaze([[120, g - 76], [178, g - 76], [178, g], [130, g]], '#8a90a8', { soft: 8 });
  a.contour(p.flatMap((v, i) => spline([v, p[(i + 1) % 4]!], false, 6)), 3, { gaps: 0.03 });
  a.body(a.blob(102, g - 77, 74, 11, 0.03), '#54605f', { to: '#36444a' });
  a.contour(a.blob(102, g - 77, 74, 11, 0.03), 2.6);
  algae(a, 60, g - 74, 26);
  algae(a, 146, g - 168, 24);
  return a;
}

export function signpost(seed: number, w = 170, h = 250): Art {
  const a = new Art(w, h, seed);
  const g = h - 3;
  a.pen([[84, g], [80, 14]], 13, { from: 1, to: 1, color: '#80694c' });
  a.pen([[91, g], [87, 14]], 2.6, { from: 1, to: 1 });
  a.pen([[78, g], [74, 14]], 2, { from: 1, to: 1 });
  for (const [y, s, t] of [[40, 1, 3], [88, -1, -4]] as const) {
    const p: P[] = s > 0 ? [[66, y - 15 + t], [142, y - 18], [162, y], [142, y + 17], [66, y + 16 + t]] : [[104, y - 15], [28, y - 14 + t], [7, y + 3], [28, y + 20], [104, y + 17]];
    a.body(p, '#c6a878', { to: '#8d7450', blot: 18 });
    outline(a, p, 1.2);
    for (let i = 0; i < 3; i++) a.pen([[p[0]![0] + s * 12, y - 6 + i * 7], [p[0]![0] + s * (44 + a.n(0, 18)), y - 6 + i * 7]], 2.2, { alpha: 0.55 });
  }
  algae(a, 84, 34, 14);
  algae(a, 82, g - 3, 30);
  return a;
}

/** small church on a distant hill */
export function shrine(seed: number, w = 110, h = 170): Art {
  const a = new Art(w, h, seed);
  const g = h - 3;
  wall(a, q4(30, g - 62, 54, 62), '#f7edd6', { shade: 0.35 });
  roof(a, [[57, g - 102], [57, g - 102], [93, g - 56], [21, g - 56]], '#c4634a');
  wall(a, q4(48, g - 118, 18, 28), '#f7edd6', { ink: 0.8 });
  const p = spline([[44, g - 117], [48, g - 131], [57, g - 146], [66, g - 131], [70, g - 117]], false, 5);
  a.body(p, '#6d9a86', { to: '#49786c' });
  a.contour(p, 2);
  a.pen([[57, g - 146], [57, g - 162]], 2.2, { from: 1, to: 1, color: '#b98a2e' });
  const d = spline([[49, g], [49, g - 24], [57, g - 33], [65, g - 24], [65, g]], false, 4);
  a.body(d, '#6b4a30');
  a.contour(d, 1.8);
  return a;
}

export function orchard(seed: number, w = 190, h = 200): { wood: Art; leaf: Art } {
  const wood = new Art(w, h, seed);
  const leaf = new Art(w, h, seed + 1);
  const g = h - 3;
  wood.pen(spline([[w * 0.48, g], [w * 0.5, h * 0.7], [w * 0.5, h * 0.5]], false, 6), 15, { from: 1, to: 0.7, color: '#8a6d50' });
  wood.pen(spline([[w * 0.53, g], [w * 0.545, h * 0.7], [w * 0.54, h * 0.5]], false, 6), 3, { from: 1, to: 0.7 });
  for (const [x, y] of [[0.2, 0.36], [0.34, 0.18], [0.54, 0.12], [0.72, 0.2], [0.84, 0.38]] as const) wood.pen(spline([[w * 0.5, h * 0.55], [w * (0.5 + (x - 0.5) * 0.5), h * (y + 0.18)], [w * x, h * y]], false, 6), 6, { from: 1, to: 0.2, color: '#6d543c' });
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * 6.28;
    clump(leaf, w * 0.51 + Math.cos(t) * w * 0.27 * leaf.n(0.6, 1), h * 0.34 + Math.sin(t) * h * 0.18 * leaf.n(0.6, 1), w * 0.14, w * 0.11, 8, 0.3 + leaf.r() * 0.5, { marks: 5 });
  }
  clump(leaf, w * 0.5, h * 0.32, w * 0.2, w * 0.15, 8, 0.7);
  return { wood, leaf };
}
