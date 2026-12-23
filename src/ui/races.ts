/** Choice of a race and its end. */
import type { Save } from '../core/storage';
import type { LocationId } from '../data/species';
import { WATERS, waterOf } from '../data/waters';
import { count } from '../game/progress';
import { keyOf, PRIZES, RACE_LEVELS, raceOpen, RIVALS, type RaceId, type Row } from '../game/races';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { cup } from './diary';
import { cm, portrait, price, waterIcon } from './parts';

export class RacesScreen {
  readonly el: HTMLElement;
  race: RaceId = { place: 'rybnik', level: 0 };
  private tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Voda' });
  private list = h('div', { class: 'levels', role: 'radiogroup', 'aria-label': 'Závod' });
  private foes = h('div', { class: 'foes' });
  private go: HTMLButtonElement;

  constructor(private save: Save, private on: { look(): void; play(): void; back(): void; locked(place: LocationId, needs: number): void; toast(text: string, sub: string): void }) {
    this.go = h('button', { type: 'button', class: 'gk-btn gk-btn--main', 'data-focus': true, 'data-sound': 'go', onclick: on.play }, 'Na start!');
    this.el = h(
      'div',
      { class: 'aside' },
      h('div', { class: 'corner corner--tl' }, h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: on.back, html: ICON.back })),
      h('section', { class: 'panel panel--races' }, h('h2', { class: 'panel__title' }, 'Závody'), h('p', { class: 'where__text' }, 'Tři minuty, každý centimetr je bod. Kdo nachytá nejvíc?'), this.tabs, this.list, this.foes, this.go),
    );
  }

  show(): void {
    const n = count(this.save.data.diary);
    if (!raceOpen(this.race, this.save.data.cups, n)) this.race = { place: 'rybnik', level: 0 };
    // the first one without a gold medal
    else if (this.save.data.cups[keyOf(this.race)] === 1) {
      const next = { place: this.race.place, level: this.race.level + 1 };
      if (next.level < 3 && raceOpen(next, this.save.data.cups, n)) this.race = next;
    }
    this.draw();
  }

  private set(r: RaceId): void {
    const moved = r.place !== this.race.place;
    this.race = r;
    this.draw();
    if (moved) this.on.look();
  }

  private draw(): void {
    const { cups, diary } = this.save.data;
    const n = count(diary);
    this.tabs.replaceChildren(
      ...WATERS.map((w) => {
        const open = w.needs <= n;
        return h('button', { type: 'button', role: 'tab', class: `tab ${open ? '' : 'is-locked'}`, 'aria-selected': String(w.id === this.race.place), 'data-sound': open ? 'page' : 'no', onclick: () => (open ? this.set({ place: w.id, level: [2, 1, 0].find((l) => raceOpen({ place: w.id, level: l }, cups, n)) ?? 0 }) : this.on.locked(w.id, w.needs)) }, open ? waterIcon(w.id) : h('span', { class: 'glyph', html: ICON.lock }), h('span', null, w.name));
      }),
    );
    this.list.replaceChildren(
      ...RACE_LEVELS.map((name, level) => {
        const r = { place: this.race.place, level };
        const open = raceOpen(r, cups, n);
        const best = cups[keyOf(r)];
        return h(
          'button',
          { type: 'button', role: 'radio', class: `level ${open ? '' : 'is-locked'}`, 'aria-checked': String(level === this.race.level), 'data-sound': open ? 'tap' : 'no', onclick: () => (open ? this.set(r) : this.on.toast(name, `Nejdřív si dojeď pro medaili z ${level === 1 ? 'okresních' : 'krajských'} závodů.`)) },
          cup(best, level, 44),
          h('span', null, h('b', null, name), h('small', null, best ? (best === 1 ? 'Vyhráno' : `Zatím ${best}. místo`) : open ? 'Ještě nejeto' : 'Zamčeno')),
          open ? price(PRIZES[level]![0]!, { plus: true }) : h('span', { class: 'glyph', html: ICON.lock }),
        );
      }),
    );
    this.foes.replaceChildren(...RIVALS.map((r) => h('figure', null, portrait(r.who, r.hat, 50), h('figcaption', null, r.name))));
    this.go.textContent = `Na start ${waterOf(this.race.place).at}!`;
  }
}

/** Final standings; the player's row stands out. */
export function standings(rows: Row[], me: { who: string; hat: string }, o: { big?: boolean } = {}): HTMLElement {
  return h(
    'ol',
    { class: `standings ${o.big ? 'is-big' : ''}` },
    ...rows.map((r, i) => {
      const f = RIVALS.find((x) => x.id === r.id);
      return h('li', { class: r.me ? 'is-me' : '' }, h('i', null, `${i + 1}.`), portrait((f?.who ?? me.who) as never, f?.hat ?? me.hat, o.big ? 40 : 26, i === 0 && o.big ? 'happy' : 'calm'), h('span', null, r.name), h('b', null, cm(r.cm)));
    }),
  );
}
