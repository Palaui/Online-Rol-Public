import type Phaser from 'phaser';
import type { Tile } from '../../core/map/battleMap.ts';
import { deviceShows, type MapDevice } from '../../core/map/devices.ts';
import type { TileLayout } from './terrainPainter.ts';

const INK = 0x1a1612;
const IRON = 0x4a4744;
const WAX = 0xf3ead2;
const BRONZE = 0xb8873a;
const FLAME = 0xffb43a;
const FLAME_CORE = 0xfff1a8;
const GLOW = 0xffc861;
const ASH = 0x6b6f7d;
const SHIELD = 0x7fb8ff;
const CRYSTAL = 0x5fb6ff;
const CRYSTAL_CORE = 0xd8f0ff;

function flame(graphics: Phaser.GameObjects.Graphics, x: number, y: number, size: number): void {
  graphics.fillStyle(GLOW, 0.25);
  graphics.fillCircle(x, y, size * 1.8);
  graphics.fillStyle(FLAME, 1);
  graphics.fillTriangle(
    x - size * 0.5,
    y + size * 0.4,
    x + size * 0.5,
    y + size * 0.4,
    x,
    y - size,
  );
  graphics.fillStyle(FLAME_CORE, 1);
  graphics.fillCircle(x, y + size * 0.15, size * 0.28);
}

function brazier(
  graphics: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
  lit: boolean,
) {
  graphics.fillStyle(INK, 1);
  graphics.fillRect(cx - size * 0.05, cy, size * 0.1, size * 0.32);
  graphics.fillRect(cx - size * 0.18, cy + size * 0.3, size * 0.36, size * 0.06);
  graphics.fillStyle(IRON, 1);
  graphics.fillEllipse(cx, cy, size * 0.5, size * 0.22);
  graphics.lineStyle(Math.max(1, size * 0.03), INK, 1);
  graphics.strokeEllipse(cx, cy, size * 0.5, size * 0.22);
  if (lit) {
    flame(graphics, cx, cy - size * 0.12, size * 0.18);
  } else {
    graphics.fillStyle(ASH, 1);
    graphics.fillEllipse(cx, cy - size * 0.02, size * 0.34, size * 0.1);
  }
}

function candles(
  graphics: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
  lit: boolean,
) {
  for (const [dx, tall] of [
    [-0.16, 0.26],
    [0, 0.34],
    [0.16, 0.22],
  ] as const) {
    const x = cx + dx * size;
    const top = cy + size * 0.25 - tall * size;
    graphics.fillStyle(WAX, 1);
    graphics.fillRect(x - size * 0.045, top, size * 0.09, tall * size);
    graphics.lineStyle(Math.max(1, size * 0.02), INK, 1);
    graphics.strokeRect(x - size * 0.045, top, size * 0.09, tall * size);
    if (lit) {
      flame(graphics, x, top - size * 0.06, size * 0.07);
    }
  }
}

function bell(
  graphics: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
  broken: boolean,
) {
  graphics.fillStyle(broken ? ASH : BRONZE, 1);
  graphics.fillTriangle(
    cx - size * 0.28,
    cy + size * 0.22,
    cx + size * 0.28,
    cy + size * 0.22,
    cx,
    cy - size * 0.28,
  );
  graphics.fillCircle(cx, cy - size * 0.12, size * 0.16);
  graphics.lineStyle(Math.max(1, size * 0.03), INK, 1);
  graphics.strokeCircle(cx, cy - size * 0.12, size * 0.16);
  graphics.fillStyle(INK, 1);
  graphics.fillCircle(cx, cy + size * 0.26, size * 0.05);
  if (broken) {
    graphics.lineStyle(Math.max(1, size * 0.04), INK, 1);
    graphics.lineBetween(cx - size * 0.05, cy - size * 0.25, cx + size * 0.08, cy + size * 0.18);
  }
}

function crystal(
  graphics: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
  broken: boolean,
) {
  if (!broken) {
    graphics.fillStyle(CRYSTAL, 0.22);
    graphics.fillCircle(cx, cy - size * 0.05, size * 0.38);
  }
  const shards = broken
    ? ([
        [-0.16, 0.1],
        [0.04, 0.12],
        [0.18, 0.08],
      ] as const)
    : ([
        [-0.14, 0.3],
        [0, 0.44],
        [0.14, 0.28],
      ] as const);
  for (const [dx, tall] of shards) {
    const x = cx + dx * size;
    const base = cy + size * 0.24;
    graphics.fillStyle(broken ? ASH : CRYSTAL, 1);
    graphics.fillTriangle(x - size * 0.07, base, x + size * 0.07, base, x, base - tall * size);
    graphics.lineStyle(Math.max(1, size * 0.02), INK, 1);
    graphics.strokeTriangle(x - size * 0.07, base, x + size * 0.07, base, x, base - tall * size);
    if (!broken) {
      graphics.fillStyle(CRYSTAL_CORE, 0.8);
      graphics.fillTriangle(
        x - size * 0.02,
        base - size * 0.04,
        x + size * 0.02,
        base - size * 0.04,
        x,
        base - tall * size * 0.8,
      );
    }
  }
}

export function paintDevices(
  graphics: Phaser.GameObjects.Graphics,
  devices: readonly MapDevice[],
  layout: TileLayout,
  used: readonly string[],
): void {
  const { size, left, top } = layout;
  for (const device of devices) {
    const cx = left + (device.tile.x + 0.5) * size;
    const cy = top + (device.tile.y + 0.5) * size;
    const shows = deviceShows(device, used.includes(device.id));
    if (device.kind === 'brazier') {
      brazier(graphics, cx, cy, size, shows === 'lit');
    } else if (device.kind === 'candle') {
      candles(graphics, cx, cy, size, shows === 'lit');
    } else if (device.kind === 'crystal') {
      crystal(graphics, cx, cy, size, shows === 'broken');
    } else {
      bell(graphics, cx, cy, size, shows === 'broken');
    }
  }
}

export function paintShields(
  graphics: Phaser.GameObjects.Graphics,
  spots: readonly { readonly tile: Tile; readonly size: number }[],
  layout: TileLayout,
): void {
  const { size, left, top } = layout;
  for (const spot of spots) {
    const cx = left + (spot.tile.x + spot.size / 2) * size;
    const cy = top + (spot.tile.y + spot.size / 2) * size;
    graphics.fillStyle(SHIELD, 0.22);
    graphics.fillCircle(cx, cy, size * spot.size * 0.62);
    graphics.lineStyle(Math.max(2, size * 0.06), SHIELD, 0.9);
    graphics.strokeCircle(cx, cy, size * spot.size * 0.62);
  }
}

const WARNING = 0xe0574a;

export function paintWarnings(
  graphics: Phaser.GameObjects.Graphics,
  tiles: readonly Tile[],
  layout: TileLayout,
): void {
  const { size, left, top } = layout;
  const inset = size * 0.06;
  for (const tile of tiles) {
    const x = left + tile.x * size;
    const y = top + tile.y * size;
    graphics.fillStyle(WARNING, 0.28);
    graphics.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
    graphics.lineStyle(Math.max(1, size * 0.04), WARNING, 0.85);
    graphics.strokeRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
    graphics.lineStyle(Math.max(1, size * 0.03), WARNING, 0.5);
    graphics.lineBetween(x + inset, y + size - inset, x + size - inset, y + inset);
  }
}
