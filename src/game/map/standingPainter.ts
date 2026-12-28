import type Phaser from 'phaser';
import type { MapStyle, Tile } from '../../core/map/battleMap.ts';
import { hash } from '../../core/noise.ts';
import { type Palette, shade } from './mapPalettes.ts';

export type WallLook = 'bricks' | 'rock' | 'timbered' | 'boulders' | 'trees';

export const WALL_LOOKS: Readonly<Record<MapStyle, WallLook>> = {
  plains: 'boulders',
  forest: 'trees',
  rocks: 'boulders',
  desert: 'boulders',
  snow: 'boulders',
  swamp: 'trees',
  cave: 'rock',
  mine: 'timbered',
  dungeon: 'bricks',
  castle: 'bricks',
  town: 'bricks',
};

export const GRASSY_STYLES: readonly MapStyle[] = ['plains', 'forest', 'swamp'];

const GROUND_SHADOW = 0x000000;
const GROUND_SHADOW_ALPHA = 0.22;
const TIMBER = 0x7a5530;
const TIMBER_DARK = 0x4e3420;

export function standsOnGround(look: WallLook): boolean {
  return look === 'boulders' || look === 'trees';
}

function groundShadow(
  graphics: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  width: number,
  height: number,
) {
  graphics.fillStyle(GROUND_SHADOW, GROUND_SHADOW_ALPHA);
  graphics.fillEllipse(cx, cy, width, height);
}

export function paintTree(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const cx = px + size * (0.5 + (hash(tile.x, tile.y, 80) - 0.5) * 0.12);
  const radius = size * (0.4 + hash(tile.x, tile.y, 81) * 0.1);
  const cy = py + size * 0.42;
  groundShadow(graphics, cx + size * 0.06, py + size * 0.86, size * 0.8, size * 0.3);
  graphics.fillStyle(palette.wallFace, 1);
  graphics.fillRect(cx - size * 0.07, py + size * 0.55, size * 0.14, size * 0.32);
  const leaves = shade(palette.wallTop, (hash(tile.x, tile.y, 82) - 0.5) * 0.25);
  graphics.fillStyle(shade(leaves, -0.25), 1);
  graphics.fillCircle(cx - radius * 0.45, cy + radius * 0.25, radius * 0.7);
  graphics.fillCircle(cx + radius * 0.45, cy + radius * 0.25, radius * 0.7);
  graphics.fillStyle(leaves, 1);
  graphics.fillCircle(cx, cy, radius);
  graphics.fillStyle(palette.wallEdge, 0.45);
  graphics.fillCircle(cx - radius * 0.3, cy - radius * 0.3, radius * 0.42);
}

export function paintBoulder(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const stones = hash(tile.x, tile.y, 90) < 0.5 ? 1 : 2;
  groundShadow(graphics, px + size * 0.55, py + size * 0.82, size * 0.9, size * 0.32);
  for (let stone = 0; stone < stones; stone += 1) {
    const scale = stones === 1 ? 1 : stone === 0 ? 0.8 : 0.55;
    const cx =
      px +
      size * (stones === 1 ? 0.5 : stone === 0 ? 0.42 : 0.72) +
      (hash(tile.x, tile.y, 91 + stone) - 0.5) * size * 0.1;
    const cy = py + size * (stones === 1 ? 0.55 : stone === 0 ? 0.5 : 0.68);
    const width = size * 0.86 * scale;
    const height = size * 0.7 * scale;
    graphics.fillStyle(palette.wallFace, 1);
    graphics.fillEllipse(cx, cy + height * 0.08, width, height);
    graphics.fillStyle(shade(palette.wallTop, (hash(tile.x, tile.y, 93 + stone) - 0.5) * 0.2), 1);
    graphics.fillEllipse(cx, cy - height * 0.06, width * 0.92, height * 0.8);
    graphics.fillStyle(palette.wallEdge, 0.55);
    graphics.fillEllipse(cx - width * 0.18, cy - height * 0.22, width * 0.34, height * 0.22);
  }
}

export function paintRockEdges(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  open: { readonly left: boolean; readonly right: boolean; readonly up: boolean },
  tile: Tile,
  px: number,
  py: number,
  size: number,
  topHeight: number,
) {
  graphics.fillStyle(palette.wallTop, 1);
  const lump = size * 0.18;
  for (let index = 0; index < 2; index += 1) {
    const along = 0.25 + index * 0.5 + (hash(tile.x, tile.y, 100 + index) - 0.5) * 0.2;
    if (open.left) {
      graphics.fillCircle(px, py + topHeight * along, lump);
    }
    if (open.right) {
      graphics.fillCircle(px + size, py + topHeight * along, lump);
    }
    if (open.up) {
      graphics.fillCircle(px + size * along, py, lump);
    }
  }
}

export function paintRockFace(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  tile: Tile,
  px: number,
  py: number,
  size: number,
  faceTop: number,
) {
  graphics.fillStyle(palette.wallFace, 1);
  graphics.fillRect(px, faceTop, size, py + size - faceTop);
  graphics.lineStyle(Math.max(1, size * 0.03), palette.mortar, 0.7);
  for (let crack = 0; crack < 3; crack += 1) {
    const x = px + size * (0.15 + hash(tile.x, tile.y, 110 + crack) * 0.7);
    const length = (py + size - faceTop) * (0.4 + hash(tile.x, tile.y, 113 + crack) * 0.5);
    graphics.lineBetween(x, faceTop + size * 0.02, x + size * 0.04, faceTop + length);
  }
  graphics.fillStyle(palette.wallTop, 1);
  for (let lump = 0; lump < 3; lump += 1) {
    graphics.fillCircle(
      px + size * (lump / 2),
      faceTop,
      size * (0.08 + hash(tile.x, tile.y, 116 + lump) * 0.06),
    );
  }
}

export function paintTimber(
  graphics: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
  size: number,
  faceTop: number,
) {
  const post = size * 0.12;
  const bottom = py + size;
  graphics.fillStyle(TIMBER, 1);
  graphics.fillRect(px + size * 0.04, faceTop, post, bottom - faceTop);
  graphics.fillRect(px + size * 0.84, faceTop, post, bottom - faceTop);
  graphics.fillRect(px, faceTop, size, post * 0.8);
  graphics.lineStyle(Math.max(1, size * 0.025), TIMBER_DARK, 1);
  graphics.lineBetween(px, faceTop + post * 0.8, px + size, faceTop + post * 0.8);
  graphics.lineBetween(px + size * 0.04 + post, faceTop, px + size * 0.04 + post, bottom);
  graphics.lineBetween(px + size * 0.84 + post, faceTop, px + size * 0.84 + post, bottom);
}

export function paintGrassBlades(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const blade = size * 0.08;
  graphics.lineStyle(Math.max(1, size * 0.025), palette.speckDark, 0.8);
  for (let tuft = 0; tuft < 3; tuft += 1) {
    const tx = px + (0.1 + hash(tile.x, tile.y, 120 + tuft) * 0.8) * size;
    const ty = py + (0.2 + hash(tile.x, tile.y, 125 + tuft) * 0.7) * size;
    graphics.lineBetween(tx, ty, tx - blade * 0.5, ty - blade);
    graphics.lineBetween(tx, ty, tx + blade * 0.5, ty - blade);
  }
}
