import type Phaser from 'phaser';
import {
  type BattleMap,
  canWalk,
  type Terrain,
  type Tile,
  terrainAt,
} from '../../core/map/battleMap.ts';
import { type PropKind, propFooting, propsByTile } from '../../core/map/props.ts';
import { hash } from '../../core/noise.ts';
import { paintDecor, paintTorch } from './decorPainter.ts';
import {
  paintReflection,
  paintRoughGround,
  paintTallGrass,
  paintWaterShape,
  ROUGH_LOOKS,
} from './groundPainter.ts';
import { PALETTES, type Palette, shade } from './mapPalettes.ts';
import { paintProp } from './propPainter.ts';
import {
  GRASSY_STYLES,
  paintBoulder,
  paintGrassBlades,
  paintRockEdges,
  paintRockFace,
  paintTimber,
  paintTree,
  standsOnGround,
  WALL_LOOKS,
  type WallLook,
} from './standingPainter.ts';

export interface TileLayout {
  readonly size: number;
  readonly left: number;
  readonly top: number;
}

const WALL_SHADOW = 0x000000;
const DOOR_WOOD = 0x9b6a38;
const DOOR_PLANK = 0x7b5129;
const DOOR_FRAME = 0x3e2a17;
const DOOR_HANDLE = 0xf2d27a;
const SHADE_SPREAD = 0.06;
const WALL_TOP_SHARE = 0.32;
const SHADOW_SHARE = 0.22;
const SHADOW_ALPHA = 0.28;
const WAVE_SPEED = 0.0016;
const WAVES_PER_TILE = 2;

function terrainOf(map: BattleMap, x: number, y: number): Terrain | null {
  return terrainAt(map, { x, y });
}

function paintFloor(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  grassy: boolean,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const variation = (hash(tile.x, tile.y, 1) - 0.5) * 2 * SHADE_SPREAD;
  graphics.fillStyle(shade(palette.floor, variation), 1);
  graphics.fillRect(px, py, size, size);
  if (grassy) {
    paintGrassBlades(graphics, palette, tile, px, py, size);
    return;
  }
  for (let speck = 0; speck < 3; speck += 1) {
    const sx = px + hash(tile.x, tile.y, 10 + speck) * size;
    const sy = py + hash(tile.x, tile.y, 20 + speck) * size;
    graphics.fillStyle(speck % 2 === 0 ? palette.speckDark : palette.speckLight, 0.7);
    graphics.fillCircle(sx, sy, Math.max(0.6, size * 0.035));
  }
}

function paintWall(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  look: WallLook,
  map: BattleMap,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const openBelow = terrainOf(map, tile.x, tile.y + 1) !== 'wall';
  const topHeight = openBelow ? size * (1 - WALL_TOP_SHARE) : size;
  graphics.fillStyle(shade(palette.wallTop, (hash(tile.x, tile.y, 2) - 0.5) * 0.12), 1);
  graphics.fillRect(px, py, size, topHeight);
  if (look !== 'bricks') {
    for (let knob = 0; knob < 2; knob += 1) {
      graphics.fillStyle(shade(palette.wallTop, knob === 0 ? 0.35 : -0.3), 1);
      graphics.fillCircle(
        px + size * (0.2 + hash(tile.x, tile.y, 130 + knob) * 0.6),
        py + topHeight * (0.2 + hash(tile.x, tile.y, 132 + knob) * 0.6),
        size * (0.1 + hash(tile.x, tile.y, 134 + knob) * 0.08),
      );
    }
    if (openBelow) {
      paintRockFace(graphics, palette, tile, px, py, size, py + topHeight);
      if (look === 'timbered') {
        paintTimber(graphics, px, py, size, py + topHeight);
      }
    }
    return;
  }
  if (openBelow) {
    graphics.fillStyle(palette.wallFace, 1);
    graphics.fillRect(px, py + topHeight, size, size - topHeight);
    graphics.lineStyle(Math.max(1, size * 0.03), palette.mortar, 0.8);
    const brick = size / 2;
    const offset = tile.x % 2 === 0 ? 0 : brick / 2;
    graphics.lineBetween(px, py + topHeight, px + size, py + topHeight);
    for (let bx = px - offset; bx < px + size; bx += brick) {
      if (bx > px) {
        graphics.lineBetween(bx, py + topHeight, bx, py + size);
      }
    }
  }
  graphics.lineStyle(Math.max(1, size * 0.04), palette.wallEdge, 0.55);
  if (terrainOf(map, tile.x, tile.y - 1) !== 'wall') {
    graphics.lineBetween(px, py + 0.5, px + size, py + 0.5);
  }
  if (terrainOf(map, tile.x - 1, tile.y) !== 'wall') {
    graphics.lineBetween(px + 0.5, py, px + 0.5, py + topHeight);
  }
  if (terrainOf(map, tile.x + 1, tile.y) !== 'wall') {
    graphics.lineBetween(px + size - 0.5, py, px + size - 0.5, py + topHeight);
  }
}

function paintStanding(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  look: WallLook,
  map: BattleMap,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  if (look === 'trees') {
    paintTree(graphics, palette, tile, px, py, size);
    return;
  }
  if (look === 'boulders') {
    paintBoulder(graphics, palette, tile, px, py, size);
    return;
  }
  if (look === 'bricks') {
    return;
  }
  const openBelow = terrainOf(map, tile.x, tile.y + 1) !== 'wall';
  const opens = (x: number, y: number) => {
    const next = terrainOf(map, x, y);
    return next !== null && next !== 'wall';
  };
  const open = {
    left: opens(tile.x - 1, tile.y),
    right: opens(tile.x + 1, tile.y),
    up: opens(tile.x, tile.y - 1),
  };
  const topHeight = openBelow ? size * (1 - WALL_TOP_SHARE) : size;
  paintRockEdges(graphics, palette, open, tile, px, py, size, topHeight);
}

function paintDoor(graphics: Phaser.GameObjects.Graphics, px: number, py: number, size: number) {
  const inset = size * 0.12;
  graphics.fillStyle(DOOR_FRAME, 1);
  graphics.fillRect(px, py, size, size);
  graphics.fillStyle(DOOR_WOOD, 1);
  graphics.fillRect(px + inset, py + inset, size - inset * 2, size - inset * 2);
  graphics.lineStyle(Math.max(1, size * 0.04), DOOR_PLANK, 1);
  for (let plank = 1; plank < 3; plank += 1) {
    const x = px + inset + ((size - inset * 2) * plank) / 3;
    graphics.lineBetween(x, py + inset, x, py + size - inset);
  }
  graphics.fillStyle(DOOR_HANDLE, 1);
  graphics.fillCircle(px + size * 0.68, py + size * 0.52, Math.max(1, size * 0.06));
}

function paintWaterBase(
  graphics: Phaser.GameObjects.Graphics,
  palette: Palette,
  grassy: boolean,
  map: BattleMap,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const isWater = (dx: number, dy: number) => {
    const next = terrainOf(map, tile.x + dx, tile.y + dy);
    return next === null || next === 'water';
  };
  const inland = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ].every(([dx = 0, dy = 0]) => isWater(dx, dy));
  paintFloor(graphics, palette, grassy, tile, px, py, size);
  paintWaterShape(
    graphics,
    palette,
    isWater,
    inland ? palette.waterDeep : palette.waterShallow,
    px,
    py,
    size,
  );
}

function groundUnderProps(map: BattleMap, props: ReadonlyMap<number, PropKind>): BattleMap {
  if (props.size === 0) {
    return map;
  }
  const tiles = [...map.tiles]
    .map((code, index) => {
      const kind = props.get(index);
      return kind && kind !== 'roof' && propFooting(kind) === 'standing' ? '.' : code;
    })
    .join('');
  return { ...map, tiles };
}

export function paintTerrain(
  graphics: Phaser.GameObjects.Graphics,
  placed: BattleMap,
  layout: TileLayout,
): void {
  const { size, left, top } = layout;
  const props = propsByTile(placed);
  const map = groundUnderProps(placed, props);
  const propOf = (x: number, y: number) =>
    x < 0 || y < 0 || x >= map.width || y >= map.height ? undefined : props.get(y * map.width + x);
  const palette = PALETTES[map.style];
  const look = WALL_LOOKS[map.style];
  const grassy = GRASSY_STYLES.includes(map.style);
  const onGround = standsOnGround(look);
  const rough = ROUGH_LOOKS[map.style];
  graphics.clear();
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y };
      const px = left + x * size;
      const py = top + y * size;
      const here = terrainOf(map, x, y);
      switch (here) {
        case 'wall':
          if (onGround) {
            paintFloor(graphics, palette, grassy, tile, px, py, size);
          } else {
            paintWall(graphics, palette, look, map, tile, px, py, size);
          }
          break;
        case 'water':
          paintWaterBase(graphics, palette, grassy, map, tile, px, py, size);
          paintReflection(graphics, palette, tile, px, py, size);
          break;
        case 'difficult':
          paintRoughGround(graphics, palette, rough, tile, px, py, size);
          break;
        case 'door':
          paintDoor(graphics, px, py, size);
          break;
        default:
          paintFloor(graphics, palette, grassy, tile, px, py, size);
      }
      if (!onGround && here !== 'wall' && here !== 'water' && terrainOf(map, x, y - 1) === 'wall') {
        graphics.fillStyle(WALL_SHADOW, SHADOW_ALPHA);
        graphics.fillRect(px, py, size, size * SHADOW_SHARE);
      }
    }
  }
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y };
      const px = left + x * size;
      const py = top + y * size;
      const prop = propOf(x, y);
      const spot = {
        palette,
        style: map.style,
        tile,
        px,
        py,
        size,
        near: (dx: number, dy: number) => propOf(x + dx, y + dy),
      };
      if (prop === 'roof') {
        paintProp(graphics, prop, spot);
        continue;
      }
      switch (terrainOf(map, x, y)) {
        case 'wall': {
          paintStanding(graphics, palette, look, map, tile, px, py, size);
          const below = terrainOf(map, x, y + 1);
          if (prop) {
            paintProp(graphics, prop, spot);
          } else if (!onGround && below !== null && below !== 'wall') {
            paintTorch(graphics, map.style, tile, px, py, size, py + size * (1 - WALL_TOP_SHARE));
          }
          break;
        }
        case 'floor':
          if (prop) {
            paintProp(graphics, prop, spot);
          } else {
            paintDecor(graphics, map.style, tile, px, py, size);
          }
          break;
        case 'difficult':
          if (rough === 'tallGrass') {
            paintTallGrass(graphics, palette, tile, px, py, size);
          }
          if (prop) {
            paintProp(graphics, prop, spot);
          }
          break;
        default:
          break;
      }
    }
  }
}

export function paintWater(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  layout: TileLayout,
  time: number,
  screen: { readonly width: number; readonly height: number },
): void {
  const { size, left, top } = layout;
  const palette = PALETTES[map.style];
  graphics.clear();
  const fromX = Math.max(0, Math.floor(-left / size));
  const toX = Math.min(map.width, Math.ceil((screen.width - left) / size));
  const fromY = Math.max(0, Math.floor(-top / size));
  const toY = Math.min(map.height, Math.ceil((screen.height - top) / size));
  for (let y = fromY; y < toY; y += 1) {
    for (let x = fromX; x < toX; x += 1) {
      if (terrainOf(map, x, y) !== 'water') {
        continue;
      }
      const px = left + x * size;
      const py = top + y * size;
      for (let wave = 0; wave < WAVES_PER_TILE; wave += 1) {
        const phase = time * WAVE_SPEED + hash(x, y, 70 + wave) * Math.PI * 2;
        const wy = py + size * (0.3 + wave * 0.4) + Math.sin(phase) * size * 0.06;
        const wx = px + size * (0.2 + 0.1 * Math.cos(phase));
        graphics.lineStyle(
          Math.max(1, size * 0.05),
          palette.waterWave,
          0.35 + 0.25 * Math.sin(phase) ** 2,
        );
        graphics.lineBetween(wx, wy, wx + size * 0.45, wy);
      }
    }
  }
}

const GRID_COLOR = 0xffffff;
const GRID_ALPHA = 0.06;

export function paintGrid(
  target: Phaser.GameObjects.Graphics,
  shown: BattleMap,
  layout: TileLayout,
): void {
  const { size, left, top } = layout;
  const walks = (x: number, y: number) => canWalk(terrainAt(shown, { x, y }));
  target.lineStyle(1, GRID_COLOR, GRID_ALPHA);
  for (let y = 0; y <= shown.height; y += 1) {
    for (let x = 0; x <= shown.width; x += 1) {
      const px = left + x * size;
      const py = top + y * size;
      if (walks(x, y) || walks(x, y - 1)) {
        target.lineBetween(px, py, px + size, py);
      }
      if (walks(x, y) || walks(x - 1, y)) {
        target.lineBetween(px, py, px, py + size);
      }
    }
  }
}
