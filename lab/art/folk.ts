/** People and the cat, in parts: the game moves them like paper puppets. Everybody looks to the right. */
import { Art, blend, spline, type P } from './brush';

export interface Look {
  skin: string;
  hair: string;
  style: 'mop' | 'braid' | 'bald' | 'bun';
  shirt: string;
  shirt2: string;
  pattern: 'stripes' | 'plain' | 'checks' | 'dots';
  over: string;
  /** what is over the shirt */
  cut: 'dungarees' | 'coat' | 'vest' | 'cardigan';
  pants: string;
  boots: string;
  old?: boolean;
  lash?: boolean;
}

export const LOOKS: Record<string, Look> = {
  kluk: { skin: '#f3c9a2', hair: '#7a4a2a', style: 'mop', shirt: '#f3ead6', shirt2: '#c9503f', pattern: 'stripes', over: '#5b82a8', cut: 'dungarees', pants: '#5b82a8', boots: '#4f7a55' },
  holka: { skin: '#f6d0ae', hair: '#c9682f', style: 'braid', shirt: '#5f9aa0', shirt2: '#f3ead6', pattern: 'dots', over: '#eebc45', cut: 'coat', pants: '#5a6d92', boots: '#b9483c', lash: true },
  deda: { skin: '#eebf98', hair: '#e9e6df', style: 'bald', shirt: '#c8604c', shirt2: '#efe2c4', pattern: 'checks', over: '#7f8a4e', cut: 'vest', pants: '#8a6d4e', boots: '#4d5a48', old: true },
  babicka: { skin: '#f3cdb0', hair: '#cfcbd0', style: 'bun', shirt: '#f3ead6', shirt2: '#d9869a', pattern: 'dots', over: '#8f78ab', cut: 'cardigan', pants: '#5d6f8d', boots: '#a85a6a', old: true, lash: true },
};

const shape = (p: P[], closed = true) => spline(p, closed, 6);

function paint(a: Art, p: P[], color: string, w = 3, shade = true): void {
  a.body(p, blend(color, '#fff4da', 0.16), { to: color, blot: 30, rim: 0.14, grain: 0.14 });
  if (shade) {
    const xs = p.map((v) => v[0]);
    const ys = p.map((v) => v[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const c = a.c;
    c.save();
    a.trace(p);
    c.clip();
    a.glaze([[x0 + (x1 - x0) * 0.64, y0 - 4], [x1 + 4, y0 - 4], [x1 + 4, y1 + 4], [x0, y1 + 4], [x0, y0 + (y1 - y0) * 0.86], [x0 + (x1 - x0) * 0.5, y0 + (y1 - y0) * 0.76]], '#a99bb8', { alpha: 0.55, soft: (x1 - x0) * 0.07 });
    c.restore();
  }
  a.contour(p, w, { gaps: 0.03, light: 0.35 });
}

function cloth(a: Art, p: P[], l: Look): void {
  const xs = p.map((v) => v[0]);
  const ys = p.map((v) => v[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  a.body(p, l.shirt, { rim: 0.1, grain: 0.12 });
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  if (l.pattern === 'stripes') for (let y = y0 + 5; y < y1; y += 17) a.pen([[x0 - 4, y - 2], [(x0 + x1) / 2, y + 3], [x1 + 4, y - 2]], 7.5, { from: 1, to: 1, color: l.shirt2, alpha: 0.95 });
  if (l.pattern === 'checks') {
    for (let y = y0 + 4; y < y1; y += 16) a.pen([[x0, y], [x1, y]], 5, { from: 1, to: 1, color: l.shirt2, alpha: 0.65 });
    for (let x = x0 + 4; x < x1; x += 16) a.pen([[x, y0], [x, y1]], 5, { from: 1, to: 1, color: l.shirt2, alpha: 0.65 });
  }
  if (l.pattern === 'dots') for (let y = y0 + 6; y < y1; y += 13) for (let x = x0 + (Math.round(y) % 2) * 6; x < x1; x += 14) a.body(a.blob(x, y, 2.6, 2.6, 0.05, 6), l.shirt2, { rim: 0 });
  a.glaze([[x0 + (x1 - x0) * 0.62, y0], [x1, y0], [x1, y1], [x0 + (x1 - x0) * 0.7, y1]], '#a99bb8', { alpha: 0.5, soft: 4 });
  c.restore();
}

/** pivot of the hip: 36, 34 */
export function legs(seed: number, l: Look): Art {
  const a = new Art(190, 176, seed);
  const leg = (dx: number, dy: number, dark: number) => {
    const col = blend(l.pants, '#3a3550', dark);
    const boot = blend(l.boots, '#3a3550', dark);
    const b = shape([[106 + dx, 78 + dy], [138 + dx, 78 + dy], [140 + dx, 122 + dy], [160 + dx, 134 + dy], [172 + dx, 146 + dy], [170 + dx, 158 + dy], [110 + dx, 158 + dy], [105 + dx, 140 + dy]]);
    const thigh = shape([[24 + dx, 16 + dy], [70 + dx, 12 + dy], [118 + dx, 13 + dy], [140 + dx, 28 + dy], [140 + dx, 60 + dy], [138 + dx, 90 + dy], [108 + dx, 90 + dy], [108 + dx, 58 + dy], [70 + dx, 56 + dy], [28 + dx, 58 + dy], [16 + dx, 38 + dy]]);
    paint(a, thigh, col);
    paint(a, b, boot);
    a.pen([[104 + dx, 80 + dy], [122 + dx, 84 + dy], [141 + dx, 79 + dy]], 6, { from: 1, to: 1, color: blend(boot, '#fff4da', 0.35) });
    a.pen([[104 + dx, 86 + dy], [122 + dx, 90 + dy], [141 + dx, 85 + dy]], 2, { from: 1, to: 1 });
    a.pen([[108 + dx, 151 + dy], [140 + dx, 152 + dy], [171 + dx, 150 + dy]], 2.4, { from: 1, to: 1 });
    a.light(a.blob(114 + dx, 112 + dy, 4, 16), '#ffffff', { alpha: 0.4, soft: 2 });
    a.pen([[96 + dx, 26 + dy], [106 + dx, 36 + dy], [109 + dx, 48 + dy]], 2, { alpha: 0.6 });
  };
  leg(-14, 5, 0.32);
  leg(0, 0, 0);
  return a;
}

/** pivot of the hip: 62, 158; shoulder: 60, 52; neck: 70, 26 */
export function torso(seed: number, l: Look): Art {
  const a = new Art(134, 176, seed);
  const belly = l.old ? 10 : 0;
  const p = shape([[30, 160], [26, 110], [34, 62], [48, 34], [66, 25], [84, 30], [98, 56], [103 + belly, 104], [102 + belly * 0.5, 148], [98, 164], [62, 168]]);
  cloth(a, p, l);
  const c = a.c;
  c.save();
  a.trace(p);
  c.clip();
  if (l.cut === 'dungarees') {
    const bib = shape([[20, 178], [20, 106], [52, 98], [62, 72], [108, 72], [116, 178]]);
    paint(a, bib, l.over);
    a.pen(spline([[64, 76], [54, 52], [42, 34]], false, 5), 11, { from: 1, to: 1, color: l.over });
    a.pen(spline([[58, 78], [48, 54], [37, 36]], false, 5), 2, { from: 1, to: 1 });
    a.pen(spline([[69, 74], [60, 50], [48, 32]], false, 5), 2.2, { from: 1, to: 1 });
    const b = a.blob(68, 80, 5, 5, 0.03);
    a.body(b, '#efc75a');
    a.contour(b, 1.8, { gaps: 0 });
    a.contour(shape([[76, 92], [100, 92], [99, 112], [88, 117], [77, 112]]), 2.2, { gaps: 0 });
  } else if (l.cut === 'coat') {
    paint(a, p, l.over);
    a.pen(spline([[92, 36], [90, 90], [92, 166]], false, 6), 2.8, { from: 1, to: 1 });
    for (const y of [66, 96, 126]) {
      const b = a.blob(85, y, 5, 5, 0.03);
      a.body(b, '#7a5a34');
      a.contour(b, 1.6, { gaps: 0 });
    }
    a.contour(shape([[40, 122], [68, 120], [70, 140], [54, 147], [41, 141]]), 2.4, { gaps: 0 });
  } else {
    const open = l.cut === 'vest' ? 82 : 86;
    const v = shape([[14, 178], [18, 92], [36, 34], [60, 24], [open, 58], [open + 2, 110], [open, 178]]);
    paint(a, v, l.over);
    if (l.cut === 'vest') for (const [x, y] of [[44, 82], [46, 124]] as const) {
      a.contour(shape([[x, y], [x + 27, y - 1], [x + 28, y + 23], [x + 1, y + 24]]), 2.3, { gaps: 0 });
      a.pen([[x, y + 7], [x + 28, y + 6]], 2, { from: 1, to: 1 });
    } else for (const y of [76, 102, 128]) {
      const b = a.blob(open - 7, y, 4.4, 4.4, 0.03);
      a.body(b, '#f3ead6');
      a.contour(b, 1.6, { gaps: 0 });
    }
  }
  c.restore();
  a.contour(p, 3.2, { gaps: 0.02, light: 0.35 });
  return a;
}

/** shoulder 24, 18; elbow 24, 82 */
export function upperArm(seed: number, l: Look): Art {
  const a = new Art(50, 100, seed);
  const long = l.cut !== 'dungarees';
  const p = shape([[10, 16], [24, 6], [39, 16], [37, 56], [35, 84], [24, 92], [13, 84], [11, 50]]);
  if (l.cut === 'coat' || l.cut === 'cardigan') paint(a, p, l.over);
  else {
    if (!long) paint(a, shape([[14, 40], [35, 40], [34, 84], [24, 92], [14, 84]]), l.skin);
    const s = long ? p : shape([[9, 16], [24, 6], [40, 16], [40, 56], [24, 60], [8, 56]]);
    cloth(a, s, l);
    a.contour(s, 3, { gaps: 0.02 });
  }
  return a;
}

/** elbow 24, 16; hand 24, 84 */
export function lowerArm(seed: number, l: Look): Art {
  const a = new Art(50, 108, seed);
  const long = l.cut !== 'dungarees';
  const hand = shape([[14, 76], [22, 70], [33, 74], [37, 86], [31, 97], [19, 98], [12, 89]]);
  if (!long) paint(a, shape([[13, 14], [24, 8], [35, 14], [33, 74], [24, 80], [15, 74]]), l.skin);
  paint(a, hand, l.skin);
  a.pen([[20, 88], [27, 90], [34, 87]], 1.8, { alpha: 0.6 });
  if (long) {
    const s = shape([[11, 14], [24, 6], [37, 14], [37, 66], [24, 73], [11, 66]]);
    if (l.cut === 'vest') {
      cloth(a, s, l);
      a.contour(s, 3, { gaps: 0.02 });
    } else paint(a, s, l.over);
    a.pen([[11, 61], [24, 67], [37, 61]], 2, { from: 1, to: 1, alpha: 0.8 });
  }
  return a;
}

export type Mood = 'calm' | 'blink' | 'happy' | 'wow';

/** neck 74, 146; a hat sits at 74, 46 */
export function head(seed: number, l: Look, mood: Mood): Art {
  const a = new Art(160, 160, seed);
  const back = l.style;
  if (back === 'braid') {
    for (let i = 0; i < 4; i++) paint(a, a.blob(24 - i * 2.5, 104 + i * 15, 13 - i * 1.4, 10.5, 0.05), l.hair, 2.4);
    a.pen([[8, 152], [16, 157], [24, 152]], 8, { from: 1, to: 1, color: '#c9503f' });
  }
  if (back === 'bun') paint(a, a.blob(26, 56, 18, 17, 0.06), l.hair, 2.8);
  paint(a, shape([[60, 112], [88, 112], [90, 136], [88, 152], [60, 152], [58, 134]]), blend(l.skin, '#b9805f', 0.22), 2.6, false);
  // back of the hair
  if (back !== 'bald') paint(a, shape([[28, 60], [40, 34], [70, 24], [90, 30], [80, 80], [58, 122], [38, 116], [27, 90]]), blend(l.hair, '#3a2a30', 0.2), 2.8);
  else paint(a, shape([[26, 80], [36, 66], [52, 74], [54, 104], [40, 114], [28, 102]]), l.hair, 2.6);
  const face = shape([[38, 70], [46, 44], [72, 33], [100, 40], [115, 62], [117, 84], [108, 106], [86, 121], [60, 116], [43, 98]]);
  a.body(face, blend(l.skin, '#fff4e0', 0.2), { to: l.skin, blot: 34, rim: 0.12, grain: 0.08 });
  a.glaze(a.blob(62, 112, 40, 15), '#c69a94', { alpha: 0.5, soft: 7 });
  a.light(a.blob(l.old ? 82 : 84, 91, 13, 9), '#ec8f78', { alpha: 0.5, soft: 5 });
  a.contour(face, 3, { gaps: 0.02, light: 0.3 });
  // ear
  paint(a, a.blob(45, 83, 10, 13, 0.05), l.skin, 2.6);
  a.pen(spline([[41, 78], [48, 80], [44, 89]], false, 4), 1.8, { alpha: 0.7 });
  // nose
  const nose = shape(l.old ? [[104, 72], [120, 78], [124, 88], [115, 94], [103, 91]] : [[106, 74], [117, 80], [119, 87], [112, 91], [105, 89]]);
  a.body(nose, l.skin, { to: blend(l.skin, '#e08a70', 0.35), rim: 0 });
  a.pen(nose.slice(0, Math.floor(nose.length * 0.74)), 2.6, { from: 0.4, to: 0.6 });
  const eyes: P[] = [[85, 72], [106, 71]];
  for (const [i, [x, y]] of eyes.entries()) {
    const k = i ? 0.86 : 1;
    if (mood === 'blink') a.pen(spline([[x - 7 * k, y], [x, y + 4], [x + 7 * k, y]], false, 4), 3, { from: 0.7, to: 0.7 });
    else if (mood === 'happy') a.pen(spline([[x - 7 * k, y + 3], [x, y - 5], [x + 7 * k, y + 3]], false, 4), 3.2, { from: 0.7, to: 0.7 });
    else {
      const big = mood === 'wow' ? 1.3 : 1;
      if (mood === 'wow') {
        const w = a.blob(x, y, 9 * k, 11, 0.03);
        a.body(w, '#fffdf6', { rim: 0 });
        a.contour(w, 1.8, { gaps: 0 });
      }
      a.body(a.blob(x + (mood === 'wow' ? 1 : 0), y, 4.6 * k * big * 0.95, 6.6 * big * 0.9, 0.03), '#2a2320', { rim: 0 });
      a.light(a.blob(x - 1.4, y - 2.6, 1.9, 2.1, 0.03), '#ffffff', { alpha: 1, soft: 0.3 });
    }
    if (l.lash && mood !== 'happy') a.pen([[x - 6 * k, y - 5], [x - 11 * k, y - 8]], 2);
    const by = y - (mood === 'wow' ? 20 : mood === 'happy' ? 16 : 14);
    a.pen(spline([[x - 8 * k, by + 2], [x, by - 2], [x + 8 * k, by + 1]], false, 4), l.old && !l.lash ? 6 : 3.4, { color: l.old ? '#dcd6cc' : blend(l.hair, '#3a2a20', 0.35), from: 0.6, to: 0.3, alpha: 1 });
    if (l.old && !l.lash) a.pen(spline([[x - 8 * k, by + 5], [x, by + 1], [x + 8 * k, by + 4]], false, 4), 1.6, { alpha: 0.6 });
  }
  if (l.style === 'bun') for (const [x, y] of eyes) {
    a.contour(a.blob(x, y + 1, 12, 12, 0.02), 2.4, { gaps: 0, color: '#6d5a78' });
  }
  if (l.style === 'bun') a.pen([[72, 72], [48, 76]], 2.4, { from: 1, to: 1, color: '#6d5a78' });
  // mouth
  if (mood === 'happy') {
    const m = shape([[82, 97], [96, 99], [109, 95], [105, 108], [94, 112], [85, 107]]);
    a.body(m, '#8a3a34', { to: '#6d2a2a', rim: 0 });
    a.light(a.blob(96, 108, 8, 4), '#e8897a', { alpha: 0.9, soft: 1.5 });
    a.contour(m, 2.4, { gaps: 0 });
  } else if (mood === 'wow') {
    const m = a.blob(98, 103, 6.5, 8, 0.04);
    a.body(m, '#7a322e', { rim: 0 });
    a.contour(m, 2.4, { gaps: 0 });
  } else a.pen(spline([[84, 99], [95, 105], [107, 99]], false, 5), 2.8, { from: 0.5, to: 0.5 });
  if (l.old && !l.lash) {
    // moustache of grandfather
    const m = shape([[98, 93], [84, 95], [72, 104], [80, 107], [96, 102], [111, 104], [121, 101], [113, 94]]);
    paint(a, m, '#f3efe6', 2.6, false);
    a.marks(m, 16, 9, 0.5, 1.4, { alpha: 0.4 });
    for (const x of [72, 78]) a.pen(spline([[x, 60], [x - 5, 64], [x - 4, 70]], false, 4), 1.5, { alpha: 0.35 });
  }
  if (!l.old && l.style === 'mop') for (const [x, y] of [[74, 88], [80, 84], [78, 93], [112, 95]] as const) a.body(a.blob(x, y, 1.5, 1.5, 0.05, 5), '#b9764f', { rim: 0 });
  // fringe
  if (l.style === 'mop') paint(a, shape([[32, 78], [28, 48], [46, 24], [78, 15], [106, 26], [119, 48], [108, 53], [101, 44], [94, 56], [84, 44], [74, 58], [62, 48], [54, 68], [46, 66], [42, 82]]), l.hair, 3);
  if (l.style === 'braid') paint(a, shape([[30, 88], [26, 54], [46, 26], [78, 18], [106, 30], [117, 54], [96, 42], [78, 46], [58, 62], [50, 86], [38, 96]]), l.hair, 3);
  if (l.style === 'bun') paint(a, shape([[32, 82], [28, 54], [46, 28], [78, 20], [104, 31], [116, 54], [98, 41], [76, 41], [56, 54], [48, 74], [40, 86]]), l.hair, 3);
  if (l.style === 'bald') a.light(a.blob(66, 46, 15, 6), '#fffaf0', { alpha: 0.6, soft: 4 });
  if (l.style !== 'bald') {
    a.pen(spline([[46, 40], [66, 28], [90, 30]], false, 5), 2, { alpha: 0.45 });
    a.pen(spline([[40, 56], [54, 38], [70, 34]], false, 5), 2, { alpha: 0.45 });
  }
  return a;
}

export type Hat = 'slamak' | 'ksiltovka' | 'klobouk' | 'kulich' | 'kapitan' | 'zabak' | 'vodnik' | 'santa';

/** middle of the rim: 95, 92 */
export function hat(seed: number, kind: Hat): Art {
  const a = new Art(190, 130, seed);
  const brim = (rx: number, ry: number, color: string, y = 90) => paint(a, a.blob(95, y, rx, ry, 0.025, 12), color, 3);
  if (kind === 'slamak') {
    brim(84, 17, '#e5c26a', 88);
    const p = shape([[50, 84], [54, 48], [74, 32], [104, 31], [130, 46], [137, 82], [118, 91], [70, 92]]);
    paint(a, p, '#ecca78');
    for (let y = 40; y < 74; y += 8) a.pen(spline([[53, y + 5], [94, y + 10], [134, y + 3]], false, 5), 1.8, { alpha: 0.45, atop: true });
    paint(a, shape([[50, 74], [94, 81], [137, 72], [138, 84], [94, 93], [50, 87]]), '#c9503f', 2.6);
    a.marks(a.blob(95, 92, 78, 12), 40, 15, 0, 1.5, { alpha: 0.4, spread: 0.2 });
  } else if (kind === 'ksiltovka') {
    paint(a, shape([[124, 80], [156, 82], [178, 92], [174, 100], [146, 98], [118, 98]]), '#3f6a94');
    const p = shape([[47, 94], [46, 66], [62, 44], [92, 36], [122, 44], [138, 66], [140, 94], [94, 100]]);
    paint(a, p, '#4f80ad');
    a.pen(spline([[92, 38], [100, 62], [100, 98]], false, 5), 2, { alpha: 0.6 });
    a.body(a.blob(93, 37, 5, 4), '#f3ead6');
    // a little fish on the front
    const f = shape([[106, 70], [116, 63], [128, 70], [116, 78]]);
    a.body(f, '#f6e7c0', { rim: 0 });
    a.contour(f, 1.8, { gaps: 0 });
    a.pen([[106, 70], [99, 64], [100, 77], [106, 70]], 2.2, { from: 1, to: 1, color: '#f6e7c0' });
  } else if (kind === 'klobouk') {
    paint(a, shape([[24, 100], [44, 78], [94, 72], [146, 78], [168, 100], [134, 106], [58, 107]]), '#8b8a54');
    const p = shape([[48, 86], [54, 48], [78, 38], [112, 38], [134, 48], [142, 86], [94, 92]]);
    paint(a, p, '#9b9a60');
    a.pen(spline([[48, 82], [94, 89], [142, 81]], false, 5), 7, { from: 1, to: 1, color: '#6d5a3a' });
    // flies stuck in the ribbon
    for (const [x, c] of [[66, '#c9503f'], [92, '#5b82a8'], [118, '#e8b23f']] as const) {
      for (let i = 0; i < 7; i++) a.pen([[x, 84], [x + a.n(-8, 8), 84 - a.n(8, 19)]], 3, { color: c, from: 1, to: 0.2 });
      a.pen(spline([[x, 84], [x + 4, 91], [x - 3, 94]], false, 4), 2.2, { color: '#4a4a52' });
    }
  } else if (kind === 'kulich') {
    const p = shape([[46, 92], [48, 58], [68, 38], [96, 33], [124, 40], [141, 60], [143, 92], [94, 98]]);
    paint(a, p, '#c9503f');
    const c = a.c;
    c.save();
    a.trace(p);
    c.clip();
    for (const y of [50, 70]) a.pen(spline([[40, y + 5], [94, y + 8], [148, y + 4]], false, 5), 9, { from: 1, to: 1, color: '#f6efdf' });
    c.restore();
    paint(a, shape([[40, 82], [94, 88], [148, 80], [149, 98], [94, 108], [41, 100]]), '#e0705a');
    for (let x = 48; x < 146; x += 9) a.pen([[x, 86], [x, 103]], 2, { alpha: 0.4 });
    paint(a, a.leafy(95, 24, 19, 18, 7), '#f6efdf', 2.6);
  } else if (kind === 'kapitan') {
    paint(a, shape([[34, 66], [48, 40], [94, 32], [142, 40], [156, 64], [140, 78], [94, 82], [48, 80]]), '#fbf6ea');
    paint(a, shape([[50, 74], [94, 80], [140, 73], [140, 94], [94, 100], [50, 94]]), '#35527a');
    paint(a, shape([[106, 92], [140, 90], [164, 99], [156, 107], [122, 106], [104, 100]]), '#26334a');
    a.pen(spline([[52, 91], [94, 97], [140, 90]], false, 5), 3.4, { from: 1, to: 1, color: '#e8b23f' });
    a.body(a.blob(106, 82, 8, 8, 0.05), '#e8b23f');
    a.contour(a.blob(106, 82, 8, 8, 0.05), 1.8);
    a.pen([[106, 76], [106, 88]], 2.2, { from: 1, to: 1 }).pen(spline([[101, 84], [106, 89], [111, 84]], false, 4), 2.2, { from: 1, to: 1 });
  } else if (kind === 'zabak') {
    const p = shape([[42, 96], [42, 62], [62, 42], [95, 36], [128, 42], [148, 62], [149, 96], [94, 102]]);
    paint(a, p, '#76a84c');
    for (const x of [66, 124]) {
      paint(a, a.blob(x, 32, 19, 19, 0.03), '#86b858');
      const w = a.blob(x + 2, 30, 11.5, 12, 0.03);
      a.body(w, '#fffdf3', { rim: 0 });
      a.contour(w, 2, { gaps: 0 });
      a.body(a.blob(x + 5, 31, 5, 6.5, 0.03), '#2a2320', { rim: 0 });
    }
    a.pen(spline([[62, 74], [95, 86], [130, 73]], false, 5), 3.4, { from: 0.4, to: 0.4 });
    for (const x of [58, 134]) a.light(a.blob(x, 74, 8, 5), '#ec8f78', { alpha: 0.6, soft: 2 });
  } else if (kind === 'vodnik') {
    brim(66, 13, '#4f7a55', 92);
    const p = shape([[56, 88], [62, 40], [76, 26], [112, 26], [126, 40], [134, 88], [94, 95]]);
    paint(a, p, '#5f8f62');
    a.pen(spline([[57, 82], [94, 89], [133, 81]], false, 5), 9, { from: 1, to: 1, color: '#c9503f' });
    for (const [i, c] of ['#c9503f', '#e8b23f', '#5b82a8', '#f3ead6'].entries()) a.pen(spline([[60, 82], [40 - i * 6, 92 + i * 5], [44 - i * 9, 118 + i * 2]], false, 6), 5, { from: 1, to: 0.6, color: c });
    for (const x of [82, 104]) a.pen([[x, 95], [x - 1, 103]], 3, { color: '#7fb4c4', from: 0.3, to: 1 });
  } else {
    const p = shape([[48, 90], [54, 56], [76, 34], [110, 26], [146, 36], [168, 62], [156, 66], [134, 58], [138, 90], [94, 98]]);
    paint(a, p, '#c43c36');
    paint(a, a.leafy(164, 68, 13, 13, 6), '#fbf6ea', 2.4);
    paint(a, shape([[40, 84], [94, 90], [146, 82], [149, 99], [94, 108], [41, 101]]), '#fbf6ea');
  }
  return a;
}

// ---------------------------------------------------------------- Mourek the cat, sits and watches the water

const FUR = '#a79782';
const DARK = '#5f5548';

function stripes(a: Art, l: [P, P, P][]): void {
  for (const s of l) a.pen(spline(s, false, 5), 7, { color: DARK, from: 0.5, to: 0.1, atop: true, alpha: 0.85 });
}

/** pivot on the ground: 62, 142; neck 92, 52; tail 34, 124 */
export function catBody(seed: number): Art {
  const a = new Art(150, 150, seed);
  const p = shape([[78, 46], [100, 44], [112, 62], [112, 100], [116, 140], [92, 144], [40, 144], [22, 132], [20, 108], [34, 84], [58, 62]]);
  paint(a, p, FUR);
  stripes(a, [[[30, 92], [42, 92], [54, 100]], [[24, 108], [38, 106], [52, 114]], [[46, 74], [56, 78], [64, 88]], [[62, 60], [70, 66], [76, 76]]]);
  // white chest and paws
  const chest = shape([[96, 50], [108, 58], [111, 82], [102, 100], [92, 78]]);
  a.body(chest, '#f7f0e2', { rim: 0.1 });
  a.contour(chest, 1.6, { gaps: 0.35, alpha: 0.5 });
  paint(a, shape([[92, 96], [106, 94], [108, 130], [124, 137], [122, 145], [94, 145], [90, 126]]), FUR);
  paint(a, a.blob(115, 140, 12, 6, 0.05), '#f7f0e2', 2.4, false);
  paint(a, shape([[34, 112], [56, 104], [72, 120], [74, 144], [34, 145], [26, 130]]), FUR, 2.6);
  paint(a, a.blob(70, 140, 13, 6, 0.05), '#f7f0e2', 2.4, false);
  return a;
}

export function catTail(seed: number): Art {
  const a = new Art(120, 120, seed);
  const m = spline([[100, 104], [70, 110], [38, 98], [24, 66], [34, 34], [54, 24]], false, 8);
  a.pen(m, 21, { from: 1, to: 0.85, color: FUR, alpha: 1, wobble: 0.3 });
  for (let i = 8; i < m.length - 3; i += 7) {
    const p = m[i]!;
    const q = m[i + 1]!;
    const an = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
    a.pen([[p[0] - Math.cos(an) * 8, p[1] - Math.sin(an) * 8], [p[0] + Math.cos(an) * 8, p[1] + Math.sin(an) * 8]], 7, { color: DARK, from: 0.8, to: 0.8, atop: true });
  }
  const off = (d: number) => m.map((p, i) => {
    const q = m[Math.min(m.length - 1, i + 1)]!;
    const r = m[Math.max(0, i - 1)]!;
    const l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
    return [p[0] - ((q[1] - r[1]) / l) * d, p[1] + ((q[0] - r[0]) / l) * d] as P;
  });
  a.pen(off(10), 2.6, { from: 0.9, to: 0.6 }).pen(off(-10), 3, { from: 0.9, to: 0.6 });
  a.pen(spline([[46, 17], [62, 18], [64, 29], [55, 34]], false, 5), 2.8, { from: 0.7, to: 0.7 });
  return a;
}

/** neck 52, 92 */
export function catHead(seed: number, mood: 'calm' | 'alert' | 'sleep'): Art {
  const a = new Art(130, 110, seed);
  const up = mood === 'alert' ? -5 : mood === 'sleep' ? 5 : 0;
  for (const [x, s] of [[34, -1], [78, 1]] as const) {
    const ear = shape([[x - 14, 42], [x + s * 7, 9 + up], [x + 15, 38], [x, 48]]);
    paint(a, ear, FUR, 2.8);
    a.body(shape([[x - 6, 38], [x + s * 6, 18 + up], [x + 8, 36]]), '#e3a694', { rim: 0 });
  }
  const p = shape([[18, 60], [26, 38], [54, 30], [84, 36], [98, 56], [96, 76], [78, 92], [50, 95], [27, 84]]);
  paint(a, p, FUR);
  stripes(a, [[[46, 31], [48, 38], [48, 46]], [[58, 30], [59, 38], [59, 46]], [[70, 32], [70, 39], [69, 46]], [[18, 60], [26, 62], [33, 66]], [[20, 72], [28, 72], [34, 74]]]);
  const muz = shape([[56, 72], [72, 64], [90, 70], [94, 80], [78, 90], [60, 88]]);
  a.body(muz, '#f7f0e2', { rim: 0.08 });
  for (const [x, k] of [[50, 1], [80, 0.92]] as const) {
    const y = 60;
    if (mood === 'sleep') a.pen(spline([[x - 9, y], [x, y + 5], [x + 9, y]], false, 4), 3.2, { from: 0.6, to: 0.6 });
    else {
      const big = mood === 'alert' ? 1.18 : 1;
      const e = a.blob(x, y, 8.6 * k * big, 8.6 * big, 0.03);
      a.body(e, '#c9d068', { to: '#8fa83f', blot: 8, rim: 0.1 });
      a.contour(e, 2.4, { gaps: 0 });
      a.body(a.blob(x + 1.6, y, (mood === 'alert' ? 5.6 : 2.7) * k, 6.6 * big, 0.03), '#241d1a', { rim: 0 });
      a.light(a.blob(x - 1, y - 3.4, 2.1, 2.1, 0.03), '#ffffff', { alpha: 1, soft: 0.3 });
    }
  }
  const n = shape([[70, 70], [80, 70], [75, 76]]);
  a.body(n, '#d9806e', { rim: 0 });
  a.contour(n, 1.8, { gaps: 0 });
  a.pen(spline([[75, 76], [73, 83], [65, 82]], false, 4), 2.2);
  a.pen(spline([[75, 76], [78, 83], [86, 81]], false, 4), 2.2);
  for (const [y, d] of [[74, -5], [79, 1], [83, 7]] as const) {
    a.pen([[90, y], [122, y + d]], 1.5, { from: 0.8, to: 0.1 });
    a.pen([[58, y + 1], [30, y + d + 3]], 1.4, { from: 0.8, to: 0.1, alpha: 0.7 });
  }
  return a;
}

/** guest of the night: sits on a stump with his pipe */
export function vodnik(seed: number): Art {
  const a = new Art(230, 320, seed);
  a.c.translate(0, 50);
  const g = 268;
  const st = shape([[34, g], [44, 206], [60, 196], [128, 194], [146, 206], [160, g]]);
  a.body(st, '#94795a', { to: '#5f4c3a', blot: 24 });
  a.contour(st, 3, { gaps: 0.03 });
  a.marks(st, 34, 26, Math.PI / 2, 2, { alpha: 0.5, spread: 0.15 });
  // legs
  for (const dx of [16, 0]) {
    paint(a, shape([[92 + dx, 176], [142 + dx, 174], [152 + dx, 190], [150 + dx, 226], [132 + dx, 226], [130 + dx, 200], [94 + dx, 200]]), dx ? '#8a4a3e' : '#a85a48', 3);
    paint(a, shape([[130 + dx, 218], [154 + dx, 218], [156 + dx, 232], [180 + dx, 240], [178 + dx, 248], [130 + dx, 248]]), '#5d4634', 3);
  }
  paint(a, shape([[66, 196], [58, 150], [66, 112], [92, 96], [122, 104], [134, 138], [132, 182], [100, 196]]), '#5f9465');
  // the coat tail that never dries
  paint(a, shape([[62, 176], [84, 188], [66, 218], [38, 236], [28, 222], [46, 200]]), '#4f8258');
  for (const [x, y] of [[36, 244], [46, 252], [30, 256]] as const) a.pen([[x, y - 8], [x, y]], 5, { color: '#7fb4c4', from: 0.2, to: 1 });
  for (const y of [126, 146, 166]) {
    const b = a.blob(124, y, 5, 5, 0.03);
    a.body(b, '#e8b23f');
    a.contour(b, 1.8, { gaps: 0 });
  }
  a.pen(spline([[80, 118], [102, 146], [140, 142]], false, 7), 20, { from: 1, to: 0.8, color: '#5f9465', alpha: 1 });
  a.pen(spline([[74, 126], [98, 156], [140, 151]], false, 7), 3, { from: 0.8, to: 0.7 });
  a.pen(spline([[90, 112], [108, 136], [140, 132]], false, 7), 2.4, { from: 0.8, to: 0.7 });
  paint(a, a.blob(149, 140, 10, 9, 0.06), '#a9c79a', 2.8);
  // head with hair like water weeds
  for (let i = 0; i < 9; i++) a.pen(spline([[78 + i * 3, 52], [66 + i * 3, 84], [62 + i * 5, 118 + (i % 3) * 8]], false, 6), 8, { color: i % 2 ? '#5d8a4c' : '#76a05a', from: 0.9, to: 0.2, alpha: 1 });
  const f = shape([[78, 62], [92, 46], [118, 44], [138, 58], [141, 82], [128, 102], [102, 106], [84, 92]]);
  paint(a, f, '#a9c79a');
  a.light(a.blob(120, 86, 10, 6), '#dfa58a', { alpha: 0.5, soft: 3 });
  for (const x of [112, 130]) {
    const w = a.blob(x, 72, 8, 9, 0.03);
    a.body(w, '#fbfbe8', { rim: 0 });
    a.contour(w, 2.2, { gaps: 0 });
    a.body(a.blob(x + 2, 73, 3.4, 4.6, 0.03), '#23302a', { rim: 0 });
  }
  a.pen(spline([[124, 78], [140, 86], [128, 90]], false, 5), 2.8);
  a.pen(spline([[100, 92], [116, 99], [134, 94]], false, 5), 2.6);
  // pipe
  a.pen(spline([[130, 95], [150, 104], [160, 118]], false, 5), 5, { from: 1, to: 1, color: '#6b4a30' });
  paint(a, shape([[152, 112], [174, 112], [172, 134], [156, 134]]), '#8a5a35', 2.8);
  a.body(a.blob(163, 113, 9, 3.5, 0.03), '#e88a3a', { rim: 0 });
  for (let i = 0; i < 6; i++) a.pen(spline([[92 + i * 6, 50], [90 + i * 7, 60], [94 + i * 7, 68]], false, 4), 6, { color: '#6d9655', from: 0.9, to: 0.2, alpha: 1 });
  a.put(hat(seed + 3, 'vodnik'), 8, -40, 1.04);
  return a;
}
