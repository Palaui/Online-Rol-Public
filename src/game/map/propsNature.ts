import { hash } from '../../core/noise.ts';
import { shade } from './mapPalettes.ts';

import {
  type Graphics,
  LEAVES,
  LEAVES_LIGHT,
  type PropSpot,
  shadow,
  WOOD_DARK,
} from './propPalette.ts';

export function paintTownTree(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  const cx = px + size * (0.5 + (hash(tile.x, tile.y, 380) - 0.5) * 0.1);
  const cy = py + size * 0.38;
  const radius = size * (0.42 + hash(tile.x, tile.y, 381) * 0.1);
  shadow(graphics, cx + size * 0.08, py + size * 0.86, size * 0.86, size * 0.3);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(cx - size * 0.07, py + size * 0.52, size * 0.14, size * 0.34);
  graphics.fillStyle(shade(LEAVES, -0.2), 1);
  graphics.fillCircle(cx - radius * 0.45, cy + radius * 0.25, radius * 0.7);
  graphics.fillCircle(cx + radius * 0.45, cy + radius * 0.25, radius * 0.7);
  graphics.fillStyle(LEAVES, 1);
  graphics.fillCircle(cx, cy, radius);
  graphics.fillStyle(LEAVES_LIGHT, 0.7);
  graphics.fillCircle(cx - radius * 0.3, cy - radius * 0.3, radius * 0.45);
  if (hash(tile.x, tile.y, 382) < 0.4) {
    graphics.fillStyle(0xe2554f, 1);
    for (let fruit = 0; fruit < 4; fruit += 1) {
      graphics.fillCircle(
        cx + (hash(tile.x, tile.y, 383 + fruit) - 0.5) * radius * 1.4,
        cy + (hash(tile.x, tile.y, 390 + fruit) - 0.5) * radius * 1.2,
        size * 0.035,
      );
    }
  }
}

export function paintBush(graphics: Graphics, spot: PropSpot) {
  const { tile, px, py, size } = spot;
  shadow(graphics, px + size * 0.55, py + size * 0.78, size * 0.8, size * 0.22);
  for (let clump = 0; clump < 3; clump += 1) {
    graphics.fillStyle(clump === 2 ? LEAVES_LIGHT : shade(LEAVES, -0.1 * clump), 1);
    graphics.fillCircle(
      px + size * (0.32 + clump * 0.18),
      py + size * (0.58 - (clump === 1 ? 0.12 : 0)),
      size * (0.2 + hash(tile.x, tile.y, 400 + clump) * 0.06),
    );
  }
  if (hash(tile.x, tile.y, 405) < 0.5) {
    graphics.fillStyle(0xf4ede0, 1);
    graphics.fillCircle(px + size * 0.4, py + size * 0.46, size * 0.035);
    graphics.fillCircle(px + size * 0.62, py + size * 0.54, size * 0.035);
  }
}
