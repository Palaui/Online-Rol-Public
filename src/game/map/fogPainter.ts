import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { isExplored } from '../../core/map/fog.ts';
import type { TileLayout } from './terrainPainter.ts';

const FOG_COLOR = 0x151824;
const REMEMBERED_ALPHA = 0.55;

export interface ScreenArea {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export function paintFog(
  fog: Phaser.GameObjects.Graphics,
  map: BattleMap,
  layout: TileLayout,
  seen: ReadonlySet<number> | null,
  area: ScreenArea,
): void {
  fog.clear();
  if (!seen) {
    return;
  }
  const { size, left, top } = layout;
  const fromX = Math.max(0, Math.floor((area.left - left) / size) - 1);
  const toX = Math.min(map.width, Math.ceil((area.left + area.width - left) / size) + 1);
  const fromY = Math.max(0, Math.floor((area.top - top) / size) - 1);
  const toY = Math.min(map.height, Math.ceil((area.top + area.height - top) / size) + 1);
  const shadeOf = (x: number, y: number) => {
    if (seen.has(y * map.width + x)) {
      return 0;
    }
    return isExplored(map, { x, y }) ? 1 : 2;
  };
  for (let y = fromY; y < toY; y += 1) {
    let start = fromX;
    while (start < toX) {
      const shade = shadeOf(start, y);
      let end = start + 1;
      while (end < toX && shadeOf(end, y) === shade) {
        end += 1;
      }
      if (shade > 0) {
        fog.fillStyle(FOG_COLOR, shade === 2 ? 1 : REMEMBERED_ALPHA);
        fog.fillRect(left + start * size, top + y * size, (end - start) * size, size);
      }
      start = end;
    }
  }
}
