import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import type { DecorPiece } from '../../core/map/decor.ts';
import type { Place } from '../../core/world/places.ts';
import type { WorldMap } from '../../core/world/worldMap.ts';
import { RELIEF_PER_CELL, reliefDigest } from '../../core/world/worldRelief.ts';
import type { ReliefCache } from '../../platform/reliefCache.ts';
import { paintArt } from '../map/artPainter.ts';
import { decorKey, decorUrl, paintDecorLayer } from '../map/decorArt.ts';
import { WorldSun } from './WorldSun.ts';
import { HOLES, landmarks, worldDecor } from './worldDecorPainter.ts';
import {
  type AskRelief,
  HOLE,
  localRelief,
  paintFields,
  paintRoads,
  paintShores,
  pseudoMap,
} from './worldGroundPainter.ts';
import { nightLights } from './worldNightLights.ts';
import {
  CELL_PIXELS,
  type PaintedRoad,
  type Site,
  SQUARE_PIXELS,
  Squares,
  SUB,
} from './worldPaintShared.ts';

const LAYERS = ['under', 'top'] as const;

type Layer = (typeof LAYERS)[number];

const LAYER_KEYS: Readonly<Record<Layer, string>> = {
  under: 'painted-world-under',
  top: 'painted-world-top',
};

const SURFACE_KEY = 'painted-world-surface';

const CASTERS_KEY = 'painted-world-casters';

const CASTER_SHARE = 0.5;

const CLEAR_OF_FOG = 0.3;

const SUN_DEPTH_STEP = 0.02;

const LINEAR_FILTER = 0;

export class PaintedWorld {
  private readonly scene: Phaser.Scene;
  private readonly image: Phaser.GameObjects.RenderTexture;
  private readonly grid: Phaser.GameObjects.Graphics;
  private painted = '';
  private busy = '';
  private shores: readonly (readonly number[])[] = [];
  private layered = '';
  private readonly sun: WorldSun;
  private casters?: Phaser.GameObjects.RenderTexture;
  private cell = CELL_PIXELS;
  private world: WorldMap | null = null;
  private time: number | null = null;
  private readonly cache: ReliefCache;

  constructor(scene: Phaser.Scene, depth: number, cache: ReliefCache) {
    this.scene = scene;
    this.cache = cache;
    this.sun = new WorldSun(scene, depth + SUN_DEPTH_STEP);
    this.image = scene.add.renderTexture(0, 0, 1, 1).setOrigin(0).setDepth(depth).setVisible(false);
    this.grid = scene.make.graphics({}, false);
  }

  get ready(): boolean {
    return this.painted !== '';
  }

  hide(): void {
    this.image.setVisible(false);
    this.sun.hide();
  }

  show(
    world: WorldMap,
    places: readonly Place[],
    roads: readonly PaintedRoad[],
    cell: number,
    askRelief: AskRelief,
  ): void {
    this.image.setVisible(this.painted !== '').setScale(cell / CELL_PIXELS);
    this.cell = cell;
    this.world = world;
    const where = places.map((each) => `${each.id}${each.kind}${each.tile.x},${each.tile.y}`);
    const ways = roads.map((road) => `${road.id}${road.major ? '+' : ''}`);
    const key = `${reliefDigest(world)}|${where.join()}|${ways.join()}`;
    if (key === this.painted || key === this.busy) {
      return;
    }
    this.busy = key;
    const squares = new Squares(world);
    const sites = [...places, ...landmarks(squares, places)];
    const decor = worldDecor(squares, sites, roads);
    Promise.all([this.layers(world, askRelief), this.pieces(decor)])
      .then(() => {
        if (this.busy !== key) {
          return;
        }
        this.bake(squares, sites, decor, roads);
        this.painted = key;
        this.busy = '';
        this.image.setVisible(true);
        if (this.time !== null) {
          this.light(this.time, false);
        }
      })
      .catch(() => {
        this.busy = '';
      });
  }

  private pieces(decor: readonly DecorPiece[]): Promise<void> {
    const missing = [...new Set(decor.map((each) => each.piece))].filter(
      (piece) => !this.scene.textures.exists(decorKey(piece)),
    );
    if (missing.length === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      for (const piece of missing) {
        this.scene.load.image(decorKey(piece), decorUrl(piece));
      }
      this.scene.load.once('complete', () => resolve());
      this.scene.load.start();
    });
  }

  private async layers(world: WorldMap, askRelief: AskRelief): Promise<void> {
    const digest = reliefDigest(world);
    if (this.layered === digest) {
      return;
    }
    const kept = await this.cache.read(digest);
    const served = kept ?? (askRelief ? await askRelief().catch(() => null) : null);
    if (served && served.digest === digest) {
      await Promise.all([
        ...LAYERS.map((layer) => this.addImage(LAYER_KEYS[layer], served[layer])),
        this.addImage(SURFACE_KEY, served.surface),
      ]);
      this.sun.surfaceFromImage(SURFACE_KEY);
      this.shores = served.shores;
      this.layered = digest;
      if (!kept) {
        await this.cache.write(served);
      }
      return;
    }
    const relief = await localRelief(world);
    this.shores = relief.shores;
    for (const layer of LAYERS) {
      this.addPixels(LAYER_KEYS[layer], relief.width, relief.height, relief[layer]);
    }
    this.sun.setSurface(relief.surface, relief.surfaceWidth, relief.surfaceHeight);
    this.layered = digest;
  }

  private forget(key: string): void {
    if (this.scene.textures.exists(key)) {
      this.scene.textures.remove(key);
    }
  }

  private addImage(key: string, url: string): Promise<void> {
    this.forget(key);
    return new Promise((resolve) => {
      this.scene.textures.once(`addtexture-${key}`, () => {
        this.scene.textures.get(key).setFilter(LINEAR_FILTER);
        resolve();
      });
      this.scene.textures.addBase64(key, url);
    });
  }

  private addPixels(key: string, width: number, height: number, pixels: Uint8ClampedArray): void {
    this.forget(key);
    const canvas = this.scene.textures.createCanvas(key, width, height);
    const context = canvas?.getContext();
    if (!canvas || !context) {
      return;
    }
    const data = context.createImageData(width, height);
    data.data.set(pixels);
    context.putImageData(data, 0, 0);
    canvas.refresh();
    canvas.setFilter(LINEAR_FILTER);
  }

  private bake(
    squares: Squares,
    places: readonly Site[],
    decor: DecorPiece[],
    roads: readonly PaintedRoad[],
  ): void {
    const { world } = squares;
    const image = this.image;
    image.resize(world.width * CELL_PIXELS, world.height * CELL_PIXELS).clear();
    const layout = { size: SQUARE_PIXELS, left: 0, top: 0 };
    const map = pseudoMap(squares, places);
    paintArt(this.scene, image, map, layout, this.grid, false);
    this.grid.clear();
    const scale = CELL_PIXELS / RELIEF_PER_CELL;
    const stamp = (layer: Layer, blendMode?: number) =>
      image.stamp(LAYER_KEYS[layer], undefined, 0, 0, {
        originX: 0,
        originY: 0,
        scale,
        ...(blendMode === undefined ? {} : { blendMode }),
      });
    stamp('under');
    const marks = this.scene.make.graphics({}, false);
    paintShores(marks, this.shores);
    paintFields(marks, squares, places);
    paintRoads(marks, roads);
    for (const place of places.filter((each) => HOLES.includes(each.kind))) {
      marks.fillStyle(HOLE, 1);
      marks.fillEllipse(
        (place.tile.x + 0.5) * CELL_PIXELS,
        (place.tile.y + 0.5) * CELL_PIXELS,
        CELL_PIXELS * 0.3,
        CELL_PIXELS * 0.21,
      );
    }
    image.draw(marks);
    const dressed = { ...map, decor };
    paintDecorLayer(this.scene, image, dressed, layout, 'object');
    paintDecorLayer(this.scene, image, dressed, layout, 'over');
    stamp('top');
    image.render();
    marks.destroy();
    this.bakeCasters(
      world,
      map,
      decor.filter(
        (piece) => squares.fogAt(piece.centreX / SUB, piece.centreY / SUB) < CLEAR_OF_FOG,
      ),
    );
    this.sun.setMist(world, (x, y) => squares.mistAt(x, y));
    this.sun.setGlows(places.flatMap((place) => nightLights(place, this.cell)));
  }

  private bakeCasters(world: WorldMap, map: BattleMap, decor: DecorPiece[]): void {
    const pixels = CELL_PIXELS * CASTER_SHARE;
    if (!this.casters) {
      this.casters = this.scene.make.renderTexture({ width: 1, height: 1 }, false);
    }
    const casters = this.casters;
    casters.resize(world.width * pixels, world.height * pixels).clear();
    const layout = { size: SQUARE_PIXELS * CASTER_SHARE, left: 0, top: 0 };
    const dressed = { ...map, decor };
    paintDecorLayer(this.scene, casters, dressed, layout, 'object');
    paintDecorLayer(this.scene, casters, dressed, layout, 'over');
    casters.render();
    casters.saveTexture(CASTERS_KEY);
    this.sun.setCasters(CASTERS_KEY, this.cell / pixels);
  }

  light(time: number, travelling: boolean): void {
    this.time = time;
    if (!this.image.visible || !this.world) {
      this.sun.hide();
      return;
    }
    this.sun.show(
      time,
      this.world.width * this.cell,
      this.world.height * this.cell,
      this.cell,
      travelling,
    );
  }
}

export type { PaintedRoad } from './worldPaintShared.ts';
