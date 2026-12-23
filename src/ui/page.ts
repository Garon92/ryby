/** One page of the diary. The same page opens after a catch and in the book. */
import { NOTES } from '../data/notes';
import { DIET_LABEL, RARITY_LABEL, ZONE_LABEL, type Species } from '../data/species';
import { baitOf } from '../data/tackle';
import { WATERS, waterOf } from '../data/waters';
import type { Entry } from '../game/progress';
import { favourite, isTrophy } from '../game/rules';
import { h } from '../kit/dom';
import { speak } from '../kit/speech';
import { catPic, cm, day, fishPic, GLYPH, glyph, inking, stamp, waterIcon } from './parts';

export interface PageOptions {
  /** the fish has just been caught: its size and what is new about it */
  fresh?: { cm: number; first: boolean; record: boolean; trophy: boolean; before: number };
}

/** Text for reading aloud. */
export function spoken(sp: Species, entry: Entry | undefined): string {
  const n = NOTES[sp.id]!;
  if (!entry) return n.hint;
  return `${sp.name}. ${n.note} ${sp.facts.join(' ')}`;
}

/** Tape measure under the fish. */
function ruler(value: number): HTMLElement {
  const max = Math.max(5, Math.ceil(value / 5) * 5);
  const step = max > 90 ? 10 : max > 30 ? 5 : 1;
  const bar = h('div', { class: 'ruler', 'aria-hidden': 'true' });
  bar.style.setProperty('--len', `${(value / max) * 100}%`);
  for (let v = 0; v <= max; v += step) {
    const big = v % (step * (step === 1 ? 5 : 2)) === 0;
    const t = h('i', { class: big ? 'is-big' : '' }, big && v > 0 ? h('b', null, String(v)) : null);
    t.style.left = `${(v / max) * 100}%`;
    bar.append(t);
  }
  return bar;
}

/** Fish and Mourek in the same scale. */
function besideCat(sp: Species, size: number): HTMLElement {
  const CAT = 46; // cm, sitting, from the paws to the ears
  // the fish is long, the cat is tall: whichever is bigger decides
  const k = Math.min(230 / size, 78 / CAT);
  const pic = fishPic(sp, { known: true, now: true, className: 'beside__fish' });
  pic.style.width = `${Math.max(7, size * k)}px`;
  return h('div', { class: `beside ${size * k > 110 ? 'is-long' : ''}`, role: 'img', 'aria-label': `Vedle Mourka: ${cm(size)}` }, catPic(CAT * k, 'alert'), pic);
}

function where(sp: Species): HTMLElement {
  return h('p', { class: 'where' }, ...WATERS.filter((w) => sp.locations.includes(w.id)).map((w) => h('span', { class: 'chip' }, waterIcon(w.id), w.name)), sp.night ? h('span', { class: 'chip chip--night' }, glyph('noc'), 'Hlavně v noci') : null);
}

export function fishPage(sp: Species, entry: Entry | undefined, o: PageOptions = {}): HTMLElement {
  const n = NOTES[sp.id]!;
  const f = o.fresh;
  const read = h('button', { type: 'button', class: 'read', 'aria-label': 'Přečíst nahlas', 'data-sound': 'none', html: GLYPH.read, onclick: () => speak(spoken(sp, entry)) });
  if (!entry)
    return h(
      'article',
      { class: 'page page--lost' },
      h('header', { class: 'page__head' }, h('h2', { class: 'washed', 'aria-label': 'Jméno se rozpilo' }, sp.name), h('p', { class: 'latin washed' }, sp.latin)),
      fishPic(sp, { known: false, big: true, className: 'page__fish' }),
      h('p', { class: 'hand' }, `„${n.hint}“`),
      where(sp),
      h('p', { class: 'page__small' }, 'Chyť ji a barvy i jméno se vrátí.'),
      read,
    );
  const size = f?.cm ?? entry.best;
  const stamps = [
    f?.first ? stamp('Nová ryba', 'red') : f?.record ? stamp('Nový rekord', 'red') : null,
    isTrophy(sp, f?.cm ?? entry.best) ? stamp('Kapitální kus', 'blue') : null,
    sp.protected ? stamp('Chráněná', 'green') : null,
  ].filter((x): x is HTMLElement => !!x);
  const facts = h('ul', { class: 'facts' }, ...sp.facts.map((x) => h('li', null, x)));
  const once = entry.place ? `Poprvé ${day(entry.day)} ${waterOf(entry.place).at}${entry.bait ? `, na ${ON[entry.bait]}` : ''}.` : entry.day ? `Poprvé ${day(entry.day)}.` : '';
  return h(
    'article',
    { class: `page ${f?.first ? 'page--new' : ''}` },
    h('header', { class: 'page__head' }, h('h2', null, sp.name, sp.alias ? h('small', null, ` (${sp.alias})`) : null), h('p', { class: 'latin' }, sp.latin, ' · čeleď ', sp.family)),
    h('div', { class: 'page__plate' }, f?.first ? inking(sp) : fishPic(sp, { known: true, big: true }), ruler(size)),
    h(
      'div',
      { class: 'page__row' },
      h('p', { class: 'page__size' }, h('b', null, cm(size)), f ? (f.first ? '' : f.record ? ` · předtím ${cm(f.before)}` : ` · nejdelší ${cm(entry.best)}`) : ` · chyceno ${entry.n}×`),
      ...stamps,
    ),
    h('p', { class: 'hand' }, `„${n.note}“`),
    h('div', { class: 'page__more' }, facts, besideCat(sp, size)),
    // a new fish is looked at first; where it lives and what it eats waits in the book
    f ? null : where(sp),
    f ? null : h(
      'dl',
      { class: 'table' },
      h('div', null, h('dt', null, 'Kde ji hledat'), h('dd', null, ZONE_LABEL[sp.zone].text)),
      h('div', null, h('dt', null, 'Co jí'), h('dd', null, DIET_LABEL[sp.diet].text)),
      h('div', null, h('dt', null, 'Nejraději má'), h('dd', null, baitOf(favourite(sp)).name.toLowerCase())),
      h('div', null, h('dt', null, 'Jak je vzácná'), h('dd', null, RARITY_LABEL[sp.rarity].toLowerCase())),
      sp.origin ? h('div', null, h('dt', null, 'Odkud je'), h('dd', null, sp.origin)) : null,
    ),
    once && !f ? h('p', { class: 'page__small' }, once) : null,
    read,
  );
}

const ON = { zizala: 'žížalu', kukurice: 'kukuřici', rohlik: 'rohlík', trpytka: 'třpytku', muska: 'mušku' } as const;
