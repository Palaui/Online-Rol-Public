import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { type DecorLayer, decorOf } from '../../core/map/decor.ts';
import { propsOf } from '../../core/map/props.ts';
import type { WindowDaylight } from '../../core/world/sun.ts';
import { ART_FOLDER, ART_PIXELS_PER_SQUARE } from './artKit.ts';
import { huedTexture } from './huedTexture.ts';
import { daylightColour, MIDDAY } from './lightPainter.ts';
import type { TileLayout } from './terrainPainter.ts';

const SHADOW = 0x000000;
const SHADOW_ALPHA = 0.35;
const SHADOW_SHIFT = 0.06;
const WINDOW_PIECES = ['light-light-godrays', 'light-light-gap'];
const WINDOW_LEAN_SHARE = 0.4;
const DIMMEST_RAY = 0.08;

function isWindowLight(piece: string): boolean {
  return WINDOW_PIECES.some((prefix) => piece.startsWith(prefix));
}

export function hasWindows(map: BattleMap): boolean {
  return (
    propsOf(map).some((prop) => prop.kind === 'window') ||
    decorOf(map).some((each) => isWindowLight(each.piece))
  );
}

export function decorKey(piece: string): string {
  return `decor_${piece}`;
}

export function decorUrl(piece: string): string {
  return `${ART_FOLDER}/decor/${piece}.webp`;
}

export function missingDecor(scene: Phaser.Scene, map: BattleMap): string[] {
  return [
    ...new Set(
      decorOf(map)
        .map((each) => each.piece)
        .filter((piece) => !scene.textures.exists(decorKey(piece))),
    ),
  ];
}

export function paintDecorLayer(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.RenderTexture,
  map: BattleMap,
  layout: TileLayout,
  layer: DecorLayer,
  daylight: WindowDaylight = MIDDAY,
): void {
  for (const each of decorOf(map)) {
    const key = each.layer === layer ? huedTexture(scene, decorKey(each.piece), each.hue) : null;
    if (!key) {
      continue;
    }
    const window = isWindowLight(each.piece);
    if (window && daylight.strength < DIMMEST_RAY) {
      continue;
    }
    const scale = (layout.size / ART_PIXELS_PER_SQUARE) * each.scale;
    const x = layout.left + each.centreX * layout.size;
    const y = layout.top + each.centreY * layout.size;
    const config = {
      scaleX: each.flip ? -scale : scale,
      scaleY: scale,
      angle: each.angle + (window ? daylight.lean * WINDOW_LEAN_SHARE : 0),
      ...(window ? { tint: daylightColour(0xffffff, daylight), alpha: daylight.strength } : {}),
    };
    if (layer !== 'floor' && !window) {
      target.stamp(
        key,
        undefined,
        x + layout.size * SHADOW_SHIFT * 0.5,
        y + layout.size * SHADOW_SHIFT,
        {
          ...config,
          tint: SHADOW,
          alpha: SHADOW_ALPHA,
        },
      );
    }
    target.stamp(key, undefined, x, y, config);
  }
}
