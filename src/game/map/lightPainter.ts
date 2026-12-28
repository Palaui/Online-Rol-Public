import type Phaser from 'phaser';
import {
  type BattleMap,
  facingStep,
  type MapStyle,
  type Tile,
  terrainAt,
} from '../../core/map/battleMap.ts';
import { type PropKind, propsByTile } from '../../core/map/props.ts';
import { NOON, type WindowDaylight, windowDaylight } from '../../core/world/sun.ts';
import { decorAt, hasTorch } from './decorPainter.ts';
import { FACING_ANGLES, mountedFacing } from './mounting.ts';
import type { TileLayout } from './terrainPainter.ts';

const GLOW_KEY = 'light_glow';
const GLOW_PIXELS = 128;
const LIGHT_MAP_KEY = 'light_map';
const AMBIENT_BLUE = 14;
const ADD_BLEND = 1;
export const MULTIPLY_BLEND = 2;
export const FIRE = 0xd0702a;
const DAYLIGHT = 0xa4b8dc;
const FUNGUS = 0x2f8c74;
const FUNGUS_REACH = 1.6;
const BEAM_WIDTH = 1.7;
const BEAM_LENGTH = 5.5;
const BEAM_REACH = 2.3;
const DIMMEST_WINDOW = 0.08;
const DEGREES = Math.PI / 180;
export const MIDDAY = windowDaylight(NOON);

export function daylightColour(base: number, daylight: WindowDaylight): number {
  const [red, green, blue] = daylight.tint;
  const channel = (shift: number, share: number) =>
    Math.round(((base >> shift) & 0xff) * share * daylight.strength) << shift;
  return channel(16, red) | channel(8, green) | channel(0, blue);
}

export const LIGHT_SHRINK = 4;

const DARK_STYLES: Partial<Readonly<Record<MapStyle, number>>> = {
  castle: 0.62,
  dungeon: 0.62,
  cave: 0.55,
  mine: 0.62,
};

const LIGHT_REACH: Partial<Readonly<Record<PropKind, number>>> = {
  campfire: 4.5,
  brazier: 4,
  candles: 2.6,
};
const TORCH_REACH = 3.6;

interface LightSpot {
  readonly x: number;
  readonly y: number;
  readonly across: number;
  readonly along: number;
  readonly angle: number;
  readonly color: number;
}

export function darknessOf(style: MapStyle): number {
  return DARK_STYLES[style] ?? 0;
}

function roundLight(x: number, y: number, reach: number): LightSpot {
  return { x, y, across: reach * 2, along: reach * 2, angle: 0, color: FIRE };
}

function windowLight(map: BattleMap, tile: Tile, daylight: WindowDaylight): LightSpot | null {
  const facing = mountedFacing(map, tile);
  if (!facing || daylight.strength < DIMMEST_WINDOW) {
    return null;
  }
  const step = facingStep(facing);
  const turn = daylight.lean * DEGREES;
  const along = BEAM_LENGTH * daylight.length;
  const reach = BEAM_REACH + (along - BEAM_LENGTH) / 2;
  return {
    x: tile.x + 0.5 + (step.x * Math.cos(turn) - step.y * Math.sin(turn)) * reach,
    y: tile.y + 0.5 + (step.x * Math.sin(turn) + step.y * Math.cos(turn)) * reach,
    across: BEAM_WIDTH,
    along,
    angle: FACING_ANGLES[facing] + daylight.lean,
    color: daylightColour(DAYLIGHT, daylight),
  };
}

export function lightSpots(
  map: BattleMap,
  daylight: WindowDaylight = MIDDAY,
): readonly LightSpot[] {
  const props = propsByTile(map);
  const spots: LightSpot[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile: Tile = { x, y };
      const kind = props.get(y * map.width + x);
      const reach = kind && LIGHT_REACH[kind];
      if (reach) {
        spots.push(roundLight(x + 0.5, y + 0.5, reach));
        continue;
      }
      if (!kind && terrainAt(map, tile) === 'floor' && decorAt(map.style, tile) === 'glow') {
        spots.push({ ...roundLight(x + 0.5, y + 0.5, FUNGUS_REACH), color: FUNGUS });
        continue;
      }
      if (kind === 'window') {
        const beam = windowLight(map, tile, daylight);
        if (beam) {
          spots.push(beam);
        }
        continue;
      }
      const below = terrainAt(map, { x, y: y + 1 });
      if (
        !kind &&
        terrainAt(map, tile) === 'wall' &&
        below !== null &&
        below !== 'wall' &&
        hasTorch(map.style, tile)
      ) {
        spots.push(roundLight(x + 0.5, y + 0.95, TORCH_REACH));
      }
    }
  }
  return spots;
}

export function glowTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(GLOW_KEY)) {
    return GLOW_KEY;
  }
  const texture = scene.textures.createCanvas(GLOW_KEY, GLOW_PIXELS, GLOW_PIXELS);
  const context = texture?.getContext();
  if (!texture || !context) {
    return GLOW_KEY;
  }
  const half = GLOW_PIXELS / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_PIXELS, GLOW_PIXELS);
  texture.refresh();
  return GLOW_KEY;
}

export function bakeLightMap(
  scene: Phaser.Scene,
  map: BattleMap,
  layout: TileLayout,
  width: number,
  height: number,
  daylight: WindowDaylight = MIDDAY,
): string | null {
  const darkness = darknessOf(map.style);
  if (darkness === 0) {
    return null;
  }
  const texture =
    (scene.textures.exists(LIGHT_MAP_KEY)
      ? (scene.textures.get(LIGHT_MAP_KEY) as Phaser.Textures.DynamicTexture)
      : scene.textures.addDynamicTexture(LIGHT_MAP_KEY, width, height)) ?? null;
  if (!texture) {
    return null;
  }
  const key = glowTexture(scene);
  const shade = Math.round(255 * (1 - darkness));
  texture.setSize(width, height);
  texture.clear();
  texture.fill((shade << 16) | (shade << 8) | Math.min(255, shade + AMBIENT_BLUE), 1);
  for (const spot of lightSpots(map, daylight)) {
    texture.stamp(
      key,
      undefined,
      layout.left + spot.x * layout.size,
      layout.top + spot.y * layout.size,
      {
        scaleX: (spot.across * layout.size) / GLOW_PIXELS,
        scaleY: (spot.along * layout.size) / GLOW_PIXELS,
        angle: spot.angle,
        tint: spot.color,
        blendMode: ADD_BLEND,
      },
    );
  }
  texture.render();
  return LIGHT_MAP_KEY;
}
