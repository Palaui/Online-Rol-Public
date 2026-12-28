import { hash } from '../../core/noise.ts';
import { shade } from './mapPalettes.ts';

import {
  CLOTHS,
  FLAME,
  FLAME_CORE,
  GOODS,
  type Graphics,
  IRON,
  type PropSpot,
  pick,
  STONE,
  STONE_DARK,
  STRAW,
  shadow,
  WOOD,
  WOOD_DARK,
  WOOD_LIGHT,
} from './propPalette.ts';

export function paintStall(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  shadow(graphics, px + size * 0.52, py + size * 0.86, size * 0.9, size * 0.2);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.1, py + size * 0.5, size * 0.8, size * 0.34);
  graphics.fillStyle(WOOD, 1);
  graphics.fillRect(px + size * 0.1, py + size * 0.5, size * 0.8, size * 0.14);
  for (let good = 0; good < 5; good += 1) {
    graphics.fillStyle(pick(GOODS, tile, 310 + good), 1);
    graphics.fillCircle(
      px + size * (0.2 + good * 0.15),
      py + size * (0.53 + hash(tile.x, tile.y, 320 + good) * 0.06),
      size * 0.06,
    );
  }
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.12, py + size * 0.14, size * 0.05, size * 0.4);
  graphics.fillRect(px + size * 0.83, py + size * 0.14, size * 0.05, size * 0.4);
  const cloth = pick(CLOTHS, tile, 330);
  const stripes = 5;
  const stripe = (size * 0.9) / stripes;
  for (let index = 0; index < stripes; index += 1) {
    graphics.fillStyle(index % 2 === 0 ? cloth : 0xf4ede0, 1);
    graphics.fillRect(px + size * 0.05 + index * stripe, py + size * 0.06, stripe, size * 0.22);
    graphics.fillCircle(px + size * 0.05 + (index + 0.5) * stripe, py + size * 0.28, stripe / 2);
  }
}

export function paintBarrel(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  const two = hash(tile.x, tile.y, 340) < 0.4;
  const spots = two
    ? [
        { x: 0.36, y: 0.5, r: 0.22 },
        { x: 0.66, y: 0.66, r: 0.2 },
      ]
    : [{ x: 0.5, y: 0.55, r: 0.28 }];
  for (const barrel of spots) {
    const cx = px + size * barrel.x;
    const cy = py + size * barrel.y;
    const radius = size * barrel.r;
    shadow(graphics, cx + radius * 0.2, cy + radius * 0.6, radius * 2.2, radius * 0.8);
    graphics.fillStyle(WOOD, 1);
    graphics.fillCircle(cx, cy, radius);
    graphics.lineStyle(Math.max(1, size * 0.035), IRON, 1);
    graphics.strokeCircle(cx, cy, radius * 0.96);
    graphics.strokeCircle(cx, cy, radius * 0.6);
    graphics.fillStyle(WOOD_LIGHT, 1);
    graphics.fillCircle(cx - radius * 0.2, cy - radius * 0.2, radius * 0.25);
  }
}

function crate(graphics: Graphics, x: number, y: number, side: number) {
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(x, y, side, side);
  graphics.fillStyle(WOOD_LIGHT, 1);
  graphics.fillRect(x + side * 0.08, y + side * 0.08, side * 0.84, side * 0.84);
  graphics.lineStyle(Math.max(1, side * 0.08), WOOD_DARK, 1);
  graphics.lineBetween(x + side * 0.1, y + side * 0.1, x + side * 0.9, y + side * 0.9);
  graphics.lineBetween(x + side * 0.9, y + side * 0.1, x + side * 0.1, y + side * 0.9);
}

export function paintCrate(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  shadow(graphics, px + size * 0.55, py + size * 0.82, size * 0.8, size * 0.2);
  crate(graphics, px + size * 0.18, py + size * 0.3, size * 0.5);
  if (hash(tile.x, tile.y, 350) < 0.5) {
    crate(graphics, px + size * 0.52, py + size * 0.5, size * 0.36);
  }
}

export function paintCart(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  shadow(graphics, px + size * 0.5, py + size * 0.82, size * 0.9, size * 0.22);
  graphics.lineStyle(Math.max(1.5, size * 0.05), WOOD_DARK, 1);
  graphics.lineBetween(px + size * 0.04, py + size * 0.42, px + size * 0.2, py + size * 0.42);
  graphics.lineBetween(px + size * 0.04, py + size * 0.6, px + size * 0.2, py + size * 0.6);
  graphics.fillStyle(WOOD, 1);
  graphics.fillRect(px + size * 0.2, py + size * 0.3, size * 0.66, size * 0.42);
  graphics.lineStyle(Math.max(1, size * 0.03), WOOD_DARK, 1);
  graphics.strokeRect(px + size * 0.2, py + size * 0.3, size * 0.66, size * 0.42);
  if (hash(tile.x, tile.y, 360) < 0.6) {
    graphics.fillStyle(STRAW, 1);
    graphics.fillEllipse(px + size * 0.53, py + size * 0.48, size * 0.5, size * 0.26);
  }
  for (const wy of [0.28, 0.74]) {
    graphics.fillStyle(WOOD_DARK, 1);
    graphics.fillRect(px + size * 0.4, py + size * (wy - 0.04), size * 0.26, size * 0.08);
  }
}

export function paintTable(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  shadow(graphics, px + size * 0.54, py + size * 0.78, size * 0.86, size * 0.2);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.1, py + size * 0.3, size * 0.8, size * 0.46);
  graphics.fillStyle(WOOD, 1);
  graphics.fillRect(px + size * 0.12, py + size * 0.32, size * 0.76, size * 0.38);
  graphics.fillStyle(0xe9e2d0, 1);
  graphics.fillCircle(px + size * 0.32, py + size * 0.5, size * 0.08);
  graphics.fillStyle(pick(GOODS, tile, 370), 1);
  graphics.fillCircle(px + size * 0.32, py + size * 0.5, size * 0.04);
  graphics.fillStyle(0x9b6b3a, 1);
  graphics.fillRect(px + size * 0.6, py + size * 0.42, size * 0.1, size * 0.14);
}

export function paintHaystack(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  shadow(graphics, px + size * 0.55, py + size * 0.8, size * 0.9, size * 0.24);
  graphics.fillStyle(shade(STRAW, -0.2), 1);
  graphics.fillEllipse(px + size * 0.5, py + size * 0.56, size * 0.84, size * 0.6);
  graphics.fillStyle(STRAW, 1);
  graphics.fillEllipse(px + size * 0.48, py + size * 0.5, size * 0.74, size * 0.5);
  graphics.lineStyle(Math.max(1, size * 0.02), shade(STRAW, -0.35), 0.8);
  for (let blade = 0; blade < 6; blade += 1) {
    const x = px + size * (0.2 + blade * 0.11);
    graphics.lineBetween(x, py + size * 0.36, x + size * 0.05, py + size * 0.7);
  }
}

export function paintAnvil(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  shadow(graphics, px + size * 0.52, py + size * 0.8, size * 0.8, size * 0.2);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillEllipse(px + size * 0.5, py + size * 0.66, size * 0.5, size * 0.3);
  graphics.fillStyle(IRON, 1);
  graphics.fillRect(px + size * 0.26, py + size * 0.36, size * 0.42, size * 0.16);
  graphics.fillTriangle(
    px + size * 0.68,
    py + size * 0.36,
    px + size * 0.86,
    py + size * 0.4,
    px + size * 0.68,
    py + size * 0.46,
  );
  graphics.fillRect(px + size * 0.4, py + size * 0.5, size * 0.16, size * 0.14);
  graphics.fillStyle(0x7d848f, 1);
  graphics.fillRect(px + size * 0.27, py + size * 0.36, size * 0.4, size * 0.04);
}

export function paintShelf(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.06, py + size * 0.12, size * 0.88, size * 0.72);
  for (let row = 0; row < 2; row += 1) {
    const top = py + size * (0.18 + row * 0.33);
    graphics.fillStyle(0x2a1d12, 1);
    graphics.fillRect(px + size * 0.1, top, size * 0.8, size * 0.27);
    let x = px + size * 0.12;
    let book = 0;
    while (x < px + size * 0.86) {
      const width = size * (0.06 + hash(tile.x, tile.y, 410 + row * 10 + book) * 0.05);
      graphics.fillStyle(pick(CLOTHS, tile, 420 + row * 10 + book), 1);
      graphics.fillRect(x, top + size * 0.03, Math.min(width, px + size * 0.88 - x), size * 0.24);
      x += width + size * 0.012;
      book += 1;
    }
  }
}

export function paintCampfire(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  const cx = px + size / 2;
  const cy = py + size * 0.58;
  graphics.fillStyle(FLAME, 0.16);
  graphics.fillCircle(cx, cy, size * 0.62);
  for (let stone = 0; stone < 7; stone += 1) {
    const angle = (stone / 7) * Math.PI * 2;
    graphics.fillStyle(stone % 2 === 0 ? STONE : STONE_DARK, 1);
    graphics.fillCircle(
      cx + Math.cos(angle) * size * 0.26,
      cy + Math.sin(angle) * size * 0.18,
      size * 0.07,
    );
  }
  graphics.lineStyle(Math.max(1.5, size * 0.06), WOOD_DARK, 1);
  graphics.lineBetween(cx - size * 0.16, cy + size * 0.08, cx + size * 0.16, cy - size * 0.04);
  graphics.lineBetween(cx - size * 0.16, cy - size * 0.04, cx + size * 0.16, cy + size * 0.08);
  graphics.fillStyle(FLAME, 1);
  graphics.fillTriangle(
    cx - size * 0.14,
    cy + size * 0.04,
    cx + size * 0.14,
    cy + size * 0.04,
    cx,
    cy - size * 0.3,
  );
  graphics.fillStyle(FLAME_CORE, 1);
  graphics.fillTriangle(
    cx - size * 0.07,
    cy + size * 0.04,
    cx + size * 0.07,
    cy + size * 0.04,
    cx,
    cy - size * 0.14,
  );
}
