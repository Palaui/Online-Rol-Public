import { hash } from '../../core/noise.ts';
import { shade } from './mapPalettes.ts';

import {
  GOODS,
  type Graphics,
  LEAVES,
  LEAVES_LIGHT,
  type PropSpot,
  pick,
  RUG,
  STRAW,
  WOOD,
  WOOD_DARK,
  WOOD_LIGHT,
} from './propPalette.ts';

export function paintRug(graphics: Graphics, spot: PropSpot) {
  const { px, py, size, near } = spot;
  const joined = (dx: number, dy: number) => near(dx, dy) === 'rug';
  const inset = size * 0.08;
  const left = px + (joined(-1, 0) ? 0 : inset);
  const right = px + size - (joined(1, 0) ? 0 : inset);
  const top = py + (joined(0, -1) ? 0 : inset);
  const bottom = py + size - (joined(0, 1) ? 0 : inset);
  graphics.fillStyle(RUG, 0.95);
  graphics.fillRect(left, top, right - left, bottom - top);
  graphics.lineStyle(Math.max(1, size * 0.04), 0xd9b45a, 0.9);
  if (!joined(0, -1)) {
    graphics.lineBetween(left, top + size * 0.06, right, top + size * 0.06);
  }
  if (!joined(0, 1)) {
    graphics.lineBetween(left, bottom - size * 0.06, right, bottom - size * 0.06);
  }
  if (!joined(-1, 0)) {
    graphics.lineBetween(left + size * 0.06, top, left + size * 0.06, bottom);
  }
  if (!joined(1, 0)) {
    graphics.lineBetween(right - size * 0.06, top, right - size * 0.06, bottom);
  }
  graphics.fillStyle(0xd9b45a, 0.6);
  graphics.fillCircle(px + size / 2, py + size / 2, size * 0.08);
}

export function paintPath(graphics: Graphics, spot: PropSpot) {
  const { palette, tile, px, py, size, near, style } = spot;
  const cobbled = style === 'castle' || style === 'dungeon' || style === 'town';
  const ground = cobbled ? shade(palette.floor, -0.12) : palette.earth;
  const joined = (dx: number, dy: number) => {
    const kind = near(dx, dy);
    return kind === 'path' || kind === 'well' || kind === 'stall';
  };
  const half = size * 0.34;
  const cx = px + size / 2;
  const cy = py + size / 2;
  const left = joined(-1, 0) ? px : cx - half;
  const right = joined(1, 0) ? px + size : cx + half;
  const top = joined(0, -1) ? py : cy - half;
  const bottom = joined(0, 1) ? py + size : cy + half;
  graphics.fillStyle(ground, 1);
  graphics.fillCircle(cx, cy, half);
  graphics.fillRect(left, cy - half, right - left, half * 2);
  graphics.fillRect(cx - half, top, half * 2, bottom - top);
  graphics.fillRect(left, top, right - left, bottom - top);
  for (let stone = 0; stone < (cobbled ? 6 : 3); stone += 1) {
    graphics.fillStyle(cobbled ? shade(ground, 0.18) : palette.earthDark, cobbled ? 0.9 : 0.6);
    graphics.fillCircle(
      px + size * (0.25 + hash(tile.x, tile.y, 450 + stone) * 0.5),
      py + size * (0.25 + hash(tile.x, tile.y, 460 + stone) * 0.5),
      size * (cobbled ? 0.07 : 0.04),
    );
  }
}

export function paintPlanks(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size, near } = spot;
  const joined = (dx: number, dy: number) => near(dx, dy) === 'planks';
  const across = joined(-1, 0) || joined(1, 0) || !(joined(0, -1) || joined(0, 1));
  graphics.fillStyle(WOOD, 1);
  graphics.fillRect(px, py, size, size);
  graphics.lineStyle(Math.max(1, size * 0.03), WOOD_DARK, 0.9);
  for (let plank = 1; plank < 4; plank += 1) {
    if (across) {
      graphics.lineBetween(px + (size * plank) / 4, py, px + (size * plank) / 4, py + size);
    } else {
      graphics.lineBetween(px, py + (size * plank) / 4, px + size, py + (size * plank) / 4);
    }
  }
  graphics.fillStyle(WOOD_LIGHT, 0.5);
  graphics.fillRect(
    px + size * (0.1 + hash(tile.x, tile.y, 540) * 0.5),
    py + size * (0.1 + hash(tile.x, tile.y, 541) * 0.6),
    size * 0.16,
    size * 0.06,
  );
  graphics.lineStyle(Math.max(2, size * 0.08), WOOD_DARK, 1);
  if (!joined(0, -1) && across) {
    graphics.lineBetween(px, py + size * 0.04, px + size, py + size * 0.04);
  }
  if (!joined(0, 1) && across) {
    graphics.lineBetween(px, py + size * 0.96, px + size, py + size * 0.96);
  }
  if (!joined(-1, 0) && !across) {
    graphics.lineBetween(px + size * 0.04, py, px + size * 0.04, py + size);
  }
  if (!joined(1, 0) && !across) {
    graphics.lineBetween(px + size * 0.96, py, px + size * 0.96, py + size);
  }
}

export function paintCrops(graphics: Graphics, spot: PropSpot) {
  const { palette, tile, px, py, size } = spot;
  graphics.fillStyle(palette.earthDark, 1);
  graphics.fillRect(px + size * 0.04, py + size * 0.04, size * 0.92, size * 0.92);
  const ripe = hash(tile.x, tile.y, 470) < 0.5;
  for (let row = 0; row < 3; row += 1) {
    const y = py + size * (0.2 + row * 0.3);
    graphics.fillStyle(palette.earth, 1);
    graphics.fillRect(px + size * 0.06, y - size * 0.05, size * 0.88, size * 0.1);
    for (let plant = 0; plant < 4; plant += 1) {
      graphics.fillStyle(ripe ? STRAW : LEAVES_LIGHT, 1);
      graphics.fillCircle(px + size * (0.16 + plant * 0.23), y, size * 0.07);
    }
  }
}

export function paintFlowers(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  graphics.fillStyle(LEAVES, 0.9);
  graphics.fillEllipse(px + size / 2, py + size * 0.55, size * 0.8, size * 0.6);
  for (let flower = 0; flower < 7; flower += 1) {
    graphics.fillStyle(pick(GOODS, tile, 480 + flower), 1);
    graphics.fillCircle(
      px + size * (0.2 + hash(tile.x, tile.y, 490 + flower) * 0.6),
      py + size * (0.32 + hash(tile.x, tile.y, 500 + flower) * 0.44),
      size * 0.05,
    );
  }
}

export function paintBones(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  graphics.lineStyle(Math.max(1.5, size * 0.05), 0xe9e2d0, 1);
  for (let bone = 0; bone < 3; bone += 1) {
    const x = px + size * (0.25 + hash(tile.x, tile.y, 510 + bone) * 0.5);
    const y = py + size * (0.3 + hash(tile.x, tile.y, 520 + bone) * 0.45);
    const angle = hash(tile.x, tile.y, 530 + bone) * Math.PI;
    const dx = Math.cos(angle) * size * 0.14;
    const dy = Math.sin(angle) * size * 0.14;
    graphics.lineBetween(x - dx, y - dy, x + dx, y + dy);
  }
  graphics.fillStyle(0xe9e2d0, 1);
  graphics.fillCircle(px + size * 0.62, py + size * 0.42, size * 0.1);
  graphics.fillStyle(0x2a2116, 1);
  graphics.fillCircle(px + size * 0.59, py + size * 0.41, size * 0.025);
  graphics.fillCircle(px + size * 0.66, py + size * 0.41, size * 0.025);
}
