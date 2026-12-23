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

/** Picture as an element for buttons and pages; `h` CSS pixels high. */
export function picture(name: string, h: number, o: { className?: string; flip?: boolean } = {}): HTMLCanvasElement {
  const c = cutOf(name);
  const el = document.createElement('canvas');
  const k = h / c.H;
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  el.width = Math.max(1, Math.round(c.W * k * dpr));
  el.height = Math.max(1, Math.round(h * dpr));
  el.style.width = `${c.W * k}px`;
  el.style.height = `${h}px`;
  el.className = `pic ${o.className ?? ''}`.trim();
  el.setAttribute('aria-hidden', 'true');
  const g = el.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.scale((el.width / c.W) * (o.flip ? -1 : 1), el.height / c.H);
  if (o.flip) g.translate(-c.W, 0);
  void loadSheet(c.sheet).then(() => g.drawImage(images.get(c.sheet)!, c.x, c.y, c.w, c.h, c.ox, c.oy, c.w, c.h));
  return el;
}
