import type Phaser from 'phaser';
import { type BattleMap, facingStep, type Tile, terrainAt } from '../../core/map/battleMap.ts';
import { type PropKind, propFooting, propsByTile } from '../../core/map/props.ts';
import { hash } from '../../core/noise.ts';
import type { WindowDaylight } from '../../core/world/sun.ts';
import {
  ART_FLOORS,
  ART_PIXELS_PER_SQUARE,
  type ArtPiece,
  artTextureKey,
  BOULDER_PIECES,
  OUTDOOR_PROP_ART,
  PROP_ART,
  ROOF_PIECE,
  ROOF_TINTS,
  STALL_PIECES,
  STONE_PIECES,
  STONE_TINTS,
  THATCH_PIECE,
  THATCHED,
  TREE_PIECES,
  tileFrame,
} from './artKit.ts';
import { paintDecorLayer } from './decorArt.ts';
import { hasTorch } from './decorPainter.ts';
import { paintFloorDecals } from './floorDecals.ts';
import { paintFloorZones } from './floorZones.ts';
import { MIDDAY } from './lightPainter.ts';
import { PALETTES } from './mapPalettes.ts';
import { deepTiles, runsOf, solidAt, type TileRun } from './mapShape.ts';
import { FACING_ANGLES, mountedFacing } from './mounting.ts';
import { paintProp } from './propPainter.ts';
import type { TileLayout } from './terrainPainter.ts';
import { paintWaterArt } from './waterPainter.ts';

const WALL_FILL = 0x1f2128;
const WALL_EDGE = 0x0b0c10;
const WALL_STONE = 0x6b655d;
const WALL_STONE_LIGHT = 0x8a847a;
const WALL_BAND = 0.42;
const ROCK = 0x4d4849;
const ROCK_DARK = 0x433e40;
const ROCK_LIGHT = 0x6a6466;
const ROCK_LIGHT_ALPHA = 0.35;
const ROCK_STONES = 3;
const ROCK_RADIUS = 0.34;
const ROCK_SPREAD = 0.26;
const ROCK_JITTER = 0.6;
const ROCK_SHADOW_ALPHA = 0.18;
const ROCK_SHADOW_SHIFT = 0.08;
const ROCK_SHADOW_GROWTH = 0.22;
const SHADOW = 0x000000;
const SHADOW_STEPS = 6;
const SHADOW_DEPTH = 0.42;
const SHADOW_ALPHA = 0.07;
const EDGE_SHARE = 0.1;
const DROP_SHARE = 0.07;
const DROP_ALPHA = 0.4;
const TILT_DEGREES = 9;
const RUG_INSET = 0.12;
const RUN_SHARE = 0.94;
const SEAMLESS = 1.02;
const SLATE = 0xffffff;
const THATCH_TINT = 0xc9b48c;
const DRAWN_ELSEWHERE: readonly PropKind[] = ['roof', 'path', 'rug', 'planks', 'obstacle'];
const STAND_JITTER = 0.25;
const BRIDGE_OVERHANG = 0.5;
const BRIDGE_RAILS = 0.9;
const RUN_DEPTH: Partial<Readonly<Record<PropKind, number>>> = { bench: 0.42, altar: 0 };
const MOUNT_SHARE = 0.32;
const TILTED: readonly PropKind[] = ['barrel', 'crate', 'bones', 'flowers'];
const SIDES = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
] as const;
const CORNERS = [
  { dx: -1, dy: -1 },
  { dx: 1, dy: -1 },
  { dx: 1, dy: 1 },
  { dx: -1, dy: 1 },
] as const;

interface ArtCanvas {
  readonly scene: Phaser.Scene;
  readonly target: Phaser.GameObjects.RenderTexture;
  readonly layout: TileLayout;
}

function hasTexture(scene: Phaser.Scene, piece: ArtPiece): boolean {
  return scene.textures.exists(artTextureKey(piece));
}

const DOOR_HINGE = 0.42;
const DOOR_LEAF_OUT = 0.3;

function stampPiece(
  canvas: ArtCanvas,
  piece: ArtPiece,
  x: number,
  y: number,
  config: Phaser.Types.Textures.StampConfig = {},
) {
  if (!hasTexture(canvas.scene, piece)) {
    return;
  }
  const scale = canvas.layout.size / ART_PIXELS_PER_SQUARE;
  const drop = canvas.layout.size * DROP_SHARE;
  canvas.target.stamp(artTextureKey(piece), undefined, x + drop * 0.5, y + drop, {
    scale,
    ...config,
    tint: SHADOW,
    alpha: DROP_ALPHA,
  });
  canvas.target.stamp(artTextureKey(piece), undefined, x, y, { scale, ...config });
}

function centreOf(layout: TileLayout, tile: Tile): { x: number; y: number } {
  return {
    x: layout.left + (tile.x + 0.5) * layout.size,
    y: layout.top + (tile.y + 0.5) * layout.size,
  };
}

function paintFloor(canvas: ArtCanvas, map: BattleMap) {
  const { scene, target, layout } = canvas;
  const floor = ART_FLOORS[map.style];
  if (!floor || !hasTexture(scene, floor.piece)) {
    return;
  }
  const scale = layout.size / ART_PIXELS_PER_SQUARE;
  const frame = scene.textures.getFrame(artTextureKey(floor.piece));
  const step = frame.width * scale;
  const width = map.width * layout.size;
  const height = map.height * layout.size;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      target.stamp(artTextureKey(floor.piece), undefined, layout.left + x, layout.top + y, {
        scale,
        originX: 0,
        originY: 0,
        tint: floor.tint,
      });
    }
  }
  target.clear(layout.left + width, 0, layout.size * 2, target.height);
  target.clear(0, layout.top + height, target.width, layout.size * 2);
}

function clearRuns(
  target: Phaser.GameObjects.RenderTexture,
  runs: readonly TileRun[],
  layout: TileLayout,
) {
  for (const run of runs) {
    target.clear(
      layout.left + run.x * layout.size,
      layout.top + run.y * layout.size,
      run.length * layout.size,
      layout.size,
    );
  }
}

function paintWalls(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  layout: TileLayout,
  deep: readonly boolean[],
) {
  const props = propsByTile(map);
  const { size, left, top } = layout;
  const walls = ART_FLOORS[map.style]?.walls ?? 'built';
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (walls !== 'built' || solidAt(map, props, x, y)) {
        continue;
      }
      for (const { dx, dy } of SIDES) {
        if (!solidAt(map, props, x + dx, y + dy)) {
          continue;
        }
        for (let step = 0; step < SHADOW_STEPS; step += 1) {
          const depth = (size * SHADOW_DEPTH * (step + 1)) / SHADOW_STEPS;
          const px = left + x * size + (dx === 1 ? size - depth : 0);
          const py = top + y * size + (dy === 1 ? size - depth : 0);
          graphics.fillStyle(SHADOW, SHADOW_ALPHA);
          graphics.fillRect(px, py, dx === 0 ? size : depth, dy === 0 ? size : depth);
        }
      }
    }
  }
  if (walls === 'rock') {
    paintRock(graphics, map, layout, props, deep);
    return;
  }
  if (walls !== 'built') {
    return;
  }
  const edge = size * EDGE_SHARE;
  const outdoors = ART_FLOORS[map.style]?.outdoors ?? false;
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (!solidAt(map, props, x, y) || deep[y * map.width + x]) {
        continue;
      }
      const px = left + x * size;
      const py = top + y * size;
      const open = (dx: number, dy: number) => {
        const nx = x + dx;
        const ny = y + dy;
        return terrainAt(map, { x: nx, y: ny }) !== null && !solidAt(map, props, nx, ny);
      };
      if (!outdoors) {
        graphics.fillStyle(WALL_FILL, 1);
        graphics.fillRect(px, py, size, size);
      }
      const band = size * WALL_BAND;
      const strips = SIDES.filter(({ dx, dy }) => open(dx, dy)).map(({ dx, dy }) => ({
        x: dx === 1 ? px + size - band : px,
        y: dy === 1 ? py + size - band : py,
        width: dx === 0 ? size : band,
        height: dy === 0 ? size : band,
      }));
      if (strips.length === 0) {
        const corner = CORNERS.find(({ dx, dy }) => open(dx, dy));
        if (corner) {
          strips.push({
            x: corner.dx === 1 ? px + size - band : px,
            y: corner.dy === 1 ? py + size - band : py,
            width: band,
            height: band,
          });
        }
      }
      graphics.fillStyle(WALL_EDGE, 1);
      for (const strip of strips) {
        graphics.fillRect(
          strip.x - edge * 0.5,
          strip.y - edge * 0.5,
          strip.width + edge,
          strip.height + edge,
        );
      }
      for (const strip of strips) {
        graphics.fillStyle(WALL_STONE, 1);
        graphics.fillRect(strip.x, strip.y, strip.width, strip.height);
        graphics.fillStyle(WALL_STONE_LIGHT, 0.6);
        graphics.fillRect(strip.x, strip.y, strip.width, Math.min(strip.height, band * 0.3));
      }
    }
  }
}

function paintRock(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  layout: TileLayout,
  props: ReadonlyMap<number, PropKind>,
  deep: readonly boolean[],
) {
  const { size, left, top } = layout;
  const stones: { x: number; y: number; radius: number; light: number }[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (!solidAt(map, props, x, y) || deep[y * map.width + x]) {
        continue;
      }
      for (let stone = 0; stone < ROCK_STONES; stone += 1) {
        const roll = (salt: number) => hash(x, y, 320 + stone * 7 + salt);
        stones.push({
          x: left + (x + 0.5 + (roll(1) - 0.5) * ROCK_JITTER) * size,
          y: top + (y + 0.5 + (roll(2) - 0.5) * ROCK_JITTER) * size,
          radius: size * (ROCK_RADIUS + roll(3) * ROCK_SPREAD),
          light: roll(4),
        });
      }
    }
  }
  graphics.fillStyle(SHADOW, ROCK_SHADOW_ALPHA);
  for (const stone of stones) {
    graphics.fillCircle(
      stone.x + size * ROCK_SHADOW_SHIFT,
      stone.y + size * ROCK_SHADOW_SHIFT * 1.6,
      stone.radius + size * ROCK_SHADOW_GROWTH,
    );
  }
  graphics.fillStyle(WALL_EDGE, 1);
  for (const stone of stones) {
    graphics.fillCircle(stone.x, stone.y, stone.radius + size * EDGE_SHARE);
  }
  for (const stone of stones) {
    graphics.fillStyle(stone.light > 0.5 ? ROCK : ROCK_DARK, 1);
    graphics.fillCircle(stone.x, stone.y, stone.radius);
  }
  graphics.fillStyle(ROCK_LIGHT, ROCK_LIGHT_ALPHA);
  for (const stone of stones) {
    graphics.fillCircle(
      stone.x - stone.radius * 0.25,
      stone.y - stone.radius * 0.3,
      stone.radius * 0.45,
    );
  }
}

function paintPaths(canvas: ArtCanvas, map: BattleMap, props: ReadonlyMap<number, PropKind>) {
  const { scene, target, layout } = canvas;
  if (!hasTexture(scene, ART_FLOORS[map.style]?.path ?? 'floorStone')) {
    return;
  }
  const scale = (layout.size / ART_PIXELS_PER_SQUARE) * SEAMLESS;
  const path = ART_FLOORS[map.style]?.path ?? 'floorStone';
  for (const [index, kind] of props) {
    if (kind !== 'path') {
      continue;
    }
    const tile = { x: index % map.width, y: Math.floor(index / map.width) };
    const centre = centreOf(layout, tile);
    target.stamp(artTextureKey(path), tileFrame(scene, path, tile.x, tile.y), centre.x, centre.y, {
      scale,
    });
  }
}

function blocksOf(map: BattleMap, props: ReadonlyMap<number, PropKind>, wanted: PropKind) {
  const taken = new Set<number>();
  const blocks: { x: number; y: number; width: number; height: number }[] = [];
  const free = (x: number, y: number) =>
    x < map.width &&
    y < map.height &&
    props.get(y * map.width + x) === wanted &&
    !taken.has(y * map.width + x);
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (!free(x, y)) {
        continue;
      }
      let width = 1;
      while (free(x + width, y)) {
        width += 1;
      }
      let height = 1;
      while (
        Array.from({ length: width }, (_, step) => free(x + step, y + height)).every(Boolean)
      ) {
        height += 1;
      }
      for (let row = y; row < y + height; row += 1) {
        for (let column = x; column < x + width; column += 1) {
          taken.add(row * map.width + column);
        }
      }
      blocks.push({ x, y, width, height });
    }
  }
  return blocks;
}

function paintRoofs(canvas: ArtCanvas, map: BattleMap, props: ReadonlyMap<number, PropKind>) {
  const { scene, layout } = canvas;
  const thatched = THATCHED.includes(map.style);
  const roof = thatched ? THATCH_PIECE : ROOF_PIECE;
  if (!hasTexture(scene, roof)) {
    return;
  }
  const frame = scene.textures.getFrame(artTextureKey(roof));
  const outdoors = ART_FLOORS[map.style]?.outdoors;
  for (const block of blocksOf(map, props, 'roof')) {
    const tint = thatched
      ? THATCH_TINT
      : outdoors
        ? (ROOF_TINTS[(block.x * 7 + block.y * 13) % ROOF_TINTS.length] ?? THATCH_TINT)
        : SLATE;
    const across = block.width * layout.size;
    const down = block.height * layout.size;
    const upright = down > across;
    stampPiece(
      canvas,
      roof,
      layout.left + (block.x + block.width / 2) * layout.size,
      layout.top + (block.y + block.height / 2) * layout.size,
      {
        scaleX: (upright ? down : across) / frame.width,
        scaleY: (upright ? across : down) / frame.height,
        angle: upright ? 90 : 0,
        tint,
      },
    );
  }
}

function rugRuns(map: BattleMap, props: ReadonlyMap<number, PropKind>) {
  const seen = new Set<number>();
  const runs: { x: number; y: number; width: number; height: number }[] = [];
  for (const [index, kind] of props) {
    if (kind !== 'rug' || seen.has(index)) {
      continue;
    }
    const x = index % map.width;
    const y = Math.floor(index / map.width);
    let width = 1;
    while (props.get(y * map.width + x + width) === 'rug') {
      width += 1;
    }
    let height = 1;
    const rowIsRug = (row: number) =>
      Array.from({ length: width }, (_, step) => props.get(row * map.width + x + step)).every(
        (each) => each === 'rug',
      );
    while (y + height < map.height && rowIsRug(y + height)) {
      height += 1;
    }
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        seen.add(row * map.width + column);
      }
    }
    runs.push({ x, y, width, height });
  }
  return runs;
}

function paintRugs(canvas: ArtCanvas, map: BattleMap, props: ReadonlyMap<number, PropKind>) {
  const { scene, target, layout } = canvas;
  if (!hasTexture(scene, 'rug')) {
    return;
  }
  const frame = scene.textures.getFrame(artTextureKey('rug'));
  const inset = layout.size * RUG_INSET;
  for (const run of rugRuns(map, props)) {
    const across = run.width * layout.size - inset * 2;
    const down = run.height * layout.size - inset * 2;
    const upright = down > across;
    const long = upright ? down : across;
    const short = upright ? across : down;
    target.stamp(
      artTextureKey('rug'),
      undefined,
      layout.left + (run.x + run.width / 2) * layout.size,
      layout.top + (run.y + run.height / 2) * layout.size,
      {
        scaleX: long / frame.width,
        scaleY: short / frame.height,
        angle: upright ? 90 : 0,
      },
    );
  }
}

function doorAngle(map: BattleMap, tile: Tile): number {
  const above = terrainAt(map, { x: tile.x, y: tile.y - 1 });
  const below = terrainAt(map, { x: tile.x, y: tile.y + 1 });
  return above === 'wall' || below === 'wall' || above === 'door' || below === 'door' ? 90 : 0;
}

function openLeaf(map: BattleMap, tile: Tile): { x: number; y: number; angle: number } {
  const upright = doorAngle(map, tile) === 90;
  const along = upright ? { x: 0, y: 1 } : { x: 1, y: 0 };
  const next = terrainAt(map, { x: tile.x + along.x, y: tile.y + along.y });
  const side = next === 'door' ? -1 : 1;
  return {
    x: upright ? DOOR_LEAF_OUT : side * DOOR_HINGE,
    y: upright ? side * DOOR_HINGE : DOOR_LEAF_OUT,
    angle: upright ? 0 : 90,
  };
}

function paintStands(
  canvas: ArtCanvas,
  map: BattleMap,
  props: ReadonlyMap<number, PropKind>,
  deep: readonly boolean[],
) {
  const walls = ART_FLOORS[map.style]?.walls;
  if (walls !== 'boulders' && walls !== 'trees' && walls !== 'stones') {
    return;
  }
  const pieces =
    walls === 'trees' ? TREE_PIECES : walls === 'stones' ? STONE_PIECES : BOULDER_PIECES;
  const tint = walls === 'stones' ? STONE_TINTS[map.style] : undefined;
  const { layout } = canvas;
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (!solidAt(map, props, x, y) || (walls !== 'trees' && deep[y * map.width + x])) {
        continue;
      }
      const roll = (salt: number) => hash(x, y, salt);
      const centre = centreOf(layout, { x, y });
      const piece = pieces[Math.floor(roll(370) * pieces.length)] ?? pieces[0];
      if (!piece) {
        continue;
      }
      stampPiece(
        canvas,
        piece,
        centre.x + (roll(371) - 0.5) * layout.size * STAND_JITTER,
        centre.y + (roll(372) - 0.5) * layout.size * STAND_JITTER,
        {
          angle: roll(373) * 360,
          scale: (layout.size / ART_PIXELS_PER_SQUARE) * (0.85 + roll(374) * 0.3),
          ...(tint === undefined ? {} : { tint }),
        },
      );
    }
  }
}

interface Block {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function touchesWater(map: BattleMap, block: Block) {
  for (let y = block.y - 1; y <= block.y + block.height; y += 1) {
    for (let x = block.x - 1; x <= block.x + block.width; x += 1) {
      if (terrainAt(map, { x, y }) === 'water') {
        return true;
      }
    }
  }
  return false;
}

function paintBoards(canvas: ArtCanvas, block: Block) {
  const { scene, target, layout } = canvas;
  if (!hasTexture(scene, 'floorBoards')) {
    return;
  }
  const scale = (layout.size / ART_PIXELS_PER_SQUARE) * SEAMLESS;
  for (let y = block.y; y < block.y + block.height; y += 1) {
    for (let x = block.x; x < block.x + block.width; x += 1) {
      const centre = centreOf(layout, { x, y });
      target.stamp(
        artTextureKey('floorBoards'),
        tileFrame(scene, 'floorBoards', x, y),
        centre.x,
        centre.y,
        { scale },
      );
    }
  }
}

function paintBridges(canvas: ArtCanvas, map: BattleMap, props: ReadonlyMap<number, PropKind>) {
  const { scene, layout } = canvas;
  if (!hasTexture(scene, 'bridge')) {
    return;
  }
  const frame = scene.textures.getFrame(artTextureKey('bridge'));
  for (const block of blocksOf(map, props, 'planks')) {
    if (!touchesWater(map, block)) {
      paintBoards(canvas, block);
      continue;
    }
    const across = block.width * layout.size;
    const down = block.height * layout.size;
    const upright = down > across;
    const walk = (upright ? down : across) + layout.size * BRIDGE_OVERHANG;
    const wide = (upright ? across : down) + layout.size * BRIDGE_RAILS;
    stampPiece(
      canvas,
      'bridge',
      layout.left + (block.x + block.width / 2) * layout.size,
      layout.top + (block.y + block.height / 2) * layout.size,
      { scaleX: walk / frame.width, scaleY: wide / frame.height, angle: upright ? 90 : 0 },
    );
  }
}

function paintPieces(
  canvas: ArtCanvas,
  map: BattleMap,
  props: ReadonlyMap<number, PropKind>,
  drawn: Phaser.GameObjects.Graphics,
) {
  const { layout } = canvas;
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = { x, y };
      const centre = centreOf(layout, tile);
      const terrain = terrainAt(map, tile);
      if (terrain === 'door') {
        const leaf = openLeaf(map, tile);
        stampPiece(
          canvas,
          'doorOpen',
          centre.x + leaf.x * layout.size,
          centre.y + leaf.y * layout.size,
          { angle: leaf.angle },
        );
      }
      const kind = props.get(y * map.width + x);
      const piece =
        kind &&
        ((ART_FLOORS[map.style]?.outdoors ? OUTDOOR_PROP_ART[kind] : undefined) ?? PROP_ART[kind]);
      if (kind && piece && propFooting(kind) === 'mounted') {
        const facing = mountedFacing(map, tile) ?? 'down';
        const step = facingStep(facing);
        stampPiece(
          canvas,
          piece,
          centre.x + step.x * layout.size * MOUNT_SHARE,
          centre.y + step.y * layout.size * MOUNT_SHARE,
          { angle: FACING_ANGLES[facing] },
        );
        continue;
      }
      if (kind && piece && RUN_DEPTH[kind] !== undefined) {
        if (props.get(y * map.width + x - 1) !== kind) {
          let run = 1;
          while (x + run < map.width && props.get(y * map.width + x + run) === kind) {
            run += 1;
          }
          const frame = canvas.scene.textures.getFrame(artTextureKey(piece));
          const depth = RUN_DEPTH[kind] ?? 0;
          stampPiece(canvas, piece, centre.x + ((run - 1) * layout.size) / 2, centre.y, {
            scaleX: (run * layout.size * RUN_SHARE) / frame.width,
            scaleY:
              depth > 0
                ? (depth * layout.size) / frame.height
                : layout.size / ART_PIXELS_PER_SQUARE,
          });
        }
        continue;
      }
      if (piece) {
        const tilt = TILTED.includes(kind) ? (hash(x, y, 310) - 0.5) * 2 * TILT_DEGREES : 0;
        const chosen =
          kind === 'stall'
            ? (STALL_PIECES[Math.floor(hash(x, y, 330) * STALL_PIECES.length)] ?? piece)
            : piece;
        stampPiece(canvas, chosen, centre.x, centre.y, { angle: tilt });
        continue;
      }
      if (kind && !DRAWN_ELSEWHERE.includes(kind)) {
        paintProp(drawn, kind, {
          palette: PALETTES[map.style],
          style: map.style,
          tile,
          px: centre.x - layout.size / 2,
          py: centre.y - layout.size / 2,
          size: layout.size,
          near: (dx, dy) => props.get((y + dy) * map.width + x + dx),
        });
        continue;
      }
      const below = terrainAt(map, { x, y: y + 1 });
      if (
        terrain === 'wall' &&
        !kind &&
        below !== null &&
        below !== 'wall' &&
        hasTorch(map.style, tile)
      ) {
        stampPiece(canvas, 'lantern', centre.x, centre.y + layout.size * 0.42);
      }
    }
  }
}

export function paintArt(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.RenderTexture,
  map: BattleMap,
  layout: TileLayout,
  grid: Phaser.GameObjects.Graphics,
  decals = true,
  daylight: WindowDaylight = MIDDAY,
): void {
  const canvas = { scene, target, layout };
  const props = propsByTile(map);
  const walls = scene.make.graphics({}, false);
  const deep = deepTiles(map, props);
  target.clear();
  paintFloor(canvas, map);
  paintFloorZones(scene, target, map, layout);
  paintPaths(canvas, map, props);
  if (decals) {
    paintFloorDecals(scene, target, map, layout, props);
  }
  clearRuns(target, runsOf(map, deep, true), layout);
  paintRugs(canvas, map, props);
  paintDecorLayer(scene, target, map, layout, 'floor', daylight);
  const banks = scene.make.graphics({}, false);
  paintWaterArt(scene, target, map, layout, 'water', banks, props);
  paintWalls(walls, map, layout, deep);
  target.draw(walls);
  paintBridges(canvas, map, props);
  paintStands(canvas, map, props, deep);
  const drawn = scene.make.graphics({}, false);
  paintPieces(canvas, map, props, drawn);
  target.draw(drawn);
  paintDecorLayer(scene, target, map, layout, 'object', daylight);
  paintRoofs(canvas, map, props);
  paintDecorLayer(scene, target, map, layout, 'over', daylight);
  target.draw(grid);
  target.render();
  walls.destroy();
  drawn.destroy();
  banks.destroy();
}
