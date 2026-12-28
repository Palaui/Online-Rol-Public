import { seededRandom } from '../random.ts';
import type { PlaceKind } from '../world/places.ts';
import type { WorldTerrain } from '../world/worldMap.ts';
import { type MapStyle, TERRAIN_CODES } from './battleMap.ts';
import type { MapText } from './mapText.ts';

const WIDTH = 16;
const HEIGHT = 11;
const CLEAR_EDGE = 2;
const FLOOR = TERRAIN_CODES.floor;
const WALL = TERRAIN_CODES.wall;
const WATER = TERRAIN_CODES.water;
const ROUGH = TERRAIN_CODES.difficult;
const DOOR = TERRAIN_CODES.door;

interface Blobs {
  readonly code: string;
  readonly count: number;
  readonly size: number;
}

type UnderRock = 'dungeon' | 'cave' | 'mine' | 'castle' | 'town';

const OUTDOOR: Readonly<Record<Exclude<MapStyle, UnderRock>, readonly Blobs[]>> = {
  plains: [
    { code: ROUGH, count: 3, size: 3 },
    { code: WATER, count: 1, size: 3 },
    { code: WALL, count: 2, size: 1 },
  ],
  forest: [
    { code: WALL, count: 9, size: 2 },
    { code: ROUGH, count: 5, size: 3 },
  ],
  rocks: [
    { code: WALL, count: 6, size: 4 },
    { code: ROUGH, count: 4, size: 3 },
  ],
  desert: [
    { code: ROUGH, count: 6, size: 4 },
    { code: WALL, count: 3, size: 2 },
  ],
  snow: [
    { code: ROUGH, count: 7, size: 4 },
    { code: WALL, count: 3, size: 2 },
  ],
  swamp: [
    { code: WATER, count: 5, size: 4 },
    { code: ROUGH, count: 6, size: 3 },
  ],
};

export function styleFor(kind: PlaceKind, terrain: WorldTerrain | null): MapStyle {
  if (kind === 'dungeon') {
    return 'cave';
  }
  if (kind === 'mine') {
    return 'mine';
  }
  if (kind === 'tower') {
    return 'dungeon';
  }
  if (kind === 'castle') {
    return 'castle';
  }
  switch (terrain) {
    case 'forest':
      return 'forest';
    case 'hills':
    case 'mountains':
      return 'rocks';
    case 'desert':
      return 'desert';
    case 'snow':
      return 'snow';
    case 'swamp':
      return 'swamp';
    default:
      return 'plains';
  }
}

type Grid = string[][];

function filled(code: string): Grid {
  return Array.from({ length: HEIGHT }, () => Array.from({ length: WIDTH }, () => code));
}

function set(grid: Grid, x: number, y: number, code: string) {
  const row = grid[y];
  if (row && x >= 0 && x < WIDTH) {
    row[x] = code;
  }
}

function at(grid: Grid, x: number, y: number): string | undefined {
  return grid[y]?.[x];
}

function blob(grid: Grid, random: () => number, code: string, size: number) {
  let x = CLEAR_EDGE + Math.floor(random() * (WIDTH - CLEAR_EDGE * 2));
  let y = Math.floor(random() * HEIGHT);
  for (let step = 0; step < size * 2; step += 1) {
    set(grid, x, y, code);
    x = Math.min(WIDTH - CLEAR_EDGE - 1, Math.max(CLEAR_EDGE, x + Math.floor(random() * 3) - 1));
    y = Math.min(HEIGHT - 1, Math.max(0, y + Math.floor(random() * 3) - 1));
  }
}

function walkable(code: string | undefined): boolean {
  return code === FLOOR || code === ROUGH || code === DOOR;
}

function crosses(grid: Grid): boolean {
  const seen = new Set<string>();
  const open: [number, number][] = [];
  for (let y = 0; y < HEIGHT; y += 1) {
    if (walkable(at(grid, 0, y))) {
      open.push([0, y]);
      seen.add(`0,${y}`);
    }
  }
  while (open.length > 0) {
    const [x, y] = open.pop() ?? [0, 0];
    if (x === WIDTH - 1) {
      return true;
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const key = `${x + dx},${y + dy}`;
      if (!seen.has(key) && walkable(at(grid, x + dx, y + dy))) {
        seen.add(key);
        open.push([x + dx, y + dy]);
      }
    }
  }
  return false;
}

function outdoor(style: keyof typeof OUTDOOR, random: () => number): Grid {
  const grid = filled(FLOOR);
  for (const { code, count, size } of OUTDOOR[style]) {
    for (let index = 0; index < count; index += 1) {
      blob(grid, random, code, size);
    }
  }
  if (!crosses(grid)) {
    const middle = Math.floor(HEIGHT / 2);
    for (let x = 0; x < WIDTH; x += 1) {
      if (!walkable(at(grid, x, middle))) {
        set(grid, x, middle, ROUGH);
      }
    }
  }
  return grid;
}

function carve(grid: Grid, left: number, top: number, width: number, height: number) {
  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      set(grid, x, y, FLOOR);
    }
  }
}

function dungeon(random: () => number): Grid {
  const grid = filled(WALL);
  const rooms = [0, 1, 2, 3].map((index) => {
    const width = 3 + Math.floor(random() * 2);
    const height = 3 + Math.floor(random() * 3);
    const left =
      index === 0 ? 0 : index === 3 ? WIDTH - width : 1 + index * 4 + Math.floor(random() * 2) - 1;
    const top = 1 + Math.floor(random() * (HEIGHT - height - 1));
    carve(grid, left, top, width, height);
    return { x: left + Math.floor(width / 2), y: top + Math.floor(height / 2) };
  });
  for (let index = 1; index < rooms.length; index += 1) {
    const from = rooms[index - 1];
    const to = rooms[index];
    if (!from || !to) {
      continue;
    }
    for (let x = Math.min(from.x, to.x); x <= Math.max(from.x, to.x); x += 1) {
      set(grid, x, from.y, FLOOR);
    }
    for (let y = Math.min(from.y, to.y); y <= Math.max(from.y, to.y); y += 1) {
      set(grid, to.x, y, FLOOR);
    }
    if (random() < 0.5) {
      set(grid, to.x, from.y, DOOR);
    }
  }
  return grid;
}

function castle(random: () => number): Grid {
  const grid = filled(FLOOR);
  const left = 3;
  const right = WIDTH - 4;
  const top = 1;
  const bottom = HEIGHT - 2;
  for (let x = left; x <= right; x += 1) {
    set(grid, x, top, WALL);
    set(grid, x, bottom, WALL);
  }
  for (let y = top; y <= bottom; y += 1) {
    set(grid, left, y, WALL);
    set(grid, right, y, WALL);
  }
  const gate = top + 2 + Math.floor(random() * (bottom - top - 3));
  set(grid, left, gate, DOOR);
  set(grid, right, gate, DOOR);
  set(grid, left + 3, top + 3, WALL);
  set(grid, right - 3, bottom - 3, WALL);
  blob(grid, random, ROUGH, 2);
  return grid;
}

export function generateBattleMap(style: MapStyle, seed: number, name: string): MapText {
  const random = seededRandom(seed);
  const grid =
    style === 'dungeon' || style === 'cave' || style === 'mine'
      ? dungeon(random)
      : style === 'castle' || style === 'town'
        ? castle(random)
        : outdoor(style, random);
  return { name, style, rows: grid.map((row) => row.join('')) };
}
