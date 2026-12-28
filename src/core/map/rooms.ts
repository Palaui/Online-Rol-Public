import { type BattleMap, type Tile, terrainAt } from './battleMap.ts';

const NO_ROOM = -1;
const rooms = new WeakMap<BattleMap, Int32Array>();

function inRoom(map: BattleMap, tile: Tile): boolean {
  const terrain = terrainAt(map, tile);
  return terrain !== null && terrain !== 'wall' && terrain !== 'door';
}

function roomsOf(map: BattleMap): Int32Array {
  const kept = rooms.get(map);
  if (kept) {
    return kept;
  }
  const marks = new Int32Array(map.width * map.height).fill(NO_ROOM);
  let next = 0;
  for (let start = 0; start < marks.length; start += 1) {
    const x = start % map.width;
    const y = (start - x) / map.width;
    if (marks[start] !== NO_ROOM || !inRoom(map, { x, y })) {
      continue;
    }
    const queue = [start];
    marks[start] = next;
    while (queue.length > 0) {
      const here = queue.pop() ?? 0;
      const hx = here % map.width;
      const hy = (here - hx) / map.width;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const tile = { x: hx + dx, y: hy + dy };
        const index = tile.y * map.width + tile.x;
        if (inRoom(map, tile) && marks[index] === NO_ROOM) {
          marks[index] = next;
          queue.push(index);
        }
      }
    }
    next += 1;
  }
  rooms.set(map, marks);
  return marks;
}

export function roomOf(map: BattleMap, tile: Tile): number {
  if (tile.x < 0 || tile.y < 0 || tile.x >= map.width || tile.y >= map.height) {
    return NO_ROOM;
  }
  return roomsOf(map)[tile.y * map.width + tile.x] ?? NO_ROOM;
}

export function sameRoom(map: BattleMap, one: Tile, other: Tile): boolean {
  const room = roomOf(map, one);
  return room !== NO_ROOM && room === roomOf(map, other);
}
