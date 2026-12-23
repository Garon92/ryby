/** The first fish: one sentence for whatever the rod is doing right now. */
import type { Rig } from '../game/fishing';
import { key } from './parts';

export type Hands = 'touch' | 'mouse' | 'keys';

export function lessonLine(r: Rig, hands: Hands): string | null {
  const tap = hands === 'mouse' ? 'Klikni' : 'Ťukni';
  switch (r.state) {
    case 'idle':
      return hands === 'keys' ? `Šipkami namiř a ${key('mezerníkem')} nahoď.` : `${tap} do vody. Tam nahodíme.`;
    case 'fly':
      return 'Letí!';
    case 'sink':
    case 'wait':
      return r.fish ? 'Ochutnává. Ještě počkej…' : 'Teď potichu. Čekáme, až nějaká zabere.';
    case 'bite':
      return hands === 'keys' ? `Splávek je pod vodou! ${key('Mezerník')}!` : `Splávek je pod vodou. ${tap}!`;
    case 'fight':
      if (r.tension > 0.78 && r.hold) return 'Moc to napínáš. Na chvilku pusť!';
      if (r.mode === 'run' && !r.hold) return 'Ryba táhne pryč. Nech ji, ať se unaví.';
      return r.hold ? 'Výborně, navíjej!' : hands === 'keys' ? `Drž ${key('mezerník')} a navíjej.` : hands === 'mouse' ? 'Drž tlačítko a navíjej.' : 'Drž prst na obrazovce a navíjej.';
    default:
      return null;
  }
}

/** Advice for mistakes. */
export const OOPS: Record<'early' | 'miss' | 'snap' | 'slip', string> = {
  early: 'Moc brzo! Zasekni, až splávek zajede pod vodu.',
  miss: 'Pozdě, už je pryč. Zkus to příště rychleji.',
  snap: 'Prasklo to! Když ručička leze do červené, pusť.',
  slip: 'Vysmekla se. Když vlasec povolí, navíjej.',
};
