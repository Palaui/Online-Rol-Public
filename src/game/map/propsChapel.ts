import {
  FLAME,
  FLAME_CORE,
  type Graphics,
  IRON,
  type PropSpot,
  STONE,
  STONE_DARK,
  shadow,
  WOOD,
  WOOD_DARK,
} from './propPalette.ts';

const ALTAR_CLOTH = 0xe9e2d0;
const GOLD = 0xd8b04a;
const WAX = 0xf3ead2;
const GLASS = 0xbfd8f2;
const DAYLIGHT = 0xfff4d6;

export function paintAltar(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  shadow(graphics, px + size * 0.54, py + size * 0.8, size * 0.9, size * 0.22);
  graphics.fillStyle(STONE_DARK, 1);
  graphics.fillRect(px + size * 0.08, py + size * 0.24, size * 0.84, size * 0.56);
  graphics.fillStyle(STONE, 1);
  graphics.fillRect(px + size * 0.1, py + size * 0.26, size * 0.8, size * 0.46);
  graphics.fillStyle(ALTAR_CLOTH, 1);
  graphics.fillRect(px + size * 0.3, py + size * 0.26, size * 0.4, size * 0.46);
  graphics.fillStyle(GOLD, 1);
  graphics.fillRect(px + size * 0.47, py + size * 0.34, size * 0.06, size * 0.26);
  graphics.fillRect(px + size * 0.4, py + size * 0.42, size * 0.2, size * 0.06);
}

export function paintBench(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  shadow(graphics, px + size * 0.52, py + size * 0.72, size * 0.96, size * 0.16);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.02, py + size * 0.38, size * 0.96, size * 0.3);
  graphics.fillStyle(WOOD, 1);
  graphics.fillRect(px + size * 0.04, py + size * 0.4, size * 0.92, size * 0.18);
}

export function paintCandles(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  graphics.fillStyle(FLAME, 0.16);
  graphics.fillCircle(px + size * 0.5, py + size * 0.5, size * 0.42);
  for (const [dx, dy, tall] of [
    [0.4, 0.55, 0.22],
    [0.56, 0.5, 0.3],
    [0.62, 0.62, 0.18],
  ] as const) {
    const x = px + size * dx;
    const y = py + size * dy;
    graphics.fillStyle(WAX, 1);
    graphics.fillRect(x - size * 0.04, y - size * tall * 0.5, size * 0.08, size * tall * 0.5);
    graphics.fillStyle(FLAME, 1);
    graphics.fillEllipse(x, y - size * tall * 0.55, size * 0.07, size * 0.11);
    graphics.fillStyle(FLAME_CORE, 1);
    graphics.fillEllipse(x, y - size * tall * 0.52, size * 0.03, size * 0.05);
  }
}

export function paintBrazier(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  const cx = px + size / 2;
  const cy = py + size * 0.55;
  graphics.fillStyle(FLAME, 0.18);
  graphics.fillCircle(cx, cy, size * 0.6);
  shadow(graphics, cx + size * 0.04, cy + size * 0.22, size * 0.6, size * 0.16);
  graphics.fillStyle(IRON, 1);
  graphics.fillCircle(cx, cy, size * 0.3);
  graphics.fillStyle(0x2a1d14, 1);
  graphics.fillCircle(cx, cy, size * 0.22);
  graphics.fillStyle(FLAME, 1);
  graphics.fillCircle(cx, cy, size * 0.16);
  graphics.fillStyle(FLAME_CORE, 1);
  graphics.fillCircle(cx, cy, size * 0.08);
}

export function paintWindow(graphics: Graphics, spot: PropSpot) {
  const { px, py, size } = spot;
  graphics.fillStyle(DAYLIGHT, 0.14);
  graphics.fillRect(px + size * 0.2, py + size * 0.85, size * 0.6, size * 0.7);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.22, py + size * 0.66, size * 0.56, size * 0.22);
  graphics.fillStyle(GLASS, 1);
  graphics.fillRect(px + size * 0.26, py + size * 0.7, size * 0.48, size * 0.14);
  graphics.fillStyle(WOOD_DARK, 1);
  graphics.fillRect(px + size * 0.48, py + size * 0.7, size * 0.04, size * 0.14);
}
