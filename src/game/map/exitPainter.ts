import type Phaser from 'phaser';
import { type MapExit, tileKey } from '../../core/map/battleMap.ts';
import { veinHearts } from '../../core/world/vein.ts';
import { CHOSEN_COLOR } from './palette.ts';
import type { TileLayout } from './terrainPainter.ts';

const ARCH = 0x2a2420;
const STEP = 0x8d8577;
const ARROW = 0xf2d27a;
const UNLINKED = 0x9aa0ad;
const STEPS = 3;
const STONE = 0x3b4252;
const CRYSTAL = 0x5fb4ff;
const GLOW = 0xbfe6ff;
const CRYSTAL_DEEP = 0x2f6fd0;
const HEART_RIM = 0x1a1612;
const HEART_STEP = 0xc2c6cd;
const HEART_BASE = 0x8d929c;

export function paintExits(
  graphics: Phaser.GameObjects.Graphics,
  exits: readonly MapExit[],
  layout: TileLayout,
  chosen: string | null,
  locked: ReadonlySet<string> = new Set(),
): void {
  const { size, left, top } = layout;
  const inHearts = new Set<string>();
  for (const heart of veinHearts(exits)) {
    paintHeart(graphics, left + (heart.x + 1) * size, top + (heart.y + 1) * size, size);
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      inHearts.add(tileKey({ x: heart.x + dx, y: heart.y + dy }));
    }
  }
  for (const exit of exits) {
    const px = left + exit.tile.x * size;
    const py = top + exit.tile.y * size;
    if (exit.vein && !inHearts.has(tileKey(exit.tile))) {
      paintAnchor(graphics, px, py, size);
    }
    if (!exit.vein && exit.to === null) {
      paintSignpost(graphics, px, py, size);
    } else if (!exit.vein) {
      paintArch(graphics, exit, px, py, size);
    }
    if (locked.has(exit.id)) {
      paintPadlock(graphics, px + size * 0.5, py + size * 0.52, size);
    }
    if (exit.id === chosen) {
      graphics.lineStyle(Math.max(2, size * 0.07), CHOSEN_COLOR, 1);
      graphics.strokeRect(px + size * 0.04, py + size * 0.04, size * 0.92, size * 0.92);
    }
  }
}

const POST = 0x6b4a2b;
const BOARD = 0xb9894f;
const BOARD_INK = 0x2a1d12;

function paintSignpost(
  graphics: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
  size: number,
) {
  const unit = size / 20;
  graphics.fillStyle(0x000000, 0.25);
  graphics.fillEllipse(px + unit * 10, py + unit * 18, unit * 9, unit * 3);
  graphics.fillStyle(POST, 1);
  graphics.fillRect(px + unit * 9, py + unit * 5, unit * 2, unit * 13);
  graphics.fillStyle(BOARD_INK, 1);
  graphics.fillTriangle(
    px + unit * 3,
    py + unit * 6,
    px + unit * 6,
    py + unit * 3.5,
    px + unit * 6,
    py + unit * 8.5,
  );
  graphics.fillRect(px + unit * 6, py + unit * 3.5, unit * 11, unit * 5);
  graphics.fillStyle(BOARD, 1);
  graphics.fillTriangle(
    px + unit * 4,
    py + unit * 6,
    px + unit * 6.5,
    py + unit * 4.3,
    px + unit * 6.5,
    py + unit * 7.7,
  );
  graphics.fillRect(px + unit * 6.5, py + unit * 4.3, unit * 9.8, unit * 3.4);
  graphics.fillStyle(BOARD_INK, 1);
  graphics.fillRect(px + unit * 8, py + unit * 5.6, unit * 6.5, unit * 0.8);
  graphics.fillStyle(ARROW, 1);
  graphics.fillCircle(px + unit * 10, py + unit * 11.5, unit * 1.6);
}

const LOCK_BODY = 0xc9a24a;
const LOCK_INK = 0x1a1612;

function paintPadlock(graphics: Phaser.GameObjects.Graphics, cx: number, cy: number, size: number) {
  const unit = size / 20;
  graphics.fillStyle(LOCK_INK, 0.55);
  graphics.fillCircle(cx, cy, unit * 7);
  graphics.lineStyle(Math.max(2, unit * 1.6), LOCK_BODY, 1);
  graphics.beginPath();
  graphics.arc(cx, cy - unit * 1.5, unit * 2.6, Math.PI, 0, false);
  graphics.strokePath();
  graphics.fillStyle(LOCK_BODY, 1);
  graphics.fillRoundedRect(cx - unit * 4, cy - unit * 1.5, unit * 8, unit * 6, unit);
  graphics.fillStyle(LOCK_INK, 1);
  graphics.fillCircle(cx, cy + unit * 1, unit * 1.1);
  graphics.fillRect(cx - unit * 0.5, cy + unit * 1, unit, unit * 2.2);
}

const SHARDS: readonly (readonly [number, number, number, number])[] = [
  [0, -0.95, 0.26, 0.62],
  [-0.42, -0.55, 0.17, 0.4],
  [0.44, -0.6, 0.18, 0.44],
  [-0.2, -0.35, 0.13, 0.3],
  [0.24, -0.3, 0.12, 0.28],
];

function paintHeart(
  graphics: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
): void {
  graphics.fillStyle(CRYSTAL, 0.14);
  graphics.fillCircle(cx, cy, size * 1.15);
  graphics.fillStyle(CRYSTAL, 0.22);
  graphics.fillCircle(cx, cy, size * 0.95);
  graphics.fillStyle(HEART_BASE, 1);
  graphics.fillCircle(cx, cy + size * 0.22, size * 0.82);
  graphics.lineStyle(Math.max(1, size * 0.05), HEART_RIM, 1);
  graphics.strokeCircle(cx, cy + size * 0.22, size * 0.82);
  graphics.fillStyle(HEART_STEP, 1);
  graphics.fillCircle(cx, cy + size * 0.22, size * 0.6);
  graphics.fillStyle(CRYSTAL, 0.35);
  graphics.fillCircle(cx, cy + size * 0.22, size * 0.45);
  for (const [dx, top, half, tall] of SHARDS) {
    const x = cx + dx * size;
    const tip = cy + top * size;
    const base = tip + tall * size * 1.6;
    graphics.fillStyle(CRYSTAL_DEEP, 1);
    graphics.fillTriangle(x, tip, x - half * size, base, x, base + size * 0.08);
    graphics.fillStyle(CRYSTAL, 1);
    graphics.fillTriangle(x, tip, x + half * size, base, x, base + size * 0.08);
  }
  graphics.fillStyle(GLOW, 0.95);
  graphics.fillCircle(cx - size * 0.05, cy - size * 0.55, size * 0.07);
  graphics.fillStyle(GLOW, 0.6);
  graphics.fillCircle(cx + size * 0.45, cy - size * 0.3, size * 0.04);
  graphics.fillCircle(cx - size * 0.4, cy - size * 0.25, size * 0.04);
}

function paintAnchor(
  graphics: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
  size: number,
): void {
  const cx = px + size * 0.5;
  graphics.fillStyle(CRYSTAL, 0.22);
  graphics.fillCircle(cx, py + size * 0.55, size * 0.46);
  graphics.fillStyle(STONE, 1);
  graphics.fillRoundedRect(px + size * 0.28, py + size * 0.1, size * 0.44, size * 0.8, size * 0.16);
  graphics.fillStyle(CRYSTAL, 1);
  graphics.fillTriangle(
    cx,
    py + size * 0.22,
    cx - size * 0.12,
    py + size * 0.5,
    cx + size * 0.12,
    py + size * 0.5,
  );
  graphics.fillTriangle(
    cx - size * 0.12,
    py + size * 0.5,
    cx + size * 0.12,
    py + size * 0.5,
    cx,
    py + size * 0.74,
  );
  graphics.fillStyle(GLOW, 0.9);
  graphics.fillCircle(cx - size * 0.03, py + size * 0.42, size * 0.04);
}

function paintArch(
  graphics: Phaser.GameObjects.Graphics,
  exit: MapExit,
  px: number,
  py: number,
  size: number,
): void {
  graphics.fillStyle(ARCH, 0.85);
  graphics.fillRoundedRect(px + size * 0.14, py + size * 0.12, size * 0.72, size * 0.76, {
    tl: size * 0.3,
    tr: size * 0.3,
    bl: 0,
    br: 0,
  });
  for (let step = 0; step < STEPS; step += 1) {
    const inset = size * (0.2 + step * 0.08);
    graphics.fillStyle(STEP, 1 - step * 0.25);
    graphics.fillRect(px + inset, py + size * (0.74 - step * 0.14), size - inset * 2, size * 0.08);
  }
  graphics.fillStyle(exit.to === null ? UNLINKED : ARROW, 1);
  graphics.fillTriangle(
    px + size * 0.5,
    py + size * 0.2,
    px + size * 0.36,
    py + size * 0.38,
    px + size * 0.64,
    py + size * 0.38,
  );
}
