import type Phaser from 'phaser';
import type { VeinMood } from '../../core/decisions/decisions.ts';
import type { WorldMap } from '../../core/world/worldMap.ts';
import { reliefDigest, riverPath } from '../../core/world/worldRelief.ts';

const RIVER_DEPTH = 1.22;
const ADD_BLEND = 1;
const NORMAL_BLEND = 0;
const GLOW_KEY = 'world-river-glow';
const GLOW_PIXELS = 64;
const EVERY = 3;

interface RiverLook {
  readonly colour: number;
  readonly alpha: number;
  readonly size: number;
  readonly blend: number;
}

const RIVER_LOOKS: Readonly<Record<VeinMood, RiverLook>> = {
  overloaded: { colour: 0x6fe6ff, alpha: 0.3, size: 0.5, blend: ADD_BLEND },
  healing: { colour: 0xd8f6ff, alpha: 0.18, size: 0.45, blend: ADD_BLEND },
  weak: { colour: 0x6a5a3c, alpha: 0.32, size: 0.45, blend: NORMAL_BLEND },
};

export class RiverMood {
  private readonly scene: Phaser.Scene;
  private readonly cell: number;
  private glows: Phaser.GameObjects.Image[] = [];
  private shown = '';

  constructor(scene: Phaser.Scene, cell: number) {
    this.scene = scene;
    this.cell = cell;
  }

  set(world: WorldMap, mood: VeinMood | null): void {
    const key = `${mood}|${reliefDigest(world)}`;
    if (key === this.shown) {
      return;
    }
    this.shown = key;
    for (const glow of this.glows) {
      glow.destroy();
    }
    this.glows = [];
    if (!mood) {
      return;
    }
    const look = RIVER_LOOKS[mood];
    const texture = this.texture();
    const scale = (look.size * this.cell) / GLOW_PIXELS;
    this.glows = world.rivers.flatMap((river) =>
      riverPath(river)
        .filter((_, index) => index % EVERY === 0)
        .map((point) =>
          this.scene.add
            .image(point.x * this.cell, point.y * this.cell, texture)
            .setDepth(RIVER_DEPTH)
            .setBlendMode(look.blend)
            .setTint(look.colour)
            .setAlpha(look.alpha)
            .setScale(scale),
        ),
    );
  }

  private texture(): string {
    const { textures } = this.scene;
    if (!textures.exists(GLOW_KEY)) {
      const canvas = textures.createCanvas(GLOW_KEY, GLOW_PIXELS, GLOW_PIXELS);
      const context = canvas?.getContext();
      if (canvas && context) {
        const half = GLOW_PIXELS / 2;
        const gradient = context.createRadialGradient(half, half, 0, half, half, half);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.5, 'rgba(255,255,255,0.5)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, GLOW_PIXELS, GLOW_PIXELS);
        canvas.refresh();
      }
    }
    return GLOW_KEY;
  }
}
