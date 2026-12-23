/** Contact sheet of painted things. ?jen=oak,pine   ?k=0.7 (scale)   ?pod=1 leaves over wood */
import { LIST } from './art/index';

const q = new URLSearchParams(location.search);
const only = q.get('jen')?.split(',');
const k = Number(q.get('k') ?? 1);
const out: Record<string, HTMLCanvasElement> = {};
for (const [name, make] of Object.entries(LIST)) {
  if (only && !only.includes(name)) continue;
  const t0 = performance.now();
  const arts = Object.entries(make());
  if (q.has('pod') && arts.length === 2 && arts[1]![0].endsWith('.leaf')) {
    arts[0]![1].put(arts[1]![1], 0, 0);
    arts.pop();
  }
  for (const [n, a] of arts) {
    const c = a.done();
    out[n] = c;
    c.style.width = `${a.w * k}px`;
    const f = document.createElement('figure');
    const l = document.createElement('figcaption');
    l.textContent = `${n} ${a.w}×${a.h} ${Math.round(performance.now() - t0)} ms`;
    f.append(c, l);
    document.body.append(f);
  }
}
(window as unknown as { out: typeof out; ready: boolean }).out = out;
(window as unknown as { ready: boolean }).ready = true;
