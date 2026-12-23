/** Things that lie on the bottom. */
export interface Find {
  id: string;
  name: string;
  text: string;
}

export const FINDS: Find[] = [
  { id: 'bota', name: 'Holínka', text: 'Levá. Pravou hledám už dvacet let.' },
  { id: 'konvice', name: 'Konvice', text: 'Babička po ní pátrá od svatby. Radši neříkej, kde byla.' },
  { id: 'budik', name: 'Budík', text: 'Zastavil se ve tři ráno. Zrovna když nejvíc braly.' },
  { id: 'lahev', name: 'Vzkaz v lahvi', text: '„Milý nálezce, kup cestou domů rohlíky. Babička.“' },
  { id: 'klic', name: 'Starý klíč', text: 'K našim dveřím nepatří. Že by k nějaké truhle?' },
  { id: 'kolo', name: 'Kolo', text: 'Zbytek kola dojel k rybníku beze mě. To bylo tehdy z kopce.' },
  { id: 'housle', name: 'Mandolína', text: 'Hraje pořád, jen trochu mokře.' },
  { id: 'truhla', name: 'Truhla', text: 'Zamčená! Chce to najít klíč.' },
];
/** the chest and the key belong together */
export const CHEST = { needs: ['klic', 'truhla'], scales: 80, text: 'Klíč pasuje! Uvnitř je sáček šupin a lísteček: „Na horší časy. Děda.“' };

const map = new Map(FINDS.map((f) => [f.id, f]));
export const findOf = (id: string): Find => map.get(id) ?? FINDS[0]!;
