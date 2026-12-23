/** Grandfather's notes on the back pages: what to try next. Three of them are open at a time. */
import type { Species } from './species';
import type { BaitId } from './tackle';
import { favourite, isDusk, isNight, taste, type Env } from '../game/rules';

/** something that happened by the water */
export type Deed =
  | { k: 'fish'; sp: Species; cm: number; env: Env; bait: BaitId; first: boolean; trophy: boolean; fed: boolean; /** how many this outing, with this one */ nth: number }
  | { k: 'find'; id: string }
  | { k: 'poke'; what: string }
  | { k: 'duck' }
  | { k: 'race'; level: number; rank: number }
  | { k: 'duo' };

export interface Mission {
  id: string;
  text: string;
  reward: number;
  need?: number;
  /** species that must be in the diary before it is offered */
  from?: number;
  /** what counts; a string counts every different one only once */
  test(d: Deed): boolean | string;
}

const fish = (ok: (d: Extract<Deed, { k: 'fish' }>) => boolean | string) => (d: Deed): boolean | string => d.k === 'fish' && ok(d);
const BARBELS = new Set(['kapr_obecny', 'hrouzek_obecny', 'hrouzek_kessleruv', 'mrenka_mramorovana', 'sumec_velky', 'sumecek_americky', 'parma_obecna_ricni', 'piskor_pruhovany', 'jeseter_maly', 'mnik_jednovousy', 'lin_obecny', 'sekavec_podunajsky', 'sekavcik_horsky']);
const TROUT = new Set(['pstruh_obecny_potocni', 'pstruh_duhovy_americky', 'siven_americky']);

export const MISSIONS: Mission[] = [
  { id: 'prvni', text: 'Chyť první rybu.', reward: 5, test: fish(() => true) },
  { id: 'mourek', text: 'Podrbej Mourka.', reward: 5, test: (d) => d.k === 'poke' && d.what === 'cat' },
  { id: 'tri', text: 'Chyť tři různé druhy.', reward: 10, need: 3, test: fish((d) => d.sp.id) },
  { id: 'dno', text: 'Chyť rybu, která žije u dna.', reward: 8, test: fish((d) => d.sp.zone === 'dno') },
  { id: 'kukurice', text: 'Pořiď kukuřici a něco na ni chyť.', reward: 12, test: fish((d) => d.bait === 'kukurice') },
  { id: 'kus40', text: 'Chyť rybu delší než 40 cm.', reward: 12, test: fish((d) => d.cm > 40) },
  { id: 'vyprava', text: 'Chyť pět ryb za jednu výpravu.', reward: 12, test: fish((d) => d.nth >= 5) },
  { id: 'reka', text: 'Vydej se na řeku a chyť tam tři ryby.', reward: 15, need: 3, from: 5, test: fish((d) => d.env.place === 'reka') },
  { id: 'noc', text: 'Chyť rybu po setmění.', reward: 12, test: fish((d) => isNight(d.env.clock)) },
  { id: 'rohlik', text: 'Chyť rybu na rohlík.', reward: 12, test: fish((d) => d.bait === 'rohlik') },
  { id: 'krmeni', text: 'Nakrm ryby a pak tam dvě chyť.', reward: 12, need: 2, test: fish((d) => d.fed) },
  { id: 'dvojcata', text: 'Chyť plotici i perlína. Poznáš je od sebe?', reward: 15, need: 2, test: fish((d) => (d.sp.id === 'plotice_obecna' || d.sp.id === 'perlin_ostrobrichy') && d.sp.id) },
  { id: 'haraburdi', text: 'Vytáhni ze dna něco, co není ryba.', reward: 12, test: (d) => d.k === 'find' },
  { id: 'chut', text: 'Chyť rybu na její nejoblíbenější návnadu.', reward: 12, from: 6, test: fish((d) => taste(d.sp, d.bait) >= taste(d.sp, favourite(d.sp)) - 0.01) },
  { id: 'okres', text: 'Přivez medaili z okresních závodů.', reward: 20, from: 6, test: (d) => d.k === 'race' && d.rank <= 3 },
  { id: 'trpytka', text: 'Chyť dravou rybu na třpytku.', reward: 18, from: 8, test: fish((d) => d.bait === 'trpytka' && d.sp.diet === 'dravec') },
  { id: 'vousy', text: 'Chyť tři druhy ryb s vousky.', reward: 18, need: 3, from: 8, test: fish((d) => BARBELS.has(d.sp.id) && d.sp.id) },
  { id: 'kachna', text: 'Ufoukni kachně rohlík přímo před zobákem.', reward: 15, from: 8, test: (d) => d.k === 'duck' },
  { id: 'necas', text: 'Chyť rybu v dešti, ve sněžení nebo v mlze.', reward: 12, from: 8, test: fish((d) => d.env.weather === 'dest' || d.env.weather === 'snih' || d.env.weather === 'mlha') },
  { id: 'kapital', text: 'Chyť kapitální kus. Dostane do deníku razítko.', reward: 20, from: 10, test: fish((d) => d.trophy) },
  { id: 'svitani', text: 'Chyť rybu, když svítá nebo se stmívá.', reward: 12, from: 10, test: fish((d) => isDusk(d.env.clock)) },
  { id: 'pstruh', text: 'Chyť na potoce pstruha nebo sivena.', reward: 18, from: 12, test: fish((d) => d.env.place === 'potok' && TROUT.has(d.sp.id)) },
  { id: 'muska', text: 'Chyť tři ryby na mušku.', reward: 18, need: 3, from: 12, test: fish((d) => d.bait === 'muska') },
  { id: 'duo', text: 'Zarybař si s někým ve dvou.', reward: 15, from: 12, test: (d) => d.k === 'duo' },
  { id: 'kus80', text: 'Chyť rybu delší než 80 cm.', reward: 25, from: 14, test: fish((d) => d.cm > 80) },
  { id: 'chranena', text: 'Chyť a zase pusť tři chráněné druhy.', reward: 20, need: 3, from: 15, test: fish((d) => !!d.sp.protected && d.sp.id) },
  { id: 'cizinci', text: 'Chyť pět druhů, které k nám připluly z ciziny.', reward: 25, need: 5, from: 16, test: fish((d) => !!d.sp.origin && d.sp.id) },
  { id: 'kraj', text: 'Přivez medaili z krajských závodů.', reward: 30, from: 16, test: (d) => d.k === 'race' && d.level >= 1 && d.rank <= 3 },
  { id: 'zvon', text: 'Rozezvoň zvon zatopené kaple.', reward: 15, from: 20, test: (d) => d.k === 'poke' && d.what === 'bell' },
  { id: 'sih', text: 'Chyť na přehradě síha.', reward: 25, from: 22, test: fish((d) => d.sp.id.startsWith('sih_')) },
  { id: 'sumec', text: 'Chyť sumce velkého.', reward: 35, from: 24, test: fish((d) => d.sp.id === 'sumec_velky') },
  { id: 'metr', text: 'Chyť rybu delší než metr.', reward: 40, from: 28, test: fish((d) => d.cm > 100) },
  { id: 'mistr', text: 'Vyhraj mistrovství.', reward: 60, from: 30, test: (d) => d.k === 'race' && d.level === 2 && d.rank === 1 },
  { id: 'legenda', text: 'Chyť legendární rybu.', reward: 45, from: 30, test: fish((d) => d.sp.rarity === 5) },
  { id: 'losos', text: 'Chyť lososa, který se vrací domů z moře.', reward: 60, from: 40, test: fish((d) => d.sp.id === 'losos_obecny') },
];

const map = new Map(MISSIONS.map((m) => [m.id, m]));
export const missionOf = (id: string): Mission => map.get(id)!;
