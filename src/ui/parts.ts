/** Small pieces pages are put together from: pictures, stamps, scales, pencil drawings of fish nobody has caught yet. */
import type { LocationId, Species } from '../data/species';
import type { HatId, WhoId } from '../data/tackle';
import { plural } from '../kit/cz';
import { h } from '../kit/dom';
import { collage, picture } from '../scene/atlas';
import { pictureOf, shapeOf, thumbOf } from '../scene/fishmesh';

export { picture };

export const cm = (v: number): string => `${v.toLocaleString('cs-CZ', { maximumFractionDigits: v < 20 ? 1 : 0 })} cm`;
export const scalesWord = (n: number): string => plural(n, 'šupina', 'šupiny', 'šupin');
export const day = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? `${d}. ${m}. ${y}` : '';
};

/** `12 (picture of a scale)` */
export const price = (n: number, o: { plus?: boolean } = {}): HTMLElement => h('span', { class: 'price', 'aria-label': `${n} ${scalesWord(n)}` }, `${o.plus ? '+' : ''}${n}`, picture('scale', 18));

export const stamp = (text: string, tone: 'red' | 'green' | 'blue' = 'red', cls = ''): HTMLElement => h('span', { class: `stamp stamp--${tone} ${cls}` }, h('span', null, text));

// ---------------------------------------------------------------- paper

/** Grain of the paper, made once and shared by the whole style sheet. */
export function paperGrain(): void {
  const n = 220;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const img = g.createImageData(n, n);
  const cell = (k: number) => {
    const v = Array.from({ length: k * k }, () => Math.random());
    return (x: number, y: number) => {
      const fx = (x / n) * k;
      const fy = (y / n) * k;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const s = (t: number) => t * t * (3 - 2 * t);
      const at = (i: number, j: number) => v[((j + k) % k) * k + ((i + k) % k)]!;
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * s(fx - x0);
      const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * s(fx - x0);
      return a + (b - a) * s(fy - y0);
    };
  };
  const [big, mid, small] = [cell(5), cell(22), cell(90)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const v = (big(x, y) - 0.5) * 0.5 + (mid(x, y) - 0.5) * 0.35 + (small(x, y) - 0.5) * 0.5;
      const dark = v < 0;
      img.data[i] = dark ? 120 : 255;
      img.data[i + 1] = dark ? 88 : 252;
      img.data[i + 2] = dark ? 40 : 240;
      img.data[i + 3] = Math.min(255, Math.abs(v) * (dark ? 62 : 90));
    }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgb(110 80 40 / 0.07)';
  for (let i = 0; i < 26; i++) {
    const [x, y, a] = [Math.random() * n, Math.random() * n, Math.random() * 6.3];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5, x + Math.cos(a + 0.5) * 11, y + Math.sin(a + 0.5) * 11);
    g.stroke();
  }
  c.toBlob((b) => b && document.documentElement.style.setProperty('--grain', `url("${URL.createObjectURL(b)}")`));
}

// ---------------------------------------------------------------- fish on paper

const cache = new Map<string, Promise<HTMLImageElement>>();
function image(src: string): Promise<HTMLImageElement> {
  let p = cache.get(src);
  if (!p) {
    p = (async () => {
      const i = new Image();
      i.src = src;
      await i.decode();
      return i;
    })();
    p.catch(() => cache.delete(src));
    cache.set(src, p);
  }
  return p;
}

/** A pencil drawing: light and shade thrown away, only the lines stay. */
function pencil(i: HTMLImageElement, w: number, hgt: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hgt;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(i, 0, 0, w, hgt);
  const a = g.getImageData(0, 0, w, hgt);
  g.clearRect(0, 0, w, hgt);
  g.filter = `blur(${Math.max(1.2, w / 150)}px)`;
  g.drawImage(i, 0, 0, w, hgt);
  g.filter = 'none';
  const b = g.getImageData(0, 0, w, hgt).data;
  const d = a.data;
  const lum = (v: Uint8ClampedArray, k: number) => v[k]! * 0.3 + v[k + 1]! * 0.59 + v[k + 2]! * 0.11;
  for (let k = 0; k < d.length; k += 4) {
    const alpha = d[k + 3]! / 255;
    const near = b[k + 3]! / 255;
    // lines inside, an outline where the fish ends
    const line = Math.min(1, Math.max(0, (lum(b, k) - lum(d, k)) / 34));
    const edge = alpha > 0.4 ? Math.max(0, 1 - near) * 2.4 : 0;
    const tone = (1 - lum(d, k) / 255) * 0.2;
    d[k] = 92;
    d[k + 1] = 84;
    d[k + 2] = 80;
    d[k + 3] = Math.min(1, Math.max(line * 0.85, edge) + tone) * alpha * 215;
  }
  g.putImageData(a, 0, 0);
  return c;
}

/** Picture of a fish; those not caught yet are only pencilled. `big` is for a page, otherwise a thumbnail. */
export function fishPic(sp: Species, o: { known: boolean; big?: boolean; /** shown at once, not in a long list */ now?: boolean; className?: string; label?: string }): HTMLElement {
  const box = h('span', { class: `fish ${o.known ? 'is-known' : 'is-sketch'} ${o.className ?? ''}`, role: 'img', 'aria-label': o.label ?? (o.known ? sp.name : 'Ryba, kterou ještě nemáš') });
  const src = o.big ? pictureOf(sp.id) : thumbOf(sp.id);
  const ratio = 1 / Math.max(0.18, shapeOf(sp.id)?.a ?? 0.45);
  box.style.setProperty('--ratio', String(ratio));
  if (o.known) {
    const i = h('img', { src, alt: '', loading: o.big || o.now ? 'eager' : 'lazy', decoding: 'async', draggable: 'false' });
    box.append(i);
  } else
    void image(src).then(
      (i) => {
        const w = o.big ? Math.min(704, i.naturalWidth) : i.naturalWidth;
        box.append(pencil(i, w, Math.round((w * i.naturalHeight) / i.naturalWidth)));
      },
      () => undefined,
    );
  return box;
}

/** The picture a new page opens with: pencil that fills with colour. */
export function inking(sp: Species): HTMLElement {
  const box = fishPic(sp, { known: false, big: true, className: 'is-inking', label: sp.name });
  const i = h('img', { src: pictureOf(sp.id), alt: '', class: 'ink', draggable: 'false' });
  box.append(i);
  return box;
}

// ---------------------------------------------------------------- people

/** Head with a hat, for the race board and the shop. */
export function portrait(who: WhoId, hat: HatId | string, size: number, mood: 'calm' | 'happy' | 'wow' = 'calm'): HTMLElement {
  const box = h('span', { class: 'portrait', 'aria-hidden': 'true' });
  box.style.setProperty('--s', `${size}px`);
  const head = picture(`${who}.${mood}`, size * 0.92);
  box.append(head);
  if (hat !== 'zadna') {
    const el = picture(`hat.${hat}`, size * 0.82);
    el.classList.add('portrait__hat');
    box.append(el);
  }
  return box;
}

/** Mourek sitting; the same pieces and joints as by the water (see Cat in puppet.ts). */
export const catPic = (size: number, mood: 'calm' | 'alert' | 'sleep' = 'calm', flip = false): HTMLCanvasElement =>
  collage(
    [
      { name: 'cat.tail', x: -136, y: -120 },
      { name: 'cat.body', x: -62, y: -142 },
      { name: `cat.${mood}`, x: -22, y: -176 },
    ],
    size,
    { flip, className: 'cat' },
  );

const PLACE: Record<LocationId, string> = {
  rybnik: '<path d="M3 13.5c2.2-1.6 4.4-1.6 6.6 0s4.4 1.6 6.6 0 3.3-1.5 4.8-.9"/><path d="M3 18c2.2-1.6 4.4-1.6 6.6 0s4.4 1.6 6.6 0 3.3-1.5 4.8-.9"/><path d="M8 10V4.5M8 4.5c-1.2 0-1.6 1-1.6 2.2S7 9 8 9s1.6-1.1 1.6-2.3S9.2 4.5 8 4.5ZM15 10.5 17.5 5"/>',
  reka: '<path d="M3 9.5h18M5 9.5V15M19 9.5V15M8.5 15a3.5 3.5 0 0 1 7 0"/><path d="M3 18.5c2.2-1.6 4.4-1.6 6.6 0s4.4 1.6 6.6 0 3.3-1.5 4.8-.9"/>',
  potok: '<path d="m3 11 5-6 3.5 4L14 6l7 6"/><path d="M12 12c-3 2 1 3-2 5s-1 2.5-3 3.5M16 13c-2 2 1.5 3.5-1 5.5s-.5 1.5-1.5 2.5"/>',
  prehrada: '<path d="M4 14h16l-2.5 4.5h-11L4 14Z"/><path d="M12 14V4l5.5 7.5H12"/><path d="M3 21c2.2-1.2 4.4-1.2 6.6 0s4.4 1.2 6.6 0 3.3-1.1 4.8-.7"/>',
};
const line = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const waterIcon = (id: LocationId): HTMLElement => h('span', { class: 'glyph', html: line(PLACE[id]) });

export const GLYPH = {
  jasno: line('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  mraky: line('<path d="M7 18.5h10a4 4 0 0 0 .6-7.95A5.8 5.8 0 0 0 6.5 9.7 4.45 4.45 0 0 0 7 18.5Z"/>'),
  dest: line('<path d="M7 14.5h10a3.8 3.8 0 0 0 .6-7.55A5.6 5.6 0 0 0 6.7 6 4.3 4.3 0 0 0 7 14.5Z"/><path d="m8.5 17.5-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>'),
  mlha: line('<path d="M4 7.5h12M7 11.5h13M4 15.5h14M8 19.5h9"/>'),
  snih: line('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'),
  rano: line('<path d="M3 18.5h18M6.5 18.5a5.5 5.5 0 0 1 11 0M12 4v4.5M9.8 6 12 3.8 14.2 6M4.3 11.3l1.5 1.3M19.7 11.3l-1.5 1.3"/>'),
  den: line('<circle cx="12" cy="12" r="4.4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  vecer: line('<path d="M3 18.5h18M6.5 18.5a5.5 5.5 0 0 1 11 0M12 3.5V8M9.8 5.8 12 8l2.2-2.2M4.3 11.3l1.5 1.3M19.7 11.3l-1.5 1.3"/>'),
  noc: line('<path d="M19.5 14.2A8 8 0 0 1 9.3 4.5a8 8 0 1 0 10.2 9.7Z"/><path d="M16.5 4.5v3M15 6h3"/>'),
  jeden: line('<circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>'),
  dva: line('<circle cx="8.5" cy="8.5" r="3.2"/><path d="M2.8 19.5a5.8 5.8 0 0 1 11.4 0"/><path d="M15.3 5.7a3.2 3.2 0 1 1 .8 6.2M17 14.3a5.8 5.8 0 0 1 4.2 5.2"/>'),
  ryba: line('<path d="M3 12c2.6-4 6-5.6 9.4-5.6 3 0 5 1.6 6.4 3.4L22 7.5v9l-3.2-2.3c-1.4 1.8-3.4 3.4-6.4 3.4C9 17.6 5.600 16 3 12Z"/><path d="M7.600 11v.1"/>'),
  truhla: line('<path d="M4 11V8.500A3.500 3.500 0 0 1 7.500 5h9A3.500 3.500 0 0 1 20 8.500V11M4 11h16v8H4ZM10.200 11v2.600h3.600V11"/>'),
  read: line('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>'),
  hand: line('<path d="M9 12V5.5a1.6 1.6 0 0 1 3.2 0V11l5 1.2c1.3.3 2 1.2 1.8 2.5l-.7 3.8c-.3 1.5-1.2 2.3-2.7 2.3h-3.5c-1.2 0-2-.4-2.7-1.3L5.5 14.8c-.6-.9-.3-1.9.5-2.3.7-.4 1.5-.2 2.1.4L9 13.7"/>'),
} as const;
export const glyph = (n: keyof typeof GLYPH): HTMLElement => h('span', { class: 'glyph', html: GLYPH[n] });

/** `<kbd>`-like picture of a key. */
export const key = (k: string): string => `<kbd>${k}</kbd>`;
