// node lab/pack.mjs   – paints the sheets in Chrome and saves public/art/*.webp + src/data/atlas.json (needs the dev server and cwebp)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4792/ryby/lab/pack.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log(String(e)));
await p.goto(url);
await p.waitForFunction('window.ready', null, { timeout: 120000 });
const sheets = await p.evaluate('window.sheets');
mkdirSync('public/art', { recursive: true });
const out = {};
for (const [n, s] of Object.entries(sheets)) {
  const png = `public/art/${n}.png`;
  writeFileSync(png, Buffer.from(s.url.split(',')[1], 'base64'));
  execFileSync('cwebp', ['-quiet', '-q', '80', '-alpha_q', '85', '-m', '6', '-sharp_yuv', png, '-o', `public/art/${n}.webp`]);
  rmSync(png);
  out[n] = { w: s.w, h: s.h, r: s.rects };
  console.log(n, `${s.w}×${s.h}`, Object.keys(s.rects).length, `${Math.round(readFileSync(`public/art/${n}.webp`).length / 1024)} KB`);
}
writeFileSync('src/data/atlas.json', JSON.stringify(out));
await ctx.close();
await b.close();
