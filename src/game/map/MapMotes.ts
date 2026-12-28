import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { glowTexture } from './lightPainter.ts';
import { MOTE_COLOURS, MOTE_SIZES, type Mote, moteAt, motesOf } from './moteSources.ts';
import type { TileLayout } from './terrainPainter.ts';

const GLOW_PIXELS = 128;
const ADD_BLEND = 1;
const NIGHT_STEPS = 4;

export class MapMotes {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly still: boolean;
  private motes: { readonly mote: Mote; readonly image: Phaser.GameObjects.Image }[] = [];
  private shown = '';

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  show(map: BattleMap | null, key: string, night: number): void {
    const shown = `${key}|${Math.round(night * NIGHT_STEPS)}`;
    if (shown === this.shown) {
      return;
    }
    this.shown = shown;
    for (const { image } of this.motes) {
      image.destroy();
    }
    this.motes = [];
    if (!map || this.still) {
      return;
    }
    const texture = glowTexture(this.scene);
    this.motes = motesOf(map, night).map((mote) => ({
      mote,
      image: this.scene.add
        .image(0, 0, texture)
        .setDepth(this.depth)
        .setBlendMode(ADD_BLEND)
        .setTint(MOTE_COLOURS[mote.kind])
        .setAlpha(0),
    }));
  }

  update(milliseconds: number, layout: TileLayout): void {
    if (this.motes.length === 0) {
      return;
    }
    for (const { mote, image } of this.motes) {
      const look = moteAt(mote, milliseconds);
      image
        .setPosition(
          layout.left + (mote.x + look.dx) * layout.size,
          layout.top + (mote.y + look.dy) * layout.size,
        )
        .setScale((MOTE_SIZES[mote.kind] * layout.size) / GLOW_PIXELS)
        .setAlpha(look.alpha);
    }
  }
}
