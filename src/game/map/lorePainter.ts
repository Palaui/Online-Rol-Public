import type Phaser from 'phaser';
import type { LoreStyle } from '../../core/map/battleMap.ts';

const INK = 0x1a1612;
const BRONZE = 0xb98a3e;
const BRONZE_DARK = 0x7a5a26;
const STONE = 0x9a958a;
const STONE_DARK = 0x6e6a62;
const MOSS = 0x6f8f4f;
const WOOD = 0x9a6a3e;
const WOOD_DARK = 0x5e3f22;
const CARVE = 0xd9cfb8;

function lines(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  top: number,
  width: number,
  count: number,
  gap: number,
  colour: number,
  size: number,
): void {
  graphics.lineStyle(Math.max(1, size * 0.025), colour, 0.9);
  for (let row = 0; row < count; row += 1) {
    const shorter = row % 2 === 1 ? 0.25 : 0;
    graphics.lineBetween(
      x - width / 2,
      top + row * gap,
      x + width / 2 - width * shorter,
      top + row * gap,
    );
  }
}

export function paintLore(
  graphics: Phaser.GameObjects.Graphics,
  style: LoreStyle,
  x: number,
  y: number,
  size: number,
): void {
  if (style === 'decor') {
    return;
  }
  const line = Math.max(1, size * 0.04);
  graphics.fillStyle(0x000000, 0.22);
  graphics.fillEllipse(x + size * 0.03, y + size * 0.32, size * 0.62, size * 0.16);
  switch (style) {
    case 'plaque': {
      graphics.fillStyle(WOOD_DARK, 1);
      graphics.fillRect(x - size * 0.04, y, size * 0.08, size * 0.32);
      graphics.fillStyle(BRONZE_DARK, 1);
      graphics.fillRoundedRect(
        x - size * 0.3,
        y - size * 0.3,
        size * 0.6,
        size * 0.38,
        size * 0.05,
      );
      graphics.fillStyle(BRONZE, 1);
      graphics.fillRoundedRect(
        x - size * 0.26,
        y - size * 0.26,
        size * 0.52,
        size * 0.3,
        size * 0.04,
      );
      lines(graphics, x, y - size * 0.18, size * 0.36, 3, size * 0.07, BRONZE_DARK, size);
      return;
    }
    case 'stone': {
      graphics.fillStyle(STONE_DARK, 1);
      graphics.lineStyle(line, INK, 1);
      graphics.fillTriangle(
        x - size * 0.22,
        y + size * 0.3,
        x + size * 0.22,
        y + size * 0.3,
        x + size * 0.08,
        y - size * 0.36,
      );
      graphics.fillTriangle(
        x - size * 0.22,
        y + size * 0.3,
        x - size * 0.06,
        y - size * 0.34,
        x + size * 0.08,
        y - size * 0.36,
      );
      graphics.fillStyle(STONE, 1);
      graphics.fillTriangle(
        x - size * 0.14,
        y + size * 0.26,
        x + size * 0.16,
        y + size * 0.26,
        x + size * 0.04,
        y - size * 0.28,
      );
      graphics.fillStyle(MOSS, 0.8);
      graphics.fillEllipse(x - size * 0.12, y + size * 0.24, size * 0.16, size * 0.06);
      graphics.lineStyle(Math.max(1, size * 0.03), CARVE, 0.9);
      graphics.lineBetween(x - size * 0.02, y - size * 0.12, x + size * 0.08, y - size * 0.02);
      graphics.lineBetween(x + size * 0.08, y - size * 0.12, x - size * 0.02, y - size * 0.02);
      graphics.strokeCircle(x + size * 0.03, y + size * 0.1, size * 0.05);
      return;
    }
    case 'sign': {
      graphics.fillStyle(WOOD_DARK, 1);
      graphics.fillRect(x - size * 0.035, y - size * 0.1, size * 0.07, size * 0.42);
      graphics.fillStyle(WOOD_DARK, 1);
      graphics.fillRect(x - size * 0.3, y - size * 0.32, size * 0.6, size * 0.26);
      graphics.fillStyle(WOOD, 1);
      graphics.fillRect(x - size * 0.27, y - size * 0.29, size * 0.54, size * 0.2);
      lines(graphics, x, y - size * 0.23, size * 0.38, 2, size * 0.08, WOOD_DARK, size);
      return;
    }
    case 'grave': {
      graphics.fillStyle(STONE_DARK, 1);
      graphics.fillRoundedRect(x - size * 0.22, y - size * 0.32, size * 0.44, size * 0.6, {
        tl: size * 0.2,
        tr: size * 0.2,
        bl: 0,
        br: 0,
      });
      graphics.fillStyle(STONE, 1);
      graphics.fillRoundedRect(x - size * 0.18, y - size * 0.28, size * 0.36, size * 0.52, {
        tl: size * 0.17,
        tr: size * 0.17,
        bl: 0,
        br: 0,
      });
      graphics.lineStyle(Math.max(1, size * 0.03), STONE_DARK, 1);
      graphics.lineBetween(x, y - size * 0.2, x, y - size * 0.02);
      graphics.lineBetween(x - size * 0.07, y - size * 0.13, x + size * 0.07, y - size * 0.13);
      lines(graphics, x, y + size * 0.06, size * 0.22, 2, size * 0.07, STONE_DARK, size);
      graphics.fillStyle(MOSS, 0.7);
      graphics.fillEllipse(x + size * 0.12, y + size * 0.25, size * 0.14, size * 0.05);
      return;
    }
    case 'statue': {
      graphics.fillStyle(STONE_DARK, 1);
      graphics.fillRect(x - size * 0.24, y + size * 0.12, size * 0.48, size * 0.18);
      graphics.fillStyle(STONE, 1);
      graphics.fillRect(x - size * 0.2, y + size * 0.14, size * 0.4, size * 0.12);
      graphics.fillStyle(STONE, 1);
      graphics.lineStyle(line, INK, 1);
      graphics.fillEllipse(x, y - size * 0.02, size * 0.22, size * 0.3);
      graphics.strokeEllipse(x, y - size * 0.02, size * 0.22, size * 0.3);
      graphics.fillCircle(x, y - size * 0.24, size * 0.09);
      graphics.strokeCircle(x, y - size * 0.24, size * 0.09);
      lines(graphics, x, y + size * 0.18, size * 0.24, 1, 0, STONE_DARK, size);
      return;
    }
    case 'carving': {
      graphics.fillStyle(STONE_DARK, 0.9);
      graphics.fillRoundedRect(
        x - size * 0.3,
        y - size * 0.22,
        size * 0.6,
        size * 0.44,
        size * 0.06,
      );
      graphics.lineStyle(Math.max(1, size * 0.035), CARVE, 0.95);
      graphics.strokeCircle(x, y, size * 0.13);
      graphics.lineBetween(x - size * 0.22, y, x - size * 0.13, y);
      graphics.lineBetween(x + size * 0.13, y, x + size * 0.22, y);
      graphics.lineBetween(x, y - size * 0.17, x, y - size * 0.13);
      graphics.lineBetween(x, y + size * 0.13, x, y + size * 0.17);
      graphics.fillStyle(CARVE, 0.95);
      graphics.fillCircle(x, y, size * 0.04);
      return;
    }
  }
}
