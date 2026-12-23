/** Sheets of painted things; the one with winter is fetched only when it snows. The scene uses them as textures, the rest of the game cuts pictures out of them. */
import * as THREE from 'three';
import DATA from '../data/atlas.json';

export type Sheet = 'land' | 'deep' | 'folk' | 'zima';

export interface Cut {
  sheet: Sheet;
  /** place on the sheet, pixels */
  x: number;
  y: number;
  w: number;
  h: number;
  /** whole picture before the empty edges were cut off, and where the rest lies in it */
  W: number;
  H: number;
  ox: number;
  oy: number;
}

const cuts = new Map<string, Cut>();
const size = {} as Record<Sheet, { w: number; h: number }>;
for (const [sheet, d] of Object.entries(DATA as Record<string, { w: number; h: number; r: Record<string, number[]> }>)) {
  size[sheet as Sheet] = { w: d.w, h: d.h };
  for (const [n, r] of Object.entries(d.r)) cuts.set(n, { sheet: sheet as Sheet, x: r[0]!, y: r[1]!, w: r[2]!, h: r[3]!, W: r[4]!, H: r[5]!, ox: r[6]!, oy: r[7]! });
}

export function cutOf(name: string): Cut {
  const c = cuts.get(name);
  if (!c) throw new Error(`no picture ${name}`);
  return c;
}
export const sheetSize = (s: Sheet): { w: number; h: number } => size[s];

const images = new Map<Sheet, HTMLImageElement>();
const textures = new Map<Sheet, THREE.Texture>();
const ready = new Map<Sheet, Promise<void>>();

function loadSheet(s: Sheet): Promise<void> {
  let p = ready.get(s);
  if (!p) {
    p = (async () => {
      const i = new Image();
      i.src = `${import.meta.env.BASE_URL}art/${s}.webp`;
      await i.decode();
      images.set(s, i);
      const t = new THREE.Texture(i);
      t.colorSpace = THREE.NoColorSpace;
      t.premultiplyAlpha = true;
      t.anisotropy = 4;
      t.userData.shared = true;
      t.needsUpdate = true;
      textures.set(s, t);
    })();
    // a failed download may be tried again
    p.catch(() => ready.delete(s));
    ready.set(s, p);
  }
  return p;
}

export async function loadSheets(winter = false): Promise<void> {
  await Promise.all((['land', 'deep', 'folk', ...(winter ? ['zima'] : [])] as Sheet[]).map(loadSheet));
}

export function sheetTexture(s: Sheet): THREE.Texture {
  const t = textures.get(s);
  if (!t) throw new Error('sheets are not loaded');
  return t;
}

interface PictureOptions {
  className?: string;
  flip?: boolean;
}

/** Several pictures as one element; each has its place in pixels of the sheet, empty edges are cut off. */
export function collage(parts: { name: string; x: number; y: number }[], h: number, o: PictureOptions = {}): HTMLCanvasElement {
  const all = parts.map((p) => ({ c: cutOf(p.name), x: p.x, y: p.y }));
  return draw(
    all.map((p) => ({ c: p.c, x: p.x + p.c.ox, y: p.y + p.c.oy })),
    [Math.min(...all.map((p) => p.x + p.c.ox)), Math.min(...all.map((p) => p.y + p.c.oy)), Math.max(...all.map((p) => p.x + p.c.ox + p.c.w)), Math.max(...all.map((p) => p.y + p.c.oy + p.c.h))],
    h,
    o,
  );
}

/** Picture as an element for buttons and pages; `h` CSS pixels high. */
export function picture(name: string, h: number, o: PictureOptions = {}): HTMLCanvasElement {
  const c = cutOf(name);
  return draw([{ c, x: c.ox, y: c.oy }], [0, 0, c.W, c.H], h, o);
}

function draw(parts: { c: Cut; x: number; y: number }[], [x0, y0, x1, y1]: [number, number, number, number], h: number, o: PictureOptions): HTMLCanvasElement {
  const el = document.createElement('canvas');
  const [W, H] = [x1 - x0, y1 - y0];
  const k = h / H;
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  el.width = Math.max(1, Math.round(W * k * dpr));
  el.height = Math.max(1, Math.round(h * dpr));
  el.style.width = `${W * k}px`;
  el.style.height = `${h}px`;
  el.className = `pic ${o.className ?? ''}`.trim();
  el.setAttribute('aria-hidden', 'true');
  const g = el.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.scale((el.width / W) * (o.flip ? -1 : 1), el.height / H);
  g.translate(o.flip ? -x1 : -x0, -y0);
  void Promise.all([...new Set(parts.map((p) => p.c.sheet))].map(loadSheet)).then(
    () => parts.forEach(({ c, x, y }) => g.drawImage(images.get(c.sheet)!, c.x, c.y, c.w, c.h, x, y, c.w, c.h)),
    () => undefined,
  );
  return el;
}
