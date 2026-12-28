import type { Tile } from '../map/battleMap.ts';
import { type WorldMap, type WorldTerrain, worldTerrainAt } from './worldMap.ts';

const ROAD_STEPS_PER_CELL = 3;

export interface RoadPoint {
  readonly x: number;
  readonly y: number;
}

const COSTS: Readonly<Record<WorldTerrain, number>> = {
  plains: 1,
  desert: 1.6,
  forest: 2.2,
  hills: 2.6,
  swamp: 3.4,
  snow: 4,
  mountains: 6,
  fog: 3,
  lake: Number.POSITIVE_INFINITY,
  sea: Number.POSITIVE_INFINITY,
};
const RIVER_CROSSING = 4;
const NEAR_RIVER = 1.5;
const BEND = 0.65;
const WORN = 0.3;
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

class Queue {
  private readonly items: { at: number; cost: number }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(at: number, cost: number): void {
    const items = this.items;
    items.push({ at, cost });
    let index = items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      const up = items[parent];
      const here = items[index];
      if (!up || !here || up.cost <= here.cost) {
        break;
      }
      items[parent] = here;
      items[index] = up;
      index = parent;
    }
  }

  pop(): { at: number; cost: number } | undefined {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0 && last) {
      items[0] = last;
      let index = 0;
      for (;;) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        if ((items[left]?.cost ?? Infinity) < (items[smallest]?.cost ?? Infinity)) {
          smallest = left;
        }
        if ((items[right]?.cost ?? Infinity) < (items[smallest]?.cost ?? Infinity)) {
          smallest = right;
        }
        if (smallest === index) {
          break;
        }
        const swap = items[smallest];
        const here = items[index];
        if (!swap || !here) {
          break;
        }
        items[smallest] = here;
        items[index] = swap;
        index = smallest;
      }
    }
    return top;
  }
}

function costGrid(world: WorldMap): Float32Array {
  const width = world.width * ROAD_STEPS_PER_CELL;
  const height = world.height * ROAD_STEPS_PER_CELL;
  const rivers = new Set(
    world.rivers.flatMap((river) => river.cells.map((cell) => cell.y * world.width + cell.x)),
  );
  const grid = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cell = {
        x: Math.floor(x / ROAD_STEPS_PER_CELL),
        y: Math.floor(y / ROAD_STEPS_PER_CELL),
      };
      const terrain = worldTerrainAt(world, cell) ?? 'fog';
      const river = rivers.has(cell.y * world.width + cell.x);
      grid[y * width + x] =
        COSTS[terrain] * (river ? NEAR_RIVER : 1) + (river ? RIVER_CROSSING / 3 : 0);
    }
  }
  return grid;
}

const grids = new WeakMap<WorldMap, Float32Array>();

function gridOf(world: WorldMap): Float32Array {
  const known = grids.get(world);
  if (known) {
    return known;
  }
  const made = costGrid(world);
  grids.set(world, made);
  return made;
}

function smoothed(points: readonly RoadPoint[]): RoadPoint[] {
  let line = [...points];
  for (let round = 0; round < 3; round += 1) {
    const next: RoadPoint[] = line.slice(0, 1);
    for (let index = 0; index < line.length - 1; index += 1) {
      const a = line[index];
      const b = line[index + 1];
      if (a && b) {
        next.push(
          { x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 },
          { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 },
        );
      }
    }
    const last = line.at(-1);
    line = last ? [...next, last] : next;
  }
  return line;
}

function wander(x: number, y: number): number {
  const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return 1 + (seed - Math.floor(seed)) * BEND;
}

export function roadBetween(
  world: WorldMap,
  from: Tile,
  to: Tile,
  worn: Float32Array | null = null,
): RoadPoint[] {
  const width = world.width * ROAD_STEPS_PER_CELL;
  const height = world.height * ROAD_STEPS_PER_CELL;
  const grid = gridOf(world);
  const middle = Math.floor(ROAD_STEPS_PER_CELL / 2);
  const start =
    (from.y * ROAD_STEPS_PER_CELL + middle) * width + from.x * ROAD_STEPS_PER_CELL + middle;
  const goal = (to.y * ROAD_STEPS_PER_CELL + middle) * width + to.x * ROAD_STEPS_PER_CELL + middle;
  const spent = new Float32Array(width * height).fill(Number.POSITIVE_INFINITY);
  const came = new Int32Array(width * height).fill(-1);
  const goalX = goal % width;
  const goalY = Math.floor(goal / width);
  const queue = new Queue();
  spent[start] = 0;
  queue.push(start, 0);
  while (queue.size > 0) {
    const next = queue.pop();
    if (!next) {
      break;
    }
    if (next.at === goal) {
      break;
    }
    const x = next.at % width;
    const y = Math.floor(next.at / width);
    const here = spent[next.at] ?? 0;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
        continue;
      }
      const at = ny * width + nx;
      const terrain = grid[at] ?? Number.POSITIVE_INFINITY;
      const ends = at === goal || at === start;
      if (!Number.isFinite(terrain) && !ends) {
        continue;
      }
      const beaten = worn?.[at] ?? 1;
      const step =
        (dx !== 0 && dy !== 0 ? Math.SQRT2 : 1) * (ends ? 1 : terrain) * wander(nx, ny) * beaten;
      const cost = here + step;
      if (cost < (spent[at] ?? Number.POSITIVE_INFINITY)) {
        spent[at] = cost;
        came[at] = next.at;
        queue.push(at, cost + Math.hypot(nx - goalX, ny - goalY) * (worn ? WORN : 1));
      }
    }
  }
  if (!Number.isFinite(spent[goal] ?? Number.POSITIVE_INFINITY)) {
    return [
      { x: from.x + 0.5, y: from.y + 0.5 },
      { x: to.x + 0.5, y: to.y + 0.5 },
    ];
  }
  const route: RoadPoint[] = [];
  for (let at = goal; at !== -1; at = came[at] ?? -1) {
    route.push({
      x: ((at % width) + 0.5) / ROAD_STEPS_PER_CELL,
      y: (Math.floor(at / width) + 0.5) / ROAD_STEPS_PER_CELL,
    });
    if (at === start) {
      break;
    }
  }
  route.reverse();
  if (worn) {
    for (const point of route) {
      const cx = Math.floor(point.x * ROAD_STEPS_PER_CELL);
      const cy = Math.floor(point.y * ROAD_STEPS_PER_CELL);
      worn[cy * width + cx] = WORN;
    }
  }
  const sparse = route.filter((_, index) => index % 2 === 0 || index === route.length - 1);
  return smoothed(sparse);
}

export function roadMiddle(road: readonly RoadPoint[]): RoadPoint {
  let total = 0;
  for (let index = 1; index < road.length; index += 1) {
    const a = road[index - 1];
    const b = road[index];
    total += a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
  }
  let walked = 0;
  for (let index = 1; index < road.length; index += 1) {
    const a = road[index - 1];
    const b = road[index];
    if (!a || !b) {
      continue;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + length >= total / 2) {
      const share = length > 0 ? (total / 2 - walked) / length : 0;
      return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
    }
    walked += length;
  }
  return road[0] ?? { x: 0, y: 0 };
}

interface RoadLink {
  readonly id: string;
  readonly from: Tile;
  readonly to: Tile;
  readonly major: boolean;
}

export function roadNetwork(world: WorldMap, links: readonly RoadLink[]): Map<string, RoadPoint[]> {
  const worn = new Float32Array(world.width * world.height * ROAD_STEPS_PER_CELL ** 2).fill(1);
  const length = (link: RoadLink) => Math.hypot(link.to.x - link.from.x, link.to.y - link.from.y);
  const ordered = [...links].sort(
    (a, b) =>
      Number(b.major) - Number(a.major) || length(a) - length(b) || a.id.localeCompare(b.id),
  );
  return new Map(ordered.map((link) => [link.id, roadBetween(world, link.from, link.to, worn)]));
}
