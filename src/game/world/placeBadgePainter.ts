import type Phaser from 'phaser';
import type { PlaceSign } from '../../core/world/places.ts';

const SILVER = 0xd9dde6;
const SILVER_INK = 0x2b2f3a;
const CHEST_WOOD = 0x9a6a3a;
const CHEST_GOLD = 0xf2c14e;
const CHEST_INK = 0x2a2116;
const NEW_GLOW = 0xbfe3ff;
const RING_DASHES = 10;
const BONE = 0xf1ece0;
const DANGER_RED = 0x8e1f1f;
const SKULL_INK = 0x1c1414;
const REFUGE_GREEN = 0x2f6b3a;
const RUMOUR_PURPLE = 0x5b3a8a;

export function paintDoneMark(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  graphics.fillStyle(SILVER_INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.15);
  graphics.fillStyle(SILVER, 1);
  graphics.fillCircle(x, y, radius);
  graphics.lineStyle(Math.max(1.5, radius * 0.28), SILVER_INK, 1);
  graphics.beginPath();
  graphics.moveTo(x - radius * 0.48, y + radius * 0.02);
  graphics.lineTo(x - radius * 0.12, y + radius * 0.4);
  graphics.lineTo(x + radius * 0.5, y - radius * 0.38);
  graphics.strokePath();
}

export function paintFindsMark(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  graphics.fillStyle(CHEST_INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.15);
  graphics.fillStyle(CHEST_GOLD, 1);
  graphics.fillCircle(x, y, radius);
  graphics.fillStyle(CHEST_WOOD, 1);
  graphics.fillRoundedRect(
    x - radius * 0.55,
    y - radius * 0.2,
    radius * 1.1,
    radius * 0.6,
    radius * 0.1,
  );
  graphics.fillRoundedRect(
    x - radius * 0.55,
    y - radius * 0.5,
    radius * 1.1,
    radius * 0.32,
    radius * 0.16,
  );
  graphics.lineStyle(Math.max(1, radius * 0.12), CHEST_INK, 1);
  graphics.strokeRoundedRect(
    x - radius * 0.55,
    y - radius * 0.5,
    radius * 1.1,
    radius * 0.9,
    radius * 0.12,
  );
  graphics.fillStyle(CHEST_INK, 1);
  graphics.fillRect(x - radius * 0.08, y - radius * 0.22, radius * 0.16, radius * 0.22);
}

export function paintNewRing(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  graphics.lineStyle(Math.max(1.5, radius * 0.1), NEW_GLOW, 0.9);
  const step = (Math.PI * 2) / RING_DASHES;
  for (let dash = 0; dash < RING_DASHES; dash += 1) {
    graphics.beginPath();
    graphics.arc(x, y, radius, dash * step, dash * step + step * 0.55);
    graphics.strokePath();
  }
}

function paintSkull(graphics: Phaser.GameObjects.Graphics, x: number, y: number, radius: number) {
  graphics.fillStyle(SKULL_INK, 1);
  graphics.fillCircle(x, y - radius * 0.12, radius * 0.78);
  graphics.fillRoundedRect(
    x - radius * 0.5,
    y + radius * 0.1,
    radius,
    radius * 0.62,
    radius * 0.18,
  );
  graphics.fillStyle(BONE, 1);
  graphics.fillCircle(x, y - radius * 0.12, radius * 0.62);
  graphics.fillRoundedRect(
    x - radius * 0.36,
    y + radius * 0.16,
    radius * 0.72,
    radius * 0.44,
    radius * 0.12,
  );
  graphics.fillStyle(SKULL_INK, 1);
  graphics.fillCircle(x - radius * 0.24, y - radius * 0.12, radius * 0.17);
  graphics.fillCircle(x + radius * 0.24, y - radius * 0.12, radius * 0.17);
  graphics.fillRect(x - radius * 0.04, y + radius * 0.3, radius * 0.08, radius * 0.26);
}

function paintShield(graphics: Phaser.GameObjects.Graphics, x: number, y: number, radius: number) {
  const top = y - radius * 0.62;
  const points = [
    { x: x - radius * 0.55, y: top },
    { x: x + radius * 0.55, y: top },
    { x: x + radius * 0.5, y: y + radius * 0.1 },
    { x, y: y + radius * 0.7 },
    { x: x - radius * 0.5, y: y + radius * 0.1 },
  ];
  graphics.fillStyle(BONE, 1);
  graphics.beginPath();
  const [first, ...rest] = points;
  graphics.moveTo(first?.x ?? x, first?.y ?? top);
  for (const point of rest) {
    graphics.lineTo(point.x, point.y);
  }
  graphics.closePath();
  graphics.fillPath();
  graphics.fillStyle(REFUGE_GREEN, 1);
  graphics.fillRect(x - radius * 0.08, top + radius * 0.14, radius * 0.16, radius * 0.86);
  graphics.fillRect(x - radius * 0.32, top + radius * 0.4, radius * 0.64, radius * 0.16);
}

function paintQuestion(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
) {
  graphics.lineStyle(Math.max(1.5, radius * 0.26), BONE, 1);
  graphics.beginPath();
  graphics.arc(x, y - radius * 0.28, radius * 0.32, Math.PI * 1.05, Math.PI * 2.35);
  graphics.lineTo(x, y + radius * 0.22);
  graphics.strokePath();
  graphics.fillStyle(BONE, 1);
  graphics.fillCircle(x, y + radius * 0.55, radius * 0.15);
}

const SIGN_COLOURS: Readonly<Record<PlaceSign, number>> = {
  danger: DANGER_RED,
  refuge: REFUGE_GREEN,
  rumour: RUMOUR_PURPLE,
};

export function paintPlaceSign(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
  sign: PlaceSign,
): void {
  graphics.fillStyle(SKULL_INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.18);
  graphics.fillStyle(SIGN_COLOURS[sign], 1);
  graphics.fillCircle(x, y, radius * 1.05);
  if (sign === 'danger') {
    paintSkull(graphics, x, y, radius * 0.95);
  } else if (sign === 'refuge') {
    paintShield(graphics, x, y, radius);
  } else {
    paintQuestion(graphics, x, y, radius);
  }
}
