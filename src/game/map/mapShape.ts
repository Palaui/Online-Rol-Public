import { type BattleMap, terrainAt } from '../../core/map/battleMap.ts';
import { type PropKind, propFooting } from '../../core/map/props.ts';

export interface TileRun {
  readonly x: number;
  readonly y: number;
  readonly length: number;
}

export function solidAt(
  map: BattleMap,
  props: ReadonlyMap<number, PropKind>,
  x: number,
  y: number,
): boolean {
  if (terrainAt(map, { x, y }) !== 'wall') {
    return false;
  }
  const kind = props.get(y * map.width + x);
  return !kind || propFooting(kind) !== 'standing';
}

export function deepTiles(map: BattleMap, props: ReadonlyMap<number, PropKind>): boolean[] {
  const open = (x: number, y: number) =>
    terrainAt(map, { x, y }) !== null && !solidAt(map, props, x, y);
  return Array.from({ length: map.width * map.height }, (_, index) => {
    const x = index % map.width;
    const y = Math.floor(index / map.width);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (open(x + dx, y + dy)) {
          return false;
        }
      }
    }
    return true;
  });
}

export function runsOf(map: BattleMap, chosen: readonly boolean[], wanted: boolean): TileRun[] {
  const runs: TileRun[] = [];
  for (let y = 0; y < map.height; y += 1) {
    let start = -1;
    for (let x = 0; x <= map.width; x += 1) {
      const inside = x < map.width && chosen[y * map.width + x] === wanted;
      if (inside && start < 0) {
        start = x;
      } else if (!inside && start >= 0) {
        runs.push({ x: start, y, length: x - start });
        start = -1;
      }
    }
  }
  return runs;
}
