// node lab/logo.mjs   – saves the painted name to public/logo.webp (needs the dev server and cwebp)
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const url = process.env.LAB ?? 'http://localhost:4792/ryby/lab/logo.html';
const b = process.env.WS ? await chromium.connect(readFileSync(process.env.WS, 'utf8').trim()) : await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
const p = await ctx.newPage();
await p.goto(url);
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const { png, w, h } = await p.evaluate('({ png: window.out.logo.toDataURL("image/png"), w: window.out.logo.width, h: window.out.logo.height })');
writeFileSync('public/logo.png', Buffer.from(png.split(',')[1], 'base64'));
execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '90', '-m', '6', '-resize', '1130', '0', 'public/logo.png', '-o', 'public/logo.webp']);
rmSync('public/logo.png');
console.log(`${w}×${h}`, `${Math.round(readFileSync('public/logo.webp').length / 1024)} KB`);
await ctx.close();
await b.close();
