/** The book: bookmarks with waters, a list of drawings, one open page, cups and things from the bottom. */
import type { Save } from '../core/storage';
import { FINDS } from '../data/finds';
import { SPECIES, type LocationId, type Species } from '../data/species';
import { WATERS } from '../data/waters';
import { count, nextRank, rankOf, TOTAL } from '../game/progress';
import { keyOf, RACE_LEVELS } from '../game/races';
import { h } from '../kit/dom';
import { ICON, reveal } from '../kit/game/ui';
import { fishPage } from './page';
import { cm, fishPic, glyph, picture, waterIcon } from './parts';

export type Shelf = 'vse' | LocationId | 'poklady';

export class DiaryScreen {
  readonly el: HTMLElement;
  private shelf: Shelf = 'vse';
  private open: Species | null = null;
  private marks = h('nav', { class: 'marks', role: 'tablist', 'aria-label': 'Záložky' });
  private left = h('div', { class: 'leaf leaf--list' });
  /** what is written on the right page; the arrows under it stay in place */
  private right = h('div', { class: 'leaf__scroll' });
  private arrows: HTMLElement;
  private book: HTMLElement;

  constructor(private save: Save, private on: { back(): void; sound(n: string): void }) {
    const arrow = (d: 1 | -1, label: string, cls: string) => h('button', { type: 'button', class: `gk-icon ${cls}`, 'aria-label': label, 'data-sound': 'none', onclick: () => this.turn(d), html: ICON.back });
    this.arrows = h('nav', { class: 'turner' }, arrow(-1, 'Předchozí stránka', ''), arrow(1, 'Další stránka', 'is-next'));
    this.book = h('div', { class: 'book' }, this.marks, this.left, h('div', { class: 'leaf leaf--page' }, this.right, this.arrows));
    this.el = h('div', { class: 'diary' }, h('div', { class: 'corner corner--tl' }, h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: () => this.back(), html: ICON.back })), this.book);
    this.el.addEventListener('keydown', (e) => {
      if ((e.key === 'PageDown' || e.key === 'PageUp') && this.open) {
        e.preventDefault();
        this.turn(e.key === 'PageDown' ? 1 : -1);
      }
    });
    // a swipe turns the page
    let x0 = 0;
    let y0 = 0;
    this.right.addEventListener('pointerdown', (e) => ([x0, y0] = [e.clientX, e.clientY]));
    this.right.addEventListener('pointerup', (e) => {
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 60 && Math.abs(e.clientY - y0) < 50 && e.pointerType !== 'mouse') this.turn(dx < 0 ? 1 : -1);
    });
  }

  show(o: { shelf?: Shelf; species?: string } = {}): void {
    this.left.scrollTop = 0;
    if (o.shelf) this.shelf = o.shelf;
    const known = SPECIES.filter((s) => this.save.data.diary[s.id]);
    this.open = o.species ? (SPECIES.find((s) => s.id === o.species) ?? null) : this.wide() ? (known[0] ?? this.list()[0] ?? null) : null;
    this.draw(true);
  }

  private wide(): boolean {
    return innerWidth >= 860;
  }

  back(): void {
    // on a phone the page lies over the list
    if (this.book.classList.contains('is-page') && !this.wide()) {
      this.book.classList.remove('is-page');
      this.open = null;
      this.draw();
      return;
    }
    this.on.back();
  }

  private list(): Species[] {
    const all = this.shelf === 'vse' || this.shelf === 'poklady' ? SPECIES : SPECIES.filter((s) => s.locations.includes(this.shelf as LocationId));
    return [...all].sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'cs'));
  }

  private turn(d: 1 | -1): void {
    const l = this.list();
    const i = this.open ? l.indexOf(this.open) : -1;
    const next = l[(i + d + l.length) % l.length];
    if (!next || this.shelf === 'poklady') return;
    this.on.sound('page');
    this.pick(next, d);
  }

  private pick(s: Species, dir: 1 | -1 = 1): void {
    this.open = s;
    this.page(dir);
    for (const el of this.left.querySelectorAll<HTMLElement>('.card')) {
      const on = el.dataset.id === s.id;
      el.classList.toggle('is-on', on);
      if (on) reveal(el);
    }
  }

  private draw(first = false): void {
    const { data } = this.save;
    const have = (id: Shelf) => (id === 'vse' ? SPECIES : SPECIES.filter((s) => s.locations.includes(id as LocationId))).filter((s) => data.diary[s.id]).length;
    const mark = (id: Shelf, name: string, icon: Node | null) =>
      h('button', { type: 'button', role: 'tab', class: `mark mark--${id}`, 'aria-selected': String(id === this.shelf), 'aria-label': name, 'data-sound': 'page', onclick: () => { this.shelf = id; this.book.classList.remove('is-page'); this.open = this.wide() && id !== 'poklady' ? (this.list().find((s) => data.diary[s.id]) ?? this.list()[0]!) : null; this.draw(); this.left.scrollTop = 0; } }, icon, h('span', null, name));
    this.marks.replaceChildren(mark('vse', 'Všechny', glyph('ryba')), ...WATERS.map((w) => mark(w.id, w.name, waterIcon(w.id))), mark('poklady', 'Poklady', glyph('truhla')));
    if (this.shelf === 'poklady') {
      this.treasures();
      return;
    }
    const n = count(data.diary);
    const l = this.list();
    this.left.replaceChildren(
      h('header', { class: 'leaf__head' }, h('h2', null, this.shelf === 'vse' ? 'Všechny ryby' : WATERS.find((w) => w.id === this.shelf)!.name), h('span', { class: 'leaf__count' }, `${have(this.shelf)} z ${l.length}`)),
      this.shelf === 'vse' ? h('p', { class: 'hand leaf__rank' }, nextRank(n) ? `${rankOf(n).name}. Do titulu ${nextRank(n)!.name} chybí ${nextRank(n)!.from - n}.` : `${rankOf(n).name}. Deník je celý, všech ${TOTAL}!`) : '',
      h(
        'div',
        { class: 'cards' },
        ...l.map((s) => {
          const e = data.diary[s.id];
          return h(
            'button',
            { type: 'button', class: `card ${e ? '' : 'is-lost'}`, 'data-id': s.id, 'data-sound': 'page', 'aria-label': e ? `${s.name}, ${cm(e.best)}` : 'Ryba, kterou ještě nemáš', onclick: () => { this.pick(s); this.book.classList.add('is-page'); this.right.scrollTop = 0; } },
            fishPic(s, { known: !!e }),
            h('b', { class: e ? '' : 'washed' }, s.name),
            h('small', null, e ? cm(e.best) : ' '),
          );
        }),
      ),
    );
    if (this.open) this.pick(this.open);
    else this.page(1);
    if (first && this.open && !this.wide()) this.book.classList.add('is-page');
    else if (first) this.book.classList.remove('is-page');
  }

  private page(dir: 1 | -1): void {
    const s = this.open;
    this.arrows.hidden = !s;
    if (!s) {
      this.right.replaceChildren();
      return;
    }
    const p = fishPage(s, this.save.data.diary[s.id]);
    p.classList.add(dir > 0 ? 'turn-in' : 'turn-back');
    this.right.replaceChildren(p);
    this.right.scrollTop = 0;
  }

  /** Cups and what came up instead of fish. */
  private treasures(): void {
    const { data } = this.save;
    this.open = null;
    this.arrows.hidden = true;
    this.left.replaceChildren(
      h('header', { class: 'leaf__head' }, h('h2', null, 'Ze dna'), h('span', { class: 'leaf__count' }, `${data.finds.length} z ${FINDS.length}`)),
      h(
        'div',
        { class: 'finds' },
        ...FINDS.map((f) => {
          const got = data.finds.includes(f.id);
          return h('div', { class: `find ${got ? '' : 'is-lost'}` }, picture(`junk.${f.id}`, 74), h('div', null, h('b', null, got ? f.name : '?'), h('p', { class: 'hand' }, got ? f.text : 'Leží někde na dně.')));
        }),
      ),
    );
    this.right.replaceChildren();
    // on a phone there is only one page to look at
    (this.wide() ? this.right : this.left).append(
      h('header', { class: 'leaf__head leaf__head--cups' }, h('h2', null, 'Poháry a medaile')),
      h(
        'table',
        { class: 'cups' },
        h('thead', null, h('tr', null, h('th'), ...RACE_LEVELS.map((l) => h('th', null, l)))),
        h('tbody', null, ...WATERS.map((w) => h('tr', null, h('th', null, w.name), ...RACE_LEVELS.map((_, level) => h('td', null, cup(data.cups[keyOf({ place: w.id, level })], level)))))),
      ),
      h('p', { class: 'hand leaf__sum' }, data.stats.fish ? `Vytaženo ${data.stats.fish} ryb. Hlavou k ocasu by měřily ${Math.round(data.stats.cm / 100)} metrů.` : 'Tady jednou budou poháry. Zatím jen místo na poličce.'),
      data.golden ? h('p', { class: 'hand leaf__sum' }, `Zlatá rybka už splnila ${data.golden} ${data.golden === 1 ? 'přání' : 'přání'}.`) : '',
    );
    this.book.classList.remove('is-page');
  }
}

const TONE = ['', '#e0ac3a', '#b9bec6', '#c07c48'];
/** Medal or, for the championship, a cup. */
export function cup(rank: number | undefined, level: number, size = 40): HTMLElement {
  if (!rank || rank > 3) return h('span', { class: 'medal is-empty', style: `--s:${size}px`, 'aria-label': 'zatím nic' });
  const c = TONE[rank]!;
  const body =
    level === 2
      ? `<path d="M15 8h20v10c0 8-4 13-10 14-6-1-10-6-10-14Z" fill="${c}"/><path d="M15 11H8c0 7 3 11 8 12M35 11h7c0 7-3 11-8 12M25 32v6M17 42h16l-2-4H19Z" fill="${c}"/>`
      : `<path d="M16 4l6 16M34 4l-6 16" stroke="#a8332c" stroke-width="7" stroke-linecap="butt"/><path d="M16 4l6 16M34 4l-6 16" stroke="#f3e2c0" stroke-width="1.6"/><circle cx="25" cy="31" r="13" fill="${c}"/><circle cx="25" cy="31" r="9.2" fill="none"/>`;
  return h('span', { class: 'medal', style: `--s:${size}px`, role: 'img', 'aria-label': `${rank}. místo`, html: `<svg viewBox="0 0 50 50" stroke="#2f2823" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}<text x="25" y="${level === 2 ? 24 : 36}" text-anchor="middle" fill="#2f2823" stroke="none">${rank}</text></svg>` });
}
