import { hash } from '../../core/noise.ts';
import { shade } from './mapPalettes.ts';

import {
  BUILT_STYLES,
  CLOTHS,
  type Graphics,
  PLASTER,
  type PropSpot,
  pick,
  ROOF_CLAY,
  ROOF_SLATE,
  SHADOW,
  SLATE_STYLES,
  STONE,
  STONE_DARK,
  shadow,
  WOOD,
  WOOD_DARK,
  WOOD_LIGHT,
} from './propPalette.ts';

export function paintRoof(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size, near, style } = spot;
  const clay = SLATE_STYLES.includes(style) ? ROOF_SLATE : ROOF_CLAY;
  const roofAbove = near(0, -1) === 'roof';
  const roofBelow = near(0, 1) === 'roof';
  const face = roofBelow ? 0 : size * 0.34;
  const top = size - face;
  graphics.fillStyle(shade(clay, (hash(tile.x, tile.y, 300) - 0.5) * 0.08), 1);
  graphics.fillRect(px, py, size, top);
  graphics.lineStyle(Math.max(1, size * 0.03), shade(clay, -0.3), 0.8);
  for (let row = 1; row < 4; row += 1) {
    graphics.lineBetween(px, py + (top * row) / 4, px + size, py + (top * row) / 4);
  }
  for (let row = 0; row < 4; row += 1) {
    const offset = row % 2 === 0 ? 0 : size / 6;
    for (let x = px + offset + size / 3; x < px + size; x += size / 3) {
      graphics.lineBetween(x, py + (top * row) / 4, x, py + (top * (row + 1)) / 4);
    }
  }
  graphics.lineStyle(Math.max(1.5, size * 0.05), shade(clay, -0.45), 1);
  if (!roofAbove) {
    graphics.lineBetween(px, py + 1, px + size, py + 1);
  }
  if (near(-1, 0) !== 'roof') {
    graphics.lineBetween(px + 1, py, px + 1, py + top);
  }
  if (near(1, 0) !== 'roof') {
    graphics.lineBetween(px + size - 1, py, px + size - 1, py + top);
  }
  if (face > 0) {
    graphics.fillStyle(shade(clay, -0.35), 1);
    graphics.fillRect(px, py + top - size * 0.05, size, size * 0.06);
    graphics.fillStyle(PLASTER, 1);
    graphics.fillRect(px, py + top, size, face);
    graphics.fillStyle(WOOD_DARK, 1);
    graphics.fillRect(px, py + top, size * 0.06, face);
    graphics.fillRect(px + size * 0.94, py + top, size * 0.06, face);
    const opening = hash(tile.x, tile.y, 301);
    if (opening < 0.25) {
      graphics.fillStyle(WOOD, 1);
      graphics.fillRect(px + size * 0.32, py + top + face * 0.15, size * 0.36, face * 0.85);
      graphics.fillStyle(0xf2d27a, 1);
      graphics.fillCircle(px + size * 0.6, py + top + face * 0.6, size * 0.03);
    } else if (opening < 0.75) {
      graphics.fillStyle(0x2e3b52, 1);
      graphics.fillRect(px + size * 0.34, py + top + face * 0.2, size * 0.32, face * 0.5);
      graphics.lineStyle(Math.max(1, size * 0.03), WOOD_DARK, 1);
      graphics.strokeRect(px + size * 0.34, py + top + face * 0.2, size * 0.32, face * 0.5);
      graphics.lineBetween(
        px + size * 0.5,
        py + top + face * 0.2,
        px + size * 0.5,
        py + top + face * 0.7,
      );
    }
    graphics.fillStyle(SHADOW, 0.2);
    graphics.fillRect(px, py + size - size * 0.04, size, size * 0.04);
  }
}

export function paintFence(graphics: Graphics, spot: PropSpot) {
  const { px, py, size, near } = spot;
  const cx = px + size / 2;
  const cy = py + size / 2;
  const width = Math.max(1.5, size * 0.07);
  graphics.lineStyle(width, WOOD_DARK, 1);
  const rails: [number, number, number, number][] = [];
  if (near(-1, 0) === 'fence') {
    rails.push([px, cy, cx, cy]);
  }
  if (near(1, 0) === 'fence') {
    rails.push([cx, cy, px + size, cy]);
  }
  if (near(0, -1) === 'fence') {
    rails.push([cx, py, cx, cy]);
  }
  if (near(0, 1) === 'fence') {
    rails.push([cx, cy, cx, py + size]);
  }
  for (const [x1, y1, x2, y2] of rails) {
    graphics.lineStyle(width * 1.6, WOOD_DARK, 1);
    graphics.lineBetween(x1, y1, x2, y2);
    graphics.lineStyle(width, WOOD_LIGHT, 1);
    graphics.lineBetween(x1, y1 - width * 0.3, x2, y2 - width * 0.3);
  }
  shadow(graphics, cx + size * 0.05, cy + size * 0.1, size * 0.28, size * 0.12);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(cx - size * 0.09, cy - size * 0.16, size * 0.18, size * 0.24);
  graphics.fillStyle(WOOD, 1);
  graphics.fillRect(cx - size * 0.07, cy - size * 0.14, size * 0.14, size * 0.18);
}

export function paintWell(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  const cx = px + size / 2;
  const cy = py + size * 0.56;
  shadow(graphics, cx + size * 0.05, cy + size * 0.28, size * 0.9, size * 0.24);
  graphics.fillStyle(STONE_DARK, 1);
  graphics.fillCircle(cx, cy, size * 0.36);
  graphics.fillStyle(STONE, 1);
  graphics.fillCircle(cx, cy, size * 0.32);
  graphics.fillStyle(0x1d3550, 1);
  graphics.fillCircle(cx, cy, size * 0.2);
  graphics.lineStyle(Math.max(1, size * 0.025), STONE_DARK, 1);
  for (let stone = 0; stone < 8; stone += 1) {
    const angle = (stone / 8) * Math.PI * 2;
    graphics.lineBetween(
      cx + Math.cos(angle) * size * 0.2,
      cy + Math.sin(angle) * size * 0.2,
      cx + Math.cos(angle) * size * 0.32,
      cy + Math.sin(angle) * size * 0.32,
    );
  }
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(cx - size * 0.36, cy - size * 0.46, size * 0.06, size * 0.46);
  graphics.fillRect(cx + size * 0.3, cy - size * 0.46, size * 0.06, size * 0.46);
  graphics.fillStyle(ROOF_CLAY, 1);
  graphics.fillTriangle(
    cx - size * 0.44,
    cy - size * 0.4,
    cx + size * 0.44,
    cy - size * 0.4,
    cx,
    cy - size * 0.62,
  );
}

export function paintPillar(graphics: Graphics, spot: PropSpot) {
  const { palette, px, py, size, style } = spot;
  const cx = px + size / 2;
  const cy = py + size / 2;
  const built = BUILT_STYLES.includes(style);
  const stone = built ? palette.wallTop : STONE;
  shadow(graphics, cx + size * 0.08, cy + size * 0.12, size * 0.8, size * 0.5);
  if (built) {
    graphics.fillStyle(shade(stone, -0.25), 1);
    graphics.fillRect(px + size * 0.14, py + size * 0.14, size * 0.72, size * 0.72);
  } else {
    graphics.fillStyle(STONE_DARK, 1);
    graphics.fillCircle(cx, cy, size * 0.34);
  }
  graphics.fillStyle(shade(stone, 0.1), 1);
  graphics.fillCircle(cx, cy, size * 0.3);
  graphics.lineStyle(Math.max(1, size * 0.025), shade(stone, -0.3), 0.8);
  graphics.strokeCircle(cx, cy, size * 0.2);
  graphics.fillStyle(shade(stone, 0.35), 1);
  graphics.fillCircle(cx - size * 0.08, cy - size * 0.08, size * 0.1);
}

export function paintStatue(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  const cx = px + size / 2;
  shadow(graphics, cx + size * 0.06, py + size * 0.84, size * 0.8, size * 0.2);
  graphics.fillStyle(STONE_DARK, 1);
  graphics.fillRect(px + size * 0.18, py + size * 0.56, size * 0.64, size * 0.3);
  graphics.fillStyle(STONE, 1);
  graphics.fillRect(px + size * 0.22, py + size * 0.56, size * 0.56, size * 0.08);
  graphics.fillTriangle(
    cx,
    py + size * 0.2,
    cx - size * 0.18,
    py + size * 0.58,
    cx + size * 0.18,
    py + size * 0.58,
  );
  graphics.fillCircle(cx, py + size * 0.18, size * 0.1);
  graphics.lineStyle(Math.max(1.5, size * 0.05), STONE, 1);
  graphics.lineBetween(cx + size * 0.12, py + size * 0.32, cx + size * 0.26, py + size * 0.08);
}

export function paintBanner(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  const cloth = pick(CLOTHS, tile, 430);
  const left = px + size * 0.3;
  const width = size * 0.4;
  const top = py + size * 0.5;
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(left - size * 0.04, top - size * 0.03, width + size * 0.08, size * 0.05);
  graphics.fillStyle(cloth, 1);
  graphics.fillRect(left, top, width, size * 0.36);
  graphics.fillTriangle(
    left,
    top + size * 0.36,
    left + width,
    top + size * 0.36,
    left + width / 2,
    top + size * 0.5,
  );
  graphics.fillStyle(0xf2c14e, 1);
  graphics.fillCircle(left + width / 2, top + size * 0.18, size * 0.07);
}
