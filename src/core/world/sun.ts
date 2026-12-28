import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from './travelTime.ts';

const SUNRISE = 6 * MINUTES_PER_HOUR;
export const SUNSET = 20 * MINUTES_PER_HOUR;
const HIGHEST_SUN = (62 * Math.PI) / 180;
const FILL = { x: -0.47, y: -0.55, z: 0.69 };
const FILL_STRENGTH = 0.16;
const SUN_STRENGTH = 0.62;
const DAY_AMBIENT = 0.42;
const NIGHT_AMBIENT = 0.86;
const TWILIGHT_MINUTES = 70;
const MIST_BEFORE = 90;
const MIST_FADE = 150;

type Rgb = readonly [number, number, number];

export interface Sunlight {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly up: boolean;
  readonly strength: number;
  readonly ambient: number;
  readonly fill: number;
  readonly tint: Rgb;
  readonly night: number;
  readonly mist: number;
  readonly shadow: { readonly x: number; readonly y: number; readonly alpha: number };
}

const DAY: Rgb = [1, 0.99, 0.95];
const GOLDEN: Rgb = [1, 0.8, 0.6];
const NIGHT: Rgb = [0.5, 0.58, 0.86];

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function minuteOfDay(time: number): number {
  return ((time % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function fillLight(): { readonly x: number; readonly y: number; readonly z: number } {
  return FILL;
}

export function sunlightAt(time: number): Sunlight {
  const minute = minuteOfDay(time);
  const day = (minute - SUNRISE) / (SUNSET - SUNRISE);
  const up = day > 0 && day < 1;
  const azimuth = Math.PI * Math.min(1, Math.max(0, day));
  const elevation = up ? HIGHEST_SUN * Math.sin(Math.PI * day) : 0;
  const flat = Math.cos(elevation);
  const fromHorizon = Math.min(minute - SUNRISE, SUNSET - minute);
  const dark = 1 - smooth((fromHorizon + TWILIGHT_MINUTES) / (2 * TWILIGHT_MINUTES));
  const golden = up ? 1 - smooth(elevation / (HIGHEST_SUN * 0.45)) : 0;
  const tint = mix(mix(DAY, GOLDEN, golden), NIGHT, dark);
  const length = up ? Math.min(3, 0.35 / Math.max(0.12, Math.tan(elevation))) : 0;
  const mist =
    smooth((minute - SUNRISE + MIST_BEFORE) / MINUTES_PER_HOUR) *
    (1 - smooth((minute - SUNRISE - MINUTES_PER_HOUR) / MIST_FADE));
  return {
    x: Math.cos(azimuth) * flat,
    y: Math.sin(azimuth) * flat,
    z: Math.sin(elevation),
    up,
    strength: SUN_STRENGTH * (1 - dark),
    ambient: DAY_AMBIENT + (NIGHT_AMBIENT - DAY_AMBIENT) * dark,
    fill: FILL_STRENGTH * (1 + dark * 0.6),
    tint,
    night: dark,
    mist,
    shadow: {
      x: -Math.cos(azimuth) * length,
      y: -Math.sin(azimuth) * length,
      alpha: up ? 0.26 * (1 - dark) : 0,
    },
  };
}

export interface WindowDaylight {
  readonly strength: number;
  readonly tint: Rgb;
  readonly lean: number;
  readonly length: number;
}

const WINDOW_LEAN = 30;
const WINDOW_STRETCH = 0.5;
const WINDOW_MINUTES = 30;

export function windowDaylight(time: number): WindowDaylight {
  const sun = sunlightAt(time);
  const day = Math.min(1, Math.max(0, (minuteOfDay(time) - SUNRISE) / (SUNSET - SUNRISE)));
  const low = 1 - sun.z / Math.sin(HIGHEST_SUN);
  return {
    strength: 1 - sun.night,
    tint: sun.tint,
    lean: (day - 0.5) * 2 * WINDOW_LEAN,
    length: 1 + WINDOW_STRETCH * Math.min(1, Math.max(0, low)),
  };
}

export function windowKey(time: number): number {
  return Math.round(minuteOfDay(time) / WINDOW_MINUTES);
}

export const NOON = 13 * MINUTES_PER_HOUR;

export function sunKey(time: number): number {
  return Math.round(minuteOfDay(time) / 5);
}

export function isNight(time: number): boolean {
  const minute = minuteOfDay(time);
  return minute < SUNRISE || minute >= SUNSET;
}

export const DAY_PARTS = ['any', 'day', 'night'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

export function fitsDayPart(part: DayPart, time: number): boolean {
  return part === 'any' || (part === 'night') === isNight(time);
}
