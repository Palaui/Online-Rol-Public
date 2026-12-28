import type Phaser from 'phaser';
import type { SecretKind } from '../../core/map/battleMap.ts';

const INK = 0x14161f;
const METAL = 0xb8bcc8;
const WOOD = 0x9a6a3e;
const ROCK = 0x8d8577;
const ROPE = 0xc9b48a;
const SPENT = 0x5b6070;
const LOCK = 0xf2d27a;
const PAGE = 0xf3e6c4;
const LEATHER = 0x8a4b2a;

export function paintSecret(
  graphics: Phaser.GameObjects.Graphics,
  kind: SecretKind,
  x: number,
  y: number,
  size: number,
  spent: boolean,
): void {
  const line = Math.max(1, size * 0.05);
  switch (kind) {
    case 'lever': {
      const tilt = spent ? 0.32 : -0.32;
      graphics.fillStyle(spent ? SPENT : METAL, 1);
      graphics.fillRect(x - size * 0.22, y + size * 0.12, size * 0.44, size * 0.14);
      graphics.lineStyle(Math.max(2, size * 0.08), spent ? SPENT : WOOD, 1);
      graphics.lineBetween(x, y + size * 0.14, x + tilt * size, y - size * 0.24);
      graphics.fillStyle(spent ? SPENT : 0xe0574a, 1);
      graphics.fillCircle(x + tilt * size, y - size * 0.24, size * 0.08);
      return;
    }
    case 'trap': {
      graphics.fillStyle(spent ? SPENT : METAL, 1);
      graphics.lineStyle(line, INK, 1);
      for (const dx of [-0.22, 0, 0.22]) {
        const left = x + (dx - 0.09) * size;
        const right = x + (dx + 0.09) * size;
        graphics.fillTriangle(
          left,
          y + size * 0.16,
          x + dx * size,
          y - size * 0.18,
          right,
          y + size * 0.16,
        );
        graphics.strokeTriangle(
          left,
          y + size * 0.16,
          x + dx * size,
          y - size * 0.18,
          right,
          y + size * 0.16,
        );
      }
      return;
    }
    case 'hanging': {
      graphics.lineStyle(Math.max(1, size * 0.04), ROPE, 1);
      graphics.lineBetween(x, y - size * 0.48, x, y - size * 0.12);
      graphics.fillStyle(ROCK, 1);
      graphics.lineStyle(line, INK, 1);
      graphics.fillCircle(x, y + size * 0.04, size * 0.2);
      graphics.strokeCircle(x, y + size * 0.04, size * 0.2);
      return;
    }
    case 'chest': {
      const width = size * 0.56;
      const height = size * 0.34;
      const left = x - width / 2;
      const top = y - height / 2 + size * 0.06;
      graphics.fillStyle(WOOD, 1);
      graphics.lineStyle(line, INK, 1);
      graphics.fillRect(left, top, width, height);
      graphics.strokeRect(left, top, width, height);
      if (spent) {
        graphics.fillStyle(INK, 1);
        graphics.fillRect(left + line, top + line, width - line * 2, height * 0.3);
        graphics.fillStyle(WOOD, 1);
        graphics.fillRect(left, top - height * 0.55, width, height * 0.45);
        graphics.strokeRect(left, top - height * 0.55, width, height * 0.45);
        return;
      }
      graphics.fillStyle(METAL, 1);
      graphics.fillRect(left, top + height * 0.32, width, height * 0.14);
      graphics.fillStyle(LOCK, 1);
      graphics.fillRect(x - size * 0.04, top + height * 0.28, size * 0.08, height * 0.26);
      return;
    }
    case 'mark': {
      graphics.lineStyle(Math.max(2, size * 0.07), spent ? SPENT : LOCK, 1);
      graphics.strokeCircle(x, y, size * 0.24);
      graphics.lineBetween(x, y - size * 0.24, x, y + size * 0.24);
      graphics.lineBetween(x - size * 0.17, y - size * 0.06, x + size * 0.17, y - size * 0.06);
      return;
    }
    case 'book': {
      const width = size * 0.3;
      const height = size * 0.38;
      graphics.fillStyle(spent ? SPENT : PAGE, 1);
      graphics.lineStyle(line, INK, 1);
      graphics.fillRect(x - width, y - height / 2, width, height);
      graphics.strokeRect(x - width, y - height / 2, width, height);
      graphics.fillRect(x, y - height / 2, width, height);
      graphics.strokeRect(x, y - height / 2, width, height);
      graphics.lineStyle(Math.max(1, size * 0.03), spent ? INK : LEATHER, 1);
      for (const row of [-0.2, 0, 0.2]) {
        graphics.lineBetween(x - width * 0.8, y + row * height, x - width * 0.2, y + row * height);
        graphics.lineBetween(x + width * 0.2, y + row * height, x + width * 0.8, y + row * height);
      }
      return;
    }
    case 'door':
      return;
  }
}

const HIDDEN = 0xc084fc;
const DASHES = 12;

export function paintHiddenMark(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  size: number,
  strong: boolean,
): void {
  const radius = size * 0.44;
  graphics.lineStyle(Math.max(2, size * 0.06), HIDDEN, strong ? 1 : 0.75);
  for (let dash = 0; dash < DASHES; dash += 1) {
    const from = (dash / DASHES) * Math.PI * 2;
    graphics.beginPath();
    graphics.arc(x, y, radius, from, from + (Math.PI / DASHES) * 1.1, false);
    graphics.strokePath();
  }
  const badgeX = x + radius * 0.72;
  const badgeY = y - radius * 0.72;
  const half = size * 0.11;
  graphics.fillStyle(INK, 1);
  graphics.fillTriangle(
    badgeX,
    badgeY - half * 1.3,
    badgeX + half * 1.3,
    badgeY,
    badgeX,
    badgeY + half * 1.3,
  );
  graphics.fillTriangle(
    badgeX,
    badgeY - half * 1.3,
    badgeX - half * 1.3,
    badgeY,
    badgeX,
    badgeY + half * 1.3,
  );
  graphics.fillStyle(HIDDEN, 1);
  graphics.fillTriangle(badgeX, badgeY - half, badgeX + half, badgeY, badgeX, badgeY + half);
  graphics.fillTriangle(badgeX, badgeY - half, badgeX - half, badgeY, badgeX, badgeY + half);
}
