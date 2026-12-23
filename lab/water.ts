import * as THREE from 'three';
import { Stage } from '../src/kit/game/three/stage';
import { Bed, bedAt } from '../src/scene/bed';
import { FishBody } from '../src/scene/fishmesh';
import { View } from '../src/scene/view';
import { Water } from '../src/scene/water';
import { paintTexture, rgb, U } from '../src/scene/wash';

const q = new URLSearchParams(location.search);
paintTexture();
const scene = new THREE.Scene();
const view = new View();
const water = new Water();
const bed = new Bed();
scene.add(water.group, bed.group);
const set = (u: { value: THREE.Vector3 }, h: string) => u.value.set(...rgb(h));
const day = { top: '#9fd4c4', mid: '#4f9c9a', deep: '#22545f' };
set(U.uTop, day.top); set(U.uMid, day.mid); set(U.uDeep, day.deep);
scene.background = new THREE.Color(0xdfe9e4);
water.look({ sky: rgb('#a9d2e2'), low: rgb('#f0ead2'), bank: rgb('#6f8f55'), line: rgb('#24505c'), glint: { x: -3, lean: 1, strength: 0.7, color: rgb('#fff6d8') } });
const IDS = (q.get('fish') ?? 'kapr_obecny,stika_obecna,okoun_ricni,lin_obecny,uhor_ricni,sumec_velky,plotice_obecna,cejn_velky,candat_obecny,perlin_ostrobrichy').split(',');
const fish = IDS.map((id, i) => {
  const f = new FishBody(id);
  const L = [3.2, 3, 1.4, 1.8, 3, 5, 1.1, 2, 2.6, 1.2][i % 10]!;
  f.mesh.scale.setScalar(L);
  f.u.uSketch!.value = i % 2 ? 1 : 0;
  scene.add(f.mesh);
  return { f, L, x: ((i * 0.37) % 1) * 14 - 7, y: -1 - ((i * 0.61) % 1) * 4.2, z: -0.6 - ((i * 0.83) % 1) * 5 };
});
const stage = new Stage({
  canvas: document.getElementById('c') as HTMLCanvasElement,
  shadows: false,
  resize: (w, h) => {
    const f = view.resize(w, h);
    view.whole();
    U.uDepth.value = f.depth;
    water.resize(f.w, f.depth, view.dist);
    bed.build({ half: f.w / 2, depth: f.depth, left: 0, right: 3, seed: 2, rough: 0.22 }, (q.get('dno') as 'mud') ?? 'mud', f.bottom + 0.25, 0.4, f.bottom);
  },
  frame: (dt, t) => {
    U.uTime.value = t;
    view.update(dt, t, false);
    for (const o of fish) {
      const y = Math.max(o.y, bedAt(bed.shape, o.x, o.z) + o.L * 0.25);
      o.f.mesh.position.set(o.x + Math.sin(t * 0.2 + o.y) * 0.4, y, o.z);
      o.f.look({ phase: t * 5 + o.x, amp: 0.035, bend: 0 });
    }
    stage.render(scene, view.camera);
  },
});
stage.renderer.toneMapping = THREE.NoToneMapping;
stage.start();
(window as unknown as { ready: boolean }).ready = true;
