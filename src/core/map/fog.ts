import { type BattleMap, chebyshev, type MapStyle, TERRAIN_CODES, type Tile } from './battleMap.ts';

const LIGHT_RADIUS = 7;
const FOGGY_STYLES: readonly MapStyle[] = ['cave', 'mine', 'dungeon'];

export function isFoggy(map: BattleMap): boolean {
  return FOGGY_STYLES.includes(map.style);
}
const SAMPLES_PER_TILE = 3;
const SEEN = '1';
const UNSEEN = '0';

function clear(map: BattleMap, from: Tile, to: Tile): boolean {
  const samples = chebyshev(to, from) * SAMPLES_PER_TILE;
  for (let step = 1; step < samples; step += 1) {
    const share = step / samples;
    const x = Math.round(from.x + (to.x - from.x) * share);
    const y = Math.round(from.y + (to.y - from.y) * share);
    const isEnd = (x === from.x && y === from.y) || (x === to.x && y === to.y);
    if (!isEnd && map.tiles.charAt(y * map.width + x) === TERRAIN_CODES.wall) {
      return false;
    }
  }
  return true;
}

export function lights(map: BattleMap, eye: Tile, tile: Tile): boolean {
  const dx = tile.x - eye.x;
  const dy = tile.y - eye.y;
  return dx * dx + dy * dy <= LIGHT_RADIUS * LIGHT_RADIUS && clear(map, eye, tile);
}

const EYE_OFFSET = 1024;
const EYE_SPAN = 4096;

const sightsByLayout = new Map<string, Map<number, readonly number[]>>();

function eyeSight(map: BattleMap, eye: Tile): readonly number[] {
  const layout = `${map.width}|${map.tiles}`;
  const kept = sightsByLayout.get(layout) ?? new Map<number, readonly number[]>();
  sightsByLayout.set(layout, kept);
  const at = (eye.y + EYE_OFFSET) * EYE_SPAN + eye.x + EYE_OFFSET;
  const known = kept.get(at);
  if (known) {
    return known;
  }
  const seen: number[] = [];
  for (let dy = -LIGHT_RADIUS; dy <= LIGHT_RADIUS; dy += 1) {
    for (let dx = -LIGHT_RADIUS; dx <= LIGHT_RADIUS; dx += 1) {
      const x = eye.x + dx;
      const y = eye.y + dy;
      if (
        x < 0 ||
        y < 0 ||
        x >= map.width ||
        y >= map.height ||
        dx * dx + dy * dy > LIGHT_RADIUS * LIGHT_RADIUS
      ) {
        continue;
      }
      if (clear(map, eye, { x, y })) {
        seen.push(y * map.width + x);
      }
    }
  }
  kept.set(at, seen);
  return seen;
}

export function sightFrom(map: BattleMap, eyes: readonly Tile[]): Set<number> {
  const seen = new Set<number>();
  for (const eye of eyes) {
    for (const index of eyeSight(map, eye)) {
      seen.add(index);
    }
  }
  return seen;
}

export function isExplored(map: BattleMap, tile: Tile): boolean {
  return map.explored?.charAt(tile.y * map.width + tile.x) === SEEN;
}

export function withExplored(map: BattleMap, seen: ReadonlySet<number>): BattleMap {
  const size = map.width * map.height;
  const before = map.explored?.length === size ? map.explored : UNSEEN.repeat(size);
  if ([...seen].every((index) => before.charAt(index) === SEEN)) {
    return map;
  }
  const cells = before.split('');
  for (const index of seen) {
    if (index >= 0 && index < size) {
      cells[index] = SEEN;
    }
  }
  return { ...map, explored: cells.join('') };
}

export function withoutExplored(map: BattleMap): BattleMap {
  const { explored: _, ...rest } = map;
  return rest;
}
