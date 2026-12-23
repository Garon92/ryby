/** Change of the picture: the old one gets wet and drops eat holes in it until the new one is all there is. */
import { h } from '../kit/dom';

const PAPER = '#f3ead6';

/** one drop with a ragged edge; the ring around it is water pushed aside */
function drop(): { hole: HTMLCanvasElement; rim: HTMLCanvasElement } {
  const n = 220;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    return c;
  };
  const wave = Array.from({ length: 5 }, (_, k) => [k + 2, Math.random() * 6.3, (0.1 / (k + 1)) * (0.6 + Math.random())] as const);
  const path = (g: CanvasRenderingContext2D, r: number) => {
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const q = r * wave.reduce((s, [f, p, w]) => s + Math.sin(a * f + p) * w, 0.86);
      g.lineTo(n / 2 + Math.cos(a) * q, n / 2 + Math.sin(a) * q);
    }
  };
  const hole = make();
  const a = hole.getContext('2d')!;
  a.filter = 'blur(2px)';
  path(a, n / 2 - 6);
  a.fill();
  const rim = make();
  const b = rim.getContext('2d')!;
  b.filter = 'blur(2.5px)';
  b.lineWidth = 9;
  b.strokeStyle = 'rgb(255 255 255 / 0.75)';
  path(b, n / 2 - 5);
  b.stroke();
  return { hole, rim };
}

export class Veil {
  readonly el = h('canvas', { class: 'veil', 'aria-hidden': 'true' });
  private sprites: ReturnType<typeof drop>[] = [];
  private run = 0;

  /** Covers everything with the given picture, or with empty paper. */
  cover(from: HTMLCanvasElement | null): void {
    this.run++;
    const w = innerWidth;
    const k = Math.min(1, 760 / w);
    this.el.width = Math.max(2, Math.round(w * k));
    this.el.height = Math.max(2, Math.round(innerHeight * k));
    const g = this.el.getContext('2d')!;
    if (from) g.drawImage(from, 0, 0, this.el.width, this.el.height);
    else {
      g.fillStyle = PAPER;
      g.fillRect(0, 0, this.el.width, this.el.height);
    }
    this.el.classList.add('is-on');
  }

  /** The drops fall; `x`, `y` (0 … 1) is where the first one lands. */
  open(calm: boolean, x = 0.5, y = 0.45, ms = 900): Promise<void> {
    const job = ++this.run;
    const { el } = this;
    if (calm) {
      el.classList.remove('is-on');
      return Promise.resolve();
    }
    if (!this.sprites.length) this.sprites = [drop(), drop(), drop()];
    const g = el.getContext('2d')!;
    const [w, hgt] = [el.width, el.height];
    const size = Math.hypot(w, hgt);
    const drops = Array.from({ length: 11 }, (_, i) => ({
      x: i ? Math.random() * w : x * w,
      y: i ? Math.random() * hgt : y * hgt,
      at: i ? 0.05 + (i / 11) * 0.4 : 0,
      r: size * (i ? 0.32 + Math.random() * 0.2 : 0.62),
      s: this.sprites[i % 3]!,
      a: Math.random() * 6.3,
    }));
    return new Promise((done) => {
      let t0 = 0;
      const step = (now: number) => {
        if (job !== this.run) return done();
        t0 ||= now;
        const t = (now - t0) / ms;
        const put = (img: HTMLCanvasElement, d: (typeof drops)[number], r: number) => {
          g.save();
          g.translate(d.x, d.y);
          g.rotate(d.a);
          g.drawImage(img, -r, -r, r * 2, r * 2);
          g.restore();
        };
        for (const d of drops) {
          const q = (t - d.at) / (1 - d.at);
          if (q <= 0) continue;
          const r = d.r * (1 - (1 - Math.min(1, q)) ** 2.4);
          g.globalCompositeOperation = 'source-atop';
          g.globalAlpha = 0.5;
          put(d.s.rim, d, r * 1.05);
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'destination-out';
          put(d.s.hole, d, r);
        }
        if (t < 1) {
          el.style.opacity = t > 0.7 ? String((1 - t) / 0.3) : '';
          requestAnimationFrame(step);
        } else {
          g.globalCompositeOperation = 'source-over';
          el.classList.remove('is-on');
          el.style.opacity = '';
          done();
        }
      };
      requestAnimationFrame(step);
    });
  }
}
