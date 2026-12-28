import { type BattleMap, type MapStyle, terrainAt } from '../../core/map/battleMap.ts';
import { hash } from '../../core/noise.ts';
import { flickerSources } from './flickerSources.ts';

export const MOTE_KINDS = ['spark', 'dust', 'firefly', 'vein'] as const;
type MoteKind = (typeof MOTE_KINDS)[number];

export interface Mote {
  readonly kind: MoteKind;
  readonly x: number;
  readonly y: number;
  readonly seed: number;
}

interface MoteLook {
  readonly dx: number;
  readonly dy: number;
  readonly alpha: number;
}

export const MOTE_COLOURS: Readonly<Record<MoteKind, number>> = {
  spark: 0xffb060,
  dust: 0xd8cbb0,
  firefly: 0xd8ff7a,
  vein: 0x9cc8ff,
};
export const MOTE_SIZES: Readonly<Record<MoteKind, number>> = {
  spark: 0.1,
  dust: 0.08,
  firefly: 0.14,
  vein: 0.12,
};

const MOST_MOTES = 60;
const SPARKS_PER_FIRE = 3;
const BIG_FIRE = 2.2;
const DUSTY: readonly MapStyle[] = ['cave', 'mine', 'dungeon'];
const FIREFLY_FIELDS: readonly MapStyle[] = ['forest', 'plains', 'swamp'];
const FIREFLY_NIGHT = 0.5;
const SCATTERED = 18;
const SALT = 53;

function scattered(map: BattleMap, kind: MoteKind, count: number): Mote[] {
  const open = Array.from({ length: map.width * map.height }, (_, index) => ({
    x: index % map.width,
    y: Math.floor(index / map.width),
  })).filter((tile) => terrainAt(map, tile) === 'floor' || terrainAt(map, tile) === 'difficult');
  return open
    .map((tile) => ({ tile, order: hash(tile.x, tile.y, SALT) }))
    .sort((a, b) => a.order - b.order)
    .slice(0, count)
    .map(({ tile, order }) => ({
      kind,
      x: tile.x + hash(tile.x, tile.y, SALT + 1),
      y: tile.y + hash(tile.x, tile.y, SALT + 2),
      seed: order,
    }));
}

export function motesOf(map: BattleMap, night: number): readonly Mote[] {
  const sources = flickerSources(map);
  const sparks = sources
    .filter((source) => !source.cold && source.reach >= BIG_FIRE)
    .flatMap((source) =>
      Array.from({ length: SPARKS_PER_FIRE }, (_, index) => ({
        kind: 'spark' as const,
        x: source.x,
        y: source.y,
        seed: (source.seed + index / SPARKS_PER_FIRE) % 1,
      })),
    );
  const vein = sources
    .filter((source) => source.cold)
    .map((source) => ({ kind: 'vein' as const, x: source.x, y: source.y, seed: source.seed }));
  const dust = DUSTY.includes(map.style) ? scattered(map, 'dust', SCATTERED) : [];
  const fireflies =
    FIREFLY_FIELDS.includes(map.style) && night > FIREFLY_NIGHT
      ? scattered(map, 'firefly', SCATTERED)
      : [];
  return [...sparks, ...vein, ...dust, ...fireflies].slice(0, MOST_MOTES);
}

const PERIODS: Readonly<Record<MoteKind, number>> = {
  spark: 1600,
  dust: 9000,
  firefly: 5000,
  vein: 4000,
};

export function moteAt(mote: Mote, milliseconds: number): MoteLook {
  const turn = (milliseconds / PERIODS[mote.kind] + mote.seed) % 1;
  const rise = Math.sin(Math.PI * turn);
  const sway = Math.sin((turn * 3 + mote.seed) * Math.PI * 2);
  switch (mote.kind) {
    case 'spark':
      return { dx: sway * 0.15, dy: -1.2 * turn, alpha: 0.9 * rise };
    case 'dust':
      return { dx: sway * 0.6, dy: -0.3 * turn, alpha: 0.35 * rise };
    case 'firefly': {
      const angle = (turn + mote.seed) * Math.PI * 2;
      const blink = Math.max(0, Math.sin(turn * Math.PI * 6)) ** 2;
      return { dx: Math.cos(angle) * 0.6, dy: Math.sin(angle * 2) * 0.3, alpha: 0.9 * blink };
    }
    case 'vein':
      return { dx: sway * 0.25, dy: -0.6 * turn, alpha: 0.6 * rise };
  }
}
