import type Phaser from 'phaser';
import type { MapStyle, Tile } from '../../core/map/battleMap.ts';
import { hash } from '../../core/noise.ts';
import { type Palette, shade } from './mapPalettes.ts';

type RoughLook = 'tallGrass' | 'mud' | 'rubble' | 'drift' | 'ripples';

export const ROUGH_LOOKS: Readonly<Record<MapStyle, RoughLook>> = {
  plains: 'tallGrass',
  forest: 'tallGrass',
  rocks: 'rubble',
  desert: 'ripples',
  snow: 'drift',
  swamp: 'mud',
  cave: 'rubble',
  mine: 'rubble',
  dungeon: 'rubble',
  castle: 'rubble',
  town: 'rubble',
};

const STONE_SHADOW = 0x000000;
const BANK_INSET = 0.07;
const WATER_INSET = 0.13;
const SIDES = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
] as const;

export function paintRoughGround(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  look: RoughLook,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const roll = (salt: number) => hash(tile.x, tile.y, salt);
  switch (look) {
    case 'tallGrass':
      graphics.fillStyle(shade(palette.floor, -0.12 + (roll(140) - 0.5) * 0.08), 1);
      graphics.fillRect(px, py, size, size);
      return;
    case 'mud':
      graphics.fillStyle(shade(palette.earth, (roll(141) - 0.5) * 0.1), 1);
      graphics.fillRect(px, py, size, size);
      graphics.fillStyle(palette.earthDark, 0.7);
      graphics.fillEllipse(
        px + size * (0.3 + roll(142) * 0.4),
        py + size * 0.55,
        size * 0.5,
        size * 0.28,
      );
      graphics.fillStyle(palette.waterFoam, 0.18);
      graphics.fillEllipse(
        px + size * (0.3 + roll(142) * 0.4),
        py + size * 0.5,
        size * 0.3,
        size * 0.1,
      );
      graphics.lineStyle(Math.max(1, size * 0.03), palette.grass, 1);
      for (let reed = 0; reed < 3; reed += 1) {
        const rx = px + size * (0.15 + roll(143 + reed) * 0.7);
        const ry = py + size * (0.4 + roll(146 + reed) * 0.5);
        graphics.lineBetween(rx, ry, rx + size * 0.03, ry - size * 0.3);
      }
      return;
    case 'rubble':
      graphics.fillStyle(shade(palette.floor, (roll(150) - 0.5) * 0.1), 1);
      graphics.fillRect(px, py, size, size);
      for (let stone = 0; stone < 5; stone += 1) {
        const sx = px + size * (0.12 + roll(151 + stone) * 0.76);
        const sy = py + size * (0.15 + roll(156 + stone) * 0.72);
        const width = size * (0.14 + roll(161 + stone) * 0.14);
        graphics.fillStyle(STONE_SHADOW, 0.25);
        graphics.fillEllipse(sx + width * 0.1, sy + width * 0.2, width, width * 0.6);
        graphics.fillStyle(shade(palette.pebble, (roll(166 + stone) - 0.5) * 0.35), 1);
        graphics.fillEllipse(sx, sy, width, width * 0.7);
      }
      return;
    case 'drift': {
      graphics.fillStyle(shade(palette.floor, -0.04), 1);
      graphics.fillRect(px, py, size, size);
      const mx = px + size * (0.45 + (roll(170) - 0.5) * 0.15);
      const my = py + size * (0.5 + (roll(171) - 0.5) * 0.15);
      graphics.fillStyle(shade(palette.floor, -0.14), 1);
      graphics.fillEllipse(mx + size * 0.06, my + size * 0.1, size * 0.95, size * 0.6);
      graphics.fillStyle(shade(palette.floor, 0.06), 1);
      graphics.fillEllipse(mx, my, size * 0.9, size * 0.55);
      graphics.fillStyle(0xffffff, 0.8);
      graphics.fillEllipse(mx - size * 0.12, my - size * 0.1, size * 0.4, size * 0.18);
      return;
    }
    case 'ripples':
      graphics.fillStyle(shade(palette.floor, -0.04), 1);
      graphics.fillRect(px, py, size, size);
      graphics.lineStyle(Math.max(1, size * 0.04), shade(palette.floor, -0.16), 1);
      for (let ripple = 0; ripple < 3; ripple += 1) {
        const ry = py + size * (0.22 + ripple * 0.28);
        const shift = (roll(175 + ripple) - 0.5) * size * 0.2;
        graphics.lineBetween(
          px + size * 0.12 + shift,
          ry + size * 0.04,
          px + size * 0.5 + shift,
          ry,
        );
        graphics.lineBetween(
          px + size * 0.5 + shift,
          ry,
          px + size * 0.88 + shift,
          ry + size * 0.04,
        );
      }
      return;
  }
}

export function paintTallGrass(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const colours = [palette.grassDark, palette.grass, palette.speckLight];
  for (let clump = 0; clump < 4; clump += 1) {
    const cx = px + size * (0.15 + (clump % 2) * 0.5 + hash(tile.x, tile.y, 180 + clump) * 0.25);
    const cy =
      py + size * (0.45 + Math.floor(clump / 2) * 0.45 + hash(tile.x, tile.y, 184 + clump) * 0.1);
    for (let blade = 0; blade < 5; blade += 1) {
      const lean =
        (blade - 2) * 0.09 + (hash(tile.x, tile.y, 188 + clump * 5 + blade) - 0.5) * 0.08;
      const height = size * (0.28 + hash(tile.x, tile.y, 210 + clump * 5 + blade) * 0.14);
      graphics.lineStyle(
        Math.max(1, size * 0.035),
        colours[blade % colours.length] ?? palette.grass,
        1,
      );
      graphics.lineBetween(cx, cy, cx + lean * size, cy - height);
    }
  }
}

export function paintWaterShape(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  isWater: (dx: number, dy: number) => boolean,
  colour: number,
  px: number,
  py: number,
  size: number,
) {
  const land = SIDES.map(({ dx, dy }) => !isWater(dx, dy));
  const [up = false, right = false, down = false, left = false] = land;
  const paint = (inset: number, fill: number) => {
    const radius = inset * 2.2;
    const x = px + (left ? inset : 0);
    const y = py + (up ? inset : 0);
    const width = size - (left ? inset : 0) - (right ? inset : 0);
    const height = size - (up ? inset : 0) - (down ? inset : 0);
    graphics.fillStyle(fill, 1);
    graphics.fillRoundedRect(x, y, width, height, {
      tl: up && left ? radius : 0,
      tr: up && right ? radius : 0,
      bl: down && left ? radius : 0,
      br: down && right ? radius : 0,
    });
  };
  paint(size * BANK_INSET, palette.earthDark);
  paint(size * WATER_INSET, colour);
  graphics.fillStyle(palette.waterFoam, 0.25);
  const rim = size * 0.05;
  const inset = size * WATER_INSET;
  if (up) {
    graphics.fillRect(
      px + (left ? inset * 2 : 0),
      py + inset,
      size - (left ? inset * 2 : 0) - (right ? inset * 2 : 0),
      rim,
    );
  }
  if (left) {
    graphics.fillRect(
      px + inset,
      py + (up ? inset * 2 : 0),
      rim,
      size - (up ? inset * 2 : 0) - (down ? inset * 2 : 0),
    );
  }
}

export function paintReflection(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  if (hash(tile.x, tile.y, 240) > 0.45) {
    return;
  }
  graphics.lineStyle(Math.max(1, size * 0.05), palette.waterWave, 0.16);
  const start = 0.2 + hash(tile.x, tile.y, 241) * 0.4;
  graphics.lineBetween(
    px + size * start,
    py + size * 0.75,
    px + size * (start + 0.3),
    py + size * 0.25,
  );
}
