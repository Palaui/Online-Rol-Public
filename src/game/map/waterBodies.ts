import type { BattleMap } from '../../core/map/battleMap.ts';
import { hash } from '../../core/noise.ts';
import { type WaterTile, waterTiles } from './waterShape.ts';

type WaterKind = 'river' | 'pond';

export interface WaterBody {
  readonly tiles: readonly WaterTile[];
  readonly kind: WaterKind;
  readonly centreX: number;
  readonly centreY: number;
  readonly flowX: number;
  readonly flowY: number;
  readonly length: number;
  readonly width: number;
}

const RIVER_STRETCH = 1.8;

function spread(tiles: readonly WaterTile[]) {
  const centreX = tiles.reduce((sum, tile) => sum + tile.x + 0.5, 0) / tiles.length;
  const centreY = tiles.reduce((sum, tile) => sum + tile.y + 0.5, 0) / tiles.length;
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (const tile of tiles) {
    const dx = tile.x + 0.5 - centreX;
    const dy = tile.y + 0.5 - centreY;
    xx += dx * dx;
    yy += dy * dy;
    xy += dx * dy;
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  return { centreX, centreY, angle };
}

function extent(
  tiles: readonly WaterTile[],
  centreX: number,
  centreY: number,
  ax: number,
  ay: number,
) {
  const along = tiles.map((tile) => (tile.x + 0.5 - centreX) * ax + (tile.y + 0.5 - centreY) * ay);
  return Math.max(...along) - Math.min(...along) + 1;
}

export function waterBodies(map: BattleMap): readonly WaterBody[] {
  const all = waterTiles(map);
  const byKey = new Map(all.map((tile) => [tile.y * map.width + tile.x, tile]));
  const seen = new Set<number>();
  const bodies: WaterBody[] = [];
  const wind = hash(map.width, map.height, 360) * Math.PI * 2;
  for (const start of all) {
    const startKey = start.y * map.width + start.x;
    if (seen.has(startKey)) {
      continue;
    }
    const tiles: WaterTile[] = [];
    const queue = [start];
    seen.add(startKey);
    while (queue.length > 0) {
      const tile = queue.pop();
      if (!tile) {
        break;
      }
      tiles.push(tile);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const key = (tile.y + dy) * map.width + tile.x + dx;
        const next = byKey.get(key);
        if (next && !seen.has(key) && Math.abs(next.x - tile.x) + Math.abs(next.y - tile.y) === 1) {
          seen.add(key);
          queue.push(next);
        }
      }
    }
    const { centreX, centreY, angle } = spread(tiles);
    const long = extent(tiles, centreX, centreY, Math.cos(angle), Math.sin(angle));
    const short = extent(tiles, centreX, centreY, -Math.sin(angle), Math.cos(angle));
    const kind: WaterKind = long >= short * RIVER_STRETCH && long >= 4 ? 'river' : 'pond';
    const downstream = hash(Math.round(centreX), Math.round(centreY), 361) < 0.5 ? 1 : -1;
    const flow = kind === 'river' ? angle : wind;
    const sign = kind === 'river' ? downstream : 1;
    bodies.push({
      tiles,
      kind,
      centreX,
      centreY,
      flowX: Math.cos(flow) * sign,
      flowY: Math.sin(flow) * sign,
      length: kind === 'river' ? long : Math.max(long, short),
      width: kind === 'river' ? short : Math.max(long, short),
    });
  }
  return bodies;
}
