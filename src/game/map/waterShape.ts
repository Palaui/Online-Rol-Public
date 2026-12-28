import { type BattleMap, terrainAt } from '../../core/map/battleMap.ts';

export interface WaterTile {
  readonly x: number;
  readonly y: number;
  readonly up: boolean;
  readonly right: boolean;
  readonly down: boolean;
  readonly left: boolean;
  readonly open: boolean;
}

interface WaterBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const isWater = (map: BattleMap, x: number, y: number) => terrainAt(map, { x, y }) === 'water';

export function waterTiles(map: BattleMap): readonly WaterTile[] {
  const tiles: WaterTile[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (!isWater(map, x, y)) {
        continue;
      }
      let open = true;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          open = open && isWater(map, x + dx, y + dy);
        }
      }
      tiles.push({
        x,
        y,
        up: isWater(map, x, y - 1),
        right: isWater(map, x + 1, y),
        down: isWater(map, x, y + 1),
        left: isWater(map, x - 1, y),
        open,
      });
    }
  }
  return tiles;
}

export function waterBox(tiles: readonly WaterTile[]): WaterBox | null {
  if (tiles.length === 0) {
    return null;
  }
  const xs = tiles.map((tile) => tile.x);
  const ys = tiles.map((tile) => tile.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}
