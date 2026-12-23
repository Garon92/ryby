// The living scene with a simulation, without the game around it.
// ?misto=rybnik&cas=0.45&obdobi=leto&pocasi=jasno&kdo=kluk&cepice=slamak&prut=liskovy&navnada=zizala&splavek=klasik&dva=1&vanoce=1&vodnik=1&zna=vse
import * as THREE from 'three';
import { Rng } from '../src/core/rng';
import { SPECIES, type LocationId } from '../src/data/species';
import { baitOf, rodOf, type FloatId } from '../src/data/tackle';
import { Fishing } from '../src/game/fishing';
import type { Level } from '../src/game/rules';
import { Stage } from '../src/kit/game/three/stage';
import { loadSheets } from '../src/scene/atlas';
import type { Season, Weather } from '../src/scene/mood';
import type { Who } from '../src/scene/puppet';
import { paintTexture } from '../src/scene/wash';
import { World, type Person } from '../src/scene/world';

const q = new URLSearchParams(location.search);
const get = (k: string, d: string) => q.get(k) ?? d;
await loadSheets(true);
paintTexture();
const world = new World();
const place = get('misto', 'rybnik') as LocationId;
const person = (side: 1 | -1, who: string): Person => ({ who: who as Who, hat: get('cepice', 'slamak'), rod: rodOf(get('prut', 'liskovy')), bait: baitOf(get('navnada', 'zizala')), float: get('splavek', 'klasik') as FloatId, side });
const people = [person(1, get('kdo', 'kluk'))];
if (q.has('dva')) people.push(person(-1, 'holka'));
const mood = { clock: Number(get('cas', '0.45')), weather: get('pocasi', 'jasno') as Weather, season: get('obdobi', 'leto') as Season };
const known = new Set(get('zna', '') === 'vse' ? SPECIES.map((s) => s.id) : ['kapr_obecny', 'plotice_obecna', 'okoun_ricni', 'pstruh_obecny_potocni', 'jelec_tloust', 'cejn_velky']);
world.known = known;
let game!: Fishing;
let fast = 1;
const stage = new Stage({
  canvas: document.getElementById('c') as HTMLCanvasElement,
  shadows: false,
  resize: (w, h) => {
    world.resize(w, h);
  },
  frame: (dt, t) => {
    for (let i = 0; i < fast; i++) {
      game.step(dt);
      for (const e of game.events) {
        (window as any).log.push(e.k);
        world.play(e);
      }
      game.events.length = 0;
    }
    world.update(dt, t);
    stage.render(world.scene, world.view.camera);
  },
});
stage.renderer.toneMapping = THREE.NoToneMapping;
(window as any).log = [];
world.open({ place, mood, people, cat: true, xmas: q.has('vanoce'), vodnik: q.has('vodnik') });
game = new Fishing({ pool: world.pool(), env: { place, clock: mood.clock, weather: mood.weather, season: mood.season }, rng: new Rng(Number(get('semeno', '5'))), level: get('uroven', 'normalni') as Level, rigs: people.map((p) => ({ side: p.side, rod: p.rod, bait: p.bait })), known });
world.game = game;
stage.start();
const canvas = stage.renderer.domElement;
let down = false;
canvas.addEventListener('pointerdown', (e) => {
  const r = game.rigs[0]!;
  const p = world.under(e.clientX / stage.width, e.clientY / stage.height);
  down = true;
  if (r.state === 'idle') world.aiming[0] = { x: p.x, y: p.y, far: false, deep: r.bait.way !== 'hladina' };
  else game.press(0);
});
canvas.addEventListener('pointermove', (e) => {
  world.view.lookX = (e.clientX / stage.width) * 2 - 1;
  const aim = world.aiming[0];
  if (!aim) return;
  const p = world.under(e.clientX / stage.width, e.clientY / stage.height);
  const [a, b] = game.limits(0);
  aim.x = Math.max(a, Math.min(b, p.x));
  aim.y = p.y;
});
window.addEventListener('pointerup', () => {
  if (!down) return;
  down = false;
  const aim = world.aiming[0];
  if (aim) {
    game.cast(0, aim.x, aim.y);
    world.aiming[0] = null;
  } else game.release(0);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'd') {
    world.letGo(0);
    game.done(0);
  }
});
Object.assign(window, { world, game, stage, THREE, speed: (n: number) => (fast = n), ready: true });
