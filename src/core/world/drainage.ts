import type { Tile } from '../map/battleMap.ts';
import { hash } from '../noise.ts';
import { type WorldMap, type WorldTerrain, worldTerrainAt } from './worldMap.ts';

const GROUND: Readonly<Record<WorldTerrain, number>> = {
  sea: 0,
  lake: 0.12,
  swamp: 0.14,
  plains: 0.26,
  desert: 0.28,
  forest: 0.32,
  hills: 0.55,
  snow: 0.62,
  mountains: 1,
  fog: 0.26,
};
const RAIN: Readonly<Record<WorldTerrain, number>> = {
  sea: 0,
  lake: 1,
  swamp: 1,
  plains: 1,
  desert: 0.35,
  forest: 1.3,
  hills: 1.5,
  snow: 1.8,
  mountains: 2,
  fog: 0,
};
const BLUR = 1;
const INLAND_RISE = 0.035;
const NOISE_SIZE = 2.2;
const NOISE_HEIGHT = 0.3;
const RISE = 1e-4;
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

export interface Drainage {
  readonly width: number;
  readonly height: readonly number[];
  readonly downstream: readonly number[];
  readonly water: readonly number[];
}

function noise(x: number, y: number): number {
  const gx = x / NOISE_SIZE;
  const gy = y / NOISE_SIZE;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const tx = gx - x0;
  const ty = gy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const top = hash(x0, y0, 5) * (1 - sx) + hash(x0 + 1, y0, 5) * sx;
  const bottom = hash(x0, y0 + 1, 5) * (1 - sx) + hash(x0 + 1, y0 + 1, 5) * sx;
  return top * (1 - sy) + bottom * sy;
}

class Heap {
  private readonly items: { at: number; height: number }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(at: number, height: number) {
    const items = this.items;
    items.push({ at, height });
    let index = items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      const up = items[parent];
      const here = items[index];
      if (!up || !here || up.height <= here.height) {
        break;
      }
      items[parent] = here;
      items[index] = up;
      index = parent;
    }
  }

  pop(): { at: number; height: number } | undefined {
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
        if ((items[left]?.height ?? Infinity) < (items[smallest]?.height ?? Infinity)) {
          smallest = left;
        }
        if ((items[right]?.height ?? Infinity) < (items[smallest]?.height ?? Infinity)) {
          smallest = right;
        }
        if (smallest === index) {
          break;
        }
        const a = items[index];
        const b = items[smallest];
        if (!a || !b) {
          break;
        }
        items[index] = b;
        items[smallest] = a;
        index = smallest;
      }
    }
    return top;
  }
}

function ground(world: WorldMap): number[] {
  const { width, height } = world;
  const raw = Array.from({ length: width * height }, (_, index) => {
    const terrain = worldTerrainAt(world, { x: index % width, y: Math.floor(index / width) });
    return terrain ? GROUND[terrain] : 0;
  });
  return raw.map((value, index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    let sum = 0;
    let count = 0;
    for (let dy = -BLUR; dy <= BLUR; dy += 1) {
      for (let dx = -BLUR; dx <= BLUR; dx += 1) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) {
          sum += raw[ny * width + nx] ?? 0;
          count += 1;
        }
      }
    }
    return (value + sum / Math.max(1, count)) / 2;
  });
}

function seaDistance(world: WorldMap): number[] {
  const { width, height } = world;
  const distance = new Array<number>(width * height).fill(Infinity);
  const queue: number[] = [];
  for (let index = 0; index < width * height; index += 1) {
    if (worldTerrainAt(world, { x: index % width, y: Math.floor(index / width) }) === 'sea') {
      distance[index] = 0;
      queue.push(index);
    }
  }
  for (let head = 0; head < queue.length; head += 1) {
    const at = queue[head] ?? 0;
    const x = at % width;
    const y = Math.floor(at / width);
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      const next = ny * width + nx;
      if (
        nx >= 0 &&
        ny >= 0 &&
        nx < width &&
        ny < height &&
        (distance[next] ?? 0) > (distance[at] ?? 0) + 1
      ) {
        distance[next] = (distance[at] ?? 0) + 1;
        queue.push(next);
      }
    }
  }
  return distance.map((value) => (Number.isFinite(value) ? value : 0));
}

const remembered = new Map<string, Drainage>();

export function drainage(world: WorldMap): Drainage {
  const key = `${world.width}|${world.tiles}`;
  const known = remembered.get(key);
  if (known) {
    return known;
  }
  const { width, height } = world;
  const size = width * height;
  const base = ground(world);
  const inland = seaDistance(world);
  const level = new Array<number>(size).fill(Infinity);
  const downstream = new Array<number>(size).fill(-1);
  const order: number[] = [];
  const heap = new Heap();
  for (let index = 0; index < size; index += 1) {
    const x = index % width;
    const y = Math.floor(index / width);
    const terrain = worldTerrainAt(world, { x, y });
    const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
    if (terrain === 'sea' || terrain === 'fog' || (edge && terrain !== 'lake')) {
      level[index] = terrain === 'sea' ? 0 : (base[index] ?? 0);
      heap.push(index, level[index] ?? 0);
    }
  }
  const seen = new Array<boolean>(size).fill(false);
  while (heap.size > 0) {
    const next = heap.pop();
    if (!next || seen[next.at]) {
      continue;
    }
    seen[next.at] = true;
    order.push(next.at);
    const x = next.at % width;
    const y = Math.floor(next.at / width);
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
        continue;
      }
      const at = ny * width + nx;
      if (seen[at]) {
        continue;
      }
      const terrain = worldTerrainAt(world, { x: nx, y: ny });
      const own =
        terrain === 'sea'
          ? 0
          : (base[at] ?? 0) + INLAND_RISE * (inland[at] ?? 0) + noise(nx, ny) * NOISE_HEIGHT;
      const raised = Math.max(
        own,
        next.height + RISE * (0.2 + hash(nx, ny, 11) * 3) * (dx !== 0 && dy !== 0 ? 1.4 : 1),
      );
      if (raised < (level[at] ?? Infinity)) {
        level[at] = raised;
        downstream[at] = next.at;
        heap.push(at, raised);
      }
    }
  }
  const water = Array.from({ length: size }, (_, index) => {
    const terrain = worldTerrainAt(world, { x: index % width, y: Math.floor(index / width) });
    return terrain ? RAIN[terrain] : 0;
  });
  for (let index = order.length - 1; index >= 0; index -= 1) {
    const at = order[index] ?? -1;
    const into = downstream[at] ?? -1;
    if (at >= 0 && into >= 0) {
      water[into] = (water[into] ?? 0) + (water[at] ?? 0);
    }
  }
  const result: Drainage = {
    width,
    height: level.map((value) => (Number.isFinite(value) ? value : 0)),
    downstream,
    water,
  };
  remembered.clear();
  remembered.set(key, result);
  return result;
}

export function waterAt(flow: Drainage, tile: Tile): number {
  return flow.water[tile.y * flow.width + tile.x] ?? 0;
}

export function downstreamOf(flow: Drainage, tile: Tile): Tile | null {
  const next = flow.downstream[tile.y * flow.width + tile.x] ?? -1;
  return next < 0 ? null : { x: next % flow.width, y: Math.floor(next / flow.width) };
}
