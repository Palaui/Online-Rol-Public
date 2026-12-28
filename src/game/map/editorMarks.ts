import Phaser from 'phaser';
import { decorSize } from '../../content/decorCatalogue.ts';
import { type BattleMap, keyTile, terrainAt } from '../../core/map/battleMap.ts';
import type { BrushState } from '../../core/map/brush.ts';
import { decorOf } from '../../core/map/decor.ts';
import { reachable } from '../../core/map/pathing.ts';
import { fillTiles, REACH_ALPHA, REACH_COLOR } from './fightMarks.ts';
import type { TileLayout } from './terrainPainter.ts';

const ORIGIN_COLOR = 0xf6d77a;
const SELECTED_DECOR = 0x5eead4;

export function paintMeasure(
  graphics: Phaser.GameObjects.Graphics,
  marks: Phaser.GameObjects.Graphics,
  map: BattleMap,
  brush: BrushState,
  layout: TileLayout,
) {
  const origin = brush.origin;
  if (brush.tool !== 'measure' || !origin || terrainAt(map, origin) === null) {
    return;
  }
  const { size, left, top } = layout;
  const reach = reachable(map, origin, brush.movement);
  fillTiles(marks, layout, [...reach.keys()].map(keyTile), REACH_COLOR, REACH_ALPHA);
  graphics.lineStyle(3, ORIGIN_COLOR, 1);
  graphics.strokeRect(
    left + origin.x * size + 1.5,
    top + origin.y * size + 1.5,
    size - 3,
    size - 3,
  );
}

export function paintObstacles(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  layout: TileLayout,
) {
  const { size, left, top } = layout;
  graphics.lineStyle(Math.max(1.5, size * 0.04), SELECTED_DECOR, 0.8);
  for (const prop of map.props ?? []) {
    if (prop.kind !== 'obstacle') {
      continue;
    }
    const x = left + prop.tile.x * size;
    const y = top + prop.tile.y * size;
    graphics.strokeRect(x + size * 0.1, y + size * 0.1, size * 0.8, size * 0.8);
    graphics.lineBetween(x + size * 0.1, y + size * 0.9, x + size * 0.9, y + size * 0.1);
  }
}

export function paintSelectedDecor(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  selected: string | null,
  layout: TileLayout,
) {
  const decor = decorOf(map).find((each) => each.id === selected);
  if (!decor) {
    return;
  }
  const { size, left, top } = layout;
  const { w, h } = decorSize(decor);
  const turn = (decor.angle * Math.PI) / 180;
  const corners = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(
    ([dx = 0, dy = 0]) =>
      new Phaser.Math.Vector2(
        left + (decor.centreX + dx * Math.cos(turn) - dy * Math.sin(turn)) * size,
        top + (decor.centreY + dx * Math.sin(turn) + dy * Math.cos(turn)) * size,
      ),
  );
  graphics.lineStyle(Math.max(2, size * 0.05), SELECTED_DECOR, 1);
  graphics.strokePoints(corners, true, true);
}
