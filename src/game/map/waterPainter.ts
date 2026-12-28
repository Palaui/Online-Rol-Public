import type Phaser from 'phaser';
import type { BattleMap, MapStyle } from '../../core/map/battleMap.ts';
import type { PropKind } from '../../core/map/props.ts';
import { hash } from '../../core/noise.ts';
import { ART_PIXELS_PER_SQUARE, type ArtPiece, artTextureKey, tileFrame } from './artKit.ts';
import { MULTIPLY_BLEND } from './lightPainter.ts';
import type { TileLayout } from './terrainPainter.ts';
import { type WaterBody, waterBodies } from './waterBodies.ts';
import { grown, type Loop, outlineLoops, shoreLoop, signedArea } from './waterOutline.ts';
import { waterBox, waterTiles } from './waterShape.ts';

const LAYER_KEY = 'art_water_layer';
const INK = 0x0b0c10;
const INK_ALPHA = 0.85;
const WHITE = 0xffffff;

interface WaterLook {
  readonly tint: number;
  readonly bank: number;
  readonly bankTop: number | null;
  readonly bankWidth: number;
  readonly wobble: number;
  readonly shallow: number;
  readonly shallowAlpha: number;
  readonly shallowWidth: number;
  readonly innerInk: boolean;
  readonly lilies: boolean;
}

const OUTDOOR: WaterLook = {
  tint: WHITE,
  bank: 0xb1896f,
  bankTop: 0xc9ad8e,
  bankWidth: 0.22,
  wobble: 0.04,
  shallow: 0xa5e6f8,
  shallowAlpha: 0.9,
  shallowWidth: 0.16,
  innerInk: false,
  lilies: false,
};

const UNDERGROUND: WaterLook = {
  ...OUTDOOR,
  tint: 0x8fa8b4,
  bank: 0x4d4849,
  bankTop: null,
  bankWidth: 0.14,
  shallow: 0x9fbac6,
  shallowAlpha: 0.55,
  shallowWidth: 0.12,
};

const BUILT: WaterLook = {
  ...OUTDOOR,
  bank: 0xb8b0a0,
  bankTop: null,
  bankWidth: 0.18,
  wobble: 0,
  innerInk: true,
};

const WATER_LOOKS: Readonly<Record<MapStyle, WaterLook>> = {
  plains: OUTDOOR,
  forest: { ...OUTDOOR, tint: 0xe4f2ea, lilies: true },
  rocks: OUTDOOR,
  desert: OUTDOOR,
  snow: { ...OUTDOOR, bank: 0xd8dde2, bankTop: 0xeef2f5 },
  swamp: {
    ...OUTDOOR,
    tint: 0xa9b8a0,
    bank: 0x6b5a3a,
    bankTop: null,
    shallow: 0xb8c8b8,
    shallowAlpha: 0.6,
    lilies: true,
  },
  cave: UNDERGROUND,
  mine: UNDERGROUND,
  dungeon: UNDERGROUND,
  castle: BUILT,
  town: BUILT,
};

const LILY_SHARE = 0.125;
const ROCK_SHARE = 0.1;
const TEXTURE_SHIFT = 64;

interface Origin {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

function tracePath(graphics: Phaser.GameObjects.Graphics, loop: Loop, at: Origin) {
  const first = loop[0];
  if (!first) {
    return;
  }
  graphics.beginPath();
  graphics.moveTo(at.x + first.x * at.scale, at.y + first.y * at.scale);
  for (const point of loop.slice(1)) {
    graphics.lineTo(at.x + point.x * at.scale, at.y + point.y * at.scale);
  }
  graphics.closePath();
}

function fillLoops(
  graphics: Phaser.GameObjects.Graphics,
  loops: readonly Loop[],
  colour: number,
  alpha: number,
  at: Origin,
) {
  graphics.fillStyle(colour, alpha);
  for (const loop of loops) {
    tracePath(graphics, loop, at);
    graphics.fillPath();
  }
}

function shallowBand(graphics: Phaser.GameObjects.Graphics, loop: Loop, width: number, at: Origin) {
  const inner = grown(loop, -width);
  const place = (point: { x: number; y: number }) => ({
    x: at.x + point.x * at.scale,
    y: at.y + point.y * at.scale,
  });
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index];
    const b = loop[(index + 1) % loop.length];
    const c = inner[(index + 1) % inner.length];
    const d = inner[index];
    if (!a || !b || !c || !d) {
      continue;
    }
    const corners = [a, b, c, d].map(place);
    graphics.beginPath();
    graphics.moveTo(corners[0]?.x ?? 0, corners[0]?.y ?? 0);
    for (const corner of corners.slice(1)) {
      graphics.lineTo(corner.x, corner.y);
    }
    graphics.closePath();
    graphics.fillPath();
  }
}

function stampDetail(
  scene: Phaser.Scene,
  layer: Phaser.Textures.DynamicTexture,
  piece: ArtPiece,
  x: number,
  y: number,
  config: Phaser.Types.Textures.StampConfig,
) {
  if (scene.textures.exists(artTextureKey(piece))) {
    layer.stamp(artTextureKey(piece), undefined, x, y, config);
  }
}

const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

function paintDetails(
  scene: Phaser.Scene,
  layer: Phaser.Textures.DynamicTexture,
  bodies: readonly WaterBody[],
  props: ReadonlyMap<number, PropKind>,
  map: BattleMap,
  look: WaterLook,
  at: Origin,
) {
  const scale = at.scale / ART_PIXELS_PER_SQUARE;
  for (const body of bodies) {
    for (const tile of body.tiles) {
      const roll = (salt: number) => hash(tile.x, tile.y, salt);
      const cx = at.x + (tile.x + 0.5) * at.scale;
      const cy = at.y + (tile.y + 0.5) * at.scale;
      const bridge = SIDES.find(
        ([dx, dy]) => props.get((tile.y + dy) * map.width + tile.x + dx) === 'planks',
      );
      if (body.kind === 'river' && bridge) {
        stampDetail(
          scene,
          layer,
          'foam',
          cx + bridge[0] * at.scale * -0.15,
          cy + bridge[1] * at.scale * -0.15,
          { scale: scale * 0.6, angle: roll(382) * 360, alpha: 0.9 },
        );
        continue;
      }
      if (!tile.open) {
        continue;
      }
      if (look.lilies && body.kind === 'pond' && roll(383) < LILY_SHARE) {
        stampDetail(scene, layer, 'lilies', cx, cy, { scale, angle: roll(384) * 360 });
      } else if (body.kind === 'river' && roll(385) < ROCK_SHARE) {
        stampDetail(scene, layer, 'sunkenRocks', cx, cy, {
          scale,
          angle: roll(386) * 360,
          alpha: 0.7,
        });
      }
    }
  }
}

export function paintWaterArt(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.RenderTexture,
  map: BattleMap,
  layout: TileLayout,
  piece: ArtPiece,
  banks: Phaser.GameObjects.Graphics,
  props: ReadonlyMap<number, PropKind>,
): void {
  const tiles = waterTiles(map);
  const box = waterBox(tiles);
  if (!box || !scene.textures.exists(artTextureKey(piece))) {
    return;
  }
  const look = WATER_LOOKS[map.style];
  const { size, left, top } = layout;
  const water = new Set(tiles.map((tile) => tile.y * map.width + tile.x));
  const isWater = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < map.width && y < map.height && water.has(y * map.width + x);
  const loops = outlineLoops(isWater, map.width, map.height).map((loop) =>
    shoreLoop(loop, look.wobble),
  );
  const outer = loops.filter((loop) => signedArea(loop) < 0);
  const holes = loops.filter((loop) => signedArea(loop) >= 0);
  const onMap = { x: left, y: top, scale: size };
  fillLoops(
    banks,
    loops.map((loop) => grown(loop, look.bankWidth + 0.03)),
    INK,
    INK_ALPHA,
    onMap,
  );
  fillLoops(
    banks,
    loops.map((loop) => grown(loop, look.bankWidth)),
    look.bank,
    1,
    onMap,
  );
  if (look.bankTop !== null) {
    fillLoops(
      banks,
      loops.map((loop) => grown(loop, look.bankWidth * 0.45)),
      look.bankTop,
      1,
      onMap,
    );
  }
  target.draw(banks);
  const originX = box.x - 1;
  const originY = box.y - 1;
  const width = Math.ceil((box.width + 2) * size);
  const height = Math.ceil((box.height + 2) * size);
  const layer = scene.textures.exists(LAYER_KEY)
    ? (scene.textures.get(LAYER_KEY) as Phaser.Textures.DynamicTexture)
    : scene.textures.addDynamicTexture(LAYER_KEY, width, height);
  if (!layer) {
    return;
  }
  layer.setSize(width, height);
  layer.clear();
  const onLayer = { x: -originX * size, y: -originY * size, scale: size };
  const shape = scene.make.graphics({}, false);
  fillLoops(shape, outer, WHITE, 1, onLayer);
  layer.draw(shape);
  const scale = size / ART_PIXELS_PER_SQUARE;
  for (let y = originY; y < originY + box.height + 2; y += 1) {
    for (let x = originX; x < originX + box.width + 2; x += 1) {
      layer.stamp(
        artTextureKey(piece),
        tileFrame(scene, piece, x + TEXTURE_SHIFT, y + TEXTURE_SHIFT),
        (x - originX + 0.5) * size,
        (y - originY + 0.5) * size,
        { scale, tint: look.tint, blendMode: MULTIPLY_BLEND },
      );
    }
  }
  const cut = scene.make.graphics({}, false);
  fillLoops(cut, holes, WHITE, 1, onLayer);
  layer.erase(cut);
  const band = scene.make.graphics({}, false);
  band.fillStyle(look.shallow, look.shallowAlpha);
  for (const loop of loops) {
    shallowBand(band, loop, look.shallowWidth, onLayer);
  }
  if (look.innerInk) {
    band.lineStyle(Math.max(1, size * 0.03), INK, INK_ALPHA);
    for (const loop of loops) {
      tracePath(band, loop, onLayer);
      band.strokePath();
    }
  }
  layer.draw(band);
  paintDetails(scene, layer, waterBodies(map), props, map, look, onLayer);
  layer.render();
  shape.destroy();
  cut.destroy();
  band.destroy();
  target.stamp(LAYER_KEY, undefined, left + originX * size, top + originY * size, {
    originX: 0,
    originY: 0,
  });
}
