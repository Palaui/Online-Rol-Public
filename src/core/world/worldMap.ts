import type { Tile } from '../map/battleMap.ts';
import type { River } from './rivers.ts';

export const WORLD_TERRAINS = [
  'sea',
  'plains',
  'forest',
  'hills',
  'mountains',
  'desert',
  'snow',
  'swamp',
  'lake',
  'fog',
] as const;
export type WorldTerrain = (typeof WORLD_TERRAINS)[number];

export const WORLD_CODES: Readonly<Record<WorldTerrain, string>> = {
  sea: '~',
  plains: '.',
  forest: 'T',
  hills: 'n',
  mountains: '^',
  desert: ':',
  snow: '*',
  swamp: '%',
  lake: 'o',
  fog: '?',
};

const TERRAIN_BY_CODE: Readonly<Record<string, WorldTerrain>> = Object.fromEntries(
  WORLD_TERRAINS.map((terrain) => [WORLD_CODES[terrain], terrain]),
);

const SMALLEST_WORLD_SIDE = 16;
export const LARGEST_WORLD_SIDE = 120;
export const LONGEST_WORLD_NAME = 40;
export const LARGEST_BRUSH = 4;

export interface WorldMap {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly tiles: string;
  readonly rivers: readonly River[];
}

export interface WorldText {
  readonly name: string;
  readonly rows: readonly string[];
  readonly rivers?: readonly (readonly (readonly [number, number])[])[];
}

type WorldProblem = 'bad_text' | 'name_missing' | 'size_out_of_range' | 'unknown_terrain';

export function worldTerrainAt(world: WorldMap, tile: Tile): WorldTerrain | null {
  if (tile.x < 0 || tile.y < 0 || tile.x >= world.width || tile.y >= world.height) {
    return null;
  }
  return TERRAIN_BY_CODE[world.tiles[tile.y * world.width + tile.x] ?? ''] ?? null;
}

export function isWater(terrain: WorldTerrain | null): boolean {
  return terrain === 'sea' || terrain === 'lake';
}

export function isLand(terrain: WorldTerrain | null): boolean {
  return terrain !== null && terrain !== 'fog' && !isWater(terrain);
}

export function emptyWorld(name: string, width: number, height: number): WorldMap {
  return { name, width, height, tiles: WORLD_CODES.sea.repeat(width * height), rivers: [] };
}

export function brushTiles(center: Tile, size: number): Tile[] {
  const reach = size - 1;
  const tiles: Tile[] = [];
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      if (dx * dx + dy * dy <= reach * reach + reach) {
        tiles.push({ x: center.x + dx, y: center.y + dy });
      }
    }
  }
  return tiles;
}

export function withWorldTerrain(
  world: WorldMap,
  tiles: readonly Tile[],
  terrain: WorldTerrain,
): WorldMap {
  const codes = [...world.tiles];
  let changed = false;
  for (const tile of tiles) {
    const current = worldTerrainAt(world, tile);
    if (current !== null && current !== terrain) {
      codes[tile.y * world.width + tile.x] = WORLD_CODES[terrain];
      changed = true;
    }
  }
  return changed ? { ...world, tiles: codes.join('') } : world;
}

function worldSizeFits(width: number, height: number): boolean {
  return [width, height].every(
    (side) => Number.isInteger(side) && side >= SMALLEST_WORLD_SIDE && side <= LARGEST_WORLD_SIDE,
  );
}

export function worldTextProblem(text: WorldText): WorldProblem | null {
  const name = text.name.trim();
  if (name.length === 0 || name.length > LONGEST_WORLD_NAME) {
    return 'name_missing';
  }
  const width = text.rows[0]?.length ?? 0;
  if (!worldSizeFits(width, text.rows.length) || text.rows.some((row) => row.length !== width)) {
    return 'size_out_of_range';
  }
  if (text.rows.some((row) => [...row].some((code) => !(code in TERRAIN_BY_CODE)))) {
    return 'unknown_terrain';
  }
  const pointFits = (point: readonly [number, number]) =>
    Array.isArray(point) &&
    point.length === 2 &&
    point.every((value) => Number.isInteger(value)) &&
    point[0] >= 0 &&
    point[0] < width &&
    point[1] >= 0 &&
    point[1] < text.rows.length;
  if (
    text.rivers &&
    !text.rivers.every((river) => Array.isArray(river) && river.every(pointFits))
  ) {
    return 'bad_text';
  }
  return null;
}

export function readWorldText(written: string): WorldText | WorldProblem {
  let data: unknown;
  try {
    data = JSON.parse(written);
  } catch {
    return 'bad_text';
  }
  if (typeof data !== 'object' || data === null) {
    return 'bad_text';
  }
  const { name, rows, rivers } = data as { name?: unknown; rows?: unknown; rivers?: unknown };
  if (!Array.isArray(rows) || !rows.every((row) => typeof row === 'string')) {
    return 'bad_text';
  }
  if (rivers !== undefined && !Array.isArray(rivers)) {
    return 'bad_text';
  }
  const text = {
    name: typeof name === 'string' ? name.trim() : '',
    rows,
    ...(rivers === undefined ? {} : { rivers: rivers as WorldText['rivers'] }),
  };
  return worldTextProblem(text) ?? text;
}

export function worldFromText(text: WorldText): WorldMap {
  return {
    name: text.name.trim(),
    width: text.rows[0]?.length ?? 0,
    height: text.rows.length,
    tiles: text.rows.join(''),
    rivers: (text.rivers ?? []).map((points, index) => ({
      id: `river_${index + 1}`,
      cells: points.map(([x, y]) => ({ x, y })),
    })),
  };
}

export function worldToText(world: WorldMap): string {
  const rows = Array.from({ length: world.height }, (_, row) =>
    world.tiles.slice(row * world.width, (row + 1) * world.width),
  );
  const rivers = world.rivers.map((river) => river.cells.map((cell) => [cell.x, cell.y]));
  return JSON.stringify({ name: world.name, rows, rivers });
}
