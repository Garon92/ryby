/** Under the surface of a chosen water: everybody who is already in the diary, in colours. */
import type { Save } from '../core/storage';
import type { LocationId, Species } from '../data/species';
import { WATERS, waterOf } from '../data/waters';
import { count, waterAt } from '../game/progress';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { cm, waterIcon } from './parts';

export class TankScreen {
  readonly el: HTMLElement;
  place: LocationId = 'rybnik';
  private tabs = h('div', { class: 'tabs tabs--tank', role: 'tablist', 'aria-label': 'Voda' });
  private head = h('p', { class: 'tank__head' });
  private name = h('div', { class: 'tank__name' });
  private empty = h('div', { class: 'tank__empty', hidden: true });
  private shown: string | null = null;
  private left = 0;

  constructor(private save: Save, private on: { look(): void; back(): void; page(id: string): void; locked(place: LocationId, needs: number): void; fishing(): void }) {
    this.empty.append(h('p', { class: 'hand' }, 'Tady zatím nikdo neplave. Koho chytíš, toho tu uvidíš.'), h('button', { type: 'button', class: 'gk-btn gk-btn--main', 'data-sound': 'go', onclick: on.fishing }, 'Vyrazit na ryby'));
    this.el = h(
      'div',
      { class: 'tank' },
      h('div', { class: 'corner corner--tl' }, h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: on.back, html: ICON.back })),
      this.head,
      this.name,
      this.empty,
      this.tabs,
    );
  }

  show(): void {
    const n = count(this.save.data.diary);
    if (waterOf(this.save.data.last.place).needs <= n) this.place = this.save.data.last.place;
    this.draw();
  }

  private draw(): void {
    const { diary } = this.save.data;
    const n = count(diary);
    const [have, all] = waterAt(waterOf(this.place), diary);
    this.pick(null);
    this.head.replaceChildren(h('b', null, waterOf(this.place).name), h('span', null, `${have} z ${all}`), have ? h('small', null, h('span', { class: 'if-touch' }, 'Ťukni do vody a nakrm je'), h('span', { class: 'if-keys' }, 'Klikni do vody a nakrm je')) : '');
    this.empty.hidden = have > 0;
    this.tabs.replaceChildren(
      ...WATERS.map((w) => {
        const open = w.needs <= n;
        return h('button', { type: 'button', role: 'tab', class: `tab ${open ? '' : 'is-locked'}`, 'aria-selected': String(w.id === this.place), 'data-sound': open ? 'page' : 'no', onclick: () => { if (!open) return this.on.locked(w.id, w.needs); if (w.id === this.place) return; this.place = w.id; this.draw(); this.on.look(); } }, open ? waterIcon(w.id) : h('span', { class: 'glyph', html: ICON.lock }), h('span', null, w.name));
      }),
    );
  }

  /** a label that swims along with the fish */
  pick(sp: Species | null): void {
    this.shown = sp?.id ?? null;
    this.name.classList.toggle('is-on', !!sp);
    this.left = 6;
    if (!sp) return;
    const e = this.save.data.diary[sp.id];
    this.name.replaceChildren(h('b', null, sp.name), e ? h('small', null, `nejdelší ${cm(e.best)}`) : '', h('button', { type: 'button', class: 'gk-btn gk-btn--small', 'data-sound': 'page', onclick: () => this.on.page(sp.id) }, 'Do deníku'));
  }

  get picked(): string | null {
    return this.shown;
  }

  follow(x: number, y: number, dt: number): void {
    if (!this.shown) return;
    if ((this.left -= dt) <= 0) return this.pick(null);
    this.name.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}
