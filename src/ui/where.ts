/** Where to go: water, time of the day, alone or with somebody. The chosen water is right behind the panel. */
import type { Save } from '../core/storage';
import { SPECIES, type LocationId, type Species } from '../data/species';
import { NOTES } from '../data/notes';
import { HOURS, WATERS, waterOf, type Hour } from '../data/waters';
import { count, waterAt } from '../game/progress';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import type { Weather } from '../scene/mood';
import { fishPic, glyph, portrait, waterIcon } from './parts';
import { PEOPLE, type WhoId } from '../data/tackle';

export const WEATHER: Record<Weather, string> = { jasno: 'Jasno', mraky: 'Zataženo', dest: 'Prší', mlha: 'Mlha', snih: 'Sněží' };

export class WhereScreen {
  readonly el: HTMLElement;
  place: LocationId = 'rybnik';
  hour: Hour = 'den';
  two = false;
  private waters: HTMLElement;
  private body: HTMLElement;
  private times: HTMLElement;
  private crew: HTMLElement;
  private mates = h('div', { class: 'chips mates', role: 'radiogroup', 'aria-label': 'S kým' });
  private mateTitle = h('h3', null, 'S kým');
  private go: HTMLButtonElement;

  constructor(
    private save: Save,
    private on: { look(): void; dress(): void; play(): void; back(): void; locked(place: LocationId, needs: number): void; weather(p: LocationId): Weather; favour(): Species },
  ) {
    this.waters = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Kam' });
    this.body = h('div', { class: 'where__body' });
    this.times = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Kdy' });
    this.crew = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Kdo jede' });
    this.go = h('button', { type: 'button', class: 'gk-btn gk-btn--main', 'data-focus': true, 'data-sound': 'go', onclick: on.play }, 'Nahodit!');
    this.el = h(
      'div',
      { class: 'aside' },
      h('div', { class: 'corner corner--tl' }, h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: on.back, html: ICON.back })),
      h('section', { class: 'panel panel--where' }, h('h2', { class: 'panel__title' }, 'Kam vyrazíme?'), this.waters, this.body, h('h3', null, 'Kdy'), this.times, h('h3', null, 'Kdo jede'), this.crew, this.mateTitle, this.mates, this.go),
    );
  }

  show(): void {
    const d = this.save.data;
    const n = count(d.diary);
    this.place = waterOf(d.last.place).needs <= n ? d.last.place : 'rybnik';
    this.hour = d.last.hour as Hour;
    this.two = d.last.two;
    this.draw();
  }

  private set(patch: Partial<{ place: LocationId; hour: Hour; two: boolean }>): void {
    Object.assign(this, patch);
    this.save.update('last', (l) => Object.assign(l, { place: this.place, hour: this.hour, two: this.two }));
    this.draw();
    this.on.look();
  }

  /** the other one by the water */
  private take(who: WhoId): void {
    this.save.update('mate', (m) => Object.assign(m, { who, hat: PEOPLE.find((p) => p.id === who)!.hat }));
    this.draw();
    this.on.dress();
  }

  private draw(): void {
    const d = this.save.data;
    const n = count(d.diary);
    this.waters.replaceChildren(
      ...WATERS.map((w) => {
        const open = w.needs <= n;
        return h(
          'button',
          { type: 'button', role: 'tab', class: `tab ${open ? '' : 'is-locked'}`, 'aria-selected': String(w.id === this.place), 'data-sound': open ? 'page' : 'no', onclick: () => (open ? this.set({ place: w.id }) : this.on.locked(w.id, w.needs)) },
          open ? waterIcon(w.id) : h('span', { class: 'glyph', html: ICON.lock }),
          h('span', null, w.name),
        );
      }),
    );
    const w = waterOf(this.place);
    const [have, all] = waterAt(w, d.diary);
    const weather = this.on.weather(w.id);
    const fav = this.on.favour();
    const here = fav.locations.includes(w.id);
    const missing = SPECIES.filter((s) => s.locations.includes(w.id) && !d.diary[s.id]);
    this.body.replaceChildren(
      h('p', { class: 'where__text' }, w.text),
      h('p', { class: 'where__line' }, h('span', { class: 'meter', style: `--v:${have / all}` }, h('i')), h('span', null, have === all ? `Hotovo, všech ${all} druhů!` : `V deníku ${have} z ${all}`), h('span', { class: 'chip' }, glyph(weather), WEATHER[weather])),
      here
        ? h('div', { class: 'favour' }, fishPic(fav, { known: !!d.diary[fav.id] }), h('p', null, h('b', null, 'Ryba dne'), h('span', { class: 'hand' }, d.diary[fav.id] ? `Dnes má ${fav.name.toLowerCase()} hlad. Za úlovek je 6 šupin navíc.` : NOTES[fav.id]!.hint)))
        : missing.length
          ? h('div', { class: 'favour' }, fishPic(missing[have % missing.length]!, { known: false }), h('p', null, h('b', null, 'Ještě ti tu chybí'), h('span', { class: 'hand' }, NOTES[missing[have % missing.length]!.id]!.hint)))
          : '',
    );
    this.times.replaceChildren(...HOURS.map((t) => h('button', { type: 'button', role: 'radio', class: 'pick', 'aria-checked': String(t.id === this.hour), onclick: () => this.set({ hour: t.id }) }, glyph(t.id), h('span', null, t.name))));
    const me = PEOPLE.find((p) => p.id === d.outfit.who)!;
    const { mate } = this.save;
    this.crew.replaceChildren(
      h('button', { type: 'button', role: 'radio', class: 'pick', 'aria-checked': String(!this.two), onclick: () => this.set({ two: false }) }, portrait(me.id, d.outfit.hat, 34), h('span', null, me.name, h('small', null, 'v klidu, bez hodin'))),
      h('button', { type: 'button', role: 'radio', class: 'pick', 'aria-checked': String(this.two), onclick: () => this.set({ two: true }) }, h('span', { class: 'pair' }, portrait(me.id, d.outfit.hat, 34), portrait(mate.who, mate.hat, 34)), h('span', null, 'Ve dvou', h('small', null, 'tři minuty proti sobě'))),
    );
    this.mates.hidden = this.mateTitle.hidden = !this.two;
    this.el.classList.toggle('is-two', this.two);
    this.mates.replaceChildren(
      ...PEOPLE.filter((p) => p.id !== me.id).map((p) =>
        h('button', { type: 'button', role: 'radio', class: 'pick', 'aria-checked': String(p.id === mate.who), onclick: () => this.take(p.id) }, portrait(p.id, p.hat, 32), h('span', null, p.name)),
      ),
    );
    this.go.textContent = this.two ? 'Kdo z koho!' : 'Nahodit!';
  }
}
