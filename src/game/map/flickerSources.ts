import type { BattleMap } from '../../core/map/battleMap.ts';
import { decorOf } from '../../core/map/decor.ts';
import { propsByTile } from '../../core/map/props.ts';
import { hash } from '../../core/noise.ts';
import { FIRE, lightSpots } from './lightPainter.ts';
import { deepTiles } from './mapShape.ts';

export interface FlickerSource {
  readonly x: number;
  readonly y: number;
  readonly reach: number;
  readonly glow: number;
  readonly seed: number;
  readonly cold: boolean;
}

const MOST_SOURCES = 80;
const SALT = 71;
const GLOW_SHARE = 0.75;
const WALL_SPILL = 0.4;
const FLAME_REACHES: readonly (readonly [RegExp, number])[] = [
  [/fireplace/, 3],
  [/firepit|fire-pit/, 2.8],
  [/chandelier/, 2.5],
  [/brazier/, 2.2],
  [/light-light-blob-2/, 2.2],
  [/light-light-blob-1/, 1.6],
  [/lantern/, 1.6],
  [/candle/, 1.2],
];

function flameReach(piece: string): number | null {
  if (
    piece.includes('unlit') ||
    !(piece.includes('-lit') || piece.startsWith('light-light-blob'))
  ) {
    return piece.startsWith('light-light-fireplace') ? 3 : null;
  }
  return FLAME_REACHES.find(([pattern]) => pattern.test(piece))?.[1] ?? null;
}

function outsideReach(map: BattleMap): (x: number, y: number, reach: number) => number {
  const deep = deepTiles(map, propsByTile(map));
  return (x, y, reach) => {
    let nearest = reach;
    const span = Math.ceil(reach) + 1;
    for (let ty = Math.floor(y) - span; ty <= Math.floor(y) + span; ty += 1) {
      for (let tx = Math.floor(x) - span; tx <= Math.floor(x) + span; tx += 1) {
        if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height && deep[ty * map.width + tx]) {
          const dx = Math.max(tx - x, 0, x - tx - 1);
          const dy = Math.max(ty - y, 0, y - ty - 1);
          nearest = Math.min(nearest, Math.hypot(dx, dy) + WALL_SPILL);
        }
      }
    }
    return nearest;
  };
}

export function flickerSources(map: BattleMap): readonly FlickerSource[] {
  const room = outsideReach(map);
  const decor = decorOf(map).flatMap((each) => {
    const reach = flameReach(each.piece);
    return reach === null
      ? []
      : [
          {
            x: each.centreX,
            y: each.centreY,
            reach: reach * Math.max(0.6, each.scale),
            glow: room(each.centreX, each.centreY, reach * Math.max(0.6, each.scale) * GLOW_SHARE),
            seed: hash(Math.round(each.centreX * 10), Math.round(each.centreY * 10), SALT),
            cold: each.piece.endsWith('cold'),
          },
        ];
  });
  const fires = lightSpots(map)
    .filter((spot) => spot.color === FIRE)
    .map((spot) => ({
      x: spot.x,
      y: spot.y,
      reach: spot.across / 2,
      glow: room(spot.x, spot.y, (spot.across / 2) * GLOW_SHARE),
      seed: hash(Math.round(spot.x * 10), Math.round(spot.y * 10), SALT),
      cold: false,
    }));
  return [...fires, ...decor].slice(0, MOST_SOURCES);
}

export function flickerAt(milliseconds: number, seed: number, cold: boolean): number {
  if (cold) {
    return 0.85 + 0.15 * Math.sin((milliseconds / 2600 + seed) * Math.PI * 2);
  }
  const slow = Math.sin((milliseconds / 900 + seed) * Math.PI * 2);
  const quick = Math.sin((milliseconds / 170 + seed * 7) * Math.PI * 2);
  const jitter = Math.sin((milliseconds / 61 + seed * 13) * Math.PI * 2);
  return 0.8 + 0.1 * slow + 0.06 * quick + 0.03 * jitter;
}
