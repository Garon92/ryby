/** Light of the day, weather and season put together into the colours of the whole picture. */
import * as THREE from 'three';
import { L } from './cutouts';
import { mix, rgb, U, type Rgb } from './wash';

export type Season = 'jaro' | 'leto' | 'podzim' | 'zima';
export type Weather = 'jasno' | 'mraky' | 'dest' | 'mlha' | 'snih';

/** 0 = midnight, 0.25 = six in the morning, 0.5 = noon */
export type Clock = number;

interface Light {
  sun: string;
  shade: string;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  air: string;
  /** what light does to the water: colour it is mixed with and how much */
  water: string;
  tint: number;
  dark: number;
  stars: number;
  lamp: number;
  rays: number;
  caustic: number;
}

const LIGHT: [Clock, Light][] = [
  [0.0, { sun: '#7f93c4', shade: '#3a4470', skyTop: '#141d40', skyMid: '#22305c', skyLow: '#3d5080', air: '#33456f', water: '#16264a', tint: 0.62, dark: 0.42, stars: 1, lamp: 1, rays: 0.2, caustic: 0.16 }],
  [0.2, { sun: '#8c98c8', shade: '#454b78', skyTop: '#26315e', skyMid: '#56608f', skyLow: '#c08f92', air: '#6f749c', water: '#26345c', tint: 0.5, dark: 0.55, stars: 0.6, lamp: 0.8, rays: 0.2, caustic: 0.2 }],
  [0.27, { sun: '#ffdcb8', shade: '#8a86b0', skyTop: '#7fa4cc', skyMid: '#f0c7a8', skyLow: '#ffe3b8', air: '#f0d2bc', water: '#d79c7c', tint: 0.16, dark: 0.9, stars: 0, lamp: 0.15, rays: 0.5, caustic: 0.36 }],
  [0.36, { sun: '#fff6e4', shade: '#95a4c8', skyTop: '#79b4da', skyMid: '#b4dcea', skyLow: '#f6f0da', air: '#d5e6ea', water: '#ffffff', tint: 0, dark: 1, stars: 0, lamp: 0, rays: 0.46, caustic: 0.5 }],
  [0.62, { sun: '#fffaf0', shade: '#98a5c6', skyTop: '#6cabd8', skyMid: '#a9d6ea', skyLow: '#f4f1df', air: '#d3e6ec', water: '#ffffff', tint: 0, dark: 1, stars: 0, lamp: 0, rays: 0.42, caustic: 0.52 }],
  [0.72, { sun: '#ffe9c0', shade: '#978fb8', skyTop: '#7da8cc', skyMid: '#f2d6a2', skyLow: '#ffcf8c', air: '#f3d9b4', water: '#e0a86c', tint: 0.12, dark: 0.96, stars: 0, lamp: 0, rays: 0.55, caustic: 0.42 }],
  [0.79, { sun: '#ffbf8c', shade: '#74699c', skyTop: '#5c6ea6', skyMid: '#e08c7c', skyLow: '#ffb86c', air: '#d99c8c', water: '#a8566a', tint: 0.24, dark: 0.78, stars: 0.15, lamp: 0.6, rays: 0.4, caustic: 0.26 }],
  [0.86, { sun: '#95a0d0', shade: '#474e80', skyTop: '#232e5c', skyMid: '#4c5590', skyLow: '#a8788c', air: '#5b6292', water: '#232f5a', tint: 0.5, dark: 0.52, stars: 0.7, lamp: 1, rays: 0.2, caustic: 0.18 }],
  [1.0, { sun: '#7f93c4', shade: '#3a4470', skyTop: '#141d40', skyMid: '#22305c', skyLow: '#3d5080', air: '#33456f', water: '#16264a', tint: 0.62, dark: 0.42, stars: 1, lamp: 1, rays: 0.2, caustic: 0.16 }],
];

const NUM = ['tint', 'dark', 'stars', 'lamp', 'rays', 'caustic'] as const;
const COL = ['sun', 'shade', 'skyTop', 'skyMid', 'skyLow', 'air', 'water'] as const;
type Lit = Record<(typeof COL)[number], Rgb> & Record<(typeof NUM)[number], number>;

function lightAt(c: Clock): Lit {
  const t = ((c % 1) + 1) % 1;
  let i = 0;
  while (i < LIGHT.length - 2 && t >= LIGHT[i + 1]![0]) i++;
  const [ta, a] = LIGHT[i]!;
  const [tb, b] = LIGHT[i + 1]!;
  const x = Math.max(0, Math.min(1, (t - ta) / (tb - ta)));
  const k = x * x * (3 - 2 * x);
  const out = {} as Lit;
  for (const n of NUM) out[n] = a[n] + (b[n] - a[n]) * k;
  for (const n of COL) out[n] = mix(rgb(a[n]), rgb(b[n]), k);
  return out;
}

const mul = (a: Rgb, b: Rgb): Rgb => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const grey = (c: Rgb, k: number): Rgb => {
  const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return mix(c, [l, l, l * 1.02], k);
};

/** leaves: [shade, light] of two kinds */
const LEAVES: Record<Season, [string, string, string, string]> = {
  jaro: ['#5f8a3c', '#cfe08a', '#7a9c4c', '#e2ea9c'],
  leto: ['#466f38', '#a9c268', '#55743a', '#bcc878'],
  podzim: ['#a8642c', '#f2bc52', '#96432e', '#ea8f4a'],
  zima: ['#6f6a5c', '#a89f8a', '#6f6a5c', '#a89f8a'],
};
export const GRASS: Record<Season, [string, string]> = {
  jaro: ['#7fa552', '#c6d987'],
  leto: ['#7c9a50', '#bcc87e'],
  podzim: ['#94884a', '#d3bd72'],
  zima: ['#d9e4f3', '#ffffff'],
};

export interface Palette {
  /** colours of the water in full daylight: under the surface, middle, bottom */
  water: [string, string, string];
  murk: number;
  /** far bank as the water mirrors it */
  bank: string;
}

export interface Mood {
  clock: Clock;
  weather: Weather;
  season: Season;
}

/** What other parts of the scene need to know about the light. */
export interface Ambient {
  skyTop: Rgb;
  skyMid: Rgb;
  skyLow: Rgb;
  /** direction to the sun or the moon, x and y on the sky 0…1 */
  disc: { x: number; y: number; moon: boolean; glow: Rgb; color: Rgb; strength: number };
  stars: number;
  clouds: number;
  night: number;
  lamp: number;
  grass: [Rgb, Rgb];
  snow: number;
  bank: Rgb;
}

export function setMood(m: Mood, p: Palette): Ambient {
  const l = lightAt(m.clock);
  const over = m.weather === 'dest' ? 1 : m.weather === 'mraky' ? 0.62 : m.weather === 'snih' ? 0.7 : m.weather === 'mlha' ? 0.5 : 0.12;
  const day = l.dark;
  const greyer = (c: Rgb, k: number, v: number): Rgb => {
    const g = grey(c, k);
    return [g[0] * v, g[1] * v, g[2] * v];
  };
  const dull = Math.max(0, over - 0.15);
  const sun = greyer(l.sun, dull * 0.8, 1 - dull * 0.14);
  const shade = greyer(l.shade, dull * 0.4, 1);
  U.uSun.value.set(...sun);
  U.uShade.value.set(...shade);
  const cloudGrey: Rgb = mul([0.8, 0.84, 0.88], mix([0.34, 0.4, 0.58], [1, 1, 1], Math.max(0, (day - 0.42) / 0.58)));
  const air = mix(l.air, cloudGrey, dull * 0.7);
  U.uAir.value.set(...air);
  U.uAirK.value = m.weather === 'mlha' ? 0.16 : m.weather === 'dest' ? 0.045 : m.weather === 'snih' ? 0.05 : 0.026;
  const w = p.water.map((c, i) => {
    const base = rgb(c);
    const v = mix(mul(base, [day, day, Math.min(1, day * 1.08)]), l.water, l.tint * (0.8 - i * 0.18));
    return greyer(v, dull * 0.3, 1 - dull * 0.1);
  }) as [Rgb, Rgb, Rgb];
  U.uTop.value.set(...w[0]);
  U.uMid.value.set(...w[1]);
  U.uDeep.value.set(...w[2]);
  U.uMurk.value = p.murk;
  U.uRays.value = l.rays * (1 - dull * 0.95) * 1.1;
  U.uCaustic.value = l.caustic * (1 - dull * 0.72);
  const leaf = LEAVES[m.season];
  L.uLeaf1a.value.set(...rgb(leaf[0]));
  L.uLeaf1b.value.set(...rgb(leaf[1]));
  L.uLeaf2a.value.set(...rgb(leaf[2]));
  L.uLeaf2b.value.set(...rgb(leaf[3]));
  const snow = m.season === 'zima' ? 1 : 0;
  L.uSnow.value = snow;
  // the sun goes from the left to the right, the moon after it
  const t = ((m.clock % 1) + 1) % 1;
  const moon = t < 0.235 || t > 0.8;
  const k = moon ? (((t + 0.2) % 1) / 0.435) : (t - 0.235) / 0.565;
  const x = 0.1 + k * 0.8;
  const y = Math.sin(Math.max(0, Math.min(1, k)) * Math.PI);
  U.uSunDir.value.set((x - 0.5) * -1.2 * -1, 0.35 + y * 0.9, 0.5).normalize();
  const g = GRASS[m.season];
  return {
    skyTop: mix(l.skyTop, cloudGrey, dull * 0.75),
    skyMid: mix(l.skyMid, cloudGrey, dull * 0.8),
    skyLow: mix(l.skyLow, mix(cloudGrey, [1, 1, 1], 0.12), dull * 0.65),
    disc: { x, y, moon, glow: moon ? rgb('#aebfe8') : mix(rgb('#ffb066'), rgb('#fff6da'), Math.min(1, y * 1.8)), color: moon ? rgb('#f6f0d6') : mix(rgb('#ff9a5a'), rgb('#fff3c4'), Math.min(1, y * 1.8)), strength: Math.max(0, 1 - dull * 1.25) },
    stars: l.stars * (1 - dull),
    clouds: over,
    night: Math.max(0, Math.min(1, (0.95 - day) / 0.5)),
    lamp: l.lamp,
    grass: [rgb(g[0]), rgb(g[1])],
    snow,
    bank: mul(mix(rgb(p.bank), rgb(g[0]), 0.45), sun),
  };
}

export const seasonOf = (d: Date): Season => (['zima', 'zima', 'jaro', 'jaro', 'jaro', 'leto', 'leto', 'leto', 'podzim', 'podzim', 'podzim', 'zima'] as const)[d.getMonth()]!;

export const LANTERN = new THREE.Vector3(1, 0.72, 0.36);
