/** The name of the game, written with a brush. `node lab/logo.mjs` saves it. */
import { Art, INK, spline, type P } from './art/brush';
import { bait, float } from './art/things';

await document.fonts.load('900 300px Fr', 'Ryby');
const W = 1130;
const H = 506;
const a = new Art(W, H, 5);
const font = (m: CanvasRenderingContext2D) => {
  m.font = '900 372px Fr';
  m.textBaseline = 'alphabetic';
};
/** every letter sits a little differently */
const LETTERS: [string, number, number, number, string, string][] = [
  ['R', 34, 322, -0.035, '#2f6a63', '#1f4a4c'],
  ['y', 300, 318, 0.03, '#35799a', '#23526f'],
  ['b', 512, 326, -0.02, '#2f6a63', '#1f4a4c'],
  ['y', 740, 316, 0.035, '#35799a', '#23526f'],
];
const draw = (m: CanvasRenderingContext2D, i: number, grow = 0, dx = 0, dy = 0) => {
  const [c, x, y, r] = LETTERS[i]!;
  font(m);
  m.save();
  m.translate(x + dx, y + dy);
  m.rotate(r);
  if (grow > 0) {
    m.lineWidth = grow * 2;
    m.lineJoin = 'round';
    m.strokeStyle = m.fillStyle;
    m.strokeText(c, 0, 0);
  }
  m.fillText(c, 0, 0);
  m.restore();
};
/** the float stands behind the word like an exclamation mark */
const FLOAT = { el: float(211, 'klasik').done(), x: 1022, y: 258, k: 1.75 };
const WORM = { el: bait(201, 'zizala').done(), k: 0.92 };
const line: P[] = spline([[1030, 330], [1036, 352], [1028, 372], [1032, 388]], false, 8);
const bob = (m: CanvasRenderingContext2D, dx = 0, dy = 0) => {
  m.save();
  m.translate(FLOAT.x + dx, FLOAT.y + dy);
  m.rotate(0.1);
  m.drawImage(FLOAT.el, -38 * FLOAT.k, -74 * FLOAT.k, 76 * FLOAT.k, 140 * FLOAT.k);
  m.restore();
  m.drawImage(WORM.el, 1032 - 78 * WORM.k + dx, 380 - 14 * WORM.k + dy, 130 * WORM.k * (WORM.el.width / WORM.el.height), 130 * WORM.k);
};
const halo = (m: CanvasRenderingContext2D, g: number, dx = 0, dy = 0, all = true) => {
  for (let i = 0; i < 4; i++) draw(m, i, g, dx, dy);
  if (!all) return;
  for (let i = 0; i < 28; i++) bob(m, dx + Math.cos(i * 0.2244) * g * 0.8, dy + Math.sin(i * 0.2244) * g * 0.8);
  m.lineWidth = g * 1.6;
  m.strokeStyle = '#000';
  m.lineCap = 'round';
  m.beginPath();
  line.forEach((p, i) => (i ? m.lineTo(p[0] + dx, p[1] + dy) : m.moveTo(p[0] + dx, p[1] + dy)));
  m.stroke();
};
// soft shadow, paper edge, ink edge, paint
a.pour((m) => { m.fillStyle = '#000'; halo(m, 15, 0, 12); }, '#17323a', { rim: 0, soft: 7, alpha: 0.42, grain: 0 });
a.pour((m) => { m.fillStyle = '#000'; halo(m, 16); }, '#fbf4e2', { to: '#f1e4c8', blot: 40, rim: 0.06 });
a.pour((m) => { m.fillStyle = '#000'; halo(m, 5.5, 0, 0, false); }, INK, { rim: 0, grain: 0.1 });
LETTERS.forEach((l, i) => a.pour((m) => { m.fillStyle = '#000'; draw(m, i); }, l[4], { to: l[5], blot: 64, rim: 0.34, grain: 0.24 }));
// light on the upper left, waves of darker paint at the feet
a.pour((m) => {
  m.beginPath();
  for (let i = 0; i < 4; i++) {
    const [c, x, y, r] = LETTERS[i]!;
    m.save();
    font(m);
    m.translate(x, y);
    m.rotate(r);
    m.fillStyle = '#000';
    m.fillText(c, 0, 0);
    m.globalCompositeOperation = 'source-over';
    m.restore();
  }
  m.globalCompositeOperation = 'destination-in';
  m.beginPath();
  m.moveTo(0, 268);
  for (let x = 0; x <= W; x += 20) m.lineTo(x, 262 + Math.sin(x * 0.021) * 15 + Math.sin(x * 0.052) * 5);
  m.lineTo(W, H);
  m.lineTo(0, H);
  m.fill();
}, '#16384a', { rim: 0.3, alpha: 0.5, blot: 30 });
a.pen(Array.from({ length: 60 }, (_, i) => [i * 17, 262 + Math.sin(i * 17 * 0.021) * 15 + Math.sin(i * 17 * 0.052) * 5] as P), 4, { color: '#dff0ee', atop: true, alpha: 0.75, from: 1, to: 1 });
a.light(a.blob(120, 110, 80, 40), '#ffffff', { alpha: 0.22, soft: 14 });
a.light(a.blob(590, 90, 60, 60), '#ffffff', { alpha: 0.2, soft: 14 });
a.pen(line, 3, { color: '#3a4a50', from: 1, to: 1 });
bob(a.c);
const c = a.done();
document.body.append(c);
const w = window as unknown as { out: Record<string, HTMLCanvasElement>; ready: boolean };
w.out = { logo: c };
w.ready = true;
