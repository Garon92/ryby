/** Papers that open over the water: a new page, the fishing licence, grandfather's letter, help and what was caught. */
import { CHEST, type Find } from '../data/finds';
import type { Species } from '../data/species';
import type { HatId, WhoId } from '../data/tackle';
import { waterOf, type Water } from '../data/waters';
import { TOTAL, WISHES, type Entry, type Rank, type Wish } from '../game/progress';
import { RACE_LEVELS, type RaceId, type Row } from '../game/races';
import { plural } from '../kit/cz';
import { h } from '../kit/dom';
import { ICON, type GameUi, type Sheet, type SheetAction } from '../kit/game/ui';
import { cup } from './diary';
import { fishPage, type PageOptions } from './page';
import { catPic, cm, fishPic, key, picture, portrait, price, stamp, waterIcon } from './parts';
import { standings } from './races';

/** The page of a fish that has just been caught for the first time. */
export function pageSheet(ui: GameUi, sp: Species, entry: Entry, fresh: NonNullable<PageOptions['fresh']>, scales: number): Sheet<string> {
  return ui.sheet({
    className: 'gk-sheet--page',
    label: sp.name,
    body: h('div', null, fishPage(sp, entry, { fresh }), h('p', { class: 'reward' }, 'Do krabičky', price(scales, { plus: true }))),
    dismiss: 'go',
    actions: [{ label: 'Pustit zpátky', value: 'go', kind: 'main', sound: 'free' }],
  });
}

/** Grandfather's letter opens the whole story. */
export function letterSheet(ui: GameUi): Sheet<string> {
  return ui.sheet({
    className: 'gk-sheet--letter',
    label: 'Dopis od dědy',
    dismiss: 'go',
    body: h(
      'div',
      { class: 'letter' },
      h('p', null, 'Ahoj,'),
      h('p', null, 'posílám ti svůj rybářský deník. Včera mi spadl do vody a všechny obrázky se rozpily.'),
      h('p', null, 'Pomůžeš mi? Každá ryba, kterou chytíš, se do něj zase vrátí. Prohlédni si ji a pusť ji zpátky.'),
      h('p', { class: 'letter__sign' }, 'Děda'),
      h('p', { class: 'letter__ps' }, 'PS: Vezmi s sebou Mourka. Bez něj neberou.'),
      catPic(92, 'calm', true),
    ),
    actions: [{ label: 'Jdeme na to', value: 'go', kind: 'main', sound: 'go' }],
  });
}

/** Rank as a fishing licence with a portrait and a stamp. */
export function rankSheet(ui: GameUi, rank: Rank, o: { name: string; who: string; hat: string; species: number }): Sheet<string> {
  const row = (a: string, b: string) => h('div', null, h('dt', null, a), h('dd', null, b));
  return ui.sheet({
    className: 'gk-sheet--licence',
    label: `Nový titul: ${rank.name}`,
    dismiss: 'go',
    body: h(
      'div',
      { class: 'licence' },
      h('h2', null, 'Rybářský lístek'),
      h('div', { class: 'licence__photo' }, portrait(o.who as WhoId, o.hat, 92, 'happy')),
      h('dl', null, row('Jméno', o.name), row('Titul', rank.name), row('V deníku', `${o.species} z ${TOTAL} ${plural(TOTAL, 'druhu', 'druhů', 'druhů')}`)),
      stamp('Platí', 'red', 'licence__stamp'),
    ),
    actions: [{ label: 'Děkuju', value: 'go', kind: 'main' }],
  });
}

export function waterSheet(ui: GameUi, w: Water): Sheet<'go' | 'stay'> {
  return ui.sheet<'go' | 'stay'>({
    className: 'gk-sheet--water gk-sheet--small',
    title: `Nová voda: ${w.name}`,
    dismiss: 'stay',
    body: h('div', { class: 'newwater' }, h('span', { class: 'newwater__icon' }, waterIcon(w.id)), h('p', null, w.text)),
    actions: [
      { label: 'Zůstat tady', value: 'stay', sound: 'back' },
      { label: 'Jedeme tam', value: 'go', kind: 'main', sound: 'go' },
    ],
  });
}

export function wishSheet(ui: GameUi, full: boolean): Sheet<Wish> {
  return ui.sheet<Wish>({
    className: 'gk-sheet--wish',
    title: 'Zlatá rybka!',
    body: h('p', { class: 'hand gk-text' }, '„Pusť mě zpátky do vody a splním ti jedno přání.“'),
    actions: WISHES.filter((w) => !(full && w.id === 'nova')).map((w, i): SheetAction<Wish> => ({ label: w.label, value: w.id, kind: i ? 'plain' : 'main', sound: 'wish' })),
  });
}

export function chestSheet(ui: GameUi): Sheet<string> {
  return ui.sheet({
    className: 'gk-sheet--small gk-sheet--one',
    title: 'Klíč pasuje!',
    dismiss: 'go',
    body: h('div', { class: 'gift' }, picture('junk.truhla', 110), h('p', { class: 'hand' }, CHEST.text.replace('Klíč pasuje! ', '')), price(CHEST.scales, { plus: true })),
    actions: [{ label: 'Díky, dědo', value: 'go', kind: 'main', sound: 'coin' }],
  });
}

export function findSheet(ui: GameUi, f: Find): Sheet<string> {
  return ui.sheet({
    className: 'gk-sheet--small gk-sheet--one',
    title: f.name,
    dismiss: 'go',
    body: h('div', { class: 'gift' }, picture(`junk.${f.id}`, 120), h('p', { class: 'hand' }, f.text)),
    actions: [{ label: 'Do krabice s poklady', value: 'go', kind: 'main' }],
  });
}

export function hatSheet(ui: GameUi, hat: HatId, title: string, text: string): Sheet<'on' | 'no'> {
  return ui.sheet<'on' | 'no'>({
    className: 'gk-sheet--small',
    title,
    dismiss: 'no',
    body: h('div', { class: 'gift' }, picture(`hat.${hat}`, 92), h('p', null, text)),
    actions: [
      { label: 'Schovat', value: 'no', sound: 'back' },
      { label: 'Nasadit', value: 'on', kind: 'main', sound: 'wear' },
    ],
  });
}

export function vodnikSheet(ui: GameUi, text: string, deal: boolean): Sheet<'ok' | 'no'> {
  return ui.sheet<'ok' | 'no'>({
    className: 'gk-sheet--small gk-sheet--vodnik',
    label: 'Vodník',
    dismiss: 'no',
    body: h('div', { class: 'gift' }, picture('vodnik', 150), h('p', { class: 'hand' }, text)),
    actions: deal
      ? [
          { label: 'Jindy', value: 'no', sound: 'back' },
          { label: 'Platí!', value: 'ok', kind: 'main' },
        ]
      : [{ label: 'Dobrou noc', value: 'no', kind: 'main', sound: 'back' }],
  });
}

// ---------------------------------------------------------------- the end of an outing

export interface Haul {
  sp: Species;
  cm: number;
  first: boolean;
}

/** Fish of one outing, the same ones together, the longest first. */
function haul(list: Haul[]): HTMLElement {
  const by = new Map<string, { sp: Species; best: number; n: number; first: boolean }>();
  for (const f of list) {
    const e = by.get(f.sp.id) ?? { sp: f.sp, best: 0, n: 0, first: false };
    e.n++;
    e.best = Math.max(e.best, f.cm);
    e.first ||= f.first;
    by.set(f.sp.id, e);
  }
  return h(
    'ul',
    { class: 'haul' },
    ...[...by.values()].sort((a, b) => Number(b.first) - Number(a.first) || b.best - a.best).map((e) => h('li', null, fishPic(e.sp, { known: true }), h('span', null, h('b', null, e.sp.name), h('small', null, `${e.n > 1 ? `${e.n}×, nejdelší ` : ''}${cm(e.best)}`)), e.first ? stamp('Nová') : null)),
  );
}

export function haulSheet(ui: GameUi, list: Haul[], scales: number, placeAt: string): Sheet<'again' | 'diary' | 'home'> {
  const total = list.reduce((s, f) => s + f.cm, 0);
  return ui.sheet<'again' | 'diary' | 'home'>({
    className: 'gk-sheet--haul',
    title: 'Dnešní úlovek',
    dismiss: 'home',
    body: h('div', null, h('p', { class: 'gk-text' }, `${list.length} ${plural(list.length, 'ryba', 'ryby', 'ryb')} ${placeAt}, dohromady ${cm(Math.round(total))}. `, price(scales, { plus: true })), haul(list)),
    actions: [
      { label: 'Domů', value: 'home', kind: 'main', sound: 'back' },
      { label: 'Deník', value: 'diary', sound: 'page' },
      { label: 'Ještě chytat', value: 'again' },
    ],
  });
}

export function duoSheet(ui: GameUi, a: { who: string; hat: string; name: string; list: Haul[] }, b: typeof a): Sheet<'again' | 'home'> {
  const sum = (l: Haul[]) => Math.round(l.reduce((s, f) => s + f.cm, 0) * 10) / 10;
  const [x, y] = [sum(a.list), sum(b.list)];
  const side = (p: typeof a, v: number, won: boolean) => {
    const best = [...p.list].sort((q, r) => r.cm - q.cm)[0];
    return h('div', { class: `duo__side ${won ? 'is-won' : ''}` }, portrait(p.who as WhoId, p.hat, 76, won ? 'happy' : 'calm'), h('b', null, p.name), h('span', { class: 'duo__sum' }, cm(v)), h('small', null, p.list.length ? `${p.list.length} ${plural(p.list.length, 'ryba', 'ryby', 'ryb')}` : 'Dneska nebraly'), best ? h('small', null, `nejdelší ${best.sp.name.toLowerCase()} ${cm(best.cm)}`) : null);
  };
  return ui.sheet<'again' | 'home'>({
    className: 'gk-sheet--duo',
    title: x === y ? 'Nerozhodně!' : `Vyhrává ${x > y ? a.name : b.name}!`,
    dismiss: 'home',
    body: h('div', { class: 'duo' }, side(a, x, x > y), side(b, y, y > x)),
    actions: [
      { label: 'Odveta', value: 'again', kind: 'main', sound: 'go' },
      { label: 'Zabalit pruty', value: 'home', sound: 'back' },
    ],
  });
}

export function raceSheet(ui: GameUi, race: RaceId, rows: Row[], me: { who: string; hat: string }, o: { rank: number; scales: number; better: boolean; news: Haul[]; next: boolean }): Sheet<'again' | 'next' | 'home'> {
  const title = o.rank === 1 ? 'Vítězství!' : o.rank <= 3 ? `${o.rank}. místo!` : `${o.rank}. místo`;
  const won = o.rank <= 3;
  return ui.sheet<'again' | 'next' | 'home'>({
    className: 'gk-sheet--race',
    title,
    dismiss: 'home',
    body: h(
      'div',
      { class: 'raceend' },
      h('p', { class: 'gk-text' }, `${RACE_LEVELS[race.level]} ${waterOf(race.place).at}`),
      won ? h('div', { class: 'raceend__medal' }, cup(o.rank, race.level, 96)) : h('p', { class: 'hand gk-text' }, 'Medaile je pro první tři. Příště to vyjde!'),
      standings(rows, me, { big: true }),
      o.scales > 0 ? h('p', { class: 'reward' }, o.better ? 'Odměna' : 'Za účast', price(o.scales, { plus: true })) : null,
      o.news.length ? haul(o.news) : null,
    ),
    actions: [
      ...(o.next ? [{ label: 'Další závod', value: 'next' as const, kind: 'main' as const, sound: 'go' }] : []),
      { label: 'Ještě jednou', value: 'again', kind: o.next ? 'plain' : 'main', sound: 'go' },
      { label: 'Hotovo', value: 'home', sound: 'back' },
    ],
  });
}

// ---------------------------------------------------------------- pause and help

export type PauseChoice = 'go' | 'settings' | 'help' | 'quit' | 'again';

export function pauseSheet(ui: GameUi, title: string, race: boolean): Sheet<PauseChoice> {
  return ui.sheet<PauseChoice>({
    className: 'gk-sheet--small gk-sheet--one',
    title,
    dismiss: 'go',
    actions: [
      { label: 'Pokračovat', value: 'go', kind: 'main', icon: ICON.play },
      ...(race ? [{ label: 'Začít znovu', value: 'again' as const, icon: ICON.again }] : []),
      { label: 'Nastavení', value: 'settings', icon: ICON.gear },
      { label: 'Jak se hraje', value: 'help', icon: ICON.help },
      { label: race ? 'Vzdát to' : 'Zabalit prut', value: 'quit', sound: 'back' },
    ],
  });
}

export function helpSheet(ui: GameUi): Sheet<string> {
  const step = (pic: Node, title: string, touch: string, keys: string) => h('li', null, h('span', { class: 'how__pic' }, pic), h('div', null, h('b', null, title), h('p', { class: 'if-touch' }, touch), h('p', { class: 'if-keys', html: keys })));
  const float = (sunk: boolean) => h('span', { class: `how__float ${sunk ? 'is-sunk' : ''}` }, picture('float.klasik', 64), h('i'));
  const dial = h('span', { class: 'how__dial', html: '<svg viewBox="0 0 60 60" fill="none" stroke-width="7"><path d="M12.3 47.7A25 25 0 0 1 12.3 12.3" stroke="#7fa05a"/><path d="M12.3 12.3A25 25 0 0 1 47.7 12.3" stroke="#e2ab3c"/><path d="M47.7 12.3A25 25 0 0 1 47.7 47.7" stroke="#c4432f"/><path d="M30 34 22 14" stroke="#2f2823" stroke-width="4" stroke-linecap="round"/></svg>' });
  return ui.sheet({
    title: 'Jak se chytá',
    className: 'gk-sheet--help',
    dismiss: 'close',
    close: true,
    body: h(
      'div',
      null,
      h(
        'ol',
        { class: 'how' },
        step(picture('icon.prut', 62), 'Nahoď', 'Ťukni do vody. Čím níž, tím hlouběji bude návnada viset.', `Klikni do vody, nebo namiř šipkami a zmáčkni ${key('mezerník')}. Čím níž, tím hlouběji bude návnada viset.`),
        step(float(false), 'Čekej', 'Když splávek jen poskakuje, ryba ochutnává. Ještě netahej.', 'Když splávek jen poskakuje, ryba ochutnává. Ještě netahej.'),
        step(float(true), 'Zasekni', 'Splávek zajel pod vodu? Ťukni!', `Splávek zajel pod vodu? Klikni, nebo ${key('mezerník')}!`),
        step(dial, 'Navíjej', 'Drž prst na obrazovce. Když ručička leze do červené, na chvilku pusť.', `Drž tlačítko myši nebo ${key('mezerník')}. Když ručička leze do červené, na chvilku pusť.`),
        step(picture('bait.trpytka', 50), 'Zkoušej', 'Každá ryba má ráda něco jiného. Mění to návnada, hloubka, denní doba i místo.', `Každá ryba má ráda něco jiného. Mění to návnada (${key('1')} až ${key('5')}), hloubka, denní doba i místo.`),
        step(picture('icon.krmeni', 54), 'Nakrm', 'Hrst krmení stáhne ryby k háčku. Na výpravu máš tři.', `Hrst krmení (${key('K')}) stáhne ryby k háčku. Na výpravu máš tři.`),
      ),
      h('p', { class: 'gk-text how__more' }, 'Ťuknout se dá i na kachny, vážky, Mourka a na lecos dalšího.'),
      h('p', { class: 'gk-text how__more if-keys', html: `${key('P')} pauza, ${key('M')} zvuk. Hrát se dá i s ovladačem.` }),
    ),
  });
}
