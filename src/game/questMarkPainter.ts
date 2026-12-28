import type Phaser from 'phaser';

const MARK_GOLD = 0xf2c14e;
const MARK_INK = 0x2a2116;

export function paintQuestMark(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
  colour = MARK_GOLD,
): void {
  graphics.fillStyle(MARK_INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.15);
  graphics.fillStyle(colour, 1);
  graphics.fillCircle(x, y, radius);
  graphics.fillStyle(MARK_INK, 1);
  graphics.fillRoundedRect(
    x - radius * 0.16,
    y - radius * 0.62,
    radius * 0.32,
    radius * 0.78,
    radius * 0.12,
  );
  graphics.fillCircle(x, y + radius * 0.48, radius * 0.17);
}

const READY_GREEN = 0x6ec978;
const READY_INK = 0x14301a;

export function paintReadyMark(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  graphics.fillStyle(READY_INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.15);
  graphics.fillStyle(READY_GREEN, 1);
  graphics.fillCircle(x, y, radius);
  graphics.lineStyle(Math.max(1.5, radius * 0.28), READY_INK, 1);
  graphics.beginPath();
  graphics.moveTo(x - radius * 0.48, y + radius * 0.02);
  graphics.lineTo(x - radius * 0.12, y + radius * 0.4);
  graphics.lineTo(x + radius * 0.5, y - radius * 0.38);
  graphics.strokePath();
}

const TARGET_GOLD = 0xf2c14e;

export function paintTargetMark(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  graphics.fillStyle(MARK_INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.15);
  graphics.lineStyle(Math.max(1.5, radius * 0.22), TARGET_GOLD, 1);
  graphics.strokeCircle(x, y, radius * 0.78);
  graphics.fillStyle(TARGET_GOLD, 1);
  graphics.fillCircle(x, y, radius * 0.3);
}
