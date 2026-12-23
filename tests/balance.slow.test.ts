import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { fightOnce, play, type BotOptions } from './bot';

const lines: string[] = [];
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const row = (name: string, o: BotOptions, n = 6): void => {
  let got = 0, bites = 0, snap = 0, slip = 0, miss = 0, early = 0, junk = 0;
  const waits: number[] = [], fights: number[] = [], cms: number[] = [];
  const kinds = new Set<string>();
  const rar = [0, 0, 0, 0, 0, 0];
  for (let s = 1; s <= n; s++) {
    const r = play({ seconds: 300, ...o, seed: s * 77 });
    const fish = r.got.filter((g) => !g.junk);
    junk += r.got.length - fish.length;
    got += fish.length; bites += r.bites; snap += r.lost.snap; slip += r.lost.slip; miss += r.lost.miss; early += r.lost.early;
    waits.push(...r.waits); fights.push(...r.fights); cms.push(...fish.map((f) => f.cm));
    for (const f of fish) { kinds.add(f.sp.id); rar[f.sp.rarity]!++; }
  }
  const min = n * ((o.seconds ?? 300) / 60);
  const f = (v: number, d = 1) => v.toFixed(d).padStart(5);
  lines.push(`${name.padEnd(34)} ryb/min ${f(got / min, 2)} záběrů/min ${f(bites / min, 2)} čeká ${f(avg(waits))}s boj ${f(avg(fights))}s cm ${f(avg(cms), 0)} druhů ${String(kinds.size).padStart(2)} | prask ${snap} vyvlek ${slip} pozdě ${miss} krám ${junk} | vzácnost ${rar.slice(1).join('/')}`);
};
/** the same fish again and again on one rod */
function duel(name: string, o: { rod: 'liskovy' | 'bambus' | 'teleskop' | 'zavodni' | 'sumcar'; id: string; cm: number; level?: 'lehka' | 'normalni' | 'tezka'; careful?: number }): void {
  let won = 0, snap = 0, slip = 0;
  const time: number[] = [];
  for (let s = 1; s <= 40; s++) {
    const r = fightOnce({ ...o, seed: s * 13 });
    if (r.end === 'land') { won++; time.push(r.time); } else if (r.end === 'snap') snap++; else slip++;
  }
  lines.push(`${name.padEnd(46)} vytažené ${String(won).padStart(2)}/40 prask ${String(snap).padStart(2)} vyvlek ${String(slip).padStart(2)} boj ${avg(time).toFixed(1)}s (${Math.min(...time).toFixed(1)}–${Math.max(...time).toFixed(1)})`);
}
test('souboje', () => {
  for (const [id, cm] of [['plotice_obecna', 20], ['okoun_ricni', 28], ['pstruh_obecny_potocni', 32], ['cejn_velky', 45], ['kapr_obecny', 55], ['stika_obecna', 80], ['kapr_obecny', 90], ['sumec_velky', 140], ['sumec_velky', 220]] as const)
    for (const rod of ['liskovy', 'teleskop', 'sumcar'] as const) {
      duel(`${id} ${cm} ${rod}`, { rod, id, cm });
      duel(`   jen drží`, { rod, id, cm, careful: 9 });
      if (rod === 'liskovy') duel(`   lehká, jen drží`, { rod, id, cm, careful: 9, level: 'lehka' });
      if (rod === 'teleskop') duel(`   těžká`, { rod, id, cm, level: 'tezka' });
    }
  if (process.env.OUT) writeFileSync(process.env.OUT + '.duel', lines.join('\n') + '\n');
  else console.log(lines.join('\n'));
  lines.length = 0;
}, 600000);
test('bilance', () => {
  for (const place of ['rybnik', 'reka', 'potok', 'prehrada'] as const) row(`${place} žížala lískový`, { place });
  for (const bait of ['kukurice', 'rohlik', 'trpytka', 'muska'] as const) row(`rybnik ${bait}`, { bait });
  row('potok muška', { place: 'potok', bait: 'muska' });
  row('potok třpytka', { place: 'potok', bait: 'trpytka' });
  row('reka třpytka teleskop', { place: 'reka', bait: 'trpytka', rod: 'teleskop' });
  row('rybnik na výšku', { wide: false });
  row('rybnik lehká', { level: 'lehka' });
  row('rybnik těžká', { level: 'tezka' });
  row('prehrada sumcař', { place: 'prehrada', rod: 'sumcar' });
  row('prehrada lískový, těžká', { place: 'prehrada', level: 'tezka' });
  row('reka noc', { place: 'reka', clock: 0.95 });
  row('rybnik krmení', { feed: true });
  row('rybnik neopatrný', { careful: 1.2 });
  row('rybnik jen drží', { careful: 9 });
  row('rybnik pomalý 1.2 s', { react: 1.2 });
  if (process.env.OUT) writeFileSync(process.env.OUT, lines.join('\n') + '\n');
  else console.log(lines.join('\n'));
}, 600000);
