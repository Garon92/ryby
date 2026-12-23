/** The shed: rods, baits, floats and hats. Everything is tried on at once by the one who sits by the water. */
import type { Save } from '../core/storage';
import { BAITS, FLOATS, HATS, PEOPLE, RODS, type Hat } from '../data/tackle';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { picture, portrait, price } from './parts';

type Kind = 'rod' | 'bait' | 'float' | 'hat' | 'who';
const TABS: { id: Kind; name: string }[] = [
  { id: 'rod', name: 'Pruty' },
  { id: 'bait', name: 'Návnady' },
  { id: 'float', name: 'Splávky' },
  { id: 'hat', name: 'Čepice' },
  { id: 'who', name: 'Rybář' },
];
const LISTS = { rod: RODS, bait: BAITS, float: FLOATS, hat: HATS } as const;

export const ownsItem = (save: Save, kind: string, id: string, cost: number, gift = false): boolean => (cost === 0 && !gift) || save.has(kind, id);

export class ShopScreen {
  readonly el: HTMLElement;
  tab: Kind = 'rod';
  private tabs = h('div', { class: 'tabs tabs--text', role: 'tablist' });
  private list = h('div', { class: 'wares' });
  private purse = h('div', { class: 'purse' });
  /** what is only being looked at */
  private trying: { kind: Kind; id: string } | null = null;

  constructor(private save: Save, private on: { wear(): void; try(kind: Kind, id: string): void; back(): void; bought(): void; poor(missing: number): void }) {
    this.el = h(
      'div',
      { class: 'aside' },
      h('div', { class: 'corner corner--tl' }, h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: on.back, html: ICON.back })),
      h('section', { class: 'panel panel--shop' }, h('header', { class: 'panel__row' }, h('h2', { class: 'panel__title' }, 'Kůlna s výbavou'), this.purse), this.tabs, this.list),
    );
  }

  show(tab?: Kind): void {
    if (tab) this.tab = tab;
    this.trying = null;
    this.draw();
  }

  private draw(): void {
    const { data } = this.save;
    this.purse.replaceChildren(price(data.scales));
    this.tabs.replaceChildren(
      ...TABS.map((t) =>
        h('button', { type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(t.id === this.tab), 'data-sound': 'page', onclick: () => { this.tab = t.id; this.trying = null; this.on.wear(); this.draw(); this.list.scrollTop = 0; } }, t.name),
      ),
    );
    if (this.tab === 'who') {
      this.list.replaceChildren(
        ...PEOPLE.map((p) =>
          h('button', { type: 'button', class: `ware ${data.outfit.who === p.id ? 'is-on' : ''}`, 'data-sound': 'wear', onclick: () => { this.save.update('outfit', (o) => (o.who = p.id)); this.on.wear(); this.draw(); } }, h('span', { class: 'ware__pic' }, portrait(p.id, 'zadna', 54, data.outfit.who === p.id ? 'happy' : 'calm')), h('span', { class: 'ware__text' }, h('b', null, p.name)), data.outfit.who === p.id ? h('span', { class: 'ware__on' }, 'Rybaří') : null),
        ),
      );
      return;
    }
    const kind = this.tab;
    const worn = data.outfit[kind];
    this.list.replaceChildren(
      ...LISTS[kind].map((it) => {
        const gift = (it as Hat).gift;
        const mine = ownsItem(this.save, kind, it.id, it.price, !!gift);
        const on = worn === it.id;
        const looking = this.trying?.id === it.id;
        const right = on
          ? h('span', { class: 'ware__on' }, kind === 'hat' ? 'Na hlavě' : 'Připraveno')
          : mine
            ? h('span', { class: 'ware__take' }, 'Vzít')
            : gift
              ? h('span', { class: 'glyph ware__lock', html: ICON.lock })
              : looking
                ? h('span', { class: `ware__buy ${data.scales < it.price ? 'is-poor' : ''}` }, 'Koupit ', price(it.price))
                : price(it.price);
        return h(
          'button',
          { type: 'button', class: `ware ${on ? 'is-on' : ''} ${mine ? '' : 'is-new'} ${looking ? 'is-looking' : ''}`, 'data-sound': 'none', onclick: () => this.pick(kind, it.id, it.price, mine, gift) },
          h('span', { class: 'ware__pic' }, kind === 'rod' ? this.rod(it.id) : it.id === 'zadna' ? h('i', { class: 'ware__none' }) : picture(`${kind}.${it.id}`, kind === 'hat' ? 46 : 54)),
          h('span', { class: 'ware__text' }, h('b', null, it.name), h('small', null, !mine && gift ? gift : it.text), kind === 'rod' ? this.stats(it.id) : null),
          h('span', { class: 'ware__right' }, right),
        );
      }),
    );
  }

  private pick(kind: Exclude<Kind, 'who'>, id: string, cost: number, mine: boolean, gift?: string): void {
    const { save } = this;
    if (mine) {
      save.update('outfit', (o) => (o[kind] = id));
      this.trying = null;
      this.on.try(kind, id);
      this.on.wear();
    } else if (gift || this.trying?.id !== id) {
      // the first tap only tries it on
      this.trying = { kind, id };
      this.on.try(kind, id);
    } else if (save.data.scales >= cost) {
      save.add(-cost);
      save.update('owned', (l) => l.push(`${kind}:${id}`));
      save.update('outfit', (o) => (o[kind] = id));
      this.trying = null;
      this.on.bought();
      this.on.wear();
    } else this.on.poor(cost - save.data.scales);
    this.draw();
  }

  private rod(id: string): HTMLElement {
    const r = RODS.find((x) => x.id === id)!;
    const w = 3 * r.look.thick;
    return h('span', { class: 'rodpic', html: `<svg viewBox="0 0 60 60"><path d="M8 54 L53 7" stroke="#2f2823" stroke-width="${w + 3}" stroke-linecap="round"/><path d="M8 54 L53 7" stroke="${r.look.tip}" stroke-width="${w * 0.8}" stroke-linecap="round"/><path d="M8 54 L30 31" stroke="${r.look.butt}" stroke-width="${w + 1}" stroke-linecap="round"/><path d="M12 50 L17 45 M25 36 l2-2" stroke="${r.look.wrap}" stroke-width="${w + 1}"/><circle cx="24" cy="44" r="5.5" fill="#8d8f92" stroke="#2f2823" stroke-width="2"/><path d="M24 44 l6 5" stroke="#2f2823" stroke-width="2.2" stroke-linecap="round"/></svg>` });
  }

  private stats(id: string): HTMLElement {
    const r = RODS.find((x) => x.id === id)!;
    const bar = (name: string, v: number) => h('span', { class: 'bar' }, name, h('i', { style: `--v:${v}` }));
    return h('span', { class: 'bars' }, bar('Dohodí', r.reach), bar('Udrží', r.power / 2.6));
  }
}
export type { Kind };
