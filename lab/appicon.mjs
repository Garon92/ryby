// node lab/appicon.mjs   – paints the icons of the app into public/ (needs the dev server and ImageMagick)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4792/ryby/lab/appicon.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext();
const p = await ctx.newPage();
await p.goto(url);
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const dir = mkdtempSync(join(tmpdir(), 'ryby-appicon-'));
for (const k of ['any', 'mask']) writeFileSync(join(dir, `${k}.png`), Buffer.from((await p.evaluate(`window.out.${k}.toDataURL('image/png')`)).split(',')[1], 'base64'));
await ctx.close();
await b.close();
const save = (from, size, to, round) =>
  execFileSync('magick', [
    join(dir, `${from}.png`),
    ...(round ? ['(', '-size', '512x512', 'xc:none', '-fill', 'white', '-draw', 'roundrectangle 0,0 511,511 116,116', ')', '-compose', 'DstIn', '-composite'] : []),
    '-filter', 'Lanczos', '-resize', `${size}x${size}`, '+dither', '-colors', '200', '-strip', '-define', 'png:compression-level=9', '-define', 'png:compression-filter=5', `public/${to}`,
  ]);
save('any', 192, 'pwa-192.png', true);
save('any', 512, 'pwa-512.png', true);
save('mask', 512, 'pwa-maskable-512.png');
save('any', 180, 'apple-touch-icon.png');
rmSync(dir, { recursive: true });
