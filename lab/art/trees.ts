/** Trees in two layers: wood stays all year, leaves change their colour with the season and disappear in winter. */
import { Art, blend, spline, type P } from './brush';

const LEAF = { dark: '#55703a', mid: '#8aa052', light: '#c3cd80' };
/** contours have to survive being drawn four times smaller */
const LINE = 1.75;

/** trunk with boughs, each a tapering stroke with bark */
export function branch(a: Art, from: P, to: P, w0: number, w1: number, o: { bend?: number; bark?: string; lit?: string; line?: number } = {}): P[] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const l = Math.hypot(dx, dy);
  const nx = -dy / l;
  const ny = dx / l;
  const b = (o.bend ?? a.n(-0.14, 0.14)) * l;
  const mid = spline([from, [from[0] + dx * 0.33 + nx * b, from[1] + dy * 0.33 + ny * b], [from[0] + dx * 0.68 + nx * b * 0.7, from[1] + dy * 0.68 + ny * b * 0.7], to], false, 7);
  const L: P[] = [];
  const R: P[] = [];
  mid.forEach((p, i) => {
    const t = i / (mid.length - 1);
    const q = mid[Math.min(mid.length - 1, i + 1)]!;
    const r = mid[Math.max(0, i - 1)]!;
    const m = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
    const w = (w0 + (w1 - w0) * t ** 0.8) / 2;
    const wx = (-(q[1] - r[1]) / m) * w;
    const wy = ((q[0] - r[0]) / m) * w;
    L.push([p[0] - wx, p[1] - wy]);
    R.push([p[0] + wx, p[1] + wy]);
  });
  const path = [...L, ...R.slice().reverse()];
  const bark = o.bark ?? '#7a6048';
  a.body(path, o.lit ?? blend(bark, '#d9c4a0', 0.45), { to: bark, blot: 14, rim: 0.12, rough: 0.5 });
  if (w0 > 4) a.glaze([...mid, ...R.slice().reverse()], blend(bark, '#4b4458', 0.5), { soft: Math.min(3, w0 / 7), alpha: 0.75 });
  a.pen(L, Math.min(1.7, 0.6 + w0 * 0.05) * LINE * (o.line ?? 1), { from: 0.6, to: 0.2, wobble: 0.4 });
  a.pen(R, Math.min(2.3, 0.8 + w0 * 0.07) * LINE * (o.line ?? 1), { from: 0.6, to: 0.2, wobble: 0.4 });
  if (w0 > 7) a.marks(path, Math.round((l * w0) / 60), Math.min(14, w0), Math.atan2(dy, dx), 0.75, { alpha: 0.5, spread: 0.18 });
  return mid;
}

/** one cushion of leaves */
export function clump(a: Art, x: number, y: number, rx: number, ry: number, bump: number, tone: number, o: { ink?: number; marks?: number } = {}): void {
  const p = a.leafy(x, y, rx, ry, bump);
  const base = blend(LEAF.mid, LEAF.light, Math.max(0, tone));
  a.body(p, base, { to: blend(LEAF.dark, LEAF.mid, 0.45 + tone * 0.5), blot: rx * 0.7, rim: 0.1, grain: 0.2, rough: 0.8 });
  a.light(a.blob(x - rx * 0.28, y - ry * 0.34, rx * 0.5, ry * 0.42, 0.25), LEAF.light, { alpha: 0.55 * (0.5 + tone), soft: rx * 0.1, blot: rx * 0.4 });
  // shade under it, kept inside its own outline
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  a.glaze(a.blob(x + rx * 0.24, y + ry * 0.55, rx * 1.02, ry * 0.62, 0.15), '#5f7f6a', { alpha: 0.72, soft: rx * 0.12, blot: rx * 0.5 });
  a.glaze(a.blob(x + rx * 0.42, y + ry * 0.72, rx * 0.8, ry * 0.42, 0.2), '#6b6f8a', { alpha: 0.5, soft: rx * 0.1 });
  c.restore();
  const n = p.length;
  const step = 5;
  // bumps of the edge, mostly on the shaded side
  for (let i = 0; i + step < n; i += step) {
    const q = p[i + 2]!;
    const side = (q[0] - x) / rx + (q[1] - y) / ry;
    if (a.r() < 0.42 + side * 0.42) a.pen(p.slice(i, i + step + 1), (0.9 + Math.max(0, side) * 0.7) * LINE * (o.ink ?? 1), { from: 0.35, to: 0.35, wobble: 0.3, alpha: 0.85 });
  }
  // little hooks inside
  const m = o.marks ?? Math.round((rx * ry) / (bump * bump * 2.6));
  for (let i = 0; i < m; i++) {
    const t = a.r() * 6.28;
    const k = Math.sqrt(a.r()) * 0.82;
    const px = x + Math.cos(t) * rx * k;
    const py = y + Math.sin(t) * ry * k;
    const side = (px - x) / rx + (py - y) / ry;
    if (a.r() > 0.5 + side * 0.4) continue;
    const s = bump * a.n(0.4, 0.75);
    const g = a.n(-0.5, 0.9);
    a.pen(spline([[px - s, py], [px - s * 0.2, py + s * 0.55], [px + s * 0.6, py + s * 0.1 * g], [px + s, py + s * 0.5]], false, 4), 0.85 * LINE * (o.ink ?? 1), { alpha: 0.6, wobble: 0.2 });
  }
}

interface Pair {
  wood: Art;
  leaf: Art;
}

/** crown from cushions: farther and darker ones first */
function crown(a: Art, spots: [x: number, y: number, r: number][], bump: number): void {
  const sorted = spots.slice().sort((p, q) => p[1] * 0.3 + p[2] * 0 - (q[1] * 0.3 + q[2] * 0));
  const back = sorted.map(([x, y, r]) => [x + r * 0.2, y + r * 0.22, r * 1.02] as const);
  for (const [x, y, r] of back) clump(a, x, y, r, r * 0.78, bump, 0.02, { marks: 0, ink: 0.8 });
  for (const [x, y, r] of sorted) clump(a, x, y, r * 0.9, r * 0.7, bump, 0.35 + a.r() * 0.45);
}

export function oak(seed: number, w = 512, h = 512): Pair {
  const wood = new Art(w, h, seed);
  const leaf = new Art(w, h, seed + 1);
  const cx = w * 0.5;
  const g = h - 6;
  const fork: P = [cx + 4, h * 0.6];
  const spots: [number, number, number][] = [];
  const tips: P[] = [[w * 0.18, h * 0.42], [w * 0.31, h * 0.2], [w * 0.5, h * 0.13], [w * 0.7, h * 0.2], [w * 0.84, h * 0.4], [w * 0.4, h * 0.33], [w * 0.62, h * 0.35]];
  for (const t of tips) {
    const m = branch(wood, fork, t, wood.n(17, 26), 3);
    for (let i = 0; i < 4; i++) {
      const s = m[Math.floor(m.length * wood.n(0.45, 0.9))]!;
      branch(wood, s, [s[0] + wood.n(-58, 58), s[1] - wood.n(8, 52)], 6, 1.4, { line: 0.8 });
    }
  }
  // the root of the trunk spreads
  const L = spline([[cx - 46, g], [cx - 24, g - 22], [cx - 19, h * 0.75], [cx - 22, h * 0.58]], false, 8);
  const R = spline([[cx + 22, h * 0.57], [cx + 25, h * 0.75], [cx + 30, g - 20], [cx + 56, g]], false, 8);
  const trunk = [...L, ...R];
  wood.body(trunk, '#b59b78', { to: '#7c6349', blot: 22, rim: 0.12 });
  wood.glaze([[cx + 6, h * 0.56], ...R, [cx + 4, g]], '#7d7488', { alpha: 0.85, soft: 5 });
  wood.pen(L, 3.2, { from: 0.8, to: 0.5 }).pen(R, 4, { from: 0.5, to: 0.8 });
  wood.marks(trunk, 70, 24, Math.PI / 2 - 0.06, 1, { alpha: 0.6, spread: 0.16, curve: 0.2 });
  for (let i = 0; i < 25; i++) {
    const t = i / 25;
    const a = t * Math.PI * 2;
    const k = leaf.n(0.6, 1);
    spots.push([cx + Math.cos(a) * w * 0.35 * k, h * 0.33 + Math.sin(a) * h * 0.235 * k, w * leaf.n(0.095, 0.135)]);
  }
  for (let i = 0; i < 7; i++) spots.push([cx + leaf.n(-0.2, 0.2) * w, h * (0.32 + leaf.n(-0.14, 0.14)), w * leaf.n(0.1, 0.14)]);
  crown(leaf, spots, 10);
  return { wood, leaf };
}

export function willow(seed: number, w = 512, h = 512): Pair {
  const wood = new Art(w, h, seed);
  const leaf = new Art(w, h, seed + 1);
  const g = h - 5;
  const top: P = [w * 0.52, h * 0.34];
  const bark = '#80705a';
  branch(wood, [w * 0.46, g], [w * 0.5, h * 0.42], 46, 30, { bend: 0.05, bark });
  const arcs: P[][] = [];
  for (let i = 0; i < 13; i++) {
    const k = i / 12;
    const x = w * (0.1 + 0.82 * k);
    const y = h * (0.16 + 0.17 * Math.abs(k - 0.5) * 2 + wood.n(-0.03, 0.03));
    arcs.push(branch(wood, [top[0] + wood.n(-12, 12), top[1] + wood.n(0, 34)], [x, y], wood.n(9, 15), 2, { bend: (k - 0.5) * 0.45, bark, line: 0.8 }));
  }
  const dome: [number, number, number][] = [];
  for (let i = 0; i < 15; i++) {
    const k = i / 14;
    dome.push([w * (0.13 + 0.76 * k), h * (0.13 + 0.17 * Math.abs(k - 0.5) ** 1.5 * 4.2 * 0.6 + leaf.n(0, 0.03)), w * leaf.n(0.08, 0.11)]);
  }
  for (const [x, y, r] of dome) clump(leaf, x, y + 12, r * 1.1, r * 0.85, 9, 0.02, { marks: 0, ink: 0.7 });
  for (const [x, y, r] of dome) clump(leaf, x, y, r, r * 0.72, 9, 0.6);
  // hanging ropes of leaves: back ones dark, front ones light
  for (const [n, tone, ink] of [[40, 0, 0.5], [56, 0.7, 1]] as const)
    for (let i = 0; i < n; i++) {
      const arc = leaf.pick(arcs);
      const s = arc[Math.floor(leaf.n(0.45, 1) * (arc.length - 1))]!;
      const out = (s[0] - w * 0.5) / (w * 0.5);
      const len = h * leaf.n(0.26, 0.56);
      const y1 = Math.min(h * 0.93, s[1] + len);
      const p = spline([[s[0], s[1] - 6], [s[0] + out * 26 + leaf.n(-5, 5), s[1] + (y1 - s[1]) * 0.3], [s[0] + out * 38 + leaf.n(-8, 8), s[1] + (y1 - s[1]) * 0.68], [s[0] + out * 36 + leaf.n(-10, 10), y1]], false, 9);
      const wide = leaf.n(8, 15);
      const L2: P[] = [];
      const R2: P[] = [];
      p.forEach((q, j) => {
        const t = j / (p.length - 1);
        const ww = wide * Math.sin(Math.min(1, t * 2.4 + 0.2) * Math.PI * 0.5) * (1 - t ** 4 * 0.85) * (0.75 + 0.35 * Math.sin(j * 1.9 + i));
        L2.push([q[0] - ww / 2, q[1]]);
        R2.push([q[0] + ww / 2, q[1] + 3]);
      });
      const rope = [...L2, ...R2.reverse()];
      leaf.body(rope, tone ? '#b4c56a' : '#6d8a45', { to: tone ? '#86a24a' : '#567038', blot: 20, rim: 0.12, rough: 1 });
      leaf.pen(p, 0.8 * ink, { alpha: 0.5 });
      for (let j = 2; j < p.length - 1; j++) {
        const q = p[j]!;
        for (const side of [-1, 1]) {
          if (leaf.r() < 0.35) continue;
          const l = wide * leaf.n(0.6, 0.95);
          leaf.pen([[q[0], q[1]], [q[0] + side * l * 0.45, q[1] + l * 0.5], [q[0] + side * l * 0.6, q[1] + l * 1.1]], 1 * ink, { alpha: tone ? 0.55 : 0.35, color: tone ? '#3d4a26' : undefined });
        }
      }
    }
  return { wood, leaf };
}

export function birch(seed: number, w = 320, h = 540): Pair {
  const wood = new Art(w, h, seed);
  const leaf = new Art(w, h, seed + 1);
  const g = h - 5;
  const mid = branch(wood, [w * 0.47, g], [w * 0.54, h * 0.1], 24, 4, { bend: 0.03, bark: '#c9c4bb', lit: '#f6f1e6' });
  for (let i = 0; i < 26; i++) {
    const p = mid[Math.floor(wood.n(0.02, 0.8) * mid.length)]!;
    const s = wood.r() < 0.5 ? -1 : 1;
    const l = wood.n(4, 11);
    wood.pen([[p[0] + s * 11, p[1] + wood.n(-3, 3)], [p[0] + s * (11 - l), p[1] + 1]], wood.n(1.6, 3.6), { from: 1, to: 0.2, atop: true });
  }
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const t = 0.3 + (i / 16) * 0.66;
    const p = mid[Math.floor(t * (mid.length - 1))]!;
    const s = i % 2 ? 1 : -1;
    const len = w * 0.36 * (1.15 - t * 0.75);
    const q: P = [p[0] + s * len * wood.n(0.6, 1), p[1] - wood.n(4, 40)];
    branch(wood, p, q, 5, 1, { bark: '#6b5e52', line: 0.7, bend: s * 0.1 });
    spots.push([q[0], q[1] + 18, w * leaf.n(0.09, 0.14)], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 8, w * leaf.n(0.09, 0.13)]);
  }
  spots.push([w * 0.54, h * 0.09, w * 0.12], [w * 0.5, h * 0.16, w * 0.14]);
  // airy crown: little cushions with leaves that hang under them
  for (const [x, y, r] of spots) {
    clump(leaf, x + 5, y + 6, r * 1.02, r * 0.8, 7, 0.05, { marks: 0, ink: 0.7 });
    for (let j = 0; j < 7; j++) {
      const lx = x + leaf.n(-1, 1) * r;
      const ly = y + r * leaf.n(0.4, 0.9);
      const e: P = [lx + leaf.n(-4, 4), ly + leaf.n(12, 30)];
      leaf.pen([[lx, ly], [lx + leaf.n(-2, 2), (ly + e[1]) / 2], e], 4.6, { color: leaf.r() < 0.5 ? '#8da84c' : '#6c8a40', alpha: 1, from: 0.9, to: 0.1 });
    }
  }
  for (const [x, y, r] of spots) if (leaf.r() < 0.82) clump(leaf, x, y, r * 0.84, r * 0.64, 6.5, 0.45 + leaf.r() * 0.4);
  return { wood, leaf };
}

export function poplar(seed: number, w = 200, h = 580): Pair {
  const wood = new Art(w, h, seed);
  const leaf = new Art(w, h, seed + 1);
  const mid = branch(wood, [w * 0.5, h - 5], [w * 0.5, h * 0.05], 22, 3, { bend: 0.01, bark: '#7d6d58' });
  for (let i = 0; i < 26; i++) {
    const p = mid[Math.floor((0.14 + (i / 26) * 0.8) * (mid.length - 1))]!;
    const s = i % 2 ? 1 : -1;
    branch(wood, p, [p[0] + s * wood.n(22, 52), p[1] - wood.n(50, 90)], 5, 1, { bend: -s * 0.1, line: 0.7 });
  }
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 54; i++) {
    const t = i / 53;
    const y = h * (0.87 - t * 0.8);
    const half = w * 0.36 * Math.sin(Math.min(1, 0.4 + (1 - t) * 1.1) * Math.PI * 0.5) * (1 - t ** 4 * 0.55);
    spots.push([w * 0.5 + ((i % 3) - 1) * half * leaf.n(0.55, 0.85), y, w * leaf.n(0.13, 0.19) * (1 - t * 0.35)]);
  }
  crown(leaf, spots.sort((a, b) => b[1] - a[1]), 7);
  return { wood, leaf };
}

const NEEDLE = { dark: '#3b5f50', mid: '#5d8468', light: '#9ab58a' };

export function spruce(seed: number, w = 300, h = 580): Art {
  const a = new Art(w, h, seed);
  const cx = w * 0.5;
  branch(a, [cx, h - 4], [cx + 2, h * 0.05], 17, 2, { bend: 0.005, bark: '#6d5442' });
  const rows = 13;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const y = h * (0.86 - t * 0.78);
    const half = w * 0.47 * (1 - t) ** 0.86 + 9;
    const drop = 26 * (1 - t) + 14;
    // a skirt of boughs with drooping tips
    const n = 4 + Math.round((1 - t) * 7);
    const low: P[] = [];
    for (let j = 0; j <= n * 2; j++) {
      const k = (j / (n * 2)) * 2 - 1;
      const tip = j % 2 === 0;
      low.push([cx + k * half + a.n(-3, 3), y + (1 - k * k) * drop * 0.55 + (tip ? drop * 0.55 : -drop * 0.05) + a.n(-3, 3)]);
    }
    const path = [[cx, y - h * 0.105] as P, [cx + half * 0.42, y - h * 0.03] as P, ...low.reverse(), [cx - half * 0.42, y - h * 0.03] as P];
    a.body(path, blend(NEEDLE.mid, NEEDLE.light, 0.25 + a.r() * 0.2), { to: NEEDLE.dark, blot: 26, rim: 0.16, grain: 0.22, rough: 1.4 });
    const c = a.c;
    c.save();
    a.trace(path);
    c.clip();
    a.glaze(a.blob(cx + half * 0.55, y + 4, half * 0.62, drop * 1.4, 0.15), '#7b88a0', { alpha: 0.6, soft: 7 });
    a.glaze(a.blob(cx, y - h * 0.085, half * 0.8, h * 0.028, 0.15), '#66758c', { alpha: 0.6, soft: 5 });
    c.restore();
    for (let j = 0; j < low.length - 1; j++) a.pen(spline([low[j]!, [(low[j]![0] + low[j + 1]![0]) / 2 + a.n(-1, 1), (low[j]![1] + low[j + 1]![1]) / 2 + 2], low[j + 1]!], false, 4), (j < low.length / 2 ? 1.5 : 1) * LINE, { alpha: 0.85, from: 0.4, to: 0.4 });
    a.marks(path, Math.round(half * 0.55), 13, Math.PI / 2, 1.5, { alpha: 0.5, spread: 0.55, curve: 0.3, color: '#23342c' });
    a.marks(path, Math.round(half * 0.2), 11, Math.PI / 2, 1.6, { alpha: 0.6, spread: 0.5, color: '#a9bd86' });
  }
  a.pen([[cx + 2, h * 0.09], [cx + 1, h * 0.02]], 2.4, { from: 1, to: 0.2, color: '#3b5a45' });
  return a;
}

export function pine(seed: number, w = 380, h = 580): Art {
  const a = new Art(w, h, seed);
  const mid = branch(a, [w * 0.45, h - 4], [w * 0.55, h * 0.14], 24, 7, { bend: 0.06, bark: '#a4623c', lit: '#d99a62' });
  a.glaze([[w * 0.36, h * 0.62], [w * 0.6, h * 0.62], [w * 0.6, h], [w * 0.36, h]], '#8d7f86', { soft: 26, alpha: 0.8 });
  const spots: [number, number, number, number][] = [];
  for (let i = 0; i < 11; i++) {
    const t = 0.45 + (i / 10) * 0.52;
    const p = mid[Math.floor(t * (mid.length - 1))]!;
    const s = i % 2 ? 1 : -1;
    const len = w * 0.33 * (1.25 - t * 0.85);
    const q: P = [p[0] + s * len * a.n(0.7, 1), p[1] - a.n(-4, 26)];
    branch(a, p, q, 8, 2, { bark: '#8c5a3c', bend: s * 0.12, line: 0.8 });
    spots.push([q[0], q[1] - 6, w * a.n(0.12, 0.17), 0.46], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 10, w * a.n(0.1, 0.14), 0.44]);
  }
  spots.push([w * 0.55, h * 0.12, w * 0.16, 0.55], [w * 0.5, h * 0.17, w * 0.15, 0.5]);
  for (const [x, y, r, k] of spots.sort((p, q) => q[1] - p[1])) {
    const p = a.leafy(x, y, r, r * k, 7, 0.16);
    a.body(p, blend(NEEDLE.mid, NEEDLE.light, 0.4), { to: NEEDLE.dark, blot: 20, rim: 0.12, grain: 0.22, rough: 1.4 });
    const c = a.c;
    c.save();
    a.trace(p);
    c.clip();
    a.glaze(a.blob(x + r * 0.2, y + r * k * 0.8, r, r * k * 0.6, 0.15), '#77849c', { alpha: 0.66, soft: 5 });
    c.restore();
    for (let i = 0; i < r * 1.5; i++) {
      const an = a.r() * 6.28;
      const e = Math.sqrt(a.r());
      const px = x + Math.cos(an) * r * e;
      const py = y + Math.sin(an) * r * k * e;
      const up = -Math.PI / 2 + ((px - x) / r) * 0.9 + a.n(-0.4, 0.4);
      const l = a.n(6, 13);
      a.pen([[px, py], [px + Math.cos(up) * l * 0.5, py + Math.sin(up) * l * 0.5], [px + Math.cos(up) * l, py + Math.sin(up) * l]], 1.7, { alpha: 0.7, color: a.r() < 0.3 ? '#9db37e' : '#22362d' });
    }
  }
  return a;
}

export function bush(seed: number, w = 340, h = 190): Pair {
  const wood = new Art(w, h, seed);
  const leaf = new Art(w, h, seed + 1);
  for (let i = 0; i < 15; i++) {
    const x = w * wood.n(0.3, 0.7);
    branch(wood, [x, h - 3], [x + (x - w / 2) * wood.n(0.8, 1.6) + wood.n(-18, 18), h * wood.n(0.12, 0.45)], 5.5, 1, { line: 0.75, bend: wood.n(-0.2, 0.2) });
  }
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 17; i++) {
    const k = (i / 16) * 2 - 1;
    spots.push([w * (0.5 + k * 0.35), h * (0.7 - (1 - k * k) * 0.38 * leaf.n(0.5, 1.05)), w * leaf.n(0.085, 0.12)]);
    if (i % 2) spots.push([w * (0.5 + k * 0.3), h * leaf.n(0.62, 0.8), w * leaf.n(0.08, 0.11)]);
  }
  crown(leaf, spots, 8.5);
  return { wood, leaf };
}

// ---------------------------------------------------------------- winter

interface Growth {
  /** children per bough, how they spread, how much shorter they get */
  fork: [number, number];
  spread: [number, number];
  shorter: number;
  /** pull of every next piece: up (−1) or down (1) */
  lift: number;
  color: string;
  twig: string;
  /** hanging threads at the ends, their length */
  hang?: number;
  /** chance of a thread at every joint */
  threads?: number;
  /** the crown is an egg: middle and radii; boughs stop at its shell */
  egg: [x: number, y: number, rx: number, ry: number];
  /** how many times it forks */
  deep: number;
}

/** A bough that keeps forking until only pen strokes are left. */
function grow(a: Art, from: P, angle: number, len: number, w: number, g: Growth, depth: number): void {
  if (len < 7 || depth > g.deep) return;
  const [cx, cy, rx, ry] = g.egg;
  const n = 5;
  const pts: P[] = [from];
  let an = angle;
  let [x, y] = from;
  for (let i = 0; i < n; i++) {
    const pull = g.lift * 0.055 * (depth + 1);
    const to = -Math.PI / 2;
    let d = to - an;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    an += a.n(-0.13, 0.13) + d * -pull;
    x += Math.cos(an) * (len / n);
    y += Math.sin(an) * (len / n);
    const out = Math.hypot((x - cx) / rx, y < cy ? (y - cy) / ry : 0);
    if (out > a.n(0.94, 1.04) && i > 0) break;
    pts.push([x, y]);
  }
  if (pts.length < 3) return;
  const last = pts.length - 1;
  const cut = last < n;
  if (w > 6) {
    const L: P[] = [];
    const R: P[] = [];
    const curve = spline(pts, false, 4);
    curve.forEach((p, i) => {
      const t = i / (curve.length - 1);
      const q = curve[Math.min(curve.length - 1, i + 1)]!;
      const r = curve[Math.max(0, i - 1)]!;
      const m = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
      const hw = (w * (1 - t * 0.42)) / 2;
      L.push([p[0] + ((q[1] - r[1]) / m) * hw, p[1] - ((q[0] - r[0]) / m) * hw]);
      R.push([p[0] - ((q[1] - r[1]) / m) * hw, p[1] + ((q[0] - r[0]) / m) * hw]);
    });
    const path = [...L, ...R.slice().reverse()];
    a.body(path, blend(g.color, '#d9c4a0', 0.35), { to: g.color, blot: 14, rim: 0.1, rough: 0.4 });
    a.glaze([...curve, ...R.slice().reverse()], blend(g.color, '#4b4458', 0.5), { soft: 2, alpha: 0.7 });
    a.pen(L, 2.4, { from: 0.8, to: 0.6, wobble: 0.3 });
    a.pen(R, 3, { from: 0.8, to: 0.6, wobble: 0.3 });
  } else {
    a.pen(spline(pts, false, 3), Math.max(1.5, w * 1.05), { color: blend(g.twig, '#2c2630', 0.25), alpha: 0.95, from: 1, to: 0.35, wobble: 0.2 });
  }
  const kids = cut ? 0 : Math.round(a.n(g.fork[0], g.fork[1]));
  for (let i = 0; i < kids; i++) {
    const t = i === 0 ? 1 : a.n(0.35, 0.95);
    const k = t * last;
    const j = Math.min(last - 1, Math.floor(k));
    const p: P = [pts[j]![0] + (pts[j + 1]![0] - pts[j]![0]) * (k - j), pts[j]![1] + (pts[j + 1]![1] - pts[j]![1]) * (k - j)];
    const side = i % 2 ? 1 : -1;
    grow(a, p, an + side * a.n(g.spread[0], g.spread[1]) * (i === 0 ? 0.5 : 1), len * g.shorter * a.n(0.8, 1.12), w * (i === 0 ? 0.72 : 0.56), g, depth + 1);
  }
  if (g.hang && depth >= 2) {
    for (let i = 1; i <= last; i++) {
      if (a.r() > (g.threads ?? 0.3)) continue;
      const p = pts[i]!;
      const l = g.hang * a.n(0.55, 1.15);
      const s = p[0] > cx ? 1 : -1;
      a.pen(spline([p, [p[0] + s * 7, p[1] + l * 0.25], [p[0] + s * 9 + a.n(-3, 3), p[1] + l * 0.65], [p[0] + s * 7 + a.n(-6, 6), p[1] + l]], false, 5), a.n(1.5, 2.3), { color: a.r() < 0.5 ? g.twig : blend(g.twig, '#5d4a35', 0.5), alpha: 0.9, from: 0.9, to: 0.3 });
    }
  }
}

/** trunk from the ground to the place where the crown starts */
function trunk(a: Art, from: P, to: P, w0: number, w1: number, bark: string, lit?: string): P[] {
  return branch(a, from, to, w0, w1, { bend: 0.03, bark, lit });
}

/** Trees without leaves, drawn anew: under the leaves nobody needed the twigs, in winter they are all there is. */
export function bare(kind: 'oak' | 'willow' | 'birch' | 'poplar' | 'bush' | 'orchard', seed: number): Art {
  const [w, h] = ({ oak: [512, 512], willow: [512, 512], birch: [320, 540], poplar: [200, 580], bush: [340, 190], orchard: [190, 200] } as const)[kind];
  const a = new Art(w, h, seed);
  const g = h - 4;
  const m = w / 2;
  const up = -Math.PI / 2;
  if (kind === 'oak') {
    const o: Growth = { fork: [2, 3], spread: [0.32, 0.8], shorter: 0.76, lift: -0.35, color: '#7a6048', twig: '#6b5644', egg: [m, h * 0.36, 236, h * 0.345], deep: 7 };
    for (const [an, l, wd] of [[-1.05, 104, 23], [1, 108, 23], [-0.5, 104, 25], [0.46, 100, 24], [0, 96, 23]] as const) grow(a, [m + an * 14, h * 0.63], up + an, l, wd, o, 1);
    trunk(a, [m, g], [m, h * 0.6], 58, 44, '#7a6048');
    a.body([[m - 48, g + 2], [m - 29, g - 26], [m + 29, g - 26], [m + 50, g + 2]], '#a58a66', { to: '#7a6048', blot: 14, rim: 0.1 });
    a.pen([[m - 48, g + 2], [m - 34, g - 10], [m - 28, g - 34]], 3, { from: 0.4, to: 0.8 });
    a.pen([[m + 50, g + 2], [m + 35, g - 10], [m + 29, g - 34]], 3.4, { from: 0.4, to: 0.8 });
  } else if (kind === 'willow') {
    const top: P = [m + 8, h * 0.5];
    const o: Growth = { fork: [2, 2.6], spread: [0.35, 0.85], shorter: 0.76, lift: 0.25, color: '#7d6a50', twig: '#b08f45', hang: 150, threads: 0.5, egg: [m + 6, h * 0.36, 218, h * 0.31], deep: 4 };
    for (const [an, l, wd] of [[-1.2, 92, 19], [1.15, 94, 19], [-0.62, 98, 21], [0.6, 98, 21], [0, 92, 20]] as const) grow(a, [top[0] + an * 12, top[1] + 8], up + an, l, wd, o, 1);
    trunk(a, [m - 30, g], [top[0], top[1] - 4], 56, 42, '#7d6a50');
  } else if (kind === 'birch') {
    const o: Growth = { fork: [1.6, 2.6], spread: [0.3, 0.7], shorter: 0.7, lift: 0.3, color: '#5e5348', twig: '#5a4c44', hang: 44, threads: 0.3, egg: [m + 6, h * 0.52, 128, h * 0.48], deep: 4 };
    const mid = trunk(a, [w * 0.47, g], [w * 0.53, h * 0.06], 24, 3, '#c9c4bb', '#f6f1e6');
    for (let i = 0; i < 19; i++) {
      const t = 0.28 + (i / 19) * 0.68;
      const p = mid[Math.floor(t * (mid.length - 1))]!;
      const s = i % 2 ? 1 : -1;
      grow(a, p, up + s * a.n(0.55, 0.95), 82 * (1.18 - t * 0.85), 4.8 * (1.2 - t * 0.6), o, 2);
    }
    for (let i = 0; i < 26; i++) {
      const p = mid[Math.floor(a.n(0.02, 0.8) * mid.length)]!;
      const s = a.r() < 0.5 ? -1 : 1;
      const l = a.n(4, 11);
      a.pen([[p[0] + s * 11, p[1] + a.n(-3, 3)], [p[0] + s * (11 - l), p[1] + 1]], a.n(1.6, 3.6), { from: 1, to: 0.2, atop: true });
    }
  } else if (kind === 'poplar') {
    const o: Growth = { fork: [1.6, 2.4], spread: [0.12, 0.32], shorter: 0.72, lift: -1.2, color: '#75654f', twig: '#6d5c49', egg: [m, h * 0.5, 72, h * 0.485], deep: 4 };
    const mid = trunk(a, [m, g], [m, h * 0.04], 24, 3, '#7d6d58');
    for (let i = 0; i < 24; i++) {
      const t = 0.1 + (i / 24) * 0.84;
      const p = mid[Math.floor(t * (mid.length - 1))]!;
      const s = i % 2 ? 1 : -1;
      grow(a, p, up + s * a.n(0.4, 0.62), 84 * (1.12 - t * 0.72), 6 * (1.15 - t * 0.7), o, 2);
    }
  } else if (kind === 'bush') {
    const o: Growth = { fork: [1.8, 2.8], spread: [0.25, 0.6], shorter: 0.72, lift: -0.1, color: '#7a6048', twig: '#74563f', egg: [m, g, 158, h * 0.93], deep: 5 };
    for (let i = 0; i < 14; i++) {
      const k = (i / 13) * 2 - 1;
      grow(a, [m + k * 52, g], up + k * 0.95 + a.n(-0.1, 0.1), 60 * (1.1 - Math.abs(k) * 0.2), 5.2, o, 2);
    }
  } else {
    const o: Growth = { fork: [2, 3], spread: [0.35, 0.8], shorter: 0.72, lift: -0.2, color: '#75604a', twig: '#6b5644', egg: [m, h * 0.42, 88, h * 0.4], deep: 5 };
    for (const an of [-1.05, -0.45, 0.05, 0.5, 1.1]) grow(a, [m + an * 6, h * 0.64], up + an, 44, 9, o, 1);
    trunk(a, [m, g], [m, h * 0.6], 22, 16, '#75604a');
  }
  return a;
}
