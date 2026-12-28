import type { Stride } from '../gems/gems.ts';
import {
  type BattleMap,
  canStand,
  chebyshev,
  footprint,
  type Terrain,
  type Tile,
  terrainAt,
  tileKey,
} from './battleMap.ts';

const DIAGONAL_COST = Math.SQRT2;
const DIFFICULT_FACTOR = 2;
const SIGHT_SAMPLES_PER_TILE = 4;
const COST_TOLERANCE = 1e-9;
const STRAIGHT_STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const WALKING_STEPS = STRAIGHT_STEPS;

function blocksSight(terrain: Terrain | null): boolean {
  return terrain === 'wall';
}

export function distance(from: Tile, to: Tile): number {
  const across = Math.abs(from.x - to.x);
  const down = Math.abs(from.y - to.y);
  return Math.max(across, down) - Math.min(across, down) + DIAGONAL_COST * Math.min(across, down);
}

interface Open {
  readonly tile: Tile;
  readonly cost: number;
  readonly order: number;
}

function before(a: Open, b: Open): boolean {
  return a.cost < b.cost || (a.cost === b.cost && a.order < b.order);
}

function pushOpen(heap: Open[], item: Open): void {
  heap.push(item);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = (index - 1) >> 1;
    const above = heap[parent];
    if (!above || !before(item, above)) {
      break;
    }
    heap[index] = above;
    index = parent;
  }
  heap[index] = item;
}

function popOpen(heap: Open[]): Open | undefined {
  const top = heap[0];
  const last = heap.pop();
  if (!top || !last || heap.length === 0) {
    return top;
  }
  let index = 0;
  for (;;) {
    const left = index * 2 + 1;
    const right = left + 1;
    let smallest = index;
    let chosen = last;
    const leftItem = heap[left];
    if (leftItem && before(leftItem, chosen)) {
      smallest = left;
      chosen = leftItem;
    }
    const rightItem = heap[right];
    if (rightItem && before(rightItem, chosen)) {
      smallest = right;
      chosen = rightItem;
    }
    if (smallest === index) {
      break;
    }
    heap[index] = chosen;
    index = smallest;
  }
  heap[index] = last;
  return top;
}

interface Walk {
  readonly costs: Map<string, number>;
  readonly previous: ReadonlyMap<string, Tile>;
}

export function walk(
  map: BattleMap,
  from: Tile,
  budget: number,
  occupied: ReadonlySet<string> = new Set(),
  stride: Stride = 'walking',
  size = 1,
): Walk {
  const costs = new Map<string, number>([[tileKey(from), 0]]);
  const previous = new Map<string, Tile>();
  const open: Open[] = [{ tile: from, cost: 0, order: 0 }];
  let order = 1;
  const ground = groundOf(map, stride, size);
  for (let current = popOpen(open); current; current = popOpen(open)) {
    if (current.cost > (costs.get(tileKey(current.tile)) ?? Infinity)) {
      continue;
    }
    for (const [dx, dy] of WALKING_STEPS) {
      const next: Tile = { x: current.tile.x + dx, y: current.tile.y + dy };
      if (next.x < 0 || next.y < 0 || next.x >= map.width || next.y >= map.height) {
        continue;
      }
      const index = next.y * map.width + next.x;
      if (ground.stand[index] !== 1) {
        continue;
      }
      const key = tileKey(next);
      const blocked =
        size === 1
          ? occupied.has(key)
          : footprint(next, size).some((each) => occupied.has(tileKey(each)));
      if (blocked) {
        continue;
      }
      const step = ground.rough[index] === 1 ? DIFFICULT_FACTOR : 1;
      const cost = current.cost + step;
      if (cost <= budget + COST_TOLERANCE && cost < (costs.get(key) ?? Infinity)) {
        costs.set(key, cost);
        previous.set(key, current.tile);
        pushOpen(open, { tile: next, cost, order });
        order += 1;
      }
    }
  }
  return { costs, previous };
}

interface FieldCosts {
  readonly blocked: readonly Tile[];
  readonly crowded: readonly Tile[];
  readonly crowdCost: number;
}

interface FieldStop {
  readonly from: Tile;
  readonly slack: number;
}

export interface Field {
  readonly at: (tile: Tile) => number;
}

interface Ground {
  readonly stand: Uint8Array;
  readonly rough: Uint8Array;
}

const grounds = new WeakMap<BattleMap, Map<string, Ground>>();

const KEPT_SCORCHES = 7;

const groundsByLayout = new Map<
  string,
  readonly { readonly scorched: BattleMap['scorched']; readonly ground: Ground }[]
>();

function groundOf(map: BattleMap, stride: Stride, size: number): Ground {
  const key = `${stride}|${size}`;
  const kept = grounds.get(map)?.get(key);
  if (kept) {
    return kept;
  }
  const layout = `${key}|${map.width}|${map.height}|${map.tiles}`;
  const shared = groundsByLayout.get(layout)?.find((each) => each.scorched === map.scorched);
  const ground = shared?.ground ?? freshGround(map, stride, size);
  if (!shared) {
    groundsByLayout.set(layout, [
      ...(groundsByLayout.get(layout) ?? []).slice(-KEPT_SCORCHES),
      { scorched: map.scorched, ground },
    ]);
  }
  const byKind = grounds.get(map) ?? new Map<string, Ground>();
  byKind.set(key, ground);
  grounds.set(map, byKind);
  return ground;
}

function freshGround(map: BattleMap, stride: Stride, size: number): Ground {
  const stand = new Uint8Array(map.width * map.height);
  const rough = new Uint8Array(map.width * map.height);
  const sure = stride === 'sureFooted' || stride === 'flying';
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y };
      stand[y * map.width + x] = canStand(map, tile, size, stride) ? 1 : 0;
      rough[y * map.width + x] =
        !sure && footprint(tile, size).some((each) => terrainAt(map, each) === 'difficult') ? 1 : 0;
    }
  }
  return { stand, rough };
}

function marked(map: BattleMap, tiles: readonly Tile[], size: number): Uint8Array {
  const marks = new Uint8Array(map.width * map.height);
  for (const tile of tiles) {
    for (let y = tile.y - size + 1; y <= tile.y; y += 1) {
      for (let x = tile.x - size + 1; x <= tile.x; x += 1) {
        if (x >= 0 && y >= 0 && x < map.width && y < map.height) {
          marks[y * map.width + x] = 1;
        }
      }
    }
  }
  return marks;
}

class IndexHeap {
  private readonly items: number[] = [];
  private readonly costs: number[] = [];

  get size(): number {
    return this.items.length;
  }

  push(item: number, cost: number): void {
    let index = this.items.length;
    this.items.push(item);
    this.costs.push(cost);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if ((this.costs[parent] ?? 0) <= cost) {
        break;
      }
      this.items[index] = this.items[parent] ?? 0;
      this.costs[index] = this.costs[parent] ?? 0;
      index = parent;
    }
    this.items[index] = item;
    this.costs[index] = cost;
  }

  pop(): { item: number; cost: number } | null {
    const item = this.items[0];
    const cost = this.costs[0];
    const lastItem = this.items.pop();
    const lastCost = this.costs.pop();
    if (
      item === undefined ||
      cost === undefined ||
      lastItem === undefined ||
      lastCost === undefined
    ) {
      return null;
    }
    if (this.items.length > 0) {
      let index = 0;
      for (;;) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        let smallestCost = lastCost;
        if (left < this.items.length && (this.costs[left] ?? 0) < smallestCost) {
          smallest = left;
          smallestCost = this.costs[left] ?? 0;
        }
        if (right < this.items.length && (this.costs[right] ?? 0) < smallestCost) {
          smallest = right;
          smallestCost = this.costs[right] ?? 0;
        }
        if (smallest === index) {
          break;
        }
        this.items[index] = this.items[smallest] ?? 0;
        this.costs[index] = this.costs[smallest] ?? 0;
        index = smallest;
      }
      this.items[index] = lastItem;
      this.costs[index] = lastCost;
    }
    return { item, cost };
  }
}

export function distanceField(
  map: BattleMap,
  seeds: readonly Tile[],
  costs: FieldCosts,
  stride: Stride = 'walking',
  size = 1,
  stop?: FieldStop,
): Field {
  const { width, height } = map;
  const { stand, rough } = groundOf(map, stride, size);
  const blocked = marked(map, costs.blocked, size);
  const crowded = marked(map, costs.crowded, size);
  const field = new Float64Array(width * height).fill(Number.POSITIVE_INFINITY);
  const open = new IndexHeap();
  const fits = (index: number) => stand[index] === 1 && blocked[index] === 0;
  for (const seed of seeds) {
    const index = seed.y * width + seed.x;
    if (seed.x >= 0 && seed.y >= 0 && seed.x < width && seed.y < height && fits(index)) {
      if (field[index] !== 0) {
        field[index] = 0;
        open.push(index, 0);
      }
    }
  }
  const goal = stop ? stop.from.y * width + stop.from.x : -1;
  let cap = Number.POSITIVE_INFINITY;
  for (let current = open.pop(); current; current = open.pop()) {
    const { item, cost } = current;
    if (cost > (field[item] ?? 0) || cost > cap) {
      continue;
    }
    if (item === goal && stop) {
      cap = cost + stop.slack;
    }
    const x = item % width;
    const y = (item - x) / width;
    for (const [dx, dy] of WALKING_STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
        continue;
      }
      const next = ny * width + nx;
      if (!fits(next)) {
        continue;
      }
      const step = rough[next] === 1 ? DIFFICULT_FACTOR : 1;
      const total = cost + step + (crowded[next] === 1 ? costs.crowdCost : 0);
      if (total < (field[next] ?? 0) && total <= cap) {
        field[next] = total;
        open.push(next, total);
      }
    }
  }
  return {
    at: (tile) =>
      tile.x < 0 || tile.y < 0 || tile.x >= width || tile.y >= height
        ? Number.POSITIVE_INFINITY
        : (field[tile.y * width + tile.x] ?? Number.POSITIVE_INFINITY),
  };
}

export function reachable(
  map: BattleMap,
  from: Tile,
  budget: number,
  occupied: ReadonlySet<string> = new Set(),
  stride: Stride = 'walking',
  size = 1,
): Map<string, number> {
  return walk(map, from, budget, occupied, stride, size).costs;
}

export function routeIn(walked: Walk, from: Tile, to: Tile): Tile[] | null {
  if (!walked.costs.has(tileKey(to))) {
    return null;
  }
  const tiles: Tile[] = [];
  let here: Tile | undefined = to;
  while (here && tileKey(here) !== tileKey(from)) {
    tiles.unshift(here);
    here = walked.previous.get(tileKey(here));
  }
  return tiles;
}

const sightByMap = new WeakMap<BattleMap, Map<number, boolean>>();

const sightByLayout = new Map<
  string,
  readonly { readonly scorched: BattleMap['scorched']; readonly known: Map<number, boolean> }[]
>();

export function inSight(map: BattleMap, from: Tile, to: Tile): boolean {
  const tiles = map.width * map.height;
  const key = (from.y * map.width + from.x) * tiles + to.y * map.width + to.x;
  let known = sightByMap.get(map);
  if (!known) {
    const layout = `${map.width}|${map.tiles}`;
    const kept = sightByLayout.get(layout) ?? [];
    const shared = kept.find((each) => each.scorched === map.scorched)?.known;
    known = shared ?? new Map<number, boolean>();
    if (!shared) {
      sightByLayout.set(layout, [...kept.slice(-KEPT_SCORCHES), { scorched: map.scorched, known }]);
    }
    sightByMap.set(map, known);
  }
  const remembered = known.get(key);
  if (remembered !== undefined) {
    return remembered;
  }
  const seen = lineOfSight(map, from, to);
  known.set(key, seen);
  return seen;
}

function lineOfSight(map: BattleMap, from: Tile, to: Tile): boolean {
  const samples = chebyshev(to, from) * SIGHT_SAMPLES_PER_TILE;
  for (let step = 1; step < samples; step += 1) {
    const share = step / samples;
    const tile = {
      x: Math.round(from.x + (to.x - from.x) * share),
      y: Math.round(from.y + (to.y - from.y) * share),
    };
    const isEnd = tileKey(tile) === tileKey(from) || tileKey(tile) === tileKey(to);
    if (
      !isEnd &&
      (blocksSight(terrainAt(map, tile)) || map.scorched?.[tileKey(tile)]?.kind === 'smoke')
    ) {
      return false;
    }
  }
  return true;
}

export const WALK_STEP_MILLISECONDS = 200;
const ROUTE_SLACK = 4;

export function stepsBetween(map: BattleMap, from: Tile, to: Tile, size = 1): Tile[] {
  const straight = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  if (straight === 0) {
    return [];
  }
  const budget = straight * 2 + ROUTE_SLACK;
  return routeIn(walk(map, from, budget, new Set(), 'walking', size), from, to) ?? [to];
}
