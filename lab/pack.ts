/** Paints everything and lays it out on four sheets. `node lab/pack.mjs` saves them. */
import { LIST } from './art/index';

const SHEETS: Record<string, { w: number; from: string[] }> = {
  land: { w: 2048, from: ['oak', 'willow', 'birch', 'poplar', 'spruce', 'pine', 'bush', 'orchard', 'cattail', 'reed', 'grass', 'iris', 'fern', 'lilypad', 'lily', 'church', 'house', 'cottage', 'mill', 'bridge', 'dam', 'haystack', 'fence', 'shrine', 'heron', 'vodnik'] },
  deep: { w: 2048, from: ['milfoil', 'pondweed', 'elodea', 'ribbon', 'stone', 'pebbles', 'log', 'stump', 'snag', 'mussel', 'crayfish', 'chapel', 'ruin', 'well', 'signpost', 'pier', 'boat', 'fry', 'junk'] },
  folk: { w: 1536, from: ['kluk', 'holka', 'deda', 'babicka', 'hats', 'cat', 'duck', 'kingfisher', 'dragonfly', 'frog', 'swallow', 'butterfly', 'bucket', 'baits', 'floats', 'icons', 'scale'] },
  zima: { w: 1536, from: ['bare', 'winter'] },
};
const PAD = 12;

interface Item { n: string; c: HTMLCanvasElement; W: number; H: number; ox: number; oy: number; w: number; h: number; x: number; y: number }

function trim(n: string, c: HTMLCanvasElement): Item {
  const g = c.getContext('2d')!;
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let [x0, y0, x1, y1] = [c.width, c.height, 0, 0];
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (d[(y * c.width + x) * 4 + 3]! > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { n, c, W: c.width, H: c.height, ox: x0, oy: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, x: 0, y: 0 };
}

/** skyline: put every picture as low as it goes */
function lay(items: Item[], width: number): number {
  const line = [{ x: 0, y: 0, w: width }];
  let high = 0;
  for (const it of items.slice().sort((a, b) => b.h - a.h || b.w - a.w)) {
    const w = it.w + PAD;
    const h = it.h + PAD;
    let best = { y: Infinity, i: -1, x: 0 };
    for (let i = 0; i < line.length; i++) {
      if (line[i]!.x + w > width) continue;
      let y = 0;
      let left = w;
      for (let j = i; left > 0; j++) {
        y = Math.max(y, line[j]!.y);
        left -= line[j]!.w;
      }
      if (y < best.y) best = { y, i, x: line[i]!.x };
    }
    it.x = best.x;
    it.y = best.y;
    const top = best.y + h;
    high = Math.max(high, top);
    const seg = { x: best.x, y: top, w };
    let k = best.i;
    line.splice(k, 0, seg);
    k++;
    let over = w;
    while (over > 0 && line[k]) {
      const s = line[k]!;
      if (s.w <= over) {
        over -= s.w;
        line.splice(k, 1);
      } else {
        s.x += over;
        s.w -= over;
        over = 0;
      }
    }
    for (let i = 0; i + 1 < line.length; i++)
      if (line[i]!.y === line[i + 1]!.y) {
        line[i]!.w += line[i + 1]!.w;
        line.splice(i + 1, 1);
        i--;
      }
  }
  return high;
}

const result: Record<string, { url: string; w: number; h: number; rects: Record<string, number[]> }> = {};
for (const [name, s] of Object.entries(SHEETS)) {
  const items: Item[] = [];
  for (const key of s.from) for (const [n, a] of Object.entries(LIST[key]!())) items.push(trim(n, a.done()));
  const h = Math.ceil(lay(items, s.w) / 4) * 4;
  const c = document.createElement('canvas');
  c.width = s.w;
  c.height = h;
  const g = c.getContext('2d')!;
  const rects: Record<string, number[]> = {};
  for (const i of items) {
    g.drawImage(i.c, i.ox, i.oy, i.w, i.h, i.x + PAD / 2, i.y + PAD / 2, i.w, i.h);
    // place on the sheet, size, then the untrimmed picture and where this lies in it
    rects[i.n] = [i.x + PAD / 2, i.y + PAD / 2, i.w, i.h, i.W, i.H, i.ox, i.oy];
  }
  result[name] = { url: c.toDataURL('image/png'), w: s.w, h, rects };
  document.body.append(`${name} ${s.w}×${h}, ${items.length}`, c);
}
const w = window as unknown as { sheets: typeof result; ready: boolean };
w.sheets = result;
w.ready = true;
