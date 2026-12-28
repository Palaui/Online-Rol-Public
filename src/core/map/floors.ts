import type { BattleMap, Tile } from './battleMap.ts';

export const FLOOR_MATERIALS = [
  'plain',
  'stone',
  'tiles',
  'boards',
  'cobble',
  'dirt',
  'grass',
  'moss',
  'leaves',
  'straw',
  'sand',
  'snow',
  'veingrass',
] as const;
export type FloorMaterial = (typeof FLOOR_MATERIALS)[number];

const FLOOR_CODES: Readonly<Record<FloorMaterial, string>> = {
  plain: '.',
  stone: 's',
  tiles: 't',
  boards: 'b',
  cobble: 'c',
  dirt: 'd',
  grass: 'g',
  moss: 'm',
  leaves: 'l',
  straw: 'h',
  sand: 'a',
  snow: 'w',
  veingrass: 'v',
};

const BY_CODE: Readonly<Record<string, FloorMaterial>> = Object.fromEntries(
  FLOOR_MATERIALS.map((material) => [FLOOR_CODES[material], material]),
);

export const BUILT_FLOORS: readonly FloorMaterial[] = ['stone', 'tiles', 'boards'];

export function isFloorMaterial(value: unknown): value is FloorMaterial {
  return FLOOR_MATERIALS.includes(value as FloorMaterial);
}

export function floorsFit(floors: unknown, width: number, height: number): boolean {
  return (
    typeof floors === 'string' &&
    floors.length === width * height &&
    [...floors].every((code) => code in BY_CODE)
  );
}

export function floorAt(map: BattleMap, tile: Tile): FloorMaterial {
  if (!map.floors || tile.x < 0 || tile.y < 0 || tile.x >= map.width || tile.y >= map.height) {
    return 'plain';
  }
  return BY_CODE[map.floors[tile.y * map.width + tile.x] ?? '.'] ?? 'plain';
}

export function withFloor(map: BattleMap, tile: Tile, material: FloorMaterial): BattleMap {
  if (tile.x < 0 || tile.y < 0 || tile.x >= map.width || tile.y >= map.height) {
    return map;
  }
  const floors = map.floors ?? FLOOR_CODES.plain.repeat(map.width * map.height);
  const index = tile.y * map.width + tile.x;
  const next = floors.slice(0, index) + FLOOR_CODES[material] + floors.slice(index + 1);
  return /^\.*$/.test(next) ? withoutFloors(map) : { ...map, floors: next };
}

function withoutFloors(map: BattleMap): BattleMap {
  const { floors: _, ...rest } = map;
  return rest;
}

export function usedFloors(map: BattleMap): FloorMaterial[] {
  if (!map.floors) {
    return [];
  }
  return [...new Set(map.floors)]
    .map((code) => BY_CODE[code] ?? 'plain')
    .filter((material) => material !== 'plain');
}

export function isFloorCode(code: string): boolean {
  return code in BY_CODE;
}
