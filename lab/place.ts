// ?misto=rybnik&cas=0.45&obdobi=leto&pocasi=jasno
import * as THREE from 'three';
import type { LocationId } from '../src/data/species';
import { Stage } from '../src/kit/game/three/stage';
import { loadSheets } from '../src/scene/atlas';
import { Bed, bedAt } from '../src/scene/bed';
import { cutouts, drawOrder } from '../src/scene/cutouts';
import { FishBody } from '../src/scene/fishmesh';
import { Ridges, SkyPaper } from '../src/scene/land';
import { setMood, type Season, type Weather } from '../src/scene/mood';
import { Kit, PLACES } from '../src/scene/places';
import { View } from '../src/scene/view';
import { Water } from '../src/scene/water';
import { paintTexture, rgb, U } from '../src/scene/wash';

const q = new URLSearchParams(location.search);
const place = PLACES[(q.get('misto') ?? 'rybnik') as LocationId];
const season = (q.get('obdobi') ?? 'leto') as Season;
await loadSheets(true);
paintTexture();
const scene = new THREE.Scene();
const view = new View();
const water = new Water();
const bed = new Bed();
const sky = new SkyPaper();
scene.add(sky.mesh, water.group, bed.group);
let built: THREE.Object3D[] = [];
const IDS = ['kapr_obecny', 'stika_obecna', 'okoun_ricni', 'lin_obecny', 'plotice_obecna', 'cejn_velky'];
const fish = IDS.map((id, i) => {
  const f = new FishBody(id);
  const L = [2.1, 2.2, 1, 1.3, 0.9, 1.6][i]!;
  f.mesh.scale.setScalar(L);
  f.u.uSketch!.value = i % 2;
  scene.add(f.mesh);
  return { f, L, x: ((i * 0.37 + 0.2) % 1) * 1.5 - 0.7, y: -1 - ((i * 0.61) % 1) * 4.2, z: -0.6 - ((i * 0.83) % 1) * 3 };
});
const stage = new Stage({
  canvas: document.getElementById('c') as HTMLCanvasElement,
  shadows: false,
  resize: (w, h) => {
    const f = view.resize(w, h);
    view.whole();
    U.uDepth.value = f.depth;
    U.uFlow.value = place.flow;
    water.resize(f.w, f.depth, view.dist);
    const shape = { half: f.w / 2, depth: f.depth, ...place.bed(f) };
    bed.build(shape, place.ground, f.bottom + 0.25, place.moss, f.bottom);
    sky.resize(f.w, f.top, 2.25, view.dist);
    for (const b of built) b.removeFromParent();
    const kit = new Kit(f, view.dist, place.ridges, shape, season, 7);
    place.build(kit);
    const ridges = new Ridges(place.ridges, f.w / 2, view.dist);
    const things = cutouts(kit.out);
    built = [ridges.group, things];
    scene.add(...built);
    const a = setMood({ clock: Number(q.get('cas') ?? 0.45), weather: (q.get('pocasi') ?? 'jasno') as Weather, season }, place.palette);
    sky.look(a);
    ridges.look(a);
    water.look({ sky: a.skyMid, low: a.skyLow, bank: a.bank, line: rgb('#24505c'), glint: { x: 0, lean: sky.discX * 0.3, strength: a.disc.strength, color: a.disc.glow } });
  },
  frame: (dt, t) => {
    U.uTime.value = t;
    view.update(dt, t, false);
    for (const o of fish) {
      const x = o.x * view.frame.w * 0.45;
      const y = Math.max(o.y, bedAt(bed.shape, x, o.z) + o.L * 0.25);
      o.f.mesh.position.set(x + Math.sin(t * 0.2 + o.y) * 0.4, y, o.z);
      o.f.mesh.renderOrder = drawOrder(o.z);
      o.f.look({ phase: t * 5 + o.x, amp: 0.035, bend: 0 });
    }
    stage.render(scene, view.camera);
  },
});
stage.renderer.toneMapping = THREE.NoToneMapping;
stage.start();
(window as unknown as { ready: boolean }).ready = true;
