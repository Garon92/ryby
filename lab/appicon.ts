/** Icon of the app: the float has just moved and somebody golden is looking at the worm. `node lab/appicon.mjs` saves all sizes. */
import { Art, INK, spline, type P } from './art/brush';
import { bait, float } from './art/things';

const N = 512;
const LINE = 196;

function fish(a: Art, x: number, y: number, k: number, turn = 0): void {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (u: number, v: number): P => [x + (u * c - v * s) * k, y + (u * s + v * c) * k];
  const shape = (p: [number, number][]) => spline(p.map(([u, v]) => at(u, v)), true, 9);
  const part = (p: P[], color: string, to: string, w = 5) => {
    a.body(p, color, { to, blot: 44, rim: 0.3 });
    a.contour(p, w, { gaps: 0.05 });
  };
  part(shape([[-142, -6], [-196, -64], [-226, -66], [-204, 0], [-228, 62], [-198, 64], [-142, 14]]), '#d9652f', '#b9472a');
  part(shape([[-84, -52], [-52, -104], [26, -98], [66, -52]]), '#d9652f', '#b9472a');
  part(shape([[-16, 54], [-40, 98], [8, 92], [34, 52]]), '#d9652f', '#b9472a');
  part(shape([[-104, 36], [-132, 72], [-90, 68], [-70, 46]]), '#d9652f', '#b9472a', 4.4);
  const body = shape([[-156, 2], [-112, -40], [-34, -70], [52, -64], [116, -34], [146, 2], [134, 22], [112, 36], [50, 62], [-34, 66], [-112, 40]]);
  a.body(body, '#eda03f', { to: '#dd7f30', blot: 60, rim: 0.32 });
  a.light(shape([[-120, 26], [-30, 34], [60, 30], [122, 14], [112, 38], [50, 62], [-34, 66], [-110, 40]]), '#ffe7ae', { alpha: 0.8, soft: 7 });
  a.glaze(shape([[-150, -4], [-34, -44], [52, -44], [130, -12], [110, -60], [-20, -84], [-120, -50]]), '#a8532a', { alpha: 0.5, soft: 8 });
  // scales
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 9; i++) {
      const u = -116 + i * 19 + (row % 2) * 9.5;
      const v = -36 + row * 19;
      if (u > 44 || Math.abs(v) > 52 - Math.max(0, -u - 40) * 0.42) continue;
      a.pen(spline([at(u - 8, v - 8), at(u + 1, v), at(u - 8, v + 8)], false, 5), 3, { alpha: 0.42, atop: true });
    }
  a.contour(body, 6.4, { gaps: 0.02 });
  a.pen(spline([at(58, -48), at(74, -14), at(66, 24), at(50, 46)], false, 7), 5, { atop: true });
  a.pen(spline([at(146, 4), at(130, 12), at(118, 11)], false, 5), 4.6, { from: 1, atop: true });
  part(shape([[30, 14], [2, 6], [-22, 22], [0, 38], [32, 28]]), '#e2793a', '#c45a2c', 4);
  const [ex, ey] = at(102, -14);
  a.body(a.blob(ex, ey, 16 * k, 16 * k, 0.02), INK, { rim: 0 });
  a.body(a.blob(ex, ey, 12.4 * k, 12.4 * k, 0.02), '#fffaf0', { rim: 0 });
  a.body(a.blob(ex + 3.4 * k, ey - 2 * k, 7.6 * k, 7.8 * k, 0.02), '#211b18', { rim: 0 });
  a.body(a.blob(ex + 6 * k, ey - 5 * k, 2.6 * k, 2.6 * k, 0.02), '#fff', { rim: 0 });
}

/** z < 1 pulls the picture to the middle and lets the background reach the edges (maskable icons are cut to a circle). */
function icon(z: number): HTMLCanvasElement {
  const a = new Art(N, N, 11);
  const m = (v: number) => N / 2 + (v - N / 2) * z;
  const line = m(LINE);
  const wave = (x: number, up = 0) => line + up + Math.sin(x * 0.021 + 0.6) * 7 + Math.sin(x * 0.048) * 2.5;
  const top: P[] = Array.from({ length: 44 }, (_, i) => [-10 + i * 12.4, wave(-10 + i * 12.4)] as P);
  a.body([[-10, -10], [N + 10, -10], [N + 10, N + 10], [-10, N + 10]], '#bcdcdf', { to: '#e9efdf', blot: 120, rim: 0, grain: 0.2 });
  a.body(spline([[-10, line - 40], [90, line - 66], [210, line - 44], [330, line - 72], [450, line - 50], [N + 10, line - 62], [N + 10, line + 60], [-10, line + 60]], true, 9), '#9dbb7c', { to: '#7fa268', blot: 60, rim: 0.2 });
  a.body([...top, [N + 10, N + 10], [-10, N + 10]], '#3f8f8c', { to: '#2c7277', blot: 130, rim: 0.12 });
  a.glaze([[-10, m(330)], [N + 10, m(300)], [N + 10, N + 10], [-10, N + 10]], '#1f5560', { alpha: 0.7, soft: 44, blot: 400 });
  for (const [x, w] of [[60, 34], [190, 22], [400, 40]] as const) a.light([[m(x), line + 6], [m(x) + w, line + 6], [m(x) + w - 60, N], [m(x) - 90, N]], '#d8f2e4', { alpha: 0.26, soft: 9 });
  a.pen(top.map(([x, y]) => [x, y + 7] as P), 6, { color: '#e9f7ef', from: 1, to: 1, alpha: 0.9 });
  a.pen(top, 5, { from: 1, to: 1 });
  // line to the rod, line to the worm
  a.pen(spline([[m(322), m(66)], [m(380), m(20)], [m(560), m(-60)]], false, 8), 3.6, { from: 1, to: 1 });
  const wx = m(330);
  a.pen(spline([[wx - 10, m(250)], [wx + 2, m(300)], [wx + 4, m(340)]], false, 6), 3, { color: '#e9f1ea', from: 1, to: 1 });
  const c = a.c;
  const worm = bait(201, 'zizala').done();
  const wk = 0.92 * z;
  c.drawImage(worm, wx - 78 * wk + 4, m(332), worm.width * wk, worm.height * wk);
  fish(a, m(180), m(374), 0.94 * z, -0.13);
  // the float: half of it is under water
  const f = float(211, 'klasik').el;
  const fk = 2.6 * z;
  const own = new Art(N, N, 3);
  own.c.translate(m(318), m(188));
  own.c.rotate(0.16);
  own.c.drawImage(f, -38 * fk, -74 * fk, 76 * fk, 140 * fk);
  own.c.rotate(-0.16);
  own.c.translate(-m(318), -m(188));
  own.c.globalCompositeOperation = 'source-atop';
  own.c.globalAlpha = 0.42;
  own.c.fillStyle = '#2f7f80';
  own.c.beginPath();
  for (let x = m(230); x <= m(410); x += 6) own.c.lineTo(x, wave(x, 5));
  own.c.lineTo(m(410), N);
  own.c.lineTo(m(230), N);
  own.c.fill();
  a.put(own, 0, 0);
  const near = top.filter(([x]) => x > m(236) && x < m(400));
  a.pen(near.map(([x, y]) => [x, y + 7] as P), 6, { color: '#e9f7ef', from: 0.2, to: 0.2, alpha: 0.9 });
  a.pen(near, 5, { from: 0.3, to: 0.3 });
  // drops
  for (const [x, y, r] of [[226, 142, 10], [208, 106, 7], [414, 138, 9], [434, 104, 6.5]] as const) {
    a.body(a.blob(m(x), m(y), (r + 2.4) * z, (r + 2.4) * 1.2 * z, 0.03), INK, { rim: 0 });
    a.body(a.blob(m(x), m(y), r * z, r * 1.2 * z, 0.03), '#f2fbf7', { rim: 0 });
  }
  return a.done();
}

const out = { any: icon(1), mask: icon(0.79) };
document.body.append(out.any, out.mask);
const w = window as unknown as { out: typeof out; ready: boolean };
w.out = out;
w.ready = true;
