/** The four waters: what stands where. Everything is laid out for the width the window happens to have. */
import type { LocationId } from '../data/species';
import { bedAt, type BedShape, type Ground } from './bed';
import type { Put } from './cutouts';
import { ridgeAt, type Ridge } from './land';
import type { Palette, Season } from './mood';
import { FAR } from './water';
import type { Frame } from './view';

export interface PlaceLook {
  palette: Palette;
  ground: Ground;
  /** water weeds on the bottom */
  moss: number;
  flow: number;
  spot: 'pier' | 'bank' | 'rock' | 'boat';
  bed(f: Frame): Omit<BedShape, 'half' | 'depth'>;
  ridges: Ridge[];
  build(k: Kit): void;
}

/** Helpers for laying things out. */
export class Kit {
  readonly out: Put[] = [];
  readonly half: number;
  private seed: number;

  constructor(readonly f: Frame, readonly eyeZ: number, readonly ridges: Ridge[], readonly bed: BedShape, readonly season: Season, seed: number) {
    this.half = f.w / 2;
    this.seed = seed;
  }

  r(a = 0, b = 1): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return a + ((this.seed - 1) / 2147483646) * (b - a);
  }

  /** x given as −1 … 1 of the window → x in the world at a distance */
  x(u: number, z: number): number {
    return (u * this.half * (this.eyeZ - z)) / this.eyeZ;
  }

  put(p: Put): this {
    this.out.push(p);
    return this;
  }

  /** something standing on a ridge */
  on(ridge: number, s: string, u: number, h: number, o: Partial<Put> = {}): this {
    const r = this.ridges[ridge]!;
    const z = r.z + 0.25 + this.r(0, 0.2);
    const x = this.x(u, z);
    return this.put({ s, x, y: ridgeAt(r, x) - h * 0.03, z, h, ...o });
  }

  /** tree in two layers; leaves fall off in winter */
  tree(ridge: number, kind: 'oak' | 'willow' | 'birch' | 'poplar' | 'bush' | 'orchard', u: number, h: number, o: Partial<Put> = {}): this {
    const flip = o.flip ?? this.r() < 0.5;
    const dim = o.dim ?? 0;
    const winter = this.season === 'zima';
    this.on(ridge, `${kind}.${winter ? 'bare' : 'wood'}`, u, h, { flip, dim, ...o });
    const wood = this.out[this.out.length - 1]!;
    if (!winter) this.put({ ...wood, s: `${kind}.leaf`, tint: 'leaf', sway: kind === 'willow' ? 0.32 : 0.1, z: wood.z + 0.01 });
    return this;
  }

  /** sheets of ice on a winter pond */
  ice(u: number, z: number, n: number, spread = 0.3): this {
    if (this.season !== 'zima') return this;
    for (let i = 0; i < n; i++) {
      const zz = z + this.r(-0.8, 0.8);
      this.put({ s: this.r() < 0.6 ? 'ice1' : 'ice2', x: this.x(u + this.r(-spread, spread), zz), y: 0, z: zz, h: this.r(0.7, 1.15), flat: true, flip: this.r() < 0.5, tint: 'plain' });
    }
    return this;
  }

  /** something with its roots in the bottom */
  deep(s: string, u: number, z0: number, h: number, o: Partial<Put> = {}): this {
    const z = Math.max(z0, -7);
    const x = this.x(u, z);
    return this.put({ s, x, y: bedAt(this.bed, x, z) - h * 0.035, z, h, flip: this.r() < 0.5, ...o });
  }

  /** a clump of plants; they never grow out of the water */
  weeds(kinds: string[], u: number, z: number, n: number, h: number, spread = 0.09): this {
    for (let i = 0; i < n; i++) {
      const zz = z + this.r(-0.5, 0.5);
      const uu = u + this.r(-spread, spread);
      const x = this.x(uu, zz);
      const room = -bedAt(this.bed, x, zz) - 0.12;
      const hh = Math.min(h * this.r(0.7, 1.15), room);
      if (hh < 0.5) continue;
      this.deep(kinds[Math.floor(this.r() * kinds.length)]!, uu, zz, hh, { sway: 0.55 * Math.min(1, hh / 2) });
    }
    return this;
  }

  /** reeds stand in shallow water and reach above it */
  rushes(kinds: string[], u: number, z: number, n: number, above: number, spread = 0.07): this {
    for (let i = 0; i < n; i++) {
      const zz = Math.max(FAR + 0.15, z + this.r(-0.4, 0.4));
      const x = this.x(u + this.r(-spread, spread), zz);
      const y = Math.max(bedAt(this.bed, x, zz), -1.7);
      const h = above * this.r(0.8, 1.15) - y;
      this.put({ s: kinds[Math.floor(this.r() * kinds.length)]!, x, y: y - 0.05, z: zz, h, sway: 0.16, flip: this.r() < 0.5, tint: 'leaf', bare: true });
    }
    return this;
  }

  /** stones and wood on the bottom */
  rocks(names: string[], u0: number, u1: number, z0: number, z1: number, n: number, h0: number, h1: number): this {
    for (let i = 0; i < n; i++) this.deep(names[Math.floor(this.r() * names.length)]!, this.r(u0, u1), this.r(z0, z1), this.r(h0, h1), { lean: this.r(-0.08, 0.08) });
    return this;
  }

  pads(u: number, z: number, n: number, flowers: number, spread = 0.16): this {
    if (this.season === 'zima') return this;
    for (let i = 0; i < n; i++) {
      const zz = z + this.r(-1.5, 1.5);
      const x = this.x(u + this.r(-spread, spread), zz);
      this.put({ s: this.r() < 0.5 ? 'lilypad1' : 'lilypad2', x, y: 0, z: zz, h: this.r(0.32, 0.44), flat: true, flip: this.r() < 0.5, tint: this.season === 'podzim' ? 'leaf' : 'plain' });
      if (i < flowers && this.season !== 'podzim') this.put({ s: this.r() < 0.72 ? 'lily1' : 'lily2', x: x + this.r(-0.2, 0.2), y: -0.02, z: zz + 0.05, h: 0.38, bare: true });
    }
    return this;
  }

  /** more things on a wide window, fewer on a narrow one */
  n(perWide: number): number {
    return Math.max(1, Math.round((perWide * this.half) / 8.4));
  }
}

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

export const PLACES: Record<LocationId, PlaceLook> = {
  rybnik: {
    palette: { water: ['#a5d2b4', '#57998a', '#2c5c5c'], murk: 0.062, bank: '#7f9a56' },
    ground: 'mud',
    moss: 0.45,
    flow: 0,
    spot: 'pier',
    bed: (f) => ({ left: 0, right: f.upright ? 1.6 : 2.6, seed: 2.2, rough: 0.2 }),
    ridges: [
      { z: -34, y: 2.0, h: 2.6, waves: 0.7, seed: 1.4, cover: 'les' },
      { z: -25, y: 1.3, h: 1.4, waves: 0.8, seed: 3.1, cover: 'pole', slope: 0.5 },
      { z: -17, y: 0.6, h: 0.9, waves: 1, seed: 5.2, cover: 'louka' },
      { z: -11.6, y: 0.05, h: 0.42, waves: 1.6, seed: 0.7, cover: 'louka' },
    ],
    build(k) {
      const wide = !k.f.upright;
      k.on(2, 'church', wide ? -0.3 : -0.34, 3.5);
      for (const [u, s, h] of [[-0.44, 'house1', 1.75], [-0.17, 'house2', 1.6], [-0.06, 'house3', 1.7], [0.05, 'house1', 1.5]] as const) if (wide || u < -0.1) k.on(2, s, u, h, { flip: u < -0.3 });
      for (const u of [-0.54, -0.36, -0.11, 0.12]) k.tree(2, u < -0.4 ? 'oak' : 'orchard', u, u < -0.4 ? 2.5 : 1.5, { dim: 0.05 });
      for (const i of range(k.n(5))) k.on(1, 'haystack', -0.1 + i * 0.13 + k.r(0, 0.04), 0.7);
      for (const i of range(k.n(9))) k.tree(1, k.r() < 0.6 ? 'oak' : 'poplar', -0.98 + i * 0.11 + k.r(0, 0.05) + (i > 4 ? 0.85 : 0), k.r(1.9, 2.7), { dim: 0.1 });
      k.on(2, 'fence', wide ? 0.24 : 0.2, 0.55).on(2, 'fence', wide ? 0.38 : 0.5, 0.55);
      if (wide) k.tree(2, 'poplar', 0.92, 3.6).tree(2, 'poplar', 0.86, 3.2).tree(2, 'poplar', 0.985, 3.3);
      // the old willow leans over the water
      k.tree(3, 'willow', wide ? 0.66 : 0.72, wide ? 4.5 : 5, { flip: true });
      k.tree(3, 'birch', wide ? -0.86 : -0.92, 4).tree(3, 'birch', wide ? -0.76 : -0.78, 3.4).tree(3, 'bush', 0.96, 1.6).tree(3, 'bush', wide ? 0.38 : 0.3, 1.1).tree(3, 'bush', -0.62, 1.2);
      for (const i of range(k.n(13))) k.on(3, i % 2 ? 'grass1' : 'grass2', -1 + i * 0.16 + k.r(-0.05, 0.05), k.r(0.45, 0.7), { tint: 'leaf', sway: 0.08 });
      k.rushes(['reed1', 'reed2', 'cattail1'], -0.52, -10.5, k.n(5), 1.5, 0.09).rushes(['cattail1', 'cattail2', 'reed2'], 0.4, -10.4, k.n(6), 1.5, 0.1).rushes(['reed1', 'cattail2'], 0.95, -9.8, k.n(5), 1.8, 0.07);
      if (k.season === 'jaro' || k.season === 'leto') k.put({ s: 'iris', x: k.x(0.24, -10.2), y: -0.35, z: -10.2, h: 1.55, sway: 0.1, bare: true });
      k.pads(wide ? 0.42 : 0.35, -6.4, k.n(9), k.n(3)).pads(-0.12, -8.4, k.n(6), k.n(2), 0.2);
      if (k.season === 'zima') {
        k.on(3, 'snowman', wide ? 0.47 : 0.3, 1.75).on(3, 'sled', wide ? 0.31 : 0.36, 0.62);
        k.ice(0.5, -8.6, k.n(5), 0.4).ice(-0.2, -7.4, k.n(3), 0.24).ice(0.72, -5.4, k.n(3), 0.16);
      }
      // near the glass, on the right bank
      k.rushes(['cattail1', 'reed1', 'cattail2'], wide ? 0.955 : 0.96, -1.6, wide ? 4 : 3, 1.75, 0.035);
      // under water
      k.weeds(['milfoil1', 'milfoil2'], 0.62, -4, k.n(6), 3.6).weeds(['pondweed1', 'pondweed2'], 0.36, -6.6, k.n(5), 3.8, 0.1).weeds(['ribbon1', 'ribbon2'], -0.36, -5, k.n(5), 2.6, 0.08).weeds(['elodea'], 0.08, -3.2, k.n(4), 1.4).weeds(['milfoil1', 'pondweed1'], -0.78, -7.4, k.n(5), 3.4, 0.12).weeds(['ribbon2', 'elodea'], 0.78, -1.3, k.n(4), 1.6, 0.07);
      k.deep('log', 0.02, -5.4, 1.15, { lean: 0.03 }).deep('mussel', 0.26, -1.4, 0.3).deep('mussel', -0.3, -2.2, 0.26, { lean: 0.3 });
      k.rocks(['stone1', 'stone2', 'stone4'], -0.95, 0.75, -8.5, -1, k.n(10), 0.4, 0.8).rocks(['pebbles'], -0.9, 0.7, -5, -0.6, k.n(5), 0.32, 0.42);
    },
  },
  reka: {
    palette: { water: ['#a8d4cf', '#5a9aa6', '#2f5a70'], murk: 0.056, bank: '#7d9a58' },
    ground: 'sand',
    moss: 0.12,
    flow: 0.5,
    spot: 'bank',
    bed: (f) => ({ left: f.upright ? 2.6 : 3.7, right: 0, seed: 4.4, rough: 0.26, bank: 0.55 }),
    ridges: [
      { z: -34, y: 2.1, h: 2.2, waves: 0.9, seed: 4.4, cover: 'les' },
      { z: -26, y: 1.4, h: 1.5, waves: 0.6, seed: 1.1, cover: 'pole', slope: -0.5 },
      { z: -16, y: 0.55, h: 0.7, waves: 0.9, seed: 2.6, cover: 'louka' },
      { z: -11.6, y: 0.05, h: 0.36, waves: 1.5, seed: 3.9, cover: 'louka' },
    ],
    build(k) {
      const wide = !k.f.upright;
      const zb = -10.9;
      k.put({ s: 'bridge', x: k.x(wide ? -0.36 : -0.42, zb), y: -0.55, z: zb, h: wide ? 3.1 : 3, wide: 1.06 });
      k.on(3, 'mill', wide ? 0.5 : 0.62, wide ? 3.6 : 3.4);
      k.on(1, 'shrine', 0.2, 1.7);
      for (const i of range(k.n(8))) k.tree(1, k.r() < 0.5 ? 'oak' : 'birch', -0.95 + i * 0.25 + k.r(0, 0.1), k.r(1.8, 2.6), { dim: 0.1 });
      for (const i of range(k.n(6))) k.on(1, 'haystack', -0.55 + i * 0.1, 0.65);
      for (const [u, h] of [[0.12, 4.1], [0.18, 4.5], [0.24, 3.9]] as const) k.tree(2, 'poplar', u, h);
      if (wide) for (const [u, h] of [[0.86, 4.3], [0.92, 4.7], [0.98, 4.2]] as const) k.tree(2, 'poplar', u, h);
      k.tree(2, 'oak', wide ? -0.62 : -0.8, 4).tree(3, 'bush', wide ? 0.3 : 0.24, 1.3).tree(3, 'bush', wide ? 0.72 : 0.95, 1.4).tree(3, 'willow', wide ? -0.93 : -0.96, 4.4);
      for (const i of range(k.n(11))) k.on(3, i % 2 ? 'grass1' : 'grass2', -1 + i * 0.19 + k.r(-0.05, 0.05), k.r(0.45, 0.7), { tint: 'leaf', sway: 0.08 });
      k.rushes(['reed1', 'reed2'], 0.12, -10.3, k.n(6), 1.5, 0.1).rushes(['reed2', 'cattail2'], 0.93, -9.6, k.n(5), 1.7, 0.07);
      if (k.season === 'zima') k.on(3, 'snowman', wide ? 0.76 : 0.9, 1.5).ice(0.6, -9, k.n(4), 0.35).ice(0.3, -6.6, k.n(2), 0.2);
      k.weeds(['ribbon1', 'ribbon2'], 0.5, -4.4, k.n(8), 2.7, 0.14).weeds(['ribbon1', 'milfoil2'], -0.06, -7, k.n(6), 2.6, 0.16).weeds(['ribbon2'], 0.88, -1.6, k.n(3), 1.9, 0.06);
      k.deep('snag', wide ? 0.24 : 0.3, -3.4, 1.9, { flip: true }).deep('stump', wide ? 0.72 : 0.8, -6.2, 1.8);
      k.rocks(['stone1', 'stone2', 'stone4', 'stone3'], -0.6, 1, -8.6, -1.2, k.n(11), 0.45, 1).rocks(['pebbles'], -0.5, 0.95, -5, -0.5, k.n(8), 0.34, 0.44);
      k.deep('mussel', 0.42, -1.2, 0.3).deep('mussel', 0.02, -1.6, 0.26);
    },
  },
  potok: {
    palette: { water: ['#b9e2dc', '#6fb3b8', '#35707e'], murk: 0.036, bank: '#5f8250' },
    ground: 'gravel',
    moss: 0.3,
    flow: 0.85,
    spot: 'rock',
    bed: (f) => ({ left: f.upright ? 2.4 : 3.4, right: f.upright ? 1.6 : 2.4, seed: 7.1, rough: 0.42, bank: 0.5 }),
    ridges: [
      { z: -36, y: 2.4, h: 4.4, waves: 0.8, seed: 2.2, cover: 'skala' },
      { z: -27, y: 1.6, h: 3, waves: 0.9, seed: 5.4, cover: 'les' },
      { z: -16, y: 0.6, h: 1.4, waves: 1.1, seed: 1.3, cover: 'louka', slope: 0.7 },
      { z: -11.6, y: 0.08, h: 0.6, waves: 1.9, seed: 6.1, cover: 'louka' },
    ],
    build(k) {
      const wide = !k.f.upright;
      k.on(2, 'cottage', wide ? 0.34 : 0.42, 2.5);
      for (const i of range(k.n(17))) {
        const u = -1 + i * 0.125 + k.r(-0.03, 0.03);
        if (Math.abs(u - (wide ? 0.34 : 0.42)) > 0.14) k.on(2, 'spruce', u, k.r(3.1, 4.6), { sway: 0.05, dim: 0.06 });
      }
      for (const i of range(k.n(7))) {
        const u = [-0.94, -0.8, -0.5, 0.62, 0.78, 0.9, 0.99][i % 7]!;
        k.on(3, 'spruce', u, k.r(3.7, 5), { sway: 0.06 });
      }
      k.tree(3, 'birch', wide ? -0.3 : -0.36, 3.4).tree(3, 'bush', 0.02, 0.9);
      for (const i of range(k.n(10))) k.on(3, i % 3 ? 'fern' : 'grass1', -0.96 + i * 0.21 + k.r(-0.06, 0.06), k.r(0.55, 0.85), { tint: 'leaf', sway: 0.06 });
      // stones stick out of the water
      for (const [u, z, h, s] of [[-0.2, -9.6, 1.5, 'stone3'], [0.08, -10, 1.2, 'stone1'], [0.3, -9.2, 1.7, 'stone3'], [0.52, -10, 1.3, 'stone2'], [-0.42, -10.1, 1.2, 'stone1'], [0.82, -8.4, 1.8, 'stone3']] as const) k.put({ s, x: k.x(u, z), y: -h * 0.45, z, h, flip: k.r() < 0.5 });
      k.rocks(['stone3', 'stone1', 'stone2'], -0.55, 0.8, -8.4, -1.6, k.n(12), 0.7, 1.7).rocks(['stone4', 'stone2'], -0.6, 0.75, -4, -0.8, k.n(8), 0.35, 0.7).rocks(['pebbles'], -0.6, 0.7, -5, -0.5, k.n(9), 0.34, 0.46);
      if (k.season === 'zima') k.on(3, 'sled', wide ? 0.44 : 0.6, 0.6);
      k.weeds(['ribbon2'], 0.16, -5.2, k.n(4), 1.5, 0.1).weeds(['elodea'], -0.3, -6, k.n(3), 1.2, 0.08);
      k.deep('log', wide ? 0.4 : 0.36, -4.6, 1.2, { lean: 0.1 });
      // a fern behind the mossy stone at the edge
      k.put({ s: 'fern', x: k.x(0.86, -8.7), y: 0.35, z: -8.7, h: 1.35, tint: 'leaf', sway: 0.06 });
    },
  },
  prehrada: {
    palette: { water: ['#9cc9d8', '#4583a4', '#1e4468'], murk: 0.05, bank: '#5f7f56' },
    ground: 'rock',
    moss: 0.2,
    flow: 0,
    spot: 'boat',
    bed: () => ({ left: 0, right: 0, seed: 9.4, rough: 0.3 }),
    ridges: [
      { z: -38, y: 2.6, h: 4.2, waves: 0.7, seed: 6.6, cover: 'les' },
      { z: -28, y: 1.7, h: 2.8, waves: 0.8, seed: 2.9, cover: 'les', slope: -0.9 },
      { z: -17, y: 0.5, h: 1.2, waves: 1, seed: 4.8, cover: 'louka', slope: -0.6 },
      { z: -11.6, y: 0.0, h: 0.4, waves: 1.8, seed: 1.9, cover: 'skala' },
    ],
    build(k) {
      const wide = !k.f.upright;
      const zd = -12.4;
      k.put({ s: 'dam', x: k.x(wide ? 0.46 : 0.5, zd), y: -0.9, z: zd, h: wide ? 3.9 : 3.4, wide: 1.12 });
      for (const i of range(k.n(13))) {
        const u = -1.02 + i * 0.1 + k.r(-0.02, 0.02);
        k.on(2, k.r() < 0.6 ? 'pine' : 'spruce', u > 0.05 ? u + 0.75 : u, k.r(3, 4.2), { sway: 0.05, dim: 0.06 });
      }
      k.on(3, 'pine', wide ? -0.94 : -0.95, 4.6).on(3, 'pine', wide ? -0.8 : -0.72, 3.9).on(3, 'spruce', wide ? -0.66 : -0.5, 3.6);
      k.on(2, 'cottage', wide ? -0.36 : -0.2, 1.8);
      for (const [u, h, s] of [[-0.55, 1, 'stone3'], [-0.3, 0.8, 'stone1'], [-0.12, 0.7, 'stone2'], [0.98, 1.2, 'stone3']] as const) k.put({ s, x: k.x(u, -10.6), y: -h * 0.35, z: -10.6, h });
      k.ice(0.1, -9, k.n(4), 0.6).ice(0.6, -6.4, k.n(3), 0.3);
      // the drowned village
      const b = (s: string, u: number, z: number, h: number, o: Partial<Put> = {}) => {
        const x = k.x(u, z);
        k.put({ s, x, y: Math.min(bedAt(k.bed, x, z), -k.f.depth + 1.4) - h * 0.02, z, h, ...o });
      };
      const d = Math.min(1.12, k.f.depth / 6.6);
      b('chapel', wide ? 0.34 : 0.4, -6.4, 5 * d);
      b('ruin', wide ? -0.24 : -0.5, -7.2, 3.1 * d);
      if (wide) b('ruin', 0.86, -7.8, 2.7 * d, { flip: true, dim: 0.1 });
      b('well', wide ? 0.08 : 0, -4.6, 1.7 * d);
      b('signpost', wide ? 0.58 : 0.78, -3.4, 1.75 * d);
      b('fence2', wide ? 0.66 : 0.6, -5.2, 0.75 * d);
      b('fence2', wide ? -0.02 : -0.2, -5.6, 0.7 * d, { flip: true });
      k.weeds(['milfoil2', 'pondweed2'], -0.62, -5, k.n(5), 3, 0.12).weeds(['ribbon1', 'elodea'], 0.14, -3, k.n(3), 1.4, 0.06).weeds(['ribbon2'], 0.93, -3, k.n(3), 1.8, 0.05).weeds(['milfoil1'], 0.52, -8, k.n(3), 2.6, 0.08);
      k.rocks(['stone1', 'stone2', 'stone4', 'stone3'], -1, 1, -8, -1, k.n(12), 0.4, 1).rocks(['pebbles'], -0.9, 0.9, -4, -0.6, k.n(5), 0.32, 0.42);
      k.deep('mussel', -0.34, -1.3, 0.3);
    },
  },
};
