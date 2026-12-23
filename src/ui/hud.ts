/** What lies over the water while somebody fishes. Little of it, the water is the game. */
import type { Save } from '../core/storage';
import { BAITS, type BaitId } from '../data/tackle';
import type { Catch, Rig } from '../game/fishing';
import type { Row } from '../game/races';
import type { Species } from '../data/species';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { prefersReducedMotion } from '../kit/settings';
import type { World } from '../scene/world';
import { cm, fishPic, picture, price, stamp } from './parts';
import { standings } from './races';
import { ownsItem } from './shop';

export interface HudActions {
  pause(): void;
  bait(id: BaitId): void;
  feed(): void;
  strip(rig: number): void;
  sound(n: string): void;
}

const ARC = 264;
const arc = (from: number, to: number, r: number): string => {
  const p = (v: number) => {
    const a = ((-ARC / 2 + v * ARC - 90) * Math.PI) / 180;
    return `${(60 + Math.cos(a) * r).toFixed(2)} ${(60 + Math.sin(a) * r).toFixed(2)}`;
  };
  return `M${p(from)}A${r} ${r} 0 ${(to - from) * ARC > 180 ? 1 : 0} 1 ${p(to)}`;
};

/** A brass spring scale: how hard the line is pulled, and around it how much strength the fish has left. */
class Dial {
  readonly el: HTMLElement;
  private needle: SVGElement;
  private power: SVGElement;
  private word: HTMLElement;
  private last = '';
  private at = 0;

  constructor(side: 0 | 1) {
    this.el = h('div', {
      class: `dial dial--${side}`,
      'aria-hidden': 'true',
      html: `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="57" fill="#c9a24a" stroke="#2f2823" stroke-width="3"/><circle cx="60" cy="60" r="57" fill="url(#brass)"/><circle cx="60" cy="60" r="46.5" fill="#f8f0dc" stroke="#2f2823" stroke-width="2"/><path d="${arc(0, 1, 51.5)}" class="dial__track"/><path d="${arc(0, 1, 51.5)}" class="dial__power" pathLength="100"/><path d="${arc(0, 0.56, 38)}" stroke="#7fa05a" class="dial__zone"/><path d="${arc(0.56, 0.8, 38)}" stroke="#e2ab3c" class="dial__zone"/><path d="${arc(0.8, 1, 38)}" stroke="#c4432f" class="dial__zone"/><g class="dial__needle"><path d="M60 66 L57.3 60 L60 23 L62.7 60Z" fill="#2f2823"/></g><circle cx="60" cy="60" r="6" fill="#c9a24a" stroke="#2f2823" stroke-width="2"/><defs><linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a3a10" stop-opacity=".45"/></linearGradient></defs></svg>`,
    });
    this.needle = this.el.querySelector('.dial__needle')!;
    this.power = this.el.querySelector('.dial__power')!;
    this.word = h('span', { class: 'dial__word' });
    this.el.append(this.word);
  }

  update(r: Rig, dt: number, junk: boolean): void {
    const on = r.state === 'fight';
    this.el.classList.toggle('is-on', on);
    if (!on) return;
    this.at += (Math.min(1.04, r.tension) - this.at) * Math.min(1, dt * 14);
    const shake = this.at > 0.82 ? (Math.random() - 0.5) * 7 : 0;
    this.needle.style.transform = `rotate(${(-ARC / 2 + this.at * ARC + shake).toFixed(1)}deg)`;
    this.power.style.strokeDasharray = `${(junk ? 0 : Math.max(0, r.stamina) * 100).toFixed(1)} 200`;
    const w = this.at > 0.84 && r.hold ? 'Povol!' : r.mode === 'air' ? 'Hop!' : r.mode === 'run' && !r.hold && r.stamina > 0 ? 'Táhne…' : r.hold ? 'Navíjíš' : 'Navíjej!';
    if (w !== this.last) {
      this.last = w;
      this.word.textContent = w;
      this.el.classList.toggle('is-hot', w === 'Povol!');
    }
  }
}

export class Hud {
  readonly el: HTMLElement;
  private purse: HTMLElement;
  private tip = h('div', { class: 'tip', role: 'status' });
  private tipT = 0;
  private dials = [new Dial(0), new Dial(1)];
  private bang = [0, 1].map((i) => h('span', { class: `bang bang--${i}` }, h('b', null, '!')));
  private box: HTMLButtonElement;
  private tray = h('div', { class: 'tray', hidden: true });
  private feedBtn: HTMLButtonElement;
  private strip = h('div', { class: 'strips' });
  private race = h('div', { class: 'racebox', hidden: true });
  private duo = h('div', { class: 'duobox', hidden: true });
  private clock: HTMLElement;
  private big = h('div', { class: 'countdown', 'aria-live': 'assertive' });
  private shouts = h('div', { class: 'shouts' });
  private shown = '';
  private bites = [0, 0];

  constructor(private save: Save, private world: World, private on: HudActions) {
    this.purse = h('div', { class: 'purse' });
    this.box = h('button', { type: 'button', class: 'baitbox', 'data-sound': 'open', 'aria-label': 'Vybrat návnadu', onclick: () => this.openTray() });
    this.feedBtn = h('button', { type: 'button', class: 'feed', 'data-sound': 'none', 'aria-label': 'Nakrmit ryby', onclick: on.feed });
    this.clock = h('span', { class: 'watch' });
    this.el = h(
      'div',
      { class: 'hud', 'data-nav': 'off' },
      h('div', { class: 'corner corner--tl' }, h('button', { type: 'button', class: 'gk-icon ink-icon', 'aria-label': 'Pauza', onclick: on.pause, html: ICON.pause })),
      h('div', { class: 'corner corner--tr' }, this.purse),
      this.race,
      this.duo,
      ...this.dials.map((d) => d.el),
      ...this.bang,
      this.shouts,
      this.big,
      this.tip,
      this.strip,
      h('div', { class: 'kit' }, this.tray, this.feedBtn, this.box),
    );
  }

  /** A new outing: which things are on the screen. */
  open(kind: 'volno' | 'duo' | 'zavod'): void {
    this.el.dataset.kind = kind;
    this.race.hidden = kind !== 'zavod';
    this.duo.hidden = kind !== 'duo';
    this.strip.replaceChildren();
    this.shouts.replaceChildren();
    this.count(null);
    this.shown = '';
    this.openTray(false);
    this.hint(null);
    for (const b of this.bang) b.classList.remove('is-on');
    this.money();
  }

  money(): void {
    this.purse.replaceChildren(price(this.save.data.scales));
  }

  /** Scales fly from a place on the screen to the purse. */
  earn(n: number, from: DOMRect | null): void {
    if (n <= 0) return;
    if (!from || prefersReducedMotion()) {
      this.money();
      return;
    }
    const to = this.purse.getBoundingClientRect();
    const k = Math.min(9, n);
    for (let i = 0; i < k; i++) {
      const s = picture('scale', 22, { className: 'coin' });
      this.el.append(s);
      const x0 = from.left + from.width * (0.3 + Math.random() * 0.4);
      const y0 = from.top + from.height * (0.3 + Math.random() * 0.4);
      const x1 = to.right - 24;
      const y1 = to.top + to.height / 2 - 8;
      s.animate(
        [
          { transform: `translate(${x0}px, ${y0}px) scale(.4)`, opacity: 0 },
          { transform: `translate(${x0 + (Math.random() - 0.5) * 90}px, ${y0 - 30 - Math.random() * 40}px) scale(1.15) rotate(${Math.random() * 90}deg)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.5,0,.8,.4)' },
          { transform: `translate(${x1}px, ${y1}px) scale(.8) rotate(200deg)`, opacity: 1 },
        ],
        { duration: 720 + i * 70, easing: 'ease-out' },
      ).finished.then(
        () => {
          s.remove();
          this.on.sound('coin');
          if (i === k - 1) this.money();
        },
        () => s.remove(),
      );
    }
  }

  // ---------------------------------------------------------------- hints

  /** A strip of paper with advice; without a time it stays until the next one. */
  hint(text: string | null, seconds = 0): void {
    this.tipT = seconds;
    if (text === null) {
      this.tip.classList.remove('is-on');
      return;
    }
    if (this.tip.innerHTML !== text) this.tip.innerHTML = text;
    this.tip.classList.add('is-on');
  }

  get hinting(): boolean {
    return this.tip.classList.contains('is-on');
  }

  // ---------------------------------------------------------------- baits

  setBait(id: BaitId): void {
    const b = BAITS.find((x) => x.id === id)!;
    this.box.replaceChildren(picture(`bait.${id}`, 46), h('span', null, b.name));
    this.openTray(false);
  }

  setFeeds(n: number, on: boolean): void {
    this.feedBtn.replaceChildren(picture('icon.krmeni', 40), h('span', null, on ? 'Krmí se' : n > 0 ? `Krmení ${n}×` : 'Došlo'));
    this.feedBtn.disabled = n <= 0 || on;
    this.feedBtn.classList.toggle('is-active', on);
  }

  openTray(on: boolean = !!this.tray.hidden): void {
    this.tray.hidden = !on;
    this.box.classList.toggle('is-open', on);
    if (!on) return;
    const mine = BAITS.filter((b) => ownsItem(this.save, 'bait', b.id, b.price));
    const worn = this.save.data.outfit.bait;
    this.tray.replaceChildren(
      ...mine.map((b, i) => h('button', { type: 'button', class: `tray__item ${b.id === worn ? 'is-on' : ''}`, 'data-sound': 'wear', 'aria-label': b.name, style: `--i:${i}`, onclick: () => this.on.bait(b.id) }, picture(`bait.${b.id}`, 44), h('span', null, b.name))),
      ...(mine.length < 2 ? [h('p', { class: 'tray__note' }, 'Další návnady mají v kůlně s výbavou.')] : []),
    );
  }

  /** keys 1–5 */
  pickBait(i: number): void {
    const b = BAITS.filter((x) => ownsItem(this.save, 'bait', x.id, x.price))[i];
    if (b && this.el.dataset.kind !== 'duo') this.on.bait(b.id);
  }

  get trayOpen(): boolean {
    return !this.tray.hidden;
  }

  // ---------------------------------------------------------------- catches

  /** Known fish: a strip at the side is enough. */
  catch(c: Catch, sp: Species, o: { record: boolean; first: boolean; scales: number; rig: number }): HTMLElement {
    const el = h(
      'button',
      { type: 'button', class: `strip strip--${o.rig}`, 'data-sound': 'none', onclick: () => this.on.strip(o.rig) },
      fishPic(sp, { known: true }),
      h('span', { class: 'strip__text' }, h('b', null, sp.name), h('span', null, cm(c.cm))),
      o.first ? stamp('Nová') : c.trophy ? stamp('Kapitální', 'blue') : o.record ? stamp('Rekord') : null,
      o.scales > 0 ? price(o.scales, { plus: true }) : null,
    );
    this.push(el, o.rig);
    return el;
  }

  note(icon: Node | null, title: string, text: string, rig = 0): HTMLElement {
    const el = h('button', { type: 'button', class: `strip strip--${rig} strip--note`, 'data-sound': 'none', onclick: () => this.on.strip(rig) }, icon, h('span', { class: 'strip__text' }, h('b', null, title), h('span', { class: 'hand' }, text)));
    this.push(el, rig);
    return el;
  }

  private push(el: HTMLElement, rig: number): void {
    for (const old of this.strip.querySelectorAll<HTMLElement>(`.strip--${rig}`)) this.fold(old);
    this.strip.append(el);
    void el.offsetWidth;
    el.classList.add('is-on');
  }

  fold(el?: HTMLElement): void {
    for (const e of el ? [el] : [...this.strip.children]) {
      e.classList.remove('is-on');
      setTimeout(() => e.remove(), 320);
    }
  }

  // ---------------------------------------------------------------- race and two players

  time(left: number): void {
    const s = Math.max(0, Math.ceil(left));
    const t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (this.clock.textContent !== t) {
      this.clock.textContent = t;
      this.clock.classList.toggle('is-late', s <= 15);
    }
  }

  board(rows: Row[]): void {
    const key = rows.map((r) => `${r.id}${r.cm}`).join();
    if (key === this.shown) return;
    this.shown = key;
    const { who, hat } = this.save.data.outfit;
    const i = rows.findIndex((r) => r.me);
    this.race.replaceChildren(this.clock, h('div', { class: 'racebox__me' }, h('b', null, `${i + 1}. místo`), h('span', null, cm(rows[i]!.cm))), standings(rows, { who, hat }));
  }

  scores(a: { name: string; cm: number; n: number }, b: { name: string; cm: number; n: number }): void {
    const key = `${a.cm} ${b.cm}`;
    if (key === this.shown) return;
    this.shown = key;
    const one = (p: typeof a, lead: boolean) => h('div', { class: `duobox__one ${lead ? 'is-lead' : ''}` }, h('b', null, p.name), h('span', null, cm(p.cm)));
    this.duo.replaceChildren(one(a, a.cm > b.cm), this.clock, one(b, b.cm > a.cm));
  }

  /** Somebody else has caught something. */
  shout(name: string, text: string): void {
    const el = h('div', { class: 'shout' }, h('b', null, name), h('span', { class: 'hand' }, text));
    this.shouts.replaceChildren(el);
    setTimeout(() => el.remove(), 3200);
  }

  /** three, two, one */
  count(text: string | null): void {
    this.big.replaceChildren(...(text ? [h('b', { class: Number(text) ? '' : 'is-go' }, text)] : []));
    if (text && !Number(text)) setTimeout(() => this.big.replaceChildren(), 900);
  }

  // ---------------------------------------------------------------- every frame

  bite(rig: number, on: boolean): void {
    this.bites[rig] = on ? 1 : 0;
    this.bang[rig]!.classList.toggle('is-on', on);
  }

  update(dt: number, rigs: readonly Rig[], w: number, hgt: number): void {
    if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.tip.classList.remove('is-on');
    rigs.forEach((r, i) => {
      this.dials[i]!.update(r, dt, !r.fish);
      if (!this.bites[i]) return;
      const s = this.world.spot(r.fx, 0.75, -0.9);
      this.bang[i]!.style.transform = `translate(${(s.u * w).toFixed(1)}px, ${(s.v * hgt).toFixed(1)}px)`;
    });
  }
}
