import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { type WindowDaylight, windowDaylight, windowKey } from '../../core/world/sun.ts';
import type { ArtLoader } from './ArtLoader.ts';
import { hasArt } from './artKit.ts';
import { paintArt } from './artPainter.ts';
import { hasWindows } from './decorArt.ts';
import { bakeLightMap, LIGHT_SHRINK, MULTIPLY_BLEND } from './lightPainter.ts';
import { LARGEST_TERRAIN_PIXELS } from './mapCamera.ts';
import { terrainKeyOf } from './terrainKey.ts';
import { paintGrid, paintTerrain, type TileLayout } from './terrainPainter.ts';

const BAKED_TILE_SIZES = [48, 96, 160];
const LARGEST_BAKED_TILE = 48;

export class BakedTerrain {
  private readonly scene: Phaser.Scene;
  private readonly image: Phaser.GameObjects.RenderTexture;
  private readonly scratch: Phaser.GameObjects.Graphics;
  private readonly art: ArtLoader;
  private painted = '';

  constructor(
    scene: Phaser.Scene,
    depth: number,
    scratch: Phaser.GameObjects.Graphics,
    art: ArtLoader,
  ) {
    this.scene = scene;
    this.image = scene.add
      .renderTexture(0, 0, scene.scale.width, scene.scale.height)
      .setOrigin(0)
      .setDepth(depth);
    this.scratch = scratch;
    this.art = art;
  }

  forget() {
    this.painted = '';
  }

  clear() {
    this.image.clear().render();
    this.painted = '';
  }

  draw(map: BattleMap, shown: BattleMap, layout: TileLayout, time: number): boolean {
    const { size, left, top } = layout;
    const sharpest = Math.floor(LARGEST_TERRAIN_PIXELS / (Math.max(map.width, map.height) + 2));
    const baked = Math.min(
      sharpest,
      BAKED_TILE_SIZES.find((each) => each >= size) ??
        BAKED_TILE_SIZES.at(-1) ??
        LARGEST_BAKED_TILE,
    );
    const lit = hasWindows(shown) ? windowKey(time) : '';
    const key = `${terrainKeyOf(shown)}|${baked}|${lit}`;
    const repainted = key !== this.painted;
    if (repainted) {
      this.bake(map, shown, baked, windowDaylight(time));
      this.painted = key;
    }
    this.image.setPosition(left - size, top - size).setScale(size / baked);
    return repainted;
  }

  private bake(map: BattleMap, shown: BattleMap, baked: number, daylight: WindowDaylight) {
    const layout = { size: baked, left: baked, top: baked };
    const width = (map.width + 2) * baked;
    const height = (map.height + 2) * baked;
    this.image.resize(width, height).clear();
    if (hasArt(shown.style)) {
      this.art.loadArt();
      this.art.loadDecor(shown);
      paintGrid(this.scratch, shown, layout);
      paintArt(this.scene, this.image, shown, layout, this.scratch, true, daylight);
      const dim = baked / LIGHT_SHRINK;
      const light = bakeLightMap(
        this.scene,
        shown,
        { size: dim, left: dim, top: dim },
        Math.ceil(width / LIGHT_SHRINK),
        Math.ceil(height / LIGHT_SHRINK),
        daylight,
      );
      if (light) {
        this.image
          .stamp(light, undefined, 0, 0, {
            originX: 0,
            originY: 0,
            scale: LIGHT_SHRINK,
            blendMode: MULTIPLY_BLEND,
          })
          .render();
      }
    } else {
      paintTerrain(this.scratch, shown, layout);
      paintGrid(this.scratch, shown, layout);
      this.image.draw(this.scratch).render();
    }
    this.scratch.clear();
  }
}
