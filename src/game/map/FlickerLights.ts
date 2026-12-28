import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { type FlickerSource, flickerAt, flickerSources } from './flickerSources.ts';
import { glowTexture } from './lightPainter.ts';
import type { TileLayout } from './terrainPainter.ts';

const WARM = 0xffa24a;
const COLD = 0x8fb8ff;
const DAY_ALPHA = 0.13;
const NIGHT_ALPHA = 0.26;
const GLOW_PIXELS = 128;
const ADD_BLEND = 1;

interface Flame {
  readonly image: Phaser.GameObjects.Image;
  readonly source: FlickerSource;
}

export class FlickerLights {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private flames: Flame[] = [];
  private shown = '';
  private strength = DAY_ALPHA;

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
  }

  show(map: BattleMap | null, key: string, night: number): void {
    this.strength = DAY_ALPHA + (NIGHT_ALPHA - DAY_ALPHA) * night;
    if (key === this.shown) {
      return;
    }
    this.shown = key;
    this.clear();
    if (!map) {
      return;
    }
    const texture = glowTexture(this.scene);
    this.flames = flickerSources(map).map((source) => ({
      source,
      image: this.scene.add
        .image(0, 0, texture)
        .setDepth(this.depth)
        .setBlendMode(ADD_BLEND)
        .setTint(source.cold ? COLD : WARM)
        .setAlpha(0),
    }));
  }

  update(milliseconds: number, layout: TileLayout): void {
    for (const { image, source } of this.flames) {
      const flicker = flickerAt(milliseconds, source.seed, source.cold);
      const size = source.glow * 2 * layout.size * (0.96 + 0.04 * flicker);
      image
        .setPosition(layout.left + source.x * layout.size, layout.top + source.y * layout.size)
        .setScale(size / GLOW_PIXELS)
        .setAlpha(this.strength * flicker);
    }
  }

  clear(): void {
    for (const { image } of this.flames) {
      image.destroy();
    }
    this.flames = [];
  }
}
