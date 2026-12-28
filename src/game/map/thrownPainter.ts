import type Phaser from 'phaser';
import type { Tile } from '../../core/map/battleMap.ts';
import type { TileLayout } from './terrainPainter.ts';

const SHAFT = 0x8b5a2b;
const STEEL = 0xd5dae2;
const INK = 0x1a1612;

export function paintThrown(
  graphics: Phaser.GameObjects.Graphics,
  tiles: readonly Tile[],
  layout: TileLayout,
) {
  const { size, left, top } = layout;
  for (const tile of tiles) {
    const x = left + tile.x * size;
    const y = top + tile.y * size;
    const fromX = x + size * 0.2;
    const fromY = y + size * 0.8;
    const toX = x + size * 0.72;
    const toY = y + size * 0.28;
    graphics.lineStyle(Math.max(3, size * 0.11), INK, 1);
    graphics.lineBetween(fromX, fromY, toX, toY);
    graphics.lineStyle(Math.max(2, size * 0.07), SHAFT, 1);
    graphics.lineBetween(fromX, fromY, toX, toY);
    graphics.fillStyle(STEEL, 1);
    graphics.lineStyle(Math.max(1, size * 0.03), INK, 1);
    graphics.fillTriangle(
      toX - size * 0.1,
      toY - size * 0.02,
      toX + size * 0.02,
      toY + size * 0.1,
      x + size * 0.86,
      y + size * 0.14,
    );
    graphics.strokeTriangle(
      toX - size * 0.1,
      toY - size * 0.02,
      toX + size * 0.02,
      toY + size * 0.1,
      x + size * 0.86,
      y + size * 0.14,
    );
  }
}
