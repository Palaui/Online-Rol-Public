import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { BUILT_FLOORS, type FloorMaterial, floorAt, usedFloors } from '../../core/map/floors.ts';
import { ART_PIXELS_PER_SQUARE, type ArtPiece, artTextureKey } from './artKit.ts';
import { huedTexture } from './huedTexture.ts';
import { MULTIPLY_BLEND } from './lightPainter.ts';
import type { TileLayout } from './terrainPainter.ts';
import { grown, type Loop, outlineLoops, shoreLoop, signedArea } from './waterOutline.ts';

const LAYER_KEY = 'art_floor_layer';
const WHITE = 0xffffff;
const RIM = 0x000000;
const RIM_ALPHA = 0.16;
const RIM_WIDTH = 0.07;
const WOBBLE = 0.07;
const BUILT_EDGE = 0x1a1612;
const BUILT_EDGE_ALPHA = 0.55;

const MATERIAL_ART: Readonly<Record<Exclude<FloorMaterial, 'plain'>, ArtPiece>> = {
  stone: 'floorClassic',
  tiles: 'floorFlags',
  boards: 'floorBoards',
  cobble: 'floorStone',
  dirt: 'floorDirt',
  grass: 'floorGrass',
  moss: 'floorSwamp',
  leaves: 'floorLeaves',
  straw: 'floorStraw',
  sand: 'floorSand',
  snow: 'floorSnow',
  veingrass: 'floorGrass',
};

const MATERIAL_HUE: Partial<Record<FloorMaterial, number>> = { veingrass: 150 };

interface Origin {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

function fill(graphics: Phaser.GameObjects.Graphics, loops: readonly Loop[], at: Origin) {
  for (const loop of loops) {
    const first = loop[0];
    if (!first) {
      continue;
    }
    graphics.beginPath();
    graphics.moveTo(at.x + first.x * at.scale, at.y + first.y * at.scale);
    for (const point of loop.slice(1)) {
      graphics.lineTo(at.x + point.x * at.scale, at.y + point.y * at.scale);
    }
    graphics.closePath();
    graphics.fillPath();
  }
}

function stroke(graphics: Phaser.GameObjects.Graphics, loops: readonly Loop[], at: Origin) {
  for (const loop of loops) {
    const first = loop[0];
    if (!first) {
      continue;
    }
    graphics.beginPath();
    graphics.moveTo(at.x + first.x * at.scale, at.y + first.y * at.scale);
    for (const point of loop.slice(1)) {
      graphics.lineTo(at.x + point.x * at.scale, at.y + point.y * at.scale);
    }
    graphics.closePath();
    graphics.strokePath();
  }
}

export function paintFloorZones(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.RenderTexture,
  map: BattleMap,
  layout: TileLayout,
): void {
  const { size, left, top } = layout;
  const width = Math.ceil(map.width * size);
  const height = Math.ceil(map.height * size);
  for (const material of usedFloors(map)) {
    if (material === 'plain') {
      continue;
    }
    const texture = huedTexture(
      scene,
      artTextureKey(MATERIAL_ART[material]),
      MATERIAL_HUE[material],
    );
    if (!texture) {
      continue;
    }
    const built = BUILT_FLOORS.includes(material);
    const isHere = (x: number, y: number) => floorAt(map, { x, y }) === material;
    const loops = outlineLoops(isHere, map.width, map.height).map((loop) =>
      built ? loop : shoreLoop(loop, WOBBLE),
    );
    const outer = loops.filter((loop) => signedArea(loop) < 0);
    const holes = loops.filter((loop) => signedArea(loop) >= 0);
    const onMap = { x: left, y: top, scale: size };
    const marks = scene.make.graphics({}, false);
    if (!built) {
      marks.fillStyle(RIM, RIM_ALPHA);
      fill(
        marks,
        outer.map((loop) => grown(loop, RIM_WIDTH)),
        onMap,
      );
      target.draw(marks);
    }
    const layer = scene.textures.exists(LAYER_KEY)
      ? (scene.textures.get(LAYER_KEY) as Phaser.Textures.DynamicTexture)
      : scene.textures.addDynamicTexture(LAYER_KEY, width, height);
    if (!layer) {
      marks.destroy();
      continue;
    }
    layer.setSize(width, height);
    layer.clear();
    const onLayer = { x: 0, y: 0, scale: size };
    const shape = scene.make.graphics({}, false);
    shape.fillStyle(WHITE, 1);
    fill(shape, outer, onLayer);
    layer.draw(shape);
    const scale = size / ART_PIXELS_PER_SQUARE;
    const step = scene.textures.getFrame(texture).width * scale;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        layer.stamp(texture, undefined, x, y, {
          scale,
          originX: 0,
          originY: 0,
          blendMode: MULTIPLY_BLEND,
        });
      }
    }
    const cut = scene.make.graphics({}, false);
    cut.fillStyle(WHITE, 1);
    fill(cut, holes, onLayer);
    layer.erase(cut);
    layer.render();
    target.stamp(LAYER_KEY, undefined, left, top, { originX: 0, originY: 0 });
    if (built) {
      marks.clear();
      marks.lineStyle(Math.max(1, size * 0.03), BUILT_EDGE, BUILT_EDGE_ALPHA);
      stroke(marks, loops, onMap);
      target.draw(marks);
    }
    target.render();
    shape.destroy();
    cut.destroy();
    marks.destroy();
  }
}
