/** Everything that grows in the water and at its edge. Roots are at the bottom edge of the picture. */
import { Art, blend, spline, type P } from './brush';

/** a long leaf */
export function blade(a: Art, from: P, to: P, w: number, bend: number, color: string, o: { to?: string; ink?: number; rib?: boolean; base?: number } = {}): P[] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const mid = spline([from, [from[0] + dx * 0.4 + nx * bend * 0.35, from[1] + dy * 0.4 + ny * bend * 0.35], [from[0] + dx * 0.75 + nx * bend * 0.85, from[1] + dy * 0.75 + ny * bend * 0.85], [to[0] + nx * bend * 1.1, to[1] + ny * bend * 1.1]], false, 7);
  const L: P[] = [];
  const R: P[] = [];
  mid.forEach((p, i) => {
    const t = i / (mid.length - 1);
    const q = mid[Math.min(mid.length - 1, i + 1)]!;
    const r = mid[Math.max(0, i - 1)]!;
    const m = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
    const ww = (w / 2) * ((o.base ?? 0.55) + (1 - (o.base ?? 0.55)) * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5)) * Math.min(1, (1 - t) * 2.6 + 0.04);
    L.push([p[0] - (-(q[1] - r[1]) / m) * ww, p[1] - ((q[0] - r[0]) / m) * ww]);
    R.push([p[0] + (-(q[1] - r[1]) / m) * ww, p[1] + ((q[0] - r[0]) / m) * ww]);
  });
  const path = [...L, ...R.slice().reverse()];
  a.body(path, color, { to: o.to ?? blend(color, '#4a5a3a', 0.4), blot: 34, rim: 0.14, rough: 0.4 });
  if (w > 5) a.glaze([...mid, ...R.slice().reverse()], '#8a94a0', { alpha: 0.55, soft: Math.min(2, w / 6) });
  const ink = o.ink ?? 1;
  a.pen(L, 1.5 * ink, { from: 0.5, to: 0.2, wobble: 0.25, alpha: 0.85 }).pen(R, 2 * ink, { from: 0.5, to: 0.2, wobble: 0.25, alpha: 0.88 });
  if (o.rib) a.pen(mid.slice(1, -3), 1.1 * ink, { alpha: 0.5 });
  return mid;
}

export function cattail(seed: number, w = 230, h = 520, heads = 4): Art {
  const a = new Art(w, h, seed);
  const base = () => w * a.n(0.4, 0.6);
  const greens = ['#8ba257', '#a3b368', '#77914d'];
  for (let i = 0; i < 8; i++) {
    const x = base();
    const s = a.n(-1, 1);
    blade(a, [x, h], [x + s * w * 0.32, h * a.n(0.14, 0.42)], a.n(9, 13), s * a.n(6, 40), a.pick(greens), { to: '#5d7a44' });
  }
  for (let i = 0; i < heads; i++) {
    const x = base() + (i - heads / 2) * 9;
    const s = (i - (heads - 1) / 2) / heads;
    const top: P = [x + s * w * 0.42, h * a.n(0.05, 0.26)];
    const m = blade(a, [x, h], top, 5.5, s * 16, '#93a55e', { base: 0.9 });
    const e = m[m.length - 1]!;
    const lean = Math.atan2(e[1] - m[m.length - 6]![1], e[0] - m[m.length - 6]![0]);
    const at = (d: number, o: number): P => [e[0] - Math.cos(lean) * d - Math.sin(lean) * o, e[1] - Math.sin(lean) * d + Math.cos(lean) * o];
    const len = a.n(56, 78);
    const cigar = spline([at(14, 0), at(18, 7), at(28, 8.6), at(len, 8.6), at(len + 9, 6), at(len + 12, 0), at(len + 9, -6), at(len, -8.6), at(28, -8.6), at(18, -7)], true, 6);
    a.body(cigar, '#8a5a35', { to: '#5f3b26', blot: 12, rim: 0.2 });
    a.light([at(24, -5), at(len, -5), at(len, -1), at(24, -1)], '#c08a55', { alpha: 0.6, soft: 2 });
    a.contour(cigar, 2.2, { gaps: 0.05 });
    a.marks(cigar, 26, 6, lean, 1, { alpha: 0.4 });
    a.pen([at(14, 0), at(-14, 0)], 3, { from: 1, to: 0.3, color: '#7a5a3a' });
  }
  for (let i = 0; i < 6; i++) {
    const x = base();
    const s = a.n(-1, 1);
    blade(a, [x, h], [x + s * w * 0.3, h * a.n(0.34, 0.66)], a.n(9, 14), s * a.n(10, 46), a.pick(greens), { to: '#6b8750' });
  }
  return a;
}

export function reed(seed: number, w = 250, h = 540, n = 8): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const x = w * (0.34 + 0.32 * k) + a.n(-6, 6);
    const lean = (k - 0.5) * 0.9 + a.n(-0.15, 0.15);
    const top: P = [x + lean * w * 0.5, h * a.n(0.1, 0.34)];
    const m = blade(a, [x, h], top, 5, lean * 26, '#a9ad68', { to: '#7f8c4e', base: 0.9 });
    for (let j = 0; j < 5; j++) {
      const p = m[Math.floor((0.2 + j * 0.14) * (m.length - 1))]!;
      const s = j % 2 ? 1 : -1;
      blade(a, p, [p[0] + s * a.n(26, 54), p[1] - a.n(20, 58)], a.n(7, 10), -s * a.n(8, 22), a.pick(['#96a85a', '#b0b86e', '#7f9850']), { base: 0.8 });
    }
    // plume
    const e = m[m.length - 1]!;
    const dir = lean > 0 ? 1 : -1;
    for (let j = 0; j < 22; j++) {
      const t = j / 21;
      const q: P = [e[0] + dir * t * 9, e[1] - 4 - t * 50];
      const l = 22 * Math.sin((0.25 + t * 0.7) * Math.PI);
      const s = j % 2 ? 1 : -1;
      const end: P = [q[0] + s * l * 0.42 + dir * 9, q[1] + l * 0.4];
      a.pen(spline([q, [q[0] + s * l * 0.4, q[1] - 2], end], false, 5), 5.2, { color: a.pick(['#9b7a5c', '#b5977a', '#83644e']), from: 0.6, to: 0.4, alpha: 0.95 });
      if (j % 2) a.pen([q, [q[0] + s * l * 0.4, q[1] - 1], end], 1.2, { alpha: 0.6 });
    }
  }
  return a;
}

export function grass(seed: number, w = 280, h = 130, tall = 1): Art {
  const a = new Art(w, h, seed);
  const n = 40;
  for (let i = 0; i < n; i++) {
    const k = a.r();
    const x = w * (0.12 + 0.76 * k);
    const s = (k - 0.5) * 1.2 + a.n(-0.5, 0.5);
    const top = h * (1 - a.n(0.3, 0.9) * tall * (1 - Math.abs(k - 0.5) * 0.7));
    blade(a, [x, h], [x + s * 26, top], a.n(5, 8.5), s * 16, a.pick(['#8da554', '#a9ba6b', '#748f48', '#bcc47c']), { to: '#5f7c41', ink: 0.85 });
  }
  return a;
}

export function iris(seed: number, w = 200, h = 330): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < 9; i++) {
    const x = w * a.n(0.38, 0.62);
    const s = a.n(-1, 1);
    blade(a, [x, h], [x + s * w * 0.3, h * a.n(0.2, 0.55)], a.n(11, 15), s * 18, a.pick(['#7f9f5c', '#95b06c', '#6a8b50']), { rib: true });
  }
  for (let i = 0; i < 3; i++) {
    const x = w * (0.44 + i * 0.07);
    const top: P = [w * (0.24 + i * 0.26), h * (0.24 - (i % 2) * 0.1)];
    blade(a, [x, h], top, 5, (i - 1) * 9, '#8aa562', { base: 0.9 });
    for (const [dx, dy, r, t] of [[-15, 9, 14, 0.6], [15, 9, 14, -0.6], [0, 14, 13, 0], [-6, -12, 9, 0.2], [7, -12, 9, -0.2]] as const) {
      const p = a.blob(top[0] + dx, top[1] + dy, r * 0.72, r, 0.12, 7).map(([px, py]) => [px + (py - top[1]) * t * 0.35, py] as P);
      a.body(p, '#f2cd4a', { to: '#d99f2b', blot: 9, rim: 0.2 });
      a.contour(p, 1.8, { gaps: 0.05 });
    }
    a.pen([[top[0], top[1] + 4], [top[0], top[1] + 20]], 2.4, { color: '#8a5a22' });
  }
  return a;
}

export function milfoil(seed: number, w = 170, h = 520, stems = 4): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < stems; i++) {
    const x = w * (0.3 + (0.4 * (i + 0.5)) / stems) + a.n(-5, 5);
    const k = i / Math.max(1, stems - 1) - 0.5;
    const top = h * a.n(0.03, 0.3);
    const m = spline([[x, h], [x + k * 20 + a.n(-8, 8), h * 0.68], [x + k * 34 + a.n(-14, 14), h * 0.36 + top * 0.3], [x + k * 40 + a.n(-10, 10), top + 12]], false, 14);
    a.pen(m, 6, { color: '#6f7f45', from: 1, to: 0.3 });
    const c1 = a.pick(['#7fa05a', '#8fab5e', '#6a9058']);
    for (let j = 2; j < m.length; j++) {
      const p = m[j]!;
      const t = j / m.length;
      const l = 27 * Math.min(1, (1 - t) * 3.4 + 0.25) * a.n(0.8, 1.1);
      for (const s of [-1, 1])
        for (const up of [0.25, 0.75]) {
          const e: P = [p[0] + s * l * (1.05 - up * 0.35), p[1] - l * up + 5];
          const mid: P = [p[0] + s * l * 0.55, p[1] - l * up * 0.25 + 3];
          a.pen([p, mid, e], 7, { color: a.r() < 0.3 ? blend(c1, '#4f6b45', 0.5) : c1, from: 0.7, to: 0.15, alpha: 0.95 });
          a.pen([p, mid, e], 1.3, { alpha: 0.55 });
          for (let q = 1; q < 4; q++) {
            const f = q / 4;
            const b: P = [p[0] + (e[0] - p[0]) * f, p[1] + (e[1] - p[1]) * f + 1];
            a.pen([b, [b[0] + s * 4, b[1] - 7]], 1.2, { alpha: 0.5, color: '#3f5236' });
          }
        }
    }
    a.pen(m, 1.6, { alpha: 0.7 });
  }
  return a;
}

/** broad wavy leaves on a stem that ends at the surface */
export function pondweed(seed: number, w = 190, h = 520, stems = 3): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < stems; i++) {
    const x = w * (0.36 + (0.28 * (i + 0.5)) / stems);
    const k = i - (stems - 1) / 2;
    const top = h * a.n(0.04, 0.24);
    const m = spline([[x, h], [x + k * 14 + a.n(-10, 10), h * 0.66], [x + k * 26 + a.n(-12, 12), h * 0.34], [x + k * 30, top]], false, 12);
    a.pen(m, 5, { color: '#8b7a45', from: 1, to: 0.5 });
    a.pen(m, 1.6, { alpha: 0.7 });
    let s = 1;
    for (let j = 4; j < m.length; j += 3) {
      const p = m[j]!;
      const t = j / m.length;
      const l = 56 * (1 - t * 0.35) * a.n(0.8, 1.1);
      const e: P = [p[0] + s * l * 0.86, p[1] - l * 0.5];
      const col = a.pick(['#8c9a4d', '#a5a657', '#77894a', '#9c8f4b']);
      blade(a, p, e, 21 * (1 - t * 0.3), s * a.n(-9, 9), col, { rib: true, base: 0.12, to: blend(col, '#5a5a34', 0.45) });
      s = -s;
    }
  }
  return a;
}

export function elodea(seed: number, w = 150, h = 380, stems = 4): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < stems; i++) {
    const x = w * (0.28 + (0.44 * (i + 0.5)) / stems);
    const top = h * a.n(0.05, 0.4);
    const k = i - (stems - 1) / 2;
    const m = spline([[x, h], [x + k * 9 + a.n(-7, 7), h * 0.6], [x + k * 15 + a.n(-9, 9), top]], false, 18);
    a.pen(m, 4, { color: '#5f8150' });
    for (let j = 1; j < m.length; j++) {
      const p = m[j]!;
      const l = 15 * Math.min(1, (1 - j / m.length) * 5 + 0.45);
      for (const s of [-1, 1]) blade(a, p, [p[0] + s * l, p[1] - l * a.n(0.25, 0.75)], 6, s * 2, a.pick(['#7fae6d', '#5f955c', '#98bf7c']), { ink: 0.75, base: 0.5 });
    }
    const e = m[m.length - 1]!;
    for (const s of [-0.7, 0, 0.7]) blade(a, e, [e[0] + s * 12, e[1] - 16], 7, 0, '#a5c988', { ink: 0.75 });
  }
  return a;
}

export function ribbon(seed: number, w = 210, h = 470, n = 13): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1;
    const x = w * (0.5 + k * 0.13);
    const top = h * (0.05 + a.n(0, 0.4) + Math.abs(k) * 0.12);
    const s = k + a.n(-0.4, 0.4);
    blade(a, [x, h], [x + s * w * 0.28, top], a.n(9, 14), s * a.n(6, 34), a.pick(['#7f9f58', '#94b069', '#648a55', '#a9b36a']), { to: '#4d7050', rib: i % 2 === 0, base: 0.7 });
  }
  return a;
}

export function lilypad(seed: number, w = 260, h = 96): Art {
  const a = new Art(w, h, seed);
  const cx = w / 2;
  const cy = h * 0.5;
  const cut = a.n(0.2, 1.1);
  const p: P[] = [];
  for (let i = 0; i <= 44; i++) {
    const t = cut + 0.09 + (i / 44) * (Math.PI * 2 - 0.18);
    const k = 1 + Math.sin(t * 5 + seed) * 0.012;
    p.push([cx + Math.cos(t) * w * 0.47 * k, cy + Math.sin(t) * h * 0.42 * k]);
  }
  p.push([cx + 2, cy + 1]);
  // its thickness under the front edge
  a.body(p.map(([x, y]) => [x, y + 5] as P), '#6d5a45', { to: '#54603a' });
  a.body(p, '#8fae5c', { to: '#5f8a4c', blot: 60, rim: 0.16 });
  a.light(a.blob(cx - w * 0.16, cy - h * 0.12, w * 0.2, h * 0.16), '#cfdc97', { alpha: 0.6, soft: 7 });
  for (let i = 1; i < 14; i++) {
    const t = cut + 0.09 + (i / 14) * (Math.PI * 2 - 0.18);
    a.pen([[cx + 1, cy], [cx + Math.cos(t) * w * 0.25, cy + Math.sin(t) * h * 0.23], [cx + Math.cos(t + 0.03) * w * 0.43, cy + Math.sin(t + 0.03) * h * 0.38]], 1.4, { alpha: 0.45, atop: true });
  }
  a.contour(p, 2.6, { gaps: 0.05, light: 0.8 });
  return a;
}

export function lily(seed: number, color: string, deep: string, w = 150, h = 116): Art {
  const a = new Art(w, h, seed);
  const cx = w / 2;
  const cy = h * 0.7;
  const petal = (an: number, l: number, wd: number, c: string) => {
    const e: P = [cx + Math.sin(an) * l, cy - Math.cos(an) * l * 0.86];
    const nx = Math.cos(an) * wd;
    const ny = Math.sin(an) * wd * 0.86;
    const p = spline([[cx, cy + 6], [cx + (e[0] - cx) * 0.45 - nx, cy + (e[1] - cy) * 0.45 - ny], e, [cx + (e[0] - cx) * 0.45 + nx, cy + (e[1] - cy) * 0.45 + ny]], true, 7);
    a.body(p, c, { to: deep, blot: 22, rim: 0.12, grain: 0.08 });
    a.contour(p, 1.9, { gaps: 0.04 });
    a.pen([[cx + (e[0] - cx) * 0.35, cy + (e[1] - cy) * 0.35], [cx + (e[0] - cx) * 0.8, cy + (e[1] - cy) * 0.8]], 1.1, { alpha: 0.4 });
  };
  for (const an of [-1.35, 1.35, -0.95, 0.95, -0.5, 0.5, 0]) petal(an, 66 - Math.abs(an) * 6, 15, blend(color, deep, 0.25));
  for (const an of [-1.15, 1.15, -0.7, 0.7]) petal(an, 52, 14, color);
  a.body(a.blob(cx, cy - 10, 17, 14), '#f3cf56', { to: '#d99c34', blot: 8 });
  a.marks(a.blob(cx, cy - 10, 17, 14), 16, 9, -Math.PI / 2, 1.4, { color: '#8a5a1e', spread: 0.6 });
  for (const an of [-0.95, 0.95, -0.35, 0.35]) petal(an, 36, 13, color);
  return a;
}

export function fern(seed: number, w = 260, h = 170): Art {
  const a = new Art(w, h, seed);
  for (let i = 0; i < 9; i++) {
    const k = (i / 8) * 2 - 1;
    const e: P = [w * (0.5 + k * 0.46), h * (0.12 + Math.abs(k) * 0.55 + a.n(0, 0.1))];
    const m = spline([[w * 0.5 + k * 8, h], [w * (0.5 + k * 0.16), h * 0.5], [w * (0.5 + k * 0.34), h * (0.2 + Math.abs(k) * 0.22)], e], false, 6);
    for (let j = 3; j < m.length; j++) {
      const p = m[j]!;
      const q = m[j - 1]!;
      const an = Math.atan2(p[1] - q[1], p[0] - q[0]);
      const l = 25 * Math.sin((0.25 + (j / m.length) * 0.75) * Math.PI) + 4;
      for (const s of [-1, 1]) {
        const b = an + s * 1.15;
        a.pen([p, [p[0] + Math.cos(b) * l * 0.6, p[1] + Math.sin(b) * l * 0.6], [p[0] + Math.cos(b - s * 0.3) * l, p[1] + Math.sin(b - s * 0.3) * l]], 7, { color: a.pick(['#7f9f4c', '#95b25c', '#66893f']), from: 0.8, to: 0.15, alpha: 1 });
        a.pen([p, [p[0] + Math.cos(b) * l * 0.6, p[1] + Math.sin(b) * l * 0.6], [p[0] + Math.cos(b - s * 0.3) * l, p[1] + Math.sin(b - s * 0.3) * l]], 1.2, { alpha: 0.5 });
      }
    }
    a.pen(m, 2.4, { alpha: 0.8 });
  }
  return a;
}
