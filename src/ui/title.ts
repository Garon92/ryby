/** First screen: the name over the water, choices hanging on lines from floats. */
import type { Save } from '../core/storage';
import { active, count, nextRank, progressOf, rankOf, TOTAL } from '../game/progress';
import { h } from '../kit/dom';
import { ICON, type GameUi } from '../kit/game/ui';
import { picture, price } from './parts';

export type Choice = 'kam' | 'denik' | 'zavody' | 'akvarium' | 'vybava';

export class Title {
  readonly el: HTMLElement;
  private main: HTMLElement;
  private rank: HTMLElement;
  private tags: Record<Exclude<Choice, 'kam'>, HTMLElement>;
  private note: HTMLElement;

  constructor(ui: GameUi, private save: Save, on: { open(c: Choice): void; settings(): void; help(): void }) {
    const tag = (c: Exclude<Choice, 'kam'>, name: string, icon: string, i: number) => {
      const small = h('small');
      const b = h('button', { type: 'button', class: 'tag', onclick: () => on.open(c) }, picture(icon, 46), h('span', null, name, small));
      const wrap = h('div', { class: `line line--${c}`, style: `--i:${i}` }, h('span', { class: 'line__float' }, picture(`float.${FLOATS[i]!}`, 44)), b);
      return { wrap, small };
    };
    const d = tag('denik', 'Deník', 'icon.denik', 1);
    const z = tag('zavody', 'Závody', 'icon.zavody', 2);
    const a = tag('akvarium', 'Akvárium', 'icon.akvarium', 3);
    const v = tag('vybava', 'Výbava', 'icon.vybava', 4);
    this.tags = { denik: d.small, zavody: z.small, akvarium: a.small, vybava: v.small };
    this.rank = h('small');
    this.main = h('button', { type: 'button', class: 'btn-go', 'data-focus': true, 'data-sound': 'go', onclick: () => on.open('kam') }, picture('icon.prut', 58), h('span', null, 'Vyrazit na ryby', this.rank));
    this.note = h('div', { class: 'tonote' });
    this.el = h(
      'div',
      { class: 'title' },
      h('h1', { class: 'title__name', 'aria-label': 'Ryby, dědův rybářský deník' }, h('img', { src: `${import.meta.env.BASE_URL}logo.webp`, width: 1130, height: 506, alt: '', draggable: 'false' }), h('span', { class: 'hand' }, 'Dědův rybářský deník')),
      h('div', { class: 'title__water' }, h('div', { class: 'line line--main', style: '--i:0' }, h('span', { class: 'line__float' }, picture('float.klasik', 58)), this.main), d.wrap, z.wrap, a.wrap, v.wrap),
      this.note,
      h(
        'div',
        { class: 'corner corner--tr' },
        h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Jak se hraje', onclick: on.help, html: ICON.help }),
        h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Nastavení', onclick: on.settings, html: ICON.gear }),
      ),
      h('div', { class: 'corner corner--tl' }, ui.homeLink()),
    );
  }

  refresh(): void {
    const d = this.save.data;
    const n = count(d.diary);
    const next = nextRank(n);
    this.rank.textContent = n === 0 ? 'Začni na rybníku' : next ? `${rankOf(n).name}, do dalšího titulu ${next.from - n}` : rankOf(n).name;
    this.tags.denik.textContent = `${n} z ${TOTAL}`;
    const cups = Object.values(d.cups).filter((r) => r <= 3).length;
    this.tags.zavody.textContent = cups ? `Medaile: ${cups}` : 'Na čas s ostatními';
    this.tags.akvarium.textContent = n ? 'Tvoje ryby zblízka' : 'Zatím prázdné';
    this.tags.vybava.replaceChildren(price(d.scales));
    // grandfather's notes: what to try next
    const list = active(d.missions, n);
    this.note.replaceChildren(
      h('h2', { class: 'hand' }, 'Úkoly od dědy'),
      h('ul', null, ...list.map((m) => {
        const need = m.need ?? 1;
        return h('li', null, h('span', null, m.text, need > 1 ? h('i', null, ` ${progressOf(d.missions, m)}/${need}`) : null), price(m.reward, { plus: true }));
      })),
    );
    this.note.hidden = !list.length || n === 0;
  }
}

const FLOATS = ['klasik', 'brk', 'korek', 'kacenka', 'beruska'];
