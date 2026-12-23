import type { Art } from './brush';
import * as B from './beasts';
import * as F from './folk';
import * as G from './ground';
import * as H from './houses';
import * as W from './plants';
import * as X from './things';
import * as T from './trees';
import * as Z from './winter';

/** name → picture; painted one by one so the page can show progress */
export const LIST: Record<string, () => Record<string, Art>> = {
  oak: () => { const t = T.oak(3); return { 'oak.wood': t.wood, 'oak.leaf': t.leaf }; },
  willow: () => { const t = T.willow(5); return { 'willow.wood': t.wood, 'willow.leaf': t.leaf }; },
  birch: () => { const t = T.birch(8); return { 'birch.wood': t.wood, 'birch.leaf': t.leaf }; },
  poplar: () => { const t = T.poplar(11); return { 'poplar.wood': t.wood, 'poplar.leaf': t.leaf }; },
  spruce: () => ({ spruce: T.spruce(14) }),
  pine: () => ({ pine: T.pine(17) }),
  bush: () => { const t = T.bush(21); return { 'bush.wood': t.wood, 'bush.leaf': t.leaf }; },
  cattail: () => ({ cattail1: W.cattail(31), cattail2: W.cattail(32, 230, 520, 2) }),
  reed: () => ({ reed1: W.reed(33), reed2: W.reed(34, 250, 540, 5) }),
  grass: () => ({ grass1: W.grass(35), grass2: W.grass(36, 280, 130, 0.75) }),
  iris: () => ({ iris: W.iris(37) }),
  milfoil: () => ({ milfoil1: W.milfoil(41), milfoil2: W.milfoil(42, 170, 520, 2) }),
  pondweed: () => ({ pondweed1: W.pondweed(43), pondweed2: W.pondweed(44, 190, 520, 2) }),
  elodea: () => ({ elodea: W.elodea(45) }),
  ribbon: () => ({ ribbon1: W.ribbon(46), ribbon2: W.ribbon(47, 210, 470, 7) }),
  lilypad: () => ({ lilypad1: W.lilypad(51), lilypad2: W.lilypad(54) }),
  lily: () => ({ lily1: W.lily(52, '#fdfaf2', '#dfe0e6'), lily2: W.lily(53, '#f3b7c4', '#d27f98') }),
  fern: () => ({ fern: W.fern(55) }),
  stone: () => ({ stone1: G.stone(61, 270, 170, '#9a9284'), stone2: G.stone(62, 200, 140, '#8d939c'), stone3: G.stone(63, 330, 250, '#8f8b84', { moss: true }), stone4: G.stone(64, 170, 110, '#b39d7c') }),
  pebbles: () => ({ pebbles: G.pebbles(65) }),
  log: () => ({ log: G.log(66) }),
  stump: () => ({ stump: G.stump(67) }),
  snag: () => ({ snag: G.snag(68) }),
  mussel: () => ({ mussel: G.mussel(69) }),
  crayfish: () => ({ crayfish: G.crayfish(70) }),
  church: () => ({ church: H.church(81) }),
  house: () => ({ house1: H.house(82, '#f3e3bd', '#c0604a'), house2: H.house(83, '#e6cfa9', '#a8564a'), house3: H.house(84, '#e9dcc9', '#b9714f') }),
  cottage: () => ({ cottage: H.cottage(85) }),
  mill: () => ({ mill: H.mill(86), wheel: H.wheel(87) }),
  bridge: () => ({ bridge: H.bridge(88) }),
  dam: () => ({ dam: H.dam(89) }),
  haystack: () => ({ haystack: H.haystack(90) }),
  fence: () => ({ fence: H.fence(91), fence2: H.fence(92, 330, 80, true) }),
  chapel: () => ({ chapel: H.chapel(93), bell: H.bell(94) }),
  ruin: () => ({ ruin: H.ruin(95) }),
  well: () => ({ well: H.well(96) }),
  signpost: () => ({ signpost: H.signpost(97) }),
  shrine: () => ({ shrine: H.shrine(98) }),
  orchard: () => { const t = H.orchard(99); return { 'orchard.wood': t.wood, 'orchard.leaf': t.leaf }; },
  ...Object.fromEntries(
    Object.entries(F.LOOKS).map(([who, l], i) => [
      who,
      () => ({
        [`${who}.legs`]: F.legs(101 + i, l), [`${who}.torso`]: F.torso(111 + i, l), [`${who}.arm1`]: F.upperArm(121 + i, l), [`${who}.arm2`]: F.lowerArm(131 + i, l),
        ...Object.fromEntries((['calm', 'blink', 'happy', 'wow'] as const).map((m) => [`${who}.${m}`, F.head(141 + i, l, m)])),
      }),
    ]),
  ),
  hats: () => Object.fromEntries((['slamak', 'ksiltovka', 'klobouk', 'kulich', 'kapitan', 'zabak', 'vodnik', 'santa'] as const).map((k, i) => [`hat.${k}`, F.hat(151 + i, k)])),
  cat: () => ({ 'cat.body': F.catBody(161), 'cat.tail': F.catTail(162), 'cat.calm': F.catHead(163, 'calm'), 'cat.alert': F.catHead(163, 'alert'), 'cat.sleep': F.catHead(163, 'sleep') }),
  vodnik: () => ({ vodnik: F.vodnik(165) }),
  duck: () => ({ duck1: B.duck(171, true), duck2: B.duck(172, false), duckling: B.duckling(173) }),
  heron: () => ({ heron: B.heron(174) }),
  kingfisher: () => ({ kingfisher1: B.kingfisher(175, false), kingfisher2: B.kingfisher(176, true) }),
  dragonfly: () => ({ dragonfly1: B.dragonfly(177, '#4f9fc4'), dragonfly2: B.dragonfly(178, '#5fa35a'), dragonwing: B.dragonwing(179) }),
  frog: () => ({ frog: B.frog(180) }),
  swallow: () => ({ swallow: B.swallow(181), bat: B.bat(182) }),
  butterfly: () => ({ butterfly1: B.butterfly(183, '#f0c24a'), butterfly2: B.butterfly(184, '#7fa8d0'), butterfly3: B.butterfly(185, '#f6efdf') }),
  fry: () => ({ fry: B.fry(186) }),
  baits: () => Object.fromEntries(X.BAITS.map((k, i) => [`bait.${k}`, X.bait(201 + i, k)])),
  floats: () => Object.fromEntries(X.FLOATS.map((k, i) => [`float.${k}`, X.float(211 + i, k)])),
  junk: () => Object.fromEntries(X.JUNK.map((k, i) => [`junk.${k}`, X.junk(221 + i, k)])),
  icons: () => Object.fromEntries(X.ICONS.map((k, i) => [`icon.${k}`, X.icon(231 + i, k)])),
  scale: () => ({ scale: X.scale(241) }),
  pier: () => ({ deck: X.deck(242), post: X.post(248) }),
  boat: () => ({ boat: X.boat(243) }),
  bare: () => Object.fromEntries((['oak', 'willow', 'birch', 'poplar', 'bush', 'orchard'] as const).map((k, i) => [`${k}.bare`, T.bare(k, 251 + i)])),
  winter: () => ({ snowman: Z.snowman(261), xmas: Z.xmas(262), sled: Z.sled(263), ice1: Z.ice(264), ice2: Z.ice(265, 240, 74) }),
  bucket: () => ({ bucket: X.bucket(244), lantern1: X.lantern(245, false), lantern2: X.lantern(245, true), stool: X.stool(246), box: X.box(247) }),
};
