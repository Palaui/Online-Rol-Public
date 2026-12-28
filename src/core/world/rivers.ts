import { tileKey as key, keyTile, type Tile } from '../map/battleMap.ts';
import { type Drainage, downstreamOf, drainage, waterAt } from './drainage.ts';
import { isWater, type WorldMap, worldTerrainAt } from './worldMap.ts';

export interface River {
  readonly id: string;
  readonly cells: readonly Tile[];
}

export const MOST_RIVERS = 12;
const SHORTEST_RIVER = 5;
const LONGEST_RIVER = 400;
const LEAST_WATER = 11;
const LEAST_FEEDER_WATER = 2;
const SHORTEST_LAKE_FEEDER = 3;
const LONGEST_LAKE_FEEDER = 14;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

function inside(world: WorldMap, tile: Tile): boolean {
  return tile.x >= 0 && tile.y >= 0 && tile.x < world.width && tile.y < world.height;
}

function waterCell(world: WorldMap, tile: Tile): boolean {
  return isWater(worldTerrainAt(world, tile));
}

function endCell(world: WorldMap, tile: Tile): boolean {
  return waterCell(world, tile) || worldTerrainAt(world, tile) === 'fog';
}

function besideTaken(world: WorldMap, here: Tile, taken: ReadonlySet<string>): Tile | null {
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const near = { x: here.x + dx, y: here.y + dy };
      if ((dx !== 0 || dy !== 0) && taken.has(key(near)) && !waterCell(world, near)) {
        return near;
      }
    }
  }
  return null;
}

function flowFrom(
  world: WorldMap,
  start: Tile,
  taken: ReadonlySet<string>,
  joinBeside = false,
): Tile[] {
  const flow = drainage(world);
  const cells: Tile[] = [start];
  const seen = new Set([key(start)]);
  let here: Tile | null = start;
  while (here && cells.length < LONGEST_RIVER) {
    const beside = joinBeside ? besideTaken(world, here, taken) : null;
    if (beside) {
      cells.push(beside);
      break;
    }
    const next = downstreamOf(flow, here);
    if (!next || seen.has(key(next))) {
      break;
    }
    cells.push(next);
    seen.add(key(next));
    if (endCell(world, next) || taken.has(key(next))) {
      break;
    }
    here = next;
  }
  return cells;
}

function riverCells(rivers: readonly River[]): Set<string> {
  return new Set(rivers.flatMap((river) => river.cells.map(key)));
}

function nextRiverId(rivers: readonly River[]): string {
  let number = rivers.length + 1;
  while (rivers.some((river) => river.id === `river_${number}`)) {
    number += 1;
  }
  return `river_${number}`;
}

export function withRiverFrom(world: WorldMap, start: Tile): WorldMap {
  if (!inside(world, start) || endCell(world, start)) {
    return world;
  }
  const taken = riverCells(world.rivers);
  const cells = flowFrom(world, start, taken);
  const last = cells[cells.length - 1];
  const ends = last && (endCell(world, last) || taken.has(key(last)));
  if (cells.length < 2 || !ends) {
    return world;
  }
  return { ...world, rivers: [...world.rivers, { id: nextRiverId(world.rivers), cells }] };
}

export function withoutRiver(world: WorldMap, id: string): WorldMap {
  const rivers = world.rivers.filter((river) => river.id !== id);
  return rivers.length === world.rivers.length ? world : { ...world, rivers };
}

export function riverSinks(world: WorldMap, river: River): boolean {
  const last = river.cells[river.cells.length - 1];
  if (!last || river.cells.length < 2 || endCell(world, last)) {
    return false;
  }
  return !world.rivers.some(
    (other) => other.id !== river.id && other.cells.some((cell) => key(cell) === key(last)),
  );
}

export function riverAt(world: WorldMap, tile: Tile): River | undefined {
  return [...world.rivers]
    .reverse()
    .find((river) => river.cells.some((cell) => key(cell) === key(tile)));
}

function mouthOf(world: WorldMap, flow: Drainage, start: Tile, known: Map<string, string>): string {
  const path: string[] = [];
  let here: Tile | null = start;
  let mouth = '';
  while (here && path.length < LONGEST_RIVER) {
    const remembered = known.get(key(here));
    if (remembered !== undefined) {
      mouth = remembered;
      break;
    }
    if (endCell(world, here)) {
      mouth = key(here);
      break;
    }
    path.push(key(here));
    here = downstreamOf(flow, here);
  }
  for (const cell of path) {
    known.set(cell, mouth);
  }
  return mouth;
}

function heads(world: WorldMap, flow: Drainage, count: number): Tile[] {
  const known = new Map<string, string>();
  const basins = new Map<string, number>();
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      const tile = { x, y };
      const into = downstreamOf(flow, tile);
      if (!waterCell(world, tile) && into && waterCell(world, into)) {
        const mouth = key(into);
        basins.set(mouth, Math.max(basins.get(mouth) ?? 0, waterAt(flow, tile)));
      }
    }
  }
  const chosen = new Set(
    [...basins.entries()]
      .filter(([, water]) => water >= LEAST_WATER * 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, Math.min(count, MOST_RIVERS))
      .map(([mouth]) => mouth),
  );
  const wet = (tile: Tile) =>
    inside(world, tile) &&
    !waterCell(world, tile) &&
    waterAt(flow, tile) >= LEAST_WATER &&
    chosen.has(mouthOf(world, flow, tile, known));
  const fed = new Set<string>();
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      const tile = { x, y };
      const into = downstreamOf(flow, tile);
      if (into && wet(tile) && wet(into)) {
        fed.add(key(into));
      }
    }
  }
  const found: Tile[] = [];
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      const tile = { x, y };
      if (wet(tile) && !fed.has(key(tile))) {
        found.push(tile);
      }
    }
  }
  return found;
}

function lakeBefore(world: WorldMap, flow: Drainage, head: Tile): Tile | null {
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const near = { x: head.x + dx, y: head.y + dy };
      const into = inside(world, near) ? downstreamOf(flow, near) : null;
      if (worldTerrainAt(world, near) === 'lake' && into && key(into) === key(head)) {
        return near;
      }
    }
  }
  return null;
}

function lengthToWater(world: WorldMap, flow: Drainage, start: Tile): number {
  let length = 0;
  let here: Tile | null = start;
  while (here && length < LONGEST_RIVER && !waterCell(world, here)) {
    here = downstreamOf(flow, here);
    length += 1;
  }
  return length;
}

function lakes(world: WorldMap): Tile[][] {
  const seen = new Set<string>();
  const found: Tile[][] = [];
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      if (worldTerrainAt(world, { x, y }) !== 'lake' || seen.has(key({ x, y }))) {
        continue;
      }
      const cells: Tile[] = [{ x, y }];
      seen.add(key({ x, y }));
      for (let head = 0; head < cells.length; head += 1) {
        const here = cells[head];
        for (const [dx, dy] of NEIGHBOURS) {
          const near = { x: (here?.x ?? 0) + dx, y: (here?.y ?? 0) + dy };
          if (worldTerrainAt(world, near) === 'lake' && !seen.has(key(near))) {
            seen.add(key(near));
            cells.push(near);
          }
        }
      }
      found.push(cells);
    }
  }
  return found;
}

function feeders(world: WorldMap, flow: Drainage, into: ReadonlySet<string>): Tile[] {
  const found: Tile[] = [];
  for (const cell of into) {
    const { x, y } = keyTile(cell);
    for (const [dx, dy] of NEIGHBOURS) {
      const near = { x: x + dx, y: y + dy };
      const next = inside(world, near) ? downstreamOf(flow, near) : null;
      if (!waterCell(world, near) && next && key(next) === cell) {
        found.push(near);
      }
    }
  }
  return found;
}

function upstream(world: WorldMap, flow: Drainage, end: Tile): Tile[] {
  const chain: Tile[] = [end];
  let here = end;
  while (chain.length < LONGEST_LAKE_FEEDER) {
    const [best] = feeders(world, flow, new Set([key(here)])).sort(
      (a, b) => waterAt(flow, b) - waterAt(flow, a),
    );
    if (!best || waterAt(flow, best) < LEAST_FEEDER_WATER) {
      break;
    }
    chain.push(best);
    here = best;
  }
  return chain.reverse();
}

function lakeRivers(
  world: WorldMap,
  flow: Drainage,
  lake: readonly Tile[],
  taken: ReadonlySet<string>,
): Tile[][] {
  const names = new Set(lake.map(key));
  const made: Tile[][] = [];
  const outlet = lake.find((cell) => {
    const into = downstreamOf(flow, cell);
    return into && !names.has(key(into));
  });
  const out = outlet ? downstreamOf(flow, outlet) : null;
  if (outlet && out && !waterCell(world, out) && !taken.has(key(out))) {
    made.push([outlet, ...flowFrom(world, out, taken, true)]);
  }
  const [feeder] = feeders(world, flow, names).sort((a, b) => waterAt(flow, b) - waterAt(flow, a));
  const fed = feeder ? downstreamOf(flow, feeder) : null;
  if (feeder && fed && !taken.has(key(feeder))) {
    const cells = [...upstream(world, flow, feeder), fed];
    if (cells.length >= SHORTEST_LAKE_FEEDER) {
      made.push(cells);
    }
  }
  return made;
}

const flows = new WeakMap<readonly River[], Map<string, number[]>>();

function endFlow(flow: readonly number[]): number {
  return flow[flow.length - 1] ?? 0;
}

function flowAlong(
  world: WorldMap,
  river: River,
  known: Map<string, number[]>,
  visiting: Set<string>,
): number[] {
  const done = known.get(river.id);
  if (done) {
    return done;
  }
  if (visiting.has(river.id)) {
    return river.cells.map((_, index) => index + 1);
  }
  visiting.add(river.id);
  const others = world.rivers.filter((other) => other.id !== river.id);
  const first = river.cells[0];
  const lake =
    first && worldTerrainAt(world, first) === 'lake'
      ? new Set(
          (lakes(world).find((cells) => cells.some((cell) => key(cell) === key(first))) ?? []).map(
            key,
          ),
        )
      : null;
  let carried = 0;
  if (lake) {
    for (const other of others) {
      const last = other.cells[other.cells.length - 1];
      if (last && lake.has(key(last))) {
        carried += endFlow(flowAlong(world, other, known, visiting));
      }
    }
  }
  const joining = new Map<string, number>();
  for (const other of others) {
    const last = other.cells[other.cells.length - 1];
    if (last && !waterCell(world, last) && river.cells.some((cell) => key(cell) === key(last))) {
      joining.set(
        key(last),
        (joining.get(key(last)) ?? 0) + endFlow(flowAlong(world, other, known, visiting)),
      );
    }
  }
  const flow = river.cells.map((cell) => {
    carried += 1 + (joining.get(key(cell)) ?? 0);
    return carried;
  });
  visiting.delete(river.id);
  known.set(river.id, flow);
  return flow;
}

export function riverFlow(world: WorldMap, river: River): number[] {
  let known = flows.get(world.rivers);
  if (!known) {
    known = new Map();
    flows.set(world.rivers, known);
  }
  return flowAlong(world, river, known, new Set());
}

export function generatedRivers(world: WorldMap, count: number): River[] {
  if (count <= 0) {
    return [];
  }
  const flow = drainage(world);
  const sources = heads(world, flow, count).sort(
    (a, b) => lengthToWater(world, flow, b) - lengthToWater(world, flow, a),
  );
  const rivers: River[] = [];
  const taken = new Set<string>();
  for (const head of sources) {
    const lake = lakeBefore(world, flow, head);
    const cells = [...(lake ? [lake] : []), ...flowFrom(world, head, taken, true)];
    if (cells.length < SHORTEST_RIVER) {
      continue;
    }
    for (const cell of cells) {
      if (!waterCell(world, cell)) {
        taken.add(key(cell));
      }
    }
    rivers.push({ id: nextRiverId(rivers), cells });
  }
  for (const lake of lakes(world)) {
    for (const cells of lakeRivers(world, flow, lake, taken)) {
      for (const cell of cells) {
        if (!waterCell(world, cell)) {
          taken.add(key(cell));
        }
      }
      rivers.push({ id: nextRiverId(rivers), cells });
    }
  }
  return rivers;
}
